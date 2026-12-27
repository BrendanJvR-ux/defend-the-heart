// The scripted defender: how a sensible player builds lymph nodes and sends cells up the vessels. The balance tests
// drive games with it, and in Attack mode it runs the organ the player is attacking.
import { CONFIG, type BacteriumType, type NodeType, type VesselId } from './config';
import * as M from './level';
import { organBacteria } from './career';
import { covers, placeNode, hasTarget, aimedAt, iggLimit, borrowTarget, levelUpNode, nodeLevel, type State } from './sim';
import * as Place from './placement';

// ── Where to build ──
/** Does a node at this place guard route r: on it, or on its fork's shared stem? */
export const guards = (x: M.Site, r: VesselId) => x.vessel === r || (x.stem && M.entryOf(x.vessel) === M.entryOf(r));
/** The places looked at: every wall, a step of 20 px apart (worked out once for a map). */
const thinned = new WeakMap<object, Map<VesselId, M.Site[]>>(), seen = new WeakMap<object, Map<string, { own: number; other: number }>>();
const cached = <K, V>(of: WeakMap<object, Map<K, V>>, key: K, make: () => V): V => { let m = of.get(M.VESSELS); if (!m) of.set(M.VESSELS, (m = new Map())); let v = m.get(key); if (v === undefined) m.set(key, (v = make())); return v; };
export const placesOn = (entry: VesselId) => cached(thinned, entry, () => [...M.wallsOf(entry).filter((w) => w.at % 20 === 0), ...Place.specials().filter((x) => M.entryOf(x.site.vessel) === entry && x.site.at % 20 !== 0).map((x) => x.site)]);
/** How far a pathogen walks in a node's reach (px): on its own vessel, whichever branch it takes, and on the others. */
function exposure(x: M.Site, range: number) {
  return cached(seen, `${x.id}/${range}`, () => {
    const e = M.entryOf(x.vessel), r2 = range * range; let own = 0, other = 0;
    for (const v of M.VESSEL_IDS) { const V = M.VESSELS[v]; let n = 0; for (let i = 0; i < V.cx.length; i += 3) if ((V.cx[i] - x.x) ** 2 + (V.cy[i] - x.y) ** 2 <= r2) n += 12; const q = n / M.routesOf(M.entryOf(v)).length; if (M.entryOf(v) === e) own += q; else other += q; }
    return { own, other };
  });
}
const ATTACKS: NodeType[] = ['igm', 'igg', 'ige'];
/** How good a place is for this kind of node: the length of vessel it reaches, a little more for one further in, less
 *  where nodes already crowd; an IgA upstream of the others; an IgD among the nodes that hurt; a special place's gain. */
export function worth(s: State, x: M.Site, type: NodeType): number {
  if (type === 'igd') { const near = s.nodes.filter((n) => ATTACKS.includes(n.type) && M.dist(M.siteById(n.site), x) <= CONFIG.nodes.igd.range).length; return near * 100 * Place.crowdShare(Place.crowdAt(s, x)) - Place.crowdAt(s, x) * 8; }
  const q = exposure(x, CONFIG.nodes[type].range), crowd = Place.crowdAt(s, x), sp = Place.specialAt(x);
  let k = (q.own + 0.4 * q.other) * Place.crowdShare(crowd) * (1 + 0.6 * (x.frac - 0.5));
  if (sp && !s.nodes.some((n) => Place.specialOf(s, n) === sp)) k *= sp === 'reservoir' && ATTACKS.includes(type) ? 1.2 : sp === 'junction' ? 1.15 : sp === 'network' ? 1.1 : 1.05;
  // helpers (a slow, a mark) work for what hits just after them: a little upstream of it, in reach of the same stretch
  const helper = !ATTACKS.includes(type), mates = s.nodes.filter((n) => ATTACKS.includes(n.type) === helper && n.type !== 'igd' && M.entryOf(n.vessel) === M.entryOf(x.vessel)).map((n) => M.siteById(n.site));
  if (mates.length) k *= 1 + 0.8 * Math.max(...mates.map((q) => { const ahead = helper ? q.at - x.at : x.at - q.at; return M.dist(q, x) > 300 ? 0 : ahead < -60 ? 0.3 : ahead <= 180 ? 1 : 0.5; }));
  // what the neighbours would lose by it
  for (const n of s.nodes) if (M.dist(M.siteById(n.site), x) <= Place.crowdRadius()) { const c = Place.crowdOf(s, n); k -= 250 * (Place.crowdShare(c) - Place.crowdShare(c + 1)); }
  return k;
}
/** The best free place for a node of this kind on route `v` (`whole`: anywhere on its vessel): undefined if there is none. */
export function bestPlace(s: State, v: VesselId, type: NodeType = 'igm', whole = false): M.Site | undefined {
  let best: M.Site | undefined, bw = -Infinity;
  for (const x of placesOn(M.entryOf(v))) {
    if ((!whole && !guards(x, v)) || Place.tooNear(s, x)) continue;
    const w = worth(s, x, type); if (w > bw) { bw = w; best = x; }
  }
  return best;
}
/** How many nodes a sensible player puts on one vessel: up to the overload, or two past it where it divides (a stretch
 *  of each branch to hold); after that the energy is better spent on what stands there. */
export const enough = (s: State, v: VesselId) => Place.nodesOn(s, M.entryOf(v)) >= CONFIG.placement.overload[0].from - 1 + (M.routesOf(M.entryOf(v)).length > 1 ? 2 : 0);

/** Summed health of the pathogens on a route that are past 65% of the way in (where the cells meet them). */
export const danger = (s: State, v: VesselId) => s.pathogens.filter((p) => p.hp > 0 && covers(v, p) && p.s > M.alongOwn(v, 0.65)).reduce((a, p) => a + p.hp, 0);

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
  // every vessel has its nodes: the energy goes on levels instead
  if (M.VESSEL_IDS.every((v) => enough(s, v))) levelUp(s);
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
export const guardsOn = (s: State, v: VesselId) => s.nodes.filter((n) => guards(M.siteById(n.site), v)).length;

/** One node on route v, as the scripted player chooses it, at the best place there is: an IgA as every third node, else
 *  IgG aimed at the next of the organ's bacteria that has room, else IgM. `past`: build on past `enough`. */
export function buildOn(s: State, v: VesselId, bugs: BacteriumType[] = organBacteria(s.level), past = false): boolean {
  if (!past && enough(s, v)) return false;
  const aims = bugs.filter((b) => hasTarget(s, b) && aimedAt(s, b) < iggLimit(s, b));
  const want: NodeType = guardsOn(s, v) % 3 === 2 ? 'iga' : aims.length ? 'igg' : 'igm', site = bestPlace(s, v, want);
  if (!site) return false;
  return placeNode(s, site.id, want, want === 'igg' ? [aims[0]] : undefined) || placeNode(s, site.id, 'igm')
    || (want !== 'igg' && placeNode(s, site.id, 'iga')); // an IgA in place of an IgM it can't afford (but it saves up for an IgG)
}
