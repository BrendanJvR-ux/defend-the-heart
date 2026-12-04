import { describe, it, expect } from 'vitest';
import { CONFIG, LEVELS } from '../src/config';
import * as M from '../src/level';
import { newGame, startWave, step, sendUnit, placeNode, nodeAt, FX, beatShape, DUB_AT, heartRate, type State } from '../src/sim';
import { quiet, mk } from './players';

/** The point on vessel v nearest the node at `site`, as a distance along it. */
function nearest(v: string, site: string) {
  const ves = M.VESSELS[v as keyof typeof M.VESSELS], x = M.SITES.find((q) => q.id === site)!;
  let at = 0, best = Infinity;
  for (let d = 0; d < ves.length; d += 4) { const q = M.pointAt(ves, d), e = Math.hypot(q.x - x.x, q.y - x.y); if (e < best) { best = e; at = d; } }
  return at;
}
const run = (s: State, sec: number) => { for (let k = 0; k < sec * 30; k++) step(s, 1 / 30); };

describe('Combat feedback: what happened is shown where it happened', () => {
  it('an IgA hit that slows a pathogen ties an ink tether from that node to it, which fades; the slow lasts as before', () => {
    const s = newGame(0); s.nodes = []; s.energy = 999;
    const site = M.SITES.find((x) => x.vessel === M.VESSEL_IDS[0] && !nodeAt(s, x.id))!;
    placeNode(s, site.id, 'iga'); startWave(s); quiet(s);
    const p = mk(s, 'colony', site.vessel, nearest(site.vessel, site.id));
    for (let k = 0; k < 30 * 3 && !s.fx.tethers.length; k++) step(s, 1 / 30);
    const tt = s.fx.tethers[0];
    expect(tt).toBeDefined(); expect(tt.pid).toBe(p.id); expect(tt.nodeId).toBe(nodeAt(s, site.id)!.id);
    expect(p.slowT).toBeGreaterThan(0);
    // a new hit on the same pathogen renews its tether rather than adding another
    run(s, 2); expect(s.fx.tethers.filter((x) => x.pid === p.id).length).toBeLessThanOrEqual(1);
  });

  it('a neutrophil wraps round the bacterium it engulfs (gone at once, as before); a boss is gripped and moves on', () => {
    const s = newGame(0); s.nodes = []; startWave(s); quiet(s);
    const v = M.VESSEL_IDS[0], L = M.VESSELS[v].length;
    const b = mk(s, 'saureus', v, L * 0.6); s.stock.neutrophil = 1; sendUnit(s, 'neutrophil', v);
    for (let k = 0; k < 30 * 10 && b.hp > 0; k++) step(s, 1 / 30);
    expect(b.hp).toBeLessThanOrEqual(0);
    expect(s.fx.engulfs.map((e) => [e.pid, e.boss])).toEqual([[b.id, false]]);
    run(s, FX.engulf + 0.1); expect(s.fx.engulfs).toEqual([]);
    if (s.phase !== 'combat') { startWave(s); quiet(s); } // (the wave ended with its only bacterium)
    const boss = mk(s, 'meningo', v, L * 0.6); s.stock.neutrophil = 1; sendUnit(s, 'neutrophil', v);
    for (let k = 0; k < 30 * 10 && !s.fx.engulfs.length; k++) step(s, 1 / 30);
    expect(s.fx.engulfs[0]).toMatchObject({ pid: boss.id, boss: true });
    const at = boss.s; expect(boss.hp).toBeGreaterThan(0); expect(boss.hp).toBeLessThan(boss.maxHp);
    run(s, 1); expect(boss.s).toBeGreaterThan(at); // it carries on
  });

  it('a basophil\'s mark pulses whenever a hit is made stronger by it, then settles', () => {
    const s = newGame(0); startWave(s); quiet(s);
    const v = s.nodes[0].vessel, p = mk(s, 'colony', v, nearest(v, s.nodes[0].site));
    p.marked = true; p.slow = 0; p.slowT = 99;
    for (let k = 0; k < 30 * 3 && !p.markPulse; k++) step(s, 1 / 30);
    expect(p.markPulse).toBeGreaterThan(0);
    s.nodes = []; run(s, FX.markPulse + 0.1); expect(p.markPulse).toBe(0);
  });

  it('a leak marks the exact route it came up; leaks together on one route combine, other routes keep their own', () => {
    const s = newGame(0); s.nodes = []; startWave(s); quiet(s);
    const [a, b] = M.VESSEL_IDS, hp0 = s.heartHp;
    for (const v of [a, a, b]) mk(s, 'saureus', v, M.VESSELS[v].length - 1);
    step(s, 1 / 30);
    expect(s.heartHp).toBe(hp0 - 3 * CONFIG.pathogens.saureus.heartDamage); // health as before
    const by = Object.fromEntries(s.fx.breaches.map((x) => [x.vessel, x.n]));
    expect(by).toEqual({ [a]: 2, [b]: 1 });
    expect(s.fx.recoil).not.toBeNull();
    run(s, FX.recoil + 0.05); expect(s.fx.recoil).toBeNull();
    run(s, FX.breachTrace); expect(s.fx.breaches).toEqual([]);
  });

  it('the heart\'s beat runs in game time: quick contraction, slower relaxation, the dub in the relaxation; it races as health falls', () => {
    expect(beatShape(0)).toBe(0); expect(beatShape(0.12)).toBeCloseTo(1);
    expect(beatShape(0.05)).toBeGreaterThan(0.5); // up fast
    expect(beatShape(0.3)).toBeGreaterThan(0); expect(beatShape(0.3)).toBeLessThan(1); expect(DUB_AT).toBe(0.3);
    expect(beatShape(0.6)).toBe(0);
    const s = newGame(0), b0 = s.fx.beats; run(s, 10);
    const want = (10 * heartRate(s)) / 60; expect(s.fx.beats - b0).toBeGreaterThanOrEqual(Math.floor(want) - 1); expect(s.fx.beats - b0).toBeLessThanOrEqual(Math.ceil(want));
    const weak = newGame(0); weak.heartHp = 4; expect(heartRate(weak)).toBeGreaterThan(heartRate(newGame(0)));
  });

  it('a new game (a restart or another organ) starts with no leftover effects', () => {
    const s = newGame(0); startWave(s); quiet(s); mk(s, 'saureus', M.VESSEL_IDS[0], M.VESSELS[M.VESSEL_IDS[0]].length - 1); step(s, 1 / 30);
    expect(s.fx.breaches.length).toBe(1);
    const t = newGame(0); expect([t.fx.breaches, t.fx.tethers, t.fx.engulfs, t.fx.recoil]).toEqual([[], [], [], null]);
    expect(LEVELS[0].id).toBe('heart');
  });
});
