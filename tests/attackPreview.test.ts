// Seeing an attack before launching it: the timeline's lanes and bars, and where the ghosts are on the map.
import { describe, it, expect } from 'vitest';
import { timeline, ghostsAt } from '../src/attackPreview';
import { ATTACK, arrivalOf, attackVessels, type AttackGroup } from '../src/attack';
import { CONFIG } from '../src/config';
import { loadLevel, entryLength, routesOf } from '../src/level';

loadLevel(2);
const vs = attackVessels(2).map((v) => v.id);
const plan: AttackGroup[] = [
  { type: 'saureus', vessel: vs[0], count: 4, delay: 0 },
  { type: 'virus', vessel: vs[1], count: 8, delay: 5 },
  { type: 'ecoli', vessel: vs[0], count: 2, delay: 20 },
];

describe('the attack planner\'s preview', () => {
  it('a lane for each vessel used, a bar for each group from its delay to its last arrival', () => {
    const tl = timeline(2, plan);
    expect(tl.lanes.map((l) => l.vessel)).toEqual([vs[0], vs[1]]);
    expect(tl.lanes[0].bars.map((b) => b.group)).toEqual([0, 2]);
    const b = tl.lanes[0].bars[0];
    expect(b.from).toBe(0); expect(b.first).toBeCloseTo(arrivalOf(2, plan[0]));
    expect(b.last).toBeCloseTo(b.first + 3 * ATTACK.spacing.bacterium);
    expect(tl.lanes[1].bars[0].swarm).toBe(true); // eight viruses make a swarm
    expect(tl.length).toBe(Math.ceil(Math.max(...tl.lanes.flatMap((l) => l.bars.map((x) => x.last))) + 2));
    expect(timeline(2, []).length).toBe(0);
  });
  it('the ghosts are where the plan puts them: none before a group sets off, spaced, gone once arrived', () => {
    expect(ghostsAt(2, plan, 0).ghosts.filter((g) => g.group === 1)).toEqual([]);
    const at = ghostsAt(2, plan, 10).ghosts.filter((g) => g.group === 0);
    expect(at.length).toBe(4);
    const sp = CONFIG.pathogens.saureus.speed;
    expect(at[0].s).toBeCloseTo(10 * sp); expect(at[0].s - at[1].s).toBeCloseTo(ATTACK.spacing.bacterium * sp);
    expect(at.every((g) => g.route === routesOf(vs[0])[0])).toBe(true);
    const done = timeline(2, plan).lanes[0].bars[0].last + 0.3;
    const after = ghostsAt(2, plan, done);
    expect(after.ghosts.filter((g) => g.group === 0)).toEqual([]);
    expect(after.arrived).toContain(routesOf(vs[0])[0]);
    for (const g of ghostsAt(2, plan, 30).ghosts) { expect(g.s).toBeGreaterThanOrEqual(0); expect(g.s).toBeLessThanOrEqual(entryLength(2, plan[g.group].vessel)); }
  });
  it('a mutation that makes swarms sooner speeds a smaller group of viruses', () => {
    const small: AttackGroup[] = [{ type: 'virus', vessel: vs[1], count: 6, delay: 0 }];
    expect(timeline(2, small).lanes[0].bars[0].swarm).toBe(false);
    expect(timeline(2, small, ['quorum']).lanes[0].bars[0].swarm).toBe(true);
    expect(timeline(2, small, ['quorum']).lanes[0].bars[0].first).toBeLessThan(timeline(2, small).lanes[0].bars[0].first);
  });
});
