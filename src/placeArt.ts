// The drawing of free placement (src/placement.ts): the special places beside the vessels, the vessels' narrow and wide
// stretches, the washes round a node in hand, and the passing troubles of a wave. Pen and wash, like the rest of the map.
import { CONFIG, type SpecialKind, type VesselId } from './config';
import * as M from './level';
import * as P from './placement';
import type { Tone } from './placeInfo';
import type { LymphNode, State, Pathogen } from './sim';

type Ctx = CanvasRenderingContext2D;
const INK = '#231a14', TAU = Math.PI * 2;
export const TONE: Record<Tone, { ink: string; wash: string }> = {
  good: { ink: '#55723a', wash: '118,146,84' }, warn: { ink: '#a96b17', wash: '205,146,58' }, bad: { ink: '#93291f', wash: '170,62,48' }, synergy: { ink: '#34657f', wash: '92,140,166' },
};

// ── The vessels' own shape ──
let shaped: { of: object; paths: { kind: 'narrow' | 'dilated'; wall: Path2D; edge: Path2D; bands: Path2D }[] } | null = null;
/** Narrow stretches (the muscle crowding the blood from both sides) and wide ones (the wall bulging out), over the
 *  resting vessels. Their outlines are worked out once for a map. */
export function drawStretches(ctx: Ctx, w: number) {
  if (shaped?.of !== M.VESSELS) {
    shaped = { of: M.VESSELS, paths: P.stretches().map((x) => {
      const V = M.VESSELS[x.vessel], wall = new Path2D(), edge = new Path2D(), bands = new Path2D(), n = Math.max(6, Math.round((x.to - x.from) / 8));
      for (const side of [1, -1]) {
        const at = (i: number, off: number) => { const q = M.pointAt(V, x.from + ((x.to - x.from) * i) / n); return [q.x - Math.sin(q.angle) * off * side, q.y + Math.cos(q.angle) * off * side] as const; };
        const swell = (i: number) => Math.sin((Math.PI * i) / n) ** 0.55, base = x.kind === 'narrow' ? w / 2 + 1 : w / 2 - 6, inner = (i: number) => (x.kind === 'narrow' ? w / 2 - w * 0.27 * swell(i) : w / 2 + 11 * swell(i));
        for (let i = 0; i <= n; i++) { const p = at(i, base); if (i) wall.lineTo(...p); else wall.moveTo(...p); }
        for (let i = n; i >= 0; i--) wall.lineTo(...at(i, inner(i)));
        wall.closePath();
        for (let i = 0; i <= n; i++) { const p = at(i, inner(i)); if (i) edge.lineTo(...p); else edge.moveTo(...p); }
        for (let i = 1; i < n; i++) { const a = at(i, x.kind === 'narrow' ? w / 2 + 6 : inner(i) + 2), b = at(i, x.kind === 'narrow' ? inner(i) + 1.5 : inner(i) + 8); bands.moveTo(...a); bands.lineTo(...b); }
      }
      return { kind: x.kind, wall, edge, bands };
    }) };
  }
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const s of shaped.paths) {
    if (s.kind === 'dilated') { ctx.strokeStyle = INK; ctx.lineWidth = 17; ctx.stroke(s.edge); ctx.strokeStyle = '#e2b5a8'; ctx.lineWidth = 13; ctx.stroke(s.edge); }
    ctx.fillStyle = s.kind === 'narrow' ? '#cf9488' : '#efd2c6'; ctx.fill(s.wall);
    ctx.strokeStyle = 'rgba(70,30,26,0.5)'; ctx.lineWidth = 1; ctx.stroke(s.bands);
    ctx.strokeStyle = 'rgba(35,26,20,0.75)'; ctx.lineWidth = 1.5; ctx.stroke(s.edge);
  }
  ctx.restore();
}

// ── The special places: a small feature of the tissue each, never a button ──
/** One of them, about the origin (also a picture in the Field Guide). */
export function drawSpecial(ctx: Ctx, kind: SpecialKind) {
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const blob = (r: number, wash: string, ink = 'rgba(35,26,20,0.55)') => {
    ctx.beginPath(); for (let i = 0; i <= 20; i++) { const a = (i / 20) * TAU, q = r * (1 + 0.09 * Math.sin(a * 3 + 1) + 0.05 * Math.sin(a * 5)); if (i) ctx.lineTo(Math.cos(a) * q * 1.12, Math.sin(a) * q * 0.9); else ctx.moveTo(Math.cos(a) * q * 1.12, Math.sin(a) * q * 0.9); }
    ctx.closePath(); ctx.fillStyle = wash; ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 1.2; ctx.stroke();
  };
  const cell = (x: number, y: number, r: number, wash: string, nucleus = 'rgba(80,60,110,0.6)') => { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = wash; ctx.fill(); ctx.strokeStyle = 'rgba(35,26,20,0.65)'; ctx.lineWidth = 0.9; ctx.stroke(); ctx.beginPath(); ctx.arc(x + r * 0.15, y - r * 0.1, r * 0.45, 0, TAU); ctx.fillStyle = nucleus; ctx.fill(); };
  if (kind === 'junction') {
    // lymph channels, pale green, running together
    for (const [ink, lw] of [['rgba(35,26,20,0.6)', 8], ['#cfdcb4', 5.6]] as const) { ctx.strokeStyle = ink; ctx.lineWidth = lw; ctx.beginPath(); for (const a of [-2.5, -0.5, 1.4]) { ctx.moveTo(0, 0); ctx.quadraticCurveTo(Math.cos(a + 0.4) * 15, Math.sin(a + 0.4) * 15, Math.cos(a) * 30, Math.sin(a) * 27); } ctx.stroke(); }
    ctx.save(); ctx.scale(0.42, 0.42); blob(24, '#dbe6c4'); ctx.restore();
  } else if (kind === 'reservoir') {
    // a pool of plasma with antibodies lying in it
    blob(24, 'rgba(236,206,138,0.6)'); ctx.strokeStyle = 'rgba(110,60,30,0.8)'; ctx.lineWidth = 1.7;
    for (const [x, y, a] of [[-11, -5, 0.3], [8, -8, 2.1], [0, 8, 4.1], [14, 6, 5.2], [-13, 9, 1.2]]) { ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.beginPath(); ctx.moveTo(0, 5); ctx.lineTo(0, 0); ctx.lineTo(-4, -4.5); ctx.moveTo(0, 0); ctx.lineTo(4, -4.5); ctx.stroke(); ctx.restore(); }
  } else if (kind === 'germinal') {
    // a follicle: a dark zone and a light one, ringed by small cells
    blob(25, 'rgba(206,190,222,0.6)'); ctx.beginPath(); ctx.ellipse(-4, 2, 12, 11, 0, 0, TAU); ctx.fillStyle = 'rgba(126,98,160,0.45)'; ctx.fill();
    for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + 0.2; cell(Math.cos(a) * 18.5, Math.sin(a) * 15, 3.4, '#efe6f2'); } for (const [x, y] of [[-7, -1], [0, 5], [-2, -7], [5, -2]]) cell(x, y, 3.6, '#d9c8e4');
  } else if (kind === 'network') {
    // a mesh of fine lymph vessels
    const at = [[-24, -8], [-10, -18], [8, -20], [24, -8], [22, 10], [6, 19], [-12, 17], [-25, 7], [-5, -2], [9, 1]], on = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 0], [8, 1], [8, 7], [8, 6], [9, 2], [9, 4], [9, 5], [8, 9]];
    for (const [ink, lw] of [['rgba(35,26,20,0.55)', 3.6], ['#c9dbc0', 2]] as const) { ctx.strokeStyle = ink; ctx.lineWidth = lw; ctx.beginPath(); for (const [a, b] of on) { ctx.moveTo(at[a][0], at[a][1]); ctx.lineTo(at[b][0], at[b][1]); } ctx.stroke(); }
    ctx.fillStyle = '#a9c39a'; ctx.beginPath(); for (const [x, y] of at) { ctx.moveTo(x + 2.4, y); ctx.arc(x, y, 2.4, 0, TAU); } ctx.fill();
  } else {
    // a hollow in the tissue where long-lived cells rest
    blob(24, 'rgba(214,172,150,0.55)'); ctx.beginPath(); ctx.ellipse(0, 3, 17, 12, 0, 0, TAU); ctx.fillStyle = 'rgba(120,70,60,0.28)'; ctx.fill();
    cell(-7, 2, 6.5, '#f3ead6', 'rgba(70,90,130,0.65)'); cell(7, 5, 6, '#f3ead6', 'rgba(70,90,130,0.65)'); cell(2, -6, 5, '#f3ead6', 'rgba(70,90,130,0.65)');
  }
}
/** The organ's special places, each at its spot by the wall; quieter in a wave, and under a node that stands there. */
export function drawSpecials(ctx: Ctx, s: State, hover?: M.Site | null) {
  for (const x of P.specials()) {
    const node = s.nodes.find((n) => M.dist(M.siteById(n.site), x.site) <= CONFIG.placement.special.reach), hot = !!hover && M.dist(hover, x.site) < 4;
    ctx.save(); ctx.translate(x.site.x, x.site.y); ctx.globalAlpha = node ? 0.75 : s.phase === 'prep' ? 0.95 : 0.55;
    const z = node ? 1.75 : hot ? 1.4 : 1.25; ctx.scale(z, z);
    drawSpecial(ctx, x.kind); ctx.restore();
  }
}

// ── A node in hand ──
let lane: { key: string; path: Path2D } | null = null;
/** The stretches of every vessel within `r` of a place, as one path (kept while the place stays the same). */
function inReach(site: M.Site, r: number): Path2D {
  const key = `${M.LEVEL_INDEX}:${site.x.toFixed(1)}:${site.y.toFixed(1)}:${r}`;
  if (lane?.key === key) return lane.path;
  const path = new Path2D();
  for (const v of M.VESSEL_IDS) { const V = M.VESSELS[v]; let on = false; for (let i = 0; i < V.cx.length; i += 2) { const near = (V.cx[i] - site.x) ** 2 + (V.cy[i] - site.y) ** 2 <= r * r; if (near) { if (on) path.lineTo(V.cx[i], V.cy[i]); else path.moveTo(V.cx[i], V.cy[i]); } on = near; } }
  lane = { key, path }; return path;
}
export interface GhostLook { site: string; tone: Tone; partners: number[]; crowds: { id: number; share: number }[]; near?: number; /** The share of its strength it would have there. */ share: number; /** The node being moved, if it is one. */ but?: LymphNode }
let walls: { key: string; paths: Record<P.Room['kind'], Path2D> } | null = null;
/** With a node in hand, the walls it can stand along: a bold dark line, amber where it would be in a crowd that costs
 *  strength, broken and red where another node stands too close. Worked out again only when the nodes change. */
export function drawWalls(ctx: Ctx, s: State, but?: LymphNode) {
  const key = `${M.LEVEL_INDEX}:${but?.id ?? ''}:${s.nodes.map((n) => n.site).join()}`;
  if (walls?.key !== key) {
    const paths = { free: new Path2D(), crowd: new Path2D(), near: new Path2D() };
    for (const z of P.roomAlong(s, but)) {
      // (inside a tight bend the places fold back on themselves: the line goes straight past those)
      const path = paths[z.kind]; let last = z.sites[0]; path.moveTo(last.x, last.y); path.lineTo(last.x + 0.1, last.y);
      for (const w of z.sites) if ((w.x - last.x) * (w.anchor.x - last.anchor.x) + (w.y - last.y) * (w.anchor.y - last.anchor.y) > 0) { path.lineTo(w.x, w.y); last = w; }
    }
    walls = { key, paths };
  }
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const [kind, ink, lw] of [['near', '#93291f', 3], ['crowd', '#a35f0c', 4.4], ['free', '#2a1e18', 4.4]] as const) {
    ctx.setLineDash([]); ctx.strokeStyle = 'rgba(253,246,228,0.8)'; ctx.lineWidth = lw + 4; ctx.stroke(walls.paths[kind]);
    if (kind === 'near') ctx.setLineDash([3, 8]); ctx.strokeStyle = ink; ctx.lineWidth = lw; ctx.stroke(walls.paths[kind]);
  }
  ctx.restore();
}
/** Everything of a preview but the node itself: its reach, the vessel in it, the nodes it helps (blue), crowds (amber)
 *  or stands too near (red, with the room that one needs). */
export function drawGhostUnder(ctx: Ctx, s: State, g: GhostLook, reach: number, w: number) {
  const site = M.siteById(g.site), T = TONE[g.tone]; if (!site) return;
  ctx.save(); ctx.lineCap = 'butt'; ctx.lineJoin = 'round';
  ctx.fillStyle = `rgba(${T.wash},0.09)`; ctx.beginPath(); ctx.arc(site.x, site.y, reach, 0, TAU); ctx.fill();
  ctx.strokeStyle = `rgba(${T.wash},0.5)`; ctx.lineWidth = w + 8; ctx.stroke(inReach(site, reach));
  // its own vessel, lit along both walls from mouth to organ: the one whose load and state the node would count towards
  { const own = inflPaths(M.entryOf(site.vessel), w).halo; ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(253,246,228,0.7)'; ctx.lineWidth = 6.5; ctx.stroke(own); ctx.strokeStyle = T.ink; ctx.globalAlpha = 0.6; ctx.lineWidth = 2.4; ctx.stroke(own); ctx.globalAlpha = 1; ctx.lineCap = 'butt'; }
  ctx.strokeStyle = T.ink; ctx.globalAlpha = 0.95; ctx.lineWidth = 3.2; ctx.setLineDash([12, 7]); ctx.beginPath(); ctx.arc(site.x, site.y, reach, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
  // the wash it stands on, and the line to its vessel
  ctx.globalAlpha = 1; const wash = ctx.createRadialGradient(site.x, site.y, 10, site.x, site.y, 46); wash.addColorStop(0, `rgba(${T.wash},0.6)`); wash.addColorStop(1, `rgba(${T.wash},0)`); ctx.fillStyle = wash; ctx.beginPath(); ctx.arc(site.x, site.y, 46, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#2a1e18'; ctx.lineWidth = 3.6; ctx.beginPath(); ctx.moveTo(site.x, site.y); ctx.lineTo(site.anchor.x, site.anchor.y); ctx.stroke();
  // the spot itself, ringed
  ctx.strokeStyle = 'rgba(253,246,228,0.85)'; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(site.x, site.y, 40, 0, TAU); ctx.stroke(); ctx.strokeStyle = T.ink; ctx.lineWidth = 3.4; ctx.stroke();
  // when it would be in a crowd: a line to each node it is counted with
  if (g.share < 1) { ctx.strokeStyle = TONE.warn.ink; ctx.lineWidth = 2.6; ctx.setLineDash([7, 6]); ctx.beginPath(); for (const n of s.nodes) { const q = M.siteById(n.site); if (n !== g.but && M.dist(q, site) <= P.crowdRadius()) { ctx.moveTo(site.x, site.y); ctx.lineTo(q.x, q.y); } } ctx.stroke(); ctx.setLineDash([]); }
  const ring = (id: number, tone: Tone, r = 42) => { const n = s.nodes.find((x) => x.id === id); if (!n) return; const q = M.siteById(n.site), K = TONE[tone]; ctx.fillStyle = `rgba(${K.wash},0.22)`; ctx.strokeStyle = K.ink; ctx.lineWidth = 3.2; ctx.beginPath(); ctx.arc(q.x, q.y, r, 0, TAU); ctx.fill(); ctx.stroke(); if (tone === 'synergy') { ctx.setLineDash([3, 7]); ctx.beginPath(); ctx.moveTo(site.x, site.y); ctx.lineTo(q.x, q.y); ctx.stroke(); ctx.setLineDash([]); } };
  for (const c of g.crowds) ring(c.id, 'warn');
  for (const id of g.partners) ring(id, 'synergy', 46);
  if (g.near != null) ring(g.near, 'bad', P.minSpacing());
  ctx.restore();
}
/** The strength a node has lost (or would lose), on a slip under it: plain to see, in burgundy ink. `size`: the lettering. */
export function lossTag(ctx: Ctx, x: number, y: number, text: string, size: number, ink = '#7d2430') {
  ctx.save(); ctx.font = `700 ${size}px Palatino, Georgia, serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const w = ctx.measureText(text).width + size * 0.8, h = size * 1.35; ctx.beginPath(); ctx.roundRect(x - w / 2, y - h / 2, w, h, 5);
  ctx.fillStyle = '#fbeedd'; ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 2.2; ctx.stroke(); ctx.fillStyle = ink; ctx.fillText(text, x, y + size * 0.06); ctx.restore();
}
/** A node in a crowd wears a short arc of amber (burgundy at its worst) under it, longer the more it has lost. */
export function crowdMark(ctx: Ctx, x: number, y: number, share: number) {
  if (share >= 1) return;
  const half = 0.35 + (1 - share) * 1.7; ctx.save(); ctx.lineCap = 'round';
  for (const [ink, lw] of [['rgba(253,246,228,0.85)', 8], [share <= 0.7 ? '#7d2430' : '#a35f0c', 4.4]] as const) { ctx.strokeStyle = ink; ctx.lineWidth = lw; ctx.beginPath(); ctx.arc(x, y, 47, Math.PI / 2 - half, Math.PI / 2 + half); ctx.stroke(); }
  ctx.restore();
}

// ── Vessel inflammation: a vessel's state for the nodes that stand on it (src/placement.ts) ──
// Warm amber along the outside of both walls where five to eight stand on it; deeper crimson, hatched, and slowly
// throbbing from nine; a seal at its mouth with the state's sign (one mark, or two) and, when the vessel is looked at
// (pointed at, its card open, a node in hand over it), the percentage beside the seal.
// Not the red glow of a vessel being invaded (draw.ts), which is soft, wide and comes and goes with the pathogens, nor
// a flare-up's wash over one stretch (below): this hugs the wall all the way and stays until the nodes change.
export const INFLAMED: Record<Exclude<P.Inflammation, 'stable'>, { ink: string; rgb: string }> = { inflamed: { ink: '#9c5a10', rgb: '219,144,50' }, severe: { ink: '#851a17', rgb: '176,40,36' } };
interface InflPaths { edge: Path2D; wall: Path2D; ticks: Path2D; /** A line a little further out, for a vessel being pointed out. */ halo: Path2D }
let inflOf: { of: object; w: number; by: Map<VesselId, InflPaths> } | null = null;
/** A vessel's walls, from its mouth to the organ (a forked one's shared stem once), worked out once for a map. */
function inflPaths(entry: VesselId, w: number): InflPaths {
  if (inflOf?.of !== M.VESSELS || inflOf.w !== w) inflOf = { of: M.VESSELS, w, by: new Map() };
  const had = inflOf.by.get(entry); if (had) return had;
  const edge = new Path2D(), wall = new Path2D(), ticks = new Path2D(), halo = new Path2D();
  M.routesOf(entry).forEach((v, k) => {
    const V = M.VESSELS[v], fork = M.forkAt(v), from = k === 0 || !isFinite(fork) ? 0 : fork, to = V.length - 30;
    for (const side of [1, -1]) {
      const at = (d: number, off: number) => { const q = M.pointAt(V, d); return [q.x - Math.sin(q.angle) * off * side, q.y + Math.cos(q.angle) * off * side] as const; };
      // (each line cuts the corner inside a sharp bend, and never folds back through the vessel: level.ts)
      for (const [path, off] of [[edge, w / 2 + 13], [wall, w / 2 + 5], [halo, w / 2 + 21]] as const) M.besideVessel(V, off * side, from, to).forEach((q, i) => (i ? path.lineTo(q.x, q.y) : path.moveTo(q.x, q.y)));
      // (short engraved strokes standing off the wall, leaning with the blood, every third a little longer)
      for (let d = from + 10, i = 0; d <= to - 6; d += 14, i++) { const a = at(d, w / 2 + 11), b = at(d + 4, w / 2 + 18 + (i % 3 === 0 ? 4 : 0)); ticks.moveTo(...a); ticks.lineTo(...b); }
    }
  });
  const made = { edge, wall, ticks, halo }; inflOf.by.set(entry, made); return made;
}
/** How far along a vessel its seal sits: in its lumen just inside the fold it comes onto the map under, clear of the
 *  map's edge. */
function sealFrom(entry: VesselId): number {
  const V = M.VESSELS[M.routesOf(entry)[0]];
  for (let d = 46; d < Math.min(V.length - 90, 240); d += 10) { const q = M.pointAt(V, d); if (q.x > 34 && q.x < M.W - 34 && q.y > 34 && q.y < M.H - 34) return d; }
  return 46;
}
export const sealAt = (entry: VesselId): { x: number; y: number } => M.pointAt(M.VESSELS[M.routesOf(entry)[0]], sealFrom(entry));
/** Where the percentage is written when the vessel is looked at: beside the seal, further in, in the lumen too (no node
 *  can stand over it there). */
const pctAt = (entry: VesselId, size: number) => { const V = M.VESSELS[M.routesOf(entry)[0]]; return M.pointAt(V, Math.min(V.length - 40, sealFrom(entry) + 42 * size)); };
/** The room the seals and their percentages take on the map, for labels laid beside the vessels' mouths to keep off. */
export const sealRooms = (s: State, size = 1): { x: number; y: number; r: number }[] =>
  M.ENTRY_IDS.filter((e) => P.overloadPct(P.nodesOn(s, e)) > 0).flatMap((e) => [{ ...sealAt(e), r: 19 * size }, { ...pctAt(e, size), r: 23 * size }].map(({ x, y, r }) => ({ x, y, r })));
/** The state's sign: one mark for inflamed, two for severely inflamed, in ink on paper (also the panel's, in style.css). */
export function inflMark(ctx: Ctx, x: number, y: number, r: number, state: Exclude<P.Inflammation, 'stable'>) {
  const K = INFLAMED[state], two = state === 'severe', tri = (cx: number, cy: number, h: number) => { ctx.beginPath(); ctx.moveTo(cx, cy - h * 0.62); ctx.lineTo(cx + h * 0.6, cy + h * 0.42); ctx.lineTo(cx - h * 0.6, cy + h * 0.42); ctx.closePath(); };
  ctx.save(); ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.arc(x + 1.2, y + 1.6, r, 0, TAU); ctx.fillStyle = 'rgba(35,26,20,0.25)'; ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = '#f6ecd6'; ctx.fill(); ctx.fillStyle = `rgba(${K.rgb},0.32)`; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = r * 0.14; ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y, r * 0.78, 0, TAU); ctx.strokeStyle = K.ink; ctx.lineWidth = r * 0.1; if (two) ctx.setLineDash([r * 0.3, r * 0.18]); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = K.ink; ctx.strokeStyle = INK; ctx.lineWidth = r * 0.07;
  if (two) { tri(x - r * 0.26, y + r * 0.06, r * 0.62); ctx.fill(); ctx.stroke(); tri(x + r * 0.26, y + r * 0.06, r * 0.62); ctx.fill(); ctx.stroke(); }
  else { tri(x, y + r * 0.04, r * 0.82); ctx.fill(); ctx.stroke(); }
  ctx.restore();
}
/** A vessel that has just passed from one state to another swells with the new state's colour for a moment (main.ts
 *  says when; nothing here is read back by the game). */
const crossed = new Map<VesselId, { at: number; state: P.Inflammation }>();
export function pulseVessel(entry: VesselId, state: P.Inflammation, t: number) { crossed.set(entry, { at: t, state }); }
export function forgetPulses() { crossed.clear(); }
const PULSE = 1.4;
/** Every vessel's state along its walls, and its seal. `t`: the frame's clock; `still`: reduced motion (no throb, no
 *  swell: the marks alone say it); `told`: the vessels whose percentage is written beside the seal (looked at, or all
 *  of them between waves); `size`: how large the map's lettering is drawn here. */
export function drawInflammation(ctx: Ctx, s: State, t: number, still: boolean, w: number, told: (e: VesselId) => boolean, size = 1) {
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const e of M.ENTRY_IDS) {
    const n = P.nodesOn(s, e), state = P.inflammationOf(n), hit = crossed.get(e), age = hit ? t - hit.at : Infinity;
    if (hit && (age > PULSE || age < 0)) crossed.delete(e);
    if (state === 'stable' && !(age <= PULSE)) continue;
    const paths = inflPaths(e, w);
    if (state !== 'stable') {
      const K = INFLAMED[state], severe = state === 'severe', throb = severe && !still ? 0.8 + 0.2 * Math.sin(t * 2.6) : 1;
      // the wall itself a little reddened, then the warm edge outside it, and its ink line
      ctx.strokeStyle = `rgba(176,52,44,${severe ? 0.26 : 0.16})`; ctx.lineWidth = 9; ctx.stroke(paths.wall);
      ctx.strokeStyle = `rgba(${K.rgb},${(severe ? 0.62 : 0.5) * throb})`; ctx.lineWidth = severe ? 9 : 7; ctx.stroke(paths.edge);
      ctx.strokeStyle = K.ink; ctx.globalAlpha = 0.85 * throb; ctx.lineWidth = severe ? 2 : 1.5; ctx.stroke(paths.edge);
      if (severe) { ctx.lineWidth = 1.5; ctx.globalAlpha = 0.8 * throb; ctx.stroke(paths.ticks); }
      ctx.globalAlpha = 1;
    }
    // just crossed: the walls swell with the colour of what it has become, and settle (cool, where it has been eased)
    if (age <= PULSE && !still && hit) {
      const k = age / PULSE, rgb = hit.state === 'stable' ? '96,170,168' : INFLAMED[hit.state].rgb;
      ctx.strokeStyle = `rgba(${rgb},${0.6 * (1 - k)})`; ctx.lineWidth = 8 + 16 * Math.sin(Math.min(1, k * 1.6) * Math.PI / 2); ctx.stroke(paths.edge);
    }
    if (state === 'stable') continue;
    // the seal in the lumen at the vessel's mouth, and beside it, further in and in the lumen too (where no node can
    // stand over it), the percentage
    const q = sealAt(e), r = 15 * size, swell = age <= PULSE && !still ? 1 + 0.35 * Math.sin(Math.min(1, age / 0.5) * Math.PI) : 1;
    if (told(e)) { const at = pctAt(e, size); lossTag(ctx, at.x, at.y, `+${P.overloadPct(n)}%`, 16 * size, INFLAMED[state].ink); }
    inflMark(ctx, q.x, q.y, r * swell, state);
  }
  ctx.restore();
}

// ── Passing troubles ──
/** A flare-up along a stretch, a biofilm's slime, a storm over a crowd: announced by a broken outline, then washed in. */
export function drawTroubles(ctx: Ctx, s: State, t: number, still: boolean, w: number) {
  const I = CONFIG.placement.inflamed;
  for (const x of s.troubles ?? []) {
    if (s.phase !== 'combat' || s.waveTime >= x.to || (x.kind === 'inflamed' && s.waveTime < x.from - I.warn)) continue;
    const on = s.waveTime >= x.from, fade = on ? Math.min(1, (s.waveTime - x.from) * 2, (x.to - s.waveTime) * 1.5) : 0.4, rgb = x.kind === 'biofilm' ? '116,134,74' : x.kind === 'storm' ? '122,40,60' : '196,62,44', ink = x.kind === 'biofilm' ? '#4d5e2a' : x.kind === 'storm' ? '#6d2036' : '#97301f';
    ctx.save(); ctx.lineCap = 'round';
    const g = ctx.createRadialGradient(x.x, x.y, x.r * 0.1, x.x, x.y, x.r); g.addColorStop(0, `rgba(${rgb},${0.34 * fade})`); g.addColorStop(0.75, `rgba(${rgb},${0.18 * fade})`); g.addColorStop(1, `rgba(${rgb},0)`);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x.x, x.y, x.r, 0, TAU); ctx.fill();
    ctx.strokeStyle = ink; ctx.globalAlpha = on ? 0.5 : 0.8; ctx.lineWidth = 1.8; ctx.setLineDash(on ? [2, 8] : [12, 9]); ctx.lineDashOffset = still ? 0 : -t * 10; ctx.beginPath(); ctx.arc(x.x, x.y, x.r, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
    ctx.globalAlpha = fade;
    if (x.vessel && x.at != null) {
      const V = M.VESSELS[x.vessel], a = Math.max(0, x.at - 85), b = Math.min(V.length, x.at + 85); ctx.beginPath(); for (let d = a; d <= b; d += 8) { const q = M.pointAt(V, d); if (d > a) ctx.lineTo(q.x, q.y); else ctx.moveTo(q.x, q.y); }
      ctx.strokeStyle = `rgba(${rgb},0.5)`; ctx.lineWidth = w + 14; ctx.stroke();
      if (x.kind === 'biofilm') { ctx.fillStyle = 'rgba(150,166,104,0.75)'; ctx.strokeStyle = ink; ctx.lineWidth = 1.1; for (let i = 0; i < 9; i++) { const q = M.pointAt(V, Math.max(0, Math.min(V.length, a + ((i + 0.5) / 9) * (b - a)))), off = ((i * 37) % 11 - 5) * 3, r = 6 + ((i * 53) % 5) * 1.6; ctx.beginPath(); ctx.ellipse(q.x - Math.sin(q.angle) * off, q.y + Math.cos(q.angle) * off, r * 1.25, r, q.angle, 0, TAU); ctx.fill(); ctx.stroke(); } }
      else { ctx.strokeStyle = 'rgba(110,20,14,0.6)'; ctx.lineWidth = 1.3; ctx.beginPath(); for (let d = a + 8; d < b; d += 13) { const q = M.pointAt(V, d), nx = -Math.sin(q.angle), ny = Math.cos(q.angle); for (const k of [-1, 1]) { ctx.moveTo(q.x + nx * k * (w / 2 + 9), q.y + ny * k * (w / 2 + 9)); ctx.lineTo(q.x + nx * k * (w / 2 + 17 + (d % 3) * 3), q.y + ny * k * (w / 2 + 17 + (d % 3) * 3)); } } ctx.stroke(); }
    } else { ctx.strokeStyle = ink; ctx.lineWidth = 2; for (let i = 0; i < 3; i++) { const a = (still ? 0 : t * 0.7) + (i / 3) * TAU, r = x.r * (0.4 + i * 0.17); ctx.globalAlpha = 0.45 * fade; ctx.beginPath(); ctx.arc(x.x, x.y, r, a, a + 2.2); ctx.stroke(); } }
    ctx.restore();
  }
}
/** What a pathogen is about to do to the nodes: a hijacker's mark closing on the one it will stun; where a jumper lands. */
export function drawPathogenAims(ctx: Ctx, s: State, at: (p: Pathogen) => { x: number; y: number }, still: boolean, t: number) {
  for (const p of s.pathogens) {
    if (p.hp <= 0) continue;
    if (p.mark) { const n = s.nodes.find((x) => x.id === p.mark!.node); if (!n) continue; const q = at(p), z = M.siteById(n.site), k = 1 - Math.max(0, p.mark.t) / CONFIG.placement.hijack.warn, r = 64 - 24 * k; ctx.save(); ctx.strokeStyle = 'rgba(122,36,64,0.85)'; ctx.lineWidth = 2.4; ctx.setLineDash([7, 6]); ctx.lineDashOffset = still ? 0 : -t * 30; ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.lineTo(z.x, z.y); ctx.stroke(); ctx.setLineDash([]); ctx.beginPath(); ctx.arc(z.x, z.y, r, 0, TAU); ctx.stroke(); ctx.restore(); }
    if (p.leap) { const q = at(p), z = M.pointAt(M.VESSELS[p.leap.vessel as VesselId], p.leap.s), k = 1 - Math.max(0, p.leap.t) / CONFIG.placement.leap.warn, mx = (q.x + z.x) / 2, my = Math.min(q.y, z.y) - 60; ctx.save(); ctx.strokeStyle = 'rgba(88,44,112,0.8)'; ctx.fillStyle = 'rgba(138,92,164,0.25)'; ctx.lineWidth = 2; ctx.setLineDash([4, 7]); ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.quadraticCurveTo(mx, my, z.x, z.y); ctx.stroke(); ctx.setLineDash([]); ctx.beginPath(); ctx.ellipse(z.x, z.y, 30 - 10 * k, 22 - 7 * k, 0, 0, TAU); ctx.fill(); ctx.stroke(); ctx.restore(); }
  }
}
