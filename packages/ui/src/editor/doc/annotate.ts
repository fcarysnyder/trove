// Marking an HTML file by its elements: the Pointer, Box and Lasso tools, what they pick in the frame, and
// what each picked element carries so the agent can find it in source. The geometry and the selector
// steps are pure (lib.test.ts); the rest reads the frame's DOM. A mark becomes an ordinary Draft.
import type { AnchorHit } from '@trove/core/anchor';
import type { Anchor, CommentKind, ElementTarget } from '@trove/core/types';
import { reducedMotion } from '@/lib/text';
import { get, set } from '../store';
import { frameEl, headingPath, showsSource } from './dom';

export type Pt = [number, number];
export interface Box { left: number; top: number; right: number; bottom: number }

// ---- pure ----------------------------------------------------------------------------------

export const clip = (s: string | null | undefined, max: number) => {
  const t = (s ?? '').replace(/\s+/g, ' ').trim();
  return t.length > max ? `${t.slice(0, max - 1)}…` : t;
};

/** Even-odd ray cast, so a loop that crosses itself still has an inside. */
export function inPolygon([x, y]: Pt, poly: Pt[]) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i]!, [xj, yj] = poly[j]!;
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/** The share of a box inside the loop, sampled on an n×n grid. */
export function coverage(b: Box, poly: Pt[], n = 5) {
  let k = 0;
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++)
      if (inPolygon([b.left + ((i + 0.5) * (b.right - b.left)) / n, b.top + ((j + 0.5) * (b.bottom - b.top)) / n], poly)) k++;
  return k / (n * n);
}

export function bounds(pts: Pt[]): Box {
  const b = { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity };
  for (const [x, y] of pts) Object.assign(b, { left: Math.min(b.left, x), top: Math.min(b.top, y), right: Math.max(b.right, x), bottom: Math.max(b.bottom, y) });
  return b;
}

const MOSTLY = 0.6;
const MAX_TARGETS = 20; // ponytail: a loop around a long list keeps its first 20 elements; the shape still says where

/**
 * The fewest elements a loop encloses: from the roots down, an element mostly inside it is taken whole
 * and its descendants are not; any other is searched (children can overflow their parent). With none,
 * the deepest element that holds the whole loop.
 */
export function enclosed<T>(roots: T[], box: (t: T) => Box | null, kids: (t: T) => T[], poly: Pt[]): T[] {
  const lb = bounds(poly);
  const out: T[] = [];
  const visit = (t: T) => {
    const b = box(t);
    const touches = b && b.right > b.left && b.bottom > b.top && b.left < lb.right && b.right > lb.left && b.top < lb.bottom && b.bottom > lb.top;
    if (touches && coverage(b, poly) >= MOSTLY) return void out.push(t);
    kids(t).forEach(visit);
  };
  roots.forEach(visit);
  if (out.length) return out.slice(0, MAX_TARGETS);
  let hold: T | null = null;
  for (let level = roots; ;) {
    const next = level.find((t) => { const b = box(t); return !!b && b.left <= lb.left && b.top <= lb.top && b.right >= lb.right && b.bottom >= lb.bottom; });
    if (!next) break;
    hold = next;
    level = kids(next);
  }
  return hold ? [hold] : [];
}

function toSegment([x, y]: Pt, [ax, ay]: Pt, [bx, by]: Pt) {
  const dx = bx - ax, dy = by - ay, len = dx * dx + dy * dy;
  const t = len ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / len)) : 0;
  return Math.hypot(x - ax - t * dx, y - ay - t * dy);
}
function rdp(pts: Pt[], eps: number): Pt[] {
  if (pts.length < 3) return pts;
  const a = pts[0]!, b = pts.at(-1)!;
  let far = 0, at = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const d = toSegment(pts[i]!, a, b);
    if (d > far) { far = d; at = i; }
  }
  if (far <= eps) return [a, b];
  return [...rdp(pts.slice(0, at + 1), eps).slice(0, -1), ...rdp(pts.slice(at), eps)];
}
/** Ramer–Douglas–Peucker, loosened until at most `max` points are left, then rounded. */
export function simplify(pts: Pt[], max = 64): Pt[] {
  let out = pts;
  for (let eps = 1; (out = rdp(pts, eps)).length > max; eps *= 1.5);
  return out.map(([x, y]) => [Math.round(x), Math.round(y)]);
}

/**
 * An SVG path through the points as a Catmull-Rom curve (cubic Béziers), so a circle drawn by hand
 * reads as one. Closed: wraps round and drops a last point that has come back onto the first.
 */
export function smoothPath(pts: Pt[], closed: boolean): string {
  const p = closed && pts.length > 3 && Math.hypot(pts[0]![0] - pts.at(-1)![0], pts[0]![1] - pts.at(-1)![1]) < 4 ? pts.slice(0, -1) : pts;
  if (p.length < 3) return p.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join(' ');
  const at = (i: number) => (closed ? p[(i + p.length) % p.length]! : p[Math.max(0, Math.min(p.length - 1, i))]!);
  const r = (n: number) => Math.round(n * 10) / 10;
  let d = `M${r(p[0]![0])} ${r(p[0]![1])}`;
  for (let i = 0; i < (closed ? p.length : p.length - 1); i++) {
    const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    d += ` C${r(b[0] + (c[0] - a[0]) / 6)} ${r(b[1] + (c[1] - a[1]) / 6)} ${r(c[0] - (e[0] - b[0]) / 6)} ${r(c[1] - (e[1] - b[1]) / 6)} ${r(c[0])} ${r(c[1])}`;
  }
  return closed ? `${d} Z` : d;
}

/** One step from an element toward the page root: its tag, its id when that is unique and CSS-escaped, its place among same-tag siblings (0: it has none). */
export interface Step { tag: string; id?: string; nth: number }
/** Steps listed element first: stops at the first unique id; nth-of-type only where a tag repeats. */
export function selectorOf(steps: Step[]): string {
  const out: string[] = [];
  for (const s of steps) {
    if (s.id) { out.unshift(`#${s.id}`); break; }
    out.unshift(s.nth ? `${s.tag}:nth-of-type(${s.nth})` : s.tag);
  }
  return out.join(' > ');
}

/** A target as one short phrase: its text, else `<tag.class>`. */
export const nameOf = (t: Pick<ElementTarget, 'tag' | 'classes' | 'text'>) => (t.text ? clip(t.text, 60) : `<${[t.tag, ...(t.classes?.slice(0, 1) ?? [])].join('.')}>`);
/** What a mark's anchor quotes: its targets, named. */
export const summary = (targets: Pick<ElementTarget, 'tag' | 'classes' | 'text'>[]) => clip(targets.map(nameOf).join(' · '), 160);

// ---- the frame's DOM ------------------------------------------------------------------------

export function selectorFor(el: Element): string {
  const doc = el.ownerDocument;
  const steps: Step[] = [];
  for (let n: Element | null = el; n && n !== doc.documentElement; n = n.parentElement) {
    const id = n.id && doc.querySelectorAll(`#${CSS.escape(n.id)}`).length === 1 ? CSS.escape(n.id) : undefined;
    const twins = n.parentElement ? [...n.parentElement.children].filter((c) => c.localName === n!.localName) : [];
    steps.push({ tag: n.localName, id, nth: twins.length > 1 ? twins.indexOf(n) + 1 : 0 });
  }
  return selectorOf(steps);
}

/** Its text nodes joined by spaces, so `<h3>Revenue</h3><div>$12,400</div>` reads as two words; scripts and styles left out. */
function textOf(el: Element) {
  const walk = el.ownerDocument.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const out: string[] = [];
  for (let n: Node | null; (n = walk.nextNode()); ) if (!/^(script|style|template)$/.test(n.parentElement?.localName ?? '')) out.push(n.nodeValue ?? '');
  return out.join(' ');
}

export function describe(el: Element): ElementTarget {
  const testIds: string[] = [];
  for (let n: Element | null = el; n && n !== el.ownerDocument.body; n = n.parentElement)
    for (const a of ['data-testid', 'data-component']) { const v = n.getAttribute(a); if (v) testIds.push(v); }
  const text = clip(textOf(el), 160) || clip(el.getAttribute('aria-label') ?? el.getAttribute('alt') ?? el.getAttribute('title'), 160);
  return {
    selector: selectorFor(el),
    tag: el.localName,
    ...(el.id ? { id: el.id } : {}),
    ...(el.classList.length ? { classes: [...el.classList] } : {}),
    ...(testIds.length ? { testIds } : {}),
    ...(text ? { text } : {}),
    html: clip(el.outerHTML, 400),
  };
}

/** The element a target names now, if its selector still finds one of the same tag. */
export function resolve(doc: Document | null | undefined, t: ElementTarget): Element | null {
  try {
    const el = doc?.querySelector(t.selector);
    return el?.localName === t.tag ? el : null;
  } catch {
    return null;
  }
}

export function elementAnchor(els: Element[], shape?: Pt[], box?: boolean): Anchor {
  const targets = els.map(describe);
  return {
    quote: summary(targets), prefix: '', suffix: '', path: headingPath(els[0]!.ownerDocument, els[0]!), raw: targets[0]!.html, targets,
    ...(shape ? { shape: { kind: box ? 'box' as const : 'loop' as const, points: shape } } : {}),
  };
}

/** An element comment counts as found while any of its targets is still on the page; it has no text range. */
export const elementHit = (anchor: Anchor): AnchorHit | null =>
  anchor.targets!.some((t) => resolve(frameEl()?.contentDocument, t)) ? { i: 0, start: 0, end: 0, score: 0 } : null;

/** The elements a loop (document coordinates) encloses. */
function looped(doc: Document, poly: Pt[]): Element[] {
  const win = doc.defaultView!;
  const box = (el: Element): Box => {
    const r = el.getBoundingClientRect();
    return { left: r.left + win.scrollX, top: r.top + win.scrollY, right: r.right + win.scrollX, bottom: r.bottom + win.scrollY };
  };
  const SKIP = new Set(['script', 'style', 'template', 'noscript', 'svg']);
  const kids = (el: Element) => (SKIP.has(el.localName) ? [] : [...el.children]);
  return enclosed([...doc.body.children], box, kids, poly);
}

// ---- tool state -------------------------------------------------------------------------------

export type Tool = 'text' | 'pointer' | 'box' | 'loop';
/** A pending mark: the elements picked (shift-click adds or removes), and the loop or box when one was drawn. */
export interface Mark { els: Element[]; shape?: Pt[]; box?: boolean }

/** A box's four corners from two opposite ones. */
export const corners = ([a, b]: Pt[]): Pt[] => {
  const { left, top, right, bottom } = bounds([a!, b ?? a!]);
  return [[left, top], [right, top], [right, bottom], [left, bottom]];
};
/** Straight edges through the points: a box, not a hand-drawn loop. */
export const polyPath = (pts: Pt[]) => `${pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join(' ')} Z`;
/** Let go of the pending mark; its card closes. */
export const dropMark = () => set({ mark: null, markKind: 'change' });

/** Pointer and Circle mark the open HTML file; neither works on a locked file or under an open edit. */
export const canMark = () => { const s = get(); return s.current?.kind === 'html' && !s.current.locked && !s.editing && !showsSource(s); };

export function setTool(tool: Tool) {
  if (tool !== 'text' && !canMark()) return;
  set({ tool, mark: null, markKind: 'change', hover: null, drawing: null });
  const root = frameEl()?.contentDocument?.documentElement;
  if (root) root.dataset.troveTool = tool;
}

/** Esc: let go of the pending mark, else back to selecting text. */
export function escapeTool() {
  if (get().mark) dropMark();
  else setTool('text');
}

export const cardField = () => document.querySelector<HTMLTextAreaElement>('[data-annotate-card] textarea');
export const focusCard = () => requestAnimationFrame(() => cardField()?.focus());

/** Bring a comment's elements into view and outline them for a moment. */
export function showTargets(k: number) {
  const doc = frameEl()?.contentDocument;
  const el = get().current?.drafts[k]?.anchor.targets?.map((t) => resolve(doc, t)).find(Boolean);
  if (!el) return;
  el.scrollIntoView({ block: 'center', behavior: reducedMotion() ? 'auto' : 'smooth' });
  set({ flash: { k, at: Date.now() } });
}

// The frame's cursors while a tool is on; page styles lose to !important.
const FRAME_CSS = `[data-trove-toolbar] { display: none !important; }
html[data-trove-tool=pointer], html[data-trove-tool=pointer] * { cursor: default !important; }
html[data-trove-tool=loop], html[data-trove-tool=loop] *, html[data-trove-tool=box], html[data-trove-tool=box] * { cursor: crosshair !important; user-select: none !important; }`;

/**
 * Called on each frame load. While Pointer or Circle is on, the page never sees a click: its buttons,
 * links and forms stay put, and the text-selection toolbar stays away. Capture on the frame's window
 * runs before the page's own listeners and DocColumn's.
 */
export function wireFrame(doc: Document, commit: (text: string) => void) {
  const win = doc.defaultView;
  if (!win) return;
  const style = doc.createElement('style');
  style.textContent = FRAME_CSS;
  doc.head.append(style);
  doc.documentElement.dataset.troveTool = get().tool;
  // The page's own controls marked data-trove-toolbar (a dev-tools toggle, say) move to the annotate toolbar.
  set({ pageTools: [...doc.querySelectorAll<HTMLElement>('[data-trove-toolbar]')].map((el) => ({ label: el.dataset.troveToolbar || el.textContent?.trim() || 'Page tool', el })) });
  const on = () => get().tool !== 'text' && canMark();
  const pickable = (t: EventTarget | null) => (t instanceof win.Element && t !== doc.documentElement && t !== doc.body ? t : null);
  const at = (e: PointerEvent): Pt => [e.clientX + win.scrollX, e.clientY + win.scrollY];
  const swallow = (e: Event) => { if (on()) { e.preventDefault(); e.stopPropagation(); } };
  for (const type of ['mousedown', 'mouseup', 'click', 'dblclick', 'auxclick']) win.addEventListener(type, swallow, true);

  win.addEventListener('pointerdown', (e) => {
    if (!on() || e.button !== 0) return;
    swallow(e);
    const el = get().tool === 'pointer' ? pickable(e.target) : null;
    const els = get().mark?.els ?? [];
    if (el && e.shiftKey) {
      // Shift adds an element to what the note is about, or takes it back out.
      const next = els.includes(el) ? els.filter((x) => x !== el) : [...els, el];
      set({ mark: next.length ? { els: next } : null });
      return focusCard();
    }
    if (el && els.length === 1 && els[0] === el) return focusCard();
    // Clicking away from a written note adds it; an empty one is let go.
    const text = cardField()?.value.trim();
    if (text && get().mark) commit(text);
    if (get().tool === 'loop' || get().tool === 'box') {
      set({ drawing: [at(e)], mark: null });
      return doc.documentElement.setPointerCapture(e.pointerId); // the loop can leave the frame and come back
    }
    set({ mark: el ? { els: [el] } : null });
    if (el) focusCard();
  }, true);

  win.addEventListener('pointermove', (e) => {
    if (!on()) return;
    const { drawing } = get();
    if (drawing) {
      const p = at(e), last = drawing.at(-1)!;
      if (get().tool === 'box') return set({ drawing: [drawing[0]!, p] });
      if (Math.hypot(p[0] - last[0], p[1] - last[1]) >= 3) set({ drawing: [...drawing, p] });
      return;
    }
    const el = get().tool === 'pointer' ? pickable(e.target) : null;
    if (el !== get().hover) set({ hover: el });
  }, true);
  doc.documentElement.addEventListener('pointerleave', () => { if (get().hover) set({ hover: null }); });

  const finish = (e: PointerEvent) => {
    const pts = get().drawing;
    if (!pts) return;
    swallow(e);
    set({ drawing: null });
    const b = bounds([...pts, at(e)]);
    const box = get().tool === 'box';
    if (b.right - b.left < 8 || b.bottom - b.top < 8) return; // a click or a stroke, not a loop or a box
    const poly = box ? corners([pts[0]!, at(e)]) : simplify([...pts, at(e)]);
    const els = looped(doc, poly);
    set({ mark: { els: els.length ? els : [doc.body], shape: poly, box } });
    focusCard();
  };
  win.addEventListener('pointerup', finish, true);
  win.addEventListener('pointercancel', () => set({ drawing: null }), true);
}
