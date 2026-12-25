// The research "Starting node": every organ starts with one more IgM placed, on the entrance that brings the most into
// wave 1 of the game it is placed in. Every real game shuffles which vessel each group takes, so it has to look at the
// shuffled wave, not at the organ's list (until 2026-12-25 it looked at the list, and stood where nothing came in half
// the games).
import { afterEach, describe, expect, it } from 'vitest';
import { newGame, play, resumeGame, waveSpawns, type State } from '../src/sim';
import { NO_PERKS, standardPerks } from '../src/career';
import { applyDaily, dailyFor, dailyPerks } from '../src/daily';
import { CONFIG, LEVELS, type VesselId } from '../src/config';
import { entryOf } from '../src/level';

const EXTRA = { ...NO_PERKS, extraNode: true };
/** Wave 1 of this very game: how much health it sends up each entrance. */
function load(s: State): Map<VesselId, number> {
  const hp = new Map<VesselId, number>();
  for (const sp of waveSpawns(1, s.level, s.stage, s.perks.mode, s.vary)) { const e = entryOf(sp.vessel); hp.set(e, (hp.get(e) ?? 0) + CONFIG.pathogens[sp.type].hp); }
  return hp;
}
/** The free node: the last one a new game places. */
const freeNode = (s: State) => s.nodes[s.nodes.length - 1];
const onBusiest = (s: State) => { const hp = load(s); return (hp.get(entryOf(freeNode(s).vessel)) ?? 0) === Math.max(...hp.values()); };

afterEach(() => { play.vary = false; });

describe('the free starting node', () => {
  it('stands on the entrance that brings the most into wave 1, on every organ, however the wave is shuffled', () => {
    play.vary = true;
    const wrong: string[] = [];
    for (let level = 0; level < LEVELS.length; level++) for (let i = 0; i < 6; i++) {
      const s = newGame(level, EXTRA);
      expect(s.vary, 'a real game is shuffled').toBeGreaterThan(0);
      if (!onBusiest(s)) wrong.push(`${LEVELS[level].id} (shuffle ${s.vary}): at ${freeNode(s).vessel}, wave 1 ${JSON.stringify([...load(s)])}`);
    }
    expect(wrong).toEqual([]);
  });
  it('and so where the wave comes as the organ lists it', () => {
    for (let level = 0; level < LEVELS.length; level++) expect(onBusiest(newGame(level, EXTRA)), LEVELS[level].id).toBe(true);
  });
  it('in the Daily Outbreak it stands where that day\'s first wave comes, the same for every player', () => {
    play.vary = true;
    for (const date of ['2026-12-25', '2026-12-26', '2026-12-27', '2026-12-28', '2027-01-03', '2027-01-09']) {
      const d = dailyFor(date), deal = () => { const s = newGame(d.level, dailyPerks(standardPerks(), d), undefined, 0, d.vary); applyDaily(s, d); return s; };
      const a = deal(), b = deal();
      expect(b.nodes.map((n) => n.site), date).toEqual(a.nodes.map((n) => n.site));
      if (d.mod !== 'bare') expect(onBusiest(a), `${date}: ${LEVELS[d.level].id}`).toBe(true);
    }
  });
  it('an endless stage saved before it began opens with it where that stage\'s first wave comes', () => {
    play.vary = true;
    for (const [level, stage, vary] of [[2, 3, 77], [6, 7, 123456], [9, 10, 999]] as const) {
      const s = resumeGame({ level, stage, vary, wave: 1, heartHp: LEVELS[level].hp, energy: 200, nodes: [] }, EXTRA);
      expect(s.vary).toBe(vary);
      expect(onBusiest(s), `${LEVELS[level].id}, stage ${stage}`).toBe(true);
    }
  });
});
