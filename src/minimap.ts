import type { VesselId } from './config';
import * as map from './level';
import { W, H } from './level';

/** The small map is the big one cut into a grid of tiles: each tile a vessel runs through is a block of that vessel,
 *  so the blocks lie where the vessels really run. */
export const COLS = 20, ROWS = 12;
export const TILE_W = W / COLS, TILE_H = H / ROWS;

/** One block: its grid cell, the route it belongs to and the entry vessel. A block on a fork's shared stem belongs to
 *  both branches (`stem`); tapping it acts on the open branch, or the first. */
export interface MiniTile { c: number; r: number; v: VesselId; entry: VesselId; stem: boolean }

let cacheKey = '', cache: MiniTile[] = [], byCell = new Map<number, MiniTile>();

/** Inside the organ's outline (the blocks stop at its edge). */
const inOrgan = (x: number, y: number) => ((x - map.HEART.x) / map.LEVEL.map.rx) ** 2 + ((y - map.HEART.y) / map.LEVEL.map.ry) ** 2 < 1;

/** The small map's blocks: every grid cell a route's course passes through. Where two routes share a cell, the one
 *  that runs through it longest takes it. */
export function miniTiles(): MiniTile[] {
  const key = `${map.LEVEL_INDEX}|${map.VESSEL_IDS.join(',')}|${map.VESSEL_IDS.map((v) => map.VESSELS[v].length.toFixed(0)).join(',')}`;
  if (key === cacheKey) return cache;
  // how far each route (or stem) runs through each cell
  const runs = new Map<number, Map<string, number>>();
  for (const v of map.VESSEL_IDS) {
    const ves = map.VESSELS[v], f = map.forkAt(v), entry = map.entryOf(v), first = map.routesOf(entry)[0] === v;
    for (let s = 0; s <= ves.length; s += 6) {
      const stem = isFinite(f) && s < f;
      if (stem && !first) continue; // a shared stem is walked once
      const p = map.pointAt(ves, s);
      if (inOrgan(p.x, p.y)) continue;
      const c = Math.floor(p.x / TILE_W), r = Math.floor(p.y / TILE_H);
      if (c < 0 || c >= COLS || r < 0 || r >= ROWS) continue;
      const cell = r * COLS + c, who = stem ? `stem:${v}` : v;
      const m = runs.get(cell) ?? new Map<string, number>();
      m.set(who, (m.get(who) ?? 0) + 1); runs.set(cell, m);
    }
  }
  const out: MiniTile[] = [];
  byCell = new Map();
  for (const [cell, m] of runs) {
    const [who] = [...m.entries()].sort((a, b) => b[1] - a[1])[0];
    const stem = who.startsWith('stem:'), v = (stem ? who.slice(5) : who) as VesselId;
    const t: MiniTile = { c: cell % COLS, r: Math.floor(cell / COLS), v, entry: map.entryOf(v), stem };
    out.push(t); byCell.set(cell, t);
  }
  cacheKey = key; cache = out;
  return out;
}

/** Where each route's number goes: on one of its own blocks, partway out along it (past any fork). */
let labelsFor: MiniTile[] | null = null, labels: { v: VesselId; c: number; r: number }[] = [];
export function miniLabels(): { v: VesselId; c: number; r: number }[] {
  if (labelsFor === miniTiles()) return labels;
  labelsFor = cache;
  return labels = map.VESSEL_IDS.map((v) => {
    const ves = map.VESSELS[v], f = map.forkAt(v), from = isFinite(f) ? f : 0;
    for (const k of [0.35, 0.5, 0.2, 0.65, 0.1, 0.8, 0.9]) {
      const t = miniTileOf(map.pointAt(ves, from + (ves.length - from) * k));
      if (t && t.v === v && !t.stem) return { v, c: t.c, r: t.r };
    }
    return null;
  }).filter((x): x is { v: VesselId; c: number; r: number } => !!x);
}

/** The block under a point of the small map, or the nearest one within a tile and a half. */
export function miniTileAt(p: { x: number; y: number }): MiniTile | null {
  miniTiles();
  const hit = byCell.get(Math.floor(p.y / TILE_H) * COLS + Math.floor(p.x / TILE_W));
  if (hit) return hit;
  let best: MiniTile | null = null, bd = 1.5;
  for (const t of cache) {
    const d = Math.hypot(t.c + 0.5 - p.x / TILE_W, t.r + 0.5 - p.y / TILE_H) - 0.5;
    if (d < bd) { bd = d; best = t; }
  }
  return best;
}

/** The route a tap on the small map acts on: the block's route, or on a shared stem the open branch (else the first). */
export function miniRouteAt(p: { x: number; y: number }, open: VesselId[]): VesselId | null {
  const t = miniTileAt(p);
  if (!t) return null;
  return t.stem ? map.routeAtStem(t.entry, open.find((r) => map.entryOf(r) === t.entry) ?? null) : t.v;
}

/** The block a point of the big map lies in, if any (for marking pathogens and cells on it). */
export function miniTileOf(p: { x: number; y: number }): MiniTile | null {
  miniTiles();
  return byCell.get(Math.floor(p.y / TILE_H) * COLS + Math.floor(p.x / TILE_W)) ?? null;
}
