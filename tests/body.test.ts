import { describe, it, expect } from 'vitest';
import { CONFIG, LEVELS } from '../src/config';
import * as M from '../src/level';
import { newGame, startWave, step, feverCheck, feverUp, feverCost, resumeGame } from '../src/sim';
import { snapshot } from '../src/career';
import { quiet, mk } from './players';

const run = (s: ReturnType<typeof newGame>, sec: number) => { for (let k = 0; k < sec * 30; k++) step(s, 1 / 30); };

describe('Fever', () => {
  it('once an organ, in a wave: it costs a tenth of the organ\'s health, slows every pathogen and burns it, then passes', () => {
    const s = newGame(1);
    expect(feverCheck(s).ok).toBe(false); // not between waves
    startWave(s); quiet(s); s.nodes = [];
    const v = M.VESSEL_IDS[0], p = mk(s, 'saureus', v, 20), q = mk(s, 'saureus', M.VESSEL_IDS[1], 20);
    p.hp = p.maxHp = q.hp = q.maxHp = 1000;
    const hp0 = s.heartHp;
    expect(feverUp(s)).toBe(true);
    expect(s.heartHp).toBe(hp0 - feverCost(s)); expect(feverCost(s)).toBe(Math.ceil(LEVELS[1].hp * 0.1));
    expect(feverUp(s)).toBe(false); expect(feverCheck(s).reason).toMatch(/once an organ/);
    const at = p.s; run(s, 1);
    const slowGo = p.s - at;
    expect(p.hp).toBeLessThan(1000); expect(p.hp).toBeGreaterThan(1000 - 1000 * CONFIG.fever.share * 1.2);
    run(s, CONFIG.fever.dur); expect(s.feverT).toBe(0);
    const at2 = p.s, hpAfter = p.hp; run(s, 1);
    expect(p.s - at2).toBeGreaterThan(slowGo * 1.5); // full speed again
    expect(p.hp).toBe(hpAfter); // no more burning
  });
  it('a used fever is kept through a save, and an organ too weak to pay can\'t raise one', () => {
    const s = newGame(1); startWave(s); quiet(s); feverUp(s);
    s.phase = 'prep'; expect(resumeGame(snapshot(s)).feverUsed).toBe(true);
    const w = newGame(1); startWave(w); quiet(w); w.heartHp = feverCost(w);
    expect(feverCheck(w).ok).toBe(false);
  });
});
