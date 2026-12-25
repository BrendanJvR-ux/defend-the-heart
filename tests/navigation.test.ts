// The buttons that open, leave and act: none may be drawn that nothing answers, and none may know a way back of its own
// (src/pageTrail.ts holds the only one). The sources are read as text; the browser checks press them.
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { gameMenuHtml } from '../src/gameMenu';
import { duelsHtml } from '../src/attackUi';
import { infectHtml } from '../src/infectUi';
import { readInfectSave } from '../src/infect';

const files = readdirSync('src').filter((f) => f.endsWith('.ts')), read = (f: string) => readFileSync(`src/${f}`, 'utf8');
const all = files.map(read).join('\n') + readFileSync('index.html', 'utf8'), main = read('main.ts');
/** One of main.ts's functions, as written. */
const part = (from: string) => main.match(new RegExp(`\\nfunction ${from}\\([^]*?\\n\\}`))![0];
const offered = (kind: 'menu' | 'act') => [...new Set([...all.matchAll(new RegExp(`data-${kind}="([a-zA-Z]+)"`, 'g'))].map((m) => m[1]))].sort();

describe('No button is left unanswered', () => {
  it('every action a menu page or the planner offers is handled', () => {
    for (const a of offered('menu')) expect(new RegExp(`(?:\\ba|dataset\\.menu) === '${a}'`).test(main), a).toBe(true);
  });
  it('every action the panel, a plate or a card offers is handled', () => {
    for (const a of offered('act')) expect(main.includes(`=== '${a}'`) || new RegExp(`\\[data-act="?${a}"?\\]`).test(main), a).toBe(true);
  });
});

describe('One way back, for every page', () => {
  it('a button that says Back, Not now, Stay or Close asks for one step back, whatever the page', () => {
    const own = [...all.matchAll(/data-menu="([a-zA-Z]+)"[^>]*>(Back(?! up)|Not now|Stay|Close|Keep my career|Carry on)\b([^<]*)/g)]
      .filter((m) => !['back', 'labBack', 'planPresets', 'close'].includes(m[1]) && !/^Carry on at wave/.test(m[2] + m[3])).map((m) => `${m[1]}: ${m[2]}${m[3]}`);
    expect(own).toEqual([]);
  });
  it('Close leaves the menu altogether: only its first page offers it, back to what is on the screen', () => {
    expect(files.filter((f) => /data-menu="close"/.test(read(f)))).toEqual(['gameMenu.ts']);
    for (const kind of ['run', 'practice', 'attack', 'duel'] as const) expect(gameMenuHtml({ kind, organ: 'The Heart', kicker: '', retry: false, restart: true, triesLeft: null, endless: false, gold: 0, canResearch: false, met: '', keeps: false })).toMatch(/data-menu="close" class="primary">Back to the \w+</);
  });
  it('Escape, Back and a press on the shade take the same step, and no page has a fixed parent', () => {
    for (const [what, re] of [['Escape', /if \(menuPage\) \{ if \(e\.key === 'Escape'\) stepBack\(\); return; \}/], ['the shade', /e\.target === menuEl[^\n]*stepBack\(\)/], ['Back', /a === 'back' \|\| a === 'labBack'\) stepBack\(\)/]] as const) expect(re.test(main), what).toBe(true);
    for (const gone of ['menuParent', 'labFromEnd', 'PLAY_PAGES']) expect(all.includes(gone), gone).toBe(false);
  });
});

describe('A page drawn again keeps its place', () => {
  // (in Settings each choice threw the page back to its top, and the keyboard's focus to its first button)
  it('a choice made on a page patches it; only a page opened, and a room of the laboratory, are drawn from scratch', () => {
    expect(main.match(/renderMenu\(\)/g)).toHaveLength(2); expect(part('showPage')).toContain('renderMenu()'); expect(part('renderLab')).toContain('renderMenu()');
    expect(main.match(/renderMenu\(true\)/g)!.length).toBeGreaterThanOrEqual(7);
    expect(part('openMenu')).toContain('if (sameView(menuPage, p)) { menuPage = p; renderMenu(true); return; }');
  });
  it('patched, it keeps the focus where it was, unless that button is gone', () => {
    const tail = part('renderMenu').slice(-1400);
    expect(tail).toContain('if (fresh) menuEl.innerHTML = page; else morph(menuEl, page);'); expect(tail).toContain('if (!fresh && !back && menuEl.contains(document.activeElement)) return;');
  });
  it('what a page then says (a code or a link it cannot read) is brought into view: on a phone it stood under the foot', () => {
    expect(part('renderMenu').slice(-1400)).toMatch(/if \(!fresh\) menuEl\.querySelector\('\[role="alert"\]'\)\?\.scrollIntoView\(\{ block: 'nearest' \}\);/);
    expect(duelsHtml([], 'Not a code.')).toMatch(/<p class="needs small" role="alert">Not a code\.<\/p>/); expect(infectHtml(readInfectSave(null), null, 'Not a link.')).toMatch(/role="alert">Not a link\.<\/p>/);
  });
});

describe('What a page covers is out of reach', () => {
  // (Tab walked on from the title's last button into the game hidden behind it, and Enter there started a wave unseen)
  it('the map with all that lies on it, and the panel, whenever a page is open; the top bar where the page lies over it', () => {
    const f = part('syncReach');
    expect(f).toMatch(/for \(const e of \$\('field'\)\.children\) if \(e !== menuEl\) \(e as HTMLElement\)\.inert = open;/); expect(f).toContain('panel.inert = open;');
    expect(f).toMatch(/\['hud', 'foot'\]\) \$\(id\)\.inert = open && \(!gameShown \|\| layout !== 'shell'\)/);
  });
  it('from the moment it opens until it closes, and when the window changes its shape meanwhile', () => {
    for (const f of ['showPage', 'closeMenu', 'applyLayout']) expect(part(f), f).toContain('syncReach();');
  });
});

describe('A touch does one thing', () => {
  // (a browser makes a click of a touch, on whatever lies there when the finger is lifted: a list or a card opened by
  //  the touch, if it lay under the finger, was answered by it at once, and a node was bought that nobody chose)
  it('no click follows a touch on the map', () => expect(main).toMatch(/\ncanvas\.addEventListener\('touchend', \(e\) => \{ if \(e\.cancelable\) e\.preventDefault\(\); \}\);/));
});
