// Where nodes stand, and what that does: snapping to a vessel's wall, the room between nodes, vessel inflammation (too
// many nodes on one vessel bring more pathogens up it), local crowding (nodes close together each lose strength),
// the special places, the vessels' own narrow and wide stretches, and the passing troubles of a wave. Every number is in
// CONFIG.placement. Pure rules: no page. sim.ts asks this file; it never asks sim.ts back.
import { CONFIG, LEVELS, type SpecialKind, type VesselId } from './config';
import * as M from './level';
import type { LymphNode, Pathogen, Spawn, State } from './sim';

const C = CONFIG.placement;
type Vec = { x: number; y: number };
/** The least distance between two nodes, and how far round a node a crowd is counted. */
export const minSpacing = () => C.spacing * C.nodeDiameter;
export const crowdRadius = () => C.congestion.radius * C.nodeDiameter;

// ── Finding a place ──
/** The node that stands too near a place for another (other than `but`, a node being moved), if any. */
export const tooNear = (s: State, site: M.Site, but?: LymphNode): LymphNode | undefined =>
  s.nodes.find((n) => n !== but && M.dist(M.siteById(n.site), site) < minSpacing() - 1e-6);
/** The place a node would snap to from a point on the map: the nearest wall in reach with room for it. When every place in
 *  easy reach is too near a node, the nearest is given all the same, with that node (it is shown as refused). A special place
 *  draws the pointer in from a little further. */
export function snap(s: State, p: Vec, opt: { touch?: boolean; but?: LymphNode; /** How near a wall's place must be (px), if not the usual. */ reach?: number } = {}): { site: M.Site; near?: LymphNode } | null {
  const reach = opt.reach ?? (opt.touch ? C.snapTouch : C.snap); let best: M.Site | null = null, bd = reach, free: M.Site | null = null, fd = reach;
  const others = s.nodes.filter((n) => n !== opt.but).map((n) => M.siteById(n.site)), gap = minSpacing() - 1e-6;
  for (const e of M.ENTRY_IDS) for (const w of M.wallsOf(e)) {
    const d = Math.hypot(w.x - p.x, w.y - p.y);
    if (d < bd) { bd = d; best = w; }
    if (d < fd && others.every((o) => M.dist(o, w) >= gap)) { fd = d; free = w; }
  }
  if (!best) return null;
  if (fd > bd + minSpacing() * 0.75) free = null; // (pointed right at a node: it is that place that is meant, and refused)
  const at = free ?? best;
  if (free) for (const sp of specials()) if (M.dist(sp.site, p) < C.special.reach && others.every((o) => M.dist(o, sp.site) >= gap)) return { site: sp.site };
  return free ? { site: at } : { site: at, near: tooNear(s, at, opt.but) };
}

// ── The crowd round a node: worked out when the nodes change, not every step ──
interface Layout { nodes: LymphNode[]; sites: string[]; crowd: Map<LymphNode, number>; special: Map<LymphNode, Special> }
const layouts = new WeakMap<State, Layout>();
function layout(s: State): Layout {
  const had = layouts.get(s), ns = s.nodes;
  if (had && had.nodes.length === ns.length && had.mapOf === M.VESSELS) { let i = 0; while (i < ns.length && had.nodes[i] === ns[i] && had.sites[i] === ns[i].site) i++; if (i === ns.length) return had; }
  const at = ns.map((n) => M.siteById(n.site)), crowd = new Map<LymphNode, number>(), special = new Map<LymphNode, Special>(), r = crowdRadius();
  ns.forEach((n, i) => crowd.set(n, at.filter((q) => M.dist(q, at[i]) <= r).length));
  // (each special place helps one node: the nearest within its reach)
  for (const sp of specials()) {
    let best = -1, bd = C.special.reach;
    at.forEach((q, i) => { const d = M.dist(q, sp.site); if (d <= bd) { bd = d; best = i; } });
    if (best >= 0) special.set(ns[best], sp);
  }
  const L = { nodes: [...ns], sites: ns.map((n) => n.site), crowd, special, mapOf: M.VESSELS };
  layouts.set(s, L);
  return L;
}
interface Layout { mapOf: typeof M.VESSELS }
/** How many nodes stand round this one, itself counted. */
export const crowdOf = (s: State, n: LymphNode) => layout(s).crowd.get(n) ?? 1;
/** The share of its strength a node keeps in a crowd of this many. */
export const crowdShare = (count: number) => C.congestion.steps.reduce((k, x) => (count >= x.from ? x.share : k), 1);
/** The crowd round a place if a node stood there (`but`: the node that would move to it). */
export const crowdAt = (s: State, site: Vec, but?: LymphNode) => 1 + s.nodes.filter((n) => n !== but && M.dist(M.siteById(n.site), site) <= crowdRadius()).length;
/** The nodes round a place that one more there would weaken, and the share of its strength each would be left with. */
export const weakened = (s: State, site: Vec, but?: LymphNode): { id: number; share: number }[] => s.nodes.flatMap((n) => {
  const at = M.siteById(n.site), now = crowdOf(s, n); if (n === but || M.dist(at, site) > crowdRadius()) return [];
  const share = crowdShare(now + (but && M.dist(M.siteById(but.site), at) <= crowdRadius() ? 0 : 1)); return share < crowdShare(now) ? [{ id: n.id, share }] : [];
});
export interface Room { kind: 'free' | 'crowd' | 'near'; sites: M.Site[] }
/** The walls, cut into stretches by what a node there would meet: room, a crowd that costs it or others strength, or no
 *  room at all (`but`: the node that would move). */
export function roomAlong(s: State, but?: LymphNode): Room[] {
  const out: Room[] = [], last = new Map<string, Room>();
  for (const e of M.ENTRY_IDS) for (const w of M.wallsOf(e)) {
    const kind = tooNear(s, w, but) ? 'near' : crowdShare(crowdAt(s, w, but)) < 1 || weakened(s, w, but).length ? 'crowd' : 'free', row = `${w.vessel}${w.side}`, on = last.get(row), z = on?.sites[on.sites.length - 1];
    if (on && z && on.kind === kind && M.dist(z, w) < 40) on.sites.push(w); else { const n: Room = { kind, sites: [w] }; out.push(n); last.set(row, n); }
  }
  return out;
}

// ── Vessel inflammation (in the code: overload) ──
/** The nodes on one vessel as it enters the map: both walls, both branches of its fork, every kind counted once. */
export const nodesOn = (s: State, entry: VesselId) => s.nodes.reduce((k, n) => k + (M.entryOf(n.vessel) === entry ? 1 : 0), 0);
export const overloadPct = (count: number) => C.overload.reduce((k, x) => (count >= x.from ? x.pct : k), 0);
const ordinary = (x: Spawn) => !CONFIG.pathogens[x.type].boss && x.gut == null;
/** How many more come up a vessel for `base` due and `pct` percent, with what earlier waves left over (hundredths of a pathogen). */
const moreOf = (base: number, pct: number, carry = 0) => (pct ? Math.floor((base * pct + carry) / 100) : 0);
/** A wave with its overloaded vessels' extra pathogens: each vessel's own share of its own, the kinds in their
 *  proportions, each kind's extras following on after its last at that stream's own pace. Never a boss, nor what breaks
 *  out of the gut. `count`: the nodes on each vessel. Returns what is left over, to be carried into the next wave. */
export function overloaded(spawns: Spawn[], count: Partial<Record<VesselId, number>>, carry: Partial<Record<VesselId, number>> = {}): { spawns: Spawn[]; carry: Record<VesselId, number> } {
  const left: Record<VesselId, number> = { ...(carry as Record<VesselId, number>) }, extra: Spawn[] = [];
  for (const e of new Set(spawns.map((x) => M.entryOf(x.vessel)))) {
    const pct = overloadPct(count[e] ?? 0), mine = spawns.filter((x) => M.entryOf(x.vessel) === e && ordinary(x)).sort((a, b) => a.at - b.at);
    if (!pct || !mine.length) continue;
    const more = moreOf(mine.length, pct, carry[e]);
    left[e] = mine.length * pct + (carry[e] ?? 0) - more * 100;
    const kinds = [...new Set(mine.map((x) => x.type))].map((type) => { const of = mine.filter((x) => x.type === type), want = (more * of.length) / mine.length; return { of, n: Math.floor(want), rest: want - Math.floor(want) }; });
    let owed = more - kinds.reduce((k, x) => k + x.n, 0);
    for (const k of [...kinds].sort((a, b) => b.rest - a.rest || b.of.length - a.of.length)) if (owed > 0) { k.n++; owed--; }
    for (const { of, n } of kinds) {
      const last = of[of.length - 1], gaps = of.slice(1).map((x, i) => x.at - of[i].at).filter((g) => g > 0.01).sort((a, b) => a - b), gap = gaps[Math.floor(gaps.length / 2)] ?? 1;
      for (let i = 0; i < n; i++) extra.push({ ...of[Math.floor(((i + 0.5) * of.length) / n)], at: last.at + gap * (i + 1), extra: true });
    }
  }
  return { spawns: [...spawns, ...extra].sort((a, b) => a.at - b.at), carry: left };
}
export const countsOf = (s: State): Record<VesselId, number> => Object.fromEntries(M.ENTRY_IDS.map((e) => [e, nodesOn(s, e)]));
/** The state a vessel is in for the nodes on it, as the player is told it: stable below the table's first step (an empty
 *  vessel too), inflamed from there, severely inflamed from its last. One step's percentage stands in the other's place:
 *  they are never added together. Every node that stands on the vessel counts, working or broken: a broken one still
 *  takes up its place until it is repaired, moved or sold. */
export type Inflammation = 'stable' | 'inflamed' | 'severe';
export const INFLAMMATIONS: readonly Inflammation[] = ['stable', 'inflamed', 'severe'];
export const inflammationOf = (count: number): Inflammation => { const p = overloadPct(count); return !p ? 'stable' : p >= C.overload[C.overload.length - 1].pct ? 'severe' : 'inflamed'; };
/** The nodes on a vessel that a crowd round them weakens now (a different matter from the vessel's own state). */
export const crowdedOn = (s: State, entry: VesselId) => s.nodes.reduce((k, n) => k + (M.entryOf(n.vessel) === entry && crowdShare(crowdOf(s, n)) < 1 ? 1 : 0), 0);
export interface Projection { nodes: number; pct: number; base: number; more: number }
/** What the coming wave brings up each vessel (its bosses left out), and how many more for the nodes on it. `due`: the
 *  wave as it is scheduled; `also`: a vessel one more node would stand on; `less`: one it would leave. */
export function project(s: State, due: Spawn[], also?: VesselId, less?: VesselId): Record<VesselId, Projection> {
  return Object.fromEntries(M.ENTRY_IDS.map((e) => {
    const nodes = nodesOn(s, e) + (also === e ? 1 : 0) - (less === e ? 1 : 0), pct = overloadPct(nodes), base = due.filter((x) => M.entryOf(x.vessel) === e && ordinary(x)).length;
    return [e, { nodes, pct, base, more: base ? moreOf(base, pct, s.overCarry?.[e]) : 0 }];
  }));
}
/** The same for the wave this game is about to fight (set by sim.ts, which knows the schedule). */
export const schedule: { due?: (s: State) => Spawn[] } = {};
export const projected = (s: State, also?: VesselId, less?: VesselId) => project(s, schedule.due?.(s) ?? [], also, less);

// ── The special places ──
export interface Special { kind: SpecialKind; site: M.Site }
const pct = (k: number) => Math.round(Math.abs(k) * 100);
export const SPECIAL: Record<SpecialKind, { name: string; gain: string }> = {
  junction: { name: 'Lymphatic junction', gain: `+${pct(C.special.junction.rate - 1)}% attack speed` },
  reservoir: { name: 'Antibody reservoir', gain: `+${pct(C.special.reservoir.damage - 1)}% damage` },
  germinal: { name: 'Germinal centre', gain: `each wave fought here pays ${pct(C.special.germinal.perWave)}% of its next evolution, up to ${pct(C.special.germinal.most)}%` },
  network: { name: 'Lymphatic network', gain: `+${pct(C.special.network.range - 1)}% range` },
  niche: { name: 'Memory cell niche', gain: `evolving costs ${pct(1 - C.special.niche.cost)}% less` },
};
let known: { of: typeof M.VESSELS; list: Special[]; shape: Stretch[] } | null = null;
export interface Stretch { kind: 'narrow' | 'dilated'; vessel: VesselId; from: number; to: number; stem: boolean }
function anatomy() {
  if (known?.of === M.VESSELS) return known;
  const o = C.organs[M.LEVEL.id] ?? {}, list: Special[] = [], shape: Stretch[] = [];
  for (const [kind, v, share, side] of o.special ?? []) {
    if (!M.VESSELS[v]) continue;
    // the wall nearest where it is put with room for a node there
    const want = M.alongOwn(v, share); let best: M.Site | null = null, bd = Infinity;
    for (const w of M.wallsOf(M.entryOf(v))) { if (w.vessel !== v && !w.stem) continue; const d = Math.abs(w.at - want) + (w.side === side ? 0 : 60); if (d < bd && list.every((x) => M.dist(x.site, w) > 2 * minSpacing())) { bd = d; best = w; } }
    if (best) list.push({ kind, site: best });
  }
  for (const [kind, v, a, b] of o.shape ?? []) if (M.VESSELS[v]) { const from = M.alongOwn(v, a), f = M.forkAt(v), to = Math.min(M.alongOwn(v, b), from < f ? f - 10 : Infinity); shape.push({ kind, vessel: v, from, to, stem: from < f && isFinite(f) }); }
  return (known = { of: M.VESSELS, list, shape });
}
/** This organ's special places, and its vessels' narrow and wide stretches. */
export const specials = () => anatomy().list;
export const stretches = () => anatomy().shape;
/** The special place this node has the good of, or that a place is at. */
export const specialOf = (s: State, n: LymphNode): SpecialKind | undefined => layout(s).special.get(n)?.kind;
export const specialAt = (site: Vec): SpecialKind | undefined => specials().find((x) => M.dist(x.site, site) <= C.special.reach)?.kind;
/** The special place a node set down at `site` would have the good of: one in its reach that no other node stands
 *  nearer (`but`: the node being moved there, which no longer counts where it was). */
export function specialFor(s: State, site: Vec, but?: LymphNode): SpecialKind | undefined {
  for (const sp of specials()) { const d = M.dist(sp.site, site); if (d <= C.special.reach && !s.nodes.some((n) => n !== but && M.dist(M.siteById(n.site), sp.site) < d)) return sp.kind; }
  return undefined;
}
export const rateOf = (s: State, n: LymphNode) => (specialOf(s, n) === 'junction' ? C.special.junction.rate : 1);
export const rangeOf = (s: State, n: LymphNode) => (specialOf(s, n) === 'network' ? C.special.network.range : 1);
/** The share of an evolution's price a node pays where it stands: the niche's, or what it has matured in a germinal
 *  centre, whichever is better (never both). */
export const evolveShare = (s: State, n: LymphNode) => Math.min(1 - (n.matured ?? 0), specialOf(s, n) === 'niche' ? C.special.niche.cost : 1);
/** A wave fought: what stands in a germinal centre matures. */
export function mature(s: State) { for (const n of s.nodes) if (specialOf(s, n) === 'germinal' && (n.level ?? 1) < 3) n.matured = Math.min(C.special.germinal.most, (n.matured ?? 0) + C.special.germinal.perWave); }

// ── The vessels' own shape ──
/** The stretch a pathogen is in, if it is a narrow or a wide one (one on a shared stem is met by both branches' traffic). */
export function stretchAt(p: { vessel: VesselId; s: number }): Stretch | undefined {
  for (const x of stretches()) if (p.s >= x.from && p.s <= x.to && (x.vessel === p.vessel || (x.stem && M.entryOf(x.vessel) === M.entryOf(p.vessel)))) return x;
  return undefined;
}

// ── Passing troubles: a flare-up along a stretch (not the vessel's state for its nodes, above), a biofilm's slime, a
// cytokine storm over a crowd ──
/** `from`, `to`: the wave's seconds it works between (before `from` it is only announced). */
export interface Trouble { kind: 'inflamed' | 'biofilm' | 'storm'; x: number; y: number; r: number; vessel?: VesselId; at?: number; from: number; to: number; by?: number }
export const TROUBLE: Record<Trouble['kind'], { name: string; share: number }> = {
  inflamed: { name: 'Flare-up', share: C.inflamed.share }, biofilm: { name: 'Biofilm', share: C.biofilm.share }, storm: { name: 'Cytokine storm', share: C.storm.share },
};
export const working = (s: State, t: Trouble) => s.phase === 'combat' && s.waveTime >= t.from && s.waveTime < t.to;
/** The troubles a node is in now. */
export const troublesOf = (s: State, n: LymphNode): Trouble[] => { if (!s.troubles?.length) return []; const q = M.siteById(n.site); return s.troubles.filter((t) => working(s, t) && M.dist(t, q) <= t.r); };

// ── What it comes to ──
/** What holds a node back now (1: nothing): wear from the lymph node's leaks, its crowd and passing troubles (each kind
 *  once), never less than the floor all together. */
export function strengthOf(s: State, n: LymphNode): number {
  let k = (n.power ?? 1) * crowdShare(crowdOf(s, n)); const seen = new Set<string>();
  if (s.troubles?.length) for (const t of troublesOf(s, n)) if (!seen.has(t.kind)) { seen.add(t.kind); k *= TROUBLE[t.kind].share; }
  return Math.max(Math.min(C.limits.floor, n.power ?? 1), k);
}
/** Is the organ in enough danger for its nearest nodes to be roused? */
export const lastStand = (s: State) => s.phase === 'combat' && s.heartHp > 0 && s.heartHp <= LEVELS[s.level].hp * C.lastStand.health;
/** What a node's place adds to its damage (1: nothing). */
export function placeBonus(s: State, n: LymphNode): number {
  return (specialOf(s, n) === 'reservoir' ? C.special.reservoir.damage : 1) * (lastStand(s) && M.organClearance(M.siteById(n.site)) <= C.lastStand.near ? C.lastStand.damage : 1);
}
/** The vessels (as they enter the map) a node at this place reaches, and how many px of each. */
export function reached(site: Vec, range: number): Record<VesselId, number> {
  const out: Record<VesselId, number> = {}, r2 = range * range;
  for (const v of M.VESSEL_IDS) {
    const V = M.VESSELS[v], e = M.entryOf(v), first = M.routesOf(e)[0] === v; let n = 0;
    for (let i = 0; i < V.cx.length; i += 2) if ((first || i * 4 > V.fork) && (V.cx[i] - site.x) ** 2 + (V.cy[i] - site.y) ** 2 <= r2) n += 8;
    if (n) out[e] = (out[e] ?? 0) + n;
  }
  return out;
}
/** The pathogens a stretch of slime or heat is under: used by its counters. */
export const inTrouble = (t: Trouble, q: Vec) => M.dist(t, q) <= t.r;
export type { Pathogen };
