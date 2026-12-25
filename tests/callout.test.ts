// Cards laid over the map (the tutorial's callouts, a site's and the organ's cards, the planner's pop-up): inside what
// is free of it, clear of what must stay in view, near what they are about, and steady (not hopping as pathogens move).
import { describe, it, expect } from 'vitest';
import { organBox, OFF_ORGAN, placeCallout, playCircles, type Circle } from '../src/callout';
import { tutorialKeepClear } from '../src/tutorial';
import { loadLevel, HEART, VESSELS, VESSEL_IDS, SITES, W, H, entryOf, pointAt, routesOf } from '../src/level';
import { LEVELS } from '../src/config';
import { beadRing } from '../src/stage';
import { fitFrame, frameToScreen, type Insets, type Rect } from '../src/viewport';
import { newGame, startWave, step, STEP } from '../src/sim';
import { NO_PERKS } from '../src/career';

const field = (w: number, h: number): Rect => ({ x: 0, y: 0, w, h });
/** Whether the box reaches into the circle (its centre's distance from the box is under the radius). */
const overlaps = (p: { left: number; top: number }, w: number, h: number, c: Circle) =>
  Math.hypot(Math.max(p.left - c.x, 0, c.x - p.left - w), Math.max(p.top - c.y, 0, c.y - p.top - h)) < c.r;

describe('placing a callout', () => {
  it('stays inside the map, and off what must stay in view when there is room', () => {
    const heart = { x: 400, y: 250, r: 90 };
    for (const t of [{ x: 300, y: 250 }, { x: 500, y: 250 }, { x: 10, y: 10 }, null]) {
      const p = placeCallout(300, 180, field(800, 500), t, [heart]);
      expect(p.left).toBeGreaterThanOrEqual(0); expect(p.top).toBeGreaterThanOrEqual(0);
      expect(p.left + 300).toBeLessThanOrEqual(800); expect(p.top + 180).toBeLessThanOrEqual(500);
      expect(overlaps(p, 300, 180, heart), JSON.stringify(t)).toBe(false);
    }
  });
  it('sits near what it is about, beside it rather than over it', () => {
    const t = { x: 600, y: 120 }, p = placeCallout(200, 100, field(800, 500), t, []);
    expect(overlaps(p, 200, 100, { ...t, r: 20 })).toBe(false);
    expect(Math.hypot(p.left + 100 - t.x, p.top + 50 - t.y)).toBeLessThan(200);
  });
  it('keeps the spot it has unless another is clearly better', () => {
    const was = placeCallout(200, 100, field(800, 500), null, []);
    const moved = placeCallout(200, 100, field(800, 500), null, [{ x: was.left + 195, y: was.top + 95, r: 6 }], was);
    expect(moved).toEqual(was); // a pathogen brushing a corner
    const fled = placeCallout(200, 100, field(800, 500), null, [{ x: was.left + 100, y: was.top + 50, r: 80 }], was);
    expect(fled).not.toEqual(was); // the action right under it
  });
});

describe('a card about one place on the map', () => {
  it('stands in the part of the window that is free, wherever that begins, and as far from the place as asked', () => {
    const here = { x: 50, y: 62, w: 600, h: 400 }, at = { x: 300, y: 250 }, p = placeCallout(200, 100, here, at, []);
    expect(p).toEqual({ left: 64, top: 200 }); // (beside it)
    const q = placeCallout(200, 100, field(600, 400), { x: 250, y: 188 }, []); expect({ left: q.left + 50, top: q.top + 62 }).toEqual(p);
    expect(placeCallout(200, 100, here, at, [], null, 20)).toEqual({ left: 80, top: 200 });
    for (const t of [{ x: 52, y: 64 }, { x: 648, y: 460 }]) { const s = placeCallout(200, 100, here, t, []); expect(s.left).toBeGreaterThanOrEqual(56); expect(s.top).toBeGreaterThanOrEqual(68); expect(s.left + 200).toBeLessThanOrEqual(644); expect(s.top + 100).toBeLessThanOrEqual(456); }
  });
  /** Every site of every organ in a window, with the organ: where a card of w × h goes, how much of the organ it hides, and how far it is from its site. */
  const eachSite = (bw: number, bh: number, ins: Insets, w: number, h: number) => {
    const out: { organ: number; gap: number; name: string }[] = [];
    for (let i = 0; i < LEVELS.length; i++) {
      loadLevel(i);
      const f = fitFrame(W, H, bw, bh, ins), ring = beadRing(LEVELS[i], 1.2), a = { x: ins.left, y: ins.top, w: bw - ins.left - ins.right, h: bh - ins.top - ins.bottom }, o = organBox(f, ring, OFF_ORGAN);
      for (const x of SITES) {
        const p = frameToScreen(f, x.x, x.y); if (p.x < a.x || p.x > a.x + a.w || p.y < a.y || p.y > a.y + a.h) continue;
        const s = placeCallout(w, h, a, p, [o]);
        out.push({ name: `${LEVELS[i].organ}, ${x.id}`, gap: Math.max(s.left - p.x, p.x - s.left - w, s.top - p.y, p.y - s.top - h),
          organ: Math.max(0, Math.min(s.left + w, o.x + o.r) - Math.max(s.left, o.x - o.r)) * Math.max(0, Math.min(s.top + h, o.y + o.ry!) - Math.max(s.top, o.y - o.ry!)) / (4 * o.r * o.ry!) });
      }
    }
    return out;
  };
  const mean = (xs: number[]) => xs.reduce((a, x) => a + x, 0) / xs.length;
  it("a node's card never lies over its own node, and leaves the organ in sight: a tenth of it hidden on average at most, where a third to two thirds were", () => {
    for (const [bw, bh, right] of [[1440, 900, 290], [1024, 768, 260]]) {
      const all = eachSite(bw, bh, { top: 62, right, bottom: 8, left: 0 }, 300, 345); expect(all.length).toBeGreaterThan(300);
      for (const x of all) expect(x.gap, `${x.name} at ${bw}`).toBeGreaterThanOrEqual(14);
      expect(mean(all.map((x) => x.organ)), String(bw)).toBeLessThan(0.1);
    }
  });
  it('on a phone the list of all seven kinds stands beside its site, which it used to cover on four sites of five', () => {
    for (const x of eachSite(844, 390, { top: 0, right: 142, bottom: 4, left: 0 }, 318, 374)) expect(x.gap, x.name).toBeGreaterThanOrEqual(20);
  });
  it("the planner's pop-up leaves the vessel it is about and the organ in sight, where it hid half the vessel", () => {
    for (const [bw, bh, ins, w, h, most] of [[1440, 900, { top: 62, right: 290, bottom: 8, left: 0 }, 420, 300, 0.02], [1024, 768, { top: 62, right: 260, bottom: 8, left: 0 }, 400, 240, 0.02], [844, 390, { top: 0, right: 256, bottom: 4, left: 0 }, 340, 200, 0.12]] as const) {
      const hid: number[] = [];
      for (let i = 0; i < LEVELS.length; i++) {
        loadLevel(i);
        const f = fitFrame(W, H, bw, bh, ins), ring = beadRing(LEVELS[i], 1.2), a = { x: ins.left, y: ins.top, w: bw - ins.left - ins.right, h: bh - ins.top - ins.bottom };
        for (const e of new Set(VESSEL_IDS.map((v) => entryOf(v)))) {
          const v = VESSELS[routesOf(e)[0]], m = pointAt(v, v.length * 0.45), play = playCircles(f, ring, routesOf(e));
          expect(play.length).toBeLessThan(playCircles(f, ring).length); // (its own branches and the organ, not the whole map)
          const s = placeCallout(w, h, a, frameToScreen(f, m.x, m.y), play), seen = play.slice(0, -1).filter((c) => c.x > a.x && c.x < a.x + a.w && c.y > a.y && c.y < a.y + a.h);
          hid.push(seen.filter((c) => c.x > s.left && c.x < s.left + w && c.y > s.top && c.y < s.top + h).length / Math.max(1, seen.length));
        }
      }
      expect(mean(hid), `${bw}x${bh}`).toBeLessThan(most);
    }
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
      const p = placeCallout(box.w, box.h, field(fw, fh), t, keep);
      expect(keep.some((c) => overlaps(p, box.w, box.h, { ...c, r: c.r * 0.6 })), `${box.h} ${JSON.stringify(t)}`).toBe(false);
    }
  });
});
