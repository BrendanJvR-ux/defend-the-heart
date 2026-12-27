// A new player's first hour: the main menu opening up, help after a loss, and the feedback card.
import { describe, it, expect } from 'vitest';
import { menuModes, hasPlayed, MODES, DEFEND_MODES, INFECT_MODES, hasNew, assistOffered, assistEnergy, ASSIST, shouldAskFeedback, FEEDBACK_AFTER, readFeedback, addFeedback, feedbackMessage, feedbackLine, FEEDBACK_KEEP, FEEDBACK_CHARS } from '../src/firstHour';
import { readFileSync } from 'node:fs';
import { freshCareer, saveCareer, loadCareer, snapshot, onOrganEnd, perksOf, type Career, type KV } from '../src/career';
import { newGame, startWave, step, STEP } from '../src/sim';
import { freshTelemetry, saveTelemetry, loadTelemetry, telemetryText } from '../src/telemetry';

const memory = (): KV => { const m = new Map<string, string>(); return { get: (k) => m.get(k) ?? null, set: (k, v) => { m.set(k, v); } }; };

describe('the main menu opens up as the career goes', () => {
  it('a brand-new player sees no locked modes, and is told what opens next', () => {
    const m = menuModes({ heartCleared: false, careerDone: false, started: false, seen: [] });
    expect(MODES.filter((k) => m.show[k])).toEqual([]);
    expect(m.next).toMatch(/Clear the heart/);
    expect(Object.values(m.fresh).some(Boolean)).toBe(false);
  });
  it('once playing, the collection shows; clearing the heart opens the rest, each new until visited', () => {
    expect(menuModes({ heartCleared: false, careerDone: false, started: true, seen: [] }).show.collection).toBe(true);
    const m = menuModes({ heartCleared: true, careerDone: false, started: true, seen: ['daily'] });
    expect(m.show.daily && m.show.duels && m.show.infect).toBe(true);
    expect(m.show.endless).toBe(false); expect(m.next).toMatch(/Endless/);
    expect(m.fresh.daily).toBe(false); expect(m.fresh.duels).toBe(true); expect(m.fresh.collection).toBe(false);
    const done = menuModes({ heartCleared: true, careerDone: true, started: true, seen: [...MODES] });
    expect(done.show.endless).toBe(true); expect(done.next).toBe(''); expect(Object.values(done.fresh).some(Boolean)).toBe(false);
  });
  it('a duel already played (from a friend\'s link, say) keeps Duels on the menu', () => {
    expect(menuModes({ heartCleared: false, careerDone: false, started: true, seen: [], usedDuels: true }).show.duels).toBe(true);
  });
  it('Infect a Friend opens with the heart, and stays shown once a link has been sent or opened', () => {
    expect(menuModes({ heartCleared: false, careerDone: false, started: true, seen: [] }).show.infect).toBe(false);
    expect(menuModes({ heartCleared: true, careerDone: false, started: true, seen: [] }).show.infect).toBe(true);
    expect(menuModes({ heartCleared: false, careerDone: false, started: false, seen: [], usedInfect: true }).show.infect).toBe(true);
  });
  it('the modes open as the heart is learned: Infect a Friend after its wave 2, the daily and Duels after wave 3, the rest with the heart', () => {
    const at = (w: number) => menuModes({ heartCleared: false, heartWaves: w, careerDone: false, started: true, seen: [] });
    expect(at(1).show.infect).toBe(false); expect(at(1).next).toMatch(/wave 2 to open Infect a Friend/);
    expect(at(2).show.infect).toBe(true); expect(at(2).show.daily).toBe(false); expect(at(2).show.duels).toBe(false);
    expect(at(2).next).toMatch(/wave 3 to open the Daily Outbreak and Duels/);
    expect(at(3).show.daily).toBe(true); expect(at(3).show.duels).toBe(true);
    // (nothing waits for the heart itself any more: the two modes that did are gone, and the menu says what is next)
    expect(at(9).next).toMatch(/Clear every organ to open Endless/);
    expect(MODES).toEqual(['daily', 'endless', 'duels', 'infect', 'collection']);
    const cleared = menuModes({ heartCleared: true, careerDone: false, started: true, seen: [] });
    for (const k of ['infect', 'daily', 'duels'] as const) expect(cleared.show[k], k).toBe(true);
    // a save from before the waves were counted, with the heart cleared, keeps everything open
    expect(menuModes({ heartCleared: true, heartWaves: undefined, careerDone: false, started: true, seen: [] }).show.daily).toBe(true);
  });
});

describe('the Atlas, the Field Guide and Stats & Replays open with the first game', () => {
  const open = (c: Career, replays = 0) => menuModes({ heartCleared: !!c.cleared[0], heartWaves: c.heartWaves, careerDone: false, started: hasPlayed(c, replays), seen: [] }).show.collection;
  it('and stay open for a new player who loses the heart in its very first wave: that game is over, but it was played', () => {
    const c = freshCareer(), s = newGame(0, perksOf(c));
    expect(open(c), 'nothing played yet').toBe(false);
    c.run = snapshot(s); expect(open(c), 'during the first game').toBe(true);
    startWave(s); for (let n = 0; s.phase === 'combat' && n < 60 * 300; n++) step(s, STEP);
    expect(s.phase, 'the first wave, with no node added').toBe('defeat');
    onOrganEnd(c, s); expect([c.run, c.cleared.some(Boolean), c.gold], 'what it leaves: no game, no organ, no gold').toEqual([null, false, 0]);
    expect(open(c), 'after it').toBe(true);
    const kv = memory(); saveCareer(kv, c); expect(open(loadCareer(kv)), 'and when the game is opened again').toBe(true);
  });
  it('a game that left nothing but its replay counts too: a friend\'s outbreak, or one from before the career was begun anew', () => {
    expect(open(freshCareer(), 1)).toBe(true); expect(open(freshCareer(), 0)).toBe(false);
  });
  it('the menu asks for a game played, not for a career to keep, and all three pages go by it', () => {
    const src = readFileSync('src/main.ts', 'utf8');
    expect(src).toMatch(/\nconst modesNow = \(\) => menuModes\(\{[^\n]*started: hasPlayed\(career, replays\.length\)/);
    expect(src).toContain('const coll = mm.show.collection'); for (const k of ['atlas', 'guide', 'stats']) expect(src).toMatch(new RegExp(`shelf\\('${k}', '${k}', '[^']+', coll`));
  });
});

describe('every way to play sits under Defend or Infect', () => {
  const src = readFileSync('src/main.ts', 'utf8');
  const block = (from: string, to: string) => { const i = src.indexOf(from), j = src.indexOf(to, i); expect(i).toBeGreaterThan(0); expect(j).toBeGreaterThan(i); return src.slice(i, j); };
  const actions = (html: string) => [...html.matchAll(/data-menu="(\w+)"/g)].map((m) => m[1]);
  const title = block('function titleScreenHtml(', '\nfunction renderMenu(');
  const play = block('<h2>Defend</h2>', '${backRow()}`;');
  const hub = block("<h2 class=\"infectHead\">Infect</h2>", '${backRow()}`;');
  it('the title screen: Continue, then Defend and Infect, then the shelf (atlas, research lab, guide, the Daily Outbreak, Infect a Friend, stats, settings, how to play)', () => {
    // (the last is the ranking in the foot line, a second way to Stats, which is on the shelf too: since 2026-12-24)
    expect(actions(title)).toEqual(['continue', 'level', 'play', 'infectHub', 'stats']); // (the shelf's buttons are made by shelf())
    expect(title).toContain("shelf('atlas', 'atlas'"); expect(title).toContain("shelf('infect', 'infect'"); expect(title).toContain("shelf('stats', 'stats'");
    for (const k of ['atlas', 'shop', 'guide', 'daily', 'infect', 'stats', 'settings', 'howto']) expect(title).toContain(`'${k}', '`);
    // the two modes the game no longer has are nowhere on it
    for (const gone of ['creator', 'rogue', 'outbreak']) expect(title).not.toContain(`'${gone}', '`);
  });
  it('the Defend list has the career, every defending mode and the tutorial, then Back, with the line on what opens next', () => {
    expect(actions(play)).toEqual(['continue', 'level', 'new', 'organs', 'endless', 'daily', 'tutorial']); expect(play).toContain('nextOpens');
    for (const k of DEFEND_MODES) expect(play).toContain(`isNew('${k}')`);
  });
  it('the Infect page has Duels and Infect a Friend (shown locked until open), then Back', () => {
    expect(actions(hub)).toEqual(['duels', 'infect']);
    for (const k of INFECT_MODES) expect(hub).toContain(`mm.fresh.${k}`);
  });
  it('every button on the lists is handled by the menu', () => {
    for (const a of new Set([...actions(title), ...actions(play), ...actions(hub), 'atlas', 'shop', 'guide', 'daily', 'infect', 'stats', 'settings', 'howto'])) expect(src).toMatch(new RegExp(`a === '${a}'`));
  });
  it('each of the title\'s two choices is marked new when a mode under it is, never for the collection', () => {
    const none = Object.fromEntries(MODES.map((k) => [k, false])) as Record<typeof MODES[number], boolean>;
    expect([...DEFEND_MODES, ...INFECT_MODES, 'collection'].sort()).toEqual([...MODES].sort());
    for (const [mine, other] of [[DEFEND_MODES, INFECT_MODES], [INFECT_MODES, DEFEND_MODES]]) {
      expect(hasNew(none, mine)).toBe(false); expect(hasNew({ ...none, collection: true }, mine)).toBe(false);
      for (const k of mine) { expect(hasNew({ ...none, [k]: true }, mine)).toBe(true); expect(hasNew({ ...none, [k]: true }, other)).toBe(false); }
    }
    expect(title).toContain('newOn(DEFEND_MODES)'); expect(title).toContain('newOn(INFECT_MODES)');
  });
});

describe('help after a loss', () => {
  it('is offered on the next organ to clear once a try is used, not on others', () => {
    expect(assistOffered(2, 2, 1)).toBe(true);
    expect(assistOffered(2, 2, 0)).toBe(false);
    expect(assistOffered(1, 2, 1)).toBe(false);
  });
  it('gives a quarter more starting energy and a white cell', () => {
    expect(assistEnergy(200)).toBe(50); expect(ASSIST.white).toBe(1);
  });
  it('is kept in the save, by organ, and the menu\'s seen modes and the feedback asked with it', () => {
    const kv = memory(), c = freshCareer();
    c.assist = 3; c.seenModes = ['daily', 'rogue']; c.feedbackAsked = true;
    saveCareer(kv, c);
    const back = loadCareer(kv);
    expect(back.assist).toBe(3); expect(back.seenModes).toEqual(['daily', 'rogue']); expect(back.feedbackAsked).toBe(true);
    expect(loadCareer(memory()).assist).toBeUndefined();
  });
  it('keeps the combinations discovered, without repeats or junk, and an old save has none', () => {
    const kv = memory(), c = freshCareer();
    (c as { combosFound?: unknown }).combosFound = ['net', 'cascade', 'net', 42, 'x'.repeat(40)];
    saveCareer(kv, c);
    expect(loadCareer(kv).combosFound).toEqual(['net', 'cascade']);
    expect(loadCareer(memory()).combosFound).toBeUndefined();
  });
  it('keeps the most of the heart\'s waves cleared, as a whole number, and an old save has none', () => {
    const kv = memory(), c = freshCareer();
    (c as { heartWaves?: unknown }).heartWaves = 3.7; saveCareer(kv, c); expect(loadCareer(kv).heartWaves).toBe(3);
    (c as { heartWaves?: unknown }).heartWaves = 'lots'; saveCareer(kv, c); expect(loadCareer(kv).heartWaves).toBeUndefined();
  });
});

describe('the feedback card', () => {
  it('is asked for once, after the third organ cleared', () => {
    expect(shouldAskFeedback(FEEDBACK_AFTER - 1, false)).toBe(false);
    expect(shouldAskFeedback(FEEDBACK_AFTER, false)).toBe(true);
    expect(shouldAskFeedback(FEEDBACK_AFTER + 2, true)).toBe(false);
  });
  it('keeps the last ten, checked, cut to length', () => {
    let list = readFeedback(null);
    for (let i = 0; i < 12; i++) list = addFeedback(list, { date: `2026-12-${String(i + 1).padStart(2, '0')}`, rating: 'good', text: 'x'.repeat(900), organs: 3 });
    expect(list.length).toBe(FEEDBACK_KEEP); expect(list[0].date).toBe('2026-12-03'); expect(list[0].text.length).toBe(FEEDBACK_CHARS);
    expect(readFeedback([{ date: '2026-12-01', rating: 'nope', text: '' }, 7, null])).toEqual([]);
  });
  it('makes a message ready to paste as a comment: the words, how far, the kind of device and the build, nothing else', () => {
    const m = feedbackMessage({ date: '2026-12-27', rating: 'hard', text: '  The lungs,\nwave 2  ', organs: 1 }, { build: 'abc123', touch: true });
    expect(m).toBe('Defend the Heart: Too hard\nThe lungs,\nwave 2\n(1 organ cleared, on a touch screen, build abc123)');
    expect(feedbackMessage({ date: '2026-12-27', rating: 'love', text: '', organs: 0 }, { build: 'b', touch: false })).toBe('Defend the Heart: Loving it\n(no organ cleared yet, on a computer, build b)');
  });
  it('one press keeps it and copies it; the page then shows it, with a way to the game\'s own page when the build has one; every end screen leads there', () => {
    const main = readFileSync('src/main.ts', 'utf8');
    expect(main).toMatch(/data-menu="fbSave"[^>]*>Copy my feedback/); expect(main).toMatch(/if \(menuPage\.sent\)/); expect(main).toContain('GAME_PAGE ? `<a class="btn" href="${esc(GAME_PAGE)}" target="_blank" rel="noopener">');
    expect(main.match(/function endActions[^]*?\n}/)![0]).toContain('data-act="feedback"');
  });
  it('is saved with the play data and in its text, to copy and send', () => {
    const kv = memory(), t = freshTelemetry('2026-12-17');
    t.feedback = addFeedback([], { date: '2026-12-17', rating: 'confusing', text: 'What  does\nIgD do?', organs: 3 });
    t.assists = { kidney: 2 };
    saveTelemetry(kv, t);
    const back = loadTelemetry(kv);
    expect(back.feedback).toEqual(t.feedback); expect(back.assists).toEqual({ kidney: 2 });
    expect(feedbackLine(back.feedback![0])).toBe('2026-12-17 after 3 organs: Confusing · "What does IgD do?"');
    expect(telemetryText(back)).toContain('Feedback: 2026-12-17 after 3 organs: Confusing');
    expect(telemetryText(back)).toContain('Help taken after a loss: kidney ×2');
  });
});
