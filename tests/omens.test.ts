// What a pathogen is about to do shows before it does it: a split, a leap to another vessel, HIV's seizure of a node,
// the flesh-eating strep's next node. The drawing reads the game's own clocks and never changes them.
import { describe, it, expect } from 'vitest';
import { CONFIG, LEVELS, type PathogenType } from '../src/config';
import * as M from '../src/level';
import { newGame, startWave, latchTarget, trampleNext, dividesOf, pathogenPos, type State } from '../src/sim';
import { shownPos, drawnSize, shownSize, SPREAD_MAX } from '../src/stage';
import { omenOf, poseOf, poseOffset, OMEN, POSE_MAX, type PoseIn } from '../src/personality';
import { mk, tick, quiet } from './players';

const SKIN = LEVELS.findIndex((l) => l.id === 'skin');
const pose = (o: Partial<PoseIn>, still = false) => poseOf({ persona: 'mob', id: 7, t: 1.3, along: 120, hit: 0, slowed: false, rush: false, crowd: 0, ...o }, still);

describe('What it is about to do', () => {
  it('a split shows in its last moments, not before', () => {
    expect(omenOf({ divideT: OMEN.divide * 3 })).toBeNull();
    expect(omenOf({ divideT: OMEN.divide / 2 })).toEqual({ kind: 'divide', k: 0.5 });
    expect(omenOf({ divideT: 0 })!.k).toBe(1);
    expect(omenOf({ breeds: 1, breedT: OMEN.divide / 2 })).toEqual({ kind: 'divide', k: 0.5 });
    expect(omenOf({ breeds: 0, breedT: OMEN.divide / 2 }), 'one that has bred as often as it can').toBeNull();
    expect(omenOf({})).toBeNull();
  });
  it('a leap shows over the last stretch before it, and never again once made', () => {
    expect(omenOf({}, OMEN.leap * 2)).toBeNull();
    expect(omenOf({}, OMEN.leap / 2)).toEqual({ kind: 'leap', k: 0.5 });
    expect(omenOf({ jumped: true }, -20)).toBeNull();
  });
  it('of two at once the nearer is shown', () => {
    expect(omenOf({ divideT: OMEN.divide * 0.9 }, OMEN.leap * 0.1)!.kind).toBe('leap');
    expect(omenOf({ divideT: OMEN.divide * 0.1 }, OMEN.leap * 0.9)!.kind).toBe('divide');
  });
  it('its body says so: drawn out before a split, crouched before a leap, inside its own body and with reduced motion too', () => {
    for (const still of [false, true]) {
      const rest = pose({}, still), split = pose({ omen: { kind: 'divide', k: 1 } }, still), leap = pose({ omen: { kind: 'leap', k: 1 } }, still);
      expect(split.sx / rest.sx).toBeGreaterThan(1.12); expect(split.sy).toBeLessThan(rest.sy);
      expect(leap.sx / rest.sx).toBeLessThan(0.9); expect(leap.sy).toBeGreaterThan(rest.sy);
      for (const p of [split, leap]) { const o = poseOffset(p, 0.7); expect(Math.hypot(o.x, o.y)).toBeLessThanOrEqual(POSE_MAX + 1e-9); }
    }
    const a = pose({ omen: { kind: 'leap', k: 1 } }, true), b = pose({ omen: { kind: 'leap', k: 1 }, t: 9.7 }, true);
    expect(a, 'nothing trembles with reduced motion').toEqual(b);
  });
  it('a hijacker that has marked a node gathers itself before it stuns it: a pulse that grows as its mark closes', () => {
    const warn = CONFIG.placement.hijack.warn;
    expect(omenOf({ mark: { node: 1, t: warn } }, Infinity, warn)).toBeNull();
    expect(omenOf({ mark: { node: 1, t: warn / 2 } }, Infinity, warn)).toEqual({ kind: 'seize', k: 0.5 });
    expect(omenOf({ mark: { node: 1, t: 0 } }, Infinity, warn)!.k).toBe(1);
    expect(omenOf({}, Infinity, warn), 'none marked, none shown').toBeNull();
    // its body: larger at the height of a pulse than at rest, more so as the mark closes, and never out of its own body
    const swell = (k: number) => Math.max(...Array.from({ length: 80 }, (_, i) => { const q = pose({ persona: 'swarm', omen: { kind: 'seize', k }, t: i * 0.013 }), r = pose({ persona: 'swarm', t: i * 0.013 }); return (q.sx * q.sy) / (r.sx * r.sy); }));
    expect(swell(1)).toBeGreaterThan(1.12); expect(swell(1)).toBeGreaterThan(swell(0.4)); expect(swell(1)).toBeLessThan(1.4);
    for (let i = 0; i < 60; i++) { const o = poseOffset(pose({ persona: 'swarm', omen: { kind: 'seize', k: 1 }, t: i * 0.05 }), 0.4); expect(Math.hypot(o.x, o.y)).toBeLessThanOrEqual(POSE_MAX + 1e-9); }
    // with reduced motion it does not pulse: it is simply held a little larger while the mark stands
    const a = pose({ persona: 'swarm', omen: { kind: 'seize', k: 1 } }, true), b = pose({ persona: 'swarm', omen: { kind: 'seize', k: 1 }, t: 4.4 }, true), rest = pose({ persona: 'swarm' }, true);
    expect(a).toEqual(b); expect(a.sx).toBeGreaterThan(rest.sx);
  });
});

describe('What has split is seen as two', () => {
  const divided = (type: PathogenType) => {
    const s = newGame(0); s.nodes = []; startWave(s); quiet(s);
    const p = mk(s, type, M.VESSEL_IDS[0], 300); p.hp = p.maxHp = 1000; p.divideT = 0; p.slow = 1e-6; p.slowT = 1e9; tick(s, 0.05);
    const both = s.pathogens.filter((x) => x.type === type); expect(both.length, type).toBe(2);
    return { mother: p, daughter: both.find((x) => x !== p)! };
  };
  it('mother and daughter stand side by side, clear of one another, within the reach a drawing may stray', () => {
    for (const type of (Object.keys(CONFIG.pathogens) as PathogenType[]).filter((k) => dividesOf(k))) {
      const { mother, daughter } = divided(type), a = shownPos(mother), b = shownPos(daughter);
      expect(Math.hypot(a.x - b.x, a.y - b.y), type).toBeGreaterThan(16);
      for (const p of [mother, daughter]) { const g = pathogenPos(p), q = shownPos(p); expect(Math.hypot(g.x - q.x, g.y - q.y)).toBeLessThanOrEqual(SPREAD_MAX + 1e-6); }
    }
  });
  it('each half is drawn smaller; an E. coli that bears a daughter keeps her size', () => {
    const staph = divided('saureus'), coli = divided('ecoli');
    for (const p of [staph.mother, staph.daughter, coli.daughter]) expect(drawnSize(p)).toBeLessThan(shownSize(p.type) * 0.9);
    expect(drawnSize(coli.mother)).toBe(shownSize('ecoli'));
  });
});

describe('Which node is next', () => {
  const skin = (): State => { const s = newGame(SKIN); startWave(s); quiet(s); return s; };
  it('HIV: the node named beforehand is the one it seizes', () => {
    const s = skin(), n = s.nodes[0], at = M.nearestOnVessel(M.VESSELS[n.vessel], M.siteById(n.site).anchor).s;
    const p = mk(s, 'hiv', n.vessel, at); p.hp = p.maxHp = 1e9; p.slow = 1e-6; p.slowT = 1e9;
    const next = latchTarget(s, p); expect(next).toBeTruthy();
    p.latchT = 0.05; tick(s, 0.1);
    expect(next!.heldBy).toBe(p.id);
    s.nodes.forEach((o) => { o.heldBy = p.id; }); expect(latchTarget(s, p), 'nothing left to seize').toBeNull();
  });
  it('the flesh-eating strep: the nearest node ahead of it on its way, and how far', () => {
    const s = skin(), n = s.nodes[0], site = M.siteById(n.site);
    const p = mk(s, 'necrotizer', n.vessel, Math.max(0, site.at - 40)); p.hp = p.maxHp = 1e9;
    const next = trampleNext(s, p)!; expect(next.node).toBe(n); expect(next.gap).toBeCloseTo(site.at - p.s, 5);
    p.s = site.at + 1; tick(s, 0.02); expect(n.wear).toBe(CONFIG.pathogens.necrotizer.tramples!.hit);
    expect(trampleNext(s, p)?.node).not.toBe(n);
  });
});
