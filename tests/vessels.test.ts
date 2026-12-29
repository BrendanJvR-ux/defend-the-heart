// The look of the vessels (asked by the owner on 2026-12-29: "improve the look of the vessels"). Until then a vessel's
// wall was hatched with one small tile of slanting lines, the same way up whichever way the vessel ran, its outline
// was a line of one weight, its shades were the same reds under every colouring, and its lumen two flat bands and a
// hard white stripe: it read as a pale pipe laid on the plate. Now the wall is drawn fibre by fibre across the vessel,
// the outline is a pen line of two weights, the lumen is shaded round, and every shade is made from the colouring that
// is worn. The picture only: a vessel is exactly as wide as it was, and runs where it ran.
import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { BODY, SHADE, QUIET, wallFibres, vesselTones, paintVesselBody, paintVesselGround, paintJunction, paintQuietVessel, tissueVeil, type Fibre } from '../src/vesselArt';
import { PAPER } from '../src/ink';
import { VESSEL_LOOKS } from '../src/looks';
import { CONFIG, LEVELS } from '../src/config';
import { VESSELS, VESSEL_IDS, ENTRY_IDS, loadLevel, pointAt, forkAt, routesOf } from '../src/level';
import { VESSEL_DRAW } from '../src/draw';
import { tissuePalette } from '../src/tissueWorld';
import { fakePage } from './fakePage';

const w = CONFIG.vesselRestWidth * VESSEL_DRAW;
/** Every vessel of the heart, the liver and the knee (four straight runs; forks; the long winding ones). */
const everyVessel = (f: (level: string, v: string) => void) => { for (const i of [0, 2, 9]) { loadLevel(i); for (const v of VESSEL_IDS) f(LEVELS[i].id, v); } loadLevel(0); };
/** A canvas that paints nothing and notes every stroke and fill: its colour, its width, how strong, how far the pen had
 *  been shifted, and the outline it was given. */
interface Laid { op: 'stroke' | 'fill'; style: string; width: number; alpha: number; dash: number[]; dx: number; dy: number; path: unknown; traced: number }
function pen() {
  const log: Laid[] = [], st = { strokeStyle: '', fillStyle: '', lineWidth: 1, globalAlpha: 1, lineCap: 'butt', lineJoin: 'miter', dash: [] as number[], dx: 0, dy: 0 }, kept: (typeof st)[] = [];
  let traced = 0;
  const ctx = new Proxy({} as Record<string, unknown>, {
    get: (_o, k: string) => {
      if (k === 'save') return () => { kept.push({ ...st, dash: [...st.dash] }); };
      if (k === 'restore') return () => { const was = kept.pop(); if (was) Object.assign(st, was); };
      if (k === 'translate') return (x: number, y: number) => { st.dx += x; st.dy += y; };
      if (k === 'setLineDash') return (d: number[]) => { st.dash = d; };
      if (k === 'beginPath') return () => { traced++; };
      if (k === 'stroke' || k === 'fill') return (path?: unknown) => { log.push({ op: k, style: String(k === 'stroke' ? st.strokeStyle : st.fillStyle), width: st.lineWidth, alpha: st.globalAlpha, dash: st.dash, dx: st.dx, dy: st.dy, path, traced }); };
      if (k === 'createPattern') return () => { throw new Error('a tile of hatching was asked for'); };
      if (k in st) return st[k as keyof typeof st];
      return () => undefined;
    },
    set: (_o, k: string, v) => { if (k in st) (st as Record<string, unknown>)[k] = v; return true; },
  }) as unknown as CanvasRenderingContext2D;
  return { ctx, log };
}
const rgb = (c: string): number[] => (c.startsWith('#') ? [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)) : c.replace(/^rgba?\(|\)$/g, '').split(',').slice(0, 3).map(Number));
const run = (ctx: CanvasRenderingContext2D) => { ctx.beginPath(); };

describe('A vessel\'s wall is drawn with the pen, fibre by fibre', () => {
  it('its fibres lie across the wall, whichever way the vessel runs there (the old hatching ran one way over every vessel)', () => {
    everyVessel((level, v) => {
      const ves = VESSELS[v], f = wallFibres(ves, w), all = [...f.lit, ...f.shade];
      expect(all.length, `${level} ${v}: enough of them to read as a wall`).toBeGreaterThan(ves.length / 4);
      for (const x of all) {
        const q = pointAt(ves, x.d), inner = Math.hypot(x.x1 - q.x, x.y1 - q.y), outer = Math.hypot(x.x2 - q.x, x.y2 - q.y);
        expect(inner, `${level} ${v} at ${x.d}: begins in the wall`).toBeGreaterThanOrEqual(w / 2 + BODY.edge / 2);
        expect(outer, `${level} ${v} at ${x.d}: ends inside the outline`).toBeLessThanOrEqual(w / 2 + BODY.wall / 2);
        expect(outer - inner, 'and is long enough to see').toBeGreaterThan(2);
        // (across: within half a right angle of the line straight out from the vessel's middle)
        const nx = (x.x1 - q.x) / inner, ny = (x.y1 - q.y) / inner, len = Math.hypot(x.x2 - x.x1, x.y2 - x.y1);
        expect(((x.x2 - x.x1) * nx + (x.y2 - x.y1) * ny) / len, `${level} ${v} at ${x.d}: across the wall`).toBeGreaterThan(Math.SQRT1_2);
        expect(Math.abs((x.x1 - q.x) * Math.cos(q.angle) + (x.y1 - q.y) * Math.sin(q.angle)), 'its foot stands where it is said to').toBeLessThan(0.01);
      }
    });
  });
  it('both walls have them, and those on the side away from the light are a set of their own, to be drawn darker', () => {
    everyVessel((level, v) => {
      const ves = VESSELS[v], f = wallFibres(ves, w);
      const side = (x: Fibre) => { const q = pointAt(ves, x.d); return (x.x1 - q.x) * SHADE.x + (x.y1 - q.y) * SHADE.y; };
      for (const x of f.shade) expect(side(x), `${level} ${v}: a fibre of the dark set is on the far side`).toBeGreaterThan(0);
      for (const x of f.lit) expect(side(x), `${level} ${v}: a fibre of the light set is on the near side`).toBeLessThanOrEqual(0);
      expect(f.lit.length + f.shade.length).toBeGreaterThan(0);
      const left = [...f.lit, ...f.shade].filter((x) => { const q = pointAt(ves, x.d); return (x.x1 - q.x) * -Math.sin(q.angle) + (x.y1 - q.y) * Math.cos(q.angle) > 0; }).length;
      expect(left / (f.lit.length + f.shade.length), `${level} ${v}: as many on one wall as on the other`).toBeGreaterThan(0.4);
      expect(left / (f.lit.length + f.shade.length)).toBeLessThan(0.6);
    });
  });
  it('they are the same every time, and none comes from chance (nothing here may take a number from the game\'s own run of them, either)', () => {
    const chance = vi.spyOn(Math, 'random');
    try {
      loadLevel(2);
      for (const v of VESSEL_IDS) expect(wallFibres(VESSELS[v], w)).toEqual(wallFibres(VESSELS[v], w));
      expect(chance).not.toHaveBeenCalled();
    } finally { chance.mockRestore(); loadLevel(0); }
    expect(readFileSync('src/vesselArt.ts', 'utf8')).not.toMatch(/Math\.random|\brng\b|from '\.\/sim'/);
  });
  it('two routes that share a stem draw the very same fibres along it: the stem is not drawn twice over, darker than its branches', () => {
    let forks = 0;
    for (const i of LEVELS.keys()) {
      loadLevel(i);
      for (const e of ENTRY_IDS) {
        const [a, b] = routesOf(e); if (!b || !isFinite(forkAt(a))) continue;
        forks++;
        const upTo = forkAt(a) - 12, of = (v: string) => { const f = wallFibres(VESSELS[v], w); return [...f.lit, ...f.shade].filter((x) => x.d < upTo).sort((p, q) => p.d - q.d || p.x1 - q.x1); };
        const fa = of(a), fb = of(b);
        expect(fa.length, `${LEVELS[i].id} ${e}`).toBe(fb.length); expect(fa.length).toBeGreaterThan(0);
        for (let k = 0; k < fa.length; k++) for (const key of ['x1', 'y1', 'x2', 'y2'] as const) expect(fa[k][key], `${LEVELS[i].id} ${e}, fibre ${k}`).toBeCloseTo(fb[k][key], 2);
      }
    }
    loadLevel(0);
    expect(forks, 'there are forks to check').toBeGreaterThan(3);
  });
});

describe('A vessel\'s body', () => {
  fakePage();
  const body = (look = 'plain', o: { hover?: boolean } = {}) => { loadLevel(0); const p = pen(); paintVesselBody(p.ctx, VESSELS[VESSEL_IDS[0]], w, VESSEL_LOOKS[look], { run: () => run(p.ctx), ...o }); return p.log; };
  it('is exactly as wide as it was: its outline, its wall and its lumen keep their widths', () => {
    expect(BODY).toMatchObject({ outline: 18, wall: 13 });
    const log = body(), [wash, lumen] = VESSEL_LOOKS.plain;
    expect(Math.max(...log.filter((x) => x.op === 'stroke').map((x) => x.width + 2 * Math.hypot(x.dx, x.dy))), 'nothing reaches past the outline, shifted strokes counted').toBeLessThanOrEqual(w + BODY.outline + 0.001);
    expect(log[0], 'the outline comes first, in ink, where the vessel runs').toMatchObject({ op: 'stroke', width: w + BODY.outline, dx: 0, dy: 0, alpha: 1 });
    expect(rgb(log[0].style).reduce((a, b) => a + b), 'ink').toBeLessThan(120);
    expect(log.find((x) => x.style === wash && x.dx === 0 && x.dy === 0), 'the wall\'s wash').toMatchObject({ width: w + BODY.wall, alpha: 1 });
    expect(log.find((x) => x.style === lumen), 'the lumen').toMatchObject({ width: w, dx: 0, dy: 0, alpha: 1 });
  });
  it('its outline is a pen line of two weights: thin toward the light, heavy away from it', () => {
    const log = body(), [wash] = VESSEL_LOOKS.plain, toLight = log.find((x) => x.style === wash && (x.dx !== 0 || x.dy !== 0))!;
    expect(toLight, 'the wash is laid again a little toward the light, over the ink on that side').toBeTruthy();
    expect(toLight.dx * SHADE.x + toLight.dy * SHADE.y).toBeLessThan(0);
    const thin = (BODY.outline - BODY.wall) / 2 - Math.hypot(toLight.dx, toLight.dy);
    expect(thin, 'a line is left on the lit side').toBeGreaterThanOrEqual(0.9); expect(thin, 'under half the weight of the far side\'s').toBeLessThan((BODY.outline - BODY.wall) / 4);
    expect(toLight.width).toBe(w + BODY.wall);
  });
  it('its wall is not hatched with a tile any more, and its fibres are two kept outlines, drawn darker away from the light', () => {
    const log = body(), kept = log.filter((x) => x.path);
    expect(kept.length, 'kept outlines are used').toBeGreaterThanOrEqual(2);
    const [lit, shade] = kept;
    expect(lit.op).toBe('stroke'); expect(shade.op).toBe('stroke'); expect(lit.width).toBeLessThan(1.2);
    const strength = (x: Laid) => x.alpha * Number(/,([\d.]+)\)$/.exec(x.style)?.[1] ?? 1);
    expect(strength(shade)).toBeGreaterThan(strength(lit) * 1.3);
    expect(log.findIndex((x) => x.style === VESSEL_LOOKS.plain[1]), 'the fibres go down before the lumen, which covers any that stray into it').toBeGreaterThan(log.indexOf(shade));
    const draw = readFileSync('src/draw.ts', 'utf8');
    for (const [from, to] of [['function drawVesselBody(', 'function drawVesselMouth('], ['function drawJunction(', '/** The heart at rest']]) expect(draw.slice(draw.indexOf(from), draw.indexOf(to)), `${from}: no tile of hatching`).not.toContain('hatchPattern');
    expect(readFileSync('src/vesselArt.ts', 'utf8')).not.toContain('hatchPattern');
  });
  it('wears whichever colouring is on, and every shade on it is made from that colouring (the old shades were red under a blue vessel)', () => {
    for (const [name, colours] of Object.entries(VESSEL_LOOKS)) {
      const t = vesselTones(colours), top = rgb(colours[0]).indexOf(Math.max(...rgb(colours[0])));
      for (const [what, c] of Object.entries(t)) { const v = rgb(c); expect(v[top], `${name}: ${what} (${c}) keeps the colouring's hue`).toBe(Math.max(...v)); }
      const styles = new Set(body(name).map((x) => x.style)), own = new Set<string>([...colours, ...Object.values(t)]);
      for (const s of styles) {
        if (own.has(s)) continue;
        const v = rgb(s), grey = Math.max(...v) - Math.min(...v) <= 16;
        expect(grey, `${name}: ${s} is neither of the colouring nor ink nor light`).toBe(true);
      }
      for (const c of colours) expect(styles.has(c), `${name}: ${c} is worn`).toBe(true);
    }
  });
  it('is shaded round: deeper toward the lower right, the pale core toward the light, and a broken shine in place of the hard white stripe', () => {
    const log = body(), [, lumen, centre] = VESSEL_LOOKS.plain, at = log.findIndex((x) => x.style === lumen), inside = log.slice(at + 1).filter((x) => x.op === 'stroke' && !x.path && x.width < w);
    expect(inside.filter((x) => x.dx * SHADE.x + x.dy * SHADE.y > 0).length, 'a deeper tone, shifted away from the light').toBeGreaterThanOrEqual(1);
    const core = inside.find((x) => x.style === centre)!; expect(core.dx * SHADE.x + core.dy * SHADE.y).toBeLessThan(0); expect(core.width).toBeLessThan(w * 0.6);
    expect(inside.filter((x) => x.width > core.width && x.width < w && x.dx * SHADE.x + x.dy * SHADE.y <= 0).length, 'a tone between the lumen\'s and its core\'s').toBeGreaterThanOrEqual(1);
    const shine = inside[inside.length - 1]; expect(rgb(shine.style)).toEqual([255, 255, 255]); expect(shine.dash.length, 'broken').toBeGreaterThanOrEqual(2); expect(shine.width).toBeLessThanOrEqual(Math.max(1.5, w * 0.1));
  });
  it('a vessel looked at is drawn on every frame: few strokes, and its fibres, lining and nuclei are traced once and kept', () => {
    let traced = 0; class Counted { constructor() { traced++; } moveTo() {} lineTo() {} ellipse() {} closePath() {} }
    Object.assign(globalThis, { Path2D: Counted });
    loadLevel(9); const ves = VESSELS[VESSEL_IDS[0]], p = pen();
    paintVesselBody(p.ctx, ves, w, VESSEL_LOOKS.plain, { run: () => run(p.ctx), hover: true });
    expect(traced, 'traced the first time').toBeGreaterThan(0);
    expect(p.log.length).toBeLessThanOrEqual(22);
    expect(p.log[0], 'the glow of a vessel looked at lies under it all').toMatchObject({ width: w + 40 });
    const first = traced, q = pen(); paintVesselBody(q.ctx, ves, w, VESSEL_LOOKS.vesselBlue, { run: () => run(q.ctx) });
    expect(traced, 'and never again for that vessel, whatever it wears').toBe(first);
    loadLevel(0);
  });
});

describe('Vessels on the kept picture of the map', () => {
  it('the pale clearing round them and their shadow are each laid for all of them at once: where two share a stem or cross, neither is doubled, and no vessel\'s clearing lies over another vessel', () => {
    const p = pen(); let asked = 0;
    paintVesselGround(p.ctx, () => { asked++; p.ctx.beginPath(); }, w);
    expect(p.log.length).toBeGreaterThanOrEqual(5); expect(asked, 'every stroke is of all the vessels together').toBe(p.log.length);
    const clear = p.log.filter((x) => x.dx === 0 && x.dy === 0), cast = p.log.filter((x) => x.dx > 0 && x.dy > 0);
    expect(clear.length, 'the clearing fades out in steps, not at one edge').toBeGreaterThanOrEqual(3); expect(cast.length).toBeGreaterThanOrEqual(2);
    expect(p.log.indexOf(cast[0]), 'the clearing first, the shadow on it').toBeGreaterThan(p.log.indexOf(clear[clear.length - 1]));
    for (let i = 1; i < clear.length; i++) expect(clear[i].width, 'each step narrower than the last').toBeLessThan(clear[i - 1].width);
    const draw = readFileSync('src/draw.ts', 'utf8'), rest = draw.slice(draw.indexOf('function restingMap('), draw.indexOf('// ── Infected vessels'));
    expect(rest.indexOf('paintVesselGround(')).toBeGreaterThan(0); expect(rest.indexOf('paintVesselGround('), 'before any vessel\'s body').toBeLessThan(rest.indexOf('drawVesselBody('));
  });
  it('a vessel nothing comes up in the coming wave is left as a plate leaves what it is not speaking of, drawn but not coloured in: its lumen goes to the paper\'s colour, its wall and its line stay, and the whole of it stands back a little (it was one flat band over wall and line, and read as a ghost of a pipe)', () => {
    const p = pen(); let traced = 0;
    paintQuietVessel(p.ctx, () => { traced++; }, w);
    expect(traced, 'the vessel is traced once for both').toBe(1); expect(p.log).toHaveLength(2);
    const [body, lumen] = p.log, strength = (s: string) => Number(/,([\d.]+)\)$/.exec(s)![1]);
    expect(body.width, 'over all of it, line and wall').toBe(w + BODY.outline);
    expect(lumen.width, 'inside the lumen\'s own line').toBeLessThan(w); expect(lumen.width).toBeGreaterThan(w - 4);
    expect(strength(body.style), 'the wall and the line are still there to see').toBeLessThanOrEqual(0.25); expect(strength(body.style)).toBe(QUIET.body);
    expect(strength(lumen.style), 'the lumen is plainly emptied').toBeGreaterThanOrEqual(0.5); expect(strength(lumen.style)).toBe(QUIET.lumen);
    // the paper's own colour on every map: in the tissue's colour the vessels of the knee read as blue ones
    for (const x of p.log) expect(rgb(x.style)).toEqual(rgb(PAPER));
    const draw = readFileSync('src/draw.ts', 'utf8'), quiet = draw.slice(draw.indexOf('function drawQuietVessels('), draw.indexOf('function drawRoutes('));
    expect(quiet).toContain('paintQuietVessel('); expect(quiet).not.toContain('240,231,211'); expect(quiet).not.toContain('tissueVeil(');
  });
  it('where a vessel runs off the map it is veiled in the tissue\'s own colour on paper', () => {
    for (const L of LEVELS) {
      const base = tissuePalette(L.id).base.split(',').map(Number), v = rgb(tissueVeil(tissuePalette(L.id).base, 0.5));
      for (const k of [0, 1, 2]) expect(v[k], `${L.id}`).toBe(Math.round(242 * 0.55 + base[k] * 0.45));
      expect(tissueVeil(tissuePalette(L.id).base, 0.5)).toMatch(/,0\.5\)$/);
    }
    const draw = readFileSync('src/draw.ts', 'utf8'), mouth = draw.slice(draw.indexOf('function drawVesselMouth('), draw.indexOf('function drawVesselMouth(') + 900);
    expect(mouth).toContain('tissueVeil(P.base, a)');
  });
});

describe('The colouring every vessel wears until another is chosen', () => {
  it('is a rose that reads as blood on the paper and no longer as a white pipe: its lumen and its core are deeper than they were, and it is still the palest of the reds', () => {
    const lightOf = (v: number[]) => 0.3 * v[0] + 0.59 * v[1] + 0.11 * v[2], [wash, lumen, centre] = VESSEL_LOOKS.plain.map(rgb), crimson = VESSEL_LOOKS.vesselCrimson.map(rgb);
    expect(Math.max(...lumen) - Math.min(...lumen), 'more colour in the lumen (40 before)').toBeGreaterThanOrEqual(48);
    expect(lightOf(lumen), 'the lumen (218 before)').toBeLessThan(214); expect(lightOf(centre), 'its core (234 before)').toBeLessThan(232);
    expect(lightOf(wash)).toBeLessThan(lightOf(lumen)); expect(lightOf(lumen)).toBeLessThan(lightOf(centre));
    [wash, lumen, centre].forEach((c, k) => expect(lightOf(c), 'the crimson colouring stays the deeper one').toBeGreaterThan(lightOf(crimson[k]) + 12));
  });
});

describe('Where a vessel forks', () => {
  it('the knot wears the colouring too (it was rose under every one), with the same line of two weights', () => {
    for (const [name, colours] of Object.entries(VESSEL_LOOKS)) {
      const p = pen(); paintJunction(p.ctx, 100, 100, w, colours);
      const styles = p.log.map((x) => x.style);
      for (const c of colours) expect(styles, `${name}: ${c}`).toContain(c);
      for (const old of ['#e6c2b6', '#efd2c6', '#f2ddd2']) if (!colours.includes(old)) expect(styles, `${name}: the old rose`).not.toContain(old);
      expect(p.log.length).toBeLessThanOrEqual(14);
    }
    const draw = readFileSync('src/draw.ts', 'utf8'), fork = draw.slice(draw.indexOf('function drawJunction('), draw.indexOf('/** The heart at rest'));
    expect(fork).toContain('paintJunction('); expect(fork).toContain('VESSEL_LOOKS');
  });
});
