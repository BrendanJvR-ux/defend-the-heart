// The menu's Tutorial is a practice wave apart from the campaign: it takes nothing from it and leaves nothing in it.
import { describe, it, expect } from 'vitest';
import { beginPractice, practicePerks, triesLine, type Kept } from '../src/practice';
import { freshCareer, onOrganEnd, perksOf, snapshot, useTry, type Career } from '../src/career';
import { freshProgress, grant, recordFeat, recordForm, recordKill, recordSeen } from '../src/progress';
import { LEVEL } from '../src/level';
import { newGame, placeNode, levelUpNode, nodeAt, somethingToLose, startWave, type State } from '../src/sim';
import { SITES } from '../src/level';

/** A campaign in the middle: two tries used at the heart, gold, research, help asked for, a wave behind it. */
function campaign(level = 0): Kept {
  const career: Career = freshCareer();
  for (let i = 0; i < level; i++) career.cleared[i] = true;
  career.gold = 321; career.bought = { 'dmg-igm': 4, startEnergy: 3, extraNode: 1, whiteLevel: 1 }; career.patient = 'athlete'; career.assist = level;
  useTry(career, level); useTry(career, level);
  const s = newGame(level, perksOf(career, {}, true, { level })); s.wave = 4; s.energy = 444; career.run = snapshot(s);
  const progress = freshProgress(); recordSeen(progress, 'saureus');
  return { career, progress, s, gameShown: true, retryRun: snapshot(s) };
}

describe('The tutorial\'s practice wave', () => {
  it('is the game a new player has: no research, patient, doctrine, seals or help, on Normal, whatever the career', () => {
    const { now } = beginPractice(campaign()), first = newGame(0, perksOf(freshCareer(), {}, false, { doctrine: null }));
    expect(now.s.perks).toEqual(practicePerks()); expect(practicePerks()).toEqual(first.perks); expect(practicePerks().mode).toBe('normal');
    expect([now.s.level, now.s.wave, now.s.energy, now.s.nodes.length, now.s.stock]).toEqual([0, 1, first.energy, first.nodes.length, first.stock]);
    expect(LEVEL.id).toBe('heart');
  });
  it('whatever happens in it, the career, the Field Guide, the game it was opened from and that game\'s Retry stay as they were', () => {
    const k = campaign(), was = JSON.stringify(k), { held, now } = beginPractice(k);
    // everything a wave, its end and the menu's pages can write to
    now.career.gold += 500; now.career.tips.push('x'); now.career.heartWaves = 9; useTry(now.career, 0); now.career.run = snapshot(now.s); now.retryRun = now.career.run;
    recordSeen(now.progress, 'virus'); recordKill(now.progress, 'saureus', 'cell'); recordForm(now.progress, 'igm', 2); recordFeat(now.progress, 'perfect'); grant(now.progress, 'heart', ['clear']);
    now.s.phase = 'defeat'; onOrganEnd(now.career, now.s); now.s.nodes.pop(); now.s.energy = 0;
    expect(JSON.stringify(held)).toBe(was);
    // (the very same ones, not copies: what else holds them goes on holding them)
    expect(held.career).toBe(k.career); expect(held.progress).toBe(k.progress); expect(held.s).toBe(k.s);
  });
  it('has no earlier wave to go back to: the campaign\'s is not offered in it', () => { expect(beginPractice(campaign()).now.retryRun).toBeNull(); });
  it('tells the heart\'s notes again, and only those', () => {
    const k = campaign(); k.career.tips = ['heart-1', 'lungs-1', 'heart-3'];
    expect(beginPractice(k).now.career.tips).toEqual(['lungs-1']); expect(k.career.tips).toEqual(['heart-1', 'lungs-1', 'heart-3']);
  });
  it('the campaign\'s tries are told in the campaign, never in a practice, nor while the tutorial guides a first wave', () => {
    const { career, s } = campaign();
    expect(triesLine(career, s, { practice: false, guided: false })).toBe('try 2 of 3');
    expect(triesLine(career, s, { practice: true, guided: false })).toBe(''); expect(triesLine(career, s, { practice: false, guided: true })).toBe('');
    // nor in a duel, the daily, endless or an organ already cleared
    expect(triesLine(career, { ...s, attack: true } as State, { practice: false, guided: false })).toBe('');
    expect(triesLine(career, { ...s, daily: '2026-12-24' } as State, { practice: false, guided: false })).toBe('');
    career.cleared[0] = true; expect(triesLine(career, s, { practice: false, guided: false })).toBe('');
  });
});

describe('Is there anything to lose by leaving this game?', () => {
  it('not in one just opened, whatever research, help or a daily\'s rule did to its energy', () => {
    const { career } = campaign(); const s = newGame(0, perksOf(career, {}, true, { level: 0 }));
    expect(s.energy).toBeGreaterThan(newGame(0).energy); expect(somethingToLose(s)).toBe(false);
    s.energy += 50; expect(somethingToLose(s)).toBe(false);
  });
  it('yes once something is built, raised or borrowed for its first wave, once that wave begins, and ever after', () => {
    const at = (s: State) => SITES.find((x) => !nodeAt(s, x.id))!.id;
    const built = newGame(0); placeNode(built, at(built), 'igm'); expect(somethingToLose(built)).toBe(true);
    const raised = newGame(0); raised.energy = 500; levelUpNode(raised, raised.nodes[0].site); expect(somethingToLose(raised)).toBe(true);
    const borrowed = newGame(1); borrowed.borrowed.push('saureus'); expect(somethingToLose(borrowed)).toBe(true);
    const begun = newGame(0); startWave(begun); expect(somethingToLose(begun)).toBe(true);
    const on = newGame(0); on.wave = 2; expect(somethingToLose(on)).toBe(true);
    const stage = newGame(0, undefined, undefined, 2); expect(somethingToLose(stage)).toBe(true);
  });
});
