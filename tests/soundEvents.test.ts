// Which sounds a fight asks for (src/soundEvents.ts), read from what the game shows: a kill heard for what died and
// what it paid, a heavy blow's thump, and the two kinds of node that throw nothing: an interferon heard while it has
// a virus to burn, an IgD as it lends its strength to a shot.
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { CONFIG, type PathogenType } from '../src/config';
import * as M from '../src/level';
import { newGame, startWave, strike, nodeRange, type State, type LymphNode } from '../src/sim';
import { mk, quiet } from './players';

const heard: [string, ...unknown[]][] = [];
vi.mock('../src/sound', () => ({ sfx: new Proxy({}, { get: (_, name: string) => (...args: unknown[]) => { heard.push([name, ...args]); } }) }));
vi.mock('../src/haptics', () => ({ buzz: () => undefined, BUZZ: new Proxy({}, { get: () => 0 }) }));
import { playSounds, familyOf } from '../src/soundEvents';

const game = (): State => { const s = newGame(0); startWave(s); quiet(s); s.nodes = []; s.rings = []; s.shots = []; s.fx.strikes = []; return s; };
const stand = (s: State, site: M.Site, type: LymphNode['type']): LymphNode => { const n: LymphNode = { id: s.nextId++, site: site.id, vessel: site.vessel, type, cd: 1e9, flash: 0, targets: [], wavesFought: 0 }; s.nodes.push(n); return n; };
const names = () => heard.map((h) => h[0]);
beforeEach(() => { heard.length = 0; });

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
