#!/usr/bin/env node
// @ts-check
// trove: the CLI. `serve` runs the review server over a git repository, or a plain folder (a file opens its
// folder with the file selected); `attach` joins one that is already running (the desktop's); `done`, `say`, `ask`
// and `reply` are the agent's side of it; `--selftest` checks the engine end to end.
//
//   trove serve [--root <path>] [--folder] [--port 4824] [--exclude <glob>]... [--scope uncommitted|branch] [--base <ref>] [--ui <dir>] [--force]
//   trove attach [--root <repo> | --port N] [--agent claude|codex|other] | detach [--root <repo> | --port N] | info [--root <repo> | --port N]
//   trove done <file> [--note "<markdown>" | --note -] [--root <repo> | --port N]
//   trove say "<markdown>" | say - [--file <path>]... [--re <entry id>] [--root <repo> | --port N]   (-: the text from stdin)
//   trove ask "<question>" | reply "<summary>" | ask --clear [--root <repo> | --port N]
//   trove signal permission|question|idle|working|notification|prompt|tool|step|step-failed|failed [--port N]   (the plugin's hooks; stdin: the hook's JSON)
// Without --port these find the server running on --root's repository, else on its folder or the nearest one above
// (default: the current directory). --folder serves a folder inside a repository as a folder: no git writes.
//   trove --selftest
import { existsSync, readFileSync, realpathSync, statSync } from 'node:fs';
import { basename, dirname, join, relative, resolve, sep } from 'node:path';
import { text as stdin } from 'node:stream/consumers';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { call, running, selftest, serve } from '@trove/core';

const USAGE = 'usage: trove serve [--root <path>] [--folder] [--port 4824] [--exclude <glob>]... [--scope uncommitted|branch] [--base <ref>] [--ui <dir>] [--force]'
  + ' | attach [--root <repo> | --port N] [--agent claude|codex|other] | detach [--root <repo> | --port N] | info [--root <repo> | --port N]'
  + ' | done <file> [--note "<markdown>" | --note -] [--root <repo> | --port N] | say "<markdown>" | say - [--file <path>]... [--re <entry id>] [--root <repo> | --port N] | ask "<question>" | reply "<summary>" | ask --clear [--root <repo> | --port N] | --selftest';
const here = dirname(fileURLToPath(import.meta.url));

// How the agent should call this binary back: `trove` when it runs from PATH (an npm bin link),
// else node and the absolute path of the running file (the bundle, or bin/ in the workspace).
const invoked = () => {
  const script = process.argv[1] ?? '';
  if (basename(script) === 'trove') return 'trove';
  const path = realpathSync(script);
  return /[\s'"$`\\]/.test(path) ? `node '${path.replaceAll("'", String.raw`'\''`)}'` : `node ${path}`; // a path with spaces is quoted for the shell
};

// The built UI: a ui/ folder next to the running file (the plugin and npm layouts), else the
// workspace's packages/ui/dist, else none (the API only).
const defaultUi = () => [join(here, 'ui'), resolve(here, '../../ui/dist')].find((d) => existsSync(join(d, 'index.html'))) ?? null;

// The line `serve`, `attach` and `info` print, read from the running server so the three always agree.
// The done command is this binary's own, whoever started the server. `file`: the page opens on it.
async function firstLine(/** @type {number} */ port, /** @type {string | null} */ file = null) {
  const [source, files] = await Promise.all(['/api/source', '/api/files'].map((p) => call(port, 'GET', p)));
  const folder = source.body?.kind === 'folder';
  const git = folder ? null : await call(port, 'GET', '/api/git');
  if ([source, files, git ?? source].some((r) => r.status !== 200) || !source.body?.eventsLog) throw new Error(`port ${port} is not a Trove server`);
  const queued = files.body.files.filter((/** @type {{staged: boolean}} */ f) => !f.staged).length;
  // A folder has no review: its files are edited in place.
  const what = git ? `reviewing ${queued} files on ${git.body.branch ?? git.body.head}${git.body.worktree && !git.body.worktree.main ? ` (${git.body.worktree.name})` : ''}`
    : `editing ${files.body.files.length} files in ${source.body.name}`;
  return `${what} at http://127.0.0.1:${port}${file ? `/?file=${encodeURIComponent(file)}` : ''}; notices in ${source.body.eventsLog}; after each file run: ${invoked()} done <file> --port ${port}`;
}

/**
 * What Claude Code's turn ended with, from a Stop hook's input: its last message, else the transcript's last text after
 * the prompt (none when the turn only ran tools). Chat shows it, since the answer is otherwise only in the terminal.
 */
function lastReply(/** @type {any} */ input) {
  if (typeof input.last_assistant_message === 'string') return input.last_assistant_message;
  if (typeof input.transcript_path !== 'string') return undefined;
  /** @type {string[]} */
  let lines;
  try { lines = readFileSync(input.transcript_path, 'utf8').trimEnd().split('\n'); } catch { return undefined; } // ponytail: whole file per turn; tail-read if transcripts get huge
  for (let i = lines.length - 1; i >= 0; i--) {
    /** @type {any} */
    let e;
    try { e = JSON.parse(lines[i]); } catch { continue; }
    const c = e.message?.content;
    if (e.type === 'user' && !e.isMeta && (typeof c === 'string' || c?.some?.((/** @type {any} */ b) => b.type === 'text'))) return undefined;
    if (e.type === 'assistant' && Array.isArray(c)) {
      const t = c.filter((b) => b.type === 'text').map((b) => b.text).join('\n').trim();
      if (t) return t;
    }
  }
  return undefined;
}

const QUIET = new Set(['TodoWrite', 'ToolSearch', 'Monitor', 'TaskOutput', 'TaskCreate', 'TaskUpdate', 'TaskList', 'TaskGet']); // the agent's bookkeeping, not work to show
const lines = (/** @type {unknown} */ t) => (typeof t === 'string' && t ? t.split('\n').length : 0);

/** A PostToolUse hook's input as one Activity step: the tool, what it acted on, and an edit's lines; null for bookkeeping. */
function stepOf(/** @type {any} */ input) {
  const tool = input.tool_name, i = input.tool_input ?? {};
  if (typeof tool !== 'string' || QUIET.has(tool)) return null;
  if (tool === 'Bash' && /trove\.mjs|\btrove (attach|info|done|say|signal)\b/.test(String(i.command))) return null;
  const file = i.file_path ?? i.notebook_path;
  const inside = typeof file === 'string' && typeof input.cwd === 'string' ? relative(input.cwd, file) : '';
  const text = String((typeof file === 'string' ? (inside && !inside.startsWith('..') ? inside : basename(file)) : null) ?? i.command ?? i.pattern ?? i.url ?? i.query ?? i.description ?? i.skill ?? i.questions?.[0]?.question ?? '').split('\n')[0];
  const edits = tool === 'MultiEdit' && Array.isArray(i.edits) ? i.edits : tool === 'Edit' ? [i] : null;
  const diff = edits ? { added: edits.reduce((/** @type {number} */ n, /** @type {any} */ e) => n + lines(e.new_string), 0), removed: edits.reduce((/** @type {number} */ n, /** @type {any} */ e) => n + lines(e.old_string), 0) }
    : tool === 'Write' ? { added: lines(i.content) } : {};
  return { event: 'step', tool, text, ...diff, ...(typeof input.agent_id === 'string' ? { agent: String(input.agent_type ?? 'agent') } : {}), ...(typeof input.tool_use_id === 'string' ? { use: input.tool_use_id } : {}) };
}

/** Claude Code's own commands, which are not a turn of work: no row in Activity. */
const HOUSEKEEPING = /^\/(login|logout|clear|exit|quit|help|status|model|config|resume|cost|doctor|permissions|hooks|mcp|plugin|theme|compact|context|memory|usage|agents|add-dir|export|ide|vim|rewind|fast|effort|stats|tasks|skills|output-style|statusline|upgrade|terminal-setup|release-notes|bug|feedback|rename|copy)(?=\s|$)/;

// A Claude Code Notification's type -> what the page shows; other types are not signals.
const NOTIFIED = { permission_prompt: 'permission', elicitation_dialog: 'question', elicitation_url_dialog: 'question', agent_needs_input: 'question', idle_prompt: 'idle' };

/**
 * `signal <kind>`, run by the plugin's hooks in every Claude Code session, Trove or not: tells a Trove server what
 * that session is doing. The server is TROVE_PORT (set on the agent the desktop starts in its terminal) or --port,
 * else the one serving the session's folder; the server keeps only the attached session's reports. Always exits 0
 * and prints nothing: a hook's output would reach the session, and most sessions have no Trove server.
 */
async function signal(/** @type {string | undefined} */ kind, /** @type {{root: string, port?: string}} */ values) {
  /** @type {any} */
  let input = {};
  if (!process.stdin.isTTY) {
    // A hook closes stdin after its JSON; anything else gets a second, then is let go.
    const text = await Promise.race([stdin(process.stdin).catch(() => ''), new Promise((ok) => setTimeout(ok, 1000, '').unref())]);
    process.stdin.destroy();
    try { input = JSON.parse(String(text)) ?? {}; } catch {}
  }
  // AskUserQuestion's prompt is a question, not a permission.
  const what = kind === 'notification' ? NOTIFIED[/** @type {keyof typeof NOTIFIED} */ (input.notification_type)] : kind === 'permission' && input.tool_name === 'AskUserQuestion' ? 'question' : kind;
  if (!['permission', 'question', 'idle', 'working', 'prompt', 'tool', 'step', 'step-failed', 'failed', 'ended', 'compacting', 'compacted'].includes(what ?? '')) return;
  // Trove's own terminal names its server; any other session (a terminal app, the Claude desktop app) finds the one
  // serving its folder, and the server keeps only the session that attached (found).
  const pinned = Number(values.port) || Number(process.env.TROVE_PORT);
  const root = process.env.CLAUDE_PROJECT_DIR || (typeof input.cwd === 'string' ? input.cwd : '');
  const port = pinned || (root ? (await running(root).catch(() => null))?.port : 0);
  if (!port) return;
  // session: which Claude session this is, so the server keeps to the one attached and drops other sessions in the folder.
  const post = (/** @type {string} */ path, /** @type {object} */ body) =>
    call(port, 'POST', path, { ...body, ...(typeof input.session_id === 'string' ? { session: input.session_id } : {}), ...(pinned ? {} : { found: true }) });
  // SessionEnd: /clear and /resume carry on in a new session, so only a real exit or sign-out ends the attached one.
  if (what === 'ended') { if (input.reason !== 'clear' && input.reason !== 'resume') await post('/api/signal', { kind: 'ended', text: String(input.reason ?? 'other') }); return; }
  // PreCompact / PostCompact: a compaction runs for a while with no tool calls, so it shows as a step in flight.
  if (what === 'compacting' || what === 'compacted') {
    const use = `compact:${input.session_id ?? ''}`;
    await post('/api/turn', { event: what === 'compacting' ? 'start' : 'step', tool: 'Compact', text: input.trigger === 'auto' ? 'automatic' : '', use });
    return;
  }
  if (what === 'step') { const step = stepOf(input); if (step) await post('/api/turn', step); return; }
  if (what === 'tool') { const step = stepOf(input); if (step) await post('/api/turn', { event: 'start', tool: step.tool, text: step.text, ...(step.use ? { use: step.use } : {}), ...(step.agent ? { agent: step.agent } : {}) }); return; }
  if (what === 'step-failed') {
    const step = stepOf(input);
    const error = (typeof input.error === 'string' ? input.error.trim().split('\n')[0] : '') || (input.is_interrupt === true ? 'interrupted' : '');
    if (step) await post('/api/turn', { event: 'step', tool: step.tool, text: step.text, failed: true, ...(error ? { error } : {}), ...(step.agent ? { agent: step.agent } : {}), ...(step.use ? { use: step.use } : {}) });
    return;
  }
  if (what === 'prompt') {
    if (typeof input.prompt === 'string' && input.prompt.trim() && !HOUSEKEEPING.test(input.prompt.trim())) await post('/api/turn', { event: 'prompt', text: input.prompt });
    await post('/api/signal', { kind: 'working' });
    return;
  }
  if (what === 'failed') {
    const reply = lastReply(input);
    // error is the category (rate_limit); error_details says what happened (429 Too Many Requests).
    const error = [input.error, input.error_details].filter((x) => typeof x === 'string' && x.trim()).join(': ') || 'error';
    await post('/api/signal', { kind: 'idle', end: true, error, ...(reply ? { reply } : {}) });
    return;
  }
  // AskUserQuestion: every question it asks, one per line.
  const asked = Array.isArray(input.tool_input?.questions) ? input.tool_input.questions.map((/** @type {any} */ q) => q?.question).filter((/** @type {unknown} */ q) => typeof q === 'string' && q.trim()).join('\n') : '';
  // A permission prompt: the tool, then on the next line what it would do (a Bash command whole, else the step's text).
  const detail = asked || typeof input.tool_name !== 'string' ? '' : typeof input.tool_input?.command === 'string' ? input.tool_input.command.trim() : stepOf(input)?.text ?? '';
  const text = asked || (typeof input.tool_name === 'string' ? (detail ? `${input.tool_name}\n${detail}` : input.tool_name) : typeof input.message === 'string' ? input.message : undefined);
  const end = kind === 'idle'; // the Stop hook: the turn is over, with its answer
  const reply = end ? lastReply(input) : undefined;
  // notice: a Notification, whose generic message must not replace the prompt's own text.
  await post('/api/signal', { kind: what, ...(text ? { text } : {}), ...(end ? { end } : {}), ...(reply ? { reply } : {}), ...(kind === 'notification' ? { notice: true } : {}) });
}

async function main() {
  const [command, ...args] = process.argv.slice(2);
  if (command === '--selftest') {
    await selftest();
    console.log('selftest ok');
    return;
  }
  const { values, positionals } = parseArgs({
    args,
    allowPositionals: true,
    options: {
      root: { type: 'string', default: '.' }, port: { type: 'string' }, force: { type: 'boolean' }, folder: { type: 'boolean' }, exclude: { type: 'string', multiple: true },
      scope: { type: 'string' }, base: { type: 'string' }, ui: { type: 'string' }, clear: { type: 'boolean' }, agent: { type: 'string', default: 'claude' },
      note: { type: 'string' }, file: { type: 'string', multiple: true }, re: { type: 'string' },
    },
  });
  if (command === 'signal') return signal(positionals[0], values).catch(() => {});
  // serve binds 4824 by default; the other commands go to --port, else the desktop window's server that started this
  // agent (TROVE_PORT: right even when it serves a folder inside the repository --root names), else --root's.
  const finds = ['attach', 'detach', 'info', 'done', 'say', 'ask', 'reply'].includes(command);
  const port = values.port ? Number(values.port) : finds ? Number(process.env.TROVE_PORT) || (await running(values.root))?.port : 4824;
  if (port === undefined) {
    console.log(`nothing is serving ${resolve(values.root)}: start one with trove serve, or pass --port`);
    process.exitCode = 1;
    return;
  }
  const failed = (/** @type {Error} */ e) => ({ status: 0, body: { error: e.message } });
  if ((command === 'ask' || command === 'reply') && (positionals[0] || values.clear)) {
    const kind = command === 'reply' ? 'reply' : 'question';
    const r = await call(port, 'POST', '/api/ask', { text: values.clear ? '' : positionals.join(' '), kind }).catch(failed);
    console.log(r.status === 200 ? (r.body.question ? `the page shows your ${kind} is waiting` : 'cleared') : `${command} failed: ${r.body?.error ?? r.status}`);
    process.exitCode = r.status === 200 ? 0 : 1;
    return;
  }
  // A path as the server takes it: absolute when it exists from here, so any working directory works.
  const pathOf = (/** @type {string} */ p) => (existsSync(p) ? resolve(p) : p);
  if (command === 'done' && positionals[0]) {
    const note = values.note === '-' ? await stdin(process.stdin) : values.note;
    const r = await call(port, 'POST', '/api/release', { path: pathOf(positionals[0]), ...(note ? { note } : {}) }).catch(failed);
    const noted = note ? ', with your note in History' : '';
    console.log(r.status === 200 ? (r.body.released ? `released ${positionals[0]}${noted}` : `${positionals[0]} was not locked${noted}`) : `done failed: ${r.body?.error ?? r.status}`);
    process.exitCode = r.status === 200 ? 0 : 1;
    return;
  }
  if (command === 'say' && positionals.length) {
    const text = positionals.join(' ') === '-' ? await stdin(process.stdin) : positionals.join(' ');
    const r = await call(port, 'POST', '/api/message', { text, from: 'agent', paths: (values.file ?? []).map(pathOf), ...(values.re ? { re: values.re } : {}) }).catch(failed);
    console.log(r.status === 200 ? `message ${r.body.id} is in History` : `say failed: ${r.body?.error ?? r.status}`);
    process.exitCode = r.status === 200 ? 0 : 1;
    return;
  }
  if (command === 'attach' || command === 'detach' || command === 'info') {
    if (command === 'attach' && !['claude', 'codex', 'other'].includes(values.agent)) {
      console.log(USAGE);
      process.exitCode = 1;
      return;
    }
    try {
      let token = '';
      if (command !== 'info') {
        const session = command === 'attach' ? process.env.CLAUDE_CODE_SESSION_ID : undefined; // Claude Code sets it for its tools
        const r = await call(port, 'POST', '/api/agent', { id: command === 'attach' ? values.agent : null, ...(session ? { session } : {}) });
        if (r.status !== 200) throw new Error(`port ${port} is not a Trove server`);
        token = r.body?.token ?? '';
      }
      console.log(command === 'detach' ? `detached from port ${port}` : `${token ? `attached as ${token}; ` : ''}${await firstLine(port)}`);
    } catch (/** @type {any} */ error) {
      console.log(error.code === 'ECONNREFUSED' ? `nothing is serving on port ${port}: start one with trove serve, or pass the right --port` : `${command} failed: ${error.message}`);
      process.exitCode = 1;
    }
    return;
  }
  if (command !== 'serve' || (values.scope && !['uncommitted', 'branch'].includes(values.scope))) {
    console.log(USAGE);
    process.exitCode = 1;
    return;
  }
  const cmd = invoked();
  const root = resolve(values.root);
  try {
    const { app, port: bound } = await serve({
      root, folder: values.folder, port, force: values.force, by: 'cli', exclude: values.exclude, scope: /** @type {'uncommitted' | 'branch' | undefined} */ (values.scope), base: values.base,
      uiDir: values.ui ? resolve(values.ui) : defaultUi(),
      doneCommand: (p) => `${cmd} done <file> --port ${p}`,
    });
    // A file as --root: the printed address opens the page on it.
    const file = statSync(root).isFile() ? relative(app.info().root, realpathSync(root)).split(sep).join('/') : null;
    console.log(await firstLine(bound, file));
  } catch (/** @type {any} */ error) {
    console.log(error.code === 'EADDRINUSE' ? `port ${port} is busy: another session is probably serving. Stop it, or pass --port.`
      : /^(not a git repository|Trove is already serving)/.test(error.message) ? error.message : `server failed: ${error.message}`);
    process.exitCode = 1;
  }
}

main();
