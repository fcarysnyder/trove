// Settings for this source, shaped like Hyperion's site settings: a rail of categories, a pane of
// rows under a sticky title, and nothing written until Save. Agent holds the app's own settings (desktop only).
import { AGENT_MODES, DEFAULT_DOC_TYPES, type AgentMode, type AgentSetup, type AgentTool, type GitScope, type Settings, type TerminalApp, type Theme } from '@trove/core/types';
import { Settings as Gear, X } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogClose, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { diffSettings, parseExclude, typeOn } from '@/lib/settings';
import { plural } from '@/lib/text';
import { cn } from '@/lib/utils';
import { saveSettings } from './actions';
import { modeLabel } from './Activity';
import { IconButton } from './bits';
import { ClaudeMark, OpenAIMark } from './brands';
import { get, set, useFolder, useStore } from './store';

const CATEGORIES = ['General', 'Documents', 'Source', 'Agent'] as const;
type Category = (typeof CATEGORIES)[number];
type Agent = { mode: AgentMode; terminal: TerminalApp };
const PLUGIN_TOOLS = [
  { tool: 'claude', name: 'Claude Code', short: 'Claude', Mark: ClaudeMark },
  { tool: 'codex', name: 'Codex', short: 'Codex', Mark: OpenAIMark },
] as const;

export function SettingsDialog() {
  const open = useStore((s) => s.settingsOpen);
  return (
    <Dialog open={open} onOpenChange={(o) => set({ settingsOpen: o })}>
      <DialogContent aria-describedby={undefined} showCloseButton={false}
        className="flex h-[85vh] w-[calc(100vw-80px)] max-w-[880px] gap-0 overflow-hidden rounded-lg border bg-background p-0 ring-0 sm:max-w-[880px]">
        {open && <Body />}
      </DialogContent>
    </Dialog>
  );
}

function Row({ label, note, htmlFor, children }: { label: string; note?: string; htmlFor?: string; children: ReactNode }) {
  return (
    <li className="flex items-center justify-between gap-6 py-3.5">
      <div className="flex min-w-0 flex-col gap-0.5">
        <Label htmlFor={htmlFor} className="text-sm font-semibold text-foreground">{label}</Label>
        {note && <span className="text-xs text-muted-foreground">{note}</span>}
      </div>
      <div className="flex min-h-9 shrink-0 items-center">{children}</div>
    </li>
  );
}

function Fact({ label, value }: { label: string; value: string | null }) {
  return (
    <Row label={label}>
      <span className="folder max-w-[420px] text-xs text-body" title={value ?? undefined}>{`\u200E${value ?? '–'}\u200E`}</span>
    </Row>
  );
}

function Body() {
  const saved = useStore((s) => s.settings);
  const source = useStore((s) => s.source);
  const folder = useFolder();
  const [category, setCategory] = useState<Category>('General');
  const [draft, setDraft] = useState<Settings>(() => get().settings);
  const [exclude, setExclude] = useState(() => get().settings.exclude.join('\n'));
  const [saving, setSaving] = useState(false);
  const bridge = window.trove;
  const [installed, setInstalled] = useState<TerminalApp[]>([]);
  const [agentSaved, setAgentSaved] = useState<Agent | null>(null);
  const [agent, setAgent] = useState<Agent | null>(null);
  // The Trove plugin, as the Connect dialog's step 2 reads and adds it; adding applies at once, not on Save.
  const [setup, setSetup] = useState<Record<AgentTool, AgentSetup> | null>(null);
  const [adding, setAdding] = useState<AgentTool | null>(null);
  const codex = source?.agentInfo?.id === 'codex' || get().recents.find((r) => r.path === source?.root)?.agent === 'codex';
  const addPlugin = (tool: AgentTool) => {
    setAdding(tool);
    bridge!.installPlugin(tool)
      .then(() => bridge!.agents().then(setSetup))
      .catch((e: unknown) => toast(e instanceof Error ? e.message : String(e)))
      .finally(() => setAdding(null));
  };
  useEffect(() => {
    if (!bridge) return;
    void bridge.agents().then(setSetup, () => {});
    void Promise.all([bridge.mode(), bridge.terminals()]).then(([mode, t]) => {
      const a = { mode, terminal: t.current };
      setInstalled(t.installed); setAgentSaved(a); setAgent(a);
    }, () => {});
  }, []);
  const full = { ...draft, exclude: parseExclude(exclude) };
  const diff = diffSettings(saved, full);
  const { patch } = diff;
  const agentChanged = { mode: !!agent && agent.mode !== agentSaved?.mode, terminal: !!agent && agent.terminal !== agentSaved?.terminal };
  const changes = diff.changes + Number(agentChanged.mode) + Number(agentChanged.terminal);
  const edit = (p: Partial<Settings>) => setDraft((d) => ({ ...d, ...p }));
  const editAgent = (p: Partial<Agent>) => setAgent((a) => a && { ...a, ...p });
  const clear = () => { setDraft(saved); setExclude(saved.exclude.join('\n')); setAgent(agentSaved); };
  const save = async () => {
    setSaving(true);
    try {
      if (agentChanged.terminal) await bridge!.setTerminal(agent!.terminal);
      if (agentChanged.mode) { await bridge!.setMode(agent!.mode); set({ agentMode: agent!.mode }); }
      if (diff.changes) await saveSettings(patch);
      set({ settingsOpen: false });
    } catch (e) {
      toast(e instanceof Error ? e.message : String(e));
    } finally {
      setSaving(false);
    }
  };
  const panes: Record<Category, ReactNode> = {
    General: (
      <>
        <Row label="Theme" htmlFor="set-theme">
          <Select value={draft.theme} onValueChange={(v) => edit({ theme: v as Theme })}>
            <SelectTrigger id="set-theme" size="default" className="w-[160px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="system">System</SelectItem>
              <SelectItem value="light">Light</SelectItem>
              <SelectItem value="dark">Dark</SelectItem>
            </SelectContent>
          </Select>
        </Row>
        <Row label="Show new" htmlFor="set-show-new">
          <Switch id="set-show-new" checked={draft.showNew} onCheckedChange={(v) => edit({ showNew: v })} />
        </Row>
      </>
    ),
    Documents: (
      <>
        {DEFAULT_DOC_TYPES.map((t) => (
          <Row key={t.id} label={t.label} note={t.extensions.join(', ')} htmlFor={`set-type-${t.id}`}>
            <Switch id={`set-type-${t.id}`} checked={typeOn(draft, t)} onCheckedChange={(v) => edit({ types: { ...draft.types, [t.id]: v } })} />
          </Row>
        ))}
        <Row label="Exclude" htmlFor="set-exclude">
          <Textarea id="set-exclude" value={exclude} onChange={(e) => setExclude(e.target.value)} placeholder="drafts/**" spellCheck={false}
            className="min-h-24 w-[280px] font-mono text-xs md:text-xs" />
        </Row>
      </>
    ),
    // A folder has no git scope or base: where it is and where Trove keeps its drafts and edits.
    Source: folder && source ? (
      <>
        <Fact label="Folder" value={source.root} />
        <Fact label="Trove state" value={source.stateDir} />
      </>
    ) : (
      <>
        <Row label="Scope" htmlFor="set-scope">
          <Select value={draft.scope} onValueChange={(v) => edit({ scope: v as GitScope })}>
            <SelectTrigger id="set-scope" size="default" className="w-[200px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="uncommitted">Uncommitted changes</SelectItem>
              <SelectItem value="branch">Branch vs base</SelectItem>
            </SelectContent>
          </Select>
        </Row>
        <Row label="Base" htmlFor="set-base">
          <Input id="set-base" value={draft.base ?? ''} disabled={draft.scope !== 'branch'} placeholder={source?.base ?? 'auto'} spellCheck={false}
            onChange={(e) => edit({ base: e.target.value.trim() || null })} className="h-8 w-[200px] font-mono text-xs md:text-xs" />
        </Row>
        <Fact label="Branch" value={source?.branch ?? null} />
        <Fact label="Repository" value={source?.root ?? null} />
        <Fact label="Review state" value={source?.stateDir ?? null} />
      </>
    ),
    Agent: (
      <>
        <Row label="Trove plugin">
          <div className="flex flex-col items-end gap-2">
            {PLUGIN_TOOLS.filter((t) => t.tool === 'claude' || codex).map(({ tool, name, short, Mark }) => {
              const s = setup?.[tool];
              return s === 'ready' ? <span key={tool} className="flex items-center gap-2 text-sm text-foreground"><Mark className="size-4" />Installed</span>
                : s === 'missing' ? <span key={tool} className="text-sm text-muted-foreground">{`${name} not installed`}</span>
                : s === 'old' ? <span key={tool} className="text-sm text-muted-foreground">Update Codex to add plugins</span>
                : (
                  <Button key={tool} variant="outline" disabled={s !== 'plugin' || !!adding} onClick={() => addPlugin(tool)}>
                    <Mark className="size-4" />{!s ? 'Checking…' : adding === tool ? 'Adding…' : `Add to ${short}`}
                  </Button>
                );
            })}
          </div>
        </Row>
        {agent && (
          <>
            <Row label="Start in" htmlFor="set-terminal">
              <Select value={agent.terminal} onValueChange={(v) => editAgent({ terminal: v as TerminalApp })}>
                <SelectTrigger id="set-terminal" size="default" className="w-[160px]"><SelectValue /></SelectTrigger>
                <SelectContent>{installed.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
              </Select>
            </Row>
            <Row label="Permission mode" htmlFor="set-mode">
              <Select value={agent.mode} onValueChange={(v) => editAgent({ mode: v as AgentMode })}>
                <SelectTrigger id="set-mode" size="default" className="w-[160px]"><SelectValue /></SelectTrigger>
                <SelectContent>{AGENT_MODES.map((m) => <SelectItem key={m} value={m}>{modeLabel(m)}</SelectItem>)}</SelectContent>
              </Select>
            </Row>
          </>
        )}
      </>
    ),
  };

  return (
    <div className="flex min-h-0 w-full flex-1">
      <aside className="flex w-[216px] shrink-0 flex-col gap-2.5 bg-card p-2.5">
        <div className="flex h-8 items-center gap-2 px-1.5 font-semibold text-foreground"><Gear className="size-4" aria-hidden />Settings</div>
        <nav aria-label="Settings categories" className="flex flex-col gap-0.5">
          {CATEGORIES.filter((c) => c !== 'Agent' || bridge).map((c) => (
            <Button key={c} variant="ghost" size="default" aria-current={c === category ? 'page' : undefined} onClick={() => setCategory(c)}
              className={cn('w-full justify-start px-2', c === category && 'bg-accent text-foreground')}>
              {c}
            </Button>
          ))}
        </nav>
      </aside>
      <section className="flex min-w-0 flex-1 flex-col">
        <div className="flex min-h-0 grow flex-col overflow-y-auto px-5 pb-5">
          <div className="sticky top-0 z-10 flex items-center bg-background pt-5 pb-2">
            <DialogTitle className="flex-1 text-base font-semibold text-foreground">{category}</DialogTitle>
            <IconButton label="Close" className="-mr-1" onClick={() => set({ settingsOpen: false })}><X /></IconButton>
          </div>
          <ul className="flex flex-col divide-y">{panes[category]}</ul>
        </div>
        <div className="flex shrink-0 items-center justify-end gap-2.5 border-t px-5 py-3">
          {changes === 0 ? (
            <DialogClose asChild><Button variant="ghost" size="default">Cancel</Button></DialogClose>
          ) : (
            <Button variant="ghost" size="default" onClick={clear}>Clear changes</Button>
          )}
          <Button size="default" disabled={!changes || saving} onClick={() => void save()}>
            {changes ? `Save ${plural(changes, 'change')}` : 'Save'}
          </Button>
        </div>
      </section>
    </div>
  );
}
