import { expect, test, vi } from 'vitest';
import { Terminal } from '@xterm/headless';
import { isReply, osc9, osc9Kind, quiet, screenText } from './osc';

test('osc9 finds notifications, ended by BEL or ST, and passes over progress and other output', () => {
  expect(osc9('a\x1b]9;Approval requested: ls\x07b\x1b]9;Agent turn complete\x1b\\c\x1b]9;4;1;50\x07\x1b]0;title\x07')).toEqual({
    texts: ['Approval requested: ls', 'Agent turn complete'], carry: '' });
});

test('osc9 carries a sequence a chunk cut short into the next', () => {
  let r = osc9('out\x1b]9;Codex wants');
  expect(r).toEqual({ texts: [], carry: '\x1b]9;Codex wants' });
  r = osc9(' to edit a.md\x1b', r.carry);
  expect(r.texts).toEqual([]);
  expect(osc9('\\more', r.carry)).toEqual({ texts: ['Codex wants to edit a.md'], carry: '' });
  for (const cut of ['\x1b', '\x1b]', '\x1b]9']) expect(osc9(`done${cut}`).carry).toBe(cut);
  expect(osc9(';hi\x07', osc9('x\x1b]9').carry).texts).toEqual(['hi']);
  expect(osc9('\x1b[0m').carry).toBe('');
});

test('osc9Kind: an approval is a permission prompt, anything else a finished turn', () => {
  expect(['Approval requested: rm -rf build', 'Codex wants to edit 3 files', 'Claude needs your permission to use Bash', 'Fixed the intro.'].map(osc9Kind))
    .toEqual(['permission', 'permission', 'permission', 'idle']);
});

test('screenText reads the drawn screen, a partial redraw included, and quiet fires once output stops', async () => {
  const term = new Terminal({ cols: 60, rows: 12, allowProposedApi: true });
  const write = (d: string) => new Promise<void>((ok) => term.write(d, ok));
  // Claude Code's folder trust screen, cut down from a real capture: each word placed with CSI G, in raw mode.
  await write('\x1b7\x1b[r\x1b8\x1b[?25l\r\n\x1b[38;5;220m────────\x1b[39m\r\n\x1b[2G\x1b[1mAccessing\x1b[12Gworkspace:\x1b[22m\r\n'
    + '\x1b[2GIs\x1b[5Gthis\x1b[10Ga\x1b[12Gproject\x1b[20Gyou\x1b[24Gtrust?\r\n'
    + '\x1b[2G\x1b]8;id=x;https://code.claude.com/docs/en/security\x07Security guide\x1b]8;;\x07\r\n'
    + '\x1b[2G\x1b[38;5;153m❯\x1b[4GNo,\x1b[8Gexit\x1b[39m\r\n\x1b[4GYes,\x1b[9GI\x1b[11Gtrust\x1b[17Gthis\x1b[22Gfolder\r\n'
    + '\x1b[2Genter to confirm\x1b[>0q\x1b[?u\x1b[c');
  expect(screenText(term)).toBe('Accessing workspace:\nIs this a project you trust?\nSecurity guide\n❯ No, exit\nYes, I trust this folder\nenter to confirm');
  // Down arrow: only the two choices are redrawn, from two lines up, with a charset switch.
  await write('\x1b[2A\r\x1b[2K\x1b(B\x0f\x1b[4GNo, exit\r\n\x1b[2K\x1b[2G❯\x1b[4GYes, I trust this folder\r\n');
  expect(screenText(term, 3)).toBe('No, exit\n❯ Yes, I trust this folder\nenter to confirm');

  vi.useFakeTimers();
  const fire = vi.fn();
  const q = quiet(3000, fire);
  q.poke();
  vi.advanceTimersByTime(2000);
  q.poke(); // more output: the wait starts over
  vi.advanceTimersByTime(2999);
  expect(fire).not.toHaveBeenCalled();
  vi.advanceTimersByTime(1);
  expect(fire).toHaveBeenCalledTimes(1);
  q.poke();
  q.stop();
  vi.advanceTimersByTime(5000);
  expect(fire).toHaveBeenCalledTimes(1);
  vi.useRealTimers();
});

test('isReply tells the terminal answering the agent from the user typing', () => {
  for (const d of ['\x1b[I', '\x1b[O', '\x1b[?1;2c', '\x1b[>0;276;0c', '\x1b[12;40R', '\x1b[?0u', '\x1bP>|xterm.js(6.0.0)\x1b\\', '\x1b[?1;2c\x1b[I'])
    expect(isReply(d), JSON.stringify(d)).toBe(true);
  for (const d of ['\r', '1', 'y', '\x1b', '\x1b[A', '\x1b[B', '\x1b[200~text\x1b[201~', '\x03'])
    expect(isReply(d), JSON.stringify(d)).toBe(false);
});
