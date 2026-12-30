// The notes beside the map (src/notices.ts), and among them the game's own word: what a saved game says when it is
// carried on to an organ whose places to build have changed ("1 node moved to the nearest free place"). Its line in
// the side panel lies some 550 px down it, under what a phone, a tablet and a small window show of the panel (a phone
// keeps the panel closed besides): so it is told over the map as well, once, for long enough to read.
import { describe, it, expect, afterEach, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { CONFIG } from '../src/config';
import { newGame, resumeGame, startWave, wave } from '../src/sim';
import { snapshot as saveGame } from '../src/career';
import { createNotices } from '../src/notices';

/** A stand-in for one of the page's elements: it keeps what the notes set on it, and nothing else. */
const el = () => {
  const on = new Set<string>();
  return { hidden: true, textContent: '', innerHTML: '', id: '', className: '', scrollHeight: 0, scrollTop: 0, clientHeight: 0,
    classList: { add: (c: string) => { on.add(c); }, remove: (c: string) => { on.delete(c); }, contains: (c: string) => on.has(c), toggle: (c: string, v?: boolean) => { if (v ?? !on.has(c)) on.add(c); else on.delete(c); return on.has(c); } },
    setAttribute() {}, addEventListener() {}, prepend() {}, after() {} } as unknown as HTMLElement;
};
/** The strip of notes as the page makes it: the short note's own element, and the wave's advice that the strip adds. */
function page() {
  const made: HTMLElement[] = [];
  vi.stubGlobal('document', { createElement: () => { const e = el(); made.push(e); return e; } });
  vi.stubGlobal('MutationObserver', class { observe() {} });
  vi.stubGlobal('addEventListener', () => {});
  const toast = el(), notes = createNotices(el(), toast, el());
  return { toast, notes, hint: made.find((e) => e.id === 'waveHint')! };
}
afterEach(() => { vi.unstubAllGlobals(); });

type Notes = ReturnType<typeof createNotices>;
/** `secs` seconds of frames, sixty a second. `hint`: the wave's advice may show. `word`: the game is in sight between
 *  waves, with no menu, lesson, replay or boss's card over it. */
const run = (notes: Notes, s: Parameters<Notes['tick']>[0], secs: number, hint: boolean, word: boolean) => { for (let i = Math.round(secs * 60); i > 0; i--) notes.tick(s, 1 / 60, hint, word); };
/** How long words stay up to be read: 4.5 s and 0.28 s for each of them, 12 s at the most. */
const toRead = (text: string) => Math.min(12, 4.5 + text.split(' ').length * 0.28);
/** A game saved with a node on a place its organ no longer has, carried on: it comes with the game's word on it. */
function carried() {
  const s = newGame(0); s.energy = 500;
  const save = saveGame(s);
  save.nodes.push({ ...save.nodes[0], site: 'ghost@400L', type: 'igg', targets: ['saureus'], cost: CONFIG.nodes.igg.cost });
  const back = resumeGame(JSON.parse(JSON.stringify(save)));
  expect(back.message).toBe(`This organ's places to build have changed: ${CONFIG.nodes.igg.cost} energy paid back for what no longer fits.`);
  return back;
}

describe('the notes beside the map (src/notices.ts)', () => {
  it('a passing note stays 2.6 s', () => {
    const { toast, notes } = page(), s = newGame(0);
    notes.toast('IgM Guardian placed.'); expect(toast.hidden).toBe(false); expect(toast.textContent).toBe('IgM Guardian placed.');
    run(notes, s, 2.5, false, false); expect(toast.hidden).toBe(false);
    run(notes, s, 0.2, false, false); expect(toast.hidden).toBe(true);
  });
  it("a wave's advice stays long enough to read: 4.5 s and 0.28 s for each word, 12 s at the most", () => {
    const { hint, notes } = page(), s = newGame(0), secs = toRead(wave(s).hint);
    expect(secs).toBeGreaterThan(6);
    notes.tick(s, 1 / 60, true, false); expect(hint.hidden).toBe(false);
    run(notes, s, secs - 0.2, true, false); expect(hint.hidden).toBe(false);
    run(notes, s, 0.4, true, false); expect(hint.hidden).toBe(true);
  });
  it('a game with nothing to say shows no note', () => {
    const { toast, notes } = page(), s = newGame(0);
    expect(s.message).toBe(''); run(notes, s, 1, false, true); expect(toast.hidden).toBe(true);
  });
});

describe("the game's own word, over the map (src/notices.ts)", () => {
  it('a saved game whose nodes moved or were paid back says so over the map, once the game is in sight', () => {
    const { toast, notes } = page(), s = carried();
    expect(toast.hidden).toBe(true);
    notes.tick(s, 1 / 60, false, true);
    expect(toast.hidden).toBe(false); expect(toast.textContent).toBe(s.message);
  });
  it("it stays as long as a wave's advice of as many words: far longer than a passing note", () => {
    const { toast, notes } = page(), s = carried(), secs = toRead(s.message);
    expect(secs).toBeGreaterThan(8);
    run(notes, s, secs - 0.2, false, true); expect(toast.hidden).toBe(false);
    run(notes, s, 0.4, false, true); expect(toast.hidden).toBe(true);
  });
  it('it is told once: it does not come back when its time is up, nor after a menu was over the game', () => {
    const { toast, notes } = page(), s = carried();
    notes.tick(s, 1 / 60, false, true); expect(toast.hidden).toBe(false);
    run(notes, s, 13, false, true); expect(toast.hidden).toBe(true);
    run(notes, s, 1, false, false); run(notes, s, 1, false, true); expect(toast.hidden).toBe(true);
  });
  it('where it would not be seen (the title, a menu, the lesson, a replay, a boss\'s card) it waits, and then has its whole time', () => {
    const { toast, notes } = page(), s = carried();
    run(notes, s, 20, false, false); expect(toast.hidden).toBe(true);
    notes.tick(s, 1 / 60, false, true); expect(toast.hidden).toBe(false); expect(toast.textContent).toBe(s.message);
    run(notes, s, toRead(s.message) - 0.3, false, true); expect(toast.hidden).toBe(false);
  });
  it('it goes when the wave starts: the map is clear for the fight', () => {
    const { toast, notes } = page(), s = carried();
    run(notes, s, 1, false, true); expect(toast.hidden).toBe(false);
    expect(startWave(s)).toBe(true); expect(s.message).toBe('');
    notes.tick(s, 1 / 60, false, false); expect(toast.hidden).toBe(true);
  });
  it('it goes when a menu comes over the game', () => {
    const { toast, notes } = page(), s = carried();
    run(notes, s, 1, false, true); expect(toast.hidden).toBe(false);
    notes.tick(s, 1 / 60, false, false); expect(toast.hidden).toBe(true);
  });
  it('it goes when another game, with nothing to say, comes on the screen', () => {
    const { toast, notes } = page(), s = carried();
    run(notes, s, 1, false, true); expect(toast.hidden).toBe(false);
    notes.tick(newGame(0), 1 / 60, false, true); expect(toast.hidden).toBe(true);
  });
  it('a passing note that takes its place keeps its own time: the wave\'s start does not cut it short', () => {
    const { toast, notes } = page(), s = carried();
    run(notes, s, 1, false, true); expect(toast.textContent).toBe(s.message);
    notes.toast('IgM Guardian placed.'); expect(toast.textContent).toBe('IgM Guardian placed.');
    expect(startWave(s)).toBe(true);
    run(notes, s, 2.5, false, false); expect(toast.hidden).toBe(false); expect(toast.textContent).toBe('IgM Guardian placed.');
    run(notes, s, 0.2, false, false); expect(toast.hidden).toBe(true);
  });
  it('each game that brings a word tells it', () => {
    const { toast, notes } = page(), a = carried(), b = carried();
    run(notes, a, 13, false, true); expect(toast.hidden).toBe(true);
    notes.tick(b, 1 / 60, false, true); expect(toast.hidden).toBe(false); expect(toast.textContent).toBe(b.message);
  });
  it('the notes say whether the word stands, still to be told or up: not once it has been read', () => {
    const { notes } = page(), s = carried();
    expect(notes.wordStands(s)).toBe(true);
    run(notes, s, 1, false, false); expect(notes.wordStands(s)).toBe(true); // (behind the title or a boss's card: still to be told)
    notes.tick(s, 1 / 60, false, true); expect(notes.wordStands(s)).toBe(true);
    run(notes, s, toRead(s.message) - 0.2, false, true); expect(notes.wordStands(s)).toBe(true);
    run(notes, s, 0.4, false, true); expect(notes.wordStands(s)).toBe(false);
  });
  it('no word stands in a game with nothing to say, nor behind a passing note', () => {
    const { notes } = page(), s = newGame(0);
    expect(notes.wordStands(s)).toBe(false);
    notes.toast('IgM Guardian placed.'); notes.tick(s, 1 / 60, false, true); expect(notes.wordStands(s)).toBe(false);
  });
  it('it stands no longer once the wave starts, a menu comes over the game or a passing note takes its place', () => {
    for (const ends of ['the wave', 'a menu', 'a passing note']) {
      const { notes } = page(), s = carried();
      run(notes, s, 1, false, true); expect(notes.wordStands(s), ends).toBe(true);
      if (ends === 'the wave') startWave(s);
      if (ends === 'a passing note') notes.toast('IgM Guardian placed.');
      notes.tick(s, 1 / 60, false, ends !== 'a menu'); expect(notes.wordStands(s), ends).toBe(false);
      // (and back in the game it is not told a second time)
      run(notes, s, 3, false, true); expect(notes.wordStands(s), ends).toBe(false);
    }
  });
  it('in the stacked layout, where a note lies on the foot of the map and a tip stands there too, the tip waits for the word (src/main.ts, read as text)', () => {
    const src = readFileSync('src/main.ts', 'utf8');
    const gate = src.match(/\nfunction tips\(dt: number\) \{\n(?:  \/\/[^\n]*\n)*  if \(([^\n]+)\) \{ setHidden\(tipEl, true\); placeTip\(\); return; \}\n/)?.[1] ?? '';
    // (what held a tip back before still does)
    for (const c of ['tut', 'watching', 'menuPage', '!gameShown', 's.paused', 'inAttack()', '!bossCard.hidden']) expect(gate.split(' || ')).toContain(c);
    expect(gate.split(' || ')).toContain("(layout === 'stacked' && notices.wordStands(s))");
    // (only there: on a phone and in a wide window each note is given a place clear of the tip)
    expect(gate.match(/wordStands/g)).toHaveLength(1);
  });
  it('the page tells it whatever the panel shows, once the game is in sight between waves with nothing over it (src/main.ts, read as text)', () => {
    const src = readFileSync('src/main.ts', 'utf8');
    const calm = src.match(/\n  const calm = ([^;\n]+);\n/)?.[1] ?? '', args = src.match(/\n  notices\.tick\(s, realDt, ([^\n]+)\);\n/)?.[1] ?? '';
    for (const c of ['gameShown', '!menuPage', '!tut', '!watching', "s.phase === 'prep'"]) expect(calm.split(' && ')).toContain(c);
    // (the panel's own line lies under what a phone, a tablet and a small window show of the panel: the note does not wait on the panel)
    expect(calm).not.toContain('panelOpen');
    expect(args.slice(args.lastIndexOf(', ') + 2)).toBe('calm && bossCard.hidden');
    // the wave's advice keeps its own rule: only while the panel that says it is folded away
    expect(args.slice(0, args.lastIndexOf(', '))).toBe("calm && !s.attack && !panelOpen() && !waveHidden(s) && $('waveSummary').hidden");
  });
});
