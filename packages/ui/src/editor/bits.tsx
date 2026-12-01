// Small shared pieces: how long since, a count badge, an icon button with a tooltip, a folder + name label.
import { INSTALL_COMMANDS, type AgentTool, type SourceInfo } from '@trove/core/types';
import { Copy } from 'lucide-react';
import { useEffect, useState, type ComponentProps, type ReactNode } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import { copy } from '@/lib/copy';
import { dirOf, folderText, nameOf } from '@/lib/text';

/** An underlined tab trigger (radix Tabs): the Agent pane's and Home's. */
export const TAB = '-mb-px flex items-center gap-1.5 border-b-2 border-transparent font-semibold text-muted-foreground outline-none hover:text-foreground focus-visible:text-foreground data-[state=active]:border-foreground data-[state=active]:text-foreground';

/** How long since `iso`, ticking each second ("12s", "3m 04s", "1h 02m"); '' without one. */
export function useElapsed(iso: string | null | undefined) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (!iso) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [iso]);
  if (!iso) return '';
  const s = Math.max(0, Math.floor((now - Date.parse(iso)) / 1000));
  const two = (n: number) => String(n).padStart(2, '0');
  return s < 60 ? `${s}s` : s < 3600 ? `${Math.floor(s / 60)}m ${two(s % 60)}s` : `${Math.floor(s / 3600)}h ${two(Math.floor(s / 60) % 60)}m`;
}

export const Count = ({ n, className }: { n: number; className?: string }) => (
  <Badge variant="secondary" className={cn('h-4 min-w-4 rounded-full px-1 text-[11px] leading-4 tabular-nums', className)}>{n}</Badge>
);

/** A ghost icon button whose label is its tooltip and its accessible name. */
export function IconButton({ label, tip, children, className, side, ...props }: ComponentProps<typeof Button> & { label: string; tip?: ReactNode; side?: 'top' | 'bottom' | 'left' | 'right' }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button variant="ghost" size="icon-sm" aria-label={label} className={cn('text-muted-foreground [&_svg]:size-4', className)} {...props}>
          {children}
        </Button>
      </TooltipTrigger>
      <TooltipContent side={side}>{tip ?? label}</TooltipContent>
    </Tooltip>
  );
}

/** Folder (truncated from its start) then the file name. Its holder gives the full path (a title or a tooltip). */
export function PathLabel({ path, className, nameClass }: { path: string; className?: string; nameClass?: string }) {
  const dir = dirOf(path);
  return (
    <span className={cn('flex min-w-0 items-center', className)}>
      {/* The folder gives way first; the name truncates only once it is gone. */}
      {dir && <span className="folder min-w-0 shrink-[100] font-normal text-muted-foreground">{folderText(dir)}</span>}
      <span className={cn('min-w-0 truncate', nameClass)}>{nameOf(path)}</span>
    </span>
  );
}

/** What an empty queue means in this scope. */
export const nothingText = (source: SourceInfo | null) =>
  source?.scope === 'branch' ? `No changes since ${source.base ?? 'the base'}` : 'No uncommitted changes';

/** The desktop's title bar on the Mac: the strip the window drags by, with the traffic lights in it and `title` centred. */
export const TitleStrip = ({ title }: { title?: string }) =>
  window.trove && /Mac/.test(navigator.userAgent)
    ? <div aria-hidden className="flex h-8 shrink-0 items-center justify-center border-b text-[13px] font-medium text-muted-foreground select-none [-webkit-app-region:drag]">{title}</div> : null;

/** A missing agent CLI and the command that installs it. */
export const InstallCommand = ({ tool }: { tool: AgentTool }) => (
  <div className="flex flex-col gap-1">
    <span className="text-xs text-muted-foreground">{tool === 'claude' ? 'Claude Code' : 'Codex'} not installed</span>
    <div className="flex items-start gap-1">
      <code className="min-w-0 flex-1 rounded-sm bg-background px-2 py-1 font-mono text-xs break-all text-foreground">{INSTALL_COMMANDS[tool]}</code>
      <IconButton label="Copy install command" onClick={() => copy(INSTALL_COMMANDS[tool])}><Copy /></IconButton>
    </div>
  </div>
);
