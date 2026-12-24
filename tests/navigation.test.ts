// The buttons that open, leave and act: none may be drawn that nothing answers, and none may know a way back of its own
// (src/pageTrail.ts holds the only one). The sources are read as text; the browser checks press them.
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { gameMenuHtml } from '../src/gameMenu';

const files = readdirSync('src').filter((f) => f.endsWith('.ts')), read = (f: string) => readFileSync(`src/${f}`, 'utf8');
const all = files.map(read).join('\n') + readFileSync('index.html', 'utf8'), main = read('main.ts');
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
