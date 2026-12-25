// How the play is staged on the map: how much larger than its footprint the organ is drawn, where its ring of health
// beads stands, how much larger each kind of pathogen is drawn, and where across its vessel each one is shown.
// Drawing only: the game's own geometry (the organ's footprint, the vessels' ends, the build sites, every pathogen's
// place, speed and reach) is read here and never changed, so targeting, ranges, replays and saves are untouched.
// Pure, so the drawing (draw.ts), the pointer (inspect.ts, main.ts) and the tests share one answer.

import { CONFIG, type PathogenType } from './config';
import { pathogenPos, type Pathogen } from './sim';
import { formationSide } from './personality';

type Vec = { x: number; y: number };
export interface OrganFootprint { id: string; map: { center: Vec; rx: number; ry: number } }

/** The room a build site needs from the ring of beads: its own radius, a bead's, and a little air. */
export const SITE_ROOM = 34;
/** The most an organ's drawing may grow. */
const SHOW_MAX = 1.25;
/** The heart is small on its map and its vessels end well outside it: it grows the most. */
const HEART_SHOW = 1.34, HEART_RING = 205;

/** The ring of health beads round an organ drawn `k` times its footprint (half-widths, about the organ's centre). */
export function beadRing(L: OrganFootprint, k: number): { rx: number; ry: number } {
  return L.id === 'heart' ? { rx: HEART_RING * (k / HEART_SHOW), ry: HEART_RING * (k / HEART_SHOW) } : { rx: L.map.rx * k + 26, ry: L.map.ry * k + 26 };
}
/** How far the nearest of `sites` stands outside that ring (negative: inside it). */
export function ringRoom(L: OrganFootprint, k: number, sites: readonly Vec[], dy = 4): number {
  const { rx, ry } = beadRing(L, k), c = L.map.center;
  let room = Infinity;
  for (const q of sites) {
    const dx = q.x - c.x, ddy = q.y - c.y - dy, d = Math.hypot(dx, ddy) || 1;
    // the ring's radius along the way to this site
    const along = 1 / Math.hypot(dx / d / rx, ddy / d / ry);
    room = Math.min(room, d - along);
  }
  return room;
}
/** How many times its footprint an organ is drawn: as large as its build sites allow (each keeps SITE_ROOM clear of
 *  the beads), and no more than its vessels' ends can bear (they end at its footprint: a larger organ covers their
 *  last stretch, 40 map units of it at most). The heart, whose vessels end well outside it, grows by a third. An
 *  endless stage with more sites round the organ may leave it less room: it is then drawn nearer its footprint. */
export function organShow(L: OrganFootprint, sites: readonly Vec[]): number {
  const want = L.id === 'heart' ? HEART_SHOW : Math.min(SHOW_MAX, 1 + 40 / Math.max(L.map.rx, L.map.ry));
  // (stepped down a hundredth at a time until every site has its room; at its footprint's own size they always do)
  for (let i = Math.round(want * 100); i > 100; i--) if (ringRoom(L, i / 100, sites) >= SITE_ROOM) return i / 100;
  return 1;
}
/** A point on the map, as the organ's own footprint sees it when it is drawn `k` times larger (for the pointer: a
 *  click on the drawn organ is a click on the organ). */
export function intoFootprint(L: OrganFootprint, k: number, p: Vec): Vec {
  const c = L.map.center;
  return { x: c.x + (p.x - c.x) / k, y: c.y + (p.y - c.y) / k };
}

// ── Pathogens ──
export type PathogenClass = 'small' | 'standard' | 'cell' | 'boss';
/** Which class a pathogen is drawn as: the small free ones (viruses, hijackers, jumpers), bacteria, a taken cell, a boss. */
export function classOf(type: PathogenType): PathogenClass {
  const st = CONFIG.pathogens[type];
  return st.boss ? 'boss' : st.taxon ? 'standard' : type === 'infected' ? 'cell' : 'small';
}
/** How much larger than before each class is drawn (its place, speed, reach and health are the game's, unchanged). */
export const PATHOGEN_SHOW: Record<PathogenClass, number> = { small: 1.28, standard: 1.26, cell: 1.24, boss: 1.3 };
export const shownSize = (type: PathogenType) => PATHOGEN_SHOW[classOf(type)];
/** The same for one on the map: half of one that split is drawn a sixth smaller. */
export const drawnSize = (p: Pathogen) => shownSize(p.type) * (p.half ? 0.84 : 1);
/** How much larger than before a white cell on the map is drawn. */
export const CELL_SHOW = 1.12;
/** On a small window the whole map is drawn small: the figures on it (pathogens, cells, nodes) are then drawn a little
 *  larger again, so they can still be told apart. `scale`: how large the view draws the map. */
export const figureScale = (scale: number) => Math.max(1, Math.min(1.15, 1 + (0.56 - scale) * 1.25));

// ── Labels ──
export interface Box { x: number; y: number; w: number; h: number }
/** How much larger the map's labels and words are drawn on a small view: they are made for a map at about three fifths
 *  of its size, and figures 20 units high then show 12 pixels high at least (11 on a phone: larger, and a label could
 *  no longer stand clear of the build sites). */
export const labelScale = (scale: number) => Math.max(1, Math.min(1.8, 0.62 / scale));
/** How far round a build site the labels leave free: what a node standing there takes, with the marks at its corners. */
export const NODE_ROOM = 50;

/** Where a label `w` by `h` stands beside the point `a`: the nearest place, above it if it can be, that covers none of
 *  what must stay in view (`keep`: build sites and nodes, as circles), no label already set (`taken`) and as little as
 *  it can of the vessels (`lines`: points along them). It is always wholly inside `area`. (Every place is held only
 *  against what is near enough to matter, and given up once it costs more than the best: a run of kills gets its words in
 *  the middle of a fight, on a slow phone too. tests/speed.test.ts) */
export function labelSpot(a: Vec, w: number, h: number, area: Box, keep: readonly (Vec & { r: number })[], taken: readonly Box[] = [], lines: readonly Vec[] = []): Box {
  let best: Box = { x: a.x - w / 2, y: a.y - h, w, h }, least = Infinity;
  // (the vessels' points, the nearest first: a label cannot touch one that is farther off than its own middle and half its size)
  const pts = lines.map((q) => ({ x: q.x, y: q.y, d: Math.hypot(q.x - a.x, q.y - a.y) })).sort((p, q) => p.d - q.d), half = Math.hypot(w, h) / 2;
  for (const gap of [18, 40, 66, 96, 130, 170, 220, 280, 350, 430]) {
    for (let i = 0; i < 24; i++) {
      const t = -Math.PI / 2 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * (Math.PI / 12), ux = Math.cos(t), uy = Math.sin(t);
      // (from a point the label's edge is `gap` away from, whichever side it stands on)
      const reach = Math.min(Math.abs(ux) > 1e-6 ? w / 2 / Math.abs(ux) : Infinity, Math.abs(uy) > 1e-6 ? h / 2 / Math.abs(uy) : Infinity) + gap;
      const x = Math.max(area.x, Math.min(area.x + area.w - w, a.x + ux * reach - w / 2)), y = Math.max(area.y, Math.min(area.y + area.h - h, a.y + uy * reach - h / 2));
      const off = (q: Vec) => Math.hypot(Math.max(x - q.x, 0, q.x - x - w), Math.max(y - q.y, 0, q.y - y - h)), mid = Math.hypot(x + w / 2 - a.x, y + h / 2 - a.y);
      let cost = mid * 0.5 + (1 + uy) * 8;
      if (cost >= least) continue; // (all that follows only adds to it)
      if (off(a) < 12) cost += 900;
      for (const q of keep) { const d = off(q); if (d < q.r) cost += 300 + (q.r - d) * 6; }
      for (const b of taken) if (x < b.x + b.w + 6 && b.x < x + w + 6 && y < b.y + b.h + 6 && b.y < y + h + 6) cost += 1500;
      if (cost >= least) continue;
      for (const q of pts) { if (q.d >= mid + half + 16 || cost >= least) break; if (off(q) < 16) cost += 40; }
      if (cost < least) { least = cost; best = { x, y, w, h }; }
    }
  }
  return best;
}

/** A note about something the organ is drawn with, written on the organ itself to the left of it, line under line: there
 *  it covers no vessel, build site or pathogen. Where each line ends and stands, at `size` on a full view. */
export const noteBeside = (at: Vec, words: readonly string[], label: number, size = 19): { text: string; x: number; y: number; size: number }[] =>
  words.map((text, i) => ({ text, x: at.x - 44, y: at.y + 8 - (words.length - 1 - i) * size * label * 1.12, size: size * label }));

/** One of each cluster of points: those, in the order given, with none already kept within `reach` of them. A word that
 *  stands beside a group is written once, not once for every body in it. */
export function onePerGroup<T extends Vec>(list: readonly T[], reach: number): T[] {
  const kept: T[] = [];
  for (const p of list) if (!kept.some((q) => Math.hypot(q.x - p.x, q.y - p.y) < reach)) kept.push(p);
  return kept;
}

/** How much further across its vessel a pathogen is drawn than the game places it (× its own seeded side, ±7 units):
 *  a crowd then reads as bodies side by side, not a string of beads. A boss keeps the middle; each family keeps its
 *  own formation (src/personality.ts: a file of strep nearly in line, chargers in two staggered ranks). */
export const SPREAD = 1.1;
/** The furthest a pathogen is ever drawn from where the game has it (map units): well inside its own body. */
export const SPREAD_MAX = 7 * SPREAD;
/** Where a pathogen is drawn: the game's place for it, spread across the vessel by its side, never further than
 *  SPREAD_MAX from it. Targeting, ranges and hits always use the game's place (sim's pathogenPos). */
export function shownPos(p: Pathogen): Vec & { angle: number } {
  const q = pathogenPos(p);
  if (CONFIG.pathogens[p.type].boss) return q;
  const off = (p.apart ? p.apart * 7 : formationSide(p.type, p.id, p.side)) * SPREAD; // (`apart`: one of the two a split leaves)
  return { x: q.x - Math.sin(q.angle) * off, y: q.y + Math.cos(q.angle) * off, angle: q.angle };
}
/** The order pathogens are drawn in, so the dangerous ones lie on top: the ordinary first, then the tougher kinds, a
 *  boss last; within each, the one nearer the organ later. `progress`: how far along its vessel each is (0 to 1). */
export function drawOrder<T extends { type: PathogenType; id: number }>(list: readonly T[], progress: (p: T) => number): T[] {
  const rank = (p: T) => (classOf(p.type) === 'boss' ? 2 : CONFIG.pathogens[p.type].taxon || p.type === 'infected' ? 1 : 0);
  return [...list].sort((a, b) => rank(a) - rank(b) || progress(a) - progress(b) || a.id - b.id);
}
/** Something worked out again only when its key changes: the labels' places, so that no frame pays for looking and none
 *  of them jumps while the others come and go. */
export function once<T>(): (key: string, make: () => T) => T {
  let had: string | null = null, got: T;
  return (key, make) => { if (key !== had) { got = make(); had = key; } return got; };
}
