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

/** The spleen: a tilted, crimson-plum wedge, its upper border cut by deep notches, its cut face speckled with the
 *  pale nodules of white pulp, a thin pale capsule round it, and the splenic vessels fanning in at its hilum. */
export function drawSpleen(ctx: CanvasRenderingContext2D, c: Vec, rx: number, ry: number, swell: number, kick: number) {
  ctx.save(); ctx.translate(c.x, c.y); ctx.scale(swell, swell); ctx.rotate(-0.32);
  const shape = () => {
    ctx.beginPath();
    ctx.moveTo(-rx * 0.15, -ry);
    // the convex diaphragmatic surface
    ctx.bezierCurveTo(rx * 0.7, -ry * 0.98, rx * 1.12, -ry * 0.4, rx * 0.95, ry * 0.25);
    ctx.bezierCurveTo(rx * 0.85, ry * 0.75, rx * 0.4, ry * 1.04, -rx * 0.12, ry * 0.96);
    // the flatter visceral face, with the hilum
    ctx.bezierCurveTo(-rx * 0.62, ry * 0.88, -rx * 0.72, ry * 0.5, -rx * 0.5, ry * 0.22);
    ctx.lineTo(-rx * 0.62, ry * 0.12); ctx.lineTo(-rx * 0.48, -ry * 0.02); // the hilum
    // the upper border, scalloped by three notches (rounded lobes between them, as on the real organ)
    ctx.quadraticCurveTo(-rx * 0.7, -ry * 0.08, -rx * 0.62, -ry * 0.2); ctx.quadraticCurveTo(-rx * 0.56, -ry * 0.26, -rx * 0.54, -ry * 0.27);
    ctx.quadraticCurveTo(-rx * 0.78, -ry * 0.34, -rx * 0.68, -ry * 0.48); ctx.quadraticCurveTo(-rx * 0.62, -ry * 0.53, -rx * 0.58, -ry * 0.54);
    ctx.quadraticCurveTo(-rx * 0.8, -ry * 0.6, -rx * 0.7, -ry * 0.72); ctx.quadraticCurveTo(-rx * 0.62, -ry * 0.77, -rx * 0.55, -ry * 0.76);
    ctx.bezierCurveTo(-rx * 0.55, -ry * 0.92, -rx * 0.4, -ry * 1.0, -rx * 0.15, -ry);
    ctx.closePath();
  };
  const g = ctx.createLinearGradient(-rx, -ry, rx, ry);
  g.addColorStop(0, '#d26a7e'); g.addColorStop(0.5, '#9a2a4a'); g.addColorStop(1, '#4e0e26');
  shape(); ctx.fillStyle = g; ctx.fill();
  if (kick > 0) { shape(); ctx.fillStyle = `rgba(255,60,50,${kick * 0.4})`; ctx.fill(); }
  ctx.save(); shape(); ctx.clip();
  const T = seeded(61);
  // red pulp: a dark, fine speckle all over
  ctx.fillStyle = 'rgba(70,10,30,0.4)';
  for (let i = 0; i < 260; i++) { ctx.beginPath(); ctx.arc((T() - 0.5) * rx * 2.2, (T() - 0.5) * ry * 2.1, 1 + T() * 1.6, 0, Math.PI * 2); ctx.fill(); }
  // white pulp: small pale nodules, soft-edged, each round a tiny central artery (the spleen's fine speckle)
  for (let i = 0; i < 40; i++) {
    const a = i * 2.39996, r = Math.sqrt((i + 0.5) / 40), x = Math.cos(a) * r * rx * 0.8 + rx * 0.08, y = Math.sin(a) * r * ry * 0.85;
    const rr = 3 + T() * 3, wg = ctx.createRadialGradient(x, y, 0, x, y, rr * 1.4);
    wg.addColorStop(0, 'rgba(246,214,214,0.75)'); wg.addColorStop(0.6, 'rgba(236,190,200,0.45)'); wg.addColorStop(1, 'rgba(236,190,200,0)');
    ctx.fillStyle = wg; ctx.beginPath(); ctx.arc(x, y, rr * 1.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(140,24,44,0.8)'; ctx.beginPath(); ctx.arc(x + rr * 0.2, y, 1.1, 0, Math.PI * 2); ctx.fill();
  }
  // trabeculae: fibrous strands running in from the capsule
  ctx.strokeStyle = 'rgba(250,220,220,0.45)'; ctx.lineWidth = 1.6;
  for (let i = 0; i < 18; i++) {
    const a = -1.6 + i * 0.19, x0 = rx * 0.15 + Math.cos(a) * rx * 0.95, y0 = Math.sin(a) * ry * 0.98;
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(x0 * 0.75 + (T() - 0.5) * 18, y0 * 0.75, x0 * (0.5 + T() * 0.15), y0 * (0.5 + T() * 0.15)); ctx.stroke();
  }
  // branches of the splenic artery fanning in from the hilum
  ctx.globalAlpha = 0.6;
  for (const a of [-0.7, -0.2, 0.3, 0.75]) vesselTree(ctx, -rx * 0.45, ry * 0.08, a, rx * 0.32, 4, 3, '#5e0e22', T);
  ctx.globalAlpha = 1;
  ctx.restore();
  // a thin pale capsule just inside the outline, and its glossy sheen where the light falls
  ctx.save(); shape(); ctx.clip(); shape(); ctx.strokeStyle = 'rgba(250,225,225,0.55)'; ctx.lineWidth = 6; ctx.stroke();
  ctx.fillStyle = 'rgba(255,240,245,0.28)'; ctx.beginPath(); ctx.ellipse(rx * 0.25, -ry * 0.55, rx * 0.3, ry * 0.12, -0.5, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  // splenic artery and vein at the hilum, and the short gastric vessels
  ctx.lineCap = 'round';
  for (const [col, dy] of [['#b8433a', -12], ['#4a6aa8', 14]] as const) {
    ctx.strokeStyle = INK; ctx.lineWidth = 11; ctx.beginPath(); ctx.moveTo(-rx * 0.5, ry * 0.06 + dy); ctx.quadraticCurveTo(-rx * 0.85, ry * 0.1 + dy * 2, -rx * 1.08, ry * 0.18 + dy * 3); ctx.stroke();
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
/** The stomach's outline, as a multiple of the organ's own oval (rx × ry) at angle `a` (0 to the right, down
 *  positive): always more than 1, so every vessel, which ends on that oval, ends inside the stomach. A full fundus
 *  bulges up on the left, the greater curvature sags below, and the lesser curvature dips in on the upper right. */
export function stomachEdge(a: number): number {
  const near = (c: number, w: number) => { let d = Math.abs(a - c) % (Math.PI * 2); if (d > Math.PI) d = Math.PI * 2 - d; return Math.exp(-(d * d) / w); };
  // the fundus bulging up on the left, the greater curvature sagging round the bottom left, the antrum swelling
  // towards the pylorus, and the lesser curvature drawn in at the upper right (never inside the organ's oval)
  return 1.14 + 0.2 * near(-2.35, 0.4) + 0.12 * near(2.35, 0.5) + 0.08 * near(0.95, 0.25) - 0.07 * near(-0.7, 0.18);
}

/** The stomach: a J-shaped bag of muscle from the oesophagus (above) to the pylorus and duodenum (below). Its outline is
 *  drawn round the organ's oval (`stomachEdge`), so all its vessels end inside it; the J is in its shading and its
 *  folds (rugae), which sweep from the cardia down the body and round to the pylorus. A pool of acid lies in the
 *  greater curve, the gastric arteries reach in along both curvatures, and the greater omentum's fat hangs below. */
export function drawStomach(ctx: CanvasRenderingContext2D, c: Vec, rx: number, ry: number, swell: number, kick: number) {
  ctx.save(); ctx.translate(c.x, c.y); ctx.scale(swell * rx / 200, swell * ry / 150);
  const R = seeded(91);
  const at = (a: number, k = 1) => [Math.cos(a) * 200 * stomachEdge(a) * k, Math.sin(a) * 150 * stomachEdge(a) * k] as const;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const [ox, oy] = at(-1.76, 0.92), [dx, dy] = at(1.48, 0.92);
  // the greater omentum: an apron of fat lobules hanging from the greater curvature, behind the stomach
  for (let i = 0; i < 26; i++) {
    const a = 1.75 + (i / 25) * 1.35, [x, y] = at(a, 1.02), lr = 10 + R() * 8;
    const fg = ctx.createRadialGradient(x - lr * 0.3, y - lr * 0.3, 1, x, y, lr);
    fg.addColorStop(0, '#fff2c4'); fg.addColorStop(1, '#e2bd6a');
    ctx.fillStyle = fg; ctx.beginPath(); ctx.ellipse(x + Math.cos(a) * 8, y + Math.sin(a) * 10, lr, lr * 0.85, a, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(150,110,50,0.6)'; ctx.lineWidth = 1.2; ctx.stroke();
  }
  // the oesophagus coming in from above, the duodenum leaving below, each a short stub in a gap between vessels
  for (const [pts, w] of [[[[ox, oy], [ox - 8, oy - 50], [ox - 22, oy - 95]], 34], [[[dx, dy], [dx + 8, dy + 45], [dx + 34, dy + 85]], 30]] as [number[][], number][]) {
    const path = () => { ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); };
    path(); ctx.strokeStyle = INK; ctx.lineWidth = w + 5; ctx.stroke();
    path(); ctx.strokeStyle = '#e0a090'; ctx.lineWidth = w; ctx.stroke();
    path(); ctx.strokeStyle = 'rgba(255,255,255,0.3)'; ctx.lineWidth = w * 0.25; ctx.save(); ctx.translate(-w * 0.2, 0); ctx.stroke(); ctx.restore();
    path(); ctx.strokeStyle = 'rgba(150,60,50,0.4)'; ctx.lineWidth = 2; ctx.setLineDash([4, 6]); ctx.stroke(); ctx.setLineDash([]);
  }
  // the outline, a smooth closed curve through the edge
  const N = 96, pts = Array.from({ length: N }, (_, i) => at((i / N) * Math.PI * 2));
  const shape = () => {
    ctx.beginPath();
    const mid = (i: number) => [(pts[i % N][0] + pts[(i + 1) % N][0]) / 2, (pts[i % N][1] + pts[(i + 1) % N][1]) / 2];
    const m0 = mid(0); ctx.moveTo(m0[0], m0[1]);
    for (let i = 1; i <= N; i++) { const m = mid(i); ctx.quadraticCurveTo(pts[i % N][0], pts[i % N][1], m[0], m[1]); }
    ctx.closePath();
  };
  // within the outline: the thin lesser omentum (pale, fatty, see-through) fills the hollow of the J ...
  const og = ctx.createRadialGradient(80, -20, 10, 60, 0, 220);
  og.addColorStop(0, '#fbf0d6'); og.addColorStop(1, '#eed7a8');
  shape(); ctx.fillStyle = og; ctx.fill();
  ctx.save(); shape(); ctx.clip();
  // its fat in soft lobules, with fine fibres between them
  for (let i = 0; i < 34; i++) {
    const x = 20 + R() * 230, y = -150 + R() * 300, lr = 7 + R() * 10, fg = ctx.createRadialGradient(x - lr * 0.3, y - lr * 0.3, 1, x, y, lr);
    fg.addColorStop(0, 'rgba(255,246,206,0.95)'); fg.addColorStop(1, 'rgba(226,186,106,0.9)');
    ctx.fillStyle = fg; ctx.beginPath(); ctx.ellipse(x, y, lr, lr * 0.8, R() * 3, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(160,120,60,0.45)'; ctx.lineWidth = 1; ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(200,160,80,0.35)'; ctx.lineWidth = 1.1;
  for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.moveTo(-20 + R() * 40, -170 + i * 40); ctx.bezierCurveTo(60, -150 + i * 40, 140, -140 + i * 42, 260, -120 + i * 38); ctx.stroke(); }
  // ... and the stomach itself fills the rest: everything to the left of the lesser curvature, a smooth curve from the
  // cardia bowing out to the right and back to the pylorus, so the stomach wraps round it in a J
  const lesser = (shift: number, sy = 1) => { ctx.moveTo(ox - shift * 0.45, oy + 4); ctx.bezierCurveTo(95 - shift, -60 * sy, 105 - shift, 115 * sy, dx - shift * 0.45, dy - 4); };
  const body = () => { ctx.beginPath(); lesser(0); ctx.lineTo(-420, 420); ctx.lineTo(-420, -420); ctx.closePath(); };
  const g = ctx.createRadialGradient(-150, -80, 10, -100, 30, 280);
  g.addColorStop(0, '#f6c8b0'); g.addColorStop(0.5, '#e0947e'); g.addColorStop(1, '#a4524a');
  body(); ctx.fillStyle = g; ctx.fill();
  if (kick > 0) { shape(); ctx.fillStyle = `rgba(255,60,50,${kick * 0.4})`; ctx.fill(); }
  ctx.save(); body(); ctx.clip();
  // a pool of acid in the low point of the greater curve, with bubbles
  ctx.fillStyle = 'rgba(200,210,90,0.42)'; ctx.beginPath(); ctx.ellipse(-120, 165, 175, 72, 0.12, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(120,130,40,0.6)'; ctx.lineWidth = 1.4;
  for (let i = 0; i < 22; i++) { ctx.beginPath(); ctx.arc(-250 + R() * 250, 130 + R() * 70, 2 + R() * 4, 0, Math.PI * 2); ctx.stroke(); }
  // rugae: the lining's long folds, following the lesser curvature round the J, each with a pale crest
  // (sampled along a shifted copy of the lesser curvature, wavering, and broken into uneven lengths)
  const foldAt = (sh: number, u: number, k: number) => {
    const x0 = ox - sh * 0.45, x1 = 95 - sh, x2 = 105 - sh, x3 = dx - sh * 0.45;
    const x = (1 - u) ** 3 * x0 + 3 * (1 - u) ** 2 * u * x1 + 3 * (1 - u) * u * u * x2 + u ** 3 * x3;
    const y = (1 - u) ** 3 * (oy + 4) + 3 * (1 - u) ** 2 * u * -60 + 3 * (1 - u) * u * u * 115 + u ** 3 * (dy - 4);
    return [x + Math.sin(u * 19 + k * 2.3) * 7 + Math.sin(u * 47 + k) * 2.5, y];
  };
  for (let k = 1; k <= 8; k++) {
    const sh = k * 38 + (R() - 0.5) * 14;
    for (let seg = 0; seg < 3; seg++) {
      const a0 = seg / 3 + R() * 0.06, a1 = (seg + 1) / 3 - R() * 0.09;
      const path = (d: number) => { ctx.beginPath(); for (let i = 0; i <= 20; i++) { const [x, y] = foldAt(sh, a0 + (a1 - a0) * (i / 20), k); i ? ctx.lineTo(x + d, y + d) : ctx.moveTo(x + d, y + d); } };
      path(0); ctx.strokeStyle = 'rgba(110,40,40,0.5)'; ctx.lineWidth = 2 + R() * 1.6; ctx.stroke();
      path(-1.6); ctx.strokeStyle = 'rgba(255,230,220,0.5)'; ctx.lineWidth = 1.1; ctx.stroke();
    }
  }
  // the muscle coat along the greater curvature, and a wet sheen on the fundus
  ctx.strokeStyle = 'rgba(140,60,50,0.3)'; ctx.lineWidth = 22; shape(); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.26)'; ctx.beginPath(); ctx.ellipse(-165, -110, 46, 17, -0.7, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // the lesser curvature in ink, the gastric arterial arcade running just beside it in the omentum, its branches
  // reaching into the stomach wall
  ctx.beginPath(); lesser(0); ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.stroke();
  ctx.save(); ctx.translate(14, 0); ctx.beginPath(); lesser(0); ctx.strokeStyle = '#9a2a2a'; ctx.lineWidth = 3.2; ctx.stroke(); ctx.restore();
  ctx.globalAlpha = 0.6;
  for (let i = 1; i < 8; i++) { const u = i / 8, x = (1 - u) ** 3 * ox + 3 * (1 - u) ** 2 * u * 95 + 3 * (1 - u) * u * u * 105 + u ** 3 * dx + 14, y = (1 - u) ** 3 * oy + 3 * (1 - u) ** 2 * u * -60 + 3 * (1 - u) * u * u * 115 + u ** 3 * dy; vesselTree(ctx, x, y, Math.PI + (R() - 0.5) * 0.6, 32, 2.2, 2, '#9a2a2a', R); }
  for (let i = 0; i < 6; i++) { const a = 1.9 + i * 0.32, [x, y] = at(a, 0.95); vesselTree(ctx, x, y, a + Math.PI + (R() - 0.5) * 0.3, 30, 2.4, 2, '#9a2a2a', R); }
  ctx.globalAlpha = 1;
  ctx.restore();
  // the pyloric sphincter, a ring of muscle where the duodenum leaves, and the cardia where the oesophagus joins
  ctx.strokeStyle = INK; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.ellipse(dx, dy, 17, 7, 0.1, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(ox, oy, 18, 7, -0.1, 0, Math.PI * 2); ctx.stroke();
  shape(); ctx.strokeStyle = INK; ctx.lineWidth = 3.2; ctx.stroke();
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
