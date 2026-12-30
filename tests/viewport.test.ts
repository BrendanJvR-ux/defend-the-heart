// The one mapping between the map and the screen (src/viewport.ts): the whole logical map always fits inside what the
// bars leave uncovered, never stretched; a point goes to the screen and back to itself; a change of what covers the
// map is eased, a change of window is taken at once; and a card laid over the map takes the place that covers least.
import { describe, it, expect } from 'vitest';
import { fitFrame, frameToScreen, frameToWorld, frameVisible, Viewport, VIEW_EASE, roundOut, covers, canvasDensity, autoScale, NO_INSETS, type Insets } from '../src/viewport';
import { edgeSpots, pickSpot, playCircles, type Circle } from '../src/callout';
import { W, H, HEART, loadLevel } from '../src/level';
import { beadRing } from '../src/stage';
import { LEVELS } from '../src/config';

/** The window sizes the layout is checked at. */
const SIZES: [number, number][] = [[2560, 1440], [1920, 1080], [1728, 1117], [1440, 900], [1366, 768], [1363, 936], [1280, 800], [1280, 720], [1024, 768], [960, 600], [960, 540], [800, 600]];
const INSETS: Insets[] = [NO_INSETS, { top: 72, right: 0, bottom: 76, left: 8 }, { top: 72, right: 300, bottom: 76, left: 8 }, { top: 64, right: 262, bottom: 68, left: 8 }];

describe('fitting the map into the window', () => {
  it('shows the whole logical map inside the uncovered part, at every window size, with one scale for both axes', () => {
    for (const [bw, bh] of SIZES) for (const ins of INSETS) {
      const f = fitFrame(W, H, bw, bh, ins), a = frameToScreen(f, 0, 0), b = frameToScreen(f, W, H), at = `${bw}x${bh} ${JSON.stringify(ins)}`;
      expect(a.x, at).toBeGreaterThanOrEqual(ins.left - 0.01); expect(a.y, at).toBeGreaterThanOrEqual(ins.top - 0.01);
      expect(b.x, at).toBeLessThanOrEqual(bw - ins.right + 0.01); expect(b.y, at).toBeLessThanOrEqual(bh - ins.bottom + 0.01);
      // never stretched: a world square is a screen square
      expect((b.x - a.x) / W).toBeCloseTo((b.y - a.y) / H, 9);
      // and as large as the uncovered part allows: it touches it on one axis
      const sw = bw - ins.left - ins.right, sh = bh - ins.top - ins.bottom;
      expect(Math.min(sw - (b.x - a.x), sh - (b.y - a.y)), at).toBeLessThan(0.01);
    }
  });
  it('centres the map in the uncovered part', () => {
    const f = fitFrame(W, H, 1920, 1080, { top: 70, right: 300, bottom: 80, left: 0 });
    const a = frameToScreen(f, 0, 0), b = frameToScreen(f, W, H);
    expect(a.x - 0).toBeCloseTo(1920 - 300 - b.x, 6); expect(a.y - 70).toBeCloseTo(1080 - 80 - b.y, 6);
  });
  it('is the plain stretch of old when the canvas has the map\'s own shape and nothing covers it', () => {
    const f = fitFrame(W, H, 1040, 650);
    expect(f.scale).toBeCloseTo(1040 / W, 9); expect(f.ox).toBeCloseTo(0, 9); expect(f.oy).toBeCloseTo(0, 9);
  });
  it('still gives a view when the bars leave almost nothing', () => {
    const f = fitFrame(W, H, 300, 120, { top: 70, right: 260, bottom: 60, left: 0 });
    expect(f.scale).toBeGreaterThan(0); expect(Number.isFinite(f.ox + f.oy)).toBe(true);
  });
});

describe('a point on the map and on the screen', () => {
  it('goes there and back to itself, so a click lands on what is drawn', () => {
    for (const [bw, bh] of SIZES) for (const ins of INSETS) {
      const f = fitFrame(W, H, bw, bh, ins);
      for (const [x, y] of [[0, 0], [W, H], [W / 2, H / 2], [137.5, 902.25], [-300, 1400]]) {
        const p = frameToScreen(f, x, y), q = frameToWorld(f, p.x, p.y);
        expect(q.x).toBeCloseTo(x, 6); expect(q.y).toBeCloseTo(y, 6);
      }
    }
  });
  it('shows tissue past the map\'s edge in a window wider or taller than the map', () => {
    const wide = frameVisible(fitFrame(W, H, 2560, 1080), 2560, 1080), tall = frameVisible(fitFrame(W, H, 1000, 1000), 1000, 1000);
    expect(wide.x).toBeLessThan(0); expect(wide.x + wide.w).toBeGreaterThan(W); expect(wide.y).toBeCloseTo(0, 6);
    expect(tall.y).toBeLessThan(0); expect(tall.y + tall.h).toBeGreaterThan(H); expect(tall.x).toBeCloseTo(0, 6);
  });
});

describe('the live view', () => {
  const closed: Insets = { top: 72, right: 0, bottom: 76, left: 8 }, open: Insets = { top: 72, right: 300, bottom: 76, left: 8 };
  it('takes a window\'s new size at once, and eases to a change of what covers the map', () => {
    const v = new Viewport(W, H);
    expect(v.layout(1440, 900, closed)).toBe(true);
    expect(v.moving).toBe(false);
    expect(v.layout(1440, 900, closed)).toBe(false); // nothing changed
    // the panel opens: the view eases, never jumping, and ends exactly on the fitted view
    const before = v.toScreen(W / 2, H / 2);
    expect(v.layout(1440, 900, open)).toBe(true);
    expect(v.moving).toBe(true);
    expect(v.toScreen(W / 2, H / 2).x).toBeCloseTo(before.x, 6);
    let last = before.x, steps = 0;
    while (v.step(1 / 60)) { const x = v.toScreen(W / 2, H / 2).x; expect(x).toBeLessThanOrEqual(last + 1e-9); last = x; steps++; }
    expect(steps).toBeGreaterThan(8); expect(steps).toBeLessThanOrEqual(Math.ceil(VIEW_EASE * 60) + 1);
    const end = fitFrame(W, H, 1440, 900, open);
    expect(v.now.scale).toBeCloseTo(end.scale, 9); expect(v.now.ox).toBeCloseTo(end.ox, 9);
    // a window resized mid-way is taken at once
    v.layout(1440, 900, closed); v.step(1 / 60);
    v.layout(1280, 720, closed);
    expect(v.moving).toBe(false); expect(v.now.scale).toBeCloseTo(fitFrame(W, H, 1280, 720, closed).scale, 9);
  });
  it('a click mid-ease lands where the map is drawn at that moment', () => {
    const v = new Viewport(W, H);
    v.layout(1440, 900, closed); v.layout(1440, 900, open); v.step(0.08);
    const p = v.toScreen(600, 400), q = v.toWorld(p.x, p.y);
    expect(q.x).toBeCloseTo(600, 6); expect(q.y).toBeCloseTo(400, 6);
  });
  it('goes there at once with reduced motion', () => {
    const v = new Viewport(W, H);
    v.layout(1440, 900, closed); v.layout(1440, 900, open);
    expect(v.step(1 / 60, true)).toBe(false); expect(v.moving).toBe(false);
  });
  it('knows everything the canvas shows across a change, for the kept picture of the map', () => {
    const v = new Viewport(W, H);
    v.layout(1440, 900, closed); v.layout(1440, 900, open);
    const reach = v.reach(), a = frameVisible(v.from, 1440, 900), b = frameVisible(v.to, 1440, 900);
    expect(covers(reach, a)).toBe(true); expect(covers(reach, b)).toBe(true);
    while (v.step(1 / 60)) expect(covers(roundOut({ x: reach.x - 40, y: reach.y - 40, w: reach.w + 80, h: reach.h + 80 }, 80), v.visible())).toBe(true);
  });
  it('foresees the view a wave will take, so the kept picture of the map is painted for it beforehand', () => {
    const v = new Viewport(W, H);
    v.layout(1440, 900, open);
    expect(v.sharpest).toBeCloseTo(v.to.scale, 9);
    v.foresee(closed);
    const wave = fitFrame(W, H, 1440, 900, closed);
    expect(v.sharpest).toBeCloseTo(wave.scale, 9); expect(wave.scale).toBeGreaterThan(v.to.scale);
    expect(covers(v.reach(), frameVisible(wave, 1440, 900))).toBe(true); expect(covers(v.reach(), v.visible())).toBe(true);
    // the wave starts: nothing more is asked of the picture than was foreseen
    const before = { reach: v.reach(), sharp: v.sharpest };
    v.layout(1440, 900, closed);
    expect(v.sharpest).toBeCloseTo(before.sharp, 9); expect(covers(before.reach, v.reach())).toBe(true);
  });
  it('gives the uncovered part of the canvas, where cards are kept', () => {
    const v = new Viewport(W, H);
    v.layout(1440, 900, open);
    expect(v.safe()).toEqual({ x: 8, y: 72, w: 1440 - 308, h: 900 - 148 });
  });
});

describe('the canvas\'s sharpness', () => {
  it('is the screen\'s, up to what the quality allows, and less only to keep within the pixel budget', () => {
    expect(canvasDensity(1440, 900, 2, 2, 9.5e6)).toBe(2);
    expect(canvasDensity(1440, 900, 2, 1.5, 9.5e6)).toBe(1.5);
    expect(canvasDensity(1440, 900, 1, 2, 9.5e6)).toBe(1);
    const d = canvasDensity(3840, 2160, 2, 2, 9.5e6);
    expect(d).toBeLessThan(2); expect(3840 * 2160 * d * d).toBeLessThanOrEqual(9.5e6 * 1.0001);
    expect(canvasDensity(8000, 5000, 1, 2, 2.6e6)).toBeGreaterThanOrEqual(0.5);
  });
});

describe('a card laid over the map', () => {
  const vessel: Circle[] = Array.from({ length: 12 }, (_, i) => ({ x: 900 + i * 4, y: 80 + i * 30, r: 24 }));
  const spots = [{ left: 8, top: 74 }, { left: 800, top: 74 }, { left: 8, top: 400 }, { left: 1100, top: 400 }];
  it('takes the place that covers least of the play', () => {
    expect(pickSpot(spots, 290, 120, vessel)).toEqual({ left: 8, top: 74 });
    expect(pickSpot([spots[1], spots[3]], 290, 120, vessel)).toEqual(spots[3]);
  });
  it('keeps the place it has unless another is clearly better, and only if that place is still on offer', () => {
    expect(pickSpot(spots, 290, 120, vessel, spots[2])).toEqual(spots[2]); // as clear as the best
    expect(pickSpot(spots, 290, 120, vessel, spots[1])).toEqual(spots[0]); // over the vessel: it moves
    expect(pickSpot(spots, 290, 120, vessel, { left: 2000, top: 2000 })).toEqual(spots[0]); // (a place from another window)
  });
  it('counts what matters more by its weight', () => {
    const organ: Circle = { x: 150, y: 460, r: 40 }, two = [{ left: 8, top: 400 }, { left: 800, top: 200 }];
    expect(pickSpot(two, 290, 120, [...vessel, organ])).toEqual(two[0]);
    expect(pickSpot(two, 290, 120, [...vessel, { ...organ, weight: 9 }])).toEqual(two[1]);
  });
  // (an eighth at most until 2026-12-29. The vessels now lie over more of the open ground, as the owner asked, so a tip
  // on a phone 390 px high has less room clear of them: at the knee and the eye the place that hides least of the play
  // now lies over a corner of the organ's frame, 16% and 15% of it where it was 12% and 9%. Every other organ and both
  // larger windows are as they were: none of the organ's frame hidden but on that phone, where it is 11% at most)
  it('a tip leaves the organ in sight, on a phone too: a sixth of it hidden at most, where a third or more was', () => {
    for (let i = 0; i < LEVELS.length; i++) for (const [bw, bh, ins, w, h] of [[844, 390, { top: 40, right: 142, bottom: 4, left: 0 }, 330, 132], [1440, 900, { top: 62, right: 66, bottom: 8, left: 0 }, 360, 130], [1024, 768, { top: 62, right: 66, bottom: 8, left: 0 }, 360, 130]] as const) {
      loadLevel(i);
      const f = fitFrame(W, H, bw, bh, ins), ring = beadRing(LEVELS[i], 1.2), play = playCircles(f, ring), o = frameToScreen(f, HEART.x, HEART.y), rx = ring.rx * f.scale, ry = ring.ry * f.scale;
      const s = pickSpot(edgeSpots(w, h, { x0: 10, x1: bw - ins.right - 10, y0: ins.top + 2, y1: bh - ins.bottom - 10 }, [1, 0.55, 0.12]), w, h, play);
      const over = Math.max(0, Math.min(s.left + w, o.x + rx) - Math.max(s.left, o.x - rx)) * Math.max(0, Math.min(s.top + h, o.y + ry) - Math.max(s.top, o.y - ry));
      expect(over / (4 * rx * ry), `${LEVELS[i].organ} at ${bw}x${bh}`).toBeLessThan(0.17);
    }
  });
  it('counts a box to keep clear by its own width and height', () => {
    const tip: Circle = { x: 190, y: 700, r: 182, ry: 60 };
    expect(pickSpot([{ left: 8, top: 660 }, { left: 8, top: 500 }], 290, 100, [tip])).toEqual({ left: 8, top: 500 });
  });
});

describe('the interface\'s scale for a window', () => {
  it('is its natural size at 1440 × 900 and anything smaller, and grows with a larger window, never past half as large again', () => {
    expect(autoScale(1440, 900)).toBe(1);
    for (const [w, h] of [[1366, 768], [1280, 720], [1024, 768], [960, 540], [800, 600]]) expect(autoScale(w, h)).toBe(1);
    expect(autoScale(1920, 1080)).toBeGreaterThan(1.1); expect(autoScale(1920, 1080)).toBeLessThan(1.25);
    expect(autoScale(2560, 1440)).toBeGreaterThan(1.4); expect(autoScale(2560, 1440)).toBeLessThanOrEqual(1.5);
    expect(autoScale(5120, 2880)).toBe(1.5);
    // the short side decides: a very wide, short window is not blown up
    expect(autoScale(3440, 900)).toBe(1);
  });
  it('keeps the top bar (58 px at its natural size) between 5.5% and 8% of the window\'s height from 1440 × 900 up', () => {
    for (const [w, h] of [[1440, 900], [1728, 1117], [1920, 1080], [2560, 1440]]) {
      const share = (58 * autoScale(w, h) + 6) / h;
      expect(share, `${w}x${h}`).toBeGreaterThan(0.055); expect(share, `${w}x${h}`).toBeLessThan(0.08);
    }
  });
});
