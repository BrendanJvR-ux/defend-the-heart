import { describe, it, expect } from 'vitest';
import { CONFIG } from '../src/config';
import * as M from '../src/level';
import { newGame, startWave, hurt, step, pathogenPos } from '../src/sim';
import { mk, quiet, tick } from './players';

describe('Pathogens with only a passive resistance gain a visible trick', () => {
  it("a meningococcus carries a decoy bleb that soaks up one antibody strike whole, then grows another", () => {
    const s = newGame(0); startWave(s); quiet(s); s.nodes = [];
    const p = mk(s, 'nmening', M.VESSEL_IDS[0], 10); p.slow = 1e-6; p.slowT = 1e9;
    step(s, 1 / 60); expect(p.bleb).toBe(true);
    const hp = p.hp;
    hurt(s, p, 20, true, 'node', 'igm'); expect(p.hp).toBe(hp); expect(p.bleb).toBe(false);
    hurt(s, p, 20, true, 'node', 'igm'); expect(p.hp).toBe(hp - 20);
    // only antibody strikes pop it: a white cell's steady fighting is not soaked up
    tick(s, CONFIG.pathogens.nmening.blebs!.every + 0.1); expect(p.bleb).toBe(true);
    hurt(s, p, 5, false, 'cell'); expect(p.hp).toBe(hp - 25); expect(p.bleb).toBe(true);
  });
  it('the meningococcus boss sheds blebs too, faster', () => {
    expect(CONFIG.pathogens.meningo.blebs!.every).toBeLessThan(CONFIG.pathogens.nmening.blebs!.every);
  });
  it('when a pneumococcus dies, the nearest one surges faster for a few seconds', () => {
    const s = newGame(0); startWave(s); quiet(s); s.nodes = [];
    const v = M.VESSEL_IDS[0];
    const a = mk(s, 'spneumo', v, 100), b = mk(s, 'spneumo', v, 140), far = mk(s, 'spneumo', v, 100 + CONFIG.pathogens.spneumo.partners!.reach + 200);
    hurt(s, a, 1e6, true, 'node', 'igg');
    expect(b.surgeT).toBe(CONFIG.pathogens.spneumo.partners!.for); expect(far.surgeT ?? 0).toBe(0);
    const b0 = b.s, f0 = far.s; step(s, 0.5);
    expect((b.s - b0) / (far.s - f0)).toBeCloseTo(CONFIG.pathogens.spneumo.partners!.factor, 1);
    tick(s, CONFIG.pathogens.spneumo.partners!.for); expect(b.surgeT!).toBeLessThanOrEqual(0);
    void pathogenPos;
  });
});
