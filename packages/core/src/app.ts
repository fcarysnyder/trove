// The review server: a queue over a git working tree or a plain folder, comment drafts, the user's block edits, batches for the
// agent, locks while it works, and the HTTP API the page talks to. Ported from the markdown-editor
// skill's doc-review.mjs; every route behaves as it did there. Node built-ins only.
import { execFile } from 'node:child_process';
import { appendFileSync, existsSync, mkdirSync, readFileSync, realpathSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createServer, request, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import { randomUUID } from 'node:crypto';
import { basename, dirname, extname, join, relative, resolve, sep } from 'node:path';
import { blocks, splice } from './anchor.js';
import { included, kindOf, loadSettings, mergeSettings, saveSettings } from './settings.js';
import { agentAbove, alive, hostApp, peerOf } from './presence.js';
import { folderStateDir, inGit, openFolder, openSource, sha, withChanges } from './source.js';
import { versionStore } from './versions.js';
import { AGENT_LABELS, DEFAULT_DOC_TYPES, type Activity, type AgentId, type AgentInfo, type AgentWaiting, type BlockEdit, type Draft, type FileEntry, type GitInfo, type GitScope, type Question, type Settings, type SourceInfo, type SourceKind, type UnsavedEdit } from './types.js';

export interface AppOptions {
  // A folder or a file. Inside a git working tree, that working tree; anywhere else, the folder (a file's folder) as a
  // folder source. A file whose doc type is off in its folder turns that type on.
  root: string;
  folder?: boolean; // serve the folder as a folder source even inside a git working tree
  scope?: GitScope; // default from settings
  base?: string | null; // branch scope's base; default from settings
  exclude?: string[]; // replaces Settings.exclude for this run
  quietMs?: number; // the quiet-release fallback, default 5000
  log?: (line: string) => void;
  uiDir?: string | null; // built UI to serve at `/` (index.html + assets); null serves the API only
  // The agent serving the page, attached by definition (saved to state.json). Default: 'claude' when
  // process.env.CLAUDECODE is set, else whatever state.json has. null: never from the environment (the desktop).
  agent?: AgentId | null;
  doneCommand?: (port: number) => string; // what SourceInfo.doneCommand prints; the CLI and the desktop set their own
  by?: ServerRecord['by']; // who runs this server, written to server.json; default 'cli'
}

/** `<state dir>/server.json`: the running server, so another process finds it from the repository or folder alone. */
export interface ServerRecord { port: number; pid: number; startedAt: string; by: 'desktop' | 'cli' }

export interface App {
  server: Server;
  /** Everything the page needs to know about where it is; `port` is 0 until the server listens. */
  info(): SourceInfo;
  settings(): Settings;
  list(): FileEntry[];
  /** Branch, worktrees and changed-path count, as GET /api/git answers; null for a folder. */
  git(): GitInfo | null;
  /** Turn on the doc type of `path` (a file) in this source's settings when it is off: opening a file lists it. */
  enableTypeFor(path: string): void;
  /** Run once a second: releases locked files that changed and then stayed quiet. */
  tick(now?: number): void;
  close(): Promise<void>;
}

const MAX_BYTES = 512 * 1024;
/** What opens a path or URL in the system's own app: one argument, never a shell (on Windows explorer, not cmd's start). */
const OPENER = process.platform === 'darwin' ? 'open' : process.platform === 'win32' ? 'explorer' : 'xdg-open';
const CSP = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; connect-src 'self'";
const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.map': 'application/json', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp',
  '.ico': 'image/x-icon', '.woff': 'font/woff', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8',
};

// Where an edit's text sits now: the occurrence of `needle` nearest the offset it was written at,
// or -1 if it is gone. Used to revert one edit without touching anything around it.
function locate(text: string, needle: string, hint: number) {
  let best = -1;
  for (let i = text.indexOf(needle); i !== -1; i = text.indexOf(needle, i + 1)) {
    if (best === -1 || Math.abs(i - hint) < Math.abs(best - hint)) best = i;
    if (!needle) break;
  }
  return needle ? best : Math.min(hint, text.length);
}

/** A JSON-lines file's records; a missing file is none, and a line cut short or corrupt is passed over. */
function jsonl(file: string): any[] {
  let text = '';
  try { text = readFileSync(file, 'utf8'); } catch { return []; }
  return text.split('\n').flatMap((l) => { try { return l ? [JSON.parse(l)] : []; } catch { return []; } });
}

interface EditRecord { before: string; saved?: string; blocks: BlockEdit[] }
/** A rejected file's backup: the working text, the index copy (null: none) and its comment drafts. */
interface Rejected { text: string; staged: string | null; drafts: Draft[]; at: string; base?: string | null } // base: the source's mergeBase at the reject
type Result = [number, unknown];

/** The source `root` names: a folder when asked for or outside any repository, else its git working tree. */
const sourceFor = (root: string, folder?: boolean) => (folder || !inGit(root) ? openFolder(root) : openSource(root));

export function createApp(o: AppOptions): App {
  const asked = resolve(o.root);
  const source = sourceFor(asked, o.folder);
  const { root: top, stateDir: dir } = source;
  const log = o.log ?? console.log;
  const quietMs = o.quietMs ?? 5000;
  const uiDir = o.uiDir ? realpathSync(o.uiDir) : null;
  const files = { unsaved: join(dir, 'unsaved.json'), drafts: join(dir, 'drafts.json'), edits: join(dir, 'edits.json'), batches: join(dir, 'batches.jsonl'), events: join(dir, 'events.log'), state: join(dir, 'state.json'), server: join(dir, 'server.json'), activity: join(dir, 'activity.jsonl') };

  // Settings: the file, with this run's options on top until a POST changes the same key.
  let stored = loadSettings(dir);
  const overrides: Partial<Settings> = {};
  if (o.scope !== undefined) overrides.scope = o.scope;
  if (o.base !== undefined) overrides.base = o.base;
  if (o.exclude !== undefined) overrides.exclude = o.exclude;
  let current = mergeSettings(stored, overrides);
  function enableTypeFor(path: string) {
    const type = kindOf(path, current) ? undefined : DEFAULT_DOC_TYPES.find((t) => t.extensions.some((e) => path.toLowerCase().endsWith(e)));
    if (!type) return;
    stored = mergeSettings(stored, { types: { [type.id]: true } });
    saveSettings(dir, stored);
    current = mergeSettings(stored, overrides);
  }
  // A file opened in a folder lists even when its type is off there: opening it turns the type on.
  if (source.kind === 'folder' && statSync(asked).isFile()) enableTypeFor(asked);
  // A folder's numbered copies of each file (versions.ts); a repository has git's history instead.
  const versions = source.kind === 'folder' ? versionStore(dir) : null;

  // Locks, the agent's snapshots and its waiting question live on disk too, so a restart keeps them:
  // {working: {path: {hash, text}}, updated: {path: text}, question, seen, skipped, rejected}.
  let saved: any = {};
  try { saved = JSON.parse(readFileSync(files.state, 'utf8')); } catch {}
  // path -> {hash and text at send, last hash seen, when it was first seen}
  const working = new Map<string, { hash: string | null; text: string; last: string | null; at: number }>(
    Object.entries(saved.working ?? {}).map(([p, w]: [string, any]) => [p, { ...w, last: w.hash, at: 0 }]));
  let question: Question | null = saved.question ?? null; // the agent is waiting on the user in its own session
  // Files the agent changed after a send: path -> the text at that send, so the page's Show new marks
  // what the agent changed since. Accept clears it.
  const updated = new Map<string, string>(Object.entries(saved.updated ?? {}));
  // Every path the review has listed, kept on disk so a committed file still shows (as committed) after a restart.
  const seen = new Set<string>(saved.seen ?? []);
  // Skipped: files the user will come back to; the editor's own mark, no git effect. Accept and Reject clear it.
  const skipped = new Set<string>(saved.skipped ?? []);
  // Rejected: changes the user took out of the change set, backed up so Restore can put all of it back.
  const rejected = new Map<string, Rejected>(Object.entries(saved.rejected ?? {}));
  // The attached agent, for its colour and the name the page and the errors give it: set by `trove attach`
  // (POST /api/agent), cleared by `trove detach`. Connected while its process lives (presence.ts); one
  // whose process could not be found is connected until it detaches or this server stops, so an attach
  // saved by an earlier run (or an older Trove, which kept no pid) does not show as connected.
  // token: given to each `trove attach`. Notices for the agent name it (`batch <id> for <token>:`), so an agent still
  // streaming after another attached (Trove's terminal and a Claude desktop session, say) leaves them alone.
  // session: the Claude Code session that attached (its CLAUDE_CODE_SESSION_ID). The plugin's hooks report every
  // session working in this folder; Activity and the waiting state keep to this one (see `ours`).
  type Agent = { id: AgentId; label: string; at: string; pid?: number; token?: string; session?: string; app?: string }; // app: the macOS app it runs in
  const to = () => (agent?.token ? ` for ${agent.token}` : '');
  const attached = (id: AgentId, label: string | undefined, pid: number | null): Agent => {
    const app = hostApp(pid);
    return { id, label: label || AGENT_LABELS[id], at: new Date().toISOString(), ...(pid ? { pid } : {}), ...(app ? { app } : {}) };
  };
  const serving = o.agent === undefined ? (process.env.CLAUDECODE ? 'claude' : null) : o.agent;
  let agent: Agent | null = serving
    ? { ...attached(serving, undefined, agentAbove(process.pid, serving)), ...(process.env.CLAUDE_CODE_SESSION_ID ? { session: process.env.CLAUDE_CODE_SESSION_ID } : {}) }
    : saved.agent ?? null;
  // Sessions found not to be the attached agent's process, so each is looked up once. A session that is turns out to be
  // the same process after a /clear, and becomes the attached session.
  const foreign = new Map<string, boolean>();
  // found: the report came from a session that looked this server up by its folder rather than being started by it, so
  // it counts only as the attached session; without an attached session there is nothing to match it to.
  const ours = (session: unknown, req: IncomingMessage | undefined, found?: unknown) => {
    if (found === true && (!agent?.session || typeof session !== 'string' || !session)) return false;
    if (!agent?.session || typeof session !== 'string' || !session || session === agent.session) return true;
    let other = foreign.get(session);
    if (other === undefined) {
      other = !(agent.pid && req && agentAbove(peerOf(req.socket.remotePort!), agent.id) === agent.pid);
      foreign.set(session, other);
    }
    if (!other) { agent.session = session; saveState(); }
    return !other;
  };
  let attachedHere = !!serving;
  // What the agent waits on the user for, from its hooks or the desktop's terminal (POST /api/signal). Memory only.
  let signal: { waiting: AgentWaiting | null; text?: string; since: string | null } = { waiting: null, since: null };
  const unwait = () => { signal = { waiting: null, since: new Date().toISOString() }; };
  // The tool calls in flight (PreToolUse), by tool_use_id; memory only. One that never reports back (Esc, a denied
  // permission) stays until the turn ends, the next prompt, or the terminal sees Esc.
  const flying = new Map<string, { tool: string; text: string; at: string; agent?: string }>();
  // The user wrote or sent something: an agent whose turn ended is about to work again.
  const resumed = () => { if (signal.waiting === 'idle') unwait(); };
  // Whether the agent's hooks have said anything since the desktop started its terminal (`start`). Until they do, the
  // terminal may sit on a screen nothing reports (folder trust, sign-in), and the desktop may say so (`terminal`).
  let heard = true;
  // starting: the session the desktop started (its `start`), whose hooks are the ones that count; any other session in
  // the folder says nothing about that terminal's screen. Reports without a session (Codex, an older plugin) count.
  let starting: string | undefined;
  const hear = (session: unknown) => {
    if (starting && typeof session === 'string' && session !== starting) return;
    heard = true;
    if (signal.waiting === 'terminal') unwait(); // even when the filter below drops the report
  };
  const agentInfo = (): AgentInfo => ({
    ...(agent ? { id: agent.id, label: agent.label, at: agent.at, connected: agent.pid ? alive(agent.pid) : attachedHere, ...(agent.app ? { app: agent.app } : {}) }
      : { id: 'other' as const, label: AGENT_LABELS.other, connected: false, at: null }),
    waiting: signal.waiting, ...(signal.text ? { waitingText: signal.text } : {}), since: signal.since, ...(flying.size ? { now: [...flying.values()] } : {}),
  });
  const Who = () => { const l = agentInfo().label; return l[0].toUpperCase() + l.slice(1); };
  const BUSY = (): Result => [409, { error: `${Who()} is working on this file` }];
  const saveState = () => writeFileSync(files.state, JSON.stringify({
    working: Object.fromEntries([...working].map(([p, w]) => [p, { hash: w.hash, text: w.text }])), updated: Object.fromEntries(updated), question,
    seen: [...seen], skipped: [...skipped], rejected: Object.fromEntries(rejected), agent }));
  if (serving) saveState();
  const REJECTED: Result = [409, { error: 'Rejected: restore it first' }];
  // What the agent drawer lists, newest last, kept in activity.jsonl so History survives a restart. An
  // entry written again (a release that gets the agent's note later) is a second line with the same id.
  const KEEP = 600; // turns log a line per tool call
  const activity: Activity[] = [];
  const persist = (e: Activity) => appendFileSync(files.activity, `${JSON.stringify(e)}\n`);
  const note = (kind: Activity['kind'], text: string, more: Partial<Activity> = {}) => {
    const e: Activity = { id: randomUUID().slice(0, 8), at: new Date().toISOString(), kind, text, ...more };
    activity.push(e);
    activity.splice(0, activity.length - KEEP);
    persist(e);
    return e;
  };
  const counts = (items: { path: string | null }[]) => {
    const n: Record<string, number> = {};
    for (const c of items) n[c.path as string] = (n[c.path as string] ?? 0) + 1;
    return n;
  };
  const explains = (items: { kind?: string }[]) => items.filter((c) => c.kind === 'explain').length;
  const sentEntry = (b: { id: string; sentAt: string; items: { path: string | null; kind?: string }[] }): Activity =>
    ({ id: b.id, at: b.sentAt, kind: 'batch', text: b.id, comments: b.items.length, explains: explains(b.items), paths: Object.keys(counts(b.items)), counts: counts(b.items) });
  // ponytail: both logs are read whole at start; trim activity.jsonl if it ever gets slow.
  // A later line with an entry's id replaces it (a re-written entry keeps its time, so its place); then the
  // batches log's sends that activity.jsonl lacks, which is all of them in an older state dir.
  // A `{cleared}` line (Clear in Activity) drops everything before it, and the sends from before it.
  const byId = new Map<string, Activity>();
  let cleared = '';
  for (const e of jsonl(files.activity)) if (e?.cleared) { byId.clear(); cleared = e.cleared; } else if (e?.id) byId.set(e.id, e);
  for (const b of jsonl(files.batches)) if (b?.id && !byId.has(b.id) && b.sentAt > cleared) byId.set(b.id, sentEntry(b));
  activity.push(...[...byId.values()].sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : 0)).slice(-KEEP));

  function list(): FileEntry[] {
    const before = seen.size;
    let dropped = false;
    // A rejection belongs to the review it was made in: once the base moves under the checkout (main
    // pulled, or the work pushed), its backup is dropped. One saved before bases were kept starts from now.
    if (source.kind === 'git' && rejected.size) {
      const base = source.mergeBase(current);
      for (const [path, r] of rejected) {
        if (r.base === undefined) r.base = base;
        else if (!base || !r.base || r.base === base) continue;
        else rejected.delete(path);
        dropped = true;
      }
    }
    const out = source.kind === 'git' ? source.list(current, seen, new Set(rejected.keys())) : source.list(current);
    // A rejected path the source reports again has new content (say, regenerated): it is live again.
    for (const f of out) {
      if (rejected.delete(f.path)) dropped = true;
      if (skipped.has(f.path)) f.skipped = true;
    }
    // The rest stay listed from their backup, so the page can show them and Restore them.
    for (const path of rejected.keys()) if (included(path, current)) out.push({ path, kind: kindOf(path, current)!, untracked: false, staged: false, rejected: true });
    if (seen.size !== before || dropped) saveState();
    return out.sort((a, b) => (a.path < b.path ? -1 : 1));
  }
  // Every path a request names must resolve inside the root and be in the current set.
  function find(p: unknown): FileEntry | null {
    if (typeof p !== 'string') return null;
    let abs = resolve(top, p);
    try { abs = realpathSync(abs); } catch {}
    const rel = relative(top, abs).split(sep).join('/');
    return list().find((f) => f.path === rel) ?? null;
  }
  const listed = (p: unknown) => find(p)?.path ?? null;
  const read = (rel: string) => readFileSync(join(top, rel), 'utf8');
  const write = (rel: string, text: string) => writeFileSync(join(top, rel), text);
  const hashOf = (rel: string) => { try { return sha(read(rel)); } catch { return null; } };
  const drafts = (): Record<string, Draft[]> => { try { return JSON.parse(readFileSync(files.drafts, 'utf8')); } catch { return {}; } };
  const saveDrafts = (d: Record<string, Draft[]>) => writeFileSync(files.drafts, JSON.stringify(d, null, 1));
  const unsaved = (): Record<string, UnsavedEdit> => { try { return JSON.parse(readFileSync(files.unsaved, 'utf8')); } catch { return {}; } };
  const setUnsaved = (rel: string, edit: UnsavedEdit | null) => {
    const u = unsaved();
    if (edit) u[rel] = edit;
    else if (!u[rel]) return;
    else delete u[rel];
    writeFileSync(files.unsaved, JSON.stringify(u));
  };
  // Files the user edited in this review: path -> {before: text before the first Save, saved: hash
  // of the last Save, blocks: one entry per edited block}. On disk, so Edited and every Revert
  // survive a restart; cleared by Accept or Revert all.
  const edits = (): Record<string, EditRecord> => { try { return JSON.parse(readFileSync(files.edits, 'utf8')); } catch { return {}; } };
  const saveEdits = (e: Record<string, EditRecord>) => writeFileSync(files.edits, JSON.stringify(e));
  const dropEdit = (rel: string) => { const e = edits(); if (e[rel]) { delete e[rel]; saveEdits(e); } };
  // The file's block edits as the page shows them: `ok` while the edit's text is still in the file.
  const editRows = (rel: string, text: string): BlockEdit[] => (edits()[rel]?.blocks ?? []).map((b) => ({ ...b, ok: locate(text, b.after, b.at) !== -1 }));

  // `body`: the agent's note on what it changed (`done --note`). A file the quiet release already let go
  // gets it on that release; one with no release to take it, as a message about the file.
  function release(rel: string, body?: string) {
    const said = body ? { from: 'agent' as const, body } : {};
    const w = working.get(rel);
    if (!w) {
      const last = activity.findLast((e) => e.kind === 'release' && e.text === rel);
      if (body && last && !last.body) persist(Object.assign(last, said));
      else if (body) note('message', '', { ...said, paths: [rel] });
      return false;
    }
    working.delete(rel);
    if (hashOf(rel) !== w.hash) {
      updated.set(rel, w.text);
      versions?.notice(rel, w.text); // what it was at the send, if Trove had no copy yet
      if (existsSync(join(top, rel))) versions?.add(rel, 'agent', read(rel)); // a file deleted while held has no new version
    }
    saveState();
    note('release', rel, { paths: [rel], ...said });
    return true;
  }
  // Fallback release: the file changed after send and then stayed the same for quietMs.
  function tick(now = Date.now()) {
    for (const [rel, w] of working) {
      const h = hashOf(rel);
      if (h === w.hash) continue;
      if (h !== w.last) Object.assign(w, { last: h, at: now });
      else if (now - w.at >= quietMs) release(rel);
    }
    follow();
  }
  // Lines other routes append to the events log join the activity, stamped when this run first reads
  // them; batch notices are left to the batches log, which says more, and attach notices to the attach entry.
  const size = (f: string) => { try { return statSync(f).size; } catch { return 0; } };
  let eventsAt = size(files.events);
  function follow() {
    const n = size(files.events);
    if (n === eventsAt) return;
    if (n < eventsAt) eventsAt = 0; // cut short or replaced: from the start
    const tail = readFileSync(files.events).subarray(eventsAt);
    const end = tail.lastIndexOf(10) + 1; // a line still being written waits
    eventsAt += end;
    for (const line of tail.subarray(0, end).toString('utf8').split('\n')) if (line && !/^(batch|message|attach) /.test(line)) note('event', line);
  }

  const port = () => { const a = server.address(); return a && typeof a === 'object' ? a.port : 0; };
  const pick = ({ repo, worktree }: ReturnType<typeof source.place>) => ({ repo, worktree });
  const info = (): SourceInfo => ({
    kind: source.kind, root: top, name: basename(top), ...pick(source.place()), branch: source.branch(),
    base: source.kind === 'git' && current.scope === 'branch' ? source.resolveBase(current) : null,
    scope: source.kind === 'git' ? current.scope : 'uncommitted', agent: agent?.id === 'claude' ? 'claude' : 'other', agentInfo: agentInfo(), port: port(), stateDir: dir, eventsLog: files.events, batchesLog: files.batches,
    doneCommand: (o.doneCommand ?? ((p) => `trove done <file> --port ${p}`))(port()),
  });

  const git = (): GitInfo | null => {
    if (source.kind !== 'git') return null;
    const place = source.place();
    return {
    root: top, ...place, worktrees: withChanges(place.worktrees), branch: source.branch(), head: source.head(), branches: source.branches(),
    dirty: source.dirty(current), base: current.scope === 'branch' ? source.resolveBase(current) : null,
    };
  };

  // A folder is edited in place: no review state, no git that writes, no HEAD to go back to. These routes answer a folder
  // 409 (`No <what> in a folder`), or 404 with no `what`; the dispatcher checks once.
  const GIT_ONLY: Record<string, string | null> = {
    'POST /api/accept': 'accept', 'POST /api/unaccept': 'accept', 'POST /api/accept-all': 'accept', 'POST /api/skip': 'skip',
    'POST /api/reject': 'reject', 'POST /api/pr': 'pull request', 'GET /api/git': null, 'POST /api/switch': null,
  };
  const repo = source as ReturnType<typeof openSource>; // for the GIT_ONLY routes, which only run on a repository
  const NOT_GIT = (what: string | null): Result => (what ? [409, { error: `No ${what} in a folder: ${basename(top)} is edited in place` }]
    : [404, { error: `${basename(top)} is open as a folder, without git` }]);

  const routes: Record<string, (q: URLSearchParams, body: any, req?: IncomingMessage) => Result> = {
    'GET /api/files': () => {
      const d = drafts();
      const e = edits();
      const all = list().map((f) => ({
        ...f,
        state: working.has(f.path) ? 'working' : f.rejected ? 'rejected' : f.staged ? 'accepted' : f.skipped ? 'skipped' : 'queue',
        updated: updated.has(f.path),
        edited: !!e[f.path],
        drafts: d[f.path]?.length ?? 0,
      }));
      return [200, { files: all, question }];
    },
    // Every listed file's drafts, for the page's All files view; drafts for paths no longer in the
    // review set are left out.
    'GET /api/drafts': () => {
      const d = drafts();
      const listedPaths = new Set(list().map((f) => f.path));
      const edited = Object.keys(edits()).filter((p) => listedPaths.has(p));
      return [200, { drafts: Object.fromEntries(Object.entries(d).filter(([p]) => listedPaths.has(p))),
        edits: Object.fromEntries(edited.map((p) => [p, editRows(p, read(p))])) }];
    },
    'GET /api/file': (q) => {
      const f = find(q.get('path'));
      if (!f) return [404, { error: 'not in the review set' }];
      const rel = f.path;
      // A rejected file shows what was rejected, read-only, against what is on disk now.
      const gone = rejected.get(rel);
      if (gone) return [200, { path: rel, kind: f.kind, text: gone.text, base: existsSync(join(top, rel)) ? read(rel) : null, since: null, hash: sha(gone.text),
        locked: true, rejected: true, drafts: [], edited: false, revertable: false, edits: [] }];
      const text = read(rel);
      const edit = edits()[rel];
      // revertable: the file is still exactly what the user's last Save wrote.
      // base: what Show new marks green against; since: the text before the agent's last update, if any.
      return [200, { path: rel, kind: f.kind, text, base: source.baseOf(rel, text, current), since: updated.get(rel) ?? null, hash: sha(text), locked: working.has(rel),
        drafts: drafts()[rel] ?? [], edited: !!edit, revertable: edit?.saved === sha(text), edits: editRows(rel, text),
        ...(versions ? { version: versions.notice(rel, text).n } : {}) }];
    },
    'POST /api/drafts': (_, { path, drafts: list }) => {
      const rel = listed(path);
      if (!rel || !Array.isArray(list)) return [400, { error: 'path and drafts[] required' }];
      if (rejected.has(rel)) return REJECTED;
      const d = drafts();
      if (list.length) d[rel] = list;
      else delete d[rel];
      saveDrafts(d);
      return [200, { ok: true }];
    },
    // Accepts only the text the user last saw: a file that changed since is refused.
    'POST /api/accept': (_, { path, hash }) => {
      const rel = listed(path);
      if (!rel) return [404, { error: 'not in the review set' }];
      if (working.has(rel)) return BUSY();
      if (rejected.has(rel)) return REJECTED;
      const now = hashOf(rel);
      if (now !== hash) return [409, { error: 'The file changed; read it again before accepting', hash: now }];
      repo.accept(rel);
      updated.delete(rel);
      skipped.delete(rel);
      saveState();
      dropEdit(rel);
      return [200, { ok: true }];
    },
    // Skip: come back to it later. Only the editor's mark; git is untouched.
    'POST /api/skip': (_, { path, on }) => {
      const rel = listed(path);
      if (!rel || typeof on !== 'boolean') return [400, { error: 'path and on required' }];
      if (working.has(rel)) return BUSY();
      if (rejected.has(rel)) return REJECTED;
      if (on) skipped.add(rel);
      else skipped.delete(rel);
      saveState();
      return [200, { ok: true }];
    },
    // Reject: take the change out of the change set (see the source's reject). The working text, the index
    // copy and the file's drafts are saved first, so Restore can put them back. Refused on a version
    // the user did not see. Its edits are dropped.
    'POST /api/reject': (_, { path, hash }) => {
      const rel = listed(path);
      if (!rel) return [404, { error: 'not in the review set' }];
      if (working.has(rel)) return BUSY();
      if (rejected.has(rel)) return [409, { error: 'Already rejected' }];
      const text = read(rel);
      if (sha(text) !== hash) return [409, { error: 'The file changed; read it again before rejecting', hash: sha(text) }];
      const d = drafts();
      rejected.set(rel, { text, staged: repo.indexed(rel), drafts: d[rel] ?? [], at: new Date().toISOString(), base: repo.mergeBase(current) });
      updated.delete(rel);
      skipped.delete(rel);
      saveState(); // the backup is on disk before the file changes
      repo.reject(rel);
      if (d[rel]) { delete d[rel]; saveDrafts(d); }
      dropEdit(rel);
      return [200, { ok: true }];
    },
    // Restore a rejected file: the index copy (staged), then the working text, then its drafts.
    'POST /api/restore': (_, { path }) => {
      const rel = listed(path);
      const gone = rel && rejected.get(rel);
      if (!rel || !gone) return [404, { error: 'not rejected' }];
      mkdirSync(dirname(join(top, rel)), { recursive: true });
      if (gone.staged !== null && source.kind === 'git') {
        write(rel, gone.staged);
        source.accept(rel);
      }
      write(rel, gone.text);
      if (gone.drafts.length) saveDrafts({ ...drafts(), [rel]: gone.drafts });
      rejected.delete(rel);
      saveState();
      return [200, { ok: true }];
    },
    // Discard a rejected file's backup for good: it leaves the list, and Restore has nothing to bring back.
    'POST /api/discard': (_, { path }) => {
      const rel = listed(path);
      if (!rel || !rejected.delete(rel)) return [404, { error: 'not rejected' }];
      saveState();
      return [200, { ok: true }];
    },
    // Accept all: the listed, free (not working, not rejected) paths given, in one git add. No hash check:
    // the user chose to accept files as they are now, seen or not.
    'POST /api/accept-all': (_, { paths }) => {
      if (!Array.isArray(paths)) return [400, { error: 'paths required' }];
      const rels = [...new Set(paths.map(listed).filter((r): r is string => !!r && !working.has(r) && !rejected.has(r)))];
      repo.accept(...rels);
      for (const rel of rels) { updated.delete(rel); skipped.delete(rel); dropEdit(rel); }
      saveState();
      return [200, { accepted: rels.length }];
    },
    'POST /api/unaccept': (_, { path }) => {
      const rel = listed(path);
      if (!rel) return [404, { error: 'not in the review set' }];
      if (working.has(rel)) return BUSY();
      if (rejected.has(rel)) return REJECTED;
      repo.unaccept(rel);
      return [200, { ok: true }];
    },
    'POST /api/save': (_, { path, hash, index, raw }) => {
      const f = find(path);
      if (!f || typeof raw !== 'string') return [400, { error: 'path and raw required' }];
      const rel = f.path;
      if (working.has(rel)) return BUSY();
      if (rejected.has(rel)) return REJECTED;
      const text = read(rel);
      versions?.notice(rel, text); // a change on disk since the last copy is someone else's
      if (sha(text) !== hash) return [409, { error: 'The file changed since you started editing', hash: sha(text) }];
      // HTML and text are edited as one whole file, and so is any file saved without an index (a folder's Save);
      // markdown otherwise one block at a time.
      let next = raw;
      let block: Omit<BlockEdit, 'id' | 'time'> = { before: text, after: raw, path: [], index: null, at: 0 };
      if (f.kind === 'markdown' && index !== undefined) {
        try { next = splice(text, index, raw); } catch { return [400, { error: `no block ${index}` }]; }
        const all = blocks(text);
        block = { before: all[index].raw.trimEnd(), after: raw.trimEnd(), path: all[index].path, index,
          at: all.slice(0, index).reduce((n, b) => n + b.raw.length, 0) };
      }
      // Save never approves: an accepted file goes back to pending, and only Accept accepts.
      source.unstage(rel);
      write(rel, next);
      note('edit', rel, { from: 'user', paths: [rel] });
      // A folder keeps versions instead of edit records: its Save is the whole file, and the version list is its undo.
      if (versions) return (versions.add(rel, 'user', next), setUnsaved(rel, null), [200, { hash: sha(next) }]);
      // One entry per block: a second Save of the same block keeps its original `before`.
      const e = edits();
      const rec = (e[rel] ??= { before: text, blocks: [] });
      rec.saved = sha(next);
      rec.blocks ??= [];
      const same = rec.blocks.filter((b) => b.after === block.before)
        .sort((x, y) => Math.abs(x.at - block.at) - Math.abs(y.at - block.at))[0];
      if (same) Object.assign(same, { after: block.after, index: block.index, at: block.at, time: new Date().toISOString() });
      else rec.blocks.push({ id: randomUUID().slice(0, 8), ...block, time: new Date().toISOString() });
      rec.blocks = rec.blocks.filter((b) => b.before !== b.after); // a block edited back to where it was is no edit
      saveEdits(e);
      return [200, { hash: sha(next) }];
    },
    // Back to the text before the user's first edit in this review, never to the index or HEAD, so
    // the agent's and earlier uncommitted work is kept. Refused once the file changed after the edit.
    // With `edit` (an id), reverts that one block edit: puts its `before` back where its `after` now
    // sits (nearest its old position), touching nothing else. Hash-checked like Save when `hash`
    // is given. Never accepts.
    'POST /api/revert': (_, { path, edit: id, hash }) => {
      const rel = listed(path);
      if (rel && rejected.has(rel)) return REJECTED;
      const e = edits();
      const edit = rel && e[rel];
      if (!rel || !edit) return [404, { error: 'no edits to revert' }];
      if (working.has(rel)) return BUSY();
      const text = read(rel);
      if (id === undefined) {
        if (sha(text) !== edit.saved) return [409, { error: 'The file changed since your edit' }];
        write(rel, edit.before);
        dropEdit(rel);
        return [200, { hash: sha(edit.before) }];
      }
      const one = edit.blocks?.find((b) => b.id === id);
      if (!one) return [404, { error: 'no such edit' }];
      if (hash !== undefined && sha(text) !== hash) return [409, { error: 'The file changed; read it again', hash: sha(text) }];
      const at = locate(text, one.after, one.at);
      if (at === -1) return [409, { error: 'The text changed since your edit' }];
      const next = text.slice(0, at) + one.before + text.slice(at + one.after.length);
      write(rel, next);
      edit.blocks = edit.blocks.filter((b) => b !== one);
      if (edit.blocks.length) {
        edit.saved = sha(next);
        saveEdits(e);
      } else dropEdit(rel);
      return [200, { hash: sha(next) }];
    },
    // Sends drafts, skipping files the agent is working on and rejected ones. Optional filters: `paths` (only these
    // files, each checked like any other path) and `kind` ('change' or 'explain'). What is not
    // sent stays a draft.
    'POST /api/send': (_, { paths, kind }) => {
      if (paths !== undefined && !Array.isArray(paths)) return [400, { error: 'paths must be a list' }];
      if (kind !== undefined && kind !== 'change' && kind !== 'explain') return [400, { error: 'kind is change or explain' }];
      const only = paths && new Set(paths.map(listed).filter(Boolean));
      const d = drafts();
      const items = [];
      const keep: Record<string, Draft[]> = {};
      for (const [path, list] of Object.entries(d)) {
        const rel = listed(path);
        const take = rel && !working.has(rel) && !rejected.has(rel) && (!only || only.has(rel)) ? list.filter((c) => !kind || c.kind === kind) : [];
        items.push(...take.map((c) => ({ path: rel, kind: c.kind, note: c.note, anchor: c.anchor })));
        const rest = list.filter((c) => !take.includes(c));
        if (rest.length) keep[path] = rest;
      }
      if (!items.length) return [400, { error: 'no comments to send' }];
      const changed = [...new Set(items.filter((c) => c.kind === 'change').map((c) => c.path as string))];
      for (const rel of changed) {
        source.unstage(rel);
        if (source.kind === 'folder') updated.delete(rel); // a folder's Updated means since your last send of it
        const h = hashOf(rel);
        working.set(rel, { hash: h, last: h, at: 0, text: read(rel) });
      }
      saveState();
      const id = randomUUID().slice(0, 8);
      const sentPaths = new Set(items.map((c) => c.path));
      const sentAt = new Date().toISOString();
      appendFileSync(files.batches, `${JSON.stringify({ id, sentAt, items })}\n`);
      note('batch', id, { id, at: sentAt, comments: items.length, explains: explains(items), paths: [...sentPaths] as string[], counts: counts(items) });
      resumed();
      saveDrafts(keep);
      // A notice, not the batch itself: a long line is cut short on its way to the agent.
      const notice = `batch ${id}${to()}: ${items.length} ${items.length === 1 ? 'comment' : 'comments'} on ${sentPaths.size} ${sentPaths.size === 1 ? 'file' : 'files'}. Read it with: grep -F ${id} '${files.batches}'`;
      appendFileSync(files.events, `${notice}\n`);
      log(notice);
      return [200, { id, comments: items.length, files: sentPaths.size, locked: changed }];
    },
    // Create PR: once nothing waits for review, ask the agent to commit what is staged and open a pull
    // request. Trove itself never commits; this is one line in the events log, like a batch's notice.
    'POST /api/pr': () => {
      const rows = list();
      if (rows.some((f) => working.has(f.path) || (!f.staged && !f.rejected && !f.skipped))) return [409, { error: 'Files are still waiting for review' }];
      const staged = rows.filter((f) => f.staged && !f.committed).length;
      if (!staged) return [400, { error: 'nothing staged' }];
      const id = randomUUID().slice(0, 8);
      const notice = `pr ${id}${to()}: the review is done; commit the ${staged} staged ${staged === 1 ? 'file' : 'files'} and open a pull request.`;
      appendFileSync(files.events, `${notice}\n`);
      log(notice);
      return [200, { id, files: staged }];
    },
    // `ask` (kind 'question') or `reply` (kind 'reply') from the agent: the page shows that something
    // waits for the user in the agent's session. An empty text (`ask --clear`, or the page's dismiss)
    // takes it down.
    'POST /api/ask': (_, { text, kind = 'question' }) => {
      if (typeof text !== 'string' || !['question', 'reply'].includes(kind)) return [400, { error: 'text, and kind question or reply' }];
      question = text.trim() ? { text: text.trim().slice(0, 300), kind, at: new Date().toISOString() } : null;
      saveState();
      if (question) note(kind, question.text, { from: 'agent' });
      return [200, { question }];
    },
    // `done <file> [--note <markdown>]` from the agent and the page's Unlock button.
    'POST /api/release': (_, { path, note: body }) => {
      const rel = listed(path);
      if (!rel) return [404, { error: `not in the review set: ${path}` }];
      if (body !== undefined && typeof body !== 'string') return [400, { error: 'note is text' }];
      return [200, { released: release(rel, body?.trim() || undefined), updated: updated.has(rel) }];
    },
    // A message in History: the agent's (`trove say`), or the user's from the page. The user's gets one line in
    // the events log, like a batch's notice: the text itself may run to many lines, and the agent greps for it.
    // typed: the page also typed it into the agent's terminal, so History records it and the events log stays quiet.
    'POST /api/message': (_, { text, re, paths = [], from = 'user', typed = false }) => {
      if (typeof text !== 'string' || !text.trim()) return [400, { error: 'text required' }];
      if (re !== undefined && (typeof re !== 'string' || !/^[\w-]{1,40}$/.test(re))) return [400, { error: 're is an entry id' }];
      if (!Array.isArray(paths) || (from !== 'user' && from !== 'agent')) return [400, { error: 'paths is a list, from is agent or user' }];
      const rels: string[] = [];
      for (const p of paths) {
        const rel = listed(p);
        if (!rel) return [404, { error: `not in the review set: ${p}` }];
        if (!rels.includes(rel)) rels.push(rel);
      }
      const e = note('message', '', { from, body: text.trim(), ...(re ? { re } : {}), ...(rels.length ? { paths: rels } : {}) });
      if (from === 'user') resumed();
      if (from === 'user' && !typed) {
        const notice = `message ${e.id}${to()}: from the reviewer${re ? `, re ${re}` : ''}. Read it with: grep -F ${e.id} '${files.activity}'`;
        appendFileSync(files.events, `${notice}\n`);
        log(notice);
      }
      return [200, e];
    },
    // One send's comments, for History's expanded batch.
    'GET /api/batch': (q) => {
      const b = jsonl(files.batches).find((x) => x?.id === q.get('id'));
      return b ? [200, b] : [404, { error: 'no such batch' }];
    },
    'GET /api/source': () => [200, info()],
    'GET /api/versions': (q) => {
      const rel = listed(q.get('path'));
      return rel ? [200, versions?.list(rel) ?? []] : [404, { error: 'not in the review set' }];
    },
    // A folder's unsaved edits (UnsavedEdit), for every listed file.
    'GET /api/unsaved': () => {
      const have = new Set(list().map((f) => f.path));
      return [200, Object.fromEntries(Object.entries(unsaved()).filter(([p]) => have.has(p)))];
    },
    'POST /api/unsaved': (_, { path, edit }) => {
      const rel = listed(path);
      if (!rel) return [404, { error: 'not in the review set' }];
      const ok = edit === null || (edit && typeof edit === 'object' && ['text', 'base', 'was'].every((k) => typeof edit[k] === 'string'));
      if (!ok) return [400, { error: 'edit is {text, base, was} or null' }];
      setUnsaved(rel, edit && { text: edit.text, base: edit.base, was: edit.was });
      return [200, { ok: true }];
    },
    'GET /api/version': (q) => {
      const rel = listed(q.get('path'));
      const v = rel && versions?.get(rel, Number(q.get('n')));
      return v ? [200, v] : [404, { error: 'no such version' }];
    },
        'GET /api/activity': () => (follow(), [200, { entries: activity }]),
    'POST /api/activity/clear': () => {
      activity.length = 0;
      writeFileSync(files.activity, `${JSON.stringify({ cleared: new Date().toISOString() })}\n`);
      return [200, { ok: true }];
    },
    // `trove signal` from the agent's hooks, and the desktop's terminal: what the agent waits on the user for. The last one wins.
    // end: the agent's turn is over (Claude Code's Stop hook), reply its last message.
    'POST /api/signal': (_, { kind, text, reply, end, error, notice, session, found, start }, req) => {
      if (!['permission', 'question', 'idle', 'login', 'terminal', 'working', 'ended'].includes(kind)) return [400, { error: 'kind is permission, question, idle, login, terminal, working or ended' }];
      // ended: the attached session itself quit (/exit, Ctrl-C, a closed window) or signed out. Only that exact session:
      // a session that merely shares its process does not end the attached one.
      if (kind === 'ended') {
        if (!agent || typeof session !== 'string' || session !== agent.session) return [202, agentInfo()];
        flying.clear();
        note(text === 'logout' ? 'login' : 'detach', agent.label);
        if (text === 'logout') signal = { waiting: 'login', since: new Date().toISOString() };
        agent = null;
        saveState();
        return [200, agentInfo()];
      }
      if ((text !== undefined && typeof text !== 'string') || (reply !== undefined && typeof reply !== 'string') || (error !== undefined && typeof error !== 'string')) return [400, { error: 'text, reply and error are strings' }];
      // Before the filter: the desktop's own signals carry no session, and a hook report from the session it started is
      // heard even while another session is attached.
      if (kind === 'terminal' && heard) return [202, agentInfo()]; // the hooks already report: they say what it waits on
      if (kind === 'working' && start) { heard = false; starting = typeof start === 'string' ? start : undefined; }
      else if (kind !== 'terminal' && kind !== 'login') hear(session);
      if (!ours(session, req, found)) return [202, agentInfo()]; // another session in this folder: not the attached agent's state
      if (end === true) {
        flying.clear();
        const body = reply?.trim().slice(0, 20000);
        note('end', '', { from: 'agent', ...(body ? { body } : {}), ...(error?.trim() ? { error: error.trim().slice(0, 300) } : {}) });
      }
      if (kind === 'login' && signal.waiting !== 'login') note('login', agentInfo().label);
      if (kind === 'working') unwait();
      else if (notice && (signal.waiting === 'permission' || signal.waiting === 'question') && kind !== 'idle' && signal.text) {} // the prompt itself said more
      else signal = { waiting: kind, ...(text?.trim() ? { text: text.trim().slice(0, 800) } : {}), since: new Date().toISOString() };
      return [200, agentInfo()];
    },
    // Claude Code's hooks: a prompt submitted, a tool call finished. Activity groups them into turns.
    'POST /api/turn': (_, { event, text, tool, added, removed, failed, error, agent, use, session, found }, req) => {
      hear(session);
      if (!ours(session, req, found)) return [202, agentInfo()]; // another session in this folder: not in Activity
      const count = (n: unknown) => n === undefined || (Number.isInteger(n) && (n as number) >= 0);
      if (!['prompt', 'step', 'start', 'cancel'].includes(event) || typeof text !== 'string' || (tool !== undefined && typeof tool !== 'string') || (event === 'start' && !tool)
        || !count(added) || !count(removed) || (failed !== undefined && typeof failed !== 'boolean') || (error !== undefined && typeof error !== 'string') || (agent !== undefined && typeof agent !== 'string') || (use !== undefined && typeof use !== 'string'))
        return [400, { error: 'event is prompt, step, start or cancel, text a string, a tool on start, added and removed counts, failed a boolean, error, agent and use strings' }];
      // cancel: the terminal saw Esc, so whatever was in flight will not report back. It says nothing about the wait.
      if (event === 'cancel') { flying.clear(); return [200, agentInfo()]; }
      resumed();
      if (event === 'start') {
        if (flying.size >= 30) flying.delete(flying.keys().next().value!);
        flying.set(use?.slice(0, 100) || `${tool}:${text}`, { tool: tool!.slice(0, 60), text: text.trim().slice(0, 500), at: new Date().toISOString(), ...(agent ? { agent: agent.slice(0, 60) } : {}) });
        return [200, agentInfo()];
      }
      // A finished call ends only its own row; without an id (an older CLI), or on a prompt, all of them.
      if (event === 'step' && use) flying.delete(use.slice(0, 100)); else flying.clear();
      // A tool call finished, so its prompt was answered; a new prompt starts clean.
      if (signal.waiting === 'permission' || signal.waiting === 'question' || signal.waiting === 'terminal') unwait();
      const e = note(event, text.trim().slice(0, event === 'prompt' ? 4000 : 500), { ...(tool ? { tool: tool.slice(0, 60) } : {}), ...(added !== undefined ? { added } : {}), ...(removed !== undefined ? { removed } : {}),
        ...(failed ? { failed: true } : {}), ...(typeof error === 'string' && error.trim() ? { error: error.trim().slice(0, 300) } : {}), ...(typeof agent === 'string' && agent ? { agent: agent.slice(0, 60) } : {}) });
      return [200, e];
    },
    // `trove attach` / `trove detach`: who is on the other end of the loop. id null clears it.
    // The file in the system's file manager. Never a shell: the path is one argument.
    'POST /api/reveal': (_, { path }) => {
      const rel = listed(path);
      if (!rel) return [404, { error: 'not in the review set' }];
      const abs = join(top, rel);
      execFile(OPENER, process.platform === 'darwin' ? ['-R', abs] : process.platform === 'win32' ? [`/select,${abs}`] : [dirname(abs)], () => {});
      return [200, {}];
    },
    // An HTML file in the default browser as this server serves it, the frame's URL, so its relative assets resolve and
    // the browser opens it whatever app owns .html. Nothing else opens: Trove may be the system's app for markdown.
    'POST /api/open': (_, { path }) => {
      const rel = listed(path);
      if (!rel) return [404, { error: 'not in the review set' }];
      if (kindOf(rel, current) !== 'html') return [400, { error: 'only HTML files open in the browser' }];
      const url = `http://127.0.0.1:${port()}/raw/${rel.split('/').map(encodeURIComponent).join('/')}`;
      execFile(OPENER, [url], () => {});
      return [200, { url }];
    },
    'POST /api/agent': (_, { id, label, session }, req) => {
      if (id !== null && !Object.hasOwn(AGENT_LABELS, id)) return [400, { error: 'id is claude, codex, other or null' }];
      if (label !== undefined && (typeof label !== 'string' || label.length > 40)) return [400, { error: 'label is a short string' }];
      if (session !== undefined && (typeof session !== 'string' || session.length > 100)) return [400, { error: 'session is a short string' }];
      if (id === null && agent) note('detach', agent.label);
      foreign.clear();
      agent = id === null ? null
        : { ...attached(id, label?.trim(), agentAbove(peerOf(req!.socket.remotePort!), id)), token: randomUUID().slice(0, 8), ...(session ? { session } : {}) };
      attachedHere = id !== null;
      signal = { waiting: null, since: null }; // a new session, or none
      heard = true; starting = undefined;
      flying.clear();
      saveState();
      if (agent) {
        note('attach', agent.label);
        // Written before the new agent starts its `tail -n0`, so only agents already streaming read it.
        const notice = `attach ${agent.token}: ${agent.label} handles this Trove from now on. An agent that attached as anything else stops streaming.`;
        appendFileSync(files.events, `${notice}\n`);
        log(notice);
      }
      return [200, { ...agentInfo(), ...(agent ? { token: agent.token } : {}) }];
    },
    'GET /api/git': () => [200, git()],
    // The same as running `git switch <branch>` by hand, no more: no stash, no discard. Git itself
    // refuses when uncommitted changes would be overwritten; its message is the answer.
    'POST /api/switch': (_, { branch }) => {
      const target = typeof branch === 'string' ? repo.branches().find((b) => b.name === branch) : undefined;
      if (!target) return [404, { error: `no such branch: ${branch}` }];
      if (target.current) return [200, git()!];
      if (target.worktree) return [409, { error: `${branch} is checked out in ${target.worktree}`, worktree: target.worktree }];
      if (working.size) return [409, { error: `${Who()} is working on a file` }];
      const failed = repo.switchTo(branch);
      if (failed) return [409, { error: failed }];
      // What the review listed belongs to the branch it was on: start the committed set over from
      // what git reports here, so a file committed there does not show as committed here.
      seen.clear();
      list();
      saveState();
      return [200, git()!];
    },
    // A new markdown file `name`.<ext> in `dir` (a folder under the root, '' for the root). Turns the type on so it lists.
    'POST /api/create': (_, { ext, dir = '', name }) => {
      if (ext !== 'md' && ext !== 'mdx') return [400, { error: 'ext is md or mdx' }];
      const base = typeof name === 'string' ? name.trim().replace(/\.mdx?$/i, '') : '';
      if (!base || /[\\/]/.test(base) || base.startsWith('.')) return [400, { error: 'name is a file name, without a folder' }];
      let at: string;
      try { at = realpathSync(resolve(top, String(dir))); } catch { return [404, { error: 'no such folder' }]; }
      const folder = relative(top, at).split(sep).join('/');
      if (folder.startsWith('..') || folder === '.git' || folder.startsWith('.git/') || !statSync(at).isDirectory()) return [400, { error: 'folder is inside the root' }];
      const rel = `${folder ? folder + '/' : ''}${base}.${ext}`;
      if (existsSync(join(top, rel))) return [409, { error: `${rel} already exists` }];
      write(rel, `# ${base}\n\n`);
      enableTypeFor(rel);
      return [200, { path: rel }];
    },
    'GET /api/settings': () => [200, current],
    // A partial merge. Keys this run got from options (--scope, --exclude) give way to the user's
    // choice. Types, exclude, scope and base apply on the next list(), which every request runs.
    'POST /api/settings': (_, body) => {
      try { stored = mergeSettings(stored, body); } catch (error) { return [400, { error: (error as Error).message }]; }
      for (const key of Object.keys(body)) delete overrides[key as keyof Settings];
      saveSettings(dir, stored);
      current = mergeSettings(stored, overrides);
      return [200, current];
    },
  };

  // A file under uiDir, or null. `/` is index.html.
  function asset(pathname: string) {
    if (!uiDir) return null;
    let rel;
    try { rel = decodeURIComponent(pathname); } catch { return null; }
    const abs = resolve(uiDir, `.${rel === '/' ? '/index.html' : rel}`);
    if (!abs.startsWith(uiDir + sep)) return null;
    try { return statSync(abs).isFile() ? abs : null; } catch { return null; }
  }

  const handle = (req: IncomingMessage, res: ServerResponse) => {
    const { pathname, searchParams } = new URL(req.url ?? '/', 'http://x');
    const local = req.socket.localPort;
    const reply = (status: number, body?: string | Buffer, headers: Record<string, string> = {}) =>
      res.writeHead(status, { 'cache-control': 'no-store', ...headers }).end(body);
    const json = ([status, body]: Result) => reply(status, JSON.stringify(body), { 'content-type': 'application/json' });

    // A page on another site that rebinds its DNS to loopback still sends its own name here.
    if (![`127.0.0.1:${local}`, `localhost:${local}`].includes(req.headers.host ?? '')) return reply(403);

    if (!pathname.startsWith('/api/')) {
      if (req.method !== 'GET') return reply(404);
      // HTML files load into their frame from here: a document of its own runs its scripts under no policy but
      // the browser's, and its relative links resolve beside it. Any file under the root, read-only; a rejected
      // file shows what was rejected.
      if (pathname.startsWith('/raw/')) {
        let rel;
        try { rel = decodeURIComponent(pathname.slice(5)); } catch { return reply(404); }
        const abs = resolve(top, rel);
        if (!abs.startsWith(top + sep) || abs.startsWith(join(top, '.git') + sep)) return reply(404);
        let body: string | Buffer | undefined = rejected.get(relative(top, abs).split(sep).join('/'))?.text;
        if (body == null) try { if (statSync(abs).isFile()) body = readFileSync(abs); } catch {}
        if (body == null) return reply(404);
        return reply(200, body, { 'content-type': TYPES[extname(abs).toLowerCase()] ?? 'application/octet-stream' });
      }
      const file = asset(pathname);
      if (file) return reply(200, readFileSync(file), { 'content-type': TYPES[extname(file).toLowerCase()] ?? 'application/octet-stream', 'content-security-policy': CSP });
      if (pathname === '/' && !uiDir) return reply(404, 'No UI is built for this server; it answers /api/ only. Pass --ui <dir>.\n', { 'content-type': 'text/plain; charset=utf-8' });
      return reply(404);
    }

    const key = `${req.method} ${pathname}`;
    const route = routes[key];
    if (!route) return reply(404);
    if (source.kind !== 'git' && key in GIT_ONLY) return json(NOT_GIT(GIT_ONLY[key]));
    // A route that throws (say, a listed file vanished or is a dangling link) answers 500 instead of
    // taking the server down.
    const run = (body?: unknown) => { try { json(route(searchParams, body, req)); } catch (error) { json([500, { error: (error as Error).message }]); } };
    if (req.method === 'GET') return run();

    // Mutating routes: same origin only (the CLI sends the origin it was given), JSON only.
    if (req.headers.origin !== `http://${req.headers.host}`) return reply(403);
    if (!/^application\/json\b/i.test(req.headers['content-type'] ?? '')) return reply(415);
    const chunks: Buffer[] = [];
    let bytes = 0;
    req.on('data', (chunk: Buffer) => {
      bytes += chunk.length;
      if (bytes <= MAX_BYTES) chunks.push(chunk);
    });
    req.on('end', () => {
      if (bytes > MAX_BYTES) return reply(413);
      let body;
      try { body = JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch { return reply(400); }
      if (body === null || typeof body !== 'object' || Array.isArray(body)) return reply(400);
      run(body);
    });
  };
  // A request that throws outside a route answers 500 instead of ending the process and dropping
  // every lock with it.
  const server = createServer((req, res) => {
    try { handle(req, res); } catch { if (!res.headersSent) res.writeHead(500).end(); }
  });
  const record: () => ServerRecord = () => ({ port: port(), pid: process.pid, startedAt: new Date().toISOString(), by: o.by ?? 'cli' });
  server.on('listening', () => writeFileSync(files.server, JSON.stringify(record())));
  // Only our own record: with --force a second server may have written its own since.
  const forget = () => { try { if (JSON.parse(readFileSync(files.server, 'utf8')).port === port()) rmSync(files.server); } catch {} };

  return {
    server, info, list, tick, git, enableTypeFor,
    settings: () => current,
    close: () => new Promise<void>((ok) => { forget(); server.close(() => ok()); server.closeAllConnections(); }),
  };
}

/** The server whose server.json is in `stateDir`, while its pid lives and its port answers for this root and kind (pids get reused). */
async function recordIn(stateDir: string, top: string, kind: SourceKind): Promise<ServerRecord | null> {
  let r: ServerRecord;
  try { r = JSON.parse(readFileSync(join(stateDir, 'server.json'), 'utf8')); } catch { return null; }
  if (!alive(r.pid)) return null;
  const answer = await call(r.port, 'GET', '/api/source').catch(() => null);
  return answer?.status === 200 && answer.body?.root === top && (answer.body.kind ?? 'git') === kind ? r : null;
}

/** The server running on the repository `root` is in, else on the folder `root` names or the nearest folder above it. null when none. */
export async function running(root: string): Promise<ServerRecord | null> {
  const abs = resolve(root);
  try {
    const source = openSource(abs);
    const r = await recordIn(source.stateDir, source.root, 'git');
    if (r) return r;
  } catch {}
  let dir: string;
  try { dir = realpathSync(statSync(abs).isDirectory() ? abs : dirname(abs)); } catch { return null; }
  for (;;) {
    const r = await recordIn(folderStateDir(dir), dir, 'folder');
    if (r || dirname(dir) === dir) return r;
    dir = dirname(dir);
  }
}

/** Bind on 127.0.0.1. `port` 0 picks a free one. Resolves once listening; runs the quiet-release tick.
 * Throws when a server already runs on this repository or folder, unless `force`. */
export async function serve(options: AppOptions & { port?: number; force?: boolean }) {
  const at = options.force ? null : sourceFor(resolve(options.root), options.folder);
  const other = at && await recordIn(at.stateDir, at.root, at.kind);
  if (other) {
    throw new Error(`Trove is already serving this ${at.kind === 'git' ? 'repository' : 'folder'} at http://127.0.0.1:${other.port} (${other.by === 'desktop' ? 'desktop app' : 'trove serve'}).\n`
      + `Attach with: trove attach --port ${other.port} --agent claude. Pass --force to start another.`);
  }
  const app = createApp(options);
  await new Promise<void>((ok, fail) => {
    app.server.once('error', fail).listen(options.port ?? 0, '127.0.0.1', () => { app.server.off('error', fail); ok(); });
  });
  const timer = setInterval(() => app.tick(), 1000).unref();
  app.server.on('close', () => clearInterval(timer));
  const port = (app.server.address() as AddressInfo).port;
  return { app, port, url: `http://127.0.0.1:${port}` };
}

/** One small HTTP client for done/ask/reply and the selftest. Sets Origin itself, as only a non-browser can. */
export function call(port: number, method: 'GET' | 'POST', path: string, body?: unknown, headers: Record<string, string> = {}): Promise<{ status: number; body: any }> {
  return new Promise((ok, fail) => {
    const req = request(
      { host: '127.0.0.1', port, method, path, headers: { 'content-type': 'application/json', origin: `http://127.0.0.1:${port}`, ...headers } },
      (res) => {
        let text = '';
        res.setEncoding('utf8').on('data', (c) => (text += c)).on('end', () => {
          let parsed = null;
          try { parsed = text ? JSON.parse(text) : null; } catch { parsed = text; }
          ok({ status: res.statusCode ?? 0, body: parsed });
        });
      }
    );
    req.on('error', fail).end(body === undefined ? undefined : JSON.stringify(body));
  });
}
