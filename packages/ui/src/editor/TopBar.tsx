import { countStates } from '@trove/core/anchor';
import { openError } from '@/lib/openError';
import type { AgentTool } from '@trove/core/types';
import { ChevronLeft, ChevronRight, CircleCheck, House, Settings, Unplug } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { PROGRESS, stateInfo } from '@/lib/status';
import { cn } from '@/lib/utils';
import { step, visible } from './actions';
import { IconButton } from './bits';
import { ConnectDialog } from './ConnectDialog';
import { Icon } from './StateIcon';
import { get, set, useFolder, useNames, useStore } from './store';
import { Switcher } from './Switcher';

const SEG: Record<string, string> = {
  accepted: 'bg-good', updated: 'bg-agent', drafts: 'bg-dirty', edited: 'bg-muted-foreground/60', working: 'bg-muted-foreground',
  skipped: 'bg-muted-foreground/30', pending: 'bg-border', rejected: 'bg-destructive',
};

export function TopBar() {
  useStore((s) => s.files);
  const source = useStore((s) => s.source);
  const folder = useFolder();
  const offline = useStore((s) => s.offline);
  const hasSettings = useStore((s) => s.hasSettings);
  const current = useStore((s) => s.current?.path);
  useStore((s) => s.filterOff);
  useStore((s) => s.query);
  const list = visible(get());
  const pos = list.findIndex((f) => f.path === current) + 1;
  return (
    // GitHub Desktop's toolbar: full-height segments on the left, and the empty space drags the window.
    <header className="grid h-14 grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-2 border-b pr-4 whitespace-nowrap [-webkit-app-region:drag] xl:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] [&_:is(button,[tabindex])]:[-webkit-app-region:no-drag]">
      <div className="flex h-full min-w-0 items-stretch">
        {window.trove && (
          <Tooltip>
            <TooltipTrigger asChild>
              <button aria-label="Home" onClick={() => void window.trove!.home()}
                className="grid w-14 shrink-0 place-items-center border-r text-muted-foreground outline-none hover:bg-accent hover:text-foreground focus-visible:bg-accent [&_svg]:size-4.5">
                <House />
              </button>
            </TooltipTrigger>
            <TooltipContent>Home</TooltipContent>
          </Tooltip>
        )}
        <Switcher />
      </div>
      <div className="flex items-center gap-2">
        {/* A folder is browsed in its tree, not reviewed in order: no progress, count or stepping. */}
        {!folder && <>
          <Progress />
          <span className="text-xs text-muted-foreground tabular-nums">{pos || '–'} / {list.length}</span>
          <IconButton label="Previous file" tip="Previous file (←, k)" onClick={() => step(-1)}><ChevronLeft /></IconButton>
          <IconButton label="Next file" tip="Next file (→, j)" onClick={() => step(1)}><ChevronRight /></IconButton>
        </>}
      </div>
      <div className="flex items-center justify-self-end gap-2">
        {offline && (
          <span role="status" aria-live="polite" className="inline-flex items-center gap-1.5 text-xs text-dirty">
            <Unplug className="size-4" aria-hidden />Disconnected
          </span>
        )}
        {source && <Connect />}
        {hasSettings && <IconButton label="Settings" onClick={() => set({ settingsOpen: true })}><Settings /></IconButton>}
      </div>
    </header>
  );
}

/** One segment per state over every changed file, whatever the tree shows; the tooltip lists every state. */
function Progress() {
  const files = useStore((s) => s.files);
  const n = useNames();
  const [hot, setHot] = useState<string | null>(null);
  const c = countStates(files);
  const shown = PROGRESS.filter((s) => c[s]);
  const label = `${shown.map((s) => `${c[s]} ${stateInfo(s, n).words}`).join(', ')} of ${files.length}`;
  return (
    <span className="mr-2 flex items-center gap-2 text-xs text-muted-foreground">
      <Tooltip>
        <TooltipTrigger asChild>
          <span role="img" tabIndex={0} aria-label={label} className="flex h-2.5 w-[100px] overflow-hidden rounded-full bg-muted outline-offset-3 focus-visible:outline-2 focus-visible:outline-ring">
            {PROGRESS.map((s, i) => (
              <span
                key={s}
                onMouseEnter={() => setHot(s)}
                onMouseLeave={() => setHot(null)}
                className={cn(SEG[s], 'transition-[flex-grow,min-width] duration-300 ease-(--ease-out) motion-reduce:transition-none', c[s] ? 'min-w-[3px]' : 'min-w-0', c[s] && i && shown[0] !== s ? 'ml-px' : '')}
                style={{ flex: `${c[s]} 0 0` }}
              />
            ))}
          </span>
        </TooltipTrigger>
        <TooltipContent arrow={false} side="bottom" align="end" sideOffset={10} aria-hidden className="block min-w-[200px] border bg-popover px-3 py-2 text-body shadow-lg">
          {PROGRESS.map((s) => {
            const info = stateInfo(s, n);
            return (
              <div key={s} className={cn('mt-1 flex items-center gap-2 first:mt-0', !c[s] && 'opacity-60', hot === s && '[&>span]:text-foreground')}>
                <Icon name={info.icon} tone={s === 'working' ? '' : s} className={cn('size-3.5', s === 'working' && 'animate-none')} />
                <span className="flex-1">{info.label}</span>
                <b className={cn('font-semibold', c[s] ? 'text-foreground' : 'font-normal text-muted-foreground')}>{c[s]}</b>
              </div>
            );
          })}
          <div className="mt-2 flex items-center border-t pt-2">
            <span className="flex-1">Total</span>
            <b className="font-semibold text-foreground">{files.length}</b>
          </div>
        </TooltipContent>
      </Tooltip>
      <span className="max-[700px]:hidden">{c.accepted} accepted</span>
    </span>
  );
}

/** Who is attached; the button opens the setup (ConnectDialog), which starts one. */
function Connect() {
  const source = useStore((s) => s.source)!;
  const n = useNames();
  const agent = source.agentInfo;
  const start = (tool: AgentTool) => void window.trove!.open({ path: source.root, agent: tool, kind: source.kind }).catch(openError);
  return (
    <>
      <Button variant="ghost" size="sm" aria-haspopup="dialog" className="gap-1.5 px-2 text-xs font-normal text-foreground" onClick={() => set({ setup: true, later: true })}>
        {agent?.connected
          ? <><CircleCheck className="size-3.5 text-good" aria-hidden />{n.Agent} connected</>
          : <><span className="size-2 rounded-full border border-muted-foreground" aria-hidden />No agent connected</>}
      </Button>
      <ConnectDialog onStart={start} />
    </>
  );
}
