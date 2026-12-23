// The harder game of 2026-12-23: fewer places to build, every bacterium and virus divides, no free white cell,
// dearer repairs, a wider IgD, and a standard speed that is the old double.
import { describe, it, expect } from 'vitest';
import * as M from '../src/level';
import { CONFIG, LEVELS, type NodeType, type PathogenType } from '../src/config';
import { newGame, startWave, step, advance, STEP, PACE, SPEEDS, dividesOf, repairPrice, unitPrice, sendUnit, cellCount, isVirus, type State } from '../src/sim';
import { quiet, mk } from './players';

const KINDS = Object.keys(CONFIG.pathogens) as PathogenType[];

describe('fewer places to build', () => {
  it('every vessel has at most five sites (seven before): four of the organ\'s own and one on the outer stretch', () => {
    for (let i = 0; i < LEVELS.length; i++) {
      M.loadLevel(i);
      for (const v of M.ENTRY_IDS) {
        const mine = M.SITES.filter((x) => M.entryOf(x.vessel) === v);
        // (a forked vessel has two branches, each with its own; a level may list five of its own)
        const routes = M.routesOf(v).length, own = LEVELS[i].map.siteFractions.length;
        expect(mine.length, `${LEVELS[i].id} ${v}`).toBeLessThanOrEqual((own + 1) * routes);
      }
      expect(M.SITES.some((x) => /-o1$/.test(x.id)), LEVELS[i].id).toBe(false);
    }
    M.loadLevel(0);
    // the heart: 4 vessels × 5 at most (26 sites before); a spot with no room beside its vessel is left out
    expect(M.SITES.length).toBeLessThanOrEqual(20); expect(M.SITES.length).toBeGreaterThanOrEqual(16);
  });
});

describe('every bacterium and virus divides', () => {
  it('each kind but the bosses and an infected white cell has a time to divide and a daughter\'s share of health', () => {
    for (const t of KINDS) {
      const st = CONFIG.pathogens[t], d = dividesOf(t);
      if (st.boss || t === 'infected') expect(d, t).toBeUndefined();
      else { expect(d, t).toBeDefined(); expect(d!.after).toBeGreaterThan(0); expect(d!.hp).toBeGreaterThan(0); expect(d!.hp).toBeLessThan(1); }
    }
    // E. coli is still the fast divider: sooner than any other bacterium
    for (const t of KINDS) if (CONFIG.pathogens[t].taxon && !CONFIG.pathogens[t].boss && t !== 'ecoli') expect(dividesOf(t)!.after, t).toBeGreaterThan(dividesOf('ecoli')!.after);
    // a virus is quick up its vessel, so it divides sooner than a bacterium
    expect(dividesOf('virus')!.after).toBeLessThanOrEqual(dividesOf('saureus')!.after); // (a virus is twice as quick: at the same age it is twice as far in)
    expect(isVirus('virus')).toBe(true);
  });
  it('a staph left alone splits once, sharing its health: mother and daughter have half each, and neither splits again', () => {
    const s = newGame(0); s.nodes = []; startWave(s); quiet(s);
    const far = mk(s, 'saureus', M.VESSEL_IDS[0], 0); far.hp = far.maxHp = 1000; far.divideT = dividesOf('saureus')!.after;
    for (let t = 0; t < dividesOf('saureus')!.after + 0.5; t += STEP) step(s, STEP);
    const staph = s.pathogens.filter((p) => p.type === 'saureus');
    expect(staph.length).toBe(2);
    const child = staph.find((p) => p !== far)!;
    expect(child.hp).toBe(500); expect(far.hp).toBe(500); expect(child.hp + far.hp).toBe(1000); // nothing made from nothing
    expect(child.maxHp).toBe(500); expect(far.maxHp).toBe(500);
    expect(child.divideT).toBeUndefined(); expect(far.divideT).toBeUndefined();
    for (let t = 0; t < 14; t += STEP) step(s, STEP);
    expect(s.pathogens.filter((p) => p.type === 'saureus').length).toBeLessThanOrEqual(2);
  });
  it('E. coli keeps its own rule: a whole daughter at half the mother\'s full health, the mother untouched', () => {
    const s = newGame(0); s.nodes = []; startWave(s); quiet(s);
    const far = mk(s, 'ecoli', M.VESSEL_IDS[0], 0); far.hp = far.maxHp = 1000; far.divideT = dividesOf('ecoli')!.after;
    for (let t = 0; t < dividesOf('ecoli')!.after + 0.5; t += STEP) step(s, STEP);
    const both = s.pathogens.filter((p) => p.type === 'ecoli');
    expect(both.length).toBe(2); expect(far.hp).toBe(1000); expect(both.find((p) => p !== far)!.hp).toBe(500);
  });
});

describe('no free white cell', () => {
  it('no organ gives one at a wave\'s start: a white cell is bought with energy when it is sent', () => {
    for (let i = 0; i < LEVELS.length; i++) {
      const s: State = newGame(i); expect(cellCount(s), LEVELS[i].id).toBe(0);
      startWave(s); expect(s.stock.white, LEVELS[i].id).toBe(0);
    }
    const s = newGame(0); startWave(s); const before = s.energy;
    expect(sendUnit(s, 'white', M.VESSEL_IDS[0])).toBe(true);
    expect(s.energy).toBe(before - unitPrice(s, 'white'));
  });
});

describe('dearer repairs, a wider IgD, a faster standard speed', () => {
  it('a broken node costs 85% of a new one to repair (60% before): more, and still less than building again', () => {
    expect(CONFIG.nodeHealth.repair).toBe(0.85);
    const s = newGame(0);
    for (const t of Object.keys(CONFIG.nodes) as NodeType[]) {
      const n = { ...s.nodes[0], type: t, wear: CONFIG.nodeHealth.max };
      expect(repairPrice(s, n), t).toBeLessThan(CONFIG.nodes[t].cost); expect(repairPrice(s, n), t).toBeGreaterThan(CONFIG.nodes[t].cost * 0.6);
    }
  });
  it('an IgD reaches 420 (300 before)', () => { expect(CONFIG.nodes.igd.range).toBe(420); });
  it('standard speed is the old double: a frame of 1/60 s plays two steps at ×1, and the faster settings are the old ×3 and ×4', () => {
    expect(PACE).toBe(2); expect(SPEEDS).toEqual([1, 1.5, 2]);
    const s = newGame(0); startWave(s); const t0 = s.time; advance(s, 1 / 60); expect(s.time - t0).toBeCloseTo(2 * STEP, 9);
  });
});

import { resumeGame, placeNode, levelUpNode, nodeAt } from '../src/sim';
import { snapshot as saveGame } from '../src/career';
describe('a game saved before the sites were thinned', () => {
  it('a node on a site that is gone moves to the nearest free site on its vessel, with its form and its kills; with no room it is paid back in full', () => {
    const s = newGame(0); s.energy = 2000;
    const v = M.VESSEL_IDS[0], mine = M.SITES.filter((x) => x.vessel === v), free = mine.filter((x) => !nodeAt(s, x.id));
    expect(placeNode(s, free[0].id, 'iga')).toBe(true); levelUpNode(s, free[0].id); nodeAt(s, free[0].id)!.kills = 7;
    const run = saveGame(s), was = run.nodes.find((n) => n.site === free[0].id)!;
    // as an older version saved it: on the vessel's second outer site, which no longer exists
    was.site = `${v}-o1`;
    const back = resumeGame(JSON.parse(JSON.stringify(run)));
    expect(back.nodes.length).toBe(run.nodes.length);
    const moved = back.nodes.find((n) => n.type === 'iga')!;
    expect(M.siteById(moved.site).vessel).toBe(v); expect(moved.level).toBe(2); expect(moved.kills).toBe(7);
    expect(back.energy).toBe(run.energy);
    // no room: every site of the vessel taken, and one more node on a site that is gone
    const t = newGame(0); t.energy = 5000;
    for (const x of M.SITES.filter((y) => y.vessel === v)) if (!nodeAt(t, x.id)) placeNode(t, x.id, 'igm');
    const full = saveGame(t), n0 = full.nodes.filter((n) => M.SITES.find((x) => x.id === n.site)?.vessel === v).length;
    full.nodes.push({ ...full.nodes.find((n) => n.cost)!, site: `${v}-o1`, level: 2, levelPaid: 35 });
    const back2 = resumeGame(JSON.parse(JSON.stringify(full)));
    expect(back2.nodes.filter((n) => M.siteById(n.site).vessel === v).length).toBe(n0);
    expect(back2.energy).toBe(full.energy + full.nodes[full.nodes.length - 1].cost! + 35);
    expect(back2.message).toMatch(/no longer|paid back/i);
  });
});

import { fitFrame, frameToScreen, spillInset } from '../src/viewport';
describe('the bars never lie over the fight', () => {
  it('a vessel that enters below (or above) the map is fitted so that its first point is clear of the bar on that side', () => {
    for (const [bw, bh] of [[1280, 720], [1024, 768], [1920, 1080], [3440, 1440], [960, 540], [844, 390]]) {
      const ins = { top: 80, left: 8, right: 0, bottom: 92 }, ww = 1600, wh = 1000, below = 70;
      const plain = fitFrame(ww, wh, bw, bh, ins);
      // as it was: the point 70 below the map falls under the bottom bar on a wide window
      if (bw / bh > 1.7) expect(frameToScreen(plain, 200, wh + below).y).toBeGreaterThan(bh - ins.bottom);
      const more = spillInset(ww, wh, bw, bh, ins, below), f = fitFrame(ww, wh, bw, bh, { ...ins, bottom: ins.bottom + more });
      expect(frameToScreen(f, 200, wh + below).y, `${bw}×${bh}`).toBeLessThanOrEqual(bh - ins.bottom + 0.5);
      // and no smaller than it has to be: the map still fills the width, or its lowest point reaches the bar
      const tight = Math.abs(frameToScreen(f, 0, wh + below).y - (bh - ins.bottom)) < 2.5 || Math.abs(f.scale - (bw - ins.left - ins.right) / ww) < 1e-6;
      expect(tight, `${bw}×${bh} wastes room`).toBe(true);
    }
    expect(spillInset(1600, 1000, 1280, 720, { top: 80, left: 8, right: 0, bottom: 92 }, 0)).toBe(0);
  });
  it('on every organ the lowest point a pathogen can be at is known to the fit (the heart\'s lower vessel starts below the map)', () => {
    M.loadLevel(0);
    const sp = M.mapSpill();
    expect(sp.below).toBeGreaterThan(30);
    for (let i = 0; i < LEVELS.length; i++) { M.loadLevel(i); const q = M.mapSpill(); expect(q.below).toBeGreaterThanOrEqual(0); expect(q.above).toBeGreaterThanOrEqual(0); expect(q.below).toBeLessThan(120); }
    M.loadLevel(0);
  });
});

import { finishWave } from './players';
describe('a node is greyed only while it is really out', () => {
  it('knocked out, trampled or seized in a wave: back to itself as the wave ends, not greyed through the build; a broken one stays out until repaired', () => {
    const s = newGame(0); s.energy = 2000; startWave(s); quiet(s);
    const [a, b, c, d] = s.nodes;
    a.knocked = true; a.off = true; b.stunT = 30; b.off = true; c.heldBy = 12345; c.off = true; d.wear = CONFIG.nodeHealth.max; d.off = true;
    finishWave(s);
    expect(s.phase).toBe('prep');
    expect([a.off, b.off, c.off]).toEqual([false, false, false]);
    expect([!!a.knocked, b.stunT ?? 0, c.heldBy]).toEqual([false, 0, undefined]);
    expect(d.off).toBe(true); // broken: it needs a repair
  });
});

import { BACTERIA_LOOK, ROD_SHAPE } from '../src/bacteria';
describe('Pseudomonas and E. coli are told apart at a glance', () => {
  const hue = (hex: string) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255), mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn || 1; const h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return (h * 60 + 360) % 360; };
  const apart = (a: number, b: number) => Math.min(Math.abs(a - b), 360 - Math.abs(a - b));
  it('by colour: E. coli is green, Pseudomonas blue (they were 68° apart, both green to the eye)', () => {
    const e = hue(BACTERIA_LOOK.ecoli.base), p = hue(BACTERIA_LOOK.paeruginosa.base);
    expect(e).toBeGreaterThan(80); expect(e).toBeLessThan(130);   // green
    expect(p).toBeGreaterThan(200); expect(p).toBeLessThan(235);  // blue
    expect(apart(e, p)).toBeGreaterThanOrEqual(100);
    // and Pseudomonas is no nearer than 35° to any other rod with a tail (Listeria is teal)
    for (const o of ['listeria', 'salmonella', 'hpylori'] as const) expect(apart(p, hue(BACTERIA_LOOK[o].base)), o).toBeGreaterThanOrEqual(35);
  });
  it('by shape: E. coli a plump rod, Pseudomonas a slim one nearly twice as long for its width', () => {
    const e = ROD_SHAPE.ecoli, p = ROD_SHAPE.paeruginosa;
    expect(e.len / e.thick).toBeLessThanOrEqual(2.4); expect(p.len / p.thick).toBeGreaterThanOrEqual(3.6);
    expect(e.flagella).toBe('around'); expect(p.flagella).toBe('whip');
    for (const r of [e, p]) { expect(r.len / 2).toBeLessThanOrEqual(20); expect(r.thick / 2).toBeLessThanOrEqual(10); } // inside the sprite
  });
});
