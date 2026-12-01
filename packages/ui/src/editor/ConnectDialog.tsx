// "Connect your agent", from the top bar's agent status: an agent per tab, its steps beside it. On the desktop each
// step shows where this Mac stands and does the work; the commands to copy come second, and are all a browser has.
import { attachCommand, PLUGIN_COMMANDS, type AgentSetup, type AgentTool } from '@trove/core/types';
import { Check, Copy, Ellipsis, Minus, Plus } from 'lucide-react';
import { Tabs } from 'radix-ui';
import { useEffect, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { copy } from '@/lib/copy';
import { cn } from '@/lib/utils';
import { ClaudeMark, OpenAIMark } from './brands';
import { IconButton, InstallCommand } from './bits';
import { set, useStore } from './store';

const AGENTS = [
  { tool: 'claude', name: 'Claude Code', short: 'Claude', Mark: ClaudeMark },
  { tool: 'codex', name: 'Codex', short: 'Codex', Mark: OpenAIMark },
] as const;
const PROMPTS = ['Review my docs', 'Review the changed markdown'];
const TAB = 'flex items-center gap-2.5 rounded-lg px-3 py-2 text-left text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring data-[state=active]:bg-muted data-[state=active]:text-foreground';

const Command = ({ label, value }: { label: string; value: string }) => (
  <div className="flex items-start gap-1">
    <code aria-label={label} className="min-w-0 flex-1 rounded-sm bg-background px-2 py-1.5 font-mono text-xs break-all text-foreground">{value}</code>
    <IconButton label={`Copy ${label}`} onClick={() => copy(value)}><Copy /></IconButton>
  </div>
);

function Step({ n, title, done, children }: { n: number; title: string; done?: boolean; children?: ReactNode }) {
  return (
    <li className="flex gap-3">
      <span className={cn('grid size-6 shrink-0 place-items-center rounded-full text-xs font-semibold', done ? 'bg-good text-background' : 'bg-secondary text-foreground')}>
        {done ? <><Check className="size-3.5" aria-hidden /><span className="sr-only">Done</span></> : n}
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <h3 className="flex min-h-6 items-center font-semibold text-foreground">{title}</h3>
        {children}
      </div>
    </li>
  );
}

export function ConnectDialog({ onStart }: { onStart: (tool: AgentTool) => void }) {
  const bridge = window.trove;
  const open = useStore((s) => s.setup);
  const source = useStore((s) => s.source)!;
  const agent = source.agentInfo;
  const [setup, setSetup] = useState<Record<AgentTool, AgentSetup> | null>(null);
  const [adding, setAdding] = useState<AgentTool | null>(null);
  // Asked again on each open and on coming back to the window: the user may have just installed a CLI.
  useEffect(() => {
    if (!open || !bridge) return;
    const read = () => void bridge.agents().then(setSetup, () => {});
    read();
    addEventListener('focus', read);
    return () => removeEventListener('focus', read);
  }, [open]);
  const close = () => set({ setup: false });
  const add = (tool: AgentTool) => {
    setAdding(tool);
    bridge!.installPlugin(tool)
      .then(() => bridge!.agents().then(setSetup))
      .catch((e: unknown) => toast(e instanceof Error ? e.message : String(e)))
      .finally(() => setAdding(null));
  };
  return (
    <Dialog open={open} onOpenChange={(o) => set({ setup: o })}>
      <DialogContent aria-describedby={undefined} className="flex h-[560px] flex-col gap-0 overflow-hidden p-0 sm:max-w-3xl">
        <DialogTitle className="border-b px-6 py-5 text-lg">Connect your agent</DialogTitle>
        <Tabs.Root defaultValue={agent?.connected && agent.id !== 'claude' ? agent.id : 'claude'} orientation="vertical" className="flex min-h-0 flex-1">
          <Tabs.List aria-label="Agents" className="flex w-48 shrink-0 flex-col gap-1 border-r p-2">
            {AGENTS.map(({ tool, short, Mark }) => <Tabs.Trigger key={tool} value={tool} className={TAB}><Mark className="size-4" />{short}</Tabs.Trigger>)}
            <Tabs.Trigger value="other" className={TAB}><Ellipsis className="size-4" aria-hidden />Other agents</Tabs.Trigger>
          </Tabs.List>
          {AGENTS.map(({ tool, name, short, Mark }) => {
            const s = setup?.[tool];
            const connected = !!agent?.connected && agent.id === tool;
            return (
              <Tabs.Content key={tool} value={tool} className="min-w-0 flex-1 overflow-y-auto p-6 outline-none">
                <ol className="flex flex-col gap-7">
                  <Step n={1} title={`Install ${name}`} done={connected || (!!s && s !== 'missing')}>
                    {s === 'missing' && <InstallCommand tool={tool} />}
                  </Step>
                  <Step n={2} title={`Add Trove to ${name}`} done={s === 'ready'}>
                    {bridge && s !== 'ready' && (
                      s === 'old' ? <span className="text-muted-foreground">Update Codex to add plugins</span> : (
                        <Button variant="outline" className="self-start" disabled={s !== 'plugin' || !!adding} onClick={() => add(tool)}>
                          <Mark className="size-4" />{!s ? 'Checking…' : adding === tool ? 'Adding…' : `Add to ${short}`}
                        </Button>
                      )
                    )}
                    {s !== 'ready' && (
                      <Collapsible defaultOpen={!bridge} className="rounded-lg border">
                        <CollapsibleTrigger className="group flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">
                          Or, install manually
                          <Plus className="size-4 group-data-[state=open]:hidden" aria-hidden /><Minus className="size-4 group-data-[state=closed]:hidden" aria-hidden />
                        </CollapsibleTrigger>
                        <CollapsibleContent className="px-3 pb-3"><Command label="plugin install command" value={PLUGIN_COMMANDS[tool]} /></CollapsibleContent>
                      </Collapsible>
                    )}
                  </Step>
                  <Step n={3} title="Run your first prompt" done={connected}>
                    {bridge
                      ? !connected && <Button className="self-start" disabled={s === 'missing'} onClick={() => { close(); onStart(tool); }}>Start {name}</Button>
                      : <Command label={`${name} start command`} value={attachCommand(tool, source.root, source.port)} />}
                    <div className="flex flex-col items-start gap-2">
                      {PROMPTS.map((p) => <Button key={p} variant="outline" size="sm" className="rounded-full font-normal" onClick={() => copy(p)}><Copy />{p}</Button>)}
                    </div>
                  </Step>
                </ol>
              </Tabs.Content>
            );
          })}
          <Tabs.Content value="other" className="min-w-0 flex-1 overflow-y-auto p-6 outline-none">
            <ol className="flex flex-col gap-7">
              <Step n={1} title="Stream the events log" done={!!agent?.connected && agent.id === 'other'}><Command label="events log" value={source.eventsLog} /></Step>
              <Step n={2} title="Run after each file"><Command label="done command" value={source.doneCommand} /></Step>
            </ol>
          </Tabs.Content>
        </Tabs.Root>
        <div className="flex items-center justify-between border-t px-6 py-3">
          <a href="https://github.com/fcarysnyder/trove#readme" target="_blank" rel="noreferrer" className="rounded-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">Learn more</a>
          <Button onClick={close}>Done</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
