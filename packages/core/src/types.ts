// The contract every Trove package builds against: doc types, settings, review states, the HTTP
// API's request and response shapes, and the desktop bridge. Pure types, constants and string helpers, no imports,
// so the browser UI and the Electron preload can both use it.

/** How a file is rendered and edited. */
export type DocKind = 'markdown' | 'html' | 'text';

export interface DocType {
  id: string;
  label: string;
  extensions: string[]; // lower-case, with the dot
  kind: DocKind;
  enabled: boolean; // the default; Settings.types overrides per source
}

/** The built-in document types. Settings.types turns each on or off. */
export const DEFAULT_DOC_TYPES: readonly DocType[] = [
  { id: 'md', label: 'Markdown', extensions: ['.md', '.markdown'], kind: 'markdown', enabled: true },
  { id: 'html', label: 'HTML', extensions: ['.html', '.htm'], kind: 'html', enabled: true },
  { id: 'mdx', label: 'MDX', extensions: ['.mdx'], kind: 'markdown', enabled: false },
  { id: 'txt', label: 'Plain text', extensions: ['.txt'], kind: 'text', enabled: false },
];

export type Theme = 'system' | 'light' | 'dark';

/**
 * What a git source lists. `uncommitted`: files whose working copy differs from the index, plus
 * untracked ones (today's behaviour). `branch`: those plus every file the branch changed since its
 * merge-base with `base`; committed and unmodified ones show as accepted, and can still be read,
 * commented on and edited.
 */
export type GitScope = 'uncommitted' | 'branch';

export interface Settings {
  /** doc type id -> enabled. Missing ids fall back to DEFAULT_DOC_TYPES[].enabled. */
  types: Record<string, boolean>;
  /** Glob pathspecs left out of the queue (git `:(exclude,glob)` syntax). */
  exclude: string[];
  theme: Theme;
  scope: GitScope;
  /** Branch mode's base ref. null = auto: origin/HEAD, then main, then master. */
  base: string | null;
  /** Show new on by default. */
  showNew: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  types: {},
  exclude: [],
  theme: 'system',
  scope: 'uncommitted',
  base: null,
  showNew: true,
};

/**
 * The server's review state of a file, first match wins: working, rejected, accepted, skipped, queue.
 * The UI derives finer labels from the row (see anchor stateOf).
 */
export type FileState = 'working' | 'rejected' | 'accepted' | 'skipped' | 'queue';

export interface FileEntry {
  path: string; // relative to the source root, forward slashes
  kind: DocKind;
  untracked: boolean; // `??`
  staged: boolean; // the index matches the working copy
  committed?: boolean; // the staged copy got committed while the review was open
  skipped?: boolean; // the user will come back to it; the editor's mark only, no git effect
  rejected?: boolean; // taken out of the change set (back to HEAD, or deleted); listed from its backup until restored
}

export interface FileRow extends FileEntry {
  state: FileState;
  updated: boolean; // the agent changed it after a send; cleared by Accept
  edited: boolean; // the user saved an edit in this review (never in a folder, which keeps versions instead)
  drafts: number; // unsent comments
}

export interface Anchor {
  quote: string;
  prefix: string;
  suffix: string;
  path: string[]; // heading path above the passage
  raw: string; // up to 400 chars of the block's source (HTML: outerHTML around the selection)
  /** HTML: the elements a pointer or loop mark is about, in pick order. quote, raw and path still describe the first. */
  targets?: ElementTarget[];
  /** HTML: the loop drawn around `targets`, in the frame's document coordinates, rounded, at most 64 points. */
  shape?: { kind: 'loop' | 'box'; points: [number, number][] }; // box: its four corners
}

/** One element of an HTML file, with what finds it in source. Values from the rendered page; text and html are clipped. */
export interface ElementTarget {
  selector: string; // a CSS selector that matched it in the frame
  tag: string;
  id?: string;
  classes?: string[];
  testIds?: string[]; // data-testid and data-component values on it and its ancestors, nearest first
  text?: string; // its text, whitespace collapsed, up to 160 chars
  html: string; // its outerHTML, up to 400 chars
}

export type CommentKind = 'change' | 'explain';

export interface Draft {
  kind: CommentKind;
  note: string;
  anchor: Anchor;
  at?: string; // ISO time
}

export interface BlockEdit {
  id: string;
  before: string;
  after: string;
  path: string[];
  index: number | null; // null: the whole file (HTML)
  at: number; // offset of the block when saved
  time: string;
  ok?: boolean; // the `after` text is still in the file (so it can be reverted)
}

export interface Question {
  text: string;
  kind: 'question' | 'reply';
  at: string;
}

/** Who is on the other end of the review loop. 'other' is any agent that is not Claude Code or Codex. */
export type AgentId = 'claude' | 'codex' | 'other';
/** A tool the desktop can start a session in. */
export type AgentTool = 'claude' | 'codex';
/** The desktop's own update: none newer, one downloading, one ready to install on restart, or why the last check failed. */
export type UpdateState = { state: 'none' } | { state: 'downloading'; version: string } | { state: 'ready'; version: string } | { state: 'error'; message: string };
/** Where the desktop starts an agent: 'Trove' is the terminal in the window's Agent pane, the rest are macOS terminal apps. */
export type TerminalApp = 'Trove' | 'Terminal' | 'iTerm' | 'Ghostty' | 'WezTerm' | 'kitty' | 'Alacritty';
/** What the agent waits on the user for: a permission prompt, a question (an elicitation dialog), or its turn ended. */
export type AgentWaiting = 'permission' | 'question' | 'idle' | 'login' | 'terminal'; // login: the agent CLI is signed out; terminal: it waits on a screen its hooks don't report (both seen in the desktop's terminal)
/**
 * The agent attached to a server, set by `trove attach` (POST /api/agent) and kept in state.json.
 * With nothing attached: {id: 'other', label: 'the agent', connected: false, at: null, waiting: null, since: null}.
 * waiting, waitingText and since: the last POST /api/signal (memory only; attach, detach, a send or a message of the
 * user's while it is idle clear it); null: working, or no signal yet.
 */
export interface AgentInfo { id: AgentId; label: string; connected: boolean; at: string | null; app?: string; waiting: AgentWaiting | null; waitingText?: string; since: string | null; now?: { tool: string; text: string; at: string; agent?: string }[] } // now: the tool calls in flight (PreToolUse), oldest first; memory only
/** The label an agent gets when attach names none. */
export const AGENT_LABELS: Record<AgentId, string> = { claude: 'Claude', codex: 'Codex', other: 'the agent' };

/** The shell command that installs each tool, shown where it is missing. */
export const INSTALL_COMMANDS: Record<AgentTool, string> = {
  claude: 'curl -fsSL https://claude.ai/install.sh | bash',
  codex: 'npm install -g @openai/codex',
};
/** The one-line prompt that starts an agent session attached to the server on `port`. */
export const attachPrompt = (port: number | string) =>
  `Start the markdown-editor skill attached to the Trove server already running on port ${port}: run its attach command instead of serve, stream the events log it prints, and handle batches as the skill says.`;
/** The shell command that starts `tool` in `root` with attachPrompt; `exec` replaces the shell (the desktop's Terminal script). */
/** How much an agent Trove starts may do without asking: each tool's flags. Bypass is the default. */
export type AgentMode = 'ask' | 'auto' | 'bypass';
export const AGENT_MODES: AgentMode[] = ['bypass', 'auto', 'ask'];
const MODE_FLAGS: Record<AgentTool, Record<AgentMode, string>> = {
  claude: { ask: '--permission-mode manual', auto: '--permission-mode auto', bypass: '--dangerously-skip-permissions' },
  codex: { ask: '-a untrusted', auto: '-a on-failure -s workspace-write', bypass: '--dangerously-bypass-approvals-and-sandbox' },
};
/** `flags`: more of the tool's own flags, after the mode's (the desktop's `--session-id` / `--resume`). */
const quote = (s: string) => `'${s.replaceAll("'", "'\\''")}'`;
/**
 * `plugin`: the Trove plugin the desktop app carries, so nothing has to be installed. Claude Code loads it for the
 * session (over an installed copy of the same name); Codex has no flag for that, so its prompt points at the files.
 */
export function attachCommand(tool: AgentTool, root: string, port: number | string, exec = false, mode: AgentMode = 'bypass', flags = '', plugin?: string) {
  const all = [MODE_FLAGS[tool][mode], flags, plugin && tool === 'claude' ? `--plugin-dir ${quote(plugin)}` : ''].filter(Boolean).join(' ');
  const prompt = plugin && tool === 'codex'
    ? quote(`Read ${plugin}/skills/markdown-editor/SKILL.md and follow it, attached to the Trove server already running on port ${port}: run its attach command with --agent codex instead of serve, stream the events log it prints, and handle batches as it says. Wherever it says \${CLAUDE_PLUGIN_ROOT}, use ${plugin}.`)
    : `"${attachPrompt(port)}"`;
  return `cd ${quote(root)} && ${exec ? 'exec ' : ''}${tool} ${all} ${prompt}`;
}

/** The commands that add Trove's marketplace and install its plugin with each tool's own CLI. */
export const PLUGIN_COMMANDS: Record<AgentTool, string> = {
  claude: 'claude plugin marketplace add fcarysnyder/trove; claude plugin install trove@trove',
  codex: 'codex plugin marketplace add fcarysnyder/trove; codex plugin add trove@trove',
};

/** Where an agent stands with Trove's plugin in the user's own sessions: no CLI, a Codex too old for plugins, not installed, installed. */
export type AgentSetup = 'missing' | 'old' | 'plugin' | 'ready';

/** A repository's main working tree: the first entry of `git worktree list`. */
export interface RepoRef { root: string; name: string }
/** The worktree a root is: its folder's basename, its branch (null when detached), and whether it is the main checkout. */
export interface WorktreeRef { path: string; name: string; branch: string | null; main: boolean }

/**
 * git: a working tree; the index is the approval state. folder: a plain folder, or one opened as a folder inside a
 * repository: files are edited in place, with no review state and no git command that writes. Comments, Send, edits,
 * locks and the agent's updates work as in a repository; accept, unaccept, accept-all, skip, reject and pr answer 409.
 */
export type SourceKind = 'git' | 'folder';

export interface SourceInfo {
  kind: SourceKind;
  root: string; // absolute path of the git toplevel, or of the folder
  name: string; // last path segment, for titles
  repo: RepoRef; // the repository this root belongs to (its main checkout); a folder: {root, name}
  worktree: WorktreeRef; // this root as a worktree of that repository; a folder: {path: root, name, branch: null, main: true}
  branch: string | null; // current branch (null when detached, and for a folder)
  base: string | null; // branch scope: the resolved base ref
  scope: GitScope; // always 'uncommitted' for a folder
  agent: 'claude' | 'other'; // compatibility: agentInfo.id === 'claude' ? 'claude' : 'other'
  agentInfo: AgentInfo;
  port: number;
  stateDir: string; // where drafts, edits, batches and state live: <git-dir>/trove, or ~/.trove/folders/<hash> for a folder
  eventsLog: string;
  batchesLog: string;
  doneCommand: string; // what the agent runs after each file, e.g. `trove done <file> --port 4824`
}

// ---- HTTP API ------------------------------------------------------------------------------
// Every path below is relative to the server's origin. GET routes take query params; POST routes
// take a JSON body and require Origin to match the page's own origin. Errors are {error: string}
// with 400, 404, 409 (hash or lock conflict; may carry `hash`), 413, 415 or 500.

/**
 * One line of what the agent drawer lists. batch: a send (text and id: its id); release: a locked file let go
 * (`done`, Unlock or the quiet release; text: the path; body: the agent's `done --note`); question / reply:
 * `ask` / `reply`; attach / detach: text is the agent's label; message: `trove say` (from 'agent') or the
 * page's History composer (from 'user'), text empty and body the message; event: any other events-log line, as written.
 * Kept in `<stateDir>/activity.jsonl`, one entry per line; a later line with the same id replaces it.
 */
export interface Activity {
  id: string;
  at: string;
  // prompt, step and end are one agent turn as its hooks report it: what started it, each tool call, and its last message.
  kind: 'batch' | 'release' | 'question' | 'reply' | 'attach' | 'detach' | 'event' | 'message' | 'prompt' | 'step' | 'end' | 'edit' | 'login'; // login: the agent was signed out; `text` is its label // edit: the user saved their own change to `text`, a path
  text: string;
  paths?: string[];
  comments?: number;
  explains?: number; // batch: how many of its comments ask for an explanation
  from?: 'agent' | 'user'; // who wrote `body` (and question / reply's text)
  body?: string; // markdown
  re?: string; // the id of the entry this one answers
  counts?: Record<string, number>; // batch: comments per path (absent on entries written before 0.8)
  tool?: string; // step: the tool's name; `text` is what it acted on
  added?: number; // step: lines an edit added
  removed?: number; // step: lines an edit removed
  failed?: boolean; // step: the tool call failed; error says how
  error?: string; // end: the API error the turn died on; step: the failed tool call's error
  agent?: string; // step: the subagent type that made the call
}
export interface ActivityResponse { entries: Activity[] } // GET /api/activity: newest last, at most 600
/** POST /api/message -> Activity. from defaults to 'user'; a user's message adds one line to events.log
 * (`message <id>: from the reviewer[, re <id>]. Read it with: grep -F <id> '<activity.jsonl>'`). Each path must be in the review set. */
export interface MessageBody { text: string; re?: string; paths?: string[]; from?: 'agent' | 'user'; typed?: boolean }

export interface FilesResponse { files: FileRow[]; question: Question | null } // GET /api/files
export interface DraftsResponse { drafts: Record<string, Draft[]>; edits: Record<string, BlockEdit[]> } // GET /api/drafts
export interface FileResponse { // GET /api/file?path=
  path: string;
  kind: DocKind;
  text: string;
  hash: string;
  base: string | null; // what Show new marks against (staged copy, else HEAD; null for a folder, where Show new marks against `since`)
  since: string | null; // the text before the agent's last update, if any
  locked: boolean;
  drafts: Draft[];
  edited: boolean;
  revertable: boolean; // the file is still exactly what the user's last Save wrote
  edits: BlockEdit[];
  rejected?: boolean; // the backed-up text of a rejected file, read-only (locked); base is the file on disk now
  version?: number; // a folder: the number of the version the text on disk is (see Version); absent in a repository
}
/**
 * Who made one of a folder file's versions: the first copy Trove saw (on first open), a Save from the page, or anyone
 * else (the agent's release, or a change on disk Trove notices). A repository keeps none: git has the history.
 */
export type VersionBy = 'original' | 'user' | 'agent';
/** GET /api/versions?path= -> Version[], newest first, the last 50; [] in a repository. */
export interface Version { n: number; at: string; by: VersionBy }
/**
 * A folder file's edits not yet written, kept server side in `<stateDir>/unsaved.json` so they survive a restart.
 * GET /api/unsaved -> Record<path, UnsavedEdit>; POST /api/unsaved {path, edit: UnsavedEdit | null} -> {ok} sets or clears one.
 * A successful POST /api/save clears the file's; a Save against a stale `base` is refused with 409 as any save.
 */
export interface UnsavedEdit { text: string; base: string /* the hash on disk it was edited from */; was: string /* that text */ }
/** GET /api/version?path=&n= -> one version with its text; 404 when it is gone. */
export interface VersionText extends Version { text: string }
export interface SaveDraftsBody { path: string; drafts: Draft[] } // POST /api/drafts -> {ok}
export interface AcceptBody { path: string; hash: string } // POST /api/accept -> {ok}
export interface UnacceptBody { path: string } // POST /api/unaccept -> {ok}
export interface AcceptAllBody { paths: string[] } // POST /api/accept-all -> {accepted: n}; unlisted, working and rejected paths are passed over; no hash
export interface SkipBody { path: string; on: boolean } // POST /api/skip -> {ok}; no git write
export interface RejectBody { path: string; hash: string } // POST /api/reject -> {ok}; tracked: back to HEAD, new: deleted; backed up first. 409 for a folder
export interface RestoreBody { path: string } // POST /api/restore -> {ok}; the index copy, the working text and the drafts come back
export interface SaveBody { path: string; hash: string; index?: number; raw: string } // POST /api/save -> {hash}; no index: raw is the whole file (any kind). 409 {error, hash} when the file is not `hash` any more
export interface RevertBody { path: string; edit?: string; hash?: string } // POST /api/revert -> {hash}
export interface SendBody { paths?: string[]; kind?: CommentKind } // POST /api/send
export interface SendResponse { id: string; comments: number; files: number; locked: string[] }
export interface PrResponse { id: string; files: number } // POST /api/pr {} -> 409 while a file waits for review (queue or working), and for a folder
export interface AskBody { text: string; kind?: 'question' | 'reply' } // POST /api/ask -> {question}
export interface ReleaseBody { path: string; note?: string } // POST /api/release -> {released, updated}; note: markdown for History, on this release (or the file's last one, or a message about it)
export interface AgentBody { id: AgentId | null; label?: string } // POST /api/agent -> AgentInfo; id null detaches
/**
 * POST /api/signal -> AgentInfo: `trove signal` from the plugin's hooks, and the desktop's terminal (OSC 9, typing).
 * The last signal wins; 'working' clears waiting. text: the tool name or the notification's message, up to 200 chars.
 * end: the agent's turn is over, with reply as its last message; Activity closes the turn with it.
 */
export interface SignalBody { kind: AgentWaiting | 'working'; text?: string; reply?: string; end?: boolean; error?: string; notice?: boolean; start?: boolean | string } // end: the turn ended (Stop hook), reply its last message; notice: from a Notification
/** POST /api/turn -> Activity: Claude Code's hooks, a prompt submitted or a tool call finished. start: a tool call began (PreToolUse); returns AgentInfo and logs nothing. */
export interface TurnBody { event: 'prompt' | 'step' | 'start' | 'cancel'; text: string; use?: string; tool?: string; added?: number; removed?: number; failed?: boolean; error?: string; agent?: string }
export type SourceResponse = SourceInfo; // GET /api/source
export type SettingsResponse = Settings; // GET /api/settings; POST /api/settings takes Partial<Settings>, returns Settings

/** A local branch. `worktree`: the absolute path of another worktree it is checked out in, else null. */
export interface BranchInfo { name: string; current: boolean; worktree: string | null; upstream?: string; lastCommit: string }
/** One worktree of the repository, main checkout first. `name`: the folder's basename. `changes`: its uncommitted doc paths, by its own settings (GitInfo and GitProbe only). */
export interface WorktreeInfo { path: string; name: string; branch: string | null; head: string; current: boolean; main: boolean; changes?: number }
/** GET /api/git: where the source stands, for the repository and branch switcher. 404 for a folder, as is POST /api/switch. */
export interface GitInfo {
  root: string;
  repo: RepoRef;
  worktree: WorktreeRef;
  branch: string | null; // null when detached
  head: string; // short sha; '' before the first commit
  branches: BranchInfo[];
  worktrees: WorktreeInfo[];
  dirty: number; // changed paths of the enabled doc types (staged or not)
  base: string | null; // branch scope: the resolved base ref
}
/**
 * POST /api/switch -> GitInfo. `git switch <branch>` in this worktree, nothing more: never stashes or
 * discards. 409 when the branch is checked out in another worktree (the body carries `worktree`, the
 * path to open instead), when the agent is working on a file, or with git's own message when git refuses.
 */
export interface SwitchBody { branch: string }

export interface BatchItem { path: string; kind: CommentKind; note: string; anchor: Anchor }
export interface Batch { id: string; sentAt: string; items: BatchItem[] } // one line of batches.jsonl; GET /api/batch?id= answers one

// ---- Desktop bridge --------------------------------------------------------------------------
// Exposed by the Electron preload as `window.trove` on the zero-state page (start.html) and in
// every repository window, where the switcher opens other worktrees and recents with it.

export interface GitProbe {
  branch: string | null;
  branches: string[]; // local and remote, for the base
  defaultBase: string | null; // what Settings.base = null would resolve to
  local: BranchInfo[]; // local branches, with the worktree each is checked out in
  worktrees: WorktreeInfo[]; // every worktree of the repository, main checkout first
  repo: RepoRef;
  worktree: WorktreeRef; // the probed path's own worktree
}

export interface Recent {
  path: string;
  name: string;
  kind: SourceKind;
  openedAt: string;
  scope?: GitScope;
  base?: string | null;
  agent?: AgentTool | null; // the agent last started with it; opening it starts that agent again
  repo?: string; // the repository's name (RepoRef.name)
  worktree?: string; // a linked worktree's name; absent for the main checkout
  file?: string; // opened with Open file: the file's absolute path; the recent reads as it and reopens it selected in its folder
  pinned?: boolean; // kept at the top of Home and never dropped from the recents
}

/** How a recent reads: `<repo> / <worktree>` for a linked worktree, `<repo>` for the main checkout, `name` for older entries. */
export const recentName = (r: Pick<Recent, 'name' | 'repo' | 'worktree'>) => (r.repo ? (r.worktree ? `${r.repo} / ${r.worktree}` : r.repo) : r.name);

/**
 * `agent`: start the server, then a Terminal session of that tool attached to it, then the window; undefined starts the one
 * the recent remembers, if any, and null none. `path`: a folder, or a
 * file, which opens its folder as a folder source with the file selected (in a window already showing it, if one is open).
 * `kind`: 'folder' serves a folder as a folder even inside a repository; default git for a repository's top-level folder, else folder.
 */
export interface OpenRequest { path: string; scope?: GitScope; base?: string | null; agent?: AgentTool | null; kind?: SourceKind }

export interface TroveBridge {
  /** Native folder picker. null when cancelled; `git` null when the folder is not in a git repository. */
  pickFolder(): Promise<{ path: string; git: GitProbe | null } | null>;
  /** Native file picker for documents of the doc types. null when cancelled. */
  pickFile(): Promise<string | null>;
  /** Inspect a path (a recent, or a staged one) without opening it. null when it is not a folder; `git` null when it is not in a repository. */
  probe(path: string): Promise<{ path: string; git: GitProbe | null } | null>;
  /** Start a server for the repository or folder and open it in a window; the zero-state window closes if it is the only one. */
  open(req: OpenRequest): Promise<void>;
  recents(): Promise<Recent[]>;
  forget(path: string): Promise<void>;
  /** Pin or unpin a recent. */
  pin(path: string, pinned: boolean): Promise<void>;
  /** Which agent CLIs are on the user's login-shell PATH. */
  tools(): Promise<Record<AgentTool, boolean>>;
  /** Each agent's setup, asked of its CLI. */
  agents(): Promise<Record<AgentTool, AgentSetup>>;
  /** Add Trove's marketplace and install its plugin with `tool`'s own CLI. Rejects with the CLI's message. */
  installPlugin(tool: AgentTool): Promise<void>;
  /** 'Trove' and the terminal apps installed, and where agents start (the app setting, else Trove). */
  terminals(): Promise<{ installed: TerminalApp[]; current: TerminalApp }>;
  /** Start agents in `t` from now on, in every window. Rejects when it is not installed. */
  setTerminal(t: TerminalApp): Promise<void>;
  /** Each change of where agents start, from any window or the menu bar; returns the unsubscribe. */
  onTerminal(cb: (t: TerminalApp) => void): () => void;
  /** The permission mode agents start with (app setting, default bypass), and setting it for the next start. */
  mode(): Promise<AgentMode>;
  setMode(m: AgentMode): Promise<void>;
  /** Whether this window shows "Connect your agents": true for the first window that asks on a new install, false after. */
  connectIntro(): Promise<boolean>;
  /** Home's theme: the one last used in an editor window (each source keeps its own), which reports it with `setTheme`. */
  theme(): Promise<Theme>;
  setTheme(t: Theme): void;
  /** The update the app has found, and `onUpdate` for each change. */
  update(): Promise<UpdateState>;
  onUpdate(cb: (s: UpdateState) => void): void;
  /** Quit, install the downloaded update and relaunch. */
  installUpdate(): Promise<void>;
  /** Back to the start page: it opens (fresh) and the calling repository window closes. */
  home(): Promise<void>;
  /** Your GitHub repositories, most recently pushed first, from the gh CLI; empty without it. */
  githubRepos(): Promise<{ name: string; url: string; description: string }[]>;
  /** Clone `url` (a URL, or owner/repo) into `<parent>/<its name>` with gh when installed, else git; then that folder, probed. Rejects with the tool's message. */
  clone(url: string, parent: string): Promise<{ path: string; git: GitProbe | null }>;
  /** Where a clone goes when the user has not picked: ~/code when it exists, else home. */
  cloneDir(): Promise<string>;
  /** `branch` in a new worktree at `<parent>/<repo>/<name>`: a new branch off `base`, or with null an existing one no worktree has checked out. Then that folder, probed. Rejects with git's message. */
  addWorktree(path: string, branch: string, base: string | null, parent: string, name: string): Promise<{ path: string; git: GitProbe | null }>;
  /** `git switch` the checkout at `path` to `branch`, a new one off `base` or with null an existing one checked out nowhere; uncommitted changes come along. Then that checkout, probed. Rejects with git's reason. */
  switchBranch(path: string, branch: string, base: string | null): Promise<{ path: string; git: GitProbe | null }>;
  /** `git worktree remove` the linked worktree at `path` (its branch stays); its window closes and it leaves the recents. Rejects while it has uncommitted files. */
  removeWorktree(path: string): Promise<void>;
  /** Where new worktrees go: the app setting, else ~/.trove/worktrees. */
  worktreeDir(): Promise<string>;
  /** Make `path` (an existing folder) where new worktrees go, for every window; then that path. */
  setWorktreeDir(path: string): Promise<string>;
  /** The agent waits on the user (or no longer): "● " leads the window's title and the Dock badge counts the window. */
  attention(on: boolean): void;
  /** The terminal app agents start in (the app setting), to the front; nothing when that is Trove. */
  showTerminal(): Promise<void>;
  /** This window's agent terminal: one pty per repository window, which main starts when the terminal setting is 'Trove'. */
  pty: {
    /** Start `tool` in the repository when no session is running (the Start button after it exits). */
    start(tool: AgentTool, cols: number, rows: number): Promise<void>;
    write(data: string): void;
    resize(cols: number, rows: number): void;
    kill(): Promise<void>;
    /** Discard an exited session, so the terminal goes away. Nothing while one runs. */
    close(): Promise<void>;
    /** The session, running or exited (`exitCode` set), with the tail of its output to replay; null before any. */
    state(): Promise<{ tool: AgentTool; tail: string; exitCode: number | null } | null>;
    onData(cb: (data: string) => void): () => void;
    onExit(cb: (code: number) => void): () => void;
  };
}

declare global {
  interface Window { trove?: TroveBridge }
}
