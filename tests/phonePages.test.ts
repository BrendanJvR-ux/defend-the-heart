// The pages on a phone held sideways: buttons a finger can press, and the little height for what the page is about.
// (What a browser makes of these rules is measured on thirteen phone windows: RELEASE_CHECKLIST.md.)
import { describe, it, expect, vi } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { keepInPlace, whenUpright } from '../src/orientation';
import { sideWidth } from '../src/callout';
import { roundBoxes } from '../src/ink';
import { PHONES } from './phones';
const css = readFileSync('src/style.css', 'utf8');
const part = css.slice(css.indexOf('/* ── Phones held sideways: the pages'), css.indexOf('/* ── end of the pages on a phone'));
/** What the phone's part says of a property for a selector. */
const says = (sel: string, prop: string) => { const e = sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); return part.match(new RegExp(`(?:^|[\\n;} ,])${e}(?:, [^{]*)? \\{[^}]*?\\b${prop}: ([^;}]+)`))?.[1]; };

describe('the pages on a phone held sideways', () => {
  it('stand together, last in the sheet, so they hold against the general rules', () => {
    expect(part.length).toBeGreaterThan(400); expect(part).toMatch(/@media \(orientation: landscape\) and \(max-height: 540px\)/);
    expect(css.lastIndexOf('#menu .backRow button {')).toBeGreaterThan(css.indexOf('.backRow button { min-height: 30px'));
  });
  it('the way back, and the one thing a page is for beside it, are 40 px high; every other button 36 or more', () => {
    expect(parseFloat(says('#menu .backRow button', 'min-height')!)).toBeGreaterThanOrEqual(40);
    for (const b of ['.labTab', '.labFoot button', '.labPage button.quiet', '.lookCard button', '.choice3 button', '.howto summary', '#replayFile']) expect(parseFloat(says(b, 'min-height') ?? '0'), b).toBeGreaterThanOrEqual(36);
  });
  it('an organ keeps its name beside its harder replays: the body is narrower there, not above the list', () => {
    expect(says('#menu .organsPage', 'grid-template-columns')).toMatch(/minmax\(0, 1fr\)$/); expect(parseFloat(says('.organRow button:not(:first-child)', 'flex')!.split(' ')[2])).toBeLessThanOrEqual(90);
    expect(css).not.toMatch(/@media \(max-width: 640px\) \{ \.organsPage/); // (a phone on its side may be 640 wide)
  });
  it('the laboratory\'s way back stands beside its name: its room has the height of both', () => {
    expect(says('.labPage', 'grid-template')).toMatch(/"foot head"/);
  });
  it('research stands beside what is picked there, however narrow the phone: a sheet at the foot would hide all of it', () => {
    const narrow = part.slice(part.indexOf('@media (orientation: landscape) and (max-height: 540px) and (max-width: 720px)'));
    expect(narrow).toMatch(/\.labSplit \{ grid-template-columns: minmax\(0, 1fr\) \d+px; \}/); expect(narrow).toMatch(/\.insPanel \{[^}]*position: sticky; top: 0; bottom: auto;[^}]*max-height: none;/);
  });
  it('the title has a tighter form for the lowest windows (280 px between a small phone\'s bars)', () => {
    expect(part).toMatch(/@media \(orientation: landscape\) and \(max-height: 320px\) \{[^@]*\.titleScreen[^@]*\.shelfBtn/);
  });
  it('a "new" badge on a way to play stands in the line of its button\'s name: on the top edge it lay over the row above (the rows stand 5 px apart), and in the corner over the name itself on six of thirteen phones', () => {
    // no corner is left to it on a phone: two buttons to a row there, and the name reaches the corner
    expect(css).not.toMatch(/\.menuButtons \.newMode \{[^}]*\b(top|right):/);
    // the button lays its name and the badge in one row, which wraps where there is no room; the line under them keeps a row of its own
    expect(says('.menuButtons button:has(> .newMode)', 'flex-flow')).toBe('row wrap');
    expect(says('.menuButtons button:has(> .newMode)', 'align-content')).toBe('center');
    expect(says('.menuButtons button:has(> .newMode) > small', 'flex')).toBe('0 0 100%');
    expect(says('.menuButtons button:has(> .newMode) > .newMode', 'position')).toBe('static');
    expect(parseFloat(says('.menuButtons button:has(> .newMode) > .newMode', 'font-size')!)).toBeGreaterThanOrEqual(10.5);
  });
  it('the title\'s small "the" is never under 10.5 px, however low the window (it was 0.42 of a 24 px title: 10.1 px)', () => {
    expect(css).toMatch(/\.logoThe \{[^}]*font-size: max\(0\.42em, 10\.5px\)/);
  });
  it('no words of a page are smaller than 10.5 px there', () => {
    for (const [, sel, size] of part.matchAll(/([^{};\n]+) \{[^}]*?font-size: ([\d.]+)px/g)) expect(+size, sel).toBeGreaterThanOrEqual(10.5);
  });
  it('health and energy stay apart in the narrow column, in the widest letters and however much energy there is', () => {
    const main = readFileSync('src/main.ts', 'utf8'); expect(main).toMatch(/classList\.toggle\('long', s\.energy >= 1000\); el\.classList\.toggle\('longer', s\.energy >= 10000\)/);
    // (the widest bold figures measured are 0.68 of their size wide; the column's inside, less the two pictures and their gaps)
    const size = (sel: string) => +(css.match(new RegExp(`#hud ${sel} \\{[^}]*font-size: ([\\d.]+)px`))?.[1] ?? NaN), room = 138 - 4 - 14 - 2 * 16;
    for (const [n, e] of [[4, '#energy\\.long'], [5, '#energy\\.longer']] as const) expect('24/24'.length * 0.68 * size('#hp') + n * 0.68 * size(e), e).toBeLessThan(room - 3);
  });
  it('what stands beside the column keeps clear of all of it, on a phone with a notch too', () => {
    // (the column is moved in by the notch: whatever goes by its reach, the panel first, must be moved with it)
    expect(css).toMatch(/body\.shell\.compact \{[^}]*--dock-r: calc\(var\(--col-w\) \+ 6px \+ max\(4px, env\(safe-area-inset-right, 0px\)\)\);/);
    expect(css).toMatch(/body\.shell\.compact #app #panel \{[^}]*right: var\(--dock-r\)/);
  });
  it('closing the list of kinds and choosing its second kind are two places for a finger, and a heading that folds is one', () => {
    const at = (sel: string, prop: string) => parseFloat(css.match(new RegExp(`${sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} \\{[^}]*?\\b${prop}: ([\\d.]+)px`))?.[1] ?? 'NaN');
    expect(at('body.shell.compact #app .kindsCard h3', 'min-height')).toBeGreaterThanOrEqual(at('body.shell.compact #app .popover .x', 'min-height') - 4);
    expect(at('body.shell.compact #app .popover .x', 'min-height')).toBeGreaterThanOrEqual(36); expect(at('body.shell.compact #app .popover .x', 'min-width')).toBeGreaterThanOrEqual(38);
    expect(at('body.shell.compact #panel summary', 'min-height')).toBeGreaterThanOrEqual(34);
  });
  it('the tutorial\'s buttons and the game\'s menu are for a finger too, and all of the menu shows on the lowest phone', () => {
    const one = (re: RegExp) => +(css.match(re)?.[1] ?? NaN);
    expect(one(/body\.shell\.compact #app \.coachButtons button \{[^}]*min-height: (\d+)px/)).toBeGreaterThanOrEqual(36);
    // (five rows and the organ's name in 280 px, less the plate's own edge and the shade round it)
    const row = one(/#menu \.plate > \.menuButtons button \{[^}]*min-height: (\d+)px/), gap = one(/#menu \.plate > \.menuButtons \{[^}]*gap: (\d+)px/);
    expect(row).toBeGreaterThanOrEqual(34); expect(5 * row + 4 * gap).toBeLessThanOrEqual(200);
  });
  it('an end card stands beside the column, not under it, and what folds in it opens to a finger', () => {
    expect(css).toMatch(/body\.shell\.compact #app #overlay \{ padding: 0 var\(--dock-r\) 0 max\(4px, env\(safe-area-inset-left, 0px\)\); \}/);
    const high = (sel: string) => +(css.match(new RegExp(`body\\.shell\\.compact #overlay ${sel} \\{[^}]*min-height: (\\d+)px`))?.[1] ?? NaN);
    expect(high('details\\.more summary')).toBeGreaterThanOrEqual(38); expect(high('details\\.summary summary')).toBeGreaterThanOrEqual(34); expect(high('\\.feedbackAsk button')).toBeGreaterThanOrEqual(36);
  });
  it('the wide column of an attack or a replay repeats no button the menu has: what is left to spend stands in their place', () => {
    // (health, wave, "Infection 82 of 82" and five buttons ran into each other on a phone with wide letters)
    expect(css).toMatch(/body\.shell\.compact #hud :is\(#btnSound, #btnFull\) \{ display: none; \}/);
    expect(css, 'over, what was left to spend says nothing more').toMatch(/body\.shell\.compact\.attacking:not\(\.panel-forced\) #hud \.stat-energy \{ display: none; \}/);
  });
  it('the ways on from a duel stay in sight at the foot of its end card', () => {
    const ui = readFileSync('src/attackUi.ts', 'utf8'); expect(ui.match(/<div class="ways">.*\$\{extra\}<\/div><\/div>`/g)).toHaveLength(2);
    expect(css).toMatch(/body\.shell\.compact #overlay \.ways,\n\.endFoot \{ position: sticky; bottom: calc\(-1 \* var\(--py\)\);/);
    expect(+(css.match(/body\.shell\.compact #overlay \.ways button \{[^}]*min-height: (\d+)px/)?.[1] ?? NaN)).toBeGreaterThanOrEqual(38);
  });
  it('planning an attack: how many, which vessel and taking a group away are for a finger', () => {
    for (const b of ['.stepper button', '.agroup .x', '.agroup select']) expect(parseFloat(says(b, 'min-height') ?? '0'), b).toBeGreaterThanOrEqual(36);
  });
  it('the panel is read from its top once it is about something else: an attack launched from the foot of its plan began in the middle', () => {
    const main = readFileSync('src/main.ts', 'utf8');
    expect(main).toMatch(/function panelFor\(about: string\) \{[^}]*panel\.scrollTop = 0;/);
    for (const about of ["panelFor('replay')", "panelFor(planning() ? 'plan' : inAttack() ? 'attack' : 'organ')"]) expect(main).toContain(about);
  });
  it('the figures and the buttons of the wide column stand on the column itself, in no frames of their own', () => {
    expect(css).toMatch(/body\.shell\.compact\.panel-forced #hud :is\(\.stats-vital, \.hud-own\) \{ display: flex;[^}]*padding: 0;[^}]*background: none; border: 0;[^}]*box-shadow: none;/);
  });
  it('an endless run\'s wave and stage stand beside their picture in the narrow column: too long for one line they were pushed under it', () => {
    const main = readFileSync('src/main.ts', 'utf8'); expect(main).toContain('<span class="stageNo"> · stage ${s.stage}</span>');
    expect(css).toMatch(/body\.shell\.compact #hud \.stat-wave dd \{[^}]*position: relative; padding-left: 16px;/); expect(css).toMatch(/body\.shell\.compact #hud \.stat-wave dd::before \{[^}]*position: absolute;/);
    expect(css).toMatch(/body\.shell\.compact #hud :is\(\.waveLeft, \.stageNo\) \{ display: inline; font-size: 12px; \}/);
  });
  it('the column keeps its size at every text size: it has no room to grow, the cards and the pages beside it do', () => {
    // (at the largest the figures lay over "The wave" and the last row of cells hung out of the screen)
    expect(css).toMatch(/body\.shell\.compact #app :is\(#hud, #cellBar, #panelTab, #btnPanel, #fieldStart\) \{ --ui: 1; \}/);
  });
  it('a kind\'s name keeps to its tile, in the widest letters and with the largest text: it is as large as the tile has room for', () => {
    // ("Complement", ten letters, is 7.07 times its size wide in the widest bold ones measured, 5.94 in an iPhone's. The size goes
    // by the card's own width, which the game says: a unit that goes by the tile's (cqi) is a third larger in Safari under the
    // largest text. EDGES: the lines round the card and round the two tiles.)
    const k = css.match(/body\.shell\.compact #app \.kindsCard\.tiles b \{ font-size: min\(12\.5px, calc\(\(var\(--w\) - (\d+)px\) \* ([\d.]+)\)\); margin-right: -(\d+)px;/); expect(k).not.toBeNull();
    const px = (sel: string, prop: string) => css.match(new RegExp(`body\\.shell\\.compact #app ${sel} \\{[^}]*?\\b${prop}: ([^;}]+)`))![1].split(' ').map(parseFloat), card = px('\\.popover:is\\(\\.nodeCard, \\.kindsCard\\)', 'padding'), tile = px('\\.kindsCard\\.tiles \\.types button', 'padding'), gap = px('\\.kindsCard \\.types', 'gap')[0], EDGES = 2 * 2 + 4 * 1;
    for (const P of PHONES) for (const zoom of [1, 1.15, 1.3]) {
      const w = Math.round(sideWidth({ x: P.left, y: 4, w: P.w - P.left - P.right, h: P.h - 8 }) / zoom), room = (w - 2 * card[1] - gap - EDGES) / 2 - tile[1] - tile[3], size = Math.min(12.5, (w - +k![1]) * +k![2]);
      expect(size * 7.07, `${P.name}, text ${zoom}`).toBeLessThanOrEqual(room + +k![3] - 1); expect(size * zoom, `${P.name}, text ${zoom}`).toBeGreaterThanOrEqual(11);
    }
    expect(css).not.toMatch(/\dcq[iwhb]/); expect(readFileSync('src/main.ts', 'utf8')).toMatch(/function popWidth\([^]*?setStyle\(popover, '--w', /);
  });
  it('larger text keeps a card within the free part of the map, and a node\'s figures apart: two to a row where four have no room', () => {
    const main = readFileSync('src/main.ts', 'utf8'); expect(main).toMatch(/function popWidth\([^]*?if \(z > 1 && popover\.offsetWidth \* z > most\) setStyle\(popover, 'width'/);
    for (const card of ['placePopover', 'openPlanVessel', 'openOrgan']) expect(main.match(new RegExp(`\\nfunction ${card}\\([^]*?\\n\\}`))![0], card).toMatch(/popWidth\(/);
    expect(css).toMatch(/body\.shell\.compact #app \.popover:is\(\.nodeCard, \.inspect\) \{ container-type: inline-size; \}/);
    // (measured: "+56%" at 16 px in the widest letters takes 47 px of its column, and a card on the narrowest phone is 190 px inside)
    const at = +(css.match(/@container \(max-width: (\d+)px\) \{ \.popover \.ncFigs:has\(> :nth-child\(4\)\) \{ display: grid; grid-template-columns: 1fr 1fr;/)?.[1] ?? NaN); expect(at).toBeGreaterThanOrEqual(190); expect(at).toBeLessThan(204);
    expect(css).toMatch(/\n\.ncFigs b \{[^}]*white-space: nowrap;/); // ("0.6 s" came apart)
  });
  it('larger text grows the pages as far as a phone has room: the choice of the largest itself hung out of the screen', () => {
    const large = parseFloat(says('body.text-large #menu .plate', 'zoom') ?? 'NaN'), larger = parseFloat(says('body.text-larger #menu .plate', 'zoom') ?? 'NaN');
    expect(large).toBeGreaterThan(1.05); expect(larger).toBeGreaterThan(large); expect(larger).toBeLessThanOrEqual(1.2);
    expect(says('.settings', 'grid-template-columns')).toBe('minmax(100px, 24%) minmax(0, 1fr)');
  });
  it('a name of research stands in whole words: where seven columns are too narrow for the longest, the tree becomes rows', () => {
    expect(says('.labSplit', 'container')).toBe('research / inline-size');
    const panel = +(part.match(/\n  \.labSplit \{[^}]*grid-template-columns: minmax\(0, 1fr\) (\d+)px;/)?.[1] ?? NaN), rows = part.match(/@container research \(max-width: (\d+)px\) \{([^]*?)\n  \}/);
    // (measured: "Complement" is 64 px wide at 11 px in the widest letters; a column keeps a pixel to either side of it)
    expect(+rows![1]).toBeGreaterThanOrEqual(7 * (64 + 2) + panel + 8 + 3 - 1); expect(rows![2]).toMatch(/\.tree \{ display: flex; flex-wrap: wrap; \}/);
    expect(says('.rname', 'padding')).toBe('0'); expect(says('.rnode', 'margin')).toBe('18px 1px 2px');
  });
});

describe('a phone turned upright', () => {
  it('is told of at the very turn that brings up the notice over the page, and not at the turn back', () => {
    let turned = () => {}, asked = '', told = 0; const q = { matches: false, addEventListener: (_: string, f: () => void) => { turned = f; } };
    whenUpright(() => { told++; }, (x) => { asked = x; return q; });
    expect(css).toContain(`@media ${asked} {\n  #rotate {`); expect(told).toBe(0);
    q.matches = true; turned(); expect(told).toBe(1); q.matches = false; turned(); expect(told).toBe(1);
  });
  it('says what to do where turning it changes nothing: an iPhone\'s rotation lock holds the page upright, and no page can undo it', () => {
    const notice = readFileSync('index.html', 'utf8').match(/<div id="rotate"[\s\S]*?<\/div><\/div>/)![0];
    expect(notice).toMatch(/Turn your phone sideways/); expect(notice).toMatch(/rotation lock/);
  });
  it('a wave, or a replay, waits under that notice as under a phone call: it went on unseen', () => {
    const main = readFileSync('src/main.ts', 'utf8');
    expect(main).toMatch(/whenUpright\(waitUnseen\)/); expect(main).toMatch(/if \(!document\.hidden\) return;\n  saveTelemetryNow\(\); waitUnseen\(\);/);
    expect(main).toMatch(/const waitUnseen = \(\) => \{\n  if \(watching\) watching\.paused = true;\n  else if \(!menuPage && s\.phase === 'combat'/);
  });
});

describe('a tablet', () => {
  it('has a node\'s card as a computer does, but what it fires at is chosen with a finger', () => {
    expect(css).toMatch(/\n\.nodeCard \.prio button \{[^}]*\}\n@media \(pointer: coarse\) \{ \.nodeCard \.prio button \{ min-height: 3[6-9]px;/);
  });
});

// What the browser of a real phone does by itself, which no window on a computer shows.
describe('a phone\'s own browser', () => {
  const sources = readdirSync('src').filter((f) => f.endsWith('.ts')).map((f) => readFileSync('src/' + f, 'utf8')).join('\n');
  it('leaves the size of the words alone: Safari enlarges them on an iPhone held sideways unless a page says no', () => {
    expect(css).toMatch(/\nhtml \{[^}]*-webkit-text-size-adjust: 100%;[^}]*text-size-adjust: 100%;/);
  });
  it('leaves the colours alone, from the loading screen on: an Android browser that darkens light pages made the name pink on parchment and the cards black over a light map', () => {
    const head = readFileSync('index.html', 'utf8').split('<style>')[0];
    expect(head).toMatch(/<meta name="color-scheme" content="only light" \/>/);
  });
  it('does not load the page anew when a finger swipes down: a wave would be gone', () => { expect(css).toMatch(/\nhtml, body \{[^}]*overscroll-behavior-y: none;/); });
  it('does not magnify the page when a field is touched: Safari does so for any smaller than 16 px, and leaves it so', () => {
    const rule = css.match(/@media \(pointer: coarse\) \{ #app :is\(([^{]*)\) \{ font-size: 16px; \} \}/); expect(rule).not.toBeNull();
    for (const kind of ['input[type="text"]', 'textarea', 'select']) expect(rule![1]).toContain(kind);
    // (every field there is of one of these kinds, or is no field for words)
    const kinds = new Set([...sources.matchAll(/<input [^>]*?type="(\w+)"/g)].map((m) => m[1])); for (const k of ['range', 'file', 'text', 'checkbox', 'radio']) kinds.delete(k); expect([...kinds]).toEqual([]);
  });
  it('gives a list to choose from the height it is asked for: Safari\'s own kind is 18 to 24 px high whatever is asked', () => {
    const rule = css.match(/\n(#app :is\([^{]*select[^{]*\)) \{ -webkit-appearance: none; appearance: none;[^}]*\}/); expect(rule).not.toBeNull();
    for (const [, owner] of css.matchAll(/([.#][\w-]+) select/g)) expect(rule![1], owner).toContain(`${owner} select`);
  });
  it('draws boxes with round corners though it has no call for them: Safari before 16, where an iPhone 7 stays, drew nothing at all', () => {
    const at: string[] = [], old = { moveTo: (x: number, y: number) => { at.push(`from ${x},${y}`); }, arcTo: (cx: number, cy: number, x: number, y: number, r: number) => { at.push(`round ${cx},${cy} to ${x},${y} by ${r}`); }, closePath: () => { at.push('closed'); } } as unknown as CanvasRenderingContext2D;
    roundBoxes(old); old.roundRect(10, 20, 40, 30, 5);
    expect(at.splice(0)).toEqual(['from 15,20', 'round 50,20 to 50,50 by 5', 'round 50,50 to 10,50 by 5', 'round 10,50 to 10,20 by 5', 'round 10,20 to 50,20 by 5', 'closed']);
    old.roundRect(0, 0, 40, 6, 8); expect(at[1], 'no rounder than the box is high').toBe('round 40,0 to 40,6 by 3');
    const own = () => {}, newer = { roundRect: own } as unknown as CanvasRenderingContext2D; roundBoxes(newer); expect(newer.roundRect, 'a browser\'s own is left alone').toBe(own);
    // (plain radii only: that is all it knows)
    for (const [, args] of sources.matchAll(/\.roundRect\(((?:[^()]|\([^()]*\))*)\)/g)) expect(args, args).not.toMatch(/\[|undefined/);
    expect(readFileSync('src/ink.ts', 'utf8')).toMatch(/\nif \(typeof CanvasRenderingContext2D !== 'undefined'\) roundBoxes\(CanvasRenderingContext2D\.prototype\);/);
  });
  it('keeps the field that is typed in above the keyboard, and the page goes back to its place when the keyboard has gone', () => {
    // (the browser moves the page for that; the page moved itself back at once, and the field lay under the keyboard)
    const on: Record<string, (() => void)[]> = {}, hear = (e: string, f: () => void) => { (on[e] ??= []).push(f); }, tell = (e: string) => { for (const f of on[e] ?? []) f(); vi.advanceTimersByTime(500); };
    const field = { matches: (q: string) => /input|textarea/.test(q) }, page = { matches: () => false }, moved: string[] = [], win = { scrollX: 0, scrollY: 0, scrollTo: (x: number, y: number) => { win.scrollX = x; win.scrollY = y; moved.push('back'); }, addEventListener: hear, visualViewport: { addEventListener: hear } }, doc = { activeElement: page as unknown, addEventListener: hear };
    vi.useFakeTimers(); vi.stubGlobal('window', win); vi.stubGlobal('document', doc);
    try {
      keepInPlace(); tell('resize'); expect(moved).toEqual([]);
      doc.activeElement = field; win.scrollY = 150; for (const e of ['resize', 'scroll', 'orientationchange']) tell(e); expect(win.scrollY, 'while typing').toBe(150);
      doc.activeElement = page; tell('focusout'); expect(win.scrollY, 'the keyboard has gone').toBe(0);
      win.scrollY = 40; tell('resize'); expect(win.scrollY, 'the browser\'s bars came or went').toBe(0);
    } finally { vi.unstubAllGlobals(); vi.useRealTimers(); }
  });
});
