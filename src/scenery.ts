// The battlefield's own life, beside the fight: what each graphics quality draws of it and the order it is given up in,
// the blood easing back where a vessel is crowded, the tissue warming where the fighting is heavy, and a worn node's
// ground. Pure: nothing here draws, and nothing here is read by the game (draw.ts draws from it, the tests share it).

/** The graphics qualities (Settings; the drawing's own list is in draw.ts). */
export type Grade = 'ultra' | 'high' | 'medium' | 'low';

/** What is given up when the drawing must be lighter, lightest first: the cells adrift in the tissue, the red cells in
 *  the blood, the tissue's own stir (plasma and platelets in the stream, the walls' breath, the warmth of a fight, a
 *  worn node's ground), the trails behind what the nodes throw, and last the fragments of a death. */
export const GIVEN_UP = ['drift', 'blood', 'stir', 'trails', 'fragments'] as const;
/** The share of each that a quality draws (1: all of it). Settings' Graphics chooses the quality, and Automatic steps
 *  down by itself when frames come slow (src/settings.ts), so this is also the order things go in under load: the first
 *  step thins the cells adrift and the red cells, the last gives up the rest, a death keeping some of its pieces.
 *  What a fight is read by is in no column: every pathogen and its health, what a node throws and where it lands, a
 *  place in hand, a vessel's state and the organ's health are drawn whole at every quality. */
export const SCENERY: Record<Grade, Record<(typeof GIVEN_UP)[number], number>> = {
  ultra: { drift: 1.3, blood: 1, stir: 1, trails: 1, fragments: 1 },
  high: { drift: 1, blood: 1, stir: 1, trails: 1, fragments: 1 },
  medium: { drift: 0.6, blood: 0.7, stir: 1, trails: 1, fragments: 1 },
  low: { drift: 0.4, blood: 0.5, stir: 0, trails: 0, fragments: 0.45 },
};

/** The red cells in a vessel at its fullest, and how faint the blood goes where the vessel is crowded. */
export const BLOOD = { cells: 15, least: 0.4 };
/** How strongly a vessel's blood is drawn for how heavily it is invaded (0 to 1: src/vesselWear.ts): whole in a quiet
 *  vessel, eased back as pathogens fill it, so the cells of the blood never crowd the picture of what must be read. */
export function bloodEase(load: number): number {
  return 1 - (1 - BLOOD.least) * Math.max(0, Math.min(1, load));
}

/** The tissue's warmth where the fighting is heavy. `reach`: how near a death must be to a warm place to count with it
 *  (map units); `for`: how long a death stays warm (the game's seconds); `from`: the warmth at which a place begins to
 *  show (one death never does), `full`: at which it shows whole; `most`: how many places at once. */
export const WARMTH = { reach: 110, for: 12, from: 1.6, full: 7, most: 6 };
/** The places warmed by the deaths just past, the warmest first: each where its deaths were (their middle, by how
 *  lately each fell), `k` from 0 to 1. A round blush on the tissue that passes in seconds: nothing like a vessel's
 *  inflammation, which lies along its walls for as long as the nodes stand. Deaths are gathered to the nearest warm
 *  place within reach, the latest first, so a fight is one place wherever on the map it happens. */
export function warmthOf(kills: readonly { x: number; y: number; t: number }[], now: number): { x: number; y: number; k: number }[] {
  const warm = kills.filter((d) => now - d.t >= 0 && now - d.t < WARMTH.for).sort((a, b) => b.t - a.t || a.x - b.x || a.y - b.y);
  const places: { x: number; y: number; heat: number }[] = [];
  for (const d of warm) {
    const w = 1 - (now - d.t) / WARMTH.for;
    let best: (typeof places)[number] | null = null, near = WARMTH.reach;
    for (const c of places) { const far = Math.hypot(c.x / c.heat - d.x, c.y / c.heat - d.y); if (far <= near) { near = far; best = c; } }
    if (best) { best.x += d.x * w; best.y += d.y * w; best.heat += w; } else places.push({ x: d.x * w, y: d.y * w, heat: w });
  }
  return places.filter((c) => c.heat > WARMTH.from)
    .map((c) => ({ x: c.x / c.heat, y: c.y / c.heat, k: Math.min(1, (c.heat - WARMTH.from) / (WARMTH.full - WARMTH.from)) }))
    .sort((a, b) => b.k - a.k).slice(0, WARMTH.most);
}

/** A worn node's ground: how fast its discolouration comes as the node is hurt, and goes once it is repaired (shares
 *  of the whole a second). */
export const WOUND = { rise: 4, fall: 0.35 };
/** The wear shown under a node, `dt` seconds on: towards what the node has really lost (0 to 1), quickly as it is hurt
 *  and slowly as it mends, never past it. */
export function woundStep(shown: number, wear: number, dt: number): number {
  const to = Math.max(0, Math.min(1, wear));
  return shown < to ? Math.min(to, shown + WOUND.rise * dt) : Math.max(to, shown - WOUND.fall * dt);
}

/** The tissue's answer to a combination: a faint band of flush that spreads out across the tissue from where it
 *  happened and is gone while the combination's own lines still stand. `for`: how long (the game's seconds), `from`
 *  and `to`: how far out the band lies at first and at last (map units), `most`: its strength at its plainest. */
export const SWELL = { for: 1.2, from: 36, to: 190, most: 0.16 };
/** The band at `age` after the combination: how far out, and how strong. It rises at once and fades as it spreads;
 *  with reduced motion (`still`) it does not spread, only fades where it stands. */
export function swellOf(age: number, still = false): { r: number; a: number } {
  if (!(age >= 0) || age >= SWELL.for) return { r: SWELL.from, a: 0 };
  const k = age / SWELL.for, out = 1 - (1 - k) ** 3;
  return { r: still ? (SWELL.from + SWELL.to) / 2 : SWELL.from + (SWELL.to - SWELL.from) * out, a: SWELL.most * (k < 0.1 ? k / 0.1 : 1 - (k - 0.1) / 0.9) };
}
