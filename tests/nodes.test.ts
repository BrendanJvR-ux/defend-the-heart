import { describe, it, expect } from 'vitest';
import { CONFIG, LEVELS } from '../src/config';
import * as M from '../src/level';
import { newGame, startWave, step, buildCheck, iggBuildCheck, borrowTarget, placeNode, nodeAt, boostOf, boostersOf, IFN_BACTERIA_SLOW, shielded, sendUnit, CMP, hitDamage, hurt, bonusOf, type State } from '../src/sim';
import { quiet, mk } from './players';

const run = (s: State, sec: number) => { for (let k = 0; k < sec * 30; k++) step(s, 1 / 30); };
/** The first free site of the organ's own on vessel v, nearest the edge (or the n-th); not the zoomed-out map's outer ones. */
const siteOn = (s: State, v: string, n = 0) => M.SITES.filter((x) => x.vessel === v && x.index >= 0 && !nodeAt(s, x.id)).sort((a, b) => a.at - b.at)[n];

describe('The newer nodes unlock one an organ', () => {
  it('complement from the lungs, interferon from the liver (the other way round until 2026-12-26: complement\'s pair opens capsules without a cell), IgD from the kidney; endless has them all', () => {
    const can = (level: number, t: 'ifn' | 'cmp' | 'igd', stage = 0) => { const s = newGame(level, undefined, undefined, stage); s.energy = 999; return buildCheck(s, M.SITES.find((x) => !nodeAt(s, x.id))!.id, t).ok; };
    expect([can(0, 'cmp'), can(1, 'cmp'), can(1, 'ifn'), can(2, 'ifn'), can(2, 'igd'), can(3, 'igd')]).toEqual([false, true, false, true, false, true]);
    expect(can(0, 'igd', 1)).toBe(true);
    const s = newGame(0); s.energy = 999; expect(buildCheck(s, M.SITES.find((x) => !nodeAt(s, x.id))!.id, 'cmp').reason).toMatch(/Unlocks on the lung/);
  });
});

describe('Interferon', () => {
  // (until 2026-12-27 it burned every virus in its field at once, each at full strength: one node, 55 energy, stopped 25 alone)
  const alone = (level: number, form: 1 | 2 | 3, count: number) => {
    const s = newGame(level); s.nodes = []; s.energy = 999; const v = M.VESSEL_IDS[0]; placeNode(s, siteOn(s, v).id, 'ifn'); if (form > 1) s.nodes[0].level = form as 2 | 3;
    startWave(s); quiet(s); for (let i = 0; i < count; i++) mk(s, 'virus', v, -i * CONFIG.pathogens.virus.speed * 0.4);
    const had = s.heartHp; for (let k = 0; k < 60 * 60 && s.pathogens.length; k++) step(s, 1 / 60); return had - s.heartHp;
  };
  it('one on its own no longer stops 25 viruses: at least ten get past, fewer the more it has evolved; a handful it still stops', () => {
    for (const level of [2, 3]) {
      const past = ([1, 2, 3] as const).map((f) => alone(level, f, 25)); console.log('interferon alone against 25:', LEVELS[level].id, past.join(', '));
      expect(past[0]).toBeGreaterThanOrEqual(10); expect(past[1]).toBeGreaterThanOrEqual(5); expect(past[1]).toBeLessThanOrEqual(past[0]); expect(past[2]).toBeLessThanOrEqual(past[1]);
      expect(alone(level, 1, 5)).toBe(0);
    }
  });
  it('it burns each of the leading two for 4.8 a second: a fifth less than the 6 it did until 2026-12-28', () => {
    const s = newGame(3); s.nodes = []; s.energy = 999; const v = M.VESSEL_IDS[0], site = siteOn(s, v); placeNode(s, site.id, 'ifn'); startWave(s); quiet(s);
    const n = s.nodes[0], at = M.SITES.find((x) => x.id === site.id)!.at, two = [0, 8].map((d) => { const p = mk(s, 'virus', v, at - d); p.hp = p.maxHp = 1000; return p; });
    expect(hitDamage(s, n, 'virus') / bonusOf(s, n)).toBeCloseTo(4.8, 6);
    run(s, 1); for (const p of two) expect(1000 - p.hp).toBeCloseTo(4.8 * bonusOf(s, n), 1);
    expect(CONFIG.nodes.ifn.blurb).toContain('the leading two lose 4.8 health a second');
  });
  it('it burns the few viruses furthest along, and slows them all', () => {
    const s = newGame(3); s.nodes = []; s.energy = 999; const v = M.VESSEL_IDS[0], site = siteOn(s, v); placeNode(s, site.id, 'ifn'); startWave(s); quiet(s);
    const at = M.SITES.find((x) => x.id === site.id)!.at, all = Array.from({ length: 6 }, (_, i) => { const p = mk(s, 'virus', v, at - i * 8); p.hp = p.maxHp = 1000; return p; });
    run(s, 0.5); const n = CONFIG.evolve.ifn.burns;
    expect(all.map((p) => p.hp < 1000)).toEqual(all.map((_, i) => i < n)); for (const p of all) expect(p.slow).toBeCloseTo(0.6);
  });
  it('slows and burns the viruses in its field, only slows bacteria a little, and keeps white cells there from being hijacked', () => {
    const s = newGame(3); s.nodes = []; s.energy = 999;
    const v = M.VESSEL_IDS[0], site = siteOn(s, v);
    expect(placeNode(s, site.id, 'ifn')).toBe(true);
    startWave(s); quiet(s);
    const at = M.SITES.find((x) => x.id === site.id)!.at;
    const vir = mk(s, 'virus', v, at), bug = mk(s, 'saureus', v, at);
    vir.hp = vir.maxHp = 1000; bug.hp = bug.maxHp = 1000;
    run(s, 0.5);
    expect(vir.hp).toBeLessThan(1000); expect(vir.slow).toBeCloseTo(0.6); expect(bug.hp).toBe(1000); expect(bug.slow).toBeCloseTo(IFN_BACTERIA_SLOW);
    // a white cell inside the field shrugs off a hijacker
    s.stock.white = 1; sendUnit(s, 'white', v); const c = s.cells[0]; c.s = at;
    expect(shielded(s, c)).toBe(true);
  });
});

describe('Complement', () => {
  it('its marks make everything hurt what it has marked more: most on thin-walled bacteria, less on thick-walled ones', () => {
    const hitOn = (type: 'ecoli' | 'listeria', marks: number) => {
      const s = newGame(3); s.nodes = []; startWave(s); quiet(s);
      const p = mk(s, type, M.VESSEL_IDS[0], 10); p.hp = p.maxHp = 1000;
      if (marks) { p.cmp = marks; p.cmpT = 2; p.cmpPow = 1; }
      hurt(s, p, 10, false, 'cell');
      return 1000 - p.hp;
    };
    expect(hitOn('ecoli', 0)).toBeCloseTo(10);
    expect(hitOn('ecoli', 2)).toBeCloseTo(10 * (1 + CMP.perMark * 2 * CMP.thin));
    expect(hitOn('listeria', 2)).toBeCloseTo(10 * (1 + CMP.perMark * 2 * CMP.thick));
    expect(hitOn('ecoli', 9)).toBeCloseTo(10 * (1 + CMP.perMark * CMP.max * CMP.thin)); // no more than the most marks
  });
  it('the marks wear off a few seconds after the latest hit, and hurt nothing themselves', () => {
    const s = newGame(3); s.nodes = []; startWave(s); quiet(s);
    const p = mk(s, 'ecoli', M.VESSEL_IDS[0], 10); p.hp = p.maxHp = 1000; p.slow = 0.01; p.slowT = 99; p.cmp = 3; p.cmpT = CMP.last; p.cmpPow = 1;
    for (let k = 0; k < 30 * (CMP.last + 0.5); k++) step(s, 1 / 30);
    expect(p.hp).toBe(1000); expect(p.cmp).toBeUndefined();
  });
  it('a complement node hitting a pathogen marks it, and its own hits are small', () => {
    const s = newGame(3); s.nodes = []; s.energy = 999;
    const v = M.VESSEL_IDS[0], site = siteOn(s, v); placeNode(s, site.id, 'cmp');
    startWave(s); quiet(s);
    const p = mk(s, 'ecoli', v, M.SITES.find((x) => x.id === site.id)!.at); p.hp = p.maxHp = 5000; p.slow = 0.01; p.slowT = 99;
    let most = 0; for (let k = 0; k < 30 * 3; k++) { step(s, 1 / 30); most = Math.max(most, p.cmp ?? 0); }
    expect(most).toBeGreaterThanOrEqual(2); expect(most).toBeLessThanOrEqual(CMP.max);
    expect(5000 - p.hp).toBeLessThan(60); // a few small hits in three seconds: it amplifies, it is no heavy hitter
  });
});

describe('IgD', () => {
  it('fires nothing, and every other node in its reach, on any vessel, does 20% more (25% in its top form)', () => {
    const s = newGame(3); s.nodes = []; s.energy = 9999;
    const v = M.VESSEL_IDS[0], a = siteOn(s, v, 0), b = siteOn(s, v, 1);
    placeNode(s, a.id, 'igm'); const m = nodeAt(s, a.id)!;
    const before = hitDamage(s, m, 'saureus');
    placeNode(s, b.id, 'igd'); const d = nodeAt(s, b.id)!;
    expect(boostOf(s, m)).toBe(0.2); expect(boostOf(s, d)).toBe(0);
    expect(hitDamage(s, m, 'saureus')).toBeCloseTo(before * 1.2);
    d.level = 2; expect(boostOf(s, m)).toBe(0.2); d.level = 3; expect(boostOf(s, m)).toBe(0.25);
    expect(CONFIG.nodes.igd.kind).toBe('support'); expect(LEVELS[CONFIG.nodes.igd.from!].id).toBe('kidney');
    // a node on another vessel is boosted too, if it is in reach; one out of reach is not
    const other = M.SITES.filter((x) => M.entryOf(x.vessel) !== M.entryOf(v) && !nodeAt(s, x.id)), dd = (x: M.Site) => M.dist(x, M.siteById(b.id));
    const near = other.filter((x) => dd(x) <= CONFIG.nodes.igd.range * CONFIG.nodeLevels.range[2]).sort((x, y) => dd(x) - dd(y))[0];
    const far = other.filter((x) => dd(x) > CONFIG.nodes.igd.range * CONFIG.nodeLevels.range[2])[0];
    expect(near && far).toBeTruthy();
    placeNode(s, near.id, 'igm'); placeNode(s, far.id, 'igm');
    expect(boostOf(s, nodeAt(s, near.id)!)).toBe(0.25); expect(boostOf(s, nodeAt(s, far.id)!)).toBe(0);
  });
  it('several IgDs in reach add up, to a cap, and each is credited with the damage its boost adds', () => {
    const s = newGame(3); s.nodes = []; s.energy = 9999;
    const v = M.VESSEL_IDS[0], a = siteOn(s, v, 0);
    placeNode(s, a.id, 'igm'); const m = nodeAt(s, a.id)!;
    const near = M.SITES.filter((x) => x.id !== a.id).sort((x, y) => M.dist(x, M.siteById(a.id)) - M.dist(y, M.siteById(a.id)));
    for (const x of near.slice(0, 3)) placeNode(s, x.id, 'igd');
    const ds = s.nodes.filter((n) => n.type === 'igd');
    for (const d of ds) d.level = 3; // the widest reach: all three take in the IgM
    expect(boostersOf(s, m).length).toBe(3);
    expect(boostOf(s, m)).toBe(CONFIG.evolve.igd.cap); // 3 × 30% = 90%, capped
    s.nodes = s.nodes.filter((n) => n !== ds[2]); for (const d of ds) delete d.level;
    expect(boostOf(s, m)).toBeCloseTo(0.4); // two at level 1: 20% + 20%
    // a fight: the IgM's hits credit both IgDs, equally (same level)
    startWave(s); quiet(s); const bug = mk(s, 'saureus', v, M.siteById(a.id).at); bug.hp = bug.maxHp = 5000;
    run(s, 4);
    expect(ds[0].boostDealt ?? 0).toBeGreaterThan(0); expect(ds[0].boostDealt).toBeCloseTo(ds[1].boostDealt!, 5);
    const dealt = 5000 - bug.hp; expect(ds[0].boostDealt! + ds[1].boostDealt!).toBeCloseTo(dealt * 0.4 / 1.4, 0);
  });
});

describe('Each node\'s attack shows where it struck', () => {
  const fight = (types: ('igm' | 'igg' | 'ige' | 'cmp' | 'ifn' | 'igd')[], bug: 'saureus' | 'ecoli' | 'virus' = 'saureus') => {
    const s = newGame(3); s.nodes = []; s.energy = 9999;
    const v = M.VESSEL_IDS[0];
    for (const t of types) placeNode(s, siteOn(s, v, 0).id, t, t === 'igg' ? ['saureus'] : undefined);
    startWave(s); quiet(s);
    const at = M.SITES.find((x) => x.id === s.nodes[0].site)!.at;
    const p = mk(s, bug, v, at); p.hp = p.maxHp = 1e5; p.slow = 0.01; p.slowT = 99;
    const seen = new Set<string>(), strikes: { kind: string; good?: boolean }[] = [];
    for (let k = 0; k < 30 * 3; k++) { step(s, 1 / 30); for (const x of s.fx.strikes) if (!seen.has(`${x.kind}${x.t}`)) { seen.add(`${x.kind}${x.t}`); strikes.push(x); } }
    return strikes;
  };
  const kinds = (xs: { kind: string }[]) => [...new Set(xs.map((x) => x.kind))];
  it('IgM clamps, IgG sights (strong on its match), IgE bolts', () => {
    expect(kinds(fight(['igm']))).toContain('clamp');
    const g = fight(['igg']); expect(kinds(g)).toContain('sight'); expect(g.find((x) => x.kind === 'sight')!.good).toBe(true); // aimed at staph, hitting staph
    expect(kinds(fight(['ige']))).toContain('bolt');
  });
  it('complement\'s marks burst as a pore; interferon ripples; IgD sparks to the node it strengthens', () => {
    const c = kinds(fight(['cmp'], 'ecoli')); expect(c).toContain('cascade'); expect(c).toContain('pore');
    expect(kinds(fight(['ifn'], 'virus'))).toContain('ripple');
    expect(kinds(fight(['igm', 'igd']))).toContain('spark');
    expect(newGame(0).fx.strikes).toEqual([]);
  });
});

describe('Bigger attacks from higher levels; IgD\'s wider reach', () => {
  it('a strike carries its node\'s level, so a level-3 node\'s attack is drawn half as big again', () => {
    const s = newGame(3); s.nodes = []; s.energy = 9999;
    const v = M.VESSEL_IDS[0], site = siteOn(s, v, 0); placeNode(s, site.id, 'igm'); nodeAt(s, site.id)!.level = 3;
    startWave(s); quiet(s);
    const p = mk(s, 'saureus', v, M.SITES.find((x) => x.id === site.id)!.at); p.hp = p.maxHp = 1e5; p.slow = 0.01; p.slowT = 99;
    let lv = 0; for (let k = 0; k < 30 * 3 && !lv; k++) { step(s, 1 / 30); lv = s.fx.strikes.find((x) => x.kind === 'clamp')?.lv ?? 0; }
    expect(lv).toBe(3);
    expect(CONFIG.nodes.igd.range).toBe(420); // (300 until 2026-12-23)
  });
});

describe('IgG past two on S. aureus', () => {
  it('once S. aureus has its two IgG, a third can still be started: borrow another target in the next step (if you can pay for both)', () => {
    const s = newGame(LEVELS.findIndex((L) => L.id === 'knee')); s.energy = 999;
    const free = () => M.SITES.find((x) => x.index >= 0 && !nodeAt(s, x.id))!.id;
    expect(placeNode(s, free(), 'igg', ['saureus'])).toBe(true);
    expect(placeNode(s, free(), 'igg', ['saureus'])).toBe(true);
    const site = free();
    expect(buildCheck(s, site, 'igg', ['saureus']).ok).toBe(false); // S. aureus is full
    expect(iggBuildCheck(s, site).ok).toBe(true); // but the IgG button stays open
    s.energy = CONFIG.nodes.igg.cost + CONFIG.borrowTargetEnergy - 1;
    expect(iggBuildCheck(s, site).reason).toMatch(/borrow another/);
    s.energy = 999;
    expect(borrowTarget(s, 'spyogenes')).toBe(true);
    expect(placeNode(s, site, 'igg', ['spyogenes'])).toBe(true);
  });
});
