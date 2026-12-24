// What each kind of node learns as it evolves (CONFIG.evolve): one ability at its second form, one more at its third,
// beside the damage and reach every kind gains.
import { describe, it, expect } from 'vitest';
import { CONFIG, NODE_TYPES, type BacteriumType, type NodeType } from '../src/config';
import * as M from '../src/level';
import { newGame, startWave, step, resumeGame, levelUpPrice, igeLife, pathogenPos, boostersOf, type LymphNode, type Pathogen, type State } from '../src/sim';
import { inspectHtml } from '../src/inspect';
import { snapshot, type RunSave } from '../src/career';
import { mk, quiet } from './players';

const V0 = M.VESSEL_IDS[0], E = CONFIG.evolve;
const SITES0 = M.SITES.filter((x) => x.vessel === V0 && x.index >= 0);
/** A node of a kind at a form, stood on a site of the first vessel (whatever the organ would let a player build). */
function stand(s: State, type: NodeType, lv: 1 | 2 | 3, site = SITES0[1], targets: BacteriumType[] = ['ecoli']): LymphNode {
  const n: LymphNode = { id: s.nextId++, site: site.id, vessel: site.vessel, type, cd: 0, flash: 0, targets: type === 'igg' ? targets : [], wavesFought: 0, ...(lv > 1 ? { level: lv as 2 | 3 } : {}) };
  s.nodes.push(n); return n;
}
/** How far along the first vessel the point nearest a site lies. */
const beside = (site = SITES0[1]) => M.nearestOnVessel(M.VESSELS[V0], site.anchor).s;
/** A wave running with nothing in it but what the test puts there (and something far off that keeps it going). */
function wave(): State {
  const s = newGame(0); s.nodes = []; startWave(s); quiet(s);
  pin(mk(s, 'ecoli', M.VESSEL_IDS[2], 5)); return s;
}
/** Stood still, and all but unkillable. */
function pin(p: Pathogen, hp = 1e6) { p.hp = p.maxHp = hp; p.slow = 1e-9; p.slowT = 1e9; delete p.divideT; return p; }
const run = (s: State, sec: number, each?: () => void) => { for (let k = 0; k < Math.round(sec * 60); k++) { step(s, 1 / 60); each?.(); } };
/** Every shot fired over some seconds, by the instant it was fired: the pathogens each volley went for. */
function volleys(s: State, sec: number, n?: LymphNode): number[][] {
  const seen = new Set<object>(), out: number[][] = [];
  run(s, sec, () => { const now = s.shots.filter((x) => !seen.has(x) && (!n || x.nodeId === n.id)); for (const x of now) seen.add(x); if (now.length) out.push(now.map((x) => x.targetId)); });
  return out;
}

describe('IgM: every third shot is a volley', () => {
  const fire = (lv: 1 | 2 | 3, foes: number) => {
    const s = wave(); stand(s, 'igm', lv); for (let i = 0; i < foes; i++) pin(mk(s, 'ecoli', V0, beside() - i * 14));
    return volleys(s, CONFIG.nodes.igm.cooldown * 9 - 0.2);
  };
  it('its first form strikes one at a time; its second strikes two every third shot; its third up to four', () => {
    expect(fire(1, 6).map((v) => v.length)).toEqual([1, 1, 1, 1, 1, 1, 1, 1, 1]);
    expect(fire(2, 6).map((v) => v.length)).toEqual([1, 1, 2, 1, 1, 2, 1, 1, 2]);
    expect(fire(3, 6).map((v) => v.length)).toEqual([1, 1, 4, 1, 1, 4, 1, 1, 4]);
  });
  it('each star of a volley goes for a different pathogen, and one alone is struck once', () => {
    for (const v of fire(3, 6)) expect(new Set(v).size).toBe(v.length);
    expect(fire(3, 1).every((v) => v.length === 1)).toBe(true);
    expect(fire(3, 3).map((v) => v.length)).toEqual([1, 1, 3, 1, 1, 3, 1, 1, 3]);
  });
});

describe('IgG: it zeroes in, then has the last word', () => {
  /** What each of its hits takes off, one after another. */
  const hits = (lv: 1 | 2 | 3, n = 8) => {
    const s = wave(); stand(s, 'igg', lv); const p = pin(mk(s, 'ecoli', V0, beside()));
    const out: number[] = []; let was = p.hp;
    run(s, CONFIG.nodes.igg.cooldown * n, () => { if (p.hp < was) { out.push(was - p.hp); was = p.hp; } });
    return out;
  };
  it('from its second form each hit in a row on the same pathogen is harder, up to a limit', () => {
    const a = hits(1), b = hits(2);
    expect(a.every((d) => Math.abs(d - a[0]) < 1e-6)).toBe(true);
    expect(b[0]).toBeCloseTo(a[0] * CONFIG.nodeLevels.damage[1], 5);
    b.forEach((d, i) => expect(d / b[0], `hit ${i + 1}`).toBeCloseTo(1 + Math.min(E.igg.max, E.igg.per * i), 5));
    expect(b[b.length - 1] / b[0]).toBeCloseTo(1 + E.igg.max, 5);
  });
  it('a new target starts it over', () => {
    const s = wave(); stand(s, 'igg', 2); const p = pin(mk(s, 'ecoli', V0, beside()));
    run(s, CONFIG.nodes.igg.cooldown * 5); p.hp = 0;
    const q = pin(mk(s, 'ecoli', V0, beside() - 5)); let first = 0; run(s, 2, () => { if (!first && q.hp < q.maxHp) first = q.maxHp - q.hp; });
    expect(first).toBeCloseTo(CONFIG.nodes.igg.damage * CONFIG.iggMatch.target * CONFIG.nodeLevels.damage[1], 5);
  });
  it('its third form finishes what it is aimed at when a hit leaves it under a third of its health', () => {
    const after = (lv: 2 | 3, type: 'ecoli' | 'spneumo' | 'meningo', left: number, targets: BacteriumType[] = ['ecoli']) => {
      const s = wave(); stand(s, 'igg', lv, SITES0[1], targets); const p = pin(mk(s, type, V0, beside()), 1000); p.bleb = false; p.blebT = 99;
      p.hp = 1000 * left; const h = p.hp; run(s, 1, () => { if (p.hp < h && !after0) after0 = [Math.max(0, p.hp)]; }); const r = after0![0]; after0 = undefined; return r;
    };
    let after0: number[] | undefined;
    expect(after(3, 'ecoli', 0.34)).toBe(0); expect(after(3, 'ecoli', 0.4)).toBeGreaterThan(0);
    expect(after(2, 'ecoli', 0.34)).toBeGreaterThan(0);
    expect(after(3, 'spneumo', 0.3)).toBeGreaterThan(0); // (not what it is aimed at)
    expect(after(3, 'meningo', 0.3, ['nmening'])).toBeGreaterThan(0); expect(after(3, 'meningo', 0.11, ['nmening'])).toBe(0); // (a boss: under a tenth)
  });
});

describe('IgA: a strand, then a web', () => {
  const slowed = (lv: 1 | 2 | 3) => {
    const s = wave(); stand(s, 'iga', lv); const at = beside();
    const foes = [0, 30, E.iga.radius - 5, E.iga.radius + 14, 160].map((d) => { const p = mk(s, 'ecoli', V0, at - d); p.hp = p.maxHp = 1e6; delete p.divideT; return p; });
    run(s, 0.6); return foes.map((p) => p.slowT > 0);
  };
  it('its slow takes one more pathogen close to its target from the second form, and every one close to it from the third', () => {
    expect(slowed(1).filter(Boolean).length).toBe(1);
    expect(slowed(2)).toEqual([true, true, false, false, false]);
    expect(slowed(3)).toEqual([true, true, true, false, false]);
  });
});

describe('IgE: it bursts, lasts longer, and blazes at the end', () => {
  it('from its second form each hit bursts on the pathogens close by', () => {
    const lost = (lv: 1 | 2 | 3) => {
      const s = wave(); stand(s, 'ige', lv); const at = beside(), foes = [0, 40, 200].map((d) => pin(mk(s, 'ecoli', V0, at - d)));
      run(s, 0.7); return foes.map((p) => p.maxHp - p.hp);
    };
    expect(lost(1)[1]).toBe(0);
    const b = lost(2); expect(b[0]).toBeGreaterThan(0); expect(b[1] / b[0]).toBeCloseTo(E.ige.burst, 5); expect(b[2]).toBe(0);
  });
  it('each evolution adds a wave to its life', () => {
    const s = wave(), n = stand(s, 'ige', 1), base = igeLife(s, n);
    n.level = 2; expect(igeLife(s, n)).toBe(base + 1); n.level = 3; expect(igeLife(s, n)).toBe(base + 2);
    expect(igeLife(s)).toBe(base);
  });
  it('its third form strikes twice as fast in its last wave, and only then', () => {
    const shots = (lv: 2 | 3, fought: number) => { const s = wave(), n = stand(s, 'ige', lv); n.wavesFought = fought; pin(mk(s, 'ecoli', V0, beside())); return volleys(s, 6).length; };
    const s0 = wave(), last = igeLife(s0, stand(s0, 'ige', 3)) - 1;
    expect(shots(3, 0)).toBe(7); expect(shots(3, last)).toBeGreaterThanOrEqual(13); expect(shots(2, last - 1)).toBe(7);
  });
});

describe('Interferon: the alarm, then the cordon', () => {
  it('from its second form no virus its field has touched splits again', () => {
    const count = (lv: 1 | 2) => {
      const s = wave(); stand(s, 'ifn', lv); const p = mk(s, 'virus', V0, beside() - 40); p.hp = p.maxHp = 1e6; p.divideT = 0.5;
      run(s, 1.2); return s.pathogens.filter((x) => x.type === 'virus').length;
    };
    expect(count(1)).toBe(2); expect(count(2)).toBe(1);
  });
  it('a Mother virus sheds nothing while it is inside, and sheds again once out', () => {
    const s = wave(), n = stand(s, 'ifn', 2); pin(mk(s, 'flu', V0, beside()));
    run(s, 6); expect(s.pathogens.filter((x) => x.type === 'virus').length).toBe(0);
    s.nodes = s.nodes.filter((x) => x !== n); run(s, 6); expect(s.pathogens.filter((x) => x.type === 'virus').length).toBeGreaterThan(0);
  });
  it('its third form holds each virus still a moment as it enters, once', () => {
    const held = (lv: 2 | 3, type: 'virus' | 'ecoli' = 'virus') => {
      const s = wave(); stand(s, 'ifn', lv); const p = mk(s, type, V0, beside() - 40); p.hp = p.maxHp = 1e6; delete p.divideT;
      // (still: under a twentieth of its free pace)
      let still = 0, was = p.s; run(s, 4, () => { if (p.s - was < CONFIG.pathogens[type].speed / 60 / 20) still += 1 / 60; was = p.s; }); return still;
    };
    expect(held(2)).toBeLessThan(0.1); expect(held(3)).toBeGreaterThan(E.ifn.hold - 0.1); expect(held(3)).toBeLessThan(E.ifn.hold + 0.2);
    expect(held(3, 'ecoli')).toBeLessThan(0.1);
  });
});

describe('Complement: a double bite, then an open pore', () => {
  it('from its second form each hit leaves two marks', () => {
    const marks = (lv: 1 | 2) => { const s = wave(); stand(s, 'cmp', lv); const p = pin(mk(s, 'ecoli', V0, beside())); run(s, 0.4); return p.cmp; };
    expect(marks(1)).toBe(1); expect(marks(2)).toBe(2);
  });
  it('a full set of its third form opens a pore: the pathogen bleeds while the marks last', () => {
    const lost = (lv: 2 | 3, type: 'ecoli' | 'colony' = 'ecoli') => {
      const s = wave(), n = stand(s, 'cmp', lv), p = pin(mk(s, type, V0, beside()), 1000);
      let k = 0; while ((p.cmp ?? 0) < 4 && k++ < 600) step(s, 1 / 60);
      s.nodes = s.nodes.filter((x) => x === n); n.cd = 99; s.shots.length = 0; const h = p.hp; run(s, 1); return (h - p.hp) / p.maxHp;
    };
    expect(lost(2)).toBe(0); expect(lost(3)).toBeCloseTo(E.cmp.bleed, 3); expect(lost(3, 'colony')).toBeCloseTo(E.cmp.bossBleed, 3);
  });
});

describe('IgD: held fire, then the beat', () => {
  /** Two IgMs beside a virus one hit from death and a second one behind it: which each of them shoots at first. */
  const first = (lv: 1 | 2) => {
    const s = wave(); const d = stand(s, 'igd', lv, SITES0[2]), a = stand(s, 'igm', 1, SITES0[1]), b = stand(s, 'igm', 1, SITES0[2]);
    for (const n of [a, b]) expect(boostersOf(s, n)).toContain(d);
    const at = (beside(SITES0[1]) + beside(SITES0[2])) / 2, weak = pin(mk(s, 'virus', V0, at + 6)), next = pin(mk(s, 'virus', V0, at - 6)); weak.hp = 8;
    step(s, 1 / 60); return s.shots.filter((x) => x.nodeId === a.id || x.nodeId === b.id).map((x) => (x.targetId === weak.id ? 'weak' : x.targetId === next.id ? 'next' : '?')).sort();
  };
  it('from its second form the nodes in its reach waste no shot on a pathogen that is already as good as dead', () => {
    expect(first(1)).toEqual(['weak', 'weak']); expect(first(2)).toEqual(['next', 'weak']);
  });
  it('its third form beats time: every few seconds each node in its reach fires at once', () => {
    const s = wave(); stand(s, 'igd', 3, SITES0[2]); const a = stand(s, 'igm', 1, SITES0[1]), b = stand(s, 'igg', 1, SITES0[2]);
    for (const site of [SITES0[1], SITES0[2]]) pin(mk(s, 'ecoli', V0, beside(site)));
    a.cd = 0.3; b.cd = 0.7; const seen = new Set<object>(); let together = 0, extra = 0;
    run(s, E.igd.beat * 2 + 0.5, () => {
      const now = s.shots.filter((x) => !seen.has(x)); for (const x of now) seen.add(x);
      if (new Set(now.map((x) => x.nodeId)).size === 2) together++; extra += now.length;
    });
    expect(together).toBeGreaterThanOrEqual(2);
    const t = E.igd.beat * 2 + 0.5; expect(extra).toBeGreaterThanOrEqual(Math.floor((t - 0.3) / 0.9) + Math.floor((t - 0.7) / 0.8) + 4);
  });
});

describe('Holding still', () => {
  it('a momentary hold ends when it should, though an IgA goes on slowing what was held', () => {
    const s = wave(); const cmp = stand(s, 'cmp', 1, SITES0[0]); stand(s, 'igm', 1, SITES0[1]); const iga = stand(s, 'iga', 1, SITES0[1]);
    const at = beside(SITES0[1]), foes = [0, 25].map((d) => { const p = mk(s, 'ecoli', V0, at - d); p.hp = p.maxHp = 1e6; delete p.divideT; p.cmp = 3; p.cmpT = 99; p.cmpNode = cmp.id; return p; });
    cmp.cd = 1e9; iga.cd = 0;
    let k = 0; while (!(s.stats.combos?.agglut) && k++ < 300) step(s, 1 / 60);
    expect(s.stats.combos?.agglut).toBe(1);
    s.nodes.filter((n) => n.type === 'igm').forEach((n) => { n.cd = 1e9; });
    run(s, CONFIG.synergy.agglut.for + 0.3); const from = foes[0].s; run(s, 1);
    // (slowed by the IgA to two-fifths of its speed, not held at a twelfth of it)
    expect(foes[0].s - from).toBeGreaterThan(CONFIG.pathogens.ecoli.speed * CONFIG.nodes.iga.slow! * 0.8);
  });
});

describe('Slowing gives no extra time to split', () => {
  it('a slowed bacterium splits later, by as much as it is slowed: at the same place on its way, not further out', () => {
    const splitsAt = (slow: number) => {
      const s = wave(), p = mk(s, 'saureus', V0, 0); p.hp = p.maxHp = 1e6; p.divideT = 2; p.slow = slow; p.slowT = 1e9; p.side = 0;
      let k = 0; while (s.pathogens.filter((x) => x.type === 'saureus').length < 2 && k++ < 60 * 30) step(s, 1 / 60); return { t: k / 60, s: p.s };
    };
    const free = splitsAt(1), slowed = splitsAt(0.4);
    expect(free.t).toBeCloseTo(2, 1); expect(slowed.t).toBeCloseTo(5, 1); expect(Math.abs(slowed.s - free.s)).toBeLessThan(6);
  });
});

describe('What a pathogen\'s own card says of it', () => {
  it('that it is held, that it bleeds, how far it is slowed, and when it will really split', () => {
    const s = wave(), p = mk(s, 'saureus', V0, 200), card = () => inspectHtml(s, p);
    p.divideT = 4; expect(card()).toContain('Divides in 4 s'); expect(card()).not.toMatch(/Bleeding|Held still|slowed/);
    p.slow = 0.4; p.slowT = 2; expect(card()).toContain('slowed to 40%'); expect(card()).toContain('Divides in 10 s');
    p.cmp = 4; p.cmpT = 2; p.cmpLv = 3; expect(card()).toContain('Bleeding'); p.cmpLv = 2; expect(card()).not.toContain('Bleeding');
    p.hold = 0.02; p.holdT = 1; expect(card()).toContain('Held still');
  });
});

describe('What an evolution costs', () => {
  it('about half the price of the node, then a little more than its price again; never more than it cost before, so older defences still stand', () => {
    for (const t of NODE_TYPES) {
      const [, a, b] = CONFIG.nodeLevels.energy[t], price = CONFIG.nodes[t].cost;
      expect(a, t).toBeLessThanOrEqual(35); expect(b, t).toBeLessThanOrEqual(85);
      expect(a / price, t).toBeGreaterThan(0.4); expect(a / price, t).toBeLessThan(0.6); expect(b / price, t).toBeGreaterThan(1); expect(b / price, t).toBeLessThan(1.3);
      expect(levelUpPrice({ type: t })).toBe(a); expect(levelUpPrice({ type: t, level: 2 })).toBe(b); expect(levelUpPrice({ type: t, level: 3 })).toBe(0);
    }
  });
});

describe('Evolved nodes in a saved game', () => {
  /** A wave played to its end (or half a minute more than any takes), with what came of it. */
  const play = (s: State) => { startWave(s); let k = 0; for (; k < 60 * 240 && s.phase === 'combat'; k++) step(s, 1 / 60); return [s.phase, s.wave, `${k} steps`, s.killed, s.leaked, s.heartHp, s.energy, s.nodes.map((n) => n.dealt ?? 0)]; };
  const defended = () => { const s = newGame(0, undefined, 7); s.nodes = []; NODE_TYPES.forEach((t, i) => { for (const [j, v] of M.VESSEL_IDS.entries()) { const L = M.SITES.filter((x) => x.vessel === v && x.index >= 0), at = L[i + j]; if (at) stand(s, t, i % 2 ? 3 : 2, at, ['saureus']); } }); return s; };
  it('a defence saved between waves and loaded again plays the next wave exactly as the game that went on', () => {
    const on = defended(); play(on); play(on);
    const back = resumeGame(JSON.parse(JSON.stringify(snapshot(on))) as RunSave);
    expect(back.nodes.map((n) => [n.site, n.type, n.level])).toEqual(on.nodes.map((n) => [n.site, n.type, n.level]));
    back.rng = on.rng; // (the dice are thrown afresh in a game loaded again, evolved nodes or not)
    for (const s of [on, back]) { s.nodes.forEach((n) => { n.dealt = 0; }); s.killed = 0; s.leaked = 0; }
    expect(play(back)).toEqual(play(on));
  });
  it('a node at its third form in a save from before the abilities were there has them when it is loaded', () => {
    const s = resumeGame({ ...(JSON.parse(JSON.stringify(snapshot(newGame(0)))) as RunSave), wave: 2, nodes: [{ site: SITES0[1].id, type: 'igm', targets: [], wavesFought: 1, level: 3, levelPaid: 120, cost: 70 }] as RunSave['nodes'] });
    startWave(s); quiet(s); for (let i = 0; i < 6; i++) pin(mk(s, 'ecoli', V0, beside() - 40 + i * 16));
    expect(Math.max(...volleys(s, 6).map((v) => v.length))).toBe(E.igm.strikes[2]);
  });
});

it('positions used above are what they are taken for (the first vessel has its sites, a hold away from one another)', () => {
  expect(SITES0.length).toBeGreaterThanOrEqual(3); const s = wave(); const p = mk(s, 'ecoli', V0, beside()); const q = pathogenPos(p), at = SITES0[1];
  expect(Math.hypot(q.x - at.x, q.y - at.y)).toBeLessThan(CONFIG.nodes.ifn.range);
});
