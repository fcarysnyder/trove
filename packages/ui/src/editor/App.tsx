import { useEffect, useRef, useState } from 'react';
import type { PanelImperativeHandle } from 'react-resizable-panels';
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from '@/components/ui/resizable';
import { Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { load, save } from '@/lib/storage';
import { applyTheme } from '@/lib/theme';
import { cn } from '@/lib/utils';
import { init, togglePanel } from './actions';
import { ChangesColumn, useNeedsYou } from './ChangesColumn';
import { DocColumn } from './DocColumn';
import { FilesColumn } from './FilesColumn';
import { onKey } from './keys';
import { CommentPopover, SelectionToolbar } from './SelectionToolbar';
import { SettingsDialog } from './SettingsDialog';
import { get, set, useStore } from './store';
import { TitleStrip } from './bits';
import { TopBar } from './TopBar';
import { ModalEditor } from './doc/Editors';

const WIDTH = { files: 260, changes: 440 };
// The Agent pane (`changes`) holds the history and the comments, so it gets more room than the file tree.
const RANGE = { files: [180, 420], changes: [400, '60%'] } as const;

export function App() {
  const theme = useStore((s) => s.settings.theme);
  const agent = useStore((s) => s.source?.agentInfo?.id ?? s.source?.agent ?? 'claude');
  const question = useStore((s) => !!s.question);
  const name = useStore((s) => s.source && (s.source.worktree && !s.source.worktree.main ? `${s.source.worktree.name} · ${s.source.repo.name}` : s.source.repo?.name ?? s.source.name));
  useEffect(() => applyTheme(theme), [theme]);
  const loaded = useStore((s) => !!s.source);
  useEffect(() => { if (loaded) window.trove?.setTheme?.(theme); }, [theme, loaded]); // Home opens in the theme last used here
  useEffect(() => { document.documentElement.dataset.agent = agent; }, [agent]);
  const needs = !!useNeedsYou();
  useEffect(() => { document.title = `${needs ? '● ' : ''}${question ? '(1) ' : ''}${name ? `${name} · ` : ''}Trove`; }, [needs, question, name]);
  useEffect(() => window.trove?.attention(needs), [needs]); // the desktop's own title and the Dock badge
  useEffect(() => {
    void init();
    const collapsed = () => {
      const p = get().pick;
      if (p && p.range.startContainer.ownerDocument === document && document.getSelection()?.isCollapsed) set({ pick: null });
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('selectionchange', collapsed);
    return () => { document.removeEventListener('keydown', onKey); document.removeEventListener('selectionchange', collapsed); };
  }, []);
  return (
    <TooltipProvider delayDuration={300}>
      <div className="flex h-screen flex-col">
        <TitleStrip title="Trove" />
        <TopBar />
        <Columns />
      </div>
      <SelectionToolbar />
      <CommentPopover />
      <ModalEditor />
      <SettingsDialog />
      <Toaster theme={theme} position="bottom-right" />
    </TooltipProvider>
  );
}

/** Files | file | Changes. Sides stay within 180-420px and leave the centre at least 360px; widths and hidden columns are remembered. */
function Columns() {
  const hidden = useStore((s) => s.hidden);
  const files = useRef<PanelImperativeHandle>(null);
  const changes = useRef<PanelImperativeHandle>(null);
  const [widths] = useState(() => ({ ...WIDTH, ...load<Partial<typeof WIDTH>>('widths', {}) }));
  const [animate, setAnimate] = useState(false);
  useEffect(() => {
    // Drawer motion starts after the first paint, so restoring a hidden column on load is instant.
    const id = requestAnimationFrame(() => requestAnimationFrame(() => setAnimate(true)));
    return () => cancelAnimationFrame(id);
  }, []);
  useEffect(() => {
    for (const [name, ref] of [['files', files], ['changes', changes]] as const) {
      const p = ref.current;
      if (!p) continue;
      if (hidden[name] && !p.isCollapsed()) p.collapse();
      if (!hidden[name] && p.isCollapsed()) p.resize(widths[name]); // back to the remembered width, not the minimum
    }
  }, [hidden]);
  const side = (name: 'files' | 'changes') => ({
    id: name,
    panelRef: name === 'files' ? files : changes,
    collapsible: true,
    collapsedSize: 0,
    minSize: RANGE[name][0],
    maxSize: RANGE[name][1],
    defaultSize: hidden[name] ? 0 : widths[name],
    groupResizeBehavior: 'preserve-pixel-size' as const,
  });
  // A drag or the keyboard: dragging a side shut hides it like its button does; an open side's width is remembered.
  const changed = (_: unknown, meta: { isUserInteraction: boolean }) => {
    if (!meta.isUserInteraction) return;
    for (const [name, ref] of [['files', files], ['changes', changes]] as const) {
      const px = ref.current?.getSize().inPixels ?? 0;
      if (!px !== get().hidden[name]) togglePanel(name, !px);
      if (px) widths[name] = Math.round(px);
    }
    save('widths', widths);
  };
  // The drawers draw their own borders, so a collapsed drawer takes its line with it; the handle is an
  // invisible strip over that border that lights up on hover and while dragging.
  const handle = 'z-10 w-0 bg-transparent hover:after:bg-foreground/50 data-[separator=active]:after:bg-foreground/50';
  const reset = (name: 'files' | 'changes') => () => (name === 'files' ? files : changes).current?.resize(WIDTH[name]);
  return (
    <ResizablePanelGroup orientation="horizontal" onLayoutChanged={changed} className={cn('min-h-0 flex-1', animate && 'animate')}>
      <ResizablePanel {...side('files')}><div inert={hidden.files} className="h-full border-r">{<FilesColumn />}</div></ResizablePanel>
      <ResizableHandle aria-label="Resize files" disableDoubleClick onDoubleClick={reset('files')} className={handle} />
      <ResizablePanel id="file" minSize={360}><DocColumn /></ResizablePanel>
      <ResizableHandle aria-label="Resize changes" disableDoubleClick onDoubleClick={reset('changes')} className={handle} />
      <ResizablePanel {...side('changes')}><div inert={hidden.changes} className="h-full border-l">{<ChangesColumn />}</div></ResizablePanel>
    </ResizablePanelGroup>
  );
}
