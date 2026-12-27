// A hit where an antibody strikes home, and the bites taken out of a node by what passes it. Drawing only: both are
// read from what the game really did (the blow's weight, what threw it, who is in reach of a node), never written back.
import { CONFIG, type NodeType } from './config';
import { siteById } from './level';
import { broken, drainsNodes, hidden, nodeShielded, pathogenPos, scrapesNodes, type LymphNode, type State } from './sim';
import { NODE_COLORS } from './nodeArt';
import { IMPACT_LOOK, type Impact } from './combatFeel';

type Ctx = CanvasRenderingContext2D;
const INK = '#231a14', PAPER = '253,246,228', TAU = Math.PI * 2;
const clamp = (x: number) => Math.max(0, Math.min(1, x)), out = (x: number) => 1 - Math.pow(1 - clamp(x), 3);
/** The same numbers every frame for one hit. */
function seeded(n: number) { let a = (n * 2654435761) >>> 0 || 1; return () => { a ^= a << 13; a ^= a >>> 17; a ^= a << 5; a >>>= 0; return a / 4294967296; }; }

// ── A hit ──
/** How each antibody's hit flies: the points of its flash, the pieces it throws, how wide they fan, how far they go. */
const SPRAY: Record<NodeType, { points: number; pieces: number; fan: number; far: number; shape: 'wedge' | 'drop' | 'bolt' | 'bead' }> = {
  igm: { points: 5, pieces: 5, fan: 2.6, far: 1, shape: 'wedge' }, // a star's five arms
  igg: { points: 4, pieces: 3, fan: 0.8, far: 1.5, shape: 'wedge' }, // narrow and long: it pierces
  iga: { points: 6, pieces: 5, fan: 3.4, far: 0.85, shape: 'drop' }, // a slap of mucus
  ige: { points: 8, pieces: 6, fan: 4.6, far: 1.2, shape: 'bolt' }, // jagged sparks all round
  cmp: { points: 6, pieces: 6, fan: 4, far: 0.95, shape: 'bead' }, // its protein beads
  ifn: { points: 6, pieces: 3, fan: 3, far: 0.9, shape: 'drop' },
  igd: { points: 6, pieces: 3, fan: 3, far: 0.9, shape: 'wedge' },
};
/** A hit at `k` (0 to 1 through it): how bright its flash is, how far its spray has flown, how much of it is left. */
export function hitLook(k: number, weight: Impact): { flash: number; reach: number; fade: number } {
  const z = IMPACT_LOOK[weight].scale;
  return { flash: clamp(1 - k / 0.4), reach: 30 * z * (0.25 + 0.75 * out(k * 1.3)), fade: 1 - Math.pow(clamp(k), 2) };
}
/** How many pieces it throws, at this share of particles (Settings). */
export const hitPieces = (by: NodeType, weight: Impact, particles: number) => Math.round((SPRAY[by].pieces + IMPACT_LOOK[weight].flecks) * particles);

/** One hit at (x, y), thrown along `a`: a bright flash at the wall it struck, a bow of shock driven on through, and a
 *  spray of its own colour back the way it came. With reduced motion: the flash and one still ring, fading. */
export function drawHit(ctx: Ctx, h: { x: number; y: number; a: number; k: number; by: NodeType; weight: Impact; size: number; still: boolean; particles: number }) {
  const { a, by, weight } = h, col = NODE_COLORS[by], S = SPRAY[by], look = IMPACT_LOOK[weight], L = hitLook(h.k, weight), z = look.scale, R = seeded(Math.round(h.x * 5 + h.y * 11));
  ctx.save(); ctx.translate(h.x, h.y); ctx.scale(h.size, h.size); ctx.rotate(a); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (h.still) {
    ctx.globalAlpha = 1 - h.k; ctx.strokeStyle = `rgba(${PAPER},0.9)`; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(0, 0, 17 * z, 0, TAU); ctx.stroke(); ctx.strokeStyle = col.dark; ctx.lineWidth = 2.6; ctx.stroke(); ctx.restore(); return;
  }
  // the shock: a bow opening ahead of the blow, thick then thin; all the way round for a heavy one
  const r = 12 * z + L.reach * 0.62, half = look.ring ? Math.PI : 0.95, w = (look.ring ? 5.4 : 4.4) * (1 - h.k);
  if (w > 0.3) {
    ctx.globalAlpha = L.fade; ctx.beginPath(); ctx.arc(0, 0, r, -half, half);
    ctx.strokeStyle = `rgba(${PAPER},0.85)`; ctx.lineWidth = w + 3; ctx.stroke(); ctx.strokeStyle = col.dark; ctx.lineWidth = w; ctx.stroke();
  }
  // the spray: from the wall that was struck, back and outward
  const n = hitPieces(by, weight, h.particles), px = -9 * z; ctx.globalAlpha = L.fade; ctx.strokeStyle = INK; ctx.lineWidth = 1.1;
  for (let i = 0; i < n; i++) {
    const b = Math.PI + (n > 1 ? (i / (n - 1) - 0.5) * S.fan : 0) + (R() - 0.5) * 0.35, d = L.reach * S.far * (0.75 + R() * 0.6), size = (2.6 + R() * 1.8) * Math.sqrt(z) * (1 - 0.55 * h.k), x = px + Math.cos(b) * d, y = Math.sin(b) * d;
    ctx.fillStyle = i % 3 === 1 ? col.light : col.base; ctx.save(); ctx.translate(x, y); ctx.rotate(b); ctx.beginPath();
    if (S.shape === 'wedge') { const tail = size * (2 + 3.4 * (1 - h.k)); ctx.moveTo(size * 1.3, 0); ctx.lineTo(-tail * 0.3, -size * 0.72); ctx.lineTo(-tail, 0); ctx.lineTo(-tail * 0.3, size * 0.72); ctx.closePath(); }
    else if (S.shape === 'bolt') { ctx.moveTo(size * 2, 0); ctx.lineTo(0, -size * 0.8); ctx.lineTo(size * 0.2, -0.1); ctx.lineTo(-size * 2.4, size * 0.5); ctx.lineTo(-size * 0.2, size * 0.9); ctx.closePath(); }
    else if (S.shape === 'drop') { ctx.moveTo(-size * 2.2, 0); ctx.quadraticCurveTo(0, -size * 1.1, size, -size * 0.3); ctx.quadraticCurveTo(size * 1.5, size * 0.5, size * 0.3, size * 0.8); ctx.closePath(); }
    else ctx.arc(0, 0, size, 0, TAU);
    ctx.fill(); ctx.stroke(); ctx.restore();
  }
  // the flash, over it all: a pointed star of paper light edged in its colour, gone almost at once
  if (L.flash > 0) {
    const f = (13 + 9 * out(h.k * 4)) * z, m = S.points * 2; ctx.globalAlpha = L.flash; ctx.beginPath();
    for (let i = 0; i < m; i++) { const b = (i / m) * TAU + 0.3, d = i % 2 ? f * 0.38 : f * (0.8 + R() * 0.45), x = px + Math.cos(b) * d, y = Math.sin(b) * d; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
    ctx.closePath(); ctx.fillStyle = '#fff8e2'; ctx.fill(); ctx.strokeStyle = col.dark; ctx.lineWidth = 1.7; ctx.stroke();
    ctx.fillStyle = col.light; ctx.beginPath(); ctx.arc(px, 0, f * 0.24, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

// ── A blow a defence turned ──
/** A turned blow at `k` (0 to 1 through it) that kept `kept` of itself: how clear its guard is, how wide (the more
 *  the defence took, the wider), and how far its two skids have slid out along it (0 to 1). */
export function glanceLook(k: number, kept: number): { alpha: number; span: number; skid: number } {
  return { alpha: 1 - Math.pow(clamp(k), 2), span: 0.5 + 0.6 * (1 - clamp(kept)), skid: out(k * 1.4) };
}
/** The guard a turned blow meets: at (x, y), thrown along `a`, on a body of radius `r`. A grey arc bowed toward where
 *  the blow came from (the grey of the game's other marks of resistance), doubled like a wall, and two short strokes
 *  skidding off along it. With reduced motion the arc alone, fading. */
export function drawGlance(ctx: Ctx, g: { x: number; y: number; a: number; k: number; kept: number; r: number; size: number; still: boolean }) {
  const L = glanceLook(g.k, g.kept), r = g.r;
  if (L.alpha <= 0.01) return;
  ctx.save(); ctx.translate(g.x, g.y); ctx.scale(g.size, g.size); ctx.rotate(g.a + Math.PI); ctx.lineCap = 'round'; ctx.globalAlpha = L.alpha;
  ctx.beginPath(); ctx.arc(0, 0, r, -L.span, L.span);
  ctx.strokeStyle = `rgba(${PAPER},0.92)`; ctx.lineWidth = 6.5; ctx.stroke(); ctx.strokeStyle = '#4e5560'; ctx.lineWidth = 2.8; ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, r - 4.2, -L.span * 0.7, L.span * 0.7); ctx.strokeStyle = 'rgba(78,85,96,0.65)'; ctx.lineWidth = 1.1; ctx.stroke();
  if (!g.still) {
    ctx.strokeStyle = INK; ctx.lineWidth = 1.6 * (1 - 0.6 * clamp(g.k));
    for (const side of [-1, 1]) { const b0 = side * L.span * (0.4 + 0.6 * L.skid), b1 = b0 + side * 0.26, rr = r + 5 + 5 * L.skid; ctx.beginPath(); ctx.arc(0, 0, rr, Math.min(b0, b1), Math.max(b0, b1)); ctx.stroke(); }
  }
  ctx.restore();
}

// ── A node being worn ──
export interface Bite { node: LymphNode; /** Which side of it. */ a: number; /** A virus draining it (quicker) rather than a scrape. */ fierce: boolean; /** Its clock's own start. */ seed: number }
/** The nodes something is wearing down as it passes, each with the side its nearest harm is on. (Toxin, seizing and
 *  trampling have drawings of their own.) */
export function bitesOn(s: State): Bite[] {
  if (s.phase !== 'combat' || !s.nodes.length) return [];
  const foes = s.pathogens.filter((p) => p.hp > 0 && p.s > 0 && !p.decoy && (drainsNodes(p.type) || scrapesNodes(p.type)) && !hidden(s, p)).map((p) => ({ q: pathogenPos(p), drains: drainsNodes(p.type) }));
  if (!foes.length) return [];
  const list: Bite[] = [];
  for (const node of s.nodes) {
    if (broken(node)) continue;
    const at = siteById(node.site); let best: { x: number; y: number } | null = null, bd = Infinity, fierce = false, safe: boolean | null = null;
    for (const f of foes) {
      const d = Math.hypot(f.q.x - at.x, f.q.y - at.y); if (d > (f.drains ? CONFIG.virusDrain.reach : CONFIG.nodeScrape.reach)) continue;
      if (f.drains) { safe ??= nodeShielded(s, node); if (safe) continue; fierce = true; }
      if (d < bd) { bd = d; best = f.q; }
    }
    if (best) list.push({ node, a: Math.atan2(best.y - at.y, best.x - at.x), fierce, seed: node.id * 0.37 });
  }
  return list;
}
/** A bite at a node's edge: two claw marks across it in burgundy and crumbs of its own colour knocked off, over and
 *  over while the harm lasts. `r`: how far out the node's edge is. Still (reduced motion): the marks alone. */
export function drawBite(ctx: Ctx, b: Bite, x: number, y: number, r: number, t: number, still: boolean, particles: number) {
  const u = still ? 0.3 : ((t * (b.fierce ? 1.7 : 1.1) + b.seed) % 1 + 1) % 1, col = NODE_COLORS[b.node.type], turn = still ? 0 : Math.sin(Math.floor(t * (b.fierce ? 1.7 : 1.1) + b.seed) * 2.4) * 0.45;
  ctx.save(); ctx.translate(x, y); ctx.rotate(b.a + turn); ctx.lineCap = 'round';
  const cut = out(u * 3), fade = still ? 0.8 : 1 - Math.pow(u, 2);
  for (const d of [-0.17, 0.17]) {
    ctx.globalAlpha = fade; ctx.beginPath(); ctx.moveTo(r + 3, r * (d - 0.16)); ctx.quadraticCurveTo(r - 7, r * d, r + 3 - 9 * cut, r * (d - 0.16 + 0.42 * cut));
    ctx.strokeStyle = `rgba(${PAPER},0.9)`; ctx.lineWidth = 6; ctx.stroke(); ctx.strokeStyle = '#8a2432'; ctx.lineWidth = 2.8; ctx.stroke();
  }
  if (!still) {
    const n = Math.round((b.fierce ? 5 : 4) * particles), R = seeded(b.node.id * 31 + Math.floor(t * (b.fierce ? 1.7 : 1.1) + b.seed)); ctx.strokeStyle = INK; ctx.lineWidth = 1;
    for (let i = 0; i < n; i++) { const a = (R() - 0.5) * 1.5, d = r + 2 + 20 * out(u) * (0.5 + R() * 0.7), z = (2 + R() * 1.8) * (1 - 0.5 * u); ctx.globalAlpha = fade; ctx.fillStyle = i % 2 ? col.light : col.base; ctx.beginPath(); ctx.arc(Math.cos(a) * d, Math.sin(a) * d, z, 0, TAU); ctx.fill(); ctx.stroke(); }
  }
  ctx.restore();
}
