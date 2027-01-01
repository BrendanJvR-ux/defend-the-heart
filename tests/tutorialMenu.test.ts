// The tutorial's place on the menus, and its run in the game's own file (2026-12-31): the tutorial is apart from the
// campaign, has its own button on the title and on the Defend page, and is pointed at until it has been played to its
// end once. (The lessons: tests/lessons.test.ts; the coach: tests/tutorial.test.ts. In a browser: .claude/qa-harness.)
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { gameMenuHtml, type GameMenuIn } from '../src/gameMenu';
import { beginPractice, type Kept } from '../src/practice';
import { freshCareer } from '../src/career';
import { freshProgress } from '../src/progress';
import { newGame } from '../src/sim';
import { LESSONS, lessonGame, lessonWords } from '../src/lessons';

const main = readFileSync('src/main.ts', 'utf8'), css = readFileSync('src/style.css', 'utf8');
const block = (from: string, to: string) => { const i = main.indexOf(from), j = main.indexOf(to, i); expect(i, from).toBeGreaterThan(0); expect(j, to).toBeGreaterThan(i); return main.slice(i, j); };
const body = (name: string) => block(`\nfunction ${name}(`, '\n}\n');
const rule = (sel: string) => { const m = css.match(new RegExp(`(?:^|\\n|\\} )${sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} \\{([^}]*)\\}`)); expect(m, sel).toBeTruthy(); return m![1]; };

describe('The tutorial has a place of its own on the menu', () => {
  const title = block('function titleScreenHtml(', '\nfunction renderMenu('), play = block('<h2>Defend</h2>', '${backRow()}`;');
  it('the title\'s shelf begins with it, under its own inked picture', () => {
    const shelf = title.slice(title.indexOf('<nav class="shelf'));
    expect(shelf).toMatch(/^<nav class="shelf[^"]*" aria-label="More">\s*\$\{shelf\('tutorial', 'tutorial', 'Tutorial'/);
    expect(main).toMatch(/\n {2}tutorial: '<[^\n]+',\n/); // (SHELF_ICON)
  });
  it('it is pointed at until the tutorial has been played to its end once, and Defend does not glow beside it meanwhile', () => {
    expect(title).toMatch(/shelf\('tutorial', 'tutorial', 'Tutorial', true, '', false, '', !career\.tutorialDone\)/);
    expect(title).toMatch(/const shelf = \([^)]*lead = false\) =>\n\s*`<button data-menu="\$\{menu\}" class="shelfBtn\$\{badge \? ' badge' : ''\}\$\{lead \? ' lead' : ''\}"/);
    expect(title).toMatch(/class="choice defend\$\{!cont && career\.tutorialDone \? ' lead' : ''\}"/);
    // and a reader of the screen is told why it stands out
    expect(title).toMatch(/lead \? ': start here' : ''/);
  });
  it('the Defend page has it too, pointed at as long, and says what it is', () => {
    expect(play).toMatch(/<button data-menu="tutorial"\$\{career\.tutorialDone \? '' : ' class="lead"'\}>Tutorial<small>\$\{esc\(tutorialLine\(\)\)\}<\/small><\/button>/);
    expect(main).toMatch(/const tutorialLine = \(\) => [^\n]*every lymph node and every combination[^\n]*/);
    expect(main).not.toContain('a guided first wave on the heart');
  });
  it('the highlight is the brass outline of the way on, and it pulses only where motion is welcome', () => {
    // (an outline, as on Defend: it stands in for the blue ring of the keyboard's place, which the title gives it first)
    expect(rule('.shelfBtn.lead')).toMatch(/outline: 3px solid var\(--brass-light\)/); expect(rule('#menu .menuButtons button.lead')).toMatch(/outline: 3px solid var\(--brass-light\)/);
    expect(css).toMatch(/@media \(prefers-reduced-motion: no-preference\) \{ body:not\(\.reduce-motion\) :is\(\.shelfBtn\.lead, #menu \.menuButtons button\.lead\) \{ animation: leadGlow /);
    expect(css).not.toContain('leadRing');
    // its gold and its brass frame are Defend's own, and they stay under the pointer and under the keyboard (where a new
    // player's title begins): the shelf's plain paper for those two would wash it out
    expect(rule('.shelfBtn.lead')).toMatch(/background: radial-gradient\([^;]*#e7cf8e\);[^}]*inset 0 0 0 [\d.]+px var\(--brass\)/);
    expect(rule('#menu .menuButtons button.lead')).toMatch(/background: radial-gradient\([^;]*#e7cf8e\);[^}]*inset 0 0 0 [\d.]+px var\(--brass\)/);
    const held = css.match(/\n\.shelfBtn\.lead:hover:not\(\[disabled\]\), \.shelfBtn\.lead:focus-visible \{([^}]*)\}/);
    expect(held, 'its own look in hand').toBeTruthy(); expect(held![1]).toMatch(/background: radial-gradient\(/); expect(held![1]).toMatch(/inset 0 0 0 [\d.]+px var\(--brass\)/);
    expect(css.indexOf(held![0])).toBeGreaterThan(css.indexOf('.shelfBtn:hover:not([disabled]), .shelfBtn:focus-visible {'));
  });
  it('a new player\'s title opens with the keyboard on the Tutorial; one with a game to continue keeps the Continue card', () => {
    expect(title).toMatch(/class="shelfBtn\$\{badge \? ' badge' : ''\}\$\{lead \? ' lead' : ''\}"\$\{lead && !cont \? ' data-first' : ''\} /);
    expect(main).toMatch(/const first = menuEl\.querySelector<HTMLButtonElement>\('\[data-first\]'\);/);
  });
  it('with Infect a Friend back on the shelf, its nine buttons still stand in two rows', () => {
    expect(title).toMatch(/<nav class="shelf\$\{INFECT_LIVE \? ' nine' : ''\}" aria-label="More">/);
    expect(rule('.shelf.nine')).toMatch(/grid-template-columns: repeat\(5, minmax\(0, 1fr\)\)/);
  });
  it('on a phone held sideways the nine stand picture over name, so that no name is cut short in a fifth of the shelf', () => {
    const phone = css.slice(css.indexOf('.shelf { grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 3px; }'));
    expect(phone.slice(0, phone.indexOf('\n}\n'))).toMatch(/\.shelf\.nine \.shelfBtn \{ flex-direction: column; [^}]*\} \.shelf\.nine \.shelfIco \{ width: 18px; height: 18px; \}/);
  });
  it('in a wide window too narrow for five long names the nine show their short ones, as on a phone', () => {
    // (the title's column is 46% of a wide window: a fifth of it carries "Daily Outbreak" only from about 1013 px of
    // window on; an upright window's column is nearly the whole width, and carries every name)
    expect(rule('.titleScreen')).toMatch(/width: min\(46vw, 560px\)/);
    expect(css).toMatch(/\n@media \(max-width: 1100px\) and \(min-aspect-ratio: 23\/20\) \{ \.shelf\.nine \.shelfBtn \.long \{ display: none; \} \.shelf\.nine \.shelfBtn \.short \{ display: inline; \} \}\n/);
    // every button of the shelf has a short name of eight letters at most: one of its own, or its name
    const short = Object.fromEntries([...main.match(/const SHELF_SHORT: Record<string, string> = \{([^}]*)\}/)![1].matchAll(/(\w+): '([^']*)'/g)].map((m) => [m[1], m[2]]));
    const names = [...title.slice(title.indexOf('<nav class="shelf')).matchAll(/shelf\('(\w+)', '\w+', '([^']*)'/g)].map((m) => [m[1], m[2]]);
    expect(names.length).toBe(9);
    for (const [k, label] of names) expect((short[k] ?? label).length, label).toBeLessThanOrEqual(8);
  });
});

describe('The tutorial is apart from the campaign', () => {
  it('the campaign starts no guided wave: an organ begun, a game carried on and a restart are the game alone', () => {
    expect(main).not.toMatch(/maybeTutorial|wantTutorial/);
    expect(body('playLevel')).not.toMatch(/\btut\b|startTutorial/); expect(body('continueRun')).not.toMatch(/\btut\b|startTutorial/);
  });
  it('the menu\'s Tutorial always opens the lessons, at the one the player had come to', () => {
    expect(main).toMatch(/\n {2}else if \(a === 'tutorial'\) startLessons\(\);\n/);
    expect(main).toMatch(/\nfunction startLessons\(from = resumeAt\(career\)\) \{/);
    expect(body('startLessons')).toMatch(/beginPractice\(\{ career, progress, s, gameShown, retryRun \}, lessonGame\(from\)\)/);
  });
  it('a lesson learned is written to the career the player keeps, at once: a page closed in the tutorial opens where it had come to', () => {
    const b = body('lessonDone');
    expect(b).toMatch(/lessonLearned\(practice\.career, i\)/); expect(b).toMatch(/saveCareer\(store, practice\.career\)/);
  });
  it('nothing else of a lesson is saved, paid or counted: the game\'s bookkeeping steps over a practice', () => {
    expect(main).toMatch(/\nfunction autosave\(\) \{\n {2}if \(practice\) return;/);
    expect(main).toMatch(/\nconst saveNow = \(\) => \{\n {2}if \(practice\) return;/);
  });
  it('what a lesson offers is what the build menu and the cells show', () => {
    expect(main).toMatch(/\nconst shown = \(\) => \(tut \? \{ \.\.\.lessonOffers\(lessonOf\(tut\)\), fresh: new Set<NodeType \| Unit>\(\) \} : revealed\(/);
  });
  it('whatever the player does in a lesson goes by the coach first, and is said when it is not part of it', () => {
    expect(main).toMatch(/\nfunction act<K extends Op>\(g: State, op: K, \.\.\.args: Args<K>\): Ret<K> \{\n {2}const why = tut && g === s \? lessonRefuses\(tut, g, op, args\) : '';\n {2}if \(why\) \{ toast\(why\);/);
    expect(main).not.toMatch(/import \{[^}]*\bact\b(?! as)[^}]*\} from '\.\/replay'/); // (the game's own is under another name: nothing goes round the coach)
    // a cell refused costs no sound and no word that it went; a place that is not the lesson's opens no list of kinds
    expect(body('sendWith')).toMatch(/^\nfunction sendWith\([^\n]*\n {2}if \(tut\) \{ const why = lessonRefuses\(tut, s, 'send', \[u, v\]\); if \(why\) \{ toast\(why\); return false; \} \}/);
    // (places lie every few units along a wall: a press beside the ringed one means it)
    expect(body('openSite')).toMatch(/if \(tut && s\.phase === 'prep' && !nodeAt\(s, id\)\) \{ id = lessonPlace\(tut, id\) \?\? id; const why = lessonRefuses\(tut, s, 'place', \[id, lessonOf\(tut\)\.build\?\.type\]\); if \(why\) \{ toast\(why\); return; \} \}/);
    expect(body('setDown')).toMatch(/^\nfunction setDown\([^\n]*\n {2}if \(tut\) id = lessonPlace\(tut, id\) \?\? id;/);
    // a lesson sends one cell: a finger held on the vessel sends no more, and says nothing
    expect(main).toMatch(/function choose\(v: VesselId\) \{ if \(sendWith\('white', v\) && !tut\) startHold\('white', v\); \}/);
  });
  it('no end card lies over a lesson: the coach says what was seen', () => {
    expect(body('renderOverlay')).toMatch(/if \(practice && \(s\.phase === 'victory' \|\| s\.phase === 'defeat'\)\) \{ overlay\.hidden = true; overlay\.innerHTML = ''; return; \}/);
  });
  it('a first career still starts on the healthy adult, and keeps what the tutorial taught before it', () => {
    const b = body('startCareer');
    expect(b).toMatch(/const \{ tutorialSeen: seen, tutorialDone, tutorialAt \} = career; career = \{ \.\.\.freshCareer\(\), tutorialSeen: seen, tutorialDone, tutorialAt \};/);
    expect(b).toMatch(/if \(!seen\) \{[^\n]*\n\s*career\.tutorialSeen = true; choosePatient\(career, 'adult'\); saveNow\(\); playLevel\(0, true\);/);
    // the tutorial itself is not a career begun: nothing in it sets that
    expect(body('endPractice')).not.toMatch(/tutorialSeen/);
  });
  it('a lesson has no boss to mark on the wave\'s track, and its panel does not ask for nodes the lesson does not want', () => {
    expect(main).toMatch(/setHidden\(\$\('bossMark'\), !!s\.endless \|\| !!s\.attack \|\| !!s\.lesson\);/);
    expect(main).toMatch(/const bare = tut \? \[\] : unguarded\(s\); return bare\.length \? `<p class="notice danger">Nothing guards the /);
  });
  it('the keyboard\'s list of places offers only the ringed one in a lesson, and the organ\'s page with its seals is not offered there', () => {
    expect(main).toMatch(/const empties = map\.SITES\.filter\(\(x\) => roomCheck\(s, x\.id\)\.ok && \(!tut \|\| x\.id === lessonOf\(tut\)\.build\?\.site\)\);/);
    expect(main).toMatch(/const foot = s\.phase === 'prep' && !tut \? `<button data-act="atlasPage" class="organBtn">/);
  });
  it('an IgG\'s aim asks the coach before a bacterium is borrowed for it, so that the coach\'s reason is the one read', () => {
    expect(body('haveTarget')).toMatch(/if \(tut\) \{ const why = lessonRefuses\(tut, s, 'borrow', \[b\]\); if \(why\) \{ toast\(why\); return false; \} \}\n\s*if \(!act\(s, 'borrow', b\)\)/);
  });
  it('the callout about picking a cell points at that cell\'s own button (on an upright tablet the bar is as wide as the map)', () => {
    expect(body('renderCoach')).toMatch(/target\?\.panel === 'cells' \? cellBar\.querySelector\(`\[data-act="pickCell"\]\[data-u="\$\{lessonOf\(tut\)\.send\?\.unit\}"\]`\) \?\? cellBar : null/);
  });
  it('an IgG\'s list of targets in a lesson holds what the heart knows: no bacterium of another organ to borrow', () => {
    expect(main).toMatch(/return aimListHtml\(mode, here\.map\(row\), \(tut \? \[\] : rest\)\.map\(row\), /);
  });
  it('by the keyboard: a kind picked in a lesson stands on the ringed place at once, and a card with buttons takes the keyboard for its first', () => {
    expect(body('pickKind')).toMatch(/at = tut \? lessonOf\(tut\)\.build\?\.site : undefined; showGhost\(\(at \? siteById\(at\) : bestPlace\(s, map\.routesOf\(v\)\[0\], t, true\)\) \?\? null\);/);
    expect(body('renderCoach')).toMatch(/if \(coachStep !== at\) \{ coachStep = at; coachSpot = null; if \(text\.next\) coachEl\.querySelector<HTMLElement>\('button'\)\?\.focus\(\{ preventScroll: true \}\); \}/);
  });
  it('Space works the card\'s button in focus once a lesson\'s wave is over, as it does between waves (during a wave it pauses)', () => {
    expect(main).toMatch(/else if \(k === K\.pause && !\(\(s\.phase === 'prep' \|\| \(!!tut && manualStep\(tut\)\)\) && pressesControl\(k, tag\)\)\) \{ e\.preventDefault\(\); togglePause\(\); \}/);
  });
  it('a cell in hand in a lesson is offered the lesson\'s vessel alone in the panel\'s list (each keeps its own key)', () => {
    expect(body('targetHtml')).toMatch(/const rows = map\.VESSEL_IDS\.map\(\(v, i\) => \(tut && v !== lessonOf\(tut\)\.send\?\.vessel \? '' : `<button data-act="targetV" data-v="\$\{v\}">\$\{esc\(vesselName\(v\)\)\}<small>\$\{view\.touch \? 'send here' : `key \$\{ROUTE_KEYS\[i\]\.toUpperCase\(\)\}`\}<\/small><\/button>`\)\)\.join\(''\);/);
  });
  it('the callout finds its place afresh when it turns from the map to a control or back (the cell to pick, then the vessel)', () => {
    expect(body('renderCoach')).toMatch(/const at = `\$\{tut\.lesson\}:\$\{tut\.step\}:\$\{tut\.card\}:\$\{target\?\.panel \?\? ''\}`; if \(coachStep !== at\)/);
  });
  it('by the keyboard: a lesson\'s node set down, the keyboard goes to Start (in the campaign it goes back to the kinds)', () => {
    expect(body('setDown')).toMatch(/if \(byKey\) \{ drawPanel\(\); \(panel\.querySelector<HTMLElement>\(tut \? '\[data-act="start"\]' : `\[data-act="pickKind"\]\[data-type="\$\{t\}"\]`\) \?\? \(tut \? \$\('fieldStart'\) : null\)\)\?\.focus\(\); \}/);
  });
  it('time stops for the coach, and the top bar says which lesson this is', () => {
    expect(main).toMatch(/else if \(!s\.paused && !\(tut && tutorialHolds\(tut, s\)\)\) advance\(s, dt\);/);
    expect(main).toMatch(/: tut \? `Tutorial · lesson \$\{tut\.lesson \+ 1\} of \$\{LESSONS\.length\}`\n/);
  });
});

describe('The practice a lesson is played as', () => {
  const kept = (): Kept => ({ career: freshCareer(), progress: freshProgress(), s: newGame(1), gameShown: true, retryRun: null });
  it('stands on the game it is given: a lesson\'s', () => {
    const k = kept(), g = lessonGame(3), { held, now } = beginPractice(k, g);
    expect(now.s).toBe(g); expect(held.s).toBe(k.s); expect(held.career).toBe(k.career); expect(now.career).not.toBe(k.career);
  });
});

describe('The game\'s menu in a lesson', () => {
  const base: GameMenuIn = { kind: 'practice', organ: 'The Heart', kicker: 'Lesson 3 of 12 · Immune Net', retry: false, restart: true, triesLeft: null, endless: false, gold: 0, canResearch: false, met: '1 of 33 kinds met', keeps: false, waits: 3 };
  const acts = (h: string) => [...h.matchAll(/data-menu="(\w+)"/g)].map((m) => m[1]);
  it('names the tutorial and the lesson, and has the lesson again and the way out of the tutorial', () => {
    const h = gameMenuHtml(base);
    expect(h).toMatch(/^<h2>The tutorial<\/h2><p class="kicker">Lesson 3 of 12 · Immune Net<\/p>/);
    expect(acts(h)).toEqual(['close', 'lessonAgain', 'endPractice', 'guide', 'howto', 'settings']);
    expect(h).toMatch(/data-menu="close" class="primary">Back to the lesson</);
    expect(h).toMatch(/data-menu="lessonAgain">Start this lesson again</);
    expect(h).toMatch(/data-menu="endPractice">Leave the tutorial<small>it waits at lesson 3, and the title is as you left it<\/small>/);
    expect(gameMenuHtml({ ...base, keeps: true })).toMatch(/it waits at lesson 3, and your own game is as you left it/);
    // (2027-01-01, from a review: it said "at this lesson" on a lesson's last card too, where the next is what waits, and
    // on the tutorial's last, where nothing does)
    expect(gameMenuHtml({ ...base, waits: 4 })).toMatch(/Leave the tutorial<small>it waits at lesson 4, and the title is as you left it</);
    expect(gameMenuHtml({ ...base, waits: null })).toMatch(/Leave the tutorial<small>it is complete, and the title is as you left it</);
    expect(main).toMatch(/\.\.\.\(practice \? \{ waits: tut && !tutorialOver\(tut\) \? resumeAt\(practice\.career\) \+ 1 : null \} : \{\}\),/);
    expect(h).not.toMatch(/practice wave|End the practice/);
  });
  it('on a phone the menu has Sound and Full screen as well, and no button of a lesson\'s menu ends the tutorial unasked', () => {
    // (2027-01-01, from a review: on a phone "Sound: on" put the lesson away without a word before it turned the sound
    // off: the two were not among what a practice keeps, and a lesson is one for every new player now)
    const keeps = main.match(/const PRACTICE_KEEPS = new Set\(\[([^\]]*)\]\)/)![1];
    const h = gameMenuHtml({ ...base, phone: { sound: true, full: false } });
    expect(acts(h)).toEqual(['close', 'lessonAgain', 'endPractice', 'guide', 'howto', 'settings', 'sound', 'fullScreen']);
    for (const a of acts(h)) expect(keeps, a).toContain(`'${a}'`);
    for (const a of acts(gameMenuHtml(base))) expect(keeps, a).toContain(`'${a}'`);
  });
  it('left with its last lesson learned the tutorial is complete: counted as done, not as skipped, and said so', () => {
    const end = body('endPractice');
    expect(end).toMatch(/const left = !!tut, over = !!tut && tutorialOver\(tut\);/);
    expect(end).toMatch(/if \(tut\) \{ note\('tutorial', over \? 'done' : 'skipped', true\); tut = null; hideCoach\(\); \}/);
    expect(end).toMatch(/toast\(`\$\{left && !over \? `The tutorial waits at lesson \$\{resumeAt\(career\) \+ 1\}\.` : 'Tutorial complete\.'\}/);
    expect(end).toMatch(/: left && !over \? '' : ' Defend begins the campaign\.'\}`\);/);
    // (Finish counts it itself, once, and puts the coach away before the practice ends)
    expect(body('finishLessons')).toMatch(/note\('tutorial', 'done', true\); tut = null; hideCoach\(\);\n  endPractice\(\);/);
  });
  it('a card of the game\'s left open over the map does not keep the coach\'s next card out of sight: it is closed when the coach turns to a new one', () => {
    // (2027-01-01, from a review: the callout steps aside under an open card, and in a lesson a press beside a card does not
    // close it; with the heart's card left open the card that ends a lesson, or the one that stops time for a cell, stayed unseen)
    // A new one is one that says something new, whatever the step: in the first lesson the card that stops time for the
    // white cell comes in the same step as the one before it, pointing at the map as that one did, and only its words differ.
    const draw = body('renderCoach');
    expect(draw).toMatch(/\{ const said = `\$\{text\.title\}\\n\$\{text\.body\}`; if \(coachSaid !== said\) \{ coachSaid = said; if \(!popover\.hidden\) closeSite\(\); \} \}/);
    // (closed before the callout is told whether a card lies over it)
    expect(draw.indexOf('if (!popover.hidden) closeSite();')).toBeLessThan(draw.indexOf("coachEl.classList.toggle('under', !popover.hidden);"));
    expect(draw.indexOf('if (!popover.hidden) closeSite();')).toBeGreaterThan(0);
    // (a coach put away forgets what it said, so the next one's first card counts as new)
    expect(body('hideCoach')).toMatch(/coachSpot = null; coachStep = coachSaid = null;/);
    // the three cards of a watching step say three things, so each is new when it comes
    for (const l of LESSONS.filter((x) => x.send)) { const w = lessonWords(l); expect(new Set([w.watch, w.send!, w.sent!].map((c) => `${c.title}\n${c.body}`)).size, l.id).toBe(3); }
  });
  it('the lesson again, and looking at a page, leave the tutorial on; anything else ends it first', () => {
    const keeps = main.match(/const PRACTICE_KEEPS = new Set\(\[([^\]]*)\]\)/)![1];
    for (const a of ['close', 'back', 'settings', 'howto', 'guide', 'guideEntry', 'endPractice', 'lessonAgain']) expect(keeps, a).toContain(`'${a}'`);
    for (const a of ['tutorial', 'shop', 'mainMenu', 'level', 'continue', 'new']) expect(keeps, a).not.toContain(`'${a}'`);
    expect(main).toMatch(/else if \(a === 'lessonAgain'\) \{ closeMenu\(\); if \(tut\) beginLesson\(tut\.lesson\); \}/);
  });
});
