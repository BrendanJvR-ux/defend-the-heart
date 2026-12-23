// The one mapping between the map's own coordinates (the "world": what the simulation, the vessels, the build sites and
// every hit-test use) and the screen (CSS pixels inside the canvas's box). Drawing, pointer input and every card placed
// beside something on the map go through it, so the picture, the clicks and the cards can never disagree.
//
// The world keeps its logical size (W × H): the game is never stretched. The whole logical rectangle is always fitted
// inside the part of the canvas that nothing covers (the "safe" box: the canvas less the top bar, the ability tray and
// a docked side panel), and whatever canvas is left over shows more of the organ's tissue beyond the map's own edge,
// which is decoration only. When the safe box changes (the side panel folds away as a wave starts), the view eases to
// its new place instead of jumping. Pure: nothing here touches the page, so it is tested.

export interface Insets { top: number; right: number; bottom: number; left: number }
/** A view: a world point p is drawn at p × scale + (ox, oy), in CSS pixels from the canvas's top-left corner. */
export interface Frame { scale: number; ox: number; oy: number }
export interface Rect { x: number; y: number; w: number; h: number }

export const NO_INSETS: Insets = { top: 0, right: 0, bottom: 0, left: 0 };

/** The view that fits a world `ww` × `wh` whole inside a box `bw` × `bh` less its insets, centred in what is left.
 *  (A box too small for its insets still gets a view: the insets are ignored on the axis they overfill.) */
export function fitFrame(ww: number, wh: number, bw: number, bh: number, ins: Insets = NO_INSETS): Frame {
  let left = ins.left, right = ins.right, top = ins.top, bottom = ins.bottom;
  if (bw - left - right < 80) left = right = 0;
  if (bh - top - bottom < 80) top = bottom = 0;
  const sw = Math.max(1, bw - left - right), sh = Math.max(1, bh - top - bottom);
  const scale = Math.min(sw / ww, sh / wh);
  return { scale, ox: left + (sw - ww * scale) / 2, oy: top + (sh - wh * scale) / 2 };
}

/** How much more to keep clear at the bottom so that a point `below` the world's bottom edge (world units: where a
 *  vessel comes in from beyond the map) is still above the bottom inset, and not under the bar there. Nothing when
 *  the map is as wide as its room and the height to spare already covers it. */
export function spillInset(ww: number, wh: number, bw: number, bh: number, ins: Insets, below: number): number {
  if (!(below > 0)) return 0;
  const sw = Math.max(1, bw - ins.left - ins.right), sh = Math.max(1, bh - ins.top - ins.bottom);
  const wide = sw / ww, tall = sh / (wh + below);
  // as wide as its room: the map is centred in the height left, so it rises by half of what is given up here;
  // as tall as its room: it shrinks until the spill fits too
  return Math.ceil(wide <= tall ? Math.max(0, (wh + 2 * below) * wide - sh) : (sh * below) / (wh + below));
}

/** A view part of the way (0 to 1) from one to another. */
export function mixFrame(a: Frame, b: Frame, k: number): Frame {
  const t = Math.max(0, Math.min(1, k));
  return { scale: a.scale + (b.scale - a.scale) * t, ox: a.ox + (b.ox - a.ox) * t, oy: a.oy + (b.oy - a.oy) * t };
}
export const sameFrame = (a: Frame, b: Frame) => Math.abs(a.scale - b.scale) < 1e-6 && Math.abs(a.ox - b.ox) < 0.01 && Math.abs(a.oy - b.oy) < 0.01;
/** Where a world point is on the screen under a view, and back. */
export const frameToScreen = (f: Frame, x: number, y: number) => ({ x: x * f.scale + f.ox, y: y * f.scale + f.oy });
export const frameToWorld = (f: Frame, sx: number, sy: number) => ({ x: (sx - f.ox) / f.scale, y: (sy - f.oy) / f.scale });
/** The part of the world a box `bw` × `bh` shows under a view (it can run past the logical map on every side). */
export const frameVisible = (f: Frame, bw: number, bh: number): Rect => ({ x: -f.ox / f.scale, y: -f.oy / f.scale, w: bw / f.scale, h: bh / f.scale });

/** Seconds a change of view takes (the brief's 150 to 250 ms). */
export const VIEW_EASE = 0.22;
const smooth = (x: number) => x * x * (3 - 2 * x);

/** The live view of one canvas. */
export class Viewport {
  /** The logical world. */ readonly ww: number; readonly wh: number;
  /** The canvas's box, CSS pixels, and what covers its edges. */
  bw = 0; bh = 0; insets: Insets = { ...NO_INSETS };
  /** The view as drawn now, the one it is easing from and to, and how far along (1: at rest). */
  now: Frame; from: Frame; to: Frame; k = 1;
  constructor(ww: number, wh: number) { this.ww = ww; this.wh = wh; this.now = this.from = this.to = { scale: 1, ox: 0, oy: 0 }; }

  /** The canvas's box or what covers it has changed. A new box size is taken at once (the window was resized: easing
   *  would lag behind the drag); new insets alone are eased to, unless `snap`. Returns whether anything changed. */
  layout(bw: number, bh: number, insets: Insets, snap = false): boolean {
    const resized = Math.abs(bw - this.bw) > 0.5 || Math.abs(bh - this.bh) > 0.5;
    this.bw = bw; this.bh = bh; this.insets = { ...insets };
    const to = fitFrame(this.ww, this.wh, bw, bh, insets);
    if (sameFrame(to, this.to) && !resized) return false;
    if (snap || resized || this.k >= 1 && sameFrame(this.now, to)) { this.now = this.from = this.to = to; this.k = 1; return true; }
    this.from = this.now; this.to = to; this.k = 0;
    return true;
  }
  /** A frame on: `dt` seconds of the easing. Returns whether the view is still moving. */
  step(dt: number, instant = false): boolean {
    if (this.k >= 1) return false;
    this.k = instant ? 1 : Math.min(1, this.k + dt / VIEW_EASE);
    this.now = this.k >= 1 ? this.to : mixFrame(this.from, this.to, smooth(this.k));
    return this.k < 1;
  }
  get moving() { return this.k < 1; }
  /** World → screen (CSS pixels in the canvas's box), as drawn now. */
  toScreen(x: number, y: number) { return frameToScreen(this.now, x, y); }
  /** Screen → world, as drawn now. */
  toWorld(sx: number, sy: number) { return frameToWorld(this.now, sx, sy); }
  /** Screen pixels per world unit now, and once the view has settled. */
  get scale() { return this.now.scale; }
  get restScale() { return this.to.scale; }
  /** The part of the world on screen now. */
  visible(): Rect { return frameVisible(this.now, this.bw, this.bh); }
  /** Everything the canvas shows from the view it is leaving to the one it is settling on: what a picture kept across
   *  the change has to cover. */
  reach(): Rect {
    const a = frameVisible(this.from, this.bw, this.bh), b = frameVisible(this.to, this.bw, this.bh);
    const x0 = Math.min(a.x, b.x), y0 = Math.min(a.y, b.y), x1 = Math.max(a.x + a.w, b.x + b.w), y1 = Math.max(a.y + a.h, b.y + b.h);
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  }
  /** The safe box (CSS pixels): the canvas less what covers its edges. */
  safe(): Rect { const i = this.insets; return { x: i.left, y: i.top, w: Math.max(1, this.bw - i.left - i.right), h: Math.max(1, this.bh - i.top - i.bottom) }; }
}

/** A world rectangle grown outward to a coarse grid, so a small change of window does not ask for a new picture. */
export function roundOut(r: Rect, grid: number): Rect {
  const x0 = Math.floor(r.x / grid) * grid, y0 = Math.floor(r.y / grid) * grid;
  const x1 = Math.ceil((r.x + r.w) / grid) * grid, y1 = Math.ceil((r.y + r.h) / grid) * grid;
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}
export const covers = (outer: Rect, inner: Rect) => outer.x <= inner.x + 0.01 && outer.y <= inner.y + 0.01 && outer.x + outer.w >= inner.x + inner.w - 0.01 && outer.y + outer.h >= inner.y + inner.h - 0.01;

/** How many canvas pixels to a CSS pixel: as sharp as the screen and the graphics quality allow, less if the canvas
 *  would otherwise hold more than `budget` pixels (a 4K window at double density is 33 million: too many to fill at
 *  60 a second). Never under 1 unless the budget forces it. */
export function canvasDensity(bw: number, bh: number, deviceDpr: number, qualityDpr: number, budget: number): number {
  const want = Math.max(0.5, Math.min(deviceDpr || 1, qualityDpr));
  const fits = Math.sqrt(budget / Math.max(1, bw * bh));
  return Math.max(0.5, Math.min(want, fits));
}

/** The interface's own scale for a window: 1 at 1440 × 900 (and anything smaller), growing with a larger window (not
 *  quite as fast as the window does) up to half as large again, so the top bar, the tray and the panel keep their
 *  share of a big screen. */
export const autoScale = (w: number, h: number) => Math.round(Math.max(1, Math.min(1.5, Math.pow(Math.min(w / 1440, h / 900), 0.8))) * 1000) / 1000;
