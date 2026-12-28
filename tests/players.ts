// The scripted players the balance tests use, and the small helpers that drive a game in a test.
// The career player can't see what the next wave brings (blindBuild), like a real one; the "sensible" builder can,
// and is kept for comparison and for the rule tests that need a known build.
import { playGame, prepSeen, type Skill } from './balance/population';
import { CONFIG, LEVELS, type BacteriumType, type Difficulty, type NodeType, type PathogenType, type VesselId } from '../src/config';
import * as M from '../src/level';
import { NO_PERKS, perksOf, freshCareer, buy, onOrganEnd, UPGRADES, type Perks, type UpgradeId } from '../src/career';
import { ASSIST, assistEnergy } from '../src/firstHour';
import {
  newGame, covers, startWave, step, STEP, waveSpawns, placeNode, nodeAt, iggMultiplier, sendUnit, buyUnit, buyUnitCheck, unitPrice, aliveCells, nodeHp, repairCheck, repairNode,
  type State, type Pathogen,
} from '../src/sim';
import { danger, blindBuild, levelUp, bestPlace, enough, guardsOn, guards } from '../src/defender';
import { launchAttack, attackOutcome, aiAttackerTick, type AttackGroup, type Learnt, type Defence } from '../src/attack';
export { danger, blindBuild };
/** The named places (where nodes stood before free placement) that guard route r: its own, and its fork's shared stem's. */
export const guarding = (r: VesselId) => M.SITES.filter((x) => x.vessel === r || (x.stem && M.entryOf(x.vessel) === M.entryOf(r)));

/** Is a hijacker (it infects a white cell it touches) on route v? The careful player keeps its white cells away. */
const hijacked = (s: State, v: VesselId) => s.pathogens.some((p) => p.hp > 0 && covers(v, p) && CONFIG.pathogens[p.type].infects);

/** The scripted players' help at a boss: when one is on the map, buy a basophil (if the energy is there) and send it
 *  up the boss's vessel, once a boss; and send a waiting neutrophil at a tough bacterium (40+ health) about to reach
 *  the organ. `min` 999 = never. */
export const bossHelp = (min: number) => (s: State) => {
  if (min >= 999 || s.phase !== 'combat') return;
  const boss = s.pathogens.find((p) => p.hp > 0 && p.s > 0 && CONFIG.pathogens[p.type].boss && !p.marked);
  if (boss && !aliveCells(s).some((c) => c.kind === 'basophil' && M.entryOf(c.vessel) === M.entryOf(boss.vessel))) {
    if (!s.stock.basophil && buyUnitCheck(s, 'basophil').ok) buyUnit(s, 'basophil');
    if (s.stock.basophil) sendUnit(s, 'basophil', boss.vessel);
  }
  if (s.stock.neutrophil) {
    const tough = s.pathogens.find((p) => p.hp >= 40 && p.s > M.alongOwn(p.vessel, 0.85) && CONFIG.pathogens[p.type].taxon);
    if (tough) sendUnit(s, 'neutrophil', tough.vessel);
  }
};

/** A sensible player's cells, every tick of a wave: a white cell goes up the vessel in most danger (one with no white
 *  cell of its own out on it, and no hijacker), once the danger is close: the free one, then ones it buys while it has
 *  the energy to spare. */
export function sensibleSend(s: State) {
  if (s.phase !== 'combat') return;
  const free = M.VESSEL_IDS.filter((v) => !hijacked(s, v) && !aliveCells(s).some((c) => c.kind === 'white' && c.vessel === v));
  const best = free.sort((a, b) => danger(s, b) - danger(s, a))[0];
  if (!best || danger(s, best) === 0) return;
  // none waiting: buy one with the wave's kill energy, keeping as much again back for nodes
  if (!s.stock.white && s.energy >= 2 * unitPrice(s, 'white')) buyUnit(s, 'white');
  if (s.stock.white) sendUnit(s, 'white', best);
}

/** Between waves, repair what pathogens have damaged: broken nodes first, then those below `below` of their health,
 *  the most damaged first, while the energy lasts. */
export function repairWorn(s: State, below = 0.6) {
  if (s.phase !== 'prep') return;
  const worn = s.nodes.filter((n) => n.wear && nodeHp(n) < CONFIG.nodeHealth.max * below).sort((a, b) => nodeHp(a) - nodeHp(b));
  for (const n of worn) if (repairCheck(s, n.site).ok) repairNode(s, n.site);
}

/** Play an attack through to its end (for tests and balance checks); `live` plays the attacker's wave as the AI does
 *  (reinforcements and abilities). */
export function simulateAttack(level: number, plan: AttackGroup[], learnt: Learnt = { seen: {} }, opts: { cards?: string[]; defence?: Defence; live?: boolean } = {}) {
  const s = launchAttack(level, plan, learnt, opts);
  if (!s) return null;
  let n = 0;
  while (attackOutcome(s) === 'running' && n++ < 60 * 600) { if (opts.live) aiAttackerTick(s); step(s, STEP); }
  return { outcome: attackOutcome(s), hp: s.heartHp, maxHp: LEVELS[level].hp, s };
}

export function tick(s: State, seconds: number, each?: (s: State) => void) { for (let t = 0; t < seconds; t += 1 / 30) { step(s, 1 / 30); each?.(s); } }
export function finishWave(s: State, each?: (s: State) => void) { let n = 0; while (s.phase === 'combat' && n++ < 30 * 400) { step(s, 1 / 30); each?.(s); } }
export function mk(s: State, type: PathogenType, vessel: VesselId, at: number): Pathogen {
  const st = CONFIG.pathogens[type];
  const p: Pathogen = { id: s.nextId++, type, vessel, committed: at >= M.forkAt(vessel), s: at, hp: st.hp, maxHp: st.hp, hit: 0, side: 0, wob: 0, slow: 1, slowT: 0 };
  s.pathogens.push(p); return p;
}
/** Start the wave and send the free white cell up route v at once. */
export function go(s: State, v: VesselId) { startWave(s); sendUnit(s, 'white', v); }
export function finishWaveUntil(s: State, phase: State['phase']) { let n = 0; while (s.phase !== phase && n++ < 30 * 400) step(s, 1 / 30); }
/** Leave only the given pathogens in play (no further spawns). */
export function quiet(s: State) { s.spawns = []; s.pathogens = []; }

/** The wave's pathogens entering by route v's vessel (a fork's two branches share them). */
/** (Given the game, it sees that game's waves: an endless stage's, at its difficulty.) */
export const spawnsFor = (n: number, v: VesselId, s?: State) => waveSpawns(n, M.LEVEL_INDEX, s?.stage ?? 0, s?.perks.mode ?? 'normal').filter((x) => M.entryOf(x.vessel) === M.entryOf(v));
export const threat = (n: number, v: VesselId, s?: State) => spawnsFor(n, v, s).reduce((a, x) => a + CONFIG.pathogens[x.type].hp, 0);
/** A sensible player who can see the wave: spend energy on nodes for the threatened vessels, IgG where bacteria come,
 *  IgA where viruses swarm, IgM otherwise. */
export function sensibleBuild(s: State) {
  const n = s.wave;
  const ranked = [...M.VESSEL_IDS].sort((a, b) => threat(n, b, s) - threat(n, a, s));
  // spend energy round-robin on the threatened vessels: the least defended first, then the busiest
  const guards = (v: VesselId) => guardsOn(s, v);
  const order = ranked.filter((v) => threat(n, v, s) > 0).sort((a, b) => guards(a) - guards(b) || threat(n, b, s) - threat(n, a, s));
  for (let guard = 0; guard < 3; guard++) { // at most three rounds: a sensible player keeps energy for later waves
    let placed = false;
    for (const v of order) {
      const types = new Set(spawnsFor(n, v, s).map((x) => x.type));
      const aim = bestAim(s, n, v);
      const want: NodeType = aim && !nodeOn(s, v, 'igg') ? 'igg' : (types.has('virus') || types.has('hijacker')) && !nodeOn(s, v, 'iga') ? 'iga' : 'igm';
      const site = enough(s, v) ? undefined : bestPlace(s, v, want);
      // an IgG it may not aim (two already aim at that bacterium) becomes an IgM
      if (site && (placeNode(s, site.id, want, want === 'igg' ? aim! : undefined) || (want === 'igg' && placeNode(s, site.id, 'igm')))) placed = true;
    }
    if (!placed) break;
  }
  // nowhere left to build on the threatened vessels: grow what is there
  if (order.every((v) => enough(s, v))) levelUp(s);
}
/** The IgG aim (one target) from the unlocked targets that does the most to this vessel's wave — or null when IgG
 *  would do no better on average than an IgM's ×1. */
export function bestAim(s: State, n: number, v: VesselId): BacteriumType[] | null {
  const sp = spawnsFor(n, v, s), total = sp.reduce((a, x) => a + CONFIG.pathogens[x.type].hp, 0);
  if (!total) return null;
  const score = (ts: BacteriumType[]) => sp.reduce((a, x) => a + CONFIG.pathogens[x.type].hp * iggMultiplier(ts, x.type), 0) / total;
  const options: BacteriumType[][] = s.perks.targets.map((b) => [b]);
  const best = options.sort((a, b) => score(b) - score(a))[0];
  return best && score(best) > 1.4 ? best : null;
}
export const nodeOn = (s: State, v: VesselId, t: NodeType) => s.nodes.some((x) => guards(M.siteById(x.site), v) && x.type === t);
export const noBuild = () => {};
/** A clumsy new player: spends all energy on IgM, on the first free sites in list order. */
export function clumsyBuild(s: State) {
  for (const site of M.SITES) if (!nodeAt(s, site.id) && !placeNode(s, site.id, 'igm') && s.energy < CONFIG.nodes.igm.cost) break;
}
/** …and sends its white cell up the vessel with the most pathogens only once one is past 80% of it. */
export function clumsySend(s: State) {
  if (s.phase !== 'combat' || !s.stock.white) return;
  const count = (v: VesselId) => s.pathogens.filter((p) => p.hp > 0 && covers(v, p)).length;
  const late = M.VESSEL_IDS.filter((v) => s.pathogens.some((p) => p.hp > 0 && covers(v, p) && p.s > 0.8 * M.VESSELS[v].length));
  const v = late.sort((a, b) => count(b) - count(a))[0];
  if (v) sendUnit(s, 'white', v);
}
export function play(prep: (s: State) => void, dilate: (s: State) => void = sensibleSend, pulseMin = 3, level = 0, perks: Perks = NO_PERKS, seed?: number, each?: (s: State) => void) {
  const s = newGame(level, perks, seed); const hp: number[] = [];
  const pulse = bossHelp(pulseMin);
  while (s.phase === 'prep') { repairWorn(s); prep(s); startWave(s); finishWave(s, (st) => { dilate(st); pulse(st); each?.(st); }); hp.push(s.heartHp); }
  return { s, hp };
}

/** A good player who plays for the immune combinations: reads the coming wave's card, puts a pair on the vessels its
 *  capsules come up, and sends the cells the pairs need (the balance lab's player; since 2026-12-26 the game asks for this). */
export const PAIR_PLAYER: Skill = { u: 0.9, budget: 0.97, slips: 0.03, watch: 0.6, react: 0.4, pulses: true, extras: true, levels: true, newer: true, combos: true, planner: true };
/** A game played to its end by that player: the state, and the organ's health after each wave. */
export function playPairs(s: State, seed = 100) {
  const hp: number[] = [], was = prepSeen.end; prepSeen.end = (q) => { hp.push(q.heartHp); };
  try { playGame(s, PAIR_PLAYER, seed); } finally { prepSeen.end = was; }
  return { s, hp };
}

/** Every upgrade at its top level. */
export const ALL_PERKS: Perks = { dmg: { igm: 1.5, igg: 1.5, iga: 1.5, ige: 1.5, ifn: 1, cmp: 1, igd: 1 }, targets: ['saureus'], mode: 'normal', cheapCells: 2, extraNode: true, cheapFirst: true };

/** The bacteria an organ's waves bring (bosses counted as their species). */
export const organSpecies = (i: number) => [...new Set(LEVELS[i].waves.flatMap((w) => w.groups.map((g) => CONFIG.pathogens[g.type].taxon?.species)).filter((x): x is BacteriumType => !!x))];

/** A career played by the sensible player: organs in order, gold banked, upgrades bought before each organ by a
 *  fixed policy — damage for the node types it built most last time, then cheaper cells, the extra starting node and
 *  the cheaper first node. (IgG targets are borrowed with energy on each organ: see blindBuild.) */
/** `mode`: the difficulty. `spend`: during each wave the career also spends energy on white cells: one more whenever
 *  it has none waiting and a vessel without one is in danger. `levels`: between waves it
 *  spends the gold left after its upgrades on levelling up nodes, the ones with the most kills first. `tries`: how many
 *  times it takes an organ before it gives the career up (1 unless given): a lost run pays gold for its waves, and the
 *  next try spends it in the shop first, as a player does. Each organ's entry is its last try, with how many it took.
 *  (The game gives the next organ to clear three: career.ts TRIES.) `help`: from its second try at an organ it takes
 *  the help the game offers after a loss (src/firstHour.ts ASSIST): a quarter more energy and one more white cell. */
export function careerRun(build: (s: State) => void = blindBuild, dilate: (s: State) => void = sensibleSend, opts: { mode?: Difficulty; spend?: boolean; levels?: boolean; /** Played for combinations (PAIR_PLAYER) in place of `build` and `dilate`. */ pairs?: boolean; tries?: number; help?: boolean } = {}) {
  const c = freshCareer(); const built: Record<NodeType, number> = { igm: 2, igg: 1, iga: 1, ige: 0, ifn: 0, cmp: 0, igd: 0 };
  c.difficulty = opts.mode ?? 'normal';
  const out: { level: number; phase: string; hp: number[]; goldBefore: number; bought: string[]; perks: Perks; tries: number }[] = [];
  for (let i = 0, tries = 1; i < LEVELS.length; i++, tries++) {
    const goldBefore = c.gold, bought: string[] = [];
    // the cheap first levels of the newer shop first, then damage for what it builds most, then the rest
    const wish: UpgradeId[] = [
      'startEnergy', 'cheapFirst', 'startEnergy',
      ...(Object.entries(built) as [NodeType, number][]).filter(([t]) => `dmg-${t}` in UPGRADES).sort((a, b) => b[1] - a[1]).flatMap(([t]) => Array<UpgradeId>(9).fill(`dmg-${t}` as UpgradeId)),
      'cells', 'cells', 'extraNode', 'cheapFirst',
    ];
    // a career that levels nodes keeps about 200 gold back for it: upgrades only above that
    for (const id of wish) { if (opts.levels && c.gold < 200 + 120) continue; if (buy(c, id).ok) bought.push(id); }
    const perks = perksOf(c);
    // a spender buys a white cell whenever it has none waiting and a vessel without one is in danger
    const spend = (st: State) => {
      if (!opts.spend || st.phase !== 'combat' || st.stock.white) return;
      const bare = M.VESSEL_IDS.filter((v) => danger(st, v) > 0 && !aliveCells(st).some((c) => c.kind === 'white' && c.vessel === v));
      if (bare.length && buyUnit(st, 'white')) bought.push('cell');
    };
    const level = (st: State) => {
      if (!opts.levels || st.phase !== 'prep') return;
      const before = st.nodes.reduce((a, n) => a + (n.level ?? 1), 0); levelUp(st);
      for (let k = st.nodes.reduce((a, n) => a + (n.level ?? 1), 0) - before; k > 0; k--) bought.push('level');
    };
    let helped = !(opts.help && tries > 1);
    const help = (st: State) => { if (helped || st.wave !== 1 || st.phase !== 'prep') return; helped = true; st.energy += assistEnergy(LEVELS[i].startEnergy); st.stock.white += ASSIST.white; };
    const paired = () => { const g = newGame(i, perks); help(g); return playPairs(g); };
    const { s, hp } = opts.pairs ? paired() : play((st) => { help(st); spend(st); build(st); level(st); }, dilate, 3, i, perks, undefined, spend);
    for (const n of s.nodes) built[n.type]++;
    onOrganEnd(c, s);
    out.push({ level: i, phase: s.phase, hp, goldBefore, bought, perks, tries });
    if (s.phase === 'victory') tries = 0;
    else if (tries < (opts.tries ?? 1)) { out.pop(); i--; } // (the same organ again, richer by what this run paid)
    else break;
  }
  return out;
}

