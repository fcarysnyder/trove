import { contextBridge, ipcRenderer, webUtils } from 'electron';
import type { AgentMode, AgentTool, OpenRequest, TerminalApp, TroveBridge, UpdateState } from '@trove/core';

// invoke rejects with "Error invoking remote method '<channel>': Error: <message>"; the page shows <message>.
const invoke = (channel: string, ...args: unknown[]) => ipcRenderer.invoke(channel, ...args).catch((e: Error) => {
  throw new Error(e.message.replace(/^Error invoking remote method '[^']*': (?:Error: )?/, ''));
});

/** Subscribe to a main-process event; returns the unsubscribe. */
const on = <T>(channel: string, cb: (arg: T) => void) => {
  const h = (_e: unknown, arg: T) => cb(arg);
  ipcRenderer.on(channel, h);
  return () => { ipcRenderer.removeListener(channel, h); };
};

const trove: TroveBridge = {
  pickFolder: () => invoke('trove:pickFolder'),
  pickFile: () => invoke('trove:pickFile'),
  probe: (path: string) => invoke('trove:probe', path),
  open: (req: OpenRequest) => invoke('trove:open', req),
  recents: () => invoke('trove:recents'),
  forget: (path: string) => invoke('trove:forget', path),
  pin: (path: string, pinned: boolean) => invoke('trove:pin', path, pinned),
  tools: () => invoke('trove:tools'),
  agents: () => invoke('trove:agents'),
  installPlugin: (t: AgentTool) => invoke('trove:installPlugin', t),
  update: () => invoke('trove:update'),
  onUpdate: (cb: (s: UpdateState) => void) => { ipcRenderer.on('trove:update', (_e, s: UpdateState) => cb(s)); },
  installUpdate: () => invoke('trove:installUpdate'),
  terminals: () => invoke('trove:terminals'),
  setTerminal: (t: TerminalApp) => invoke('trove:setTerminal', t),
  onTerminal: (cb: (t: TerminalApp) => void) => on('trove:terminal', cb),
  mode: () => invoke('trove:mode'),
  setMode: (m: AgentMode) => invoke('trove:setMode', m),
  connectIntro: () => invoke('trove:connectIntro'),
  theme: () => invoke('trove:theme'),
  setTheme: (t: string) => ipcRenderer.send('trove:setTheme', t),
  home: () => invoke('trove:home'),
  githubRepos: () => invoke('trove:githubRepos'),
  clone: (url: string, parent: string) => invoke('trove:clone', url, parent),
  cloneDir: () => invoke('trove:cloneDir'),
  addWorktree: (path: string, branch: string, base: string | null, parent: string, name: string) => invoke('trove:addWorktree', path, branch, base, parent, name),
  switchBranch: (path: string, branch: string, base: string | null) => invoke('trove:switchBranch', path, branch, base),
  removeWorktree: (path: string) => invoke('trove:removeWorktree', path),
  worktreeDir: () => invoke('trove:worktreeDir'),
  setWorktreeDir: (path: string) => invoke('trove:setWorktreeDir', path),
  attention: (on: boolean) => ipcRenderer.send('trove:attention', on),
  showTerminal: () => invoke('trove:showTerminal'),
  pty: {
    start: (tool: AgentTool, cols: number, rows: number) => invoke('trove:pty:start', tool, cols, rows),
    // send, not invoke: keystrokes and resizes are fire-and-forget.
    write: (data: string) => ipcRenderer.send('trove:pty:write', data),
    resize: (cols: number, rows: number) => ipcRenderer.send('trove:pty:resize', cols, rows),
    kill: () => invoke('trove:pty:kill'),
    close: () => invoke('trove:pty:close'),
    state: () => invoke('trove:pty:state'),
    onData: (cb: (data: string) => void) => on('trove:pty:data', cb),
    onExit: (cb: (code: number) => void) => on('trove:pty:exit', cb),
  },
};

contextBridge.exposeInMainWorld('trove', trove);

// A file opened in a window that already shows its folder: the page follows its #file= hash.
ipcRenderer.on('trove:open-file', (_e, rel: string) => { location.hash = new URLSearchParams({ file: rel }).toString(); });

// A folder dropped on any window opens as its repository or as a folder; a document opens in its
// folder, with the file selected. The page cannot learn a dropped file's
// path itself (File.path is gone since Electron 32), so the preload takes the drop.
window.addEventListener('dragover', (e) => e.preventDefault(), true);
window.addEventListener(
  'drop',
  (e) => {
    const file = e.dataTransfer?.files[0];
    if (!file) return; // dragged text: the page's own (a comment box in the editor)
    const path = webUtils.getPathForFile(file);
    e.preventDefault(); // never navigate to the dropped file; the page's own handlers still run
    if (path) void ipcRenderer.invoke('trove:drop', path);
  },
  true,
);
