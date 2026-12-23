// The health an organ loses to what reaches it, as the game's records keep it (src/sim.ts): by vessel, by kind of
// pathogen and by wave. The end screens print those records as health ("12 of the 22 health lost to breaches",
// "Breaches took 9 of the heart's 20 health", "cost 12 health"), so a record must never hold more health than the
// organ had left to lose. Found on the live site on 2026-12-23: a spleen with 22 health, and an end screen that
// said "12 of the 23 health lost to breaches".
import { describe, it, expect } from 'vitest';
import * as M from '../src/level';
import { CONFIG, LEVELS, type PathogenType } from '../src/config';
import { newGame, startWave, step, STEP, lodgePer, type State } from '../src/sim';
import { quiet, mk, finishWaveUntil } from './players';
import { findings } from '../src/debrief';

const sum = (r: Partial<Record<string, number>>) => Object.values(r).reduce<number>((a, n) => a + (n ?? 0), 0);
/** A heart in its first wave at a given health, with nothing on the vessels but one pathogen far out that will not
 *  die (it keeps the wave going while the test's breaches land); `alone`: with nothing at all, so the wave ends. */
function heart(hp: number, alone = false): State {
  const s = newGame(0); s.nodes = []; startWave(s); quiet(s); s.heartHp = hp;
  if (!alone) { const far = mk(s, 'saureus', M.VESSEL_IDS[0], 0); far.hp = far.maxHp = 1e9; }
  return s;
}
/** A pathogen about to step into the organ. */
const atTheDoor = (s: State, type: PathogenType) => mk(s, type, M.VESSEL_IDS[0], M.VESSELS[M.VESSEL_IDS[0]].length + 1);
/** A kind whose breach costs the heart more than 1 health. */
const DEAR: PathogenType = 'ecoli';

describe('the records of health lost to breaches', () => {
  it('(the kind used here costs the heart 3 health: more than the 1 or 2 the tests leave it)', () => {
    expect(CONFIG.pathogens[DEAR].heartDamage * (LEVELS[0].damageMul?.[DEAR] ?? 1)).toBe(3);
  });
  it('a breach the organ can pay in full is recorded at its cost', () => {
    const s = heart(10); atTheDoor(s, DEAR); step(s, STEP);
    expect(s.heartHp).toBe(7);
    expect(sum(s.leaks.byType)).toBe(3); expect(sum(s.leaks.byVessel)).toBe(3);
    expect(sum(s.stats.leakBy ?? {})).toBe(3); expect(s.stats.waveLoss[s.wave]).toBe(3); expect(s.stats.leaks).toBe(1);
  });
  it('a breach that costs more than the organ has left is recorded as the health it took', () => {
    const s = heart(1); atTheDoor(s, DEAR); step(s, STEP);
    expect(s.heartHp).toBe(0); expect(s.phase).toBe('defeat');
    expect(sum(s.leaks.byType)).toBe(1); expect(sum(s.leaks.byVessel)).toBe(1);
    expect(sum(s.stats.leakBy ?? {})).toBe(1); expect(s.stats.waveLoss[s.wave]).toBe(1);
    expect(s.stats.leaks).toBe(1); // (the breach itself is still counted)
  });
  it('breaches landing in the same moment, after the last health is gone, take nothing more', () => {
    const s = heart(2); atTheDoor(s, DEAR); atTheDoor(s, DEAR); atTheDoor(s, DEAR); step(s, STEP);
    expect(s.heartHp).toBe(0);
    expect(sum(s.leaks.byType)).toBe(2); expect(sum(s.leaks.byVessel)).toBe(2); expect(s.stats.waveLoss[s.wave]).toBe(2);
    expect(s.stats.leaks).toBe(3);
  });
  it('what is lodged in the organ takes, at a wave\'s end, no more than the organ has left', () => {
    const lodger = (Object.keys(CONFIG.pathogens) as PathogenType[]).find((t) => lodgePer(0, t) > 0)!;
    expect(lodger).toBeTruthy();
    const s = heart(2, true); s.lodged = { [lodger]: 5 };
    finishWaveUntil(s, 'defeat');
    expect(s.phase).toBe('defeat'); expect(s.heartHp).toBe(0);
    expect(sum(s.leaks.byType)).toBe(2); expect(s.stats.waveLoss[s.wave]).toBe(2);
  });
  it('so an end screen never says breaches took more health than the organ had', () => {
    const s = heart(LEVELS[0].hp), H = LEVELS[0].hp;
    // seven breaches at 3 health each against 20 health: the seventh finds 2 left
    for (let i = 0; i < 7; i++) { expect(s.phase).toBe('combat'); atTheDoor(s, DEAR); step(s, STEP); }
    expect(s.phase).toBe('defeat');
    const said = findings(s).map((f) => f.said).join(' | ');
    const of = /(\d+) of the (\d+) health lost to breaches/.exec(said), took = /Breaches took (\d+) of the heart's (\d+) health/.exec(said);
    expect(of, said).not.toBeNull(); expect(took, said).not.toBeNull();
    expect(Number(of![2])).toBe(H); expect(Number(of![1])).toBe(H);
    expect(Number(took![1])).toBe(H); expect(Number(took![2])).toBe(H);
  });
});
