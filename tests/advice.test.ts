// Overhaul phase 5: the defeat's recommendations come from what happened in the game (src/advice.ts).
import { describe, it, expect } from 'vitest';
import * as M from '../src/level';
import { newGame, placeNode, nodeAt, levelUpNode, waveSpawns, type State } from '../src/sim';
import type { BacteriumType } from '../src/config';
import { defeatTips, heartTip } from '../src/advice';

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

describe('The heart\'s tips look at what is built', () => {
  /** The heart before wave `n`, its vessels shuffled by `vary`, with plenty to build with. */
  const before = (n: number, vary = 0) => { const g = newGame(0, undefined, undefined, 0, vary); g.wave = n; g.energy = 999; return g; };
  const coming = (g: State) => waveSpawns(g.wave, 0, 0, 'normal', g.vary);
  const up = (g: State, virus: boolean) => [...new Set(coming(g).filter((x) => (x.type === 'virus') === virus).map((x) => M.entryOf(x.vessel)))];
  const tip = (id: Parameters<typeof heartTip>[0], g: State) => heartTip(id, g, coming(g), M.entryOf, name);
  const build = (g: State, t: 'iga' | 'igg' | 'igm', v: string, targets?: BacteriumType[]) => { const x = M.SITES.find((q) => M.entryOf(q.vessel) === v && !g.nodes.some((n) => n.site === q.id))!; expect(placeNode(g, x.id, t, targets), `${t} beside ${v}`).toBe(true); };

  it('wave 3 asks for an IgA beside the vessel the viruses come up, and is done once one stands there', () => {
    for (const vary of [0, 5, 77, 4242]) {
      const g = before(3, vary), v = up(g, true)[0], other = M.ENTRY_IDS.find((x) => !up(g, true).includes(x))!;
      expect(up(g, true), 'one vessel').toHaveLength(1);
      expect(tip('heart3', g).done).toBe(false); expect(tip('heart3', g).body).toContain(name(v).toLowerCase());
      build(g, 'iga', other); // (one somewhere else does not slow them)
      expect(tip('heart3', g).done).toBe(false); expect(tip('heart3', g).body).toContain('Your IgA'); expect(tip('heart3', g).body).toContain(name(v).toLowerCase());
      build(g, 'iga', v);
      expect(tip('heart3', g).done).toBe(true);
    }
  });
  it('wave 4 asks for a node to be evolved, and is done once one is', () => {
    const g = before(4); expect(tip('heart4', g).done).toBe(false);
    expect(levelUpNode(g, g.nodes[0].site)).toBeGreaterThan(0); expect(tip('heart4', g).done).toBe(true);
  });
  it('wave 5 asks for an IgG aimed at staph, and is done once one is', () => {
    const g = before(5); expect(tip('heart5', g).done).toBe(false);
    build(g, 'igm', 'left'); expect(tip('heart5', g).done).toBe(false);
    build(g, 'igg', 'left', ['saureus']); expect(tip('heart5', g).done).toBe(true);
    g.nodes.find((n) => n.type === 'igg')!.targets = ['ecoli']; // (aimed at another: it is told to aim it, not to build one)
    expect(tip('heart5', g).done).toBe(false); expect(tip('heart5', g).body).toMatch(/^Your IgG/); expect(tip('heart5', g).body).not.toMatch(/Place an IgG/);
  });
  it('wave 6 says where the Immune Net can be cast with the nodes that stand, and is done once a neutrophil has been sent', () => {
    for (const vary of [0, 5, 77]) {
      const g = before(6, vary), caps = [...new Set(coming(g).filter((x) => x.capsule).map((x) => M.entryOf(x.vessel)))], other = up(g, false).find((v) => !caps.includes(v))!;
      expect(caps, 'capsules up one vessel').toHaveLength(1); expect(tip('heart6', g).body).toContain(name(caps[0]).toLowerCase()); expect(tip('heart6', g).body).not.toContain(name(other).toLowerCase());
      expect(tip('heart6', g).done).toBe(false); expect(tip('heart6', g).body).toMatch(/With an IgA beside/); expect(tip('heart6', g).body).not.toMatch(/your IgA/i);
      build(g, 'iga', other); // (an IgA where no capsules come: the tip still sends it to where they do, 2026-12-26)
      expect(tip('heart6', g).body).toMatch(/With an IgA beside/); expect(tip('heart6', g).body).toContain(name(caps[0]).toLowerCase());
      build(g, 'iga', caps[0]);
      expect(tip('heart6', g).body).toMatch(new RegExp(`Up the ${name(caps[0]).toLowerCase()}, where your IgA stands`));
      g.stats.sent = { neutrophil: 1 }; expect(tip('heart6', g).done).toBe(true);
    }
  });
  it('and all of them can be read in a few seconds', () => { for (const [id, n] of [['heart3', 3], ['heart4', 4], ['heart5', 5], ['heart6', 6]] as const) expect(tip(id, before(n)).body.length, id).toBeLessThanOrEqual(265); });
});
