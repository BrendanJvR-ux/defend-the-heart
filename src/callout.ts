// Where a tutorial callout goes on the map: away from the action. Pure, in screen pixels relative to the map's
// frame, so it is tested; the screen supplies the box's size, what to keep clear and what the callout is about.

export interface Spot { left: number; top: number }
/** Something to keep clear: a circle, or (with `ry`) a box of half-width `r` and half-height `ry`. */
export interface Circle { x: number; y: number; r: number; ry?: number }

const MARGIN = 6, GAP = 36;
/** Distance counts for this many square pixels of covered map per pixel: near what it is about, but never on top. */
const NEAR = 1.5;
/** The spot it already has wins unless another covers clearly less: by a quarter, and by more than a 70th of
 *  the box (so it doesn't hop about as pathogens brush past). */
const STAY = 0.75, SLACK = 0.015;

/** The area of the box that covers a circle (by the square round it: close enough, and cheap). */
function covered(s: Spot, w: number, h: number, c: Circle): number {
  const dx = Math.min(s.left + w, c.x + c.r) - Math.max(s.left, c.x - c.r);
  const ry = c.ry ?? c.r, dy = Math.min(s.top + h, c.y + ry) - Math.max(s.top, c.y - ry);
  return dx > 0 && dy > 0 ? dx * dy : 0;
}
/** How far the box is from a point (0 if the point is inside it). */
function away(s: Spot, w: number, h: number, p: { x: number; y: number }): number {
  const dx = Math.max(s.left - p.x, 0, p.x - (s.left + w)), dy = Math.max(s.top - p.y, 0, p.y - (s.top + h));
  return Math.hypot(dx, dy);
}

/** The spot for a box of w × h inside a field of fw × fh: beside the target (any side) or in a corner or along an
 *  edge, whichever covers least of `keep` (and of the target), the nearer the target the better; the spot it had
 *  (`was`) is kept unless another is clearly better. Always wholly inside the field when it fits. */
export function placeCallout(w: number, h: number, fw: number, fh: number, target: { x: number; y: number } | null, keep: Circle[], was?: Spot | null): Spot {
  const clamp = (s: Spot): Spot => ({
    left: Math.round(Math.max(MARGIN, Math.min(fw - w - MARGIN, s.left))),
    top: Math.round(Math.max(MARGIN, Math.min(fh - h - MARGIN, s.top))),
  });
  const lo = MARGIN, right = fw - w - MARGIN, bottom = fh - h - MARGIN, midX = (fw - w) / 2, midY = (fh - h) / 2;
  const spots: Spot[] = [];
  if (target) spots.push(
    { left: target.x - w - GAP, top: target.y - h / 2 }, { left: target.x + GAP, top: target.y - h / 2 },
    { left: target.x - w / 2, top: target.y - h - GAP }, { left: target.x - w / 2, top: target.y + GAP },
  );
  spots.push({ left: lo, top: bottom }, { left: right, top: bottom }, { left: lo, top: lo }, { left: right, top: lo },
    { left: midX, top: bottom }, { left: midX, top: lo }, { left: lo, top: midY }, { left: right, top: midY });
  const all = [...keep, ...(target ? [{ x: target.x, y: target.y, r: GAP }] : [])];
  const score = (s: Spot) => all.reduce((a, c) => a + covered(s, w, h, c), 0) + (target ? NEAR * away(s, w, h, target) : 0);
  let best = clamp(spots[0]), bestScore = score(best);
  for (const s of spots.slice(1).map(clamp)) { const k = score(s); if (k < bestScore) { best = s; bestScore = k; } }
  if (was) { const s = clamp(was); if (score(s) * STAY <= bestScore + SLACK * w * h) return s; }
  return best;
}

/** Of some spots for a box of w × h, the one that covers least of `keep` (the first of equals); the spot it has
 *  (`was`) is kept unless another covers clearly less, so a box never hops about as the map changes under it. */
export function pickSpot(spots: Spot[], w: number, h: number, keep: Circle[], was?: Spot | null): Spot {
  const score = (s: Spot) => keep.reduce((a, c) => a + covered(s, w, h, c), 0);
  let best = spots[0], bestScore = score(best);
  for (const s of spots.slice(1)) { const k = score(s); if (k < bestScore) { best = s; bestScore = k; } }
  if (was && spots.some((s) => s.left === was.left && s.top === was.top) && score(was) * STAY <= bestScore + SLACK * w * h) return was;
  return best;
}
