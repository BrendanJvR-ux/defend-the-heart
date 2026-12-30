// The balance lab: a population of simulated players of different skill, each playing a whole career the way people
// do — organs in order, upgrades between them, retries after a loss, and replays of an earlier organ for gold when
// stuck. Used by the lab tests in this folder (run with BALANCE_LAB=1); not part of the normal test run.
import { pairCover } from '../../src/pairs';
import { chooseCard } from '../../src/experiments';
import { CONFIG, LEVELS, type BacteriumType, type NodeType, type VesselId } from '../../src/config';
import * as M from '../../src/level';
import {
  type State, newGame, startWave, step, placeNode as place, covers, waveSpawns, waveHidden, hasTarget, aimedAt, iggLimit, aliveCells, abxAvailable, abxCheck,
  deployAntibiotic, levelUpNode, isVirus, boostersOf, sendUnit as send, type Unit,
} from '../../src/sim';
import { revealed } from '../../src/reveal';
import { freshCareer, perksOf, buy, onOrganEnd, organBacteria, type UpgradeId, type Career } from '../../src/career';
import { borrowTargets, bestPlace, enough, guardsOn, placesOn, worth as worthOf } from '../../src/defender';
import * as Place from '../../src/placement';
import { bossHelp, repairWorn } from '../players';

/** How a simulated player plays. `u` is its skill, 0 (new) to 1 (strong); the rest follow from it, with some noise. */
export interface Skill {
  u: number;
  /** Share of its energy it spends building in a build phase (the rest it keeps, often without meaning to). */
  budget: number;
  /** Chance a node it means to aim (IgG) or slow with (IgA) ends up a plain IgM instead. */
  slips: number;
  /** How far in (share of the vessel) the leading pathogen must be before it opens that vessel. */
  watch: number;
  /** Seconds between its decisions during a wave (slower players react late). */
  react: number;
  /** Uses basophils on bosses (buying one when it can). */
  pulses: boolean;
  /** Uses the newer tools: an extra white cell when its cells are few, the antibiotic on a crowded bacterial vessel. */
  extras: boolean;
  /** Levels up nodes with gold between waves (keeping some gold back from upgrades for it). */
  levels: boolean;
  /** Builds the newer nodes once unlocked: interferon where viruses come, complement against thin-walled bacteria,
   *  and an IgD where it reaches the most nodes. */
  newer: boolean;
  /** Builds and plays for the immune combinations: complement beside its IgG or IgM, an IgE on the busiest vessel with a
   *  mast cell sent to it, neutrophils up a vessel whose IgA has slowed bacteria, lymphocytes into interferon's field.
   *  Off in the usual lab (BALANCE_COMBOS=1 turns it on for players with the newer nodes). */
  combos?: boolean;
  /** Reads the coming wave's card and builds where it will come, for what will come (else it builds round the vessels blind). */
  planner?: boolean;
}

/** The lab's players build for combinations (BALANCE_COMBOS=1). Read once; never changes the random sequence. */
const COMBOS_ON = typeof process !== 'undefined' && process.env?.BALANCE_COMBOS === '1';
/** The difficulty the lab's careers play on (BALANCE_MODE=easy; Normal without it, as every figure before 2026-12-29
 *  was made). Since 2026-12-28 no career of the lab clears the heart on Normal, so only Easy shows the other organs. */
const MODE = typeof process !== 'undefined' && /^(easy|normal|hard|brutal)$/.test(process.env?.BALANCE_MODE ?? '') ? (process.env.BALANCE_MODE as Career['difficulty']) : undefined;
/** A small seeded random source, so every simulated career can be played again exactly. */
export function rng(seed: number) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** A player from the population: skill spread evenly from new to strong, with noise in each trait. */
export function makeSkill(seed: number): Skill {
  const r = rng(seed * 9973 + 17), u = r();
  const jitter = (x: number, k: number) => Math.min(1, Math.max(0, x + (r() - 0.5) * k));
  return {
    u,
    budget: jitter(0.72 + 0.28 * u, 0.1),
    slips: jitter(0.35 * (1 - u), 0.1),
    watch: jitter(0.82 - 0.25 * u, 0.08),
    react: 0.25 + 1.4 * (1 - u) * (0.7 + 0.6 * r()),
    pulses: r() < 0.35 + 0.6 * u,
    extras: r() < 0.15 + 0.7 * u,
    levels: r() < 0.2 + 0.6 * u,
    newer: r() < 0.1 + 0.7 * u,
    combos: COMBOS_ON,
    planner: u > 0.3, // (all but the newest read the coming wave's card before they build)
  };
}

/** The heart is always these players' first organ, and there the game opens its kinds of node and cell a few at a time:
 *  they can only use what they are shown. */
const shown = (s: State) => revealed(s.level === 0 && !s.stage && !s.daily, s.wave, s.stage ? Infinity : s.level);
const placeNode = (s: State, site: string, t: NodeType, targets?: BacteriumType[]) => shown(s).nodes.includes(t) && place(s, site, t, targets);
const sendUnit = (s: State, u: Unit, v: VesselId) => shown(s).units.includes(u) && send(s, u, v);
/** Building between waves: the least defended vessels first, two rounds, IgG aimed at the organ's bacteria where it can
 *  (an IgA every third node), with slips; within its budget. */
function build(s: State, k: Skill, r: () => number) {
  const kept = Math.round(s.energy * (1 - k.budget));
  s.energy -= kept;
  const purse = k.combos ? Math.min(s.energy, cellPurse(s)) : 0; s.energy -= purse;
  if (k.planner) { planBuild(s, k, r); s.energy += kept + purse; return; }
  const guards = (v: VesselId) => guardsOn(s, v);
  const bugs = organBacteria(s.level);
  borrowTargets(s, bugs);
  const L = LEVELS[s.level], kinds = L.waves.flatMap((w) => w.groups.map((g) => g.type));
  const thin = kinds.some((x) => CONFIG.pathogens[x].taxon?.gram === '-');
  // a vessel where viruses are most of what comes (by count, over the organ's waves): interferon's place
  const groups = L.waves.flatMap((w) => w.groups);
  const viral = (v: VesselId) => { const on = groups.filter((g) => M.entryOf(g.vessel) === M.entryOf(v)), n = on.reduce((a, g) => a + g.count, 0); return n > 0 && on.filter((g) => isVirus(g.type)).reduce((a, g) => a + g.count, 0) / n >= 0.5; };
  const has = (v: VesselId, t: NodeType) => s.nodes.some((x) => x.type === t && M.entryOf(x.vessel) === M.entryOf(v));
  for (let round = 0; round < 2; round++) {
    let placed = false;
    for (const v of [...M.VESSEL_IDS].sort((a, b) => guards(a) - guards(b))) {
      if (enough(s, v)) continue;
      const aims = bugs.filter((b) => hasTarget(s, b) && aimedAt(s, b) < iggLimit(s, b));
      let want: NodeType = guards(v) % 3 === 2 ? 'iga' : aims.length ? 'igg' : 'igm';
      if (want !== 'igm' && r() < k.slips) want = 'igm';
      // complement in place of a plain IgM against thin-walled bacteria
      if (k.newer && want === 'igm' && thin && guards(v) >= 1 && !has(v, 'cmp')) want = 'cmp';
      const site = bestPlace(s, v, want); if (!site) continue;
      if (placeNode(s, site.id, want, want === 'igg' ? [aims[0] as BacteriumType] : undefined) || placeNode(s, site.id, 'igm')) placed = true;
    }
    if (!placed) break;
  }
  // interferon added (not in place of a node: it does nothing to bacteria) on each vessel where viruses are most of what
  // comes, at its innermost free site
  if (k.newer) for (const v of M.VESSEL_IDS) {
    if (!viral(v) || has(v, 'ifn')) continue;
    const site = bestPlace(s, v, 'ifn');
    if (site) placeNode(s, site.id, 'ifn');
  }
  // one IgD, where it reaches the most nodes (on any vessel), once there are enough to be worth it
  if (k.newer && !s.nodes.some((x) => x.type === 'igd')) {
    const reach = CONFIG.nodes.igd.range, n = (x: M.Site) => s.nodes.filter((o) => M.dist(M.siteById(o.site), x) <= reach).length;
    const best = M.ENTRY_IDS.map((e) => bestPlace(s, M.routesOf(e)[0], 'igd', true)).filter((x) => !!x).sort((a, b) => n(b!) - n(a!))[0];
    if (best && n(best) >= 3) placeNode(s, best.id, 'igd');
  }
  s.energy += kept + purse;
}
const open = (s: State, t: NodeType) => shown(s).nodes.includes(t);
/** The energy a combination player keeps in hand for the cells its pairs need in the coming wave. */
const cellPurse = (s: State) => {
  if (s.wave < 2 || !shown(s).units.includes('neutrophil')) return 0;
  const hidden = waveHidden(s), n = hidden ? 6 : waveSpawns(s.wave, s.level, s.stage, s.perks.mode, s.vary).filter((x) => x.capsule).length;
  return 30 * Math.min(5, 1 + Math.ceil(n / 4));
};
/** What comes up each vessel (by entry), as the wave's card shows it (a hidden wave: the whole organ's waves, thinned):
 *  the harm it would do, its bacteria, viruses and capsules, and which bacterium leads. */
function threats(s: State) {
  const seen = !waveHidden(s), all = seen ? waveSpawns(s.wave, s.level, s.stage, s.perks.mode, s.vary) : LEVELS[s.level].waves.flatMap((_, i) => waveSpawns(i + 1, s.level, s.stage, s.perks.mode, s.vary)), k = seen ? 1 : 1 / LEVELS[s.level].waves.length;
  const out = new Map<VesselId, { harm: number; bacteria: number; viruses: number; bugs: Map<BacteriumType, number> }>();
  for (const x of all) {
    const e = M.entryOf(x.vessel), t = out.get(e) ?? { harm: 0, bacteria: 0, viruses: 0, bugs: new Map() }, st = CONFIG.pathogens[x.type];
    t.harm += k * st.hp * (st.boss ? 1 : x.capsule ? 1.5 : 1) * (isVirus(x.type) && !st.boss ? 1.6 : 1); // (a virus is fast: harder to stop than its health says)
    if (st.taxon) { t.bacteria += k; const b = st.taxon.species as BacteriumType; t.bugs.set(b, (t.bugs.get(b) ?? 0) + k); } else t.viruses += k;
    out.set(e, t);
  }
  return out;
}
const PROBE = { id: -1, cd: 0, flash: 0, targets: [], wavesFought: 0 };
/** The planner's build: node by node, where the coming wave's harm is greatest for the guard there. On each vessel a
 *  node that hurts first; then, for one who plays for combinations, the pair for what comes (complement beside an IgG or
 *  IgM, else an IgA; an interferon against viruses); then more that hurt, an IgA among them. */
function planBuild(s: State, k: Skill, r: () => number) {
  borrowTargets(s, organBacteria(s.level));
  const T = threats(s), guard = (e: VesselId) => s.nodes.filter((n) => M.entryOf(n.vessel) === e);
  const worth: Partial<Record<NodeType, number>> = { ifn: 0.7, iga: 0.8, cmp: 0.8 };
  const skip = new Set<VesselId>();
  for (let n = 0; n < 40; n++) {
    const e = [...T.keys()].filter((x) => !skip.has(x)).sort((a, b) => { const v = (x: VesselId) => T.get(x)!.harm / (0.6 + guard(x).reduce((q, y) => q + (worth[y.type] ?? 1) * (1 + 0.12 * ((y.level ?? 1) - 1)), 0)); return v(b) - v(a); })[0];
    if (!e) break;
    const t = T.get(e)!, mine = guard(e), has = (x: NodeType) => mine.some((y) => y.type === x), hurts = mine.filter((y) => y.type === 'igm' || y.type === 'igg' || y.type === 'ige').length;
    const bug = [...t.bugs].sort((a, b) => b[1] - a[1]).map(([b]) => b).find((b) => hasTarget(s, b) && aimedAt(s, b) < iggLimit(s, b));
    let want: NodeType = bug && t.bacteria * 5 > t.viruses && open(s, 'igg') ? 'igg' : 'igm';
    // (the pair where the wave's card would call it ready: both reaching the same stretch, on every branch)
    if (k.combos && t.bacteria >= 2 && !(['agglut', 'cascade', 'net'] as const).some((id) => (id !== 'net' || shown(s).units.includes('neutrophil')) && pairCover(s, id, e) === 'all')) {
      const kinds: NodeType[] = open(s, 'cmp') ? ['cmp', 'igm'] : shown(s).units.includes('neutrophil') ? ['iga'] : [], free = placesOn(e).filter((x) => x.index >= 0 && x.at % 40 === 0 && !Place.tooNear(s, x));
      const hit = kinds.flatMap((type) => free.map((x) => ({ type, x, w: worthOf(s, x, type) })).sort((a, b) => b.w - a.w)).find(({ type, x }) => (type === 'iga' ? (['net'] as const) : (['agglut', 'cascade'] as const)).some((id) => pairCover(s, id, e, [...s.nodes, { ...PROBE, site: x.id, vessel: x.vessel, type }]) === 'all'));
      if (hit && r() >= k.slips) { if (placeNode(s, hit.x.id, hit.type)) continue; if (hit.type !== 'igm') { skip.add(e); continue; } }
    }
    if (hurts && k.combos && t.bacteria >= 2 && open(s, 'cmp') && !has('cmp')) want = 'cmp';
    else if (hurts && k.combos && t.bacteria >= 2 && !open(s, 'cmp') && open(s, 'iga') && !has('iga')) want = 'iga';
    else if (hurts && k.combos && t.viruses >= 6 && open(s, 'ifn') && !has('ifn')) want = 'ifn';
    else if (hurts >= 2 && open(s, 'iga') && mine.filter((y) => y.type === 'iga').length * 3 < mine.length) want = 'iga';
    if (r() < k.slips) want = 'igm';
    // (a careful player stops short of the overload while what stands can still be evolved)
    const site = mine.length >= 8 || (k.levels && enough(s, e) && mine.some((y) => (y.level ?? 1) < 2)) ? undefined : bestPlace(s, e in M.VESSELS ? e : M.routesOf(e)[0], want, true);
    if (!site || !(placeNode(s, site.id, want, want === 'igg' ? [bug!] : undefined) || (want !== 'igm' && want !== 'igg' && placeNode(s, site.id, 'iga')))) skip.add(e);
  }
}
/** The combination player in a wave: a neutrophil up a vessel where an IgA has coated bacteria, a lymphocyte up one
 *  with viruses in an interferon's field, a mast cell where an IgE has just struck. One cell a decision. */
function fightCombos(s: State) {
  const on = (v: VesselId) => s.pathogens.filter((p) => p.hp > 0 && p.s > 0 && covers(v, p)), out = (k: string, v: VesselId) => aliveCells(s).some((c) => c.kind === k && c.vessel === v);
  const has = (v: VesselId, t: NodeType) => s.nodes.some((x) => x.type === t && !x.off && M.entryOf(x.vessel) === M.entryOf(v));
  for (const v of M.VESSEL_IDS) {
    const here = on(v); if (!here.length) continue;
    const coated = here.filter((p) => (p.netT ?? 0) > 0 && CONFIG.pathogens[p.type].taxon && !CONFIG.pathogens[p.type].boss);
    if ((coated.length >= 2 || coated.some((p) => p.capsule)) && !out('neutrophil', v) && sendUnit(s, 'neutrophil', v)) return;
    if (has(v, 'ifn') && here.filter((p) => isVirus(p.type) && p.s > 0.3 * M.VESSELS[v].length).length >= 3 && !out('lymphocyte', v) && sendUnit(s, 'lymphocyte', v)) return;
    if (has(v, 'ige') && here.filter((p) => p.s > 0.3 * M.VESSELS[v].length).length >= 3 && here.some((p) => (p.igeT ?? 0) > 0) && !s.masts.some((m) => M.entryOf(m.vessel) === M.entryOf(v)) && sendUnit(s, 'mast', v)) return;
  }
}

/** Danger on a route: summed health of pathogens past the share `watch` of the way in. */
const danger = (s: State, v: VesselId, watch: number) => s.pathogens.filter((p) => p.hp > 0 && covers(v, p) && p.s > M.alongOwn(v, watch)).reduce((a, p) => a + p.hp, 0);

/** During a wave, every `react` seconds: send a waiting white cell up the vessel in most danger that has none of its
 *  own out, mark a boss with a basophil, and (with extras) use the antibiotic. */
function fight(s: State, k: Skill, memo: { next: number }) {
  if (s.phase !== 'combat' || s.waveTime < memo.next) return;
  memo.next = s.waveTime + k.react;
  const free = M.VESSEL_IDS.filter((v) => !aliveCells(s).some((c) => c.kind === 'white' && c.vessel === v));
  // a skilled player keeps white cells off a vessel with hijackers on it (as the waves' hints say): they'd be turned
  const hijacked = (v: VesselId) => s.pathogens.some((p) => p.hp > 0 && p.s > 0 && covers(v, p) && CONFIG.pathogens[p.type].infects);
  if (k.u >= 0.5) for (let i = free.length - 1; i >= 0; i--) if (hijacked(free[i])) free.splice(i, 1);
  const best = free.sort((a, b) => danger(s, b, k.watch) - danger(s, a, k.watch))[0];
  // (no free white cells since the harder game: a player buys one where something is getting through)
  if (best && (s.stock.white ? danger(s, best, k.watch) > 0 : danger(s, best, Math.max(k.watch, 0.75)) >= 45)) sendUnit(s, 'white', best);
  if (k.pulses) bossHelp(1)(s);
  if (k.combos) fightCombos(s);
  if (k.extras) {
    if (abxAvailable(s) && abxCheck(s).ok) {
      const bact = (v: VesselId) => s.pathogens.filter((p) => p.hp > 0 && p.s > 0 && covers(v, p) && CONFIG.pathogens[p.type].taxon).length;
      const v = [...M.VESSEL_IDS].sort((a, b) => bact(b) - bact(a))[0];
      if (bact(v) >= 4) deployAntibiotic(s, v);
    }
  }
}

const fighting = (s: State) => s.phase === 'combat';

/** One organ played by a player: the result and the health left. */
export function playOrgan(level: number, c: Career, k: Skill, seed: number) {
  // (the organ is named, as the game names it: the laboratory's memory response counts only on an organ cleared before)
  return playGame(newGame(level, perksOf(c, {}, true, { level }), seed), k, seed);
}
/** For probes: called after every step of every game a simulated player plays (nothing by default). */
export const watch: { each?: (s: State) => void } = {};
/** For probes: a game before a wave is built for, once it is, and after the wave. */
export const prepSeen: { before?: (s: State) => void; after?: (s: State) => void; end?: (s: State, wave: number) => void } = {};
/** A game already set up (an organ, or an endless stage) played to its end by a player. */
export function playGame(s: State, k: Skill, seed: number) {
  const r = rng(seed * 31 + 7), memo = { next: 0 };
  while (s.phase === 'prep') {
    // (with research cards switched on, BALANCE_EXP: the player takes the first card offered)
    if (s.offer?.length) chooseCard(s, s.offer[0]);
    prepSeen.before?.(s);
    repairWorn(s);
    build(s, k, r);
    // a player who levels nodes spends its gold between waves (from the second wave, once it sees which nodes work)
    // (an IgD boosting two or more nodes first: it kills nothing, so it never tops the kills)
    // (one who plays for combinations evolves nodes only with what is over its cells' purse)
    const purse = k.combos ? Math.min(s.energy, cellPurse(s)) : 0; s.energy -= purse;
    if (k.levels && s.wave > 1) {
      for (const d of s.nodes.filter((x) => x.type === 'igd' && s.nodes.filter((o) => boostersOf(s, o).includes(x)).length >= 2)) levelUpNode(s, d.site);
      for (const n of [...s.nodes].sort((a, b) => (b.kills ?? 0) - (a.kills ?? 0)).slice(0, 4)) levelUpNode(s, n.site);
    }
    s.energy += purse;
    prepSeen.after?.(s);
    const wave = s.wave; startWave(s); memo.next = 0;
    let n = 0;
    while (fighting(s) && n++ < 30 * 400) { step(s, 1 / 30); fight(s, k, memo); watch.each?.(s); }
    prepSeen.end?.(s, wave);
  }
  return s;
}

/** Upgrades bought before an organ: damage for the types it builds most, then the rest. */
export function shop(c: Career, _level: number, keep = 0) {
  const d = (t: string, n: number) => Array<UpgradeId>(n).fill(`dmg-${t}` as UpgradeId);
  const wish: UpgradeId[] = [
    ...d('igm', 3), 'igeLong', ...d('igg', 3), ...d('iga', 3), ...d('igm', 3), ...d('igg', 3), 'cells', ...d('ige', 3), ...d('iga', 3), 'extraNode', 'cheapFirst', 'cells', ...d('cmp', 3), ...d('ifn', 3), ...d('igm', 4), ...d('igg', 4), ...d('ige', 4), ...d('iga', 4), ...d('ige', 3),
  ];
  for (const id of wish) { if (keep && c.gold < keep + 120) continue; buy(c, id); }
}

export interface OrganRecord { level: number; attempts: number; firstTry: boolean; won: boolean; hp: number; grinds: number; goldBefore: number; lost: number[] }
export interface CareerRecord { seed: number; skill: Skill; organs: OrganRecord[]; finished: boolean; plays: number; gold: number }

/** A whole career: each organ in order; after a loss, retry (after the second loss in a row, first replay the organ
 *  before for gold and shop); give up after `maxTries` on one organ. */
export function playCareer(seed: number, maxTries = 8): CareerRecord {
  const k = makeSkill(seed), c = freshCareer(), out: OrganRecord[] = [];
  if (MODE) c.difficulty = MODE;
  let plays = 0;
  for (let i = 0; i < LEVELS.length; i++) {
    const rec: OrganRecord = { level: i, attempts: 0, firstTry: false, won: false, hp: 0, grinds: 0, goldBefore: c.gold, lost: [] };
    while (rec.attempts < maxTries) {
      shop(c, i);
      const s = playOrgan(i, c, k, seed * 1009 + i * 97 + rec.attempts * 13);
      rec.attempts++; plays++;
      onOrganEnd(c, s);
      if (s.phase === 'victory') { rec.won = true; rec.firstTry = rec.attempts === 1; rec.hp = s.heartHp; break; }
      rec.lost.push(s.wave);
      // stuck: replay the organ before (a quarter of its gold) to buy more upgrades before trying again
      if (rec.attempts >= 2 && i > 0) {
        shop(c, i - 1);
        const g = playOrgan(i - 1, c, k, seed * 7919 + i * 31 + rec.attempts);
        plays++; rec.grinds++;
        onOrganEnd(c, g);
      }
    }
    out.push(rec);
    if (!rec.won) return { seed, skill: k, organs: out, finished: false, plays, gold: c.gold };
  }
  return { seed, skill: k, organs: out, finished: true, plays, gold: c.gold };
}

/** Summary of many careers: per organ, how many reached it, first-try wins, mean attempts and health; per career. */
export function summarize(rs: CareerRecord[]) {
  const organs = LEVELS.map((L, i) => {
    const at = rs.map((r) => r.organs[i]).filter(Boolean);
    const won = at.filter((o) => o.won);
    const band = (lo: number, hi: number) => { const g = rs.filter((r) => r.skill.u >= lo && r.skill.u < hi).map((r) => r.organs[i]).filter(Boolean); return g.length ? g.filter((o) => o.firstTry).length / g.length : NaN; };
    return {
      id: L.id, reached: at.length, firstTry: at.length ? at.filter((o) => o.firstTry).length / at.length : NaN,
      cleared: at.length ? won.length / at.length : NaN, attempts: at.length ? at.reduce((a, o) => a + o.attempts, 0) / at.length : NaN,
      hp: won.length ? won.reduce((a, o) => a + o.hp, 0) / won.length / L.hp : NaN,
      weak: band(0, 1 / 3), mid: band(1 / 3, 2 / 3), strong: band(2 / 3, 1.01),
    };
  });
  const finished = rs.filter((r) => r.finished);
  const fin = (lo: number, hi: number) => { const g = rs.filter((r) => r.skill.u >= lo && r.skill.u < hi); return g.length ? g.filter((r) => r.finished).length / g.length : NaN; };
  return {
    careers: rs.length, finished: finished.length / rs.length,
    finishedWeak: fin(0, 1 / 3), finishedMid: fin(1 / 3, 2 / 3), finishedStrong: fin(2 / 3, 1.01),
    plays: finished.length ? finished.reduce((a, r) => a + r.plays, 0) / finished.length : NaN,
    stuckAt: Object.fromEntries(LEVELS.map((L, i) => [L.id, rs.filter((r) => !r.finished && r.organs.length === i + 1).length]).filter(([, n]) => n)),
    organs,
  };
}
