// The Agent pane's Activity: read-only, one row per agent turn (see turns.ts). You talk to the agent in its terminal;
// this shows what each turn did. A row opens to the comments it was sent, its steps and its full result.
import { AGENT_MODES, type Activity, type AgentMode, type Batch } from '@trove/core/types';
import { marked } from '@trove/core/marked';
import { AtSign, Bot, LogIn, Check, ChevronRight, FilePen, FoldVertical, ShieldQuestion, X, FileText, Globe, MessageCircleQuestion, MessageSquarePlus, Pencil, Plug, Search, SquareTerminal, Unplug, Wrench, type LucideIcon } from 'lucide-react';
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { ChainOfThought, ChainOfThoughtContent, ChainOfThoughtStep } from '@/components/ai-elements/chain-of-thought';
import { Confirmation, ConfirmationAction, ConfirmationActions, ConfirmationRequest, ConfirmationTitle } from '@/components/ai-elements/confirmation';
import { Conversation, ConversationContent, ConversationEmptyState, ConversationScrollButton } from '@/components/ai-elements/conversation';
import { QueueItem, QueueItemContent, QueueItemDescription, QueueItemIndicator, QueueList } from '@/components/ai-elements/queue';
import { Shimmer } from '@/components/ai-elements/shimmer';
import { Spinner } from '@/components/ui/spinner';
import { api } from '@/lib/api';
import { load, save } from '@/lib/storage';
import { ago, nameOf } from '@/lib/text';
import { cn } from '@/lib/utils';
import { dismissQuestion, reveal, showEdits } from './actions';
import { IconButton, useElapsed } from './bits';
import { get, set, useNames, useStore } from './store';
import { firstLine, turnsOf, type Divider, type Source, type Step, type Turn } from './turns';

/** New turn endings since Activity was last open (this browser), for the tab's badge. */
export function useUnread(open: boolean) {
  const entries = useStore((s) => s.activity);
  const newest = entries.at(-1)?.at ?? '';
  const [seen, setSeen] = useState(() => load<string | null>('history-seen', null));
  const items = useMemo(() => turnsOf(entries), [entries]);
  useEffect(() => {
    if ((open || seen === null) && newest && newest !== seen) { setSeen(newest); save('history-seen', newest); }
  }, [open, newest, seen]);
  return open || !seen ? 0 : items.filter((x) => x.type === 'turn' && !!(x.result || x.error) && !!x.endedAt && x.endedAt > seen).length;
}

const MODES: Record<AgentMode, string> = { bypass: 'Bypass', auto: 'Auto', ask: 'Ask' };

/** The permission mode agents start with (desktop): the mode, and a menu that sets it for the next start. */
export function useMode() {
  const bridge = window.trove;
  const mode = useStore((s) => s.agentMode);
  useEffect(() => { void bridge?.mode().then((agentMode) => set({ agentMode }), () => {}); }, []);
  const change = (m: AgentMode) => void bridge!.setMode(m).then(() => { set({ agentMode: m }); toast(`${MODES[m]} from the next start`); }, (e: Error) => toast(e.message));
  return [mode, change] as const;
}
export const modeLabel = (m: AgentMode) => MODES[m];
/** Where agents start (desktop): read once, then kept current by main's broadcast, whoever changes it. */
export function useTerminals() {
  useEffect(() => {
    const bridge = window.trove;
    if (!bridge) return;
    void bridge.terminals().then((terminals) => set({ terminals }), () => {});
    return bridge.onTerminal((current) => set((s) => ({ terminals: s.terminals && { ...s.terminals, current } })));
  }, []);
  return useStore((s) => s.terminals);
}
export function ModeMenu({ mode, change, children }: { mode: AgentMode; change: (m: AgentMode) => void; children: ReactNode }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>{children}</DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuRadioGroup value={mode} onValueChange={(v) => change(v as AgentMode)}>
          {AGENT_MODES.map((m) => <DropdownMenuRadioItem key={m} value={m}>{MODES[m]}</DropdownMenuRadioItem>)}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Markdown as the document view renders it (the page's CSP keeps scripts out); links open outside the page. */
function Markdown({ text }: { text: string }) {
  const html = useMemo(() => (marked.parse(text, undefined) as string).replaceAll('<a ', '<a target="_blank" rel="noreferrer" '), [text]);
  return <div className="block-body msg" dangerouslySetInnerHTML={{ __html: html }} />;
}

const ICONS: Record<string, LucideIcon> = { Read: FileText, Edit: FilePen, MultiEdit: FilePen, Write: FilePen, NotebookEdit: FilePen, Grep: Search, Glob: Search, Bash: SquareTerminal, WebFetch: Globe, WebSearch: Globe, Released: Check, AskUserQuestion: MessageCircleQuestion, Agent: Bot, Task: Bot, Compact: FoldVertical };
const VERBS: Record<string, string> = { Grep: 'Search', Glob: 'Find', Bash: 'Run', MultiEdit: 'Edit', NotebookEdit: 'Edit', WebFetch: 'Fetch', WebSearch: 'Search', AskUserQuestion: 'Ask', Task: 'Agent' };
const SOURCES: Record<Source, [LucideIcon, string]> = { chat: [SquareTerminal, 'Terminal'], quote: [AtSign, 'Add to agent'], comment: [MessageSquarePlus, 'Comment'], explain: [MessageCircleQuestion, 'Explain'], edit: [Pencil, 'Your edit'], agent: [Bot, 'Agent'] };
const span = (from: string, to: string) => {
  const s = Math.max(0, Math.round((Date.parse(to) - Date.parse(from)) / 1000));
  return s < 60 ? `${s}s` : s < 3600 ? `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, '0')}s` : `${Math.floor(s / 3600)}h ${String(Math.floor(s / 60) % 60).padStart(2, '0')}m`;
};

function StepRow({ s, live }: { s: Step; live?: boolean }) {
  const files = useStore((x) => x.files);
  const Icon = ICONS[s.tool] ?? Wrench;
  const file = files.find((f) => f.path === s.text || f.path.endsWith(`/${s.text}`));
  const mcp = /^mcp__(.+?)__(.+)$/.exec(s.tool);
  const named = mcp && !s.text ? mcp[1]! : s.text.includes('/') && (file || ICONS[s.tool] === FilePen || s.tool === 'Read') ? nameOf(s.text) : s.text;
  const body = <><span className="shrink-0 font-medium text-foreground">{mcp ? mcp[2]!.replaceAll('_', ' ') : VERBS[s.tool] ?? s.tool}</span><span className="min-w-0 truncate font-mono text-[11px] text-muted-foreground">{named}</span></>;
  const label = (
    <span className="flex min-h-4 min-w-0 items-center gap-2">
      {file ? <button title={s.error ?? file.path} onClick={() => void reveal(file.path)} className="flex min-w-0 items-center gap-1.5 rounded-sm outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring">{body}</button>
        : <span title={s.error ?? s.text} className="flex min-w-0 items-center gap-1.5">{body}</span>}
      {!!s.added && <span className="shrink-0 text-good tabular-nums">+{s.added}</span>}
      {!!s.removed && <span className="shrink-0 text-destructive tabular-nums">-{s.removed}</span>}
    </span>
  );
  const StepIcon = live ? LiveIcon : ({ className }: { className?: string }) => <Icon className={cn(className, s.failed && 'text-destructive')} aria-hidden />;
  return (
    <ChainOfThoughtStep icon={StepIcon} label={label} status={live ? 'active' : 'complete'}
      description={s.failed && s.error ? <span className="line-clamp-2 text-destructive">{s.error}</span> : undefined}
      className={cn('gap-2 text-xs [&_svg]:size-3.5', s.agent && 'pl-4')} />
  );
}
const LiveIcon = ({ className }: { className?: string }) => <Spinner className={cn(className, 'text-primary')} />;

/** What a send asked for: each quote and note. */
function Sent({ e, done }: { e: Activity; done: boolean }) {
  const [batch, setBatch] = useState<Batch | null>(null);
  useEffect(() => { void api<Batch>(`batch?id=${encodeURIComponent(e.id)}`).then(setBatch, () => {}); }, [e.id]);
  if (!batch) return null;
  return (
    <QueueList className="mt-0 mb-2 [&_ul]:-mx-3">
      {batch.items.map((c, k) => (
        <QueueItem key={k} className="hover:bg-transparent">
          <span className="flex items-start gap-2">
            <QueueItemIndicator completed={done} />
            <QueueItemContent className="line-clamp-none text-xs whitespace-pre-wrap text-foreground [overflow-wrap:anywhere]">{c.note}</QueueItemContent>
          </span>
          <QueueItemDescription className="line-clamp-2 ml-4.5">{c.anchor.quote}</QueueItemDescription>
        </QueueItem>
      ))}
    </QueueList>
  );
}

/** One event on the timeline: its icon on the line, then its content. */
function Event({ id, node, children }: { id: string; node: ReactNode; children: ReactNode }) {
  return (
    <li data-turn={id} className="relative grid grid-cols-[24px_minmax(0,1fr)] gap-x-2.5 pb-4 last:pb-0">
      <span aria-hidden className="absolute top-[27px] bottom-[3px] left-[11.5px] w-px bg-border [li:last-child>&]:hidden" />
      {node}
      <div className="min-w-0">{children}</div>
    </li>
  );
}
const NODE = 'flex size-6 items-center justify-center rounded-full [&_svg]:size-3';
const TONES = { done: 'bg-muted text-muted-foreground', running: 'bg-primary/15 text-primary', needs: 'bg-dirty/15 text-dirty', queued: 'border border-dashed text-muted-foreground', interrupted: 'bg-destructive/12 text-destructive', failed: 'bg-destructive/12 text-destructive' };
const BADGES = { running: 'border-primary/25 bg-primary/10 text-primary', needs: 'border-dirty/25 bg-dirty/10 text-dirty', queued: 'bg-muted/50 text-muted-foreground', interrupted: 'border-destructive/25 bg-destructive/10 text-destructive', failed: 'border-destructive/25 bg-destructive/10 text-destructive' };

function DividerRow({ d }: { d: Divider }) {
  const pty = !!window.trove?.pty;
  const n = useNames();
  const took = useElapsed(d.link === 'connecting' ? d.at : null);
  if (d.link === 'connecting') return (
    <Event id={d.id} node={<span className={cn(NODE, TONES.running)}><Spinner /></span>}>
      <div className="flex min-h-6 items-center gap-2 text-[13px] text-foreground"><Shimmer as="span">{n.agent === 'the agent' ? 'Connecting to Trove' : `Connecting ${n.agent} to Trove`}</Shimmer><span className="text-xs text-primary tabular-nums">{took}</span></div>
    </Event>
  );
  if (d.login && !d.resolved) return (
    <Event id={d.id} node={<span className={cn(NODE, 'bg-dirty/15 text-dirty')}><LogIn aria-hidden /></span>}>
      <div className="flex min-h-6 items-center justify-between gap-2">
        <span className="truncate text-[13px] font-medium text-foreground">{d.text}</span><span className="shrink-0 text-xs text-muted-foreground">{ago(d.at)}</span>
      </div>
      <p className="mt-0.5 text-xs text-muted-foreground">Run <code className="font-mono">/login</code> in the terminal, then restart the agent.</p>
      {pty && <Button variant="outline" size="xs" className="mt-2" onClick={() => set({ drawer: true })}><SquareTerminal />Open terminal</Button>}
    </Event>
  );
  const Icon = d.login ? LogIn : d.link === 'disconnected' ? Unplug : d.link === 'connected' ? Plug : Bot;
  return (
    <Event id={d.id} node={<span className={cn(NODE, 'border text-muted-foreground')}><Icon aria-hidden /></span>}>
      <div className="flex min-h-6 items-center justify-between gap-2 text-xs text-muted-foreground">
        <span className="truncate">{d.text}</span><span className="shrink-0">{ago(d.at)}</span>
      </div>
    </Event>
  );
}

function TurnRow({ t, live, open, toggle }: { t: Turn; live: boolean; open: boolean; toggle: () => void }) {
  const n = useNames();
  const waiting = useStore((s) => s.source?.agentInfo?.waiting);
  const running = t.state === 'running' && live && waiting !== 'idle';
  const needs = running && (waiting === 'permission' || waiting === 'question') ? waiting : null;
  const now = useStore((s) => s.source?.agentInfo?.now);
  const doing = running && now?.length ? now : null;
  const elapsed = useElapsed(running ? t.at : null);
  const title = t.source === 'chat' ? firstLine(t.title) || t.title : t.title;
  const tone = needs ? 'needs' : running ? 'running' : t.state === 'running' ? 'interrupted' : t.state === 'failed' ? 'failed' : t.state === 'queued' ? 'queued' : 'done';
  const status = tone === 'needs' ? (needs === 'question' ? 'Has a question' : 'Needs permission') : tone === 'running' ? 'Working' : tone === 'interrupted' ? 'Interrupted' : tone === 'failed' ? 'Failed' : tone === 'queued' ? (waiting === 'login' ? 'Waiting for sign-in' : live ? 'Queued' : `Waiting for ${n.agent}`) : null;
  const said = t.result ? firstLine(t.result) : '';
  const more = !!t.batch || t.steps.length > 0 || !!doing || (!!t.result && said !== t.result.trim());
  const took = running ? elapsed : t.endedAt && t.endedAt !== t.at && t.source !== 'edit' ? span(t.at, t.endedAt) : '';
  const meta = [ago(t.at), took === '0s' ? '' : took, t.steps.length ? `${t.steps.length} ${t.steps.length === 1 ? 'step' : 'steps'}` : ''].filter(Boolean).join(' · ');
  const [Source, label] = SOURCES[t.source];
  const files = useStore((x) => x.files);
  // The file this turn changed, as the review lists it: clicking the turn shows its changes there.
  const file = t.source === 'edit' ? undefined : t.paths.map((p) => files.find((f) => f.path === p || p.endsWith(`/${f.path}`))?.path).find(Boolean);
  return (
    <Event id={t.id} node={<span title={label} className={cn(NODE, TONES[tone === 'needs' ? 'done' : tone])}>{running && !needs ? <Spinner /> : <Source aria-label={label} />}</span>}>
      <div className="relative">
        <button onClick={file ? () => void showEdits(file) : t.file ? () => void reveal(t.file!) : more ? toggle : undefined} title={file ? `Show the changes in ${nameOf(file)}` : undefined}
          className={cn('group -mx-1.5 -mt-0.5 block w-[calc(100%+12px)] rounded-md py-0.5 pr-7 pl-1.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring', more || t.file || file ? 'hover:bg-muted/50' : 'cursor-default')}>
          <span title={t.title} className="flex min-h-5 min-w-0 items-center truncate text-[13px] font-medium text-foreground">{title}</span>
          {said && said !== title && <span className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{said}</span>}
          {t.error && <span className="mt-0.5 line-clamp-2 text-xs text-destructive">{t.error}</span>}
          <span className="mt-0.5 flex min-w-0 items-center gap-1.5 text-[11px] text-muted-foreground/75 tabular-nums">
            {tone === 'running' ? <Shimmer as="span" className="shrink-0 text-[11px] leading-4">{status!}</Shimmer>
              : status && <span className={cn('shrink-0 rounded-sm border px-1 text-[11px] leading-4', BADGES[tone as keyof typeof BADGES])}>{status}</span>}
            <span className="truncate">{meta}</span>
          </span>
        </button>
        {more && <button aria-expanded={open} aria-label={open ? 'Hide details' : 'Show details'} onClick={toggle}
          className="group absolute top-0 -right-1.5 grid size-6 place-items-center rounded-md text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">
          <ChevronRight className="size-3.5 transition-transform duration-150 group-aria-expanded:rotate-90 motion-reduce:transition-none" aria-hidden />
        </button>}
      </div>
      {open && more && (
        <div className="mt-2">
          {t.batch && <Sent e={t.batch} done={t.state === 'done'} />}
          {(t.steps.length > 0 || doing) && (
            <ChainOfThought open className="max-w-none">
              <ChainOfThoughtContent className="mt-0 space-y-1.5">
                {t.steps.map((s) => <StepRow key={s.id} s={s} />)}
                {doing?.map((d) => <StepRow key={`${d.at}${d.tool}${d.text}`} live s={{ id: 'now', tool: d.tool, text: d.text, at: d.at, agent: d.agent }} />)}
              </ChainOfThoughtContent>
            </ChainOfThought>
          )}
          {t.result && said !== t.result.trim() && <div className="mt-2 text-body"><Markdown text={t.result} /></div>}
        </div>
      )}
    </Event>
  );
}

/** The last line of a result when it asks something: the agent ended its turn on a question. */
const askedIn = (text?: string) => {
  const last = (text ?? '').trim().split('\n').findLast((l) => l.trim())?.replace(/^[#>*\-\s]+/, '').replace(/[*`_]/g, '').trim() ?? '';
  return last.endsWith('?') ? last : '';
};

/** Opens the agent's chat: the terminal drawer when this window runs it, else the terminal app it runs in. */
async function openChat() {
  const t = window.trove;
  if (!t) return;
  // The attached agent runs in another app (the Claude desktop app, a terminal app): that app, even with Trove's own terminal still open.
  const host = get().source?.agentInfo?.app?.split('/').at(-1);
  if (host && host !== 'Trove.app' && host !== 'Electron.app') return void t.showTerminal();
  const s = await t.pty.state().catch(() => null);
  if (s && s.exitCode === null) set({ drawer: true });
  else void t.showTerminal();
}

/**
 * What waits on you, as the feed's last event: a permission prompt or question in flight, what the agent left with
 * `ask` or `reply`, or a turn that ended on a question. Gone once you answer (the next turn starts) or dismiss it.
 */
function AskRow({ items }: { items: ReturnType<typeof turnsOf> }) {
  const n = useNames();
  const info = useStore((s) => s.source?.agentInfo);
  const q = useStore((s) => s.question);
  const [gone, setGone] = useState(() => load('ask-dismissed', ''));
  const last = items.findLast((x): x is Turn => x.type === 'turn' && x.source !== 'edit');
  const live = info?.waiting === 'permission' || info?.waiting === 'question' || info?.waiting === 'terminal' ? info.waiting : null;
  // A screen before the agent attached: named by the tool in this window's terminal, as its strip names it.
  const [inTerminal, setInTerminal] = useState<string | null>(null);
  useEffect(() => { if (live === 'terminal' && !info?.connected) void window.trove?.pty.state().then((s) => setInTerminal(s ? (s.tool === 'codex' ? 'Codex' : 'Claude Code') : null), () => {}); }, [live, info?.connected]);
  const ended = last?.state === 'done' && info?.connected && info.waiting !== 'permission' ? askedIn(last.result) : ''; // not an old session's
  const turn = last ? `t:${last.id}:${last.endedAt ?? ''}` : ''; // what dismissing hides: an ask and the turn it ended stay hidden together
  const ask = live ? { id: `live:${info!.since}`, kind: live, text: info!.waitingText ?? '', at: info!.since ?? '' }
    : q ? { id: turn || `q:${q.at}`, kind: q.kind, text: q.text, at: q.at }
    : ended ? { id: turn, kind: 'question' as const, text: ended, at: last!.endedAt ?? last!.at }
    : null;
  if (!ask || ask.id === gone) return null;
  const dismiss = () => { setGone(ask.id); save('ask-dismissed', ask.id); if (q) void dismissQuestion(); };
  const Icon = ask.kind === 'permission' ? ShieldQuestion : ask.kind === 'terminal' ? SquareTerminal : MessageCircleQuestion;
  const [tool, ...rest] = ask.text.split('\n'); // a permission: the tool, then what it would do
  const wants = rest.join('\n').trim();
  const asks = ask.kind === 'question' ? ask.text.split('\n').filter((l) => l.trim()) : []; // AskUserQuestion's questions, one a line
  const title = ask.kind === 'permission' ? `${n.Agent} needs permission` : ask.kind === 'terminal' ? `${!info?.connected && inTerminal ? inTerminal : n.Agent} is waiting in the terminal` : ask.kind === 'reply' ? `${n.Agent} replied` : asks.length > 1 ? `${n.Agent} has ${asks.length} questions` : `${n.Agent} has a question`;
  return (
    <Event id="ask" node={<span className={cn(NODE, TONES.needs)}><Icon aria-hidden /></span>}>
      {/* Approval is asked in the agent's terminal, so the one action opens it. */}
      {/* The whole card opens the chat; its button says so for keyboard and screen readers. */}
      <Confirmation role="status" approval={{ id: ask.id }} state="approval-requested" onClick={window.trove ? (e) => { if (!(e.target as HTMLElement).closest('button')) void openChat(); } : undefined}
        className={cn('gap-1 border-dirty/30 bg-dirty/5 p-2.5', window.trove && 'cursor-pointer transition-colors hover:bg-dirty/10')}>
        <div className="flex min-h-5 items-center gap-2">
          <ConfirmationTitle className="min-w-0 flex-1 truncate text-[13px] font-medium text-foreground">{title}</ConfirmationTitle>
          {ask.at && <span className="shrink-0 text-xs text-muted-foreground">{ago(ask.at)}</span>}
          {!live && <IconButton label="Dismiss" className="-my-1 -mr-1 size-6 [&_svg]:size-3.5" onClick={dismiss}><X /></IconButton>}
        </div>
        <ConfirmationRequest>
          {ask.kind === 'terminal' ? <pre className="rounded-sm bg-background/60 px-1.5 py-1 font-mono text-[11px] whitespace-pre-wrap [overflow-wrap:anywhere]">{ask.text}</pre>
            : ask.kind === 'permission' && wants ? <div className="space-y-1 text-xs text-body">
              <p>{VERBS[tool!] ?? tool}</p>
              <pre className="line-clamp-6 rounded-sm bg-background/60 px-1.5 py-1 font-mono text-[11px] whitespace-pre-wrap [overflow-wrap:anywhere]">{wants}</pre>
            </div>
            : asks.length > 1 ? <ol className="list-decimal space-y-0.5 pl-4 text-xs text-body [overflow-wrap:anywhere]">{asks.map((a, k) => <li key={k}>{a}</li>)}</ol>
            : ask.text && <p className="line-clamp-4 text-xs text-body [overflow-wrap:anywhere]">{ask.text}</p>}
        </ConfirmationRequest>
        {window.trove && <ConfirmationActions className="mt-1 self-start">
          <ConfirmationAction variant="outline" size="xs" onClick={() => void openChat()}>
            <SquareTerminal />{ask.kind === 'reply' ? 'Open in chat' : ask.kind === 'terminal' ? 'Open terminal' : 'Answer in chat'}
          </ConfirmationAction>
        </ConfirmationActions>}
      </Confirmation>
    </Event>
  );
}

/** Every turn, oldest first. */
export function ActivityFeed() {
  const entries = useStore((s) => s.activity);
  const live = useStore((s) => !!s.source?.agentInfo?.connected);
  const asking = useStore((s) => { const w = s.source?.agentInfo?.waiting; return w === 'permission' || w === 'question' || w === 'terminal' || !!s.question; }); // a wait before any turn, as at a first start
  const landing = useStore((s) => s.landing);
  const items = useMemo(() => turnsOf(entries), [entries]);
  const shown = items;
  const [flipped, setFlipped] = useState<Record<string, boolean>>({});
  const list = useRef<HTMLOListElement>(null);
  // The Stack handoff from Changes: the newest turn lands where the stack went.
  const newest = [...shown].reverse().find((x) => x.type === 'turn')?.id;
  useLayoutEffect(() => {
    if (landing == null || !newest || landing === newest) return;
    set({ landing: null });
    list.current?.querySelector(`[data-turn="${CSS.escape(newest)}"]`)?.animate(
      [{ opacity: 0, transform: 'translateY(-8px) scale(.97)' }, { opacity: 1, transform: 'none' }], { duration: 240, easing: 'cubic-bezier(.2,1.25,.4,1)' });
  }, [landing, newest]);
  return (
    // Sticks to the newest event while the reader is at the end; the button brings them back.
    <Conversation className="h-full">
      <ConversationContent className="gap-0 p-0">
      {!shown.length && !asking ? <ConversationEmptyState className="items-start p-0 px-4 py-3 text-left"><p className="text-muted-foreground">No activity yet</p></ConversationEmptyState> : (
        <ol ref={list} className="p-3">
          {shown.map((x) => (x.type === 'divider'
            ? <DividerRow key={x.id} d={x} />
            : <TurnRow key={x.id} t={x} live={live} open={flipped[x.id] ?? ((x.state === 'running' || x.state === 'queued') && !(x.state === 'queued' && !live))}
                toggle={() => setFlipped((f) => ({ ...f, [x.id]: !(f[x.id] ?? (x.state === 'running' || x.state === 'queued')) }))} />))}
          <AskRow items={shown} />
        </ol>
      )}
      </ConversationContent>
      <ConversationScrollButton className="bottom-3 size-7" />
    </Conversation>
  );
}
