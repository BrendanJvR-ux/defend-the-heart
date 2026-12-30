// Back, Escape and the shade round a menu page all lead the same way: to where the page was opened from.
import { describe, it, expect } from 'vitest';
import { goTo, goBack, sameView, selectorOf, type Stop } from '../src/pageTrail';

type P = { page: string; level?: number; rating?: string; type?: string };
/** Walks through pages as a player does (each opened from the one before; `null`: from the game, no menu open), and
 *  gives the page on the screen and the trail behind it. */
function walk(...pages: (string | P | null)[]) {
  let at: P | null = null, trail: Stop<P>[] = [];
  for (const p of pages) {
    if (p === null) { at = null; trail = []; continue; }
    const to: P = typeof p === 'string' ? { page: p } : p;
    trail = goTo(trail, at ? { page: at, scroll: 0, from: `[data-menu="${to.page}"]` } : null, to); at = to;
  }
  return { at: at!, trail, behind: trail.map((x) => x.page.page) };
}
/** Presses Back until nothing is left behind, naming each page passed. */
function back(w: { trail: Stop<P>[] }) { const seen: string[] = []; for (let t = w.trail, b = goBack(t); b; t = b.trail, b = goBack(t)) seen.push(b.to.page.page); return seen; }

describe('Back returns to where a page was opened from', () => {
  it('the Daily Outbreak opened from the title goes back to the title; opened from Defend, to Defend', () => {
    expect(back(walk('main', 'daily'))).toEqual(['main']);
    expect(back(walk('main', 'play', 'daily'))).toEqual(['play', 'main']);
  });
  it('so do Infect a Friend, Duels, the laboratory, a guide\'s entry and an organ of the atlas, whichever way they were reached', () => {
    expect(back(walk('main', 'infect'))).toEqual(['main']); expect(back(walk('main', 'infectHub', 'infect'))).toEqual(['infectHub', 'main']);
    expect(back(walk('main', 'infectHub', 'duels', 'duelPick'))).toEqual(['duels', 'infectHub', 'main']);
    expect(back(walk('main', 'guide', 'guideEntry'))).toEqual(['guide', 'main']);
    expect(back(walk('main', 'settings', 'telemetry', 'feedback'))).toEqual(['telemetry', 'settings', 'main']);
  });
  it('a page opened over the game (from the pause plate, an end screen) goes back to the game', () => {
    expect(back(walk('main', 'play', null, 'guide'))).toEqual([]); expect(back(walk(null, 'atlasOrgan'))).toEqual([]);
    expect(goBack([])).toBeNull();
  });
  it('the page returned to is as it was left: where it was scrolled to, and the button that led on from it', () => {
    const stop: Stop<P> = { page: { page: 'organs' }, scroll: 340, from: '[data-menu="level"][data-level="4"]' };
    expect(goBack(goTo([], stop, { page: 'atlasOrgan', level: 4 }))!.to).toEqual(stop);
  });
  it('a page already passed on the way is returned to, not opened a second time', () => {
    expect(walk('main', 'atlas', { page: 'atlasOrgan', level: 3 }, 'atlas').behind).toEqual(['main']);
    expect(walk('main', 'settings', 'backup', 'settings', 'backup', 'settings').behind).toEqual(['main']);
  });
  it('a page drawn again (its next organ, a choice made on it) keeps the same way back', () => {
    expect(walk('main', 'atlas', { page: 'atlasOrgan', level: 3 }, { page: 'atlasOrgan', level: 4 }).behind).toEqual(['main', 'atlas']);
    expect(walk('main', 'infect', 'infect').behind).toEqual(['main']);
  });
  it('a question, or a page about one link, is never gone back to once passed', () => {
    for (const q of ['switch', 'abandon', 'lastTry', 'patient', 'importConfirm', 'duelCode', 'infectOpen', 'infectBad', 'infectReady', 'infectHeld', 'share', 'feedback'])
      expect(back(walk('main', 'organs', q, 'stats')), q).toEqual(['organs', 'main']);
    // (while it is on the screen, Back is its safe answer: the page it was asked on)
    expect(back(walk('main', 'organs', 'switch'))).toEqual(['organs', 'main']);
  });
  it('the main menu is where every way begins', () => { expect(walk('main', 'play', 'organs', 'main').behind).toEqual([]); });
});

describe('A choice made on a page', () => {
  it('leaves the same page on the screen, so it keeps its place; its next entry, or another page, is read from its top', () => {
    expect(sameView<P>({ page: 'feedback' }, { page: 'feedback', rating: 'good' })).toBe(true); expect(sameView<P>({ page: 'feedback', rating: 'good' }, { page: 'feedback', rating: 'hard' })).toBe(true);
    expect(sameView<P>({ page: 'duels' }, { page: 'duels' })).toBe(true); // (a code that could not be read: the page says so)
    expect(sameView<P>({ page: 'atlasOrgan', level: 3 }, { page: 'atlasOrgan', level: 4 })).toBe(false); expect(sameView<P>({ page: 'guideEntry', type: 'staph' }, { page: 'guideEntry', type: 'ecoli' })).toBe(false);
    expect(sameView<P>({ page: 'settings' }, { page: 'telemetry' })).toBe(false); expect(sameView<P>(null, { page: 'settings' })).toBe(false);
    expect(sameView<P>({ page: 'main' }, { page: 'main' })).toBe(false); // (the game's menu and the title are both the main page: from one to the other everything changes)
  });
});

describe('The button that opened a page is found again when the page is drawn anew', () => {
  it('by what it does and what it is about, never by its place or its words', () => {
    expect(selectorOf({ menu: 'daily' })).toBe('button[data-menu="daily"]');
    expect(selectorOf({ menu: 'levelMode', level: '3', mode: 'hard' })).toBe('button[data-menu="levelMode"][data-level="3"][data-mode="hard"]');
    expect(selectorOf({ act: 'guide' })).toBe('button[data-act="guide"]');
    expect(selectorOf({})).toBeNull();
    // (a button, even if an organ of the body map was pressed: a drawing cannot take the focus)
    // (nothing in a value can break out of the selector)
    expect(selectorOf({ menu: 'x"]' })).toBe('button[data-menu="x\\"]"]');
  });
});
