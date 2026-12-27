// What a frame may cost on a slow phone: nothing is kept without end, a place for a label or a note is found without
// holding every place against everything on the map, what does not show is not drawn, and a wave does not start with the
// whole map being painted again. The places found are the same as when all of them were tried in full.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { CONFIG, LEVELS, type PathogenType } from '../src/config';
import * as M from '../src/level';
import { newGame, type State } from '../src/sim';
import { W, H } from '../src/level';
import { display, draw, tooSoon, vp, type View } from '../src/draw';
import { clearSpot, courses, entrances, playCircles, type Circle, type Spot } from '../src/callout';
import { drawNodeIcon } from '../src/nodeArt';
import { bossMark } from '../src/bosses';
import { beadRing, labelScale, labelSpot, NODE_ROOM, type Box } from '../src/stage';
import { drawEcg } from '../src/ecg';
import { covers, fitFrame, frameToScreen, frameVisible, roundOut, stripRoom, Viewport, type Rect } from '../src/viewport';
import { PHONES } from './phones';
import { samplesDue } from '../src/titleScene';
import { mk } from './players';
import { fakePage, canvas } from './fakePage';

type Vec = { x: number; y: number };
const main = readFileSync('src/main.ts', 'utf8');
/** What two ways of finding the same thing take, one after the other on the same machine, a pair at a time. */
const race = () => { const t = { plain: 0, quick: 0 }; return { t, run: <T>(who: 'plain' | 'quick', f: () => T): T => { const a = performance.now(), x = f(); t[who] += performance.now() - a; return x; } }; };

describe('What is kept while a wave is fought', () => {
  fakePage();
  it('is the same few outlines along the vessels, however the glow on their walls swells and fades', () => {
    let made = 0;
    Object.assign(globalThis, { Path2D: class { constructor() { made++; } moveTo() {} lineTo() {} arc() {} ellipse() {} rect() {} closePath() {} addPath() {} quadraticCurveTo() {} bezierCurveTo() {} } });
    const level = LEVELS.findIndex((l) => l.id === 'liver'), s: State = newGame(level); s.phase = 'combat'; s.spawns = []; s.pathogens = []; s.time = 10;
    const c = canvas(844, 340), view = { hoverVessel: null, hoverSite: null, selectedSite: null, popMode: 'main', coachAt: null, touch: true } as View, crowd = (n: number) => { s.pathogens = []; for (const v of M.ENTRY_IDS.slice(0, 3)) for (let i = 0; i < n; i++) mk(s, 'ecoli' as PathogenType, M.routesOf(v)[0], 200 + i * 30); };
    // (a crowd comes, thins out and comes again: a minute of it at 30 frames a second)
    let first = 0; for (let f = 0; f < 1800; f++) { if (f % 150 === 0) crowd([9, 1, 6, 0][(f / 150) % 4]); draw(c.getContext(), s, view, 1 + f / 30); if (f === 599) first = made; }
    expect(made - first, 'outlines made in the last 40 seconds').toBeLessThan(30);
  });
});

/** Every place tried in full, as the game did it until 2026-12-25: what the quicker ways must agree with. */
function labelPlainly(a: Vec, w: number, h: number, area: Box, keep: readonly (Vec & { r: number })[], taken: readonly Box[], lines: readonly Vec[]): Box {
  let best: Box = { x: a.x - w / 2, y: a.y - h, w, h }, least = Infinity;
  for (const gap of [18, 40, 66, 96, 130, 170, 220, 280, 350, 430]) for (let i = 0; i < 24; i++) {
    const t = -Math.PI / 2 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * (Math.PI / 12), ux = Math.cos(t), uy = Math.sin(t);
    const reach = Math.min(Math.abs(ux) > 1e-6 ? w / 2 / Math.abs(ux) : Infinity, Math.abs(uy) > 1e-6 ? h / 2 / Math.abs(uy) : Infinity) + gap;
    const x = Math.max(area.x, Math.min(area.x + area.w - w, a.x + ux * reach - w / 2)), y = Math.max(area.y, Math.min(area.y + area.h - h, a.y + uy * reach - h / 2));
    const off = (q: Vec) => Math.hypot(Math.max(x - q.x, 0, q.x - x - w), Math.max(y - q.y, 0, q.y - y - h));
    let cost = Math.hypot(x + w / 2 - a.x, y + h / 2 - a.y) * 0.5 + (1 + uy) * 8;
    if (off(a) < 12) cost += 900;
    for (const q of keep) { const d = off(q); if (d < q.r) cost += 300 + (q.r - d) * 6; }
    for (const b of taken) if (x < b.x + b.w + 6 && b.x < x + w + 6 && y < b.y + b.h + 6 && b.y < y + h + 6) cost += 1500;
    for (const q of lines) if (off(q) < 16) cost += 40;
    if (cost < least) { least = cost; best = { x, y, w, h }; }
  }
  return best;
}
function clearPlainly(forms: readonly { w: number; h: number }[], a: Rect, hard: readonly Circle[], soft: readonly Circle[], was?: Spot | null, must = false): (Spot & { form: number }) | null {
  const x0 = a.x + 6, y0 = a.y + 6, steps = (lo: number, hi: number) => { const out: number[] = []; for (let x = lo; x < hi; x += 9) out.push(Math.round(x)); out.push(Math.round(hi)); return out; };
  const covered = (s: Spot, w: number, h: number, c: Circle) => { const ry = c.ry ?? c.r, dx = Math.min(s.left + w, c.x + c.r) - Math.max(s.left, c.x - c.r), dy = Math.min(s.top + h, c.y + ry) - Math.max(s.top, c.y - ry); return dx > 0 && dy > 0 ? dx * dy * (c.weight ?? 1) : 0; };
  const sum = (s: Spot, w: number, h: number, cs: readonly Circle[], from = 0, times = 1) => cs.reduce((n, c) => n + times * covered(s, w, h, c), from);
  const fits = forms.map(({ w, h }, form) => ({ form, w, h, x1: a.x + a.w - w - 6, y1: a.y + a.h - h - 6 })).filter((f) => f.x1 >= x0 && f.y1 >= y0), edge = (s: Spot, x1: number, y1: number) => 2 * (Math.min(s.left - x0, x1 - s.left) + Math.min(s.top - y0, y1 - s.top));
  for (const { form, w, h, x1, y1 } of fits) {
    let best: Spot | null = null, bestScore = Infinity;
    for (const top of steps(y0, y1)) for (const left of steps(x0, x1)) { const s = { left, top }; if (hard.some((c) => covered(s, w, h, c) > 0)) continue; const k = sum(s, w, h, soft, edge(s, x1, y1)); if (k < bestScore) { best = s; bestScore = k; } }
    if (!best) continue;
    if (was && was.left >= x0 && was.left <= x1 && was.top >= y0 && was.top <= y1 && !hard.some((c) => covered(was, w, h, c) > 0) && sum(was, w, h, soft) * 0.75 <= sum(best, w, h, soft) + 0.015 * w * h) best = { left: was.left, top: was.top };
    return { ...best, form };
  }
  let least: (Spot & { form: number }) | null = null, leastHid = Infinity;
  if (must) for (const { form, w, h, x1, y1 } of fits) for (const top of steps(y0, y1)) for (const left of steps(x0, x1)) { const s = { left, top }, k = sum(s, w, h, soft, sum(s, w, h, hard, edge(s, x1, y1), 8)); if (k < leastHid) { least = { ...s, form }; leastHid = k; } }
  return least;
}

describe('A place for a label on the map', () => {
  const area: Box = { x: 14, y: 14, w: W - 28, h: H - 28 };
  it('is the one it always was, found without holding every place against all of the vessels', () => {
    let n = 0; const { t, run } = race();
    LEVELS.forEach((_, i) => {
      M.loadLevel(i);
      const lines = M.VESSEL_IDS.flatMap((v) => Array.from({ length: Math.floor(M.VESSELS[v].length / 24) }, (_, k) => M.pointAt(M.VESSELS[v], k * 24)));
      // (round every site while the player builds; round some nodes in a wave; for the words of a run of kills too)
      for (const share of [1, 3]) for (const [w, h] of [[52, 52], [158, 46], [330, 70]]) for (const k of [1, labelScale(0.306)]) {
        const keep = M.SITES.filter((_, j) => j % share === 0).map((x) => ({ x: x.x, y: x.y, r: NODE_ROOM })), set: Box[] = [];
        for (const v of M.ENTRY_IDS) for (const d of [90, M.VESSELS[M.routesOf(v)[0]].length * 0.6]) {
          const a = M.pointAt(M.VESSELS[M.routesOf(v)[0]], d), b = run('quick', () => labelSpot(a, w * k, h * k, area, keep, set, lines));
          expect(b, `${M.LEVEL.id} ${v} ${w} ${k}`).toEqual(run('plain', () => labelPlainly(a, w * k, h * k, area, keep, set, lines)));
          n++; if (set.length < 5) set.push(b);
        }
      }
    });
    M.loadLevel(0);
    expect(n).toBeGreaterThan(500); expect(t.quick, `milliseconds for all of them, every place in full taking ${Math.round(t.plain)}`).toBeLessThan(t.plain / 4);
  });
});

describe('A clear place for a note on a phone', () => {
  it('is the one it always was, found without holding every place against all of the map', () => {
    let looks = 0, things = 0, found = 0, none = 0;
    /** The same things, telling how often they were looked at. */
    const counted = (list: readonly Circle[]) => { let n = 0; return { list: list.map((c) => ({ ...c, get x() { n++; return c.x; } })), looks: () => n }; };
    for (const P of PHONES.filter((_, i) => i % 3 === 0)) LEVELS.forEach((_, i) => {
      M.loadLevel(i);
      const f = fitFrame(W, H, P.w, P.h, { top: 4, bottom: 4, left: P.left, right: P.right }), a = { x: P.left, y: 4, w: P.w - P.left - P.right, h: P.h - 8 }, L = LEVELS[i];
      const ring = beadRing(L as never, 1), play = playCircles(f, ring), hard = [...M.SITES.map((x) => ({ ...frameToScreen(f, x.x, x.y), r: i % 2 ? 19 : 12 })), ...entrances(f, a)];
      let was: Spot | null = null;
      for (const forms of [[{ w: 240, h: 62 }, { w: 150, h: 30 }], [{ w: 330, h: 96 }, { w: 260, h: 44 }, { w: 90, h: 24 }], [{ w: 420, h: 180 }]]) for (const must of [false, true]) {
        const S = counted(play), at = clearSpot(forms, a, hard, S.list, was, must);
        expect(at, `${P.name} ${L.id} ${forms.length} ${must}`).toEqual(clearPlainly(forms, a, hard, play, was, must));
        looks += S.looks(); things += play.length * forms.length; if (at) { found++; was = at; } else none++;
      }
      const c = clearSpot([{ w: 260, h: 40 }], a, courses(f), []); expect(c).toEqual(clearPlainly([{ w: 260, h: 40 }], a, courses(f), []));
    });
    M.loadLevel(0);
    expect(found).toBeGreaterThan(100); expect(none, 'and none where there is none').toBeGreaterThan(0);
    expect(looks / things, 'looks at each thing on the map, for each form (every place against everything: a thousand)').toBeLessThan(8);
  }, 60_000);
});

describe('What stands on the map in every frame', () => {
  fakePage();
  /** How many fills and strokes `paint` takes, once what is kept has been made (`inks`: gets the ink of every stroke). */
  const pens = (paint: (ctx: CanvasRenderingContext2D) => void, inks: string[] = []) => { let n = 0, ink = ''; const c = canvas(844, 340), ctx = new Proxy(c.getContext(), { get: (o, k) => { const v = o[k as 'fill']; return k === 'fill' ? () => { n++; } : k === 'stroke' ? () => { n++; inks.push(ink); } : typeof v === 'function' ? (v as () => void).bind(o) : v; }, set: (o, k, v) => { if (k === 'strokeStyle') ink = String(v); (o as unknown as Record<string, unknown>)[k as string] = v; return true; } }); for (let i = 0; i < 3; i++) { n = inks.length = 0; paint(ctx); } return n; };
  const scene = (nodes: boolean): State => { const s: State = newGame(LEVELS.findIndex((l) => l.id === 'liver')); s.phase = 'combat'; s.spawns = []; s.pathogens = []; s.time = 10; s.nodes = nodes ? M.SITES.slice(0, 20).map((x, i) => ({ id: 1000 + i, site: x.id, vessel: x.vessel, type: 'iga', level: 3, cd: 1, flash: 0, targets: [], wavesFought: 3 })) as unknown as State['nodes'] : []; return s; };
  const view = { hoverVessel: null, hoverSite: null, selectedSite: null, popMode: 'main', coachAt: null, touch: true } as View;
  it('the stars of a node are one shape, and so are the threads of a web', () => {
    // (sixty strokes of the pen for each web, and two for every star)
    let t = 1; const bare = scene(false), full = scene(true), empty = pens((ctx) => draw(ctx, bare, view, t += 1 / 60)), nodes = pens((ctx) => draw(ctx, full, view, t += 1 / 60));
    expect((nodes - empty) / 20, 'for one node at its third form').toBeLessThan(24);
  });
  it('no mark stands where no node does (the build sites are gone), and the tethers of the nodes are one shape', () => {
    let t = 1; const s = scene(false); s.nodes = scene(true).nodes.slice(0, 6); expect(M.SITES.length, 'the liver has many sites').toBeGreaterThan(15);
    const inks: string[] = []; pens((ctx) => draw(ctx, s, view, t += 1 / 60), inks);
    const by = (ink: string) => inks.filter((x) => x === ink).length;
    expect({ freeTethers: by('rgba(42,30,24,0.22)'), nodeTethers: by('rgba(42,30,24,0.55)'), freeSites: by('rgba(42,30,24,0.18)') }).toEqual({ freeTethers: 0, nodeTethers: 1, freeSites: 0 });
  });
  it('the wall round a bacterium is one shape, however many of its bricks stand', () => {
    const type = (Object.keys(CONFIG.pathogens) as PathogenType[]).find((k) => CONFIG.pathogens[k].walled && !CONFIG.pathogens[k].boss)!, foe = (hits: number) => { const s = scene(false); s.pathogens = [{ id: 7, type, vessel: M.VESSEL_IDS[0], s: 300, hp: 10, maxHp: 10, speed: 0, hit: 0, slowT: 0, wallHits: hits }] as unknown as State['pathogens']; return s; };
    let t = 1; const of = (hits: number) => { const s = foe(hits); return pens((ctx) => draw(ctx, s, view, t += 1 / 60)); }, hits = CONFIG.pathogens[type].walled!.hits;
    expect(of(0) - of(hits), `strokes of the pen for the whole wall of a ${type}`).toBeGreaterThan(0); expect(of(0) - of(hits)).toBeLessThan(5);
  });
  it('the beads of health are one shape for those there and one for those lost', () => {
    // (above what brings the organ's own signs of harm: fourteen beads left of twenty-four, and twenty-two)
    const of = (hp: number) => { let t = 1; const s = scene(false); s.heartHp = hp; return pens((ctx) => draw(ctx, s, view, t += 1 / 60)); };
    expect(Math.abs(of(22) - of(14)), 'strokes of the pen between eight beads more and eight fewer').toBeLessThan(3);
  });
});

describe('A mark that never changes', () => {
  fakePage();
  // (the coil under a slowed pathogen, the stars over a node, the thorns round a boss: two thousand points a frame between them)
  /** How many points `paint` traces, on the canvas or on an outline, once what is kept has been made. */
  const points = (paint: (ctx: CanvasRenderingContext2D) => void) => { let n = 0; Object.assign(globalThis, { Path2D: function () { return new Proxy({}, { get: (_, k) => () => { if (k === 'lineTo' || k === 'moveTo') n++; } }); } }); const c = canvas(844, 340), ctx = new Proxy(c.getContext(), { get: (o, k) => { const v = o[k as 'fill']; return k === 'lineTo' || k === 'moveTo' ? () => { n++; } : typeof v === 'function' ? (v as () => void).bind(o) : v; } }); for (let i = 0; i < 3; i++) { n = 0; paint(ctx); } return n; };
  it('is traced once and kept: the stars over a node', () => {
    for (const lv of [1, 2, 3] as const) expect(points((ctx) => drawNodeIcon(ctx, 'igm', 0, 0, 1, 0, lv, 'classic', true)), `${lv} stars`).toBe(points((ctx) => drawNodeIcon(ctx, 'igm', 0, 0, 1, 0, lv, 'classic', false)));
  });
  it('is traced once and kept: the thorns round a boss, until it winds up', () => {
    let t = 1; expect(points((ctx) => bossMark(ctx, 0, 0, t += 1 / 60))).toBe(0); expect(points((ctx) => bossMark(ctx, 0, 0, t += 1 / 60, 0.5)), 'bristling').toBeGreaterThan(0);
  });
  it('is traced once and kept: the coil under a slowed pathogen', () => {
    const view = { hoverVessel: null, hoverSite: null, selectedSite: null, popMode: 'main', coachAt: null, touch: true } as View;
    const of = (slowT: number) => { const s: State = newGame(LEVELS.findIndex((l) => l.id === 'liver')); s.phase = 'combat'; s.spawns = []; s.time = 10; s.pathogens = [{ id: 7, type: 'ecoli', vessel: M.VESSEL_IDS[0], s: 300, hp: 10, maxHp: 10, speed: 0, hit: 0, slowT }] as unknown as State['pathogens']; let t = 1; return points((ctx) => draw(ctx, s, view, t += 1 / 60)); };
    expect(of(2) - of(0), 'points for the coil').toBeLessThan(10);
  });
});

describe('The living tissue', () => {
  fakePage();
  it('is drawn a vessel at a time, not a blood cell at a time', () => {
    // (it was two fifths of all that was drawn: three strokes of the pen for each of a hundred and more small cells)
    const level = LEVELS.findIndex((l) => l.id === 'liver'), s: State = newGame(level); s.phase = 'combat'; s.spawns = []; s.pathogens = []; s.time = 10; s.nodes = [];
    const c = canvas(844, 340), view = { hoverVessel: null, hoverSite: null, selectedSite: null, popMode: 'main', coachAt: null, touch: true } as View;
    const pen = (ambient: boolean) => { let n = 0; display.ambient = ambient; const ctx = new Proxy(c.getContext(), { get: (o, k) => { const v = o[k as 'fill']; return k === 'fill' || k === 'stroke' ? () => { n++; } : typeof v === 'function' ? (v as () => void).bind(o) : v; }, set: (o, k, v) => { (o as unknown as Record<string, unknown>)[k as string] = v; return true; } }); for (let f = 0; f < 8; f++) { n = 0; draw(ctx, s, view, 1 + f / 60); } display.ambient = true; return n; };
    const alive = pen(true) - pen(false);
    expect(alive, 'it is drawn').toBeGreaterThan(M.VESSEL_IDS.length * 3);
    expect(alive, `strokes of the pen for ${M.VESSEL_IDS.length} vessels and the cells between them`).toBeLessThan(M.VESSEL_IDS.length * 8 + 12);
  });
  it('and every cell of it is there: as many round shapes as before', () => {
    const level = LEVELS.findIndex((l) => l.id === 'liver'), s: State = newGame(level); s.phase = 'combat'; s.spawns = []; s.pathogens = []; s.time = 10; s.nodes = [];
    const c = canvas(844, 340), view = { hoverVessel: null, hoverSite: null, selectedSite: null, popMode: 'main', coachAt: null, touch: true } as View;
    const round = (ambient: boolean) => { let n = 0; display.ambient = ambient; const ctx = new Proxy(c.getContext(), { get: (o, k) => { const v = o[k as 'fill']; return k === 'ellipse' ? () => { n++; } : typeof v === 'function' ? (v as () => void).bind(o) : v; }, set: (o, k, v) => { (o as unknown as Record<string, unknown>)[k as string] = v; return true; } }); for (let f = 0; f < 2; f++) { n = 0; draw(ctx, s, view, 1 + f / 60); } display.ambient = true; return n; };
    // (15 red cells with their middles and 7 platelets to a vessel, and what drifts between the vessels)
    expect(round(true) - round(false)).toBeGreaterThanOrEqual(M.VESSEL_IDS.length * 37);
  });
});

describe('What does not show', () => {
  fakePage();
  it('is not drawn: the ECG in the top bar, where a phone has no room for it', () => {
    const s = newGame(0), calls: string[] = [], cv = { width: 300, height: 150, getContext: () => new Proxy({}, { get: (_, k) => () => { calls.push(String(k)); }, set: () => true }) } as unknown as HTMLCanvasElement;
    drawEcg(cv, s, 20, 0, { w: 0, h: 0 }); expect(calls.length, 'drawn, though it does not show').toBe(0); expect(cv.width).toBe(300);
    drawEcg(cv, s, 20, 0, { w: 116, h: 26 }); expect(calls).toContain('stroke'); expect(cv.width).toBe(Math.round(116 * Math.min(2, globalThis.devicePixelRatio || 1)));
    // (its size is told by the browser when it changes: asking for it lays the page out, in every frame)
    expect(main).toMatch(/new ResizeObserver\(\(\[e\]\) => \{ ecgSize\.w = e\.contentRect\.width; ecgSize\.h = e\.contentRect\.height; \}\)\.observe\(\$\('ecg'\)\)/);
    expect(readFileSync('src/ecg.ts', 'utf8')).not.toMatch(/clientWidth|clientHeight/);
  });
});

describe('A step down in quality in the middle of a fight', () => {
  fakePage();
  const view = { hoverVessel: null, hoverSite: null, selectedSite: null, popMode: 'main', coachAt: null, touch: true } as View;
  it('paints no new picture of the map until the wave is over, and leaves the drifting cells where they are', () => {
    // (the picture of the map is the largest canvas: count how often one is given its size)
    let painted = 0; Object.assign(globalThis, { document: { createElement: () => { const c = canvas(); let w = c.width; Object.defineProperty(c, 'width', { get: () => w, set: (x: number) => { w = x; if (x > 1000) painted++; } }); return c; } } });
    const s: State = newGame(LEVELS.findIndex((l) => l.id === 'liver')); s.spawns = []; s.time = 10; let t = 50, cells: string[] = [];
    const frame = (dpr: number) => { const c = canvas(844 * dpr, 340 * dpr); c.clientWidth = 844; c.clientHeight = 340; let at: string[] = [], alpha = 1; const ctx = new Proxy(c.getContext(), { get: (o, k) => { const v = o[k as 'fill']; return k === 'beginPath' ? () => { at = []; } : k === 'ellipse' ? (x: number, y: number) => { at.push(`${Math.round(x / 8)},${Math.round(y / 8)}`); } : k === 'fill' ? () => { if (alpha === 0.24 && at.length) cells = cells.length ? cells : at; } : typeof v === 'function' ? (v as () => void).bind(o) : v; }, set: (o, k, v) => { if (k === 'globalAlpha') alpha = Number(v); (o as unknown as Record<string, unknown>)[k as string] = v; return true; } }); cells = []; draw(ctx, s, view, t += 1 / 60); };
    const was = display.quality; vp.layout(844, 340, { top: 4, bottom: 4, left: 8, right: 146 }, true); try {
      display.quality = 'high'; s.phase = 'prep'; frame(2); frame(2); expect(painted, 'the map, while building').toBeGreaterThan(0);
      s.phase = 'combat'; frame(2); const before = painted, there = cells; expect(there.length, 'cells drift').toBeGreaterThan(4);
      display.quality = 'medium'; for (let i = 0; i < 40; i++) frame(1.5); expect(painted - before, 'pictures of the map painted in the fight').toBe(0);
      expect(cells.length, 'fewer cells').toBeLessThan(there.length); expect(cells.filter((x) => there.includes(x)).length / cells.length, 'cells still where they were').toBeGreaterThan(0.6);
      s.phase = 'prep'; for (let i = 0; i < 40; i++) frame(1.5); expect(painted - before, 'and once when the wave is over').toBe(1);
      s.phase = 'combat'; display.quality = 'high'; for (let i = 0; i < 40; i++) frame(2); expect(painted - before, 'chosen sharper by hand: at once').toBe(2);
    } finally { display.quality = was; }
  });
});

describe('The start of a wave', () => {
  it('needs no new picture of the map, not when a boss\'s bar takes its room at the top either', () => {
    // (the picture is painted while the player builds, for the view of the wave too: draw.ts, restingMap)
    const kept = (v: Viewport) => { const r = v.reach(); return { ext: roundOut({ x: r.x - 80, y: r.y - 80, w: r.w + 160, h: r.h + 160 }, 80), res: v.sharpest * 1.04 }; };
    for (const [w, h, left, right] of [...PHONES.map((p) => [p.w, p.h, p.left, p.right]), [1440, 900, 8, 290], [1024, 768, 8, 290]]) {
      const v = new Viewport(W, H), build = { top: 4, bottom: 4, left, right }, boss = { ...build, top: 4 + stripRoom(38) };
      v.layout(w, h, build, true); v.foresee(boss);
      const picture = kept(v); v.layout(w, h, boss); while (v.step(1 / 60)); // (the wave has begun, and the view has come to rest)
      const r = v.reach(); expect(covers(picture.ext, { x: r.x - 40, y: r.y - 40, w: r.w + 80, h: r.h + 80 }), `${w}x${h}`).toBe(true);
      expect(picture.res >= v.sharpest * 0.94 && picture.res <= v.sharpest * 1.3, `${w}x${h}: as sharp`).toBe(true);
      expect(covers(picture.ext, frameVisible(fitFrame(W, H, w, h, boss), w, h))).toBe(true);
    }
    // so the view foreseen leaves the boss's bar its room, on a phone and in a full window
    const insets = main.slice(main.indexOf('function viewInsets'), main.indexOf('let bossWave'));
    expect(insets.match(/bossRoom\(wave\)/g)).toHaveLength(2); expect(insets).not.toMatch(/bossRoom\(\)/);
    const room = main.slice(main.indexOf('function bossRoom'), main.indexOf('let railW')); expect(room).toMatch(/^function bossRoom\(wave: boolean\)[^\n]*\n\s*if \(wave\) return stripRoom\(bossStripH \|\| 38\);/);
  });
});

describe('A screen that shows more than 60 pictures a second', () => {
  it('draws the title\'s heartbeat at its own pace: it took a sample a picture, so it ran twice as fast on a phone of 120', () => {
    for (const hz of [30, 60, 90, 120, 144]) {
      const over = { owed: 0 }; let all = 0, most = 0;
      for (let i = 0; i < hz * 3; i++) { const n = samplesDue(over, 1 / hz); all += n; most = Math.max(most, n); }
      expect(Math.abs(all - 180), `${hz} pictures a second: ${all} samples in three seconds`).toBeLessThanOrEqual(1);
      expect(most, `${hz}: at once`).toBe(hz < 60 ? 2 : 1);
    }
  });
  it('gets every other picture on a phone of 120, so 60 and evenly: twice the work only made it hot, and the picture jerk where it could not keep up', () => {
    const drawn = (hz: number, touch: boolean) => { let last = 0; const gaps: number[] = []; for (let i = 1; i <= hz * 2; i++) { const now = i * 1000 / hz + (i % 3 - 1) * 0.3; if (tooSoon(now - last, touch)) continue; gaps.push(now - last); last = now; } return { n: gaps.length / 2, gaps }; };
    for (const [hz, n] of [[60, 60], [90, 90], [120, 60], [144, 72]]) {
      const phone = drawn(hz, true); expect(phone.n, `${hz} on a phone`).toBe(n); expect(Math.max(...phone.gaps) - Math.min(...phone.gaps), `${hz}: evenly`).toBeLessThan(1.3);
      expect(drawn(hz, false).n, `${hz} on a computer`).toBe(hz);
    }
    // both the game's loop and the title's ask it before anything else
    expect(readFileSync('src/main.ts', 'utf8')).toMatch(/\nfunction frame\(now: number\) \{\n  if \(tooSoon\(now - last\)\) \{ requestAnimationFrame\(frame\); return; \}/);
    expect(readFileSync('src/titleScene.ts', 'utf8')).toMatch(/if \(last && !motion\.reduced && \(tooSoon\(now - last\) \|\| /);
  });
  it('and at 60 it stays one a picture, though no two pictures are quite as far apart', () => {
    const over = { owed: 0 }; for (let i = 0; i < 600; i++) expect(samplesDue(over, (16.667 + (i % 3 - 1) * 0.4) / 1000)).toBe(1);
  });
});
