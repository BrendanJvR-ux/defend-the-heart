// The player's immune cells, drawn as a histology plate would show them (each about 20 units across, at the origin):
// the white cell a ruffled, crawling phagocyte with a horseshoe nucleus; the neutrophil pale and finely granular with
// its nucleus in three or four lobes on thin threads; the lymphocyte a dense round nucleus in a thin blue rim; the
// basophil's nucleus all but hidden under coarse blue-black granules; the mast cell, larger and oval, packed with
// purple granules. The screen draws these through the ink pass (inkSprite), so they match the bacteria. `t` moves the
// membrane: callers draw a handful of frames and reuse them.
import { seeded } from './ink';

const INK = '#231a14';

/** A wobbly closed outline: radius r, with `bumps` soft ruffles that shift with t, and `feet` broad pseudopods. */
function membrane(ctx: CanvasRenderingContext2D, r: number, t: number, bumps: number, amp: number, feet: [number, number][] = []) {
  ctx.beginPath();
  for (let i = 0; i <= 60; i++) {
    const a = (i / 60) * Math.PI * 2;
    let rr = r + Math.sin(a * bumps + t * 4) * amp + Math.sin(a * (bumps + 3) - t * 3) * amp * 0.4;
    for (const [fa, fk] of feet) { const d = Math.atan2(Math.sin(a - fa), Math.cos(a - fa)); rr += fk * Math.exp(-(d * d) / 0.09); }
    const x = Math.cos(a) * rr, y = Math.sin(a) * rr;
    i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
  }
  ctx.closePath();
}
/** Soft shading over a cell: light from the upper left, a darker rim. */
function shade(ctx: CanvasRenderingContext2D, r: number, base: string, rim: string) {
  const g = ctx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r * 1.1);
  g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, base); g.addColorStop(1, rim);
  return g;
}
/** Fine granules scattered inside radius r (kept off a central disc `clear`). */
function granules(ctx: CanvasRenderingContext2D, R: () => number, n: number, r: number, size: [number, number], col: string, clear = 0) {
  ctx.fillStyle = col;
  for (let i = 0; i < n; i++) {
    const a = R() * Math.PI * 2, d = clear + Math.sqrt(R()) * (r - clear), s = size[0] + R() * (size[1] - size[0]);
    ctx.beginPath(); ctx.arc(Math.cos(a) * d, Math.sin(a) * d, s, 0, Math.PI * 2); ctx.fill();
  }
}

/** The white cell: a crawling phagocyte, its edge ruffled with two broad feet, a horseshoe nucleus, a few vacuoles. */
export function whiteCellArt(ctx: CanvasRenderingContext2D, hit: number, t: number) {
  const R = seeded(11);
  membrane(ctx, 15, t, 5, 0.9, [[-0.6 + Math.sin(t * 2) * 0.2, 2.6], [2.4, 1.8]]);
  ctx.fillStyle = hit > 0 ? shade(ctx, 16, '#ffc8c8', '#e89a9a') : shade(ctx, 16, '#cfe3f1', '#94bcd8'); ctx.fill();
  ctx.save(); ctx.clip();
  granules(ctx, R, 26, 14, [0.4, 0.8], 'rgba(60,90,130,0.45)');
  // vacuoles: small clear bubbles with an ink rim
  for (const [vx, vy, vr] of [[6, 6, 2.2], [-8, 5, 1.6], [8, -3, 1.3]] as const) { ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.beginPath(); ctx.arc(vx, vy, vr, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = 'rgba(40,60,90,0.6)'; ctx.lineWidth = 0.6; ctx.stroke(); }
  ctx.restore();
  // the horseshoe (kidney-shaped) nucleus, with clumps of chromatin
  ctx.save(); ctx.rotate(-0.4);
  // a kidney: a plump oval with a shallow notch on one side
  ctx.beginPath(); ctx.moveTo(4.6, -4.2);
  ctx.bezierCurveTo(2, -9.5, -9, -9, -8.4, -1); ctx.bezierCurveTo(-8, 6.5, 2, 8.4, 4.8, 3.6);
  ctx.bezierCurveTo(2.6, 1.8, 2.4, -2, 4.6, -4.2); ctx.closePath();
  const ng = ctx.createRadialGradient(-4, -4, 1, -1, -1, 9); ng.addColorStop(0, '#8e6ab8'); ng.addColorStop(1, '#4a2a78');
  ctx.fillStyle = ng; ctx.fill(); ctx.strokeStyle = '#2a1648'; ctx.lineWidth = 0.9; ctx.stroke();
  granules(ctx, seeded(5), 9, 6, [0.5, 1], 'rgba(30,10,60,0.55)', 2);
  ctx.restore();
  membrane(ctx, 15, t, 5, 0.9, [[-0.6 + Math.sin(t * 2) * 0.2, 2.6], [2.4, 1.8]]);
  ctx.strokeStyle = INK; ctx.lineWidth = 2.2; ctx.stroke();
}

/** The neutrophil: pale lilac, finely granular, its nucleus in four lobes joined by threads. */
export function neutrophilArt(ctx: CanvasRenderingContext2D, t: number) {
  const R = seeded(23);
  membrane(ctx, 17, t, 7, 0.6);
  ctx.fillStyle = shade(ctx, 17, '#f4e6ef', '#d6bccc'); ctx.fill();
  ctx.save(); ctx.clip(); granules(ctx, R, 70, 16, [0.35, 0.7], 'rgba(150,90,130,0.45)'); ctx.restore();
  const lobes: [number, number, number][] = [[-8, 3, 4.4], [-3, -5, 4.6], [4, -2, 4.4], [8, 5, 3.8]];
  ctx.strokeStyle = '#4a2468'; ctx.lineWidth = 1.4; ctx.lineCap = 'round';
  ctx.beginPath(); lobes.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); // the threads
  for (const [x, y, r] of lobes) {
    const g = ctx.createRadialGradient(x - r * 0.4, y - r * 0.4, 0.5, x, y, r);
    g.addColorStop(0, '#a07ac0'); g.addColorStop(1, '#55307a');
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.82, x * 0.05, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#2e1648'; ctx.lineWidth = 0.8; ctx.stroke();
  }
  membrane(ctx, 17, t, 7, 0.6); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
}

/** The lymphocyte: a dense round nucleus with clumped chromatin, a thin sky-blue rim, a few short microvilli. */
export function lymphocyteArt(ctx: CanvasRenderingContext2D, t: number) {
  // its surface lightly knobbled with short microvilli (fine bumps, not spikes, so it never reads as a virus)
  membrane(ctx, 15, t, 14, 0.55);
  ctx.fillStyle = shade(ctx, 15, '#cfe6f6', '#7fb2d8'); ctx.fill();
  const g = ctx.createRadialGradient(-4, -4, 1, -1, 0.5, 12.5); g.addColorStop(0, '#5a6ab8'); g.addColorStop(1, '#1c2462');
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(-1, 0.5, 11.6, 11, 0.3, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#121a48'; ctx.lineWidth = 0.9; ctx.stroke();
  granules(ctx, seeded(41), 14, 10, [0.8, 1.6], 'rgba(10,14,50,0.6)', 1); // chromatin clumps
  ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.ellipse(-5, -5, 3, 1.8, -0.6, 0, Math.PI * 2); ctx.fill();
  membrane(ctx, 15, t, 14, 0.55); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
}

/** The basophil: a lilac cell whose bilobed nucleus hides under coarse, dark blue-black granules. */
export function basophilArt(ctx: CanvasRenderingContext2D, t: number) {
  const R = seeded(57);
  membrane(ctx, 16, t, 6, 0.5);
  ctx.fillStyle = shade(ctx, 16, '#e8e0f4', '#b8a8d8'); ctx.fill();
  ctx.save(); ctx.clip();
  ctx.fillStyle = 'rgba(150,110,180,0.7)'; ctx.beginPath(); ctx.ellipse(-3, 1, 6, 5, 0.4, 0, Math.PI * 2); ctx.ellipse(4, -1, 5.5, 4.6, -0.3, 0, Math.PI * 2); ctx.fill(); // the nucleus, faint beneath
  for (let i = 0; i < 26; i++) {
    const a = R() * Math.PI * 2, d = Math.sqrt(R()) * 13, s = 1.2 + R() * 1.6, x = Math.cos(a) * d, y = Math.sin(a) * d;
    const g = ctx.createRadialGradient(x - s * 0.3, y - s * 0.3, 0.2, x, y, s);
    g.addColorStop(0, '#5a5ab8'); g.addColorStop(1, '#12124a');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, s, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  membrane(ctx, 16, t, 6, 0.5); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
}

/** The mast cell: larger and oval, packed with purple granules round a small pale nucleus, a few spilling out. */
export function mastCellArt(ctx: CanvasRenderingContext2D, t: number) {
  const R = seeded(73);
  ctx.save(); ctx.scale(1.15, 0.92);
  membrane(ctx, 17, t, 5, 0.6);
  ctx.fillStyle = shade(ctx, 17, '#f4dcef', '#d8a8cc'); ctx.fill();
  ctx.save(); ctx.clip();
  ctx.fillStyle = 'rgba(240,220,236,0.9)'; ctx.beginPath(); ctx.ellipse(0, 0, 5, 4.4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(110,60,110,0.6)'; ctx.lineWidth = 0.7; ctx.stroke();
  for (let i = 0; i < 46; i++) {
    const a = R() * Math.PI * 2, d = 5 + Math.sqrt(R()) * 11, s = 0.9 + R() * 1.1, x = Math.cos(a) * d, y = Math.sin(a) * d;
    ctx.fillStyle = R() < 0.5 ? '#6a2a78' : '#8a3a8e'; ctx.beginPath(); ctx.arc(x, y, s, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  membrane(ctx, 17, t, 5, 0.6); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
  ctx.restore();
  // a few granules just released, outside the edge
  ctx.fillStyle = '#6a2a78';
  for (const [x, y, s] of [[20, -6, 1.1], [22, 2, 0.8], [-21, 5, 0.9]] as const) { ctx.beginPath(); ctx.arc(x, y, s, 0, Math.PI * 2); ctx.fill(); }
}
