// The camera's emphasis on a combination: when it pushes, how far, that it never shows past the map, and that a click
// maps back to the point under it.
import { describe, it, expect } from 'vitest';
import { CAMERA, envelope, pushLength, shouldPush, viewAt, unview } from '../src/camera';
import { newGame, startWave, type State } from '../src/sim';
import { onIggHit } from '../src/synergy';
import { quiet, mk } from './players';
import * as M from '../src/level';

const W = 2000, H = 1250;

describe('camera emphasis on a combination', () => {
  it('eases in, holds and eases back out, and is over after its length', () => {
    expect(envelope(-1)).toBe(0); expect(envelope(0)).toBe(0);
    expect(envelope(CAMERA.in / 2)).toBeCloseTo(0.5);
    expect(envelope(CAMERA.in + CAMERA.hold / 2)).toBe(1);
    expect(envelope(pushLength())).toBe(0);
    let last = 0;
    for (let t = 0; t <= CAMERA.in; t += 0.01) { expect(envelope(t)).toBeGreaterThanOrEqual(last - 1e-9); last = envelope(t); }
  });
  it('only for a combination that catches several, and not again too soon', () => {
    expect(shouldPush(10, -1e9, CAMERA.minCaught)).toBe(true);
    expect(shouldPush(10, -1e9, CAMERA.minCaught - 1)).toBe(false);
    expect(shouldPush(10, 10 - CAMERA.gap + 0.5, 9)).toBe(false);
    expect(shouldPush(10, 10 - CAMERA.gap, 9)).toBe(true);
  });
  it('pushes in a few percent towards the point, never past the map\'s edge', () => {
    const v = viewAt(1500, 300, 1, W, H);
    expect(v.z).toBeCloseTo(1 + CAMERA.zoom);
    expect(v.cx).toBeGreaterThan(W / 2); expect(v.cy).toBeLessThan(H / 2);
    for (const [fx, fy] of [[0, 0], [W, H], [W, 0], [-500, 5000]]) {
      const c = viewAt(fx, fy, 1, W, H);
      expect(c.cx - W / (2 * c.z)).toBeGreaterThanOrEqual(-1e-9); expect(c.cx + W / (2 * c.z)).toBeLessThanOrEqual(W + 1e-9);
      expect(c.cy - H / (2 * c.z)).toBeGreaterThanOrEqual(-1e-9); expect(c.cy + H / (2 * c.z)).toBeLessThanOrEqual(H + 1e-9);
    }
    expect(viewAt(1500, 300, 0, W, H)).toEqual({ z: 1, cx: W / 2, cy: H / 2 });
  });
  it('a click maps back to the map point drawn under it', () => {
    const v = viewAt(1500, 300, 0.7, W, H);
    for (const p of [{ x: 100, y: 900 }, { x: 1500, y: 300 }, { x: 1000, y: 625 }]) {
      const sx = (p.x - v.cx) * v.z + W / 2, sy = (p.y - v.cy) * v.z + H / 2;
      const back = unview(sx, sy, v, W, H);
      expect(back.x).toBeCloseTo(p.x); expect(back.y).toBeCloseTo(p.y);
    }
  });
  it('a combination\'s ring says how many it caught (what the camera reads)', () => {
    const s: State = newGame(0); startWave(s); quiet(s); s.nodes = [];
    const v = M.VESSEL_IDS[0], o = mk(s, 'saureus', v, 200), a = mk(s, 'saureus', v, 230), b = mk(s, 'saureus', v, 240);
    for (const p of [o, a, b]) { p.cmp = 3; p.cmpT = 3; }
    onIggHit(s, o);
    expect(s.rings.find((r) => r.kind === 'cascade')?.caught).toBe(3);
  });
});
