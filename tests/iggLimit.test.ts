// How many IgG nodes may aim at one bacterium on an organ: two, and on the bone marrow three at TB.
import { describe, expect, it } from 'vitest';
import { BACTERIA, CONFIG, LEVELS } from '../src/config';
import { NO_PERKS } from '../src/career';
import { newGame, placeNode, buildCheck, nodeAt, iggLimit } from '../src/sim';
import * as M from '../src/level';

const free = (s: ReturnType<typeof newGame>) => M.SITES.filter((x) => !nodeAt(s, x.id)).map((x) => x.id);

describe('the IgG limit per bacterium', () => {
  const perks = { ...NO_PERKS, targets: [...BACTERIA] };
  it('the bone marrow takes a third IgG at TB, not a fourth; other bacteria there keep two', () => {
    const i = LEVELS.findIndex((L) => L.id === 'marrow'), s = newGame(i, perks);
    s.energy = 1000;
    expect(iggLimit(s, 'mtb')).toBe(3);
    expect(iggLimit(s, 'saureus')).toBe(CONFIG.iggPerTarget);
    const sites = free(s);
    for (let k = 0; k < 3; k++) expect(placeNode(s, sites[k], 'igg', ['mtb'])).toBe(true);
    expect(buildCheck(s, sites[3], 'igg', ['mtb']).reason).toBe('Already 3 IgG nodes aimed at TB on this organ.');
    expect(placeNode(s, sites[3], 'igg', ['saureus'])).toBe(true);
    expect(placeNode(s, sites[4], 'igg', ['saureus'])).toBe(true);
    expect(buildCheck(s, sites[5], 'igg', ['saureus']).ok).toBe(false);
  });
  it('elsewhere TB keeps two', () => {
    const i = LEVELS.findIndex((L) => L.id === 'lungs'), s = newGame(i, perks);
    s.energy = 1000;
    const sites = free(s);
    for (let k = 0; k < 2; k++) expect(placeNode(s, sites[k], 'igg', ['mtb'])).toBe(true);
    expect(buildCheck(s, sites[2], 'igg', ['mtb']).ok).toBe(false);
  });
});
