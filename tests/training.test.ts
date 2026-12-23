import { describe, it, expect } from 'vitest';
import { CONFIG } from '../src/config';
import * as M from '../src/level';
import { freshCareer, perksOf, loadCareer, SAVE_KEY, TRAIN, IGE_SECOND_REFUND, UPGRADES, COSMETICS, COSMETIC_IDS, COSMETIC_SLOTS, buyCosmetic, wearCosmetic, type KV } from '../src/career';
import { newGame, placeNode, nodeAt, startWave, step, igeLife, boostOf, nodeDamage, aimed, sendUnit, sendUnitCheck, unitPrice, type State } from '../src/sim';

const memory = (o: Record<string, string> = {}): KV => { const m = new Map(Object.entries(o)); return { get: (k) => m.get(k) ?? null, set: (k, v) => void m.set(k, v) }; };
const trained = (bought: Record<string, number>) => { const c = freshCareer(); c.bought = bought; return perksOf(c); };

describe('IgE lasts two waves; Long-lived IgE makes it three', () => {
  it('two waves at first, three with the upgrade (one level), more on the eye\'s mastery', () => {
    expect(CONFIG.nodes.ige.burnsOutAfter).toBe(2);
    expect(igeLife(newGame(0))).toBe(2);
    expect(UPGRADES.igeLong.prices.length).toBe(1);
    expect(igeLife(newGame(0, trained({ igeLong: 1 })))).toBe(3);
  });
  it('cells are not bought ahead: sending one pays its energy as it goes, one waiting goes first, and what each costs', () => {
    // (a white cell was 38 until 2026-12-23: with none free and fewer places for nodes, it is the cheapest cell now)
    expect([CONFIG.cells.white.energy, CONFIG.cells.neutrophil.energy, CONFIG.cells.basophil.energy, CONFIG.cells.lymphocyte.energy, CONFIG.mastCell.energy]).toEqual([25, 30, 30, 30, 30]);
    const s = newGame(0); startWave(s); s.spawns = []; s.pathogens = [];
    s.stock.white = 1; // (one waiting: a researched reserve, or one bought before the wave. None comes free.)
    const v = M.VESSEL_IDS[0], free = s.stock.white;
    s.energy = 100; expect(sendUnit(s, 'white', v)).toBe(true); expect(s.energy).toBe(100); expect(s.stock.white).toBe(free - 1); // the free one
    for (let i = 1; i < free; i++) sendUnit(s, 'white', v);
    expect(sendUnit(s, 'white', v)).toBe(true); expect(s.energy).toBe(100 - unitPrice(s, 'white')); expect(s.stock.white).toBe(0);
    s.energy = 5; expect(sendUnitCheck(s, 'neutrophil', v).reason).toMatch(/Needs/); expect(sendUnit(s, 'neutrophil', v)).toBe(false);
  });
  it('lymphocyte training is gone: every lymphocyte kills two viruses, and a save that bought it gets its gold back', () => {
    expect(newGame(0).lymphoLevel).toBe(CONFIG.cells.lymphocyte.kills);
    expect('lymphoMemory' in UPGRADES).toBe(false);
    const kv = memory({ [SAVE_KEY]: JSON.stringify({ version: 1, shop: 2, gold: 10, difficulty: 'normal', bought: { lymphoMemory: 2, cells: 1 } }) });
    const c = loadCareer(kv); expect(c.gold).toBe(10 + 300 + 1500); expect(c.bought.cells).toBe(1);
  });
  it('a save with the old second level keeps one, and gets the second\'s gold back', () => {
    const kv = memory({ [SAVE_KEY]: JSON.stringify({ version: 1, shop: 2, gold: 100, difficulty: 'normal', bought: { igeLong: 2 } }) });
    const c = loadCareer(kv);
    expect(c.bought.igeLong).toBe(1);
    expect(c.gold).toBe(100 + IGE_SECOND_REFUND);
  });
});

describe('Node training: each kind trains what it does best', () => {
  it('IgM fires faster, not harder', () => {
    const p = trained({ 'dmg-igm': 4 });
    expect(p.dmg.igm).toBe(1); expect(p.rate?.igm).toBeCloseTo(1 + 4 * TRAIN.igmRate);
    const s = newGame(0, p); s.energy = 999;
    const site = M.SITES.find((x) => !nodeAt(s, x.id))!; placeNode(s, site.id, 'igm');
    startWave(s);
    const n = nodeAt(s, site.id)!;
    for (let i = 0; i < 3000 && n.cd <= 0.5; i++) step(s, 1 / 60);
    // (a fresh shot's cooldown is the base over the rate)
    let max = 0; for (let i = 0; i < 2000; i++) { step(s, 1 / 60); max = Math.max(max, n.cd); }
    expect(max).toBeLessThanOrEqual(CONFIG.nodes.igm.cooldown / (1 + 4 * TRAIN.igmRate) + 1e-6);
  });
  it('IgG hits harder only what it is aimed at', () => {
    const s = newGame(0, trained({ 'dmg-igg': 5 })) as State;
    expect(aimed(s, 'igg', ['saureus'], 'saureus')).toBeCloseTo(1 + 5 * TRAIN.iggAimed);
    expect(aimed(s, 'igg', ['saureus'], 'virus')).toBe(1);
    expect(aimed(s, 'igm', ['saureus'], 'saureus')).toBe(1);
    const n = { id: 1, site: M.SITES[0].id, vessel: M.SITES[0].vessel, type: 'igg' as const, cd: 0, flash: 0, targets: ['saureus' as const], wavesFought: 0 };
    expect(nodeDamage(s, n, 'saureus') / nodeDamage(newGame(0), n, 'saureus')).toBeCloseTo(1 + 5 * TRAIN.iggAimed);
  });
  it('IgA slows harder and longer, and its damage stays', () => {
    const p = trained({ 'dmg-iga': 10 });
    expect(p.dmg.iga).toBe(1);
    expect(p.igaSlow).toBeCloseTo(1 - 10 * TRAIN.igaSlow); expect(p.igaTime).toBeCloseTo(1 + 10 * TRAIN.igaTime);
  });
  it('IgD boosts more; IgE, interferon and complement grow stronger', () => {
    const p = trained({ 'dmg-igd': 5, 'dmg-ige': 2, 'dmg-ifn': 2, 'dmg-cmp': 2 });
    expect(p.igdBoost).toBeCloseTo(5 * TRAIN.igdBoost);
    expect([p.dmg.ige, p.dmg.ifn, p.dmg.cmp]).toEqual([1.1, 1.1, 1.1]);
    const s = newGame(2, p); s.energy = 999;
    const [a, b] = M.SITES.filter((x) => !nodeAt(s, x.id)).slice(0, 2);
    placeNode(s, a.id, 'igd'); placeNode(s, b.id, 'igm');
    const n = nodeAt(s, b.id)!;
    if (boostOf(s, n) > 0) expect(boostOf(s, n)).toBeCloseTo(0.2 + 5 * TRAIN.igdBoost);
  });
});

describe('Cosmetics: more to wear, and the paper', () => {
  it('every slot has several to buy, and a bought one is worn in its own slot', () => {
    for (const slot of COSMETIC_SLOTS) expect(COSMETIC_IDS.filter((x) => COSMETICS[x].slot === slot && !COSMETICS[x].stars).length).toBeGreaterThanOrEqual(4);
    const c = freshCareer(); c.gold = 99999;
    expect(buyCosmetic(c, 'paperSlate').ok).toBe(true);
    wearCosmetic(c, 'paper', 'paperSlate'); expect(c.cosmetics?.paper).toBe('paperSlate');
    wearCosmetic(c, 'vessel', 'paperSlate'); expect(c.cosmetics?.vessel).toBeUndefined(); // (not a vessel colouring)
    const kv = memory(); kv.set(SAVE_KEY, JSON.stringify({ ...c, version: 1 }));
    expect(loadCareer(kv).cosmetics?.paper).toBe('paperSlate');
  });
});
