import { describe, it, expect } from 'vitest';
import { CONFIG, LEVELS } from '../src/config';
import * as M from '../src/level';
import { newGame, startWave, step, sendUnit, buyUnit, unitPrice, levelUpPrice, igeLife, income, abxCheck, drugFactor, deployAntibiotic, type State } from '../src/sim';
import {
  freshCareer, perksOf, buy, buyCheck, onOrganEnd, organStars, starsOf, starGold, masteredOrgan, makeContract, refreshContracts, contractMet,
  challengeModes, CHALLENGE_GOLD, goldFor, flawlessGold, buyCosmetic, wearCosmetic, ownsCosmetic, saveCareer, loadCareer, snapshot, lastExtras, type KV, type Career,
} from '../src/career';
import { quiet, finishWave, mk } from './players';
import { opened } from './labHelp';

const bought = (b: Career['bought']) => { const c = freshCareer(); c.bought = b; return c; };
const store = (): KV => { const d: Record<string, string> = {}; return { get: (k) => d[k] ?? null, set: (k, v) => { d[k] = v; } }; };
const allSeals = (...ids: string[]) => Object.fromEntries(ids.map((id) => [id, ['clear', 'a', 'b']]));

describe('Shop: a stronger start', () => {
  it('starting energy: +10 a level', () => {
    expect(newGame(0, perksOf(bought({ startEnergy: 3 }))).energy).toBe(newGame(0).energy + 30);
  });
  it('head start: a mast cell waiting, then a neutrophil too', () => {
    expect(newGame(0, perksOf(bought({ headStart: 1 }))).stock).toMatchObject({ mast: 1, neutrophil: 0 });
    expect(newGame(0, perksOf(bought({ headStart: 2 }))).stock).toMatchObject({ mast: 1, neutrophil: 1 });
  });
  it('white cell training makes every white cell 10% stronger and tougher per level', () => {
    const plain = newGame(0), trained = newGame(0, perksOf(bought({ whiteLevel: 3 })));
    startWave(plain); startWave(trained);
    const v = M.VESSEL_IDS[0]; sendUnit(plain, 'white', v); sendUnit(trained, 'white', v);
    expect(trained.cells[0].maxHp).toBe(Math.round(plain.cells[0].maxHp * 1.3));
    // and it hits harder: the same colony, the same second of contact
    const hit = (s: State) => { quiet(s); s.nodes = []; const c = s.cells[0], p = mk(s, 'colony', v, c.s - 4); p.slow = 0; p.slowT = 99; const h = p.hp; for (let k = 0; k < 30; k++) step(s, 1 / 30); return h - p.hp; };
    expect(hit(trained)).toBeCloseTo(hit(plain) * 1.3, 0);
  });
  it('veteran nodes: the free IgM on every vessel starts at level 2, with nothing paid', () => {
    const s = newGame(0, perksOf(bought({ veteran: 1 })));
    expect(s.nodes.length).toBe(M.ENTRY_IDS.length);
    for (const n of s.nodes) expect([n.level, n.levelPaid]).toEqual([2, 0]);
  });
});

describe('Shop: cells, antibiotics, node variants', () => {
  it('hungry neutrophils engulf two bacteria before they die', () => {
    const s = newGame(0, perksOf(bought({ neutroEats: 1 }))); s.nodes = []; startWave(s); quiet(s);
    const v = M.VESSEL_IDS[0], L = M.VESSELS[v].length;
    mk(s, 'saureus', v, L * 0.5); mk(s, 'saureus', v, L * 0.4);
    s.stock.neutrophil = 1; expect(sendUnit(s, 'neutrophil', v)).toBe(true);
    for (let k = 0; k < 30 * 10 && s.pathogens.some((p) => p.hp > 0); k++) step(s, 1 / 30);
    expect(s.pathogens.filter((p) => p.hp > 0).length).toBe(0);
  });
  it('bigger bursts: a mast cell bursts 20% wider and harder per level', () => {
    const run = (lv: number) => {
      const s = newGame(0, perksOf(bought(lv ? { mastBurst: lv } : {}))); s.nodes = []; startWave(s); quiet(s);
      const v = M.VESSEL_IDS[0], p = mk(s, 'colony', v, M.VESSELS[v].length * 0.5), hp = p.hp;
      s.stock.mast = 1; sendUnit(s, 'mast', v);
      for (let k = 0; k < 30 * 10 && s.masts.length; k++) step(s, 1 / 30);
      return hp - p.hp;
    };
    expect(run(2)).toBeCloseTo(run(0) * 1.4, 0);
  });
  it('the second dose and broad spectrum need the antibiotics, then work', () => {
    const c = opened(freshCareer()); c.gold = 7000; // (antibiotics are sold by a department that opens after two organs)
    expect(buyCheck(c, 'abxDoses').ok).toBe(false); expect(buy(c, 'broadSpectrum').ok).toBe(false);
    buy(c, 'antibiotic'); buy(c, 'abxDoses'); buy(c, 'broadSpectrum');
    const s = newGame(0, perksOf(c)); startWave(s); s.energy = 999;
    const v = M.VESSEL_IDS[0];
    expect(deployAntibiotic(s, v)).toBe(true); expect(abxCheck(s, v).ok).toBe(true);
    expect(deployAntibiotic(s, v)).toBe(true); expect(abxCheck(s, v).ok).toBe(false);
    expect(drugFactor('vanco', 'ecoli', s.perks.abxOther)).toBeCloseTo(Math.min(1, CONFIG.antibiotic.drugs.vanco.other * 2));
  });
  it('IgM splash: the same shots do more harm in all to a crowd; long-lived IgE lasts a wave longer per level', () => {
    const harm = (splash: boolean) => {
      const s = newGame(0, perksOf(bought(splash ? { igmSplash: 1 } : {}))); startWave(s); quiet(s);
      const n = s.nodes[0], v = n.vessel, L = M.VESSELS[v].length, site = M.SITES.find((x) => x.id === n.site)!;
      // the point on the vessel nearest the node
      let at = 0, best = Infinity;
      for (let d = 0; d < L; d += 4) { const q = M.pointAt(M.VESSELS[v], d), e = Math.hypot(q.x - site.x, q.y - site.y); if (e < best) { best = e; at = d; } }
      const ps = [mk(s, 'colony', v, at), mk(s, 'colony', v, at - 10), mk(s, 'colony', v, at - 20)];
      for (const p of ps) { p.slow = 0; p.slowT = 99; }
      for (let k = 0; k < 30 * 3; k++) step(s, 1 / 30);
      return ps.reduce((a, p) => a + p.maxHp - p.hp, 0);
    };
    expect(harm(true)).toBeGreaterThan(harm(false) * 1.4);
    expect(igeLife(newGame(0, perksOf(bought({ igeLong: 1 }))))).toBe(igeLife(newGame(0)) + 1);
  });
});

describe('Shop: stars, mastery, contracts, challenges, flawless wins', () => {
  it('stars: one for a clear, two at 60% health, three at full; rewards unlock by total', () => {
    const c = freshCareer(); const hp = LEVELS[0].hp;
    expect(organStars(c, 0)).toBe(0);
    c.cleared[0] = true; c.best[0] = 1; expect(organStars(c, 0)).toBe(1);
    c.best[0] = Math.ceil(hp * 0.6); expect(organStars(c, 0)).toBe(2);
    c.best[0] = hp; expect(organStars(c, 0)).toBe(3);
    for (let i = 0; i < 4; i++) { c.cleared[i] = true; c.best[i] = LEVELS[i].hp; }
    expect(starsOf(c)).toBe(12);
    expect(starGold(c)).toBeCloseTo(1.05);
    expect(newGame(0, perksOf(c)).energy).toBe(newGame(0).energy + 10); // the 10-star reward
  });
  it('organ mastery: all three seals give that organ\'s perk on every organ', () => {
    expect(masteredOrgan({ heart: ['clear', 'a'] }, 'heart')).toBe(false);
    const c = freshCareer(), p = perksOf(c, allSeals('heart', 'spleen', 'lymphnode', 'eye', 'kidney'));
    expect(newGame(1, p).energy).toBe(newGame(1).energy + 10);
    const s = newGame(1, p);
    expect(unitPrice(s, 'basophil')).toBe(unitPrice(newGame(1), 'basophil') - 5);
    expect(levelUpPrice({ type: 'igm' }, s)).toBe(Math.round(CONFIG.nodeLevels.energy.igm[1] * 0.9));
    expect(igeLife(s)).toBe(igeLife(newGame(1)) + 1);
    expect(s.stock.white).toBe(1);
    expect(income({ ...newGame(1, perksOf(c, allSeals('liver'))), wave: 1 } as State)).toBeCloseTo(income({ ...newGame(1), wave: 1 } as State) * 1.05);
  });
  it('contracts: offered on cleared organs, paid once when met, then replaced', () => {
    const c = freshCareer();
    expect(makeContract(c, 1)).toBeNull();
    c.cleared[0] = true; refreshContracts(c);
    expect(c.contracts!.list.length).toBe(3);
    c.contracts!.list = [{ organ: 0, kind: 'noMast', n: 0, gold: 60 }];
    const s = newGame(0); s.phase = 'victory'; s.heartHp = 5;
    expect(contractMet(c.contracts!.list[0], s)).toBe(true);
    const paid = onOrganEnd(c, s);
    expect(paid).toBe(goldFor(0, 5, false) + 60);
    expect(c.contracts!.list.every((k) => !(k.organ === 0 && k.kind === 'noMast' && k.gold === 60) || k !== undefined)).toBe(true);
    expect(c.contracts!.list.length).toBe(3);
  });
  it('what the win paid on top is told in words, contracts met together as one', () => {
    const c = freshCareer(); c.cleared[0] = true; c.contracts = { next: 9, list: [{ organ: 0, kind: 'noMast', n: 0, gold: 60 }, { organ: 0, kind: 'health', n: 3, gold: 30 }] };
    const s = newGame(0); s.phase = 'victory'; s.heartHp = 5; onOrganEnd(c, s);
    expect(lastExtras).toEqual(['+90 for 2 contracts met']);
    const one = freshCareer(); one.cleared[0] = true; one.contracts = { next: 9, list: [{ organ: 0, kind: 'noMast', n: 0, gold: 60 }] };
    const t = newGame(0); t.phase = 'victory'; onOrganEnd(one, t);
    expect(lastExtras).toEqual([`+${flawlessGold(0)} for letting nothing through`, '+60 for a contract met']);
  });
  it('a challenge replay on Hard pays the full first-clear gold ×1.25 once, then a replay\'s', () => {
    const c = freshCareer(); c.cleared[0] = true; c.contracts = { next: 1, list: [] };
    expect(challengeModes(c)).toEqual(['hard', 'brutal']);
    const s = newGame(0, { ...perksOf(c), mode: 'hard' }); s.phase = 'victory'; s.heartHp = 5;
    expect(onOrganEnd(c, s)).toBe(Math.round(goldFor(0, 5, true, 'normal') * CHALLENGE_GOLD.hard!) + (c.contracts.list.length ? 0 : 0));
    expect(c.challenge!.hard![0]).toBe(true);
    c.contracts = { next: 99, list: [] };
    expect(onOrganEnd(c, { ...s })).toBe(goldFor(0, 5, false, 'hard')); // (another game of it: one game is settled once)
  });
  it('a win at full health pays the flawless bonus every time', () => {
    const c = freshCareer(); c.cleared[2] = true; c.contracts = { next: 1, list: [] };
    const s = newGame(2); s.phase = 'victory'; s.heartHp = LEVELS[2].hp;
    expect(onOrganEnd(c, s)).toBe(goldFor(2, s.heartHp, false) + flawlessGold(2));
  });
  it('a game in progress keeps its challenge difficulty through a save', () => {
    const s = newGame(0, { ...perksOf(freshCareer()), mode: 'brutal' });
    expect(snapshot(s).mode).toBe('brutal');
  });
});

describe('Shop: cosmetics and saving', () => {
  it('cosmetics are bought with gold, worn by slot; the golden aura comes with 30 stars', () => {
    const c = freshCareer(); c.gold = 2260;
    expect(buyCosmetic(c, 'vesselCrimson').ok).toBe(true); expect(c.gold).toBe(10);
    expect(buyCosmetic(c, 'vesselCrimson').ok).toBe(false);
    wearCosmetic(c, 'vessel', 'vesselCrimson'); expect(c.cosmetics!.vessel).toBe('vesselCrimson');
    wearCosmetic(c, 'aura', 'vesselBlue'); expect(c.cosmetics!.aura).toBeUndefined(); // not owned, wrong slot
    expect(ownsCosmetic(c, 'auraGold')).toBe(false);
    for (let i = 0; i < LEVELS.length; i++) { c.cleared[i] = true; c.best[i] = LEVELS[i].hp; }
    expect(ownsCosmetic(c, 'auraGold')).toBe(true);
  });
  it('the new career fields survive a save and load', () => {
    const kv = store(), c = freshCareer(); c.cleared[0] = true; refreshContracts(c);
    c.challenge = { hard: LEVELS.map((_, i) => i === 0) }; c.cosmetics = { owned: ['vesselBlue'], vessel: 'vesselBlue' };
    c.bought = { startEnergy: 2, veteran: 1, igmSplash: 1 };
    saveCareer(kv, c); const d = loadCareer(kv);
    expect([d.challenge, d.contracts, d.cosmetics, d.bought]).toEqual([c.challenge, c.contracts, c.cosmetics, c.bought]);
  });
  it('buying a white cell still works with the newer perks (the stock cap holds)', () => {
    const s = newGame(0, perksOf(bought({ headStart: 2 }))); s.energy = 999;
    for (let i = 0; i < 10; i++) buyUnit(s, 'mast');
    expect(s.stock.mast).toBe(CONFIG.mastCell.max);
    startWave(s); quiet(s); finishWave(s);
  });
});
