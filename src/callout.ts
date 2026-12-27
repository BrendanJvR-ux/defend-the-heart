// Where a card goes on the map (a tutorial callout, a site's or the organ's card, the planner's pop-up): away from the
// action. Pure, in the window's pixels, so it is tested; the screen supplies the box's size, the part of the window
// that is free, what to keep clear and what the card is about.
import type { VesselId } from './config';
import * as map from './level';
import { frameToScreen, type Frame, type Rect } from './viewport';
import { setStyle } from './write';

export interface Spot { left: number; top: number }
/** Something to keep clear: a circle, or (with `ry`) a box of half-width `r` and half-height `ry`; `weight`: how many
 *  times over it counts (once if not given). */
export interface Circle { x: number; y: number; r: number; ry?: number; weight?: number }

const MARGIN = 6, GAP = 36;
/** Distance counts for this many square pixels of covered map per pixel: near what it is about, but never on top. */
const NEAR = 1.5;
/** The spot it already has wins unless another covers clearly less: by a quarter, and by more than a 70th of
 *  the box (so it doesn't hop about as pathogens brush past). */
const STAY = 0.75, SLACK = 0.015;

/** The area of the box that covers a circle (by the square round it: close enough, and cheap). */
function covered(s: Spot, w: number, h: number, c: Circle): number {
  const dx = Math.min(s.left + w, c.x + c.r) - Math.max(s.left, c.x - c.r);
  const ry = c.ry ?? c.r, dy = Math.min(s.top + h, c.y + ry) - Math.max(s.top, c.y - ry);
  return dx > 0 && dy > 0 ? dx * dy * (c.weight ?? 1) : 0;
}
/** How far the box is from a point (0 if the point is inside it). */
function away(s: Spot, w: number, h: number, p: { x: number; y: number }): number {
  const dx = Math.max(s.left - p.x, 0, p.x - (s.left + w)), dy = Math.max(s.top - p.y, 0, p.y - (s.top + h));
  return Math.hypot(dx, dy);
}

/** The spot for a box of w × h inside the area `a`: beside the target (any side, `gap` away) or in a corner or along
 *  an edge, whichever covers least of `keep` (and of the target), the nearer the target the better; the spot it had
 *  (`was`) is kept unless another is clearly better. Always wholly inside the area when it fits. */
export function placeCallout(w: number, h: number, a: Rect, target: { x: number; y: number } | null, keep: Circle[], was?: Spot | null, gap = GAP): Spot {
  const lo = a.x + MARGIN, hi = a.y + MARGIN, right = a.x + a.w - w - MARGIN, bottom = a.y + a.h - h - MARGIN, midX = a.x + (a.w - w) / 2, midY = a.y + (a.h - h) / 2;
  const clamp = (s: Spot): Spot => ({ left: Math.round(Math.max(lo, Math.min(right, s.left))), top: Math.round(Math.max(hi, Math.min(bottom, s.top))) });
  const spots: Spot[] = [];
  if (target) spots.push(
    { left: target.x - w - gap, top: target.y - h / 2 }, { left: target.x + gap, top: target.y - h / 2 },
    { left: target.x - w / 2, top: target.y - h - gap }, { left: target.x - w / 2, top: target.y + gap },
  );
  spots.push({ left: lo, top: bottom }, { left: right, top: bottom }, { left: lo, top: hi }, { left: right, top: hi },
    { left: midX, top: bottom }, { left: midX, top: hi }, { left: lo, top: midY }, { left: right, top: midY });
  const all = [...keep, ...(target ? [{ x: target.x, y: target.y, r: gap }] : [])];
  const score = (s: Spot) => all.reduce((a, c) => a + covered(s, w, h, c), 0) + (target ? NEAR * away(s, w, h, target) : 0);
  let best = clamp(spots[0]), bestScore = score(best);
  for (const s of spots.slice(1).map(clamp)) { const k = score(s); if (k < bestScore) { best = s; bestScore = k; } }
  if (was) { const s = clamp(was); if (score(s) * STAY <= bestScore + SLACK * w * h) return s; }
  return best;
}

/** On a small window a card about one site is a column at the side of the map away from it: the site and the organ in
 *  the middle both stay in sight, however tall the card. Its width, for the part of the map that is free (`a`). */
const SIDE = { most: 300, least: 170, clear: 30 };
export const sideWidth = (a: Rect): number => Math.round(Math.max(SIDE.least, Math.min(SIDE.most, a.w / 2 - SIDE.clear)));
/** A card of words alone (the organ's) is such a column where all of it can be read there (`fits`, at that width), else as
 *  wide as it is by itself: 0. */
export const columnFor = (a: Rect, fits: (w: number) => boolean): number => (fits(sideWidth(a)) ? sideWidth(a) : 0);
/** `was`: where a card about something that moves stands now (it keeps its side until that is well past the middle). */
export function sideSpot(w: number, a: Rect, at: { x: number }, was?: Spot | null): Spot {
  const left = Math.round(a.x + MARGIN), right = Math.round(a.x + a.w - w - MARGIN), past = was ? (was.left > left ? 0.1 : -0.1) * a.w : 0;
  return { left: at.x < a.x + a.w / 2 + past ? right : left, top: Math.round(a.y + MARGIN) };
}

/** Larger text draws a card `z` times its own pixels (style.css, `zoom`): its size as it is drawn, in the window's pixels
 *  like every place worked out here, and its place (and width) written in its own, which are scaled along with it. */
export const drawnSize = (el: { offsetWidth: number; offsetHeight: number }, z: number): { w: number; h: number } => ({ w: el.offsetWidth * z, h: el.offsetHeight * z });
export function putCard(el: Parameters<typeof setStyle>[0], at: Spot, z: number, w?: number) {
  const own = (x: number) => `${Math.round((x / z) * 100) / 100}px`;
  setStyle(el, 'left', own(at.left)); setStyle(el, 'top', own(at.top)); if (w != null) setStyle(el, 'width', own(w));
}

/** Something drawn on the map (`b`, in its units), as a box to keep clear. */
export const mapBox = (f: Frame, b: Rect): Circle & { ry: number } =>
  ({ ...frameToScreen(f, b.x + b.w / 2, b.y + b.h / 2), r: b.w / 2 * f.scale, ry: b.h / 2 * f.scale });
/** The organ as a box to keep clear. `ring`: how far it reaches with its health round it, in map units. */
export const organBox = (f: Frame, ring: { rx: number; ry: number }, weight: number): Circle & { ry: number } =>
  ({ ...frameToScreen(f, map.HEART.x, map.HEART.y), r: (ring.rx + 14) * f.scale, ry: (ring.ry + 14) * f.scale, weight });
/** The organ's weight for a card about one site: the card stands beside its site, on the side away from the organ, and
 *  goes no more than about 250 pixels farther to leave all of the organ in sight. */
export const OFF_ORGAN = 0.02;
/** What of the map a card over it should leave in sight: the vessels, the wall beside them, and the organ three times over: it is
 *  what the player watches. `only`: just these vessels and the organ, for a card about one of them. */
export function playCircles(f: Frame, ring: { rx: number; ry: number }, only?: readonly VesselId[]): Circle[] {
  const k = f.scale, out: Circle[] = [];
  for (const id of only ?? map.VESSEL_IDS) { const v = map.VESSELS[id]; for (let d = 0; d <= v.length; d += 36) { const q = map.pointAt(v, d); out.push({ ...frameToScreen(f, q.x, q.y), r: 36 * k }); } }
  if (!only) for (const x of map.SITES) out.push({ ...frameToScreen(f, x.x, x.y), r: 42 * k });
  out.push(organBox(f, ring, 3));
  return out;
}
/** Every vessel along its whole course: what a cell in hand is sent into, and where all of a fight takes place. */
export function courses(f: Frame): Circle[] {
  const r = 24 * f.scale, out: Circle[] = [];
  for (const id of map.VESSEL_IDS) { const v = map.VESSELS[id]; for (let d = 0; d < v.length + 24; d += 24) { const q = map.pointAt(v, Math.min(d, v.length)); out.push({ ...frameToScreen(f, q.x, q.y), r }); } }
  return out;
}
/** Where every vessel comes into the part `a` of the window: its mouth and the first of its course there, where the
 *  pathogens come in and where the player looks for them. */
export function entrances(f: Frame, a: Rect): Circle[] {
  const r = Math.max(11, 32 * f.scale), out: Circle[] = [];
  for (const e of map.ENTRY_IDS) {
    const v = map.VESSELS[map.routesOf(e)[0]], at = (d: number) => { const q = map.pointAt(v, d); return frameToScreen(f, q.x, q.y); };
    let d = 0;
    for (let p = at(0); d < v.length && (p.x < a.x || p.y < a.y || p.x > a.x + a.w || p.y > a.y + a.h); p = at(d)) d += 8;
    for (let i = 0; i < 4; i++) out.push({ ...at(Math.min(v.length, d + (i * r * 1.2) / f.scale)), r });
  }
  return out;
}
/** On a small window there is little room between the sites. Of a note's forms (boxes, the fullest first) the first that
 *  has a place where it hides nothing of `hard`; there where it covers least of `soft` and stands nearest an edge. The
 *  place it had (`was`) is kept while it is as clear. None of them has one: null, or for one that `must` be shown the
 *  form and place that hide least. (Everything on the map is added to the places it touches, instead of every place
 *  being held against everything: a note moves when a boss is announced, in the middle of a fight, on a slow phone too.
 *  tests/speed.test.ts) */
export function clearSpot(forms: readonly { w: number; h: number }[], a: Rect, hard: readonly Circle[], soft: readonly Circle[], was?: Spot | null, must = false): (Spot & { form: number }) | null {
  const x0 = a.x + MARGIN, y0 = a.y + MARGIN, steps = (lo: number, hi: number) => { const out: number[] = []; for (let x = lo; x < hi; x += 9) out.push(Math.round(x)); out.push(Math.round(hi)); return out; };
  const sum = (s: Spot, w: number, h: number, cs: readonly Circle[]) => { let n = 0; for (const c of cs) n += covered(s, w, h, c); return n; };
  // (the first of some rising numbers that is `v` or more, or past it)
  const first = (vs: readonly number[], v: number, past: boolean) => { let lo = 0, hi = vs.length; while (lo < hi) { const m = (lo + hi) >> 1; if (past ? vs[m] <= v : vs[m] < v) lo = m + 1; else hi = m; } return lo; };
  /** What a box hides at every place of a grid (row by row), on top of what each place has against it already. */
  const hides = (into: Float64Array, xs: readonly number[], ys: readonly number[], w: number, h: number, cs: readonly Circle[], times = 1) => {
    for (const { x, y, r, ry = r, weight = 1 } of cs) {
      const l = x - r, e = x + r, t = y - ry, b = y + ry, i0 = first(xs, l - w, true), i1 = first(xs, e, false), j1 = first(ys, b, false);
      for (let j = first(ys, t - h, true); j < j1; j++) { const dy = Math.min(ys[j] + h, b) - Math.max(ys[j], t); for (let i = i0; i < i1; i++) into[j * xs.length + i] += times * ((Math.min(xs[i] + w, e) - Math.max(xs[i], l)) * dy * weight); }
    }
    return into;
  };
  const fits = forms.map(({ w, h }, form) => ({ form, w, h, x1: a.x + a.w - w - MARGIN, y1: a.y + a.h - h - MARGIN })).filter((f) => f.x1 >= x0 && f.y1 >= y0);
  const edges = (xs: readonly number[], ys: readonly number[], x1: number, y1: number) => { const out = new Float64Array(xs.length * ys.length); ys.forEach((y, j) => xs.forEach((x, i) => { out[j * xs.length + i] = 2 * (Math.min(x - x0, x1 - x) + Math.min(y - y0, y1 - y)); })); return out; };
  for (const { form, w, h, x1, y1 } of fits) {
    // which places are clear: every circle takes a block of them away, marked at the block's corners and then summed up
    const xs = steps(x0, x1), ys = steps(y0, y1), nx = xs.length + 1, taken = new Int32Array(nx * (ys.length + 1));
    for (const c of hard) {
      const ry = c.ry ?? c.r, l = first(xs, c.x - c.r - w, true), r = first(xs, c.x + c.r, false), t = first(ys, c.y - ry - h, true), b = first(ys, c.y + ry, false);
      if (l < r && t < b) { taken[t * nx + l]++; taken[t * nx + r]--; taken[b * nx + l]--; taken[b * nx + r]++; }
    }
    let best: Spot | null = null, bestScore = Infinity;
    const hid = hides(edges(xs, ys, x1, y1), xs, ys, w, h, soft);
    for (let j = 0; j < ys.length; j++) for (let i = 0; i < xs.length; i++) {
      const at = j * nx + i, n = (taken[at] += (i ? taken[at - 1] : 0) + (j ? taken[at - nx] : 0) - (i && j ? taken[at - nx - 1] : 0));
      if (n) continue;
      const k = hid[j * xs.length + i]; if (k < bestScore) { best = { left: xs[i], top: ys[j] }; bestScore = k; }
    }
    if (!best) continue;
    if (was && was.left >= x0 && was.left <= x1 && was.top >= y0 && was.top <= y1 && !hard.some((c) => covered(was, w, h, c) > 0) && sum(was, w, h, soft) * STAY <= sum(best, w, h, soft) + SLACK * w * h) best = { left: was.left, top: was.top };
    return { ...best, form };
  }
  let least: (Spot & { form: number }) | null = null, leastHid = Infinity;
  if (must) for (const { form, w, h, x1, y1 } of fits) {
    const xs = steps(x0, x1), ys = steps(y0, y1);
    hides(hides(edges(xs, ys, x1, y1), xs, ys, w, h, hard, 8), xs, ys, w, h, soft).forEach((k, n) => { if (k < leastHid) { least = { left: xs[n % xs.length], top: ys[Math.floor(n / xs.length)], form }; leastHid = k; } });
  }
  return least;
}
/** Places for a box of w × h along an area's left and right edges, at some heights (0 its top, 1 its foot). */
export function edgeSpots(w: number, h: number, a: { x0: number; x1: number; y0: number; y1: number }, heights: readonly number[]): Spot[] {
  const span = Math.max(0, a.y1 - a.y0 - h);
  return heights.flatMap((u) => [a.x0, a.x1 - w].map((left) => ({ left: Math.round(left), top: Math.round(a.y0 + u * span) })));
}
/** Of some spots for a box of w × h, the one that covers least of `keep` (the first of equals); the spot it has
 *  (`was`) is kept unless another covers clearly less, so a box never hops about as the map changes under it. */
export function pickSpot(spots: Spot[], w: number, h: number, keep: Circle[], was?: Spot | null): Spot {
  const score = (s: Spot) => keep.reduce((a, c) => a + covered(s, w, h, c), 0);
  let best = spots[0], bestScore = score(best);
  for (const s of spots.slice(1)) { const k = score(s); if (k < bestScore) { best = s; bestScore = k; } }
  if (was && spots.some((s) => s.left === was.left && s.top === was.top) && score(was) * STAY <= bestScore + SLACK * w * h) return was;
  return best;
}
