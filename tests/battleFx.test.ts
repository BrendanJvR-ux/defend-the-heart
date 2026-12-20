// The battlefield's bigger moments (battleFx.ts): when each shows, and that drawing them never touches the game, so a
// replay plays out the same whether or not they were drawn.
import { describe, it, expect } from 'vitest';
import { BATTLE_FX, impactPhase, tidePhase, phaseOf, mouthOf, drawOrganImpacts, drawBossArrivals, drawWaveTide, drawWaveCleared } from '../src/battleFx';
import { newGame, startWave, step, STEP, type State } from '../src/sim';
import { VESSELS, LEVEL } from '../src/level';
import { LEVELS } from '../src/config';

/** A canvas context that accepts every call and draws nothing, counting the strokes and fills asked of it. */
function countingCtx() {
  const n = { marks: 0 };
  const grad = { addColorStop: () => {} };
  const ctx = new Proxy({}, {
    get: (_t, k) => (k === 'createRadialGradient' || k === 'createLinearGradient' ? () => grad : k === 'stroke' || k === 'fill' ? () => { n.marks++; } : () => {}),
    set: () => true,
  }) as unknown as CanvasRenderingContext2D;
  return { ctx, n };
}
const snapshot = (s: State) => JSON.stringify(s);

describe('when the battlefield\'s moments show', () => {
  it('a bruise starts as the leak\'s ripple reaches the organ and is gone after its span', () => {
    expect(impactPhase(0)).toBe(-1);
    expect(impactPhase(BATTLE_FX.impactAt - 0.01)).toBe(-1);
    expect(impactPhase(BATTLE_FX.impactAt)).toBe(0);
    expect(impactPhase(BATTLE_FX.impactAt + BATTLE_FX.impact / 2)).toBeCloseTo(0.5);
    expect(impactPhase(BATTLE_FX.impactAt + BATTLE_FX.impact + 1e-9)).toBe(-1);
  });
  it('the tide runs in over the first moments of a wave only', () => {
    expect(tidePhase(0)).toBe(0);
    expect(tidePhase(BATTLE_FX.tide * 0.5)).toBeCloseTo(0.5);
    expect(tidePhase(BATTLE_FX.tide)).toBe(-1);
    expect(tidePhase(-1)).toBe(-1);
  });
  it('a passing moment is measured from when it began', () => {
    expect(phaseOf(10, 10, 2)).toBe(0);
    expect(phaseOf(11, 10, 2)).toBeCloseTo(0.5);
    expect(phaseOf(12, 10, 2)).toBe(-1);
    expect(phaseOf(9, 10, 2)).toBe(-1);
  });
  it('a vessel\'s blow lands on the organ\'s rim, facing in', () => {
    const c = LEVEL.map.center;
    for (const v of Object.values(VESSELS)) {
      const m = mouthOf(v), dx = m.x - c.x, dy = m.y - c.y;
      // inside the organ's outline, and pointing back towards its middle
      expect((dx / LEVEL.map.rx) ** 2 + (dy / LEVEL.map.ry) ** 2).toBeLessThanOrEqual(1);
      expect(Math.cos(m.a) * dx + Math.sin(m.a) * dy).toBeLessThanOrEqual(0);
    }
  });
});

describe('drawing the moments leaves the game alone', () => {
  it('a leak, a wave starting and a wave cleared, drawn every frame (moving and still), change nothing', () => {
    const s = newGame(0); s.nodes = []; s.energy = 999;
    startWave(s);
    const { ctx, n } = countingCtx();
    let drewBruise = false, drewTide = false;
    for (let i = 0; i < 60 * 40 && s.phase === 'combat'; i++) {
      step(s, STEP);
      const before = snapshot(s), marks = n.marks;
      for (const still of [false, true]) {
        drawWaveTide(ctx, s, still);
        if (i < 30) drewTide ||= n.marks > marks;
        const m2 = n.marks;
        drawOrganImpacts(ctx, s, still, 0.45);
        if (n.marks > m2) drewBruise = true;
        drawBossArrivals(ctx, s, still);
        drawWaveCleared(ctx, s, i * STEP, still);
      }
      expect(snapshot(s)).toBe(before);
    }
    expect(drewTide).toBe(true);
    expect(drewBruise).toBe(true); // with no nodes, something gets through
  });
  it('a boss coming in is marked when it first shows, without touching it', () => {
    const s = newGame(0); s.nodes = []; s.wave = LEVELS[0].waves.length; s.heartHp = 999;
    startWave(s);
    const { ctx, n } = countingCtx();
    let drew = 0;
    for (let i = 0; i < 60 * 6; i++) {
      step(s, STEP);
      const before = snapshot(s), m = n.marks;
      drawBossArrivals(ctx, s, false);
      if (n.marks > m) drew++;
      expect(snapshot(s)).toBe(before);
    }
    expect(drew).toBeGreaterThan(0);
  });
  it('a wave cleared blooms once, then is gone', () => {
    const s = newGame(0);
    const { ctx, n } = countingCtx();
    drawWaveCleared(ctx, s, 0, false); // first sight of this game: nothing yet
    (s as { phase: State['phase'] }).phase = 'combat'; drawWaveCleared(ctx, s, 0.1, false);
    s.phase = 'prep'; s.wave += 1;
    const m = n.marks; drawWaveCleared(ctx, s, 0.2, false); expect(n.marks).toBeGreaterThan(m);
    const m2 = n.marks; drawWaveCleared(ctx, s, 0.2 + BATTLE_FX.clear + 0.01, false); expect(n.marks).toBe(m2);
  });
});
