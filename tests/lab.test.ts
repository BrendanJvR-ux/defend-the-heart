// The Immune Research Laboratory's rules (Immune Evolution Update, phases 5 to 7): the catalogue and its departments,
// what each research does to a game, the organ's own aid in play, doctrines, resets, the standard kit, gold, and the
// save. The page is not tested here (it reads everything from src/lab.ts, which is).
import { describe, it, expect } from 'vitest';
import { CONFIG, LEVELS } from '../src/config';
import * as M from '../src/level';
import { newGame, resumeGame, startWave, step, nodeCost, levelUpPrice, nodeRange, income, aidOf, readAid, AID_MAX, stageNotBegun, stageLevel, unitConf, type State } from '../src/sim';
import {
  UPGRADES, LAB, LAB_IDS, LAB_PRICES, AFTER, NEEDS, DEPT_OF, DEPTS, DEPT_OPENS, deptOpen, organsEverCleared, freshCareer, perksOf, buy, buyCheck, NO_PERKS,
  doctrineCheck, buyDoctrine, wearDoctrine, resetDept, resetValue, RESET_REFUND, STANDARD_KIT, standardPerks, researchGold, onOrganEnd, goldFor, flawlessGold,
  snapshot, runDoctrine, saveCareer, loadCareer, exportCareer, importCareer, type Career, type UpgradeId, type KV,
} from '../src/career';
import { DOCTRINES, DOCTRINE_IDS, DOCTRINE_NUMBERS, applyDoctrine, isDoctrine } from '../src/doctrine';
import {
  TREE, RESEARCH_DEPTS, deptIds, linksOf, linkLit, effectAt, effectMax, standing, deptProgress, labProgress, titleOf, TITLES, bonusLines, kitLines,
  breakthrough, whenLine, AT_START, newDepts, deptsOpenedBy, resetLine, CONFIRM_FROM, DEPT_INFO,
} from '../src/lab';
import { activationOf } from '../src/synergy';
import { RULES } from '../src/replay';
import { dailyFor, dailyPerks } from '../src/daily';
import { customPerks } from '../src/social';
import { newRun, runPerks as rogueRunPerks } from '../src/rogue';
import { quiet, mk, finishWave } from './players';
import { opened } from './labHelp';

const store = (): KV => { const d: Record<string, string> = {}; return { get: (k) => d[k] ?? null, set: (k, v) => { d[k] = v; } }; };
const rich = (organs = 4) => { const c = opened(freshCareer(), organs); c.gold = 1e7; return c; };
const withRanks = (b: Career['bought'], organs = 4) => { const c = opened(freshCareer(), organs); c.bought = b; return c; };
/** A game on the heart, its first wave started and emptied but for one far-off pathogen that cannot be killed, so the
 *  wave stays open: only what the test puts in play happens. */
const game = (perks = NO_PERKS, level = 0) => { const s = newGame(level, perks); startWave(s); quiet(s); const far = mk(s, 'virus', M.VESSEL_IDS[1], 0); far.hp = far.maxHp = 1e9; return s; };
/** How far along its vessel a node's site is. */
const near = (n: { site: string; vessel: keyof typeof M.VESSELS }) => M.nearestOnVessel(M.VESSELS[n.vessel], M.siteById(n.site)).s;
/** One pathogen at the very end of a vessel: it breaches at the next step. */
const breach = (s: State, type: Parameters<typeof mk>[1] = 'saureus') => { const v = M.VESSEL_IDS[0]; mk(s, type, v, M.VESSELS[v].length + 1); step(s, 1 / 60); };
const HARM = CONFIG.pathogens.saureus.heartDamage;

describe('The laboratory: one catalogue, in departments', () => {
  it('nothing the shop sold has changed: its names, its prices and the rules stamp', () => {
    // (the prices as they were before the laboratory, from the release before it)
    const was: Partial<Record<UpgradeId, number[]>> = {
      'dmg-igm': [20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 1500, 2250, 3000, 4500, 6000], cells: [100, 300], extraNode: [150], cheapFirst: [150], antibiotic: [450],
      startEnergy: [100, 450, 1200, 2400, 4500], headStart: [600, 3000], whiteLevel: [150, 680, 1500, 3000, 5250], veteran: [6000], neutroEats: [2700], mastBurst: [600, 2400],
      abxDoses: [3750], broadSpectrum: [2250], igmSplash: [6750], igeLong: [750], tolerance: [750, 2250], inflammation: [1050, 3000],
    };
    for (const [id, prices] of Object.entries(was) as [UpgradeId, number[]][]) expect(UPGRADES[id].prices, id).toEqual(prices);
    for (const n of ['igg', 'iga', 'ige', 'ifn', 'cmp', 'igd']) expect(UPGRADES[`dmg-${n}` as UpgradeId].prices).toEqual(was['dmg-igm']);
    expect(RULES).toBe('beg31k'); // (the research's numbers live outside CONFIG, so old replays still check)
  });
  it('the new research has final prices, set from the ladders, and every one is a whole positive number that rises', () => {
    expect(UPGRADES.affinity.prices).toEqual(LAB_PRICES.common); expect(UPGRADES.recognition.prices).toEqual(LAB_PRICES.specialised); expect(UPGRADES.homeostasis.prices).toEqual(LAB_PRICES.advanced);
    expect(LAB_IDS).toHaveLength(17);
    for (const id of LAB_IDS) { const P = UPGRADES[id].prices; expect(P.every((x, i) => Number.isInteger(x) && x > 0 && (i === 0 || x > P[i - 1])), id).toBe(true); }
    const total = LAB_IDS.reduce((a, id) => a + UPGRADES[id].prices.reduce((x, y) => x + y, 0), 0);
    expect(total).toBe(14560);
  });
  it('every research belongs to one department and sits once in that department\'s tree', () => {
    const ids = Object.keys(UPGRADES) as UpgradeId[], seen = new Set<UpgradeId>();
    for (const d of RESEARCH_DEPTS) {
      const T = TREE[d], cells = new Set<string>();
      for (const id of deptIds(d)) {
        expect(DEPT_OF[id], id).toBe(d); expect(seen.has(id), id).toBe(false); seen.add(id);
        const [col, row] = T.at[id]!; expect(col >= 1 && col <= T.cols && row >= 1 && row <= T.rows, id).toBe(true);
        expect(cells.has(`${col},${row}`), `${id} shares a place`).toBe(false); cells.add(`${col},${row}`);
      }
    }
    expect([...seen].sort()).toEqual([...ids].sort());
    expect(DEPTS).toHaveLength(7); for (const d of DEPTS) expect(DEPT_INFO[d].name.length).toBeGreaterThan(3);
  });
  it('a join is drawn only where one research really needs another, inside one department, and never in a circle', () => {
    for (const d of RESEARCH_DEPTS) for (const l of linksOf(d)) { expect(DEPT_OF[l.from]).toBe(d); expect(l.rank).toBeGreaterThanOrEqual(1); expect(l.rank).toBeLessThanOrEqual(UPGRADES[l.from].prices.length); }
    const joins = RESEARCH_DEPTS.flatMap((d) => linksOf(d));
    expect(joins).toHaveLength(Object.keys(AFTER).length + Object.keys(NEEDS).length);
    for (const start of Object.keys(UPGRADES) as UpgradeId[]) { let at: UpgradeId | undefined = start, n = 0; while (at && n++ < 20) at = AFTER[at]?.id ?? NEEDS[at]; expect(n, start).toBeLessThan(20); }
    // nothing the shop already sold gained a condition
    for (const id of Object.keys(AFTER) as UpgradeId[]) expect(LAB_IDS.includes(id), id).toBe(true);
  });
  it('every research says what it does at every rank, with its numbers, and when it begins', () => {
    for (const id of Object.keys(UPGRADES) as UpgradeId[]) {
      expect(effectAt(id, 0)).toBe('Not researched yet.');
      const texts = UPGRADES[id].prices.map((_, i) => effectAt(id, i + 1));
      for (const t of texts) expect(t.length, id).toBeGreaterThan(12);
      if (texts.length > 1 && id !== 'headStart') expect(new Set(texts).size, id).toBe(texts.length); // each rank reads differently
      expect(effectMax(id)).toBe(texts[texts.length - 1]);
      expect(whenLine(id)).toMatch(/next organ|at once/);
    }
    expect(effectAt('affinity', 3)).toBe('Every lymph node hits 6% harder.');
    expect(effectAt('synthesis', 5)).toBe('IgM, IgG, IgA, IgE and complement fire 7.5% faster.');
    expect(effectAt('dmg-igm', 15)).toBe('IgM fires 75% faster.');
    for (const id of AT_START) expect(whenLine(id)).toMatch(/next organ you start/);
  });
});

describe('The laboratory: departments open as the campaign goes on', () => {
  it('antibodies, metabolism and the collection from the start; cells after the heart; then two, three and four organs', () => {
    expect(DEPT_OPENS).toEqual({ antibody: 0, metabolic: 0, collection: 0, cellular: 1, organ: 2, doctrine: 3, advanced: 4 });
    const c = freshCareer();
    expect(DEPTS.filter((d) => deptOpen(c, d))).toEqual(['antibody', 'metabolic', 'collection']);
    c.cleared[0] = true; expect(deptOpen(c, 'cellular')).toBe(true); expect(deptOpen(c, 'organ')).toBe(false);
    c.cleared[1] = true; expect(deptOpen(c, 'organ')).toBe(true);
    c.cleared[2] = true; expect(deptOpen(c, 'doctrine')).toBe(true); expect(deptOpen(c, 'advanced')).toBe(false);
    c.cleared[3] = true; expect(DEPTS.every((d) => deptOpen(c, d))).toBe(true);
  });
  it('a run that ended does not close a department again, and a save that already owns something keeps its department', () => {
    const c = freshCareer(); c.best[0] = 9; c.best[1] = 4; // (cleared once, then the run ended and the organs locked again)
    expect(organsEverCleared(c)).toBe(2); expect(deptOpen(c, 'organ')).toBe(true);
    const old = freshCareer(); old.bought = { antibiotic: 1, inflammation: 1 }; old.gold = 1e6;
    expect(deptOpen(old, 'organ')).toBe(true); expect(deptOpen(old, 'advanced')).toBe(true); expect(deptOpen(old, 'cellular')).toBe(false);
    expect(buy(old, 'abxDoses').ok).toBe(true); expect(buy(old, 'inflammation').ok).toBe(true);
    const dc = freshCareer(); dc.doctrine = { owned: ['web'] }; expect(deptOpen(dc, 'doctrine')).toBe(true);
  });
  it('a closed department sells nothing and says what it is waiting for; the page is told what is new', () => {
    const c = freshCareer(); c.gold = 1e6;
    const chk = buyCheck(c, 'whiteLevel'); expect(chk.ok).toBe(false); expect(chk.reason).toBe('Opens when you have cleared the heart.');
    expect(buyCheck(c, 'tolerance').reason).toBe('Opens when you have cleared 2 organs.');
    expect(buy(c, 'whiteLevel').ok).toBe(false); expect(c.gold).toBe(1e6); expect(c.bought.whiteLevel).toBeUndefined();
    expect(standing(c, 'whiteLevel').state).toBe('locked');
    expect(newDepts(c)).toEqual([]); // (the three open from the start are never news)
    const two = opened(freshCareer(), 2); expect(newDepts(two)).toEqual(['cellular', 'organ']);
    two.lab = { v: 1, seen: ['cellular'] }; expect(newDepts(two)).toEqual(['organ']);
    const after = freshCareer(); after.cleared[0] = true; expect(deptsOpenedBy(freshCareer(), after)).toEqual(['cellular']);
  });
});

describe('The laboratory: buying is one checked transaction', () => {
  it('a rank is bought only when it can be: gold never goes below zero, no rank past the last, nothing twice', () => {
    const c = freshCareer(); c.gold = 49;
    expect(buy(c, 'affinity').ok).toBe(true); expect(c.gold).toBe(34); expect(c.bought.affinity).toBe(1);
    expect(buy(c, 'affinity').ok).toBe(false); expect(c.gold).toBe(34); expect(c.bought.affinity).toBe(1); // 35 needed
    c.gold = 1e6; for (let i = 0; i < 20; i++) buy(c, 'affinity');
    expect(c.bought.affinity).toBe(5); expect(buyCheck(c, 'affinity')).toMatchObject({ ok: false, reason: 'Already at the top level.' });
    const spent = 1e6 - c.gold; expect(spent).toBe(35 + 70 + 120 + 200);
    for (const bad of [NaN, -5, Infinity * 0]) { const k = freshCareer(); k.gold = bad as number; expect(buy(k, 'affinity').ok, String(bad)).toBe(false); expect(k.bought.affinity).toBeUndefined(); }
  });
  it('what grows from other research needs that research at its rank first', () => {
    const c = freshCareer(); c.gold = 1e6;
    expect(buyCheck(c, 'synthesis')).toMatchObject({ ok: false, reason: 'Needs Antibody affinity at rank 2 first.' });
    buy(c, 'affinity'); expect(buyCheck(c, 'synthesis').ok).toBe(false);
    buy(c, 'affinity'); expect(buyCheck(c, 'synthesis').ok).toBe(true);
    expect(standing(c, 'recognition').state).toBe('locked'); buy(c, 'synthesis'); buy(c, 'synthesis'); expect(standing(c, 'recognition').state).toBe('affordable');
    const o = rich(); expect(buyCheck(o, 'second').reason).toBe('Needs Tissue repair at rank 1 first.');
    expect(buyCheck(o, 'rally').reason).toBe('Needs Cardiovascular reserve at rank 1 first.');
    buy(o, 'reserve'); expect(buyCheck(o, 'rally').ok).toBe(true); buy(o, 'repair'); expect(buyCheck(o, 'second').ok).toBe(true);
  });
  it('the five standings: locked, available, affordable, purchased, at its maximum', () => {
    const c = freshCareer();
    expect(standing(c, 'affinity')).toMatchObject({ state: 'available', rank: 0, max: 5, price: 15, reason: 'Not enough gold.' });
    c.gold = 15; expect(standing(c, 'affinity')).toMatchObject({ state: 'affordable', reason: '' });
    buy(c, 'affinity'); expect(standing(c, 'affinity')).toMatchObject({ state: 'purchased', rank: 1, price: 35 });
    expect(linkLit(c, { from: 'affinity', rank: 2 })).toBe(false); expect(linkLit(c, { from: 'affinity', rank: 1 })).toBe(true);
    c.gold = 1e6; for (let i = 0; i < 5; i++) buy(c, 'affinity'); expect(standing(c, 'affinity')).toMatchObject({ state: 'max', rank: 5, price: 0 });
    expect(standing(c, 'synthesis').state).toBe('affordable'); expect(standing(freshCareer(), 'synthesis').state).toBe('locked');
  });
  it('progress is counted by department and over all research, and earns a title', () => {
    const c = freshCareer();
    expect(deptProgress(c, 'antibody')).toMatchObject({ have: 0, of: 7 * 15 + 2 + 5 + 5 + 5 + 5 + 3, open: true });
    expect(deptProgress(c, 'cellular')).toMatchObject({ have: 0, open: false, needs: 'Opens when you have cleared the heart.' });
    expect(deptProgress(c, 'doctrine')).toMatchObject({ have: 0, of: 10 }); expect(deptProgress(c, 'collection').of).toBe(16);
    const all = labProgress(c); expect(all).toMatchObject({ have: 0, of: 191, share: 0 }); expect(all.toGo).toBe(181530 + 14560);
    expect(titleOf(c)).toEqual({ title: 'Laboratory Assistant', next: { title: 'Research Student', ranks: 20 } });
    const full = rich(); for (const id of Object.keys(UPGRADES) as UpgradeId[]) for (let i = 0; i < 20; i++) buy(full, id);
    expect(labProgress(full)).toMatchObject({ have: 191, share: 1, toGo: 0 }); expect(titleOf(full)).toEqual({ title: TITLES[TITLES.length - 1].title });
    for (const d of RESEARCH_DEPTS) { const p = deptProgress(full, d); expect(p.have).toBe(p.of); }
  });
});

describe('The laboratory: what each research does to a game', () => {
  it('a career with no new research plays exactly the game it played before (no new field on its perks, no aid)', () => {
    const c = withRanks({ 'dmg-igm': 3, cells: 1, startEnergy: 2 });
    const p = perksOf(c);
    for (const k of ['nodeCost', 'reserve', 'mend', 'second', 'rally', 'doctrine', 'range', 'cooldown', 'actDecay', 'actGain'] as const) expect(p[k], k).toBeUndefined();
    const s = newGame(0, p); expect(s.aid).toBeUndefined(); expect('settled' in s).toBe(false);
    expect(aidOf(NO_PERKS)).toBeUndefined();
  });
  it('antibody affinity: every kind of node, 2% a rank; the memory response only on an organ cleared before', () => {
    const c = withRanks({ affinity: 5, memory: 3, 'dmg-ige': 2 }, 2);
    const fresh = perksOf(c, {}, true, { level: 5 }), known = perksOf(c, {}, true, { level: 1 }), unsaid = perksOf(c);
    expect(fresh.dmg).toEqual({ igm: 1.1, igg: 1.1, iga: 1.1, ige: 1.2, ifn: 1.1, cmp: 1.1, igd: 1.1 });
    expect(known.dmg.igm).toBeCloseTo(1.1 + 3 * LAB.memory); expect(known.dmg.ige).toBeCloseTo(1.2 + 3 * LAB.memory);
    expect(unsaid.dmg).toEqual(fresh.dmg); // (no organ named: no memory)
    const ended = withRanks({ memory: 1 }, 0); ended.best[3] = 7; expect(perksOf(ended, {}, true, { level: 3 }).dmg.igm).toBeCloseTo(1.04); // (an organ cleared before the run ended still counts)
  });
  it('rapid synthesis: the five kinds that fire, on top of IgM\'s own training; a node really fires sooner', () => {
    const p = perksOf(withRanks({ synthesis: 5, 'dmg-igm': 2 }));
    expect(p.rate).toEqual({ igm: 1.183, igg: 1.075, iga: 1.075, ige: 1.075, cmp: 1.075 }); // 1.1 × 1.075
    expect(p.rate!.ifn).toBeUndefined(); expect(p.rate!.igd).toBeUndefined();
    // (a node with something in its reach: the wait it sets itself after its first shot)
    const wait = (perks: typeof p) => { const s = game(perks), n = s.nodes.find((x) => x.type === 'igm')!; n.cd = 0; const t = mk(s, 'saureus', n.vessel, near(n)); t.hp = t.maxHp = 1e9; let k = 0; while (n.cd <= 0 && k++ < 600) step(s, 1 / 60); return n.cd; };
    const slow = wait(perksOf(freshCareer())), fast = wait(p);
    expect(slow).toBeCloseTo(CONFIG.nodes.igm.cooldown, 1); expect(fast).toBeCloseTo(slow / 1.183, 1); expect(fast).toBeLessThan(slow);
  });
  it('extended recognition reaches further; efficient germinal centres build cheaper (never for nothing); affinity maturation evolves cheaper', () => {
    const c = withRanks({ recognition: 5, germinal: 5, maturation: 3 }), s = newGame(0, perksOf(c)), base = newGame(0, NO_PERKS);
    const n = s.nodes[0], b = base.nodes[0];
    expect(nodeRange(s, n)).toBeCloseTo(nodeRange(base, b) * 1.1);
    expect(nodeCost(s, 'igm')).toBe(Math.round(CONFIG.nodes.igm.cost * 0.9)); expect(nodeCost(base, 'igm')).toBe(CONFIG.nodes.igm.cost);
    for (const t of Object.keys(CONFIG.nodes) as (keyof typeof CONFIG.nodes)[]) expect(nodeCost(s, t)).toBeGreaterThan(0);
    const tiny = newGame(0, { ...NO_PERKS, nodeCost: 0.0001 }); expect(nodeCost(tiny, 'igm')).toBe(1); // a discount never reaches nothing
    expect(levelUpPrice(n, s)).toBe(Math.round(CONFIG.nodeLevels.energy[1] * 0.91)); expect(levelUpPrice(b, base)).toBe(CONFIG.nodeLevels.energy[1]);
    const both = perksOf(c, { lymphnode: ['clear', 'a', 'b'] }); expect(both.levelCost).toBeCloseTo(0.9 * 0.91, 3); // with the lymph node's mastery
  });
  it('chemotaxis, the marrow reserve, efficient metabolism, homeostasis and cytokine signalling', () => {
    const c = withRanks({ chemotaxis: 3, marrow: 2, metabolism: 5, homeostasis: 3, cytokines: 3 }), p = perksOf(c);
    expect(p.cellSpeed).toBe(1.15); expect(perksOf(c, { skin: ['clear', 'a', 'b'] }).cellSpeed).toBeCloseTo(1.15 * 1.15, 2);
    expect(p.startStock).toEqual({ white: 2 }); expect(perksOf(c, { kidney: ['clear', 'a', 'b'] }).startStock).toEqual({ white: 3 });
    expect(newGame(0, p).stock.white).toBe(Math.min(2, unitConf('white').max));
    expect(p.income).toBe(1.1); const s = newGame(0, p), b = newGame(0, NO_PERKS); expect(income(s)).toBeCloseTo(income(b) * 1.1);
    expect(p.actDecay).toBe(1.3); expect(p.actGain).toBe(1.24);
    expect(activationOf(s).decay).toBeCloseTo(CONFIG.synergy.activation.decay * 1.3); expect(activationOf(s).gain).toBeCloseTo(1.24);
  });
  it('a patient\'s body is laid over research and a doctrine, never written in their place', () => {
    const N = DOCTRINE_NUMBERS, far = 1 + 5 * LAB.recognition;
    // a smoker: 5% less reach than the nodes would otherwise have
    const plain = freshCareer(); plain.patient = 'smoker'; expect(perksOf(plain).range).toBe(0.95); // (as before the laboratory)
    const c = withRanks({ recognition: 5 }); c.patient = 'smoker';
    expect(perksOf(c).range).toBeCloseTo(far * 0.95, 2); expect(perksOf(c).range).toBeGreaterThan(1);
    expect(perksOf(c, {}, false).range).toBeCloseTo(far, 3); // (endless and the daily have no patient)
    c.doctrine = { owned: ['web'], worn: 'web' };
    expect(perksOf(c).range).toBeCloseTo(far * (1 - N.web.reach) * 0.95, 2);
    const s = newGame(0, perksOf(c)), healthy = newGame(0, perksOf(withRanks({ recognition: 5 })));
    expect(nodeRange(s, s.nodes[0])).toBeLessThan(nodeRange(healthy, healthy.nodes[0])); expect(nodeRange(s, s.nodes[0])).toBeGreaterThan(nodeRange(healthy, healthy.nodes[0]) * 0.9);
    // a child: pathogens with a tenth less health and a tenth less income, on top of what a doctrine has made of them
    const k = withRanks({}); k.patient = 'child'; expect(perksOf(k).pathogenHp).toBe(0.9); expect(perksOf(k).income).toBe(0.9);
    k.doctrine = { owned: ['laststand', 'fortress', 'efficient'], worn: 'laststand' }; expect(perksOf(k).pathogenHp).toBeCloseTo((1 + N.laststand.hp) * 0.9, 2);
    k.doctrine.worn = 'fortress'; expect(perksOf(k).income).toBeCloseTo((1 - N.fortress.income) * 0.9, 2);
    k.doctrine.worn = 'efficient'; expect(perksOf(k).income).toBeCloseTo((1 + N.efficient.income) * 0.9, 2);
    // the same in a custom challenge (the standard kit reaches 4% further) and in a One Body run (the player's own research)
    expect(customPerks(standardPerks(), { level: 0, mode: 'normal', mod: 'none', patient: 'smoker', vary: 0 }).range).toBeCloseTo((1 + STANDARD_KIT.recognition! * LAB.recognition) * 0.95, 3);
    expect(customPerks(standardPerks(), { level: 0, mode: 'normal', mod: 'none', patient: 'adult', vary: 0 }).range).toBeCloseTo(1 + STANDARD_KIT.recognition! * LAB.recognition, 3);
    const own = perksOf(withRanks({ recognition: 5 }), {}, false, { level: 0 });
    expect(rogueRunPerks(own, newRun(7, 'smoker', 'normal', '2026-12-22')).range).toBeCloseTo(far * 0.95, 2);
    expect(rogueRunPerks(own, newRun(7, 'child', 'normal', '2026-12-22')).range).toBeCloseTo(far, 3);
    // (there the patient comes last, over the player's doctrine too: a child under the Last Stand, with a trained metabolism)
    const m = UPGRADES.metabolism.prices.length, stand = withRanks({ metabolism: m }); stand.doctrine = { owned: ['laststand'], worn: 'laststand' };
    const kid = rogueRunPerks(perksOf(stand, {}, false, { level: 0 }), newRun(7, 'child', 'normal', '2026-12-22'));
    expect(kid.pathogenHp).toBeCloseTo((1 + N.laststand.hp) * 0.9, 3); expect(kid.income).toBeCloseTo((1 + m * LAB.metabolism) * 0.9, 2);
  });
});

describe('The laboratory: the organ\'s own aid, in play', () => {
  it('the reserve absorbs the first health a breach would take; the rest lands; it does not come back', () => {
    const p = perksOf(withRanks({ reserve: 3 })); expect(p.reserve).toBe(3);
    const s = game(p), hp = s.heartHp; expect(s.aid).toEqual({ reserve: 3 });
    breach(s); expect(s.heartHp).toBe(hp); expect(s.aid?.reserve ?? 0).toBe(3 - Math.min(3, HARM)); expect(s.stats.absorbed).toBe(Math.min(3, HARM));
    expect(s.leaked).toBe(1); expect(s.stats.leaks).toBe(1); // the breach still happened
    breach(s); expect(s.heartHp).toBe(hp - (2 * HARM - 3)); expect(s.aid?.reserve).toBeUndefined();
    breach(s); expect(s.heartHp).toBe(hp - (3 * HARM - 3));
  });
  it('a second chance: the breach that would end the organ leaves it at 1 health, once', () => {
    const s = game(perksOf(withRanks({ reserve: 1, repair: 1, second: 1 })));
    s.aid = { second: 1 }; s.heartHp = 2;
    breach(s); expect(s.heartHp).toBe(1); expect(s.phase).toBe('combat'); expect(s.aid?.second).toBeUndefined(); expect(s.stats.saved).toBe(1);
    expect(s.notices.some((x) => x.startsWith('Second chance'))).toBe(true);
    breach(s); expect(s.heartHp).toBe(0); expect(s.phase).toBe('defeat');
  });
  it('a breach the organ survives anyway does not spend the second chance', () => {
    const s = game(NO_PERKS); s.aid = { second: 1 }; const hp = s.heartHp;
    breach(s); expect(s.heartHp).toBe(hp - HARM); expect(s.aid?.second).toBe(1);
  });
  it('the emergency response: energy once, the first time the organ is at a third of its health or less', () => {
    const s = game(perksOf(withRanks({ reserve: 1, rally: 1 }))); expect(s.aid).toEqual({ reserve: 1, rally: LAB.rally });
    const full = LEVELS[0].hp; s.aid = { rally: LAB.rally }; s.heartHp = Math.floor(full / 3) + HARM + 1;
    const e0 = s.energy; breach(s); step(s, 1 / 60); expect(s.energy).toBe(e0); // still above a third
    breach(s); step(s, 1 / 60); expect(s.heartHp * 3).toBeLessThanOrEqual(full); expect(s.energy).toBe(e0 + LAB.rally); expect(s.aid?.rally).toBeUndefined(); expect(s.stats.rallied).toBe(true);
    breach(s); step(s, 1 / 60); expect(s.energy).toBe(e0 + LAB.rally); // once
  });
  it('the emergency response is paid when the breach that takes the organ to a third is the one that ends the wave', () => {
    const p = perksOf(withRanks({ rally: 1 })), liver = LEVELS.findIndex((L) => L.id === 'liver');
    for (const level of [0, liver]) {
      const full = LEVELS[level].hp, id = LEVELS[level].id;
      // two games alike but for the research; the wave's last pathogen is the one that gets through
      const twin = (perks: typeof p) => { const s = newGame(level, perks); startWave(s); quiet(s); s.heartHp = Math.floor(full / 3) + HARM; return s; };
      const s = twin(p), plain = twin(NO_PERKS);
      for (const g of [s, plain]) { const v = M.VESSEL_IDS[0]; mk(g, 'saureus', v, M.VESSELS[v].length + 1); step(g, 1 / 60); expect(g.phase, id).toBe('prep'); }
      const lost = plain.stats.waveLoss[1]; expect(lost, id).toBeGreaterThan(0); expect((Math.floor(full / 3) + HARM - lost) * 3, id).toBeLessThanOrEqual(full); // it ended the wave at a third or less
      expect(s.aid?.rally, id).toBeUndefined(); expect(s.stats.rallied, id).toBe(true); expect(s.energy, id).toBe(plain.energy + LAB.rally);
      expect(plain.stats.rallied, id).toBeUndefined();
      // the liver grows back at a wave's end: by the next wave it is above a third again, and the response would never have come
      if (level === liver) expect(s.heartHp * 3).toBeGreaterThan(full);
    }
    // not after an organ's last wave: there is nothing left to spend it on
    const last = newGame(0, p); last.wave = LEVELS[0].waves.length; startWave(last); quiet(last); last.heartHp = Math.floor(LEVELS[0].hp / 3) + HARM;
    { const v = M.VESSEL_IDS[0]; mk(last, 'saureus', v, M.VESSELS[v].length + 1); step(last, 1 / 60); }
    expect(last.phase).toBe('victory'); expect(last.aid?.rally).toBe(LAB.rally);
  });
  it('tissue repair: 1 health back after a wave with nothing lost, never above full, only as often as bought', () => {
    const p = perksOf(withRanks({ reserve: 1, repair: 2 }));
    const s = newGame(0, p); expect(s.aid).toEqual({ reserve: 1, mend: 2 });
    const full = LEVELS[0].hp; s.heartHp = full - 3;
    const clean = () => { startWave(s); quiet(s); finishWave(s); };
    clean(); expect(s.heartHp).toBe(full - 2); expect(s.aid?.mend).toBe(1); expect(s.stats.mended).toBe(1);
    startWave(s); quiet(s); delete s.aid!.reserve; breach(s); finishWave(s); expect(s.heartHp).toBe(full - 2 - HARM); expect(s.aid?.mend).toBe(1); // a wave with a loss repairs nothing
    clean(); expect(s.heartHp).toBe(full - 1 - HARM); expect(s.aid?.mend).toBeUndefined();
    clean(); expect(s.heartHp).toBe(full - 1 - HARM); // none left
    const whole = newGame(0, p); startWave(whole); quiet(whole); finishWave(whole); expect(whole.heartHp).toBe(full); expect(whole.aid?.mend).toBe(2); // at full health nothing is spent
  });
  it('the aid is set when the organ starts and never refilled: not by buying mid-organ, not by a reload', () => {
    const c = withRanks({ reserve: 2 }); c.gold = 1e6;
    const s = game(perksOf(c)); breach(s); expect(s.aid?.reserve ?? 0).toBe(Math.max(0, 2 - HARM));
    buy(c, 'reserve'); s.perks = perksOf(c); step(s, 1 / 60); expect(s.aid?.reserve ?? 0).toBe(Math.max(0, 2 - HARM)); // bought mid-organ: from the next organ
    const prep = newGame(0, perksOf(c)); prep.aid = { reserve: 1 };
    expect(resumeGame(snapshot(prep), perksOf(c)).aid).toEqual({ reserve: 1 }); // what the save held, not a fresh supply
    buy(c, 'repair'); buy(c, 'second');
    expect(resumeGame(snapshot(prep), perksOf(c)).aid).toEqual({ reserve: 1 }); // nor what has been researched since
    const stuffed = snapshot(prep); stuffed.aid = { reserve: 9, mend: 9, second: 3, rally: 200 };
    expect(resumeGame(stuffed, perksOf(c)).aid).toEqual(AID_MAX); // a save cannot hold more than an organ could ever begin with
    const spent = newGame(0, perksOf(c)); delete spent.aid;
    expect(resumeGame(snapshot(spent), perksOf(c)).aid).toBeUndefined();
    expect(newGame(0, perksOf(c)).aid).toEqual({ reserve: 3, mend: 1, second: 1 }); // the next organ starts whole
  });
  it('research handed back in the middle of an organ leaves it the aid it began with, through a reload and a wave tried again', () => {
    const c = withRanks({ reserve: 3, repair: 2, second: 1, rally: 1 });
    const s = game(perksOf(c)), harm = CONFIG.pathogens.virus.heartDamage; breach(s, 'virus');
    const left = { ...s.aid }; expect(left).toEqual({ reserve: 3 - harm, mend: 2, second: 1, rally: LAB.rally }); expect(left.reserve).toBeGreaterThan(0);
    expect(resetDept(c, 'organ')).toBeGreaterThan(0); expect(aidOf(perksOf(c))).toBeUndefined();
    s.perks = perksOf(c); step(s, 1 / 60); expect(s.aid).toEqual(left); // the game on screen keeps it, as the page says
    // and so does the same game read back from its save: a reload, Retry wave and Continue all go this way
    expect(resumeGame(snapshot(s), perksOf(c)).aid).toEqual(left);
    const kv = store(); c.run = snapshot(s); saveCareer(kv, c); const back = loadCareer(kv);
    expect(resumeGame(back.run!, perksOf(back)).aid).toEqual(left);
    expect(newGame(0, perksOf(c)).aid).toBeUndefined(); // the next organ starts without it
  });
  it('the most aid a save may hold is the most the laboratory can ever give', () => {
    const all = rich(); for (const id of Object.keys(UPGRADES) as UpgradeId[]) all.bought[id] = UPGRADES[id].prices.length;
    all.doctrine = { owned: [...DOCTRINE_IDS] };
    const top: Record<string, number> = {};
    for (const d of [null, ...DOCTRINE_IDS]) for (const [k, n] of Object.entries(aidOf(perksOf(all, {}, true, { level: 0, doctrine: d })) ?? {})) top[k] = Math.max(top[k] ?? 0, n as number);
    expect(top).toEqual(AID_MAX);
  });
  it('a saved aid is read with care', () => {
    expect(readAid({ reserve: 2, mend: 1, second: 1, rally: 30 })).toEqual({ reserve: 2, mend: 1, second: 1, rally: 30 });
    expect(readAid({ reserve: -1, mend: 2.5, second: 99, rally: 1e9 })).toEqual({ second: AID_MAX.second, rally: AID_MAX.rally });
    for (const bad of [null, 'x', 7, [], { reserve: 'many' }]) expect(readAid(bad)).toBeUndefined();
  });
});

describe('The laboratory: doctrines', () => {
  it('there are ten, each with a real gain and a real cost, both stated with the numbers they run on', () => {
    expect(DOCTRINE_IDS).toHaveLength(10);
    const base = () => perksOf(withRanks({ reserve: 1, repair: 1 }));
    for (const id of DOCTRINE_IDS) {
      const D = DOCTRINES[id]; expect(D.price, id).toBeGreaterThanOrEqual(250); expect(D.price).toBeLessThanOrEqual(1000);
      expect(D.gain.length).toBeGreaterThan(15); expect(D.cost.length).toBeGreaterThan(15); expect(D.motto.length).toBeGreaterThan(5);
      const p = applyDoctrine(base(), id); expect(p.doctrine).toBe(id); expect(JSON.stringify(p)).not.toBe(JSON.stringify({ ...base(), doctrine: id }));
    }
    expect(isDoctrine('glass')).toBe(true); expect(isDoctrine('toString')).toBe(false); expect(isDoctrine(3)).toBe(false);
    expect(applyDoctrine(base(), null)).toEqual(base()); expect(applyDoctrine({ ...base(), doctrine: 'web' }, undefined).doctrine).toBeUndefined();
  });
  it('each one does what it says', () => {
    const N = DOCTRINE_NUMBERS, b = () => perksOf(withRanks({ reserve: 2, repair: 1, 'dmg-igm': 2, cells: 1 }));
    const of = (id: Parameters<typeof applyDoctrine>[1]) => applyDoctrine(b(), id), p0 = b();
    expect(of('citadel').rate!.igm).toBeCloseTo(p0.rate!.igm! * (1 + N.citadel.igmRate), 3); expect(of('citadel').whiteBoost).toBeCloseTo(1 - N.citadel.cells, 3);
    expect(of('web').slowTime).toBeCloseTo(1 + N.web.slow, 3); expect(of('web').range).toBeCloseTo(1 - N.web.reach, 3);
    expect(of('executioner').iggAimed).toBeCloseTo(1 + N.executioner.aimed, 3); expect(of('executioner').rate!.igm).toBeCloseTo(p0.rate!.igm! * (1 - N.executioner.igmRate), 3);
    expect(of('calamity').dmg.ige).toBeCloseTo(1.2, 3); expect(of('calamity').stormLater).toBe(-8);
    expect(of('army').cheapCells).toBe(3); expect(of('army').cellSpeed).toBeCloseTo(1.15, 3); expect(of('army').nodeCost).toBeCloseTo(1.08, 3);
    expect(of('fortress').reserve).toBe(4); expect(of('fortress').income).toBeCloseTo(0.9, 3);
    const g = of('glass'); expect(Object.values(g.dmg).every((x) => Math.abs(x - (1 + N.glass.dmg)) < 1e-9)).toBe(true); expect(g.noFreeWhite).toBe(true); expect(g.reserve).toBeUndefined(); expect(g.mend).toBeUndefined();
    expect(of('rapid').cooldown).toBeCloseTo(1 / (1 + N.rapid.rate), 3); expect(of('rapid').levelCost).toBeCloseTo(1 + N.rapid.levelCost, 3);
    expect(of('efficient').income).toBeCloseTo(1.08, 3); expect(of('efficient').startEnergy).toBe((p0.startEnergy ?? 0) + 20); expect(of('efficient').dmg.igm).toBeCloseTo(1 - N.efficient.dmg, 3);
    expect(of('laststand').second).toBe(1); expect(of('laststand').pathogenHp).toBeCloseTo(1 + N.laststand.hp, 3);
    // in a game: the storm really comes sooner under Controlled Calamity; Fortress Body's organ really starts with more reserve
    const A = CONFIG.synergy.activation; expect(activationOf(newGame(0, of('calamity'))).storm).toBe(A.storm - 8); expect(activationOf(newGame(0, of('calamity'))).warn).toBe(A.warn - 8);
    expect(newGame(0, of('fortress')).aid).toEqual({ reserve: 4, mend: 1 }); expect(newGame(0, of('glass')).aid).toBeUndefined();
    // and it says so in the research's own measure: health absorbed, not breaches
    expect(DOCTRINES.fortress.gain).toBe(`Every organ absorbs ${N.fortress.reserve} more of the health that breaches would take.`);
    expect(UPGRADES.reserve.blurb).toMatch(/health/);
  });
  it('learnt once with gold when the department is open; worn one at a time; changing is free', () => {
    const c = freshCareer(); c.gold = 5000;
    expect(doctrineCheck(c, 'citadel')).toMatchObject({ ok: false, reason: 'Opens when you have cleared 3 organs.', price: 250 });
    opened(c, 3);
    expect(buyDoctrine(c, 'citadel').ok).toBe(true); expect(c.gold).toBe(4750); expect(c.doctrine).toEqual({ owned: ['citadel'] });
    expect(buyDoctrine(c, 'citadel')).toEqual({ ok: false, reason: 'Already learnt.' }); expect(c.gold).toBe(4750);
    expect(wearDoctrine(c, 'web')).toBe(false); expect(wearDoctrine(c, 'citadel')).toBe(true); expect(c.doctrine!.worn).toBe('citadel');
    buyDoctrine(c, 'web'); expect(wearDoctrine(c, 'web')).toBe(true); expect(c.doctrine).toEqual({ owned: ['citadel', 'web'], worn: 'web' }); expect(c.gold).toBe(4500);
    expect(wearDoctrine(c, null)).toBe(true); expect(c.doctrine!.worn).toBeUndefined();
    const poor = opened(freshCareer(), 3); poor.gold = 249; expect(buyDoctrine(poor, 'citadel')).toEqual({ ok: false, reason: 'Not enough gold.' }); expect(poor.gold).toBe(249);
    expect(buyDoctrine(c, 'nonsense' as never).ok).toBe(false);
  });
  it('a game is fought under the doctrine worn when its organ began, whatever is worn later', () => {
    const c = opened(freshCareer(), 3); c.gold = 5000; buyDoctrine(c, 'web'); buyDoctrine(c, 'rapid'); wearDoctrine(c, 'web');
    const s = newGame(0, perksOf(c, {}, true, { level: 0 })); expect(s.perks.doctrine).toBe('web'); expect(s.perks.range).toBeCloseTo(1 - DOCTRINE_NUMBERS.web.reach, 3);
    const run = snapshot(s); expect(run.doctrine).toBe('web');
    wearDoctrine(c, 'rapid');
    const back = resumeGame(run, perksOf(c, {}, true, { level: run.level, doctrine: run.doctrine ?? null }));
    expect(back.perks.doctrine).toBe('web'); expect(back.perks.cooldown).toBeUndefined();
    expect(newGame(1, perksOf(c, {}, true, { level: 1 })).perks.doctrine).toBe('rapid'); // the next organ started
    expect(perksOf(c, {}, true, { doctrine: null }).doctrine).toBeUndefined();
    expect(perksOf(c, {}, true, { doctrine: 'glass' }).doctrine).toBeUndefined(); // not learnt: not applied
    const plain = snapshot(newGame(0, NO_PERKS)); expect(plain.doctrine).toBeUndefined();
  });
  it('an endless stage carried on from its save starts as its Stage button starts it: energy, cells, aid and doctrine', () => {
    const c = withRanks({ reserve: 2, repair: 1, second: 1, rally: 1, startEnergy: 2, cells: 2, headStart: 1 }); c.gold = 1e6;
    expect(buyDoctrine(c, 'fortress').ok).toBe(true); wearDoctrine(c, 'fortress');
    const perksFor = (who: Career, k: number, doctrine?: ReturnType<typeof runDoctrine>) => perksOf(who, {}, false, { level: stageLevel(k), doctrine });
    // stage 1 is won: the career's save is the next stage's marker
    const one = newGame(stageLevel(1), perksFor(c, 1), undefined, 1); one.phase = 'victory'; onOrganEnd(c, one, '2026-12-22');
    const mark = c.run!; expect(mark.stage).toBe(2); expect(stageNotBegun(mark)).toBe(true); expect(runDoctrine(mark)).toBeUndefined();
    // read back from storage and carried on, it is the game the button gives
    const kv = store(); saveCareer(kv, c); const back = loadCareer(kv); expect(stageNotBegun(back.run!)).toBe(true);
    const viaSave = resumeGame(back.run!, perksFor(back, 2, runDoctrine(back.run!))), viaButton = newGame(stageLevel(2), perksFor(c, 2), undefined, 2);
    for (const key of ['level', 'stage', 'wave', 'phase', 'energy', 'heartHp', 'stock', 'aid', 'endless'] as const) expect(viaSave[key], key).toEqual(viaButton[key]);
    expect(viaSave.nodes.map((n) => [n.site, n.type, n.level])).toEqual(viaButton.nodes.map((n) => [n.site, n.type, n.level]));
    expect(viaSave.perks).toEqual(viaButton.perks); expect(viaSave.perks.doctrine).toBe('fortress');
    expect(viaSave.aid).toEqual({ reserve: 2 + DOCTRINE_NUMBERS.fortress.reserve, mend: 1, second: 1, rally: LAB.rally });
    expect(viaSave.energy).toBeGreaterThan(mark.energy); expect(Object.values(viaSave.stock).some((n) => n > 0)).toBe(true);
    expect(viaSave.adapt).toEqual(mark.adapt ?? {}); // what the infection learnt in the stage before goes with it
    // the doctrine is the one worn when the stage begins; once the stage has been on screen its save is whole and holds its own
    const snap = snapshot(viaSave); expect(stageNotBegun(snap)).toBe(false); expect(runDoctrine(snap)).toBe('fortress');
    wearDoctrine(c, null);
    expect(resumeGame(mark, perksFor(c, 2, runDoctrine(mark))).perks.doctrine).toBeUndefined(); expect(resumeGame(mark, perksFor(c, 2, runDoctrine(mark))).aid).toEqual({ reserve: 2, mend: 1, second: 1, rally: LAB.rally });
    const on = resumeGame(snap, perksFor(c, 2, runDoctrine(snap))); expect(on.perks.doctrine).toBe('fortress'); expect(on.aid).toEqual(viaSave.aid); expect(on.energy).toBe(viaSave.energy);
    // an ordinary organ's save, and an endless stage under way, are never taken for a stage not begun
    expect(stageNotBegun(snapshot(newGame(0, NO_PERKS)))).toBe(false); expect(runDoctrine(snapshot(newGame(0, NO_PERKS)))).toBeNull();
    const bare = snapshot(newGame(stageLevel(2), NO_PERKS, undefined, 2)); bare.nodes = []; expect(stageNotBegun(bare)).toBe(false);
  });
});

describe('The laboratory: handing research back', () => {
  it('a reset returns three quarters of today\'s prices for the ranks held, and takes exactly those ranks', () => {
    const c = rich(); c.gold = 10000;
    for (const id of ['affinity', 'affinity', 'affinity', 'germinal', 'dmg-igm', 'dmg-igm'] as UpgradeId[]) buy(c, id);
    buy(c, 'metabolism');
    const paid = 15 + 35 + 70 + 15 + 20 + 30; expect(c.gold).toBe(10000 - paid - 15);
    expect(RESET_REFUND).toBe(0.75); expect(resetValue(c, 'antibody')).toEqual({ gold: Math.floor(paid * 0.75), ranks: 6 });
    expect(resetLine(c, 'antibody')).toBe(`Hand back 6 ranks for ${Math.floor(paid * 0.75)} gold: three quarters of what they cost today.`);
    const back = resetDept(c, 'antibody'); expect(back).toBe(Math.floor(paid * 0.75));
    expect(c.gold).toBe(10000 - paid - 15 + back); expect(c.bought).toEqual({ metabolism: 1 }); expect(c.lab).toEqual({ v: 1, resets: 1 });
    expect(resetDept(c, 'antibody')).toBe(0); expect(c.lab!.resets).toBe(1); expect(resetLine(c, 'antibody')).toBe('Nothing here to hand back yet.');
  });
  it('buying and resetting can never make gold: every round trip loses a quarter', () => {
    const c = rich(); c.gold = 3000; const start = c.gold;
    for (let k = 0; k < 6; k++) { for (const id of deptIds('organ')) for (let i = 0; i < 5; i++) buy(c, id); resetDept(c, 'organ'); expect(c.gold).toBeLessThanOrEqual(start); }
    expect(c.gold).toBeLessThan(start); expect(c.gold).toBeGreaterThanOrEqual(0);
  });
  it('doctrines and cosmetics are not touched by a reset', () => {
    const c = rich(); buyDoctrine(c, 'web'); wearDoctrine(c, 'web'); c.cosmetics = { owned: ['auraTeal' as never] }; buy(c, 'reserve');
    for (const d of RESEARCH_DEPTS) resetDept(c, d);
    expect(c.doctrine).toEqual({ owned: ['web'], worn: 'web' }); expect(c.cosmetics.owned).toHaveLength(1); expect(c.bought).toEqual({});
  });
  it('a department open only because the save owned something in it stays open once that is handed back', () => {
    // a save from before the laboratory: antibiotics bought, one organ cleared (the department opens at two)
    const c = opened(freshCareer(), 1); c.bought = { antibiotic: 1, abxDoses: 1 };
    expect(organsEverCleared(c)).toBeLessThan(DEPT_OPENS.organ); expect(deptOpen(c, 'organ')).toBe(true);
    const got = resetDept(c, 'organ'); expect(got).toBeGreaterThan(0); expect(c.bought.antibiotic).toBeUndefined();
    expect(deptOpen(c, 'organ')).toBe(true); expect(c.lab?.kept).toEqual(['organ']);
    expect(buyCheck(c, 'antibiotic').ok).toBe(true); expect(buy(c, 'antibiotic').ok).toBe(true); // what was returned can be researched again
    expect(resetDept(c, 'organ')).toBeGreaterThan(0); expect(c.lab?.kept).toEqual(['organ']); // (noted once)
    // it is saved, and nothing else opened with it
    const kv = store(); saveCareer(kv, c); const back = loadCareer(kv);
    expect(back.lab?.kept).toEqual(['organ']); expect(deptOpen(back, 'organ')).toBe(true); expect(deptOpen(back, 'advanced')).toBe(false); expect(deptOpen(back, 'doctrine')).toBe(false);
    // a department open by its milestone needs no note; a save's note is read with care
    const d = rich(); buy(d, 'reserve'); resetDept(d, 'organ'); expect(d.lab?.kept).toBeUndefined();
    const odd = JSON.parse(kv.get('dth-career-v1')!) as { lab: { kept: unknown[] } }; odd.lab.kept = ['organ', 'nowhere', 7, 'organ'];
    kv.set('dth-career-v1', JSON.stringify(odd)); expect(loadCareer(kv).lab?.kept).toEqual(['organ']);
  });
});

describe('The laboratory: fairness, gold and the save', () => {
  it('the shared challenges are played with the standard kit: nobody\'s own research or doctrine counts', () => {
    const kit = standardPerks();
    expect(kit.doctrine).toBeUndefined(); expect(kit.reserve).toBeUndefined(); expect(kit.patient).toBeUndefined();
    const full = rich(); for (const id of Object.keys(UPGRADES) as UpgradeId[]) for (let i = 0; i < 20; i++) buy(full, id); buyDoctrine(full, 'glass'); wearDoctrine(full, 'glass');
    const d = dailyFor('2026-12-22');
    expect(dailyPerks(standardPerks(), d)).toEqual(dailyPerks(standardPerks(), d)); // the same for a new player and a finished one: it reads no career
    expect(JSON.stringify(standardPerks())).not.toBe(JSON.stringify(perksOf(full, {}, false)));
    let ranks = 0, cost = 0;
    for (const [id, n] of Object.entries(STANDARD_KIT) as [UpgradeId, number][]) { expect(n).toBeGreaterThan(0); expect(n).toBeLessThanOrEqual(UPGRADES[id].prices.length); ranks += n; cost += UPGRADES[id].prices.slice(0, n).reduce((a, b) => a + b, 0); }
    // the kit as it was measured (tests/balance/researchProbe.ts): a change to it is a change to every shared challenge
    expect(ranks).toBe(66); expect(cost).toBe(5180);
    expect(LAB_IDS.filter((id) => id in STANDARD_KIT).sort()).toEqual(['affinity', 'germinal', 'recognition', 'synthesis']);
    for (const id of ['memory', 'marrow', 'reserve', 'repair', 'rally', 'second', 'funding', 'perfect'] as UpgradeId[]) expect(id in STANDARD_KIT, id).toBe(false); // nothing that reads a career, forgives a breach or pays gold
    expect(kitLines()).toContain('IgM rapid fire X'); expect(kitLines()).toContain('Extra starting node'); expect(kitLines()).toContain('Antibody affinity II');
  });
  it('research funding pays more for an organ\'s waves and its win; the perfect defence bonus grows the flawless bonus', () => {
    const plain = freshCareer(), funded = withRanks({ funding: 5, perfect: 3, metabolism: 2 }, 0);
    expect(researchGold(plain)).toBe(1); expect(researchGold(funded)).toBeCloseTo(1.15);
    const end = (c: Career, hp: number) => { const s = newGame(0, NO_PERKS); s.phase = 'victory'; s.heartHp = hp; s.goldEarned = 100; c.contracts = { next: 99, list: [] }; return onOrganEnd(c, s); };
    const full = LEVELS[0].hp;
    expect(end(plain, full - 1)).toBe(100 + goldFor(0, full - 1, true));
    expect(end(funded, full - 1)).toBe(115 + Math.round(goldFor(0, full - 1, true) * 1.15));
    const p2 = freshCareer(), f2 = withRanks({ funding: 5, perfect: 3, metabolism: 2 }, 0);
    expect(end(p2, full)).toBe(100 + goldFor(0, full, true) + flawlessGold(0));
    expect(end(f2, full)).toBe(115 + Math.round((goldFor(0, full, true) + Math.round(flawlessGold(0) * 1.75)) * 1.15));
  });
  it('an organ\'s end is settled once: the same game cannot be paid twice', () => {
    const c = freshCareer(), s = newGame(0, NO_PERKS); s.phase = 'victory'; s.goldEarned = 40;
    const first = onOrganEnd(c, s), gold = c.gold; expect(first).toBeGreaterThan(0);
    expect(onOrganEnd(c, s)).toBe(0); expect(c.gold).toBe(gold); expect(c.totals?.wins ?? 1).toBe(1);
  });
  it('the daily\'s purse is fixed whatever the research, and a One Body organ or a custom challenge still pays nothing', () => {
    const c = withRanks({ funding: 5 }, 0), d = dailyFor('2026-12-22');
    const s = newGame(d.level, dailyPerks(standardPerks(), d)); s.daily = d.date; s.phase = 'victory'; s.goldEarned = 500;
    const plain = freshCareer(), t = newGame(d.level, dailyPerks(standardPerks(), d)); t.daily = d.date; t.phase = 'victory'; t.goldEarned = 500;
    expect(onOrganEnd(c, s, d.date)).toBe(onOrganEnd(plain, t, d.date));
    const r = newGame(0, NO_PERKS); r.rogue = true; r.phase = 'victory'; r.goldEarned = 500; expect(onOrganEnd(c, r)).toBe(0);
  });
  it('a save from before the laboratory loads with everything it had, and the laboratory\'s fields come back as saved', () => {
    const kv = store();
    kv.set('dth-career-v1', JSON.stringify({ version: 1, shop: 2, gold: 777, cleared: [true, true], best: [12, 9], bought: { 'dmg-igm': 4, cells: 2, antibiotic: 1 }, run: null, tips: [], difficulty: 'normal', endless: {}, cosmetics: { owned: ['vesselRose'], vessel: 'vesselRose' } }));
    const old = loadCareer(kv);
    expect(old.gold).toBe(777); expect(old.bought).toEqual({ 'dmg-igm': 4, cells: 2, antibiotic: 1 }); expect(old.cleared.slice(0, 2)).toEqual([true, true]);
    expect(old.lab).toBeUndefined(); expect(old.doctrine).toBeUndefined();
    expect(JSON.stringify(perksOf(old))).toBe(JSON.stringify(perksOf(withRanks({ 'dmg-igm': 4, cells: 2, antibiotic: 1 }, 2)))); // and plays as it did
    const c = rich(); buy(c, 'affinity'); buy(c, 'reserve'); buyDoctrine(c, 'web'); buyDoctrine(c, 'glass'); wearDoctrine(c, 'glass'); c.lab = { v: 1, seen: ['antibody', 'organ'], resets: 2 };
    saveCareer(kv, c); const back = loadCareer(kv);
    expect(back.bought).toEqual(c.bought); expect(back.gold).toBe(c.gold); expect(back.doctrine).toEqual({ owned: ['web', 'glass'], worn: 'glass' }); expect(back.lab).toEqual({ v: 1, seen: ['antibody', 'organ'], resets: 2 });
    const moved = importCareer(exportCareer(c)); expect(moved?.doctrine).toEqual(c.doctrine); expect(moved?.bought).toEqual(c.bought);
  });
  it('a tampered save cannot hold more than the laboratory sells', () => {
    const kv = store();
    kv.set('dth-career-v1', JSON.stringify({ version: 1, shop: 2, gold: 5, cleared: [], best: [], bought: { affinity: 99, second: 7, nonsense: 3, reserve: -2 }, run: null, tips: [], difficulty: 'normal', endless: {},
      doctrine: { owned: ['web', 'web', 'cheat', 7], worn: 'glass' }, lab: { v: 9, seen: ['antibody', 'attic', 'antibody'], resets: -4 } }));
    const c = loadCareer(kv);
    expect(c.bought.affinity).toBe(5); expect(c.bought.second).toBe(1); expect((c.bought as Record<string, number>).nonsense).toBeUndefined(); expect(c.bought.reserve).toBeUndefined();
    expect(c.doctrine).toEqual({ owned: ['web'] }); expect(c.lab).toEqual({ v: 1, seen: ['antibody'] });
  });
  it('a game in progress saves and restores its aid and its doctrine', () => {
    const c = opened(freshCareer(), 4); c.gold = 1e6; buy(c, 'reserve'); buy(c, 'repair'); buyDoctrine(c, 'fortress'); wearDoctrine(c, 'fortress');
    const s = newGame(2, perksOf(c, {}, true, { level: 2 })); expect(s.aid).toEqual({ reserve: 3, mend: 1 });
    c.run = snapshot(s); const kv = store(); saveCareer(kv, c);
    const back = loadCareer(kv); expect(back.run?.aid).toEqual({ reserve: 3, mend: 1 }); expect(back.run?.doctrine).toBe('fortress');
  });
  it('every permanent bonus in force is listed in one place', () => {
    const c = rich(); buy(c, 'affinity'); buy(c, 'affinity'); buy(c, 'reserve'); buyDoctrine(c, 'web'); wearDoctrine(c, 'web');
    const lines = bonusLines(c, { heart: ['clear', 'a', 'b'] });
    expect(lines).toContainEqual({ group: 'Antibody Engineering', name: 'Antibody affinity II', text: 'Every lymph node hits 4% harder.' });
    expect(lines.find((l) => l.group === 'Doctrine')?.name).toBe('The Widow\'s Web');
    expect(lines.some((l) => l.group === 'Organ mastery' && l.name === 'Heart')).toBe(true);
    expect(bonusLines(freshCareer())).toEqual([]);
  });
  it('a breakthrough is a dear last step or a whole department, not every purchase', () => {
    const c = rich();
    buy(c, 'affinity'); expect(breakthrough(c, 'affinity')).toBeNull();
    for (let i = 0; i < 5; i++) buy(c, 'affinity'); expect(breakthrough(c, 'affinity')).toBeNull(); // its last rank costs 200
    buy(c, 'reserve'); buy(c, 'repair'); buy(c, 'second'); expect(breakthrough(c, 'second')).toMatchObject({ kind: 'research', title: 'Second chance' });
    for (const id of deptIds('advanced')) for (let i = 0; i < 5; i++) buy(c, id);
    expect(breakthrough(c, 'inflammation')).toMatchObject({ kind: 'department', dept: 'advanced' });
    expect(CONFIRM_FROM).toBe(500);
  });
});
