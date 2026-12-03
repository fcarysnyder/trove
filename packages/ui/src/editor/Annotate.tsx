// Marking HTML files by their elements: the floating toolbar over the document, the layer over the
// frame (hover and pick outlines, circles, each comment's numbered badges) and the note card. The frame
// logic is in doc/annotate.ts; a mark is added as an ordinary Draft.
import type { CommentKind } from '@trove/core/types';
import { ArrowUp, GripHorizontal, GripVertical, Lasso, Maximize2, MessageCircleQuestion, MessageSquare, Minimize2, MousePointer2, Pencil, SquareDashed, Wrench, X } from 'lucide-react';
import { useEffect, useLayoutEffect, useReducer, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { Popover, PopoverAnchor, PopoverContent } from '@/components/ui/popover';
import { Separator } from '@/components/ui/separator';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { load, save } from '@/lib/storage';
import { sendKey } from '@/lib/text';
import { addComment, focusComment, togglePanel } from './actions';
import { IconButton } from './bits';
import { get, set, useNames, useStore } from './store';
import { bounds, canMark, cardField, corners, dropMark, elementAnchor, polyPath, resolve, setTool, smoothPath, describe, clip, focusCard, type Pt, type Tool } from './doc/annotate';
import { frameEl, frameScale } from './doc/dom';

/** Add the pending mark as a comment with this note; the card closes. */
export function commitMark(note: string) {
  const { mark, markKind } = get();
  const els = mark?.els.filter((el) => el.isConnected) ?? [];
  if (!note || !els.length) return;
  addComment(note, { kind: markKind, anchor: elementAnchor(els, mark!.shape, mark!.box) });
  dropMark();
}

const TOOLS = [
  ['text', 'Use the page', 'T', MousePointer2],
  ['pointer', 'Select element', 'V', Pencil],
  ['box', 'Box', 'R', SquareDashed],
  ['loop', 'Lasso', 'L', Lasso],
] as const;

/** `edge`: dropped at the view's top or bottom, it lies flat along that edge. */
type Pos = { x: number; y: number; edge?: 'top' | 'bottom' } | null;
const EDGE = 48; // px from the view's top or bottom where the pointer lays it flat

/**
 * Docked at the doc view's left edge, centred; dragged by its grip it stays where it was left (kept
 * inside the view), lying flat when dropped at the top or bottom, and a double-click on the grip docks it again.
 */
export function AnnotateBar() {
  const html = useStore((s) => s.current?.kind === 'html');
  const can = useStore(canMark);
  const focus = useStore((s) => s.hidden.files && s.hidden.changes);
  const tool = useStore((s) => s.tool);
  const pageTools = useStore((s) => s.pageTools);
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<Pos>(() => load<Pos>('annotate-bar', null));
  const [size, setSize] = useState({ w: 42, h: 280 });
  const drag = useRef<{ dx: number; dy: number; at: Pos } | null>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (el && (el.offsetWidth !== size.w || el.offsetHeight !== size.h)) setSize({ w: el.offsetWidth, h: el.offsetHeight });
  });
  if (!html) return null;
  const active: Tool = can ? tool : 'text';

  const grip = {
    onPointerDown: (e: ReactPointerEvent) => {
      if (e.button !== 0) return;
      const r = ref.current!.getBoundingClientRect();
      drag.current = { dx: e.clientX - r.left, dy: e.clientY - r.top, at: pos };
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    onPointerMove: (e: ReactPointerEvent) => {
      const d = drag.current, box = ref.current?.offsetParent?.getBoundingClientRect();
      if (!d || !box) return;
      const y = e.clientY - box.top;
      const edge = y < EDGE ? 'top' : y > box.height - EDGE ? 'bottom' : undefined;
      d.at = { x: Math.round(e.clientX - box.left - d.dx), y: Math.round(y - d.dy), edge };
      setPos(d.at);
    },
    onPointerUp: () => {
      if (drag.current) save('annotate-bar', drag.current.at);
      drag.current = null;
    },
    onDoubleClick: () => { setPos(null); save('annotate-bar', null); },
  };
  const flat = pos?.edge;
  const side = flat === 'top' ? 'bottom' : flat === 'bottom' ? 'top' : 'right';
  const place = flat
    ? { left: `clamp(8px, ${pos!.x}px, calc(100% - ${size.w + 8}px))`, [flat]: 4 }
    : pos
    ? { left: `clamp(8px, ${pos.x}px, calc(100% - ${size.w + 8}px))`, top: `clamp(8px, ${pos.y}px, calc(100% - ${size.h + 8}px))` }
    : { left: 4, top: `max(4px, calc(50% - ${size.h / 2}px))` };
  return (
    // Focus stays where it was (the page or the frame), so V, L and T keep working after a click here.
    <div ref={ref} role="toolbar" aria-label="Annotate" aria-orientation={flat ? 'horizontal' : 'vertical'} style={place} onMouseDown={(e) => e.preventDefault()}
      data-flat={flat ? '' : undefined}
      className="absolute z-20 flex max-h-[calc(100%-8px)] max-w-[calc(100%-8px)] flex-col items-center gap-0.5 overflow-auto rounded-xl data-flat:flex-row border bg-popover/95 p-1 shadow-lg backdrop-blur-sm [scrollbar-width:none]">
      <Tooltip>
        <TooltipTrigger asChild>
          <button type="button" aria-label="Move toolbar" {...grip} onPointerCancel={grip.onPointerUp}
            className={`grid ${flat ? 'h-8 w-5' : 'h-5 w-8'} cursor-grab touch-none place-items-center rounded-md text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring active:cursor-grabbing`}>
            {flat ? <GripVertical className="size-4" /> : <GripHorizontal className="size-4" />}
          </button>
        </TooltipTrigger>
        <TooltipContent side={side}>Drag to move, double-click to dock</TooltipContent>
      </Tooltip>
      {TOOLS.map(([t, label, key, Icon]) => (
        <IconButton key={t} label={label} tip={`${label} (${key})`} side={side} aria-pressed={active === t} disabled={t !== 'text' && !can}
          className="aria-pressed:bg-primary aria-pressed:text-primary-foreground aria-pressed:hover:bg-primary/85"
          onClick={() => setTool(active === t ? 'text' : t)}><Icon /></IconButton>
      ))}
      <Separator orientation={flat ? 'vertical' : 'horizontal'} className="m-0.5 data-horizontal:w-5 data-vertical:h-5 data-vertical:self-center" />
      <IconButton label={focus ? 'Show files and agent' : 'Hide files and agent'} side={side} aria-pressed={focus} className="aria-pressed:bg-muted aria-pressed:text-foreground"
        onClick={() => { togglePanel('files', !focus); togglePanel('changes', !focus); }}>
        {focus ? <Minimize2 /> : <Maximize2 />}
      </IconButton>
      {pageTools.length > 0 && <Separator orientation={flat ? 'vertical' : 'horizontal'} className="m-0.5 data-horizontal:w-5 data-vertical:h-5 data-vertical:self-center" />}
      {/* The page's own controls (data-trove-toolbar): Select text first, so the page gets the click. */}
      {pageTools.map((t, k) => (
        <IconButton key={k} label={t.label} side={side} onClick={() => { setTool('text'); t.el.click(); }}><Wrench /></IconButton>
      ))}
    </div>
  );
}

/**
 * Over the frame, the same size: the Pointer's hover outline, the pending mark's outlines (and its
 * circle), the circle being drawn, and every element comment's number badge and faint circle. Drawn from
 * the frame's layout on each change to it; only the badges take the pointer.
 */
export function AnnotateLayer({ loads }: { loads: number }) {
  const drafts = useStore((s) => s.current?.drafts);
  const editing = useStore((s) => !!s.editing);
  const tool = useStore((s) => s.tool);
  const mark = useStore((s) => s.mark);
  const hover = useStore((s) => s.hover);
  const drawing = useStore((s) => s.drawing);
  const flash = useStore((s) => s.flash);
  const [shown, setShown] = useState<number | null>(null); // a badge under the pointer: its comment's elements outlined
  const [, redraw] = useReducer((k: number) => k + 1, 0);

  // The page can move under the marks: scrolled panes, a resized column, a prototype changing itself.
  useEffect(() => {
    const f = frameEl(), d = f?.contentDocument, w = d?.defaultView;
    set({ mark: null, hover: null, drawing: null });
    if (!f || !d?.body || !w) return;
    let raf = 0;
    const tick = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(redraw); };
    const outer = new ResizeObserver(tick), inner = new w.ResizeObserver(tick), mo = new MutationObserver(tick);
    outer.observe(f);
    inner.observe(d.body);
    mo.observe(d.body, { subtree: true, childList: true, attributes: true, characterData: true });
    d.addEventListener('scroll', tick, true);
    tick();
    return () => {
      cancelAnimationFrame(raf);
      outer.disconnect(); inner.disconnect(); mo.disconnect();
      d.removeEventListener('scroll', tick, true);
      set({ mark: null, hover: null, drawing: null });
    };
  }, [loads]);

  const frame = frameEl();
  const doc = frame?.contentDocument;
  const win = doc?.defaultView;
  if (!frame || !doc?.body || !win || editing) return null;
  const box = (el: Element) => {
    const r = el.getBoundingClientRect();
    return { left: r.left, top: r.top, width: r.width, height: r.height };
  };
  // Smoothed, so a hand-drawn circle reads as a circle rather than a jagged lasso.
  const path = (pts: Pt[], closed = true, box = false) => {
    const p = pts.map(([x, y]): Pt => [x - win.scrollX, y - win.scrollY]);
    return box ? polyPath(p) : smoothPath(p, closed);
  };
  const comments = (drafts ?? []).map((c, k) => ({ k, c, els: (c.anchor.targets ?? []).map((t) => resolve(doc, t)).filter((el): el is Element => !!el) }));
  const stacked = new Map<Element, number>(); // a second comment on the same element puts its badge beside the first
  const badges = comments.flatMap(({ k, els }) => els.map((el) => {
    const r = box(el), n = stacked.get(el) ?? 0;
    stacked.set(el, n + 1);
    return { k, key: `${k}:${n}:${r.left}`, left: r.left - 8 + n * 22, top: r.top - 8 };
  }));
  const outline = (els: Element[], cls: string, key: string) => els.filter((el) => el.isConnected).map((el, i) => (
    <div key={`${key}${i}`} className={`absolute rounded-[2px] ${cls}`} style={box(el)} />
  ));
  const flashed = flash && comments.find((x) => x.k === flash.k);
  return (
    // Clipped a little outside the frame: a badge sits over its element's corner, but nothing shows for an element scrolled out of the frame.
    <div aria-hidden={!badges.length} className="pointer-events-none absolute overflow-clip [overflow-clip-margin:12px]"
      style={{ left: frame.offsetLeft, top: frame.offsetTop, width: frame.offsetWidth, height: frame.offsetHeight }}>
      {/* Clipped to the frame: a circle is stored where it was drawn, and the page may have reflowed since. */}
      <svg className="absolute inset-0 size-full overflow-hidden">
        {comments.map(({ k, c }) => c.anchor.shape && <path key={k} d={path(c.anchor.shape.points, true, c.anchor.shape.kind === 'box')} className="fill-none stroke-dirty opacity-40" strokeWidth={1.5} strokeDasharray="4 3" />)}
        {mark?.shape && <path d={path(mark.shape, true, mark.box)} className="fill-ring/10 stroke-ring" strokeWidth={1.5} />}
        {drawing && (tool === 'box'
          ? <path d={path(corners(drawing), true, true)} className="fill-ring/10 stroke-ring" strokeWidth={1.5} />
          : <path d={path(drawing, false)} className="fill-none stroke-ring" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />)}
      </svg>
      {shown != null && outline(comments.find((x) => x.k === shown)?.els ?? [], 'outline-2 outline-dirty', 's')}
      {flashed && outline(flashed.els, 'flash outline-offset-2', `f${flash.at}`)}
      {tool === 'pointer' && hover && !mark?.els.includes(hover) && outline([hover], 'outline-2 outline-dashed outline-ring', 'h')}
      {mark && outline(mark.els, 'outline-2 outline-ring bg-ring/5', 'm')}
      {badges.map((b) => (
        <button key={b.key} type="button" aria-label={`Comment ${b.k + 1}`} style={{ left: b.left, top: b.top }}
          onClick={() => focusComment(b.k)} onMouseEnter={() => setShown(b.k)} onMouseLeave={() => setShown(null)}
          className="pointer-events-auto absolute grid h-5 min-w-5 place-items-center rounded-full bg-dirty px-1 text-[11px] leading-none font-semibold text-black tabular-nums shadow-sm ring-2 ring-background outline-none hover:scale-110 focus-visible:ring-ring">
          {b.k + 1}
        </button>
      ))}
      {mark && !drawing && <MarkCard />}
    </div>
  );
}

/** Where the card points: the circle's box or the picked elements', in the app's viewport, cut to the visible part of the doc view. */
function markRect(): DOMRect {
  const m = get().mark, f = frameEl(), win = f?.contentWindow;
  const view = f?.closest('#doc')?.getBoundingClientRect(); // the scroller; the column's panel has id doc too
  if (!m || !f || !win || !view) return new DOMRect();
  const off = f.getBoundingClientRect(), k = frameScale(f);
  const b = m.shape
    ? (({ left, top, right, bottom }) => ({ left: left - win.scrollX, top: top - win.scrollY, right: right - win.scrollX, bottom: bottom - win.scrollY }))(bounds(m.shape))
    : bounds(m.els.filter((el) => el.isConnected).flatMap((el) => { const r = el.getBoundingClientRect(); return [[r.left, r.top], [r.right, r.bottom]] as Pt[]; }));
  const left = b.left * k + off.left, right = b.right * k + off.left;
  const top = Math.max(b.top * k + off.top, view.top), bottom = Math.min(b.bottom * k + off.top, view.bottom);
  if (bottom <= top) return new DOMRect(left, b.top * k + off.top, right - left, (b.bottom - b.top) * k); // scrolled away
  // Taller than half the view: point at its visible top, so the card opens over it rather than off screen.
  return new DOMRect(left, top, right - left, bottom - top > view.height / 2 ? 0 : bottom - top);
}

/** One picked element: its tag, its text, and an X that lets it go from the mark. */
function Chip({ el, els }: { el: Element; els: Element[] }) {
  const t = describe(el), tag = [t.tag, ...(t.classes?.slice(0, 1) ?? [])].join('.');
  const remove = () => {
    const next = els.filter((x) => x !== el);
    if (next.length) { set({ mark: { ...get().mark!, els: next } }); focusCard(); } else dropMark();
  };
  return (
    <span className="flex h-6 max-w-full items-center gap-1 rounded-md border pr-0.5 pl-1.5 text-xs">
      <span className="shrink-0 font-mono text-muted-foreground">{tag}</span>
      {t.text && <span className="truncate">{clip(t.text, 24)}</span>}
      <button type="button" aria-label={`Remove ${tag}`} onClick={remove}
        className="grid size-4 shrink-0 place-items-center rounded-sm text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">
        <X className="size-3" />
      </button>
    </span>
  );
}

/** The note for a pending mark, beside it, kept inside the window. Comment or Explain; Add (Cmd/Ctrl+Enter), Esc cancels, a click elsewhere adds what is written. */
function MarkCard() {
  const mark = useStore((s) => s.mark)!;
  const kind = useStore((s) => s.markKind);
  const n = useNames();
  const anchor = useRef({ getBoundingClientRect: markRect });
  const [text, setText] = useState('');
  const field = useRef<HTMLTextAreaElement>(null);
  useEffect(() => field.current?.focus(), []);
  const els = mark.els.filter((el) => el.isConnected);
  const shown = els.length > 4 ? els.slice(0, 3) : els;
  const submit = () => commitMark(text.trim());
  return (
    <Popover open onOpenChange={(o) => { if (!o) dropMark(); }}>
      <PopoverAnchor virtualRef={anchor} />
      <PopoverContent data-annotate-card side="bottom" align="start" sideOffset={8} collisionPadding={8} avoidCollisions sticky="always" updatePositionStrategy="always"
        aria-label={kind === 'explain' ? 'Explain' : 'Comment'}
        className="max-h-(--radix-popover-content-available-height) w-80 gap-0 overflow-y-auto rounded-xl border p-0 shadow-lg ring-0"
        onOpenAutoFocus={(e) => e.preventDefault()} onCloseAutoFocus={(e) => e.preventDefault()}
        // Clicks in the frame are the Pointer's (shift-click adds); focus moving there is not a dismissal.
        onFocusOutside={(e) => e.preventDefault()}
        onPointerDownOutside={() => { const t = cardField()?.value.trim(); if (t) commitMark(t); }}>
        <div className="flex flex-wrap gap-1 px-3 pt-3">
          {shown.map((el, i) => <Chip key={i} el={el} els={mark.els} />)}
          {shown.length < els.length && <span className="flex h-6 items-center rounded-md border px-1.5 text-xs text-muted-foreground">+{els.length - shown.length}</span>}
        </div>
        <textarea ref={field} value={text} onChange={(e) => setText(e.target.value)}
          placeholder={kind === 'explain' ? `What should ${n.agent} explain?` : 'What should change?'}
          className="field-sizing-content min-h-14 w-full resize-none bg-transparent px-3 py-2 text-sm outline-none placeholder:text-muted-foreground [overflow-wrap:anywhere]"
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); submit(); }
            if (e.key === 'Escape') { e.preventDefault(); dropMark(); }
          }} />
        <div className="flex items-center gap-2 border-t px-2 py-1.5">
          <ToggleGroup type="single" size="sm" value={kind} onValueChange={(v) => v && set({ markKind: v as CommentKind })} aria-label="Kind">
            <ToggleGroupItem value="change" className="h-6 gap-1.5 px-1.5 text-xs text-muted-foreground data-[state=on]:text-foreground"><MessageSquare className="size-3.5" />Comment</ToggleGroupItem>
            <ToggleGroupItem value="explain" className="h-6 gap-1.5 px-1.5 text-xs text-muted-foreground data-[state=on]:text-foreground"><MessageCircleQuestion className="size-3.5" />Explain</ToggleGroupItem>
          </ToggleGroup>
          <span className="ml-auto text-xs text-muted-foreground">{sendKey}</span>
          <button type="button" aria-label="Add comment" onClick={submit}
            className="grid size-7 place-items-center rounded-full bg-ring text-white outline-none hover:bg-ring/85 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
            <ArrowUp className="size-4" />
          </button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
