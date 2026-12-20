// The organs other than the heart, drawn as anatomy-plate figures: lungs, liver, kidney and the rest.
// Each takes the organ's centre and size from the level map; `swell` is a small breathing/pulse factor.
import type { Vec } from './level';

const INK = '#2a1e18';

/** A thin branching vessel (artery or vein) drawn as a tapering tree. */
function vesselTree(ctx: CanvasRenderingContext2D, x: number, y: number, a: number, len: number, w: number, depth: number, col: string, R: () => number) {
  const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len;
  ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + Math.cos(a + 0.3) * len * 0.5, y + Math.sin(a + 0.3) * len * 0.5, x2, y2); ctx.stroke();
  if (depth > 0) for (const da of [-0.5 - R() * 0.3, 0.4 + R() * 0.3]) vesselTree(ctx, x2, y2, a + da, len * (0.62 + R() * 0.15), w * 0.68, depth - 1, col, R);
}

function seeded(seed: number) { return () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }; }

// ── Lungs ───────────────────────────────────────────────────────────────────
export function drawLungs(ctx: CanvasRenderingContext2D, c: Vec, swell: number, kick: number) {
  ctx.save(); ctx.translate(c.x, c.y);
  // trachea and bronchi (behind the lobes' inner edges)
  ctx.lineCap = 'round';
  ctx.strokeStyle = INK; ctx.lineWidth = 40; ctx.beginPath(); ctx.moveTo(0, -330); ctx.lineTo(0, -150); ctx.stroke();
  ctx.strokeStyle = '#e8d2c0'; ctx.lineWidth = 34; ctx.stroke();
  ctx.strokeStyle = 'rgba(120,80,60,0.45)'; ctx.lineWidth = 2;
  for (let y = -320; y < -160; y += 14) { ctx.beginPath(); ctx.moveTo(-15, y); ctx.quadraticCurveTo(0, y + 4, 15, y); ctx.stroke(); }
  ctx.scale(swell, swell);
  for (const sg of [-1, 1]) {
    const lobe = () => {
      ctx.beginPath();
      ctx.moveTo(sg * 40, -150);
      ctx.bezierCurveTo(sg * 70, -200, sg * 150, -190, sg * 180, -80);
      ctx.bezierCurveTo(sg * 215, 30, sg * 215, 130, sg * 190, 170);
      ctx.bezierCurveTo(sg * 150, 200, sg * 70, 190, sg * 30, 160);
      ctx.bezierCurveTo(sg * 50, 90, sg * 20, 40, sg * 28, -10);
      ctx.bezierCurveTo(sg * 30, -70, sg * 20, -120, sg * 40, -150);
      ctx.closePath();
    };
    const g = ctx.createRadialGradient(sg * 100, -40, 20, sg * 110, 20, 220);
    g.addColorStop(0, '#f6c4bc'); g.addColorStop(0.6, '#e0908a'); g.addColorStop(1, '#a8504c');
    lobe(); ctx.fillStyle = g; ctx.fill();
    if (kick > 0) { lobe(); ctx.fillStyle = `rgba(255,60,50,${kick * 0.4})`; ctx.fill(); }
    ctx.save(); lobe(); ctx.clip();
    const R = seeded(sg > 0 ? 11 : 7);
    ctx.strokeStyle = 'rgba(140,60,60,0.28)'; ctx.lineWidth = 1;
    for (let i = 0; i < 160; i++) { ctx.beginPath(); ctx.arc(sg * (30 + R() * 190), -190 + R() * 380, 5 + R() * 5, 0, Math.PI * 2); ctx.stroke(); }
    // fissures between lobes
    ctx.strokeStyle = 'rgba(90,30,30,0.6)'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(sg * 40, -40); ctx.bezierCurveTo(sg * 100, 0, sg * 150, 40, sg * 215, 60); ctx.stroke();
    if (sg > 0) { ctx.beginPath(); ctx.moveTo(sg * 60, 80); ctx.quadraticCurveTo(sg * 140, 90, sg * 210, 130); ctx.stroke(); }
    // pulmonary arteries and veins fanning out from the hilum, faint under the pleura
    const V = seeded(sg > 0 ? 5 : 9);
    ctx.globalAlpha = 0.45;
    vesselTree(ctx, sg * 45, -60, sg > 0 ? 0.2 : Math.PI - 0.2, 50, 4, 4, '#8a2a3a', V);
    vesselTree(ctx, sg * 45, -20, sg > 0 ? 0.7 : Math.PI - 0.7, 48, 4, 4, '#3a4a8a', V);
    ctx.globalAlpha = 1;
    // the pleura's sheen along the outer edge
    ctx.strokeStyle = 'rgba(255,240,236,0.45)'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(sg * 150, -160); ctx.bezierCurveTo(sg * 200, -80, sg * 215, 40, sg * 195, 150); ctx.stroke();
    ctx.restore();
    lobe(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
    // bronchial tree
    ctx.strokeStyle = '#7a3a30'; ctx.lineCap = 'round';
    const branch = (x: number, y: number, a: number, len: number, w: number, d: number) => {
      const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len;
      ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x2, y2); ctx.stroke();
      if (d > 0) { branch(x2, y2, a - 0.45, len * 0.7, w * 0.7, d - 1); branch(x2, y2, a + 0.45, len * 0.7, w * 0.7, d - 1); }
    };
    ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(0, -150); ctx.lineTo(sg * 40, -110); ctx.stroke();
    // cartilage rings on the main bronchus
    ctx.save(); ctx.strokeStyle = 'rgba(240,220,200,0.85)'; ctx.lineWidth = 1.6;
    // three rings across the bronchus, which runs from (0, -150) to (sg × 40, -110)
    const ux = sg * 40 / 56.6, uy = 40 / 56.6, px = -uy, py = ux;
    for (let k = 1; k <= 3; k++) { const x = ux * 14 * k, y = -150 + uy * 14 * k; ctx.beginPath(); ctx.moveTo(x - px * 4.5, y - py * 4.5); ctx.lineTo(x + px * 4.5, y + py * 4.5); ctx.stroke(); }
    ctx.restore(); ctx.strokeStyle = '#7a3a30';
    branch(sg * 40, -110, sg > 0 ? 0.9 : Math.PI - 0.9, 46, 7, 3);
    ctx.fillStyle = 'rgba(255,255,255,0.3)'; ctx.beginPath(); ctx.ellipse(sg * 120, -110, 18, 34, sg * 0.4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// ── Liver ───────────────────────────────────────────────────────────────────
export function drawLiver(ctx: CanvasRenderingContext2D, c: Vec, rx: number, ry: number, swell: number, kick: number) {
  ctx.save(); ctx.translate(c.x, c.y); ctx.scale(swell, swell);
  // a wedge: the broad right lobe on the viewer's left, tapering to a thin left lobe
  const X = rx / 300, Y = ry / 150;
  const shape = () => {
    ctx.beginPath();
    ctx.moveTo(-290 * X, -20 * Y);
    ctx.bezierCurveTo(-300 * X, -120 * Y, -180 * X, -160 * Y, -40 * X, -150 * Y);
    ctx.bezierCurveTo(100 * X, -145 * Y, 230 * X, -120 * Y, 300 * X, -60 * Y);
    ctx.bezierCurveTo(322 * X, -42 * Y, 312 * X, -18 * Y, 270 * X, 0);
    ctx.bezierCurveTo(180 * X, 60 * Y, 100 * X, 125 * Y, 30 * X, 150 * Y);
    ctx.bezierCurveTo(-40 * X, 165 * Y, -120 * X, 158 * Y, -200 * X, 125 * Y);
    ctx.bezierCurveTo(-270 * X, 92 * Y, -290 * X, 40 * Y, -290 * X, -20 * Y);
    ctx.closePath();
  };
  // gallbladder peeking out underneath
  ctx.fillStyle = '#6aa04a'; ctx.strokeStyle = INK; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.ellipse(175 * X, 62 * Y, 34, 20, 0.6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  const g = ctx.createRadialGradient(-rx * 0.3, -ry * 0.4, 20, 0, 0, rx * 1.05);
  g.addColorStop(0, '#d88a6e'); g.addColorStop(0.6, '#a84a3a'); g.addColorStop(1, '#6a2a22');
  shape(); ctx.fillStyle = g; ctx.fill();
  if (kick > 0) { shape(); ctx.fillStyle = `rgba(255,60,50,${kick * 0.4})`; ctx.fill(); }
  ctx.save(); shape(); ctx.clip();
  const R = seeded(41);
  // lobules: a faint hexagonal texture
  ctx.strokeStyle = 'rgba(60,20,16,0.22)'; ctx.lineWidth = 1;
  for (let i = 0; i < 140; i++) {
    const x = (R() * 2 - 1) * rx, y = (R() * 2 - 1) * ry, r = 9 + R() * 4;
    ctx.beginPath(); for (let k = 0; k <= 6; k++) { const a = (k / 6) * Math.PI * 2; k ? ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r) : ctx.moveTo(x + r, y); } ctx.stroke();
  }
  // the falciform ligament dividing the lobes
  ctx.strokeStyle = 'rgba(250,220,200,0.75)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(rx * 0.05, -ry * 1.05); ctx.bezierCurveTo(rx * 0.12, -ry * 0.3, rx * 0.02, ry * 0.3, rx * 0.15, ry); ctx.stroke();
  // hepatic veins showing through the capsule, draining up towards the vena cava
  const HV = seeded(53);
  ctx.globalAlpha = 0.35;
  vesselTree(ctx, rx * 0.02, -ry * 0.95, Math.PI / 2 + 0.5, ry * 0.4, 6, 4, '#3a3a7a', HV);
  vesselTree(ctx, -rx * 0.1, -ry * 0.95, Math.PI / 2 - 0.2, ry * 0.45, 6, 4, '#3a3a7a', HV);
  vesselTree(ctx, -rx * 0.3, -ry * 0.9, Math.PI / 2 + 0.9, ry * 0.4, 5, 3, '#3a3a7a', HV);
  ctx.globalAlpha = 1;
  // the round ligament at the falciform's free edge
  ctx.strokeStyle = 'rgba(240,210,190,0.9)'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(rx * 0.12, ry * 0.7); ctx.lineTo(rx * 0.15, ry * 1.02); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.beginPath(); ctx.ellipse(-rx * 0.45, -ry * 0.5, 60, 22, -0.2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.beginPath(); ctx.ellipse(rx * 0.35, -ry * 0.55, 70, 14, 0.15, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  shape(); ctx.strokeStyle = INK; ctx.lineWidth = 3.2; ctx.stroke();
  ctx.restore();
}

/** Loops of small intestine where the portal vein begins (bottom-left corner). */
export function drawGut(ctx: CanvasRenderingContext2D) {
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const path = () => {
    ctx.beginPath(); ctx.moveTo(24, 948);
    for (let i = 0; i < 6; i++) { const x = 40 + i * 44; ctx.bezierCurveTo(x, 900, x + 30, 900, x + 22, 948); ctx.bezierCurveTo(x + 14, 990, x + 40, 992, x + 44, 950); }
  };
  ctx.strokeStyle = INK; ctx.lineWidth = 26; path(); ctx.stroke();
  ctx.strokeStyle = '#e8b0a0'; ctx.lineWidth = 20; path(); ctx.stroke();
  ctx.strokeStyle = 'rgba(160,80,70,0.5)'; ctx.lineWidth = 2; ctx.setLineDash([3, 6]); path(); ctx.stroke(); ctx.setLineDash([]);
  ctx.restore();
}

/** The liver's small bowel, looping behind the map along its courses: a wide tan tube, unlike any vessel, with
 *  the folds of its lining across it. */
export function drawIntestine(ctx: CanvasRenderingContext2D, courses: Vec[][]) {
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const path = (c: Vec[]) => { ctx.beginPath(); c.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); };
  for (const c of courses) {
    // wider than any vessel and ochre, not pink, with a soft brown edge rather than an inked one
    ctx.strokeStyle = 'rgba(96,58,28,0.95)'; ctx.lineWidth = 46; path(c); ctx.stroke();
    ctx.strokeStyle = '#d49a58'; ctx.lineWidth = 38; path(c); ctx.stroke();
    ctx.strokeStyle = 'rgba(244,208,150,0.75)'; ctx.lineWidth = 12; ctx.save(); ctx.translate(-4, -5); path(c); ctx.stroke(); ctx.restore();
    // the folds of its lining: close-set curved strokes right across the tube, so it reads as bowel at a glance
    ctx.strokeStyle = 'rgba(130,78,38,0.7)'; ctx.lineWidth = 2.4;
    for (let i = 4; i < c.length - 4; i += 3) {
      const a = Math.atan2(c[i + 1].y - c[i - 1].y, c[i + 1].x - c[i - 1].x), nx = -Math.sin(a), ny = Math.cos(a);
      ctx.beginPath(); ctx.moveTo(c[i].x - nx * 17, c[i].y - ny * 17); ctx.quadraticCurveTo(c[i].x + Math.cos(a) * 5, c[i].y + Math.sin(a) * 5, c[i].x + nx * 17, c[i].y + ny * 17); ctx.stroke();
    }
  }
  ctx.restore();
}

// ── Kidney ──────────────────────────────────────────────────────────────────
export function drawKidney(ctx: CanvasRenderingContext2D, c: Vec, rx: number, ry: number, swell: number, kick: number) {
  ctx.save(); ctx.translate(c.x, c.y); ctx.scale(swell, swell);
  const bean = () => {
    ctx.beginPath();
    ctx.moveTo(-rx * 0.2, -ry);
    ctx.bezierCurveTo(rx * 0.7, -ry * 1.08, rx * 1.05, -ry * 0.5, rx, 0);
    ctx.bezierCurveTo(rx * 1.05, ry * 0.5, rx * 0.7, ry * 1.08, -rx * 0.2, ry);
    ctx.bezierCurveTo(-rx * 0.95, ry * 0.92, -rx * 0.9, ry * 0.3, -rx * 0.62, ry * 0.14);
    ctx.bezierCurveTo(-rx * 0.55, ry * 0.05, -rx * 0.55, -ry * 0.05, -rx * 0.62, -ry * 0.14);
    ctx.bezierCurveTo(-rx * 0.9, -ry * 0.3, -rx * 0.95, -ry * 0.92, -rx * 0.2, -ry);
    ctx.closePath();
  };
  // the renal artery and vein entering the hilum, and the ureter leaving it, drawn behind the kidney
  ctx.lineCap = 'round';
  for (const [col, w, x2, y2, dy] of [['#b8433a', 10, -rx * 1.0, -ry * 0.2, -ry * 0.08], ['#4a6aa8', 12, -rx * 1.0, ry * 0.02, ry * 0.04], ['#e8d090', 8, -rx * 0.75, ry * 1.08, ry * 0.12]] as const) {
    ctx.strokeStyle = INK; ctx.lineWidth = w + 4;
    ctx.beginPath(); ctx.moveTo(-rx * 0.4, dy); ctx.quadraticCurveTo(-rx * 0.95, dy + (y2 - dy) * 0.3, x2, y2); ctx.stroke();
    ctx.strokeStyle = col; ctx.lineWidth = w; ctx.stroke();
  }
  // adrenal gland cap
  ctx.fillStyle = '#e0b85a'; ctx.strokeStyle = INK; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.moveTo(-rx * 0.75, -ry * 0.8); ctx.quadraticCurveTo(-rx * 0.5, -ry * 1.3, -rx * 0.05, -ry * 1.02); ctx.quadraticCurveTo(-rx * 0.4, -ry * 0.92, -rx * 0.75, -ry * 0.8); ctx.fill(); ctx.stroke();
  const g = ctx.createRadialGradient(rx * 0.2, -ry * 0.3, 10, 0, 0, ry * 1.1);
  g.addColorStop(0, '#c87a6a'); g.addColorStop(0.6, '#9a3e36'); g.addColorStop(1, '#5e2420');
  bean(); ctx.fillStyle = g; ctx.fill();
  if (kick > 0) { bean(); ctx.fillStyle = `rgba(255,60,50,${kick * 0.4})`; ctx.fill(); }
  ctx.save(); bean(); ctx.clip();
  // cortex: the glomeruli as fine dark dots in a band under the capsule
  ctx.fillStyle = 'rgba(70,16,16,0.45)';
  for (let i = 0; i < 220; i++) { const a = i * 2.39996, r = 0.78 + (i % 7) * 0.025; ctx.beginPath(); ctx.arc(rx * 0.12 + Math.cos(a) * rx * r * 0.92, Math.sin(a) * ry * r * 0.92, 1.4, 0, Math.PI * 2); ctx.fill(); }
  // medulla: pyramids fanning from the pelvis, with striations
  ctx.fillStyle = '#7a2a28'; ctx.strokeStyle = 'rgba(255,200,180,0.35)'; ctx.lineWidth = 1;
  for (let i = 0; i < 7; i++) {
    const a = -1.25 + (i / 6) * 2.5, px = Math.cos(a), py = Math.sin(a);
    const bx = -rx * 0.25 + px * rx * 0.85, by = py * ry * 0.82;
    ctx.beginPath(); ctx.moveTo(-rx * 0.2 + px * rx * 0.3, py * ry * 0.3);
    ctx.lineTo(bx - py * 28, by + px * 28); ctx.lineTo(bx + py * 28, by - px * 28); ctx.closePath(); ctx.fill();
    for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(-rx * 0.2 + px * rx * 0.32, py * ry * 0.32); ctx.lineTo(bx + py * k * 9, by - px * k * 9); ctx.stroke(); }
  }
  // the renal pelvis and calyces
  ctx.fillStyle = '#f0dca0'; ctx.strokeStyle = INK; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-rx * 0.62, -ry * 0.1);
  for (let i = 0; i < 5; i++) { const a = -1 + (i / 4) * 2; ctx.quadraticCurveTo(-rx * 0.3 + Math.cos(a) * 20, Math.sin(a) * ry * 0.3, -rx * 0.12 + Math.cos(a) * rx * 0.2, Math.sin(a) * ry * 0.42); ctx.lineTo(-rx * 0.22 + Math.cos(a) * rx * 0.1, Math.sin(a) * ry * 0.3 + 10); }
  ctx.lineTo(-rx * 0.62, ry * 0.1); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.beginPath(); ctx.ellipse(rx * 0.45, -ry * 0.45, 18, 44, 0.4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // the fibrous capsule: a thin pale line just inside the outline
  ctx.save(); ctx.translate(rx * 0.03, 0); ctx.scale(0.965, 0.975); bean(); ctx.strokeStyle = 'rgba(255,230,220,0.5)'; ctx.lineWidth = 2; ctx.stroke(); ctx.restore();
  bean(); ctx.strokeStyle = INK; ctx.lineWidth = 3.2; ctx.stroke();
  ctx.restore();
}

/** The spleen: a violet wedge, tilted, unlike the kidney's rounded red bean: pointed at both poles, its front border
 *  cut by deep, sharp notches, its smooth curved outer face lit and its hollow inner face (where the stomach and the
 *  kidney press on it) in shadow along a ridge, its cut face speckled with the pale nodules of white pulp, and the
 *  splenic vessels fanning in at its hilum. */
export function drawSpleen(ctx: CanvasRenderingContext2D, c: Vec, rx: number, ry: number, swell: number, kick: number) {
  ctx.save(); ctx.translate(c.x, c.y); ctx.scale(swell, swell); ctx.rotate(-0.42);
  const shape = () => {
    ctx.beginPath();
    ctx.moveTo(rx * 0.12, -ry * 1.04); // the upper pole, a blunt point
    // the convex outer (diaphragmatic) face
    ctx.bezierCurveTo(rx * 0.78, -ry * 0.88, rx * 1.12, -ry * 0.25, rx * 0.98, ry * 0.25);
    ctx.bezierCurveTo(rx * 0.88, ry * 0.7, rx * 0.42, ry * 1.0, -rx * 0.06, ry * 1.06); // to the lower pole
    // the smooth lower border, hollowed, to the hilum
    ctx.bezierCurveTo(-rx * 0.36, ry * 0.86, -rx * 0.56, ry * 0.56, -rx * 0.6, ry * 0.32);
    ctx.quadraticCurveTo(-rx * 0.44, ry * 0.2, -rx * 0.6, ry * 0.06); // the hilum
    // the front border: three deep, sharp notches
    ctx.lineTo(-rx * 0.84, -ry * 0.04); ctx.lineTo(-rx * 0.5, -ry * 0.15);
    ctx.lineTo(-rx * 0.86, -ry * 0.3); ctx.lineTo(-rx * 0.5, -ry * 0.41);
    ctx.lineTo(-rx * 0.76, -ry * 0.58); ctx.lineTo(-rx * 0.42, -ry * 0.66);
    ctx.bezierCurveTo(-rx * 0.48, -ry * 0.88, -rx * 0.2, -ry * 1.02, rx * 0.12, -ry * 1.04);
    ctx.closePath();
  };
  const g = ctx.createLinearGradient(rx * 0.9, -ry * 0.6, -rx * 0.7, ry * 0.7);
  g.addColorStop(0, '#c99ad6'); g.addColorStop(0.45, '#8a4a9e'); g.addColorStop(1, '#3c1648');
  shape(); ctx.fillStyle = g; ctx.fill();
  if (kick > 0) { shape(); ctx.fillStyle = `rgba(255,60,50,${kick * 0.4})`; ctx.fill(); }
  ctx.save(); shape(); ctx.clip();
  const T = seeded(61);
  // the inner (visceral) face, in shadow beyond the ridge that runs from pole to pole
  const ridge = () => { ctx.moveTo(rx * 0.12, -ry * 1.04); ctx.bezierCurveTo(-rx * 0.12, -ry * 0.45, -rx * 0.2, ry * 0.35, -rx * 0.06, ry * 1.06); };
  ctx.beginPath(); ridge(); ctx.lineTo(-rx * 1.2, ry * 1.2); ctx.lineTo(-rx * 1.2, -ry * 1.2); ctx.closePath();
  ctx.fillStyle = 'rgba(40,10,50,0.24)'; ctx.fill();
  // and the hollow the stomach presses into it, a softer shadow within that face
  ctx.fillStyle = 'rgba(30,6,40,0.18)'; ctx.beginPath(); ctx.ellipse(-rx * 0.4, -ry * 0.35, rx * 0.26, ry * 0.3, 0.1, 0, Math.PI * 2); ctx.fill();
  // red pulp: a dark, fine speckle all over
  ctx.fillStyle = 'rgba(50,10,60,0.38)';
  for (let i = 0; i < 260; i++) { ctx.beginPath(); ctx.arc((T() - 0.5) * rx * 2.2, (T() - 0.5) * ry * 2.1, 1 + T() * 1.6, 0, Math.PI * 2); ctx.fill(); }
  // white pulp: small pale nodules, soft-edged, each round a tiny central artery (the spleen's fine speckle)
  for (let i = 0; i < 40; i++) {
    const a = i * 2.39996, r = Math.sqrt((i + 0.5) / 40), x = Math.cos(a) * r * rx * 0.8 + rx * 0.1, y = Math.sin(a) * r * ry * 0.85;
    const rr = 3 + T() * 3, wg = ctx.createRadialGradient(x, y, 0, x, y, rr * 1.4);
    wg.addColorStop(0, 'rgba(244,226,246,0.8)'); wg.addColorStop(0.6, 'rgba(226,200,236,0.45)'); wg.addColorStop(1, 'rgba(226,200,236,0)');
    ctx.fillStyle = wg; ctx.beginPath(); ctx.arc(x, y, rr * 1.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(110,30,90,0.8)'; ctx.beginPath(); ctx.arc(x + rr * 0.2, y, 1.1, 0, Math.PI * 2); ctx.fill();
  }
  // trabeculae: fibrous strands running in from the outer capsule
  ctx.strokeStyle = 'rgba(244,226,250,0.45)'; ctx.lineWidth = 1.6;
  for (let i = 0; i < 14; i++) {
    const a = -1.4 + i * 0.2, x0 = rx * 0.15 + Math.cos(a) * rx * 0.95, y0 = Math.sin(a) * ry * 0.98;
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(x0 * 0.75 + (T() - 0.5) * 18, y0 * 0.75, x0 * (0.5 + T() * 0.15), y0 * (0.5 + T() * 0.15)); ctx.stroke();
  }
  // branches of the splenic artery fanning in from the hilum
  ctx.globalAlpha = 0.6;
  for (const a of [-0.9, -0.4, 0.1, 0.6]) vesselTree(ctx, -rx * 0.55, ry * 0.14, a, rx * 0.34, 4, 3, '#3a0a3e', T);
  ctx.globalAlpha = 1;
  // the ridge itself, a pale crest line
  ctx.beginPath(); ridge(); ctx.strokeStyle = 'rgba(240,215,250,0.5)'; ctx.lineWidth = 2.2; ctx.stroke();
  ctx.restore();
  // a thin pale capsule just inside the outline, and its glossy sheen where the light falls on the outer face
  ctx.save(); shape(); ctx.clip(); shape(); ctx.strokeStyle = 'rgba(244,226,250,0.55)'; ctx.lineWidth = 6; ctx.stroke();
  ctx.fillStyle = 'rgba(255,245,255,0.3)'; ctx.beginPath(); ctx.ellipse(rx * 0.5, -ry * 0.45, rx * 0.22, ry * 0.12, -0.9, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  // splenic artery and vein at the hilum
  ctx.lineCap = 'round';
  for (const [col, dy] of [['#b8433a', -10], ['#4a6aa8', 14]] as const) {
    ctx.strokeStyle = INK; ctx.lineWidth = 11; ctx.beginPath(); ctx.moveTo(-rx * 0.56, ry * 0.14 + dy); ctx.quadraticCurveTo(-rx * 0.85, ry * 0.2 + dy * 2, -rx * 1.08, ry * 0.3 + dy * 3); ctx.stroke();
    ctx.strokeStyle = col; ctx.lineWidth = 7; ctx.stroke();
  }
  shape(); ctx.strokeStyle = INK; ctx.lineWidth = 3.2; ctx.stroke();
  ctx.restore();
}

// ── Bone marrow ─────────────────────────────────────────────────────────────
/** A long bone cut open along its length: ivory cortex, red marrow in the shaft, spongy bone in each head,
 *  and a nutrient artery entering through its foramen. */
export function drawMarrow(ctx: CanvasRenderingContext2D, c: Vec, rx: number, ry: number, swell: number, kick: number) {
  ctx.save(); ctx.translate(c.x, c.y); ctx.scale(swell * rx / 260, swell * ry / 120);
  const bone = () => {
    ctx.beginPath();
    ctx.moveTo(-130, -60); ctx.lineTo(130, -60);
    ctx.bezierCurveTo(165, -60, 170, -116, 215, -116); ctx.bezierCurveTo(265, -116, 270, -40, 258, 0);
    ctx.bezierCurveTo(270, 40, 265, 116, 215, 116); ctx.bezierCurveTo(170, 116, 165, 60, 130, 60);
    ctx.lineTo(-130, 60);
    ctx.bezierCurveTo(-165, 60, -170, 116, -215, 116); ctx.bezierCurveTo(-265, 116, -270, 40, -258, 0);
    ctx.bezierCurveTo(-270, -40, -265, -116, -215, -116); ctx.bezierCurveTo(-170, -116, -165, -60, -130, -60);
    ctx.closePath();
  };
  const g = ctx.createLinearGradient(0, -120, 0, 120);
  g.addColorStop(0, '#f2e8d0'); g.addColorStop(0.6, '#dccbaa'); g.addColorStop(1, '#a8956e');
  bone(); ctx.fillStyle = g; ctx.fill();
  if (kick > 0) { bone(); ctx.fillStyle = `rgba(255,60,50,${kick * 0.4})`; ctx.fill(); }
  ctx.save(); bone(); ctx.clip();
  const R = seeded(77);
  // spongy bone in each head: a net of struts with red marrow between them
  for (const sx of [-1, 1]) {
    ctx.fillStyle = '#c86a6e';
    ctx.beginPath(); ctx.ellipse(sx * 205, 0, 50, 92, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#e8dcc0'; ctx.lineWidth = 3;
    for (let i = 0; i < 60; i++) {
      const x = sx * 205 + (R() - 0.5) * 96, y = (R() - 0.5) * 178, a = (R() - 0.5) * 1.6 + (sx > 0 ? 0.3 : -0.3);
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * (10 + R() * 14), y + Math.sin(a) * (10 + R() * 14)); ctx.stroke();
    }
    // the growth plate: a wavy line where the head meets the shaft
    ctx.strokeStyle = 'rgba(60,40,30,0.55)'; ctx.lineWidth = 2;
    ctx.beginPath(); for (let y = -88; y <= 88; y += 8) { const x = sx * (152 + Math.sin(y * 0.2) * 4); y === -88 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); } ctx.stroke();
  }
  // the shaft's cortex: longitudinal lamellae; the marrow cavity inside it
  ctx.strokeStyle = 'rgba(120,100,70,0.45)'; ctx.lineWidth = 1;
  for (const y0 of [-56, -50, -44, 44, 50, 56]) { ctx.beginPath(); ctx.moveTo(-150, y0 + (R() - 0.5) * 2); ctx.bezierCurveTo(-50, y0 + 2, 50, y0 - 2, 150, y0); ctx.stroke(); }
  ctx.fillStyle = '#c0505a'; ctx.beginPath(); ctx.roundRect(-152, -38, 304, 76, 30); ctx.fill();
  // red marrow: blood-forming cells in clusters, and pale fat cells among them
  for (let i = 0; i < 170; i++) {
    const x = -146 + R() * 292, y = -34 + R() * 68;
    ctx.fillStyle = R() < 0.18 ? 'rgba(250,236,190,0.9)' : R() < 0.5 ? 'rgba(130,30,50,0.55)' : 'rgba(230,150,160,0.6)';
    ctx.beginPath(); ctx.arc(x, y, R() < 0.18 ? 4 : 1.6 + R() * 1.4, 0, Math.PI * 2); ctx.fill();
  }
  // a nutrient artery running along the cavity
  ctx.globalAlpha = 0.7;
  vesselTree(ctx, -10, -52, 2.0, 50, 3.2, 3, '#8a1e2a', R);
  vesselTree(ctx, -10, -52, 1.2, 50, 3.2, 3, '#8a1e2a', R);
  ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.beginPath(); ctx.ellipse(-60, -78, 80, 9, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // the nutrient foramen, with its artery entering the bone
  ctx.strokeStyle = INK; ctx.lineWidth = 8; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-10, -60); ctx.quadraticCurveTo(-30, -84, -60, -92); ctx.stroke();
  ctx.strokeStyle = '#b8433a'; ctx.lineWidth = 4.5; ctx.stroke();
  ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(-10, -60, 6, 3, 0, 0, Math.PI * 2); ctx.fill();
  bone(); ctx.strokeStyle = INK; ctx.lineWidth = 3.2; ctx.stroke();
  ctx.restore();
}

// ── Stomach ─────────────────────────────────────────────────────────────────
// Drawn from the front, as an anatomy plate shows it and as the heart is drawn: the patient's left is on the
// viewer's right. So the fundus domes up on the right under the heart's apex, the body hangs down the right, and the
// antrum runs across to the pylorus and duodenum on the left.

/** The organ's reach, as a multiple of its own oval (rx × ry) at angle `a` (0 to the right, down positive): always
 *  more than 1, so every vessel, which ends on that oval, ends within it. Fullest at the fundus (upper right) and the
 *  greater curvature (lower right), drawn in at the lesser curvature (upper left). */
export function stomachEdge(a: number): number {
  const m = Math.PI - a; // (worked out in the mirror image: the fundus at upper left there)
  const near = (c: number, w: number) => { let d = Math.abs(m - c) % (Math.PI * 2); if (d > Math.PI) d = Math.PI * 2 - d; return Math.exp(-(d * d) / w); };
  return 1.14 + 0.2 * near(-2.35, 0.4) + 0.12 * near(2.35, 0.5) + 0.08 * near(0.95, 0.25) - 0.07 * near(-0.7, 0.18);
}

type P = readonly [number, number];
/** The stomach's outline (in its own units: the organ's oval is 200 × 150), as cubic curves round the J, clockwise on
 *  screen from the cardia: up the cardiac notch (the sharp angle between the oesophagus and the fundus), over the
 *  fundus, down the greater curvature of the body, round its lowest point, across the antrum to the narrowing pyloric
 *  canal and the pylorus, then back along the short lesser curvature, with the angular incisure where the body turns
 *  into the antrum. (Clockwise: a curve beside it pushed by +off lies outside.) */
const STOMACH_J: [P, P, P, P][] = [
  [[72, -150], [84, -178], [112, -202], [150, -201]], // 0 the cardiac notch, up into the fundus
  [[150, -201], [203, -199], [240, -152], [242, -86]], // 1 the fundus
  [[242, -86], [245, -10], [240, 70], [214, 130]], // 2 the greater curvature, down the body
  [[214, 130], [186, 184], [110, 209], [28, 206]], // 3 round its lowest point
  [[28, 206], [-60, 203], [-140, 178], [-188, 128]], // 4 the antrum
  [[-188, 128], [-210, 104], [-222, 82], [-235, 62]], // 5 the pyloric canal
  [[-235, 62], [-246, 42], [-246, -14], [-235, -34]], // 6 the pylorus
  [[-235, -34], [-205, -57], [-150, -50], [-95, -30]], // 7 the lesser curvature of the antrum
  [[-95, -30], [-70, -20], [-52, -12], [-40, -30]], // 8 the angular incisure
  [[-40, -30], [-28, -80], [0, -125], [30, -142]], // 9 the lesser curvature of the body, up to the cardia
];
const LESSER = [7, 8, 9];
const bez = (s: [P, P, P, P], u: number): P => {
  const v = 1 - u, a = v * v * v, b = 3 * v * v * u, c = 3 * v * u * u, d = u * u * u;
  return [a * s[0][0] + b * s[1][0] + c * s[2][0] + d * s[3][0], a * s[0][1] + b * s[1][1] + c * s[2][1] + d * s[3][1]];
};
/** The outline as points (for the tests, and for finding which vessels end beside it rather than on it). */
export function stomachPolygon(per = 24): P[] { return STOMACH_J.flatMap((s) => Array.from({ length: per }, (_, i) => bez(s, i / per))); }
export function insideStomach(x: number, y: number, poly = stomachPolygon()): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
/** Where the vessels that come down into the hollow of the J end (in the stomach's units): on the lesser omentum, from
 *  where the left gastric artery (by the cardia) and the right gastric (by the pylorus) reach the lesser curvature.
 *  (A test holds them to the map's vessels.) */
export const STOMACH_HOLLOW_ENDS: P[] = [[0, -158], [-99, -139], [-178, -81]];

/** The stomach, drawn as an anatomy plate from the front: the J from the oesophagus to the pylorus and the duodenal
 *  bulb, its serosa smooth and pink with the muscle's fibres faint beneath; the lesser omentum, a thin sheet rising
 *  from the lesser curvature towards the liver, with the left and right gastric arteries along that curvature; the
 *  greater omentum hanging from the greater curvature like an apron, its fat streaked along its vessels, with the
 *  gastroepiploic arcade running in it beside the curvature; and the short gastric arteries coming in to the fundus
 *  from the spleen's side. A window cut in the body shows the inside: the rugae and the pool of acid. */
export function drawStomach(ctx: CanvasRenderingContext2D, c: Vec, rx: number, ry: number, swell: number, kick: number) {
  ctx.save(); ctx.translate(c.x, c.y); ctx.scale(swell * rx / 200, swell * ry / 150);
  const R = seeded(91);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const J = () => { ctx.beginPath(); ctx.moveTo(STOMACH_J[0][0][0], STOMACH_J[0][0][1]); for (const s of STOMACH_J) ctx.bezierCurveTo(s[1][0], s[1][1], s[2][0], s[2][1], s[3][0], s[3][1]); ctx.closePath(); };
  // a curve beside the outline: `segs` of it, pushed out (+) or in (−) by `off`, each point with its outward normal
  const beside = (segs: number[], off: number, per = 16, from = 0): (P & { n?: P })[] => segs.flatMap((k, j) => Array.from({ length: per + 1 }, (_, i) => {
    const s = STOMACH_J[k], u = j === 0 ? from + (1 - from) * (i / per) : i / per, [x, y] = bez(s, u), [x2, y2] = bez(s, Math.min(1, u + 0.01)), [x1, y1] = bez(s, Math.max(0, u - 0.01));
    const tx = x2 - x1, ty = y2 - y1, l = Math.hypot(tx, ty) || 1, nx = ty / l, ny = -tx / l;
    return Object.assign([x + nx * off, y + ny * off] as const, { n: [nx, ny] as P });
  }));
  const line = (pts: P[]) => { ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); };
  const smooth = (pts: P[]) => { // a curve through the midpoints, for soft edges
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length - 1; i++) ctx.quadraticCurveTo(pts[i][0], pts[i][1], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2);
    ctx.lineTo(pts[pts.length - 1][0], pts[pts.length - 1][1]);
  };

  // ── behind: the lesser omentum, a thin sheet from the lesser curvature up towards the liver (off the top), its
  // free edge on the left over the pylorus (the hepatoduodenal ligament), fading where it rises out of view ──
  const lesser = beside(LESSER, 0);
  const sheet: P[] = [[-238, -36], [-236, -120], [-226, -228], [-120, -236], [-10, -232], [26, -228], [34, -150], ...lesser.slice().reverse()];
  const og = ctx.createLinearGradient(0, -40, 0, -236); og.addColorStop(0, 'rgba(246,226,206,0.7)'); og.addColorStop(1, 'rgba(246,226,206,0)');
  line(sheet); ctx.closePath(); ctx.fillStyle = og; ctx.fill();
  ctx.save(); line(sheet); ctx.closePath(); ctx.clip();
  ctx.strokeStyle = 'rgba(190,150,120,0.22)'; ctx.lineWidth = 1;
  for (let i = 0; i < 11; i++) { const x = -225 + i * 23; ctx.beginPath(); ctx.moveTo(x, -236); ctx.bezierCurveTo(x + 4, -170, x + 10, -110, x + 16 + i * 2, -30); ctx.stroke(); } // its faint grain
  ctx.restore();
  // its thickened free edge, carrying the hepatic artery, the bile duct and the portal vein up to the liver
  const freeEdge: P[] = [[-232, -40], [-236, -110], [-230, -175], [-226, -236]];
  smooth(freeEdge); ctx.strokeStyle = 'rgba(42,30,24,0.5)'; ctx.lineWidth = 9; ctx.stroke();
  smooth(freeEdge); ctx.strokeStyle = '#e9c9a6'; ctx.lineWidth = 6.5; ctx.stroke();
  ctx.save(); ctx.translate(-2.5, 0); smooth(freeEdge); ctx.strokeStyle = '#7f8d48'; ctx.lineWidth = 1.6; ctx.stroke(); ctx.restore(); // (the bile duct)
  ctx.save(); ctx.translate(2.5, 0); smooth(freeEdge); ctx.strokeStyle = '#a32a2a'; ctx.lineWidth = 1.6; ctx.stroke(); ctx.restore(); // (the hepatic artery)

  // ── the greater omentum: an apron hanging from the greater curvature in front of the gut, fat along its vessels ──
  const top = beside([2, 3, 4], 4, 14, 0.9);
  const drop = (i: number) => 64 + Math.sin(i * 0.55) * 7 + Math.sin(i * 1.7) * 3;
  const hem: P[] = top.map(([x, y], i) => [x + (x > 0 ? -6 : 6) * (i / top.length), Math.max(y, 150) + drop(i)] as P);
  const apron = () => { smooth([...top, ...hem.slice().reverse()]); ctx.closePath(); };
  apron(); ctx.fillStyle = 'rgba(244,222,160,0.78)'; ctx.fill();
  ctx.save(); apron(); ctx.clip();
  for (let i = 1; i < top.length - 1; i += 3) { // the epiploic vessels running down it, fat lobules along each
    const [x0, y0] = top[i], [x1, y1] = hem[i];
    ctx.strokeStyle = 'rgba(163,42,42,0.55)'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo((x0 + x1) / 2 + (R() - 0.5) * 10, (y0 + y1) / 2, x1, y1 + 10); ctx.stroke();
    for (let k = 0; k < 4; k++) {
      const u = 0.2 + k * 0.22 + R() * 0.08, x = x0 + (x1 - x0) * u + (R() - 0.5) * 8, y = y0 + (y1 - y0) * u, lr = 5 + R() * 4;
      const fg = ctx.createRadialGradient(x - lr * 0.3, y - lr * 0.3, 0.5, x, y, lr);
      fg.addColorStop(0, '#fff4cc'); fg.addColorStop(1, '#e3bd68');
      ctx.fillStyle = fg; ctx.beginPath(); ctx.ellipse(x, y, lr * 1.2, lr, R() * 3, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(150,110,50,0.45)'; ctx.lineWidth = 0.9; ctx.stroke();
    }
  }
  ctx.restore();
  smooth(hem); ctx.strokeStyle = 'rgba(120,85,40,0.6)'; ctx.lineWidth = 1.6; ctx.stroke(); // its free lower border

  // ── the oesophagus coming down through the diaphragm to the cardia, leaning to the patient's left; and the duodenum:
  // its first part (the smooth bulb) running to the patient's right from the pylorus, then turning down ──
  const tube = (pts: P[], w: number, col: string, rings = true) => {
    line(pts); ctx.strokeStyle = INK; ctx.lineWidth = w + 5; ctx.stroke();
    line(pts); ctx.strokeStyle = col; ctx.lineWidth = w; ctx.stroke();
    ctx.save(); ctx.translate(-w * 0.18, -w * 0.1); line(pts); ctx.strokeStyle = 'rgba(255,255,255,0.3)'; ctx.lineWidth = w * 0.22; ctx.stroke(); ctx.restore();
    if (!rings) return;
    ctx.strokeStyle = 'rgba(120,50,40,0.35)'; ctx.lineWidth = 1.3;
    for (let i = 1; i < pts.length - 1; i++) { const [x, y] = pts[i], [px, py] = pts[i - 1], a = Math.atan2(y - py, x - px) + Math.PI / 2; ctx.beginPath(); ctx.moveTo(x - Math.cos(a) * w * 0.45, y - Math.sin(a) * w * 0.45); ctx.lineTo(x + Math.cos(a) * w * 0.45, y + Math.sin(a) * w * 0.45); ctx.stroke(); }
  };
  tube(Array.from({ length: 10 }, (_, i) => { const u = i / 9; return [51 - 44 * u - 10 * u * u, -146 - 150 * u] as P; }), 34, '#dc9c8c');
  // the descending duodenum, ringed by its circular folds, then the bulb over it (smooth: it has none)
  tube(Array.from({ length: 8 }, (_, i) => { const u = i / 7; return [-292 - 16 * Math.sin(u * 1.2), 22 + 150 * u] as P; }), 32, '#e2a58a');
  tube([[-244, 12], [-262, 10], [-280, 12], [-292, 22]], 40, '#e6ad95', false);

  // ── the stomach ──
  const g = ctx.createRadialGradient(70, -140, 10, 60, 10, 300);
  g.addColorStop(0, '#f7cdb8'); g.addColorStop(0.45, '#e39b86'); g.addColorStop(1, '#b0574d');
  J(); ctx.fillStyle = g; ctx.fill();
  ctx.save(); J(); ctx.clip();
  // the muscle beneath the serosa: the circular layer sweeping round the J, parallel to the lesser curvature
  ctx.strokeStyle = 'rgba(150,70,60,0.1)'; ctx.lineWidth = 2;
  for (let k = 1; k <= 9; k++) { line(beside(LESSER, -k * 26)); ctx.stroke(); }
  // and the oblique fibres looping over the fundus from the cardiac notch
  ctx.strokeStyle = 'rgba(150,70,60,0.13)';
  for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.moveTo(60 + k * 6, -150); ctx.bezierCurveTo(110 + k * 18, -190 + k * 8, 200 - k * 6, -140 + k * 14, 160 - k * 18, -20 + k * 22); ctx.stroke(); }
  // shade inside the greater curvature, light on the fundus
  ctx.strokeStyle = 'rgba(120,40,35,0.28)'; ctx.lineWidth = 26; line(beside([2, 3, 4, 5], -8)); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.3)'; ctx.beginPath(); ctx.ellipse(130, -170, 40, 14, -0.35, 0, Math.PI * 2); ctx.fill();
  // the pyloric antrum's wall thickening towards the sphincter
  ctx.strokeStyle = 'rgba(140,55,50,0.25)'; ctx.lineWidth = 2;
  for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(-170 - k * 16, -62); ctx.quadraticCurveTo(-182 - k * 14, 30, -165 - k * 16, 140); ctx.stroke(); }
  // a window cut in the body: the inside, the rugae running down its length and the acid lying in the bottom
  const W0 = [118, 52] as const, WR = [74, 60] as const, tilt = 0.25;
  ctx.save(); ctx.beginPath(); ctx.ellipse(W0[0], W0[1], WR[0], WR[1], tilt, 0, Math.PI * 2); ctx.clip();
  const ig = ctx.createLinearGradient(0, W0[1] - WR[1], 0, W0[1] + WR[1]); ig.addColorStop(0, '#8a2f33'); ig.addColorStop(1, '#b4484a');
  ctx.fillStyle = ig; ctx.fillRect(W0[0] - 90, W0[1] - 80, 180, 160);
  for (let k = -5; k <= 5; k++) {
    const x0 = W0[0] + k * 15;
    const fold = (d: number) => { ctx.beginPath(); for (let i = 0; i <= 24; i++) { const y = W0[1] - 70 + i * 6, x = x0 + Math.sin(i * 0.7 + k) * 4 - (y - W0[1]) * 0.3; i ? ctx.lineTo(x + d, y) : ctx.moveTo(x + d, y); } };
    fold(0); ctx.strokeStyle = 'rgba(70,15,20,0.7)'; ctx.lineWidth = 4.5; ctx.stroke();
    fold(-2); ctx.strokeStyle = 'rgba(255,190,180,0.45)'; ctx.lineWidth = 1.4; ctx.stroke();
  }
  ctx.fillStyle = 'rgba(205,210,90,0.55)'; ctx.fillRect(W0[0] - 90, W0[1] + 22, 180, 60); // the acid, level in the bottom
  ctx.strokeStyle = 'rgba(240,245,170,0.8)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(W0[0] - 90, W0[1] + 22); ctx.lineTo(W0[0] + 90, W0[1] + 22); ctx.stroke();
  ctx.strokeStyle = 'rgba(120,130,40,0.7)'; ctx.lineWidth = 1.2;
  for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.arc(W0[0] - 55 + R() * 110, W0[1] + 30 + R() * 25, 2 + R() * 3, 0, Math.PI * 2); ctx.stroke(); }
  ctx.restore();
  // the cut edge of the wall: its thickness, pale muscle between ink lines
  ctx.beginPath(); ctx.ellipse(W0[0], W0[1], WR[0], WR[1], tilt, 0, Math.PI * 2);
  ctx.strokeStyle = '#efc3b0'; ctx.lineWidth = 7; ctx.stroke();
  ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.beginPath(); ctx.ellipse(W0[0], W0[1], WR[0] - 4, WR[1] - 4, tilt, 0, Math.PI * 2); ctx.strokeStyle = 'rgba(42,30,24,0.6)'; ctx.lineWidth = 1; ctx.stroke();
  if (kick > 0) { ctx.fillStyle = `rgba(255,60,50,${kick * 0.4})`; ctx.fillRect(-300, -300, 600, 600); }
  ctx.restore();
  // the pylorus: a groove round the outside where the sphincter's ring of muscle lies beneath (the prepyloric vein
  // crosses it); and the cardia, where the oesophagus joins
  ctx.beginPath(); ctx.ellipse(-238, 14, 8, 28, -0.08, 0, Math.PI * 2); ctx.fillStyle = 'rgba(200,110,95,0.85)'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.strokeStyle = '#5b5f9a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-232, -24); ctx.quadraticCurveTo(-228, 14, -232, 52); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(51, -146, 20, 6, 0.1, 0, Math.PI * 2); ctx.strokeStyle = 'rgba(42,30,24,0.7)'; ctx.lineWidth = 1.8; ctx.stroke();
  J(); ctx.strokeStyle = INK; ctx.lineWidth = 3.4; ctx.stroke();

  // ── the arteries ──
  const ART = '#a32a2a';
  const artery = (pts: P[], w: number) => { line(pts); ctx.strokeStyle = 'rgba(42,30,24,0.8)'; ctx.lineWidth = w + 1.6; ctx.stroke(); line(pts); ctx.strokeStyle = ART; ctx.lineWidth = w; ctx.stroke(); };
  const inward = (p: P & { n?: P }) => Math.atan2(-(p.n?.[1] ?? 0), -(p.n?.[0] ?? 0));
  // the gastroepiploic arcade, in the greater omentum just outside the greater curvature (the left from the spleen's
  // side, the right from near the pylorus, meeting), with straight branches onto the wall and down into the apron
  const gep = beside([1, 2, 3, 4, 5], 11, 16, 0.7);
  artery(gep, 3);
  ctx.globalAlpha = 0.75;
  for (let i = 4; i < gep.length - 2; i += 5) { const [x, y] = gep[i], a = inward(gep[i]); vesselTree(ctx, x, y, a + (R() - 0.5) * 0.3, 26 + R() * 10, 1.8, 1, ART, R); }
  // the short gastric arteries, coming in over the top of the fundus from the spleen (beyond it on the right)
  for (let i = 0; i < 3; i++) {
    const p = beside([1], 0, 10)[2 + i * 2], a = inward(p), sx = p[0] - Math.cos(a) * 46, sy = p[1] - Math.sin(a) * 46;
    artery([[sx, sy], [(sx + p[0]) / 2 + 4, (sy + p[1]) / 2 - 4], [p[0], p[1]]], 1.8);
    vesselTree(ctx, p[0], p[1], a + (R() - 0.5) * 0.4, 26, 1.6, 2, ART, R);
  }
  ctx.globalAlpha = 1;
  // the left and right gastric arteries along the lesser curvature in the lesser omentum, meeting at the incisure,
  // with branches onto the wall; and from each vessel that ends in the hollow, a branch down to them
  const arc = beside(LESSER, 13);
  artery(arc, 3);
  ctx.globalAlpha = 0.75;
  for (let i = 3; i < arc.length - 2; i += 6) { const [x, y] = arc[i]; vesselTree(ctx, x, y, inward(arc[i]), 24, 1.6, 1, ART, R); }
  ctx.globalAlpha = 1;
  for (const [ex, ey] of STOMACH_HOLLOW_ENDS) {
    let best: P = arc[0], bd = Infinity;
    for (const q of arc) { const d = Math.hypot(q[0] - ex, q[1] - ey); if (d < bd) { bd = d; best = q; } }
    const mx = (ex + best[0]) / 2 + (R() - 0.5) * 16, my = (ey + best[1]) / 2 + (R() - 0.5) * 16;
    const pts: P[] = Array.from({ length: 9 }, (_, i) => { const u = i / 8, v = 1 - u; return [v * v * ex + 2 * v * u * mx + u * u * best[0], v * v * ey + 2 * v * u * my + u * u * best[1]]; });
    artery(pts, 2.4);
    ctx.fillStyle = ART; ctx.beginPath(); ctx.arc(ex, ey, 4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// ── Lymph node ──────────────────────────────────────────────────────────────
/** A lymph node cut open: a bean in a thin capsule, follicles with pale germinal centres in its cortex, cords and
 *  sinuses in its medulla, afferent lymphatics with their valves along its convex border, and the artery, vein and
 *  efferent lymphatic at its hilum. */
export function drawLymphNode(ctx: CanvasRenderingContext2D, c: Vec, rx: number, ry: number, swell: number, kick: number) {
  ctx.save(); ctx.translate(c.x, c.y); ctx.scale(swell, swell);
  const R = seeded(53);
  const bean = () => {
    ctx.beginPath();
    ctx.moveTo(rx * 0.1, -ry);
    ctx.bezierCurveTo(rx * 0.75, -ry * 1.02, rx * 1.05, -ry * 0.45, rx * 1.0, 0);
    ctx.bezierCurveTo(rx * 1.02, ry * 0.5, rx * 0.7, ry * 1.02, rx * 0.05, ry);
    ctx.bezierCurveTo(-rx * 0.6, ry * 1.0, -rx * 1.0, ry * 0.55, -rx * 0.98, ry * 0.25);
    // the hilum: a notch on the left
    ctx.bezierCurveTo(-rx * 0.7, ry * 0.15, -rx * 0.7, -ry * 0.15, -rx * 0.98, -ry * 0.25);
    ctx.bezierCurveTo(-rx * 1.0, -ry * 0.6, -rx * 0.55, -ry * 1.0, rx * 0.1, -ry);
    ctx.closePath();
  };
  // afferent lymphatics arriving on the convex border, each with a small valve
  ctx.lineCap = 'round';
  for (let i = 0; i < 7; i++) {
    const a = -1.25 + i * 0.42, x0 = Math.cos(a) * rx * 0.98, y0 = Math.sin(a) * ry * 0.98, x1 = Math.cos(a) * rx * 1.25, y1 = Math.sin(a) * ry * 1.25;
    ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    ctx.strokeStyle = '#e8e0c0'; ctx.lineWidth = 4.5; ctx.stroke();
    const vx = (x0 + x1) / 2, vy = (y0 + y1) / 2;
    ctx.strokeStyle = INK; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(vx - Math.sin(a) * 4, vy + Math.cos(a) * 4); ctx.lineTo(vx + Math.cos(a) * 4, vy + Math.sin(a) * 4); ctx.lineTo(vx + Math.sin(a) * 4, vy - Math.cos(a) * 4); ctx.stroke();
  }
  const g = ctx.createRadialGradient(rx * 0.2, -ry * 0.3, 10, 0, 0, rx * 1.1);
  g.addColorStop(0, '#f0d0c0'); g.addColorStop(0.6, '#d8a890'); g.addColorStop(1, '#a8705a');
  bean(); ctx.fillStyle = g; ctx.fill();
  if (kick > 0) { bean(); ctx.fillStyle = `rgba(255,60,50,${kick * 0.4})`; ctx.fill(); }
  ctx.save(); bean(); ctx.clip();
  // the medulla: a paler core of cords and sinuses opening towards the hilum
  ctx.fillStyle = 'rgba(245,225,210,0.75)'; ctx.beginPath(); ctx.ellipse(-rx * 0.25, 0, rx * 0.5, ry * 0.45, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(150,80,70,0.55)'; ctx.lineWidth = 2;
  for (let i = 0; i < 12; i++) { const a = -1.3 + i * 0.24; ctx.beginPath(); ctx.moveTo(-rx * 0.75, 0); ctx.quadraticCurveTo(-rx * 0.3 + Math.cos(a) * rx * 0.2, Math.sin(a) * ry * 0.3, -rx * 0.25 + Math.cos(a) * rx * 0.5, Math.sin(a) * ry * 0.45); ctx.stroke(); }
  // the cortex: a ring of follicles, each with a pale germinal centre
  for (let i = 0; i < 13; i++) {
    const a = -1.45 + i * 0.245, x = Math.cos(a) * rx * 0.72, y = Math.sin(a) * ry * 0.72, rr = 20 + R() * 6;
    ctx.fillStyle = 'rgba(120,60,90,0.55)'; ctx.beginPath(); ctx.arc(x, y, rr, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(250,235,220,0.85)'; ctx.beginPath(); ctx.arc(x + Math.cos(a) * 4, y + Math.sin(a) * 4, rr * 0.55, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(90,40,70,0.6)';
    for (let k = 0; k < 10; k++) { const b = R() * Math.PI * 2, d = rr * (0.6 + R() * 0.35); ctx.beginPath(); ctx.arc(x + Math.cos(b) * d, y + Math.sin(b) * d, 1.3, 0, Math.PI * 2); ctx.fill(); }
  }
  // the subcapsular sinus: a thin pale channel just inside the capsule
  bean(); ctx.strokeStyle = 'rgba(250,240,225,0.8)'; ctx.lineWidth = 9; ctx.stroke();
  ctx.restore();
  // at the hilum: artery, vein and the efferent lymphatic leaving
  for (const [col, dy, w] of [['#b8433a', -16, 7], ['#4a6aa8', 0, 7], ['#e8e0c0', 16, 6]] as const) {
    ctx.strokeStyle = INK; ctx.lineWidth = w + 4; ctx.beginPath(); ctx.moveTo(-rx * 0.8, dy * 0.6); ctx.quadraticCurveTo(-rx * 1.05, dy * 1.4, -rx * 1.25, dy * 2.2); ctx.stroke();
    ctx.strokeStyle = col; ctx.lineWidth = w; ctx.stroke();
  }
  bean(); ctx.strokeStyle = INK; ctx.lineWidth = 3.2; ctx.stroke();
  ctx.restore();
}

// ── Skin ────────────────────────────────────────────────────────────────────
/** A block of skin in cross-section: the layered epidermis with its scaly top, the dermis with a hair follicle,
 *  sweat gland and capillary loops, the pale fat beneath, and a cut through it all. */
export function drawSkin(ctx: CanvasRenderingContext2D, c: Vec, rx: number, ry: number, swell: number, kick: number) {
  ctx.save(); ctx.translate(c.x, c.y); ctx.scale(swell, swell);
  const R = seeded(71), w = rx * 1.9, h = ry * 1.75, x0 = -w / 2, y0 = -h / 2;
  const block = () => { ctx.beginPath(); ctx.roundRect(x0, y0, w, h, 18); };
  block(); ctx.fillStyle = '#f0d8c4'; ctx.fill();
  ctx.save(); block(); ctx.clip();
  // fat (hypodermis): plump yellow lobules, each shaded, between pink septa
  const fy = y0 + h * 0.66;
  ctx.fillStyle = '#e9c98a'; ctx.fillRect(x0, fy, w, h - (fy - y0));
  for (let row = 0; row < 3; row++) for (let i = -1; i < 15; i++) {
    const lx = x0 + i * (w / 13) + (row % 2) * (w / 26) + (R() - 0.5) * 6, ly = fy + h * 0.06 + row * h * 0.11, lr = w / 30 + R() * 3;
    const g = ctx.createRadialGradient(lx - lr * 0.4, ly - lr * 0.4, 1, lx, ly, lr * 1.2);
    g.addColorStop(0, '#fff6d0'); g.addColorStop(0.7, '#f4dc98'); g.addColorStop(1, '#d8b070');
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(lx, ly, lr * 1.15, lr * 0.9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(170,110,80,0.6)'; ctx.lineWidth = 1.3; ctx.stroke();
  }
  // dermis: deeper pink, darker below, with wavy collagen bundles
  const dy = y0 + h * 0.2, dg = ctx.createLinearGradient(0, dy, 0, fy);
  dg.addColorStop(0, '#f0bcae'); dg.addColorStop(1, '#d99a8c');
  ctx.fillStyle = dg; ctx.fillRect(x0, dy, w, fy - dy + 2);
  ctx.lineWidth = 1.1;
  for (let i = 0; i < 46; i++) { const x = x0 + R() * w, y = dy + h * 0.08 + R() * h * 0.34; ctx.strokeStyle = `rgba(160,80,70,${0.18 + R() * 0.2})`; ctx.beginPath(); ctx.moveTo(x, y); ctx.bezierCurveTo(x + 10, y - 4, x + 20, y + 4, x + 32, y - 1); ctx.stroke(); }
  // the deep plexus: an arteriole (red) and a venule (blue) running along the dermis' base
  for (const [col, off] of [['#b02a2a', -5], ['#4a64a8', 5]] as const) {
    ctx.strokeStyle = INK; ctx.lineWidth = 6.5; ctx.beginPath(); for (let x = x0; x <= x0 + w; x += 6) { const yy = fy - h * 0.05 + off + Math.sin(x * 0.03 + off) * 4; x === x0 ? ctx.moveTo(x, yy) : ctx.lineTo(x, yy); } ctx.stroke();
    ctx.strokeStyle = col; ctx.lineWidth = 4; ctx.stroke();
  }
  // capillary loops rising from the plexus into the dermal papillae
  ctx.globalAlpha = 0.65;
  for (let i = 0; i < 10; i++) vesselTree(ctx, x0 + 24 + i * (w - 48) / 9, fy - h * 0.06, -Math.PI / 2 + (R() - 0.5) * 0.4, h * 0.22, 2, 1, i % 2 ? '#9a2a2a' : '#5a5aa0', R);
  ctx.globalAlpha = 1;
  // a Pacinian corpuscle (pressure sense): an onion of rings, deep in the dermis
  const px = x0 + w * 0.86, py = fy - h * 0.12;
  for (let k = 5; k >= 1; k--) { ctx.fillStyle = k % 2 ? '#f6e2d6' : '#e8c8bc'; ctx.beginPath(); ctx.ellipse(px, py, 5 + k * 3.2, 4 + k * 2.2, 0.3, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = 'rgba(120,70,70,0.45)'; ctx.lineWidth = 0.9; ctx.stroke(); }
  ctx.strokeStyle = '#e8d070'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(px + 12, py + 8); ctx.quadraticCurveTo(px + 30, py + 30, px + 20, fy + 20); ctx.stroke(); // its nerve
  // the epidermis: a band of living cells over undulating papillae, its basal row darker, the dead scaly layer on top
  const edge = (x: number) => y0 + h * 0.2 + Math.sin(x * 0.075) * 7 + Math.sin(x * 0.19) * 2;
  ctx.beginPath(); ctx.moveTo(x0, y0); for (let x = x0; x <= x0 + w; x += 4) ctx.lineTo(x, edge(x)); ctx.lineTo(x0 + w, y0); ctx.closePath();
  const eg = ctx.createLinearGradient(0, y0, 0, y0 + h * 0.22); eg.addColorStop(0, '#f0d0bc'); eg.addColorStop(1, '#d69684');
  ctx.fillStyle = eg; ctx.fill();
  ctx.strokeStyle = 'rgba(110,50,40,0.75)'; ctx.lineWidth = 2; ctx.beginPath(); for (let x = x0; x <= x0 + w; x += 4) x === x0 ? ctx.moveTo(x, edge(x)) : ctx.lineTo(x, edge(x)); ctx.stroke();
  // basal cells and a few melanocytes along the edge, cells flattening towards the surface
  for (let x = x0 + 3; x < x0 + w; x += 6) { ctx.fillStyle = R() < 0.1 ? '#6a4030' : 'rgba(140,70,60,0.45)'; ctx.beginPath(); ctx.arc(x, edge(x) - 3, 1.8, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = 'rgba(150,90,80,0.35)';
  for (let i = 0; i < 90; i++) { const x = x0 + R() * w, t = R(), y = y0 + h * 0.07 + t * (edge(x) - y0 - h * 0.1); ctx.beginPath(); ctx.ellipse(x, y, 2.6 + (1 - t) * 1.8, 1.4 + t * 1, 0, 0, Math.PI * 2); ctx.fill(); }
  // the stratum corneum: flat, flaking keratin sheets
  ctx.fillStyle = '#f4e8d2'; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0 + w, y0); for (let x = x0 + w; x >= x0; x -= 6) ctx.lineTo(x, y0 + h * 0.065 + Math.sin(x * 0.05) * 1.5); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(140,110,80,0.6)'; ctx.lineWidth = 0.9;
  for (let k = 0; k < 5; k++) { ctx.beginPath(); for (let x = x0; x <= x0 + w; x += 10) { const yy = y0 + h * (0.014 + k * 0.012) + Math.sin(x * 0.06 + k * 2) * 1; ctx.moveTo(x, yy); ctx.lineTo(x + 7, yy + (R() - 0.5)); } ctx.stroke(); }
  // a hair: its bulb deep in the dermis, the follicle, the shaft out through the surface; its sebaceous gland and the
  // little arrector pili muscle that raises it
  const hx = x0 + w * 0.28, by = fy - h * 0.02;
  ctx.fillStyle = '#c47c6a'; ctx.beginPath(); ctx.moveTo(hx - 9, by); ctx.bezierCurveTo(hx - 16, by - 20, hx - 6, y0 + h * 0.3, hx - 5, y0 + h * 0.18); ctx.lineTo(hx + 7, y0 + h * 0.18); ctx.bezierCurveTo(hx + 8, y0 + h * 0.3, hx + 18, by - 20, hx + 9, by); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(90,40,30,0.8)'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = '#8a4a3a'; ctx.beginPath(); ctx.ellipse(hx, by - 3, 10, 8, 0, 0, Math.PI * 2); ctx.fill(); // the bulb
  ctx.fillStyle = '#f0e0a0'; for (const [ox, oy] of [[14, 0.36], [20, 0.4], [13, 0.42]] as const) { ctx.beginPath(); ctx.arc(hx + ox, y0 + h * oy, 6, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = 'rgba(150,120,60,0.7)'; ctx.lineWidth = 1; ctx.stroke(); }
  ctx.strokeStyle = '#b05a5a'; ctx.lineWidth = 3.4; ctx.beginPath(); ctx.moveTo(hx + 6, y0 + h * 0.5); ctx.lineTo(hx + 34, y0 + h * 0.24); ctx.stroke();
  ctx.restore();
  // the hair shaft rises past the surface (drawn outside the clip)
  ctx.strokeStyle = '#2e2018'; ctx.lineWidth = 3.4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(hx, by - 4); ctx.quadraticCurveTo(hx - 3, y0 + h * 0.15, hx + 34, y0 - 26); ctx.stroke();
  ctx.save(); block(); ctx.clip();
  // a coiled sweat gland deep down, its duct corkscrewing up to a pore
  const sx = x0 + w * 0.66, sy = fy + h * 0.02;
  ctx.strokeStyle = '#7a4a7a'; ctx.lineWidth = 3;
  ctx.beginPath(); for (let k = 0; k < 34; k++) { const a = k * 0.75; ctx.lineTo(sx + Math.cos(a) * (6 + k * 0.28), sy + Math.sin(a) * 6); } ctx.stroke();
  ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(sx, sy - 6);
  for (let y = sy - 6; y > y0 + 2; y -= 3) ctx.lineTo(sx + Math.sin(y * (y < edge(sx) ? 0.5 : 0.12)) * (y < edge(sx) ? 3 : 4), y);
  ctx.stroke();
  ctx.fillStyle = '#7a4a7a'; ctx.beginPath(); ctx.ellipse(sx, y0 + 1, 3.5, 2, 0, 0, Math.PI * 2); ctx.fill();
  if (kick > 0) { ctx.fillStyle = `rgba(255,60,50,${kick * 0.4})`; ctx.fillRect(x0, y0, w, h); }
  ctx.restore();
  // a cut: a dark wedge through the epidermis into the dermis, a bead of blood at its lips
  ctx.fillStyle = 'rgba(110,20,25,0.88)';
  ctx.beginPath(); ctx.moveTo(x0 + w * 0.465, y0 - 2); ctx.lineTo(x0 + w * 0.535, y0 - 2); ctx.lineTo(x0 + w * 0.505, y0 + h * 0.4); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#b01e24'; ctx.beginPath(); ctx.ellipse(x0 + w * 0.5, y0 - 3, 11, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.beginPath(); ctx.ellipse(x0 + w * 0.49, y0 - 5, 3, 1.4, 0, 0, Math.PI * 2); ctx.fill();
  block(); ctx.strokeStyle = INK; ctx.lineWidth = 3.2; ctx.stroke();
  ctx.restore();
}

// ── Eye ─────────────────────────────────────────────────────────────────────
/** The eye cut in half from front to back: the glassy cornea over a clear chamber, the coloured iris and the lens
 *  behind the pupil hung from the ciliary body; the vitreous; the wall's three coats (the white sclera, the dark
 *  choroid, the orange-pink retina) with the retina's vessels fanning from the optic disc and the fovea's dimple; the
 *  muscles that turn it, and the optic nerve leaving behind in its sheath. */
export function drawEye(ctx: CanvasRenderingContext2D, c: Vec, rx: number, ry: number, swell: number, kick: number) {
  // turned over: the cornea faces down the map and the optic nerve leaves upward, between the upper vessels
  ctx.save(); ctx.translate(c.x, c.y); ctx.scale(swell, swell); ctx.rotate(Math.PI);
  const R = seeded(83), r = Math.min(rx, ry) * 1.05;
  // the optic nerve, behind: its sheath, the nerve, and the central artery and vein along it
  ctx.lineCap = 'round';
  const nerve = () => { ctx.beginPath(); ctx.moveTo(0, r * 0.8); ctx.quadraticCurveTo(10, r * 1.2, 0, r * 1.5); };
  nerve(); ctx.strokeStyle = INK; ctx.lineWidth = 38; ctx.stroke();
  nerve(); ctx.strokeStyle = '#efe2c8'; ctx.lineWidth = 33; ctx.stroke();
  nerve(); ctx.strokeStyle = '#f6eab0'; ctx.lineWidth = 22; ctx.stroke();
  ctx.save(); ctx.translate(-3, 0); nerve(); ctx.strokeStyle = '#b02a2a'; ctx.lineWidth = 2.4; ctx.stroke(); ctx.restore();
  ctx.save(); ctx.translate(3, 0); nerve(); ctx.strokeStyle = '#4a64a8'; ctx.lineWidth = 2.4; ctx.stroke(); ctx.restore();
  // the muscles that turn the eye: a rectus above and below, cut short
  for (const sx of [-1, 1]) {
    ctx.fillStyle = '#b8574e'; ctx.strokeStyle = INK; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(sx * r * 0.62, r * 0.66); ctx.quadraticCurveTo(sx * r * 0.7, r * 1.05, sx * r * 0.42, r * 1.32);
    ctx.lineTo(sx * r * 0.28, r * 1.22); ctx.quadraticCurveTo(sx * r * 0.48, r * 0.98, sx * r * 0.4, r * 0.8); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(80,20,20,0.35)'; ctx.lineWidth = 1;
    for (let k = 1; k < 4; k++) { ctx.beginPath(); ctx.moveTo(sx * r * (0.4 + k * 0.05), r * 0.75); ctx.quadraticCurveTo(sx * r * (0.5 + k * 0.04), r * 1.0, sx * r * (0.32 + k * 0.03), r * 1.26); ctx.stroke(); }
  }
  const ball = () => { ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); };
  // the sclera: the tough white coat, faintly shaded
  const sg = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.2, 0, 0, r);
  sg.addColorStop(0, '#fbf6ec'); sg.addColorStop(1, '#e6dccb');
  ball(); ctx.fillStyle = sg; ctx.fill();
  ctx.save(); ball(); ctx.clip();
  // the choroid (dark, rich in blood) and the retina inside it, round the back and sides
  const back = (rad: number) => { ctx.beginPath(); ctx.arc(0, 0, rad, -0.12 * Math.PI, 1.12 * Math.PI); ctx.lineTo(0, -r * 0.2); ctx.closePath(); };
  back(r * 0.93); ctx.fillStyle = '#6a2a24'; ctx.fill();
  back(r * 0.88); ctx.fillStyle = '#e88a64'; ctx.fill();
  // the vitreous: clear jelly, a cool tint deepening towards the back
  const vg = ctx.createRadialGradient(0, -r * 0.3, r * 0.1, 0, 0, r * 0.84);
  vg.addColorStop(0, 'rgba(236,244,246,1)'); vg.addColorStop(1, 'rgba(206,224,230,1)');
  ctx.fillStyle = vg; ctx.beginPath(); ctx.arc(0, 0, r * 0.8, 0, Math.PI * 2); ctx.fill();
  // the retina's vessels fanning from the optic disc, and the fovea's dimple
  ctx.globalAlpha = 0.75;
  for (const a of [-2.35, -1.95, -1.6, -1.2, -0.8]) vesselTree(ctx, 0, r * 0.84, a, r * 0.42, 2.4, 3, '#a02424', R);
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#fbf2c4'; ctx.beginPath(); ctx.ellipse(0, r * 0.84, 11, 6, 0, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = 'rgba(160,110,60,0.7)'; ctx.lineWidth = 1; ctx.stroke(); // the optic disc
  ctx.fillStyle = '#8a3a2a'; ctx.beginPath(); ctx.ellipse(-r * 0.3, r * 0.79, 6, 3, 0.35, 0, Math.PI * 2); ctx.fill(); // the fovea
  // the anterior chamber, clear, between cornea and iris
  ctx.fillStyle = 'rgba(190,220,236,0.9)'; ctx.beginPath(); ctx.ellipse(0, -r * 0.86, r * 0.46, r * 0.12, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // the cornea bulging at the front, glassy, with a sharp highlight
  const cg = ctx.createLinearGradient(0, -r * 1.16, 0, -r * 0.86);
  cg.addColorStop(0, 'rgba(170,210,235,0.85)'); cg.addColorStop(1, 'rgba(210,232,244,0.6)');
  ctx.fillStyle = cg; ctx.beginPath(); ctx.ellipse(0, -r * 0.9, r * 0.5, r * 0.24, 0, Math.PI, 0); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 2.2; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.beginPath(); ctx.ellipse(-r * 0.22, -r * 1.05, r * 0.08, r * 0.025, -0.3, 0, Math.PI * 2); ctx.fill();
  // the ciliary body holding the lens, and the iris: coloured, its fibres radiating, the pupil a gap between
  for (const sx of [-1, 1]) {
    ctx.fillStyle = '#7a3a30'; ctx.beginPath(); ctx.ellipse(sx * r * 0.6, -r * 0.7, r * 0.1, r * 0.06, sx * 0.6, 0, Math.PI * 2); ctx.fill();
    const ig = ctx.createLinearGradient(sx * r * 0.58, 0, sx * r * 0.16, 0);
    ig.addColorStop(0, '#2e5a6a'); ig.addColorStop(0.6, '#4f8a8a'); ig.addColorStop(1, '#8a6a3a');
    ctx.fillStyle = ig; ctx.strokeStyle = INK; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(sx * r * 0.58, -r * 0.8); ctx.lineTo(sx * r * 0.16, -r * 0.79); ctx.lineTo(sx * r * 0.16, -r * 0.75); ctx.lineTo(sx * r * 0.58, -r * 0.73); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(20,40,40,0.5)'; ctx.lineWidth = 0.8;
    for (let k = 1; k < 7; k++) { const x = sx * r * (0.18 + k * 0.055); ctx.beginPath(); ctx.moveTo(x, -r * 0.795); ctx.lineTo(x + sx * 2, -r * 0.735); ctx.stroke(); }
    // zonule fibres from the ciliary body to the lens
    ctx.strokeStyle = 'rgba(120,90,70,0.5)'; ctx.lineWidth = 0.8;
    for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(sx * r * 0.55, -r * (0.68 - k * 0.012)); ctx.lineTo(sx * r * 0.3, -r * (0.66 - k * 0.025)); ctx.stroke(); }
  }
  // the lens: a clear biconvex disc, amber at its core
  const lg = ctx.createRadialGradient(-r * 0.06, -r * 0.65, 2, 0, -r * 0.62, r * 0.32);
  lg.addColorStop(0, 'rgba(255,248,220,0.98)'); lg.addColorStop(0.7, 'rgba(246,226,170,0.95)'); lg.addColorStop(1, 'rgba(226,196,130,0.95)');
  ctx.fillStyle = lg; ctx.beginPath(); ctx.ellipse(0, -r * 0.62, r * 0.3, r * 0.15, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.beginPath(); ctx.ellipse(-r * 0.1, -r * 0.67, r * 0.07, r * 0.025, -0.2, 0, Math.PI * 2); ctx.fill();
  if (kick > 0) { ball(); ctx.fillStyle = `rgba(255,60,50,${kick * 0.4})`; ctx.fill(); }
  ball(); ctx.strokeStyle = INK; ctx.lineWidth = 3.2; ctx.stroke();
  ctx.restore();
}

// ── Knee ───────────────────────────────────────────────────────────────────
/** The knee from the front: the femur's two rounded condyles above, the tibia's flat plateau and the slim fibula
 *  below, the kneecap over the joint, and the pale synovial capsule wrapped round it all, holding the joint fluid. */
export function drawKnee(ctx: CanvasRenderingContext2D, c: Vec, rx: number, ry: number, swell: number, kick: number) {
  ctx.save(); ctx.translate(c.x, c.y); ctx.scale(swell, swell);
  const T = seeded(83);
  // the capsule: a soft, swollen bag round the joint line
  const capsule = () => { ctx.beginPath(); ctx.ellipse(0, ry * 0.02, rx * 1.0, ry * 0.42, 0, 0, Math.PI * 2); };
  const cg = ctx.createRadialGradient(-rx * 0.2, -ry * 0.1, 10, 0, 0, rx * 1.1);
  cg.addColorStop(0, 'rgba(236,214,196,0.95)'); cg.addColorStop(1, 'rgba(198,160,150,0.95)');
  capsule(); ctx.fillStyle = cg; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.stroke();
  const bone = (path: () => void, a: string, b: string) => {
    const g = ctx.createLinearGradient(-rx, -ry, rx, ry); g.addColorStop(0, a); g.addColorStop(1, b);
    path(); ctx.fillStyle = g; ctx.fill();
    ctx.save(); path(); ctx.clip();
    // spongy bone: a fine stipple
    ctx.fillStyle = 'rgba(150,120,80,0.22)';
    for (let i = 0; i < 160; i++) { ctx.beginPath(); ctx.arc((T() - 0.5) * rx * 2, (T() - 0.5) * ry * 2, 0.8 + T() * 1.4, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
    path(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
  };
  // the femur: a shaft from above, flaring into two condyles
  const femur = () => {
    ctx.beginPath();
    ctx.moveTo(-rx * 0.36, -ry * 1.02); ctx.lineTo(rx * 0.36, -ry * 1.02);
    ctx.bezierCurveTo(rx * 0.4, -ry * 0.6, rx * 0.82, -ry * 0.42, rx * 0.84, -ry * 0.18);
    ctx.bezierCurveTo(rx * 0.86, -ry * 0.02, rx * 0.6, ry * 0.02, rx * 0.4, -ry * 0.04);
    ctx.quadraticCurveTo(rx * 0.12, -ry * 0.12, 0, -ry * 0.06); // the notch between the condyles
    ctx.quadraticCurveTo(-rx * 0.12, -ry * 0.12, -rx * 0.4, -ry * 0.04);
    ctx.bezierCurveTo(-rx * 0.6, ry * 0.02, -rx * 0.86, -ry * 0.02, -rx * 0.84, -ry * 0.18);
    ctx.bezierCurveTo(-rx * 0.82, -ry * 0.42, -rx * 0.4, -ry * 0.6, -rx * 0.36, -ry * 1.02);
    ctx.closePath();
  };
  // the tibia: a broad plateau narrowing into its shaft
  const tibia = () => {
    ctx.beginPath();
    ctx.moveTo(-rx * 0.78, ry * 0.1); ctx.quadraticCurveTo(0, ry * 0.05, rx * 0.74, ry * 0.1);
    ctx.bezierCurveTo(rx * 0.8, ry * 0.26, rx * 0.4, ry * 0.4, rx * 0.3, ry * 0.6);
    ctx.lineTo(rx * 0.26, ry * 1.02); ctx.lineTo(-rx * 0.3, ry * 1.02); ctx.lineTo(-rx * 0.34, ry * 0.6);
    ctx.bezierCurveTo(-rx * 0.44, ry * 0.4, -rx * 0.84, ry * 0.26, -rx * 0.78, ry * 0.1);
    ctx.closePath();
  };
  const fibula = () => {
    ctx.beginPath();
    ctx.ellipse(rx * 0.68, ry * 0.32, rx * 0.12, ry * 0.08, 0, 0, Math.PI * 2);
    ctx.moveTo(rx * 0.6, ry * 0.36); ctx.lineTo(rx * 0.56, ry * 1.02); ctx.lineTo(rx * 0.68, ry * 1.02); ctx.lineTo(rx * 0.76, ry * 0.36);
  };
  bone(fibula, '#efe2c4', '#c8b08a');
  bone(tibia, '#f3e8cc', '#cdb58e');
  bone(femur, '#f5ebd0', '#cfb890');
  // the joint fluid between the bones: a pale blue line of synovial fluid, cartilage caps either side
  ctx.strokeStyle = 'rgba(120,170,210,0.75)'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-rx * 0.72, ry * 0.05); ctx.quadraticCurveTo(0, ry * 0.0, rx * 0.7, ry * 0.05); ctx.stroke();
  ctx.strokeStyle = 'rgba(240,246,250,0.9)'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(-rx * 0.7, ry * 0.0); ctx.quadraticCurveTo(-rx * 0.4, ry * 0.05, -rx * 0.12, -ry * 0.02); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(rx * 0.12, -ry * 0.02); ctx.quadraticCurveTo(rx * 0.4, ry * 0.05, rx * 0.7, ry * 0.0); ctx.stroke();
  // the menisci: two pale crescents on the plateau
  ctx.fillStyle = 'rgba(250,246,236,0.9)'; ctx.strokeStyle = INK; ctx.lineWidth = 1.4;
  for (const sx of [-1, 1]) { ctx.beginPath(); ctx.ellipse(sx * rx * 0.42, ry * 0.11, rx * 0.3, ry * 0.035, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
  // the kneecap, over the front of the joint
  const pg = ctx.createRadialGradient(-rx * 0.08, -ry * 0.2, 4, 0, -ry * 0.14, rx * 0.34);
  pg.addColorStop(0, '#fbf3dc'); pg.addColorStop(1, '#cdb48a');
  ctx.beginPath(); ctx.ellipse(0, -ry * 0.16, rx * 0.3, ry * 0.17, 0, 0, Math.PI * 2); ctx.fillStyle = pg; ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.stroke();
  // the ligaments: the patellar tendon down to the tibia, and the collateral ligaments either side
  ctx.strokeStyle = 'rgba(236,228,210,0.95)'; ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(0, ry * 0.0); ctx.lineTo(0, ry * 0.34); ctx.stroke();
  ctx.strokeStyle = INK; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-5, ry * 0.0); ctx.lineTo(-5, ry * 0.34); ctx.moveTo(5, ry * 0.0); ctx.lineTo(5, ry * 0.34); ctx.stroke();
  for (const sx of [-1, 1]) {
    ctx.strokeStyle = 'rgba(232,222,200,0.95)'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(sx * rx * 0.82, -ry * 0.2); ctx.lineTo(sx * rx * 0.8, ry * 0.28); ctx.stroke();
  }
  if (kick > 0) { capsule(); ctx.fillStyle = `rgba(255,60,50,${kick * 0.35})`; ctx.fill(); }
  ctx.restore();
}
