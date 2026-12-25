import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { setText, setAttr, setHidden, setStyle } from '../src/write';
import { drawEcg } from '../src/ecg';
import { newGame } from '../src/sim';

/** An element that counts what is written to it. */
function counted() {
  const at = new Map<string, string>(), styles: string[] = []; let text = '', hidden = false, writes = 0;
  return {
    get textContent() { return text; }, set textContent(v: string) { text = v; writes++; },
    get hidden() { return hidden; }, set hidden(v: boolean) { hidden = v; writes++; },
    getAttribute: (n: string) => at.get(n) ?? null, setAttribute: (n: string, v: string) => { at.set(n, v); writes++; },
    style: { setProperty: (n: string, v: string) => { styles.push(`${n}: ${v}`); writes++; } },
    get writes() { return writes; }, styles,
  };
}

describe('Writing to the page only what is not there already', () => {
  it('a text', () => {
    const el = counted();
    setText(el, '20/20'); setText(el, '20/20'); setText(el, '20/20');
    expect(el.writes).toBe(1);
    setText(el, '19/20');
    expect(el.writes).toBe(2); expect(el.textContent).toBe('19/20');
  });
  it('an attribute, an empty one the first time too', () => {
    const el = counted();
    setAttr(el, 'title', ''); setAttr(el, 'title', ''); setAttr(el, 'aria-label', 'Pause'); setAttr(el, 'aria-label', 'Pause');
    expect(el.writes).toBe(2);
    setAttr(el, 'aria-label', 'Resume');
    expect(el.writes).toBe(3); expect(el.getAttribute('aria-label')).toBe('Resume');
  });
  it('whether it is hidden', () => {
    const el = counted();
    setHidden(el, false); setHidden(el, true); setHidden(el, true); setHidden(el, false);
    expect(el.writes).toBe(2); expect(el.hidden).toBe(false);
  });
  it('a style, compared with what was written and not with what the browser makes of it', () => {
    const el = counted(), other = counted(), third = `${100 / 3}%`; // (a browser gives 33.3333% back)
    setStyle(el, 'width', third); setStyle(el, 'width', third); setStyle(el, '--tone', '#2f6fa0'); setStyle(other, 'width', third);
    expect(el.styles).toEqual([`width: ${third}`, '--tone: #2f6fa0']); expect(other.writes).toBe(1);
    setStyle(el, 'width', '50%');
    expect(el.writes).toBe(3);
  });
});

describe('What is brought up to date on every frame', () => {
  const main = readFileSync('src/main.ts', 'utf8');
  /** A function's own text, from its first line to the brace that closes it. */
  const body = (name: string) => { const from = main.indexOf(`\nfunction ${name}(`); expect(from, name).toBeGreaterThan(0); return main.slice(from, main.indexOf('\n}', from)); };
  // (a line that writes only after asking whether the thing changed says so with an if, or a class toggled)
  const bare = (text: string) => text.split('\n').filter((l) => /\.(textContent|className|title|innerHTML|hidden) = |\.setAttribute\(|\.style\.\w+ = |\.dataset\.\w+ = |\.style\.setProperty\(/.test(l) && !/^\s*(\/\/|if \()/.test(l)).map((l) => l.trim());
  for (const f of ['renderHud', 'renderVitals', 'renderHudWave', 'renderFieldStart', 'attackerHud', 'renderOrganTag'])
    it(`${f} writes nothing that is there already`, () => { expect(bare(body(f))).toEqual([]); });
});

describe('The style sheet', () => {
  const css = readFileSync('src/style.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  it('never asks the whole page what it holds: every change anywhere on it would be asked about again', () => {
    const asked = [...css.matchAll(/(^|[\s,}])((?:html|body|#app|#field)[^\s,{]*:has\()/g)].map((m) => m[2]);
    expect(asked).toEqual([]);
  });
  it('is told instead: that a card is open over the map, and that a boss is out', () => {
    const main = readFileSync('src/main.ts', 'utf8');
    for (const c of ['card-open', 'boss-up']) { expect(css, c).toContain(`body.shell.${c}`); expect(main, c).toContain(`classList.toggle('${c}'`); }
  });
});

describe('What stands still costs nothing', () => {
  it('the pulse strip draws its trace and nothing else: its squares are printed on it by the style sheet', () => {
    const calls: string[] = [], ctx = new Proxy({}, { get: (_, k) => (...a: unknown[]) => { calls.push(String(k)); return a; }, set: () => true });
    (globalThis as { window?: unknown }).window = { devicePixelRatio: 2 };
    try { drawEcg({ getContext: () => ctx, clientWidth: 118, clientHeight: 28, width: 0, height: 0 } as unknown as HTMLCanvasElement, newGame(0), 20, 0); }
    finally { delete (globalThis as { window?: unknown }).window; }
    expect(calls.filter((c) => c === 'stroke')).toHaveLength(1);
    expect(readFileSync('src/style.css', 'utf8')).toMatch(/#ecg \{[^}]*repeating-linear-gradient/);
  });
  it('the tutorial\'s pointer line runs only while it points at something', () => {
    expect(readFileSync('src/main.ts', 'utf8')).toMatch(/coachLink\.id = 'coachLink';[^\n]*coachLink\.style\.display = 'none';/);
  });
  it('a boss\'s health slides along its bar without the page being laid out again', () => {
    const css = readFileSync('src/style.css', 'utf8'), rules = [...css.matchAll(/#bossBar \.bar i \{([^}]*)\}/g)].map((m) => m[1]).join(' ');
    expect(rules).toContain('transform: translateX('); expect(rules).not.toMatch(/transition: width/);
    expect(readFileSync('src/notices.ts', 'utf8')).toContain('<span class="bar"><i style="--at:');
  });
});
