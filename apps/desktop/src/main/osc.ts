// OSC 9 notifications in the agent terminal's output: `ESC ] 9 ; text` ended by BEL or `ESC \`. Codex's TUI sends
// them with `tui.notification_method = "osc9"`; Claude Code with its iTerm2 notification channel.

const START = '\x1b]9;';
const SEQ = /\x1b\]9;([^\x07\x1b]*)(?:\x07|\x1b\\)/g;

/** The notification texts in `chunk`, and what to carry into the next chunk: a sequence it cut short. */
export function osc9(chunk: string, carry = ''): { texts: string[]; carry: string } {
  const s = carry + chunk;
  const texts: string[] = [];
  let end = 0;
  for (const m of s.matchAll(SEQ)) {
    if (!/^\d+;/.test(m[1])) texts.push(m[1]); // `9;4;…` is ConEmu's progress bar, not a notification
    end = m.index + m[0].length;
  }
  const open = s.indexOf(START, end);
  if (open !== -1) return { texts, carry: s.length - open > 4096 ? '' : s.slice(open) };
  const k = [3, 2, 1].find((n) => s.length - end >= n && START.startsWith(s.slice(-n)));
  return { texts, carry: k ? s.slice(-k) : '' };
}

// ponytail: told apart by wording (Codex's "Approval requested: …", "Codex wants to edit …", Claude's "… needs your
// permission …"); everything else is a finished turn. Codex's hooks.json would say it outright, if this misreads.
export const osc9Kind = (text: string) => (/approval|permission|wants to/i.test(text) ? 'permission' : 'idle');

// A screen the agent waits on before its hooks run (folder trust, the bypass warning, MCP approval, sign-in): nothing
// reports it, so the terminal's own output is all there is. Claude Code places each word with a cursor move (CSI G).
const MOVE = /\x1b\[\d*[CG]/g;
const CODES = /\x1b\][^\x07\x1b]*(?:\x07|\x1b\\)|\x1b\[[0-9;?<>=]*[ -\/]*[@-~]|\x1b[^[\]]/g;

/**
 * The last `n` lines with text in `raw`, the terminal's recent output, escapes and rules dropped: what its screen asks.
 * ponytail: reads the stream, not a rendered screen, so a redraw that moves the cursor up can leave old lines in;
 * render with @xterm/headless if that shows.
 */
export function screenText(raw: string, n = 14): string {
  return raw.replace(MOVE, ' ').replace(CODES, '').split(/\r?\n|\r/).map((l) => l.replace(/\s+/g, ' ').trim())
    .filter((l) => l && !/^[─━═╭╮╰╯│┃\s]+$/.test(l)).slice(-n).join('\n');
}

/** Calls `fire` once output has stopped for `ms`; every `poke` (new output) starts the wait over. */
export function quiet(ms: number, fire: () => void): { poke: () => void; stop: () => void } {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const stop = () => clearTimeout(timer);
  return { poke: () => { stop(); timer = setTimeout(fire, ms); }, stop };
}

// What the terminal sends on its own rather than the user typing: focus in and out (CSI I / O, once the agent asks for
// focus events), and its answers to the agent's queries (device attributes, cursor position, keyboard protocol, version).
const REPLY = /^(?:\x1b\[[IO]|\x1b\[[?>=]?[\d;]*[cRun]|\x1bP[^\x1b]*\x1b\\|\x1b\][^\x07\x1b]*(?:\x07|\x1b\\))+$/;

/** Whether `data` written to the pty is only the terminal's own replies, not a keystroke. */
export const isReply = (data: string) => REPLY.test(data);
