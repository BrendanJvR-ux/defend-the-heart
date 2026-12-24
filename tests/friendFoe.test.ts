import { describe, it, expect } from 'vitest';
import { NODE_COLORS } from '../src/nodeArt';
import { BACTERIA_LOOK, FOE_WASH } from '../src/bacteria';
import { ARMOUR, BLEB, CLOT } from '../src/personality';
import { strikePixels } from '../src/ink';
import { onePerGroup } from '../src/stage';
import type { BacteriumType, NodeType } from '../src/config';

// Friend from foe at a glance: gold and ivory belong to the player's side. Colours are compared as they are shown,
// thinned towards the paper as the inking does, in CIELAB (a difference of about 10 is plain side by side).
const PAPER = [242, 233, 212];
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const shown = (hex: string, wash: number) => rgb(hex).map((c, i) => PAPER[i] + (c - PAPER[i]) * wash);
function lab(c: number[]) {
  const [r, g, b] = c.map((v) => { const u = v / 255; return u > 0.04045 ? ((u + 0.055) / 1.055) ** 2.4 : u / 12.92; });
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const x = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047), y = f(0.2126 * r + 0.7152 * g + 0.0722 * b), z = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
const apart = (a: number[], b: number[]) => { const p = lab(a), q = lab(b); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); };
const NODE_WASH = 0.6;

describe('Friend and foe: told apart at a glance', () => {
  const igm = shown(NODE_COLORS.igm.base, NODE_WASH);
  it('no bacterium wears the gold of the IgM node, staph least of all', () => {
    for (const [type, look] of Object.entries(BACTERIA_LOOK) as [BacteriumType, { base: string }][]) expect(apart(shown(look.base, FOE_WASH), igm), type).toBeGreaterThan(22);
    expect(apart(shown(BACTERIA_LOOK.saureus.base, FOE_WASH), igm)).toBeGreaterThan(28);
  });
  it('nor do the coats, clots and decoys pathogens hide behind', () => {
    for (const [type, coat] of Object.entries(ARMOUR)) expect(apart(rgb(coat!.fill), igm), type).toBeGreaterThan(20);
    expect(apart(rgb(CLOT), igm)).toBeGreaterThan(20);
    expect(apart(rgb(BLEB), igm)).toBeGreaterThan(20);
  });
  it('a pathogen is drawn stronger than a node: more of its colour, so it stands out on the pale blood', () => {
    expect(FOE_WASH).toBeGreaterThan(NODE_WASH);
    for (const [type, look] of Object.entries(BACTERIA_LOOK) as [BacteriumType, { base: string }][]) expect(lab(shown(look.base, FOE_WASH))[0], type).toBeLessThan(74);
  });
  it('the seven nodes keep colours of their own', () => {
    const kinds = Object.keys(NODE_COLORS) as NodeType[];
    for (const a of kinds) for (const b of kinds) if (a < b) expect(apart(shown(NODE_COLORS[a].base, NODE_WASH), shown(NODE_COLORS[b].base, NODE_WASH)), `${a} and ${b}`).toBeGreaterThan(10);
  });
});

describe('A blow, and a word beside a group', () => {
  it('what is struck goes pale but keeps its ink and its colour, so it is still known', () => {
    for (const [type, look] of Object.entries(BACTERIA_LOOK) as [BacteriumType, { base: string }][]) {
      const wash = shown(look.base, FOE_WASH).map(Math.round), px = new Uint8ClampedArray([...wash, 255, 42, 30, 24, 255, 0, 0, 0, 0]);
      strikePixels(px);
      const after = [px[0], px[1], px[2]];
      expect(lab(after)[0] - lab(wash)[0], `${type} pales`).toBeGreaterThan(8);
      expect(apart(after, [255, 255, 255]), `${type} is not a white shape`).toBeGreaterThan(8);
      expect([px[4], px[5], px[6]], 'its ink').toEqual([42, 30, 24]);
      expect(px[11], 'nothing appears where there was nothing').toBe(0);
    }
  });
  it('a word beside a crowd is written once, not once a body', () => {
    const row = [0, 30, 60, 90, 120, 400, 430].map((x) => ({ x, y: 0 }));
    expect(onePerGroup(row, 100).map((p) => p.x)).toEqual([0, 120, 400]);
    expect(onePerGroup([], 100)).toEqual([]);
  });
});
