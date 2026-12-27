// Lab tests, the local antibiotic, kill credit, organ mastery, the Field Guide's progress and the
// backup of permanent progress, played on the real simulation.
import { describe, it, expect } from 'vitest';
import { CONFIG, LEVELS, type PathogenType } from '../src/config';
import * as M from '../src/level';
import {
  type State, newGame, startWave, step, aliveCells, sendUnit, sendUnitCheck, buyUnit, buyUnitCheck, unitPrice,
  waveSpawns, abxAvailable, abxCheck, abxCost, drugFactor, deployAntibiotic, resumeGame, hurt, isVirus, BOSSES,
  scrapesNodes,
} from '../src/sim';
import { NO_PERKS, freshCareer, snapshot, saveCareer, loadCareer, perksOf, type KV, type Perks } from '../src/career';
import { SEALS, STEWARDSHIP, sealsEarned } from '../src/mastery';
import { freshProgress, loadProgress, saveProgress, grant, recordSeen, recordKill, methodsFor, secondDiscovery, discoveriesFor, exportBackup, importBackup, PROGRESS_KEY } from '../src/progress';
import { guideEntry, cellsAgainst } from '../src/guide';
import { mk, tick, quiet, finishWave } from './players';

const memory = (init: Record<string, string> = {}): KV & { data: Record<string, string> } => { const data = { ...init }; return { data, get: (k) => data[k] ?? null, set: (k, v) => { data[k] = v; } }; };
const idx = (id: string) => LEVELS.findIndex((L) => L.id === id);
const withAbx: Perks = { ...NO_PERKS, antibiotic: true };
/** Keeps a wave going: a pathogen that barely moves, out of everyone's reach at the edge of the map. */
function keepAlive(s: State) { const k = mk(s, 'virus', M.VESSEL_IDS[M.VESSEL_IDS.length - 1], 0); k.hp = k.maxHp = 1e9; k.slow = 1e-6; k.slowT = 1e9; }
/** A wave in progress with nothing coming (pathogens are added by hand), no lymph nodes. */
function combat(level: number, perks = NO_PERKS): State { const s = newGame(level, perks); s.nodes = []; startWave(s); quiet(s); keepAlive(s); return s; }

/** A pathogen standing still a little way from the organ (a biofilm's shield worn off). */
function standing(s: State, t: PathogenType) { const p = mk(s, t, 'left', M.VESSELS.left.length - 150); p.slow = 1e-6; p.slowT = 1e9; if (CONFIG.pathogens[t].shield) p.shield = 0; return p; }
/** Cells sent up its vessel, one after another, till `done` or for 40 s (some kinds are out of reach for a moment, one
 *  tunnels to another vessel); whatever it sheds is taken away. */
function sendAt(s: State, u: 'neutrophil' | 'lymphocyte', p: ReturnType<typeof mk>, done: () => boolean) {
  const others = new Set(s.pathogens.filter((x) => x !== p).map((x) => x.id));
  for (let i = 0; i < 30 * 40 && !done(); i++) { if (!s.cells.length) { s.stock[u] = 1; sendUnit(s, u, p.vessel); } step(s, 1 / 30); s.pathogens = s.pathogens.filter((x) => x === p || others.has(x.id)); }
}

describe('The local antibiotic', () => {
  const MAR = idx('marrow'), SPL = idx('spleen');
  it('is researched in the laboratory, and then works on every organ', () => {
    const c = freshCareer(); expect(perksOf(c).antibiotic).toBe(false);
    c.cleared = c.cleared.map(() => true); expect(perksOf(c).antibiotic).toBe(false); // clearing organs no longer unlocks it
    c.bought.antibiotic = 1; expect(perksOf(c).antibiotic).toBe(true);
    expect(abxAvailable(combat(0, withAbx))).toBe(true); expect(abxAvailable(combat(SPL, withAbx))).toBe(true);
    expect(abxCheck(combat(MAR)).reason).toMatch(/laboratory/);
  });
  it('two drugs: vancomycin works fully on Gram-positive bacteria, gentamicin on Gram-negative; the wrong one barely works', () => {
    const D = CONFIG.antibiotic.drugs;
    expect(drugFactor('vanco', 'saureus')).toBe(1); expect(drugFactor('vanco', 'ecoli')).toBe(D.vanco.other);
    expect(drugFactor('genta', 'ecoli')).toBe(1); expect(drugFactor('genta', 'saureus')).toBe(D.genta.other);
    expect(drugFactor('vanco', 'virus')).toBe(0);
    const s = combat(MAR, withAbx), r = M.VESSEL_IDS[0], a = mk(s, 'ecoli', r, 40), b = mk(s, 'ecoli', r, 40);
    for (const p of [a, b]) { p.hp = p.maxHp = 5000; }
    deployAntibiotic(s, r, 'standard', 'genta'); tick(s, 3);
    const right = 5000 - a.hp;
    const t = combat(MAR, withAbx), c = mk(t, 'ecoli', r, 40); c.hp = c.maxHp = 5000;
    deployAntibiotic(t, r, 'standard', 'vanco'); tick(t, 3);
    expect((5000 - c.hp) / right).toBeCloseTo(D.vanco.other, 1);
  });
  it('the eye\'s drops cost half', () => {
    expect(abxCost(combat(idx('eye'), withAbx))).toBe(Math.round(CONFIG.antibiotic.cost / 2));
    expect(abxCost(combat(MAR, withAbx))).toBe(CONFIG.antibiotic.cost);
  });
  it('not enough energy: refused, nothing spent; one dose a wave', () => {
    const s = combat(MAR, withAbx), r = M.VESSEL_IDS[0], cost = CONFIG.antibiotic.cost;
    s.energy = cost - 1; expect(deployAntibiotic(s, r)).toBe(false); expect([s.energy, s.abx, s.abxUsed]).toEqual([cost - 1, null, 0]);
    s.energy = 300; expect(deployAntibiotic(s, r)).toBe(true); expect(s.energy).toBe(300 - cost);
    expect(deployAntibiotic(s, M.VESSEL_IDS[1], 'standard', 'genta')).toBe(false); expect(s.energy).toBe(300 - cost);
  });
  it('works on bacteria in its vessel only (and on those that enter while it lasts); viruses, other vessels and your cells are untouched', () => {
    const s = combat(MAR, withAbx), a = M.VESSEL_IDS[0], b = M.VESSEL_IDS.find((v) => M.entryOf(v) !== M.entryOf(a))!;
    const here = mk(s, 'ecoli', a, 40), virus = mk(s, 'virus', a, 40), there = mk(s, 'ecoli', b, 40);
    for (const p of [here, virus, there]) { p.hp = p.maxHp = 5000; }
    deployAntibiotic(s, a, 'standard', 'genta'); const cellHp = aliveCells(s).map((c) => c.hp);
    tick(s, 2); const late = mk(s, 'ecoli', a, 10); late.hp = late.maxHp = 5000; tick(s, 2);
    expect(here.hp).toBeLessThan(5000); expect(late.hp).toBeLessThan(5000);
    expect(virus.hp).toBe(5000); expect(there.hp).toBe(5000);
    expect(aliveCells(s).map((c) => c.hp)).toEqual(cellHp);
  });
  it('a full standard dose deals dps × duration to a bacterium there throughout; a bacterial boss takes the reduced share', () => {
    const A = CONFIG.antibiotic, s = combat(MAR, withAbx), r = M.VESSEL_IDS[0];
    const p = mk(s, 'ecoli', r, 30), boss = mk(s, 'meningo', r, 30);
    for (const x of [p, boss]) { x.hp = x.maxHp = 5000; }
    CONFIG.pathogens.ecoli.speed = 0; CONFIG.pathogens.meningo.speed = 0;
    try { deployAntibiotic(s, r, 'standard', 'genta'); tick(s, A.standard.duration + 0.5); } finally { CONFIG.pathogens.ecoli.speed = 30; CONFIG.pathogens.meningo.speed = 20; }
    expect(5000 - p.hp).toBeCloseTo(A.standard.dps * A.standard.duration, -1);
    expect((5000 - boss.hp) / (5000 - p.hp)).toBeCloseTo(A.bossFactor, 1);
  });
  it('kills it finishes are credited to it', () => {
    const s = combat(MAR, withAbx), r = M.VESSEL_IDS[0]; const p = mk(s, 'ecoli', r, 30); p.hp = 10;
    deployAntibiotic(s, r, 'standard', 'genta'); tick(s, 1);
    expect(s.kills).toContainEqual({ type: 'ecoli', method: 'antibiotic' });
  });
  it('a reload goes back to the wave\'s start: the energy and the unused dose come back together, never a second dose', () => {
    const s = newGame(MAR, withAbx); s.energy = 300; const save = snapshot(s); startWave(s); deployAntibiotic(s, M.VESSEL_IDS[0]);
    const back = resumeGame(save, withAbx); expect(back.energy).toBe(300); startWave(back); quiet(back);
    expect(deployAntibiotic(back, M.VESSEL_IDS[0])).toBe(true); expect(deployAntibiotic(back, M.VESSEL_IDS[1])).toBe(false);
  });
  it('Standard and Burst give about the same total to a bacterium there throughout; Burst front-loads, Standard covers later arrivals', () => {
    const run = (profile: 'standard' | 'burst', stagger: boolean) => {
      const s = combat(MAR, withAbx), r = M.VESSEL_IDS[0], ps = [] as ReturnType<typeof mk>[];
      CONFIG.pathogens.ecoli.speed = 0;
      try {
        const add = () => { const p = mk(s, 'ecoli', r, 30 + ps.length * 5); p.hp = p.maxHp = 5000; ps.push(p); };
        if (!stagger) for (let i = 0; i < 5; i++) add(); else add();
        deployAntibiotic(s, r, profile, 'genta');
        for (let t = 0; t < 7; t += 1) { if (stagger && ps.length < 6) add(); tick(s, 1); }
      } finally { CONFIG.pathogens.ecoli.speed = 30; }
      return ps.reduce((a, p) => a + (5000 - p.hp), 0);
    };
    const clusterStd = run('standard', false), clusterBurst = run('burst', false), stagStd = run('standard', true), stagBurst = run('burst', true);
    console.log('antibiotic damage, clustered group: standard', Math.round(clusterStd), 'burst', Math.round(clusterBurst), '· staggered arrivals: standard', Math.round(stagStd), 'burst', Math.round(stagBurst));
    expect(clusterBurst / clusterStd).toBeGreaterThan(0.9); expect(clusterBurst / clusterStd).toBeLessThan(1.1);
    expect(stagStd).toBeGreaterThan(stagBurst * 1.3);
  });
});

describe('Kill credit', () => {
  it('nodes, white cells, neutrophils and the stomach acid are each credited with the blows they finish', () => {
    const s = combat(0); const a = mk(s, 'virus', 'left', 30); a.hp = 1; hurt(s, a, 5, true, 'node', 'igm');
    const b = mk(s, 'virus', 'left', 30); b.hp = 1; hurt(s, b, 5, false, 'cell');
    expect(s.kills).toEqual([{ type: 'virus', method: 'node' }, { type: 'virus', method: 'cell' }]);
    const st = combat(idx('stomach')); const v = M.VESSEL_IDS[0], p = mk(st, 'saureus', v, M.VESSELS[v].length * 0.9); p.hp = 1; tick(st, 1);
    expect(st.kills).toContainEqual({ type: 'saureus', method: 'organ' }); expect(st.stats.kills.organ).toBe(1);
  });
  it('a pathogen seen for the first time is reported once', () => {
    const s = newGame(0); startWave(s); tick(s, 12);
    const first = [...s.seen]; expect(first.length).toBeGreaterThan(0); expect(new Set(first).size).toBe(first.length);
  });
});

describe('Organ mastery', () => {
  it('every organ has three seals: the clear first, then two tactics, each with its goal in words', () => {
    for (const L of LEVELS) {
      const seals = SEALS[L.id]; expect(seals?.length, L.id).toBe(3); expect(seals[0].id).toBe('clear');
      for (const x of seals) expect(x.goal.length, `${L.id} ${x.id}`).toBeGreaterThan(20);
    }
  });
  it('the heart, won with a neutrophil sent in every wave and no mast cell bought, earns all three seals', () => {
    const s = newGame(0); s.stats.pulses = LEVELS[0].waves.length;
    expect(SEALS.heart[1].progress!(s)).toBe(`${LEVELS[0].waves.length} of ${LEVELS[0].waves.length} waves with a neutrophil sent`);
    s.phase = 'victory';
    expect(sealsEarned(s)).toEqual(['clear', 'pulseEvery', 'lean']);
  });
  it('buying a mast cell forfeits Lean Defence; a loss earns nothing, not even the clear', () => {
    const s = newGame(0); s.energy = 999; buyUnit(s, 'mast'); s.phase = 'victory';
    expect(sealsEarned(s)).toEqual(['clear']);
    s.phase = 'defeat'; expect(sealsEarned(s)).toEqual([]);
  });
  it('a replay earns a seal missed before; seals never duplicate', () => {
    const p = freshProgress();
    expect(grant(p, 'heart', ['clear'])).toEqual(['clear']);
    expect(grant(p, 'heart', ['clear', 'lean'])).toEqual(['lean']);
    expect(grant(p, 'heart', ['clear', 'lean'])).toEqual([]);
    expect(p.seals.heart).toEqual(['clear', 'lean']);
  });
  it('endless stages earn no organ seals', () => {
    const s = newGame(0, NO_PERKS, undefined, 3); s.phase = 'victory'; expect(sealsEarned(s)).toEqual([]);
  });
  it('Stewardship: one well-timed dose in the lymph node\'s first wave defeats at least three streptococci', () => {
    const LN = idx('lymphnode'), s = newGame(LN, withAbx); s.nodes = []; startWave(s); s.energy = 500;
    expect(STEWARDSHIP.wave).toBe(1);
    // the strep column comes up one vessel: dose it once several are in
    const strepVessel = (): M.Vessel['id'] | null => { const by = new Map<string, number>(); for (const p of s.pathogens) if (p.type === 'spyogenes') by.set(p.vessel, (by.get(p.vessel) ?? 0) + 1); const top = [...by].sort((a, b) => b[1] - a[1])[0]; return top && top[1] >= 4 ? top[0] : null; };
    let n = 0; while (!strepVessel() && n++ < 30 * 60) step(s, 1 / 30);
    expect(deployAntibiotic(s, strepVessel()!)).toBe(true);
    tick(s, CONFIG.antibiotic.standard.duration + 0.5);
    console.log('Stewardship test: bacteria defeated by the one dose', s.stats.stewardKills);
    expect(s.stats.stewardDoses).toBe(1); expect(s.stats.stewardKills).toBeGreaterThanOrEqual(3);
    expect(STEWARDSHIP.met(s)).toBe(true);
  });
});

describe('The Field Guide and permanent progress', () => {
  it('a kind is discovered once; a second distinct method gives the second discovery; each method counts once', () => {
    const p = freshProgress();
    expect(recordSeen(p, 'ecoli')).toBe(true); expect(recordSeen(p, 'ecoli')).toBe(false);
    expect(recordKill(p, 'ecoli', 'node')).toBe('new'); expect(recordKill(p, 'ecoli', 'node')).toBe(null);
    expect(secondDiscovery(p, 'ecoli')).toBe(false);
    expect(recordKill(p, 'ecoli', 'antibiotic')).toBe('second'); expect(secondDiscovery(p, 'ecoli')).toBe(true);
  });
  it('only methods that can defeat a kind are offered (no cells for HIV, no antibiotic for viruses)', () => {
    expect(methodsFor('hiv')).toEqual(['node']);
    expect(methodsFor('virus')).toEqual(['node', 'cell']); expect(methodsFor('listeria')).toEqual(['node', 'antibiotic']); expect(methodsFor('plasmodium')).toEqual(['node', 'cell']);
    expect(methodsFor('ecoli')).toEqual(['node', 'cell', 'pulse', 'antibiotic']);
    expect(recordKill(freshProgress(), 'virus', 'antibiotic')).toBe(null);
  });
  it('a neutrophil is offered just where one would go for it: any bacterium its cells can reach', () => {
    for (const t of Object.keys(CONFIG.pathogens) as PathogenType[]) {
      const s = combat(0), p = standing(s, t); let met = false;
      sendAt(s, 'neutrophil', p, () => { met = s.fx.engulfs.length > 0; return met; });
      expect(methodsFor(t).includes('pulse'), t).toBe(met); expect(p.type).toBe(t);
    }
  });
  it('a kind that can be defeated in one way only gives its second note for that one', () => {
    const p = freshProgress(); expect(recordKill(p, 'hiv', 'node')).toBe('second'); expect(secondDiscovery(p, 'hiv')).toBe(true); expect(discoveriesFor('hiv')).toBe(1); expect(discoveriesFor('virus')).toBe(2);
  });
  it('an entry says truly where its kind comes', () => {
    const where = (t: PathogenType) => guideEntry(t).traits[1];
    expect(where('chlamydia')).toBe('Comes in: eye.'); expect(where('listeria')).toBe('Comes only in outbreaks: a duel\'s, or one a friend sends.');
    expect(where('superbug')).toBe('Comes in endless runs, and in outbreaks.'); expect(where('infected')).toBe('One of your own white cells, once a hijacker has got into it.');
  });
  it('and every lasting harm it does to lymph nodes, whatever else its trick is', () => {
    const says = (t: PathogenType) => guideEntry(t).traits.join(' ');
    for (const t of Object.keys(CONFIG.pathogens) as PathogenType[]) {
      if (CONFIG.pathogens[t].toxin) expect(says(t), t).toMatch(/toxin wears down the lymph nodes/);
      if (isVirus(t)) expect(says(t), t).toMatch(/Drains a little health from the lymph nodes/);
      if (scrapesNodes(t)) expect(says(t), t).toMatch(/Scrapes a little health off the lymph nodes/);
    }
  });
  it('what is said of cells against a boss is what they do to it', () => {
    for (const t of BOSSES) {
      const says = cellsAgainst(t), took = (u: 'neutrophil' | 'lymphocyte') => { const s = combat(0), p = standing(s, t); sendAt(s, u, p, () => p.hp < p.maxHp); return 1 - p.hp / p.maxHp; };
      for (const u of ['neutrophil', 'lymphocyte'] as const) { const m = says.match(new RegExp(`A ${u} takes (an eighth|a quarter)`)); expect(took(u), `${t}: ${u}`).toBeCloseTo(m ? (m[1] === 'a quarter' ? 0.25 : 0.125) : 0, 1); }
      expect(/basophil/.test(says), t).toBe(!CONFIG.pathogens[t].ignoresCells);
    }
  });
  it('its advice names the cell made for it', () => {
    expect(guideEntry('hijacker').note).toMatch(/lymphocyte/); expect(guideEntry('virus').second).toMatch(/lymphocyte/);
    expect(guideEntry('saureus').note).toMatch(/first 2 hits/); expect(guideEntry('granuloma').note).toMatch(/neutrophil/);
  });
  it('every kind has an entry: name, look, traits and notes', () => {
    for (const t of Object.keys(CONFIG.pathogens) as PathogenType[]) {
      const e = guideEntry(t); expect(e.name && e.looks && e.note && e.second, t).toBeTruthy(); expect(e.traits.length).toBeGreaterThan(1);
    }
  });
  it('stored apart from the career: a new career keeps it; an old career gets the first-clear seals it has earned', () => {
    const kv = memory(); const c = freshCareer(); c.cleared[0] = c.cleared[1] = true; saveCareer(kv, c);
    const p = loadProgress(kv, loadCareer(kv));
    expect(p.seals).toEqual({ heart: ['clear'], lungs: ['clear'] });
    recordSeen(p, 'virus'); saveProgress(kv, p);
    saveCareer(kv, freshCareer()); // a new career
    const again = loadProgress(kv, loadCareer(kv));
    expect(again.seen).toEqual(['virus']); expect(again.seals.heart).toEqual(['clear']);
    expect(kv.data[PROGRESS_KEY]).toBeTruthy();
  });
  it('the backup carries both, and an older career-only code still restores', () => {
    const c = freshCareer(); c.gold = 42; const p = freshProgress(); grant(p, 'heart', ['clear', 'lean']); p.stewardship = true; p.abxProfile = 'burst';
    const back = importBackup(exportBackup(c, p))!;
    expect(back.career.gold).toBe(42); expect(back.progress!.seals.heart).toEqual(['clear', 'lean']); expect(back.progress!.abxProfile).toBe('burst');
    expect(importBackup('nonsense')).toBeNull();
  });
});

describe('Play-test: a mixed late-game wave', () => {
  it('the matching drug for a bacterial lane, and the white cell sent up it', () => {
    const LN = idx('lymphnode'), s = newGame(LN, withAbx); s.wave = 4; s.energy = 600;
    startWave(s);
    tick(s, 6);
    const lanes = new Map<string, number>(); for (const p of s.pathogens) if (CONFIG.pathogens[p.type].taxon) lanes.set(p.vessel, (lanes.get(p.vessel) ?? 0) + 1);
    const bact = [...lanes].sort((a, b) => b[1] - a[1])[0][0] as M.Vessel['id'];
    expect(sendUnit(s, 'white', bact)).toBe(true);
    const pos = s.pathogens.filter((p) => p.vessel === bact && CONFIG.pathogens[p.type].taxon?.gram === '+').length, neg = s.pathogens.filter((p) => p.vessel === bact && CONFIG.pathogens[p.type].taxon?.gram === '-').length;
    expect(deployAntibiotic(s, bact, 'standard', pos >= neg ? 'vanco' : 'genta')).toBe(true);
    tick(s, 1); expect(s.abx?.route).toBe(bact);
    finishWave(s);
    console.log('…the wave ended:', s.phase, 'health', s.heartHp, 'kills by method', JSON.stringify(s.stats.kills));
    expect(['prep', 'victory', 'defeat']).toContain(s.phase);
    expect(s.stats.kills.antibiotic ?? 0).toBeGreaterThan(0);
  });
});

describe('Node levels, bought with energy', () => {
  it('an IgM goes to level 2 for 55 energy and level 3 for 125 more (35 and 85 until 2026-12-26), between waves only, and no further', async () => {
    const { levelUpNode, levelUpCheck, nodeLevel, nodeRange, nodeAt: at, placeNode: place, startWave: start } = await import('../src/sim');
    const s = newGame(0); s.energy = 500; const site = M.SITES.find((x) => !at(s, x.id))!;
    expect(place(s, site.id, 'igm')).toBe(true);
    const n = at(s, site.id)!; expect(nodeLevel(n)).toBe(1);
    const left = s.energy; s.energy = 30;
    expect(levelUpCheck(s, site.id).ok).toBe(false); // too little energy
    s.energy = left;
    expect(levelUpNode(s, site.id)).toBe(CONFIG.nodeLevels.energy.igm[1]); expect(nodeLevel(n)).toBe(2); expect(s.energy).toBe(left - CONFIG.nodeLevels.energy.igm[1]);
    const r2 = nodeRange(s, n);
    expect(levelUpNode(s, site.id)).toBe(CONFIG.nodeLevels.energy.igm[2]); expect(nodeLevel(n)).toBe(3);
    expect(nodeRange(s, n)).toBeCloseTo(r2 * CONFIG.nodeLevels.range[2], 5);
    expect(CONFIG.nodeLevels.energy.igm).toEqual([0, 55, 125]);
    expect(levelUpNode(s, site.id)).toBe(0); expect(n.levelPaid).toBe(180);
    // during a wave, no levelling
    const t = newGame(0); t.energy = 500; place(t, site.id, 'igm'); start(t);
    expect(levelUpCheck(t, site.id).ok).toBe(false);
  });
  it('a node placed this build can still be cancelled after levelling, for everything back', async () => {
    const { levelUpNode, nodeAt: at, placeNode: place, cancelNode } = await import('../src/sim');
    const s = newGame(0); s.energy = 500; const site = M.SITES.find((x) => !at(s, x.id))!; place(s, site.id, 'igm'); levelUpNode(s, site.id);
    expect(cancelNode(s, site.id)).toBe(CONFIG.nodes.igm.cost + CONFIG.nodeLevels.energy.igm[1]); expect(s.energy).toBe(500);
  });
  it('IgA levels deepen its slow, not its damage', async () => {
    const { levelUpNode, nodeAt: at, placeNode: place } = await import('../src/sim');
    const NL = CONFIG.nodeLevels, slowAt = (lv: number) => {
      const s = newGame(0); s.nodes = []; s.energy = 999;
      const site = M.SITES.find((x) => x.vessel === 'left')!; place(s, site.id, 'iga');
      for (let i = 1; i < lv; i++) levelUpNode(s, site.id);
      startWave(s); quiet(s); keepAlive(s);
      const p = mk(s, 'saureus', 'left', site.at - 40); p.hp = p.maxHp = 5000;
      for (let i = 0; i < 60 && p.slow === 1; i++) step(s, 1 / 30);
      return { slow: p.slow, time: p.slowT, hurt: 5000 - p.hp, lv: at(s, site.id)!.level };
    };
    const one = slowAt(1), three = slowAt(3);
    expect(three.slow).toBeCloseTo(one.slow * NL.igaSlow[2], 5);
    expect(three.time).toBeGreaterThan(one.time * 1.3);
    expect(three.hurt).toBeLessThanOrEqual(one.hurt * 1.01 + 0.5);
  });
  it('an IgA slows by less than half at first and never by more than two thirds: it buys time, it does not stop anything', async () => {
    const { igaHold } = await import('../src/config');
    expect(igaHold(1).to).toBeGreaterThan(0.5); expect(igaHold(3).to).toBeGreaterThanOrEqual(1 / 3);
    for (const f of [2, 3]) expect(igaHold(f).to, `form ${f} still slows harder`).toBeLessThan(igaHold(f - 1).to * 0.9);
  });
  it('kills no longer raise a node\'s level, and a bought level survives a reload', async () => {
    const { levelUpNode, nodeLevel, nodeAt: at, placeNode: place } = await import('../src/sim');
    const s = newGame(0); s.energy = 500; const site = M.SITES.find((x) => !at(s, x.id))!; place(s, site.id, 'igm');
    const n = at(s, site.id)!; n.kills = 99; expect(nodeLevel(n)).toBe(1);
    levelUpNode(s, site.id);
    const back = resumeGame(snapshot(s)); expect(nodeLevel(at(back, site.id)!)).toBe(2); expect(at(back, site.id)!.levelPaid).toBe(55);
  });
});


describe('The gameplay rework', () => {
  it('the vessels the pathogens take are shuffled per game (when the page asks), the same organ and counts; a reload keeps the shuffle', async () => {
    const { play, mixOf } = await import('../src/sim');
    play.vary = true;
    try {
      const a = newGame(1), b = newGame(1);
      const shuffled = [a, b].map((s) => { startWave(s); return s.spawns.map((x) => M.entryOf(x.vessel)).join(); });
      const plain = waveSpawns(1, 1).map((x) => M.entryOf(x.vessel)).join();
      expect(new Set([...shuffled, plain]).size).toBeGreaterThan(1);
      const m = mixOf(1, a.vary); expect(new Set(Object.values(m)).size).toBe(Object.keys(m).length); // a true shuffle
      expect(waveSpawns(1, 1, 0, 'normal', a.vary).length).toBe(waveSpawns(1, 1).length);
      const c = newGame(2); const back = resumeGame(snapshot(c)); expect(back.vary).toBe(c.vary);
    } finally { play.vary = false; }
    expect(newGame(1).vary).toBe(0);
  });
  it('skin: the cuts move every wave', () => {
    const SK = idx('skin'), s = newGame(SK); const first = JSON.stringify(s.wounds);
    expect(s.wounds.length).toBeGreaterThan(0);
    startWave(s); quiet(s); finishWave(s);
    expect(s.wave).toBe(2); expect(JSON.stringify(s.wounds)).not.toBe(first);
  });
  it('a boss is announced before it comes onto the map', () => {
    const s = newGame(0); s.wave = LEVELS[0].waves.length; startWave(s);
    const at = s.spawns.find((x) => CONFIG.pathogens[x.type].boss)!.at;
    tick(s, Math.max(0, at - CONFIG.bossWarning) + 0.2);
    expect(s.warnings.length).toBeGreaterThan(0); expect(s.asides?.some((n) => /Boss incoming/.test(n))).toBe(true);
  });
  it('every wave cleared pays gold, won or lost; a win adds its bonus', async () => {
    const { onOrganEnd, goldFor, flawlessGold } = await import('../src/career');
    const { waveGold } = await import('../src/sim');
    const s = newGame(1); startWave(s); quiet(s); finishWave(s); expect(s.goldEarned).toBe(waveGold(s));
    s.phase = 'defeat'; const c = freshCareer(); expect(onOrganEnd(c, s)).toBe(waveGold(s));
    const w = newGame(1); w.goldEarned = 50; w.phase = 'victory'; const d = freshCareer();
    expect(onOrganEnd(d, w)).toBe(50 + goldFor(1, w.heartHp, true) + flawlessGold(1)); // (won at full health)
  });
  it('the staph colony moves twice as fast as it did; M. tuberculosis takes 1 a wave once lodged', () => {
    expect(CONFIG.pathogens.colony.speed).toBe(30); expect(CONFIG.pathogens.mtb.lodges!.perWave).toBe(1);
  });
  it('every organ is tougher than the one before (and then set by its own toughness, for the curve)', () => {
    // the first pathogen of each organ's first wave, against what it would have on the heart
    const share = (level: number) => { const s = newGame(level); startWave(s); tick(s, 4); const p = s.pathogens.find((x) => !CONFIG.pathogens[x.type].boss)!; return p.maxHp / (CONFIG.pathogens[p.type].hp * (LEVELS[level].handicap.hp ?? 1) * CONFIG.difficulty.normal.hp * (LEVELS[level].earlyToughness ?? 1) * (LEVELS[level].toughness ?? 1) * CONFIG.waveLength.hp); };
    expect(share(0)).toBeCloseTo(1, 1);
    const eye = LEVELS.length - 1; expect(share(eye)).toBeCloseTo(1 + CONFIG.levelHpGrowth * eye, 1);
  });
  it('every pathogen that is not a boss has a trick of its own, told in a sentence', () => {
    const plain = (Object.keys(CONFIG.pathogens) as PathogenType[]).filter((t) => !CONFIG.pathogens[t].boss);
    for (const t of plain) expect(CONFIG.pathogens[t].ability, t).toMatch(/^[A-Z][^:]+: .+\.$/);
    expect(new Set(plain.map((t) => CONFIG.pathogens[t].ability)).size).toBe(plain.length);
  });
  it('the tricks work: E. coli divides, Salmonella bolts when hit, S. pneumoniae shrugs off IgM, viruses shrug off white cells', () => {
    const s = combat(1); const e = mk(s, 'ecoli', M.VESSEL_IDS[0], 10); e.hp = e.maxHp = 1e6; e.slow = 0.01; e.slowT = 99; e.divideT = CONFIG.pathogens.ecoli.divides!.after * 0.01; // (mk skips the spawn's own set-up; what is slowed splits as much later)
    tick(s, CONFIG.pathogens.ecoli.divides!.after + 0.3);
    expect(s.pathogens.filter((p) => p.type === 'ecoli').length).toBe(2);
    const sal = mk(s, 'salmonella', M.VESSEL_IDS[1], 10); hurt(s, sal, 1, true, 'node', 'igm'); expect(sal.sprintT).toBeGreaterThan(0);
    const pn = mk(s, 'spneumo', M.VESSEL_IDS[1], 10), h = pn.hp; hurt(s, pn, 10, true, 'node', 'igm'); expect(h - pn.hp).toBeCloseTo(10 * CONFIG.pathogens.spneumo.resists!.igm!, 5);
    const v = mk(s, 'virus', M.VESSEL_IDS[1], 10); v.hp = v.maxHp = 100; hurt(s, v, 10, false, 'cell'); expect(v.hp).toBe(95);
  });
});

describe('Mast cells', () => {
  it('cost energy during a wave, run out along the vessel, burst at the first pathogen and hurt only those close by', () => {
    const s = newGame(0); s.energy = 100;
    expect(sendUnitCheck(s, 'mast').ok).toBe(false); // none waiting, and between waves
    expect(buyUnit(s, 'mast')).toBe(true); expect(s.energy).toBe(100 - CONFIG.mastCell.energy); expect(s.stock.mast).toBe(1); // bought between waves
    expect(sendUnitCheck(s, 'mast').ok).toBe(false); // sent only during a wave
    expect(resumeGame(snapshot(s)).stock.mast).toBe(1); // kept in the save
    startWave(s); quiet(s); s.nodes = []; // nothing else hurts them
    const v = M.VESSEL_IDS[0], L = M.VESSELS[v].length;
    const near = mk(s, 'saureus', v, L * 0.3), close = mk(s, 'saureus', v, L * 0.3 - 30), far = mk(s, 'saureus', v, 10);
    for (const p of [near, close, far]) { p.hp = p.maxHp = 500; }
    const hp = near.hp;
    expect(sendUnit(s, 'mast', v)).toBe(true); expect(s.stock.mast).toBe(0); expect(s.masts.length).toBe(1);
    s.energy = 0; expect(sendUnit(s, 'mast', v)).toBe(false); // none left, and no energy to pay for one
    let t = 0; while (s.masts.length && t < 20) { step(s, 0.05); t += 0.05; }
    expect(s.masts.length).toBe(0); // it burst, and is gone
    expect(near.hp).toBeLessThanOrEqual(hp - CONFIG.mastCell.damage + 1);
    expect(close.hp).toBeLessThan(500);
    expect(far.hp).toBe(500);
    expect(s.rings.some((r) => r.kind === 'mast')).toBe(true);
  });
  it('with no pathogen on the vessel it bursts at the far end; buying needs the energy, and at most a few wait at once', () => {
    const s = newGame(0); startWave(s); quiet(s); s.energy = CONFIG.mastCell.energy - 1;
    expect(buyUnitCheck(s, 'mast').reason).toMatch(/energy/); expect(buyUnit(s, 'mast')).toBe(false);
    s.energy = 1000; for (let i = 0; i < CONFIG.mastCell.max; i++) expect(buyUnit(s, 'mast')).toBe(true); // bought mid-wave too
    expect(buyUnitCheck(s, 'mast').reason).toMatch(/At most/);
    sendUnit(s, 'mast', M.VESSEL_IDS[0]);
    let t = 0; while (s.masts.length && t < 30) { step(s, 0.05); t += 0.05; }
    expect(s.masts.length).toBe(0); expect(t).toBeLessThan(30);
  });
});

describe('Cells sent up the vessels', () => {
  const ready = (level = 0) => { const s = newGame(level); s.nodes = []; startWave(s); quiet(s); keepAlive(s); return s; };
  it('no white cell comes free (none come to the eye at all); they are bought with energy, a few waiting at most, kept in the save', () => {
    const s = newGame(0); expect(s.stock.white).toBe(0);
    startWave(s); expect(s.stock.white).toBe(0);
    const eye = newGame(idx('eye')); startWave(eye); expect(eye.stock.white).toBe(0);
    eye.energy = 999; expect(buyUnitCheck(eye, 'white').reason).toMatch(/No white cells come to the eye/); expect(buyUnit(eye, 'mast')).toBe(true);
    const b = newGame(0); b.energy = 1000;
    for (let i = 0; i < CONFIG.cells.white.max; i++) expect(buyUnit(b, 'white')).toBe(true);
    expect(b.energy).toBe(1000 - CONFIG.cells.white.max * CONFIG.cells.white.energy);
    expect(buyUnitCheck(b, 'white').reason).toMatch(/At most/);
    expect(sendUnitCheck(b, 'white').reason).toMatch(/during a wave/);
    expect(resumeGame(snapshot(b)).stock.white).toBe(CONFIG.cells.white.max);
    startWave(b); expect(b.stock.white).toBe(CONFIG.cells.white.max); // (a wave's start adds none)
  });
  it('prices: the shop\'s cheaper cells take 10% a level; the stomach\'s churning adds 15%', () => {
    expect(unitPrice(newGame(0, { ...NO_PERKS, cheapCells: 2 }), 'basophil')).toBe(Math.round(CONFIG.cells.basophil.energy * 0.8));
    expect(unitPrice(newGame(idx('stomach')), 'white')).toBe(Math.round(CONFIG.cells.white.energy * 1.15));
  });
  it('a white cell walks out from the organ, stops to fight what it touches, and leaves at the map\'s edge', () => {
    const s = ready(), v = M.VESSEL_IDS[0], L = M.VESSELS[v].length;
    const p = mk(s, 'saureus', v, L * 0.5); p.hp = p.maxHp = 400; p.slow = 1e-6; p.slowT = 1e9;
    expect(sendUnit(s, 'white', v)).toBe(true); expect(s.stock.white).toBe(0);
    const c = s.cells[0]; expect(c.kind).toBe('white'); expect(c.s).toBeGreaterThan(L * 0.9);
    tick(s, 6); expect(Math.abs(c.s - p.s)).toBeLessThanOrEqual(CONFIG.whiteCell.attackRange * M.pace(v) + 1); expect(p.hp).toBeLessThan(400);
    const at = c.s; tick(s, 1); expect(c.s).toBeCloseTo(at, 0); // it stands its ground while it fights
    s.pathogens = s.pathogens.filter((x) => x !== p); keepAlive(s);
    tick(s, 20); expect(s.cells.length).toBe(0); // walked off the edge
  });
  it('a neutrophil passes viruses by, engulfs the first bacterium it meets and dies; a boss loses a quarter of its health', () => {
    const s = ready(), v = M.VESSEL_IDS[0], L = M.VESSELS[v].length;
    const virus = mk(s, 'virus', v, L * 0.7), bug = mk(s, 'saureus', v, L * 0.4);
    for (const p of [virus, bug]) { p.hp = p.maxHp = 300; p.slow = 1e-6; p.slowT = 1e9; }
    s.energy = 100; buyUnit(s, 'neutrophil'); expect(sendUnit(s, 'neutrophil', v)).toBe(true);
    tick(s, 8);
    expect(virus.hp).toBe(300); expect(s.pathogens.includes(bug)).toBe(false); expect(s.cells.length).toBe(0);
    expect(s.kills).toContainEqual({ type: 'saureus', method: 'pulse' }); expect(s.stats.pulses).toBe(1);
    const b = ready(), boss = mk(b, 'colony', v, L * 0.5); boss.hp = boss.maxHp = 1000; boss.slow = 1e-6; boss.slowT = 1e9;
    b.energy = 100; buyUnit(b, 'neutrophil'); sendUnit(b, 'neutrophil', v); tick(b, 8);
    expect(boss.hp).toBeCloseTo(1000 * (1 - CONFIG.cells.neutrophil.bossShare), 0);
  });
  it('TB takes half harm from a neutrophil: half its full health, and it pulls free; a TB nodule loses half a boss share', () => {
    const v = M.VESSEL_IDS[0], L = M.VESSELS[v].length;
    const s = ready(), tb = mk(s, 'mtb', v, L * 0.5); tb.hp = tb.maxHp = 300; tb.slow = 1e-6; tb.slowT = 1e9;
    s.energy = 100; buyUnit(s, 'neutrophil'); sendUnit(s, 'neutrophil', v); tick(s, 8);
    expect(s.pathogens.includes(tb)).toBe(true); expect(tb.hp).toBeCloseTo(150, 0);
    expect(s.cells.length).toBe(0);
    // a second neutrophil finishes it
    s.energy = 100; buyUnit(s, 'neutrophil'); sendUnit(s, 'neutrophil', v); tick(s, 8);
    expect(s.pathogens.includes(tb)).toBe(false);
    const b = ready(), nod = mk(b, 'granuloma', v, L * 0.5); nod.hp = nod.maxHp = 1000; nod.slow = 1e-6; nod.slowT = 1e9;
    b.energy = 100; buyUnit(b, 'neutrophil'); sendUnit(b, 'neutrophil', v); tick(b, 8);
    expect(nod.hp).toBeCloseTo(1000 * (1 - CONFIG.cells.neutrophil.bossShare / 2), 0);
  });
  it('a basophil clings to the first pathogen it meets, which then takes twice the damage from everything', () => {
    const s = ready(), v = M.VESSEL_IDS[0], L = M.VESSELS[v].length;
    const boss = mk(s, 'colony', v, L * 0.5); boss.hp = boss.maxHp = 1000; boss.slow = 1e-6; boss.slowT = 1e9;
    s.energy = 100; buyUnit(s, 'basophil'); expect(sendUnit(s, 'basophil', v)).toBe(true);
    tick(s, 8); expect(boss.marked).toBe(true); expect(s.cells.length).toBe(0);
    const hp = boss.hp; hurt(s, boss, 10, true, 'node', 'igm'); expect(hp - boss.hp).toBeCloseTo(10 * CONFIG.cells.basophil.factor * (CONFIG.pathogens.colony.walled ? CONFIG.pathogens.colony.walled.factor : 1), 5);
  });
});

describe('Lymphocytes', () => {
  const ready = () => { const s = newGame(0); s.nodes = []; startWave(s); quiet(s); keepAlive(s); return s; };
  it('a lymphocyte passes bacteria by and kills two viruses, then dies', () => {
    const s = ready(), v = M.VESSEL_IDS[0], L = M.VESSELS[v].length;
    const bug = mk(s, 'saureus', v, L * 0.8), viruses = [0.6, 0.5, 0.4].map((f) => mk(s, 'virus', v, L * f));
    for (const p of [bug, ...viruses]) { p.hp = p.maxHp = 300; p.slow = 1e-6; p.slowT = 1e9; }
    s.energy = 500; expect(sendUnit(s, 'lymphocyte', v)).toBe(true); expect(s.energy).toBe(500 - unitPrice(s, 'lymphocyte'));
    tick(s, 10);
    expect(bug.hp).toBe(300); expect(viruses.filter((p) => s.pathogens.includes(p)).length).toBe(1); expect(s.cells.length).toBe(0);
    expect(resumeGame(snapshot(s)).lymphoLevel).toBe(2);
  });
  it('a boss virus loses a quarter of its health and counts as one', () => {
    const b = ready(), v = M.VESSEL_IDS[0], boss = mk(b, 'herpes', v, M.VESSELS[v].length * 0.5); boss.hp = boss.maxHp = 1000; boss.slow = 1e-6; boss.slowT = 1e9;
    b.energy = 100; buyUnit(b, 'lymphocyte'); sendUnit(b, 'lymphocyte', v); tick(b, 8);
    expect(boss.hp).toBeCloseTo(750, 0); expect(b.cells.length).toBe(0);
  });
});
