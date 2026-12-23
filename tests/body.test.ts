import { describe, it, expect } from 'vitest';
import { CONFIG, LEVELS } from '../src/config';
import * as M from '../src/level';
import { newGame, startWave, step, feverCheck, feverUp, feverCost, resumeGame, deployAntibiotic, resistanceOf, adaptation, adaptAfter, nodeRange, unitPrice } from '../src/sim';
import { snapshot, freshCareer, perksOf, onOrganEnd, exportCareer, importCareer, lastResistance, offerPatients, choosePatient, PATIENTS, endRun, BODY, lastSpread } from '../src/career';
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

describe('Endless: the infection adapts to the defence', () => {
  it('what has more than its share of the kills loses some of its damage, growing over the first stages; never outside endless', () => {
    const A = CONFIG.endless.adapt;
    const at = (stage: number, adapt: Record<string, number>) => { const s = newGame(0, undefined, undefined, stage); s.adapt = adapt; return s; };
    const igg = { igg: 90, igm: 10 }; // IgG: 90% of the kills
    expect(adaptation(at(1, igg), 'igg')).toBe(0); // not on the first stage
    expect(adaptation(at(2, igg), 'igg')).toBeGreaterThan(0);
    expect(adaptation(at(A.full, igg), 'igg')).toBe(A.max); // 90% − 30% = 0.6, capped
    expect(adaptation(at(A.full, igg), 'igm')).toBe(0); // under its share: nothing
    expect(adaptation(at(A.full, { igg: 10 }), 'igg')).toBe(0); // too few kills yet
    const even = { igm: 25, igg: 25, iga: 25, cell: 25 };
    expect(['igm', 'igg', 'iga', 'cell'].map((k) => adaptation(at(A.full, even), k as 'igm'))).toEqual([0, 0, 0, 0]);
    const career = newGame(1); career.adapt = igg; expect(adaptation(career, 'igg')).toBe(0);
  });
  it('a stage passes on what killed in it, and a save keeps it', () => {
    const s = newGame(0, undefined, undefined, 3); s.adapt = { igm: 5 };
    s.stats.nodeKills = { igm: 3, igg: 7 }; s.stats.kills = { cell: 4, node: 10 };
    expect(adaptAfter(s)).toEqual({ igm: 8, igg: 7, cell: 4 });
    s.phase = 'prep'; expect(resumeGame(snapshot(s)).adapt).toEqual({ igm: 5 });
  });
});

describe('Patients', () => {
  it('a new career offers three, the healthy adult among them; a run that ends offers three more', () => {
    const c = freshCareer(); offerPatients(c, true);
    expect(c.patientOffer!.length).toBe(3); expect(c.patientOffer![0]).toBe('adult'); expect(new Set(c.patientOffer).size).toBe(3);
    expect(choosePatient(c, (['athlete', 'child', 'smoker', 'diabetic', 'elderly', 'immuno'] as const).find((p) => !c.patientOffer!.includes(p))!)).toBe(false); // not on offer
    const pick = c.patientOffer![1]; expect(choosePatient(c, pick)).toBe(true); expect(c.patient).toBe(pick); expect(c.patientOffer).toBeUndefined();
    expect(choosePatient(c, 'adult')).toBe(false); // nothing on offer
    endRun(c); expect(c.patientOffer!.length).toBe(3); expect(c.patient).toBe(pick); // kept until another is chosen
    expect(importCareer(exportCareer(c))!.patientOffer).toEqual(c.patientOffer);
  });
  it('each patient changes the fight as it says, and a harder one pays more gold', () => {
    const with_ = (id: keyof typeof PATIENTS) => { const c = freshCareer(); c.patient = id; return perksOf(c); };
    const plain = newGame(1, with_('adult'));
    expect(newGame(1, with_('athlete')).energy).toBe(plain.energy + 20);
    const smoke = newGame(1, with_('smoker')); expect(nodeRange(smoke, smoke.nodes[0])).toBeCloseTo(nodeRange(plain, plain.nodes[0]) * 0.95);
    // (the immunocompromised patient had no free white cell; nobody has one now, so its white cells cost half as much again)
    const imm = newGame(1, with_('immuno')); startWave(imm); expect(imm.stock.white).toBe(0);
    const adult = newGame(1, with_('adult')); startWave(adult); expect(adult.stock.white).toBe(0);
    expect(unitPrice(imm, 'white')).toBe(Math.round(unitPrice(adult, 'white') * 1.5)); expect(unitPrice(imm, 'neutrophil')).toBe(unitPrice(adult, 'neutrophil'));
    expect(with_('elderly').cellSpeed).toBe(0.75); expect(with_('diabetic').whiteBoost).toBe(0.75); expect(with_('child').pathogenHp).toBe(0.9);
    // the patient leaves endless and the daily alone
    const c = freshCareer(); c.patient = 'immuno'; expect(perksOf(c, {}, false).whitePrice).toBeUndefined();
    // gold: × the patient's
    const pay = (id: keyof typeof PATIENTS) => { const k = freshCareer(); k.patient = id; const s = newGame(1, perksOf(k)); s.goldEarned = 100; s.phase = 'victory'; return onOrganEnd(k, s); };
    expect(pay('immuno')).toBe(Math.round(pay('adult') * 1.35));
  });
});

describe('The body map: infection spreads between neighbouring organs', () => {
  it('every organ is on the map, and neighbours go both ways', () => {
    for (const L of LEVELS) expect(BODY[L.id], L.id).toBeDefined();
    for (const [id, b] of Object.entries(BODY)) for (const o of b.near) expect(BODY[o].near, `${id}–${o}`).toContain(id);
  });
  it('only a lost organ spreads infection to its uncleared neighbours; a flawless win calms them, clearing cures', () => {
    const c = freshCareer(); c.cleared[0] = true; // the heart cleared
    const lungs = LEVELS.findIndex((l) => l.id === 'lungs'), hp = LEVELS[lungs].hp;
    // a bruised win spreads nothing
    const s = newGame(lungs, perksOf(c)); s.heartHp = hp / 2; s.phase = 'victory'; onOrganEnd(c, s);
    expect(c.sepsis ?? {}).toEqual({});
    // a loss spreads to the uncleared neighbours (the heart, cleared, is spared)
    const lost = newGame(lungs, perksOf(c)); lost.phase = 'defeat'; onOrganEnd(c, lost);
    expect(c.sepsis).toEqual({ liver: CONFIG.sepsis.per, lymphnode: CONFIG.sepsis.per });
    expect(lastSpread.map((x) => x.organ).sort()).toEqual(['liver', 'lymphnode']);
    for (let k = 0; k < 3; k++) { const again = newGame(lungs, perksOf(c)); again.phase = 'defeat'; onOrganEnd(c, again); }
    expect(c.sepsis!.liver).toBe(CONFIG.sepsis.max);
    expect(CONFIG.sepsis.max).toBeLessThanOrEqual(0.05); // kept small: the late organs have little slack
    // a flawless win calms; clearing the liver cures it
    const flawless = newGame(lungs, perksOf(c)); flawless.phase = 'victory'; onOrganEnd(c, flawless);
    expect(c.sepsis?.liver ?? 0).toBeCloseTo(Math.max(0, CONFIG.sepsis.max - CONFIG.sepsis.calm), 5);
    c.sepsis = { liver: 0.05 };
    const liver = LEVELS.findIndex((l) => l.id === 'liver');
    const cure = newGame(liver, perksOf(c)); cure.phase = 'victory'; onOrganEnd(c, cure);
    expect(c.sepsis!.liver).toBeUndefined();
    c.sepsis = { lymphnode: 0.05 };
    expect(importCareer(exportCareer(c))!.sepsis).toEqual(c.sepsis);
    // a save from before the cap was lowered comes back capped
    c.sepsis = { lymphnode: 0.15 };
    expect(importCareer(exportCareer(c))!.sepsis).toEqual({ lymphnode: CONFIG.sepsis.max });
    c.sepsis = { lymphnode: 0.05 };
    // endless and the daily leave it alone
    expect(perksOf(c, {}, false).sepsis).toBeUndefined();
  });
  it('an infected organ\'s own pathogens come in tougher', () => {
    const c = freshCareer(); c.sepsis = { liver: 0.1 };
    const liver = LEVELS.findIndex((l) => l.id === 'liver');
    const hpOf = (k: ReturnType<typeof freshCareer>) => { const s = newGame(liver, perksOf(k)); startWave(s); run(s, 4); return s.pathogens[0].maxHp; };
    expect(hpOf(c) / hpOf(freshCareer())).toBeCloseTo(1.1, 1);
  });
});
