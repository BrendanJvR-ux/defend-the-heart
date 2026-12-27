// The map of the current organ: its routes into the organ and the build sites beside them.
// A vessel enters from the map edge; a forked vessel splits into two branches, and each
// branch is its own route (stem + branch points), so the two routes share an identical stem.
// loadLevel() swaps the whole map; the exports are live bindings, so importers always see
// the current organ.
import { pointAt as pathPointAt, projectOnSegment, offsetLine, dist, type Vec } from './geometry';
import { CONFIG, LEVELS, WORLD, OUTER_SITES, type LevelDef, type VesselId } from './config';
import { organShow, ringRoom, SITE_ROOM } from './ring';

export const W = WORLD.w;
export const H = WORLD.h;

/** A route: its corner points (`pts`, `cum`, `length` measure distance along it), and the winding course
 *  everything actually follows, sampled every `STEP` units (`cx`, `cy`, `ca`). */
export interface Vessel { id: VesselId; name: string; label: string; pts: Vec[]; cum: number[]; length: number; cx: Float32Array; cy: Float32Array; ca: Float32Array; fork: number; forkPt: Vec;
  /** How far along it the zoomed-out map's added outer stretch ends (where the organ's own map began). */
  ext: number }

// The vessels wind: corners are rounded off, and a meander (two waves of different length) runs along each one,
// the same along both branches' shared stem, fading out where the vessel meets the organ. The meander is real
// length: a route is measured along its winding course, `WIND` times as long as its corner points (1.5: half as
// long again). Endless stages wind more tightly still.
const STEP = 4, ROUND = 24, MEANDER = 40, FADE = 80;
/** The meander's shape at distance d (corner units): one long, even wave with a faint shorter ripple on it, so a
 *  vessel reads as a winding vessel rather than a zigzag. `q` stretches it (longer q: gentler). */
const wave = (d: number, q: number, phase: number) => 0.86 * Math.sin(d / (27 * q) + phase) + 0.14 * Math.sin(d / (10 * q) + phase * 2);
export const BASE_WIND = 1.5;
/** The vessels are drawn straighter than they are timed: a route winds only `TAME` of its winding (1.5 drawn as 1.25),
 *  and everything travelling along it moves at `pace(route)` of its speed, so crossing it takes as long as ever. */
const TAME = 0.5;
const drawnWind = (wind: number) => 1 + (wind - 1) * TAME;
let WIND = drawnWind(BASE_WIND);
/** Each route's length at its full winding: how far, in time, it really is. */
let TIMED: Record<VesselId, number> = {};
/** How fast things move along a route, as a share of their speed: its drawn length over its full length. */
export const pace = (v: VesselId) => (TIMED[v] ? VESSELS[v].length / TIMED[v] : 1);

/** How tightly the meander must wave (a scale on its wavelengths) for a straight course to come out `wind` times
 *  as long: found once per wind by bisection, then kept. */
const waveScale = new Map<number, number>();
function scaleFor(wind: number): number {
  if (wind <= 1.0001) return Infinity;
  const have = waveScale.get(wind);
  if (have) return have;
  const ratio = (q: number) => {
    let len = 0, py = 0;
    for (let d = 1; d <= 6000; d++) { const y = MEANDER * wave(d, q, 0); len += Math.hypot(1, y - py); py = y; }
    return len / 6000;
  };
  let lo = 0.05, hi = 20;
  for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (ratio(m) > wind) lo = m; else hi = m; }
  waveScale.set(wind, (lo + hi) / 2);
  return (lo + hi) / 2;
}

/** A place a lymph node can stand: against one wall of one vessel. Anywhere along either wall with room will do
 *  (`wallsOf`); its id says where: the vessel, how far along it (px) and the side, "left@412L". */
export interface Site { id: string; vessel: VesselId; index: number; x: number; y: number; anchor: Vec; stem: boolean;
  /** How far along its route (as pathogens measure it) the site's anchor lies, and as a share of the route. */
  at: number; frac: number;
  /** The side of the vessel it stands on, going with the blood (1: left in the id, -1: right). */ side: 1 | -1 }

export let LEVEL_INDEX = 0;
export let LEVEL: LevelDef = LEVELS[0];
/** The organ's centre (kept under its old name: everything flows to it). */
export let HEART: Vec = LEVEL.map.center;
export let HEART_R = 100;
/** Routes into the organ, keyed by route id (what is dilated, travelled and numbered 1–8). */
export let VESSELS: Record<VesselId, Vessel> = {};
export let VESSEL_IDS: VesselId[] = [];
/** Vessels entering the map (what waves name). */
export let ENTRY_IDS: VesselId[] = [];
let ENTRY_OF: Record<VesselId, VesselId> = {};
let FORK_AT: Record<VesselId, number> = {};
let ROUTES_OF: Record<VesselId, VesselId[]> = {};

/** The vessel entering the map that a route belongs to (itself, if unforked). */
export const entryOf = (r: VesselId): VesselId => ENTRY_OF[r] ?? r;
/** Distance along a route at which it forks off its sibling (Infinity if unforked). */
export const forkAt = (r: VesselId): number => FORK_AT[r] ?? Infinity;
/** The routes into the organ from one entry vessel: one, or the two branches of a fork. */
export const routesOf = (entry: VesselId): VesselId[] => ROUTES_OF[entry] ?? [entry];
/** The entry vessel's own definition (name and label for the shared stem). */
export const entryDef = (entry: VesselId) => LEVEL.map.vessels.find((v) => v.id === entry)!;

/** The route to act on when the shared stem of `entry` is clicked: the open one if it is a branch of it, else the first. */
export const routeAtStem = (entry: VesselId, dilated: VesselId | null): VesselId =>
  dilated && entryOf(dilated) === entry ? dilated : routesOf(entry)[0];
export let SITES: Site[] = [];

function build(def: { id: VesselId; name: string; label: string; pts: Vec[]; ext?: number }, entry: VesselId = def.id, fork = Infinity): Vessel {
  const ext0 = def.ext ?? 0;
  const cum0 = [0];
  for (let i = 1; i < def.pts.length; i++) cum0.push(cum0[i - 1] + dist(def.pts[i - 1], def.pts[i]));
  const path = { pts: def.pts, cum: cum0, length: cum0[cum0.length - 1] };
  // the meander's phase comes from the entry vessel, so a forked vessel's two routes share one stem
  let phase = 0; for (const ch of entry) phase = (phase * 31 + ch.charCodeAt(0)) % 997;
  phase = (phase / 997) * Math.PI * 2;
  const q = scaleFor(WIND);
  // corners rounded: the average of the corner path around a point; on a shared stem, only the stem's own
  // points count, so both branches' stems come out exactly the same
  const centre = (d: number, lim: number) => {
    let x = 0, y = 0;
    for (const k of [-1, -0.5, 0, 0.5, 1]) { const p = pathPointAt(path, Math.min(lim, d + k * ROUND)); x += p.x; y += p.y; }
    return { x: x / 5, y: y / 5 };
  };
  const at = (d: number) => {
    const lim = d <= fork ? fork : Infinity;
    const a = centre(d - 6, lim), b = centre(Math.min(lim, d + 6), lim), m = centre(d, lim);
    const ang = Math.atan2(b.y - a.y, b.x - a.x);
    // (where the vessels run on into the organ's picture, the lungs', they straighten out sooner, so they enter cleanly)
    // (measured from where the organ's own map began, so the added outer stretch leaves the rest winding as it did)
    const k = isFinite(q) ? MEANDER * Math.min(1, (path.length - d) / (LEVEL.intoOrgan ? FADE * 2.5 : FADE)) * wave(d - ext0, q, phase) : 0;
    return { x: m.x - Math.sin(ang) * k, y: m.y + Math.cos(ang) * k };
  };
  // walk the winding course finely, measuring it: that measure is how far along the route anything is
  // (the fork itself is one of the points walked, so the stem's measure ends exactly there on both branches)
  const ds: number[] = [];
  for (let d = 0; d < path.length; d++) ds.push(d);
  ds.push(path.length);
  if (isFinite(fork) && !ds.includes(fork)) { ds.push(fork); ds.sort((x, y) => x - y); }
  if (ext0 > 0 && !ds.includes(ext0)) { ds.push(ext0); ds.sort((x, y) => x - y); }
  const fine: Vec[] = [], arc: number[] = [];
  let len = 0, forkS = Infinity, extS = 0;
  for (const d of ds) {
    const p = at(d);
    if (fine.length) len += dist(fine[fine.length - 1], p);
    fine.push(p); arc.push(len);
    if (d === fork) forkS = len;
    if (d === ext0) extS = len;
  }
  const length = arc[arc.length - 1];
  const n = Math.floor(length / STEP) + 2;
  const cx = new Float32Array(n), cy = new Float32Array(n), ca = new Float32Array(n);
  for (let i = 0, j = 0; i < n; i++) {
    const want = Math.min(length, i * STEP);
    while (j < arc.length - 2 && arc[j + 1] < want) j++;
    const t = (want - arc[j]) / (arc[j + 1] - arc[j] || 1);
    cx[i] = fine[j].x + (fine[j + 1].x - fine[j].x) * t; cy[i] = fine[j].y + (fine[j + 1].y - fine[j].y) * t;
  }
  // the fork point itself, so a point on the stem never blends with either branch
  const forkPt = isFinite(fork) ? at(fork) : { x: 0, y: 0 };
  for (let i = 0; i < n; i++) { const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1); ca[i] = Math.atan2(cy[b] - cy[a], cx[b] - cx[a]); }
  // the corner points keep their own cumulative lengths, scaled to the course's, for placing things roughly along them
  const k = length / (path.length || 1);
  return { ...def, cum: cum0.map((c) => c * k), length, cx, cy, ca, fork: forkS, forkPt, ext: extS };
}

/** Where on a route's winding course a point `s` along it lies, and which way the vessel runs there. */
export function pointAt(v: Vessel, s: number): Vec & { angle: number } {
  const c = Math.max(0, Math.min(v.length, s)), u = c / STEP, i = Math.min(v.cx.length - 2, Math.floor(u)), t = u - i;
  if (c <= v.fork && (i + 1) * STEP > v.fork) {
    const k = (c - i * STEP) / (v.fork - i * STEP || 1);
    return { x: v.cx[i] + (v.forkPt.x - v.cx[i]) * k, y: v.cy[i] + (v.forkPt.y - v.cy[i]) * k, angle: v.ca[i] };
  }
  return { x: v.cx[i] + (v.cx[i + 1] - v.cx[i]) * t, y: v.cy[i] + (v.cy[i + 1] - v.cy[i]) * t, angle: t < 0.5 ? v.ca[i] : v.ca[i + 1] };
}
/** A line alongside a vessel's own course, `off` from its middle (the sign says which side), from `from` to `to` along
 *  it: the points of it, which cut the corner inside a sharp bend and never fold back through the vessel
 *  (geometry.ts). For what is drawn along a vessel's walls. */
export function besideVessel(v: Vessel, off: number, from = 0, to = v.length): Vec[] {
  return offsetLine((d) => pointAt(v, d), off, from, to);
}

/** The nearest point of a route's winding course to `p`: how far along the route, and how far away. */
export function nearestOnVessel(v: Vessel, p: Vec): { s: number; d: number } {
  // a coarse pass over every 4th sample finds the stretch, then the samples round it are projected onto exactly
  const n = v.cx.length;
  let bi = 0, bd = Infinity;
  for (let i = 0; i < n; i += 4) { const d = (v.cx[i] - p.x) ** 2 + (v.cy[i] - p.y) ** 2; if (d < bd) { bd = d; bi = i; } }
  let best = { s: 0, d: Infinity };
  for (let i = Math.max(1, bi - 6); i <= Math.min(n - 1, bi + 6); i++) {
    const pr = projectOnSegment(p, { x: v.cx[i - 1], y: v.cy[i - 1] }, { x: v.cx[i], y: v.cy[i] });
    if (pr.d < best.d) best = { s: Math.min(v.length, (i - 1 + pr.t) * STEP), d: pr.d };
  }
  return best;
}

/** Roughly how far a point is outside the organ (negative inside). */
export function organClearance(p: Vec): number {
  const { center, rx, ry } = LEVEL.map;
  const dx = (p.x - center.x) / rx, dy = (p.y - center.y) / ry;
  return (Math.hypot(dx, dy) - 1) * Math.min(rx, ry);
}

const SITE_OFFSET = 100;

/** Endless stages add build sites between the usual ones, in this order (each lands on whichever side of its
 *  vessel has room, or is left out where there is none). */
const EXTRA_FRACTIONS = [0.425, 0.575, 0.275, 0.725, 0.125, 0.875];
let FRACTIONS: number[] = [];

function makeSites(): Site[] {
  const out: Site[] = [];
  for (const v of VESSEL_IDS) {
    const ves = VESSELS[v];
    const first = routesOf(entryOf(v))[0] === v;
    // the organ's own sites, measured along the stretch it always had (from the end of the added outer stretch), and
    // the outer stretch's own few before them (indexed below 0, so the organ's keep their names)
    const own = ves.length - ves.ext;
    const wants = [...OUTER_SITES.map((g, k) => ({ want: ves.ext * g, index: k - OUTER_SITES.length, f: (ves.ext * g) / ves.length, id: `${v}-o${k}` })),
      ...FRACTIONS.map((f, index) => ({ want: ves.ext + own * f, index, f, id: `${v}-${index}` }))];
    // and one spot more on every vessel: the first of these places along it with room (the middle of its widest gap
    // first), indexed after the rest so the usual sites keep their names
    const sorted = [...FRACTIONS].sort((a, b) => a - b), gaps = sorted.slice(1).map((f, i) => ({ mid: (f + sorted[i]) / 2, w: f - sorted[i] })).sort((a, b) => b.w - a.w);
    const spare = [...gaps.map((g) => g.mid), 0.1, 0.9, 0.3, 0.7, 0.5, 0.25, 0.75, 0.15, 0.85, 0.45, 0.55, 0.65, 0.35, ...Array.from({ length: 19 }, (_, i) => 0.05 + i * 0.05)];
    const extra = FRACTIONS.length;
    const tryPlace = ({ want, index, f, id }: { want: number; index: number; f: number; id: string }): boolean => {
      const stemWanted = isFinite(forkAt(v)) && want < forkAt(v);
      // a stem site is shared by both branches: only the first branch makes it
      if (stemWanted && !first) return false;
      // just past a fork the two branches' sites crowd each other: where there is no room, a little further along
      const shifts = isFinite(forkAt(v)) && !stemWanted && want - forkAt(v) < 160 ? [0, 50, 100] : [0];
      for (let k = 0; k < shifts.length; k++) {
        const shift = shifts[k];
        const d = want + shift, stem = isFinite(forkAt(v)) && d < forkAt(v);
        if (d <= 0 || d >= ves.length || stem !== stemWanted) continue;
        const a = pathPointAt(ves, d), on = pointAt(ves, d);
        // try both sides; keep the one with the most room from the organ and other vessels, inside the map
        let best: Site | null = null, bestScore = -Infinity;
        for (const side of [1, -1]) {
          for (const extra of [0, 20, -14, -26]) {
            const off = SITE_OFFSET + extra;
            const p = { x: a.x - Math.sin(a.angle) * off * side, y: a.y + Math.cos(a.angle) * off * side };
            if (p.x < 50 || p.x > W - 50 || p.y < 50 || p.y > H - 50) continue;
            let clear = organClearance(p) - 70;
            for (const o of VESSEL_IDS) clear = Math.min(clear, nearestOnVessel(VESSELS[o], p).d - (entryOf(o) === entryOf(v) ? 50 : 70));
            for (const s of out) clear = Math.min(clear, dist(p, s) - 64);
            const score = clear - Math.abs(extra) * 0.5;
            if (clear > 0 && score > bestScore) { bestScore = score; best = { id, vessel: v, index, x: p.x, y: p.y, anchor: { x: on.x, y: on.y }, stem, at: d, frac: f, side: side as 1 | -1 }; }
          }
        }
        if (best) { out.push(best); return true; }
      }
      return false;
    };
    wants.forEach((w) => tryPlace(w));
    // (the one spot more that every vessel had is gone since 2026-12-23: fewer places to build; an endless stage's
    // extra sites are part of FRACTIONS and stay)
    void spare; void extra;
  }
  // list order (the panel's "Place by list"): each vessel's outermost site, then each vessel's next, and so on
  return out.sort((a, b) => a.index - b.index || VESSEL_IDS.indexOf(a.vessel) - VESSEL_IDS.indexOf(b.vessel));
}

// ── The walls: every place a node can stand ──
/** The places nodes stood at before free placement (100 px from the vessel's middle). The organ is drawn as large as they
 *  leave room for, as it always was; and how large that is. */
export let SPOTS: Site[] = [];
export let SHOW = 1;
/** Every vessel's middle line, filed by the square of the map it passes (cleared with the map). */
let lanes: Map<number, number[]> | null = null;
const CELL = 64, cellOf = (x: number, y: number) => Math.floor(x / CELL) * 1000 + Math.floor(y / CELL);
/** Is a point nearer than `r` (64 at most) to any vessel's middle? */
function inLumen(p: Vec, r: number): boolean {
  if (!lanes) { lanes = new Map(); for (const v of VESSEL_IDS) { const V = VESSELS[v]; for (let i = 0; i < V.cx.length; i++) { const k = cellOf(V.cx[i], V.cy[i]), a = lanes.get(k); if (a) a.push(V.cx[i], V.cy[i]); else lanes.set(k, [V.cx[i], V.cy[i]]); } } }
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
    const a = lanes.get(cellOf(p.x + i * CELL, p.y + j * CELL)); if (!a) continue;
    for (let k = 0; k < a.length; k += 2) if ((a[k] - p.x) ** 2 + (a[k + 1] - p.y) ** 2 < r * r) return true;
  }
  return false;
}
let WALLS: Record<VesselId, Site[]> = {};
let walls = new Map<string, Site | null>();
const keptOf = new WeakMap<LevelDef, Map<string, { walls: Record<VesselId, Site[]>; byId: Map<string, Site | null>; sites: Site[] }>>();
/** The place against the wall of route `v`, `at` px along it, on one side: null where there is no room for a node (in a
 *  lumen, this vessel's or another's; in or at the organ; off the map; where a vessel enters or ends). On a fork's
 *  shared stem only the first branch has places, so a stem is one vessel. */
function wallAt(v: VesselId, at: number, side: 1 | -1): Site | null {
  const ves = VESSELS[v], P = CONFIG.placement, K = P.clear;
  if (!ves || at < 0 || at < Math.min(K.entry, ves.length / 3) || at > ves.length - K.end) return null;
  const forked = isFinite(ves.fork), stem = forked && at <= ves.fork;
  if (stem && routesOf(entryOf(v))[0] !== v) return null;
  const q = pointAt(ves, at), nx = -Math.sin(q.angle) * side, ny = Math.cos(q.angle) * side;
  for (const off of P.offsets) {
    const p = { x: q.x + nx * off, y: q.y + ny * off };
    if (p.x < K.edge || p.y < K.edge || p.x > W - K.edge || p.y > H - K.edge || organClearance(p) < K.organ || ringRoom(LEVEL, SHOW, [p]) < SITE_ROOM) continue;
    if (inLumen(p, K.lumen)) continue;
    return { id: `${v}@${at}${side === 1 ? 'L' : 'R'}`, vessel: v, index: at >= ves.ext ? 0 : -1, x: p.x, y: p.y, anchor: { x: q.x, y: q.y }, stem, at, frac: at / ves.length, side };
  }
  return null;
}
/** Every place along one vessel, as it enters the map (both branches of a fork, its stem once), a step of 4 px apart.
 *  Worked out once for a map. */
export function wallsOf(entry: VesselId): Site[] {
  return WALLS[entry] ??= routesOf(entry).flatMap((v) => {
    const out: Site[] = [];
    for (let at = 0; at <= VESSELS[v].length; at += STEP) for (const side of [1, -1] as const) { const w = siteById(`${v}@${at}${side === 1 ? 'L' : 'R'}`); if (w) out.push(w); }
    return out;
  });
}
/** A place by its id: one along a wall, or one of the named ones (SITES) that saves, replays and shared defences from
 *  before free placement use. Undefined if there is no such place on this map. */
export function siteById(id: string): Site {
  const named = marks?.get(id); if (named) return named;
  let w = walls.get(id);
  if (w === undefined) {
    const m = /^(\w+)@(\d{1,5})([LR])$/.exec(id), at = Number(m?.[2]);
    w = m && at % STEP === 0 && String(at) === m[2] && Object.hasOwn(VESSELS, m[1]) ? wallAt(m[1], at, m[3] === 'L' ? 1 : -1) : null;
    if (walls.size < 20000) walls.set(id, w);
  }
  return w!;
}
let marks: Map<string, Site> | null = null;
/** The named places brought in to the walls: each to the nearest place on its own route with room beside the others. They
 *  are where the free nodes start, what the tutorial points at, and what an older save's nodes stand on: not a limit. */
function toWalls(old: Site[]): Site[] {
  const out: Site[] = [], gap = CONFIG.placement.spacing * CONFIG.placement.nodeDiameter;
  for (const x of old) {
    let best: Site | null = null, bd = Infinity;
    // (where a stretch has no room left for one more at the full spacing, a little nearer: no name is ever lost)
    for (let room = gap; !best && room > 0; room -= 12) for (const w of wallsOf(entryOf(x.vessel))) {
      if (w.vessel !== x.vessel || w.stem !== x.stem) continue;
      const d = dist(w, x) + (w.side === x.side ? 0 : 40);
      if (d < bd && out.every((o) => dist(o, w) >= room)) { bd = d; best = w; }
    }
    if (best) out.push({ ...best, id: x.id, index: x.index });
  }
  marks = new Map(out.map((x) => [x.id, x]));
  return out;
}

/** Switch the map to another organ. `wind`: how many times longer than its corner points each route runs (endless
 *  stages wind more); `extraSites`: how many more named places each vessel has (endless stages: a node may stand anywhere, but older games name these). */
export function loadLevel(index: number, opts: { wind?: number; extraSites?: number } = {}) {
  const wind = opts.wind ?? BASE_WIND;
  WIND = drawnWind(wind);
  FRACTIONS = [...LEVELS[Math.max(0, Math.min(LEVELS.length - 1, index))].map.siteFractions, ...EXTRA_FRACTIONS.slice(0, Math.max(0, opts.extraSites ?? 0))];
  LEVEL_INDEX = Math.max(0, Math.min(LEVELS.length - 1, index));
  LEVEL = LEVELS[LEVEL_INDEX];
  HEART = LEVEL.map.center;
  HEART_R = Math.min(LEVEL.map.rx, LEVEL.map.ry);
  // the build sites stand where they would beside the vessels at their full winding (so straightening the drawing
  // leaves every site where it was); each is then tethered to the nearest point of its vessel as drawn
  const drawn = WIND; WIND = wind;
  buildVessels();
  SITES = makeSites();
  TIMED = Object.fromEntries(VESSEL_IDS.map((v) => [v, VESSELS[v].length]));
  WIND = drawn;
  buildVessels();
  SITES = SITES.map((x) => {
    const ves = VESSELS[x.vessel], near = nearestOnVessel(ves, x), q = pointAt(ves, near.s);
    return { ...x, anchor: { x: q.x, y: q.y }, at: near.s, frac: near.s / ves.length };
  });
  // (the places along the walls are worked out once for a map, and kept for the last few)
  SPOTS = SITES; SHOW = organShow(LEVEL, SPOTS); lanes = null;
  let kept = keptOf.get(LEVEL); if (!kept) keptOf.set(LEVEL, (kept = new Map()));
  const key = `${wind}:${opts.extraSites ?? 0}`, had = kept.get(key);
  WALLS = had?.walls ?? {}; walls = had?.byId ?? new Map(); marks = null;
  if (had) { SITES = had.sites; marks = new Map(SITES.map((x) => [x.id, x])); }
  else { SITES = toWalls(SITES); kept.set(key, { walls: WALLS, byId: walls, sites: SITES }); if (kept.size > 4) kept.delete(kept.keys().next().value!); }
  GUT = LEVEL.gut ? makeGut(LEVEL.gut.courses) : null;
}

/** The liver's gut, behind the map: its looping courses as drawn, and the places it passes under a vessel, where
 *  bacteria can break out onto it (a point on a shared stem is given once, on the first branch). */
export let GUT: { courses: Vec[][]; spots: { vessel: VesselId; s: number }[] } | null = null;
/** How far from a vessel's middle the gut must pass to count as passing under it. */
const GUT_NEAR = 14;
/** Crossings no nearer the edge, nor the organ, than these shares of a route. */
export const GUT_SPAN = [0.12, 0.55] as const;
/** The gut's courses as drawn, from its corner points: walked in 4-pixel steps, smoothed, then looped from side to
 *  side like the small bowel. */
export function gutCourses(defs: Vec[][]): Vec[][] {
  return defs.map((c) => {
    const pts: Vec[] = [];
    for (let i = 0; i < c.length - 1; i++) { const n = Math.ceil(dist(c[i], c[i + 1]) / 4); for (let j = 0; j < n; j++) pts.push({ x: c[i].x + ((c[i + 1].x - c[i].x) * j) / n, y: c[i].y + ((c[i + 1].y - c[i].y) * j) / n }); }
    pts.push(c[c.length - 1]);
    const at = (i: number) => pts[Math.max(0, Math.min(pts.length - 1, i))];
    const sm = pts.map((_, i) => { let x = 0, y = 0; for (let k = -15; k <= 15; k++) { x += at(i + k).x; y += at(i + k).y; } return { x: x / 31, y: y / 31 }; });
    let len = 0;
    return sm.map((p, i) => {
      if (i) len += dist(sm[i - 1], p);
      const a = sm[Math.min(sm.length - 1, i + 1)], b = sm[Math.max(0, i - 1)], ang = Math.atan2(a.y - b.y, a.x - b.x), w = Math.sin(len / 38) * 22;
      return { x: p.x - Math.sin(ang) * w, y: p.y + Math.cos(ang) * w };
    });
  });
}
function makeGut(defs: Vec[][]) {
  const courses = gutCourses(defs);
  const spots: { vessel: VesselId; s: number; d: number }[] = [];
  for (const v of VESSEL_IDS) {
    const ves = VESSELS[v], first = routesOf(entryOf(v))[0] === v;
    for (const c of courses) for (const p of c) {
      const near = nearestOnVessel(ves, p), f = near.s / ves.length;
      if (near.d > GUT_NEAR || f < GUT_SPAN[0] || f > GUT_SPAN[1]) continue;
      // on a shared stem, only the first branch keeps it
      if (near.s < forkAt(v) && !first) continue;
      // the closest point of each crossing
      const same = spots.find((x) => x.vessel === v && Math.abs(x.s - near.s) < 40);
      if (!same) spots.push({ vessel: v, s: near.s, d: near.d }); else if (near.d < same.d) { same.s = near.s; same.d = near.d; }
    }
  }
  return { courses, spots: spots.map(({ vessel, s }) => ({ vessel, s })) };
}

function buildVessels() {
  VESSELS = {}; VESSEL_IDS = []; ENTRY_IDS = []; ENTRY_OF = {}; FORK_AT = {}; ROUTES_OF = {};
  for (const v of LEVEL.map.vessels) {
    ENTRY_IDS.push(v.id);
    if (!v.fork) { VESSELS[v.id] = build(v); VESSEL_IDS.push(v.id); continue; }
    // the fork, measured along the stem's corner points (the builder measures the winding course from there)
    let stemCorners = 0; for (let i = 1; i < v.pts.length; i++) stemCorners += dist(v.pts[i - 1], v.pts[i]);
    ROUTES_OF[v.id] = v.fork.branches.map((b) => b.id);
    for (const b of v.fork.branches) {
      VESSELS[b.id] = build({ id: b.id, name: b.name, label: b.label, pts: [...v.pts, ...b.pts], ext: v.ext }, v.id, stemCorners);
      VESSEL_IDS.push(b.id); ENTRY_OF[b.id] = v.id; FORK_AT[b.id] = VESSELS[b.id].fork;
    }
  }
}
loadLevel(0);


/** The zoomed-out map adds an outer stretch to every route: the organ's rules (its acid, its filtration, jumps and
 *  wounds) keep to the stretch the organ always had. Its length, the point a share `f` of the way along it, and how
 *  far along it a point `s` of the route lies (a share; negative out on the added stretch). */
export const ownLength = (v: VesselId) => VESSELS[v].length - VESSELS[v].ext;
export const alongOwn = (v: VesselId, f: number) => VESSELS[v].ext + f * ownLength(v);
export const ownShare = (v: VesselId, s: number) => (s - VESSELS[v].ext) / (ownLength(v) || 1);

/** How long the route up an organ's vessel is (its first branch, for a fork), at the campaign's winding, without
 *  loading that organ's map. Kept once measured. */
const lengths = new Map<string, number>();
export function entryLength(level: number, entry: VesselId): number {
  const key = `${level}:${entry}`;
  if (!lengths.has(key)) {
    const v = LEVELS[level].map.vessels.find((x) => x.id === entry);
    if (!v) return 0;
    const saved = WIND; WIND = BASE_WIND;
    const b = v.fork?.branches[0];
    let corners = 0; for (let i = 1; i < v.pts.length; i++) corners += dist(v.pts[i - 1], v.pts[i]);
    lengths.set(key, b ? build({ id: b.id, name: b.name, label: b.label, pts: [...v.pts, ...b.pts], ext: v.ext }, v.id, corners).length : build(v).length);
    WIND = saved;
  }
  return lengths.get(key)!;
}

/** A suggested place along its route, for the list a keyboard can use: "place 2 of 5, far out". */
export function siteLabel(site: Site): string {
  const mine = SITES.filter((x) => x.vessel === site.vessel).sort((a, b) => a.at - b.at), n = mine.length, pos = mine.indexOf(site) + 1;
  const where = site.frac <= 0.34 ? 'far out' : site.frac <= 0.67 ? 'midway' : 'near the organ';
  return `place ${pos} of ${n}, ${where}`;
}

export { dist };
export type { Vec };

