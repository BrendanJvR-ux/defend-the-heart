// The ground each organ's map lies on: its own tissue, painted as a plate from an old anatomy atlas (ink line, pale
// watercolour washes that pool at their edges, cross-hatched shade, on parchment). Every organ is a different place:
// the heart's muscle bundles, the lungs' foam of air sacs, the liver's six-sided lobules, the kidney's tubules and
// glomeruli, the spleen's red pulp and pale nodules, the marrow's lattice of bone, the stomach's folds and pits, the
// lymph node's follicles in a fine mesh, the skin's furrowed surface, the knee's cartilage, the retina's vessels.
//
// It is painted for any stretch of the world (the map itself and as far past its edge as a wide or tall window
// shows), and everything is anchored to the world, never to the stretch asked for: each feature belongs to a square
// of a fixed grid and is placed by a number made from that square alone, so the same tissue is there however the
// window is shaped. Decoration only: nothing here is read by the game, and its randomness is its own.

import type { LevelDef } from './config';
import { seeded, penLine } from './ink';
import type { Rect } from './viewport';

type Ctx = CanvasRenderingContext2D;
type Rand = () => number;
const TAU = Math.PI * 2;

/** A repeatable random stream for one square of a grid (and a salt, so each kind of feature has its own). */
function cellRand(ix: number, iy: number, salt: number): Rand {
  let h = (Math.imul(ix | 0, 73856093) ^ Math.imul(iy | 0, 19349663) ^ Math.imul(salt | 0, 83492791)) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) >>> 0; h = (h ^ (h >>> 13)) >>> 0;
  const R = seeded(h || 1);
  R(); R();
  return R;
}
/** Every grid square of size `g` that the stretch touches (and one more all round, since features overhang). */
function cells(ext: Rect, g: number, salt: number, f: (R: Rand, x0: number, y0: number, ix: number, iy: number) => void) {
  const i0 = Math.floor(ext.x / g) - 1, i1 = Math.ceil((ext.x + ext.w) / g), j0 = Math.floor(ext.y / g) - 1, j1 = Math.ceil((ext.y + ext.h) / g);
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) f(cellRand(i, j, salt), i * g, j * g, i, j);
}
/** The node of a grid square: a fixed point inside it (so neighbours can be joined into a lattice that never moves). */
function node(ix: number, iy: number, g: number, salt: number, spread = 0.7): [number, number] {
  const R = cellRand(ix, iy, salt);
  return [(ix + 0.5 + (R() - 0.5) * spread) * g, (iy + 0.5 + (R() - 0.5) * spread) * g];
}
const rgba = (rgb: string, a: number) => `rgba(${rgb},${Math.max(0, Math.min(1, a)).toFixed(3)})`;

/** A watercolour bloom: a soft wash, a touch deeper just inside its edge where the pigment pools as it dries. */
function bloom(c: Ctx, x: number, y: number, r: number, rgb: string, a: number) {
  const g = c.createRadialGradient(x, y, r * 0.05, x, y, r);
  g.addColorStop(0, rgba(rgb, a * 0.85)); g.addColorStop(0.62, rgba(rgb, a * 0.7)); g.addColorStop(0.84, rgba(rgb, a)); g.addColorStop(1, rgba(rgb, 0));
  c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
}
/** A patch of pen hatching: parallel lines inside a rough blob, a second set across them where it is darkest. */
function hatchPatch(c: Ctx, R: Rand, x: number, y: number, r: number, rgb: string, a: number) {
  c.save(); c.beginPath();
  for (let k = 0; k <= 14; k++) { const b = (k / 14) * TAU, rr = r * (0.7 + R() * 0.3); k ? c.lineTo(x + Math.cos(b) * rr, y + Math.sin(b) * rr * 0.8) : c.moveTo(x + Math.cos(b) * rr, y + Math.sin(b) * rr * 0.8); }
  c.closePath(); c.clip();
  c.strokeStyle = rgba(rgb, a); c.lineWidth = 0.8; c.beginPath();
  for (let d = -r * 2; d < r * 2; d += 6.5) { c.moveTo(x + d - r, y - r); c.lineTo(x + d + r, y + r); }
  c.stroke();
  c.strokeStyle = rgba(rgb, a * 0.6); c.beginPath();
  for (let d = -r * 2; d < r * 2; d += 9) { c.moveTo(x + d + r * 0.5, y - r); c.lineTo(x + d - r * 0.5, y + r * 0.4); }
  c.stroke(); c.restore();
}
/** A wavering line through points (the pen's hand is never quite steady). */
const pen = (c: Ctx, pts: { x: number; y: number }[], w: number, a: number, R: Rand, col?: string) => penLine(c, pts, w, a, R, col);
/** A tube seen from outside: a wash with an ink edge either side and a line of light along it. */
function tube(c: Ctx, pts: [number, number][], w: number, fill: string, edge: string, lw = 1.2) {
  const path = () => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); };
  c.lineCap = 'round'; c.lineJoin = 'round';
  c.strokeStyle = edge; c.lineWidth = w + lw * 2; path(); c.stroke();
  c.strokeStyle = fill; c.lineWidth = w; path(); c.stroke();
  c.strokeStyle = 'rgba(255,250,240,0.3)'; c.lineWidth = Math.max(0.8, w * 0.22); c.save(); c.translate(-w * 0.16, -w * 0.16); path(); c.stroke(); c.restore();
}

/** Each organ's colours: the wash over the parchment, the blooms that mottle it, its ink, and its hatching. */
interface Palette { base: string; baseA: number; blooms: [string, number][]; ink: string; hatch: string }
const PALETTES: Record<string, Palette> = {
  heart: { base: '204,92,80', baseA: 0.2, blooms: [['200,74,66', 0.2], ['226,150,128', 0.22], ['140,44,58', 0.15], ['236,190,160', 0.2]], ink: '110,34,30', hatch: '80,24,22' },
  lungs: { base: '228,152,170', baseA: 0.15, blooms: [['232,150,160', 0.2], ['160,196,226', 0.22], ['206,170,214', 0.16], ['246,214,206', 0.22]], ink: '150,70,90', hatch: '110,60,90' },
  liver: { base: '176,104,56', baseA: 0.22, blooms: [['168,92,40', 0.22], ['214,160,76', 0.2], ['128,60,36', 0.16], ['150,150,70', 0.1]], ink: '104,56,28', hatch: '80,40,20' },
  kidney: { base: '176,84,96', baseA: 0.19, blooms: [['168,60,76', 0.2], ['150,84,120', 0.16], ['226,170,140', 0.2], ['220,200,130', 0.1]], ink: '120,46,56', hatch: '90,30,44' },
  spleen: { base: '140,50,100', baseA: 0.22, blooms: [['150,36,70', 0.22], ['110,50,130', 0.18], ['196,90,110', 0.18], ['90,30,70', 0.14]], ink: '96,30,66', hatch: '70,20,50' },
  marrow: { base: '216,182,120', baseA: 0.22, blooms: [['226,196,128', 0.24], ['190,70,60', 0.14], ['246,232,190', 0.26], ['170,120,70', 0.14]], ink: '110,84,50', hatch: '90,64,36' },
  stomach: { base: '224,124,100', baseA: 0.2, blooms: [['226,120,100', 0.2], ['244,180,150', 0.22], ['190,84,80', 0.15], ['214,196,120', 0.1]], ink: '130,52,46', hatch: '100,36,32' },
  lymphnode: { base: '112,122,184', baseA: 0.19, blooms: [['104,116,190', 0.2], ['170,150,214', 0.2], ['130,186,196', 0.14], ['216,214,240', 0.22]], ink: '60,70,130', hatch: '44,50,104' },
  skin: { base: '226,162,122', baseA: 0.2, blooms: [['232,160,130', 0.2], ['240,196,160', 0.22], ['206,120,110', 0.13], ['190,140,96', 0.14]], ink: '140,88,66', hatch: '110,66,48' },
  knee: { base: '168,188,206', baseA: 0.19, blooms: [['150,180,210', 0.2], ['236,228,206', 0.26], ['190,170,200', 0.12], ['214,196,160', 0.16]], ink: '84,104,130', hatch: '60,80,108' },
  eye: { base: '206,140,70', baseA: 0.2, blooms: [['214,130,60', 0.22], ['190,84,50', 0.16], ['236,190,110', 0.22], ['150,90,70', 0.12]], ink: '120,62,34', hatch: '96,44,24' },
};
export const tissuePalette = (id: string): Palette => PALETTES[id] ?? PALETTES.heart;
/** The colour an organ's ground comes to, taken as a whole: its wash over the parchment. */
const groundTone = (P: Palette) => { const b = P.base.split(',').map(Number), k = P.baseA + 0.08; return [242, 233, 212].map((v, i) => Math.round(v * (1 - k) + b[i] * k)).join(','); };
/** How much of that is laid back over the tissue's fine drawing. */
const GROUND_VEIL = 0.36;

// ── Each organ's own structure ──────────────────────────────────────────────────────────────────────────────────

/** Cardiac muscle: broad bundles sweeping across in shallow arcs, striated, branching into their neighbours. */
function heartTissue(c: Ctx, ext: Rect, P: Palette, D: number) {
  const band = 62, x0 = ext.x - 60, x1 = ext.x + ext.w + 60;
  for (let j = Math.floor((ext.y - 260) / band); j * band < ext.y + ext.h + 260; j++) {
    const R = cellRand(j, 3, 11), amp = 44 + R() * 34, ph = R() * TAU, tilt = (R() - 0.5) * 0.1, wl = 1000 + R() * 600, wide = band * (0.74 + R() * 0.2);
    const yAt = (x: number) => j * band + Math.sin((x / wl) * TAU + ph) * amp + (x - 1000) * tilt + Math.sin(x / 211 + j * 1.7) * 8;
    const run = (off: number) => { c.beginPath(); for (let x = x0; x <= x1; x += 22) { const y = yAt(x) + off; x === x0 ? c.moveTo(x, y) : c.lineTo(x, y); } };
    c.lineCap = 'butt';
    run(0); c.strokeStyle = rgba(j & 1 ? '176,60,54' : '196,84,70', 0.085 + R() * 0.06); c.lineWidth = wide; c.stroke();
    // the bundle's edges, in ink, heavier on its lower (shaded) side
    run(-wide / 2); c.strokeStyle = rgba(P.ink, 0.19); c.lineWidth = 1; c.stroke();
    run(wide / 2); c.strokeStyle = rgba(P.ink, 0.32); c.lineWidth = 1.5; c.stroke();
    run(wide / 2 - 4); c.strokeStyle = rgba(P.hatch, 0.12); c.lineWidth = 5; c.stroke();
    // striations: fine ticks across the fibre, in runs with gaps; here and there a stepped disc where two cells join
    c.strokeStyle = rgba(P.ink, 0.2); c.lineWidth = 0.8; c.beginPath();
    for (let x = x0 + R() * 12; x < x1; x += 9 + R() * 3) {
      if (R() < 0.22 * (2 - D)) { x += 30 + R() * 60; continue; }
      const y = yAt(x), dy = yAt(x + 4) - y, a = Math.atan2(dy, 4) + Math.PI / 2, l = wide * (0.26 + R() * 0.16);
      c.moveTo(x - Math.cos(a) * l, y - Math.sin(a) * l); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
    }
    c.stroke();
    for (let x = x0 + R() * 200; x < x1; x += 190 + R() * 160) {
      const y = yAt(x);
      c.strokeStyle = rgba(P.ink, 0.42); c.lineWidth = 1.6; c.beginPath();
      c.moveTo(x - 3, y - wide * 0.4); c.lineTo(x - 3, y - wide * 0.12); c.lineTo(x + 3, y - wide * 0.12); c.lineTo(x + 3, y + wide * 0.16); c.lineTo(x - 2, y + wide * 0.16); c.lineTo(x - 2, y + wide * 0.4); c.stroke();
      // a nucleus in the middle of the cell beyond it
      const nx = x + 60 + R() * 50, ny = yAt(nx);
      c.fillStyle = rgba('96,36,70', 0.26); c.beginPath(); c.ellipse(nx, ny, 9, 4, Math.atan2(yAt(nx + 4) - ny, 4), 0, TAU); c.fill();
      c.strokeStyle = rgba(P.ink, 0.3); c.lineWidth = 0.7; c.stroke();
    }
    // a branch slanting down into the bundle below
    for (let x = x0 + R() * 400; x < x1; x += 420 + R() * 380) {
      const y = yAt(x) + wide / 2;
      c.strokeStyle = rgba('186,72,62', 0.16); c.lineWidth = 16; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y - 4); c.quadraticCurveTo(x + 30, y + 10, x + 70, y + band - wide / 2 + 8); c.stroke();
      c.strokeStyle = rgba(P.ink, 0.26); c.lineWidth = 0.9; c.beginPath(); c.moveTo(x - 8, y); c.quadraticCurveTo(x + 22, y + 14, x + 62, y + band - wide / 2 + 10); c.stroke();
    }
  }
  // capillaries threading between the bundles
  cells(ext, 380, 21, (R, cx, cy) => {
    let x = cx + R() * 380, y = cy + R() * 380, a = (R() - 0.5) * 0.8; const pts = [{ x, y }];
    for (let k = 0; k < 16; k++) { a += (R() - 0.5) * 0.5; x += Math.cos(a) * 16; y += Math.sin(a) * 16; pts.push({ x, y }); }
    pen(c, pts, 1.6, 0.3, R, '#a03030');
  });
}

/** The lungs: a foam of thin-walled air sacs in clusters, a net of capillaries on each, and small airways ringed
 *  with cartilage branching through them. */
function lungTissue(c: Ctx, ext: Rect, P: Palette, D: number) {
  cells(ext, 118, 31, (R, cx, cy) => {
    const n = 4 + Math.floor(R() * 3 * D);
    for (let i = 0; i < n; i++) {
      const x = cx + R() * 118, y = cy + R() * 118, r = 15 + R() * 19;
      c.fillStyle = rgba('252,232,234', 0.4); c.strokeStyle = rgba(P.ink, 0.34); c.lineWidth = 1.3;
      c.beginPath(); for (let k = 0; k <= 9; k++) { const b = (k / 9) * TAU, rr = r * (0.88 + R() * 0.2); k ? c.lineTo(x + Math.cos(b) * rr, y + Math.sin(b) * rr) : c.moveTo(x + Math.cos(b) * rr, y + Math.sin(b) * rr); }
      c.closePath(); c.fill(); c.stroke();
      // the sac's shaded side, and a capillary lying over its wall
      c.strokeStyle = rgba('186,96,120', 0.22); c.lineWidth = 2.6; c.beginPath(); c.arc(x, y, r * 0.78, 0.3, 1.9); c.stroke();
      if (R() < 0.6) { c.strokeStyle = rgba('180,50,60', 0.26); c.lineWidth = 0.9; c.beginPath(); c.arc(x + (R() - 0.5) * r, y + (R() - 0.5) * r, r * (0.4 + R() * 0.4), R() * TAU, R() * TAU + 1.6); c.stroke(); }
    }
  });
  cells(ext, 620, 37, (R, cx, cy) => {
    const airway = (x: number, y: number, a: number, len: number, w: number, d: number) => {
      const pts: [number, number][] = [[x, y]]; let px = x, py = y;
      for (let k = 0; k < 5; k++) { a += (R() - 0.5) * 0.3; px += Math.cos(a) * len / 5; py += Math.sin(a) * len / 5; pts.push([px, py]); }
      tube(c, pts, w, rgba('238,206,190', 0.62), rgba(P.ink, 0.42));
      // cartilage rings across it
      c.strokeStyle = rgba(P.ink, 0.3); c.lineWidth = 1;
      for (let k = 1; k < pts.length; k++) { const [ax, ay] = pts[k - 1], [bx, by] = pts[k], t = Math.atan2(by - ay, bx - ax) + Math.PI / 2, mx = (ax + bx) / 2, my = (ay + by) / 2; c.beginPath(); c.moveTo(mx - Math.cos(t) * w * 0.5, my - Math.sin(t) * w * 0.5); c.lineTo(mx + Math.cos(t) * w * 0.5, my + Math.sin(t) * w * 0.5); c.stroke(); }
      if (d > 0 && w > 4) { airway(px, py, a - 0.5 - R() * 0.3, len * 0.72, w * 0.68, d - 1); airway(px, py, a + 0.5 + R() * 0.3, len * 0.72, w * 0.68, d - 1); }
    };
    airway(cx + R() * 620, cy + R() * 620, R() * TAU, 150 + R() * 80, 13, D > 0.8 ? 2 : 1);
  });
}

/** The liver: six-sided lobules, each round a central vein with its plates of cells running in to it, and a portal
 *  triad (artery, vein, bile duct) where three lobules meet. */
function liverTissue(c: Ctx, ext: Rect, P: Palette, D: number) {
  const s = 60, hx = s * Math.sqrt(3), vy = s * 1.5;
  for (let row = Math.floor(ext.y / vy) - 1; row * vy < ext.y + ext.h + s; row++) for (let col = Math.floor(ext.x / hx) - 1; col * hx < ext.x + ext.w + hx; col++) {
    const R = cellRand(col, row, 41), cx = col * hx + (row & 1 ? hx / 2 : 0), cy = row * vy;
    const corner = (k: number): [number, number] => { const a = Math.PI / 6 + (k * Math.PI) / 3; return [cx + Math.cos(a) * s, cy + Math.sin(a) * s]; };
    c.beginPath(); for (let k = 0; k <= 6; k++) { const [x, y] = corner(k); k ? c.lineTo(x, y) : c.moveTo(x, y); }
    c.fillStyle = rgba(R() < 0.5 ? '176,100,44' : '150,80,40', 0.05 + R() * 0.1); c.fill();
    c.strokeStyle = rgba(P.ink, 0.36); c.lineWidth = 1.5; c.stroke();
    // plates of liver cells, a little wavering, running in to the central vein
    c.strokeStyle = rgba(P.ink, 0.15); c.lineWidth = 0.9; c.beginPath();
    const n = D > 0.8 ? 18 : 10;
    for (let k = 0; k < n; k++) { const a = (k / n) * TAU + R() * 0.2, r1 = s * (0.74 + R() * 0.14); c.moveTo(cx + Math.cos(a) * 9, cy + Math.sin(a) * 9); c.quadraticCurveTo(cx + Math.cos(a + 0.12) * s * 0.45, cy + Math.sin(a + 0.12) * s * 0.45, cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); }
    c.stroke();
    c.fillStyle = rgba('112,40,40', 0.42); c.beginPath(); c.arc(cx, cy, 6, 0, TAU); c.fill();
    c.strokeStyle = rgba(P.ink, 0.5); c.lineWidth = 1.1; c.stroke();
    c.fillStyle = 'rgba(250,236,220,0.5)'; c.beginPath(); c.arc(cx - 1.6, cy - 1.6, 2, 0, TAU); c.fill();
    // the portal triads at two of its corners (each corner is shared by three lobules, so every one gets its triad once)
    for (const k of [0, 1]) {
      const [x, y] = corner(k);
      c.fillStyle = rgba('250,236,214', 0.6); c.beginPath(); c.arc(x, y, 9.5, 0, TAU); c.fill();
      c.lineWidth = 0.9; c.strokeStyle = rgba(P.ink, 0.5);
      c.fillStyle = rgba('70,96,150', 0.6); c.beginPath(); c.arc(x - 2.5, y + 2, 4, 0, TAU); c.fill(); c.stroke();
      c.fillStyle = rgba('184,50,46', 0.65); c.beginPath(); c.arc(x + 4, y + 1, 2.6, 0, TAU); c.fill(); c.stroke();
      c.fillStyle = rgba('120,140,50', 0.7); c.beginPath(); c.arc(x + 0.5, y - 4.5, 2.2, 0, TAU); c.fill(); c.stroke();
    }
  }
}

/** The kidney: straight rays of collecting ducts running in towards the organ, the looped and twisted tubules
 *  between them, and the glomeruli (a tuft of capillaries in its capsule) that feed them. */
function kidneyTissue(c: Ctx, ext: Rect, P: Palette, D: number, O: { x: number; y: number }) {
  const far = Math.hypot(Math.max(O.x - ext.x, ext.x + ext.w - O.x), Math.max(O.y - ext.y, ext.y + ext.h - O.y));
  // medullary rays: bundles of fine straight lines, broken, all pointing at the organ
  for (let i = 0; i < 64; i++) {
    const R = cellRand(i, 5, 53), a = (i / 64) * TAU + (R() - 0.5) * 0.04;
    c.strokeStyle = rgba(P.ink, 0.16); c.lineWidth = 0.9;
    for (let k = -2; k <= 2; k++) {
      const b = a + k * 0.011; c.beginPath();
      for (let r = 300 + R() * 60; r < far; r += 70 + R() * 90) { const r2 = Math.min(far, r + 40 + R() * 70); c.moveTo(O.x + Math.cos(b) * r, O.y + Math.sin(b) * r); c.lineTo(O.x + Math.cos(b) * r2, O.y + Math.sin(b) * r2); }
      c.stroke();
    }
    if (i % 2 === 0) { const g = c.createLinearGradient(O.x + Math.cos(a) * 300, O.y + Math.sin(a) * 300, O.x + Math.cos(a) * far, O.y + Math.sin(a) * far); g.addColorStop(0, rgba('150,60,84', 0)); g.addColorStop(0.3, rgba('150,60,84', 0.1)); g.addColorStop(1, rgba('150,60,84', 0.04)); c.strokeStyle = g; c.lineWidth = 26; c.beginPath(); c.moveTo(O.x + Math.cos(a) * 300, O.y + Math.sin(a) * 300); c.lineTo(O.x + Math.cos(a) * far, O.y + Math.sin(a) * far); c.stroke(); }
  }
  cells(ext, 190, 57, (R, cx, cy) => {
    // a convoluted tubule: a tube that doubles back on itself
    let x = cx + R() * 190, y = cy + R() * 190, a = R() * TAU; const pts: [number, number][] = [[x, y]];
    for (let k = 0; k < 16; k++) { a += (R() - 0.5) * 1.7; x += Math.cos(a) * 13; y += Math.sin(a) * 13; pts.push([x, y]); }
    tube(c, pts, 6.5, rgba('214,150,136', 0.5), rgba(P.ink, 0.34), 1);
    // a glomerulus
    if (R() < 0.75 * D + 0.2) {
      const gx = cx + R() * 190, gy = cy + R() * 190, r = 13 + R() * 5;
      c.fillStyle = rgba('250,236,226', 0.7); c.strokeStyle = rgba(P.ink, 0.5); c.lineWidth = 1.3; c.beginPath(); c.arc(gx, gy, r, 0, TAU); c.fill(); c.stroke();
      c.fillStyle = rgba('186,62,72', 0.42); c.strokeStyle = rgba('120,30,40', 0.5); c.lineWidth = 0.8;
      for (let k = 0; k < 7; k++) { const b = R() * TAU, d = R() * r * 0.45; c.beginPath(); c.arc(gx + Math.cos(b) * d, gy + Math.sin(b) * d, r * 0.3, 0, TAU); c.fill(); c.stroke(); }
      c.strokeStyle = rgba('170,40,50', 0.5); c.lineWidth = 2; c.beginPath(); c.moveTo(gx + r, gy); c.lineTo(gx + r + 10, gy - 4); c.stroke();
    }
  });
}

/** The spleen: red pulp crowded with cells and crossed by its cords, pale islands of white pulp round a small
 *  artery, and bands of fibre (trabeculae) running through. */
function spleenTissue(c: Ctx, ext: Rect, P: Palette, D: number) {
  cells(ext, 130, 61, (R, cx, cy) => {
    const n = Math.round(46 * D);
    for (let i = 0; i < n; i++) { c.fillStyle = rgba(R() < 0.8 ? '150,30,56' : '96,40,110', 0.14 + R() * 0.16); c.beginPath(); c.arc(cx + R() * 130, cy + R() * 130, 1 + R() * 1.8, 0, TAU); c.fill(); }
    for (let i = 0; i < 3; i++) { let x = cx + R() * 130, y = cy + R() * 130, a = R() * TAU; const pts = [{ x, y }]; for (let k = 0; k < 6; k++) { a += (R() - 0.5) * 0.9; x += Math.cos(a) * 9; y += Math.sin(a) * 9; pts.push({ x, y }); } pen(c, pts, 2.2, 0.2, R, '#7a1e3c'); }
  });
  cells(ext, 520, 63, (R, cx, cy) => {
    // a trabecula: a pale band with its fibres drawn along it
    let x = cx + R() * 520, y = cy + R() * 520, a = R() * TAU; const pts: [number, number][] = [[x, y]];
    for (let k = 0; k < 9; k++) { a += (R() - 0.5) * 0.4; x += Math.cos(a) * 34; y += Math.sin(a) * 34; pts.push([x, y]); }
    tube(c, pts, 11, rgba('238,214,206', 0.5), rgba(P.ink, 0.36), 1.1);
  });
  cells(ext, 340, 67, (R, cx, cy) => {
    const x = cx + 50 + R() * 240, y = cy + 50 + R() * 240, r = 34 + R() * 20;
    bloom(c, x, y, r * 1.5, '110,40,110', 0.16);
    c.fillStyle = rgba('246,234,238', 0.72); c.strokeStyle = rgba(P.ink, 0.46); c.lineWidth = 1.4;
    c.beginPath(); for (let k = 0; k <= 12; k++) { const b = (k / 12) * TAU, rr = r * (0.9 + R() * 0.16); k ? c.lineTo(x + Math.cos(b) * rr, y + Math.sin(b) * rr) : c.moveTo(x + Math.cos(b) * rr, y + Math.sin(b) * rr); }
    c.closePath(); c.fill(); c.stroke();
    c.setLineDash([3, 4]); c.strokeStyle = rgba('96,60,130', 0.4); c.lineWidth = 1; c.beginPath(); c.arc(x, y, r * 0.66, 0, TAU); c.stroke(); c.setLineDash([]);
    for (let i = 0; i < 26; i++) { const b = R() * TAU, d = Math.sqrt(R()) * r * 0.85; c.fillStyle = rgba('90,70,150', 0.3); c.beginPath(); c.arc(x + Math.cos(b) * d, y + Math.sin(b) * d, 1.3, 0, TAU); c.fill(); }
    c.fillStyle = rgba('190,44,50', 0.7); c.strokeStyle = rgba(P.ink, 0.6); c.lineWidth = 1; c.beginPath(); c.arc(x + r * 0.3, y - r * 0.1, 3.6, 0, TAU); c.fill(); c.stroke();
  });
}

/** Bone marrow: a lattice of bony struts (each joined to its neighbours, so the sponge never breaks off), and in the
 *  spaces fat cells, islands of young blood cells, and now and then a great many-lobed megakaryocyte. */
function marrowTissue(c: Ctx, ext: Rect, P: Palette, D: number) {
  const G = 250;
  cells(ext, G, 71, (R, _x, _y, ix, iy) => {
    const [ax, ay] = node(ix, iy, G, 73);
    for (const [dx, dy] of [[1, 0], [0, 1], [1, 1]] as const) {
      if (dx && dy && R() < 0.6) continue;
      const [bx, by] = node(ix + dx, iy + dy, G, 73), mx = (ax + bx) / 2 + (R() - 0.5) * 70, my = (ay + by) / 2 + (R() - 0.5) * 70, w = 15 + R() * 12;
      const path = () => { c.beginPath(); c.moveTo(ax, ay); c.quadraticCurveTo(mx, my, bx, by); };
      c.lineCap = 'round';
      c.strokeStyle = rgba(P.ink, 0.46); c.lineWidth = w + 2.6; path(); c.stroke();
      c.strokeStyle = rgba('240,226,188', 0.9); c.lineWidth = w; path(); c.stroke();
      // the bone's layers, drawn along the strut, and a few cells walled into it
      c.strokeStyle = rgba(P.ink, 0.2); c.lineWidth = 0.8; c.save(); c.translate(1.5, 2.5); path(); c.stroke(); c.restore();
      c.strokeStyle = rgba('255,250,232', 0.5); c.lineWidth = w * 0.3; c.save(); c.translate(-w * 0.16, -w * 0.18); path(); c.stroke(); c.restore();
      c.fillStyle = rgba(P.ink, 0.4); for (let k = 0; k < 3; k++) { const u = 0.2 + R() * 0.6, x = (1 - u) * (1 - u) * ax + 2 * (1 - u) * u * mx + u * u * bx, y = (1 - u) * (1 - u) * ay + 2 * (1 - u) * u * my + u * u * by; c.beginPath(); c.ellipse(x, y, 2.4, 1.1, R() * 3, 0, TAU); c.fill(); }
    }
    c.fillStyle = rgba('240,226,188', 0.9); c.strokeStyle = rgba(P.ink, 0.4); c.lineWidth = 1.3; c.beginPath(); c.arc(ax, ay, 15, 0, TAU); c.fill();
  });
  cells(ext, 125, 79, (R, cx, cy) => {
    for (let i = 0; i < 2; i++) { const x = cx + R() * 125, y = cy + R() * 125, r = 10 + R() * 11; c.fillStyle = rgba('255,246,214', 0.42); c.strokeStyle = rgba('150,120,70', 0.34); c.lineWidth = 1; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.stroke(); c.fillStyle = 'rgba(255,255,244,0.45)'; c.beginPath(); c.arc(x - r * 0.3, y - r * 0.3, r * 0.26, 0, TAU); c.fill(); }
    // an island of young blood cells
    if (R() < 0.7) { const x = cx + R() * 125, y = cy + R() * 125, n = Math.round((7 + R() * 9) * D); for (let i = 0; i < n; i++) { const b = R() * TAU, d = Math.sqrt(R()) * 22; c.fillStyle = rgba(R() < 0.6 ? '186,50,56' : '110,70,150', 0.4 + R() * 0.2); c.beginPath(); c.arc(x + Math.cos(b) * d, y + Math.sin(b) * d, 2.2 + R() * 1.6, 0, TAU); c.fill(); } }
  });
  cells(ext, 560, 83, (R, cx, cy) => {
    const x = cx + R() * 560, y = cy + R() * 560;
    c.fillStyle = rgba('190,150,200', 0.5); c.strokeStyle = rgba('80,50,110', 0.55); c.lineWidth = 1.2; c.beginPath(); c.arc(x, y, 17, 0, TAU); c.fill(); c.stroke();
    c.fillStyle = rgba('96,56,140', 0.55); for (let k = 0; k < 5; k++) { const b = (k / 5) * TAU + R(); c.beginPath(); c.arc(x + Math.cos(b) * 6, y + Math.sin(b) * 6, 5.2, 0, TAU); c.fill(); }
  });
}

/** The stomach's lining: long wavering folds (rugae), lit along their crests and hatched in their furrows, and the
 *  mouths of the gastric pits in rows between them. */
function stomachTissue(c: Ctx, ext: Rect, P: Palette, D: number) {
  const gap = 56, y0 = ext.y - 80, y1 = ext.y + ext.h + 80;
  for (let i = Math.floor((ext.x - 200) / gap); i * gap < ext.x + ext.w + 200; i++) {
    const R = cellRand(i, 9, 91), ph = R() * TAU, amp = 22 + R() * 16, wl = 520 + R() * 260, w = 20 + R() * 10;
    const xAt = (y: number) => i * gap + Math.sin((y / wl) * TAU + ph) * amp + Math.sin(y / 97 + i) * 5 + (y - 600) * 0.12;
    const run = (off: number) => { c.beginPath(); for (let y = y0; y <= y1; y += 20) { const x = xAt(y) + off; y === y0 ? c.moveTo(x, y) : c.lineTo(x, y); } };
    c.lineCap = 'butt';
    run(0); c.strokeStyle = rgba('214,100,86', 0.17); c.lineWidth = w; c.stroke();
    run(w * 0.5); c.strokeStyle = rgba(P.ink, 0.4); c.lineWidth = 1.5; c.stroke();
    run(w * 0.5 + 4); c.strokeStyle = rgba(P.hatch, 0.14); c.lineWidth = 7; c.stroke();
    run(-w * 0.5); c.strokeStyle = rgba(P.ink, 0.2); c.lineWidth = 0.9; c.stroke();
    run(-w * 0.18); c.strokeStyle = 'rgba(255,240,226,0.34)'; c.lineWidth = w * 0.24; c.stroke();
    // gastric pits in the furrow beside it
    c.fillStyle = rgba('120,44,44', 0.3); c.strokeStyle = rgba(P.ink, 0.3); c.lineWidth = 0.7;
    const step = D > 0.8 ? 19 : 34;
    for (let y = y0 + R() * 19; y < y1; y += step + R() * 5) { const x = xAt(y) + w * 0.5 + 13 + (R() - 0.5) * 5; c.beginPath(); c.ellipse(x, y, 2.6, 4, 0.2, 0, TAU); c.fill(); c.stroke(); }
  }
}

/** A lymph node: follicles (a dark mantle of cells round a pale germinal centre) in a fine mesh of fibres, the whole
 *  crowded with lymphocytes, with pale sinuses winding between. */
function lymphTissue(c: Ctx, ext: Rect, P: Palette, D: number) {
  const G = 92;
  c.strokeStyle = rgba(P.ink, 0.2); c.lineWidth = 0.8; c.beginPath();
  cells(ext, G, 101, (R, _x, _y, ix, iy) => {
    const [ax, ay] = node(ix, iy, G, 103, 0.9);
    for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [1, -1]] as const) { if ((dx && dy) && R() < 0.5) continue; const [bx, by] = node(ix + dx, iy + dy, G, 103, 0.9); c.moveTo(ax, ay); c.lineTo(bx, by); }
  });
  c.stroke();
  cells(ext, 110, 107, (R, cx, cy) => { const n = Math.round(30 * D); for (let i = 0; i < n; i++) { c.fillStyle = rgba(R() < 0.75 ? '60,70,140' : '110,70,150', 0.16 + R() * 0.14); c.beginPath(); c.arc(cx + R() * 110, cy + R() * 110, 1.5 + R() * 1.3, 0, TAU); c.fill(); } });
  cells(ext, 620, 109, (R, cx, cy) => {
    let x = cx + R() * 620, y = cy + R() * 620, a = R() * TAU; const pts: [number, number][] = [[x, y]];
    for (let k = 0; k < 12; k++) { a += (R() - 0.5) * 0.7; x += Math.cos(a) * 36; y += Math.sin(a) * 36; pts.push([x, y]); }
    tube(c, pts, 17, rgba('236,236,250', 0.42), rgba(P.ink, 0.22), 0.8);
  });
  cells(ext, 320, 113, (R, cx, cy) => {
    const x = cx + 40 + R() * 240, y = cy + 40 + R() * 240, r = 38 + R() * 22;
    c.fillStyle = rgba('74,84,156', 0.3); c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
    for (let i = 0; i < 60 * D; i++) { const b = R() * TAU, d = r * (0.62 + R() * 0.38); c.fillStyle = rgba('50,56,120', 0.36); c.beginPath(); c.arc(x + Math.cos(b) * d, y + Math.sin(b) * d, 1.6, 0, TAU); c.fill(); }
    c.strokeStyle = rgba(P.ink, 0.5); c.lineWidth = 1.3; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke();
    c.fillStyle = rgba('248,242,252', 0.78); c.beginPath(); c.ellipse(x + 5, y - 4, r * 0.56, r * 0.5, 0.4, 0, TAU); c.fill();
    c.strokeStyle = rgba(P.ink, 0.3); c.lineWidth = 0.8; c.stroke();
    for (let i = 0; i < 9; i++) { const b = R() * TAU, d = R() * r * 0.4; c.fillStyle = rgba('140,110,180', 0.4); c.beginPath(); c.arc(x + 5 + Math.cos(b) * d, y - 4 + Math.sin(b) * d, 2.4, 0, TAU); c.fill(); }
  });
}

/** The skin's surface under a lens: furrows crossing in three directions into small lozenges, pores where they
 *  meet, fine hairs lying over it each with its shadow, and here and there a freckle. */
function skinTissue(c: Ctx, ext: Rect, P: Palette, D: number) {
  const span = Math.hypot(ext.w, ext.h), mx = ext.x + ext.w / 2, my = ext.y + ext.h / 2;
  for (const [ang, gap, salt] of [[0.42, 46, 1], [-0.62, 54, 2], [1.5, 88, 3]] as const) {
    const ca = Math.cos(ang), sa = Math.sin(ang), nx = -sa, ny = ca, k0 = Math.floor((mx * nx + my * ny - span / 2) / gap), k1 = Math.ceil((mx * nx + my * ny + span / 2) / gap);
    for (let k = k0; k <= k1; k++) {
      const R = cellRand(k, salt, 121), off = k * gap, pts = [], t0 = mx * ca + my * sa - span / 2;
      for (let t = t0; t <= t0 + span; t += 30) { const wob = Math.sin(t / 70 + k * 1.3) * 5 + Math.sin(t / 23 + k) * 1.6; pts.push({ x: ca * t + nx * (off + wob), y: sa * t + ny * (off + wob) }); }
      pen(c, pts, salt === 3 ? 0.9 : 1.3, salt === 3 ? 0.2 : 0.3, R, `rgb(${P.ink})`);
      if (salt !== 3) { c.strokeStyle = rgba(P.hatch, 0.08); c.lineWidth = 6; c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p.x + 2, p.y + 3) : c.moveTo(p.x + 2, p.y + 3))); c.stroke(); }
    }
  }
  cells(ext, 150, 127, (R, cx, cy) => {
    for (let i = 0; i < 3; i++) { const x = cx + R() * 150, y = cy + R() * 150; c.fillStyle = rgba('110,60,46', 0.34); c.beginPath(); c.ellipse(x, y, 2.6, 1.8, R() * 3, 0, TAU); c.fill(); c.strokeStyle = rgba('250,226,206', 0.5); c.lineWidth = 1; c.beginPath(); c.arc(x, y, 4.4, 3.4, 5.4); c.stroke(); }
    if (R() < 0.55 * D) {
      // a hair: a tapering stroke from its follicle, and its shadow on the skin beside it
      const x = cx + R() * 150, y = cy + R() * 150, a = -0.9 + (R() - 0.5) * 0.7, l = 70 + R() * 70, ex = x + Math.cos(a) * l, ey = y + Math.sin(a) * l, bx = x + Math.cos(a - 0.25) * l * 0.5, by = y + Math.sin(a - 0.25) * l * 0.5;
      c.lineCap = 'round';
      c.strokeStyle = rgba('90,50,36', 0.12); c.lineWidth = 3; c.beginPath(); c.moveTo(x + 4, y + 6); c.quadraticCurveTo(bx + 5, by + 8, ex + 6, ey + 9); c.stroke();
      c.strokeStyle = rgba('74,44,30', 0.62); c.lineWidth = 2; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(bx, by, (bx + ex) / 2, (by + ey) / 2); c.stroke();
      c.lineWidth = 1; c.beginPath(); c.moveTo((bx + ex) / 2, (by + ey) / 2); c.lineTo(ex, ey); c.stroke();
      c.fillStyle = rgba('110,60,46', 0.5); c.beginPath(); c.arc(x, y, 3.4, 0, TAU); c.fill();
    }
    if (R() < 0.3) bloom(c, cx + R() * 150, cy + R() * 150, 7 + R() * 8, '150,90,56', 0.34);
  });
}

/** The knee's cartilage: a glassy ground with its cells in ones and twos, each pair in its own little capsule, and
 *  the long arcades of fibre that curve up through it. */
function kneeTissue(c: Ctx, ext: Rect, P: Palette, D: number) {
  const gap = 74;
  for (let i = Math.floor((ext.x - 300) / gap); i * gap < ext.x + ext.w + 300; i++) {
    const R = cellRand(i, 13, 131), lean = 0.16 + R() * 0.1, pts = [];
    for (let y = ext.y - 60; y <= ext.y + ext.h + 60; y += 36) pts.push({ x: i * gap + Math.sin(y / 420 + i * 0.6) * 60 + (y - 600) * lean, y });
    pen(c, pts, 1.1, 0.24, R, `rgb(${P.ink})`);
    if (D > 0.8) pen(c, pts.map((p) => ({ x: p.x + 7, y: p.y + 3 })), 0.7, 0.14, R, `rgb(${P.ink})`);
  }
  cells(ext, 132, 137, (R, cx, cy) => {
    for (let i = 0; i < 2; i++) {
      const x = cx + R() * 132, y = cy + R() * 132, a = R() * Math.PI, two = R() < 0.6, w = two ? 15 : 9;
      bloom(c, x, y, 30, '120,150,190', 0.14);
      c.save(); c.translate(x, y); c.rotate(a);
      c.fillStyle = rgba('240,246,250', 0.74); c.strokeStyle = rgba(P.ink, 0.52); c.lineWidth = 1.2; c.beginPath(); c.ellipse(0, 0, w, 8, 0, 0, TAU); c.fill(); c.stroke();
      c.fillStyle = rgba('120,100,160', 0.5); c.strokeStyle = rgba('70,60,110', 0.5); c.lineWidth = 0.7;
      for (const dx of two ? [-6, 6] : [0]) { c.beginPath(); c.ellipse(dx, 0, 4.6, 5.4, 0, 0, TAU); c.fill(); c.stroke(); c.fillStyle = rgba('70,50,120', 0.6); c.beginPath(); c.arc(dx + 1, 0.5, 1.7, 0, TAU); c.fill(); c.fillStyle = rgba('120,100,160', 0.5); }
      c.restore();
    }
  });
}

/** The back of the eye: nerve fibres streaming out from the disc, the arteries and veins branching across it, the
 *  grain of the retina, and the choroid's larger vessels showing faintly through. */
function eyeTissue(c: Ctx, ext: Rect, P: Palette, D: number, O: { x: number; y: number }) {
  const far = Math.hypot(Math.max(O.x - ext.x, ext.x + ext.w - O.x), Math.max(O.y - ext.y, ext.y + ext.h - O.y));
  cells(ext, 300, 141, (R, cx, cy) => { let x = cx + R() * 300, y = cy + R() * 300, a = R() * TAU; const pts: [number, number][] = [[x, y]]; for (let k = 0; k < 9; k++) { a += (R() - 0.5) * 0.8; x += Math.cos(a) * 34; y += Math.sin(a) * 34; pts.push([x, y]); } tube(c, pts, 15, rgba('206,110,60', 0.14), rgba(P.ink, 0.12), 0.7); });
  c.strokeStyle = rgba(P.ink, 0.13); c.lineWidth = 0.8; c.beginPath();
  for (let i = 0; i < 220; i++) { const R = cellRand(i, 17, 143), a = (i / 220) * TAU + (R() - 0.5) * 0.02, bend = (R() - 0.5) * 0.25; for (let r = 250 + R() * 80; r < far; r += 90 + R() * 120) { const r2 = Math.min(far, r + 50 + R() * 80), b1 = a + bend * (r / far), b2 = a + bend * (r2 / far); c.moveTo(O.x + Math.cos(b1) * r, O.y + Math.sin(b1) * r); c.lineTo(O.x + Math.cos(b2) * r2, O.y + Math.sin(b2) * r2); } }
  c.stroke();
  cells(ext, 120, 147, (R, cx, cy) => { const n = Math.round(26 * D); for (let i = 0; i < n; i++) { c.fillStyle = rgba('140,80,50', 0.1 + R() * 0.1); c.beginPath(); c.arc(cx + R() * 120, cy + R() * 120, 1.3, 0, TAU); c.fill(); } });
  const R = cellRand(1, 1, 149);
  const branch = (x: number, y: number, a: number, len: number, w: number, d: number, vein: boolean) => {
    if (d > 7 || w < 0.7 || Math.hypot(x - O.x, y - O.y) > far + 100) return;
    const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len, mx = (x + x2) / 2 + Math.cos(a + 1.3) * len * 0.16, my = (y + y2) / 2 + Math.sin(a + 1.3) * len * 0.16;
    c.lineCap = 'round';
    // (faint: a pathogen's way in is drawn as a vessel too, and these are only the ground)
    c.strokeStyle = rgba(P.ink, 0.2); c.lineWidth = w + 1.4; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(mx, my, x2, y2); c.stroke();
    c.strokeStyle = vein ? rgba('140,40,50', 0.36) : rgba('206,70,56', 0.38); c.lineWidth = w; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(mx, my, x2, y2); c.stroke();
    branch(x2, y2, a + 0.34 + R() * 0.24, len * 0.86, w * 0.74, d + 1, vein); branch(x2, y2, a - 0.34 - R() * 0.24, len * 0.86, w * 0.74, d + 1, vein);
  };
  for (let k = 0; k < 8; k++) branch(O.x, O.y, (k / 8) * TAU + 0.3 + (k & 1 ? 0.12 : 0), 210, k & 1 ? 7 : 5.4, 0, !!(k & 1));
}

/** Paint the ground for a stretch of the world. `detail` 0.5 to 1: how much of the fine work is drawn. */
export function paintTissue(c: Ctx, L: LevelDef, ext: Rect, detail = 1) {
  const P = tissuePalette(L.id), O = L.map.center, D = Math.max(0.5, Math.min(1, detail));
  c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
  // parchment, the organ's own wash over it, and the wash's mottling
  c.fillStyle = '#f2e9d4'; c.fillRect(ext.x, ext.y, ext.w, ext.h);
  c.fillStyle = rgba(P.base, P.baseA); c.fillRect(ext.x, ext.y, ext.w, ext.h);
  cells(ext, 430, 5, (R, cx, cy) => {
    for (let i = 0; i < 2; i++) { const [rgb, a] = P.blooms[Math.floor(R() * P.blooms.length)]; bloom(c, cx + R() * 430, cy + R() * 430, 190 + R() * 210, rgb, a * (0.7 + R() * 0.5)); }
  });
  // the paper's grain, and a few of its long fibres
  cells(ext, 260, 7, (R, cx, cy) => {
    const n = Math.round(54 * D);
    for (let i = 0; i < n; i++) { c.fillStyle = `rgba(120,96,60,${(0.03 + R() * 0.05).toFixed(3)})`; c.fillRect(cx + R() * 260, cy + R() * 260, 1 + R() * 2.4, 0.7); }
    if (R() < 0.3) { let x = cx + R() * 260, y = cy + R() * 260, a = R() * Math.PI; const pts = [{ x, y }]; for (let k = 0; k < 24; k++) { a += (R() - 0.5) * 0.25; x += Math.cos(a) * 9; y += Math.sin(a) * 9; pts.push({ x, y }); } pen(c, pts, 0.6, 0.12, R); }
  });
  switch (L.id) {
    case 'heart': heartTissue(c, ext, P, D); break;
    case 'lungs': lungTissue(c, ext, P, D); break;
    case 'liver': liverTissue(c, ext, P, D); break;
    case 'kidney': kidneyTissue(c, ext, P, D, O); break;
    case 'spleen': spleenTissue(c, ext, P, D); break;
    case 'marrow': marrowTissue(c, ext, P, D); break;
    case 'stomach': stomachTissue(c, ext, P, D); break;
    case 'lymphnode': lymphTissue(c, ext, P, D); break;
    case 'skin': skinTissue(c, ext, P, D); break;
    case 'knee': kneeTissue(c, ext, P, D); break;
    case 'eye': eyeTissue(c, ext, P, D, O); break;
    default: heartTissue(c, ext, P, D);
  }
  // shade, cross-hatched in the pen's manner, in patches
  cells(ext, 540, 9, (R, cx, cy) => { if (R() < 0.8) hatchPatch(c, R, cx + R() * 540, cy + R() * 540, 90 + R() * 90, P.hatch, 0.1 + R() * 0.05); });
  // a thin wash of the ground's own colour over all of it: the structure stays, but quiet, as a plate's ground does
  // under what the plate is about (the vessels, the nodes and what comes up them)
  c.fillStyle = rgba(groundTone(P), GROUND_VEIL); c.fillRect(ext.x, ext.y, ext.w, ext.h);
  // light from the upper left, a little shade to the lower right (laid on the world, so it never slides)
  const light = c.createLinearGradient(-400, -300, 2400, 1550);
  light.addColorStop(0, 'rgba(255,250,235,0.2)'); light.addColorStop(0.5, 'rgba(255,250,235,0)'); light.addColorStop(1, 'rgba(70,40,26,0.14)');
  c.fillStyle = light; c.fillRect(ext.x, ext.y, ext.w, ext.h);
  // the organ's place: the paper left paler round it, so the organ and what comes at it stand clear of the ground
  const r1 = Math.max(L.map.rx, L.map.ry) + 380, clear = c.createRadialGradient(O.x, O.y, 40, O.x, O.y, r1);
  clear.addColorStop(0, 'rgba(252,243,226,0.8)'); clear.addColorStop(0.5, 'rgba(252,243,226,0.44)'); clear.addColorStop(1, 'rgba(252,243,226,0)');
  c.fillStyle = clear; c.fillRect(O.x - r1, O.y - r1, r1 * 2, r1 * 2);
  // the far tissue sinks into shade, so the eye is led to the organ and a wide window's extra tissue frames the play
  const far = c.createRadialGradient(O.x, O.y, 560, O.x, O.y, 1800);
  far.addColorStop(0, 'rgba(60,32,24,0)'); far.addColorStop(0.5, 'rgba(60,32,24,0.13)'); far.addColorStop(1, 'rgba(48,24,18,0.42)');
  c.fillStyle = far; c.fillRect(ext.x, ext.y, ext.w, ext.h);
  // foxing: the old paper's brown spots
  cells(ext, 520, 13, (R, cx, cy) => {
    for (let i = 0; i < 2; i++) { const x = cx + R() * 520, y = cy + R() * 520, r = 3 + R() * 11, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(150,100,50,${(0.07 + R() * 0.1).toFixed(3)})`); g.addColorStop(1, 'rgba(150,100,50,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
  });
  c.restore();
}
