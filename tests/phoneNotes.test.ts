// The notes over a phone's map (a wave's advice, the organ's label, short messages, a wave's end, a tip): each in a place of
// its own where it hides no site, no vessel's mouth and no tag, with all its words where there is room and one line of
// them where there is not.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { createPhoneNotes as create, type PhoneNote } from '../src/phoneNotes';

const createPhoneNotes = (notes: PhoneNote[], zoom = () => 1) => create(notes, zoom);
/** A stand-in for a page's element: as large as its form makes it; it counts how often it is measured. */
const box = (sizes: Record<string, [number, number]>, text = 'words') => {
  const on = new Set<string>(), e = { hidden: false, textContent: text, style: {} as Record<string, string>, read: 0,
    classList: { add: (c: string) => { on.add(c); }, remove: (...c: string[]) => { for (const x of c) on.delete(x); }, contains: (c: string) => on.has(c), toggle: (c: string, v?: boolean) => { if (v ?? !on.has(c)) on.add(c); else on.delete(c); return on.has(c); } },
    size: () => sizes[Object.keys(sizes).find((f) => f && on.has(f)) ?? ''] };
  Object.defineProperty(e, 'offsetWidth', { get: () => { e.read++; return e.size()[0]; } }); Object.defineProperty(e, 'offsetHeight', { get: () => e.size()[1] });
  return e as typeof e & HTMLElement;
};
const at = (e: { style: Record<string, string>; size: () => [number, number] | number[] }) => ({ l: parseFloat(e.style.left), t: parseFloat(e.style.top), r: parseFloat(e.style.left) + e.size()[0], b: parseFloat(e.style.top) + e.size()[1] });
const apart = (p: ReturnType<typeof at>, q: ReturnType<typeof at>) => p.r <= q.l || q.r <= p.l || p.b <= q.t || q.b <= p.t;
const map = (hard: { x: number; y: number; r: number }[] = []) => () => ({ area: { x: 50, y: 4, w: 500, h: 300 }, hard, quiet: [] as { x: number; y: number; r: number }[], soft: [], course: [] as { x: number; y: number; r: number }[], x: 0, y: 0 });
const walls = Array.from({ length: 11 }, (_, i) => i).flatMap((i) => [70, 160, 250].map((y) => ({ x: 50 + i * 50, y, r: 12 })));

describe('the notes over a phone\'s map', () => {
  it('has all of its words where there is room for them, and one line of them where there is not', () => {
    const e = box({ '': [240, 90], brief: [150, 30] }), notes = createPhoneNotes([{ el: e, forms: () => ['', 'brief'] }]);
    notes.place('a', map()); expect(e.classList.contains('brief')).toBe(false); expect(notes.formOf(e)).toBe('');
    notes.place('b', map(walls)); expect(e.classList.contains('brief')).toBe(true); expect(notes.formOf(e)).toBe('brief');
    const p = at(e); for (const c of walls) expect(c.x + c.r <= p.l || c.x - c.r >= p.r || c.y + c.r <= p.t || c.y - c.r >= p.b).toBe(true);
    notes.place('c', map()); expect(e.classList.contains('brief')).toBe(false);
  });
  it('two of them never lie over each other', () => {
    const a = box({ '': [240, 90], brief: [150, 30] }), b = box({ '': [240, 120], brief: [130, 30] }), c = box({ '': [200, 40] }), notes = createPhoneNotes([{ el: a, forms: () => ['', 'brief'] }, { el: b, forms: () => ['', 'brief'] }, { el: c, forms: () => [''], must: true }]);
    for (const hard of [[], walls]) { notes.place(String(hard.length), map(hard)); expect(apart(at(a), at(b))).toBe(true); expect(apart(at(a), at(c))).toBe(true); expect(apart(at(b), at(c))).toBe(true); }
  });
  it('one with no place at all is not shown, unless it must be', () => {
    const wall = Array.from({ length: 24 }, (_, i) => Array.from({ length: 14 }, (_, j) => ({ x: 60 + i * 21, y: 14 + j * 21, r: 12 }))).flat(), a = box({ '': [240, 90], brief: [150, 30] }), b = box({ '': [200, 40] });
    const notes = createPhoneNotes([{ el: a, forms: () => ['', 'brief'] }, { el: b, forms: () => [''], must: true }]);
    notes.place('x', map(wall)); expect(a.classList.contains('noRoom')).toBe(true); expect(notes.formOf(a)).toBeNull(); expect(b.classList.contains('noRoom')).toBe(false); expect(at(b).l).toBeGreaterThan(50);
    notes.place('y', map()); expect(a.classList.contains('noRoom')).toBe(false);
  });
  it('is measured again only when it, or what it stands among, has changed', () => {
    const e = box({ '': [240, 90] }), notes = createPhoneNotes([{ el: e, forms: () => [''] }]);
    notes.place('a', map()); const n = e.read; for (let i = 0; i < 9; i++) notes.place('a', map()); expect(e.read).toBe(n);
    e.textContent = 'other words'; notes.place('a', map()); expect(e.read).toBeGreaterThan(n);
    const m = e.read; notes.place('b', map()); expect(e.read).toBeGreaterThan(m);
  });
  it('opened by a touch it has all its words, wherever they hide least; the next time it comes as a line again', () => {
    const e = box({ '': [400, 200], brief: [150, 30] }), notes = createPhoneNotes([{ el: e, forms: (open) => (open ? [''] : ['brief']) }]);
    notes.place('a', map(walls)); expect(notes.formOf(e)).toBe('brief');
    notes.open(e); notes.place('a', map(walls)); expect(notes.formOf(e)).toBe(''); expect(e.classList.contains('noRoom')).toBe(false);
    e.hidden = true; notes.place('a', map(walls)); e.hidden = false; notes.place('a', map(walls)); expect(notes.formOf(e)).toBe('brief');
  });
  it('a longer one that is read while nothing moves may lie over what stays quiet, but not over what is in play', () => {
    const quiet = walls.filter((c) => c.x < 300), play = walls.filter((c) => c.x >= 300), forms = () => ['', 'brief'], tip = box({ '': [230, 200], brief: [150, 30] }), hint = box({ '': [230, 200], brief: [150, 30] }, 'advice');
    const notes = createPhoneNotes([{ el: tip, forms, overQuiet: true }, { el: hint, forms }]), g = (hard: typeof walls, rest: typeof walls) => () => ({ ...map(hard)(), quiet: rest });
    notes.place('a', g(play, quiet)); expect(notes.formOf(tip)).toBe(''); expect(at(tip).r).toBeLessThanOrEqual(288); expect(notes.formOf(hint)).toBe('brief');
    notes.place('b', g(walls, [])); expect(notes.formOf(tip)).toBe('brief');
  });
  it('what a cell in hand does is told clear of every vessel it may be sent into, and the other notes keep off it', () => {
    const course = Array.from({ length: 26 }, (_, i) => ({ x: 50 + i * 20, y: 190, r: 14 })), cell = box({ '': [230, 60], brief: [120, 30] }), hint = box({ '': [200, 40] }, 'advice');
    const notes = createPhoneNotes([{ el: cell, forms: () => ['', 'brief'], must: true, offCourse: true }, { el: hint, forms: () => [''] }]);
    // (sites everywhere: a wave runs, and what the next touch is for are the vessels)
    notes.place('a', () => ({ ...map(walls)(), course })); expect(notes.formOf(cell)).toBe(''); const p = at(cell); expect(p.b <= 176 || p.t >= 204).toBe(true);
    notes.place('b', () => ({ ...map()(), course })); expect(apart(at(cell), at(hint))).toBe(true);
  });
  it('nor does it lie over a card that says what to do with the cell (the tutorial\'s callout): it is a line beside it where its words have no room', () => {
    // (2027-01-01, seen at two of thirteen phone sizes, 640 x 360 and 780 x 360: with a neutrophil in hand its note lay over
    // "Pick the neutrophil by the map, then tap the left vessel", the very words to be read then)
    const course = [40, 95, 150].flatMap((y) => Array.from({ length: 26 }, (_, i) => ({ x: 50 + i * 20, y, r: y === 150 ? 14 : 30 })));
    const card = { x: 190, y: 235, r: 140, ry: 65 }, clearOf = (p: ReturnType<typeof at>) => p.l >= card.x + card.r || p.r <= card.x - card.r || p.t >= card.y + card.ry || p.b <= card.y - card.ry;
    const cell = box({ '': [300, 60], brief: [120, 30] }), notes = createPhoneNotes([{ el: cell, forms: (open) => (open ? [''] : ['', 'brief']), must: true, offCourse: true }]);
    // (all of its words have room only under the last vessel, where the card stands: the line has room beside the card)
    notes.place('a', () => ({ ...map()(), course, cards: [card] })); expect(notes.formOf(cell)).toBe('brief'); expect(clearOf(at(cell))).toBe(true);
    const p = at(cell); for (const c of course) expect(c.x + c.r <= p.l || c.x - c.r >= p.r || c.y + c.r <= p.t || c.y - c.r >= p.b).toBe(true);
    // (no card: all of its words, as before)
    notes.place('b', () => ({ ...map()(), course })); expect(notes.formOf(cell)).toBe('');
    // (opened by a touch it has all its words, where they hide least)
    notes.place('c', () => ({ ...map()(), course, cards: [card] })); expect(notes.formOf(cell)).toBe('brief'); notes.open(cell); notes.place('d', () => ({ ...map()(), course, cards: [card] })); expect(notes.formOf(cell)).toBe('');
    // (and the screen says which cards: on a phone the callout, which the other notes keep off already)
    const src = readFileSync('src/main.ts', 'utf8');
    expect(src).toMatch(/hard: \[\.\.\.spots\(true\), \.\.\.entrances\(vp\.to, area\), \.\.\.tags, \.\.\.others\.map\(\(b\) => \(\{ \.\.\.b, weight: 5 \}\)\)\], cards: others \}/);
  });
  it('by touch it is told only while the cell is in hand, not over the fight once it has gone or been put down', () => {
    const src = readFileSync('src/main.ts', 'utf8');
    expect(src).toMatch(/const told = view\.touch \? inHand\(\) \?\? cellHover : cellHover\b/);
    expect(src).toMatch(/function emptyHand\(\) \{ view\.target = null; if \(view\.touch\) cellHover = null; lastSig = ''; \}/);
    // (every way a cell leaves the hand goes by it)
    expect(src.match(/view\.target = null/g)!.length).toBeLessThanOrEqual(3); expect(src).toMatch(/setHidden\(cellInfo, layout === 'compact' && !u\)/);
  });
  it('a tip waits while the player has a pathogen\'s card open, which stands at the side of the map like a node\'s', () => {
    const src = readFileSync('src/main.ts', 'utf8');
    expect(src).toMatch(/layout === 'compact' && \(panelOpen\(\) \|\| !!view\.target \|\| !inspectEl\.hidden \|\| !popover\.hidden\)/);
    expect(src).toMatch(/if \(layout === 'compact'\) \{ [^}]*sideWidth\(a\)[^}]*inspectSpot = sideSpot\(/);
  });
  it('on a larger window they are as the page has them', () => {
    const e = box({ '': [240, 90], brief: [150, 30] }), notes = createPhoneNotes([{ el: e, forms: () => ['brief'] }]);
    notes.place('a', map()); expect(e.style.left).not.toBe(''); notes.clear(); expect(e.style.left).toBe(''); expect(e.style.top).toBe(''); expect(e.classList.contains('brief')).toBe(false);
  });
  it('stands where the page asks for it however large the player has the words drawn', () => {
    const e = box({ '': [100, 40] }), notes = createPhoneNotes([{ el: e, forms: () => [''], }], () => 1.25);
    notes.place('a', () => ({ area: { x: 50, y: 4, w: 200, h: 80 }, hard: [], quiet: [], soft: [], course: [], x: 10, y: 0 }));
    // (125 x 50 in the window; its left in its own, larger, pixels)
    expect(parseFloat(e.style.left) * 1.25).toBeCloseTo(66, 0); expect(parseFloat(e.style.top) * 1.25).toBeCloseTo(10, 0);
  });
  it('a line is large enough for a finger, and says by its arrow that there is more', () => {
    const css = readFileSync('src/style.css', 'utf8'), rule = css.match(/body\.shell\.compact #app :is\(([^)]*)\):is\(\.brief, \.tiny\) \{([^}]*)\}/);
    expect(rule?.[1]).toMatch(/#waveHint/); expect(rule?.[1]).toMatch(/#waveSummary/); expect(rule?.[1]).toMatch(/#cellInfo/); expect(+(rule?.[2].match(/min-height: (\d+)px/)?.[1] ?? 0)).toBeGreaterThanOrEqual(32); expect(css).toMatch(/:is\(\.brief, \.tiny\)::after \{ content: "›"/);
    expect(css).toMatch(/body\.shell\.compact #app \.noRoom \{ visibility: hidden/);
  });
  it('takes the touches that fall on it, though a site beside it is within a finger\'s reach', () => {
    // (in a full window the cards over the map let every click through to it. Which of the rules counts is told by their
    // weight: the phones' own was the lighter one, and a touch on a line beside a site opened the site)
    const css = readFileSync('src/style.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, ''), rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter((r) => /pointer-events/.test(r[2])).map((r) => ({ sel: r[1].trim(), on: /pointer-events:\s*(\w+)/.exec(r[2])![1] }));
    const weight = (sel: string) => { const plain = sel.replace(/:is\(([^()]*)\)/g, (_, list: string) => (/#/.test(list) ? '#i' : '.c')).replace(/:not\(([^()]*)\)/g, '$1'); return (plain.match(/#[\w-]+/g) ?? []).length * 100 + (plain.match(/\.[\w-]+/g) ?? []).length; };
    for (const id of ['#waveHint', '#organTag']) for (const open of [false, true]) {
      const holds = rules.filter(({ sel }) => sel.includes(id) && /^body\.shell\b/.test(sel) && !(open ? /:not\(\.card-open\)/ : /\.card-open(?!\))/).test(sel)).map((r, i) => ({ ...r, w: weight(r.sel), i })).sort((a, b) => a.w - b.w || a.i - b.i);
      // (while a node's card is open the notes are not seen: then the map has the touch)
      expect(holds[holds.length - 1]?.on, `${id}${open ? ', a card open' : ''}`).toBe(open ? 'none' : 'auto');
    }
  });
});
