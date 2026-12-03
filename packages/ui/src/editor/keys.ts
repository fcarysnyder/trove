// The page's keys (README's table; / focuses the Files search, S skips or unskips the open file, X asks to reject it). Ignored
// while typing, in menus and dialogs, and on controls that own their arrows; j/k/arrows/Enter/S/X are
// ignored while an edit is open.
import { accept, closeView, entry, focusSearch, saveFile, skip, step, togglePanel } from './actions';
import { get, isFolder, set } from './store';
import { pickAction, toggleNew } from './doc/commands';
import { canMark, escapeTool, focusCard, setTool } from './doc/annotate';

const OWNS_KEYS = 'textarea, input, select, [contenteditable=true], [role=menu], [role=dialog], [role=separator], [role=group], [role=radiogroup], [role=listbox]';

export function onKey(e: KeyboardEvent) {
  const s = get();
  if (s.editing?.mode === 'modal' || s.settingsOpen) return; // the dialog owns the keyboard
  // ⌘S / Ctrl+S: a folder file's Save, from anywhere but an open edit (whose own Save keeps the edit first).
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's' && isFolder(s)) {
    e.preventDefault();
    if (!s.editing && !s.view && s.current && s.unsaved[s.current.path]) void saveFile();
    return;
  }
  // Cmd+J (Ctrl+J off the Mac): the agent's terminal drawer, from anywhere, the terminal included.
  if ((navigator.platform.startsWith('Mac') ? e.metaKey : e.ctrlKey) && e.key.toLowerCase() === 'j' && window.trove?.pty) {
    e.preventDefault();
    return set({ drawer: !s.drawer });
  }
  const t = e.target as Element;
  if (t.closest?.(OWNS_KEYS) || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key === 'Escape' && s.view) return closeView();
  const doc = t.ownerDocument ?? document;
  // Enter accepts and moves on only from the page itself or a tree row, never from another control.
  const onPage = t === doc.body || t === doc.documentElement || !!t.closest?.('[data-tree-row]');
  const review = !isFolder(s); // a folder is edited in place: no accept, skip or reject
  // With an element mark pending, Enter goes to its note instead.
  if (e.key === 'Enter' && get().mark) { e.preventDefault(); focusCard(); return; }
  if (e.key === 'Enter' && review && entry()?.state === 'queue' && !s.editing && onPage) {
    e.preventDefault();
    void accept(true);
    return;
  }
  if (s.pick) {
    const act = ({ c: 'change', e: 'explain', a: 'agent' } as const)[e.key.toLowerCase() as 'c' | 'e' | 'a'];
    if (act) { e.preventDefault(); return pickAction(act); }
    if (e.key === 'Escape') { s.pick.range.startContainer.ownerDocument?.getSelection()?.removeAllRanges(); return set({ pick: null }); }
  }
  // HTML: V points at elements, R boxes them, L (or O) lassos them, T (or Esc) is back to using the page.
  const tool = ({ v: 'pointer', r: 'box', l: 'loop', o: 'loop', t: 'text' } as const)[e.key.toLowerCase() as 'v' | 'r' | 'l' | 'o' | 't'];
  if (tool && canMark()) { e.preventDefault(); return setTool(tool); }
  if (e.key === 'Escape' && (get().mark || get().tool !== 'text')) return escapeTool();
  if (e.key === '[') togglePanel('files');
  else if (e.key === ']') togglePanel('changes');
  else if (e.key.toLowerCase() === 'n') toggleNew();
  if (s.editing) return; // stepping away would drop the open edit
  if (e.key === '/') { e.preventDefault(); return focusSearch(); }
  const f = entry();
  if (e.key.toLowerCase() === 's' && review && (f?.state === 'queue' || f?.state === 'skipped')) void skip(f.state === 'queue');
  if (e.key.toLowerCase() === 'x' && review && f?.state === 'queue') { e.preventDefault(); set({ rejecting: true }); }
  if (e.key === 'ArrowRight' || e.key === 'j') step(1);
  if (e.key === 'ArrowLeft' || e.key === 'k') step(-1);
}
