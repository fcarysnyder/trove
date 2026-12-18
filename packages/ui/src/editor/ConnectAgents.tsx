// "Connect your agents": a card on the document canvas of the first window without an agent on a new install.
// Continue opens the setup (ConnectDialog); Maybe later puts it away. The top bar's Connect button opens the setup any time.
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { AntigravityMark, ClaudeMark, CursorMark, OpenAIMark, VSCodeMark } from './brands';
import { set, useStore } from './store';

// Each agent in a see-through box with Trove's glow behind it, Claude in the middle and largest; the outer two run off the
// card's edges. [name, box size, mark, mark size]. Cursor's pale facets need a dark box on a light page.
const STRIP: [string, string, typeof ClaudeMark, string][] = [
  ['Antigravity', 'size-11', AntigravityMark, 'size-6'],
  ['Codex', 'size-11', OpenAIMark, 'size-6'],
  ['Claude', 'size-15', ClaudeMark, 'size-9'],
  ['Cursor', 'size-11 *:last:not-dark:bg-[#14120b]/80', CursorMark, 'size-6'],
  ['VS Code', 'size-11', VSCodeMark, 'size-5'],
];

/** A see-through box with a slight orange glow behind it, brighter under the pointer. */
const Box = ({ className, children }: { className: string; children: React.ReactNode }) => (
  <div className={cn('group/box relative shrink-0', className)}>
    <span className="absolute -inset-5 bg-[radial-gradient(closest-side,var(--primary),transparent)] opacity-25 transition-opacity duration-300 group-hover/box:opacity-50 motion-reduce:transition-none" />
    <div className="relative grid size-full place-items-center rounded-lg border bg-card/25 text-foreground shadow-md">
      {children}
    </div>
  </div>
);

// The desktop opens the editor with ?waiting=claude|codex after starting that agent.
const waiting = new URLSearchParams(location.search).has('waiting');

/** Whether this window's terminal runs an agent: it may not have attached yet. */
function useRunning() {
  const [running, setRunning] = useState(waiting);
  useEffect(() => {
    const pty = window.trove?.pty;
    if (!pty) return;
    void pty.state().then((s) => { if (s) setRunning(s.exitCode === null); }, () => {});
    const offData = pty.onData(() => setRunning(true));
    const offExit = pty.onExit(() => setRunning(false));
    return () => { offData(); offExit(); };
  }, []);
  return running;
}

/** Asked once, and only while the card would show: the app answers yes to one window per install. */
function useFirstRun(ask: boolean) {
  const [first, setFirst] = useState<boolean | null>(null);
  useEffect(() => {
    if (!ask || first !== null || !window.trove) return;
    void window.trove.connectIntro().then(setFirst, () => setFirst(false));
  }, [ask, first]);
  return first === true;
}

export function ConnectAgents() {
  const connected = useStore((s) => !s.source || !!s.source.agentInfo?.connected);
  const later = useStore((s) => s.later);
  const running = useRunning();
  const first = useFirstRun(!!window.trove && !connected && !running && !later);
  if (!window.trove || connected || running || later || !first) return null;
  const close = (setup = false) => set({ later: true, setup });
  return (
    <section aria-labelledby="connect-agents" onKeyDown={(e) => { if (e.key === 'Escape') close(); }}
      className="absolute top-4 right-4 z-30 flex max-h-[calc(100%-2rem)] w-[260px] max-w-[calc(100%-2rem)] flex-col overflow-y-auto rounded-xl border bg-popover text-sm text-popover-foreground shadow-2xl animate-in fade-in-0 slide-in-from-top-2 motion-reduce:animate-none">
      <div className="h-30 shrink-0 overflow-hidden border-b bg-background bg-[radial-gradient(ellipse_75%_90%_at_50%_50%,color-mix(in_srgb,var(--primary)_9%,transparent),transparent)]">
        <div aria-hidden className="flex h-full items-center justify-center gap-3 [mask-image:linear-gradient(to_right,transparent_-8%,black_14%,black_86%,transparent_108%)]">
          {STRIP.map(([name, size, Mark, mark]) => (
            <Box key={name} className={size}><Mark className={mark} /></Box>
          ))}
        </div>
      </div>
      <div className="flex flex-col gap-1.5 p-3">
        <h2 id="connect-agents" className="text-sm leading-5 font-medium text-foreground">Connect your agents</h2>
        <p className="text-[13px] leading-[18px] text-muted-foreground">Agents read your comments, rewrite your docs and send each file back for you to review.</p>
        <div className="flex items-center gap-1 pt-1.5">
          <Button variant="secondary" className="h-8 border-border px-5 text-[13px]" onClick={() => close(true)}>Continue</Button>
          <Button variant="ghost" className="h-8 px-4 text-[13px] text-muted-foreground" onClick={() => close()}>Maybe later</Button>
        </div>
      </div>
    </section>
  );
}
