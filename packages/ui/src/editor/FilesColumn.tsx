import type { FileRow } from '@trove/core/types';
import { ChevronRight, FileCode, FilePen, FileText, ListFilter, Lock, PanelLeftClose, Plus, Search, X } from 'lucide-react';
import { useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactElement, type ReactNode, type Ref } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Dialog, DialogContent, DialogFooter, DialogTitle } from '@/components/ui/dialog';
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from '@/components/ui/input-group';
import { Label } from '@/components/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Switch } from '@/components/ui/switch';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { countKeys, FILTERS, isPendingOnly, markRange, matches, PENDING_OFF, toggleOff, type FilterKey } from '@/lib/filter';
import { stateInfo, type Names } from '@/lib/status';
import { dirOf, nameOf } from '@/lib/text';
import { cn } from '@/lib/utils';
import { acceptAll, createFile, createPr, open, prReady, reveal, setFilters, shown, togglePanel, visible } from './actions';
import { Count, IconButton, nothingText } from './bits';
import { DirMenu, PathMenu } from './PathMenu';
import { StateIcons } from './StateIcon';
import { get, set, useFolder, useNames, useStore } from './store';

/** The tree row to land on after the search: the open file's, else the first. */
const focusTree = () => {
  const row = document.querySelector<HTMLElement>('[data-tree-row][aria-current]') ?? document.querySelector<HTMLElement>('[data-tree-row]');
  if (row) row.focus();
  else (document.activeElement as HTMLElement | null)?.blur();
};

export function FilesColumn() {
  const files = useStore((s) => s.files);
  const off = useStore((s) => s.filterOff);
  const query = useStore((s) => s.query);
  const loaded = useStore((s) => s.loaded);
  const source = useStore((s) => s.source);
  const committedOpen = useStore((s) => s.committedOpen);
  const rejectedOpen = useStore((s) => s.rejectedOpen);
  const s = get();
  const folders = visible(s);
  const committed = files.filter((f) => f.committed && shown(s)(f));
  const rejected = files.filter((f) => !f.committed && f.state === 'rejected' && shown(s)(f));
  const none = files.length > 0 && !folders.length && !committed.length && !rejected.length;
  const pending = folders.filter((f) => f.state === 'queue').length;
  const n = useNames();
  const folder = useFolder();
  const onSearchKey = (e: ReactKeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      set({ query: '' });
      requestAnimationFrame(focusTree);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const first = folders[0] ?? committed[0] ?? rejected[0];
      if (first) void reveal(first.path).then(() => requestAnimationFrame(focusTree));
    }
  };
  return (
    <section aria-label="Files" className="flex h-full min-w-0 flex-col">
      <div className="flex min-h-11 shrink-0 items-center gap-1 border-b pr-2 pl-4">
        <span className="flex-1 font-semibold text-foreground">Files</span>
        {/* A folder is edited in place: no review to accept, open a PR for or filter by. */}
        {!folder && pending > 0 && <Button variant="ghost" size="sm" className="text-muted-foreground" onClick={() => void acceptAll()}>Accept all</Button>}
        {!folder && prReady(files) && (
          <Button variant="ghost" size="sm" className="text-muted-foreground" disabled={!source?.agentInfo?.connected} onClick={() => void createPr(n.agent)}>Create PR</Button>
        )}
        {!folder && <Filters off={off} />}
        <NewFile />
        <IconButton side="bottom" label="Hide files" tip="Hide files ([)" onClick={() => togglePanel('files', true)}><PanelLeftClose /></IconButton>
      </div>
      <div className="shrink-0 px-2 pt-2">
        <InputGroup className="h-8">
          <InputGroupAddon><Search aria-hidden /></InputGroupAddon>
          <InputGroupInput id="file-search" value={query} placeholder="Search files" aria-label="Search files" autoComplete="off" spellCheck={false}
            onChange={(e) => set({ query: e.target.value })} onKeyDown={onSearchKey} />
          {query && (
            <InputGroupAddon align="inline-end">
              <InputGroupButton size="icon-xs" aria-label="Clear search" title="Clear search" onClick={() => { set({ query: '' }); document.getElementById('file-search')?.focus(); }}><X /></InputGroupButton>
            </InputGroupAddon>
          )}
        </InputGroup>
      </div>
      {/* Radix lays the viewport's content out as a table, which grows to the longest name; as a block, names truncate. */}
      <ScrollArea className="min-h-0 flex-1 [&_[data-slot=scroll-area-viewport]>div]:!block">
        <nav aria-label="Files" className="p-2">
          {loaded && !files.length && <p className="px-1 py-1.5 text-[13px] text-muted-foreground">{folder ? 'No documents' : nothingText(source)}</p>}
          {none ? (
            <p className="flex items-center gap-1 px-1 py-1.5 text-[13px] text-muted-foreground">
              No files match
              <Button variant="link" size="sm" className="h-auto px-1 text-[13px] text-foreground" onClick={() => { set({ query: '' }); setFilters([]); }}>Clear</Button>
            </p>
          ) : (
            <>
              <Folders list={folders} query={query} head />
              <Section label="Committed" list={committed} query={query} open={committedOpen || !!query} onOpenChange={(o) => set({ committedOpen: o })} />
              <Section label="Rejected" list={rejected} query={query} open={rejectedOpen || !!query} onOpenChange={(o) => set({ rejectedOpen: o })} />
            </>
          )}
        </nav>
      </ScrollArea>
      {/* Every column draws its bottom bar, so the line runs across the window; a folder's is empty here. */}
      <div className="flex min-h-12 shrink-0 items-center gap-2 border-t px-4">
        {!folder && <>
          <Switch id="pending-only" size="default" checked={isPendingOnly(off)} onCheckedChange={(v) => setFilters(v ? PENDING_OFF : [])} />
          <Label htmlFor="pending-only" className="text-xs font-normal text-muted-foreground">Pending only</Label>
        </>}
      </div>
    </section>
  );
}

/** Every folder the list has files in, with its parents; '' is the root. */
const folderList = (files: FileRow[]) => {
  const all = new Set(['']);
  for (const f of files) for (let d = dirOf(f.path); d && d !== '/' && !all.has(d); d = dirOf(d)) all.add(d);
  return [...all].sort();
};

/** + : a modal for the file's type (.md or .mdx), name and folder. */
function NewFile() {
  const [open, setOpen] = useState(false);
  const [ext, setExt] = useState<'md' | 'mdx'>('md');
  const [name, setName] = useState('untitled');
  const [dir, setDir] = useState('');
  const files = useStore((s) => s.files);
  const root = useStore((s) => s.source?.root);
  const show = () => { setName('untitled'); setDir(dirOf(get().current?.path ?? '')); setOpen(true); };
  const submit = async () => { if (name.trim() && await createFile(ext, name, dir)) setOpen(false); };
  return (
    <>
      <IconButton label="New file" tip="New markdown file" onClick={show}><Plus /></IconButton>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent aria-describedby={undefined} className="sm:max-w-sm">
          <DialogTitle>New file</DialogTitle>
          <form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); void submit(); }}>
            <ToggleGroup type="single" variant="outline" value={ext} aria-label="File type" className="w-full"
              onValueChange={(v) => v && setExt(v as 'md' | 'mdx')}>
              <ToggleGroupItem value="md" className="flex-1 data-[state=on]:bg-primary data-[state=on]:text-primary-foreground">.md</ToggleGroupItem>
              <ToggleGroupItem value="mdx" className="flex-1 data-[state=on]:bg-primary data-[state=on]:text-primary-foreground">.mdx</ToggleGroupItem>
            </ToggleGroup>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="new-name">Name</Label>
              <InputGroup>
                <InputGroupInput id="new-name" autoFocus value={name} autoComplete="off" spellCheck={false} onChange={(e) => setName(e.target.value)} onFocus={(e) => e.target.select()} />
                <InputGroupAddon align="inline-end" className="text-muted-foreground">.{ext}</InputGroupAddon>
              </InputGroup>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Folder</Label>
              <Select value={dir || '.'} onValueChange={(v) => setDir(v === '.' ? '' : v)}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {folderList(files).map((d) => <SelectItem key={d || '.'} value={d || '.'}>{d || <>{nameOf(root ?? '') || '/'}<Badge variant="secondary" className="ml-2">root</Badge></>}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={!name.trim()}>Create</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}

/** One checkbox per review state and Committed; an unchecked one leaves the tree. Counts follow the search. */
function Filters({ off }: { off: FilterKey[] }) {
  const n = useNames();
  const files = useStore((s) => s.files);
  const query = useStore((s) => s.query);
  const counts = countKeys(files.filter((f) => matches(f.path, query)));
  const label = (k: FilterKey) => (k === 'committed' ? 'Committed' : stateInfo(k, n).label);
  const row = (k: FilterKey) => (
    <Label key={k} className="rounded-sm px-2 py-1.5 font-normal text-body hover:bg-accent hover:text-foreground">
      <Checkbox aria-label={label(k)} checked={!off.includes(k)} onCheckedChange={(v) => setFilters(toggleOff(off, k, v === true))} />
      <span className="flex-1">{label(k)}</span>
      <span className="text-xs text-muted-foreground tabular-nums">{counts[k]}</span>
    </Label>
  );
  return (
    <Popover>
      <Tooltip>
        <TooltipTrigger asChild>
          <PopoverTrigger asChild>
            <Button variant="ghost" size={off.length ? 'sm' : 'icon-sm'} aria-label="Filters" className="text-muted-foreground [&_svg]:size-4">
              <ListFilter />{off.length > 0 && <Count n={off.length} />}
            </Button>
          </PopoverTrigger>
        </TooltipTrigger>
        <TooltipContent>Filters</TooltipContent>
      </Tooltip>
      <PopoverContent side="right" align="start" className="w-60 gap-0 p-1">
        {FILTERS.filter((k) => k !== 'committed').map(row)}
        <Separator className="my-1" />
        {row('committed')}
        <Button variant="ghost" size="default" disabled={!off.length} className="mt-1 justify-start px-2 font-normal" onClick={() => setFilters([])}>Clear filters</Button>
      </PopoverContent>
    </Popover>
  );
}

/** A closed-by-default section at the end of the tree, shown only when it has files. */
function Section({ label, list, query, open, onOpenChange }: { label: string; list: FileRow[]; query: string; open: boolean; onOpenChange: (o: boolean) => void }) {
  if (!list.length) return null;
  return (
    <Collapsible open={open} onOpenChange={onOpenChange} className="mt-3">
      <CollapsibleTrigger className="group flex w-full items-center gap-1.5 rounded-sm px-1 py-1.5 text-[13px] text-body outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">
        <ChevronRight className="size-3.5 transition-transform duration-150 group-data-[state=open]:rotate-90 motion-reduce:transition-none" aria-hidden />
        <span>{label}</span>
        <Count n={list.length} />
      </CollapsibleTrigger>
      <CollapsibleContent><Folders list={list} query={query} /></CollapsibleContent>
    </Collapsible>
  );
}

/** The file name with the search's hit marked. */
function Name({ path, query }: { path: string; query: string }) {
  const name = nameOf(path);
  const r = markRange(path, query);
  // Truncated in the middle: the end (the last few characters and the extension) always shows.
  const cut = Math.max(0, name.length - (name.length - (name.lastIndexOf('.') + 1 || name.length) + 6));
  const part = (from: number, to: number) => {
    if (!r || r[1] <= from || r[0] >= to) return name.slice(from, to);
    const a = Math.max(r[0], from), b = Math.min(r[1], to);
    return <>{name.slice(from, a)}<mark className="rounded-[2px] bg-foreground/15 text-foreground">{name.slice(a, b)}</mark>{name.slice(b, to)}</>;
  };
  return <><span data-name className="truncate">{part(0, cut)}</span><span className="shrink-0 whitespace-pre">{part(cut, name.length)}</span></>;
}

/** A folder's row has no review state: the file's type. */
const FileIcon = ({ file }: { file: FileRow }) => {
  const I = file.kind === 'html' ? FileCode : FileText;
  return <I className="size-4 shrink-0 text-muted-foreground" aria-hidden />;
};

/** What still means something in a folder: the agent working on it (locked), its update since your last send, your edit. */
function Marks({ file, names }: { file: FileRow; names: Names }) {
  const marks = ([[file.state === 'working', Lock, 'working'], [file.updated, null, 'updated'], [file.edited, FilePen, 'edited']] as const).filter(([on]) => on);
  return marks.map(([, I, s]) => {
    const label = stateInfo(s, names).label;
    // The agent's update is a dot in the agent's colour, in the icons' 14px slot.
    return I ? <I key={s} role="img" aria-label={label} className="size-3.5 shrink-0 text-muted-foreground"><title>{label}</title></I>
      : <span key={s} role="img" aria-label={label} title={label} className="mx-[3px] size-2 shrink-0 rounded-full bg-agent" />;
  });
}

type Dir = { dir: string; items: (FileRow | Dir)[] };
const isDir = (x: FileRow | Dir): x is Dir => 'items' in x;
const firstFile = (d: Dir): string => { const x = d.items[0]!; return isDir(x) ? firstFile(x) : x.path; };

/** The list as nested folders, each folder and file where it first appears, so the tree keeps the list's order (n / N). */
function nest(list: FileRow[]): Dir {
  const root: Dir = { dir: '', items: [] };
  const dirs = new Map([['', root]]);
  const at = (dir: string): Dir => {
    let d = dirs.get(dir);
    if (!d) {
      d = { dir, items: [] };
      dirs.set(dir, d);
      at(dirOf(dir)).items.push(d);
    }
    return d;
  };
  for (const f of list) at(dirOf(f.path)).items.push(f);
  return root;
}

/** Files in nested folders, like `tree`: each folder a disclosure the user can close (all open while searching). `head`: show the root as a row. */
function Folders({ list, query, head = false }: { list: FileRow[]; query: string; head?: boolean }) {
  const root = useStore((s) => s.source?.root);
  const tree = nest(list);
  if (!head) return <Items items={tree.items} query={query} />;
  return tree.items.length ? <Folder d={tree} name={nameOf(root ?? '') || '/'} query={query} /> : null;
}

/** A tree row's full name in a tooltip, only while its `[data-name]` part is cut off. `menu` wraps the trigger in the row's right-click menu. */
function NameTip({ name, menu, children }: { name: string; menu: (trigger: ReactNode) => ReactNode; children: ReactElement }) {
  const row = useRef<HTMLElement>(null);
  const [open, setOpen] = useState(false);
  const toggle = (on: boolean) => { const t = row.current?.querySelector('[data-name]'); setOpen(on && !!t && t.scrollWidth > t.clientWidth); };
  return (
    <Tooltip open={open} onOpenChange={toggle}>
      {menu(<TooltipTrigger asChild ref={row as Ref<HTMLButtonElement>}>{children}</TooltipTrigger>)}
      <TooltipContent side="right" className="max-w-96 break-all">{name}</TooltipContent>
    </Tooltip>
  );
}

function Folder({ d, name, query }: { d: Dir; name: string; query: string }) {
  const closed = useStore((s) => s.closedDirs.includes(d.dir));
  return (
    <Collapsible open={!!query || !closed}
      onOpenChange={(o) => set((s) => ({ closedDirs: o ? s.closedDirs.filter((x) => x !== d.dir) : [...s.closedDirs, d.dir] }))}>
      <NameTip name={name} menu={(t) => <DirMenu dir={d.dir} first={firstFile(d)}>{t}</DirMenu>}>
        <CollapsibleTrigger className="group flex w-full items-center gap-1.5 rounded-sm px-1 py-1 text-left text-body outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">
          <ChevronRight className="size-3.5 shrink-0 text-muted-foreground transition-transform duration-150 group-aria-expanded:rotate-90 motion-reduce:transition-none" aria-hidden />
          <span data-name className="min-w-0 truncate">{name}</span>
        </CollapsibleTrigger>
      </NameTip>
      <CollapsibleContent className="ml-[11px] border-l pl-1"><Items items={d.items} query={query} /></CollapsibleContent>
    </Collapsible>
  );
}

function Items({ items, query }: { items: (FileRow | Dir)[]; query: string }) {
  const current = useStore((s) => s.current?.path);
  const n = useNames();
  const folder = useFolder();
  const unsaved = useStore((s) => s.unsaved);
  return items.map((f) => isDir(f) ? <Folder key={`d:${f.dir}`} d={f} name={nameOf(f.dir)} query={query} /> : (
    <NameTip key={f.path} name={nameOf(f.path)} menu={(t) => <PathMenu path={f.path}>{t}</PathMenu>}>
      <button data-tree-row aria-current={f.path === current || undefined} onClick={() => void open(f.path)}
        className={cn('flex w-full items-center gap-1.5 rounded-sm px-1 py-1 text-left outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring',
          f.path === current ? 'bg-accent text-foreground hover:bg-accent' : 'text-body')}>
        {folder ? <FileIcon file={f} /> : <StateIcons file={f} names={n} />}
        <span className={cn('flex min-w-0 flex-1', ['accepted', 'skipped', 'rejected'].includes(f.state) && f.path !== current && 'text-muted-foreground')}><Name path={f.path} query={query} /></span>
        {folder && <Marks file={f} names={n} />}
        {folder && unsaved[f.path] && <span role="img" aria-label="Unsaved edits" title="Unsaved edits" className="size-1.5 shrink-0 rounded-full bg-dirty" />}
        {f.drafts > 0 && <Count n={f.drafts} />}
      </button>
    </NameTip>
  ));
}
