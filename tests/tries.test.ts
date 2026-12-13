import { describe, it, expect } from 'vitest';
import { LEVELS } from '../src/config';
import { newGame } from '../src/sim';
import { freshCareer, onOrganEnd, useTry, triesUsed, countsTries, endRun, frontier, organStars, starsOf, unlockedCount, lastRunEnded, perksOf, TRIES, exportCareer, importCareer } from '../src/career';

const lose = (c: ReturnType<typeof freshCareer>, level: number) => { const s = newGame(level, perksOf(c)); s.phase = 'defeat'; s.wave = 3; s.goldEarned = 20; onOrganEnd(c, s); return s; };
const win = (c: ReturnType<typeof freshCareer>, level: number) => { const s = newGame(level, perksOf(c)); s.phase = 'victory'; onOrganEnd(c, s); return s; };

describe('Checkpoints: a run that ends goes back to the last one, not the heart', () => {
  it('the heart, the kidney, the stomach, the knee and the eye are checkpoints; organs before the one reached stay cleared', async () => {
    const { checkpointFor, CHECKPOINTS, lastCheckpoint: _ } = await import('../src/career');
    expect(CHECKPOINTS.map((id) => LEVELS.findIndex((l) => l.id === id))).toEqual([0, 3, 6, 9, 10]);
    expect(LEVELS.map((_, i) => checkpointFor(i))).toEqual([0, 0, 0, 3, 3, 3, 6, 6, 6, 9, 10]);
    const c = freshCareer(); c.gold = 500;
    for (let i = 0; i < 5; i++) win(c, i); // the heart to the spleen cleared: the marrow is next
    expect(frontier(c)).toBe(5);
    for (let k = 0; k < TRIES; k++) { expect(useTry(c, 5)).toBe(true); lose(c, 5); }
    const career = await import('../src/career');
    expect(career.lastRunEnded).toBe(true); expect(career.lastCheckpoint).toBe(3);
    expect(c.cleared.slice(0, 5)).toEqual([true, true, true, false, false]); // back to the kidney
    expect(c.gold).toBe(0); expect(frontier(c)).toBe(3); expect(unlockedCount(c)).toBe(4);
  });
});

describe('Three tries at the next organ to clear', () => {
  it('each fresh try counts; the third failing ends the run: organs lock, the gold held goes; upgrades, stars and records stay', () => {
    const c = freshCareer(); c.gold = 400;
    win(c, 0); win(c, 1); c.bought = { 'dmg-igm': 3 };
    expect(frontier(c)).toBe(2); expect(starsOf(c)).toBe(6);
    expect(useTry(c, 2)).toBe(true); lose(c, 2); expect(lastRunEnded).toBe(false); expect(triesUsed(c, 2)).toBe(1);
    expect(useTry(c, 2)).toBe(true); lose(c, 2); expect(lastRunEnded).toBe(false);
    expect(useTry(c, 2)).toBe(true); expect(triesUsed(c, 2)).toBe(TRIES);
    expect(useTry(c, 2)).toBe(false); // no fourth
    lose(c, 2);
    expect(lastRunEnded).toBe(true); expect(c.gold).toBe(0); expect(c.cleared.every((x) => !x)).toBe(true);
    expect(unlockedCount(c)).toBe(1); expect(frontier(c)).toBe(0); expect(c.tries).toBeUndefined(); expect(c.run).toBeNull();
    expect(c.bought['dmg-igm']).toBe(3); expect(starsOf(c)).toBe(6); expect(organStars(c, 1)).toBe(3); expect(c.best[0]).toBe(LEVELS[0].hp);
  });

  it('a win at the organ clears its tries; replays, challenge replays, the daily and endless do not count', () => {
    const c = freshCareer();
    useTry(c, 0); lose(c, 0); useTry(c, 0); win(c, 0);
    expect(c.tries).toBeUndefined(); expect(frontier(c)).toBe(1);
    expect(useTry(c, 0)).toBe(true); expect(c.tries).toBeUndefined(); // a cleared organ: as many goes as you like
    for (let k = 0; k < 5; k++) { lose(c, 0); expect(lastRunEnded).toBe(false); }
    const hard = newGame(1, { ...perksOf(c), mode: 'hard' }), daily = newGame(1, perksOf(c)), endless = newGame(1, perksOf(c), undefined, 2);
    daily.daily = '2026-12-09';
    expect([countsTries(c, newGame(1, perksOf(c))), countsTries(c, hard), countsTries(c, daily), countsTries(c, endless)]).toEqual([true, false, false, false]);
  });

  it('a game begun without a counted try (a first heart, an older save) is try 1 when it fails; tries survive a backup', () => {
    const c = freshCareer();
    lose(c, 0); expect(triesUsed(c, 0)).toBe(1);
    useTry(c, 0); lose(c, 0); useTry(c, 0);
    expect(importCareer(exportCareer(c))!.tries).toEqual({ level: 0, used: 3 });
    lose(c, 0); expect(lastRunEnded).toBe(true);
    expect(endRun(freshCareer())).toBe(0);
  });
});
