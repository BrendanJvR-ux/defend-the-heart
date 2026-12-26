// The painted pictures (the sprite atlas of 2026-12-26): every node in its three forms, every pathogen, the two cells
// and the eleven organs have one; the files are there, small, and of the size the code cuts them up by.
import { describe, it, expect } from 'vitest';
import { readFileSync, statSync } from 'node:fs';
import { CONFIG, LEVELS, NODE_TYPES, type PathogenType } from '../src/config';
import { SHEETS, ORGAN_ART, spriteOf, spriteSpan, FACES_UP } from '../src/pictures';
import { GALLBLADDER } from '../src/sim';
import { IGG_SKIN_OF, IGG_DYE, IGG_TIPS } from '../src/nodeArt';

/** A WebP's width and height, read from its first bytes. */
function sizeOf(file: string): [number, number] {
  const b = readFileSync(file), kind = String.fromCharCode(...b.slice(12, 16));
  expect(String.fromCharCode(...b.slice(8, 12)), file).toBe('WEBP'); expect(kind, file).toBe('VP8X'); // (the kind that can be see-through)
  return [1 + b[24] + (b[25] << 8) + (b[26] << 16), 1 + b[27] + (b[28] << 8) + (b[29] << 16)];
}
const kinds = Object.keys(CONFIG.pathogens) as PathogenType[];

describe('The painted pictures', () => {
  it('there is one for every node in each form, every pathogen and boss, the macrophage and the neutrophil', () => {
    for (const t of NODE_TYPES) for (const l of [1, 2, 3]) expect(spriteOf(`${t}${l}`)?.sheet, t + l).toBe('nodes');
    for (const t of kinds) expect(spriteOf(t)?.sheet, t).toBe(CONFIG.pathogens[t].boss ? 'bosses' : 'creatures');
    for (const c of ['white', 'neutrophil']) expect(spriteOf(c)?.sheet, c).toBe('creatures');
    expect(spriteOf('nothing')).toBeNull();
  });
  it('no two share a place, and each lies inside its sheet', () => {
    for (const [name, sh] of Object.entries(SHEETS)) {
      const [w, h] = sizeOf(`src/art/${name}.webp`), seen = new Set<string>();
      expect(w, name).toBe(sh.cell * sh.cols);
      for (const n of sh.names) { const s = spriteOf(n)!; seen.add(`${s.x},${s.y}`); expect(s.x + sh.cell, n).toBeLessThanOrEqual(w); expect(s.y + sh.cell, n).toBeLessThanOrEqual(h); }
      expect(seen.size, name).toBe(sh.names.length);
    }
  });
  it('every organ has one, over its own footprint, in its own proportions (none stretched by more than a fifth)', () => {
    for (const L of LEVELS) {
      const o = ORGAN_ART[L.id], [w, h] = sizeOf(`src/art/organ-${L.id}.webp`); expect(o, L.id).toBeTruthy();
      expect(Math.abs((o.w / o.h) / (w / h) - 1), L.id).toBeLessThan(0.2);
      expect(o.x, L.id).toBeLessThanOrEqual(-L.map.rx * 0.88); expect(o.x + o.w, L.id).toBeGreaterThanOrEqual(L.map.rx * 0.8);
      expect(o.y, L.id).toBeLessThanOrEqual(-L.map.ry * 0.88); expect(o.y + o.h, L.id).toBeGreaterThanOrEqual(L.map.ry * 0.88);
      expect(Math.max(-o.x, -o.y, o.x + o.w, o.y + o.h), L.id).toBeLessThan(420); // (the organ's own canvas)
    }
  });
  it('together they weigh less than two megabytes, and none more than 700 kB', () => {
    const files = [...Object.keys(SHEETS), ...LEVELS.map((L) => `organ-${L.id}`)].map((n) => statSync(`src/art/${n}.webp`).size);
    expect(Math.max(...files)).toBeLessThan(700_000); expect(files.reduce((a, b) => a + b, 0)).toBeLessThan(2_000_000);
  });
  it('each is drawn about as large as what it takes the place of: a boss larger than any other, a virus the smallest', () => {
    for (const t of kinds) { const n = spriteSpan(t); if (CONFIG.pathogens[t].boss) { expect(n, t).toBeGreaterThanOrEqual(76); expect(n, t).toBeLessThanOrEqual(112); } else { expect(n, t).toBeGreaterThanOrEqual(30); expect(n, t).toBeLessThanOrEqual(58); } }
    expect(Math.min(...kinds.map(spriteSpan))).toBe(spriteSpan('virus'));
  });
  it('what wears a crown or stands on legs is never turned upside down', () => {
    for (const t of ['colony', 'pandemic', 'flu', 'sepsis', 'jumper', 'hijacker'] as PathogenType[]) expect(FACES_UP.has(t), t).toBe(true);
    for (const t of ['ecoli', 'paeruginosa', 'plague', 'virus'] as PathogenType[]) expect(FACES_UP.has(t), t).toBe(false);
  });
  it('the note and the bile come from the hollow under the liver\'s right lobe, where its gallbladder was painted', () => {
    const o = ORGAN_ART.liver, m = LEVELS[2].map, u = (GALLBLADDER.x * m.rx - o.x) / o.w, v = (GALLBLADDER.y * m.ry - o.y) / o.h;
    expect(u).toBeGreaterThan(0.2); expect(u).toBeLessThan(0.36); expect(v).toBeGreaterThan(0.68); expect(v).toBeLessThan(0.9);
  });
  it('nothing waits for a picture for ever: without one, the drawing made in code stands in', () => {
    const src = readFileSync('src/pictures.ts', 'utf8'); expect(src).toContain('onerror'); expect(src).not.toContain('fetch(');
    for (const f of ['draw.ts', 'bosses.ts', 'bacteria.ts', 'nodeArt.ts']) expect(readFileSync(`src/${f}`, 'utf8'), f).toContain("from './pictures'");
  });
});

describe('The picture files', () => {
  it('are kept with the source: the rule that leaves out folders called art lets this one through', () => {
    const rules = readFileSync('.gitignore', 'utf8').split('\n');
    expect(rules.indexOf('!src/art/')).toBeGreaterThan(rules.indexOf('art/'));
  });
});

describe('An IgG looks made for its bacterium', () => {
  /** How far apart two colours look (CIE Lab; about 2 is just noticeable). */
  const lab = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v > 0.04045 ? ((v + 0.055) / 1.055) ** 2.4 : v / 12.92));
    const [x, y, z] = [(0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.9505, 0.2126 * r + 0.7152 * g + 0.0722 * b, (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.089].map((v) => (v > 0.008856 ? Math.cbrt(v) : 7.787 * v + 16 / 116));
    return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
  };
  const bugs = Object.keys(IGG_SKIN_OF) as (keyof typeof IGG_SKIN_OF)[];
  it('every bacterium has a dye of its own, none close to another', () => {
    expect(Object.keys(IGG_DYE).sort()).toEqual([...bugs].sort());
    for (const a of bugs) for (const b of bugs) if (a < b) { const p = lab(IGG_DYE[a]), q = lab(IGG_DYE[b]); expect(Math.hypot(...p.map((v, i) => v - q[i])), `${a} and ${b}`).toBeGreaterThan(24); }
  });
  it('in every form its arms end in that bacterium, clear of the letter and inside the picture\'s own room', () => {
    for (const l of [1, 2, 3] as const) {
      expect(IGG_TIPS[l].length, `form ${l}`).toBe(l === 2 ? 4 : 2);
      for (const [u, v, size] of IGG_TIPS[l]) { expect(size, `form ${l}: large enough to read on the map`).toBeGreaterThanOrEqual(l === 2 ? 0.32 : 0.4); expect(Math.hypot(u, v) - size / 2, `form ${l}`).toBeGreaterThan(0.15); expect(Math.abs(u) + size / 2, `form ${l}`).toBeLessThan(0.62); expect(-v + size / 2, `form ${l}`).toBeLessThan(0.62); }
    }
  });
});
