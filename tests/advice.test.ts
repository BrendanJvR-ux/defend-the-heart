// Overhaul phase 5: the defeat's recommendations come from what happened in the game (src/advice.ts).
import { describe, it, expect } from 'vitest';
import * as M from '../src/level';
import { newGame, placeNode, nodeAt, type State } from '../src/sim';
import { defeatTips } from '../src/advice';

const name = (v: string) => M.entryDef(v as never).name;
/** A heart lost with all its damage up the lower vessel, by staph, while three IgM guarded the left. */
function lost(): State {
  const s = newGame(0); s.nodes = []; s.energy = 1000;
  for (const site of M.SITES.filter((x) => x.vessel === 'left').slice(0, 3)) placeNode(s, site.id, 'igm');
  s.leaks.byVessel = { left: 0, right: 0, lower: 9, upper: 0 } as State['leaks']['byVessel'];
  s.leaks.byType = { saureus: 9 };
  s.energy = 0; s.stock.white = 0;
  return s;
}
const ids = (s: State, feverOpen = true) => defeatTips(s, M.entryOf, name, feverOpen, 10).map((t) => t.id);

describe('the defeat\'s recommendations', () => {
  it('say where the damage came in and what did it, and that the vessel was barely guarded', () => {
    const s = lost(), t = defeatTips(s, M.entryOf, name, true, 10);
    expect(t[0].id).toBe('leak'); expect(t[0].text).toMatch(/IgG aimed at/);
    expect(t.find((x) => x.id === 'thin')?.text).toBe('The lower vessel had no nodes to the left vessel\'s 3: build where the damage comes in.');
  });
  it('name what went unused: energy, cells waiting, a fever never raised', () => {
    const s = lost();
    expect(ids(s)).not.toContain('energy'); expect(ids(s)).not.toContain('cells');
    s.energy = 300; s.stock.white = 2; s.stock.neutrophil = 1;
    const t = defeatTips(s, M.entryOf, name, true, 10);
    expect(t.find((x) => x.id === 'energy')?.text).toMatch(/^You lost with 300 energy unspent: \d+ more nodes/);
    expect(t.find((x) => x.id === 'cells')?.text).toBe('2 white cells and 1 neutrophil were still waiting: send them up the vessel taking damage.');
    expect(ids(s)).toContain('fever');
    s.feverUsed = true; expect(ids(s)).not.toContain('fever');
    expect(ids(lost(), false)).not.toContain('fever'); // (not yet offered: a first heart before wave 8)
  });
  it('point at IgG aimed elsewhere, and a storm that cost health', () => {
    const s = lost(), site = M.SITES.find((x) => x.vessel === 'right' && !nodeAt(s, x.id))!;
    s.energy = 100; expect(placeNode(s, site.id, 'igg', ['saureus'])).toBe(true); s.energy = 0;
    nodeAt(s, site.id)!.targets = ['ecoli'];
    expect(ids(s)).toContain('aim');
    nodeAt(s, site.id)!.targets = ['saureus'];
    expect(ids(s)).not.toContain('aim');
    s.stats.stormLoss = 3;
    expect(defeatTips(s, M.entryOf, name, true, 10).find((x) => x.id === 'storm')?.text).toMatch(/^The cytokine storm cost 3 health/);
  });
  it('give three at most, the most telling first, and nothing made up when nothing leaked', () => {
    const s = lost(); s.energy = 300; s.stock.white = 2; s.stats.stormLoss = 4;
    expect(defeatTips(s, M.entryOf, name).map((t) => t.id)).toEqual(['leak', 'thin', 'energy']);
    const quiet = newGame(0); quiet.feverUsed = true; quiet.energy = 0;
    expect(defeatTips(quiet, M.entryOf, name)).toEqual([]);
  });
});

describe('a slow device', () => {
  it('is offered a lower Graphics setting once plainly slow, never below Low', async () => {
    const { slowerQuality } = await import('../src/settings');
    expect(slowerQuality('high', 599, 599)).toBeNull(); // (too few frames to judge)
    expect(slowerQuality('high', 600, 149)).toBeNull(); // (under a quarter slow)
    expect(slowerQuality('high', 600, 150)).toBe('medium');
    expect(slowerQuality('medium', 1000, 400)).toBe('low');
    expect(slowerQuality('low', 1000, 1000)).toBeNull();
  });
});
