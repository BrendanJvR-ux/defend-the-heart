// Controlled camera emphasis (Phase 2 of the brief): when an immune combination catches several pathogens, the view
// leans in towards it for a moment (a small push in, a little way towards it) and eases back. Kept in check: only a
// combination that catches `minCaught` or more, at most one every `gap` seconds, a few percent of zoom at most, never
// showing past the map's edge, and none with reduced motion or with screen movement turned off. Drawn only: the game
// is unaffected, and clicks are mapped back through it so they land where the player points. Pure, so it is tested.

export const CAMERA = {
  /** How far it pushes in at most (a share of the view), and how far the view's centre moves towards the combination. */
  zoom: 0.07, pull: 0.3,
  /** Seconds to ease in, to hold, to ease back out. */
  in: 0.25, hold: 0.5, out: 0.8,
  /** At least this long between two pushes, and the fewest pathogens a combination must catch for one. */
  gap: 5, minCaught: 3,
};

/** How far in the camera is (0 to 1), `t` seconds after a push began. Eased in and out, 0 once it is over. */
export function envelope(t: number): number {
  const C = CAMERA;
  if (t < 0) return 0;
  const ease = (x: number) => x * x * (3 - 2 * x);
  if (t < C.in) return ease(t / C.in);
  if (t < C.in + C.hold) return 1;
  const k = (t - C.in - C.hold) / C.out;
  return k < 1 ? 1 - ease(k) : 0;
}
export const pushLength = () => CAMERA.in + CAMERA.hold + CAMERA.out;

/** Whether a combination catching `caught` should push the camera, at `now`, the last push having begun at `last`. */
export function shouldPush(now: number, last: number, caught: number): boolean {
  return caught >= CAMERA.minCaught && now - last >= CAMERA.gap;
}

/** The view at strength `e` (0 to 1) towards point (fx, fy) on a map `w` by `h`: zoom `z` about the view centre
 *  (cx, cy), which is moved towards the point but kept where nothing past the map's edge shows. A map point p is drawn
 *  at (p − c)·z + (w/2, h/2). */
export function viewAt(fx: number, fy: number, e: number, w: number, h: number): { z: number; cx: number; cy: number } {
  const z = 1 + CAMERA.zoom * Math.max(0, Math.min(1, e)), k = CAMERA.pull * e;
  const hw = w / (2 * z), hh = h / (2 * z);
  const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
  return { z, cx: clamp(w / 2 + (fx - w / 2) * k, hw, w - hw), cy: clamp(h / 2 + (fy - h / 2) * k, hh, h - hh) };
}

/** Where a point drawn at (x, y) on screen (in map units) lies on the map, under the view `v`. */
export function unview(x: number, y: number, v: { z: number; cx: number; cy: number }, w: number, h: number): { x: number; y: number } {
  return { x: (x - w / 2) / v.z + v.cx, y: (y - h / 2) / v.z + v.cy };
}
