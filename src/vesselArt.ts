// A vessel's body in pen and wash (2026-12-29, asked by the owner: "improve the look of the vessels"). It is drawn as
// a plate draws a vessel laid open along its length: an ink outline of two weights (thin toward the light, heavy away
// from it), the muscular wall in the colouring's wash with its fibres drawn one by one across it, the fine line where
// the muscle ends under the outer coat, and the lumen shaded round, with the lining's own line and its cells' nuclei.
// Until then the wall was hatched with one small tile of slanting lines, the same way up whichever way the vessel ran,
// and every shade was the same red under whatever colouring was worn.
// The picture only: a vessel is exactly as wide as it was (BODY), and what is drawn here is worked out from the
// vessel's own course, never from chance and never from the game's run of numbers, so it is the same on every visit.
import { pointAt, besideVessel, type Vessel, type Vec } from './level';
import { INK, PAPER } from './ink';

/** How far beyond the lumen's width each layer of the body reaches, both walls together, in map units: the ink
 *  outline, the wall's wash, and the dark line at the lumen's edge. */
export const BODY = { outline: 18, wall: 13, edge: 1.8 } as const;
/** The way the shade falls on the plate (the light is at the upper left, as for every picture on it). */
export const SHADE: Vec = { x: 0.6, y: 0.8 };
/** How far the wall's wash is laid again toward the light, over the outline on that side: what is left of the line
 *  there is under half the weight of the line on the far side. */
const TO_LIGHT = 1.45;
/** How wide the shadow is that the wall toward the light throws into the lumen. */
const CAST = 1.5;
/** A colouring: the wall's wash, the lumen, the lumen's core (looks.ts). */
export type Colouring = readonly [string, string, string];

const hex = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
/** A deeper tone of a colour, as pigment gathers where the wash lay wet: darker by `k`, and richer, each part of it
 *  falling the faster the weaker it is (so a rose deepens to a red-brown and a blue to a deep blue, never to grey). */
const deep = (c: string, k: number, rich: number, a: number) => { const v = hex(c), top = Math.max(...v); return `rgba(${v.map((x) => Math.round(x * k * Math.pow(x / top, rich))).join(',')},${a})`; };
/** A paler tone: the colour with the paper's light let through. */
const pale = (c: string, k: number, a: number) => `rgba(${hex(c).map((x) => Math.round(x + (255 - x) * k)).join(',')},${a})`;
/** Every shade a body is drawn with besides its colouring's three colours and the ink: all made from the colouring. */
export function vesselTones(c: Colouring) {
  const [wash, lumen, centre] = c, l = hex(lumen), m = hex(centre);
  return {
    /** The wall on its side away from the light, and on its side toward it. */
    wallShade: deep(wash, 0.5, 1.6, 0.3), wallLight: pale(wash, 0.55, 0.3),
    /** The muscle's fibres, toward the light and away from it; the line where the muscle ends. */
    fibreLit: deep(wash, 0.4, 1.5, 0.46), fibreShade: deep(wash, 0.34, 1.5, 0.72), lamina: deep(wash, 0.36, 1.5, 0.42),
    /** The lumen where it turns away from the light, the wall's shadow on it, and the tone between its edge and its core. */
    lumenShade: deep(lumen, 0.62, 2.4, 0.3), lumenCast: deep(lumen, 0.56, 2.6, 0.5), lumenMid: `rgb(${l.map((x, i) => Math.round((x + m[i]) / 2)).join(',')})`,
    /** A lining cell's nucleus. */
    nucleus: deep(wash, 0.6, 1.8, 0.45),
  };
}

/** One fibre of the wall: where along the vessel it stands (`d`), and its two ends, the first at the lumen's side. */
export interface Fibre { d: number; x1: number; y1: number; x2: number; y2: number }
/** The fibres: how far apart along the vessel, where in the wall each begins and ends (beyond the lumen's edge), how
 *  much their length and their lean vary, and what share of them the pen leaves out. */
const FIBRE = { gap: 4.8, drift: 1.6, from: 1.3, to: 4.3, vary: 1, lean: 0.8, skip: 0.1, pen: 0.9 };
/** A fixed number in [0, 1) for a fibre and a purpose: the same for every vessel, so two routes that share a stem
 *  draw the very same fibres along it. */
const hash = (a: number, b: number) => { let h = (a * 374761393 + b * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
function fibresAt(out: { lit: Fibre[]; shade: Fibre[] }, i: number, d: number, x: number, y: number, angle: number, w: number) {
  const tx = Math.cos(angle), ty = Math.sin(angle);
  for (const side of [-1, 1]) {
    if (hash(i, side + 2) < FIBRE.skip) continue;
    const nx = -ty * side, ny = tx * side, r0 = w / 2 + FIBRE.from, r1 = w / 2 + FIBRE.to + hash(i, side + 5) * FIBRE.vary, lean = (hash(i, side + 8) - 0.5) * 2 * FIBRE.lean;
    (nx * SHADE.x + ny * SHADE.y > 0 ? out.shade : out.lit).push({ d, x1: x + nx * r0, y1: y + ny * r0, x2: x + nx * r1 + tx * lean, y2: y + ny * r1 + ty * lean });
  }
}
/** The fibres of a vessel's wall, at lumen width `w`: short strokes across both walls, each straight out from the
 *  vessel's middle where it stands (give or take a lean), in two sets: those on the side toward the light, and those
 *  on the side away from it, which are drawn darker. */
export function wallFibres(ves: Vessel, w: number): { lit: Fibre[]; shade: Fibre[] } {
  const out = { lit: [] as Fibre[], shade: [] as Fibre[] };
  for (let i = 0, d = FIBRE.gap / 2; d < ves.length; i++, d += FIBRE.gap) { const at = d + (hash(i, 1) - 0.5) * FIBRE.drift, q = pointAt(ves, at); fibresAt(out, i, at, q.x, q.y, q.angle, w); }
  return out;
}
/** The same along the stretch a vessel runs before it comes onto the map (`lead`: points 8 apart, from the vessel's
 *  beginning outward), which the kept picture of the map shows past the map's edge. */
function leadFibres(lead: Vec[], w: number): { lit: Fibre[]; shade: Fibre[] } {
  const out = { lit: [] as Fibre[], shade: [] as Fibre[] };
  for (let j = 1; j < lead.length; j++) {
    const a = lead[j], b = lead[j - 1], angle = Math.atan2(b.y - a.y, b.x - a.x);
    for (const k of [0.25, 0.75]) fibresAt(out, -(j * 2 + (k > 0.5 ? 1 : 0)), -j * 8, a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k, angle, w);
  }
  return out;
}

/** What never changes about a vessel's body, traced once and kept: its fibres, the line where its muscle ends, its
 *  lining's line and nuclei (a vessel that is looked at is drawn again on every frame). */
interface Kept { lit: Path2D; shade: Path2D; lamina: Path2D; lining: Path2D; nuclei: Path2D; lead?: { lit: Path2D; shade: Path2D } }
const keptOf = new WeakMap<Vessel, Map<number, Kept>>();
const strokes = (fs: Fibre[]) => { const p = new Path2D(); for (const f of fs) { p.moveTo(f.x1, f.y1); p.lineTo(f.x2, f.y2); } return p; };
function kept(ves: Vessel, w: number): Kept {
  let m = keptOf.get(ves);
  if (!m) { m = new Map(); keptOf.set(ves, m); }
  const have = m.get(w);
  if (have) return have;
  const f = wallFibres(ves, w);
  // (lines along the walls cut the corner inside a sharp bend and never fold back through the vessel: level.ts)
  const both = (off: number) => { const p = new Path2D(); for (const side of [-1, 1]) besideVessel(ves, side * off).forEach((q, i) => (i ? p.lineTo(q.x, q.y) : p.moveTo(q.x, q.y))); return p; };
  const nuclei = new Path2D();
  for (let d = 14, i = 0; d < ves.length; d += 27, i++) {
    const q = pointAt(ves, d), side = i & 1 ? 1 : -1, x = q.x - Math.sin(q.angle) * side * (w / 2 - 2.4), y = q.y + Math.cos(q.angle) * side * (w / 2 - 2.4);
    nuclei.moveTo(x + Math.cos(q.angle) * 3.2, y + Math.sin(q.angle) * 3.2); nuclei.ellipse(x, y, 3.2, 1.3, q.angle, 0, Math.PI * 2);
  }
  const made: Kept = { lit: strokes(f.lit), shade: strokes(f.shade), lamina: both(w / 2 + 5.6), lining: both(w / 2 - 1.8), nuclei };
  m.set(w, made);
  return made;
}

/** A vessel's body at lumen width `w`, in the colouring worn. `run` traces the vessel's course as a new path (on the
 *  kept picture of the map, with the stretch before the map: then `lead` is that stretch's points, for its fibres);
 *  `hover`: the glow of a vessel that is looked at, under it all. */
export function paintVesselBody(ctx: CanvasRenderingContext2D, ves: Vessel, w: number, colours: Colouring, o: { run: () => void; hover?: boolean; lead?: Vec[] }) {
  const [wash, lumen, centre] = colours, t = vesselTones(colours), k = kept(ves, w);
  const line = (col: string, width: number) => { ctx.strokeStyle = col; ctx.lineWidth = width; o.run(); ctx.stroke(); };
  /** The same, shifted `by` along the way the shade falls (against it for a minus). */
  const shifted = (by: number, col: string, width: number, dash?: number[]) => { ctx.save(); ctx.translate(SHADE.x * by, SHADE.y * by); if (dash) ctx.setLineDash(dash); line(col, width); ctx.restore(); };
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (o.hover) line('rgba(74,184,216,0.35)', w + 40);
  // the outline, and the wall's wash on it: laid once where the vessel runs and once a little toward the light, which
  // leaves the pen line thin on the lit side and at its full weight on the other
  line(INK, w + BODY.outline);
  line(wash, w + BODY.wall);
  shifted(-TO_LIGHT, wash, w + BODY.wall);
  // the wall made round: its deeper tone away from the light, the paper's light on its near side
  shifted(2.7, t.wallShade, w + 11);
  shifted(-2.3, t.wallLight, w + 10);
  // its muscle, fibre by fibre across it, darker away from the light; then the fine line where the muscle ends
  if (o.lead) {
    let far = k.lead;
    if (!far) { const f = leadFibres(o.lead, w); far = k.lead = { lit: strokes(f.lit), shade: strokes(f.shade) }; }
    ctx.lineWidth = FIBRE.pen; ctx.strokeStyle = t.fibreLit; ctx.stroke(k.lit); ctx.strokeStyle = t.fibreShade; ctx.stroke(k.shade);
    ctx.strokeStyle = t.fibreLit; ctx.stroke(far.lit); ctx.strokeStyle = t.fibreShade; ctx.stroke(far.shade);
  } else { ctx.lineWidth = FIBRE.pen; ctx.strokeStyle = t.fibreLit; ctx.stroke(k.lit); ctx.strokeStyle = t.fibreShade; ctx.stroke(k.shade); }
  ctx.strokeStyle = t.lamina; ctx.lineWidth = 0.7; ctx.stroke(k.lamina);
  // the lumen, with the dark line at its edge. The wall toward the light throws a narrow shadow into it (a deep tone
  // over all of it, then the lumen's own colour again, narrower and shifted from the light: the shadow is what is
  // left along that wall). Then it is shaded round: a deeper tone where it turns from the light, a tone between, the
  // pale core toward the light, and a wet shine the brush broke off as it went
  line('rgba(35,26,20,0.68)', w + BODY.edge);
  line(lumen, w);
  line(t.lumenCast, w);
  shifted(CAST, lumen, w - 2 * CAST);
  shifted(w * 0.1, t.lumenShade, w * 0.84);
  shifted(-w * 0.03, t.lumenMid, w * 0.66);
  shifted(-w * 0.07, centre, w * 0.4);
  shifted(-w * 0.21, 'rgba(255,255,255,0.45)', Math.max(1.5, w * 0.085), [15, 8, 5, 10]);
  // the inner lining (endothelium): a fine ink line just inside each wall, its cells' nuclei bulging into the blood
  ctx.strokeStyle = 'rgba(35,26,20,0.32)'; ctx.lineWidth = 0.7; ctx.stroke(k.lining);
  ctx.fillStyle = t.nucleus; ctx.fill(k.nuclei);
  ctx.restore();
}

/** Under all the vessels of a map at once, on the kept picture: the tissue left pale either side of them, fading out
 *  in steps, so that they stand clear of the ground; then their shadow on it, down and to the right. `trace` traces
 *  every vessel's course as one path, so each step is one stroke of them all: where two share a stem or cross,
 *  neither the clearing nor the shadow is doubled, and no vessel's clearing lies over another vessel. */
export function paintVesselGround(ctx: CanvasRenderingContext2D, trace: () => void, w: number) {
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const [more, a] of [[92, 0.1], [70, 0.12], [50, 0.14], [34, 0.12]]) { ctx.strokeStyle = `rgba(252,243,228,${a})`; ctx.lineWidth = w + more; trace(); ctx.stroke(); }
  ctx.translate(6, 9);
  for (const [more, a] of [[40, 0.08], [30, 0.1], [22, 0.16]]) { ctx.strokeStyle = `rgba(62,32,22,${a})`; ctx.lineWidth = w + more; trace(); ctx.stroke(); }
  ctx.restore();
}

/** Where a vessel forks, at (x, y): a rounded knot in the wall, so the split reads as one vessel becoming two, drawn
 *  as the vessels are and in the colouring they wear. */
export function paintJunction(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, colours: Colouring) {
  const [wash, lumen, centre] = colours, t = vesselTones(colours);
  const disc = (by: number, r: number, col: string) => { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x + SHADE.x * by, y + SHADE.y * by, r, 0, Math.PI * 2); ctx.fill(); };
  ctx.save(); ctx.lineCap = 'round';
  disc(0, w / 2 + BODY.outline / 2, INK);
  disc(0, w / 2 + BODY.wall / 2, wash); disc(-TO_LIGHT, w / 2 + BODY.wall / 2, wash);
  disc(2.2, w / 2 + 4.6, t.wallShade);
  // the wall's fibres, out from the knot's middle all the way round, darker away from the light
  for (const dark of [false, true]) {
    ctx.strokeStyle = dark ? t.fibreShade : t.fibreLit; ctx.lineWidth = FIBRE.pen; ctx.beginPath();
    for (let i = 0; i < 30; i++) {
      const a = (i / 30) * Math.PI * 2 + 0.1, cx = Math.cos(a), cy = Math.sin(a);
      if ((cx * SHADE.x + cy * SHADE.y > 0) !== dark) continue;
      ctx.moveTo(x + cx * (w / 2 + FIBRE.from), y + cy * (w / 2 + FIBRE.from)); ctx.lineTo(x + cx * (w / 2 + FIBRE.to + hash(i, 3) * FIBRE.vary), y + cy * (w / 2 + FIBRE.to + hash(i, 3) * FIBRE.vary));
    }
    ctx.stroke();
  }
  disc(0, w / 2 + BODY.edge / 2, 'rgba(35,26,20,0.62)');
  disc(0, w / 2, lumen);
  disc(w * 0.06, w * 0.41, t.lumenShade);
  disc(-w * 0.04, w * 0.37, t.lumenMid);
  disc(-w * 0.08, w * 0.25, centre);
  ctx.restore();
}

/** The colour of the tissue a map is drawn in, as it lies on the paper (`base`: its "r,g,b"), at strength `a`: what
 *  a vessel is veiled with where it runs off the map, deep in the tissue. */
export const tissueVeil = (base: string, a: number) => `rgba(${base.split(',').map((c) => Math.round(242 * 0.55 + Number(c) * 0.45)).join(',')},${a})`;

/** A vessel nothing comes up in the coming wave, as a plate leaves what it is not speaking of: drawn, but not coloured
 *  in. The paper's colour goes thinly over all of it (its line and its wall stand back a little) and strongly over its
 *  lumen alone, inside the lumen's own dark line. `trace` lays the outline of every such vessel of one width, so that
 *  a stem two of them share is veiled once. (Until 2026-12-29 one flat band covered wall and line together, each
 *  vessel by itself: a ghost of a pipe, and twice as strong on a shared stem.) */
export const QUIET = { lumen: 0.62, body: 0.2 };
const PAPER_RGB = [1, 3, 5].map((i) => parseInt(PAPER.slice(i, i + 2), 16)).join(',');
export function paintQuietVessel(ctx: CanvasRenderingContext2D, trace: () => void, w: number) {
  trace();
  ctx.strokeStyle = `rgba(${PAPER_RGB},${QUIET.body})`; ctx.lineWidth = w + BODY.outline; ctx.stroke();
  ctx.strokeStyle = `rgba(${PAPER_RGB},${QUIET.lumen})`; ctx.lineWidth = w - 2; ctx.stroke();
}
