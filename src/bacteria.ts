// The six named bacteria, drawn small enough to travel the vessels (about 36 × 22 at scale 1).
// Each reads by shape first (clusters, chains, bean pairs, rods), colour second; up close they show
// a cell-wall rim, the nucleoid and ribosomes inside, capsules, pili and beating flagella.
import { painted, drawPicture, drawPictureBent } from './pictures';
import type { BacteriumType } from './config';
import { inked, struck } from './ink';

const INK = '#2a1e18';

interface Look { base: string; dark: string; light: string; inner: string }
/** How much of a pathogen's colour survives the inking (a node keeps 0.6): the invaders are the strong, dark shapes on
 *  the pale blood, and gold and ivory are left to the player's side (tests/friendFoe.test.ts). */
export const FOE_WASH = 0.78;
export const BACTERIA_LOOK: Record<BacteriumType, Look> = {
  // (golden until 2026-12-24, when it was too like the IgM node: the burnt orange its colonies turn with age)
  saureus: { base: '#d9641a', dark: '#7a2e08', light: '#ffc48a', inner: '#9a4410' },
  spneumo: { base: '#9a6ad8', dark: '#4e2a8a', light: '#e0ccf6', inner: '#5e3a9a' },
  listeria: { base: '#3aa89a', dark: '#16584e', light: '#b0ece2', inner: '#1e6a60' },
  nmening: { base: '#e06a78', dark: '#8a2432', light: '#fbd0d6', inner: '#9a3040' },
  ecoli: { base: '#78b850', dark: '#3a6a22', light: '#d0eeb0', inner: '#4a7a2a' },
  kpneumo: { base: '#7a90b0', dark: '#34465e', light: '#d4dcec', inner: '#46587a' },
  mtb: { base: '#d0607a', dark: '#7a2038', light: '#f6c8d4', inner: '#9a3050' },
  hpylori: { base: '#7d8a2c', dark: '#3c440e', light: '#d2d89a', inner: '#566018' },
  salmonella: { base: '#9a5a3c', dark: '#4e2a18', light: '#e8c6b2', inner: '#6e3c26' },
  spyogenes: { base: '#d85a5a', dark: '#7a1e1e', light: '#f8c8c0', inner: '#9a2a2a' },
  // (teal until 2026-12-23, when it was too like E. coli's green: now the blue of its own pigment, pyocyanin)
  paeruginosa: { base: '#3d7fd0', dark: '#1b3f7a', light: '#c6dcf6', inner: '#28579e' },
  chlamydia: { base: '#b07ac8', dark: '#5a2a78', light: '#ecd4f6', inner: '#7a4a9a' },
};

/** A fixed scatter of points (golden-angle spiral) so the inner speckle never shimmers between frames. */
function speckle(n: number, rx: number, ry: number): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i < n; i++) { const a = i * 2.39996, r = Math.sqrt((i + 0.5) / n); out.push([Math.cos(a) * r * rx, Math.sin(a) * r * ry]); }
  return out;
}

function bodyFill(ctx: CanvasRenderingContext2D, look: Look, r: number) {
  const g = ctx.createRadialGradient(-r * 0.35, -r * 0.45, 1, 0, 0, r * 1.25);
  g.addColorStop(0, look.light); g.addColorStop(0.5, look.base); g.addColorStop(1, look.dark);
  return g;
}

/** Ribosome speckle and a nucleoid smudge inside the current path's clip. */
function innards(ctx: CanvasRenderingContext2D, look: Look, rx: number, ry: number, dots: number) {
  ctx.fillStyle = look.inner; ctx.globalAlpha = 0.28;
  ctx.beginPath(); ctx.ellipse(rx * 0.05, ry * 0.05, rx * 0.45, ry * 0.32, 0.3, 0, Math.PI * 2); ctx.fill(); // nucleoid
  ctx.globalAlpha = 0.5;
  for (const [x, y] of speckle(dots, rx * 0.8, ry * 0.7)) { ctx.beginPath(); ctx.arc(x, y, 0.9, 0, Math.PI * 2); ctx.fill(); } // ribosomes
  ctx.globalAlpha = 1;
}

/** One coccus: body, inner rim (the thick Gram-positive wall shows as a pale band), speckle, outline. */
function coccus(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, look: Look, thickWall: boolean) {
  ctx.save(); ctx.translate(x, y);
  const shape = () => { ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); };
  shape(); ctx.fillStyle = bodyFill(ctx, look, Math.max(rx, ry)); ctx.fill();
  ctx.save(); shape(); ctx.clip(); innards(ctx, look, rx, ry, 5); ctx.restore();
  ctx.strokeStyle = thickWall ? 'rgba(255,250,230,0.55)' : 'rgba(255,240,240,0.35)'; ctx.lineWidth = thickWall ? 1.6 : 0.9;
  ctx.beginPath(); ctx.ellipse(0, 0, rx - 1.2, ry - 1.2, 0, 0, Math.PI * 2); ctx.stroke();
  shape(); ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.restore();
}

/** A rod: body with rounded poles, a wall rim, innards. */
function rod(ctx: CanvasRenderingContext2D, len: number, thick: number, look: Look, thickWall: boolean) {
  const shape = () => { ctx.beginPath(); ctx.roundRect(-len / 2, -thick / 2, len, thick, thick / 2); };
  shape(); ctx.fillStyle = bodyFill(ctx, look, thick); ctx.fill();
  ctx.save(); shape(); ctx.clip(); innards(ctx, look, len / 2, thick / 2, 10);
  // a septum: a rod about to divide
  ctx.strokeStyle = look.dark; ctx.globalAlpha = 0.35; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(len * 0.12, -thick / 2); ctx.lineTo(len * 0.12, thick / 2); ctx.stroke(); ctx.globalAlpha = 1;
  ctx.restore();
  ctx.strokeStyle = thickWall ? 'rgba(255,250,230,0.55)' : 'rgba(255,255,255,0.35)'; ctx.lineWidth = thickWall ? 1.6 : 0.9;
  ctx.beginPath(); ctx.roundRect(-len / 2 + 1.4, -thick / 2 + 1.4, len - 2.8, thick - 2.8, thick / 2 - 1.4); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.ellipse(-len * 0.12, -thick * 0.22, len * 0.28, thick * 0.12, 0, 0, Math.PI * 2); ctx.fill(); // sheen
  shape(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
}

/** Flagella that beat: a sine wave travelling down each one. `around` = all over (peritrichous), else one tail. */
/** The two rods most easily mistaken for each other, kept apart by shape as well as colour: E. coli plump with
 *  flagella all round, Pseudomonas slim and long with a single whip at one end. */
export const ROD_SHAPE = {
  ecoli: { len: 32, thick: 14, flagella: 'around' },
  paeruginosa: { len: 36, thick: 9.5, flagella: 'whip' },
} as const;

/** Pseudomonas's one polar flagellum: a single long whip trailing from its rear end, beating. */
function whip(ctx: CanvasRenderingContext2D, t: number, len: number) {
  ctx.strokeStyle = INK; ctx.globalAlpha = 0.85; ctx.lineWidth = 1.3; ctx.lineCap = 'round';
  const x0 = -len / 2, L = 21;
  ctx.beginPath(); ctx.moveTo(x0, 0);
  for (let i = 1; i <= 12; i++) { const u = i / 12; ctx.lineTo(x0 - L * u, Math.sin(u * 9 - t * 14) * 3.4 * u); }
  ctx.stroke(); ctx.globalAlpha = 1;
}

function flagella(ctx: CanvasRenderingContext2D, _look: Look, around: boolean, t: number, len: number, thick: number) {
  ctx.strokeStyle = INK; ctx.globalAlpha = 0.8; ctx.lineWidth = 1; ctx.lineCap = 'round';
  const roots: [number, number, number][] = around
    ? [[-len * 0.35, -thick / 2, -Math.PI / 2], [len * 0.05, -thick / 2, -Math.PI / 2], [len * 0.35, -thick / 2, -Math.PI / 2],
       [-len * 0.3, thick / 2, Math.PI / 2], [len * 0.1, thick / 2, Math.PI / 2], [len * 0.38, thick / 2, Math.PI / 2], [-len / 2, 0, Math.PI]]
    : [[-len / 2, 0, Math.PI], [-len / 2 + 2, -2, Math.PI + 0.3]];
  for (const [x0, y0, dir] of roots) {
    const L = around ? 9 : 13, dx = Math.cos(dir), dy = Math.sin(dir), nx = -dy, ny = dx;
    ctx.beginPath(); ctx.moveTo(x0, y0);
    for (let i = 1; i <= 8; i++) { const u = i / 8, w = Math.sin(u * 7 - t * 14 + x0) * 2.2 * u; ctx.lineTo(x0 + dx * L * u + nx * w, y0 + dy * L * u + ny * w); }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

/** Short straight pili bristling from a Gram-negative's surface. */
function pili(ctx: CanvasRenderingContext2D, rx: number, ry: number, n: number) {
  ctx.strokeStyle = 'rgba(42,30,24,0.55)'; ctx.lineWidth = 0.7;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + 0.2, x = Math.cos(a) * rx, y = Math.sin(a) * ry;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x * 1.22, y * 1.22); ctx.stroke();
  }
}

/** A polysaccharide capsule: a translucent halo with a soft dotted edge. */
function capsule(ctx: CanvasRenderingContext2D, rx: number, ry: number, tint: string) {
  ctx.fillStyle = tint; ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(60,70,90,0.45)'; ctx.lineWidth = 1.1; ctx.setLineDash([2, 3]); ctx.stroke(); ctx.setLineDash([]);
}

/** The bacterium itself, without its flagella: drawn at the origin, unscaled, unrotated. */
function drawBody(ctx: CanvasRenderingContext2D, type: BacteriumType) {
  const look = BACTERIA_LOOK[type];
  ctx.save();
  if (type === 'saureus') {
    // a bunch of grapes: nine cocci of uneven size heaped on one another, thick Gram-positive walls
    for (const [cx, cy, r] of [[-12, 3.5, 5], [-8.5, -5.5, 5.4], [0.5, -9, 5], [9.5, -5, 5.6], [13, 4, 4.8], [-4.5, 7.5, 5.4], [5.5, 8, 5.2], [-2.5, -1, 6], [5, 0.5, 5.8]]) coccus(ctx, cx, cy, r, r, look, true);
  } else if (type === 'spneumo') {
    // lancet-shaped diplococci in a short chain, inside a thin capsule
    capsule(ctx, 21, 9.5, 'rgba(225,215,245,0.6)');
    for (const cx of [-12.5, -4.2, 4.2, 12.5]) coccus(ctx, cx, 0, 4.4, 5.6, look, true);
  } else if (type === 'nmening') {
    // a kidney-bean pair, flat sides pressed together, in a capsule bristling with pili
    capsule(ctx, 17, 13, 'rgba(250,225,228,0.55)');
    pili(ctx, 15, 11, 14);
    for (const side of [-1, 1]) {
      ctx.save(); ctx.beginPath(); ctx.rect(side < 0 ? -20 : 0.8, -14, 19.2, 28); ctx.clip();
      coccus(ctx, side * 4.4, 0, 8, 8.8, look, false);
      ctx.restore();
    }
    ctx.strokeStyle = INK; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(0, -7.5); ctx.lineTo(0, 7.5); ctx.stroke();
  } else if (type === 'listeria') {
    // a short Gram-positive rod (its tumbling tail is drawn live)
    rod(ctx, 24, 11, look, true);
  } else if (type === 'ecoli') {
    // a Gram-negative rod with fine pili (its flagella all round are drawn live)
    pili(ctx, 17, 8, 12);
    rod(ctx, ROD_SHAPE.ecoli.len, ROD_SHAPE.ecoli.thick, look, false);
  } else if (type === 'paeruginosa') {
    // Pseudomonas: a slim blue rod in a haze of the blue-green pigment it leaks (its single whip is drawn live)
    ctx.fillStyle = 'rgba(96,196,190,0.34)'; ctx.beginPath(); ctx.ellipse(1, 0, 22, 11.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(70,170,180,0.5)';
    for (const [x, y, r] of [[-15, -8, 1.6], [-4, 9, 1.3], [9, -9, 1.4], [17, 6, 1.7], [20, -4, 1.1]]) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }
    rod(ctx, ROD_SHAPE.paeruginosa.len, ROD_SHAPE.paeruginosa.thick, look, false);
  } else if (type === 'chlamydia') {
    // Chlamydia: a pale inclusion (a bubble inside a host cell) crowded with tiny round elementary bodies
    ctx.fillStyle = 'rgba(236,212,246,0.85)'; ctx.beginPath(); ctx.ellipse(0, 0, 15, 12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 1.4; ctx.setLineDash([2, 2]); ctx.stroke(); ctx.setLineDash([]);
    for (let i = 0; i < 14; i++) { const a = i * 2.39996, r = Math.sqrt((i + 0.5) / 14) * 10; coccus(ctx, Math.cos(a) * r, Math.sin(a) * r * 0.8, 2.3, 2.3, look, false); }
  } else if (type === 'spyogenes') {
    // S. pyogenes: a long, gently curving chain of small cocci
    for (let i = 0; i < 6; i++) { const x = -19 + i * 7.6, y = Math.sin(i * 0.9) * 3; coccus(ctx, x, y, 4, 4.3, look, true); }
  } else if (type === 'hpylori') {
    // H. pylori: a curved, slightly spiral rod (its tuft of flagella is drawn live)
    const curve = () => { ctx.beginPath(); ctx.moveTo(-13, 3); ctx.bezierCurveTo(-6, -8, 4, 8, 13, -3); };
    ctx.lineCap = 'round';
    curve(); ctx.strokeStyle = INK; ctx.lineWidth = 11; ctx.stroke();
    curve(); ctx.strokeStyle = look.base; ctx.lineWidth = 8; ctx.stroke();
    curve(); ctx.strokeStyle = look.light; ctx.lineWidth = 2.5; ctx.globalAlpha = 0.7; ctx.stroke(); ctx.globalAlpha = 1;
    ctx.fillStyle = look.inner; for (const [x, y] of [[-8, 0], [-2, 0.5], [4, 0.5], [9, -1.5]]) { ctx.beginPath(); ctx.arc(x, y, 1, 0, Math.PI * 2); ctx.fill(); }
  } else if (type === 'salmonella') {
    // Salmonella: a plump Gram-negative rod (its flagella all round are drawn live)
    pili(ctx, 15, 7, 10);
    rod(ctx, 28, 13, look, false);
  } else if (type === 'mtb') {
    // M. tuberculosis: slender, slightly bent, beaded rods lying side by side in a cord, inside a waxy coat
    ctx.strokeStyle = 'rgba(120,40,70,0.45)'; ctx.lineWidth = 1; ctx.setLineDash([1.5, 2.5]);
    ctx.beginPath(); ctx.ellipse(0, 0, 22, 11, 0, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    for (const [dy, rot, len] of [[-4.5, -0.08, 30], [4.5, 0.05, 34]] as const) {
      ctx.save(); ctx.translate(0, dy); ctx.rotate(rot);
      rod(ctx, len, 8, look, true);
      ctx.fillStyle = look.dark; for (let k = -len / 2 + 4; k < len / 2 - 2; k += 4.2) { ctx.beginPath(); ctx.arc(k, 0, 1.1, 0, Math.PI * 2); ctx.fill(); } // beads
      ctx.restore();
    }
  } else {
    // Klebsiella: a fat rod inside a thick mucoid capsule
    capsule(ctx, 22, 13.5, 'rgba(214,224,240,0.8)');
    ctx.strokeStyle = 'rgba(120,140,170,0.35)'; ctx.lineWidth = 1;
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.ellipse(0, 0, 18 + i * 1.3, 10.5 + i * 1, 0, 0, Math.PI * 2); ctx.stroke(); } // mucus layers
    rod(ctx, 30, 15, look, false);
  }
  ctx.restore();
}

/** A still body, inked once and reused every frame, at twice the sharpness it is shown at (its lines are fine); `hit`:
 *  the same, gone pale from a blow. */
const HALF_W = 26, HALF_H = 18, OVERSAMPLE = 2, MAX_PX = 6;
const sprite = (type: BacteriumType, px: number, hit: boolean) =>
  inked(`${type}${hit ? 'hit' : ''}`, Math.min(MAX_PX, px * OVERSAMPLE), HALF_W * 2, HALF_H * 2, (x) => drawBody(x, type), { gap: 1.9, lw: 0.32, wash: FOE_WASH }, hit ? struck : undefined);

/** How far a chain's beads swing across it when it travels in step (map units at scale 1), and how many slices the
 *  sprite is cut into to bend it (fine enough that no bead shows a seam). */
const CHAIN_SWAY = 2.6, CHAIN_SLICES = 26;
/** The kinds that come as a chain of beads: these can be drawn bending in a wave that runs from head to tail. */
export const CHAINS: Partial<Record<BacteriumType, true>> = { spyogenes: true, spneumo: true };
/** The kinds painted with a tail behind them, and how much of the picture is tail. */
const TAILS: Partial<Record<BacteriumType, number>> = { hpylori: 0.36, paeruginosa: 0.42 };

/** `wave`: for a chain (the streptococci), the phase of a sway that runs down it, so its beads step from side to
 *  side one after another like a conga line; left out, the chain is drawn stiff as before. */
export function drawBacterium(ctx: CanvasRenderingContext2D, type: BacteriumType, x: number, y: number, angle: number, hit: number, scale = 1, t = 0, wave?: number) {
  const look = BACTERIA_LOOK[type];
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale); ctx.rotate(angle);
  if (painted(type)) {
    // painted, flagella and all: a chain bends as it goes, and a long tail lashes behind a body that holds its line
    const tail = TAILS[type];
    if (wave != null && CHAINS[type]) drawPictureBent(ctx, type, hit > 0, CHAIN_SLICES, (u) => Math.sin(wave - (1 - u) * 3.4) * CHAIN_SWAY);
    else if (tail && t) drawPictureBent(ctx, type, hit > 0, CHAIN_SLICES, (u) => (u < tail ? Math.sin(t * 9 - (tail - u) * 9) * 2.4 * ((tail - u) / tail) : 0));
    else drawPicture(ctx, type, hit > 0);
    ctx.restore(); return;
  }
  // flagella beat, so they are drawn live, under the body
  if (type === 'listeria') flagella(ctx, look, false, t, 24, 11);
  else if (type === 'ecoli') flagella(ctx, look, true, t, ROD_SHAPE.ecoli.len, ROD_SHAPE.ecoli.thick);
  else if (type === 'salmonella') flagella(ctx, look, true, t, 28, 13);
  else if (type === 'hpylori') flagella(ctx, look, false, t, 28, 8);
  else if (type === 'paeruginosa') whip(ctx, t, ROD_SHAPE.paeruginosa.len);
  if (typeof document === 'undefined') drawBody(ctx, type);
  else {
    const m = ctx.getTransform(), img = sprite(type, Math.hypot(m.a, m.b), hit > 0);
    if (wave == null || !CHAINS[type]) ctx.drawImage(img, -HALF_W, -HALF_H, HALF_W * 2, HALF_H * 2);
    else {
      // the cached picture, cut into thin slices along the chain, each moved across by the wave (head first)
      const sw = img.width / CHAIN_SLICES, dw = (HALF_W * 2) / CHAIN_SLICES;
      for (let i = 0; i < CHAIN_SLICES; i++) {
        const u = (i + 0.5) / CHAIN_SLICES, dy = Math.sin(wave - (1 - u) * 3.4) * CHAIN_SWAY;
        ctx.drawImage(img, i * sw, 0, sw, img.height, -HALF_W + i * dw, -HALF_H + dy, dw + 0.35, HALF_H * 2);
      }
    }
  }
  ctx.restore();
}
