// The battlefield's own life (src/scenery.ts, src/vitals.ts): what each graphics quality draws of it and the order it is
// given up in, the blood easing back where a vessel is crowded, the tissue warming where the fighting is heavy, a worn
// node's ground, and the walls' breath with each beat. All of it is drawing: these check the pure parts that decide
// what is drawn, and that none of it is read back by the game.
import { describe, it, expect } from 'vitest';
import { SCENERY, GIVEN_UP, bloodEase, BLOOD, warmthOf, WARMTH, woundStep, WOUND, SWELL, swellOf } from '../src/scenery';
import { wallBreath, WALL_BREATH, beatStrength } from '../src/vitals';
import { beatShape, newGame } from '../src/sim';
import * as M from '../src/level';
import { LINK_FOR } from '../src/spectacle';
import { offsetLine, pointAt, type Path, type Vec } from '../src/geometry';

describe('what each quality draws of the scenery', () => {
  it('names what is given up, lightest first: the cells adrift, the red cells, the tissue\'s stir, the trails, the fragments', () => {
    expect([...GIVEN_UP]).toEqual(['drift', 'blood', 'stir', 'trails', 'fragments']);
    for (const q of ['ultra', 'high', 'medium', 'low'] as const) expect(Object.keys(SCENERY[q]).sort()).toEqual([...GIVEN_UP].sort());
  });
  it('High is the whole of it, and Ultra adds only cells adrift', () => {
    for (const k of GIVEN_UP) expect(SCENERY.high[k], k).toBe(1);
    expect(SCENERY.ultra.drift).toBeGreaterThan(1);
    for (const k of GIVEN_UP) if (k !== 'drift') expect(SCENERY.ultra[k], k).toBe(1);
  });
  it('the first step down thins the cells adrift and the red cells, and nothing else yet', () => {
    expect(SCENERY.medium.drift).toBeLessThan(1); expect(SCENERY.medium.blood).toBeLessThan(1);
    expect(SCENERY.medium.drift, 'the cells adrift go first: thinned the more').toBeLessThanOrEqual(SCENERY.medium.blood);
    for (const k of ['stir', 'trails', 'fragments'] as const) expect(SCENERY.medium[k], k).toBe(1);
  });
  it('the last step gives up the rest too; a death still shows some of its pieces, and the blood is never empty', () => {
    for (const k of GIVEN_UP) expect(SCENERY.low[k], k).toBeLessThan(SCENERY.medium[k] === 1 ? 1 : SCENERY.medium[k] + 1e-9);
    expect(SCENERY.low.drift).toBeLessThan(SCENERY.medium.drift); expect(SCENERY.low.blood).toBeLessThan(SCENERY.medium.blood);
    expect(SCENERY.low.stir).toBe(0); expect(SCENERY.low.trails).toBe(0);
    expect(SCENERY.low.fragments, 'the fragments go last and least').toBeGreaterThanOrEqual(0.4);
    expect(Math.round(BLOOD.cells * SCENERY.low.blood)).toBeGreaterThanOrEqual(6);
  });
});

describe('the blood eases back where a vessel is crowded', () => {
  it('is whole in a quiet vessel and fainter the heavier the invasion, down to a floor', () => {
    expect(bloodEase(0)).toBe(1);
    let was = 1; for (let load = 0.1; load <= 1.0001; load += 0.1) { const k = bloodEase(load); expect(k, `at ${load.toFixed(1)}`).toBeLessThanOrEqual(was); was = k; }
    expect(bloodEase(1)).toBeCloseTo(BLOOD.least, 9); expect(BLOOD.least).toBeGreaterThan(0.2); expect(BLOOD.least).toBeLessThan(0.6);
    expect(bloodEase(7)).toBe(bloodEase(1)); expect(bloodEase(-3)).toBe(1);
  });
});

describe('the tissue warms where the fighting is heavy', () => {
  const at = (x: number, y: number, t: number) => ({ x, y, t });
  it('one death warms nothing; several close together, lately, do, at about where they were', () => {
    expect(warmthOf([at(500, 400, 9.5)], 10)).toEqual([]);
    const spots = warmthOf([at(500, 400, 9), at(520, 410, 9.2), at(490, 395, 9.6), at(510, 420, 9.9)], 10);
    expect(spots).toHaveLength(1); expect(Math.hypot(spots[0].x - 505, spots[0].y - 406)).toBeLessThan(40);
    expect(spots[0].k).toBeGreaterThan(0); expect(spots[0].k).toBeLessThanOrEqual(1);
  });
  it('wherever on the map they fell: deaths a few steps apart are one place, never split by where a line happens to run', () => {
    for (const edge of [150, 750, 1650, WARMTH.reach, WARMTH.reach * 5]) for (const along of ['x', 'y'] as const) {
      const kills = [-9, -4, 3, 8].map((d, i) => (along === 'x' ? at(edge + d, 412, 9.5 + i * 0.1) : at(412, edge + d, 9.5 + i * 0.1))), spots = warmthOf(kills, 10);
      expect(spots, `${along} = ${edge}`).toHaveLength(1); expect(spots[0].k).toBeGreaterThan(0.3);
    }
  });
  it('the more that fell there the warmer, up to a limit', () => {
    const many = (n: number) => warmthOf(Array.from({ length: n }, (_, i) => at(500 + (i % 3) * 8, 400 + (i % 2) * 8, 9.9)), 10)[0]?.k ?? 0;
    expect(many(3)).toBeGreaterThan(0); expect(many(6)).toBeGreaterThan(many(3)); expect(many(30)).toBe(1); expect(many(60)).toBe(1);
  });
  it('deaths spread along a vessel, or long ago, warm nothing: it is local, and it passes', () => {
    expect(warmthOf([0, 1, 2, 3, 4, 5].map((i) => at(200 + i * (WARMTH.reach * 1.5), 300, 9.8)), 10)).toEqual([]);
    const fight = [at(500, 400, 1), at(505, 404, 1.1), at(498, 398, 1.2), at(503, 407, 1.3)];
    expect(warmthOf(fight, 1.5)).toHaveLength(1); expect(warmthOf(fight, 1.4 + WARMTH.for)).toEqual([]);
    const soon = warmthOf(fight, 1.5)[0].k, later = warmthOf(fight, 1.5 + WARMTH.for * 0.6)[0]?.k ?? 0; expect(later).toBeLessThan(soon);
    expect(warmthOf(fight, 0.5), 'a clock gone back (a wave begun again) shows none of what is yet to be').toEqual([]);
  });
  it('no more than a few places at once, the warmest first', () => {
    const kills = Array.from({ length: 12 }, (_, g) => Array.from({ length: 3 + (g % 4) }, (_, i) => at(100 + g * WARMTH.reach * 3, 100 + i * 6, 9.9))).flat();
    const spots = warmthOf(kills, 10); expect(spots.length).toBe(WARMTH.most);
    for (let i = 1; i < spots.length; i++) expect(spots[i].k).toBeLessThanOrEqual(spots[i - 1].k);
  });
  it('is worked out from the deaths alone: the same deaths, the same warmth', () => {
    const kills = [at(500, 400, 9), at(520, 410, 9.2), at(490, 395, 9.6)], before = JSON.stringify(kills);
    expect(warmthOf(kills, 10)).toEqual(warmthOf(kills, 10)); expect(JSON.stringify(kills)).toBe(before);
  });
});

describe('a worn node\'s ground', () => {
  it('darkens promptly as the node is hurt, and clears slowly once it is repaired', () => {
    let shown = 0, t = 0; while (shown < 0.6 - 1e-9 && t < 5) { shown = woundStep(shown, 0.6, 1 / 60); t += 1 / 60; }
    expect(t, 'hurt: there within a third of a second').toBeLessThan(0.34); expect(shown).toBeCloseTo(0.6, 9);
    t = 0; while (shown > 1e-9 && t < 30) { shown = woundStep(shown, 0, 1 / 60); t += 1 / 60; }
    expect(t, 'repaired: a second or more to clear').toBeGreaterThan(1); expect(t).toBeLessThan(4); expect(shown).toBe(0);
    expect(WOUND.rise).toBeGreaterThan(WOUND.fall);
  });
  it('never passes what the node has really lost, and stands while no time passes', () => {
    expect(woundStep(0, 0.3, 10)).toBe(0.3); expect(woundStep(0.9, 0.3, 10)).toBe(0.3); expect(woundStep(0.5, 0.2, 0)).toBe(0.5); expect(woundStep(0.2, 0.2, 1)).toBe(0.2);
    expect(woundStep(0, 4, 10)).toBe(1); expect(woundStep(1, -2, 10)).toBe(0);
  });
});

describe('the vessel walls breathe with the beat', () => {
  it('swell by about one part in a hundred at the height of a sound beat, and rest between beats', () => {
    const peak = Math.max(...Array.from({ length: 101 }, (_, i) => wallBreath(beatShape(i / 100))));
    expect(peak).toBeGreaterThanOrEqual(0.005); expect(peak).toBeLessThanOrEqual(0.015); expect(peak).toBe(WALL_BREATH.most);
    expect(wallBreath(beatShape(0.7))).toBe(0); expect(wallBreath(0)).toBe(0);
  });
  it('a weak beat swells them less, a dropped one not at all, and never past the limit', () => {
    expect(wallBreath(1, 0.5)).toBeLessThan(wallBreath(1, 1)); expect(wallBreath(1, 0)).toBe(0);
    expect(wallBreath(3, 4)).toBeLessThanOrEqual(0.015); expect(wallBreath(-1, 1)).toBe(0);
    // (the beat's own strength, as the organ's condition has it: an irregular organ's beats come weak or not at all)
    const weak = Array.from({ length: 40 }, (_, n) => wallBreath(1, beatStrength(n, 1))); expect(Math.min(...weak)).toBeLessThan(WALL_BREATH.most);
  });
});

describe('a line alongside a vessel', () => {
  /** A course that runs right, then turns sharply back up and left (a hairpin's worth of bend in a few units). */
  const bent: Path = (() => { const pts: Vec[] = [{ x: 0, y: 0 }, { x: 200, y: 0 }, { x: 205, y: -6 }, { x: 204, y: -14 }, { x: 60, y: -150 }]; const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y)); return { pts, cum, length: cum[cum.length - 1] }; })();
  const straight: Path = { pts: [{ x: 0, y: 0 }, { x: 300, y: 0 }], cum: [0, 300], length: 300 };
  /** How near a point comes to the course itself. */
  const near = (path: Path, q: Vec) => { let best = Infinity; for (let d = 0; d <= path.length; d += 1) { const c = pointAt(path, d); best = Math.min(best, Math.hypot(c.x - q.x, c.y - q.y)); } return best; };
  it('on a straight run it is every point, the same way off', () => {
    const line = offsetLine((d) => pointAt(straight, d), 30, 0, 300, 10);
    expect(line).toHaveLength(31); for (const q of line) expect(q.y).toBeCloseTo(30, 9);
    expect(offsetLine((d) => pointAt(straight, d), -30, 0, 300, 10).every((q) => Math.abs(q.y + 30) < 1e-9)).toBe(true);
    expect(offsetLine((d) => pointAt(straight, d), 30, 100, 200, 10).map((q) => Math.round(q.x * 1e6) / 1e6)).toEqual([100, 110, 120, 130, 140, 150, 160, 170, 180, 190, 200]);
  });
  it('inside a sharp bend it does not fold back through the vessel: no point of it lies nearer the course than it should', () => {
    // (the plain offset does: that is the fault this mends)
    const plain: Vec[] = []; for (let d = 0; d <= bent.length; d += 7) { const q = pointAt(bent, d); plain.push({ x: q.x - Math.sin(q.angle) * -30, y: q.y + Math.cos(q.angle) * -30 }); }
    expect(Math.min(...plain.map((q) => near(bent, q))), 'the plain offset comes inside').toBeLessThan(26);
    const line = offsetLine((d) => pointAt(bent, d), -30, 0, bent.length);
    expect(line.length).toBeGreaterThan(10); expect(line.length).toBeLessThan(plain.length);
    expect(Math.min(...line.map((q) => near(bent, q)))).toBeGreaterThan(28);
  });
  it('outside the same bend it keeps every point (the line there only spreads)', () => {
    const n = Math.floor(bent.length / 7) + 1;
    expect(offsetLine((d) => pointAt(bent, d), 30, 0, bent.length)).toHaveLength(n);
  });
  it('beside a real vessel it follows the vessel\'s own course: every point of it the same way off the vessel, on every organ', () => {
    for (let level = 0; level < 11; level++) {
      newGame(level);
      for (const id of M.VESSEL_IDS) for (const off of [31, -31]) {
        const v = M.VESSELS[id], line = M.besideVessel(v, off);
        expect(line.length, `${level} ${id}: most of it is kept`).toBeGreaterThan(Math.floor(v.length / 7) * 0.7);
        // (how near each point comes to the vessel's own course, read every two units)
        const course: { x: number; y: number }[] = []; for (let d = 0; d <= v.length; d += 2) course.push(M.pointAt(v, d));
        let nearest = Infinity, farthest = 0;
        for (const q of line) { let best = Infinity; for (const c of course) best = Math.min(best, Math.hypot(c.x - q.x, c.y - q.y)); nearest = Math.min(nearest, best); farthest = Math.max(farthest, best); }
        expect(nearest, `${level} ${id} ${off}: never inside the vessel`).toBeGreaterThan(31 * 0.9); expect(farthest, `${level} ${id} ${off}: never off away from it`).toBeLessThan(31.6);
        // (and no leap from one part of the map to another: its points follow one another closely, the longest step a
        // straight cut across the inside of a hairpin)
        for (let i = 1; i < line.length; i++) expect(Math.hypot(line[i].x - line[i - 1].x, line[i].y - line[i - 1].y), `${level} ${id} ${off} at ${i}`).toBeLessThan(90);
      }
    }
  });
});

describe('the tissue answers a combination', () => {
  it('a faint band spreads out from where it happened and is gone while the combination\'s lines still stand', () => {
    expect(SWELL.for).toBeLessThanOrEqual(LINK_FOR);
    expect(swellOf(-0.1).a).toBe(0); expect(swellOf(SWELL.for).a).toBe(0); expect(swellOf(SWELL.for + 5).a).toBe(0); expect(swellOf(NaN).a).toBe(0);
    let last = 0, peak = 0;
    for (let age = 0; age < SWELL.for; age += SWELL.for / 40) {
      const sw = swellOf(age);
      expect(sw.r, `at ${age}`).toBeGreaterThanOrEqual(last); last = sw.r; peak = Math.max(peak, sw.a);
      expect(sw.a).toBeGreaterThanOrEqual(0); expect(sw.a).toBeLessThanOrEqual(SWELL.most + 1e-9);
    }
    expect(swellOf(0).r).toBeCloseTo(SWELL.from, 6); expect(last).toBeGreaterThan(SWELL.to * 0.97); expect(last).toBeLessThanOrEqual(SWELL.to);
    // (it is at its plainest early, and nearly gone by the end)
    expect(peak).toBeGreaterThan(SWELL.most * 0.9); expect(swellOf(SWELL.for * 0.95).a).toBeLessThan(SWELL.most * 0.1);
    // (restrained: a wash, never a flash)
    expect(SWELL.most).toBeLessThanOrEqual(0.2);
  });
  it('with reduced motion it does not spread: it stands where it is and fades', () => {
    const sizes = new Set<number>();
    for (let age = 0; age < SWELL.for; age += SWELL.for / 10) { const sw = swellOf(age, true); sizes.add(sw.r); expect(sw.a).toBeLessThanOrEqual(SWELL.most + 1e-9); }
    expect(sizes.size).toBe(1);
    expect(swellOf(SWELL.for * 0.3, true).a).toBeGreaterThan(swellOf(SWELL.for * 0.8, true).a);
  });
});
