// Tutorial callouts placed away from the action: inside the map, clear of what must stay in view, near what they
// are about, and steady (not hopping as pathogens move).
import { describe, it, expect } from 'vitest';
import { placeCallout, type Circle } from '../src/callout';
import { tutorialKeepClear } from '../src/tutorial';
import { loadLevel, HEART, VESSELS, SITES, W, H } from '../src/level';
import { newGame, startWave, step, STEP } from '../src/sim';
import { NO_PERKS } from '../src/career';

/** Whether the box reaches into the circle (its centre's distance from the box is under the radius). */
const overlaps = (p: { left: number; top: number }, w: number, h: number, c: Circle) =>
  Math.hypot(Math.max(p.left - c.x, 0, c.x - p.left - w), Math.max(p.top - c.y, 0, c.y - p.top - h)) < c.r;

describe('placing a callout', () => {
  it('stays inside the map, and off what must stay in view when there is room', () => {
    const heart = { x: 400, y: 250, r: 90 };
    for (const t of [{ x: 300, y: 250 }, { x: 500, y: 250 }, { x: 10, y: 10 }, null]) {
      const p = placeCallout(300, 180, 800, 500, t, [heart]);
      expect(p.left).toBeGreaterThanOrEqual(0); expect(p.top).toBeGreaterThanOrEqual(0);
      expect(p.left + 300).toBeLessThanOrEqual(800); expect(p.top + 180).toBeLessThanOrEqual(500);
      expect(overlaps(p, 300, 180, heart), JSON.stringify(t)).toBe(false);
    }
  });
  it('sits near what it is about, beside it rather than over it', () => {
    const t = { x: 600, y: 120 }, p = placeCallout(200, 100, 800, 500, t, []);
    expect(overlaps(p, 200, 100, { ...t, r: 20 })).toBe(false);
    expect(Math.hypot(p.left + 100 - t.x, p.top + 50 - t.y)).toBeLessThan(200);
  });
  it('keeps the spot it has unless another is clearly better', () => {
    const was = placeCallout(200, 100, 800, 500, null, []);
    const moved = placeCallout(200, 100, 800, 500, null, [{ x: was.left + 195, y: was.top + 95, r: 6 }], was);
    expect(moved).toEqual(was); // a pathogen brushing a corner
    const fled = placeCallout(200, 100, 800, 500, null, [{ x: was.left + 100, y: was.top + 50, r: 80 }], was);
    expect(fled).not.toEqual(was); // the action right under it
  });
});

describe('what the tutorial keeps clear', () => {
  it('the heart and its ring of health beads, the left vessel along its length and its nodes, and every pathogen on the map', () => {
    loadLevel(0);
    const s = newGame(0, NO_PERKS, 1);
    const keep = tutorialKeepClear(s);
    expect(keep[0]).toMatchObject({ x: HEART.x }); expect(keep[0].r).toBeGreaterThan(159);
    expect(keep.length).toBeGreaterThan(VESSELS.left.length / 60);
    const nodes = s.nodes.filter((n) => SITES.find((x) => x.id === n.site)?.vessel === 'left');
    expect(nodes.length).toBeGreaterThan(0);
    for (const n of nodes) { const x = SITES.find((q) => q.id === n.site)!; expect(keep.some((c) => c.x === x.x && c.y === x.y)).toBe(true); }
    for (const c of keep) { expect(c.x).toBeGreaterThanOrEqual(-50); expect(c.x).toBeLessThanOrEqual(W + 50); expect(c.y).toBeLessThanOrEqual(H + 50); }
    startWave(s);
    for (let i = 0; i < 60 * 6; i++) step(s, STEP);
    const live = s.pathogens.filter((p) => p.hp > 0).length;
    expect(live).toBeGreaterThan(0);
    expect(tutorialKeepClear(s).length).toBe(keep.length + live);
  });
  it("on the heart's map, every step's callout leaves the heart, its beads and the left vessel in view", () => {
    loadLevel(0);
    const s = newGame(0, NO_PERKS, 1), fw = 815, fh = (815 * H) / W, k = fw / W;
    const keep = tutorialKeepClear(s).map((c) => ({ x: c.x * k, y: c.y * k, r: c.r * k }));
    for (const box of [{ w: 300, h: 200 }, { w: 300, h: 120 }]) for (const t of [null, { x: (HEART.x - 90) * k, y: HEART.y * k }, { x: fw, y: 40 }]) {
      const p = placeCallout(box.w, box.h, fw, fh, t, keep);
      expect(keep.some((c) => overlaps(p, box.w, box.h, { ...c, r: c.r * 0.6 })), `${box.h} ${JSON.stringify(t)}`).toBe(false);
    }
  });
});
