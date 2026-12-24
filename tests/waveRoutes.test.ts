// Where a wave really comes from. Vessels are shuffled from game to game, so nothing the player reads may name a
// direction by hand: the hints give advice, and the routes are written from the wave's own spawns.
import { describe, it, expect } from 'vitest';
import { CONFIG, LEVELS } from '../src/config';
import { waveSpawns, newGame, wave, mixOf, startWave } from '../src/sim';
import { routesOf, upWords, newVessels } from '../src/routes';
import type { Spawn } from '../src/sim';

/** A wave's routes as the wave's card says them, one kind after another. */
const said = (spawns: readonly Spawn[], level: number) => routesOf(spawns).map((r) => `${CONFIG.pathogens[r.type].plural} up ${upWords(r, level)}`).join(' · ');

const DIRECTION = /\b(left|right|upper|lower|above|below|top|bottom|middle|north|south|east|west)\b/i;

describe('wave hints never name a direction', () => {
  it('no hint of any organ names a side, or one of its organ\'s vessels', () => {
    LEVELS.forEach((L) => L.waves.forEach((w, i) => {
      expect(w.hint, `${L.title} wave ${i + 1}`).not.toMatch(DIRECTION);
      for (const v of L.map.vessels) expect(w.hint.toLowerCase(), `${L.title} wave ${i + 1}`).not.toContain(v.name.toLowerCase());
    }));
  });
  it('the heart\'s second wave (the bug seen in play): whatever the shuffle, the line names exactly the vessels it uses', () => {
    for (let vary = 0; vary < 40; vary++) {
      const sp = waveSpawns(2, 0, 0, 'normal', vary), used = new Set(sp.map((x) => x.vessel));
      const line = said(sp, 0).toLowerCase();
      for (const v of LEVELS[0].map.vessels) expect(line.includes(v.name.toLowerCase()), `vary ${vary}: ${v.name} in "${line}"`).toBe(used.has(v.id));
    }
    // and the shuffles do differ: the wave is not always on the same two vessels
    expect(new Set(Array.from({ length: 40 }, (_, v) => [...new Set(waveSpawns(2, 0, 0, 'normal', v).map((x) => x.vessel))].sort().join())).size).toBeGreaterThan(2);
  });
});

describe('the routes of a wave, from its spawns', () => {
  it('every organ, every wave, many shuffles: each kind is listed once with its true count and its true vessels', () => {
    LEVELS.forEach((L, l) => L.waves.forEach((_, i) => {
      for (const vary of [0, 1, 2, 3, 7, 19]) {
        const sp = waveSpawns(i + 1, l, 0, 'normal', vary), rs = routesOf(sp);
        expect(rs.reduce((a, r) => a + r.count, 0)).toBe(sp.length);
        expect(new Set(rs.map((r) => r.type)).size).toBe(rs.length);
        for (const r of rs) {
          expect(r.count).toBe(sp.filter((x) => x.type === r.type).length);
          expect([...r.vessels].sort()).toEqual([...new Set(sp.filter((x) => x.type === r.type).map((x) => x.vessel))].sort());
        }
        const line = said(sp, l).toLowerCase(), used = new Set(sp.map((x) => x.vessel));
        // (a vessel's name may sit inside another's: "left vessel" in "upper-left vessel"; so only the unused are checked by name)
        for (const v of L.map.vessels) if (!used.has(v.id) && !L.map.vessels.some((o) => used.has(o.id) && o.name.toLowerCase().includes(v.name.toLowerCase()))) expect(line, `${L.title} ${i + 1} vary ${vary}`).not.toContain(v.name.toLowerCase());
        for (const v of L.map.vessels) if (used.has(v.id)) expect(line).toContain(v.name.toLowerCase());
      }
    }));
  });
  it('reads as words: bosses first, and the vessels joined', () => {
    const line = said([{ type: 'saureus', vessel: 'left', at: 0 }, { type: 'saureus', vessel: 'lower', at: 1 }, { type: 'saureus', vessel: 'left', at: 2 }, { type: 'virus', vessel: 'right', at: 0 }] as never, 0);
    expect(line).toBe(`${CONFIG.pathogens.saureus.plural} up the left vessel and the lower vessel · ${CONFIG.pathogens.virus.plural} up the right vessel`);
    expect(said([], 0)).toBe('');
    const boss = LEVELS[0].waves.length, bl = routesOf(waveSpawns(boss, 0, 0, 'normal', 5));
    expect(CONFIG.pathogens[bl[0].type].boss).toBe(true);
  });
  it('on an organ with forks a branch is named by the vessel it belongs to, once: never "the vessel and the vessel"', () => {
    for (let l = 0; l < LEVELS.length; l++) {
      const L = LEVELS[l], trunkOf = (id: string) => L.map.vessels.find((v) => v.id === id || v.fork?.branches.some((b) => b.id === id))!;
      for (let i = 0; i < L.waves.length; i++) {
        // (as the wave's card reads them: from a started wave, whose pathogens are already on their branches)
        const g = newGame(l); g.wave = i + 1; startWave(g);
        const sp = g.spawns, line = said(sp, l).toLowerCase();
        expect(line, `${L.title} ${i + 1}`).not.toMatch(/the vessel\b/);
        for (const part of line.split(' · ')) { const names = part.slice(part.indexOf(' up ') + 4).split(/, | and /); expect(new Set(names).size, part).toBe(names.length); }
        for (const x of sp) expect(line).toContain(trunkOf(x.vessel).name.toLowerCase());
      }
    }
  });
  it('the game\'s own wave says the same as its spawns (the hint is advice, the line is the route)', () => {
    const s = newGame(0); s.vary = 3; s.wave = 2;
    expect(wave(s).hint).not.toMatch(DIRECTION);
    expect(Object.values(mixOf(0, 3)).sort()).toEqual(LEVELS[0].map.vessels.map((v) => v.id).sort());
  });
  it('a vessel that was quiet last wave and brings pathogens now is new', () => {
    expect(newVessels(['left', 'lower'], ['lower', 'right'])).toEqual(['right']);
    expect(newVessels(null, ['lower', 'right'])).toEqual([]); // the first wave: nothing to compare with
    expect(newVessels(['left'], ['left'])).toEqual([]);
  });
});
