// The scripted defender: how a sensible player builds lymph nodes and sends cells up the vessels. The balance tests
// drive games with it, and in Attack mode it runs the organ the player is attacking.
import { CONFIG, type BacteriumType, type NodeType, type VesselId } from './config';
import * as M from './level';
import { organBacteria } from './career';
import { covers, placeNode, hasTarget, aimedAt, iggLimit, borrowTarget, nodeAt, levelUpNode, nodeLevel, sendUnit, buyUnit, buyUnitCheck, unitPrice, aliveCells, nodeHp, repairCheck, repairNode, type State } from './sim';

/** The sites that guard route r: its own, and its fork's shared stem sites. */
export const guarding = (r: VesselId) => M.SITES.filter((x) => x.vessel === r || (x.stem && M.entryOf(x.vessel) === M.entryOf(r)));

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

/** Summed health of the pathogens on a route that are past 65% of the way in (where the cells meet them). */
export const danger = (s: State, v: VesselId) => s.pathogens.filter((p) => p.hp > 0 && covers(v, p) && p.s > M.alongOwn(v, 0.65)).reduce((a, p) => a + p.hp, 0);
/** Is a hijacker (it infects a white cell it touches) on route v? The careful player keeps its white cells away. */
const hijacked = (s: State, v: VesselId) => s.pathogens.some((p) => p.hp > 0 && covers(v, p) && CONFIG.pathogens[p.type].infects);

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
/** A player who, like a real one, can't see what the next wave brings: builds round the vessels, least defended
 *  first, two rounds a build; IgG aimed in turn at the organ's bacteria (the panel names them), an IgA as every
 *  third node on a vessel, IgM otherwise. */
export function blindBuild(s: State) {
  borrowTargets(s);
  for (let round = 0; round < 2; round++) {
    let placed = false;
    for (const v of [...M.VESSEL_IDS].sort((a, b) => guardsOn(s, a) - guardsOn(s, b))) if (buildOn(s, v)) placed = true;
    if (!placed) break;
  }
  // every site taken: the energy goes on levels instead
  if (M.SITES.every((x) => nodeAt(s, x.id))) levelUp(s);
}

/** Borrow IgG targets for the organ's bacteria (S. aureus needs none), in the order they come, while there is energy
 *  left for an IgG to aim with it. */
export function borrowTargets(s: State, bugs: BacteriumType[] = organBacteria(s.level)) {
  for (const b of bugs) if (!hasTarget(s, b) && s.energy >= CONFIG.borrowTargetEnergy + CONFIG.nodes.igg.cost) borrowTarget(s, b);
}

/** Spend energy on node levels: the nodes that have killed most first (the busiest stretches), level 2 before 3. */
export function levelUp(s: State) {
  for (let pass = 0; pass < 2; pass++) {
    for (const n of [...s.nodes].filter((x) => nodeLevel(x) === pass + 1).sort((a, b) => (b.kills ?? 0) - (a.kills ?? 0))) levelUpNode(s, n.site);
  }
}

/** How many nodes guard route v. */
export const guardsOn = (s: State, v: VesselId) => s.nodes.filter((x) => guarding(v).some((g) => g.id === x.site)).length;

/** One node on route v, as the scripted player chooses it: its outermost free site; an IgA as every third node, else
 *  IgG aimed at the next of the organ's bacteria that has room, else IgM. */
export function buildOn(s: State, v: VesselId, bugs: BacteriumType[] = organBacteria(s.level)): boolean {
  // the organ's own sites before the far outer ones; the site guarding the most routes first (a fork's stem guards both branches), then the one furthest in
  const covers = (x: M.Site) => (x.stem ? M.routesOf(M.entryOf(x.vessel)).length : 1);
  const site = guarding(v).filter((x) => !nodeAt(s, x.id)).sort((a, b) => Number(b.index >= 0) - Number(a.index >= 0) || covers(b) - covers(a) || b.index - a.index)[0];
  if (!site) return false;
  const aims = bugs.filter((b) => hasTarget(s, b) && aimedAt(s, b) < iggLimit(s, b));
  const want: NodeType = guardsOn(s, v) % 3 === 2 ? 'iga' : aims.length ? 'igg' : 'igm';
  return placeNode(s, site.id, want, want === 'igg' ? [aims[0]] : undefined) || placeNode(s, site.id, 'igm')
    || (want !== 'igg' && placeNode(s, site.id, 'iga')); // an IgA in place of an IgM it can't afford (but it saves up for an IgG)
}

/** Between waves, repair what pathogens have damaged: broken nodes first, then those below `below` of their health,
 *  the most damaged first, while the energy lasts. */
export function repairWorn(s: State, below = 0.6) {
  if (s.phase !== 'prep') return;
  const worn = s.nodes.filter((n) => n.wear && nodeHp(n) < CONFIG.nodeHealth.max * below).sort((a, b) => nodeHp(a) - nodeHp(b));
  for (const n of worn) if (repairCheck(s, n.site).ok) repairNode(s, n.site);
}
