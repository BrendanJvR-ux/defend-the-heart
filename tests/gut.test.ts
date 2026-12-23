import { describe, it, expect } from 'vitest';
import { CONFIG, LEVELS } from '../src/config';
import * as M from '../src/level';
import { newGame, startWave, advance, placeNode, nodeAt, gutSpawns, waveSpawns } from '../src/sim';

const LIVER = LEVELS.findIndex((l) => l.id === 'liver');

describe('The liver\'s gut: E. coli breaks out onto the vessels it runs under', () => {
  it('the gut passes under the portal vein, the lower vessel, the artery and the bile duct, away from the edge and the organ', () => {
    newGame(LIVER);
    expect(M.GUT).not.toBeNull();
    const entries = new Set(M.GUT!.spots.map((x) => M.entryOf(x.vessel)));
    for (const e of ['portal', 'lower', 'artery', 'bile']) expect(entries.has(e as never), e).toBe(true);
    for (const sp of M.GUT!.spots) {
      const f = sp.s / M.VESSELS[sp.vessel].length;
      expect(f).toBeGreaterThanOrEqual(M.GUT_SPAN[0]); expect(f).toBeLessThanOrEqual(M.GUT_SPAN[1]);
      // a shared stem's crossing is given once, on the first branch
      if (sp.s < M.forkAt(sp.vessel)) expect(M.routesOf(M.entryOf(sp.vessel))[0]).toBe(sp.vessel);
    }
  });

  it('each wave brings its share of E. coli from the gut, at crossings and times within the wave, the same on a retry', () => {
    const g = LEVELS[LIVER].gut!;
    for (let w = 1; w <= LEVELS[LIVER].waves.length; w++) {
      const s = newGame(LIVER); s.wave = w;
      const rest = waveSpawns(w, LIVER), a = gutSpawns(s, rest), b = gutSpawns(s, rest);
      expect(a).toEqual(b);
      expect(a.length).toBe(g.perWave[w - 1]);
      const until = Math.max(...rest.map((x) => x.at));
      for (const sp of a) {
        expect(sp.type).toBe('ecoli');
        expect(M.GUT!.spots.some((x) => x.vessel === sp.vessel && x.s === sp.gut)).toBe(true);
        expect(sp.at).toBeGreaterThanOrEqual(g.from); expect(sp.at).toBeLessThanOrEqual(Math.max(until, g.from + 4));
      }
    }
    // another game (its shuffle) breaks out elsewhere or at other times
    const s1 = newGame(LIVER), s2 = newGame(LIVER); s1.wave = s2.wave = 4; s2.vary = 12345;
    expect(gutSpawns(s1, waveSpawns(4, LIVER))).not.toEqual(gutSpawns(s2, waveSpawns(4, LIVER)));
  });

  it('they come onto the map part way along, with a tear where the gut gave way, and the player is told once', () => {
    const s = newGame(LIVER); s.energy = 2000;
    for (const x of M.SITES) if (!nodeAt(s, x.id) && s.energy >= 200) placeNode(s, x.id, 'igm');
    startWave(s);
    const due = s.spawns.filter((x) => x.gut != null).length;
    expect(due).toBe(LEVELS[LIVER].gut!.perWave[0]);
    let torn = 0, seen = 0;
    while (s.phase === 'combat' && s.waveTime < 120) {
      const before = new Set(s.pathogens.map((p) => p.id));
      advance(s, 1 / 120); // (one step: a frame of 1/60 s plays two since standard speed became the old double)
      torn += s.rings.filter((r) => r.kind === 'gut' && r.t === 0).length;
      for (const p of s.pathogens) if (!before.has(p.id) && p.s > M.VESSELS[p.vessel].length * 0.1) seen++;
    }
    expect(s.phase).not.toBe('combat');
    expect(torn).toBe(due);
    expect(seen).toBeGreaterThanOrEqual(due);
    expect(s.notices.filter((n) => n.includes('out of the gut')).length).toBe(1);
  });

  it('no other organ has a gut, nor E. coli breaking out', () => {
    for (let i = 0; i < LEVELS.length; i++) {
      if (i === LIVER) continue;
      const s = newGame(i); s.wave = 2;
      expect(M.GUT).toBeNull();
      expect(gutSpawns(s, waveSpawns(2, i))).toEqual([]);
    }
    expect(CONFIG.pathogens.ecoli).toBeDefined();
  });
});
