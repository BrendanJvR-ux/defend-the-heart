// How large an organ is drawn, and where its ring of health beads stands: read by the drawing (stage.ts, draw.ts) and by
// the map (level.ts), which keeps every node clear of the beads. Imports nothing, so either may use it.

export type Vec = { x: number; y: number };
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
