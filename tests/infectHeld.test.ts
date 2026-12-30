// Infect a Friend is held back from the released game until a later stage (the owner, 2026-12-29): the site and the
// itch.io ZIP are built without it; the dev server and these tests keep it, so it stays working. One switch
// (src/flags.ts) decides, and every page that shows the mode, names it or leads to it asks that switch. Held back,
// there is no button for it, no line that invites it, and a link a friend sent is answered kindly; nothing kept on
// the device (the exchanges, the ranking's history) is touched.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { infectLive, INFECT_LIVE } from '../src/flags';
import { menuModes, hubOpensAt, UNLOCK_WAVES } from '../src/firstHour';
import { howToPlayHtml } from '../src/howto';
import { duelsHtml } from '../src/attackUi';
import { infectHeldHtml } from '../src/infectUi';
import { ratingRules, KIND_WORDS, readRatingSave } from '../src/rating';
import { standardKitNote } from '../src/labUi';
import { goTo, type Stop } from '../src/pageTrail';

const src = readFileSync('src/main.ts', 'utf8');
const text = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const NAME = /Infect a Friend/i;

describe('the switch', () => {
  it('is off in a production build (the site, the itch.io ZIP) and on in development and in the tests', () => {
    expect(infectLive({ PROD: true })).toBe(false);
    expect(infectLive({ PROD: false })).toBe(true);
    expect(infectLive({})).toBe(true);
    expect(INFECT_LIVE, 'here, in the tests').toBe(true);
  });
  it('a production build can be made with it on, to try the mode as the live game would have it', () => {
    expect(infectLive({ PROD: true, VITE_INFECT: '1' })).toBe(true);
    expect(infectLive({ PROD: true, VITE_INFECT: '0' })).toBe(false);
    expect(infectLive({ PROD: true, VITE_INFECT: '' })).toBe(false);
  });
});

describe('held back, the menu has no Infect a Friend', () => {
  const m = (over: Partial<Parameters<typeof menuModes>[0]> = {}) => menuModes({ heartCleared: false, careerDone: false, started: true, seen: [], infectLive: false, ...over });
  it('it is never shown: not with the heart cleared, not for a player who used it before', () => {
    expect(m({ heartCleared: true }).show.infect).toBe(false);
    expect(m({ heartWaves: 9 }).show.infect).toBe(false);
    expect(m({ usedInfect: true }).show.infect).toBe(false);
    expect(m({ usedDuels: true }).show.infect).toBe(false);
    expect(m({ heartCleared: true, careerDone: true, usedInfect: true }).show.infect).toBe(false);
  });
  it('nor marked new, and the other modes open as they always did', () => {
    const all = m({ heartCleared: true });
    expect(all.fresh.infect).toBe(false);
    expect([all.show.daily, all.show.duels, all.show.collection]).toEqual([true, true, true]); expect(all.fresh.duels).toBe(true);
    expect(m({ heartWaves: 2 }).show.duels).toBe(false); expect(m({ heartWaves: 3 }).show.duels).toBe(true); expect(m({ heartWaves: 3 }).show.daily).toBe(true);
    expect(m({ usedDuels: true }).show.duels).toBe(true);
  });
  it('the line on what opens next goes straight to the Daily Outbreak and Duels', () => {
    for (const w of [0, 1, 2]) { const next = m({ heartWaves: w }).next; expect(next, `wave ${w}`).toMatch(/wave 3 to open the Daily Outbreak and Duels/); expect(next).not.toMatch(NAME); }
    expect(m({ heartWaves: 3 }).next).toMatch(/Clear every organ to open Endless/);
  });
  it('the title\'s Infect choice says when its first mode opens: Duels, after the heart\'s wave 3', () => {
    expect(hubOpensAt(false)).toBe(UNLOCK_WAVES.duels);
    expect(hubOpensAt(true)).toBe(Math.min(UNLOCK_WAVES.infect, UNLOCK_WAVES.duels));
    expect(hubOpensAt()).toBe(hubOpensAt(INFECT_LIVE));
  });
  it('left alone, the menu follows the switch (so the tests and the dev server have the mode)', () => {
    expect(menuModes({ heartCleared: true, careerDone: false, started: true, seen: [] }).show.infect).toBe(INFECT_LIVE);
    expect(menuModes({ heartCleared: true, careerDone: false, started: true, seen: [], infectLive: true }).show.infect).toBe(true);
  });
});

describe('held back, no page invites it', () => {
  it('How to play lists the other ways to play, without it', () => {
    const off = text(howToPlayHtml(undefined, null, false)), on = text(howToPlayHtml(undefined, null, true));
    expect(off).not.toMatch(NAME); expect(on).toMatch(/Infect a Friend: draw up an outbreak/);
    for (const mode of ['Daily Outbreak:', 'Duels:', 'Endless,']) expect(off, mode).toContain(mode);
    expect(text(howToPlayHtml())).toMatch(NAME); // (left alone, it follows the switch: on, here)
  });
  it('the Duels page keeps its three duels and its code box, without the pointer to it', () => {
    const acts = (h: string) => [...h.matchAll(/data-menu="(\w+)"/g)].map((x) => x[1]);
    const off = duelsHtml([], '', false), on = duelsHtml([], '', true);
    expect(text(off)).not.toMatch(NAME); expect(text(on)).toMatch(/use Infect a Friend/);
    expect(acts(off)).toEqual(acts(on)); expect(acts(off)).toEqual(['duelFor', 'duelFor', 'duelFor', 'duelOpen', 'back']);
  });
  it('the laboratory\'s note on standard conditions speaks of Duels alone', () => {
    expect(standardKitNote(false)).toBe('Duels use a fixed defender, with no research at all.');
    expect(standardKitNote(true)).toBe('Duels and Infect a Friend use a fixed defender, with no research at all.');
    expect(standardKitNote()).toBe(standardKitNote(INFECT_LIVE));
  });
  it('the ranking\'s rules name what still moves it, and say nothing of a friend\'s link', () => {
    const off = ratingRules(false), on = ratingRules(true);
    expect(off).not.toMatch(NAME); expect(off).not.toMatch(/friend/i);
    expect(off).toMatch(/^Duels, the Daily Outbreak \(the day's first result\) and endless runs move it\./); expect(off).toMatch(/It is kept on this device\.$/);
    expect(on).toMatch(/^Duels, Infect a Friend, the Daily Outbreak/); expect(on).toMatch(/a friend's ranking comes in their link\.$/);
    expect(ratingRules()).toBe(ratingRules(INFECT_LIVE));
  });
});

describe('held back, a link a friend sent is answered kindly', () => {
  const held = () => { const page = infectHeldHtml(); return { page, acts: [...page.matchAll(/data-menu="(\w+)"/g)].map((x) => x[1]) }; };
  it('the page says the link cannot be played yet, and why, as a notice', () => {
    const { page } = held();
    expect(text(page)).toMatch(/cannot be played yet/); expect(text(page)).toMatch(/Infect a Friend is not open in this version/);
    expect(page).toMatch(/role="status"/);
  });
  it('it leads on (to playing, and back), and to no page of the mode', () => {
    const { page, acts } = held();
    expect(acts).toEqual(['play', 'back']);
    expect(page).toMatch(/data-menu="play" class="primary"/);
    for (const a of acts) expect(a).not.toMatch(/^infect/);
  });
  it('the game opens that page for a link, before the link is read: nothing is recorded, nothing is rated', () => {
    const fn = src.slice(src.indexOf('function openInfection('), src.indexOf('function infectDefend('));
    const guard = fn.indexOf("if (!INFECT_LIVE) { openMenu({ page: 'infectHeld' }); return; }");
    expect(guard, 'the guard').toBeGreaterThan(0);
    for (const later of ['readInfection(', 'noteInfection(', 'saveInfect()', 'rate(']) expect(fn.indexOf(later), later).toBeGreaterThan(guard);
    expect(src).toMatch(/menuPage\.page === 'infectHeld'\) \{?\s*h = infectHeldHtml\(\)/);
  });
  it('any way to a page of the mode ends at that notice too', () => {
    const fn = src.slice(src.indexOf('function openMenu('), src.indexOf('function showPage('));
    expect(fn).toMatch(/if \(!INFECT_LIVE && INFECT_PAGES\.has\(p\.page\)\) p = \{ page: 'infectHeld' \};/);
    const pages = src.match(/const INFECT_PAGES = new Set<string>\(\[([^\]]*)\]\)/)?.[1] ?? '';
    for (const p of ['infect', 'infectOpen', 'infectBad', 'infectReady']) expect(pages, p).toContain(`'${p}'`);
    expect(pages).not.toContain("'infectHub'"); // (the Infect choice's own page stays: Duels is on it)
  });
  it('Back from the notice does not come back to it', () => {
    let t: Stop<{ page: string }>[] = [];
    t = goTo(t, { page: { page: 'main' }, scroll: 0, from: null }, { page: 'infectHeld' });
    t = goTo(t, { page: { page: 'infectHeld' }, scroll: 0, from: null }, { page: 'play' });
    expect(t.map((x) => x.page.page)).toEqual(['main']);
  });
});

describe('held back, the game\'s own pages leave it out', () => {
  const block = (from: string, to: string) => { const a = src.indexOf(from); return src.slice(a, src.indexOf(to, a)); };
  it('the title\'s shelf has no Infect a Friend button', () => {
    expect(block('function titleScreenHtml(', '\nfunction renderMenu(')).toMatch(/\$\{INFECT_LIVE \? shelf\('infect', 'infect', 'Infect a Friend'/);
  });
  it('the Infect page has Duels alone', () => {
    expect(block('<h2 class="infectHead">Infect</h2>', '${backRow()}`;')).toMatch(/\$\{INFECT_LIVE \? `<button data-menu="infect"/);
  });
  it('the title\'s Infect choice, while closed, names the wave that opens it in this build', () => {
    expect(block('function titleScreenHtml(', '\nfunction renderMenu(')).toMatch(/Opens once the heart's wave \$\{hubOpensAt\(\)\} is cleared/);
  });
  it('a wave that would have opened it says nothing of it', () => {
    const fn = block('function unlockToast(', '\nfunction autosave(');
    expect(fn).toMatch(/\.filter\(\(k\) => INFECT_LIVE \|\| k !== 'infect'\)/);
  });
  it('the end screens\' invitations ask the menu, which asks the switch', () => {
    expect(src).toMatch(/const infectShown = \(\) => modesNow\(\)\.show\.infect;/);
    expect(src).toMatch(/const infectBtn = \(\) => \(infectShown\(\) \?/);
    expect(block('function endActions(', 'function debriefHtml(')).toMatch(/const infect = infectShown\(\) \?/);
  });
});

describe('held back, nothing kept on the device is touched', () => {
  it('the ranking keeps its matches against friends, and still names them in its history', () => {
    const saved = { rating: 1034, peak: 1050, games: 2, wins: 1, log: [
      { date: '2026-12-20T10:00:00.000Z', kind: 'infect-attack', won: true, eff: 0.6, opp: 1000, delta: 18, after: 1018, vs: 'Sam' },
      { date: '2026-12-21T10:00:00.000Z', kind: 'infect-defence', won: false, eff: 0, opp: 1100, delta: -12, after: 1006, vs: 'Sam' }], seen: [] };
    const back = readRatingSave(JSON.parse(JSON.stringify(saved)));
    expect(back.log.map((e) => e.kind)).toEqual(['infect-attack', 'infect-defence']);
    expect(KIND_WORDS['infect-attack']).toBe('Your outbreak'); expect(KIND_WORDS['infect-defence']).toBe("A friend's outbreak");
  });
  it('the exchanges are read as before, and never written or removed because the mode is held back', () => {
    expect(src).toMatch(/let infectSave: InfectSave = kept\(INFECT_KEY, readInfectSave\);/);
    expect(src).not.toMatch(/removeItem\(INFECT_KEY\)/);
    expect((src.match(/saveInfect\(\)/g) ?? []).length, 'the saves there were, no more').toBe(3);
  });
});
