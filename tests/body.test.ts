import { describe, it, expect } from 'vitest';
import { CONFIG, LEVELS } from '../src/config';
import * as M from '../src/level';
import { newGame, startWave, step, feverCheck, feverUp, feverCost, resumeGame, deployAntibiotic, resistanceOf } from '../src/sim';
import { snapshot, freshCareer, perksOf, onOrganEnd, exportCareer, importCareer, lastResistance } from '../src/career';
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

describe('Antibiotic resistance', () => {
  const dosed = (c: ReturnType<typeof freshCareer>, won: boolean) => {
    const s = newGame(1, perksOf(c)); startWave(s); quiet(s); s.energy = 999; s.nodes = []; // (only the antibiotic hits it)
    const v = M.VESSEL_IDS[0], p = mk(s, 'ecoli', v, M.VESSELS[v].length * 0.5); p.hp = p.maxHp = 1e6;
    deployAntibiotic(s, v, 'standard', 'genta'); run(s, 1);
    const harm = 1e6 - p.hp;
    s.phase = won ? 'victory' : 'defeat'; onOrganEnd(c, s);
    return harm;
  };
  it('every organ an antibiotic is used in breeds resistance in what it hit, which takes that share off later doses', () => {
    const c = freshCareer(); c.bought = { antibiotic: 1 }; c.gold = 0;
    const h1 = dosed(c, true);
    expect(c.resistance).toEqual({ ecoli: CONFIG.resistance.per }); expect(lastResistance).toEqual([{ species: 'ecoli', was: 0, now: 0.1 }]);
    const h2 = dosed(c, false);
    expect(h2 / h1).toBeCloseTo(0.9, 2); expect(c.resistance!.ecoli).toBe(0.2);
    for (let k = 0; k < 8; k++) dosed(c, false);
    expect(c.resistance!.ecoli).toBe(CONFIG.resistance.max);
    expect(resistanceOf(newGame(1, perksOf(c)), 'ecoli')).toBe(0.6); expect(resistanceOf(newGame(1, perksOf(c)), 'saureus')).toBe(0);
    expect(importCareer(exportCareer(c))!.resistance).toEqual(c.resistance);
  });
  it('a win without dosing a species lets its resistance fade; a loss does not', () => {
    const c = freshCareer(); c.resistance = { ecoli: 0.1, saureus: 0.3 };
    const lose = newGame(1, perksOf(c)); lose.phase = 'defeat'; onOrganEnd(c, lose);
    expect(c.resistance).toEqual({ ecoli: 0.1, saureus: 0.3 });
    const win = newGame(1, perksOf(c)); win.phase = 'victory'; onOrganEnd(c, win);
    expect(c.resistance).toEqual({ ecoli: 0.05, saureus: 0.25 });
    const again = newGame(1, perksOf(c)); again.phase = 'victory'; onOrganEnd(c, again);
    expect(c.resistance).toEqual({ saureus: 0.2 }); // gone entirely once it reaches 0
  });
});
