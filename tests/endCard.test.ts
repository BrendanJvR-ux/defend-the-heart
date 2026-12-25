// An organ's end: what its card says, in what order, and how its foot sits in the plate.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { spreadNoteHtml, damageShare } from '../src/summary';
import { failing, failProgress } from '../src/draw';
import { CONFIG } from '../src/config';
import { defeatTips } from '../src/advice';
import { newGame } from '../src/sim';
import { loadLevel, entryOf } from '../src/level';

const main = readFileSync('src/main.ts', 'utf8'), css = readFileSync('src/style.css', 'utf8');
const text = (h: string) => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').replace(/ ([,.:)])/g, '$1').trim();
/** One end card's markup in the page's code: from its heading to the next card's. */
const card = (from: string, to: string) => main.slice(main.indexOf(from), main.indexOf(to, main.indexOf(from)));

describe('The note on infection spread or calmed', () => {
  const rows = [{ organ: 'lungs', was: 0, now: 0.05 }, { organ: 'lymphnode', was: 0.05, now: 0.1 }], calm = rows.map((r) => ({ ...r, was: r.now, now: r.was }));
  it('names organs as the game does', () => {
    expect(text(spreadNoteHtml(rows))).toBe('Infection spread to the lungs (+5%), lymph node (+10%): their pathogens are tougher now.');
    expect(text(spreadNoteHtml(calm))).toBe('Calmed: the lungs, lymph node, by a flawless clear.');
  });
  it('one organ has "its" pathogens, the lungs and two organs "theirs"', () => {
    expect(text(spreadNoteHtml([rows[1]]))).toBe('Infection spread to the lymph node (+10%): its pathogens are tougher now.');
    expect(text(spreadNoteHtml([rows[0]]))).toBe('Infection spread to the lungs (+5%): their pathogens are tougher now.');
  });
  it('good news does not wear the colour of harm, and both are told apart when both happened', () => {
    expect(spreadNoteHtml(rows)).not.toContain('calm'); expect(spreadNoteHtml(calm)).toMatch(/class="spreadNote calm"/);
    expect(spreadNoteHtml([rows[0], calm[1]]).match(/<p /g)).toHaveLength(2); expect(spreadNoteHtml([])).toBe('');
    expect(css).toMatch(/\.spreadNote\.calm \{[^}]*border-left-color: #2c5a2c/);
  });
});

describe('The card at an organ\'s end', () => {
  it('the Daily Outbreak says once what it paid, a streak with it', () => {
    const daily = card('if (s.daily && (s.phase', "} else if (s.phase === 'victory' && !s.endless)");
    expect(daily).not.toMatch(/ gold\$\{| in all</); expect(daily.match(/D\.paid/g)).toHaveLength(1); expect(daily).toMatch(/-day streak<\/small>/);
  });
  it('says "all the damage", not "100% of the damage"', () => {
    expect([1, 0.996, 0.994, 0.5, 0.07].map(damageShare)).toEqual(['All the damage', 'All the damage', '99% of the damage', '50% of the damage', '7% of the damage']);
    expect(main).not.toMatch(/\}% of the damage/);
  });
  it('one waiting cell is "it", several are "them"', () => {
    const s = newGame(1); loadLevel(1); s.wave = 2; const one = (n: number) => { s.stock = { ...s.stock, white: n }; return defeatTips(s, entryOf, (v) => v, false).find((x) => x.id === 'cells')?.text; };
    expect(one(1)).toBe('1 white cell was still waiting: send it up the vessel taking damage.'); expect(one(2)).toMatch(/were still waiting: send them up/);
  });
  it('the facts come first and "How it went" folds under them, on every card, from one place', () => {
    const debrief = card('function debriefHtml(', 'const guideNews');
    expect(debrief.indexOf('organSummaryHtml(s, vesselName)')).toBeGreaterThan(debrief.indexOf('</dl>')); expect(main.match(/organSummaryHtml\(/g)).toHaveLength(1);
  });
  it('an organ won says what comes next, or that every organ is safe, before its figures', () => {
    const won = card('Level ${s.level + 1} complete', "s.phase === 'defeat' && s.endless");
    expect(won.indexOf('${ahead}')).toBeGreaterThan(0); expect(won.indexOf('${ahead}')).toBeLessThan(won.indexOf('${db.html}'));
    expect(main).toMatch(/const ahead = /); expect(main).toMatch(/Every organ is safe/);
  });
  it('an organ lost says so before it counts the tries', () => {
    const lost = card('} else if (s.phase === \'defeat\') {', 'holdStill()');
    expect(lost.indexOf('<h2>')).toBeGreaterThan(0); expect(lost.indexOf('<h2>')).toBeLessThan(lost.indexOf('triesLeft"'));
  });
  it('the question how the game is going does not count the organs (an older save may have more than three)', () => {
    expect(main).not.toMatch(/Three organs cleared/); expect(main).toMatch(/feedbackAsk"><p><b>How is the game going\?/);
  });
  it('the foot keeps the plate\'s inner rule whole, as a page\'s foot does', () => {
    const foot = css.match(/\n\.endFoot \{([^}]*)\}/)![1], page = css.match(/#menu \.backRow \{ position: sticky;([^}]*)\}/)![1], rule = 'linear-gradient(to top, transparent 3px, rgba(35, 26, 20, 0.55) 3px 3.8px, transparent 3.8px)';
    expect(page).toContain(rule); expect(foot).toContain(rule); expect(foot).toMatch(/bottom: calc\(-1 \* var\(--py\)\)/); expect(foot).not.toMatch(/0 34px 0/);
  });
});

describe('An organ\'s last moments, before its card', () => {
  it('are played once: not again when the game comes back from its replay, and afresh after a retry', () => {
    const game = newGame(0), replay = newGame(0), end = 100 + CONFIG.vitals.fail + 0.1;
    game.phase = replay.phase = 'defeat';
    expect(failing(game, 100)).toBe(true); expect(failing(game, end)).toBe(false);
    expect(failing(replay, end)).toBe(true); // (the replay's organ has its own)
    expect(failing(game, end + 0.1)).toBe(false); // (the game it was opened from is back: its card at once)
    game.phase = 'prep'; expect(failProgress(game, end + 1)).toBe(0); // (as the drawing asks at every frame)
    game.phase = 'defeat'; expect(failing(game, end + 2)).toBe(true); // (tried again, and lost again)
  });
});

describe('The end card\'s boxes', () => {
  it('what the gold now reaches in the laboratory is said in one form for one and for many', () => {
    expect(main).toMatch(/\$\{fresh\.length\} more to research with your gold \(/); expect(main).not.toMatch(/more research within your gold/);
  });
  it('what was paid on top is a part of the sum, and says so', () => {
    expect(main).toMatch(/<small>including \$\{esc\(lastExtras\.join\(', '\)\)\}<\/small>/); // (it read “+201 with nothing got through +25”)
  });
  it('a number is not parted from its word at the end of a line', () => {
    const facts = card('function debriefHtml', 'const guideNews');
    for (const word of ['kill', 'health', 'dealt']) expect(facts, word).toMatch(new RegExp(`\\}\\\\u00a0${word}`));
  });
  it('are as wide as each other, and a last fact with none beside it takes the row', () => {
    const css = readFileSync('src/style.css', 'utf8');
    expect(css).toMatch(/\.debrief \.facts > :last-child:nth-child\(odd\) \{ grid-column: 1 \/ -1; \}/);
    expect(css.match(/\n\.spreadNote \{[^}]*\}/)![0]).not.toMatch(/max-width/);
  });
});
