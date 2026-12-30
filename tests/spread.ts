// How the vessels are spread over the battlefield, measured on the game's own geometry (src/level.ts): the ground no
// vessel comes near, the stretches where two run close together, vessels that cross. A helper for
// tests/vesselSpread.test.ts (and for the pictures made by .claude/qa-harness/vessels). Pure: no page.
import { WORLD } from '../src/config';
import { loadLevel, VESSELS, VESSEL_IDS, entryOf, LEVEL, SITES, wallsOf, ENTRY_IDS, SHOW } from '../src/level';

type P = { x: number; y: number };
export interface Spread {
  id: string; routes: number; entries: number;
  /** The emptiest place on the map: how far it is from the nearest vessel or the organ, and where. */
  gap: number; gapAt: P;
  /** The share of the map farther than OPEN from every vessel and the organ. */
  open: number;
  /** The share of the vessels' length (outside the organ's approach) that runs within NEAR of another vessel. */
  clumped: number;
  /** Places where two vessels cross (a fork's own branches leaving it do not count). `kin`: two branches of one
   *  vessel, which on an endless stage's stronger winding may weave past each other just beyond their fork. */
  crossings: { a: string; b: string; x: number; y: number; kin: boolean }[];
  /** Every route's drawn length, how far along it its fork lies (Infinity: none) and its outer stretch. */
  lengths: Record<string, number>; forks: Record<string, number>; exts: Record<string, number>;
  /** Where each route ends, and where each vessel comes in: the edge, and how far along it. */
  ends: Record<string, P>; entriesAt: Record<string, { edge: 'left' | 'right' | 'top' | 'bottom'; t: number }>;
  /** The named sites, the places along the walls, and how large the organ is drawn. */
  sites: number; walls: number; show: number;
  courses: { id: string; entry: string; pts: P[] }[];
  center: P; rx: number; ry: number;
  far: (P & { d: number })[]; close: P[];
}
/** "Far from every vessel"; "close to another vessel"; the last stretch before the organ, where vessels must meet;
 *  how far past their fork two branches are given to part; the grid the ground is measured on. */
export const OPEN = 260, NEAR = 120, APPROACH = 170, PARTING = 220, GRID = 25;

const cross = (a: P, b: P, c: P) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
const hit = (a: P, b: P, c: P, d: P) => cross(a, b, c) * cross(a, b, d) < 0 && cross(c, d, a) * cross(c, d, b) < 0;

export function spread(level: number, opts: { wind?: number; extraSites?: number } = {}): Spread {
  loadLevel(level, opts);
  const L = LEVEL, c = L.map.center, rx = L.map.rx, ry = L.map.ry;
  const courses = VESSEL_IDS.map((id) => { const V = VESSELS[id]; const pts: P[] = []; for (let i = 0; i < V.cx.length; i++) pts.push({ x: V.cx[i], y: V.cy[i] }); return { id, entry: entryOf(id), pts }; });
  const organOut = (p: P) => (Math.hypot((p.x - c.x) / rx, (p.y - c.y) / ry) - 1) * Math.min(rx, ry);
  const inMap = (p: P) => p.x >= 0 && p.x <= WORLD.w && p.y >= 0 && p.y <= WORLD.h;
  const all: P[] = courses.flatMap((k) => k.pts.filter(inMap));
  let gap = 0, gapAt = { x: 0, y: 0 }, openN = 0, n = 0; const far: Spread['far'] = [];
  for (let y = GRID / 2; y < WORLD.h; y += GRID) for (let x = GRID / 2; x < WORLD.w; x += GRID) {
    n++;
    let d = Math.max(0, organOut({ x, y }));
    for (const p of all) { const dx = p.x - x; if (dx > d || -dx > d) continue; const q = Math.hypot(dx, p.y - y); if (q < d) d = q; }
    if (d > gap) { gap = d; gapAt = { x, y }; }
    if (d > OPEN) { openN++; far.push({ x, y, d }); }
  }
  // close running: along each route (every 5th sample: 20 px), is a vessel of another entry (or the other branch, well
  // past their fork) within NEAR? The last APPROACH before the organ does not count: they must meet there.
  let len = 0, clumpedLen = 0; const close: P[] = [];
  courses.forEach((k, r) => {
    const V = VESSELS[k.id];
    for (let i = 0; i < k.pts.length; i += 5) {
      const p = k.pts[i], s = i * 4;
      if (!inMap(p) || s > V.length - APPROACH) continue;
      // a fork's shared stem is one vessel: counted once (on the first branch)
      const stem = isFinite(V.fork) && s <= V.fork, firstOfEntry = courses.findIndex((o) => o.entry === k.entry) === r;
      if (stem && !firstOfEntry) continue;
      len += 20;
      let near = false;
      for (let r2 = 0; r2 < courses.length && !near; r2++) {
        if (r2 === r) continue;
        const o = courses[r2], V2 = VESSELS[o.id], same = o.entry === k.entry;
        for (let j = 0; j < o.pts.length; j += 3) {
          const s2 = j * 4;
          if (s2 > V2.length - APPROACH) break;
          if (same) { if (stem || s2 <= V2.fork + 1) continue; if (s - V.fork < PARTING || s2 - V2.fork < PARTING) continue; }
          const q = o.pts[j];
          if (Math.abs(q.x - p.x) < NEAR && Math.abs(q.y - p.y) < NEAR && Math.hypot(q.x - p.x, q.y - p.y) < NEAR) { near = true; break; }
        }
      }
      if (near) { clumpedLen += 20; close.push(p); }
    }
  });
  // crossings: two routes of different vessels anywhere, or a fork's two branches once they have left it
  const crossings: Spread['crossings'] = [], HOP = 3;
  for (let a = 0; a < courses.length; a++) for (let b = a + 1; b < courses.length; b++) {
    const A = courses[a], B = courses[b], kin = A.entry === B.entry, fa = VESSELS[A.id].fork, fb = VESSELS[B.id].fork;
    // (two branches of one vessel share their stem: only what lies past the fork is compared, a little beyond it)
    const from = (f: number) => (kin ? Math.ceil((f + 40) / 4) : 0);
    for (let i = from(fa) + HOP; i < A.pts.length; i += HOP) for (let j = from(fb) + HOP; j < B.pts.length; j += HOP) {
      const p0 = A.pts[i - HOP], p1 = A.pts[i], q0 = B.pts[j - HOP], q1 = B.pts[j];
      if (Math.abs(p1.x - q1.x) > 40 || Math.abs(p1.y - q1.y) > 40) continue;
      if (hit(p0, p1, q0, q1)) crossings.push({ a: A.id, b: B.id, x: Math.round(p1.x), y: Math.round(p1.y), kin });
    }
  }
  const entriesAt: Spread['entriesAt'] = Object.fromEntries(L.map.vessels.map((v) => {
    // (the edge its first point lies beyond; a vessel laid out anew may begin a little inside the map: the nearest)
    const p = v.pts[0], d = { left: p.x, right: WORLD.w - p.x, top: p.y, bottom: WORLD.h - p.y };
    const edge = (['left', 'right', 'top', 'bottom'] as const).reduce((a, b) => (d[b] < d[a] ? b : a));
    return [v.id, { edge, t: edge === 'left' || edge === 'right' ? p.y : p.x }];
  }));
  const walls = ENTRY_IDS.reduce((a, e) => a + wallsOf(e).length, 0);
  return { id: L.id, routes: VESSEL_IDS.length, entries: ENTRY_IDS.length, gap, gapAt, open: openN / n, clumped: clumpedLen / (len || 1), crossings,
    lengths: Object.fromEntries(VESSEL_IDS.map((v) => [v, Math.round(VESSELS[v].length)])), forks: Object.fromEntries(VESSEL_IDS.map((v) => [v, isFinite(VESSELS[v].fork) ? Math.round(VESSELS[v].fork) : Infinity])),
    exts: Object.fromEntries(VESSEL_IDS.map((v) => [v, Math.round(VESSELS[v].ext)])),
    ends: Object.fromEntries(courses.map((k) => [k.id, { x: Math.round(k.pts[k.pts.length - 1].x), y: Math.round(k.pts[k.pts.length - 1].y) }])), entriesAt,
    sites: SITES.length, walls, show: SHOW, courses, center: c, rx, ry, far, close };
}
