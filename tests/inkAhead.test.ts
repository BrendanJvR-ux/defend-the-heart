import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { inked } from '../src/ink';
import { waveArt, drawPathogen, drawWhiteCell, drawNeutrophil, artScale } from '../src/draw';
import { shownSize, CELL_SHOW } from '../src/stage';
import { CONFIG, type PathogenType } from '../src/config';

// a page with no screen: canvases that know their size and how they are scaled, and draw nothing
let made = 0;
class Ctx {
  m = [1, 0, 0, 1]; kept: number[][] = [];
  constructor(public canvas: unknown) {}
  setTransform(a: number, b: number, c: number, d: number) { this.m = [a, b, c, d]; }
  getTransform() { return { a: this.m[0], b: this.m[1], c: this.m[2], d: this.m[3], e: 0, f: 0 }; }
  scale(x: number, y: number) { const [a, b, c, d] = this.m; this.m = [a * x, b * x, c * y, d * y]; }
  rotate(r: number) { const [a, b, c, d] = this.m, k = Math.cos(r), s = Math.sin(r); this.m = [a * k + c * s, b * k + d * s, c * k - a * s, d * k - b * s]; }
  save() { this.kept.push(this.m); } restore() { this.m = this.kept.pop() ?? this.m; }
  getImageData(_x: number, _y: number, w: number, h: number) { return { data: new Uint8ClampedArray(w * h * 4), width: w, height: h }; }
  createLinearGradient() { return { addColorStop() {} }; } createRadialGradient() { return { addColorStop() {} }; } createPattern() { return null; }
}
function canvas() {
  made++;
  const c: { width: number; height: number; getContext: () => CanvasRenderingContext2D } = { width: 300, height: 150, getContext: () => ctx };
  const ctx = new Proxy(new Ctx(c), { get: (o, k) => (k in o ? (typeof o[k as keyof Ctx] === 'function' ? (o[k as keyof Ctx] as unknown as () => unknown).bind(o) : o[k as keyof Ctx]) : () => undefined), set: () => true }) as unknown as CanvasRenderingContext2D;
  return c;
}
beforeEach(() => { made = 0; (globalThis as { document?: unknown }).document = { createElement: () => canvas() }; });
afterEach(() => { delete (globalThis as { document?: unknown }).document; });

describe('An inked picture', () => {
  it('serves for every size near the one it was made for, from half to an eighth more', () => {
    const at = (px: number) => inked('test:near', px, 40, 40, () => {});
    const c = at(4);
    for (const px of [2, 2.2, 2.6, 3, 3.4, 3.9, 4, 4.1]) expect(at(px), `at ${px}`).toBe(c);
    expect(made).toBe(1);
    expect(at(6)).not.toBe(c); expect(made).toBe(2);
  });
  it('is never less sharp than it should be by more than an eighth, at whatever size it is asked for first', () => {
    for (let px = 1; px < 9; px += 0.07) { const c = inked(`test:first:${px}`, px, 40, 40, () => {}); expect(c.width / 40 / px, `at ${px}`).toBeGreaterThan(0.888); expect(c.width / 40 / px, `at ${px}`).toBeLessThan(1.6); }
  });
});

describe('A wave\'s pictures, made while the player builds', () => {
  const SCALE = 1.31; // (device pixels to a map unit: 1440 × 900 at double density)
  const play = (types: PathogenType[]) => {
    const c = canvas().getContext(); made = 0;
    for (const type of types) for (let t = 0; t < 13; t += 1 / 30) for (const hit of [0, 0.1]) {
      // (swelling up out of the vessel's mouth, breathing, and the camera leaning in)
      const born = Math.min(1, 0.55 + t * 0.4), z = SCALE * shownSize(type) * born * (1 + Math.sin(t * 1.5) * 0.025) * (t > 6 && t < 8 ? 1.03 : 1);
      c.save(); c.scale(z, z); drawPathogen(c, type, 0, 0, t, hit, artScale(type), t); c.restore();
    }
    return made;
  };
  it('are all there when it comes: none is made for any pathogen as it arrives, moves and is struck', () => {
    const types = Object.keys(CONFIG.pathogens) as PathogenType[];
    for (const type of types) {
      const c = canvas().getContext();
      for (const job of waveArt(c, [type], [], SCALE, 1)) job();
      expect(play([type]), type).toBe(0);
    }
  });
  it('and so are the player\'s cells', () => {
    const c = canvas().getContext();
    for (const job of waveArt(c, [], ['white', 'neutrophil'], SCALE, 1)) job();
    const d = canvas().getContext(); made = 0;
    d.scale(SCALE * CELL_SHOW, SCALE * CELL_SHOW);
    for (let t = 0; t < 4; t += 1 / 30) { drawWhiteCell(d, 0, 0, 0, t, 1.6); drawWhiteCell(d, 0, 0, 0.1, t, 1.6); drawNeutrophil(d, 0, 0, 20, t); }
    expect(made).toBe(0);
  });
  it('are one short job each, a boss\'s first where it comes first', () => {
    const c = canvas().getContext(), boss = (Object.keys(CONFIG.pathogens) as PathogenType[]).find((t) => CONFIG.pathogens[t].boss)!;
    const jobs = waveArt(c, [boss, 'virus'], [], SCALE * 2.1, 1); made = 0;
    jobs[0](); expect(made).toBe(1); jobs[1](); expect(made).toBe(2);
    expect(jobs.length).toBeGreaterThanOrEqual(66);
  });
});
