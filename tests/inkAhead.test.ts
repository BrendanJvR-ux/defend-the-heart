import { describe, it, expect } from 'vitest';
import { inked } from '../src/ink';
import { waveArt, drawPathogen, drawWhiteCell, drawNeutrophil, artScale } from '../src/draw';
import { shownSize, CELL_SHOW } from '../src/stage';
import { CONFIG, type PathogenType } from '../src/config';
import { fakePage, canvas, made } from './fakePage';

fakePage();

describe('An inked picture', () => {
  it('serves for every size near the one it was made for, from half to an eighth more', () => {
    const at = (px: number) => inked('test:near', px, 40, 40, () => {});
    const c = at(4);
    for (const px of [2, 2.2, 2.6, 3, 3.4, 3.9, 4, 4.1]) expect(at(px), `at ${px}`).toBe(c);
    expect(made.n).toBe(1);
    expect(at(6)).not.toBe(c); expect(made.n).toBe(2);
  });
  it('is never less sharp than it should be by more than an eighth, at whatever size it is asked for first', () => {
    for (let px = 1; px < 9; px += 0.07) { const c = inked(`test:first:${px}`, px, 40, 40, () => {}); expect(c.width / 40 / px, `at ${px}`).toBeGreaterThan(0.888); expect(c.width / 40 / px, `at ${px}`).toBeLessThan(1.6); }
  });
});

describe('A wave\'s pictures, made while the player builds', () => {
  const SCALE = 1.31; // (device pixels to a map unit: 1440 × 900 at double density)
  const play = (types: PathogenType[]) => {
    const c = canvas().getContext(); made.n = 0;
    for (const type of types) for (let t = 0; t < 13; t += 1 / 30) for (const hit of [0, 0.1]) {
      // (swelling up out of the vessel's mouth, breathing, and the camera leaning in)
      const born = Math.min(1, 0.55 + t * 0.4), z = SCALE * shownSize(type) * born * (1 + Math.sin(t * 1.5) * 0.025) * (t > 6 && t < 8 ? 1.03 : 1);
      c.save(); c.scale(z, z); drawPathogen(c, type, 0, 0, t, hit, artScale(type), t); c.restore();
    }
    return made.n;
  };
  it('are all there when it comes: none is made for any pathogen as it arrives, moves and is struck', () => {
    const types = Object.keys(CONFIG.pathogens) as PathogenType[];
    for (const type of types) {
      const c = canvas().getContext();
      for (const job of waveArt(c, [type], [], SCALE, 1)) job();
      expect(play([type]), type).toBe(0);
    }
  });
  it('and so are the player\'s cells', () => {
    const c = canvas().getContext();
    for (const job of waveArt(c, [], ['white', 'neutrophil'], SCALE, 1)) job();
    const d = canvas().getContext(); made.n = 0;
    d.scale(SCALE * CELL_SHOW, SCALE * CELL_SHOW);
    for (let t = 0; t < 4; t += 1 / 30) { drawWhiteCell(d, 0, 0, 0, t, 1.6); drawWhiteCell(d, 0, 0, 0.1, t, 1.6); drawNeutrophil(d, 0, 0, 20, t); }
    expect(made.n).toBe(0);
  });
  it('are one short job each, a boss\'s first where it comes first', () => {
    const c = canvas().getContext(), boss = (Object.keys(CONFIG.pathogens) as PathogenType[]).find((t) => CONFIG.pathogens[t].boss)!;
    const jobs = waveArt(c, [boss, 'virus'], [], SCALE * 2.1, 1); made.n = 0;
    jobs[0](); expect(made.n).toBe(1); jobs[1](); expect(made.n).toBe(2);
    expect(jobs.length).toBeGreaterThanOrEqual(66);
  });
});
