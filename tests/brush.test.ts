// The painted pictures (the sprite atlas of 2026-12-26: nodes, pathogens, bosses, two cells) are gone over with the
// plate's own pen, so that they sit among the drawings round them (asked by the owner on 2026-12-28): their colour
// thinned a little toward the paper, their shadows lightly hatched, and a pen line round each where it was painted
// with a pale edge. The organs' paintings were left as they were until 2026-12-29, when the owner asked for them to be
// gone over as well: the same pen, held for a picture five times the size.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { inkPixels } from '../src/ink';
import { BRUSH, BRUSH_CUT, ORGAN_BRUSH, ORGAN_PEN, organPenScale, ORGAN_ART, drawOrganPicture, organPainted, loadPictures, painted } from '../src/pictures';
import { LEVELS } from '../src/config';
import { FOE_WASH } from '../src/bacteria';
import { drawPathogen, drawWhiteCell, drawNeutrophil, organArt } from '../src/draw';
import { drawNodeIcon, IGG_SKIN_OF } from '../src/nodeArt';
import { fakePage, canvas } from './fakePage';

type RGB = [number, number, number];
const PAPER: RGB = [242, 233, 212], CREAM: RGB = [250, 240, 220], ROSE: RGB = [200, 90, 120], PLUM: RGB = [110, 60, 130]; // (plum: a shadow, but not so dark that it counts as a line of ink already)
/** A round body in the middle of a square of clear pixels, with a pale edge `rim` pixels wide if asked. */
const disc = (size: number, r: number, body: RGB, rim = 0) => {
  const d = new Uint8ClampedArray(size * size * 4), m = (size - 1) / 2;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const k = Math.hypot(x - m, y - m), j = (y * size + x) * 4; if (k > r) continue;
    const c = k > r - rim ? CREAM : body; d[j] = c[0]; d[j + 1] = c[1]; d[j + 2] = c[2]; d[j + 3] = 255;
  }
  return d;
};
const at = (d: Uint8ClampedArray, size: number, x: number, y: number) => [...d.slice((y * size + x) * 4, (y * size + x) * 4 + 4)];
const light = (p: number[]) => 0.3 * p[0] + 0.59 * p[1] + 0.11 * p[2];
const S = 64, M = 31, R = 26, PX = 2; // (a picture 32 units across at two pixels to the unit, as on a sharp screen)

describe('The pen goes over a painted picture', () => {
  it('lightly: more of its colour is kept than of the old drawings\', and less of it is hatched', () => {
    expect(BRUSH.wash!).toBeGreaterThan(FOE_WASH); expect(BRUSH.wash!).toBeLessThan(1); expect(BRUSH.tone!).toBeLessThan(0);
    expect(BRUSH.contour!).toBeGreaterThan(0.5); expect(BRUSH.contour!).toBeLessThanOrEqual(1.2);
  });
  it('its colour is thinned toward the paper by that much', () => {
    const d = disc(S, R, ROSE); inkPixels(d, S, S, { px: PX, ...BRUSH });
    const mid = at(d, S, M, M);
    for (const k of [0, 1, 2]) expect(mid[k]).toBeCloseTo(PAPER[k] + (ROSE[k] - PAPER[k]) * BRUSH.wash!, 0);
    expect(mid[3]).toBe(255);
  });
  it('a pen line runs round it in place of the pale edge it was painted with, no wider than asked, and nothing appears where there was nothing', () => {
    const d = disc(S, R, ROSE, 2); expect(light(at(d, S, M + R - 1, M))).toBeGreaterThan(230); // (its edge is cream)
    inkPixels(d, S, S, { px: PX, ...BRUSH });
    for (const [x, y] of [[M + R - 1, M], [M - R + 1, M], [M, M + R - 1], [M, M - R + 1]]) { const p = at(d, S, x, y); expect(light(p), `the edge at ${x}, ${y}`).toBeLessThan(90); expect(p[3]).toBe(255); }
    const line = Math.ceil(BRUSH.contour! * PX), inside = at(d, S, M + R - line - 4, M);
    expect(light(inside), 'well inside the line').toBeGreaterThan(110); expect(inside[0] - inside[1], 'and still rose').toBeGreaterThan(50);
    expect(at(d, S, 1, 1)).toEqual([0, 0, 0, 0]); expect(at(d, S, M + R + 2, M)).toEqual([0, 0, 0, 0]);
  });
  it('a piece cut out of a picture (a virus\'s core, the disc of an IgG\'s letter, the bacterium an IgG wears) gets no line at the cut', () => {
    expect(BRUSH_CUT).toEqual({ ...BRUSH, contour: 0 });
    const d = disc(S, R, ROSE, 2); inkPixels(d, S, S, { px: PX, ...BRUSH_CUT });
    expect(light(at(d, S, M + R - 1, M))).toBeGreaterThan(200);
  });
  it('its dark places are hatched, but less than a drawing made in code is', () => {
    const dark = (o: Parameters<typeof inkPixels>[3]) => { const d = disc(S, R, PLUM); inkPixels(d, S, S, o); let n = 0; for (let y = M - 12; y <= M + 12; y++) for (let x = M - 12; x <= M + 12; x++) if (light(at(d, S, x, y)) < 60) n++; return n; };
    const brushed = dark({ px: PX, ...BRUSH_CUT }), drawn = dark({ px: PX, gap: 1.8, lw: 0.3, wash: FOE_WASH });
    expect(brushed).toBeGreaterThan(0); expect(brushed).toBeLessThan(drawn);
  });
  it('the line is found from the picture\'s outline, not by searching round every pixel: it adds few looks at each pixel (a boss is 130,000 pixels on a phone)', () => {
    const looks = (o: Parameters<typeof inkPixels>[3]) => { let n = 0; const d = disc(S, R, ROSE, 2); inkPixels(new Proxy(d, { get: (x, k) => { if (typeof k === 'string' && +k % 4 === 3) n++; const v = Reflect.get(x, k); return typeof v === 'function' ? v.bind(x) : v; } }), S, S, o); return n; };
    expect((looks({ px: PX, ...BRUSH }) - looks({ px: PX, ...BRUSH_CUT })) / (S * S)).toBeLessThan(4);
  });
  it('a hole in a picture has the line round it too, and the picture\'s side counts as its outline', () => {
    const d = disc(S, R, ROSE); for (let y = M - 3; y <= M + 4; y++) for (let x = M - 3; x <= M + 4; x++) d[(y * S + x) * 4 + 3] = 0;
    inkPixels(d, S, S, { px: PX, ...BRUSH });
    expect(light(at(d, S, M - 4, M))).toBeLessThan(90); expect(light(at(d, S, M + 5, M))).toBeLessThan(90); expect(light(at(d, S, M - 12, M))).toBeGreaterThan(110);
    const full = new Uint8ClampedArray(16 * 16 * 4); for (let j = 0; j < full.length; j += 4) { full[j] = ROSE[0]; full[j + 1] = ROSE[1]; full[j + 2] = ROSE[2]; full[j + 3] = 255; }
    inkPixels(full, 16, 16, { px: PX, ...BRUSH });
    expect(light(at(full, 16, 0, 8))).toBeLessThan(90); expect(light(at(full, 16, 15, 8))).toBeLessThan(90); expect(light(at(full, 16, 8, 8))).toBeGreaterThan(110);
  });
  it('at the smallest sizes the line is still there, one pixel wide', () => {
    const d = disc(24, 9, ROSE, 1); inkPixels(d, 24, 24, { px: 0.6, ...BRUSH });
    expect(light(at(d, 24, 20, 12))).toBeLessThan(120); expect(light(at(d, 24, 12, 12))).toBeGreaterThan(110);
  });
});

describe('Every painted picture is gone over when it is first drawn', () => {
  fakePage();
  /** Canvases that note what is done to them: the one a picture is inked on has its pixels read and written back. */
  const watch = () => {
    const seen: string[][] = [];
    (globalThis as unknown as { document: { createElement: () => unknown } }).document.createElement = () => {
      const c = canvas(), ctx = c.getContext() as unknown as Record<string | symbol, unknown>, calls: string[] = []; seen.push(calls);
      c.getContext = () => new Proxy(ctx, { get: (o, k) => { const v = o[k]; return typeof v === 'function' ? (...a: unknown[]) => { calls.push(String(k)); return (v as (...b: unknown[]) => unknown)(...a); } : v; }, set: (o, k, v) => { o[k] = v; return true; } }) as unknown as CanvasRenderingContext2D;
      return c;
    };
    return () => seen.filter((calls) => calls.includes('putImageData')).length;
  };
  /** The picture files arrive at once. */
  const arrive = async () => {
    Object.assign(globalThis, { Image: class { onload?: () => void; set src(_v: string) { queueMicrotask(() => this.onload?.()); } } });
    try { await loadPictures(() => {}); } finally { delete (globalThis as Record<string, unknown>).Image; }
    expect(painted('saureus') && painted('colony') && painted('igm1') && painted('white')).toBe(true);
  };
  it('a pathogen, a boss, the two painted cells and a node in each form: one inked picture each', async () => {
    await arrive();
    const draws: [string, (c: CanvasRenderingContext2D) => void][] = [
      ['a staph', (c) => drawPathogen(c, 'saureus', 0, 0, 0, 0, 1.31)], ['a virus', (c) => drawPathogen(c, 'virus', 0, 0, 0, 0, 1.31)], ['the staph colony', (c) => drawPathogen(c, 'colony', 0, 0, 0, 0, 1.31)],
      ['a white cell', (c) => drawWhiteCell(c, 0, 0, 0, 0, 1.31)], ['a neutrophil', (c) => drawNeutrophil(c, 0, 0, 22, 0)],
      ['an IgM', (c) => drawNodeIcon(c, 'igm', 0, 0, 1.31)], ['a Bastion', (c) => drawNodeIcon(c, 'igm', 0, 0, 1.31, 0, 3)], ['an interferon in its second form', (c) => drawNodeIcon(c, 'ifn', 0, 0, 1.31, 0, 2)],
    ];
    for (const [what, draw] of draws) { const inked = watch(); draw(canvas().getContext()); expect(inked(), what).toBe(1); }
  });
  it('the pieces cut out of one are gone over too: the disc of a turning IgG\'s letter, and the bacterium an aimed IgG wears', async () => {
    await arrive();
    let inked = watch(); drawNodeIcon(canvas().getContext(), 'igg', 0, 0, 1.3, 0, 2, 'classic', false, { t: 1, aim: 0.5, charge: 0.4, blaze: false });
    expect(inked(), 'body and disc').toBe(2);
    inked = watch(); drawNodeIcon(canvas().getContext(), 'igg', 0, 0, 1.29, 0, 1, IGG_SKIN_OF.saureus);
    expect(inked(), 'body and what it wears').toBe(2);
  });
  it('none is laid down bare any more, anywhere in the drawing code', () => {
    for (const f of ['pictures.ts', 'draw.ts', 'nodeArt.ts', 'bosses.ts', 'bacteria.ts']) expect(readFileSync(`src/${f}`, 'utf8'), f).not.toMatch(/layPicture\([^\n]*\n?[^\n]*\}?,\s*null,/);
    expect(readFileSync('src/pictures.ts', 'utf8')).toContain('BRUSH');
  });
});

describe('The organs\' paintings are gone over too (asked on 2026-12-29)', () => {
  fakePage();
  /** Canvases that keep their own record: which had their pixels inked (read and written back), and how large each was. */
  const watch = () => {
    const seen: { c: { width: number; height: number }; calls: string[] }[] = [];
    (globalThis as unknown as { document: { createElement: () => unknown } }).document.createElement = () => {
      const c = canvas(), ctx = c.getContext() as unknown as Record<string | symbol, unknown>, calls: string[] = []; seen.push({ c, calls });
      c.getContext = () => new Proxy(ctx, { get: (o, k) => { const v = o[k]; return typeof v === 'function' ? (...a: unknown[]) => { calls.push(String(k)); return (v as (...b: unknown[]) => unknown)(...a); } : v; }, set: (o, k, v) => { o[k] = v; return true; } }) as unknown as CanvasRenderingContext2D;
      return c;
    };
    return () => seen.filter((x) => x.calls.includes('putImageData')).map((x) => [x.c.width, x.c.height]);
  };
  const arrive = async () => {
    Object.assign(globalThis, { Image: class { onload?: () => void; set src(_v: string) { queueMicrotask(() => this.onload?.()); } } });
    try { await loadPictures(() => {}); } finally { delete (globalThis as Record<string, unknown>).Image; }
    for (const L of LEVELS) expect(organPainted(L.id), L.id).toBe(true);
  };
  it('with a pen for their size: hatching set wider and a heavier line than a pathogen\'s, a little more colour taken off, and the side away from the light shaded', () => {
    expect(ORGAN_BRUSH.gap!).toBeGreaterThan(BRUSH.gap!); expect(ORGAN_BRUSH.lw!).toBeGreaterThan(BRUSH.lw!); expect(ORGAN_BRUSH.contour!).toBeGreaterThan(BRUSH.contour!);
    expect(ORGAN_BRUSH.wash!).toBeLessThanOrEqual(BRUSH.wash!); expect(ORGAN_BRUSH.wash!).toBeGreaterThan(FOE_WASH); expect(ORGAN_BRUSH.tone!).toBeLessThan(0); expect(ORGAN_BRUSH.form!).toBeGreaterThan(0);
  });
  it('an organ\'s colour is thinned toward the paper by that much, a line runs round it, and its shape is untouched: not a pixel more or fewer', () => {
    const size = 160, m = 79.5, r = 70, d = disc(size, r, ROSE, 3), was = d.filter((_, i) => i % 4 === 3);
    inkPixels(d, size, size, { px: PX, ...ORGAN_BRUSH });
    const mid = at(d, size, 70, 60); // (up and to the left of the middle: in the light, where nothing is hatched)
    for (const k of [0, 1, 2]) expect(mid[k]).toBeCloseTo(PAPER[k] + (ROSE[k] - PAPER[k]) * ORGAN_BRUSH.wash!, 0);
    expect(light(at(d, size, Math.round(m - r + 1), 80)), 'the line at its edge').toBeLessThan(90);
    expect([...d.filter((_, i) => i % 4 === 3)]).toEqual([...was]);
  });
  it('its side away from the light is hatched, its lit side is not', () => {
    const size = 160, d = disc(size, 70, ROSE); inkPixels(d, size, size, { px: PX, ...ORGAN_BRUSH });
    const dark = (x0: number, y0: number) => { let n = 0; for (let y = y0; y < y0 + 24; y++) for (let x = x0; x < x0 + 24; x++) if (light(at(d, size, x, y)) < 70) n++; return n; };
    expect(dark(104, 104), 'lower right, inside the line').toBeGreaterThan(20); expect(dark(34, 34), 'upper left').toBe(0);
  });
  it('the pen is run at the sharpness the organ is drawn at, from half a pixel to two pixels to the unit: no finer than its painting holds (at three, Apple\'s engine took 0.7 s over the liver), and a small picture is not gone over at eleven times its size', () => {
    expect([0.3, 0.5, 1, 1.5, 2, 2.5, 3, 4, 4.876].map(organPenScale)).toEqual([0.5, 0.5, 1, 1.5, 2, 2, 2, 2, 2]);
    expect(ORGAN_PEN.max).toBe(2); expect(ORGAN_PEN.min).toBe(0.5);
    // (the paintings themselves hold between one and two pixels to the unit)
    for (const L of LEVELS) { const o = ORGAN_ART[L.id]; expect(o.w * ORGAN_PEN.max * o.h * ORGAN_PEN.max, L.id + ': pixels to go over at the sharpest').toBeLessThan(1_100_000); }
  });
  it('one inked picture for an organ at a sharpness, the size of its painting and not of the whole plate, made once and kept', async () => {
    await arrive();
    const o = ORGAN_ART.heart;
    let inked = watch(); expect(drawOrganPicture(canvas().getContext(), 'heart', 0, 0, 2)).toBe(true);
    expect(inked()).toEqual([[Math.ceil(o.w * 2), Math.ceil(o.h * 2)]]);
    inked = watch(); drawOrganPicture(canvas().getContext(), 'heart', 0, 0, 2); expect(inked(), 'kept').toEqual([]);
    inked = watch(); drawOrganPicture(canvas().getContext(), 'heart', 0, 0, 4.5); expect(inked(), 'no finer than the pen goes: leaning in, the one at two pixels serves').toEqual([]);
    inked = watch(); drawOrganPicture(canvas().getContext(), 'heart', 0, 0, 1.5); expect(inked()).toEqual([[Math.ceil(o.w * 1.5), Math.ceil(o.h * 1.5)]]);
    inked = watch(); drawOrganPicture(canvas().getContext(), 'heart', 0, 0, 0.3); expect(inked(), 'a small picture is made from one at half a pixel to the unit').toEqual([[Math.ceil(o.w * 0.5), Math.ceil(o.h * 0.5)]]);
  });
  it('the organ on the map is made from it: the painting inked, and nothing else of the plate', async () => {
    await arrive();
    const inked = watch(), a = organArt(LEVELS[2], 1.5), o = ORGAN_ART.liver;
    expect(a.img).toBeTruthy(); expect(inked()).toEqual([[Math.ceil(o.w * 1.5), Math.ceil(o.h * 1.5)]]);
  });
  it('no more than a few are kept at a time (an organ at three pixels to the unit is two million pixels)', async () => {
    await arrive();
    expect(ORGAN_PEN.kept).toBeLessThanOrEqual(3);
    const ids = LEVELS.map((L) => L.id).slice(0, ORGAN_PEN.kept + 1);
    for (const id of ids) drawOrganPicture(canvas().getContext(), id, 0, 0, 1);
    let inked = watch(); drawOrganPicture(canvas().getContext(), ids[ids.length - 1], 0, 0, 1); expect(inked(), 'the newest is still there').toEqual([]);
    inked = watch(); drawOrganPicture(canvas().getContext(), ids[0], 0, 0, 1); expect(inked(), 'the oldest was let go, and is made again').toHaveLength(1);
  });
  it('none is laid down as it was painted any more', () => {
    const src = readFileSync('src/pictures.ts', 'utf8'), organ = src.slice(src.indexOf('export function drawOrganPicture'), src.indexOf('/** The picture itself'));
    expect(organ).not.toContain('drawImage(im,'); expect(organ).toContain('brushedOrgan(');
    expect(readFileSync('src/draw.ts', 'utf8')).toMatch(/drawOrganPicture\(x, L\.id, c\.x, c\.y, px\)/);
  });
});
