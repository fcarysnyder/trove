// Activity's model: the server's append-only log folded into the agent's turns. A turn starts with a prompt typed in
// the terminal or a batch of comments, collects each tool call, and ends with the agent's last message. A batch sent
// while the agent is busy waits as queued until the agent's next step.
import type { Activity } from '@trove/core/types';

/** What started a row: typed in the terminal, Add to agent, a Comment or Explain batch, the user's own edit, or the agent alone. */
export type Source = 'chat' | 'quote' | 'comment' | 'explain' | 'edit' | 'agent';
export interface Step { id: string; tool: string; text: string; at: string; added?: number; removed?: number; failed?: boolean; error?: string; agent?: string }
export interface Turn {
  type: 'turn'; id: string; title: string; at: string; endedAt?: string;
  source: Source; file?: string; // file: the doc an `edit` row opens
  state: 'queued' | 'running' | 'done' | 'failed';
  result?: string; error?: string; steps: Step[]; paths: string[]; batch?: Activity;
}
export interface Divider { type: 'divider'; id: string; at: string; text: string; login?: boolean; resolved?: boolean; link?: 'connecting' | 'connected' | 'disconnected' }
export type FeedItem = Turn | Divider;

/** The prompt Trove starts its agent with: setup, not a turn of work. */
const ATTACH = /^Start the markdown-editor skill attached/;
/** What Claude Code feeds itself as a prompt: a background task's notice, not words the user typed. */
const NOTICE = /^<(task-notification|system-reminder|local-command|command-)/;
/** Claude Code's own commands (/login, /clear…): not a turn of work. Recorded before the hooks skipped them. */
const HOUSEKEEPING = /^\/(login|logout|clear|exit|quit|help|status|model|config|resume|cost|doctor|permissions|hooks|mcp|plugin|theme|compact|context|memory|usage|agents|add-dir|export|ide|vim|rewind|fast|effort|stats|tasks|skills|output-style|statusline|upgrade|terminal-setup|release-notes|bug|feedback|rename|copy)(?=\s|$)/;
/** What Add to agent pastes: `path:`, the quoted lines, then whatever the user typed. */
const QUOTED = /^([^\n]+):\n((?:> .*(?:\n|$))+)\s*([\s\S]*)$/;
const base = (p: string) => p.split('/').at(-1) ?? p;
const EDITS = new Set(['Edit', 'MultiEdit', 'Write', 'NotebookEdit']);

export function turnsOf(entries: Activity[]): FeedItem[] {
  const out: FeedItem[] = [];
  const queued: Turn[] = [];
  let open: Turn | null = null;
  let setup = false; // inside the attach prompt's turn
  // The attach prompt's one row: Connecting while the skill sets up, then connected once it ends having attached.
  let setting: (Divider & { who?: string }) | null = null;
  const settled = () => {
    if (setting?.who) Object.assign(setting, { link: 'connected', text: `${setting.who} connected to Trove` });
    else if (setting) out.splice(out.indexOf(setting), 1); // ended without attaching (signed out, say)
    setting = null;
  };
  let signedOut: Divider | null = null; // the last sign-out, until the agent works or attaches again
  const make = (e: Activity, title: string, state: Turn['state'], source: Source = 'agent') => {
    const t: Turn = { type: 'turn', id: e.id, title, at: e.at, state, source, steps: [], paths: [] };
    out.push(t);
    return t;
  };
  const close = (t: Turn, at: string) => { t.state = 'done'; t.endedAt = at; };
  const touch = (t: Turn, p: string) => { if (!t.paths.includes(p)) t.paths.push(p); };
  const turns = () => out.filter((x): x is Turn => x.type === 'turn');
  const divider = (e: Activity, text: string) => {
    const d: Divider = { type: 'divider', id: e.id, at: e.at, text };
    const last = out.at(-1);
    if (last?.type === 'divider' && !last.login) out[out.length - 1] = d; else out.push(d); // repeated attach lines fold; a sign-out stays
  };

  for (const e of entries) {
    if (signedOut && (e.kind === 'prompt' || e.kind === 'step' || e.kind === 'attach')) { signedOut.resolved = true; signedOut.text = signedOut.text.replace(' needs you to sign in', ' was signed out'); signedOut = null; }
    if (e.kind === 'prompt' && HOUSEKEEPING.test(e.text.trim())) continue;
    // A background task woke the agent (the events log tail with a batch): the work belongs to that batch, not a prompt.
    if (e.kind === 'prompt' && NOTICE.test(e.text.trim())) { if (open) { close(open, e.at); open = null; } continue; }
    if (e.kind === 'prompt') {
      if (open) close(open, e.at);
      setup = ATTACH.test(e.text);
      settled();
      if (setup) { setting = { type: 'divider', id: e.id, at: e.at, text: 'Connecting to Trove', link: 'connecting' }; out.push(setting); }
      const q = setup ? null : QUOTED.exec(e.text);
      open = setup ? null : q ? make(e, q[3]!.trim() || `Quote from ${base(q[1]!)}`, 'running', 'quote') : make(e, e.text, 'running', 'chat');
    } else if (e.kind === 'batch') {
      const n = e.comments ?? 0;
      const files = e.paths ?? [];
      const where = files.length === 1 ? base(files[0]!) : `${files.length} files`;
      const explain = n > 0 && e.explains === n;
      const t = make(e, explain ? `Explain in ${where}` : `${n} ${n === 1 ? 'comment' : 'comments'} on ${where}`, 'queued', explain ? 'explain' : 'comment');
      t.batch = e;
      t.paths = [...(e.paths ?? [])];
      queued.push(t);
    } else if (e.kind === 'step') {
      if (setup) continue;
      // A step with no prompt before it: a /compact typed in the terminal (the hooks skip the command itself), else work the agent began alone.
      if (!open) { open = queued.shift() ?? make(e, e.tool === 'Compact' ? 'Compacted the conversation' : 'Claude worked', 'running'); open.state = 'running'; }
      open.steps.push({ id: e.id, tool: e.tool ?? 'Tool', text: e.text, at: e.at, added: e.added, removed: e.removed, failed: e.failed, error: e.error, agent: e.agent });
      if (e.tool && EDITS.has(e.tool) && e.text && !e.failed) touch(open, e.text);
    } else if (e.kind === 'end') {
      if (setup) { setup = false; settled(); continue; }
      if (open) { if (e.body) open.result = e.body; close(open, e.at); if (e.error) { open.state = 'failed'; open.error = e.error; } open = null; }
    } else if (e.kind === 'release') {
      const q = queued.findIndex((t) => t.paths.includes(e.text));
      const waiting = q >= 0 ? queued[q]! : null;
      const t: Turn = waiting ?? open ?? turns().findLast((x) => x.paths.includes(e.text)) ?? make(e, `Released ${e.text}`, 'done');
      t.steps.push({ id: e.id, tool: 'Released', text: e.text, at: e.at });
      touch(t, e.text);
      if (e.body && !t.result) t.result = e.body;
      // A queued batch is done once every file it was sent on is back, even inside another turn.
      if (waiting && waiting.paths.every((p) => waiting.steps.some((s) => s.tool === 'Released' && s.text === p))) { queued.splice(q, 1); close(waiting, e.at); }
    } else if (e.kind === 'message' || e.kind === 'question' || e.kind === 'reply') {
      const text = e.body ?? e.text;
      if (e.from === 'user') { // written before turns: a message from the old chat box
        if (open) { close(open, e.at); open = null; }
        make(e, text, 'done', 'chat').endedAt = e.at;
      } else {
        const last = turns().findLast((x) => x.source !== 'edit');
        const t = open ?? (last?.state === 'done' && !last.result ? last : null);
        if (t) t.result = text; else { make(e, firstLine(text), 'done').result = text; }
      }
    } else if (e.kind === 'edit') {
      const last = out.at(-1); // saving the same file again is the same row
      if (last?.type === 'turn' && last.file === e.text) last.at = e.at;
      else { const t = make(e, `Edited ${base(e.text)}`, 'done', 'edit'); t.file = e.text; t.endedAt = e.at; }
    } else if (e.kind === 'detach') {
      if (open) { close(open, e.at); open = null; }
      setup = false;
      settled();
      divider(e, `${e.text} disconnected`);
      (out.at(-1) as Divider).link = 'disconnected';
    } else if (e.kind === 'login') {
      signedOut = { type: 'divider', id: e.id, at: e.at, text: `${e.text.charAt(0).toUpperCase()}${e.text.slice(1)} needs you to sign in`, login: true };
      out.push(signedOut);
    }
    else if (e.kind === 'attach') {
      if (setting) setting.who = e.text; // the setup row says so when it ends
      else { divider(e, `${e.text} connected to Trove`); (out.at(-1) as Divider).link = 'connected'; }
    }
    else if (e.kind === 'event') divider(e, /^pr \w+(?: for \w+)?:/.test(e.text) ? 'Asked for a pull request' : e.text);
  }
  return out;
}

/** The first sentence of a result, without its markdown: the collapsed turn's one line. */
export const firstLine = (text: string) =>
  (text.split('\n').find((l) => l.trim()) ?? '').replace(/^[#>*\-\s]+/, '').replace(/[*`_]/g, '').split(/(?<=[.!?])\s/)[0]!.trim();
