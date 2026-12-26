// Each organ's own life while it is played (Phase 1 of the brief: "distinct idle animations appropriate to their
// anatomy"). The heart beats and the lungs breathe in draw.ts; here the others: the liver riding the diaphragm and its
// lobules regrowing when it recovers, blood pulsing out through the kidney from its hilum, red cells wandering the
// spleen's pulp, new blood cells leaving the marrow, a peristaltic wave down the stomach, lymph seeping into the node
// and its germinal centres swelling, sweat beading on the skin, the knee's joint fluid shimmering, and the eye's
// small quick glances. Drawn over the organ's image, in map units, and never on the simulation: nothing here changes
// how a game plays. Every one weakens as the organ does (less of it, more broken up) and stops as it fails; with
// reduced motion none is drawn. The timing and placement are pure functions, tested on their own.

import type { Placed } from './pictures';
import type { Condition } from './vitals';
import { seeded } from './ink';

export interface Vec { x: number; y: number }

/** How lively the organ's own motion is: full when healthy, fading as it greys and gone once it has failed. */
export function idleStrength(cond: Condition, fail = 0): number {
  return Math.max(0, Math.min(1, (1 - 0.75 * cond.grey) * (1 - 0.4 * cond.damage) * (1 - fail)));
}

/** The liver rides the diaphragm: down as the chest breathes in, back up as it breathes out (map units). Quicker and
 *  shallower as the organ weakens, as breathing gets. */
export function liverShift(t: number, effort: number): number {
  return 3.2 * (1 - 0.3 * effort) * Math.sin(t * 1.45 * (1 + 0.6 * effort));
}

/** Where a pulse is in its spread through the kidney (0 at the hilum, 1 at the capsule): one a beat, at the organ's
 *  pulse rate. */
export function perfusionPhase(t: number, hr: number): number {
  const k = (t * hr) % 1;
  return k < 0 ? k + 1 : k;
}

/** Where a peristaltic wave is along the stomach (0 at the fundus, 1 at the pylorus), or -1 between waves. About
 *  three a minute, as in life, slower and weaker as the organ fails. */
export function peristalsis(t: number, health: number): number {
  const period = 20 / Math.max(0.35, health), run = 9, k = t % period;
  return k < run ? k / run : -1;
}


export interface MarrowCell { x: number; y: number; kind: 'red' | 'white' | 'platelet'; alpha: number; r: number }
/** The blood cells leaving the marrow now: born along the cavity, drifting out through the bone's surface and fading.
 *  Fewer as it weakens (a failing marrow makes less blood). In the bone's own units: the shaft runs ±130 across and
 *  ±60 down. */
export function marrowCells(t: number, health: number): MarrowCell[] {
  const R = seeded(29), out: MarrowCell[] = [], n = 14, alive = Math.round(n * Math.max(0, Math.min(1, health)));
  for (let i = 0; i < n; i++) {
    const x0 = (R() - 0.5) * 240, side = R() < 0.5 ? -1 : 1, period = 5 + R() * 3, off = R() * period, kindR = R(), drift = (R() - 0.5) * 30;
    if (i >= alive) continue;
    const k = ((t + off) % period) / period;
    const y = side * (10 + k * 105), x = x0 + drift * k;
    const kind = kindR < 0.65 ? 'red' : kindR < 0.85 ? 'white' : 'platelet';
    // it swells into being in the cavity, then fades as it leaves into the blood
    const alpha = Math.min(1, k * 5) * (1 - Math.max(0, (k - 0.55) / 0.45));
    out.push({ x, y, kind, alpha, r: kind === 'white' ? 8.5 : kind === 'red' ? 7.5 : 3.6 });
  }
  return out;
}

/** The eye's gaze: it rests, then flicks to a new point (a saccade) every couple of seconds. Offsets in map units. */
export function gaze(t: number): { dx: number; dy: number } {
  const step = Math.floor(t / 2.3), R = seeded(step * 7919 + 13);
  return { dx: (R() - 0.5) * 10, dy: (R() - 0.5) * 7 };
}

/** Draws the organ's own motion over its image. `c`, `rx`, `ry` are the organ's centre and size on the map; `heal`
 *  is the recovery glow (1 as health returns, fading to 0); `hr` is its pulse, beats a second. */
export function drawOrganIdle(ctx: CanvasRenderingContext2D, id: string, c: Vec, rx: number, ry: number, t: number, cond: Condition, frac: number, heal: number, hr: number, fail: number, art?: Placed) {
  const k = idleStrength(cond, fail);
  if (k <= 0.01 && heal <= 0.01) return;
  ctx.save();
  if (id === 'liver') liver(ctx, c, rx, ry, t, heal);
  else if (id === 'kidney') kidney(ctx, c, rx, ry, t, k, hr, frac, !!art);
  else if (id === 'spleen') spleen(ctx, c, rx, ry, t, k);
  else if (id === 'marrow') marrow(ctx, c, rx, ry, t, k, frac);
  else if (id === 'stomach') stomach(ctx, c, rx, ry, t, k, frac, art);
  else if (id === 'lymphnode') lymphNode(ctx, c, rx, ry, t, k, art);
  else if (id === 'skin') skin(ctx, c, rx, ry, t, k);
  else if (id === 'knee') knee(ctx, c, rx, ry, t, k, art ? 20 : 0);
  else if (id === 'eye') eye(ctx, c, rx, ry, t, k, !!art);
  ctx.restore();
}

const INK = 'rgba(35,26,20,';

/** Recovery: liver lobules (small hexagons, each round a central vein) inked in green across the organ, growing in and
 *  fading as the glow does. */
function liver(ctx: CanvasRenderingContext2D, c: Vec, rx: number, ry: number, t: number, heal: number) {
  if (heal <= 0.01) return;
  const R = seeded(61);
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 26; i++) {
    const a = R() * Math.PI * 2, d = Math.sqrt(R()) * 0.78, x = c.x + Math.cos(a) * rx * d * 0.92 - rx * 0.05, y = c.y + Math.sin(a) * ry * d * 0.8 - ry * 0.05;
    const delay = R() * 0.5, grow = Math.max(0, Math.min(1, (1 - heal - delay * 0.4) * 2 + 0.4)), size = 9 + R() * 6;
    const al = heal * grow;
    if (al < 0.02) continue;
    ctx.strokeStyle = `rgba(47,106,42,${0.75 * al})`; ctx.fillStyle = `rgba(160,210,140,${0.25 * al})`;
    ctx.beginPath();
    for (let j = 0; j < 6; j++) { const b = j * Math.PI / 3 + 0.3; const px = x + Math.cos(b) * size * grow, py = y + Math.sin(b) * size * grow; j ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = `rgba(47,106,42,${0.7 * al})`; ctx.beginPath(); ctx.arc(x, y, 1.6, 0, Math.PI * 2); ctx.fill();
  }
  void t;
}

/** Perfusion: with each beat a red flush spreads from the hilum out through the cortex, fainter (and paler) as the
 *  kidney loses its healthy colour. */
function kidney(ctx: CanvasRenderingContext2D, c: Vec, rx: number, ry: number, t: number, k: number, hr: number, frac: number, art: boolean) {
  const p = perfusionPhase(t, hr), hx = c.x + rx * (art ? 0.5 : -0.55), hy = c.y; // (the painted one has its hilum on the right)
  ctx.beginPath(); ctx.ellipse(c.x + rx * 0.08, c.y, rx * 0.95, ry * 0.95, 0, 0, Math.PI * 2); ctx.clip();
  const r = 20 + p * rx * 1.7, al = 0.6 * k * (0.35 + 0.65 * frac) * Math.pow(1 - p, 1.3);
  const g = ctx.createRadialGradient(hx, hy, Math.max(1, r * 0.65), hx, hy, r);
  g.addColorStop(0, 'rgba(220,40,40,0)'); g.addColorStop(0.7, `rgba(220,40,40,${al})`); g.addColorStop(1, 'rgba(220,40,40,0)');
  ctx.fillStyle = g; ctx.fillRect(hx - r, hy - r, r * 2, r * 2);
}

/** The red pulp: red cells wandering slowly through the spleen, squeezing between its cords. */
function spleen(ctx: CanvasRenderingContext2D, c: Vec, rx: number, ry: number, t: number, k: number) {
  const R = seeded(43);
  ctx.strokeStyle = `${INK}${0.5 * k})`; ctx.lineWidth = 0.8;
  for (let i = 0; i < 16; i++) {
    const a0 = R() * Math.PI * 2, sp = (0.05 + R() * 0.07) * (R() < 0.5 ? 1 : -1), ring = 0.25 + R() * 0.5, wob = R() * 6;
    const a = a0 + t * sp, x = c.x + Math.cos(a) * rx * ring * 0.8 + Math.sin(t * 0.7 + wob) * 4, y = c.y + Math.sin(a) * ry * ring * 0.85;
    ctx.fillStyle = `rgba(200,60,60,${0.55 * k})`;
    ctx.beginPath(); ctx.ellipse(x, y, 6.5, 4.3, a, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
}

/** New blood leaving the marrow: red cells, white cells and platelets born along the cavity, drifting out through
 *  the bone and fading into the blood. */
function marrow(ctx: CanvasRenderingContext2D, c: Vec, rx: number, ry: number, t: number, k: number, frac: number) {
  const sx = rx / 260, sy = ry / 120;
  ctx.lineWidth = 0.8;
  for (const m of marrowCells(t, frac)) {
    const x = c.x + m.x * sx, y = c.y + m.y * sy, al = m.alpha * k;
    if (al < 0.03) continue;
    ctx.fillStyle = m.kind === 'red' ? `rgba(200,60,60,${0.8 * al})` : m.kind === 'white' ? `rgba(240,236,250,${0.9 * al})` : `rgba(190,150,200,${0.85 * al})`;
    ctx.strokeStyle = `${INK}${0.6 * al})`;
    ctx.beginPath();
    if (m.kind === 'red') ctx.ellipse(x, y, m.r, m.r * 0.7, 0.4, 0, Math.PI * 2); else ctx.arc(x, y, m.r, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    if (m.kind === 'white') { ctx.fillStyle = `rgba(120,80,170,${0.7 * al})`; ctx.beginPath(); ctx.arc(x + 1, y - 0.5, m.r * 0.45, 0, Math.PI * 2); ctx.fill(); }
  }
}

/** Peristalsis: a band of contracting muscle sweeping from the fundus down to the pylorus, about three a minute. */
function stomach(ctx: CanvasRenderingContext2D, c: Vec, rx: number, ry: number, t: number, k: number, frac: number, art?: Placed) {
  const p = peristalsis(t, frac);
  if (p < 0) return;
  // the J's centre line, in the stomach's own units: down the body, round the bottom, up the antrum to the pylorus
  const path: [number, number][] = art ? STOMACH_RUN.map(([u, v]) => [art.x + u * art.w, art.y + v * art.h]) : [[150, -125], [190, -20], [170, 110], [60, 165], [-70, 150], [-170, 80], [-225, 15]];
  const f = p * (path.length - 1), i = Math.min(path.length - 2, Math.floor(f)), u = f - i;
  const [x0, y0] = path[i], [x1, y1] = path[i + 1];
  const x = x0 + (x1 - x0) * u, y = y0 + (y1 - y0) * u, ang = Math.atan2(y1 - y0, x1 - x0);
  const sx = art ? 1 : rx / 200, sy = art ? 1 : ry / 150, fade = Math.sin(Math.PI * p) * k;
  ctx.translate(c.x + x * sx, c.y + y * sy); ctx.rotate(ang + Math.PI / 2);
  // the ring of muscle: a dark band across the stomach, with a lighter fold either side of it
  const w = (art ? 74 - 44 * p : 70 * (1 - 0.3 * p)) * Math.min(sx, sy);
  if (art) {
    // (on the painted wall: a soft furrow between two swellings, bowed the way it travels)
    for (const [d, h, c, a] of [[-15, 11, '255,236,224', 0.42], [15, 11, '255,236,224', 0.42], [0, 13, '128,34,40', 0.42]] as [number, number, string, number][]) {
      ctx.save(); ctx.translate(0, d); ctx.scale(w, h); const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      g.addColorStop(0, `rgba(${c},${a * fade})`); g.addColorStop(0.55, `rgba(${c},${a * 0.6 * fade})`); g.addColorStop(1, `rgba(${c},0)`); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 1, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
    return;
  }
  ctx.lineCap = 'round';
  ctx.strokeStyle = `rgba(110,40,50,${0.5 * fade})`; ctx.lineWidth = 12;
  ctx.beginPath(); ctx.moveTo(-w, 0); ctx.quadraticCurveTo(0, 6, w, 0); ctx.stroke();
  ctx.strokeStyle = `rgba(255,230,220,${0.3 * fade})`; ctx.lineWidth = 3;
  for (const d of [-8, 8]) { ctx.beginPath(); ctx.moveTo(-w * 0.9, d); ctx.quadraticCurveTo(0, d + 5, w * 0.9, d); ctx.stroke(); }
}

/** Lymph seeping in through the capsule and on to the hilum, and the germinal centres swelling slowly as they work. */
function lymphNode(ctx: CanvasRenderingContext2D, c: Vec, rx: number, ry: number, t: number, k: number, art?: Placed) {
  const R = seeded(37);
  for (let i = 0; i < (art ? FOLLICLES.length : 5); i++) {
    const a = R() * Math.PI * 2, d = 0.35 + R() * 0.35, ph = R() * 6;
    const x = art ? c.x + art.x + FOLLICLES[i][0] * art.w : c.x + Math.cos(a) * rx * d, y = art ? c.y + art.y + FOLLICLES[i][1] * art.h : c.y + Math.sin(a) * ry * d;
    const g = 0.5 + 0.5 * Math.sin(t * 0.8 + ph), r = (art ? 34 : 16) + 6 * g;
    const rg = ctx.createRadialGradient(x, y, 1, x, y, r);
    rg.addColorStop(0, `rgba(150,90,200,${0.4 * k * (0.5 + 0.5 * g)})`); rg.addColorStop(1, 'rgba(170,120,210,0)');
    ctx.fillStyle = rg; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // droplets of lymph: in at the capsule, inward to the hilum on the left
  const hx = art ? c.x + art.x + art.w * 0.4 : c.x - rx * 0.8, hy = art ? c.y + art.y + art.h * 0.95 : c.y;
  for (let i = 0; i < 12; i++) {
    const a = -1.3 + R() * 2.6 - (art ? 1.5 : 0), period = 6 + R() * 3, off = R() * period, q = ((t + off) % period) / period;
    const near = art ? 0.8 : 0.95, sx = c.x + Math.cos(a) * rx * near, sy = c.y + Math.sin(a) * ry * near;
    const x = sx + (hx - sx) * q, y = sy + (hy - sy) * q + Math.sin(q * Math.PI) * 14 * Math.sign(Math.sin(a));
    const al = k * Math.sin(Math.PI * q) * 0.85;
    ctx.fillStyle = `rgba(250,244,210,${al})`; ctx.strokeStyle = `${INK}${0.5 * al})`; ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.arc(x, y, 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
}

/** Sweat beading on the skin's surface at the pores and running off, catching the light. */
function skin(ctx: CanvasRenderingContext2D, c: Vec, rx: number, ry: number, t: number, k: number) {
  const R = seeded(19), w = rx * 1.9, h = ry * 1.75, top = c.y - h / 2;
  for (let i = 0; i < 9; i++) {
    const x = c.x - w / 2 + 24 + R() * (w - 48), period = 7 + R() * 5, off = R() * period, q = ((t + off) % period) / period;
    if (q > 0.7) continue;
    const grow = Math.min(1, q / 0.45), r = 1.5 + 4 * grow, al = k * (q < 0.55 ? 1 : 1 - (q - 0.55) / 0.15);
    const y = top - r * 0.6;
    ctx.fillStyle = `rgba(200,228,240,${0.75 * al})`; ctx.strokeStyle = `${INK}${0.55 * al})`; ctx.lineWidth = 0.9;
    ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.8, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = `rgba(255,255,255,${0.9 * al})`; ctx.beginPath(); ctx.arc(x - r * 0.35, y - r * 0.3, Math.max(0.6, r * 0.25), 0, Math.PI * 2); ctx.fill();
  }
}

/** The joint's synovial fluid: a pale sheen across the joint line, shifting slowly as the knee bears weight. */
function knee(ctx: CanvasRenderingContext2D, c: Vec, rx: number, ry: number, t: number, k: number, down: number) {
  const sway = Math.sin(t * 0.6), y = c.y + ry * 0.02 + down;
  ctx.beginPath(); ctx.ellipse(c.x, y, rx * 0.98, ry * 0.4, 0, 0, Math.PI * 2); ctx.clip();
  const x = c.x + sway * rx * 0.45, r = rx * 0.4;
  const g = ctx.createRadialGradient(x, y, 2, x, y, r);
  g.addColorStop(0, `rgba(255,250,225,${0.38 * k})`); g.addColorStop(1, 'rgba(255,250,225,0)');
  ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

/** The painted stomach's middle line, from under the gullet round to the pylorus, as shares of its picture. */
const STOMACH_RUN: [number, number][] = [[0.66, 0.24], [0.76, 0.42], [0.73, 0.64], [0.57, 0.77], [0.38, 0.75], [0.2, 0.67], [0.1, 0.8]];
/** The painted lymph node's three germinal centres, as shares of its picture. */
const FOLLICLES = [[0.625, 0.262], [0.27, 0.55], [0.572, 0.706]];
/** Where the painted eye's iris is, about the eye's centre, and its half-sizes: it looks out to the left. */
export const EYE_LOOKS = { x: -86, y: -29, rx: 73, ry: 101 };
/** The eye: the light on the cornea shifts with each small glance (the cornea faces down the map). */
function eye(ctx: CanvasRenderingContext2D, c: Vec, rx: number, ry: number, t: number, k: number, art: boolean) {
  const r = Math.min(rx, ry) * 1.05, g = gaze(t);
  const x = art ? c.x + EYE_LOOKS.x + 26 + g.dx * 0.6 : c.x - r * 0.18 + g.dx, y = art ? c.y + EYE_LOOKS.y + 44 + g.dy * 0.6 : c.y + r * 0.66 + g.dy;
  ctx.fillStyle = `rgba(255,255,255,${0.95 * k})`; ctx.strokeStyle = `${INK}${0.7 * k})`; ctx.lineWidth = 1.1;
  ctx.beginPath(); ctx.ellipse(x, y, 8, 5, -0.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = `rgba(255,255,255,${0.55 * k})`; ctx.beginPath(); ctx.arc(x + 9, y + 5, 2, 0, Math.PI * 2); ctx.fill();
}
