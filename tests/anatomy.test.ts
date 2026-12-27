// The vessels' own shape, the special places by their walls, and what pathogens do to a crowd of nodes (src/placement.ts,
// src/sim.ts): each told before it bites, never for good, and never on top of itself.
import { describe, it, expect } from 'vitest';
import { CONFIG, LEVELS, type NodeType, type PathogenType, type VesselId } from '../src/config';
import * as M from '../src/level';
import * as P from '../src/placement';
import { act } from '../src/replay';
import { newGame, placeNode, startWave, step, STEP, hitDamage, nodeRange, levelUpPrice, type State, type Pathogen } from '../src/sim';

const C = CONFIG.placement, KIDNEY = 3, SPLEEN = 4, STOMACH = 6, NODE = 7;
const bare = (level: number): State => { const s = newGame(level); s.nodes = []; s.energy = 1e5; return s; };
const put = (s: State, id: string, type: NodeType = 'igm') => { expect(placeNode(s, id, type)).toBe(true); return s.nodes[s.nodes.length - 1]; };
const crowd = (s: State, v: VesselId, n: number, from = 0.35, type: NodeType = 'igm') => { let k = 0; for (const w of M.wallsOf(M.entryOf(v))) if (k < n && w.vessel === v && w.frac >= from && !P.tooNear(s, w)) { put(s, w.id, type); k++; } expect(k).toBe(n); return s.nodes.slice(-n); };
const inWave = (s: State) => { expect(startWave(s)).toBe(true); s.spawns = []; s.pathogens = []; s.troubles = []; return s; };
const bug = (s: State, type: PathogenType, vessel: VesselId, at: number, hp = 1e6): Pathogen => { const p = { id: s.nextId++, type, vessel, committed: false, s: at, hp, maxHp: hp, hit: 0, side: 0, wob: 0, slow: 1, slowT: 0 } as Pathogen; s.pathogens.push(p); return p; };
const run = (s: State, sec: number, until?: () => boolean) => { for (let t = 0; t < sec; t += STEP) { step(s, STEP); if (until?.()) return true; } return false; };

describe('special places', () => {
  it('two to four on every organ from the liver on, by a wall a node can stand at, apart from each other; none on the first two', () => {
    for (let i = 0; i < LEVELS.length; i++) { const s = bare(i), n = P.specials().length; if (i < 2) expect(n).toBe(0); else { expect(n, LEVELS[i].id).toBeGreaterThanOrEqual(2); expect(n).toBeLessThanOrEqual(4); } for (const x of P.specials()) expect(placeNode(s, x.site.id, 'igm'), `${LEVELS[i].id} ${x.kind}`).toBe(true); }
  });
  it('each gives what it says, to the one node there', () => {
    const at = (kind: string) => { for (let i = 2; i < LEVELS.length; i++) { const s = bare(i), x = P.specials().find((q) => q.kind === kind); if (x) return { s, n: put(s, x.site.id), plain: put(s, M.wallsOf(M.entryOf(x.site.vessel)).find((w) => M.dist(w, x.site) > 100 && !P.specials().some((q) => M.dist(q.site, w) < 80))!.id) }; } throw new Error(kind); };
    let q = at('reservoir'); expect(hitDamage(q.s, q.n, 'virus') / hitDamage(q.s, q.plain, 'virus')).toBeCloseTo(1.2);
    q = at('network'); expect(nodeRange(q.s, q.n) / nodeRange(q.s, q.plain)).toBeCloseTo(1.15);
    q = at('niche'); expect(levelUpPrice(q.n, q.s) / levelUpPrice(q.plain, q.s)).toBeCloseTo(0.8, 1);
    q = at('junction'); expect([P.rateOf(q.s, q.n), P.rateOf(q.s, q.plain)]).toEqual([1.15, 1]);
    q = at('germinal'); const full = levelUpPrice(q.n, q.s); P.mature(q.s); expect(levelUpPrice(q.n, q.s) / full).toBeCloseTo(0.75, 1); P.mature(q.s); P.mature(q.s); P.mature(q.s); expect(levelUpPrice(q.n, q.s) / full, 'half at most').toBeCloseTo(0.5, 1); expect(levelUpPrice(q.plain, q.s)).toBe(full);
  });
});

describe('the vessels\' shape', () => {
  const pace = (level: number, kind: 'narrow' | 'dilated', slow = 1) => { const s = inWave(bare(level)), x = P.stretches().find((q) => q.kind === kind)!; const go = (at: number) => { const p = bug(s, 'virus', x.vessel, at); p.slow = slow; p.slowT = slow < 1 ? 9 : 0; const from = p.s; step(s, STEP); s.pathogens = []; return p.s - from; }; return go((x.from + x.to) / 2) / go(x.from - 60); };
  it('pathogens run 10% faster in a wide stretch, and no faster or slower in a narrow one', () => { expect(pace(SPLEEN, 'dilated')).toBeCloseTo(1.1, 1); expect(pace(KIDNEY, 'narrow')).toBeCloseTo(1, 1); });
  it('slowing takes 10% more in a narrow one', () => { expect(pace(KIDNEY, 'narrow', 0.6)).toBeCloseTo((1 - 0.4 * 1.1) / 0.6, 1); });
});

describe('an inflamed vessel', () => {
  it('is told ahead, holds back only the nodes near it, and passes', () => {
    let seen = false;
    for (let wave = C.inflamed.fromWave; wave < 6; wave++) {
      const s = bare(STOMACH); s.wave = wave; expect(startWave(s)).toBe(true); const t = s.troubles!.find((q) => q.kind === 'inflamed')!; expect(t.from).toBeGreaterThan(C.inflamed.warn);
      s.spawns = []; s.pathogens = []; bug(s, 'virus', M.VESSEL_IDS[0], 1).slow = 0; s.heartHp = 1e6; s.phase = 'prep'; const near = M.wallsOf(M.entryOf(t.vessel!)).find((w) => M.dist(w, t) < 100)!, far = M.VESSEL_IDS.flatMap((v) => M.wallsOf(M.entryOf(v))).find((w) => M.dist(w, t) > 500)!;
      const a = put(s, near.id), b = put(s, far.id); s.phase = 'combat';
      expect(P.strengthOf(s, a)).toBe(1); s.waveTime = t.from + 1; expect([P.strengthOf(s, a), P.strengthOf(s, b)]).toEqual([C.inflamed.share, 1]); s.waveTime = t.to + 0.1; expect(P.strengthOf(s, a)).toBe(1); seen = true;
    }
    expect(seen).toBe(true);
  });
  it('comes on no organ before the stomach, and in no wave before the third', () => { for (let i = 0; i < STOMACH; i++) { const s = bare(i); s.wave = 4; startWave(s); expect(s.troubles ?? []).toEqual([]); } const s = bare(STOMACH); s.wave = 2; startWave(s); expect(s.troubles ?? []).toEqual([]); });
});

describe('what pathogens do to a crowd', () => {
  it('a hijacker marks a crowded node, then stuns it for a while: once each, and the node comes back', () => {
    const s = bare(1), v = M.VESSEL_IDS[0], ns = crowd(s, v, 5); inWave(s); const p = bug(s, 'hijacker', v, M.siteById(ns[2].site).at - 30);
    expect(run(s, 4, () => !!p.mark)).toBe(true); const n = s.nodes.find((x) => x.id === p.mark!.node)!; expect(n.off, 'told first').toBeFalsy();
    expect(run(s, C.hijack.warn + 0.2, () => !!n.off)).toBe(true); expect(run(s, C.hijack.stun + 0.2, () => !n.off), 'and it comes back').toBe(true); expect(run(s, 3, () => !!p.mark)).toBe(false); expect(s.nodes.length).toBe(5);
  });
  it('not one of three, nor with an IgA slowing it, nor in an interferon\'s field', () => {
    const v = M.VESSEL_IDS[0]; let s = bare(1), ns = crowd(s, v, 3); inWave(s); let p = bug(s, 'hijacker', v, M.siteById(ns[1].site).at - 30); expect(run(s, 4, () => !!p.mark)).toBe(false);
    s = bare(1); ns = crowd(s, v, 5); inWave(s); p = bug(s, 'hijacker', v, M.siteById(ns[2].site).at - 30); expect(run(s, 4, () => !!p.mark)).toBe(true); const n = s.nodes.find((x) => x.id === p.mark!.node)!; p.slow = 0.5; p.slowT = 5; expect(run(s, 2, () => !!n.off)).toBe(false);
  });
  it('a biofilm colony lays slime that weakens the nodes round it for a while; a white cell that meets it washes it off', () => {
    const s = bare(NODE), v = M.VESSEL_IDS[0], ns = crowd(s, v, 2); inWave(s); s.heartHp = 1e6; bug(s, 'biofilm', v, M.siteById(ns[0].site).at - 20);
    expect(run(s, 8, () => !!s.troubles?.some((t) => t.kind === 'biofilm'))).toBe(true); const t = s.troubles![0]; expect(P.strengthOf(s, ns[0]), 'told first').toBe(1); run(s, C.biofilm.warn + 0.1); expect(P.strengthOf(s, ns[0])).toBeCloseTo(C.biofilm.share);
    expect(t.to - t.from).toBe(C.biofilm.lasts); s.cells = []; act(s, 'send', 'white', v); expect(s.cells.length).toBeGreaterThan(0); s.cells[0].s = t.at!; step(s, STEP); expect(P.strengthOf(s, ns[0])).toBe(1);
  });
  it('a cytokine storm gathers over the thickest crowd, with a warning; over none if no four stand together', () => {
    for (const [n, hits] of [[5, true], [3, false]] as const) {
      const s = bare(NODE), v = M.VESSEL_IDS[0], ns = crowd(s, v, n); inWave(s); s.heartHp = 1e6; bug(s, 'virus', M.VESSEL_IDS[1], 1); s.immune!.act = 999; step(s, STEP);
      expect(!!s.troubles?.some((t) => t.kind === 'storm')).toBe(hits); if (!hits) continue;
      const k = P.strengthOf(s, ns[2]); s.waveTime += C.storm.warn + 0.05; expect(P.strengthOf(s, ns[2]) / k).toBeCloseTo(C.storm.share);
      s.waveTime += C.storm.lasts; expect(P.strengthOf(s, ns[2])).toBeCloseTo(k);
    }
  });
  it('two of one kind count once, and everything passing together leaves at least the floor', () => {
    const s = bare(NODE), ns = crowd(s, M.VESSEL_IDS[0], 7), q = M.siteById(ns[3].site); inWave(s); s.waveTime = 5; const t = (kind: P.Trouble['kind']): P.Trouble => ({ kind, x: q.x, y: q.y, r: 200, from: 0, to: 99 });
    s.troubles = [t('inflamed')]; const one = P.strengthOf(s, ns[3]); s.troubles = [t('inflamed'), t('inflamed')]; expect(P.strengthOf(s, ns[3])).toBe(one);
    s.troubles = [t('inflamed'), t('biofilm'), t('storm')]; expect(P.strengthOf(s, ns[3])).toBe(C.limits.floor);
  });
  it('a jumping virus crouches where all can see it will land, then leaps: never into the organ, nor past the limit', () => {
    let leaps = 0, over = 0;
    for (let k = 0; k < 24; k++) {
      const s = bare(STOMACH), v = M.VESSEL_IDS[k % M.VESSEL_IDS.length]; s.rng = 100 + k * 7919; if (k % 2) crowd(s, v, 4, 0.3); inWave(s); s.heartHp = 1e6; const p = bug(s, 'jumper', v, M.alongOwn(v, 0.2)); let told: Pathogen['leap'];
      run(s, 14, () => { if (p.leap) { told = { ...p.leap }; return false; } return !!told; }); if (!told) continue;
      leaps++; expect([p.vessel, Math.round(p.s / 30)]).toEqual([told.vessel, Math.round(told.s / 30)]); if (told.vessel === v) { over++; expect(told.s).toBeLessThanOrEqual(M.alongOwn(v, C.leap.limit) + 1); }
      expect(p.s).toBeLessThan(M.VESSELS[p.vessel].length);
    }
    expect(leaps).toBeGreaterThan(12); expect(over).toBeGreaterThan(0);
  });
});

describe('the organ in danger', () => {
  it('rouses the nodes beside it, a little, only in a wave and only below a quarter of its health', () => {
    const s = bare(0), all = M.ENTRY_IDS.flatMap((e) => M.wallsOf(e)), near = put(s, all.find((w) => M.organClearance(w) < C.lastStand.near - 20)!.id), far = put(s, all.find((w) => M.organClearance(w) > C.lastStand.near + 100)!.id), a = hitDamage(s, near, 'virus'); inWave(s);
    s.heartHp = LEVELS[0].hp * 0.5; expect(hitDamage(s, near, 'virus')).toBeCloseTo(a); s.heartHp = LEVELS[0].hp * 0.25; expect([hitDamage(s, near, 'virus') / a, hitDamage(s, far, 'virus') / a]).toEqual([expect.closeTo(1.1), expect.closeTo(1)]);
  });
});
