import { describe, it, expect } from 'vitest';
import { CONFIG } from '../src/config';
import * as M from '../src/level';
import { newGame, startWave, step, sendUnit, feverUp, nodeRange, pathogenPos, type State, type LymphNode } from '../src/sim';
import { onIggHit, onIgmHit, onLymphoKill, primeHit, degranulation, activate, activationLevel, activationBoost, tickImmune, noteKill, immuneOf, announce } from '../src/synergy';
import { mk, quiet, tick } from './players';

const S = CONFIG.synergy;
const hold = (p: { slow: number; slowT: number }) => { p.slow = 1e-6; p.slowT = 1e9; };
/** A game in its first wave, emptied: no pathogens, no nodes. */
function bare(level = 0): State { const s = newGame(level); startWave(s); quiet(s); s.nodes = []; return s; }
/** A node of `type` at the first site of vessel v (or `site`), and how far along v its site is. */
function nodeAt(s: State, type: LymphNode['type'], site = M.SITES[0]): { n: LymphNode; at: number } {
  const n: LymphNode = { id: s.nextId++, site: site.id, vessel: site.vessel, type, cd: 1e9, flash: 0, targets: [], wavesFought: 0 };
  s.nodes.push(n);
  return { n, at: M.nearestOnVessel(M.VESSELS[site.vessel], site.anchor).s };
}

describe('Complement Cascade (IgG + Complement)', () => {
  it('an IgG strike on a pathogen with enough marks bursts it, spreads to marked neighbours only, and spends the marks', () => {
    const s = bare(), v = M.VESSEL_IDS[0];
    const o = mk(s, 'saureus', v, 200), a = mk(s, 'saureus', v, 240), b = mk(s, 'saureus', v, 230), far = mk(s, 'saureus', v, 600);
    o.cmp = 3; o.cmpT = 3; a.cmp = 2; a.cmpT = 3; far.cmp = 4; far.cmpT = 3;
    const [ho, ha, hb, hf] = [o.hp, a.hp, b.hp, far.hp];
    onIggHit(s, o);
    expect(o.hp).toBeCloseTo(ho - S.cascade.burst * 3, 5);
    expect(a.hp).toBeCloseTo(ha - S.cascade.spread * 2, 5);
    expect(b.hp).toBe(hb); expect(far.hp).toBe(hf);
    expect(o.cmp).toBeUndefined(); expect(a.cmp).toBeUndefined(); expect(far.cmp).toBe(4);
    expect(s.stats.combos?.cascade).toBe(1);
    expect(immuneOf(s).act).toBe(S.gain.cascade);
  });
  it('needs enough marks', () => {
    const s = bare(), o = mk(s, 'saureus', M.VESSEL_IDS[0], 200); o.cmp = S.cascade.marks - 1; o.cmpT = 3;
    const h = o.hp; onIggHit(s, o); expect(o.hp).toBe(h); expect(s.stats.combos?.cascade).toBeUndefined();
  });
  it('carries on from what it kills, but only so deep, and catches each pathogen once', () => {
    const s = bare(), v = M.VESSEL_IDS[0];
    const o = mk(s, 'saureus', v, 100); o.cmp = 4; o.cmpT = 3;
    const line = Array.from({ length: 10 }, (_, i) => { const p = mk(s, 'saureus', v, 160 + i * 60); p.hp = 1; p.cmp = 1; p.cmpT = 3; return p; });
    onIggHit(s, o);
    // each kill passes it one step on (60 apart, inside the 80 reach): depth steps in all
    expect(line.filter((p) => p.hp <= 0).length).toBe(S.cascade.depth);
    expect(line.filter((p) => p.hp > 0).every((p) => p.hp === 1)).toBe(true);
  });
});

describe('Agglutination (IgM + Complement)', () => {
  it('binds a clump round a marked pathogen: they stop and share the blow; then the node waits', () => {
    const s = bare(), v = M.VESSEL_IDS[0], { n } = nodeAt(s, 'igm');
    const p = mk(s, 'ecoli', v, 200), a = mk(s, 'ecoli', v, 230), b = mk(s, 'ecoli', v, 180); // (staph's clot shield would soak part of it)
    p.cmp = 2; p.cmpT = 3;
    const ha = a.hp;
    onIgmHit(s, p, 10, n.id);
    for (const q of [a, b]) { expect(q.hold).toBeLessThanOrEqual(S.agglut.hold); expect(q.holdT).toBeGreaterThan(0); }
    expect(a.hp).toBeCloseTo(ha - 10 * S.agglut.share, 5);
    expect(s.stats.combos?.agglut).toBe(1);
    onIgmHit(s, p, 10, n.id); expect(s.stats.combos?.agglut).toBe(1); // cooling down
  });
  it('takes a clump: one pathogen alone is not bound', () => {
    const s = bare(), { n } = nodeAt(s, 'igm'), p = mk(s, 'saureus', M.VESSEL_IDS[0], 200); p.cmp = 3; p.cmpT = 3;
    onIgmHit(s, p, 10, n.id); expect(s.stats.combos?.agglut).toBeUndefined(); expect(p.holdT ?? 0).toBe(0);
  });
});

describe('Immune Net (IgA + Neutrophil)', () => {
  it('a neutrophil engulfing an IgA-slowed bacterium sweeps up the slowed one beside it, and lives on', () => {
    const s = bare(), v = M.VESSEL_IDS[0], end = M.VESSELS[v].length;
    const a = mk(s, 'saureus', v, end - 120), b = mk(s, 'saureus', v, end - 140), loose = mk(s, 'saureus', v, end - 125);
    for (const p of [a, b, loose]) hold(p);
    a.netT = 1e9; b.netT = 1e9; // slowed by an IgA; `loose` was not
    expect(sendUnit(s, 'neutrophil', v)).toBe(true);
    tick(s, 3);
    expect(a.hp).toBeLessThanOrEqual(0); expect(b.hp).toBeLessThanOrEqual(0);
    expect(s.stats.combos?.net).toBe(1);
  });
  it('the net catches up to two bacteria close by, coated ones first, uncoated ones too', () => {
    const s = bare(), v = M.VESSEL_IDS[0], end = M.VESSELS[v].length;
    const a = mk(s, 'saureus', v, end - 120), b = mk(s, 'saureus', v, end - 140), loose = mk(s, 'saureus', v, end - 125), third = mk(s, 'saureus', v, end - 150);
    for (const p of [a, b, loose, third]) hold(p);
    a.netT = 1e9; // only the one it meets is coated
    expect(sendUnit(s, 'neutrophil', v)).toBe(true);
    tick(s, 3);
    // (the first net takes three; since 2026-12-26 the neutrophil goes on, so its next takes the one left)
    expect([a, b, loose, third].filter((p) => p.hp <= 0).length).toBe(4); expect(s.stats.comboBest?.net).toBe(1 + S.net.extra);
  });
  it('coated bacteria round the one engulfed spring the net too; with no coating anywhere there is none', () => {
    for (const coated of [true, false]) {
      const s = bare(), v = M.VESSEL_IDS[0], end = M.VESSELS[v].length;
      const a = mk(s, 'saureus', v, end - 120), b = mk(s, 'saureus', v, end - 140);
      for (const p of [a, b]) hold(p);
      if (coated) b.netT = 1e9;
      sendUnit(s, 'neutrophil', v); tick(s, 3);
      expect(s.stats.combos?.net).toBe(coated ? 1 : undefined);
      expect(b.hp <= 0).toBe(coated);
    }
  });
  it('an IgA hit coats a bacterium for a few seconds, longer than a short slow', () => {
    const s = bare(), p = mk(s, 'saureus', M.VESSEL_IDS[0], 200);
    primeHit(p, 'iga', 1.5); expect(p.netT).toBe(S.net.coat);
    primeHit(p, 'iga', S.net.coat + 4); expect(p.netT).toBe(S.net.coat + 4);
  });
});

describe('Antiviral Cascade (Interferon + Lymphocyte)', () => {
  it('a kill inside an interferon field ripples on to the viruses in the field', () => {
    const s = bare(1), site = M.SITES[0], { at } = nodeAt(s, 'ifn', site), v = site.vessel;
    const dead = mk(s, 'virus', v, at), x = mk(s, 'virus', v, at + 20), y = mk(s, 'virus', v, at + 40);
    for (const p of [dead, x, y]) hold(p);
    dead.hp = 0;
    onLymphoKill(s, dead);
    expect(x.hp).toBeLessThanOrEqual(0); expect(y.hp).toBeLessThanOrEqual(0);
    expect(s.stats.combos?.antiviral).toBe(1);
  });
  it('once started in a field, the ripple carries on to viruses close by outside it', () => {
    const s = bare(1), site = M.SITES[0], { n, at } = nodeAt(s, 'ifn', site), v = site.vessel, ves = M.VESSELS[v];
    // the field's edge along the vessel, and a virus just past it
    let d = at; while (d < ves.length && M.dist(site, M.pointAt(ves, d)) <= nodeRange(s, n)) d += 2;
    const dead = mk(s, 'virus', v, d - 30), out = mk(s, 'virus', v, d + 30);
    for (const p of [dead, out]) hold(p);
    expect(M.dist(site, pathogenPos(out))).toBeGreaterThan(nodeRange(s, n));
    dead.hp = 0;
    onLymphoKill(s, dead);
    expect(out.hp).toBeLessThanOrEqual(0); expect(s.stats.combos?.antiviral).toBe(1);
  });
  it('a lymphocyte sent up a vessel with an interferon is primed by its field, and ripples on wherever it meets the viruses', () => {
    for (const field of [false, true]) {
      const s = bare(1), site = [...M.SITES].filter((x) => M.VESSELS[x.vessel]).sort((a, b) => b.at - a.at)[0], v = site.vessel; if (field) nodeAt(s, 'ifn', site);
      const far = [60, 90, 120].map((d) => { const p = mk(s, 'virus', v, d); hold(p); return p; });
      expect(M.dist(site, pathogenPos(far[2]))).toBeGreaterThan(CONFIG.nodes.ifn.range * 1.2);
      s.energy = 500; expect(sendUnit(s, 'lymphocyte', v)).toBe(true); s.cells[0].left = 1; tick(s, 12);
      expect(far.filter((p) => p.hp <= 0).length).toBe(field ? 3 : 1); expect(s.stats.combos?.antiviral ?? 0).toBe(field ? 1 : 0);
    }
  });
  it('does nothing outside a field', () => {
    const s = bare(1), v = M.VESSEL_IDS[0], dead = mk(s, 'virus', v, 100), x = mk(s, 'virus', v, 110); dead.hp = 0;
    onLymphoKill(s, dead); expect(x.hp).toBeGreaterThan(0);
  });
});

describe('Mass Degranulation (IgE + Mast cell)', () => {
  it('bursts harder and wider by an IgE-struck pathogen, then cools down', () => {
    const s = bare(), p = mk(s, 'saureus', M.VESSEL_IDS[0], 200); p.igeT = 2;
    const q = { x: 0, y: 0 }; Object.assign(q, (s.pathogens[0] && { ...M.pointAt(M.VESSELS[p.vessel], p.s) }));
    const d = degranulation(s, q, 90);
    expect(d.k).toBe(S.degran.damage); expect(d.reach).toBe(S.degran.reach); expect(d.stun).toBe(S.degran.stun);
    expect(degranulation(s, q, 90).k).toBe(1);
    expect(s.stats.combos?.degran).toBe(1);
  });
  it('a plain burst stays plain', () => {
    const s = bare(), p = mk(s, 'saureus', M.VESSEL_IDS[0], 200);
    expect(degranulation(s, M.pointAt(M.VESSELS[p.vessel], p.s), 90).k).toBe(1);
  });
  it('a burst in the reach of an IgE node that has just struck degranulates, even with no marked pathogen left (the IgE so often kills what it marks)', () => {
    const s = bare(), { n } = nodeAt(s, 'ige'), site = M.siteById(n.site), at = { x: site.x + 40, y: site.y };
    n.struckAt = s.time;
    expect(degranulation(s, at, 90).k).toBe(S.degran.damage);
  });
  it('the IgE arms it only for a few seconds, and only in its reach', () => {
    const s = bare(), { n } = nodeAt(s, 'ige'), site = M.siteById(n.site);
    n.struckAt = s.time - S.degran.armed - 0.1;
    expect(degranulation(s, { x: site.x, y: site.y }, 90).k).toBe(1);
    n.struckAt = s.time;
    expect(degranulation(s, { x: site.x + nodeRange(s, n) + 5, y: site.y }, 90).k).toBe(1);
  });
  it('a degranulation pays back part of the mast cell\'s price; a plain burst pays nothing', () => {
    const s = bare(), p = mk(s, 'saureus', M.VESSEL_IDS[0], 200), q = M.pointAt(M.VESSELS[p.vessel], p.s);
    const e0 = s.energy; degranulation(s, q, 90); expect(s.energy).toBe(e0);
    p.igeT = 2; degranulation(s, q, 90);
    expect(s.energy).toBe(e0 + Math.round(CONFIG.mastCell.energy * S.degran.refund));
    expect(S.degran.refund).toBeGreaterThan(0);
  });
  it('IgE strikes in a wave record when the node struck', () => {
    const s = newGame(0); s.nodes = [];
    const site = M.SITES.find((x) => x.vessel === M.VESSEL_IDS[0])!;
    s.nodes.push({ id: s.nextId++, site: site.id, vessel: site.vessel, type: 'ige', cd: 0, flash: 0, targets: [], wavesFought: 0 });
    startWave(s);
    for (let t = 0; t < 40 && s.phase === 'combat' && s.nodes[0].struckAt === undefined; t += 1 / 60) step(s, 1 / 60);
    expect(s.nodes[0].struckAt).toBeDefined();
  });
});

describe('Immune activation and the cytokine storm', () => {
  it('heightens, then storms, hurting the organ but never taking its last health; it decays', () => {
    const s = bare();
    expect(activationLevel(s)).toBe('calm'); expect(activationBoost(s)).toBe(1);
    activate(s, S.activation.heightened); expect(activationLevel(s)).toBe('heightened'); expect(activationBoost(s)).toBe(S.activation.heightenedDamage);
    activate(s, 100); expect(immuneOf(s).act).toBe(100); expect(activationBoost(s)).toBe(S.activation.stormDamage);
    const hp = s.heartHp; immuneOf(s).stormT = 0; tickImmune(s, 1 / 60);
    expect(s.heartHp).toBe(hp - 1); expect(s.stats.stormLoss).toBe(1);
    s.heartHp = 1; immuneOf(s).act = 100; immuneOf(s).stormT = 0; tickImmune(s, 1 / 60); expect(s.heartHp).toBe(1);
    immuneOf(s).act = 50; tickImmune(s, 2); expect(immuneOf(s).act).toBeCloseTo(50 - 2 * S.activation.decay, 5);
  });
  it('fever rouses it', () => {
    const s = bare(); expect(feverUp(s)).toBe(true); expect(immuneOf(s).act).toBe(S.fever);
  });
  it('starts calm each wave', () => {
    const s = newGame(0); activate(s, 90); startWave(s); expect(immuneOf(s).act).toBe(0);
  });
});

describe('The kill combo', () => {
  it('counts kills close together, keeps the best, and lapses', () => {
    const s = bare(), p = mk(s, 'saureus', M.VESSEL_IDS[0], 100);
    for (let i = 0; i < 4; i++) noteKill(s, p, 'node');
    expect(immuneOf(s).combo).toBe(4); expect(s.stats.bestCombo).toBe(4);
    tickImmune(s, S.combo.window + 0.1); expect(immuneOf(s).combo).toBe(0);
    noteKill(s, p, 'node'); expect(immuneOf(s).combo).toBe(1); expect(s.stats.bestCombo).toBe(4);
  });
  it('announces its milestones, but not twice in a few seconds', () => {
    const s = bare(), p = mk(s, 'saureus', M.VESSEL_IDS[0], 100);
    const first = Number(Object.keys(S.combo.words)[0]);
    for (let i = 0; i < first; i++) noteKill(s, p, 'node');
    expect(s.fx.announce?.text).toBe(S.combo.words[first]);
  });
});

describe('Rare words stay rare', () => {
  it('a once-an-organ word is said once, and every word waits its gap', () => {
    const s = bare(), said = () => s.fx.announce?.text ?? null;
    announce(s, 'Against All Odds', true, true); expect(s.fx.announce?.text).toBe('Against All Odds');
    s.time += S.announceGap + 1; s.fx.announce = null;
    announce(s, 'Against All Odds', true, true); expect(s.fx.announce).toBeNull();
    announce(s, 'Immune Surge'); expect(said()).toBe('Immune Surge');
    announce(s, 'Cytokine Storm'); expect(said()).toBe('Immune Surge'); // too soon
  });
});

describe('Bounded and repeatable', () => {
  it('a whole wave with every combination in reach plays out the same twice', () => {
    const run = () => { const s = newGame(2); startWave(s); for (let i = 0; i < 60 * 40 && s.phase === 'combat'; i++) step(s, 1 / 60); return [s.heartHp, s.killed, s.leaked, JSON.stringify(s.stats.combos ?? {})]; };
    expect(run()).toEqual(run());
  });
});

describe('the build ring\'s combination preview', () => {
  it('finds both sides of every combination: a node kind by its short name, or a cell by its name', async () => {
    const { COMBOS, COMBO_IDS } = await import('../src/synergy');
    const { CONFIG, NODE_TYPES } = await import('../src/config');
    const { UNITS, unitName } = await import('../src/sim');
    for (const id of COMBO_IDS) {
      for (const side of COMBOS[id].pair.split(' + ')) {
        const node = NODE_TYPES.find((k) => CONFIG.nodes[k].short === side);
        const unit = UNITS.find((u) => unitName(u).toLowerCase() === side.toLowerCase());
        expect(node ?? unit, `${id}: ${side}`).toBeTruthy();
      }
    }
  });
});

describe('the cytokine storm\'s banner', () => {
  it('reads its gain and cost from the numbers the storm runs on', async () => {
    const { stormLine } = await import('../src/synergy');
    const s = newGame(0);
    const A = CONFIG.synergy.activation;
    expect(stormLine(s)).toBe(`Every defence +${Math.round((A.stormDamage - 1) * 100)}% damage · the heart loses 1 health every ${A.stormEvery} s`);
    s.perks = { ...s.perks, stormEvery: 1.5, actDamage: 0.05 };
    expect(stormLine(s)).toContain(`+${Math.round((A.stormDamage + 0.05 - 1) * 100)}% damage`);
    expect(stormLine(s)).toContain(`every ${A.stormEvery * 1.5} s`);
  });
});
