// Which sounds a fight asks for (src/soundEvents.ts), read from what the game shows: a kill heard for what died and
// what it paid, a heavy blow's thump, and the two kinds of node that throw nothing: an interferon heard while it has
// a virus to burn, an IgD as it lends its strength to a shot. And for what it was and where: a combination by its
// kind and how many it caught, the infection's own in a duel, a boss by its kind as it arrives, turns and falls, and
// everything on the map from the side of the map it happened on.
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { CONFIG, type PathogenType } from '../src/config';
import * as M from '../src/level';
import { newGame, startWave, strike, nodeRange, pathogenPos, type State, type LymphNode } from '../src/sim';
import { mk, quiet } from './players';

// (the stand-in for the sound notes each call, and beside it where on the map it was made: the place `heardAt` was
// given while it was made, 0 when none was)
const heard: [string, ...unknown[]][] = [], where: number[] = [];
let place = 0;
vi.mock('../src/sound', () => ({
  sfx: new Proxy({}, { get: (_, name: string) => (...args: unknown[]) => { heard.push([name, ...args]); where.push(place); } }),
  heardAt: (pan: number, make: () => void) => { const was = place; place = pan; try { make(); } finally { place = was; } },
}));
vi.mock('../src/haptics', () => ({ buzz: () => undefined, BUZZ: new Proxy({}, { get: () => 0 }) }));
import { playSounds, familyOf, panOf } from '../src/soundEvents';
import { COMBO_IDS, onLymphoKill } from '../src/synergy';
import { ATTACK_COMBO_IDS } from '../src/attackCombos';

const game = (): State => { const s = newGame(0); startWave(s); quiet(s); s.nodes = []; s.rings = []; s.shots = []; s.fx.strikes = []; return s; };
const stand = (s: State, site: M.Site, type: LymphNode['type']): LymphNode => { const n: LymphNode = { id: s.nextId++, site: site.id, vessel: site.vessel, type, cd: 1e9, flash: 0, targets: [], wavesFought: 0 }; s.nodes.push(n); return n; };
const names = () => heard.map((h) => h[0]);
const forget = () => { heard.length = 0; where.length = 0; };
/** Where the first call of a sound was made. */
const whereOf = (name: string) => where[heard.findIndex((h) => h[0] === name)];
beforeEach(forget);

describe('what a kill sounds like', () => {
  it('every pathogen in the game belongs to a family: bacteria, viruses, the infected cell, and the rest', () => {
    for (const type of Object.keys(CONFIG.pathogens) as PathogenType[]) expect(['bacterium', 'virus', 'cell', 'other'], type).toContain(familyOf(type));
    expect(familyOf('saureus')).toBe('bacterium'); expect(familyOf('virus')).toBe('virus'); expect(familyOf('infected')).toBe('cell'); expect(familyOf(undefined)).toBe('other');
  });
  it('a kill is heard for what died, and the energy it paid is heard with it; one that paid nothing has no tick', () => {
    const s = game(); playSounds(s, 0.016); heard.length = 0;
    s.rings.push({ x: 1, y: 1, r: 18, t: 0, dur: 0.5, kind: 'pop', ptype: 'virus', pay: 2 }); playSounds(s, 0.016);
    expect(heard.find((h) => h[0] === 'pop')?.[2]).toBe('virus'); expect(heard.find((h) => h[0] === 'energy')?.[1]).toBe(2);
    heard.length = 0; s.rings.push({ x: 1, y: 1, r: 18, t: 0, dur: 0.5, kind: 'pop', ptype: 'saureus' }); playSounds(s, 0.016);
    expect(heard.find((h) => h[0] === 'pop')?.[2]).toBe('bacterium'); expect(names()).not.toContain('energy');
    playSounds(s, 0.016); expect(names().filter((n) => n === 'pop'), 'each ring is heard once').toHaveLength(1);
  });
});

describe('what a blow sounds like', () => {
  it('the organ struck is heard as hard as it was struck: the share of its health the leak took goes with the cue', () => {
    const s = game(); playSounds(s, 0.016); heard.length = 0;
    s.rings.push({ x: 1, y: 1, r: 200, t: 0, dur: 0.6, kind: 'heart', w: 0.05, ptype: 'virus' }); playSounds(s, 0.016);
    expect(heard.find((h) => h[0] === 'hit')?.[1]).toBe(0.05);
    heard.length = 0; s.rings.push({ x: 1, y: 1, r: 200, t: 0, dur: 0.6, kind: 'heart', w: 0.25 }); playSounds(s, 0.016);
    expect(heard.find((h) => h[0] === 'hit')?.[1]).toBe(0.25);
  });
  it('a hit that lands asks for its thump by its weight (the share of health it really took)', () => {
    const s = game(); playSounds(s, 0.016); heard.length = 0;
    s.rings.push({ x: 1, y: 1, r: 9, t: 0, dur: 0.36, kind: 'nick', by: 'igm', w: 0.5 }); playSounds(s, 0.016);
    expect(heard.find((h) => h[0] === 'impact')?.[1]).toBe('heavy');
    heard.length = 0; s.rings.push({ x: 1, y: 1, r: 9, t: 0, dur: 0.36, kind: 'nick', by: 'igm', w: 0.01 }); playSounds(s, 0.016);
    expect(heard.find((h) => h[0] === 'impact')?.[1]).toBe('light');
  });
});

describe('the nodes that throw nothing are heard at their work', () => {
  it('an interferon as its ripple goes out over a virus in its reach; over bacteria alone, or nothing, it is silent', () => {
    const s = game(), site = M.wallsOf(M.ENTRY_IDS[0])[30], n = stand(s, site, 'ifn'); playSounds(s, 0.016); heard.length = 0;
    const ripple = () => { strike(s, 'ripple', n.id, 0, site.x, site.y, site.x, site.y, { r: nodeRange(s, n), lv: 1 }); playSounds(s, 0.016); };
    ripple(); expect(names()).not.toContain('fire');
    mk(s, 'saureus', site.vessel, site.at); ripple(); expect(names()).not.toContain('fire');
    mk(s, 'virus', site.vessel, site.at); ripple(); expect(heard.filter((h) => h[0] === 'fire').map((h) => h[1])).toEqual(['ifn']);
  });
  it('an IgD as it lends its strength to a shot', () => {
    const s = game(), site = M.wallsOf(M.ENTRY_IDS[0])[30], d = stand(s, site, 'igd'); playSounds(s, 0.016); heard.length = 0;
    strike(s, 'spark', d.id, 0, site.x, site.y, site.x + 60, site.y, { lv: 1 }); playSounds(s, 0.016);
    expect(heard.filter((h) => h[0] === 'fire').map((h) => h[1])).toEqual(['igd']);
  });
});

describe('what is heard is heard where it happened', () => {
  it('a place on the map is a place between the two sides: its left edge the left, its middle the middle, its right edge the right, and nothing beyond them', () => {
    expect(panOf(0)).toBe(-1); expect(panOf(M.W)).toBe(1); expect(panOf(M.W / 2)).toBe(0); expect(panOf(M.W * 0.25)).toBeCloseTo(-0.5, 9);
    expect(panOf(-50)).toBe(-1); expect(panOf(M.W * 2)).toBe(1);
  });
  it('a kill and the energy it paid, a blow and a cell lost are made where their rings are; the organ struck is in the middle, whichever side it lies on', () => {
    const s = game(); playSounds(s, 0.016); forget();
    s.rings.push({ x: M.W * 0.25, y: 1, r: 18, t: 0, dur: 0.5, kind: 'pop', ptype: 'virus', pay: 2 }); playSounds(s, 0.016);
    expect(whereOf('pop')).toBeCloseTo(-0.5, 9); expect(whereOf('energy')).toBeCloseTo(-0.5, 9);
    s.rings.push({ x: M.W, y: 1, r: 9, t: 0, dur: 0.36, kind: 'nick', by: 'igm', w: 0.5 }); playSounds(s, 0.016); expect(whereOf('impact')).toBe(1);
    s.rings.push({ x: M.W * 0.75, y: 1, r: 9, t: 0, dur: 0.4, kind: 'cellDown' }); playSounds(s, 0.016); expect(whereOf('cellLost')).toBeCloseTo(0.5, 9);
    s.rings.push({ x: M.W * 0.9, y: 1, r: 200, t: 0, dur: 0.6, kind: 'heart', w: 0.05 }); playSounds(s, 0.016); expect(whereOf('hit')).toBe(0);
  });
  it('a node\'s voice comes from where the node stands: its shot, an interferon\'s ripple, an IgD\'s spark', () => {
    const s = game(), site = M.wallsOf(M.ENTRY_IDS[0])[30], n = stand(s, site, 'igm'); playSounds(s, 0.016); forget();
    s.shots.push({ nodeId: n.id, type: 'igm', targets: [], power: 1, level: 1, vessel: site.vessel, x: site.x + 40, y: site.y, sx: site.x, sy: site.y } as unknown as State['shots'][number]); playSounds(s, 0.016);
    expect(heard.filter((h) => h[0] === 'fire').map((h) => h[1])).toEqual(['igm']); expect(whereOf('fire')).toBeCloseTo(panOf(site.x), 9);
    forget(); const d = stand(s, site, 'igd'); strike(s, 'spark', d.id, 0, site.x, site.y, site.x + 60, site.y, { lv: 1 }); playSounds(s, 0.016);
    expect(whereOf('fire')).toBeCloseTo(panOf(site.x), 9);
  });
});

describe('a combination is heard for what it is', () => {
  it('an immune combination asks for its figure by its kind, how many it caught and where, once; a mark of its drawing, which says no count, asks for none', () => {
    for (const k of COMBO_IDS) {
      const s = game(); playSounds(s, 0.016); forget();
      s.rings.push({ x: M.W * 0.75, y: 1, r: 80, t: 0, dur: 0.9, kind: k, caught: 4 }); playSounds(s, 0.016);
      expect(heard.filter((h) => h[0] === 'combo'), k).toEqual([['combo', k, 4, 0.5]]);
      playSounds(s, 0.016); expect(heard.filter((h) => h[0] === 'combo').length, 'each once').toBe(1);
      forget(); s.rings.push({ x: 0, y: 1, r: 26, t: 0, dur: 0.6, kind: k }); playSounds(s, 0.016);
      expect(names(), `${k}: a mark with no count`).not.toContain('combo');
    }
  });
  it('an Antiviral Cascade as the rules themselves write it is heard once, for all it caught, from where it began: the marks its ripple leaves from virus to virus come first and say no count, and the one that says it comes last', () => {
    const s = game(), site = M.SITES[0], v = site.vessel, at = M.nearestOnVessel(M.VESSELS[v], site.anchor).s;
    stand(s, site, 'ifn'); playSounds(s, 0.016); forget();
    const dead = mk(s, 'virus', v, at), more = [20, 40, 60, 80].map((d) => mk(s, 'virus', v, at + d));
    for (const p of [dead, ...more]) { p.slow = 1e-6; p.slowT = 1e9; }
    dead.hp = 0; onLymphoKill(s, dead);
    const caught = 1 + more.filter((p) => p.hp <= 0).length;
    expect(caught, 'the ripple went as far as the rules let it').toBe(1 + CONFIG.synergy.antiviral.hops);
    expect(s.rings.filter((r) => r.kind === 'antiviral').map((r) => r.caught), 'the rules\' own order').toEqual([...Array.from({ length: caught - 1 }, () => undefined), caught]);
    playSounds(s, 0.016);
    expect(heard.filter((h) => h[0] === 'combo')).toEqual([['combo', 'antiviral', caught, panOf(pathogenPos(dead).x)]]);
  });
  it('each of the infection\'s combinations in a duel asks for its own (until now they made no sound at all)', () => {
    for (const k of ATTACK_COMBO_IDS) {
      const s = game(); playSounds(s, 0.016); forget();
      s.rings.push({ x: M.W * 0.5, y: 1, r: 60, t: 0, dur: 0.9, kind: 'atkCombo', caught: 3, combo: k }); playSounds(s, 0.016);
      expect(heard.filter((h) => h[0] === 'atkCombo'), k).toEqual([['atkCombo', k, 3, 0]]); expect(names()).not.toContain('combo');
    }
    const s = game(); playSounds(s, 0.016); forget();
    s.rings.push({ x: 1, y: 1, r: 60, t: 0, dur: 0.9, kind: 'atkCombo' }); playSounds(s, 0.016); expect(names(), 'a ring that names none asks for none').not.toContain('atkCombo');
  });
});

describe('a boss is heard for which boss it is', () => {
  const vessel = M.ENTRY_IDS[0], other = M.ENTRY_IDS[M.ENTRY_IDS.length - 1];
  it('it is called by its kind as it arrives: once for a wave of them, and again when another comes after they are gone', () => {
    const s = game(); playSounds(s, 0.016); forget();
    const first = mk(s, 'colony', vessel, 10); playSounds(s, 0.016);
    expect(heard.filter((h) => h[0] === 'boss')).toEqual([['boss', 'colony']]);
    mk(s, 'colony', other, 10); playSounds(s, 0.016); playSounds(s, 0.016);
    expect(heard.filter((h) => h[0] === 'boss').length, 'one call for the wave').toBe(1);
    for (const p of s.pathogens) p.hp = 0; playSounds(s, 0.016); s.pathogens = [];
    mk(s, 'flu', vessel, 10); playSounds(s, 0.016);
    expect(heard.filter((h) => h[0] === 'boss').map((h) => h[1])).toEqual(['colony', 'flu']); expect(first.hp).toBe(0);
  });
  it('a game first met with its boss already on the map does not call it: nothing is arriving (a replay wound back into the fight); a boss that comes after that is called', () => {
    const s = game(), there = mk(s, 'colony', vessel, 200);
    playSounds(s, 0.016); playSounds(s, 0.016);
    expect(names(), 'already there').not.toContain('boss');
    there.hp = 0; playSounds(s, 0.016); s.pathogens = [];
    mk(s, 'flu', vessel, 10); playSounds(s, 0.016);
    expect(heard.filter((h) => h[0] === 'boss')).toEqual([['boss', 'flu']]);
  });
  it('a game begun again hears its boss again, though the boss has the number it had the first time (a wave tried again is the same wave)', () => {
    const a = game(); playSounds(a, 0.016); forget();
    const one = mk(a, 'sepsis', vessel, 10); playSounds(a, 0.016); expect(heard.filter((h) => h[0] === 'boss').length).toBe(1);
    const b = game(); playSounds(b, 0.016); forget();
    const again = mk(b, 'sepsis', vessel, 10); again.id = one.id; playSounds(b, 0.016);
    expect(heard.filter((h) => h[0] === 'boss'), 'the second game').toEqual([['boss', 'sepsis']]);
    forget(); playSounds(a, 0.016); expect(names(), 'and the first game, looked at again, does not call it twice').not.toContain('boss');
  });
  it('turning to its second form and falling, it is said by its kind and where it stood', () => {
    const s = game(); playSounds(s, 0.016); forget();
    s.rings.push({ x: M.W * 0.5, y: 1, r: 60, t: 0, dur: 0.8, kind: 'phase', ptype: 'sepsis' }); playSounds(s, 0.016);
    expect(heard.filter((h) => h[0] === 'bossPhase')).toEqual([['bossPhase', 'sepsis', 0]]);
    s.rings.push({ x: 0, y: 1, r: 60, t: 0, dur: 0.8, kind: 'bossDown', ptype: 'granuloma' }); playSounds(s, 0.016);
    expect(heard.filter((h) => h[0] === 'bossDown')).toEqual([['bossDown', 'granuloma', -1]]);
    s.rings.push({ x: M.W, y: 1, r: 60, t: 0, dur: 0.5, kind: 'bossMove' }); playSounds(s, 0.016); expect(whereOf('bossMove')).toBe(1);
  });
});
