// A page with no screen, for the tests of what is drawn: canvases that know their size and how they are scaled, and
// keep a list of the words and pictures laid on them and where each went. They paint nothing.
import { beforeEach, afterEach } from 'vitest';

/** One word or picture as it was laid down: where its origin stood, how large, how strong, and for a word its text and its width. */
export interface Mark { op: 'text' | 'image'; text: string; x: number; y: number; scale: number; size: number; width: number; alpha: number }

class Ctx {
  m = [1, 0, 0, 1, 0, 0]; kept: { m: number[]; font: string; alpha: number }[] = []; font = '10px serif'; globalAlpha = 1; marks: Mark[] = [];
  constructor(public canvas: unknown) {}
  setTransform(a: number, b: number, c: number, d: number, e = 0, f = 0) { this.m = [a, b, c, d, e, f]; }
  getTransform() { const [a, b, c, d, e, f] = this.m; return { a, b, c, d, e, f }; }
  scale(x: number, y: number) { const [a, b, c, d, e, f] = this.m; this.m = [a * x, b * x, c * y, d * y, e, f]; }
  translate(x: number, y: number) { const [a, b, c, d, e, f] = this.m; this.m = [a, b, c, d, a * x + c * y + e, b * x + d * y + f]; }
  rotate(r: number) { const [a, b, c, d, e, f] = this.m, k = Math.cos(r), s = Math.sin(r); this.m = [a * k + c * s, b * k + d * s, c * k - a * s, d * k - b * s, e, f]; }
  save() { this.kept.push({ m: this.m, font: this.font, alpha: this.globalAlpha }); }
  restore() { const was = this.kept.pop(); if (was) { this.m = was.m; this.font = was.font; this.globalAlpha = was.alpha; } }
  /** (a serif's capitals are about two thirds as wide as they are high) */
  measureText(t: string) { return { width: String(t).length * this.fontSize() * 0.66 }; }
  fontSize() { return Number(/([\d.]+)px/.exec(this.font)?.[1] ?? 10); }
  private mark(op: 'text' | 'image', text: string, x: number, y: number) {
    const [a, b, c, d, e, f] = this.m, k = Math.hypot(a, b);
    this.marks.push({ op, text, x: a * x + c * y + e, y: b * x + d * y + f, scale: k, size: this.fontSize() * k, width: op === 'text' ? this.measureText(text).width * k : 0, alpha: this.globalAlpha });
  }
  fillText(t: string, x: number, y: number) { this.mark('text', String(t), x, y); }
  drawImage() { this.mark('image', '', 0, 0); }
  getImageData(_x: number, _y: number, w: number, h: number) { return { data: new Uint8ClampedArray(w * h * 4), width: w, height: h }; }
  createImageData(w: number, h: number) { return { data: new Uint8ClampedArray(w * h * 4), width: w, height: h }; }
  createLinearGradient() { return { addColorStop() {} }; } createRadialGradient() { return { addColorStop() {} }; } createPattern() { return null; }
}
/** A path that goes nowhere. */
class NoPath { moveTo() {} lineTo() {} arc() {} ellipse() {} rect() {} closePath() {} addPath() {} quadraticCurveTo() {} bezierCurveTo() {} }
/** How many canvases have been made since the count was last put to 0. */
export const made = { n: 0 };
export function canvas(width = 300, height = 150) {
  made.n++;
  const c: { width: number; height: number; clientWidth: number; clientHeight: number; getContext: () => CanvasRenderingContext2D; marks: Mark[] } = { width, height, clientWidth: width, clientHeight: height, getContext: () => ctx, marks: [] };
  const own = new Ctx(c);
  const ctx = new Proxy(own, {
    get: (o, k) => { const v = o[k as keyof Ctx]; return v === undefined ? () => undefined : typeof v === 'function' ? (v as unknown as () => unknown).bind(o) : v; },
    set: (o, k, v) => { if (k === 'font') o.font = String(v); if (k === 'globalAlpha') o.globalAlpha = Number(v); return true; },
  }) as unknown as CanvasRenderingContext2D;
  c.marks = own.marks;
  return c;
}
/** Give every test of a file such a page. */
export function fakePage() {
  beforeEach(() => { made.n = 0; Object.assign(globalThis, { document: { createElement: () => canvas() }, window: globalThis, Path2D: NoPath }); });
  afterEach(() => { for (const k of ['document', 'window', 'Path2D']) delete (globalThis as Record<string, unknown>)[k]; });
}
