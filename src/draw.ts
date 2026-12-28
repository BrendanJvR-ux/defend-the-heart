// Drawing for Defend the Heart: a stylised anatomy plate, kept calm so the white cells stand out.
import { painted, facing, spriteSpan, drawPicture, layPicture, drawOrganPicture, organPainted, ORGAN_ART, BRUSH_CUT } from './pictures';
import { drawOrganIdle, liverShift, EYE_LOOKS } from './organIdle';
import { newVessels } from './routes';
import { formScale, evolveScale } from './evolveAnim';
import { freshLook, stepLook, type VesselLook } from './vesselWear';
import { envelope, pushLength, shouldPush, viewAt, unview } from './camera';
import { ATTACK_COMBOS, type AttackComboId } from './attackCombos';
import { CONFIG, LEVELS, type Drug, type LevelDef, type BacteriumType, type BossType, type NodeType, type PathogenType, type VesselId } from './config';
import { drawBoss, bossMark, BOSS_RING, BOSS_MOMENTS } from './bosses';
import { attackOf } from './bossAi';
import { EVENTS, eventOn } from './experiments';
import { W, H, HEART, LEVEL, VESSELS, VESSEL_IDS, ENTRY_IDS, SPOTS, pointAt, besideVessel, entryOf, forkAt, routesOf, organClearance, siteById, alongOwn, gutCourses, type Site, type Vec, type Vessel } from './level';
import { drawBacterium, FOE_WASH } from './bacteria';
import { hidden, wallLeft, nodeHp, broken, latchTarget, trampleNext, pathogenPos, rangeAt } from './sim';
import { organCacheKey, organImageScale, ORGAN_SPAN } from './organCache';
import { type State, type Pathogen, type Floater, CMP, type Unit, type Spawn, acidOn, cellPos, mastPos, nodeLevel, levelUpPrice, nodeRange, surging, nextBreath, gallbladderAt, beatShape, FX, waveSpawns, totalWaves, unguarded, waveHidden, resistanceOf, boostOf, boostersOf, isVirus, igeLife, blazing, bleeding, type LymphNode } from './sim';
import { drawLungs, drawLiver, drawKidney, drawSpleen, drawGut, drawIntestine, drawMarrow, drawStomach, drawLymphNode, drawSkin, drawEye, drawKnee } from './organs';
import { inkify, inkSprite, inkedSoFar, hatchPattern, keptPath, seeded, struck } from './ink';
import { NODE_COLORS, drawNodeIcon, iggSkin } from './nodeArt';
import { markingsOf, type Marking } from './evolution';
import { personaOf, poseOf, poseOffset, omenOf, bossLore, entrancePose, ARMOUR, BLEB, CLOT, platesLeft, SCARE_FOR, SCARE_REACH, type Persona } from './personality';
import { drawHit, drawGlance, drawBite, bitesOn } from './impactArt';
import { impactOf, windup, moodOf, moodShape, MEAL_FOR, trailStep, TRAIL, rewardLook, turnedOf, flashStep, leakShake, LEAK_SHAKE, type Trail, type Flash } from './combatFeel';
import { conditionOf, beatStrength, wallBreath, type Condition } from './vitals';
import { SCENERY, BLOOD, bloodEase, warmthOf, woundStep, swellOf } from './scenery';
import { organShow, beadRing, shownPos, shownSize, drawnSize, drawOrder, figureScale, labelScale, labelSpot, noteBeside, NODE_ROOM, once, onePerGroup, CELL_SHOW, type Box } from './stage';
import { noteRing, streakOf, stepStreak, noteLinks, linksAt, nameCombo, LINK_FOR, CALLOUT, CAUSE_INK, type Cause } from './spectacle';
import { COMBOS } from './synergy';
import { drawOrganImpacts, drawBossArrivals, drawWaveTide, drawWaveCleared } from './battleFx';
import { whiteCellArt, neutrophilArt, lymphocyteArt, basophilArt, mastCellArt } from './cellArt';
import { Viewport, roundOut, covers, type Rect } from './viewport';
import { paintTissue, tissuePalette } from './tissueWorld';
import { VESSEL_LOOKS, AURAS, PAPERS } from './looks';
import { touchScreen } from './text';
import { strengthOf, crowdShare, crowdOf, projected, countsOf, inflammationOf, type Projection, type Inflammation } from './placement';
import { drawSpecials, drawStretches, drawGhostUnder, drawWalls, lossTag, crowdMark, drawTroubles, drawPathogenAims, drawInflammation, inflMark, INFLAMED, sealAt, sealRooms, pulseVessel, forgetPulses, type GhostLook } from './placeArt';

/** The view of the map on the canvas: the one mapping between the map's coordinates and the screen (viewport.ts).
 *  The page lays it out (main.ts); everything drawn, every click and every card beside the map goes through it. */
export const vp = new Viewport(W, H);
/** Canvas pixels to a CSS pixel, as the canvas is now. */
const density = (ctx: CanvasRenderingContext2D) => ctx.canvas.width / Math.max(1, vp.bw || ctx.canvas.width);
/** Draw in screen space (CSS pixels from the canvas's corner) for a moment: what belongs to the window's edges, not
 *  to a place on the map. */
function onScreen(ctx: CanvasRenderingContext2D, f: (w: number, h: number) => void) {
  const d = density(ctx);
  ctx.save(); ctx.setTransform(d, 0, 0, d, 0, 0); f(vp.bw || ctx.canvas.width, vp.bh || ctx.canvas.height); ctx.restore();
}

/** Reduced motion (a setting, or the system's): no shaking, throbbing, flashing or breathing of the organ. */
export const motion = { reduced: false };

export interface View {
  hoverVessel: VesselId | null;
  hoverSite: string | null;
  selectedSite: string | null;
  /** Which page of the build popover is open. */
  popMode: 'main' | 'aim' | 'reaim';
  /** The tutorial's map pointer: a pulsing ring here. */
  coachAt: Vec | null;
  /** The pathogen whose details card is open (ringed on the map). */
  inspectId?: number | null;
  touch: boolean;
  /** Energy the player could spend on node levels right now (between waves, outside Attack mode), else 0. */
  levelGold?: number;
  /** Choosing a vessel for the local antibiotic (every vessel is highlighted), and which drug. */
  target?: 'abx' | Unit | null;
  abxDrug?: Drug;
  /** Attack mode, planning on the map: how many are going up each vessel (entry vessels), whether as a swarm, and the
   *  vessel whose pop-up is open. */
  planTags?: { vessel: VesselId; n: number; swarm: boolean; open: boolean; kinds?: { type: PathogenType; n: number; swarm: boolean }[] }[] | null;
  /** Planning an attack: the planned pathogens where they would be now in the preview, and routes just arrived. */
  planGhosts?: { ghosts: { type: PathogenType; route: VesselId; s: number; group: number }[]; arrived: VesselId[] } | null;
  /** The node being placed or moved, shown faintly at its place, and what standing there would do (src/placeInfo.ts). */
  ghost?: (GhostLook & { type: NodeType; level?: 1 | 2 | 3; targets?: BacteriumType[] }) | null;
  /** A kind of node in hand, waiting for its place; `moving`: the place of the node being moved (it is that one). */
  pick?: NodeType | null; moving?: string | null;
  /** The place by the wall under the pointer, with nothing in hand; and the vessel whose card is open. */
  hoverPlace?: Site | null; vesselOpen?: VesselId | null;
  /** What the lesson on screen speaks of: circled in pencil. */
  showing?: readonly { x: number; y: number }[];
  /** The coming wave's pathogens in the order they come, and the cells the player can send: their pictures are made
   *  while the player builds. */
  coming?: { types: PathogenType[]; units: Unit[] } | null;
}

export { NODE_COLORS, drawNodeIcon };

const C = {
  paper: '#f4ead8', ink: '#2a1e18',
  wall: '#8a2a2a', wallLight: '#c86a5e', lumen: '#b8343a', lumenDeep: '#8a1e24',
  heart: '#c8554e', heartDark: '#7a2420',
  bacterium: '#6aa84a', bacteriumDark: '#2e5a22', virus: '#8a4ab8', virusDark: '#4a1e70',
  hijacker: '#a82a4e', hijackerDark: '#4e0e22',
  cell: '#fdfcf8', nucleus: '#6a4aa8', pulse: '#4ab8d8',
};

/** Add a round cell to the path being drawn: many of a kind are then filled and ringed at once. Drawn one by one, the
 *  small cells in the blood and between the vessels were two fifths of all the strokes in a frame. */
const oval = (ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, turn: number) => { ctx.moveTo(x + Math.cos(turn) * rx, y + Math.sin(turn) * rx); ctx.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2); };

/** Faint cells drifting slowly through the tissue between the vessels (kept off the vessels themselves); none with
 *  reduced motion. `at`: where each is drawn in this frame. How many: scenery.ts (the first thing a lighter drawing
 *  gives up). */
let drift: { key: unknown; sig: string; open: Uint8Array; cells: { x: number; y: number; vx: number; vy: number; r: number; ph: number; kind: number; at: Vec | null }[] } | null = null;
const DRIFT_GRID = 20;
function drawDrift(ctx: CanvasRenderingContext2D, dt: number, t: number, beat = 0) {
  if (motion.reduced || !display.ambient) return;
  // (they drift over all the tissue the window can show: on a wide window that is more than the map)
  // (every quality draws the first so many of the same ones: a step from one to another moves none of them)
  const reach = roundOut(vp.reach(), 200), sig = `${reach.x}:${reach.y}:${reach.w}:${reach.h}`, number = (k: number) => Math.min(70, Math.round(22 * (reach.w * reach.h) / (W * H) * k));
  if (!drift || drift.key !== VESSELS || drift.sig !== sig) {
    const R = seeded(LEVEL.id.length * 59 + 7), gw = Math.ceil(W / DRIFT_GRID), gh = Math.ceil(H / DRIFT_GRID), open = new Uint8Array(gw * gh).fill(1);
    for (const v of VESSEL_IDS) { const ves = VESSELS[v]; for (let d = 0; d < ves.length; d += 10) { const q = pointAt(ves, d); for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const gx = Math.floor(q.x / DRIFT_GRID) + dx, gy = Math.floor(q.y / DRIFT_GRID) + dy; if (gx >= 0 && gy >= 0 && gx < gw && gy < gh) open[gy * gw + gx] = 0; } } }
    drift = { key: VESSELS, sig, open, cells: Array.from({ length: number(SCENERY.ultra.drift) }, () => ({ x: R() * reach.w, y: R() * reach.h, vx: (R() - 0.5) * 8, vy: (R() - 0.5) * 8, r: 6 + R() * 5, ph: R() * 6, kind: R() < 0.3 ? 1 : 0, at: null })) };
  }
  const gw = Math.ceil(W / DRIFT_GRID), gh = Math.ceil(H / DRIFT_GRID), O = LEVEL.map.center, cells = drift.cells.slice(0, number(scenery().drift));
  ctx.save();
  for (const c of cells) {
    c.x = (c.x + c.vx * dt + reach.w) % reach.w; c.y = (c.y + c.vy * dt + reach.h) % reach.h;
    let x = reach.x + c.x, y = reach.y + c.y;
    const gx = Math.floor(x / DRIFT_GRID), gy = Math.floor(y / DRIFT_GRID);
    c.at = null; if (gx >= 0 && gy >= 0 && gx < gw && gy < gh && !drift.open[gy * gw + gx]) continue;
    // each beat nudges it outward from the organ, and it settles back
    if (beat > 0) { const dx = x - O.x, dy = y - O.y, d = Math.hypot(dx, dy) || 1, push = 2.4 * beat * Math.max(0, 1 - d / 1100); x += (dx / d) * push; y += (dy / d) * push; }
    c.at = { x, y };
  }
  // the cells, each with its nucleus
  ctx.globalAlpha = 0.24; ctx.fillStyle = '#e8c4b8'; ctx.strokeStyle = 'rgba(140,80,70,0.8)'; ctx.lineWidth = 1; ctx.beginPath();
  for (const { at, kind, r, ph } of cells) if (at && !kind) { const wob = Math.sin(t * 0.8 + ph) * 0.15; oval(ctx, at.x, at.y, r * (1 + wob), r * (1 - wob) * 0.9, ph); }
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(150,90,130,0.9)'; ctx.beginPath();
  for (const { at, kind, r } of cells) if (at && !kind) oval(ctx, at.x + 1, at.y - 1, r * 0.35, r * 0.35, 0);
  ctx.fill();
  // platelet clusters: a few small pale discs drifting together
  ctx.globalAlpha = 0.3; ctx.fillStyle = '#f0dcae'; ctx.strokeStyle = 'rgba(120,90,40,0.8)'; ctx.lineWidth = 0.7; ctx.beginPath();
  for (const { at, kind, r, ph } of cells) if (at && kind) for (let i = 0; i < 3; i++) { const a = ph + i * 2.1 + t * 0.2; oval(ctx, at.x + Math.cos(a) * r * 0.6, at.y + Math.sin(a) * r * 0.6, 2.4, 1.7, a); }
  ctx.fill(); ctx.stroke();
  ctx.restore();
}

/** Fade a picture out towards its four edges, over `d` of its pixels. */
function sinkEdges(c: CanvasRenderingContext2D, w: number, h: number, d: number) {
  c.save(); c.globalCompositeOperation = 'destination-out';
  for (const [x0, y0, x1, y1] of [[0, 0, d, 0], [w, 0, w - d, 0], [0, 0, 0, d], [0, h, 0, h - d]]) {
    const g = c.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, '#000'); g.addColorStop(0.25, 'rgba(0,0,0,0.85)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g; c.fillRect(Math.min(x0, x1), Math.min(y0, y1), x1 === x0 ? w : d, y1 === y0 ? h : d);
  }
  c.restore();
}
/** What lies on an organ's ground besides its tissue: the small bowel looping behind the map (named along its long
 *  stretches) where the organ has one, and the gut drawn in the liver's corner. */
export function groundExtras(ctx: CanvasRenderingContext2D, L: LevelDef) {
  if (L.gut) {
    // the small bowel looping behind the map, inked on its own image (at the map's own scale) so the paper stays
    const tube = document.createElement('canvas'); tube.width = W; tube.height = H;
    const courses = gutCourses(L.gut.courses);
    drawIntestine(tube.getContext('2d', { willReadFrequently: true })!, courses);
    inkify(tube, { px: 1 });
    sinkEdges(tube.getContext('2d')!, W, H, 130); // (where a loop leaves the map it dips under the tissue, not cut off)
    ctx.save(); ctx.globalAlpha = 0.72; ctx.drawImage(tube, 0, 0, W, H); ctx.restore();
    // named along each long stretch, written the way the tube runs (never upside down), where no vessel crosses the
    // words and they lie well inside the map
    const room = (q: Vec) => Math.min(q.x, q.y, W - q.x, H - q.y) - 90 > 0 && VESSEL_IDS.every((v) => { for (let d = 0; d < VESSELS[v].length; d += 20) { const p = pointAt(VESSELS[v], d); if (Math.hypot(p.x - q.x, p.y - q.y) < 120) return false; } return true; });
    for (const c of courses) {
      if (c.length < 300) continue;
      const u = [0.42, 0.55, 0.3, 0.66, 0.2, 0.8].find((k) => room(c[Math.round(c.length * k)]));
      if (u === undefined) continue;
      const i = Math.round(c.length * u), a0 = Math.atan2(c[i + 8].y - c[i - 8].y, c[i + 8].x - c[i - 8].x);
      const a = Math.abs(a0) > Math.PI / 2 ? a0 + Math.PI : a0;
      ctx.save(); ctx.translate(c[i].x, c[i].y); ctx.rotate(a); inkText(ctx, 'small intestine', 0, 8, '#5e3a1c', 25); ctx.restore();
    }
  }
  if (L.id === 'liver') {
    // the gut, inked on its own image so the paper behind stays as it is
    const gut = document.createElement('canvas'); gut.width = 640; gut.height = 240;
    const x = gut.getContext('2d', { willReadFrequently: true })!; x.scale(2, 2); x.translate(0, -880); drawGut(x);
    inkify(gut, { px: 2 });
    ctx.drawImage(gut, 0, 880, 320, 120);
  }
}

/** The local antibiotic in its vessel: a green, stippled wash along it and a countdown where it enters. And while the
 *  player is choosing a vessel for the antibiotic, every vessel glows, dashed, in its colour. */
function drawTreatment(ctx: CanvasRenderingContext2D, s: State, view: View, t: number) {
  if (view.target) {
    const col = view.target === 'abx' ? 'rgba(90,150,40,0.55)' : view.target === 'mast' ? 'rgba(150,70,170,0.5)' : view.target === 'basophil' ? 'rgba(58,42,138,0.45)' : view.target === 'neutrophil' ? 'rgba(122,74,154,0.45)' : 'rgba(30,90,120,0.45)';
    ctx.save(); ctx.setLineDash([14, 10]); ctx.lineDashOffset = motion.reduced ? 0 : -t * 30; ctx.lineCap = 'round';
    for (const v of VESSEL_IDS) { ctx.strokeStyle = col; ctx.lineWidth = vesselWidth(s, v) + 26; course(ctx, VESSELS[v]); ctx.stroke(); }
    ctx.restore();
  }
  const a = s.abx;
  if (!a || !VESSELS[a.route]) return;
  const ves = VESSELS[a.route], k = Math.max(0, a.t / a.dur), pulse = 0.75 + 0.25 * Math.sin(t * 6);
  ctx.save(); ctx.lineCap = 'round';
  ctx.strokeStyle = `rgba(110,170,50,${0.38 * pulse})`; ctx.lineWidth = vesselWidth(s, a.route) + 22; course(ctx, ves); ctx.stroke();
  ctx.setLineDash([3, 9]); ctx.strokeStyle = 'rgba(40,90,20,0.75)'; ctx.lineWidth = 3; course(ctx, ves); ctx.stroke();
  ctx.restore();
  // the countdown, by where the vessel comes in, a ring that empties as the dose runs out
  const at = pointAt(ves, ves.length * 0.3);
  ctx.save(); ctx.translate(at.x, at.y - 46);
  ctx.fillStyle = 'rgba(244,234,216,0.95)'; ctx.beginPath(); ctx.arc(0, 0, 24, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#3e6a1e'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(0, 0, 20, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k); ctx.stroke();
  ctx.strokeStyle = INKC; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(0, 0, 24, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#2a4a14'; ctx.font = '700 20px Palatino, Georgia, serif'; ctx.textAlign = 'center'; ctx.fillText(`${Math.ceil(a.t)}`, 0, 7);
  ctx.restore();
}

/** A vessel's winding course, as a path. It carries on past its end, into the organ (which is drawn over it),
 *  so no vessel is ever seen stopping short of the organ's outline. */
/** Where a vessel comes from, beyond the map's own edge: its course carried on outward from where the game's route
 *  begins, swaying a little and straightening to run squarely off the picture (a wide or tall window shows this
 *  stretch). Decoration: nothing in the game is ever on it. Points from the route's start outward, 8 units apart. */
const LEAD = 1200;
const leads = new WeakMap<Vessel, Vec[]>();
export function leadIn(v: Vessel): Vec[] {
  const have = leads.get(v);
  if (have) return have;
  let x = v.cx[0], y = v.cy[0], a = v.ca[0] + Math.PI;
  const axis = x <= 0 ? Math.PI : x >= W ? 0 : y <= 0 ? -Math.PI / 2 : y >= H ? Math.PI / 2 : a;
  const phase = (x * 0.013 + y * 0.017) % 6.28, pts: Vec[] = [{ x, y }];
  for (let d = 0; d < LEAD; d += 8) {
    const want = axis + Math.sin(d / 52 + phase) * 0.42 * Math.min(1, d / 70) * Math.max(0.25, 1 - d / 900);
    let turn = want - a; while (turn > Math.PI) turn -= Math.PI * 2; while (turn < -Math.PI) turn += Math.PI * 2;
    a += turn * 0.22; x += Math.cos(a) * 8; y += Math.sin(a) * 8; pts.push({ x, y });
  }
  leads.set(v, pts);
  return pts;
}
function leadPath(ctx: CanvasRenderingContext2D, v: Vessel, from = 0, to = Infinity) {
  const pts = leadIn(v), n = Math.min(pts.length - 1, Math.floor(to / 8));
  ctx.beginPath();
  for (let i = Math.floor(from / 8); i <= n; i++) i === Math.floor(from / 8) ? ctx.moveTo(pts[i].x, pts[i].y) : ctx.lineTo(pts[i].x, pts[i].y);
}
function course(ctx: CanvasRenderingContext2D, v: Vessel, lead = false) {
  ctx.beginPath();
  if (lead) { const pts = leadIn(v); ctx.moveTo(pts[pts.length - 1].x, pts[pts.length - 1].y); for (let i = pts.length - 2; i >= 0; i--) ctx.lineTo(pts[i].x, pts[i].y); }
  else ctx.moveTo(v.cx[0], v.cy[0]);
  for (let i = 2; i < v.cx.length; i += 2) ctx.lineTo(v.cx[i], v.cy[i]);
  const ex = v.cx[v.cx.length - 1], ey = v.cy[v.cy.length - 1];
  ctx.lineTo(ex, ey);
  ctx.lineTo(ex + (HEART.x - ex) * 0.6, ey + (HEART.y - ey) * 0.6);
}

/** A vessel's drawn width (vessels no longer dilate: every one is at rest). */
export function vesselWidth(_s: State, _v: VesselId) {
  return CONFIG.vesselRestWidth;
}

// ── Ink overlays: tags, bars and beads drawn as pen on paper with faint washes, to match the map ──
const WASH = { red: '#dc9a8e', blue: '#a8d4e6', gold: '#ecd38e', green: '#bcd6a8', violet: '#c8b4dc' };
const INKC = '#231a14', PAPERC = '#f2e9d4', INK_RED = '#6e2622', HIDDEN_INK = '#4a3a66';

/** A paper slip with a firm ink rule, a fine second rule inside it and a small offset shadow. */
function inkTag(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, wash: string | null = null, r = 6) {
  ctx.save();
  ctx.fillStyle = 'rgba(35,26,20,0.22)'; ctx.beginPath(); ctx.roundRect(x + 2.5, y + 3, w, h, r); ctx.fill();
  ctx.fillStyle = PAPERC; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill();
  if (wash) {
    ctx.fillStyle = wash; ctx.globalAlpha = 0.55; ctx.fill(); ctx.globalAlpha = 1;
    const hp = hatchPattern(ctx); if (hp) { ctx.fillStyle = hp; ctx.globalAlpha = 0.35; ctx.fill(); ctx.globalAlpha = 1; }
  }
  ctx.strokeStyle = INKC; ctx.lineWidth = 1.8; ctx.stroke();
  ctx.strokeStyle = 'rgba(35,26,20,0.45)'; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.roundRect(x + 3, y + 3, w - 6, h - 6, Math.max(1, r - 3)); ctx.stroke();
  ctx.restore();
}

/** A gauge: paper, a hatched wash filled to `frac`, ink outline and an ink line at the level. */
function inkBar(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, frac: number, wash: string, trail = 0) {
  const f = Math.max(0, Math.min(1, frac)), tr = Math.min(1, trail);
  ctx.save();
  ctx.fillStyle = PAPERC; ctx.fillRect(x, y, w, h);
  // (what a blow has just taken: the wash thinned to a pale band, draining away behind the level)
  if (tr > f) { ctx.fillStyle = wash; ctx.globalAlpha = 0.5; ctx.fillRect(x + w * f, y, w * (tr - f), h); ctx.globalAlpha = 1; ctx.fillStyle = 'rgba(253,246,228,0.35)'; ctx.fillRect(x + w * f, y, w * (tr - f), h); }
  if (f > 0) {
    ctx.fillStyle = wash; ctx.fillRect(x, y, w * f, h);
    const hp = hatchPattern(ctx); if (hp) { ctx.fillStyle = hp; ctx.globalAlpha = 0.45; ctx.fillRect(x, y, w * f, h); ctx.globalAlpha = 1; }
    ctx.strokeStyle = INKC; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x + w * f, y); ctx.lineTo(x + w * f, y + h); ctx.stroke();
  }
  ctx.strokeStyle = INKC; ctx.lineWidth = h > 6 ? 1.5 : 1.1; ctx.strokeRect(x, y, w, h);
  ctx.restore();
}

/** Floating words in ink, with a paper edge so they read over anything. */
function inkText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, col: string, size = 24, align: CanvasTextAlign = 'center') {
  ctx.save(); ctx.font = `italic 700 ${size}px Palatino, Georgia, serif`; ctx.textAlign = align;
  ctx.lineJoin = 'round'; ctx.strokeStyle = PAPERC; ctx.lineWidth = 5; ctx.strokeText(text, x, y);
  ctx.fillStyle = col; ctx.fillText(text, x, y); ctx.restore();
}
/** A word standing by itself on the map: as inkText, but never too small to be read, on a small window drawn larger.
 *  It grows upwards from its line; one that hangs `under` something grows downwards. */
function mapWord(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, col: string, size: number, under = false) {
  const own = Math.max(16, size) * label;
  inkText(ctx, text, x, under ? y + (own - size) * 0.72 : y, col, own);
}
/** Where the map's labels may stand: inside the map, a little in from its edge. */
const LABEL_AREA: Box = { x: 14, y: 14, w: W - 28, h: H - 28 };
/** The vessels as points along them, for a label to keep off (made again for each map; the maps are numbered). */
let courseOf: object | null = null, coursePts: { x: number; y: number }[] = [], mapNo = 0;
function vesselPoints() {
  if (courseOf !== VESSELS) { mapNo++; courseOf = VESSELS; coursePts = VESSEL_IDS.flatMap((v) => { const ves = VESSELS[v], out = []; for (let d = 0; d < ves.length; d += 24) out.push(pointAt(ves, d)); return out; }); }
  return coursePts;
}
/** Where a lot of labels stands, each beside what it speaks of, off the `keep` circles, the vessels, each other and
 *  whatever is `there` already. `k`: how large they are drawn. */
function layLabels(wants: readonly { at: { x: number; y: number }; w: number; h: number }[], keep: readonly { x: number; y: number; r: number }[], there: readonly Box[] = [], k = label): Box[] {
  const boxes = [...there];
  for (const l of wants) boxes.push(labelSpot(l.at, l.w * k, l.h * k, LABEL_AREA, keep, boxes, vesselPoints()));
  return boxes.slice(there.length);
}
/** What every lot's places depend on: the map, and how large its labels are drawn; in a wave also where the nodes
 *  stand, which its labels keep off. */
const labelKey = () => { vesselPoints(); return `${mapNo}:${label.toFixed(2)}:`; };
const waveKey = (s: State) => `${labelKey()}${s.nodes.map((n) => n.site).join()}:`;
const nodeRooms = (s: State) => s.nodes.map((n) => { const x = siteById(n.site); return { x: x.x, y: x.y, r: NODE_ROOM }; });
/** The short inked pointer from a label to what it speaks of. */
function pointer(ctx: CanvasRenderingContext2D, b: Box, to: { x: number; y: number }) {
  const x = Math.max(b.x, Math.min(b.x + b.w, to.x)), y = Math.max(b.y, Math.min(b.y + b.h, to.y)), d = Math.hypot(to.x - x, to.y - y);
  if (d < 6) return;
  ctx.save(); ctx.strokeStyle = 'rgba(35,26,20,0.65)'; ctx.fillStyle = 'rgba(35,26,20,0.75)'; ctx.lineWidth = 1.8; ctx.setLineDash([4, 3]);
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(to.x, to.y); ctx.stroke(); ctx.setLineDash([]);
  ctx.beginPath(); ctx.arc(to.x, to.y, 3.2, 0, Math.PI * 2); ctx.fill(); ctx.restore();
}
/** Pathogens on a label: a picture of each kind and how many (a boss's is a red "!"). The label of a coming wave at a
 *  vessel's mouth and that of an attack's plan are written alike: this is how wide the row is, and where each stands. */
const LABEL = { h: 52, pic: 40, figure: 21 };
type LabelKind = { type: PathogenType; n: number; swarm?: boolean };
interface LabelRow { w: number; at: { k: LabelKind; pic: number; fig: number; text: string }[] }
function layKinds(ctx: CanvasRenderingContext2D, kinds: readonly LabelKind[]): LabelRow {
  ctx.save(); ctx.font = `italic 700 ${LABEL.figure}px Palatino, Georgia, serif`;
  let x = 9;
  const at = kinds.map((k) => { const text = CONFIG.pathogens[k.type].boss ? '!' : `×${k.n}`, tw = ctx.measureText(text).width, r = { k, pic: x + LABEL.pic / 2, fig: x + LABEL.pic + 4 + tw / 2, text }; x += LABEL.pic + 4 + tw + 11; return r; });
  ctx.restore();
  return { w: x - 1, at };
}
function drawKinds(ctx: CanvasRenderingContext2D, row: LabelRow, t: number) {
  for (const { k, pic, fig, text } of row.at) {
    const boss = !!CONFIG.pathogens[k.type].boss;
    drawPathogen(ctx, k.type, pic, LABEL.h / 2, 0, 0, boss ? 0.42 : 1, t);
    inkText(ctx, text, fig, LABEL.h / 2 + 8, boss ? INK_RED : k.swarm ? '#4a2470' : INKC, boss ? 30 : LABEL.figure);
  }
}

/** A vessel's body: its outline, wash, hatched walls and lumen, at width w (and the hover glow, if hovered). */
/** The shop's cosmetics, as worn: a vessel colouring, a glow round the organ and the map's paper. */
export interface Look { vessel?: string; aura?: string; paper?: string }
let look: Look = {};
// (the colourings, glows and papers themselves are in looks.ts, shared with the laboratory's previews)
export function setLook(l: Look) { look = { ...l }; restLayer = null; }

/** A line along the vessel, `off` units to one side of its centre (positive: to its left as it runs in). */
function alongside(ctx: CanvasRenderingContext2D, ves: Vessel, off: number, from = 0, to = ves.length) {
  ctx.beginPath();
  for (let d = from, first = true; d <= to + 0.1; d += 7) {
    const q = pointAt(ves, Math.min(d, to)), x = q.x - Math.sin(q.angle) * off, y = q.y + Math.cos(q.angle) * off;
    if (first) { ctx.moveTo(x, y); first = false; } else ctx.lineTo(x, y);
  }
}
/** Shade within the lumen: a stroke nudged towards (dx, dy), only as far as stays inside the vessel. */
function nudged(ctx: CanvasRenderingContext2D, ves: Vessel, dx: number, dy: number, col: string, width: number, lead = false) {
  ctx.save(); ctx.translate(dx, dy); ctx.strokeStyle = col; ctx.lineWidth = width; course(ctx, ves, lead); ctx.stroke(); ctx.restore();
}
/** How much wider than the game's own measure a vessel is drawn (its wall is thicker again): the picture only, every
 *  distance the game reckons with is unchanged, and the drawing keeps to the route's own centre line. */
export const VESSEL_DRAW = 1.16;
/** A vessel's drawn width. */
export const drawnWidth = () => CONFIG.vesselRestWidth * VESSEL_DRAW;
/** A vessel's body, pen and wash: a heavy outline, the muscular wall hatched and banded, the lining's fine edge, and a
 *  rounded lumen with a wet shine. `rest`: drawn once onto the kept picture of the map, with the vessel's shadow on
 *  the tissue, the paper left a little clear round it, and its course carried on beyond the map's edge. */
function drawVesselBody(ctx: CanvasRenderingContext2D, ves: Vessel, w: number, hover: boolean, rest = false) {
  const [wash, lumen, centre] = VESSEL_LOOKS[look.vessel ?? 'plain'] ?? VESSEL_LOOKS.plain;
  const run = () => course(ctx, ves, rest);
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (hover) { ctx.strokeStyle = 'rgba(74,184,216,0.35)'; ctx.lineWidth = w + 40; run(); ctx.stroke(); }
  if (rest) {
    // the tissue left pale either side, so the vessel stands clear of the ground; then its shadow, down and right
    ctx.strokeStyle = 'rgba(252,243,228,0.2)'; ctx.lineWidth = w + 84; run(); ctx.stroke();
    ctx.strokeStyle = 'rgba(252,243,228,0.26)'; ctx.lineWidth = w + 48; run(); ctx.stroke();
    ctx.save(); ctx.translate(6, 9); ctx.strokeStyle = 'rgba(62,32,22,0.28)'; ctx.lineWidth = w + 22; run(); ctx.stroke(); ctx.strokeStyle = 'rgba(62,32,22,0.12)'; ctx.lineWidth = w + 38; run(); ctx.stroke(); ctx.restore();
  }
  // the outline, then the wall: a wash, cross-hatched, darker along its lower side
  ctx.strokeStyle = C.ink; ctx.lineWidth = w + 18; run(); ctx.stroke();
  ctx.strokeStyle = wash; ctx.lineWidth = w + 13; run(); ctx.stroke();
  const hp = hatchPattern(ctx);
  if (hp) { ctx.globalAlpha = 0.62; ctx.strokeStyle = hp; ctx.lineWidth = w + 13; run(); ctx.stroke(); ctx.globalAlpha = 1; }
  ctx.save(); ctx.translate(1.6, 2.2); ctx.strokeStyle = 'rgba(90,30,30,0.2)'; ctx.lineWidth = w + 11; run(); ctx.stroke(); ctx.restore();
  // the wall's muscle: fine broken lines along it, and short bands across it
  ctx.save(); ctx.setLineDash([9, 6]); ctx.lineWidth = 0.9; ctx.strokeStyle = 'rgba(70,30,26,0.45)';
  for (const side of [-1, 1]) { alongside(ctx, ves, side * (w / 2 + 4.4)); ctx.stroke(); }
  ctx.restore();
  ctx.strokeStyle = 'rgba(70,30,26,0.3)'; ctx.lineWidth = 0.9; ctx.beginPath();
  for (let d = 5; d < ves.length; d += 11) { const q = pointAt(ves, d), nx = -Math.sin(q.angle), ny = Math.cos(q.angle); for (const side of [-1, 1]) { ctx.moveTo(q.x + nx * side * (w / 2 + 1.6), q.y + ny * side * (w / 2 + 1.6)); ctx.lineTo(q.x + nx * side * (w / 2 + 5.6), q.y + ny * side * (w / 2 + 5.6)); } }
  ctx.stroke();
  ctx.strokeStyle = 'rgba(35,26,20,0.68)'; ctx.lineWidth = w + 1.8; run(); ctx.stroke();
  ctx.strokeStyle = lumen; ctx.lineWidth = w; run(); ctx.stroke();
  // the lumen made round: a deeper tone towards the lower right, the paler core up and left, and a thin wet shine
  const k = w * 0.08;
  nudged(ctx, ves, k, k, 'rgba(150,62,58,0.2)', w * 0.82, rest);
  nudged(ctx, ves, -k * 0.6, -k * 0.6, centre, w * 0.56, rest);
  nudged(ctx, ves, -w * 0.15, -w * 0.15, 'rgba(255,255,255,0.5)', Math.max(1.5, w * 0.1), rest);
  // the inner lining (endothelium): a fine ink line just inside each wall, its cells' nuclei bulging into the blood
  ctx.strokeStyle = 'rgba(35,26,20,0.32)'; ctx.lineWidth = 0.7;
  for (const side of [-1, 1]) { alongside(ctx, ves, side * (w / 2 - 1.8)); ctx.stroke(); }
  ctx.fillStyle = 'rgba(120,50,70,0.4)';
  for (let d = 14, i = 0; d < ves.length; d += 27, i++) { const q = pointAt(ves, d), side = i & 1 ? 1 : -1, x = q.x - Math.sin(q.angle) * side * (w / 2 - 2.4), y = q.y + Math.cos(q.angle) * side * (w / 2 - 2.4); ctx.beginPath(); ctx.ellipse(x, y, 3.2, 1.3, q.angle, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}
/** Where a vessel comes onto the map, on the kept picture: beyond this point it lies deep in the tissue (a veil of
 *  the tissue's own colour over it, thicker the farther out), and a fold of tissue lies across it where it surfaces,
 *  hatched on its far side and shading the vessel beneath its lip. It is here that pathogens come into view. */
function drawVesselMouth(ctx: CanvasRenderingContext2D, ves: Vessel, w: number) {
  const pts = leadIn(ves), q = pointAt(ves, 0), P = tissuePalette(LEVEL.id);
  const out = pts[Math.min(pts.length - 1, 40)], g = ctx.createLinearGradient(q.x, q.y, out.x, out.y);
  const veil = (a: number) => `rgba(${[0, 1, 2].map((i) => Math.round(242 * 0.55 + Number(P.base.split(',')[i]) * 0.45)).join(',')},${a})`;
  g.addColorStop(0, veil(0.4)); g.addColorStop(1, veil(0.66));
  ctx.save(); ctx.lineCap = 'butt'; ctx.lineJoin = 'round';
  ctx.strokeStyle = g; ctx.lineWidth = w + 64; leadPath(ctx, ves, 0); ctx.stroke();
  // the fold: an arc across the vessel, bowed towards the organ, its shadow falling on the vessel just inside it
  const a = q.angle, nx = -Math.sin(a), ny = Math.cos(a), tx = Math.cos(a), ty = Math.sin(a), half = w / 2 + 34;
  const arc = (bow: number, off: number) => { ctx.beginPath(); ctx.moveTo(q.x + nx * half + tx * off, q.y + ny * half + ty * off); ctx.quadraticCurveTo(q.x + tx * (bow + off), q.y + ty * (bow + off), q.x - nx * half + tx * off, q.y - ny * half + ty * off); };
  ctx.lineCap = 'round';
  arc(26, 7); ctx.strokeStyle = 'rgba(60,30,22,0.2)'; ctx.lineWidth = 12; ctx.stroke();
  arc(22, 0); ctx.strokeStyle = veil(0.95); ctx.lineWidth = 9; ctx.stroke();
  arc(22, 3); ctx.strokeStyle = C.ink; ctx.lineWidth = 2.2; ctx.stroke();
  arc(22, -4); ctx.strokeStyle = 'rgba(35,26,20,0.45)'; ctx.lineWidth = 0.9; ctx.stroke();
  // hatching behind the lip, where the tissue dips over the vessel
  ctx.strokeStyle = `rgba(${P.hatch},0.36)`; ctx.lineWidth = 0.9; ctx.beginPath();
  for (let i = -6; i <= 6; i++) { const u = (i / 6) * half * 0.92, bow = 22 * (1 - (i / 6) * (i / 6)) - 6, x = q.x + nx * u + tx * bow, y = q.y + ny * u + ty * bow; ctx.moveTo(x, y); ctx.lineTo(x - tx * (12 + (i & 1) * 6), y - ty * (12 + (i & 1) * 6)); }
  ctx.stroke();
  ctx.restore();
}
/** Little vessels that feed the wall (vasa vasorum): fine red twigs off the vessel into the paper, drawn once. */
function vesselTwigs(ctx: CanvasRenderingContext2D, ves: Vessel, w: number, seed: number) {
  const R = seeded(seed);
  ctx.save(); ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(140,40,40,0.5)';
  for (let d = 120 + R() * 80; d < ves.length - 140; d += 150 + R() * 140) {
    const q = pointAt(ves, d), side = R() < 0.5 ? -1 : 1, a0 = q.angle + side * (Math.PI / 2) + (R() - 0.5) * 0.8;
    const x = q.x + Math.cos(a0) * (w / 2 + 7), y = q.y + Math.sin(a0) * (w / 2 + 7); // from just outside the wall
    const twig = (x: number, y: number, a: number, len: number, lw: number, depth: number) => {
      ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(x, y);
      let px = x, py = y;
      for (let i = 0; i < 4; i++) { a += (R() - 0.5) * 0.5; px += Math.cos(a) * len / 4; py += Math.sin(a) * len / 4; ctx.lineTo(px, py); }
      ctx.stroke();
      if (depth > 0) { twig(px, py, a - 0.5, len * 0.6, lw * 0.65, depth - 1); twig(px, py, a + 0.45, len * 0.55, lw * 0.65, depth - 1); }
    };
    twig(x, y, a0, 26 + R() * 18, 1.3, 2);
  }
  ctx.restore();
}

/** The worn aura: a soft glow behind the organ, pulsing gently. */
function drawAura(ctx: CanvasRenderingContext2D, t: number) {
  const rgb = look.aura ? AURAS[look.aura] : undefined;
  if (!rgb) return;
  const c = LEVEL.map.center, r = 230 * organScale() * (1 + (motion.reduced ? 0 : 0.04 * Math.sin(t * 2)));
  const g = ctx.createRadialGradient(c.x, c.y, r * 0.3, c.x, c.y, r);
  g.addColorStop(0, `rgba(${rgb},0.45)`); g.addColorStop(1, `rgba(${rgb},0)`);
  ctx.save(); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(c.x, c.y, r, 0, Math.PI * 2); ctx.fill(); ctx.restore();
}

/** Is a vessel drawn as it rests (so its body can come from the cached layer)? */
const lit = (s: State, v: VesselId, view: View) => (view.hoverVessel === v && (s.phase === 'combat' || !!view.planTags)) || (!!view.vesselOpen && routesOf(view.vesselOpen).includes(v)) || !!view.planTags?.some((x) => x.open && routesOf(x.vessel).includes(v));
const atRest = (s: State, v: VesselId, view: View) => !lit(s, v, view);

/** The map at rest (the organ's tissue with every vessel's body on it), painted once and kept as a picture of the
 *  world: it covers everything the canvas can show (the map itself and the tissue past its edge that a wide or tall
 *  window shows), at the screen's sharpness, and is laid down each frame through the view. Redrawing the long winding
 *  vessels stroke by stroke every frame was most of a frame's cost. Remade when the organ, the look, or the window's
 *  reach or sharpness changes (while a window is dragged, not more than four times a second). In a wave (`fighting`) one
 *  that is sharp enough serves whatever quality it was painted at: a step down in the middle of a fight, because the
 *  drawing is slow, must not begin with the slowest thing there is to draw. */
let restLayer: { key: unknown; sig: string; quality: Quality; ext: Rect; res: number; at: number; canvas: HTMLCanvasElement } | null = null;
/** The most pixels the kept picture may hold. */
const REST_BUDGET = 16e6;
/** How much of the tissue's fine work each quality paints. */
const GROUND_DETAIL: Record<string, number> = { low: 0.5, medium: 0.8, high: 1, ultra: 1.25 };
function restingMap(ctx: CanvasRenderingContext2D, t: number, fighting: boolean) {
  const dens = density(ctx);
  // as sharp as it is ever shown (a little over on a screen of one pixel to the point, where shrinking it shows)
  const want = vp.sharpest * dens * (dens < 1.5 ? 1.25 : 1);
  const reach = vp.reach(), need = { x: reach.x - 40, y: reach.y - 40, w: reach.w + 80, h: reach.h + 80 };
  const have = restLayer, quality = display.quality, sig = `${look.paper ?? ''}:${organScale()}`;
  if (have && have.key === VESSELS && have.sig === sig) {
    if (have.res >= want * 0.94 && covers(have.ext, need) && (fighting || (have.quality === quality && have.res <= want * 1.3))) return have;
    if (have.quality === quality && t >= have.at && t - have.at < 0.25) return have; // (mid-drag: the one we have serves a moment longer)
  }
  const ext = roundOut({ x: need.x - 40, y: need.y - 40, w: need.w + 80, h: need.h + 80 }, 80);
  const res = Math.min(want * 1.04, Math.sqrt(REST_BUDGET / (ext.w * ext.h)));
  const c = have?.canvas ?? document.createElement('canvas');
  c.width = Math.ceil(ext.w * res); c.height = Math.ceil(ext.h * res);
  const x = c.getContext('2d')!;
  x.setTransform(res, 0, 0, res, -ext.x * res, -ext.y * res);
  paintTissue(x, LEVEL, ext, GROUND_DETAIL[display.quality] ?? 1);
  groundExtras(x, LEVEL);
  // the worn paper, tinting the map beneath the vessels
  const paperTint = look.paper ? PAPERS[look.paper] : undefined;
  if (paperTint) { x.save(); x.globalCompositeOperation = 'multiply'; x.globalAlpha = paperTint[1]; x.fillStyle = paperTint[0]; x.fillRect(ext.x, ext.y, ext.w, ext.h); x.restore(); }
  const w = drawnWidth();
  VESSEL_IDS.forEach((v, i) => vesselTwigs(x, VESSELS[v], w, 17 + i * 31));
  for (const v of VESSEL_IDS) drawVesselBody(x, VESSELS[v], w, false, true);
  for (const v of ENTRY_IDS) drawVesselMouth(x, VESSELS[routesOf(v)[0]], w);
  groundShadow(x, LEVEL, organScale()); // the organ's weight on what lies under it
  restLayer = { key: VESSELS, sig, quality, ext, res, at: t, canvas: c };
  return restLayer;
}

// ── Infected vessels: an inflamed glow along the walls of those being invaded now, and lasting deterioration (a
// stained lumen, dark necrotic patches, pus, cracks in the wall) in those that pathogens have lingered in or leaked up.
// Read from the game, never written to it (src/vesselWear.ts). ──
const looks = new WeakMap<State, Map<VesselId, VesselLook>>();
let frameLooks: Map<VesselId, VesselLook> | null = null;
/** Every entry vessel's look, a frame on. */
let calmFor: State | null = null;
const calmOf = new Map<VesselId, number>(), wasBusy = new Map<VesselId, number>();
function updateLooks(s: State, dt: number): Map<VesselId, VesselLook> {
  let m = looks.get(s);
  if (!m) { m = new Map(); looks.set(s, m); }
  const counts = new Map<VesselId, { n: number; boss: boolean }>();
  for (const p of s.pathogens) {
    if (hidden(s, p) || !VESSELS[p.vessel]) continue; // what the player can't see doesn't show on the vessel either
    const e = entryOf(p.vessel), c = counts.get(e) ?? { n: 0, boss: false };
    c.n++; if (CONFIG.pathogens[p.type].boss) c.boss = true; counts.set(e, c);
  }
  for (const e of ENTRY_IDS) {
    const c = counts.get(e), was = m.get(e) ?? freshLook();
    m.set(e, stepLook(was, c?.n ?? 0, !!c?.boss, s.stats.leakBy?.[e] ?? 0, dt));
    // (recovering: it was under real pressure and is now empty; the wash fades over a few seconds, or at once if
    // pathogens come again)
    const busy = (c?.n ?? 0) > 0, prev = calmOf.get(e) ?? 0;
    if (busy) { calmOf.set(e, 0); wasBusy.set(e, Math.max(wasBusy.get(e) ?? 0, was.load)); }
    else if ((wasBusy.get(e) ?? 0) > 0.3) { calmOf.set(e, 1); wasBusy.set(e, 0); }
    else calmOf.set(e, Math.max(0, prev - dt * 0.3));
  }
  if (calmFor !== s) { calmFor = s; calmOf.clear(); wasBusy.clear(); }
  return m;
}
/** Cached strokes along a vessel (its shape never changes in a game): `off` from its centre line, from `from` on. To the
 *  half unit: the glow on its walls swells with what is in it, and every hair's breadth of it used to be made and kept,
 *  about 250 outlines for each second of a fight. */
const alongCache = new WeakMap<Vessel, Map<string, Path2D>>();
function alongPath(ves: Vessel, off: number, from: number): Path2D {
  let m = alongCache.get(ves);
  if (!m) { m = new Map(); alongCache.set(ves, m); }
  off = Math.round(off * 2) / 2;
  const key = `${off}:${from}`, have = m.get(key);
  if (have) return have;
  // (inside a sharp bend it cuts the corner and never folds back through the vessel: level.ts)
  const p = new Path2D();
  besideVessel(ves, off, from).forEach((q, i) => (i ? p.lineTo(q.x, q.y) : p.moveTo(q.x, q.y)));
  m.set(key, p);
  return p;
}
/** Where a vessel's damage can show: seeded patches along it, each appearing once the wear passes its threshold. */
const spotCache = new WeakMap<Vessel, { x: number; y: number; d: number; th: number; r: number; pus: boolean; a: number }[]>();
function spotsOf(ves: Vessel, w: number) {
  const have = spotCache.get(ves);
  if (have) return have;
  const R = seeded(Math.round(ves.length * 7 + ves.cx[0] * 3 + ves.cy[0])), out = [];
  for (let d = 50 + R() * 30; d < ves.length - 30; d += 26 + R() * 30) {
    const q = pointAt(ves, d), side = (R() - 0.5) * w * 0.7;
    out.push({ x: q.x - Math.sin(q.angle) * side, y: q.y + Math.cos(q.angle) * side, d, th: 0.05 + R() * 0.9, r: 4 + R() * 5, pus: R() < 0.4, a: q.angle });
  }
  spotCache.set(ves, out);
  return out;
}
function drawInfection(ctx: CanvasRenderingContext2D, v: VesselId, w: number, t: number) {
  const e = entryOf(v), look = frameLooks?.get(e);
  if (!look || (look.wear < 0.02 && look.load < 0.02 && (calmOf.get(e) ?? 0) < 0.02)) return;
  const ves = VESSELS[v], fork = forkAt(v), from = routesOf(e)[0] === v || !isFinite(fork) ? 0 : fork; // a shared trunk once
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (look.wear > 0.02) {
    const k = look.wear;
    // the lumen stained a bruised purple-brown
    ctx.strokeStyle = `rgba(90,34,56,${0.32 * k})`; ctx.lineWidth = w * 0.85; ctx.stroke(alongPath(ves, 0, from));
    for (const p of spotsOf(ves, w)) {
      if (p.d < from || p.th >= k) continue;
      const a = Math.min(1, (k - p.th) * 4);
      if (p.pus && k > 0.35) {
        ctx.fillStyle = `rgba(226,204,96,${0.85 * a})`; ctx.strokeStyle = `rgba(35,26,20,${0.6 * a})`; ctx.lineWidth = 0.8;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 0.45, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      } else {
        ctx.fillStyle = `rgba(64,22,36,${0.5 * a})`; ctx.strokeStyle = `rgba(35,26,20,${0.45 * a})`; ctx.lineWidth = 0.7;
        ctx.beginPath(); ctx.ellipse(p.x, p.y, p.r, p.r * 0.6, p.a, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
      // badly worn: the wall cracks beside the patch
      if (k > 0.6 && p.th < k - 0.5) {
        const nx = -Math.sin(p.a), ny = Math.cos(p.a), sx = p.x + nx * w * 0.42, sy = p.y + ny * w * 0.42;
        ctx.strokeStyle = `rgba(35,26,20,${0.7 * a})`; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + nx * 5 + Math.cos(p.a) * 3, sy + ny * 5 + Math.sin(p.a) * 3); ctx.lineTo(sx + nx * 9 - Math.cos(p.a) * 2, sy + ny * 9 - Math.sin(p.a) * 2); ctx.stroke();
      }
    }
  }
  if (look.load > 0.02) {
    // under invasion: the walls inflamed, a red glow along both sides, throbbing gently (steady with reduced motion);
    // overwhelmed (a crowd in it, or a boss), the glow widens, throbs faster and the lumen itself darkens
    const over = Math.max(0, (look.load - 0.7) / 0.3), pulse = motion.reduced ? 1 : 0.75 + 0.25 * Math.sin(t * (4 + 5 * over));
    ctx.strokeStyle = `rgba(214,48,40,${0.42 * look.load * pulse})`; ctx.lineWidth = 6 + 5 * over;
    for (const side of [-1, 1]) ctx.stroke(alongPath(ves, side * (w / 2 + 8 + 2 * over), from));
    if (over > 0.02) { ctx.strokeStyle = `rgba(120,16,22,${0.2 * over * pulse})`; ctx.lineWidth = w * 0.8; ctx.stroke(alongPath(ves, 0, from)); }
  }
  // recovering: once what was in it is gone, a cool wash along its walls as they settle, fading
  const calm = calmOf.get(e) ?? 0;
  if (calm > 0.02) {
    ctx.strokeStyle = `rgba(96,170,168,${0.34 * calm})`; ctx.lineWidth = 5;
    for (const side of [-1, 1]) ctx.stroke(alongPath(ves, side * (w / 2 + 8), from));
  }
  ctx.restore();
}

function drawVessel(ctx: CanvasRenderingContext2D, s: State, v: VesselId, view: View, t: number, flowT: number) {
  const ves = VESSELS[v], w = vesselWidth(s, v) * VESSEL_DRAW;
  // a resting vessel's body is already on the cached layer; a hovered one is drawn over it
  if (!atRest(s, v, view)) drawVesselBody(ctx, ves, w, lit(s, v, view));
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const acid = LEVEL.acid, acidK = acid ? acidOn(s, entryOf(v)) : 0;
  if (acid && acidK > 0.02) {
    // the acid stretch: a yellow-green wash in the lumen, with bubbles ringed in ink drifting along it, as strong as the
    // acid lying there now (it sloshes from vessel to vessel)
    const from = ves.ext + (ves.length - ves.ext) * (1 - acid.fraction);
    ctx.save(); ctx.lineCap = 'round'; ctx.globalAlpha = acidK;
    ctx.strokeStyle = 'rgba(200,210,90,0.5)'; ctx.lineWidth = w * 0.8; ctx.beginPath();
    for (let d = from; d <= ves.length; d += 8) { const p = pointAt(ves, d); d === from ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y); }
    ctx.stroke();
    ctx.strokeStyle = 'rgba(90,90,20,0.6)'; ctx.lineWidth = 1;
    for (let d = from + ((t * 18) % 16); d < ves.length; d += 16) {
      const p = pointAt(ves, d), side = Math.sin(d * 0.37) * w * 0.25;
      ctx.beginPath(); ctx.arc(p.x - Math.sin(p.angle) * side, p.y + Math.cos(p.angle) * side, 2 + Math.abs(Math.sin(d)) * 2, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
  }
  const filt = LEVEL.filtration;
  if (filt) {
    // the filtered stretch: a pale sieve across the vessel
    ctx.strokeStyle = 'rgba(255,236,170,0.75)'; ctx.lineWidth = 2.2;
    for (let d = ves.ext + (ves.length - ves.ext) * (1 - filt.fraction); d < ves.length; d += 11) {
      const p = pointAt(ves, d), nx = -Math.sin(p.angle) * (w / 2 + 2), ny = Math.cos(p.angle) * (w / 2 + 2);
      ctx.beginPath(); ctx.moveTo(p.x - nx, p.y - ny); ctx.lineTo(p.x + nx, p.y + ny); ctx.stroke();
    }
  }
  drawInfection(ctx, v, w, t);
  if (display.ambient) {
    // (how much of it this quality draws: scenery.ts; and the blood eases back where the vessel is crowded, so what
    // must be read in it is never lost among the cells)
    const sc = scenery(), few = !sc.stir, still = motion.reduced, ease = bloodEase(frameLooks?.get(entryOf(v))?.load ?? 0);
    // the walls' breath (vitals.ts): with each beat the whole wall swells a hair, about one part in a hundred of the
    // vessel's width, and settles. Its outline alone, drawn that much further out: no vessel is any wider
    if (wallSwell > 0 && !few) {
      const px = wallSwell * (w + 18), fork = forkAt(v), from = routesOf(entryOf(v))[0] === v || !isFinite(fork) ? 0 : fork; // (a shared stem once)
      ctx.strokeStyle = 'rgba(42,30,24,0.82)'; ctx.lineWidth = px;
      for (const side of [-1, 1]) ctx.stroke(alongPath(ves, side * (w + 18) / 2, from));
    }
    // the organ's pulse, running out along the vessel from the organ's end after each beat: the wall swells a little
    // and the blood brightens as it passes
    const ph = s.fx.beat, span = Math.min(ves.length, 880);
    if (!still && ph < 0.62 && s.phase !== 'defeat') {
      const at = ves.length - (ph / 0.62) * span, fade = (1 - ph / 0.62) * 0.9;
      ctx.beginPath();
      for (let i = 0; i <= 6; i++) { const q = pointAt(ves, Math.max(0, Math.min(ves.length, at - 54 + i * 18))); i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y); }
      ctx.strokeStyle = `rgba(206,84,74,${0.2 * fade})`; ctx.lineWidth = w + 15; ctx.stroke();
      ctx.strokeStyle = `rgba(255,240,230,${0.34 * fade})`; ctx.lineWidth = w * 0.62; ctx.stroke();
    }
    // plasma: pale streaks sliding along the middle of the stream
    if (!few) {
      ctx.strokeStyle = `rgba(255,246,236,${0.42 * ease})`; ctx.lineWidth = 1.5; ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const d = (flowT * 58 + i * 131 + v.length * 17) % ves.length, a = pointAt(ves, d), b = pointAt(ves, Math.min(ves.length, d + 16)), side = ((i * 53) % 7 - 3) * (w / 16);
        ctx.moveTo(a.x - Math.sin(a.angle) * side, a.y + Math.cos(a.angle) * side); ctx.lineTo(b.x - Math.sin(b.angle) * side, b.y + Math.cos(b.angle) * side);
      }
      ctx.stroke();
    }
    // red cells carried with the blood: a rose disc ringed in fine ink, paler at its dimple, turning as it goes
    const n = Math.max(6, Math.round(BLOOD.cells * sc.blood)), red: (Vec & { turn: number })[] = [];
    for (let i = 0; i < n; i++) {
      const d = ((flowT * 40 + i * (ves.length / n + 13)) % ves.length), p = pointAt(ves, d), side = ((i * 37) % 9 - 4) * (w / 12);
      red.push({ x: p.x - Math.sin(p.angle) * side, y: p.y + Math.cos(p.angle) * side, turn: p.angle + (still ? 0 : Math.sin(flowT * 1.3 + i * 2.2) * 0.9) });
    }
    ctx.fillStyle = `rgba(198,72,68,${0.6 * ease})`; ctx.strokeStyle = `rgba(35,26,20,${0.6 * ease})`; ctx.lineWidth = 0.8;
    ctx.beginPath(); for (const c of red) oval(ctx, c.x, c.y, 5.4, 3.5, c.turn); ctx.fill(); ctx.stroke();
    ctx.fillStyle = `rgba(244,206,196,${0.55 * ease})`; ctx.beginPath(); for (const c of red) oval(ctx, c.x, c.y, 2.3, 1.3, c.turn); ctx.fill();
    // platelets: small pale flecks hugging the walls
    if (!few) {
      ctx.fillStyle = `rgba(244,226,176,${0.85 * ease})`; ctx.strokeStyle = `rgba(110,84,40,${0.7 * ease})`; ctx.lineWidth = 0.6; ctx.beginPath();
      for (let i = 0; i < 7; i++) {
        const d = (flowT * 27 + i * 97 + 40) % ves.length, p = pointAt(ves, d), side = (i % 2 ? 1 : -1) * w * 0.33;
        oval(ctx, p.x - Math.sin(p.angle) * side, p.y + Math.cos(p.angle) * side, 2.2, 1.5, p.angle + i);
      }
      ctx.fill(); ctx.stroke();
    }
  }
  ctx.restore();
}

/** Where a vessel forks: a rounded knot in the vessel wall so the split reads as one vessel becoming two. */
function drawJunction(ctx: CanvasRenderingContext2D, s: State, v: VesselId) {
  const q = pointAt(VESSELS[v], forkAt(v));
  const sib = routesOf(entryOf(v)).find((r) => r !== v)!;
  const w = Math.max(vesselWidth(s, v), vesselWidth(s, sib)) * VESSEL_DRAW;
  ctx.save();
  ctx.fillStyle = C.ink; ctx.beginPath(); ctx.arc(q.x, q.y, w / 2 + 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e6c2b6'; ctx.beginPath(); ctx.arc(q.x, q.y, w / 2 + 6.5, 0, Math.PI * 2); ctx.fill();
  const hp = hatchPattern(ctx);
  if (hp) { ctx.globalAlpha = 0.45; ctx.fillStyle = hp; ctx.fill(); ctx.globalAlpha = 1; }
  ctx.fillStyle = 'rgba(35,26,20,0.55)'; ctx.beginPath(); ctx.arc(q.x, q.y, w / 2 + 0.6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#efd2c6'; ctx.beginPath(); ctx.arc(q.x, q.y, w / 2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f2ddd2'; ctx.beginPath(); ctx.arc(q.x, q.y, w * 0.28, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

/** The heart at rest, at the origin: great vessels, auricles, chambers, coronary arteries and veins,
 *  fat along the grooves. Drawn once into the organ image; the beat scales it. */
function drawHeartBody(ctx: CanvasRenderingContext2D) {
  ctx.save(); ctx.scale(1.15, 1.15);
  const ink = (w = 2.2) => { ctx.strokeStyle = C.ink; ctx.lineWidth = w; ctx.stroke(); };
  // seen from the front: the right atrium bulging on the viewer's left, the apex down to the viewer's right
  const heart = () => {
    ctx.beginPath(); ctx.moveTo(-58, -66);
    ctx.bezierCurveTo(-92, -58, -100, -8, -84, 28);       // the right atrium's border
    ctx.bezierCurveTo(-66, 70, -12, 92, 46, 100);          // the lower (diaphragmatic) border, to the apex
    ctx.bezierCurveTo(66, 102, 74, 92, 76, 76);             // the apex
    ctx.bezierCurveTo(92, 34, 90, -22, 66, -56);            // the left ventricle's border
    ctx.bezierCurveTo(44, -80, 6, -78, -20, -72);           // the top, under the great vessels
    ctx.bezierCurveTo(-34, -70, -46, -70, -58, -66); ctx.closePath();
  };
  const tube = (pts: [number, number][], w: number, fill: string, shine = 0.3) => {
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const path = () => { ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length - 1; i++) { const [x, y] = pts[i], [nx, ny] = pts[i + 1]; ctx.quadraticCurveTo(x, y, (x + nx) / 2, (y + ny) / 2); } const l = pts[pts.length - 1]; ctx.lineTo(l[0], l[1]); };
    path(); ctx.strokeStyle = C.ink; ctx.lineWidth = w + 4; ctx.stroke();
    path(); ctx.strokeStyle = fill; ctx.lineWidth = w; ctx.stroke();
    ctx.save(); ctx.translate(-w * 0.18, -w * 0.12); path(); ctx.strokeStyle = `rgba(255,255,255,${shine})`; ctx.lineWidth = w * 0.22; ctx.stroke(); ctx.restore();
  };
  const lumen = (x: number, y: number, rw: number, a = 0) => { ctx.fillStyle = 'rgba(40,12,12,0.6)'; ctx.beginPath(); ctx.ellipse(x, y, rw, rw * 0.38, a, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = C.ink; ctx.lineWidth = 1.6; ctx.stroke(); };
  // behind the heart: the superior vena cava (blue) up the viewer's left, the descending aorta behind
  tube([[-54, -60], [-56, -110], [-54, -150]], 20, '#4f6fae'); lumen(-54, -150, 9);
  // the aortic arch: up from the middle, over to the viewer's right and down behind, with its three branches
  tube([[30, -60], [36, -100], [54, -112]], 13, '#a83a34', 0.2); // (the left pulmonary artery's partner, behind)
  for (const [x, top] of [[-28, -160], [-8, -166], [12, -160]] as const) { tube([[x, -126], [x - 2, top]], 9, '#b8433a'); lumen(x - 2, top, 4.5); }
  // the pulmonary arteries (deoxygenated blood, blue) pass under the arch, so they go in first
  tube([[20, -96], [-4, -102], [-30, -98]], 12, '#5a78b4'); tube([[22, -98], [52, -96], [70, -88]], 12, '#5a78b4');
  tube([[-22, -64], [-26, -112], [-6, -136], [26, -132], [44, -106], [48, -70]], 24, '#b8433a');
  // the pulmonary trunk out of the right ventricle, in front
  tube([[8, -50], [16, -86], [22, -100]], 21, '#5a78b4');
  // the auricles: ear-like flaps of the atria, the right one against the aorta, the left beside the pulmonary trunk
  ctx.fillStyle = '#c0574e';
  ctx.beginPath(); ctx.moveTo(-50, -66); ctx.bezierCurveTo(-46, -92, -20, -94, -16, -76); ctx.bezierCurveTo(-24, -70, -36, -64, -50, -66); ctx.fill(); ink(2);
  ctx.beginPath(); ctx.moveTo(40, -70); ctx.bezierCurveTo(56, -86, 78, -78, 74, -58); ctx.bezierCurveTo(62, -60, 50, -62, 40, -70); ctx.fill(); ink(2);
  // the body, lit from the upper left
  const g = ctx.createRadialGradient(-38, -36, 8, 4, 10, 125);
  g.addColorStop(0, '#e89a8c'); g.addColorStop(0.55, C.heart); g.addColorStop(1, C.heartDark);
  heart(); ctx.fillStyle = g; ctx.fill();
  ctx.save(); heart(); ctx.clip();
  // the right atrium, a shade darker and duskier, then the right ventricle across the front
  ctx.fillStyle = 'rgba(110,40,60,0.16)'; ctx.beginPath(); ctx.ellipse(-72, -12, 34, 60, 0.1, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,210,200,0.13)'; ctx.beginPath(); ctx.ellipse(-14, 18, 54, 62, -0.3, 0, Math.PI * 2); ctx.fill();
  // the left ventricle, thicker, a deeper red towards the apex
  ctx.fillStyle = 'rgba(120,20,20,0.16)'; ctx.beginPath(); ctx.ellipse(58, 30, 30, 62, -0.25, 0, Math.PI * 2); ctx.fill();
  // fat in the grooves: the coronary sulcus across the top, the anterior interventricular groove down to the apex
  ctx.lineCap = 'round';
  const sulcus = () => { ctx.beginPath(); ctx.moveTo(-60, -44); ctx.bezierCurveTo(-30, -60, 20, -62, 70, -46); };
  const groove = () => { ctx.beginPath(); ctx.moveTo(26, -60); ctx.bezierCurveTo(24, -10, 40, 50, 66, 94); };
  ctx.strokeStyle = 'rgba(248,222,150,0.8)'; ctx.lineWidth = 11; sulcus(); ctx.stroke(); groove(); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,245,210,0.55)'; ctx.lineWidth = 4; sulcus(); ctx.stroke(); groove(); ctx.stroke();
  // the coronary arteries in the grooves, branching over the ventricles; cardiac veins (blue) beside them
  const branch = (x: number, y: number, a: number, len: number, w: number, d: number, col: string) => {
    const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len;
    ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + Math.cos(a + 0.35) * len * 0.5, y + Math.sin(a + 0.35) * len * 0.5, x2, y2); ctx.stroke();
    if (d > 0) { branch(x2, y2, a - 0.55, len * 0.66, w * 0.7, d - 1, col); branch(x2, y2, a + 0.45, len * 0.62, w * 0.7, d - 1, col); }
  };
  ctx.strokeStyle = '#a01c26'; ctx.lineWidth = 3.4; groove(); ctx.stroke(); // the left anterior descending
  ctx.beginPath(); ctx.moveTo(-14, -56); ctx.bezierCurveTo(-46, -50, -74, -30, -80, 4); ctx.stroke(); // the right coronary
  for (const [x, y, a] of [[24, -30, 2.4], [28, 10, 2.5], [38, 46, 2.6], [26, -16, 0.5], [32, 24, 0.6], [46, 60, 0.5], [-56, -38, 1.8], [-74, -12, 1.4]] as const) branch(x, y, a, 24, 2.2, 2, '#a01c26');
  ctx.globalAlpha = 0.85; ctx.strokeStyle = '#3a5a9a'; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.moveTo(34, -58); ctx.bezierCurveTo(32, -8, 48, 50, 74, 90); ctx.stroke(); // the great cardiac vein
  for (const [x, y, a] of [[34, -20, 0.5], [40, 30, 0.6], [-40, 20, 1.2]] as const) branch(x, y, a, 22, 1.8, 1, '#3a5a9a');
  ctx.globalAlpha = 1;
  // muscle: faint curved fibres sweeping towards the apex
  ctx.strokeStyle = 'rgba(90,20,20,0.12)'; ctx.lineWidth = 1.2;
  for (let k = -5; k <= 5; k++) { ctx.beginPath(); ctx.moveTo(-70 + k * 14, -40); ctx.bezierCurveTo(-40 + k * 12, 10, 10 + k * 8, 60, 70, 96); ctx.stroke(); }
  ctx.restore();
  heart(); ink(3);
  // a wet sheen on the upper left
  ctx.fillStyle = 'rgba(255,255,255,0.38)'; ctx.beginPath(); ctx.ellipse(-54, -30, 10, 22, -0.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.beginPath(); ctx.ellipse(12, 2, 6, 14, -0.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// ── Organ images: each organ's still drawing is made once and reused every frame ──
/** How much of an organ's own colour shows through its ink (the paper's engravings are paler). */
const ORGAN_WASH = 0.62;
/** Give the inked organ body: light falling from the upper left (a soft glow there, a deepening towards the lower
 *  right), and a sheen near its top-left edge, over the organ only. */
function sculpt(img: HTMLCanvasElement, px: number, rx: number, ry: number) {
  const g = img.getContext('2d')!, s = img.width, c = s / 2, R = Math.max(rx, ry) * px * 1.15;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-atop';
  const shade = g.createRadialGradient(c - R * 0.45, c - R * 0.5, R * 0.05, c - R * 0.1, c - R * 0.1, R * 1.55);
  shade.addColorStop(0, 'rgba(255,250,240,0.34)'); shade.addColorStop(0.35, 'rgba(255,244,232,0.08)');
  shade.addColorStop(0.7, 'rgba(90,30,30,0.10)'); shade.addColorStop(1, 'rgba(60,18,22,0.34)');
  g.fillStyle = shade; g.fillRect(0, 0, s, s);
  // warmth deepens the colour a little where the wash is thin
  g.globalCompositeOperation = 'source-atop'; g.globalAlpha = 0.07; g.fillStyle = 'rgb(200,70,60)'; g.fillRect(0, 0, s, s);
  g.restore();
}
/** A soft shadow under the organ, cast down and to the right onto the paper. */
function castShadow(img: HTMLCanvasElement, px: number) {
  const s = img.width, copy = document.createElement('canvas'); copy.width = copy.height = s;
  copy.getContext('2d')!.drawImage(img, 0, 0);
  const g = img.getContext('2d')!;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, s, s);
  g.shadowColor = 'rgba(70,45,30,0.32)'; g.shadowBlur = 16 * px; g.shadowOffsetX = 7 * px; g.shadowOffsetY = 10 * px;
  g.drawImage(copy, 0, 0);
  g.restore();
}
const ORGAN_HALF = ORGAN_SPAN / 2; // map units around the organ's centre that the image covers
// organ images made so far (the current organ, and one made ahead of time)
interface OrganSet { img: HTMLCanvasElement; red: HTMLCanvasElement; grey?: HTMLCanvasElement; bruise?: HTMLCanvasElement; heal?: HTMLCanvasElement; lesion?: HTMLCanvasElement; necro?: HTMLCanvasElement; px: number; L: LevelDef; /** How far above its centre its drawing reaches, in map units at its footprint's size. */ top: number; /** Made from its painted picture. */ art: boolean }
const ORGANS = new Map<string, OrganSet>();
/** How far above the centre of an organ's picture its topmost ink lies (read from a small copy of it). */
function topOf(img: HTMLCanvasElement): number {
  const n = 96, c = document.createElement('canvas'); c.width = c.height = n;
  const g = c.getContext('2d', { willReadFrequently: true })!; g.drawImage(img, 0, 0, n, n);
  const d = g.getImageData(0, 0, n, n).data;
  for (let i = 3; i < d.length; i += 4) if (d[i] > 70) return ORGAN_HALF * (1 - (2 * Math.floor((i >> 2) / n)) / n);
  return 0;
}
function organImages(px: number, L: LevelDef = LEVEL) {
  const m = L.map, key = organCacheKey(L.id, m.rx, m.ry, px);
  const have = ORGANS.get(key);
  if (have && have.art === organPainted(L.id)) return have;
  if (ORGANS.size >= 2) ORGANS.delete(ORGANS.keys().next().value!);
  const size = Math.ceil(ORGAN_HALF * 2 * px);
  const img = document.createElement('canvas'); img.width = img.height = size;
  const x = img.getContext('2d')!; x.scale(px, px);
  const c = { x: ORGAN_HALF, y: ORGAN_HALF };
  const art = drawOrganPicture(x, L.id, c.x, c.y); // (its painted picture; the drawings in code stand in for one that is not there)
  if (art) { /* already in ink and watercolour, with its own light */ }
  else if (L.id === 'heart') { x.translate(c.x, c.y); drawHeartBody(x); }
  else if (L.id === 'lungs') drawLungs(x, c, 1, 0);
  else if (L.id === 'liver') drawLiver(x, c, m.rx, m.ry, 1, 0);
  else if (L.id === 'spleen') drawSpleen(x, c, m.rx, m.ry, 1, 0);
  else if (L.id === 'marrow') drawMarrow(x, c, m.rx, m.ry, 1, 0);
  else if (L.id === 'stomach') drawStomach(x, c, m.rx, m.ry, 1, 0);
  else if (L.id === 'lymphnode') drawLymphNode(x, c, m.rx, m.ry, 1, 0);
  else if (L.id === 'skin') drawSkin(x, c, m.rx, m.ry, 1, 0);
  else if (L.id === 'eye') drawEye(x, c, m.rx, m.ry, 1, 0);
  else if (L.id === 'knee') drawKnee(x, c, m.rx, m.ry, 1, 0);
  else drawKidney(x, c, m.rx, m.ry, 1, 0);
  // darker organs are lifted to a common lightness, so none is solid cross-hatching
  if (!art) { inkify(img, { px, form: 44, level: 0.3, wash: ORGAN_WASH }); sculpt(img, px, L.map.rx, L.map.ry); }
  // a red copy of the same shape, laid over it when the organ is hit
  const red = document.createElement('canvas'); red.width = red.height = size;
  const r = red.getContext('2d')!; r.drawImage(img, 0, 0); r.globalCompositeOperation = 'source-atop'; r.fillStyle = 'rgb(255,60,50)'; r.fillRect(0, 0, size, size);
  const top = topOf(img);
  castShadow(img, px);
  const made: OrganSet = { img, red, px, L, top, art };
  ORGANS.set(key, made);
  return made;
}

/** The organ's condition layers, each the organ's own shape, made the first time it is needed: drained of colour
 *  (failing), bruised with seeded dark patches of damaged tissue, and a pale green wash for recovery. */
function conditionLayer(set: OrganSet, kind: 'grey' | 'bruise' | 'heal' | 'lesion' | 'necro'): HTMLCanvasElement {
  const have = set[kind];
  if (have) return have;
  const { img, px, L } = set, size = img.width;
  const c = document.createElement('canvas'); c.width = c.height = size;
  const x = c.getContext('2d')!;
  x.drawImage(img, 0, 0);
  if (kind === 'grey') {
    // the colour drained out and a little darker: the tissue is failing
    x.globalCompositeOperation = 'saturation'; x.fillStyle = '#808080'; x.fillRect(0, 0, size, size);
    x.globalCompositeOperation = 'multiply'; x.fillStyle = 'rgb(196,188,180)'; x.fillRect(0, 0, size, size);
  } else if (kind === 'bruise') {
    // seeded patches of damaged tissue: dark plum washes with a ragged inked edge, inside the organ's own outline
    x.globalCompositeOperation = 'source-atop';
    const R = seeded(L.id.length * 131 + 7), m = L.map;
    x.scale(px, px);
    for (let i = 0; i < 9; i++) {
      const a = R() * Math.PI * 2, d = 0.15 + R() * 0.7, cx = ORGAN_HALF + Math.cos(a) * m.rx * d, cy = ORGAN_HALF + Math.sin(a) * m.ry * d, r = 26 + R() * 34;
      const g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
      g.addColorStop(0, 'rgba(70,18,40,0.62)'); g.addColorStop(0.6, 'rgba(96,30,50,0.4)'); g.addColorStop(1, 'rgba(96,30,50,0)');
      x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.fill();
      x.strokeStyle = 'rgba(40,14,22,0.45)'; x.lineWidth = 1.2; x.beginPath();
      for (let k = 0; k <= 14; k++) { const b = (k / 14) * Math.PI * 2, rr = r * (0.55 + R() * 0.2); k ? x.lineTo(cx + Math.cos(b) * rr, cy + Math.sin(b) * rr) : x.moveTo(cx + Math.cos(b) * rr, cy + Math.sin(b) * rr); }
      x.stroke();
    }
  } else if (kind === 'lesion') {
    // the first signs: inflamed patches pooled at seeded places, each a red flush with a darker ragged rim and a few
    // pinpoint bleeds round it, and fine fissures starting between them
    x.globalCompositeOperation = 'source-atop';
    const R = seeded(L.id.length * 211 + 3), m = L.map;
    x.scale(px, px); x.lineCap = 'round'; x.lineJoin = 'round';
    for (let i = 0; i < 12; i++) {
      const a = R() * Math.PI * 2, d = 0.12 + R() * 0.78, cx = ORGAN_HALF + Math.cos(a) * m.rx * d, cy = ORGAN_HALF + Math.sin(a) * m.ry * d, r = 17 + R() * 28;
      const g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
      g.addColorStop(0, 'rgba(204,44,46,0.6)'); g.addColorStop(0.55, 'rgba(196,52,50,0.34)'); g.addColorStop(1, 'rgba(196,52,50,0)');
      x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.fill();
      x.strokeStyle = 'rgba(120,22,30,0.5)'; x.lineWidth = 1; x.beginPath();
      for (let k = 0; k <= 16; k++) { const b = (k / 16) * Math.PI * 2, rr = r * (0.5 + R() * 0.22); k ? x.lineTo(cx + Math.cos(b) * rr, cy + Math.sin(b) * rr) : x.moveTo(cx + Math.cos(b) * rr, cy + Math.sin(b) * rr); }
      x.closePath(); x.stroke();
      x.fillStyle = 'rgba(112,16,26,0.8)';
      for (let k = 0; k < 6; k++) { const b = R() * Math.PI * 2, rr = r * (0.3 + R() * 0.75); x.beginPath(); x.arc(cx + Math.cos(b) * rr, cy + Math.sin(b) * rr, 1.1 + R() * 1.5, 0, Math.PI * 2); x.fill(); }
    }
    x.strokeStyle = 'rgba(52,20,20,0.6)'; x.lineWidth = 1.3;
    for (let i = 0; i < 6; i++) {
      let a = R() * Math.PI * 2, px0 = ORGAN_HALF + Math.cos(a) * m.rx * (0.15 + R() * 0.6), py0 = ORGAN_HALF + Math.sin(a) * m.ry * (0.15 + R() * 0.6);
      x.beginPath(); x.moveTo(px0, py0);
      for (let j = 0; j < 5; j++) { a += (R() - 0.5) * 1.1; px0 += Math.cos(a) * (7 + R() * 8); py0 += Math.sin(a) * (7 + R() * 8); x.lineTo(px0, py0); }
      x.stroke();
    }
  } else if (kind === 'necro') {
    // dying tissue: slate-violet blotches with a pale sloughing margin and dark stipple, and deep fissures across it
    x.globalCompositeOperation = 'source-atop';
    const R = seeded(L.id.length * 173 + 29), m = L.map;
    x.scale(px, px); x.lineCap = 'round'; x.lineJoin = 'round';
    for (let i = 0; i < 9; i++) {
      const a = R() * Math.PI * 2, d = 0.1 + R() * 0.72, cx = ORGAN_HALF + Math.cos(a) * m.rx * d, cy = ORGAN_HALF + Math.sin(a) * m.ry * d, r = 22 + R() * 34;
      const g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
      g.addColorStop(0, 'rgba(36,24,38,0.86)'); g.addColorStop(0.62, 'rgba(62,36,54,0.6)'); g.addColorStop(1, 'rgba(62,36,54,0)');
      x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.fill();
      x.strokeStyle = 'rgba(232,220,196,0.55)'; x.lineWidth = 2.2; x.beginPath();
      for (let k = 0; k <= 14; k++) { const b = (k / 14) * Math.PI * 2, rr = r * (0.66 + R() * 0.2); k ? x.lineTo(cx + Math.cos(b) * rr, cy + Math.sin(b) * rr) : x.moveTo(cx + Math.cos(b) * rr, cy + Math.sin(b) * rr); }
      x.closePath(); x.stroke();
      x.fillStyle = 'rgba(20,12,18,0.75)';
      for (let k = 0; k < 10; k++) { const b = R() * Math.PI * 2, rr = r * R() * 0.6; x.beginPath(); x.arc(cx + Math.cos(b) * rr, cy + Math.sin(b) * rr, 0.9 + R() * 1.3, 0, Math.PI * 2); x.fill(); }
    }
    for (let i = 0; i < 8; i++) {
      let a = (i / 8) * Math.PI * 2 + R() * 0.7, px0 = ORGAN_HALF + Math.cos(a) * m.rx * (0.08 + R() * 0.3), py0 = ORGAN_HALF + Math.sin(a) * m.ry * (0.08 + R() * 0.3);
      const pts: [number, number][] = [[px0, py0]];
      for (let j = 0; j < 7; j++) { a += (R() - 0.5) * 0.9; px0 += Math.cos(a) * m.rx * 0.09; py0 += Math.sin(a) * m.ry * 0.09; pts.push([px0, py0]); }
      for (const [style, lw, off] of [['rgba(238,226,204,0.5)', 1.6, 1.3], ['rgba(24,14,14,0.85)', 2.4, 0]] as const) {
        x.strokeStyle = style; x.lineWidth = lw; x.beginPath();
        pts.forEach(([qx, qy], j) => (j ? x.lineTo(qx + off, qy + off) : x.moveTo(qx + off, qy + off))); x.stroke();
      }
    }
  } else {
    x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgb(170,220,140)'; x.fillRect(0, 0, size, size);
  }
  x.globalCompositeOperation = 'destination-in'; x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(img, 0, 0);
  set[kind] = c;
  return c;
}

/** For the 3D prototype: the organ's inked drawing (transparent around it, covering `half` map units each side of
 *  the organ's centre). */
export const organArt = (L: LevelDef, px = 2) => ({ img: organImages(px, L).img, half: ORGAN_HALF });

let lastPx = 1;
/** In a moment when the browser has nothing to do, or `within` this many milliseconds if it never has one (Safari does
 *  not say when it is idle: a little later). */
const whenIdle = (f: (left?: IdleDeadline) => void, within?: number) => { if ('requestIdleCallback' in window) window.requestIdleCallback(f, within ? { timeout: within } : undefined); else setTimeout(f, within ? 60 : 200); };
/** Ink an organ's drawing ahead of time, so opening it later doesn't pause for it. */
export function prepareOrgan(index: number) {
  const L = LEVELS[index];
  if (!L || typeof document === 'undefined') return;
  whenIdle(() => { organImages(lastPx, L); });
}

/** Every picture a wave will ask for, a job each: its pathogens as they are and struck (a boss moves through 64
 *  drawings), then the player's cells. `scale`: device pixels to a map unit in the wave; `fig`: how much larger the
 *  figures are drawn there. */
export function waveArt(ctx: CanvasRenderingContext2D, types: PathogenType[], units: Unit[], scale: number, fig: number): (() => void)[] {
  const jobs: (() => void)[] = [];
  // (a little over: a boss breathes, the camera leans in)
  const job = (z: number, f: () => void) => { const k = scale * fig * z * 1.06; jobs.push(() => { ctx.setTransform(k, 0, 0, k, 0, 0); f(); }); };
  for (const type of types) {
    const z = shownSize(type), k = artScale(type), at = (t: number, hit: number) => job(z, () => drawPathogen(ctx, type, 0, 0, 0, hit, k, t));
    if (CONFIG.pathogens[type].boss) { for (const t of painted(type) ? [0] : BOSS_MOMENTS) at(t, 0); continue; }
    if (type === 'infected' && !painted(type)) for (let i = 0; i < 24; i++) { at((i * Math.PI) / 24, 0); at((i * Math.PI) / 24, 0.1); }
    else { at(0, 0); at(0, 0.1); }
    if (type === 'virus') for (const hit of [0, 0.1]) job(z, () => drawVirusCore(ctx, 0, 0, 0, hit, k));
  }
  for (const u of units) for (let i = 0; i < 12; i++) {
    const t = i * CELL_STEP;
    if (u === 'white') for (const hit of [0, 0.1]) job(CELL_SHOW, () => drawWhiteCell(ctx, 0, 0, hit, t, 1.6));
    else if (u === 'neutrophil') job(CELL_SHOW, () => drawNeutrophil(ctx, 0, 0, 20, t));
    else if (u === 'basophil') job(CELL_SHOW, () => drawBasophil(ctx, 0, 0, 19, t));
    else if (u === 'lymphocyte') job(CELL_SHOW, () => drawLymphocyte(ctx, 0, 0, 18, t));
    else job(CELL_SHOW, () => drawMastCell(ctx, 0, 0, 23, t));
  }
  return jobs;
}
/** The coming wave's pictures are inked while the player builds, one in each idle moment: inked as they are first
 *  needed, a boss's alone would cost most of a frame five times a second through the first quarter of its wave. */
let artFor = '', artLeft: (() => void)[] = [], artGoing = false;
function artAhead(dens: number, coming: { types: PathogenType[]; units: Unit[] }) {
  const to = vp.ahead ?? vp.to, sig = `${to.scale.toFixed(3)}:${dens.toFixed(2)}:${coming.types.join()}:${coming.units.join()}`;
  if (sig === artFor) return;
  artFor = sig;
  const c = document.createElement('canvas'); c.width = c.height = 1;
  artLeft = waveArt(c.getContext('2d')!, coming.types, coming.units, dens * to.scale, figureScale(to.scale));
  if (!artGoing) { artGoing = true; whenIdle(nextArt, 400); }
}
function nextArt(left?: IdleDeadline) {
  // (as many as there is time for, one at least; those that are there already cost nothing)
  for (let cost = 0; artLeft.length && (!cost || (left?.timeRemaining() ?? 0) > cost * 1.5);) {
    const n = inkedSoFar, t0 = performance.now();
    artLeft.shift()!();
    if (inkedSoFar !== n) cost = Math.max(cost, performance.now() - t0, 0.1);
  }
  if (artLeft.length) whenIdle(nextArt, 400); else artGoing = false;
}

/** The heart's beat as it is drawn: how far the ventricles have contracted (`c`), the atria's squeeze just before
 *  them, the great vessels swelling as the blood is driven out, and the quiver of a failing heart. */
interface Beat { c: number; atrial: number; eject: number; tremor: number; t: number }
/** Draw the organ from its image, scaled by its breath, with the hit flash over it. `beat` (0 to 1, the heart's
 *  contraction): drawn row by row so the base, where the great vessels join, stays put while the lower part draws up
 *  and narrows, most at the apex. */
function drawOrganImage(ctx: CanvasRenderingContext2D, scale: number, kick: number, beat: Beat | null = null, cond?: Condition, heal = 0) {
  // the image is made at the on-screen scale (rounded to a half, so resizing only rebuilds it at each step),
  // and never more than 4096 pixels across
  const m = ctx.getTransform(), px = organImageScale(Math.hypot(m.a, m.b));
  lastPx = px;
  const set = organImages(px), { img, red } = set, c = LEVEL.map.center;
  ctx.save(); ctx.translate(c.x, c.y); ctx.scale(scale, scale);
  const moving = !!beat && (beat.c > 0.002 || beat.atrial > 0.002 || beat.eject > 0.002 || beat.tremor > 0.002);
  const put = (im: HTMLCanvasElement) => (moving ? beatRows(ctx, im, beat!) : ctx.drawImage(im, -ORGAN_HALF, -ORGAN_HALF, ORGAN_HALF * 2, ORGAN_HALF * 2));
  put(img);
  // its condition, on the organ itself, one state after another as its health goes: inflamed patches, then bruised
  // tissue, then tissue dying, the colour draining out; and an inflamed red flush over all
  if (cond && cond.inflame > 0.01) { ctx.globalAlpha = Math.min(1, cond.inflame * 1.5); put(conditionLayer(set, 'lesion')); }
  if (cond && cond.damage > 0.01) { ctx.globalAlpha = Math.min(1, cond.damage * 1.1); put(conditionLayer(set, 'bruise')); }
  if (cond && cond.irregular > 0.01) { ctx.globalAlpha = Math.min(1, cond.irregular * 1.5); put(conditionLayer(set, 'necro')); }
  if (cond && cond.grey > 0.01) { ctx.globalAlpha = cond.grey * 0.75; put(conditionLayer(set, 'grey')); }
  const flush = Math.max(kick * 0.42, (cond?.inflame ?? 0) * 0.2);
  if (flush > 0.005) { ctx.globalAlpha = flush; put(red); }
  if (heal > 0.01) { ctx.globalAlpha = heal * 0.45; put(conditionLayer(set, 'heal')); }
  ctx.restore();
}
/** Where the heart's base is (organ units from its centre; above it nothing moves), how far it is to the apex, and
 *  how much the apex draws up and the lower heart narrows at full contraction. */
const HEART_BEAT = { base: -84, span: 200, lift: 13, narrow: 0.062, twist: 5, rows: 40 };
function beatRows(ctx: CanvasRenderingContext2D, im: HTMLCanvasElement, b: Beat) {
  const B = HEART_BEAT, S = im.width, k = S / (ORGAN_HALF * 2), c = b.c;
  const u = (y: number) => Math.min(1.25, Math.max(0, (y - B.base) / B.span));
  const Y = (y: number) => y - c * B.lift * Math.pow(u(y), 1.2);
  // above the base, all at once: the atria draw in a little as they empty into the ventricles, and the great vessels
  // swell and lift as the blood is driven up into them
  const top = B.base + ORGAN_HALF, aw = 1 - 0.03 * b.atrial + 0.024 * b.eject, up = 2.4 * b.eject;
  ctx.drawImage(im, 0, 0, S, top * k, -ORGAN_HALF * aw, -ORGAN_HALF - up, ORGAN_HALF * 2 * aw, top + up);
  const step = (ORGAN_HALF - B.base) / B.rows;
  for (let i = 0; i < B.rows; i++) {
    const y0 = B.base + i * step, y1 = y0 + step, um = u((y0 + y1) / 2);
    // the ventricles fill out as the atria squeeze, then narrow as they contract, wringing a little to one side;
    // a failing heart quivers
    const sx = 1 - c * B.narrow * um + 0.016 * b.atrial * Math.sin(Math.PI * Math.min(1, um)), w = ORGAN_HALF * 2 * sx;
    const side = -c * B.twist * um * um + (b.tremor > 0 ? b.tremor * 1.5 * um * Math.sin(b.t * 41 + i * 0.83) : 0);
    const d0 = Y(y0), d1 = Y(y1);
    ctx.drawImage(im, 0, (y0 + ORGAN_HALF) * k, S, step * k, -w / 2 + side, d0, w, d1 - d0 + 0.6);
  }
}
/** With reduced motion, a hit shows as the organ's outline flushing red for a moment (nothing moves). */
function organOutline(ctx: CanvasRenderingContext2D, kick: number) {
  const m = ctx.getTransform(), { red } = organImages(organImageScale(Math.hypot(m.a, m.b))), c = LEVEL.map.center, h = ORGAN_HALF * 1.045;
  ctx.save(); ctx.globalAlpha = Math.min(1, kick * 1.2); ctx.drawImage(red, c.x - h, c.y - h, h * 2, h * 2); ctx.restore();
}

// ── Combat feedback (see sim's Fx): drawn from game-time effects, so they pause and speed up with the game ──
/** Under the pathogens: leak traces and ripples on the vessels they came up, IgA tethers, and the slowed mark. */
function drawFxUnder(ctx: CanvasRenderingContext2D, s: State) {
  const still = motion.reduced;
  for (const b of s.fx.breaches) {
    const v = VESSELS[b.vessel];
    if (!v) continue;
    const from = Math.max(0, v.length - Math.min(280, v.length * 0.32)), fade = 1 - b.t / b.dur;
    const along = (a: number, z: number) => { ctx.beginPath(); let first = true; for (let d = a; d <= z + 0.1; d += 8) { const q = pointAt(v, Math.min(d, v.length)); if (first) { ctx.moveTo(q.x, q.y); first = false; } else ctx.lineTo(q.x, q.y); } };
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    // the trace: red ink along the last stretch, fading slowly, with a row of small blots so it reads without colour
    along(from, v.length); ctx.strokeStyle = `rgba(176,30,36,${0.55 * Math.pow(fade, 0.6)})`; ctx.lineWidth = 6; ctx.setLineDash([16, 7]); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = `rgba(110,20,25,${0.7 * Math.pow(fade, 0.6)})`;
    for (let d = from + 20; d < v.length - 10; d += 46) { const q = pointAt(v, d); ctx.beginPath(); ctx.arc(q.x, q.y, 3.4, 0, Math.PI * 2); ctx.fill(); }
    // the ripple: a band of red ink running down the stretch into the organ (still: the whole stretch lit at once)
    if (b.ripple < FX.breachRipple) {
      const k = b.ripple / FX.breachRipple, w = vesselWidth(s, b.vessel) + 10;
      if (still) { along(from, v.length); ctx.strokeStyle = `rgba(200,32,42,${0.55 * (1 - k)})`; ctx.lineWidth = w; ctx.stroke(); }
      else {
        const head = from + (v.length - from) * (1 - Math.pow(1 - k, 2)), tail = Math.max(from, head - 80);
        along(tail, head); ctx.strokeStyle = `rgba(200,32,42,${0.75 * (1 - k * 0.6)})`; ctx.lineWidth = w; ctx.stroke();
        along(tail, head); ctx.strokeStyle = `rgba(110,20,25,${0.8 * (1 - k * 0.6)})`; ctx.lineWidth = 2.5; ctx.stroke();
      }
    }
    // several leaks combined on this route: how many, at the stretch's outer end, for as long as the trace is seen
    if (b.n > 1) { const q = pointAt(v, from); ctx.globalAlpha = Math.pow(fade, 0.6); mapWord(ctx, `×${b.n}`, q.x, q.y - 22, INK_RED, 20); }
    ctx.restore();
  }
  for (const x of capped(s.fx.tethers, cap().fx)) {
    const p = s.pathogens.find((q) => q.id === x.pid && q.hp > 0);
    if (p) { const q = shownPos(p); x.tx = q.x; x.ty = q.y; }
    if (x.via) continue; // (a strand from one pathogen to another lies over them both: `drawSilk`)
    const k = x.t / x.dur, dx = x.tx - x.x, dy = x.ty - x.y, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len;
    // an elastic ink line, coiled like a spring: it twangs as it stretches after the pathogen (the coils pull out
    // flatter as it goes), then fades; with reduced motion it just fades where it is
    const twang = still ? 0 : Math.sin(x.t * 26) * Math.exp(-x.t * 6) * Math.min(24, len * 0.12);
    const coils = Math.max(4, Math.round(len / 16)), amp = still ? 3.5 : 4.5 * (1 - k * 0.7);
    ctx.save(); ctx.globalAlpha = Math.pow(1 - k, 1.2); ctx.strokeStyle = INKC; ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath();
    for (let i = 0; i <= coils * 8; i++) {
      const u = i / (coils * 8), bow = Math.sin(Math.PI * u) * twang, w = Math.sin(u * coils * Math.PI * 2) * amp * Math.sin(Math.PI * u);
      const px = x.x + dx * u + nx * (bow + w), py = x.y + dy * u + ny * (bow + w);
      i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
    ctx.stroke();
    ctx.fillStyle = INKC; ctx.beginPath(); ctx.arc(x.tx, x.ty, 3.2, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}
/** IgA's silk, over what it holds: the strands its later forms spin on from the pathogen they strike to those close by,
 *  each with a bead of mucus where it sticks, and the web the Widow throws about the catch. */
function drawSilk(ctx: CanvasRenderingContext2D, s: State) {
  const still = motion.reduced, silk = (path: () => void, w: number) => { path(); ctx.strokeStyle = 'rgba(16,72,70,0.9)'; ctx.lineWidth = w + 2; ctx.stroke(); ctx.strokeStyle = '#eafff8'; ctx.lineWidth = w; ctx.stroke(); };
  for (const x of capped(s.fx.tethers, cap().fx)) {
    if ((x.lv ?? 1) < 2) continue;
    const from = x.via ? s.pathogens.find((q) => q.id === x.via && q.hp > 0) : undefined;
    if (from) { const q = shownPos(from); x.x = q.x; x.y = q.y; }
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.globalAlpha = Math.min(1, 1.6 * Math.pow(1 - x.t / x.dur, 1.2));
    if (x.via) {
      // it runs out from the one that was struck, sagging, and sticks
      const u = still ? 1 : Math.min(1, x.t / 0.12), ex = x.x + (x.tx - x.x) * u, ey = x.y + (x.ty - x.y) * u, sag = 7 + (still ? 0 : Math.sin(x.t * 22) * Math.exp(-x.t * 5) * 6);
      silk(() => { ctx.beginPath(); ctx.moveTo(x.x, x.y); ctx.quadraticCurveTo((x.x + ex) / 2, (x.y + ey) / 2 + sag, ex, ey); }, 1.7);
      ctx.fillStyle = '#eafff8'; ctx.strokeStyle = 'rgba(16,72,70,0.9)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(ex, ey, 3.6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else if ((x.lv ?? 1) >= 3) {
      // six spokes and two rounds of silk about the catch, opening as it is caught
      const wr = 27 * (still ? 1 : Math.min(1, x.t / 0.16)), at = (i: number, f: number) => { const a = (i / 6) * Math.PI * 2 + 0.3; return [x.tx + Math.cos(a) * wr * f, x.ty + Math.sin(a) * wr * f] as const; };
      silk(() => {
        ctx.beginPath();
        for (let i = 0; i < 6; i++) { ctx.moveTo(x.tx, x.ty); ctx.lineTo(...at(i, 1)); }
        for (const f of [0.5, 0.92]) for (let i = 0; i <= 6; i++) { if (i) ctx.quadraticCurveTo(...at(i - 0.5, f * 0.78), ...at(i, f)); else ctx.moveTo(...at(0, f)); }
      }, 1.2);
    }
    ctx.restore();
  }
}
/** A slowed pathogen's mark, for as long as the slow lasts: a little coiled spring of ink beneath it. */
function slowMark(ctx: CanvasRenderingContext2D, x: number, y: number, boss: boolean) {
  const z = boss ? 1.7 : 1.25, w = 30 * z, top = y + (boss ? 54 : 26), loops = 4;
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.translate(x, top);
  const coil = keptPath(`coil:${z}`, (p) => { for (let i = 0; i <= 56; i++) { const u = i / 56, a = u * loops * Math.PI * 2, px = -w / 2 + u * w + Math.sin(a) * 4 * z, py = -Math.cos(a) * 4.5 * z; if (i) p.lineTo(px, py); else p.moveTo(px, py); } });
  ctx.strokeStyle = 'rgba(242,233,212,0.9)'; ctx.lineWidth = 5; ctx.stroke(coil); // a paper halo, so it reads on the vessel
  ctx.strokeStyle = '#1e4a2e'; ctx.lineWidth = 2.2; ctx.stroke(coil);
  ctx.restore();
}
/** A basophil's mark: a broken ring of brush strokes round the pathogen (it turns slowly), swelling for a moment each
 *  time a hit is made stronger by it. */
function markRing(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, id: number, pulse: number, t: number) {
  const R = seeded(id * 31 + 7), n = 7, rot = motion.reduced ? 0 : t * 0.6, k = pulse / FX.markPulse;
  ctx.save(); ctx.strokeStyle = '#3a2a8a'; ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const a0 = rot + (i / n) * Math.PI * 2 + R() * 0.2, a1 = a0 + (Math.PI * 2 / n) * (0.5 + R() * 0.15);
    ctx.lineWidth = (2.2 + R() * 2.2) * (1 + k * 0.9); ctx.globalAlpha = 0.9;
    ctx.beginPath(); ctx.arc(x, y, r + (motion.reduced ? 2 : 6) * k + (R() - 0.5) * 2, a0, a1); ctx.stroke();
  }
  if (k > 0) { ctx.globalAlpha = 0.5 * k; ctx.lineWidth = 1.5; ctx.setLineDash([3, 5]); ctx.beginPath(); ctx.arc(x, y, r + 12, 0, Math.PI * 2); ctx.stroke(); }
  ctx.restore();
}
/** Between waves: where the next wave comes in, a small inked tag on each vessel's mouth with the kinds it brings and
 *  how many (what the wave hint says in words, shown where it will happen). */
let previewKey = '', previewSpawns: Spawn[] = [], previewNew: VesselId[] = [];
/** The entries the next wave comes up that nothing guards (worked out again when the nodes change). */
let bareKey = '', bare: VesselId[] = [];
/** Whether there is a coming wave to show on the map (a duel shows its shared outbreak; the AI's is drawn up only when
 *  the wave starts), and what it brings, worked out again when it changes. */
function previewing(s: State): boolean {
  if (s.phase !== 'prep' || (s.attack && !s.plan) || s.wave > totalWaves(s)) return false;
  const key = `${s.level}:${s.wave}:${s.stage}:${s.vary}:${s.perks.mode}:${s.plan ? JSON.stringify(s.plan) : ''}`;
  if (key !== previewKey) {
    previewKey = key; previewSpawns = s.plan ?? waveSpawns(s.wave, s.level, s.stage, s.perks.mode, s.vary);
    // the entries that were quiet in the wave before and bring pathogens now (none on a first wave, or in a duel)
    const entries = (sp: Spawn[]) => [...new Set(sp.filter((x) => VESSELS[x.vessel]).map((x) => entryOf(x.vessel)))];
    previewNew = s.plan || s.wave <= 1 ? [] : newVessels(entries(waveSpawns(s.wave - 1, s.level, s.stage, s.perks.mode, s.vary)), entries(previewSpawns));
  }
  return true;
}
/** Between waves, the vessels that stay quiet in the coming one are washed back into the paper (under the organ and the
 *  sites, which stand on them). A quiet branch of an active trunk is left alone: they share the stem. */
function drawQuietVessels(ctx: CanvasRenderingContext2D, s: State) {
  if (!previewing(s)) return;
  const entries = new Set<VesselId>();
  for (const sp of previewSpawns) if (VESSELS[sp.vessel]) entries.add(entryOf(sp.vessel));
  if (!entries.size) return;
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(240,231,211,0.5)';
  for (const v of VESSEL_IDS) if (!entries.has(entryOf(v))) { ctx.lineWidth = vesselWidth(s, v) * VESSEL_DRAW + 8; course(ctx, VESSELS[v]); ctx.stroke(); }
  ctx.restore();
}
/** Between waves, the routes themselves: the vessels the next wave comes up carry chevrons flowing towards the organ
 *  (still with reduced motion). Read from the wave's own spawns, so it is right whatever the shuffle. */
function drawRoutes(ctx: CanvasRenderingContext2D, t: number) {
  const active = new Set<VesselId>();
  for (const sp of previewSpawns) if (VESSELS[sp.vessel]) active.add(sp.vessel);
  if (!active.size) return;
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const flow = motion.reduced ? 0 : (t * 34) % 44;
  for (const v of active) {
    const ves = VESSELS[v], from = Math.min(ves.length * 0.5, Math.max(30, Math.min(...previewSpawns.filter((x) => x.vessel === v).map((x) => x.pos ?? 0)) + 30)), to = Math.min(ves.length - 60, from + 440);
    for (let d = from + flow; d < to; d += 44) {
      const q = pointAt(ves, d), k = (d - from) / Math.max(1, to - from), a = Math.min(1, k * 6) * Math.min(1, (1 - k) * 2.5) * 0.95;
      ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(q.angle); ctx.globalAlpha = a;
      ctx.strokeStyle = '#fbf3e2'; ctx.lineWidth = 7.5; ctx.beginPath(); ctx.moveTo(-7, -9); ctx.lineTo(5, 0); ctx.lineTo(-7, 9); ctx.stroke();
      ctx.strokeStyle = INK_RED; ctx.lineWidth = 3.6; ctx.beginPath(); ctx.moveTo(-7, -9); ctx.lineTo(5, 0); ctx.lineTo(-7, 9); ctx.stroke();
      ctx.restore();
    }
  }
  ctx.restore();
}
/** The labels of the wave to come, laid out once for each wave, view and change of what guards the vessels. */
interface WaveLabel { box: Box; mouth: { x: number; y: number }; row: LabelRow; w: number; danger: boolean; fresh: boolean; /** Some of them come in capsules. */ caps: boolean;
  /** The vessel it speaks for, as it enters the map; `first`: the label that carries the vessel's inflammation badge. */ entry: VesselId; first: boolean }
/** What each vessel's state adds to the coming wave (src/placement.ts: the same sum the wave is made with), worked out
 *  again when the wave or the nodes on the vessels change. */
const flowLot = once<Record<VesselId, Projection>>();
const waveLot = once<WaveLabel[]>();
function layWaveLabels(ctx: CanvasRenderingContext2D, s: State): WaveLabel[] {
  const groups = new Map<string, { vessel: VesselId; pos: number; kinds: Map<PathogenType, number>; caps: boolean }>();
  for (const sp of previewSpawns) {
    if (!VESSELS[sp.vessel]) continue;
    const k = `${entryOf(sp.vessel)}:${Math.round((sp.pos ?? 0) / 60)}`, g = groups.get(k) ?? { vessel: sp.vessel, pos: sp.pos ?? 0, kinds: new Map(), caps: false };
    g.kinds.set(sp.type, (g.kinds.get(sp.type) ?? 0) + 1); if (sp.capsule) g.caps = true; groups.set(k, g);
  }
  // some waves (more on harder difficulties) keep what is coming hidden: only the vessels are marked
  const hide = waveHidden(s), labels = [...groups.values()].map((g) => {
    const danger = bare.includes(entryOf(g.vessel)), ves = VESSELS[g.vessel], mouth = pointAt(ves, Math.min(ves.length - 40, Math.max(70, g.pos + 70)));
    const row = layKinds(ctx, hide ? [] : [...g.kinds].slice(0, 3).map(([type, n]) => ({ type, n }))), w = (hide ? 52 : row.w) + (danger ? 24 : 0);
    return { mouth, row, w, danger, fresh: previewNew.includes(entryOf(g.vessel)), caps: g.caps, entry: entryOf(g.vessel), first: false, pos: g.pos };
  });
  // (a vessel's badge hangs on the label nearest its mouth)
  for (const e of new Set(labels.map((l) => l.entry))) labels.filter((l) => l.entry === e).sort((a, b) => a.pos - b.pos)[0].first = true;
  // (off the nodes, and off an inflamed vessel's seal and the percentage beside it)
  const boxes = layLabels(labels.map((l) => ({ at: l.mouth, w: l.w, h: LABEL.h })), [...nodeRooms(s), ...sealRooms(s, Math.max(1, label))]);
  return labels.map((l, i) => ({ ...l, box: boxes[i] }));
}
/** Where on the map the tags of the wave to come are, for the notes laid over it to keep clear of. */
let waveBoxes: Box[] = [];
export const waveTags = (s: State): Box[] => (previewing(s) ? waveBoxes : []);
function drawWavePreview(ctx: CanvasRenderingContext2D, s: State, t: number) {
  if (!previewing(s)) return;
  drawRoutes(ctx, t);
  const bk = `${previewKey}:${s.nodes.map((n) => `${n.site}${n.type}${n.level ?? 1}`).join()}`;
  if (bk !== bareKey) { bareKey = bk; bare = unguarded(s, previewSpawns); }
  const bob = motion.reduced ? 0 : Math.sin(t * 2) * 2;
  const counts = countsOf(s), hide = waveHidden(s), lot = waveLot(`${labelKey()}${previewKey}:${hide}:${bare.join()}:${ENTRY_IDS.map((e) => inflammationOf(counts[e] ?? 0)[0]).join('')}`, () => layWaveLabels(ctx, s)); waveBoxes = lot.map((l) => l.box);
  const flow = flowLot(`${previewKey}:${Object.values(counts).join()}:${s.overCarry ? Object.values(s.overCarry).join() : ''}`, () => projected(s));
  for (const l of lot) {
    const { box, w } = l, h = LABEL.h;
    pointer(ctx, { ...box, y: box.y + bob }, l.mouth);
    ctx.save(); ctx.translate(box.x, box.y + bob); ctx.scale(label, label);
    inkTag(ctx, 0, 0, w, h, l.danger ? 'rgba(220,110,100,0.9)' : 'rgba(242,233,212,0.95)', 8);
    // a vessel that was quiet last wave: a small red flag on its label
    if (l.fresh) {
      ctx.fillStyle = INK_RED; ctx.beginPath(); ctx.roundRect(-7, -13, 44, 19, 5); ctx.fill();
      ctx.save(); ctx.fillStyle = '#fbf3e2'; ctx.font = 'bold 13px Palatino, Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('NEW', 15, -3); ctx.restore();
    }
    // capsules come up this vessel: one hangs on the corner of its label (the card says what opens them)
    if (l.caps) { ctx.save(); ctx.translate(w - 1, 1); ctx.scale(0.64, 0.64); ctx.beginPath(); ctx.ellipse(0, 0, 30, 21, -0.5, 0, Math.PI * 2); ctx.fillStyle = '#f6efd6'; ctx.fill(); capsuleCoat(ctx, 0, 0, -0.5, true, 0); ctx.rotate(-0.5); ctx.beginPath(); ctx.roundRect(-16, -7.5, 32, 15, 7.5); ctx.fillStyle = INK_RED; ctx.fill(); ctx.restore(); }
    if (l.danger) {
      // nothing guards this vessel: a red ring that pulses (steady with reduced motion) and a warning mark
      ctx.save(); ctx.strokeStyle = INK_RED; ctx.lineWidth = 3; ctx.globalAlpha = motion.reduced ? 1 : 0.55 + 0.45 * Math.sin(t * 6);
      ctx.beginPath(); ctx.roundRect(-4, -4, w + 8, h + 8, 10); ctx.stroke(); ctx.restore();
      inkText(ctx, '!', w - 14, h / 2 + 10, INK_RED, 32);
    }
    // an inflamed vessel: what its state adds to these, hung under the label's corner with the state's sign (the label's
    // own figures are the wave as scheduled, so the two are read as a sum and nothing is counted twice)
    const fl = l.first ? flow[l.entry] : null;
    if (fl?.pct) {
      const st = inflammationOf(fl.nodes) as 'inflamed' | 'severe', text = hide ? `+${fl.pct}%` : `+${fl.more}`;
      ctx.save(); ctx.font = `italic 700 17px Palatino, Georgia, serif`; const tw = ctx.measureText(text).width, bw = tw + 38, bx = w - bw + 10, by = h - 7;
      ctx.fillStyle = 'rgba(35,26,20,0.22)'; ctx.beginPath(); ctx.roundRect(bx + 2, by + 2.5, bw, 25, 6); ctx.fill();
      ctx.fillStyle = PAPERC; ctx.beginPath(); ctx.roundRect(bx, by, bw, 25, 6); ctx.fill(); ctx.fillStyle = `rgba(${INFLAMED[st].rgb},0.4)`; ctx.fill(); ctx.strokeStyle = INFLAMED[st].ink; ctx.lineWidth = 1.8; ctx.stroke();
      inflMark(ctx, bx + 14, by + 12.5, 9, st); ctx.fillStyle = INFLAMED[st].ink; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(text, bx + 27, by + 13.5); ctx.restore();
    }
    if (l.row.at.length) drawKinds(ctx, l.row, t);
    else {
      // hidden: three specks in a dashed ring, a question for what they are
      ctx.save(); ctx.translate(26, h / 2); ctx.scale(1.45, 1.45);
      ctx.strokeStyle = INKC; ctx.lineWidth = 1.5; ctx.setLineDash([3, 2.5]);
      ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = l.danger ? INK_RED : INKC;
      for (const [dx, dy, r] of [[-3.5, -2.5, 2.4], [3.2, -1.5, 2], [0, 3.8, 2.2]] as const) { ctx.beginPath(); ctx.arc(dx, dy, r, 0, Math.PI * 2); ctx.fill(); }
      ctx.restore();
    }
    ctx.restore();
  }
}

// ── A vessel passing from one state to another: said on the map beside its mouth for a couple of seconds, with the
// state's sign, while its walls swell with the new colour (placeArt.ts). Nothing to press, nothing held up. ──
interface CrossNote { entry: VesselId; title: string; body: string; state: Inflammation; good: boolean; at: number; key?: string; box?: Box; w?: number }
let crossNote: CrossNote | null = null;
const CROSS_FOR = 2.3;
/** Say it (main.ts, when the nodes on a vessel carry it over a threshold). `t`: the frame's clock. */
export function showCrossing(entry: VesselId, c: { title: string; body: string; state: Inflammation; good: boolean }, t: number) { crossNote = { entry, ...c, at: t }; pulseVessel(entry, c.state, t); }
/** A new game on screen: nothing of the last one's is left standing. */
export function clearCrossing() { crossNote = null; forgetPulses(); }
function drawCrossing(ctx: CanvasRenderingContext2D, s: State, t: number) {
  const c = crossNote; if (!c) return;
  const age = t - c.at; if (age > CROSS_FOR || age < 0 || !VESSELS[routesOf(c.entry)[0]]) { crossNote = null; return; }
  const H = 58, PAD = 13, ICON = 42, TITLE = '700 19px Palatino, Georgia, serif', BODY = 'italic 18px Palatino, Georgia, serif';
  if (c.key !== labelKey()) {
    ctx.save(); ctx.font = TITLE; const tw = ctx.measureText(c.title.toUpperCase()).width + c.title.length * 1.3; ctx.font = BODY; const bw = ctx.measureText(c.body).width; ctx.restore();
    c.w = Math.ceil(Math.max(tw, bw)) + ICON + PAD * 2 + 4; c.key = labelKey();
    c.box = layLabels([{ at: sealAt(c.entry), w: c.w, h: H }], nodeRooms(s), waveTags(s))[0];
  }
  const box = c.box!, w = c.w!, K = c.state === 'stable' ? { ink: '#2f6a66', rgb: '132,188,180' } : INFLAMED[c.state], a = Math.min(1, age / 0.16, (CROSS_FOR - age) / 0.45), rise = motion.reduced ? 0 : (1 - Math.min(1, age / 0.22)) * 7;
  ctx.save(); ctx.globalAlpha = Math.max(0, a); ctx.translate(box.x, box.y + rise); ctx.scale(label, label);
  inkTag(ctx, 0, 0, w, H, `rgba(${K.rgb},0.5)`, 9);
  ctx.strokeStyle = K.ink; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.roundRect(0, 0, w, H, 9); ctx.stroke();
  if (c.state === 'stable') {
    // settled: a quiet seal, a tick inside it
    const cx = PAD + 16, cy = H / 2;
    ctx.beginPath(); ctx.arc(cx, cy, 16, 0, Math.PI * 2); ctx.fillStyle = '#f6ecd6'; ctx.fill(); ctx.fillStyle = `rgba(${K.rgb},0.4)`; ctx.fill(); ctx.strokeStyle = INKC; ctx.lineWidth = 2; ctx.stroke();
    ctx.strokeStyle = K.ink; ctx.lineWidth = 3.4; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(cx - 7.5, cy + 0.5); ctx.lineTo(cx - 2, cy + 6); ctx.lineTo(cx + 8, cy - 6); ctx.stroke();
  } else inflMark(ctx, PAD + 16, H / 2, 16, c.state);
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = c.good ? '#2f5a2a' : K.ink; ctx.font = TITLE;
  ctx.letterSpacing = '1.3px'; ctx.fillText(c.title.toUpperCase(), PAD + ICON, 25); ctx.letterSpacing = '0px';
  ctx.fillStyle = INKC; ctx.font = BODY; ctx.fillText(c.body, PAD + ICON, 47);
  ctx.restore();
}

/** A fever: the map flushes warm from the edges in, strongest as it starts and fading as it ends, with heat rising
 *  off the organ (still with reduced motion: the flush alone). */
/** How strong the fever's tint is at the map's corners (it fades to nothing well before the middle). */
export const FEVER_TINT = 0.18;
function drawFever(ctx: CanvasRenderingContext2D, s: State, t: number) {
  if (s.feverT <= 0) return;
  const D = CONFIG.fever.dur, k = Math.min(1, (D - s.feverT) / 0.4) * Math.min(1, s.feverT / 0.8);
  ctx.save();
  // a faint warm tint at the map's edges only, so the fight in the middle stays clear
  onScreen(ctx, (sw, sh) => {
    const g = ctx.createRadialGradient(sw / 2, sh / 2, Math.min(sw, sh) * 0.45, sw / 2, sh / 2, Math.hypot(sw, sh) * 0.55);
    g.addColorStop(0, 'rgba(255,140,60,0)'); g.addColorStop(1, `rgba(220,80,30,${FEVER_TINT * k})`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, sw, sh);
  });
  if (!motion.reduced) {
    // heat rising: wavering inked strokes drifting up round the organ
    ctx.strokeStyle = `rgba(200,80,30,${0.25 * k})`; ctx.lineWidth = 2; ctx.lineCap = 'round';
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2, r = LEVEL.map.rx + 30, x = HEART.x + Math.cos(a) * r, y0 = HEART.y + Math.sin(a) * LEVEL.map.ry * 0.9, rise = ((t * 40 + i * 37) % 80);
      ctx.beginPath();
      for (let j = 0; j <= 10; j++) { const yy = y0 - rise - j * 4, xx = x + Math.sin(j * 0.9 + t * 5 + i) * 4; j ? ctx.lineTo(xx, yy) : ctx.moveTo(xx, yy); }
      ctx.stroke();
    }
  }
  ctx.restore();
}

/** Over the pathogens: neutrophils wrapping round what they engulf. A bacterium's ghost is held inside the closing
 *  outline as it shrinks away; a boss is gripped, then the outline slips off, torn, and it moves on. */
/** How each kind dies, over the ink splat: a bacterium bursts, its wall tearing into fragments in its Gram stain's
 *  colour (purple for thick-walled, pink for thin-walled), rods breaking in two; a virus's capsid shatters into
 *  shards and its spikes scatter; an infected cell collapses in a purple swirl. Still with reduced motion. */
function deathOf(ctx: CanvasRenderingContext2D, type: PathogenType, x: number, y: number, k: number, R: () => number, still: boolean) {
  const st = CONFIG.pathogens[type], e = still ? 0.6 : Math.min(1, k * 1.8), fade = 1 - k;
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.globalAlpha = fade;
  if (st.taxon) {
    const pos = st.taxon.gram === '+', fillC = pos ? '#8a5cc8' : '#e07a9a', dark = pos ? '#3a1e6a' : '#7a1e3a', persona = personaOf(type);
    if (persona === 'mob') {
      // the mob's bunch comes apart: its grapes roll away whole, each shrinking as it goes
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 + R() * 0.7, d = 5 + (20 + R() * 10) * e, rr = 5.6 * (1 - 0.55 * e), cx = x + Math.cos(a) * d, cy = y + Math.sin(a) * d * 0.85;
        ctx.fillStyle = fillC; ctx.strokeStyle = dark; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(cx, cy, rr, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.beginPath(); ctx.arc(cx - rr * 0.3, cy - rr * 0.35, rr * 0.3, 0, Math.PI * 2); ctx.fill();
        // (a short skid behind each, the way it rolled)
        ctx.strokeStyle = `rgba(42,30,24,${0.5 * fade})`; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * d * 0.45, y + Math.sin(a) * d * 0.4); ctx.lineTo(x + Math.cos(a) * d * 0.8, y + Math.sin(a) * d * 0.7); ctx.stroke();
      }
    } else if (persona === 'conga') {
      // the file comes unlinked: its beads drift apart along the line and go one after another
      const a = R() * Math.PI, n = 4;
      for (let i = 0; i < n; i++) {
        const off = (i - (n - 1) / 2) * (9 + 11 * e), cx = x + Math.cos(a) * off, cy = y + Math.sin(a) * off, gone = still ? 0 : Math.max(0, Math.min(1, (k - 0.2 - i * 0.14) / 0.25));
        if (gone < 1) { ctx.globalAlpha = fade * (1 - gone); ctx.fillStyle = fillC; ctx.strokeStyle = dark; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(cx, cy, 5.2 * (1 - 0.3 * gone), 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
        if (gone > 0) { ctx.globalAlpha = fade * (1 - gone) + 0.001; ctx.strokeStyle = dark; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(cx, cy, 5 + 9 * gone, 0, Math.PI * 2); ctx.stroke(); }
      }
      ctx.globalAlpha = fade;
    } else if (persona === 'tank') {
      // the coat gives way: its plates drop off and fall, and what was inside shrinks to nothing
      const coat = ARMOUR[type], pf = coat?.fill ?? '#e4d6b8', pe = coat?.edge ?? dark;
      ctx.fillStyle = fillC; ctx.strokeStyle = dark; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(x, y, 13 * (1 - e * 0.85), 9 * (1 - e * 0.85), 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = pf; ctx.strokeStyle = pe; ctx.lineWidth = 1.2;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.3, d = 15 + 14 * e, px = x + Math.cos(a) * d, py = y + Math.sin(a) * d * 0.8 + (still ? 0 : 26 * e * e);
        ctx.save(); ctx.translate(px, py); ctx.rotate(a + Math.PI / 2 + (still ? 0 : e * (i % 2 ? 2.2 : -2.2)));
        ctx.beginPath(); ctx.moveTo(-6, -2); ctx.quadraticCurveTo(0, -5, 6, -2); ctx.lineTo(5, 2); ctx.quadraticCurveTo(0, -0.5, -5, 2); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
      }
    } else if (st.taxon.shape === 'rod') {
      // the rod snaps in two, the halves tumbling apart
      for (const side of [-1, 1]) {
        const d = 10 + 18 * e, a = side * (0.4 + e * 1.2);
        ctx.save(); ctx.translate(x + side * d, y + side * d * 0.3); ctx.rotate(a);
        ctx.fillStyle = fillC; ctx.strokeStyle = dark; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.roundRect(-9, -5, 18, 10, 5); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(side * -9, -5); ctx.lineTo(side * -6, 0); ctx.lineTo(side * -9, 5); ctx.stroke(); // the torn end
        ctx.restore();
      }
    } else {
      // the coccus pops: its wall in curved shards flying out
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + R() * 0.4, d = 8 + 22 * e;
        ctx.fillStyle = fillC; ctx.strokeStyle = dark; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, 7, a - 0.6, a + 0.6); ctx.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, 3, a + 0.6, a - 0.6, true); ctx.closePath(); ctx.fill(); ctx.stroke();
      }
    }
    // its insides spilling: a few specks of its colour
    ctx.fillStyle = fillC; for (let i = 0; i < 8; i++) { const a = R() * Math.PI * 2, d = (6 + R() * 24) * e; ctx.beginPath(); ctx.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, 1.4 + R() * 1.6, 0, Math.PI * 2); ctx.fill(); }
  } else if (type === 'infected') {
    // a collapsing purple swirl
    ctx.strokeStyle = '#8a2ab8'; ctx.lineWidth = 2.4;
    ctx.beginPath(); for (let i = 0; i <= 40; i++) { const u = i / 40, a = u * Math.PI * 4 + k * 6, rr = 22 * (1 - u) * (1 - k * 0.6); i ? ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr) : ctx.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } ctx.stroke();
  } else {
    // a virus: the capsid shatters into shards, its spikes scattering
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.26, d = 4 + 20 * e, cx = x + Math.cos(a) * d, cy = y + Math.sin(a) * d, sp = still ? 0 : k * 3 * (i % 2 ? 1 : -1);
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(a + sp);
      ctx.fillStyle = '#a878d8'; ctx.strokeStyle = '#4a1e70'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(0, -5); ctx.lineTo(6, 4); ctx.lineTo(-6, 4); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
    ctx.strokeStyle = '#4a1e70'; ctx.lineWidth = 1.2; ctx.fillStyle = '#ff7ab8';
    for (let i = 0; i < 8; i++) { const a = R() * Math.PI * 2, d = (12 + R() * 20) * e, ex = x + Math.cos(a) * d, ey = y + Math.sin(a) * d; ctx.beginPath(); ctx.moveTo(ex, ey); ctx.lineTo(ex + Math.cos(a) * 4, ey + Math.sin(a) * 4); ctx.stroke(); ctx.beginPath(); ctx.arc(ex + Math.cos(a) * 5, ey + Math.sin(a) * 5, 1.6, 0, Math.PI * 2); ctx.fill(); }
  }
  ctx.restore();
}

/** What finished it, drawn over its death in that attack's own ink: IgM's arms springing apart, IgG's clean pierce,
 *  IgE's granules flung out, IgA's strands unravelling, complement's contents leaking from the pore, a white cell's
 *  bubble closing on what it swallowed, a burst's shock arc. `k`: 0 to 1 through the death. */
function killFlourish(ctx: CanvasRenderingContext2D, cause: Cause, x: number, y: number, k: number, R: () => number, still: boolean) {
  if (cause === 'other') return;
  const ink = CAUSE_INK[cause], e = still ? 0.7 : 1 - Math.pow(1 - Math.min(1, k * 1.7), 3), fade = Math.max(0, 1 - k);
  const n = Math.max(2, Math.round(7 * display.particles));
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.globalAlpha = fade;
  ctx.strokeStyle = `rgba(${ink},0.95)`; ctx.fillStyle = `rgba(${ink},0.9)`;
  if (cause === 'igm') {
    // the pentamer's five arms spring apart, each a small Y turning as it flies
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i / 5) * Math.PI * 2 + R() * 0.3, d = 9 + 26 * e;
      ctx.save(); ctx.translate(x + Math.cos(a) * d, y + Math.sin(a) * d); ctx.rotate(a + Math.PI / 2 + (still ? 0 : k * 3 * (i % 2 ? 1 : -1))); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, 5); ctx.lineTo(0, 0); ctx.lineTo(-3.6, -4.4); ctx.moveTo(0, 0); ctx.lineTo(3.6, -4.4); ctx.stroke(); ctx.restore();
    }
  } else if (cause === 'igg') {
    // one clean stroke through it, and a crisp ring where it went in
    const a = R() * Math.PI, len = 16 + 30 * e;
    ctx.lineWidth = 2.6 * fade + 0.6; ctx.beginPath(); ctx.moveTo(x - Math.cos(a) * len, y - Math.sin(a) * len); ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len); ctx.stroke();
    ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(x, y, 6 + 14 * e, 0, Math.PI * 2); ctx.stroke();
  } else if (cause === 'ige') {
    // granules flung out, each trailing a short streak
    for (let i = 0; i < n + 2; i++) {
      const a = R() * Math.PI * 2, far = (14 + R() * 26) * e, sz = 1.8 + R() * 1.8;
      ctx.lineWidth = sz * 0.7; ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * far * 0.55, y + Math.sin(a) * far * 0.55); ctx.lineTo(x + Math.cos(a) * far, y + Math.sin(a) * far); ctx.stroke();
      ctx.beginPath(); ctx.arc(x + Math.cos(a) * far, y + Math.sin(a) * far, sz, 0, Math.PI * 2); ctx.fill();
    }
  } else if (cause === 'iga') {
    // the binding strands let go, curling away
    ctx.lineWidth = 1.7;
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + R() * 0.8; ctx.beginPath();
      for (let j = 0; j <= 10; j++) { const u = j / 10, d = 6 + (30 * e) * u, w = Math.sin(u * 9 + i) * 4 * u, px = x + Math.cos(a) * d - Math.sin(a) * w, py = y + Math.sin(a) * d + Math.cos(a) * w; j ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
      ctx.stroke();
    }
  } else if (cause === 'cmp') {
    // lysed: its contents run out through the pore, to one side
    const a = R() * Math.PI * 2;
    for (let i = 0; i < n + 1; i++) { const b = a + (R() - 0.5) * 0.9, d = (8 + R() * 30) * e; ctx.beginPath(); ctx.ellipse(x + Math.cos(b) * d, y + Math.sin(b) * d, 2.6 * (1 - k * 0.5), 1.7, b, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = `rgba(35,26,20,${0.7 * fade})`; ctx.beginPath(); ctx.arc(x, y, 4.5 * (1 - e * 0.7), 0, Math.PI * 2); ctx.fill();
  } else if (cause === 'cell') {
    // swallowed: the bubble it was taken into closes to nothing, small bubbles rising off it
    ctx.lineWidth = 1.8; ctx.fillStyle = `rgba(190,225,245,${0.3 * fade})`;
    ctx.beginPath(); ctx.arc(x, y, 17 * (1 - e * 0.75), 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.lineWidth = 1;
    for (let i = 0; i < Math.max(2, n - 3); i++) { const px = x + (R() - 0.5) * 24, py = y - 4 - (10 + R() * 22) * e; ctx.beginPath(); ctx.arc(px, py, 1.6 + R() * 2, 0, Math.PI * 2); ctx.stroke(); }
  } else {
    // a burst's shock: a broken arc thrown out
    ctx.lineWidth = 2.6 * fade + 0.8; ctx.setLineDash([9, 7]);
    ctx.beginPath(); ctx.arc(x, y, 10 + 30 * e, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
  }
  ctx.restore();
}
/** Where things have just died: a stain of the ink that finished them, soaking away over a few seconds. */
function drawStains(ctx: CanvasRenderingContext2D, s: State) {
  const st = streakOf(s);
  if (!st.stains.length) return;
  ctx.save();
  for (const k of st.stains) {
    const age = s.time - k.t;
    if (age < 0 || age > 3.4) continue;
    const a = 0.26 * (1 - age / 3.4), R = seeded(Math.round(k.x * 3 + k.y * 7)), ink = CAUSE_INK[k.cause];
    ctx.fillStyle = `rgba(${ink},${a})`;
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.ellipse(k.x + (R() - 0.5) * 16, k.y + (R() - 0.5) * 12, 7 + R() * 8, 5 + R() * 5, R() * 3, 0, Math.PI * 2); ctx.fill(); }
  }
  ctx.restore();
}
/** The words for a run of kills (spectacle.ts), stamped beside where the run happened, off the vessels and the nodes, so
 *  they hide nothing that is still coming: engraved capitals between two short rules, the count under them, larger and
 *  redder the greater the run. */
const wordsLot = once<Box>();
const CASCADE_INK = ['#5a3a16', '#7a3416', '#8a2420', '#a3202a'], CASCADE_SIZE = [30, 34, 38, 42], WORDS_MOST = 640;
function drawCascade(ctx: CanvasRenderingContext2D, s: State) {
  const st = streakOf(s);
  stepStreak(st, s.time);
  const c = st.now;
  if (!c || s.phase !== 'combat') return;
  const k = Math.max(0, Math.min(1, (s.time - c.t0) / CALLOUT)), still = motion.reduced;
  const alpha = k < 0.08 ? k / 0.08 : k > 0.7 ? (1 - k) / 0.3 : 1, stamp = still ? 1 : 1 + 0.4 * Math.pow(1 - Math.min(1, k / 0.12), 2);
  const size = CASCADE_SIZE[c.tier] ?? 30, text = c.text.toUpperCase(), count = c.tag ?? `×${c.n}`;
  ctx.save(); ctx.globalAlpha = alpha; ctx.textAlign = 'center';
  ctx.font = `900 ${size}px Palatino, Georgia, serif`;
  const w = ctx.measureText(text).width, half = w / 2 + 28, big = Math.min(label, 1.4, WORDS_MOST / (2 * half));
  const box = wordsLot(`${waveKey(s)}${text}${count}${c.t0}`, () => layLabels([{ at: c, w: half * 2, h: size * (count ? 2.22 : 1.44) + 10 }], nodeRooms(s), [comboPlace(s)], big)[0]);
  ctx.translate(box.x + box.w / 2, box.y + (size * 0.98 + 5) * big - (still ? 0 : 12 * k)); ctx.scale(stamp * big, stamp * big);
  // a paper wash behind, two short rules and their ticks
  ctx.fillStyle = 'rgba(244,234,216,0.8)'; ctx.fillRect(-half, -size * 0.92, half * 2, size * 1.32);
  ctx.strokeStyle = INKC; ctx.lineWidth = 1.4;
  for (const dy of [-size * 0.98, size * 0.46]) { ctx.beginPath(); ctx.moveTo(-half + 8, dy); ctx.lineTo(half - 8, dy); ctx.stroke(); }
  // (a feat's words are ruled twice, in gold: they are for what was done, not for how many)
  if (c.feat) { ctx.strokeStyle = '#a07a1e'; ctx.lineWidth = 1.1; for (const dy of [-size * 0.98 - 4, size * 0.46 + 4]) { ctx.beginPath(); ctx.moveTo(-half + 22, dy); ctx.lineTo(half - 22, dy); ctx.stroke(); } ctx.strokeStyle = INKC; }
  ctx.lineJoin = 'round'; ctx.strokeStyle = PAPERC; ctx.lineWidth = 6; ctx.strokeText(text, 0, 0);
  ctx.fillStyle = c.feat ? '#6b4a10' : CASCADE_INK[c.tier] ?? INKC; ctx.fillText(text, 0, 0);
  if (!count) { ctx.restore(); return; }
  // the count, on a small slip hung from the lower rule
  ctx.font = `900 ${Math.round(size * 0.62)}px Palatino, Georgia, serif`;
  const cw = ctx.measureText(count).width + 18;
  ctx.fillStyle = 'rgba(244,234,216,0.95)'; ctx.fillRect(-cw / 2, size * 0.5, cw, size * 0.74);
  ctx.strokeStyle = INKC; ctx.lineWidth = 1.2; ctx.strokeRect(-cw / 2, size * 0.5, cw, size * 0.74);
  ctx.fillStyle = INKC; ctx.fillText(count, 0, size * 1.06);
  ctx.restore();
}
/** A living cell's way of going: it stretches along its way and gathers again, lobes of its rim reaching ahead and
 *  drawing back in turn (still with reduced motion). `body` draws the cell itself. */
function amoeboid(ctx: CanvasRenderingContext2D, x: number, y: number, ang: number, r: number, t: number, lobes: number, body: () => void, shape?: { reach: number; sx: number; sy: number }, toward = ang) {
  if (motion.reduced) { body(); return; }
  const w = Math.sin(t * 5.2), w2 = Math.sin(t * 3.1);
  ctx.save();
  ctx.fillStyle = 'rgba(226,238,246,0.96)'; ctx.strokeStyle = INKC; ctx.lineWidth = 2.3;
  for (let i = 0; i < lobes; i++) {
    const beat = Math.sin(t * 4.3 + i * 2.1), a = ang + (i - (lobes - 1) / 2) * 0.8 + w2 * 0.2, reach = r * (0.7 + 0.34 * Math.max(0, beat));
    ctx.beginPath(); ctx.arc(x + Math.cos(a) * reach, y + Math.sin(a) * reach, r * (0.32 + 0.1 * beat), 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  // (its manner, src/combatFeel.ts: a long foot put out towards what it is after, the body drawn out or gathered)
  if (shape && shape.reach > 0) {
    const d = r * (0.8 + shape.reach), fr = r * (0.26 + 0.1 * shape.reach);
    ctx.beginPath(); ctx.moveTo(x + Math.cos(toward + 1.2) * r * 0.5, y + Math.sin(toward + 1.2) * r * 0.5);
    ctx.quadraticCurveTo(x + Math.cos(toward + 0.25) * d * 0.9, y + Math.sin(toward + 0.25) * d * 0.9, x + Math.cos(toward) * (d + fr), y + Math.sin(toward) * (d + fr));
    ctx.quadraticCurveTo(x + Math.cos(toward - 0.25) * d * 0.9, y + Math.sin(toward - 0.25) * d * 0.9, x + Math.cos(toward - 1.2) * r * 0.5, y + Math.sin(toward - 1.2) * r * 0.5);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  ctx.translate(x, y); ctx.rotate(ang); ctx.scale((1 + 0.1 * w) * (shape?.sx ?? 1), (1 - 0.08 * w) * (shape?.sy ?? 1)); ctx.rotate(-ang); ctx.translate(-x, -y);
  body();
  ctx.restore();
}
/** What a white cell is about (src/combatFeel.ts), read from the game: how near the nearest pathogen is and which
 *  way, and how long since something was engulfed or destroyed by a cell right beside it. */
function cellMood(s: State, q: { x: number; y: number }, hp: number, shown: readonly { x: number; y: number }[]) {
  let ahead = Infinity, toward = 0;
  for (const p of shown) { const d = Math.hypot(p.x - q.x, p.y - q.y); if (d < ahead) { ahead = d; toward = Math.atan2(p.y - q.y, p.x - q.x); } }
  let sinceMeal = Infinity;
  for (const e of s.fx.engulfs) if (e.t < MEAL_FOR && Math.hypot(e.x - q.x, e.y - q.y) < 48) sinceMeal = Math.min(sinceMeal, e.t);
  for (const r of s.rings) if (r.kind === 'pop' && r.how?.by === 'cell' && r.t < MEAL_FOR && Math.hypot(r.x - q.x, r.y - q.y) < 48) sinceMeal = Math.min(sinceMeal, r.t);
  const mood = moodOf({ ahead, sinceMeal, hp });
  return { mood, shape: moodShape(mood), toward };
}
/** The fight's weight on the picture: the edges of the window darken a little through an organ's waves, most in its
 *  last (screen effects off, or reduced motion, leave it out). */
function drawTension(ctx: CanvasRenderingContext2D, s: State) {
  if (!display.screenEffects || s.phase !== 'combat') return;
  const total = Math.max(2, totalWaves(s)), k = Math.max(0, Math.min(1, (s.wave - 1) / (total - 1))), a = 0.05 + 0.15 * k;
  onScreen(ctx, (sw, sh) => {
    const g = ctx.createRadialGradient(sw / 2, sh / 2, Math.min(sw, sh) * 0.42, sw / 2, sh / 2, Math.hypot(sw, sh) * 0.56);
    g.addColorStop(0, 'rgba(46,14,18,0)'); g.addColorStop(1, `rgba(46,14,18,${a})`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, sw, sh);
  });
}

/** A line in its own ink on a paper halo, so it reads on a vessel as it does on the tissue: `path` lays it down. */
function inked(ctx: CanvasRenderingContext2D, path: () => void, ink: string, w: number) {
  path(); ctx.strokeStyle = 'rgba(242,233,212,0.85)'; ctx.lineWidth = w + 2.4; ctx.stroke();
  ctx.strokeStyle = ink; ctx.lineWidth = w; ctx.stroke();
}
/** How much bigger a node's attacks are drawn at each level. */
const LEVEL_SCALE = [1, 1.25, 1.5];
/** Under the pathogens: interferon's ripples rolling out through its field, and IgD's sparks running along its threads
 *  to the nodes it strengthens (both left out with reduced motion: the field's wash and the threads still show); the
 *  Conductor of War's beat rolling out to every node it sets off (with reduced motion, its edge alone, fading). */
function drawStrikesUnder(ctx: CanvasRenderingContext2D, s: State) {
  for (const x of capped(s.fx.strikes, cap().strikes)) {
    if (motion.reduced && x.kind !== 'beat') continue;
    const k = x.t / x.dur;
    if (x.kind === 'beat') {
      const R = x.r ?? 420, r = motion.reduced ? R : 44 + (R - 44) * (1 - Math.pow(1 - k, 1.7));
      ctx.save(); ctx.lineCap = 'round';
      // (a paper halo, a line in dark gold ink, and a beaded round inside it: it crosses tissue and vessels alike)
      for (const [style, w, back] of [['rgba(250,240,212,0.8)', 11, 0], ['#8a5f14', 5, 0], ['#f0c860', 2.2, 0], ['#8a5f14', 4.4, 20]] as const) {
        if (r - back <= 10) continue;
        ctx.globalAlpha = Math.min(1, 1.5 * Math.pow(1 - k, 0.9)); ctx.strokeStyle = style; ctx.lineWidth = w; ctx.setLineDash(back ? [0.1, 17] : []);
        ctx.beginPath(); ctx.arc(x.x, x.y, r - back, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.restore();
    } else if (x.kind === 'ripple') {
      const r = (x.r ?? 150) * (0.15 + 0.85 * k);
      ctx.save(); ctx.strokeStyle = NODE_COLORS.ifn.dark; ctx.globalAlpha = 0.45 * (1 - k); ctx.lineWidth = 2.4 * LEVEL_SCALE[(x.lv ?? 1) - 1]; ctx.setLineDash([10, 8]);
      ctx.beginPath(); ctx.arc(x.x, x.y, r, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    } else if (x.kind === 'spark') {
      const px = x.x + (x.tx - x.x) * k, py = x.y + (x.ty - x.y) * k, sz = 9 * LEVEL_SCALE[(x.lv ?? 1) - 1];
      ctx.save(); ctx.globalAlpha = 0.9 * (1 - k * 0.5);
      const g = ctx.createRadialGradient(px, py, 0, px, py, sz); g.addColorStop(0, 'rgba(255,230,150,1)'); g.addColorStop(1, 'rgba(200,146,42,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(px, py, sz, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#c8922a'; ctx.beginPath(); ctx.arc(px, py, 2.6, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
  }
}
/** Over the pathogens: where each node struck. IgM's five arms clamp shut on its target (its antibody has five); IgG's
 *  sight locks on, blue and bright for a strong match, grey for a poor one, with a thin sight-line from the node; IgE
 *  strikes with a jagged bolt and a shock ring; complement's marks stud what it has hit with protein tags, and the fourth punches a pore.
 *  What the later forms learn: an IgG's sight closes on what it keeps hitting, and its last word strikes it out with two
 *  strokes of the pen; an IgE's hit bursts in a ring of embers; interferon's cordon shuts round a virus it holds.
 *  With reduced motion each is a still mark that fades. */
function drawStrikesOver(ctx: CanvasRenderingContext2D, s: State, t: number) {
  const still = motion.reduced;
  for (const x of capped(s.fx.strikes, cap().strikes)) {
    if (x.kind === 'ripple' || x.kind === 'spark' || x.kind === 'beat') continue;
    const p = x.pid ? s.pathogens.find((q) => q.id === x.pid && q.hp > 0) : undefined;
    if (p) { const q = shownPos(p); x.tx = q.x; x.ty = q.y; }
    const k = x.t / x.dur, fade = 1 - k, boss = !!(p && CONFIG.pathogens[p.type].boss), z = (boss ? 2.2 : 1) * LEVEL_SCALE[(x.lv ?? 1) - 1];
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (x.kind === 'clamp') {
      // IgM's net: its five arms, one antibody, flung round the target as an inked pentagon that draws tight about it,
      // a small Y at each corner, binding what it catches (its middle left open, so what it holds is still seen)
      const col = NODE_COLORS.igm, tight = still ? 1 : 1 - Math.pow(1 - Math.min(1, k / 0.45), 3), spin = still ? 0 : (1 - tight) * 1.2;
      const r = (40 - 14 * tight) * z, corners = Array.from({ length: 5 }, (_, i) => { const a = -Math.PI / 2 + spin + (i / 5) * Math.PI * 2; return [x.tx + Math.cos(a) * r, x.ty + Math.sin(a) * r, a] as const; });
      ctx.globalAlpha = Math.min(1, fade * 1.7);
      // the net: its rim, and its spokes part of the way in, a paper halo under the ink so it reads on the vessel
      for (const [style, w] of [['rgba(242,233,212,0.8)', 4 * Math.sqrt(z)], [col.dark, 1.8 * Math.sqrt(z)]] as const) {
        ctx.strokeStyle = style; ctx.lineWidth = w;
        ctx.beginPath(); corners.forEach(([cx, cy], i) => (i ? ctx.lineTo(cx, cy) : ctx.moveTo(cx, cy))); ctx.closePath();
        for (const [cx, cy] of corners) { ctx.moveTo(cx, cy); ctx.lineTo(cx + (x.tx - cx) * 0.36, cy + (x.ty - cy) * 0.36); }
        ctx.stroke();
      }
      if ((x.lv ?? 1) >= 3) {
        // The Citadel's net lands as two rings, one inside the other: an outer wall closing a beat behind the inner
        const late = still ? 1 : 1 - Math.pow(1 - Math.min(1, Math.max(0, k - 0.12) / 0.5), 3), r2 = (54 - 18 * late) * z;
        ctx.strokeStyle = col.dark; ctx.lineWidth = 1.5 * Math.sqrt(z); ctx.setLineDash([7, 4]);
        ctx.beginPath(); for (let i = 0; i <= 5; i++) { const a = Math.PI / 2 - spin + (i / 5) * Math.PI * 2, px = x.tx + Math.cos(a) * r2, py = x.ty + Math.sin(a) * r2; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); } ctx.stroke(); ctx.setLineDash([]);
      }
      // a small Y antibody at each corner, pointing in
      for (const [cx, cy, a] of corners) {
        ctx.save(); ctx.translate(cx, cy); ctx.rotate(a - Math.PI / 2); ctx.scale(z * 0.9, z * 0.9);
        ctx.strokeStyle = col.dark; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, 5); ctx.lineTo(0, 0); ctx.lineTo(-3.5, -4); ctx.moveTo(0, 0); ctx.lineTo(3.5, -4); ctx.stroke();
        ctx.fillStyle = col.base; ctx.beginPath(); ctx.arc(0, 5, 1.8, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    } else if (x.kind === 'sight') {
      const col = x.good ? '#1e5fa8' : 'rgba(90,80,75,0.85)';
      // the sight-line, gone almost at once
      ctx.globalAlpha = Math.max(0, 1 - k * 2.2) * (x.good ? 0.7 : 0.4); ctx.strokeStyle = col; ctx.lineWidth = x.good ? 1.6 : 1.1; ctx.setLineDash([2, 4]);
      ctx.beginPath(); ctx.moveTo(x.x, x.y); ctx.lineTo(x.tx, x.ty); ctx.stroke(); ctx.setLineDash([]);
      // the crosshair, closing in as it locks
      // (zeroing in, it closes a little more with every hit in a row, and a second ring shows once it can close no more)
      const row = Math.min(1, Math.max(0, (x.row ?? 1) - 1) / (CONFIG.evolve.igg.max / CONFIG.evolve.igg.per));
      const r = (still ? 12 : 12 + 8 * Math.max(0, 1 - k * 3)) * z * (1 - 0.34 * row);
      ctx.globalAlpha = fade; ctx.strokeStyle = col; ctx.lineWidth = (x.good ? 2.2 : 1.5) + row;
      ctx.beginPath(); ctx.arc(x.tx, x.ty, r, 0, Math.PI * 2); ctx.stroke();
      if (row >= 1) { ctx.lineWidth = 1.1; ctx.beginPath(); ctx.arc(x.tx, x.ty, r * 1.45, 0, Math.PI * 2); ctx.stroke(); }
      for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2; ctx.beginPath(); ctx.moveTo(x.tx + Math.cos(a) * (r - 4), x.ty + Math.sin(a) * (r - 4)); ctx.lineTo(x.tx + Math.cos(a) * (r + 5 * z), x.ty + Math.sin(a) * (r + 5 * z)); ctx.stroke(); }
      if ((x.lv ?? 1) >= 3) {
        // The Last Word ends its strike with a full stop: a blot of ink where it landed, with a few spatters
        const blot = still ? 1 : Math.min(1, k / 0.16), R = seeded(x.nodeId * 31 + x.pid * 7);
        ctx.fillStyle = x.good ? '#16467e' : 'rgba(70,62,58,0.9)'; ctx.beginPath(); ctx.arc(x.tx, x.ty, 4.6 * blot * Math.sqrt(z), 0, Math.PI * 2); ctx.fill();
        for (let i = 0; i < 5; i++) { const a = R() * Math.PI * 2, d = (8 + R() * 9) * blot * z; ctx.beginPath(); ctx.arc(x.tx + Math.cos(a) * d, x.ty + Math.sin(a) * d, 0.9 + R() * 1.1, 0, Math.PI * 2); ctx.fill(); }
      }
    } else if (x.kind === 'bolt') {
      const col = NODE_COLORS.ige.dark, R = seeded(x.nodeId * 977 + x.pid * 31), dx = x.tx - x.x, dy = x.ty - x.y, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len;
      const pts: [number, number][] = [[x.x, x.y]];
      if (!still) for (let i = 1; i < 8; i++) { const u = i / 8, j = (i % 2 ? 1 : -1) * (8 + R() * 12) * Math.sin(Math.PI * u); pts.push([x.x + dx * u + nx * j, x.y + dy * u + ny * j]); } // a zig-zag, widest mid-way
      pts.push([x.tx, x.ty]);
      const path = () => { ctx.beginPath(); pts.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py))); };
      ctx.globalAlpha = Math.max(0, 1 - k * 1.4);
      path(); ctx.strokeStyle = 'rgba(255,220,235,0.9)'; ctx.lineWidth = 6 * z; ctx.stroke();
      path(); ctx.strokeStyle = col; ctx.lineWidth = 3 * z * (1 - k * 0.5); ctx.stroke();
      if ((x.lv ?? 1) >= 3 && !still) {
        // The Calamity's bolt forks: two lesser branches leave it part of the way along and die in the tissue
        for (const [u0, sgn] of [[0.38, 1], [0.62, -1]] as const) {
          const bx = x.x + dx * u0, by = x.y + dy * u0, blen = len * (0.22 + R() * 0.1), ba = Math.atan2(dy, dx) + sgn * (0.55 + R() * 0.3);
          ctx.beginPath(); ctx.moveTo(bx, by);
          for (let i = 1; i <= 4; i++) { const u = i / 4, j = (i % 2 ? 1 : -1) * 5 * (1 - u); ctx.lineTo(bx + Math.cos(ba) * blen * u - Math.sin(ba) * j, by + Math.sin(ba) * blen * u + Math.cos(ba) * j); }
          ctx.strokeStyle = 'rgba(255,220,235,0.85)'; ctx.lineWidth = 3.4 * z; ctx.stroke(); ctx.strokeStyle = col; ctx.lineWidth = 1.5 * z * (1 - k * 0.5); ctx.stroke();
        }
      }
      ctx.globalAlpha = fade; ctx.strokeStyle = NODE_COLORS.ige.base; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.arc(x.tx, x.ty, (8 + (still ? 10 : 22 * k)) * z, 0, Math.PI * 2); ctx.stroke();
    } else if (x.kind === 'cascade') {
      // the complement cascade: a chain of protein beads running from the node to its target, each a step of the cascade
      const col = NODE_COLORS.cmp, dx = x.tx - x.x, dy = x.ty - x.y, head = still ? 1 : Math.min(1, k / 0.6);
      ctx.globalAlpha = still ? fade : Math.min(1, 1.8 - k * 1.8);
      for (let i = 0; i < 7; i++) {
        const u = head - i * 0.07; if (u < 0) break;
        const bx = x.x + dx * u + Math.sin(u * 18 + i) * 3, by = x.y + dy * u + Math.cos(u * 18 + i) * 3, br = (5 - i * 0.45) * (i ? 1 : 1.2) * z;
        ctx.fillStyle = i % 2 ? col.light : col.base; ctx.strokeStyle = col.dark; ctx.lineWidth = 1.1;
        ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        // The Unmaker's chain runs double: a second strand twined round the first
        if ((x.lv ?? 1) >= 3) { const b2x = x.x + dx * u - Math.sin(u * 18 + i) * 6, b2y = x.y + dy * u - Math.cos(u * 18 + i) * 6; ctx.beginPath(); ctx.arc(b2x, b2y, br * 0.72, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
      }
    } else if (x.kind === 'erupt') {
      // the burst: embers and a broken ring thrown out from what it struck to all that it reaches
      const col = NODE_COLORS.ige, R = x.r ?? 60, e = still ? 0.92 : 1 - Math.pow(1 - k, 2.2), r = 14 + (R - 14) * e, rnd = seeded(x.nodeId * 53 + Math.round(x.x + x.y));
      ctx.globalAlpha = Math.min(1, fade * 1.5);
      const g = ctx.createRadialGradient(x.x, x.y, r * 0.35, x.x, x.y, r); g.addColorStop(0, 'rgba(232,118,42,0)'); g.addColorStop(0.85, 'rgba(232,118,42,0.26)'); g.addColorStop(1, 'rgba(232,118,42,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x.x, x.y, r, 0, Math.PI * 2); ctx.fill();
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2 + rnd() * 0.4, len = 0.26 + rnd() * 0.22, er = r * (0.9 + rnd() * 0.16);
        inked(ctx, () => { ctx.beginPath(); ctx.arc(x.x, x.y, r, a, a + len); }, col.dark, 2.4);
        ctx.fillStyle = i % 2 ? '#e8762a' : col.base; ctx.strokeStyle = INKC; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.arc(x.x + Math.cos(a - 0.2) * er, x.y + Math.sin(a - 0.2) * er, 3.4 * (1 - 0.5 * k), 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
    } else if (x.kind === 'last') {
      // the last word: struck out, with two quick strokes of the pen
      const d1 = 13 * z, pen = (from: number) => (still ? 1 : Math.min(1, Math.max(0, (x.t - from) / 0.09)));
      ctx.globalAlpha = Math.min(1, fade * 1.7);
      if (k < 0.3) inked(ctx, () => { ctx.beginPath(); ctx.moveTo(x.x, x.y); ctx.lineTo(x.tx, x.ty); }, 'rgba(22,70,126,0.7)', 1.4);
      for (const [sx, from] of [[1, 0], [-1, 0.1]] as const) { const u = pen(from); if (u > 0) inked(ctx, () => { ctx.beginPath(); ctx.moveTo(x.tx - sx * d1, x.ty - d1 * 0.86); ctx.quadraticCurveTo(x.tx - sx * d1 * 0.1, x.ty - d1 * 0.16, x.tx - sx * d1 + sx * d1 * 2 * u, x.ty - d1 * 0.86 + d1 * 1.72 * u); }, '#16467e', 3.6); }
    } else if (x.kind === 'cordon') {
      // held at the edge of the field: posts and a line shut round it, and open as it goes on
      const col = NODE_COLORS.ifn, shut = still ? 1 : 1 - Math.pow(1 - Math.min(1, x.t / 0.16), 3), open = Math.max(0, 1 - (x.dur - x.t) / 0.16), r = (48 - 22 * shut + (still ? 0 : 12 * open)) * (boss ? 2 : 1), turn = still ? 0 : x.t * 0.5;
      ctx.globalAlpha = 1 - open;
      ctx.setLineDash([6, 5]); inked(ctx, () => { ctx.beginPath(); ctx.arc(x.tx, x.ty, r, 0, Math.PI * 2); }, col.dark, 2); ctx.setLineDash([]);
      for (let i = 0; i < 6; i++) { const a = turn + (i / 6) * Math.PI * 2, px = x.tx + Math.cos(a) * r, py = x.ty + Math.sin(a) * r; inked(ctx, () => { ctx.beginPath(); ctx.moveTo(px, py - 5); ctx.lineTo(px, py + 5); }, col.dark, 3.2); ctx.fillStyle = '#f0c860'; ctx.beginPath(); ctx.arc(px, py - 5.5, 2.2, 0, Math.PI * 2); ctx.fill(); }
    } else if (x.kind === 'pore') {
      // the ring closes and punches through: a flash, the complete ring of proteins round a dark hole, and a spray of
      // droplets bursting out of it (still: the ring and the hole)
      const r = (x.r ?? 16) * z, col = NODE_COLORS.cmp, open = still ? 1 : Math.min(1, k / 0.25);
      if (!still && k < 0.3) { ctx.globalAlpha = 1 - k / 0.3; const g = ctx.createRadialGradient(x.tx, x.ty, 0, x.tx, x.ty, r * 1.6); g.addColorStop(0, 'rgba(255,236,200,0.95)'); g.addColorStop(1, 'rgba(255,170,110,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x.tx, x.ty, r * 1.6, 0, Math.PI * 2); ctx.fill(); }
      ctx.globalAlpha = fade;
      ctx.fillStyle = 'rgba(42,30,24,0.8)'; ctx.beginPath(); ctx.arc(x.tx, x.ty, r * 0.42 * open, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = col.dark; ctx.lineWidth = 2.6 * z; ctx.beginPath(); ctx.arc(x.tx, x.ty, r * 0.72, 0, Math.PI * 2); ctx.stroke();
      for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; ctx.fillStyle = i % 2 ? col.light : col.base; ctx.beginPath(); ctx.ellipse(x.tx + Math.cos(a) * r * 0.72, x.ty + Math.sin(a) * r * 0.72, 3.2 * z, 2.4 * z, a, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = col.dark; ctx.lineWidth = 1; ctx.stroke(); }
      if (!still) { const R = seeded(x.pid * 13 + 5); ctx.fillStyle = col.base; for (let i = 0; i < 9; i++) { const a = R() * Math.PI * 2, d = r * (0.8 + k * (1.2 + R())); ctx.beginPath(); ctx.arc(x.tx + Math.cos(a) * d, x.ty + Math.sin(a) * d, (1.4 + R() * 1.6) * (1 - k), 0, Math.PI * 2); ctx.fill(); } }
    }
    ctx.restore();
  }
  // complement's marks: the pathogen coated in complement proteins (opsonised). Each mark pins a cluster of three
  // protein tags (a stalk driven into the surface, a bead standing off it) on a quarter of its rim, turning with it;
  // a warm glow round it deepens with each mark. In their last second the tags shrink back into the surface
  for (const p of s.pathogens) {
    if (!p.cmp || p.hp <= 0) continue;
    const q = shownPos(p), boss = !!CONFIG.pathogens[p.type].boss, r = boss ? 52 : 20, z = boss ? 2 : 1;
    const n = Math.min(CMP.max, p.cmp), col = NODE_COLORS.cmp, settle = Math.min(1, Math.max(0.15, p.cmpT ?? 0));
    const turn = q.angle + p.id * 0.9;
    ctx.save(); ctx.lineCap = 'round';
    // the glow: a halo just outside the body, stronger with every mark
    const g = ctx.createRadialGradient(q.x, q.y, r * 0.7, q.x, q.y, r * 1.75);
    g.addColorStop(0, `rgba(255,196,120,${(0.1 + 0.07 * n) * settle})`); g.addColorStop(1, 'rgba(255,160,90,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(q.x, q.y, r * 1.75, 0, Math.PI * 2); ctx.fill();
    for (let i = 0; i < n; i++) {
      const mid = turn + ((i + 0.5) / CMP.max) * Math.PI * 2;
      for (let j = -1; j <= 1; j++) {
        const a = mid + j * 0.36, bob = motion.reduced ? 0 : Math.sin(t * 5 + i * 2.1 + j * 1.3) * 1.2;
        const c = Math.cos(a), sn = Math.sin(a), out = r + (7 * z + bob) * settle, br = (j ? 2.9 : 3.6) * z * (0.5 + 0.5 * settle);
        // the stalk, from inside the rim out to the bead, on a paper halo so it reads on any body
        for (const [style, w] of [['rgba(242,233,212,0.85)', 3.4 * z], [col.dark, 1.5 * z]] as const) {
          ctx.strokeStyle = style; ctx.lineWidth = w;
          ctx.beginPath(); ctx.moveTo(q.x + c * r * 0.72, q.y + sn * r * 0.72); ctx.lineTo(q.x + c * out, q.y + sn * out); ctx.stroke();
        }
        ctx.fillStyle = j ? col.light : col.base; ctx.strokeStyle = col.dark; ctx.lineWidth = 1.2 * z;
        ctx.beginPath(); ctx.arc(q.x + c * out, q.y + sn * out, br, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
    }
    if (bleeding(p)) {
      // an open pore (a full set of marks from the Unmaker): a dark hole ringed with protein, its contents running out behind
      const back = q.angle + Math.PI, hx = q.x + Math.cos(back) * r * 0.3, hy = q.y + Math.sin(back) * r * 0.3, hr = r * 0.3;
      for (let i = 0; i < 4; i++) {
        const u = motion.reduced ? (i + 1) / 5 : (t * 1.5 + i / 4 + p.id * 0.13) % 1, a = back + Math.sin(i * 2.4 + p.id) * 0.35, far = hr + u * r * 1.5;
        ctx.globalAlpha = (1 - u) * 0.95; ctx.fillStyle = col.base; ctx.strokeStyle = col.dark; ctx.lineWidth = 1.1;
        ctx.beginPath(); ctx.arc(hx + Math.cos(a) * far, hy + Math.sin(a) * far, (3.6 - 2 * u) * z, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
      ctx.globalAlpha = 1; ctx.fillStyle = 'rgba(42,18,14,0.92)'; ctx.beginPath(); ctx.arc(hx, hy, hr, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = col.light; ctx.lineWidth = 2.2 * z; ctx.setLineDash([3 * z, 2 * z]); ctx.stroke(); ctx.setLineDash([]);
    }
    ctx.restore();
  }
}

function drawFxOver(ctx: CanvasRenderingContext2D, s: State, t: number) {
  drawSilk(ctx, s);
  for (const e of capped(s.fx.engulfs, cap().fx)) {
    // (a boss, or TB through its waxy wall, is gripped and pulls free: the grip follows it)
    const grip = e.boss || !!e.slips, k = e.t / e.dur, live = grip ? s.pathogens.find((q) => q.id === e.pid && q.hp > 0) : undefined;
    const q = live ? shownPos(live) : { x: e.x, y: e.y, angle: e.angle };
    const r0 = e.boss ? 66 : grip ? 28 : 24;
    ctx.save();
    if (!grip) {
      // the bacterium, held and shrinking inside the wrap
      ctx.globalAlpha = Math.max(0, 1 - k * 1.1);
      drawPathogen(ctx, e.type, q.x, q.y, facing(e.type, q.angle), 0, 1.4 * (1 - 0.45 * k), t);
      ctx.globalAlpha = 1;
    }
    const close = Math.min(1, k * (grip ? 1.4 : 1.9)), arm = Math.PI * close * (grip ? 0.78 : 1);
    const slip = grip ? Math.max(0, (k - 0.55) / 0.45) : 0;
    const rr = grip ? r0 + slip * (e.boss ? 18 : 10) : r0 * (1.25 - 0.55 * Math.max(0, (k - 0.5) / 0.5));
    const from = q.angle + Math.PI; // round from behind it
    ctx.globalAlpha = grip ? 1 - slip : Math.min(1, (1 - k) * 2.2);
    if (close >= 1 && !grip) { ctx.fillStyle = 'rgba(168,212,230,0.4)'; ctx.beginPath(); ctx.arc(q.x, q.y, rr, 0, Math.PI * 2); ctx.fill(); }
    ctx.strokeStyle = '#1e4a68'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
    if (slip > 0) ctx.setLineDash([10 * (1 - slip) + 2, 8 + 14 * slip]); // the grip tears as the boss pulls free
    ctx.beginPath(); ctx.arc(q.x, q.y, rr, from - arm, from + arm); ctx.stroke(); ctx.setLineDash([]);
    // the reaching ends of the cell's two arms
    ctx.fillStyle = '#1e4a68';
    if (close < 1 || grip) for (const a of [from - arm, from + arm]) { ctx.beginPath(); ctx.arc(q.x + Math.cos(a) * rr, q.y + Math.sin(a) * rr, 3.4, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  }
}

/** Organ health as a ring of beads around the organ. */
function drawHealthBeads(ctx: CanvasRenderingContext2D, s: State) {
  const n = LEVEL.hp, { rx, ry } = beadRing(LEVEL, organScale());
  // a bead of health: a hatched rose wash ringed in ink; a lost one is an empty pen circle
  const beads = (from: number, to: number) => { ctx.beginPath(); for (let i = from; i < to; i++) { const a = -Math.PI / 2 + (i / n) * Math.PI * 2; oval(ctx, HEART.x + Math.cos(a) * rx, HEART.y + 4 + Math.sin(a) * ry, 8.5, 8.5, 0); } };
  const left = Math.max(0, Math.min(n, Math.ceil(s.heartHp)));
  if (left) {
    beads(0, left); ctx.fillStyle = PAPERC; ctx.fill(); ctx.fillStyle = WASH.red; ctx.fill();
    const hp = hatchPattern(ctx); if (hp) { ctx.fillStyle = hp; ctx.globalAlpha = 0.55; ctx.fill(); ctx.globalAlpha = 1; }
    ctx.strokeStyle = INKC; ctx.lineWidth = 1.6; ctx.stroke();
  }
  if (left < n) { beads(left, n); ctx.fillStyle = PAPERC; ctx.fill(); ctx.strokeStyle = 'rgba(35,26,20,0.4)'; ctx.lineWidth = 1; ctx.setLineDash([2, 2]); ctx.stroke(); ctx.setLineDash([]); }
  // the liver's gallbladder: a note beside it of the health at which it bursts, redder and larger as that comes near
  const gb = LEVEL.gallbladder;
  if (gb && !s.bile.length) {
    const at = Math.floor(n * gb.at), left = s.heartHp - at, near = left > 0 && left <= 3, k = organScale(), g = gallbladderAt(s.level);
    const words = ['gallbladder', ...(left <= 0 ? [] : [near ? `bursts in ${left} hit${left === 1 ? '' : 's'}!` : `bursts at ${at}`])];
    for (const l of noteBeside({ x: HEART.x + (g.x - HEART.x) * k, y: HEART.y + (g.y - HEART.y) * k }, words, label, near ? 22 : 19)) inkText(ctx, l.text, l.x, l.y, near ? '#8a1c14' : INKC, l.size, 'right');
  }
}

// The organ failing (Phase 1 of the brief): when the game is lost, the organ's last moments play out before the
// defeat screen. Its start is kept here, by the game it belongs to, so a retry or a new game starts afresh, and a game
// that comes back on screen (after its own replay) does not fail a second time.
const failStarts = new WeakMap<State, number>();
const failSpan = () => (motion.reduced ? CONFIG.vitals.failReduced : CONFIG.vitals.fail);
/** How far the organ's failure has gone (0 to 1; 0 when the game is not lost). `now` in seconds. */
export function failProgress(s: State, now: number): number {
  if (s.phase !== 'defeat') { failStarts.delete(s); return 0; }
  let from = failStarts.get(s);
  if (from === undefined) failStarts.set(s, from = now);
  return Math.min(1, (now - from) / failSpan());
}
/** Whether the organ is still failing on screen (the defeat screen waits for it). */
export const failing = (s: State, now: number) => s.phase === 'defeat' && failProgress(s, now) < 1;

// Recovery: when the organ regains health, a pale green wash over it that fades, and how much it regained.
let healFor: State | null = null, lastHp = 0, healT = -99, healN = 0;
function healGlow(s: State, t: number): number {
  if (healFor !== s) { healFor = s; lastHp = s.heartHp; }
  if (s.heartHp > lastHp && lastHp > 0 && s.phase !== 'defeat') { healT = t; healN = s.heartHp - lastHp; }
  lastHp = s.heartHp;
  const k = (t - healT) / CONFIG.vitals.recover;
  return k >= 0 && k < 1 ? 1 - k : 0;
}

/** The organ's condition as it is drawn now: from its health, and all the way to failed as it fails. */
export function organCondition(s: State): Condition { return conditionOf(s.heartHp / Math.max(1, LEVEL.hp)); }

/** How many times its footprint the organ is drawn (stage.ts: as large as its build sites and vessels' ends allow),
 *  worked out once for each organ and set of sites. */
let showFor: { L: LevelDef; n: number; x: number; k: number } | null = null;
export function organScale(): number {
  const x = SPOTS[0]?.x ?? 0;
  if (!showFor || showFor.L !== LEVEL || showFor.n !== SPOTS.length || showFor.x !== x) showFor = { L: LEVEL, n: SPOTS.length, x, k: organShow(LEVEL, SPOTS) };
  return showFor.k;
}
/** The share of health the organ is drawn at: it follows the real figure over a moment (quicker when hurt than when
 *  mending), so its look deepens and clears by degrees, never in a jump. */
let seenFor: State | null = null, seenFrac = 1, seenAt = 0;
function shownHealth(s: State, t: number): number {
  const real = s.heartHp / Math.max(1, LEVEL.hp);
  if (seenFor !== s) { seenFor = s; seenFrac = real; seenAt = t; return real; }
  const dt = Math.max(0, Math.min(0.25, t - seenAt)); seenAt = t;
  seenFrac += (real - seenFrac) * (1 - Math.exp(-dt * (real < seenFrac ? 3.2 : 1.1)));
  if (Math.abs(real - seenFrac) < 0.002) seenFrac = real;
  return seenFrac;
}
/** The organ's weight on the tissue under it: a soft shadow spreading from beneath it, a little down and to the right
 *  (painted once, into the kept picture of the map at rest). */
function groundShadow(ctx: CanvasRenderingContext2D, L: LevelDef, K: number) {
  const m = L.map, heart = L.id === 'heart', rx = (heart ? 112 : m.rx) * K, ry = (heart ? 128 : m.ry) * K;
  ctx.save(); ctx.translate(m.center.x + rx * 0.07, m.center.y + ry * 0.16 + (heart ? 14 : 0)); ctx.scale(rx, ry);
  const g = ctx.createRadialGradient(0, 0, 0.5, 0, 0, 1.55);
  g.addColorStop(0, 'rgba(52,26,20,0.62)'); g.addColorStop(0.42, 'rgba(52,26,20,0.34)'); g.addColorStop(0.7, 'rgba(52,26,20,0.1)'); g.addColorStop(1, 'rgba(52,26,20,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 1.55, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawOrgan(ctx: CanvasRenderingContext2D, s: State, t: number) {
  const m = LEVEL.map, still = motion.reduced, frac = shownHealth(s, t), K = organScale();
  const fk = failProgress(s, t), cond = { ...conditionOf(frac) };
  if (fk > 0) { cond.damage = Math.max(cond.damage, fk); cond.grey = Math.max(cond.grey, Math.min(1, fk * 1.3)); cond.inflame *= 1 - fk; }
  const heal = healGlow(s, t);
  drawAura(ctx, t);
  // a leak's recoil: the organ jolts once along the way the pathogen came in, and settles (with reduced motion it stays
  // put and its outline flushes red instead)
  const rc = s.fx.recoil, rk = rc ? rc.t / FX.recoil : 1, push = rc && !still ? 9 * Math.sin(Math.PI * rk) * (1 - rk * 0.5) : 0;
  ctx.save(); if (push && rc) ctx.translate(rc.dx * push, rc.dy * push);
  // drawn larger than its footprint, about its centre; a blow dents it for an instant along the way it came in
  ctx.translate(m.center.x, m.center.y);
  if (rc && !still) { const a = Math.atan2(rc.dy, rc.dx), sq = 0.055 * Math.sin(Math.PI * rk) * (1 - rk * 0.4); ctx.rotate(a); ctx.scale(1 - sq, 1 + sq * 0.55); ctx.rotate(-a); }
  ctx.scale(K, K); ctx.translate(-m.center.x, -m.center.y);
  if (still && s.heartKick > 0) organOutline(ctx, s.heartKick);
  // failing, it sinks a little as it gives out (not with reduced motion)
  const sink = still ? 1 : 1 - 0.045 * fk;
  if (LEVEL.id === 'heart') {
    // each beat as strong as its health allows: irregular beats come weak, some are dropped; failing, its last beats
    // slow and fade
    const strength = beatStrength(s.fx.beats, cond.irregular);
    let ph = s.fx.beat, beat = still ? 0 : beatShape(ph) * strength, live = still ? 0 : strength;
    if (fk > 0 && !still) { const ft = t - (failStarts.get(s) ?? t); ph = (ft * (1.4 - fk)) % 1; live = Math.pow(1 - fk, 1.5); beat = beatShape(ph) * live; }
    // the atria squeeze in the last sixth of the cycle, just before the ventricles; the great vessels swell with the
    // blood driven into them, a moment after the ventricles begin; below a fifth of its health it quivers
    const atrial = ph > 0.84 ? Math.sin(Math.PI * (ph - 0.84) / 0.16) * live : 0;
    const eject = ph > 0.05 && ph < 0.45 ? Math.pow(Math.sin(Math.PI * (ph - 0.05) / 0.4), 1.5) * live : 0;
    const tremor = still ? 0 : cond.grey * (1 - fk);
    drawOrganImage(ctx, sink, s.heartKick, { c: beat, atrial, eject, tremor, t }, cond, heal); // the red flash on a hit stays (it is not motion)
  } else if (LEVEL.id === 'lungs') {
    // breathing: deeper and quicker as it weakens, catching when irregular; failing, it collapses
    const effort = 1 - frac, rate = 1.6 * (1 + 0.9 * effort), amp = 0.012 + 0.02 * cond.damage;
    const gasp = cond.irregular * 0.006 * Math.sin(t * 7.3) * (Math.sin(t * 0.9) > 0.4 ? 1 : 0);
    const breath = still ? 1 : surging(s) ? 1.05 : (1 + amp * Math.sin(t * rate) + gasp) * (1 - 0.07 * fk);
    drawOrganImage(ctx, breath, s.heartKick, null, cond, heal); // the red flash on a hit stays (it is not motion)
    if (surging(s)) {
      ctx.save(); ctx.font = '900 30px Palatino, Georgia, serif'; ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(244,234,216,0.92)'; ctx.fillRect(m.center.x - 90, m.center.y - 395, 180, 44);
      ctx.fillStyle = '#1e6a8a'; ctx.fillText('INHALE', m.center.x, m.center.y - 362); ctx.restore();
    } else if (s.phase === 'combat' && s.pathogens.length) {
      const next = Math.ceil(nextBreath(s)); // (the two seconds before a breath, in ink where it will be written)
      if (next <= 2) mapWord(ctx, `breath in ${next}`, m.center.x, m.center.y - 364, '#1e6a8a', 24);
    }
  } else {
    // a slow perfused swell with the pulse, stronger and less even as it weakens
    const amp = 0.012 * (1 + cond.damage) * (1 - fk), hr = (66 + 50 * (1 - frac)) / 60;
    const swell = still ? 1 : (1 + Math.pow(Math.max(0, Math.sin(t * Math.PI * hr)), 6) * amp * beatStrength(Math.floor(t * hr), cond.irregular)) * sink;
    // the liver rides the diaphragm with each breath
    const ride = LEVEL.id === 'liver' && !still ? liverShift(t, 1 - frac) * (1 - fk) : 0;
    if (ride) ctx.translate(0, ride);
    drawOrganImage(ctx, swell, s.heartKick, null, cond, heal); // the red flash on a hit stays (it is not motion)
    // its own life: perfusion, peristalsis, new blood, lymph, sweat (none with reduced motion)
    if (!still) drawOrganIdle(ctx, LEVEL.id, m.center, m.rx, m.ry, t, cond, frac, heal, hr / 2, fk, organPainted(LEVEL.id) ? ORGAN_ART[LEVEL.id] : undefined);
  }
  if (LEVEL.id === 'eye' && cond.damage > 0.01) drawEyeClouding(ctx, cond.damage);
  if (fk > 0) drawFailureCracks(ctx, fk);
  drawLodged(ctx, s); // (what has lodged in it grows on it: drawn with it)
  ctx.restore();
  if (heal > 0) {
    const c = m.center, up = (1 - heal) * 40;
    mapWord(ctx, `+${healN} recovered`, c.x, c.y - beadRing(LEVEL, K).ry - 34 - up, '#2f6a2a', 24);
  }
  drawHealthBeads(ctx, s);
}

/** The eye clouding as it is damaged: the lens turns milky (a cataract) and a haze spreads through the globe. */
function drawEyeClouding(ctx: CanvasRenderingContext2D, k: number) {
  const m = LEVEL.map, r = Math.min(m.rx, m.ry) * 1.05, c = m.center;
  ctx.save();
  if (organPainted('eye')) {
    // (painted, it looks out to the left: the milk gathers behind its iris)
    ctx.fillStyle = `rgba(236,236,228,${0.22 * k})`; ctx.beginPath(); ctx.arc(c.x, c.y, 154, 0, Math.PI * 2); ctx.fill();
    ctx.translate(c.x + EYE_LOOKS.x, c.y + EYE_LOOKS.y); ctx.rotate(0.2); ctx.scale(EYE_LOOKS.rx, EYE_LOOKS.ry);
    const g = ctx.createRadialGradient(0, 0, 0.05, 0, 0, 1); g.addColorStop(0, `rgba(248,248,244,${0.92 * k})`); g.addColorStop(0.6, `rgba(236,236,230,${0.6 * k})`); g.addColorStop(1, `rgba(230,230,222,${0.25 * k})`);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 1, 0, Math.PI * 2); ctx.fill(); ctx.restore(); return;
  }
  ctx.fillStyle = `rgba(236,236,228,${0.22 * k})`; ctx.beginPath(); ctx.arc(c.x, c.y, r * 0.95, 0, Math.PI * 2); ctx.fill();
  const g = ctx.createRadialGradient(c.x, c.y + r * 0.62, 2, c.x, c.y + r * 0.62, r * 0.34);
  g.addColorStop(0, `rgba(248,248,244,${0.95 * k})`); g.addColorStop(1, `rgba(230,230,222,${0.5 * k})`);
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(c.x, c.y + r * 0.62, r * 0.3, r * 0.15, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

/** Failing: inked cracks running out across the organ from its centre, longer as it gives out. */
function drawFailureCracks(ctx: CanvasRenderingContext2D, k: number) {
  const m = LEVEL.map, c = m.center, R = seeded(LEVEL.id.length * 53 + 5);
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (let i = 0; i < 7; i++) {
    let a = (i / 7) * Math.PI * 2 + R() * 0.6, x = c.x + Math.cos(a) * 12, y = c.y + Math.sin(a) * 12;
    const len = (0.55 + R() * 0.35) * Math.min(1, k * 1.4);
    ctx.beginPath(); ctx.moveTo(x, y);
    for (let j = 1; j <= 8; j++) { a += (R() - 0.5) * 0.7; const step = (j / 8) * len; x = c.x + Math.cos(a) * m.rx * step; y = c.y + Math.sin(a) * m.ry * step; ctx.lineTo(x, y); }
    ctx.strokeStyle = `rgba(30,18,14,${0.75 * Math.min(1, k * 2)})`; ctx.lineWidth = 2.6; ctx.stroke();
  }
  ctx.restore();
}

// Arrivals. A pathogen new to the map is drawn swelling up out of the vessel's mouth (or out of the one that bore it)
// over its first stretch, and the mouth it came by stirs: only the drawing, the game's spawning and timing are its
// own. What is already on the map when a game is first shown (a game continued, a replay opened) has long arrived.
const ARRIVE = 46; // map units of travel over which it swells to its full size
let arrivalsFor: State | null = null, arrived = new WeakMap<Pathogen, number>();
function noteArrivals(s: State, _t: number) {
  if (arrivalsFor !== s) { arrivalsFor = s; arrived = new WeakMap(); for (const p of s.pathogens) arrived.set(p, -1e9); return; }
  for (const p of s.pathogens) if (!arrived.has(p)) arrived.set(p, p.s);
}
/** How far a pathogen has come into view (0 just arrived, 1 fully there). */
function arrival(p: Pathogen, _t: number): number {
  if (motion.reduced) return 1;
  const from = arrived.get(p);
  return from === undefined ? 1 : Math.max(0, Math.min(1, (p.s - from) / ARRIVE));
}
/** A vessel's mouth as something comes through it: its shadow deepening under the fold, and rings of disturbed
 *  blood running out from it down the vessel. */
function drawMouthStir(ctx: CanvasRenderingContext2D, s: State, t: number) {
  if (motion.reduced) return;
  const busy = new Map<VesselId, number>();
  for (const p of s.pathogens) {
    if (p.hp <= 0 || hidden(s, p)) continue;
    const from = arrived.get(p);
    if (from === undefined || from > 30 || p.s - from >= ARRIVE * 1.6) continue; // (only what came in at the mouth itself)
    const e = entryOf(p.vessel); busy.set(e, Math.max(busy.get(e) ?? 0, 1 - (p.s - from) / (ARRIVE * 1.6)));
  }
  const w = drawnWidth();
  for (const [e, k] of busy) {
    const ves = VESSELS[routesOf(e)[0]]; if (!ves) continue;
    const q = pointAt(ves, 0), tx = Math.cos(q.angle), ty = Math.sin(q.angle);
    ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(q.angle);
    // the shadow under the fold
    const g = ctx.createRadialGradient(8, 0, 2, 8, 0, w * 1.5);
    g.addColorStop(0, `rgba(40,14,18,${0.5 * k})`); g.addColorStop(1, 'rgba(40,14,18,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(8, 0, w * 1.5, w * 0.62, 0, 0, Math.PI * 2); ctx.fill();
    // rings of disturbed blood, running down the vessel from the mouth
    ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const u = (t * 1.5 + i / 3) % 1, x = 10 + u * 86;
      ctx.strokeStyle = `rgba(120,30,34,${0.55 * k * (1 - u)})`; ctx.lineWidth = 2.2 * (1 - u) + 0.6;
      ctx.beginPath(); ctx.ellipse(x, 0, 5 + u * 7, w * 0.42, 0, -Math.PI / 2, Math.PI / 2); ctx.stroke();
    }
    ctx.restore(); void tx; void ty;
  }
}

/** A trojan in disguise: an ordinary red blood cell, drifting with the blood like the rest (a faint dark heart inside
 *  is the only tell). */
function drawDisguise(ctx: CanvasRenderingContext2D, x: number, y: number, ang: number, hit: number, t: number) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang + Math.sin(t * 0.8) * 0.3);
  const g = ctx.createRadialGradient(0, 0, 3, 0, 0, 22); g.addColorStop(0, '#d8605a'); g.addColorStop(0.45, '#c04a44'); g.addColorStop(0.75, '#e07a70'); g.addColorStop(1, '#a8302c');
  ctx.fillStyle = hit > 0 ? '#ffffff' : g; ctx.beginPath(); ctx.ellipse(0, 0, 24, 20, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = INKC; ctx.lineWidth = 1.8; ctx.stroke();
  ctx.fillStyle = 'rgba(60,20,50,0.28)'; ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

/** A biofilm's shield: a thick slime ring, as thick as the shield is full, wobbling. */
function shieldMark(ctx: CanvasRenderingContext2D, x: number, y: number, k: number, t: number) {
  ctx.save(); ctx.strokeStyle = `rgba(90,150,100,${0.35 + 0.4 * k})`; ctx.lineWidth = 3 + 7 * k;
  ctx.beginPath(); for (let i = 0; i <= 36; i++) { const a = (i / 36) * Math.PI * 2, r = 58 + Math.sin(a * 6 + t * 2) * 2.5; i ? ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r) : ctx.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } ctx.closePath(); ctx.stroke();
  ctx.restore();
}

/** A capsule: a thick pale jelly round what it wraps, a wash with an inked rim and a paler light on its shoulder, as the
 *  textbooks draw one stained in India ink. It is the one thick ring round a small pathogen, so it reads in a crowd. */
function capsuleCoat(ctx: CanvasRenderingContext2D, x: number, y: number, ang: number, rod: boolean, id: number) {
  const r = 25, rx = rod ? r * 1.22 : r, ry = rod ? r * 0.84 : r;
  ctx.save(); ctx.translate(x, y); ctx.rotate(rod ? ang : id);
  ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); ctx.ellipse(0, 0, rx * 0.66, ry * 0.66, 0, 0, Math.PI * 2, true);
  ctx.fillStyle = 'rgba(232,222,176,0.72)'; ctx.fill();
  ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); ctx.fillStyle = 'rgba(232,222,176,0.2)'; ctx.fill();
  ctx.strokeStyle = 'rgba(74,56,28,0.85)'; ctx.lineWidth = 2.2; ctx.stroke();
  ctx.beginPath(); ctx.ellipse(0, 0, rx * 0.84, ry * 0.84, 0, Math.PI * 1.08, Math.PI * 1.5); ctx.strokeStyle = 'rgba(255,252,236,0.95)'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.stroke();
  ctx.restore();
}

/** A rallying boss's halo: a dark dashed circle of its reach, turning slowly. */
function rallyHalo(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, t: number) {
  ctx.save(); ctx.fillStyle = 'rgba(50,30,60,0.07)'; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(50,30,60,0.45)'; ctx.lineWidth = 1.6; ctx.setLineDash([10, 7]); ctx.lineDashOffset = motion.reduced ? 0 : -t * 12; ctx.stroke(); ctx.restore();
}

/** An adapting boss: a small badge for each kind it has adapted to, in that node's colour, with how far. */
function adaptMarks(ctx: CanvasRenderingContext2D, x: number, y: number, p: Pathogen, A: { step: number; per: number; min: number }) {
  const got = (Object.entries(p.adapted ?? {}) as [string, number][]).map(([k, v]) => [k, Math.min(Math.round((1 - A.min) / A.per), Math.floor(v / (A.step * p.maxHp)))] as const).filter(([, n]) => n > 0);
  got.forEach(([k, n], i) => {
    const bx = x - (got.length - 1) * 13 + i * 26, by = y + 58;
    ctx.save(); ctx.fillStyle = k === 'cell' ? '#e8dcc4' : NODE_COLORS[k as NodeType].base; ctx.strokeStyle = INKC; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(bx, by - 10); ctx.lineTo(bx + 10, by - 4); ctx.lineTo(bx + 8, by + 8); ctx.lineTo(bx - 8, by + 8); ctx.lineTo(bx - 10, by - 4); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = INKC; ctx.font = '700 10px Georgia, serif'; ctx.textAlign = 'center'; ctx.fillText(`${k === 'cell' ? 'C' : CONFIG.nodes[k as NodeType].short.replace(/^Ig/, '')}${'+'.repeat(n)}`, bx, by + 4);
    ctx.restore();
  });
}

/** A boss winding up its attack: a red ring filling round it, a pulsing dashed ring for a shock's reach, and under
 *  its health bar how much more damage interrupts it. */
function drawWindup(ctx: CanvasRenderingContext2D, p: Pathogen, q: Vec, t: number) {
  const a = attackOf(p), w = p.tele!;
  if (!a) return;
  const k = Math.min(1, w.t / w.dur), pulse = motion.reduced ? 0.5 : 0.5 + 0.5 * Math.sin(t * 14);
  ctx.save();
  if (a.move.kind === 'shock') { ctx.strokeStyle = `rgba(122,42,26,${0.35 + 0.35 * k})`; ctx.lineWidth = 2; ctx.setLineDash([8, 6]); ctx.beginPath(); ctx.arc(q.x, q.y, a.move.radius, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]); }
  ctx.strokeStyle = 'rgba(244,234,216,0.9)'; ctx.lineWidth = 9; ctx.beginPath(); ctx.arc(q.x, q.y, 52, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = `rgba(${150 + 60 * pulse},40,30,0.95)`; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(q.x, q.y, 52, -Math.PI / 2, -Math.PI / 2 + k * Math.PI * 2); ctx.stroke();
  // the interruption gauge: damage done in the wind-up against what breaks it
  const need = a.break * p.maxHp, done = Math.max(0, w.hp0 - p.hp), x0 = q.x - 40, y0 = q.y - 58;
  ctx.fillStyle = 'rgba(244,234,216,0.9)'; ctx.fillRect(x0 - 1, y0 - 1, 82, 6);
  ctx.fillStyle = '#2a7a4a'; ctx.fillRect(x0, y0, 80 * Math.min(1, done / need), 4);
  ctx.restore();
}

/** The kill combo in a wave: "×N" in ink from five kills close together, larger as it grows. It keeps one place through
 *  the wave: the nearest to the middle of the map's top edge that is off the vessels and the nodes. */
const comboLot = once<Box>();
const comboPlace = (s: State) => comboLot(waveKey(s), () => layLabels([{ at: { x: W / 2, y: -10 }, w: 104, h: 80 }], nodeRooms(s))[0]);
function drawCombo(ctx: CanvasRenderingContext2D, s: State) {
  const im = s.immune;
  if (!im || s.phase !== 'combat' || im.combo < 5 || im.comboT <= 0) return;
  const size = Math.min(54, 26 + im.combo * 0.8), fade = Math.min(1, im.comboT / 0.4), box = comboPlace(s);
  ctx.save(); ctx.globalAlpha = fade; ctx.translate(box.x + box.w / 2, box.y); ctx.scale(label, label);
  inkText(ctx, `×${im.combo}`, 0, 46, im.combo >= 30 ? '#a3202a' : im.combo >= 15 ? '#8a4416' : INKC, Math.round(size));
  inkText(ctx, 'combo', 0, 72, '#5a4a3a', 18);
  ctx.restore();
}

/** A rare announcement across the map ("Complement Cascade", "Against All Odds"): large engraved capitals between two
 *  ruled flourishes, rising in and fading out. */
function drawAnnounce(ctx: CanvasRenderingContext2D, s: State) {
  const a = s.fx.announce;
  if (!a) return;
  const k = a.t / a.dur, alpha = k < 0.12 ? k / 0.12 : k > 0.75 ? (1 - k) / 0.25 : 1, rise = motion.reduced ? 0 : (1 - Math.min(1, k / 0.12)) * 14;
  const y = H * 0.3 + rise, text = a.text.toUpperCase();
  ctx.save(); ctx.globalAlpha = alpha;
  ctx.font = '900 58px Palatino, Georgia, serif'; ctx.textAlign = 'center';
  const w = ctx.measureText(text).width;
  ctx.fillStyle = 'rgba(244,234,216,0.86)'; ctx.fillRect(W / 2 - w / 2 - 40, y - 64, w + 80, 92);
  ctx.strokeStyle = INKC; ctx.lineWidth = 1.6;
  for (const dy of [-70, 34]) { ctx.beginPath(); ctx.moveTo(W / 2 - w / 2 - 30, y + dy); ctx.lineTo(W / 2 + w / 2 + 30, y + dy); ctx.stroke(); ctx.beginPath(); ctx.arc(W / 2, y + dy, 4, 0, Math.PI * 2); ctx.fillStyle = INKC; ctx.fill(); }
  ctx.lineJoin = 'round'; ctx.strokeStyle = PAPERC; ctx.lineWidth = 6; ctx.strokeText(text, W / 2, y);
  ctx.fillStyle = '#6e2622'; ctx.fillText(text, W / 2, y);
  // a second line, what it means (the storm's gain and cost), in italic under the lower rule
  if (a.sub) {
    ctx.font = 'italic 600 22px Palatino, Georgia, serif';
    const sw = ctx.measureText(a.sub).width;
    ctx.fillStyle = 'rgba(244,234,216,0.9)'; ctx.fillRect(W / 2 - sw / 2 - 16, y + 40, sw + 32, 34);
    ctx.fillStyle = '#4a1a18'; ctx.fillText(a.sub, W / 2, y + 64);
  }
  ctx.restore();
}

/** Low health at the edge of the map: a red wash (from 40% health), pulsing with the beat, and the tissue around the
 *  organ draining of colour when critical. Drawn over everything but the words; Settings → Screen effects turns it
 *  off, and reduced motion keeps it still. */
function drawVitalEdge(ctx: CanvasRenderingContext2D, s: State, t: number) {
  if (!display.screenEffects) return;
  const fk = failProgress(s, t), cond = organCondition(s), edge = Math.max(cond.edge, fk);
  if (edge < 0.01) return;
  const pulse = motion.reduced ? 0.5 : beatShape(s.fx.beat), a = edge * (0.22 + 0.12 * pulse);
  onScreen(ctx, (sw, sh) => {
    const g = ctx.createRadialGradient(sw / 2, sh / 2, Math.min(sw, sh) * 0.38, sw / 2, sh / 2, Math.hypot(sw, sh) * 0.55);
    g.addColorStop(0, 'rgba(150,20,24,0)'); g.addColorStop(1, `rgba(150,20,24,${a})`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, sw, sh);
    if (cond.grey > 0.01 || fk > 0) {
      // the colour drains from the tissue around it: a grey wash, strongest at the edges
      ctx.globalCompositeOperation = 'saturation';
      ctx.fillStyle = `rgba(128,128,128,${0.5 * Math.max(cond.grey, fk)})`; ctx.fillRect(0, 0, sw, sh);
    }
  });
}

/** Infections lodged in the organ: tubercles (pale, caseous nodules) for M. tuberculosis; a small dark cancer for
 *  H. pylori in the stomach, growing a lobe for each one lodged. Placed at fixed seeded spots inside the organ. */
function drawLodged(ctx: CanvasRenderingContext2D, s: State) {
  const m = LEVEL.map;
  const spot = (k: number) => { const R = seeded(k * 97 + 13); const a = R() * Math.PI * 2, r = 0.25 + R() * 0.4; return { x: m.center.x + Math.cos(a) * m.rx * r, y: m.center.y + Math.sin(a) * m.ry * r }; };
  const tb = s.lodged.mtb ?? 0;
  for (let i = 0; i < Math.min(8, tb); i++) {
    const p = spot(i + 1);
    ctx.save(); ctx.translate(p.x, p.y);
    // a tubercle: a pale, firm nodule with a cheesy (caseous) yellow centre, ringed in ink
    ctx.fillStyle = 'rgba(244,236,214,0.98)'; ctx.strokeStyle = INKC; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(120,90,50,0.7)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = 'rgba(214,176,90,0.95)'; ctx.beginPath(); ctx.arc(1, -1, 6, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  if (tb > 0) { const p = spot(1); mapWord(ctx, `TB ×${tb}`, p.x, p.y + 34, '#5a4a2a', 16, true); }
  const hp = s.lodged.hpylori ?? 0;
  if (hp > 0) {
    // one growth: each H. pylori lodged adds a lobe, up to eight. In the stomach it grows in the antrum, where such
    // cancers mostly arise (in the stomach's own units, -120 across and 40 down: inside its J)
    const c = LEVEL.id === 'stomach' ? { x: m.center.x - 120 * m.rx / 200, y: m.center.y + 40 * m.ry / 150 } : spot(40), R = seeded(4242), lobes = Math.min(8, hp);
    ctx.save(); ctx.translate(c.x, c.y);
    for (let i = 0; i < lobes; i++) {
      const a = (i / Math.max(1, lobes)) * Math.PI * 2 + R(), d = i ? 10 + R() * 9 : 0, r = 12 + R() * 6;
      ctx.beginPath(); ctx.arc(Math.cos(a) * d, Math.sin(a) * d, r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(92,40,70,0.85)'; ctx.fill(); ctx.strokeStyle = INKC; ctx.lineWidth = 1.8; ctx.stroke();
    }
    // a crust of pale spots, and a label
    ctx.fillStyle = 'rgba(230,190,210,0.8)';
    for (let i = 0; i < lobes * 2; i++) { ctx.beginPath(); ctx.arc((R() - 0.5) * 24, (R() - 0.5) * 24, 1.6, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
    mapWord(ctx, 'cancer', c.x, c.y + 40 + lobes * 1.5, '#5a2846', 17, true);
  }
}

/** The newer nodes' reach on the map: interferon's field, a soft violet wash that breathes (still with reduced motion),
 *  and gold threads from each IgD to the nodes it strengthens. */
function drawNodeAuras(ctx: CanvasRenderingContext2D, s: State, view: View, t: number) {
  const focus = (id: string) => view.hoverSite === id || view.selectedSite === id;
  for (const n of s.nodes) {
    if (n.off) continue;
    const site = siteById(n.site);
    if (n.type === 'ifn') {
      const r = nodeRange(s, n), k = motion.reduced ? 1 : 0.85 + 0.15 * Math.sin(t * 2 + n.id);
      const g = ctx.createRadialGradient(site.x, site.y, r * 0.2, site.x, site.y, r);
      g.addColorStop(0, 'rgba(122,106,208,0.16)'); g.addColorStop(1, 'rgba(122,106,208,0)');
      ctx.save(); ctx.fillStyle = g; ctx.globalAlpha = k; ctx.beginPath(); ctx.arc(site.x, site.y, r, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    } else if (n.type === 'igd') {
      // its aura: a gold glow that breathes, ringed by a band of gold dots turning slowly (stronger with its level);
      // still with reduced motion
      const lv = nodeLevel(n), breathe = motion.reduced ? 0.5 : 0.5 + 0.5 * Math.sin(t * 2.2 + n.id), R0 = 58 + 8 * lv;
      ctx.save();
      const g = ctx.createRadialGradient(site.x, site.y, 18, site.x, site.y, R0 + 10 * breathe);
      g.addColorStop(0, `rgba(255,200,90,${0.6 + 0.1 * lv})`); g.addColorStop(1, 'rgba(255,214,120,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(site.x, site.y, R0 + 10 * breathe, 0, Math.PI * 2); ctx.fill();
      const turn = motion.reduced ? 0 : t * 0.5, dots = 10 + 2 * lv;
      ctx.fillStyle = '#c8922a';
      for (let i = 0; i < dots; i++) { const a = turn + (i / dots) * Math.PI * 2, r = R0 - 6 + 2 * breathe; ctx.globalAlpha = 0.7 + 0.3 * (i % 2); ctx.beginPath(); ctx.arc(site.x + Math.cos(a) * r, site.y + Math.sin(a) * r * 0.82, 3.2, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = 'rgba(106,90,30,0.8)'; ctx.lineWidth = 1; ctx.stroke(); }
      ctx.globalAlpha = 1;
      // its threads, and a faint gold glow under each node it strengthens
      // (each thread flows from the IgD towards the node; still with reduced motion). In a wave the threads show only
      // while the IgD, or the node, is pointed at or selected, so they don't criss-cross the fight; the tags stay.
      ctx.lineCap = 'round';
      for (const o of s.nodes) if (o !== n && !o.off && boostersOf(s, o).includes(n)) {
        const q = siteById(o.site);
        if (s.phase !== 'combat' || focus(n.site) || focus(o.site)) {
          ctx.setLineDash([]); ctx.strokeStyle = 'rgba(200,146,42,0.35)'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(site.x, site.y); ctx.lineTo(q.x, q.y); ctx.stroke();
          ctx.setLineDash([3, 9]); ctx.lineDashOffset = motion.reduced ? 0 : -t * 26; ctx.strokeStyle = '#b07a1a'; ctx.lineWidth = 3.2;
          ctx.beginPath(); ctx.moveTo(site.x, site.y); ctx.lineTo(q.x, q.y); ctx.stroke();
        }
        const h = ctx.createRadialGradient(q.x, q.y, 12, q.x, q.y, 50); h.addColorStop(0, `rgba(255,200,90,${0.5 + 0.15 * breathe})`); h.addColorStop(1, 'rgba(255,200,90,0)');
        ctx.fillStyle = h; ctx.beginPath(); ctx.arc(q.x, q.y, 50, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }
  }
}

/** Whether a node's damage is enough to show a bar for (a scratch is not). */
const worn = (n: State['nodes'][number]) => nodeHp(n) < CONFIG.nodeHealth.max * 0.95;
/** What is about to befall a node, shown before it does: HIV's thread feeling its way to the node it will seize, a red
 *  ring closing on the node the flesh-eating strep reaches next, and the poison Pseudomonas sheds drifting to each node
 *  in its reach. Returns how near each threatened node is to its blow (0 to 1), by its id. */
function drawNodeThreats(ctx: CanvasRenderingContext2D, s: State, t: number): Map<number, number> {
  const near = new Map<number, number>();
  if (s.phase !== 'combat') return near;
  const still = motion.reduced;
  for (const p of s.pathogens) {
    const st = CONFIG.pathogens[p.type];
    if (p.hp <= 0 || p.s <= 0 || !(st.toxin || st.latches || st.tramples) || hidden(s, p)) continue;
    const q = shownPos(p), at = pathogenPos(p);
    ctx.save(); ctx.lineCap = 'round';
    if (st.toxin) for (const n of s.nodes) {
      const site = siteById(n.site);
      if (broken(n) || Math.hypot(site.x - at.x, site.y - at.y) > st.toxin.reach) continue;
      const dx = site.x - q.x, dy = site.y - q.y, d = Math.hypot(dx, dy) || 1;
      for (let i = 0; i < 6; i++) {
        const u = ((still ? 0 : t * 0.7) + i / 6 + p.id * 0.37) % 1, w = Math.sin(u * 9 + i * 2) * 5;
        ctx.globalAlpha = 0.85 * Math.min(1, u * 5, (1 - u) * 4);
        ctx.beginPath(); ctx.arc(q.x + dx * u - (dy / d) * w, q.y + dy * u + (dx / d) * w, 2.4 + (i % 3) * 0.9, 0, Math.PI * 2);
        ctx.fillStyle = '#3f9aa6'; ctx.fill(); ctx.strokeStyle = '#123c48'; ctx.lineWidth = 0.9; ctx.stroke();
      }
    }
    const left = p.latchT ?? Infinity, prey = st.latches && left < SEIZE_WARN ? latchTarget(s, p) : null;
    if (prey) {
      const k = 1 - Math.max(0, left) / SEIZE_WARN, site = siteById(prey.site), dx = site.x - q.x, dy = site.y - q.y, d = Math.hypot(dx, dy) || 1, end = d * k;
      near.set(prey.id, k);
      ctx.beginPath(); ctx.moveTo(q.x, q.y);
      for (let u = 8; u <= end; u += 8) { const w = Math.sin(u * 0.12 - (still ? 0 : t * 9)) * 5 * Math.min(1, u / 40); ctx.lineTo(q.x + (dx / d) * u - (dy / d) * w, q.y + (dy / d) * u + (dx / d) * w); }
      ctx.strokeStyle = 'rgba(253,246,228,0.8)'; ctx.lineWidth = 6; ctx.stroke(); ctx.strokeStyle = '#5a2878'; ctx.lineWidth = 3; ctx.stroke();
      closingRing(ctx, site.x, site.y, k, '#5a2878');
    }
    const next = st.tramples ? trampleNext(s, p) : null;
    if (next && next.gap < TRAMPLE_WARN) {
      const k = 1 - next.gap / TRAMPLE_WARN, site = siteById(next.node.site);
      near.set(next.node.id, k); closingRing(ctx, site.x, site.y, k, '#a3271c');
    }
    ctx.restore();
  }
  return near;
}
/** How long before HIV seizes a node it shows (seconds), and how near the flesh-eating strep is when its next one does
 *  (map units along its way). */
const SEIZE_WARN = 1.4, TRAMPLE_WARN = 95;
/** Four brackets closing on a node as its blow comes nearer. */
function closingRing(ctx: CanvasRenderingContext2D, x: number, y: number, k: number, ink: string) {
  const r = (70 - 26 * k) * figure;
  ctx.beginPath();
  for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + (i * Math.PI) / 2; ctx.moveTo(x + Math.cos(a - 0.34) * r, y + Math.sin(a - 0.34) * r); ctx.arc(x, y, r, a - 0.34, a + 0.34); }
  ctx.globalAlpha = Math.min(1, 0.3 + k); ctx.strokeStyle = 'rgba(253,246,228,0.85)'; ctx.lineWidth = 6; ctx.stroke(); ctx.strokeStyle = ink; ctx.lineWidth = 3; ctx.stroke(); ctx.globalAlpha = 1;
}

/** What a node wears: the marks it has earned, an IgD's gold tag, the arrow of one that can evolve, its health once hurt,
 *  and why it is silent. Written once every node is drawn, so that none is hidden by the node below it. */
function drawNodeWear(ctx: CanvasRenderingContext2D, s: State, view: View, node: LymphNode, site: { x: number; y: number }, t: number) {
  // (the marks it has earned sit at its lower right, clear of its health bar and of an IgD's tag)
  if (!node.off) drawMarkings(ctx, markingsOf(node), site.x + 40, site.y + 24);
  if (node.type === 'ige') igeWear(ctx, s, node, site.x, site.y, t);
  // a node an IgD strengthens wears a gold tag with how much (the IgD's threads run to it)
  const boost = node.off ? 0 : boostOf(s, node);
  if (boost > 0) boostTag(ctx, site.x - 38, site.y + 30, boost);
  // between waves, a gold arrow on each node the player has the gold to level up
  if (s.phase === 'prep' && nodeLevel(node) < 3 && (view.levelGold ?? 0) >= levelUpPrice(node, s)) levelArrow(ctx, site.x + (node.type === 'igg' ? 45 : 40), site.y - (node.type === 'igg' ? 0 : 26), t); // (beside an IgG's letter: its arms' ends show what it hunts)
  // a node that can still be cancelled wears a small dashed ring
  if (node.paid != null && s.phase === 'prep') { ctx.strokeStyle = 'rgba(42,30,24,0.5)'; ctx.lineWidth = 1.5; ctx.setLineDash([3, 4]); ctx.beginPath(); ctx.arc(site.x, site.y, 38, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]); }
  // its health, once a pathogen has done it real damage (for good, until repaired): a bar below it, green to red
  if (worn(node)) {
    const k = Math.max(0, nodeHp(node) / CONFIG.nodeHealth.max), col = k > 0.6 ? '#4a8a3a' : k > 0.3 ? '#c8902a' : '#b8321e';
    const w = 54, h = 8, bx = site.x - w / 2, by = site.y + 27;
    ctx.save();
    ctx.fillStyle = 'rgba(42,30,24,0.55)'; ctx.fillRect(bx - 1.5, by - 1.5, w + 3, h + 3);
    ctx.fillStyle = 'rgba(240,230,210,0.9)'; ctx.fillRect(bx, by, w, h);
    if (k > 0) { ctx.fillStyle = col; ctx.fillRect(bx, by, w * k, h); }
    ctx.restore();
  }
  const seizer = node.heldBy != null ? s.pathogens.find((p) => p.id === node.heldBy && p.hp > 0) : undefined;
  if (seizer) {
    // seized by HIV: a violet thread from it to the node
    const q = shownPos(seizer);
    ctx.save(); ctx.strokeStyle = 'rgba(90,40,120,0.7)'; ctx.lineWidth = 2.5; ctx.setLineDash([6, 5]); ctx.lineDashOffset = motion.reduced ? 0 : -t * 30;
    ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.lineTo(site.x, site.y); ctx.stroke(); ctx.restore();
  }
  if (node.off) {
    // silent: struck through, in red ink if broken, else violet
    const brk = broken(node), ink = brk ? '#8a2a1a' : '#5a2878';
    ctx.save(); ctx.strokeStyle = brk ? 'rgba(138,42,26,0.9)' : 'rgba(90,40,120,0.9)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(site.x - 26, site.y - 20); ctx.lineTo(site.x + 26, site.y + 20); ctx.moveTo(site.x + 26, site.y - 20); ctx.lineTo(site.x - 26, site.y + 20); ctx.stroke(); ctx.restore();
    mapWord(ctx, brk ? 'broken' : seizer ? 'seized' : (node.stunT ?? 0) > 0 ? `out ${Math.ceil(node.stunT!)} s` : 'off', site.x, site.y + (worn(node) ? 53 : 42), ink, 16, true);
  } else {
    // the strength it has lost, to a pathogen or to the crowd it stands in (with a node in hand: what it would lose)
    // (a node the place in hand would crowd: its efficiency now and after, so the cost is read before it is paid)
    const now = strengthOf(s, node), then = s.phase === 'prep' ? view.ghost?.crowds.find((c) => c.id === node.id)?.share : undefined, k = then ? now / crowdShare(crowdOf(s, node)) * then : now;
    if (then) lossTag(ctx, site.x, site.y + (worn(node) ? 58 : 50), `${share(now)} → ${share(k)}`, 16 * label);
    else if (k < 0.999) lossTag(ctx, site.x, site.y + (worn(node) ? 58 : 50), lost(k), 17 * label);
  }
}
const lost = (k: number) => `−${Math.round((1 - k) * 100)}%`, share = (k: number) => `${Math.round(k * 100)}%`;
/** The nodes from the top of the map down: where they stand close, the lower one is drawn over the upper, as in any
 *  picture. No place is marked but the special ones: a node may stand anywhere along a wall. */
function drawSites(ctx: CanvasRenderingContext2D, s: State, view: View, t: number) {
  const nodes = s.nodes.map((node) => ({ node, site: siteById(node.site) })).sort((a, b) => a.site.y - b.site.y), g = s.phase === 'prep' ? view.ghost : null, w = CONFIG.vesselRestWidth * VESSEL_DRAW;
  drawSpecials(ctx, s, view.hoverPlace);
  drawNodeAuras(ctx, s, view, t);
  const dread = drawNodeThreats(ctx, s, t);
  // under all of them: the tether of each to the vessel it stands on, and how far a node reaches
  if (display.ambient && scenery().stir) for (const { node, site } of nodes) drawNodeGround(ctx, node, site);
  ctx.lineWidth = 2.4; ctx.strokeStyle = 'rgba(42,30,24,0.55)'; ctx.beginPath();
  for (const { site } of nodes) { ctx.moveTo(site.x, site.y); ctx.lineTo(site.anchor.x, site.anchor.y); }
  ctx.stroke();
  for (const { node, site } of nodes) {
    const hot = view.hoverSite === node.site || view.selectedSite === node.site;
    if (!(hot || (s.phase === 'prep' && !g))) continue; // (with a node in hand only its own reach is shown)
    ctx.fillStyle = 'rgba(42,30,24,0.05)'; ctx.strokeStyle = hot ? 'rgba(42,30,24,0.6)' : 'rgba(42,30,24,0.25)'; ctx.lineWidth = 2; ctx.setLineDash([8, 7]);
    ctx.beginPath(); ctx.arc(site.x, site.y, nodeRange(s, node), 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.setLineDash([]);
  }
  // with nothing in hand, the spot under the pointer: a dashed ring, there only while it is pointed at
  if (s.phase === 'prep' && !view.pick && view.hoverPlace && !view.selectedSite) { const q = view.hoverPlace; ctx.strokeStyle = 'rgba(42,30,24,0.85)'; ctx.lineWidth = 2.8; ctx.setLineDash([7, 5]); ctx.beginPath(); ctx.arc(q.x, q.y, CONFIG.placement.nodeDiameter / 2, 0, Math.PI * 2); ctx.moveTo(q.x, q.y); ctx.lineTo(q.anchor.x, q.anchor.y); ctx.stroke(); ctx.setLineDash([]); }
  if (view.showing?.length) { ctx.strokeStyle = '#6d4408'; ctx.lineWidth = 3.4; ctx.setLineDash([10, 6]); for (const q of view.showing) { ctx.beginPath(); ctx.ellipse(q.x, q.y, 52 + (motion.reduced ? 0 : 3 * Math.sin(t * 2.4)), 46 + (motion.reduced ? 0 : 3 * Math.sin(t * 2.4)), -0.2, 0, Math.PI * 2); ctx.stroke(); } ctx.setLineDash([]); }
  if (s.phase === 'prep' && view.pick) drawWalls(ctx, s, view.moving ? s.nodes.find((n) => n.site === view.moving) : undefined);
  if (g && siteById(g.site)) drawGhostUnder(ctx, s, g, rangeAt(s, g.type, siteById(g.site), g.but), w); // (the reach the node would really have there: sim.ts)
  for (const { node, site } of nodes) {
      if (view.moving === node.site) ctx.globalAlpha = 0.3;
      crowdMark(ctx, site.x, site.y, crowdShare(crowdOf(s, node)));
      if (node.off) ctx.globalAlpha = 0.4;
      // it kicks back from the way it fired, and settles (still with reduced motion)
      // (and it trembles as a blow comes near)
      const shiver = motion.reduced ? 0 : Math.sin(t * 41) * 2.2 * (dread.get(node.id) ?? 0);
      const kick = motion.reduced || node.aim == null ? 0 : (node.flash / 0.4) * 6, kx = site.x + shiver - Math.cos(node.aim ?? 0) * kick, ky = site.y - Math.sin(node.aim ?? 0) * kick;
      if (node.type === 'ige' && s.phase === 'combat' && !node.off) igeCharge(ctx, kx, ky, node.cd / CONFIG.nodes.ige.cooldown, t);
      // (what moves on an evolved node: still with reduced motion or at the lowest quality; an IgG's arm turns to
      // what it last fired at, and to its vessel before that)
      const nlv = nodeLevel(node);
      const life = nlv > 1 ? { t: motion.reduced || display.quality === 'low' ? 0 : t + node.id * 1.7, aim: node.aim ?? Math.atan2(site.anchor.y - site.y, site.anchor.x - site.x), charge: s.phase === 'combat' && !node.off ? ((node.fired ?? 0) % CONFIG.evolve.igm.every) / (CONFIG.evolve.igm.every - 1) : 0, blaze: !node.off && blazing(s, node) } : undefined;
      // (it gathers itself in the last moment before it fires: a slight swell from its real cooldown, in a wave only)
      const gather = motion.reduced || s.phase !== 'combat' || node.off || node.type === 'ifn' || node.type === 'igd' ? 0 : windup(node.cd, CONFIG.nodes[node.type].cooldown, s.pathogens.length > 0);
      // each form is larger than the last, and a node evolving draws in, swells and settles into its new size
      // (drawing only: its site and reach are what they were; with reduced motion it is simply its new size)
      const ev = motion.reduced || nlv < 2 ? undefined : s.rings.find((r) => r.kind === 'levelUp' && r.x === site.x && r.y === site.y);
      const size = ev ? evolveScale(ev.t / ev.dur, formScale(nlv - 1), formScale(nlv)) : formScale(nlv);
      drawNodeIcon(ctx, node.type, kx, ky, 1.05 * size * figure * (1 + 0.05 * gather), node.flash, nlv, iggSkin(node), true, life);
      ctx.globalAlpha = 1;
      // the node whose card is open wears a gilt ring (its dashes turn slowly; still with reduced motion), so it is
      // found at a glance among its neighbours
      if (view.selectedSite === site.id) {
        const r = 44 * size * figure, turn = motion.reduced ? 0 : t * 0.5;
        ctx.save(); ctx.lineCap = 'round';
        ctx.strokeStyle = 'rgba(42,30,24,0.55)'; ctx.lineWidth = 5.4; ctx.setLineDash([13, 9]); ctx.lineDashOffset = -turn * 22;
        ctx.beginPath(); ctx.arc(site.x, site.y, r, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#c9a03f'; ctx.lineWidth = 3.2; ctx.stroke();
        ctx.restore();
      }
  }
  // the node in hand itself, faint, at its place
  if (g) { const q = siteById(g.site); if (q) { ctx.globalAlpha = g.tone === 'bad' ? 0.4 : 0.68; drawNodeIcon(ctx, g.type, q.x, q.y, 1.05 * formScale(g.level ?? 1) * figure, 0, g.level ?? 1, g.targets ? iggSkin({ type: g.type, targets: g.targets }) : 'classic', false); ctx.globalAlpha = 1; } }
  for (const b of bitesOn(s)) { const q = siteById(b.node.site); drawBite(ctx, b, q.x, q.y, 31 * formScale(nodeLevel(b.node)) * figure, t, motion.reduced, display.particles); }
  for (const { node, site } of nodes) drawNodeWear(ctx, s, view, node, site, t);
  // what the place in hand would cost, on the nodes it would cost it: itself, and those round it
  if (g) { const q = siteById(g.site), was = g.but ? crowdShare(crowdOf(s, g.but)) : 1; if (q && g.near != null) lossTag(ctx, q.x, q.y + 54, 'too close', 18 * label); else if (q && g.share < 1) lossTag(ctx, q.x, q.y + 54, `${share(was)} → ${share(g.share)}`, 17 * label); }
}

const FOE_INK = { gap: 1.8, lw: 0.3, wash: FOE_WASH };
/** How much larger than its own drawing a pathogen is on the map. */
export const artScale = (type: PathogenType) => (CONFIG.pathogens[type].boss ? 1.35 : type === 'infected' ? 1.6 : type === 'jumper' ? 1.4 : 1.7);
export function drawPathogen(ctx: CanvasRenderingContext2D, type: PathogenType, x: number, y: number, angle: number, hit: number, scale = 1, t = 0, wave?: number) {
  if (CONFIG.pathogens[type].boss) { drawBoss(ctx, type as BossType, x, y, angle, hit, scale, motion.reduced ? 0 : t); return; }
  if (CONFIG.pathogens[type].taxon) { drawBacterium(ctx, type as BacteriumType, x, y, angle, hit, scale, t, wave); return; }
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale);
  const h = hit > 0 ? 'hit' : '', post = hit > 0 ? struck : undefined;
  if (painted(type)) {
    // painted: the virus spins as it goes, the jumper crouches and springs on its two legs, the hijacker rocks and
    // snatches with its claws, the taken cell heaves (still with reduced motion)
    if (type === 'virus') ctx.rotate(angle);
    else if (!motion.reduced) {
      if (type === 'jumper') { const hop = Math.abs(Math.sin(t * 6)); ctx.translate(0, -hop * 4); ctx.scale(1 + (1 - hop) * 0.08, 1 - (1 - hop) * 0.08); }
      else if (type === 'hijacker') { const g = Math.sin(t * 5); ctx.rotate(Math.sin(t * 2.5) * 0.2); ctx.scale(1 + g * 0.04, 1 - g * 0.04); }
      else { const g = Math.sin(t * 6) * 0.035; ctx.rotate(Math.sin(t * 1.7) * 0.12); ctx.scale(1 + g, 1 - g); }
    }
    drawPicture(ctx, type, hit > 0); ctx.restore(); return;
  }
  if (type === 'virus') { ctx.rotate(angle); inkSprite(ctx, `virus${h}`, 17, (c) => drawSmall(c, type, 0), FOE_INK, 6, post); }
  else if (type === 'jumper') {
    // it hops along on its spring: up and down, squashing a little as it lands (still with reduced motion)
    if (!motion.reduced) { const hop = Math.abs(Math.sin(t * 6)); ctx.translate(0, -hop * 4); ctx.scale(1 + (1 - hop) * 0.08, 1 - (1 - hop) * 0.08); }
    inkSprite(ctx, `jumper${h}`, 23, (c) => drawSmall(c, type, 0), FOE_INK, 6, post);
  }
  else if (type === 'hijacker') { ctx.rotate(t * 2); inkSprite(ctx, `hijacker${h}`, 21, (c) => drawSmall(c, type, 0), FOE_INK, 6, post); }
  else {
    // the membrane ripples: a few dozen frames of it, inked once each
    const step = Math.PI / 24, tq = Math.round((((t % Math.PI) + Math.PI) % Math.PI) / step) % 24;
    inkSprite(ctx, `infected${h}:${tq}`, 20, (c) => drawSmall(c, type, tq * step), FOE_INK, 6, post);
  }
  ctx.restore();
}

/** A virus's capsid alone, without its spikes: drawn again over a column of viruses once all their spikes are down, so
 *  each keeps a body of its own and none is lost under its neighbours' spikes. */
function drawVirusCore(ctx: CanvasRenderingContext2D, x: number, y: number, angle: number, hit: number, scale: number) {
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale); ctx.rotate(angle);
  if (painted('virus')) {
    inkSprite(ctx, `pic:viruscore${hit > 0 ? 'hit' : ''}`, 17, (c) => { c.beginPath(); c.arc(0, 0, spriteSpan('virus') * 0.3, 0, Math.PI * 2); c.clip(); layPicture(c, 'virus', spriteSpan('virus')); }, BRUSH_CUT, 5, hit > 0 ? struck : undefined);
    ctx.restore(); return;
  }
  inkSprite(ctx, `viruscore${hit > 0 ? 'hit' : ''}`, 17, (c) => drawSmall(c, 'virus', 0, true), FOE_INK, 6, hit > 0 ? struck : undefined);
  ctx.restore();
}

/** A virus, hijacker or infected cell at the origin, in colour (inked by the caller). */
function drawSmall(ctx: CanvasRenderingContext2D, type: PathogenType, t: number, core = false) {
  if (type === 'virus') {
    // a virion: a faceted icosahedral capsid with glycoprotein spikes, each tipped with a knob
    ctx.strokeStyle = C.ink; ctx.lineWidth = 1.3;
    if (!core) for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.beginPath(); ctx.moveTo(Math.cos(a) * 8, Math.sin(a) * 8); ctx.lineTo(Math.cos(a) * 12.5, Math.sin(a) * 12.5); ctx.stroke();
      ctx.fillStyle = i % 2 ? '#ff7ab8' : '#ffb0d8'; ctx.beginPath(); ctx.arc(Math.cos(a) * 13.2, Math.sin(a) * 13.2, 1.9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    const g = ctx.createRadialGradient(-3, -3, 1, 0, 0, 10); g.addColorStop(0, '#e6ccf8'); g.addColorStop(0.55, '#a878d8'); g.addColorStop(1, C.virusDark);
    const facets = (r: number) => { ctx.beginPath(); for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2 + 0.26; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); };
    facets(9); ctx.fillStyle = g; ctx.fill();
    // the capsid's triangular faces, and the coiled genome glimpsed inside
    ctx.strokeStyle = 'rgba(60,20,90,0.45)'; ctx.lineWidth = 0.8;
    for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2 + 0.26; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * 9, Math.sin(a) * 9); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(255,230,250,0.7)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(0, 0, 3.6, 0.4, 5.4); ctx.stroke();
    facets(9); ctx.strokeStyle = C.ink; ctx.lineWidth = 1.7; ctx.stroke();
  } else if (type === 'jumper') {
    // a jumping virus: a lime capsid crowned with knobbed spikes, perched on a coiled spring it leaps with
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    // the spring: a tight zig-zag coil under the body, on a small round foot
    ctx.strokeStyle = C.ink; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(0, 3);
    for (let k = 0; k < 6; k++) ctx.lineTo(k % 2 ? -5 : 5, 5 + k * 2.2);
    ctx.lineTo(0, 18); ctx.stroke();
    ctx.fillStyle = '#c9d86a'; ctx.beginPath(); ctx.ellipse(0, 19, 5.5, 2, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // the crown of spikes over its top half, each tipped with a knob
    ctx.lineWidth = 1.3;
    for (let i = 0; i < 7; i++) {
      const a = Math.PI + (i / 6) * Math.PI, cx = Math.cos(a), cy = Math.sin(a);
      ctx.beginPath(); ctx.moveTo(cx * 8, -5 + cy * 7); ctx.lineTo(cx * 12, -5 + cy * 11.5); ctx.stroke();
      ctx.fillStyle = i % 2 ? '#f2f79a' : '#a6d23a'; ctx.beginPath(); ctx.arc(cx * 12.8, -5 + cy * 12.3, 1.9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    // the body: a rounded capsid, lit from above, with a band round its middle and the coiled genome inside
    const g = ctx.createRadialGradient(-3, -9, 1, 0, -5, 10); g.addColorStop(0, '#f4fbc8'); g.addColorStop(0.55, '#9cc83a'); g.addColorStop(1, '#4a6e14');
    ctx.beginPath(); ctx.ellipse(0, -5, 9, 8, 0, 0, Math.PI * 2);
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = 'rgba(40,60,10,0.5)'; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.ellipse(0, -3.5, 8.6, 2.4, 0, 0, Math.PI); ctx.stroke();
    ctx.strokeStyle = 'rgba(250,255,220,0.75)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(0.5, -6, 3.2, 0.5, 5.3); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0, -5, 9, 8, 0, 0, Math.PI * 2); ctx.strokeStyle = C.ink; ctx.lineWidth = 1.7; ctx.stroke();
  } else if (type === 'hijacker') {
    // a hijacker: a spinning hexagonal envelope with barbed docking spikes and a dark injection core
    ctx.rotate(t * 2);
    ctx.strokeStyle = C.ink; ctx.lineWidth = 1.6;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      ctx.beginPath(); ctx.moveTo(Math.cos(a) * 8, Math.sin(a) * 8); ctx.lineTo(Math.cos(a) * 14, Math.sin(a) * 14); ctx.stroke();
      ctx.fillStyle = '#f0b4c2';
      ctx.beginPath(); ctx.moveTo(Math.cos(a) * 14 + Math.cos(a + 1.6) * 3.2, Math.sin(a) * 14 + Math.sin(a + 1.6) * 3.2); ctx.lineTo(Math.cos(a) * 19, Math.sin(a) * 19); ctx.lineTo(Math.cos(a) * 14 - Math.cos(a + 1.6) * 3.2, Math.sin(a) * 14 - Math.sin(a + 1.6) * 3.2); ctx.closePath(); ctx.fill(); ctx.stroke();
      // a smaller barb between each pair of spikes
      const b = a + Math.PI / 6; ctx.beginPath(); ctx.moveTo(Math.cos(b) * 9, Math.sin(b) * 9); ctx.lineTo(Math.cos(b) * 12.5, Math.sin(b) * 12.5); ctx.stroke();
    }
    const g = ctx.createRadialGradient(-2, -2, 1, 0, 0, 10); g.addColorStop(0, '#f0a8b8'); g.addColorStop(0.6, C.hijacker); g.addColorStop(1, C.hijackerDark);
    ctx.fillStyle = g;
    ctx.beginPath(); for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; ctx.lineTo(Math.cos(a) * 9.5, Math.sin(a) * 9.5); } ctx.closePath(); ctx.fill();
    ctx.strokeStyle = C.ink; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.strokeStyle = 'rgba(70,10,30,0.5)'; ctx.lineWidth = 0.8; ctx.beginPath(); for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; ctx.lineTo(Math.cos(a) * 5.5, Math.sin(a) * 5.5); } ctx.closePath(); ctx.stroke();
    ctx.fillStyle = '#2a1008'; ctx.beginPath(); ctx.arc(0, 0, 3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ff9ab0'; ctx.beginPath(); ctx.arc(0, 0, 1.2, 0, Math.PI * 2); ctx.fill();
  } else {
    // an infected white cell: a sickly, rippling membrane; its lobed nucleus; new virions crowding inside; a red glare
    ctx.beginPath();
    for (let i = 0; i <= 24; i++) { const a = (i / 24) * Math.PI * 2; const r = 15 + Math.sin(a * 5 + t * 6) * 1.8 + Math.sin(a * 9 - t * 4) * 0.8; i ? ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r) : ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
    ctx.closePath();
    const g = ctx.createRadialGradient(-4, -5, 2, 0, 0, 17); g.addColorStop(0, '#e2d0ee'); g.addColorStop(0.7, '#b89ad0'); g.addColorStop(1, '#7a5a98');
    ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = '#4a1e70'; ctx.lineWidth = 2.4; ctx.stroke();
    ctx.fillStyle = 'rgba(80,40,110,0.55)'; // a lobed nucleus, pushed aside
    for (const [dx, dy, r] of [[-6, 3, 4.2], [-2, 7, 3.6], [-8, -2, 3.4]]) { ctx.beginPath(); ctx.arc(dx, dy, r, 0, Math.PI * 2); ctx.fill(); }
    ctx.strokeStyle = '#3a0a1a'; ctx.lineWidth = 0.8;
    for (const [dx, dy] of [[4, -3], [7, 3], [2, 4], [6, -8], [9, -2]]) { ctx.fillStyle = C.hijacker; ctx.beginPath(); ctx.arc(dx, dy, 2.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
    ctx.fillStyle = '#ff2a2a'; ctx.beginPath(); ctx.arc(-3, -9, 1.9, 0, Math.PI * 2); ctx.arc(4, -9, 1.9, 0, Math.PI * 2); ctx.fill();
  }
}

/** The mark every one of the player's cells moves on, whatever its kind: a pale blue wash in the blood round it, edged
 *  with a fine line (a node has its ivory edge; a pathogen has neither). Drawn under all the cells, so none is hidden
 *  by its neighbour's. `r`: the cell's own radius. */
function friendHalo(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  const R = r * 1.5, g = ctx.createRadialGradient(x, y, r * 0.8, x, y, R);
  g.addColorStop(0, 'rgba(150,196,220,0.85)'); g.addColorStop(1, 'rgba(150,196,220,0.18)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, R, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(52,104,136,0.5)'; ctx.lineWidth = 1.3; ctx.stroke();
}
export function drawWhiteCell(ctx: CanvasRenderingContext2D, x: number, y: number, hit: number, t: number, scale = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale);
  if (painted('white')) { // (its arms reach and draw in as it goes)
    if (!motion.reduced) { const g = Math.sin(t * 3.4) * 0.03; ctx.rotate(Math.sin(t * 1.1) * 0.1); ctx.scale(1 + g, 1 - g); }
    drawPicture(ctx, 'white', hit > 0); ctx.restore(); return;
  }
  const tq = cellFrame(t); // (its membrane ripples: 12 frames)
  inkSprite(ctx, `cell${hit > 0 ? 'hit' : ''}:${tq}`, 22, (c) => whiteCellArt(c, hit, tq * CELL_STEP), CELL_INK);
  ctx.restore();
}
/** The immune cells' membranes move through 12 drawn frames (each inked once and kept). */
const CELL_STEP = Math.PI / 24, CELL_INK = { gap: 1.8, lw: 0.3, wash: 0.66, tone: -0.12 };
const cellFrame = (t: number) => (motion.reduced ? 0 : Math.round((((t % (Math.PI / 2)) + Math.PI / 2) % (Math.PI / 2)) / CELL_STEP) % 12);
/** An immune cell from its inked frames, centred at (x, y), `r` across its body (its art is 20 units across). */
function inkedCell(ctx: CanvasRenderingContext2D, key: string, art: (c: CanvasRenderingContext2D, t: number) => void, x: number, y: number, r: number, t: number, spin = 0) {
  const f = cellFrame(t);
  ctx.save(); ctx.translate(x, y); ctx.scale(r / 17, r / 17); if (spin) ctx.rotate(spin);
  inkSprite(ctx, `${key}:${f}`, 26, (c) => art(c, f * CELL_STEP), CELL_INK);
  ctx.restore();
}

/** What the nodes have in the air, over everything it passes, each kind flying in its own way: IgM's five-armed star
 *  turns as it comes, IgG's single Y flies straight on a long fine line, IgA's pair tumbles on a string of mucus,
 *  IgE's harpoon drags a jagged spark, and complement (no antibody) is a clutch of protein beads. */
function drawShots(ctx: CanvasRenderingContext2D, s: State, t: number) {
  const still = motion.reduced, trails = scenery().trails > 0; // (the trail behind each: the fourth thing a lighter drawing gives up)
  for (const sh of s.shots) {
    const col = NODE_COLORS[sh.type], z = LEVEL_SCALE[sh.level - 1] * SHOT_SHOW * figure, k = Math.min(1, sh.t / sh.dur), way = Math.atan2(sh.y - sh.sy, sh.x - sh.sx), gone = Math.hypot(sh.x - sh.sx, sh.y - sh.sy);
    // (the stars of a volley swing out from one another and close in on what each is meant for)
    const swing = (sh.fan ?? 0) * 34, bow = Math.sin(Math.PI * k) * swing, a = way + (swing ? Math.atan2(Math.PI * Math.cos(Math.PI * k) * swing, gone / Math.max(k, 0.05)) : 0);
    ctx.save(); ctx.translate(sh.x - Math.sin(way) * bow, sh.y + Math.cos(way) * bow); ctx.rotate(a); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const back = Math.min(gone, (sh.type === 'igg' ? 96 : 44) * z);
    if (back > 6 && !still && trails) {
      if (sh.type === 'iga' || sh.type === 'cmp') {
        for (let i = 1; i <= 4; i++) { const d = i * 10 * z; if (d > back) break; ctx.globalAlpha = 0.85 - i * 0.17; ctx.fillStyle = col.base; ctx.strokeStyle = col.dark; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.arc(-d, Math.sin(d * 0.24 + t * 16) * 3.4 * z, (3.4 - i * 0.55) * z, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
      } else if (sh.type === 'ige') {
        ctx.beginPath(); ctx.moveTo(-8 * z, 0); for (let i = 1; i <= 5; i++) ctx.lineTo(-8 * z - (back - 8 * z) * (i / 5), (i % 2 ? 1 : -1) * (5 - i * 0.7) * z);
        ctx.globalAlpha = 0.5; ctx.strokeStyle = '#ffe0ee'; ctx.lineWidth = 4.6 * z; ctx.stroke(); ctx.globalAlpha = 0.85; ctx.strokeStyle = col.dark; ctx.lineWidth = 1.7 * z; ctx.stroke();
      } else {
        // a tapering wash behind it
        const w = (sh.type === 'igg' ? 2 : 4.6) * z, g = ctx.createLinearGradient(-back, 0, 0, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, sh.type === 'igg' ? col.dark : col.base);
        ctx.globalAlpha = 0.75; ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-back, 0); ctx.lineTo(0, -w); ctx.lineTo(0, w); ctx.closePath(); ctx.fill();
      }
    }
    ctx.globalAlpha = 1; ctx.scale(z, z);
    if (!still) ctx.rotate(sh.type === 'igm' ? t * 9 : sh.type === 'iga' || sh.type === 'cmp' ? Math.sin(t * 13 + sh.nodeId) * 0.7 : 0);
    drawMolecule(ctx, sh.type);
    ctx.restore();
  }
}
/** How much larger what a node throws is drawn than it was made (it was hard to follow at its own size). */
const SHOT_SHOW = 1.35;

/** What a node throws, at the origin, heading right: IgM a five-armed pentamer, IgG a single Y, IgA a paired dimer,
 *  IgE a long-stemmed Y like a harpoon, complement three protein beads. */
function drawMolecule(ctx: CanvasRenderingContext2D, type: NodeType) {
  const col = NODE_COLORS[type];
  ctx.save(); ctx.rotate(Math.PI / 2); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  // each Y in pen on a paper edge, with a line of its node's colour down the middle
  const Y = (rot: number, k: number, w: number) => {
    ctx.save(); ctx.rotate(rot); ctx.scale(k, k);
    ctx.beginPath(); ctx.moveTo(0, 6); ctx.lineTo(0, 0); ctx.lineTo(-4, -5); ctx.moveTo(0, 0); ctx.lineTo(4, -5);
    for (const [style, lw] of [['rgba(253,246,228,0.9)', w + 2], [INKC, w], [col.base, w * 0.45]] as const) { ctx.strokeStyle = style; ctx.lineWidth = lw; ctx.stroke(); }
    ctx.restore();
  };
  const bead = (x: number, y: number, r: number, fill: string) => { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = INKC; ctx.lineWidth = 1; ctx.stroke(); };
  if (type === 'igm') { for (let i = 0; i < 5; i++) Y((i / 5) * Math.PI * 2, 0.9, 2.6); bead(0, 0, 3, col.light); }
  else if (type === 'igg') Y(0, 1.3, 3);
  else if (type === 'ige') {
    ctx.strokeStyle = INKC; ctx.lineWidth = 3.4; ctx.beginPath(); ctx.moveTo(0, 14); ctx.lineTo(0, 0); ctx.stroke();
    Y(0, 1.7, 2.6);
  } else if (type === 'cmp') { bead(0, -5, 4, col.base); bead(-4.4, 3, 3.6, col.light); bead(4.4, 3, 3.6, col.light); }
  else { Y(-0.5, 1, 2.6); Y(Math.PI - 0.5, 1, 2.6); bead(0, 0, 2.4, col.light); }
  ctx.restore();
}

/** A pathogen's wear as it loses health, drawn over its (cached) sprite: past a quarter lost a faded wash and a crack,
 *  past half more cracks, past three quarters it is splitting, ink weeping from it. Seeded by its id, so each
 *  wears its own way and the cracks hold still. `r`: about its radius. */
function wear(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, frac: number, id: number) {
  const stage = frac > 0.75 ? 0 : frac > 0.5 ? 1 : frac > 0.25 ? 2 : 3;
  if (!stage) return;
  const R = seeded(id * 131 + 17);
  ctx.save(); ctx.translate(x, y); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  // its colour draining: a pale wash over it
  ctx.fillStyle = `rgba(242,232,212,${0.1 + 0.08 * stage})`; ctx.beginPath(); ctx.arc(0, 0, r * 0.85, 0, Math.PI * 2); ctx.fill();
  // cracks running in from its rim, each with a fork
  ctx.strokeStyle = 'rgba(42,30,24,0.8)'; ctx.lineWidth = Math.max(1.1, r / 14);
  for (let i = 0; i < stage * 2 - 1; i++) {
    const a = R() * Math.PI * 2, len = r * (0.45 + R() * 0.35), bend = (R() - 0.5) * 0.9;
    const x0 = Math.cos(a) * r * 0.95, y0 = Math.sin(a) * r * 0.95, xm = Math.cos(a + bend * 0.5) * (r * 0.95 - len * 0.5), ym = Math.sin(a + bend * 0.5) * (r * 0.95 - len * 0.5);
    const x1 = Math.cos(a + bend) * (r * 0.95 - len), y1 = Math.sin(a + bend) * (r * 0.95 - len);
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(xm, ym); ctx.lineTo(x1, y1); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(xm, ym); ctx.lineTo(xm + Math.cos(a + 2) * len * 0.3, ym + Math.sin(a + 2) * len * 0.3); ctx.stroke();
  }
  if (stage === 3) {
    // split open: a dark gash and drops of ink weeping from it
    const a = R() * Math.PI * 2;
    ctx.strokeStyle = '#6e2622'; ctx.lineWidth = Math.max(1.6, r / 9);
    ctx.beginPath(); ctx.moveTo(Math.cos(a) * r * 0.7, Math.sin(a) * r * 0.7); ctx.lineTo(Math.cos(a + Math.PI) * r * 0.2, Math.sin(a + Math.PI) * r * 0.2); ctx.stroke();
    ctx.fillStyle = 'rgba(42,30,24,0.75)';
    for (let i = 0; i < 3; i++) { const b = R() * Math.PI * 2; ctx.beginPath(); ctx.arc(Math.cos(b) * r * 1.05, Math.sin(b) * r * 1.05, Math.max(1, r / 12) * (0.7 + R() * 0.6), 0, Math.PI * 2); ctx.fill(); }
  }
  ctx.restore();
}

/** A pathogen that heals itself: a small green cross, pulsing, on its shoulder while it is hurt. */
function regenMark(ctx: CanvasRenderingContext2D, x: number, y: number, t: number) {
  const k = motion.reduced ? 1 : 0.85 + 0.15 * Math.sin(t * 5);
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  ctx.beginPath(); ctx.arc(0, 0, 8.5, 0, Math.PI * 2); ctx.fillStyle = '#e4f0d4'; ctx.fill(); ctx.strokeStyle = INKC; ctx.lineWidth = 1.3; ctx.stroke();
  ctx.fillStyle = '#3e8a3a'; ctx.fillRect(-1.8, -5.2, 3.6, 10.4); ctx.fillRect(-5.2, -1.8, 10.4, 3.6);
  ctx.restore();
}

/** IgE gathering itself before it fires: an amber glow round the node, swelling as its next shot nears (`left`: the
 *  share of its reload still to go). */
export function igeCharge(ctx: CanvasRenderingContext2D, x: number, y: number, left: number, t: number) {
  // only in the last quarter of its reload, small and faint, so it hints at the shot without clouding the field. Held
  // at full once it is ready: an IgE waiting for a target counts on below zero, and the glow used to grow with it into
  // an orange fog over the map.
  const k = Math.min(1, Math.max(0, 1 - left / 0.25));
  if (k <= 0) return;
  const r = 22 + 4 * k + (motion.reduced ? 0 : Math.sin(t * 18) * 0.8 * k);
  const g = ctx.createRadialGradient(x, y, 12, x, y, r); g.addColorStop(0, `rgba(240,170,60,${0.14 * k})`); g.addColorStop(1, 'rgba(240,170,60,0)');
  ctx.save(); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.restore();
}

/** IgE wearing out: a crack across it for each wave it has fought, and on its last wave a flickering "last wave" tag
 *  (and in the build phase before, so it can be planned for). */
function igeWear(ctx: CanvasRenderingContext2D, s: State, n: LymphNode, x: number, y: number, t: number) {
  const fought = n.wavesFought, id = n.id, left = igeLife(s, n) - fought;
  if (fought > 0) {
    const R = seeded(id * 71 + 5);
    ctx.save(); ctx.strokeStyle = 'rgba(42,30,24,0.75)'; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
    for (let i = 0; i < Math.min(fought, 3); i++) {
      const a = R() * Math.PI * 2, x0 = x + Math.cos(a) * 24, y0 = y + Math.sin(a) * 24;
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0 - Math.cos(a) * 9 + (R() - 0.5) * 6, y0 - Math.sin(a) * 9 + (R() - 0.5) * 6); ctx.lineTo(x0 - Math.cos(a) * 16, y0 - Math.sin(a) * 16); ctx.stroke();
    }
    ctx.restore();
  }
  if (left === 1) {
    const on = s.phase !== 'combat' || motion.reduced || Math.sin(t * 6) > -0.3;
    if (on) {
      ctx.save(); ctx.translate(x, y - 40); ctx.scale(label, label);
      ctx.font = 'italic 700 16px Palatino, Georgia, serif'; const w = ctx.measureText('last wave').width + 16;
      inkTag(ctx, -w / 2, -23, w, 23, WASH.red, 5);
      inkText(ctx, 'last wave', 0, -6, INK_RED, 16); ctx.restore();
    }
  }
}

/** The nearest ordinary pathogen closing on the organ: a soft red pulse where its vessel meets the organ, stronger
 *  the closer it is (from 80% of the way in). Bosses have their own warning. */
function approachWarning(ctx: CanvasRenderingContext2D, s: State, t: number) {
  const near = new Map<VesselId, number>();
  for (const p of s.pathogens) {
    if (p.hp <= 0 || hidden(s, p) || CONFIG.pathogens[p.type].boss) continue;
    const ves = VESSELS[p.vessel], k = (p.s / ves.length - 0.8) / 0.2;
    if (k > 0 && k > (near.get(p.vessel) ?? 0)) near.set(p.vessel, Math.min(1, k));
  }
  for (const [v, k] of near) {
    const ves = VESSELS[v], end = pointAt(ves, ves.length - 4), pulse = motion.reduced ? 0.6 : 0.5 + 0.5 * Math.sin(t * (6 + 8 * k));
    ctx.save(); ctx.strokeStyle = `rgba(168,40,34,${(0.25 + 0.5 * k) * (0.5 + 0.5 * pulse)})`; ctx.lineWidth = 3 + 3 * k; ctx.setLineDash([9, 6]);
    ctx.beginPath(); ctx.arc(end.x, end.y, 30 + 12 * pulse, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
  }
}

/** Where pathogens crowd so close they can't be told apart (five or more within a small stretch of one vessel), a
 *  "×N" tag over the crowd, so its size reads at a glance. */
/** The crowds on the map: five or more ordinary pathogens within 70 units of each other along one vessel count as
 *  one crowd, shown with a single count and a single health bar for all of it (CROWD_MIN, CROWD_SPAN). Also, for
 *  each pathogen, how many of its own family are pressed up close to it (0 to 2: the one ahead and the one behind). */
export const CROWD_MIN = 5, CROWD_SPAN = 70, PRESS = 40;
export interface Crowds { ids: Set<number>; groups: { x: number; y: number; n: number; hp: number; max: number }[]; near: Map<number, number> }
let lastCrowd: Crowds = { ids: new Set(), groups: [], near: new Map() };
export function findCrowds(s: State): Crowds {
  const out: Crowds = { ids: new Set(), groups: [], near: new Map() };
  const byV = new Map<VesselId, { id: number; s: number; x: number; y: number; hp: number; max: number; persona: Persona }[]>();
  for (const p of s.pathogens) {
    if (p.hp <= 0 || p.s <= 0 || hidden(s, p) || CONFIG.pathogens[p.type].boss) continue;
    const q = shownPos(p); (byV.get(p.vessel) ?? byV.set(p.vessel, []).get(p.vessel)!).push({ id: p.id, s: p.s, x: q.x, y: q.y, hp: p.hp, max: p.maxHp, persona: personaOf(p.type) });
  }
  for (const list of byV.values()) {
    list.sort((a, b) => a.s - b.s);
    for (let i = 0; i < list.length;) {
      let j = i; while (j + 1 < list.length && list[j + 1].s - list[i].s < CROWD_SPAN) j++;
      const n = j - i + 1;
      if (n >= CROWD_MIN) {
        const g = list.slice(i, j + 1);
        for (const m of g) out.ids.add(m.id);
        out.groups.push({ x: g.reduce((a, b) => a + b.x, 0) / n, y: Math.min(...g.map((b) => b.y)) - 44, n, hp: g.reduce((a, b) => a + b.hp, 0), max: g.reduce((a, b) => a + b.max, 0) });
      }
      i = j + 1;
    }
    // (pressed up: the nearest of its own family ahead of it and behind it, within PRESS)
    const last = new Map<Persona, { id: number; s: number }>();
    for (const m of list) {
      const prev = last.get(m.persona);
      if (prev && m.s - prev.s < PRESS) { out.near.set(m.id, (out.near.get(m.id) ?? 0) + 1); out.near.set(prev.id, (out.near.get(prev.id) ?? 0) + 1); }
      last.set(m.persona, m);
    }
  }
  return out;
}
/** Each crowd's count, with one bar for the health of all of it. */
function stackCounts(ctx: CanvasRenderingContext2D, _s: State) {
  for (const g of lastCrowd.groups) {
    const hurt = g.hp < g.max, h = hurt ? 32 : 24;
    ctx.save(); ctx.translate(g.x, g.y + 17); ctx.scale(label, label);
    inkTag(ctx, -25, -h, 50, h, WASH.red, 5); inkText(ctx, `×${g.n}`, 0, hurt ? -13 : -6, INK_RED, 18);
    if (hurt) inkBar(ctx, -20, -9, 40, 4.5, g.hp / g.max, WASH.red);
    ctx.restore();
  }
}
/** A death close by, for the one at `q`: the way straight away from the nearest fresh one, and how fresh it is. */
function scareOf(scares: readonly { x: number; y: number; t: number }[], q: { x: number; y: number }): { ux: number; uy: number; k: number } | undefined {
  let best: { ux: number; uy: number; k: number } | undefined, bd = SCARE_REACH;
  for (const r of scares) {
    const dx = q.x - r.x, dy = q.y - r.y, d = Math.hypot(dx, dy);
    if (d < bd && d > 0.5) { bd = d; best = { ux: dx / d, uy: dy / d, k: Math.max(0, 1 - r.t / SCARE_FOR) * (1 - d / SCARE_REACH) }; }
  }
  return best;
}
// A tank's coat (src/personality.ts): the plates it has left, and the pieces that have just come away. The memory of
// what each had is the drawing's own (never the game's): a pathogen first seen is taken to have had all of them.
const coats = new WeakMap<Pathogen, number>();
const shards: { x: number; y: number; n: number; t0: number; fill: string; edge: string; seed: number }[] = [];
function drawCoat(ctx: CanvasRenderingContext2D, x: number, y: number, ang: number, rod: boolean, coat: { plates: number; fill: string; edge: string }, left: number, id: number) {
  if (left <= 0) return;
  const rx = rod ? 20.5 : 17.5, ry = rod ? 13.5 : 17.5, n = coat.plates;
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.lineJoin = 'round';
  for (let i = 0; i < n; i++) {
    // (which plates go first is the pathogen's own: scattered round it, the same every frame)
    if (((i * 5 + id) % n) >= left) continue;
    const a0 = (i / n) * Math.PI * 2 + 0.1, a1 = ((i + 1) / n) * Math.PI * 2 - 0.1;
    ctx.beginPath();
    for (let j = 0; j <= 6; j++) { const a = a0 + ((a1 - a0) * j) / 6; ctx.lineTo(Math.cos(a) * (rx + 2.2), Math.sin(a) * (ry + 2.2)); }
    for (let j = 6; j >= 0; j--) { const a = a0 + ((a1 - a0) * j) / 6; ctx.lineTo(Math.cos(a) * (rx - 1.4), Math.sin(a) * (ry - 1.4)); }
    ctx.closePath(); ctx.fillStyle = coat.fill; ctx.globalAlpha = 0.92; ctx.fill(); ctx.globalAlpha = 1; ctx.strokeStyle = coat.edge; ctx.lineWidth = 1.1; ctx.stroke();
  }
  ctx.restore();
}
/** The pieces of coat that have just come away: flung out a little, turning, and falling. */
function drawShards(ctx: CanvasRenderingContext2D, t: number) {
  for (let i = shards.length - 1; i >= 0; i--) {
    const sh = shards[i], k = (t - sh.t0) / 0.75;
    if (k < 0 || k >= 1) { shards.splice(i, 1); continue; }
    const R = seeded(sh.seed);
    ctx.save(); ctx.globalAlpha = 1 - k * k; ctx.fillStyle = sh.fill; ctx.strokeStyle = sh.edge; ctx.lineWidth = 1.1;
    for (let j = 0; j < sh.n + 1; j++) {
      const a = R() * Math.PI * 2, d = 18 + 22 * k * (0.6 + R() * 0.6), px = sh.x + Math.cos(a) * d, py = sh.y + Math.sin(a) * d * 0.8 + 34 * k * k;
      ctx.save(); ctx.translate(px, py); ctx.rotate(a + k * (R() * 8 - 4));
      ctx.beginPath(); ctx.moveTo(-5, -2); ctx.quadraticCurveTo(0, -4.5, 5, -2); ctx.lineTo(4, 2); ctx.quadraticCurveTo(0, 0, -4, 2); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }
}

function bar(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, frac: number, col: string, of?: object) {
  inkBar(ctx, x - w / 2, y, w, 5, frac, col, of ? trailOf(of, frac) : 0);
}
/** A health bar's trail (src/combatFeel.ts), kept beside whoever the bar is of: what each blow took stays up a moment
 *  as a pale band, then drains away. It stands while the game is paused; with reduced motion the band is shown its
 *  moment and then simply goes. */
const trails = new WeakMap<object, Trail>();
/** The time since the last picture, and a clock of them: the wall's, but standing while the game is paused. */
let trailDt = 0, feelT = 0;
/** A body's hit flash as drawn (src/combatFeel.ts): the game's own, but under a rain of blows or a steady burn it is
 *  not begun afresh for every one, so nothing strobes and nothing is held pale. */
const flashes = new WeakMap<object, Flash>();
function hitOf(p: Pathogen): number {
  const r = flashStep(flashes.get(p), p.hit, feelT);
  flashes.set(p, r.f);
  return r.shown;
}
function trailOf(of: object, frac: number): number {
  const tr = trailStep(trails.get(of), Math.max(0, Math.min(1, frac)), trailDt);
  trails.set(of, tr);
  return motion.reduced && tr.held >= TRAIL.hold ? frac : tr.k;
}


let flowT = 0, lastT = 0;

/** Lungs: the end of each vessel drawn again over the organ, so it plainly runs on into the lung. */
function drawVesselTip(ctx: CanvasRenderingContext2D, s: State, v: VesselId) {
  const ves = VESSELS[v], w = vesselWidth(s, v);
  let from = ves.length;
  while (from > 0 && organClearance(pointAt(ves, from)) < -20) from -= 6;
  if (from >= ves.length - 6) return;
  const path = () => { ctx.beginPath(); for (let d = from; d <= ves.length; d += 6) { const p = pointAt(ves, d); d === from ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y); } const e = pointAt(ves, ves.length); ctx.lineTo(e.x, e.y); };
  // narrower than outside and faintly see-through: a vessel running on under the pleura, not over the lung
  const k = 0.55 * w;
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.globalAlpha = 0.75;
  ctx.strokeStyle = C.ink; ctx.lineWidth = k + 6; path(); ctx.stroke();
  ctx.strokeStyle = '#e8b4aa'; ctx.lineWidth = k + 2; path(); ctx.stroke();
  ctx.strokeStyle = '#f2d6cc'; ctx.lineWidth = k * 0.5; path(); ctx.stroke();
  ctx.restore();
}

/** A boss about to come onto the map: a red label beside the mouth it will enter by, counting down (drawn before the
 *  pathogens, so it never hides one that is there already). */
const bossLot = once<{ mouth: { x: number; y: number }; box: Box }[]>();
const BOSS_TAG = { w: 158, h: 46 };
const bossesTold = (s: State) => s.phase === 'combat' ? s.warnings.filter((b) => VESSELS[b.vessel]) : [];
// (all of the wave's at once, so none moves as another goes)
const bossSpots = (s: State, told: State['warnings']) => bossLot(`${waveKey(s)}${told.map((b) => b.vessel).join()}`, () => {
  const mouths = told.map((b) => { const at = pointAt(VESSELS[b.vessel], 90); return { x: Math.max(24, Math.min(W - 24, at.x)), y: Math.max(24, Math.min(H - 24, at.y)) }; });
  const boxes = layLabels(mouths.map((at) => ({ at, ...BOSS_TAG })), nodeRooms(s));
  return mouths.map((mouth, i) => ({ mouth, box: boxes[i] }));
});
/** Where on the map the tags of the bosses about to come are, for the notes laid over it to keep clear of. */
export const bossTags = (s: State): Box[] => { const told = bossesTold(s); return told.length ? bossSpots(s, told).map((x) => x.box) : []; };
function drawBossWarnings(ctx: CanvasRenderingContext2D, s: State, t: number) {
  const told = bossesTold(s);
  if (!told.length) return;
  const { w, h } = BOSS_TAG, spots = bossSpots(s, told);
  for (const [i, b] of told.entries()) {
    const left = b.at - s.waveTime;
    if (left <= -1) continue;
    const { mouth, box } = spots[i], k = motion.reduced ? 1 : 1 + 0.05 * Math.sin(t * 8);
    pointer(ctx, box, mouth);
    ctx.save(); ctx.translate(box.x + box.w / 2, box.y + box.h / 2); ctx.scale(k * label, k * label);
    inkTag(ctx, -w / 2, -h / 2, w, h, WASH.red, 8);
    ctx.strokeStyle = INK_RED; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(-w / 2 + 4, -h / 2 + 4, w - 8, h - 8, 5); ctx.stroke();
    ctx.font = '900 24px Palatino, Georgia, serif'; ctx.textAlign = 'center'; ctx.fillStyle = INK_RED;
    ctx.fillText(left > 0 ? `BOSS · ${Math.ceil(left)} s` : 'BOSS!', 0, 8);
    ctx.restore();
  }
}
/** An optional rule: the wave's event, once announced, on the vessel it falls on: a tag beside it counting down, then
 *  the vessel washed green (it helps) or red (it hinders) while it lasts. */
const eventLot = once<{ at: { x: number; y: number }; box: Box }>();
function drawEvent(ctx: CanvasRenderingContext2D, s: State, t: number) {
  const ev = s.event;
  if (s.phase !== 'combat' || !ev?.told || !ev.vessel) return;
  const E = EVENTS[ev.kind], live = eventOn(s, ev.kind);
  if (ev.begun && !live) return;
  const route = routesOf(ev.vessel)[0], V = VESSELS[route];
  if (!V) return;
  const col = E.good ? '#3e6a1e' : INK_RED;
  if (live) {
    ctx.save(); ctx.strokeStyle = E.good ? 'rgba(90,150,50,0.35)' : 'rgba(180,50,40,0.3)'; ctx.lineWidth = 26; ctx.lineCap = 'round';
    ctx.setLineDash([22, 14]); ctx.lineDashOffset = motion.reduced ? 0 : -t * 30;
    ctx.beginPath(); for (let d = 0; d <= V.length; d += 12) { const q = pointAt(V, d); d ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y); } ctx.stroke(); ctx.restore();
  }
  const left = Math.ceil((ev.begun ? ev.at + E.dur : ev.at) - s.waveTime), name = `${E.name.toUpperCase()} · `;
  ctx.save(); ctx.font = '900 19px Palatino, Georgia, serif'; ctx.textAlign = 'center';
  const { at, box } = eventLot(`${waveKey(s)}${route}:${name}`, () => {
    const q = pointAt(V, 150), at = { x: Math.max(24, Math.min(W - 24, q.x)), y: Math.max(24, Math.min(H - 24, q.y)) };
    return { at, box: layLabels([{ at, w: ctx.measureText(`${name}88 s`).width + 28, h: 38 }], nodeRooms(s))[0] };
  });
  pointer(ctx, box, at);
  ctx.translate(box.x + box.w / 2, box.y + box.h / 2); ctx.scale(label, label); inkTag(ctx, -box.w / label / 2, -19, box.w / label, 38, E.good ? WASH.green : WASH.red, 8);
  ctx.fillStyle = col; ctx.fillText(`${name}${left} s`, 0, 7); ctx.restore();
}
/** A neutrophil: pale and finely granular, its nucleus in four lobes on threads. */
export function drawNeutrophil(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, t: number) {
  if (!painted('neutrophil')) { inkedCell(ctx, 'neut', neutrophilArt, x, y, r, t); return; }
  const g = motion.reduced ? 0 : Math.sin(t * 3.8) * 0.028;
  ctx.save(); ctx.translate(x, y); ctx.scale((r / 17) * (1 + g), (r / 17) * (1 - g)); drawPicture(ctx, 'neutrophil'); ctx.restore();
}
/** A lymphocyte: a dense round nucleus in a thin sky-blue rim, with short microvilli. */
export function drawLymphocyte(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, t = 0) { inkedCell(ctx, 'lymph', lymphocyteArt, x, y, r, t); }
/** A basophil: its nucleus hidden under coarse blue-black granules. */
export function drawBasophil(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, t: number) { inkedCell(ctx, 'baso', basophilArt, x, y, r, t); }
/** A mast cell: oval, packed with purple granules; it turns a little as it races along. */
export function drawMastCell(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, t: number) { inkedCell(ctx, 'mast', mastCellArt, x, y, r, t, motion.reduced ? 0 : Math.sin(t * 3) * 0.25); }

/** The player's display choices (from Settings): damage numbers shown, and the map shaking at blasts and blows. */
export type Quality = 'ultra' | 'high' | 'medium' | 'low';
/** Graphics quality (Settings): the canvas's sharpness (pixels for each screen point, at most) and how many of each
 *  passing effect are drawn at once, the newest first kept. High is the game as it always was; the simulation is the
 *  same at every level, only the drawing is lighter. */
export const QUALITY: Record<Quality, { dpr: number; rings: number; floaters: number; strikes: number; fx: number }> = {
  ultra: { dpr: 3, rings: 240, floaters: 72, strikes: 90, fx: 120 },
  high: { dpr: 2, rings: 160, floaters: 48, strikes: 60, fx: 80 },
  medium: { dpr: 1.5, rings: 80, floaters: 24, strikes: 36, fx: 40 },
  low: { dpr: 1, rings: 40, floaters: 12, strikes: 20, fx: 20 },
};
/** `particles`: the share of each cosmetic burst's pieces that is drawn (Settings: 1, 0.6 or 0.3); `ambient`: whether the
 *  tissue's own life (drifting cells, the flow in the vessels, the ground's slow movement) is drawn at all. */
export const display = { damageNumbers: true, shake: true, quality: 'high' as Quality, screenEffects: true, particles: 1, ambient: true };
/** Too soon for the next picture, `ms` after the last: a phone whose screen shows 120 a second draws every other one, 60
 *  and evenly. All of them would be twice the work: a hot phone, and jerks wherever it could not keep up. */
export const tooSoon = (ms: number, touch = touchScreen) => touch && ms < 10;
/** What this quality draws of the scenery (scenery.ts). */
const scenery = () => SCENERY[display.quality] ?? SCENERY.high;
/** How far the vessel walls are swollen in this frame, as a share of a vessel's drawn width (vitals.ts): 0 between
 *  beats, with reduced motion, and where the tissue's own life is not drawn. */
let wallSwell = 0;
/** The tissue warming where the fighting is heavy (scenery.ts): a soft rose blush on the place, gone in seconds. Round
 *  and passing, on the tissue: a vessel's inflammation lies along its walls, in amber or crimson, for as long as its
 *  nodes stand. Read from the deaths the drawing has already noted. */
function drawWarmth(ctx: CanvasRenderingContext2D, s: State) {
  if (!display.ambient || !scenery().stir) return;
  const st = streakOf(s);
  for (const w of st.stains.length ? warmthOf(st.stains, s.time) : []) {
    const r = 120 + 60 * w.k, g = ctx.createRadialGradient(w.x, w.y, r * 0.08, w.x, w.y, r);
    g.addColorStop(0, `rgba(214,92,80,${0.22 * w.k})`); g.addColorStop(0.55, `rgba(214,92,80,${0.1 * w.k})`); g.addColorStop(1, 'rgba(214,92,80,0)');
    ctx.fillStyle = g; ctx.fillRect(w.x - r, w.y - r, r * 2, r * 2);
  }
  // the tissue's answer to a combination: a faint band of the same flush, spreading out from where it happened
  for (const l of linksAt(st, s.time)) {
    const sw = swellOf(s.time - l.t0, motion.reduced);
    if (sw.a < 0.005) continue;
    const g = ctx.createRadialGradient(l.x, l.y, sw.r * 0.45, l.x, l.y, sw.r);
    g.addColorStop(0, 'rgba(214,92,80,0)'); g.addColorStop(0.7, `rgba(214,92,80,${sw.a})`); g.addColorStop(1, 'rgba(214,92,80,0)');
    ctx.fillStyle = g; ctx.fillRect(l.x - sw.r, l.y - sw.r, sw.r * 2, sw.r * 2);
  }
}
/** A worn node's ground (scenery.ts): the tissue under a node that has been hurt, bruised a dusky violet as far as it
 *  has been worn down, a few strokes of hatching where it is badly worn; it clears slowly once the node is repaired. */
const wounds = new WeakMap<object, number>();
function drawNodeGround(ctx: CanvasRenderingContext2D, node: State['nodes'][number], site: { x: number; y: number }) {
  const to = worn(node) ? 1 - Math.max(0, nodeHp(node)) / CONFIG.nodeHealth.max : 0, shown = woundStep(wounds.get(node) ?? to, to, trailDt);
  wounds.set(node, shown);
  if (shown < 0.03) return;
  const R = seeded(node.id * 31 + 5), z = formScale(nodeLevel(node)) * figure;
  ctx.save(); ctx.fillStyle = `rgba(92,58,84,${0.26 * shown})`;
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.ellipse(site.x + (R() - 0.5) * 30 * z, site.y + 5 + (R() - 0.5) * 24 * z, (34 + R() * 14) * z, (26 + R() * 10) * z, R() * 3, 0, Math.PI * 2); ctx.fill(); }
  if (shown > 0.5) {
    ctx.strokeStyle = `rgba(52,30,44,${0.5 * (shown - 0.5) * 2})`; ctx.lineWidth = 0.9; ctx.beginPath();
    for (let i = 0; i < 7; i++) { const a = -0.9 + R() * 0.3, x = site.x + (R() - 0.5) * 84 * z, y = site.y + 30 * z + R() * 16 * z, l = 9 + R() * 8; ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); }
    ctx.stroke();
  }
  ctx.restore();
}
/** The newest `n` of a list of passing effects (all of them if fewer): what this quality draws. */
export function capped<T>(list: T[], n: number): T[] { return list.length > n ? list.slice(list.length - n) : list; }
const cap = () => QUALITY[display.quality] ?? QUALITY.high;
/** How many of a bruise's ink drops each quality draws (a share of all of them). */
const IMPACT_DETAIL: Record<Quality, number> = { ultra: 1, high: 1, medium: 0.7, low: 0.45 };

// ── Shake: a short, small tremor of the whole map when a mast cell bursts or the organ is struck hard; never with reduced
// motion or with shake turned off. Each burst or blow is felt once.
const felt = new WeakSet<object>();
let shakeAmp = 0, shakeT = 0, leakShookAt = -1e9;
export const SHAKE = { mast: 4, bossDown: 6, decay: 0.28 };
function shakeOffset(s: State, dt: number): [number, number] {
  for (const r of s.rings) {
    if (felt.has(r)) continue;
    felt.add(r);
    if (r.kind === 'mast') shakeAmp = Math.max(shakeAmp, SHAKE.mast);
    // (the organ struck: the map moves only for a major blow or a boss's, and a run of leaks is one tremor)
    else if (r.kind === 'heart') { const amp = leakShake(r.w ?? LEAK_SHAKE.major, !!r.ptype && !!CONFIG.pathogens[r.ptype].boss, feelT - leakShookAt); if (amp > 0) { shakeAmp = Math.max(shakeAmp, amp); leakShookAt = feelT; } }
    else if (r.kind === 'bossDown') shakeAmp = Math.max(shakeAmp, SHAKE.bossDown);
  }
  if (motion.reduced || !display.shake || shakeAmp <= 0.05 || s.paused) { if (s.paused) return [0, 0]; shakeAmp = 0; return [0, 0]; }
  shakeT += dt; shakeAmp *= Math.exp(-dt / SHAKE.decay * 3);
  return [Math.sin(shakeT * 71) * shakeAmp, Math.cos(shakeT * 59) * shakeAmp];
}

// The camera's emphasis on a combination (src/camera.ts): a big catch leans the view in towards it for a moment.
const COMBO_KINDS = new Set<string>(['cascade', 'net', 'antiviral', 'degran', 'agglut', 'atkCombo']);
const pushed = new WeakSet<object>();
let push: { x: number; y: number; at: number } | null = null, lastPush = -1e9;
/** Where the planner's vessel tags were drawn (map units), so a tap on one opens its vessel. */
let planTagHits: { vessel: VesselId; x: number; y: number; w: number; h: number }[] = [];
const planLot = once<{ at: { x: number; y: number }; row: LabelRow; more: number; w: number; h: number; box: Box }[]>();
export function planTagAt(x: number, y: number): VesselId | null {
  const pad = 6;
  return planTagHits.find((r) => x >= r.x - pad && x <= r.x + r.w + pad && y >= r.y - pad && y <= r.y + r.h + pad)?.vessel ?? null;
}
/** The view as last drawn, so clicks can be mapped back through it. */
let camView = { z: 1, cx: 0, cy: 0 };
/** Where a point on the canvas (in map units, as if the view were still) lies on the map as drawn now. */
export function screenToMap(x: number, y: number): { x: number; y: number } {
  return camView.z === 1 ? { x, y } : unview(x, y, camView, W, H);
}
function cameraFor(s: State, t: number): { z: number; cx: number; cy: number } | null {
  for (const r of s.rings) {
    if (!COMBO_KINDS.has(r.kind) || pushed.has(r)) continue;
    pushed.add(r);
    if (s.phase === 'combat' && !motion.reduced && display.shake && shouldPush(t, lastPush, r.caught ?? 1)) { push = { x: r.x, y: r.y, at: t }; lastPush = t; }
  }
  if (!push) return null;
  // (it lets go at once if the player turns movement off, or the wave ends)
  if (t - push.at >= pushLength() || motion.reduced || !display.shake || s.phase !== 'combat') { push = null; return null; }
  return viewAt(push.x, push.y, envelope(t - push.at), W, H);
}

/** Set the canvas to the view: after this, drawing is in the map's own coordinates. */
export function setView(ctx: CanvasRenderingContext2D) {
  const d = density(ctx), f = vp.now;
  ctx.setTransform(d * f.scale, 0, 0, d * f.scale, d * f.ox, d * f.oy);
}
export function draw(ctx: CanvasRenderingContext2D, s: State, view: View, t: number) {
  if (view.coming) artAhead(density(ctx), view.coming);
  const [sx, sy] = shakeOffset(s, Math.max(0, Math.min(0.1, t - lastT)));
  const cam = cameraFor(s, t);
  camView = cam ?? { z: 1, cx: W / 2, cy: H / 2 };
  if (!sx && !sy && !cam) { drawScene(ctx, s, view, t); return; }
  ctx.save();
  if (cam) { ctx.translate(W / 2, H / 2); ctx.scale(cam.z, cam.z); ctx.translate(-cam.cx, -cam.cy); }
  // scaled up a touch about the middle as it shakes, so no edge shows
  if (sx || sy) { ctx.translate(W / 2 + sx, H / 2 + sy); const z = 1 + (2 * Math.hypot(sx, sy) + 2) / W; ctx.scale(z, z); ctx.translate(-W / 2, -H / 2); }
  drawScene(ctx, s, view, t);
  ctx.restore();
}

/** An active white cell on the map: its own kind's figure, crawling, reaching, braced or feeding, with its health where
 *  it has any to lose. */
function drawCell(ctx: CanvasRenderingContext2D, s: State, c: State['cells'][number], q: { x: number; y: number; angle: number }, t: number, shownNow: { x: number; y: number }[]) {
  // (they travel from the organ out along the vessel: the way they face is back down it)
  const way = q.angle + Math.PI, ct = t + c.id * 1.7;
  // (its manner: reaching for what is coming, braced as it arrives, swollen and settling after a meal)
  const feel = motion.reduced ? null : cellMood(s, q, c.maxHp > 0 ? c.hp / c.maxHp : 1, shownNow), sh = feel?.shape, to = feel && feel.mood.mood !== 'crawl' && feel.mood.mood !== 'spent' ? feel.toward : way;
  if (c.kind === 'neutrophil') { amoeboid(ctx, q.x, q.y, way, 20, ct * (sh?.pace ?? 1), 3, () => drawNeutrophil(ctx, q.x, q.y, 20, t + c.id), sh, to); return; }
  if (c.kind === 'basophil') { amoeboid(ctx, q.x, q.y, way, 19, ct, 0, () => drawBasophil(ctx, q.x, q.y, 19, t + c.id)); return; }
  if (c.kind === 'lymphocyte') { amoeboid(ctx, q.x, q.y, way, 18, ct, 0, () => drawLymphocyte(ctx, q.x, q.y, 18, t + c.id)); if ((c.left ?? 0) > 1) mapWord(ctx, String(c.left), q.x + 20, q.y - 16, '#1e3a6e', 16); return; }
  // a macrophage: the largest, its lobes the longest; worn down, it pales and labours
  const worn = c.maxHp > 0 && c.hp / c.maxHp < 0.35;
  if (worn) ctx.globalAlpha = 0.78;
  amoeboid(ctx, q.x, q.y, way, 27, worn ? ct * 0.6 : ct * (sh?.pace ?? 1), 3, () => drawWhiteCell(ctx, q.x, q.y, c.hit, t + c.id, 1.6), sh, to);
  // (what it has just taken in: a dark vacuole inside it, shrinking as it digests)
  if (feel?.mood.mood === 'feed') { const g = 1 - feel.mood.k; ctx.fillStyle = `rgba(74,42,120,${0.55 * g})`; ctx.strokeStyle = `rgba(35,26,20,${0.7 * g})`; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(q.x - Math.cos(way) * 7, q.y - Math.sin(way) * 7 + 3, 3 + 6 * g, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
  ctx.globalAlpha = 1;
  bar(ctx, q.x, q.y - 42, 40, c.hp / c.maxHp, WASH.blue);
}
/** How much larger the figures, and the labels and words, are drawn on this window (stage.ts). */
let figure = 1, label = 1;
function drawScene(ctx: CanvasRenderingContext2D, s: State, view: View, t: number) {
  figure = figureScale(vp.scale); label = labelScale(vp.scale);
  const dt = Math.max(0, Math.min(0.1, t - lastT)); lastT = t; trailDt = s.paused ? 0 : dt; feelT += trailDt;
  // the blood moves in pulses, surging with each beat and easing between (steady with reduced motion); it stops
  // when the organ has failed
  const pulse = motion.reduced ? 1 : 0.45 + 1.6 * beatShape(s.fx.beat);
  flowT += dt * (surging(s) ? LEVEL.surge!.factor * 1.6 : 1) * pulse * (1 - failProgress(s, t));
  { // the kept picture of the map at rest, laid down through the view (if a window is mid-drag and it falls short for
    // a moment, plain paper shows past it)
    const R = restingMap(ctx, t, s.phase === 'combat'), seen = vp.visible();
    if (!covers(R.ext, seen)) { ctx.fillStyle = PAPERC; ctx.fillRect(seen.x - 40, seen.y - 40, seen.w + 80, seen.h + 80); }
    ctx.drawImage(R.canvas, R.ext.x, R.ext.y, R.ext.w, R.ext.h);
  }
  drawWarmth(ctx, s);
  drawDrift(ctx, dt, t, motion.reduced ? 0 : beatShape(s.fx.beat));
  frameLooks = updateLooks(s, dt);
  // (the walls' breath for this frame: each beat as strong as the organ's condition allows, none once it has failed)
  wallSwell = motion.reduced || s.phase === 'defeat' ? 0 : wallBreath(beatShape(s.fx.beat), beatStrength(s.fx.beats, conditionOf(s.heartHp / Math.max(1, LEVELS[s.level].hp)).irregular)) * (1 - failProgress(s, t));
  for (const v of VESSEL_IDS) drawVessel(ctx, s, v, view, t, flowT);
  drawStretches(ctx, CONFIG.vesselRestWidth * VESSEL_DRAW);
  for (const v of VESSEL_IDS) if (isFinite(forkAt(v)) && routesOf(entryOf(v))[0] === v) drawJunction(ctx, s, v);
  drawQuietVessels(ctx, s);
  // each vessel's state for the nodes on it (placeArt.ts): its percentage written by its seal between waves, and in a
  // wave where the vessel is looked at
  drawInflammation(ctx, s, t, motion.reduced, CONFIG.vesselRestWidth * VESSEL_DRAW, (e) => view.vesselOpen === e || (!!view.hoverVessel && entryOf(view.hoverVessel) === e) || (!!view.ghost && entryOf(siteById(view.ghost.site).vessel) === e), Math.max(1, label));
  drawTreatment(ctx, s, view, t);
  drawWaveTide(ctx, s, motion.reduced); // a wave beginning: ink running in along every vessel (battleFx.ts)
  // skin wounds: a dark cut across the vessel where this wave's pathogens come in (they move every wave)
  for (const w of s.wounds) {
    if (!VESSELS[w.vessel]) continue;
    const q = pointAt(VESSELS[w.vessel], w.at), nx = -Math.sin(q.angle), ny = Math.cos(q.angle), tx = Math.cos(q.angle), ty = Math.sin(q.angle);
    ctx.save(); ctx.lineCap = 'round';
    ctx.strokeStyle = INKC; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(q.x - nx * 28 - tx * 6, q.y - ny * 28 - ty * 6); ctx.lineTo(q.x + nx * 28 + tx * 6, q.y + ny * 28 + ty * 6); ctx.stroke();
    ctx.strokeStyle = '#8a1e24'; ctx.lineWidth = 4; ctx.stroke();
    mapWord(ctx, 'wound', q.x + nx * 48, q.y + ny * 48, '#6e2622', 20);
    ctx.restore();
  }
  // bile from the burst gallbladder: green stains where its lymph nodes were destroyed
  for (const b of s.bile) {
    const R = seeded(Math.round(b.x * 3 + b.y * 7));
    ctx.save(); ctx.translate(b.x, b.y);
    ctx.beginPath();
    for (let i = 0; i <= 16; i++) { const a = (i / 16) * Math.PI * 2, r = 30 + (R() - 0.5) * 16; i ? ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r * 0.8) : ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r * 0.8); }
    ctx.closePath();
    ctx.fillStyle = 'rgba(140,176,60,0.55)'; ctx.fill();
    const hp = hatchPattern(ctx); if (hp) { ctx.fillStyle = hp; ctx.globalAlpha = 0.35; ctx.fill(); ctx.globalAlpha = 1; }
    ctx.strokeStyle = 'rgba(50,70,20,0.85)'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = 'rgba(110,150,40,0.7)';
    for (let i = 0; i < 7; i++) { const a = R() * Math.PI * 2, r = 36 + R() * 14; ctx.beginPath(); ctx.arc(Math.cos(a) * r, Math.sin(a) * r * 0.8, 2 + R() * 3, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  }
  // (planning an attack: no sites, since the defender builds only once it launches)
  drawTroubles(ctx, s, t, motion.reduced, CONFIG.vesselRestWidth * VESSEL_DRAW);
  if (!view.planTags) drawSites(ctx, s, view, t);
  drawOrgan(ctx, s, t);
  // a leak's bruise on the organ, and the gold bloom of a wave cleared (battleFx.ts)
  drawOrganImpacts(ctx, s, motion.reduced, IMPACT_DETAIL[display.quality] ?? 1);
  drawWaveCleared(ctx, s, t, motion.reduced);
  if (LEVEL.intoOrgan) for (const v of VESSEL_IDS) drawVesselTip(ctx, s, v);
  drawEvent(ctx, s, t);
  drawBossWarnings(ctx, s, t);

  // planning an attack: the plan's pathogens as faint ghosts where they would be now, and a red flash at the organ's
  // end of a vessel where one has just arrived
  if (view.planGhosts) {
    ctx.save();
    for (const r of view.planGhosts.arrived) {
      const ves = VESSELS[r]; if (!ves) continue;
      const q = pointAt(ves, ves.length);
      ctx.globalAlpha = 0.55; ctx.strokeStyle = INK_RED; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(q.x, q.y, 26, 0, Math.PI * 2); ctx.stroke();
    }
    for (const g of view.planGhosts.ghosts) {
      const ves = VESSELS[g.route]; if (!ves) continue;
      const q = pointAt(ves, Math.min(g.s, ves.length)), boss = !!CONFIG.pathogens[g.type].boss;
      // a dashed red ring marks each as planned, not real
      ctx.globalAlpha = 0.7; ctx.strokeStyle = INK_RED; ctx.lineWidth = 1.6; ctx.setLineDash([4, 3]);
      ctx.beginPath(); ctx.arc(q.x, q.y, boss ? 34 : 20, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
      ctx.globalAlpha = 0.85;
      drawPathogen(ctx, g.type, q.x, q.y, facing(g.type, q.angle), 0, boss ? 0.6 : 1.1, t);
    }
    ctx.restore();
  }
  // planning an attack: beside every vessel a small tag of what is planned up it (each group's pathogen and how many,
  // violet for a swarm, red for a boss), or a dashed + where nothing is yet. A tap on a tag opens its vessel.
  planTagHits = [];
  const tags = view.planTags ?? [], h = LABEL.h;
  const planned = !tags.length ? [] : planLot(`${labelKey()}${tags.map((g) => `${g.vessel}${(g.kinds ?? []).map((k) => `${k.type}${k.n}${k.swarm ? 's' : ''}`).join('+')}`).join()}`, () => {
    const rows = tags.map((tag) => {
      const ves = VESSELS[routesOf(tag.vessel)[0]], kinds = tag.kinds ?? [], more = kinds.length - 3, row = layKinds(ctx, kinds.slice(0, 3));
      return { at: pointAt(ves, ves.length * 0.22), row, more, w: kinds.length ? row.w + (more > 0 ? 34 : 0) : 60, h };
    }), boxes = layLabels(rows, []);
    return rows.map((r, i) => ({ ...r, box: boxes[i] }));
  });
  for (const [i, tag] of tags.entries()) {
    const { at, row, more, w, box } = planned[i], kinds = tag.kinds ?? [];
    pointer(ctx, box, at);
    ctx.save(); ctx.translate(box.x, box.y); ctx.scale(label, label);
    if (!kinds.length) {
      // nothing yet: a dashed tag with a +, fainter unless its vessel is open
      ctx.globalAlpha = tag.open ? 0.95 : 0.7;
      ctx.fillStyle = 'rgba(242,233,212,0.85)'; ctx.strokeStyle = INKC; ctx.lineWidth = 1.6; ctx.setLineDash([5, 4]);
      ctx.beginPath(); ctx.roundRect(0, 0, w, h, 10); ctx.fill(); ctx.stroke(); ctx.setLineDash([]);
      inkText(ctx, '+', w / 2, h / 2 + 13, INKC, 42);
    } else {
      inkTag(ctx, 0, 0, w, h, tag.open ? 'rgba(250,240,220,0.98)' : tag.swarm ? 'rgba(220,200,236,0.95)' : 'rgba(242,233,212,0.95)', 10);
      if (tag.open) { ctx.strokeStyle = INK_RED; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.roundRect(-3, -3, w + 6, h + 6, 10); ctx.stroke(); }
      drawKinds(ctx, row, t);
      if (more > 0) inkText(ctx, `+${more}`, w - 20, h / 2 + 8, INKC, LABEL.figure);
    }
    ctx.restore();
    planTagHits.push({ vessel: tag.vessel, ...box });
  }

  // a swarm holds together: faint violet threads between its viruses that are close, shimmering as they go
  const swarm = s.pathogens.filter((p) => p.swarm && p.hp > 0 && p.s > 0).map((p) => shownPos(p));
  if (swarm.length > 1) {
    ctx.save(); ctx.strokeStyle = '#8a5cbc'; ctx.lineWidth = 1.5;
    for (let i = 0; i < swarm.length; i++) for (let j = i + 1; j < swarm.length; j++) {
      const d = Math.hypot(swarm[i].x - swarm[j].x, swarm[i].y - swarm[j].y);
      if (d > 70) continue;
      ctx.globalAlpha = (1 - d / 70) * (0.35 + (motion.reduced ? 0 : 0.15 * Math.sin(t * 5 + i + j)));
      ctx.beginPath(); ctx.moveTo(swarm[i].x, swarm[i].y); ctx.lineTo(swarm[j].x, swarm[j].y); ctx.stroke();
    }
    ctx.restore();
  }

  drawStains(ctx, s);
  drawFxUnder(ctx, s);
  drawPathogenAims(ctx, s, shownPos, motion.reduced, t);
  drawBossArrivals(ctx, s, motion.reduced); // a boss coming in (battleFx.ts)
  drawStrikesUnder(ctx, s);
  noteArrivals(s, t);
  drawMouthStir(ctx, s, t);
  // (the capsids of the viruses drawn so far, to go over all their spikes before anything tougher is drawn on top)
  const unseen: { x: number; y: number; word: string; size: number }[] = [];
  const cores: { qx: number; qy: number; z: number; a: number; x: number; y: number; ang: number; hit: number; k: number }[] = [];
  const flushCores = () => {
    for (const c of cores) { ctx.save(); ctx.translate(c.qx, c.qy); ctx.scale(c.z, c.z); ctx.translate(-c.qx, -c.qy); ctx.globalAlpha = c.a; drawVirusCore(ctx, c.x, c.y, c.ang, c.hit, c.k); ctx.restore(); }
    cores.length = 0;
  };
  const crowd = findCrowds(s), scares = motion.reduced ? [] : s.rings.filter((r) => r.kind === 'pop' && r.ptype && r.t < SCARE_FOR && r.r <= 40);
  lastCrowd = crowd;
  // (where each pathogen in sight is drawn: the white cells look to these)
  const shownNow: { x: number; y: number }[] = [];
  for (const p of drawOrder(s.pathogens, (x) => x.s / (VESSELS[x.vessel]?.length || 1))) {
    const q = shownPos(p), Z = drawnSize(p) * figure, born = arrival(p, t), hit = hitOf(p);
    if (cores.length && !isVirus(p.type)) flushCores();
    // (what is measured in the game's own units is drawn before the body is enlarged: an infected cell's line to the
    // lymph node it is after, and the reach of a rallying kind)
    if (p.goalSite) {
      const site = siteById(p.goalSite);
      if (site) { ctx.save(); ctx.strokeStyle = 'rgba(138,42,184,0.8)'; ctx.lineWidth = 2.5; ctx.setLineDash([7, 6]); ctx.lineDashOffset = motion.reduced ? 0 : -t * 16; ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.lineTo(site.x, site.y); ctx.stroke(); ctx.restore(); }
    }
    if (CONFIG.pathogens[p.type].rallies && !hidden(s, p)) rallyHalo(ctx, q.x, q.y, CONFIG.pathogens[p.type].rallies!.radius, motion.reduced ? 0 : t);
    // drawn larger than the room it takes in the game, about its own middle; just arrived, it swells up out of the
    // vessel's mouth (or out of the one that bore it)
    ctx.save(); ctx.translate(q.x, q.y); ctx.scale(Z * (0.55 + 0.45 * born), Z * (0.55 + 0.45 * born)); ctx.translate(-q.x, -q.y);
    if (born < 1) ctx.globalAlpha = 0.25 + 0.75 * born;
    if (view.inspectId === p.id) {
      ctx.save(); ctx.strokeStyle = INKC; ctx.lineWidth = 2; ctx.setLineDash([6, 4]); ctx.lineDashOffset = motion.reduced ? 0 : -t * 12;
      ctx.beginPath(); ctx.arc(q.x, q.y, CONFIG.pathogens[p.type].boss ? 70 : 34, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    }
    if (p.slowT > 0) { ctx.fillStyle = 'rgba(160,200,140,0.22)'; ctx.beginPath(); ctx.arc(q.x, q.y, 22, 0, Math.PI * 2); ctx.fill(); slowMark(ctx, q.x, q.y, !!CONFIG.pathogens[p.type].boss); }
    // Attack mode's virus swarm: speed streaks behind it, a halo that breathes (stronger the tougher the swarm), and a
    // violet shield that flashes as it shrugs off part of a hit
    if (p.swarm) {
      const still = motion.reduced, pulse = still ? 0 : Math.sin(t * 6 + p.id) * 3, back = q.angle + Math.PI;
      ctx.save();
      if (!still) for (let k = 1; k <= 3; k++) {
        ctx.globalAlpha = 0.22 - k * 0.06; ctx.fillStyle = '#9a6ccc';
        ctx.beginPath(); ctx.arc(q.x + Math.cos(back) * k * 11, q.y + Math.sin(back) * k * 11, 9 - k * 2, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 0.18 + p.swarm.guard; ctx.fillStyle = '#b48cd8';
      ctx.beginPath(); ctx.arc(q.x, q.y, 19 + pulse, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 0.7; ctx.strokeStyle = '#7a4aa8'; ctx.lineWidth = 1.5; ctx.setLineDash([3, 3]); ctx.lineDashOffset = still ? 0 : -t * 18;
      ctx.stroke(); ctx.setLineDash([]);
      if (hit > 0) { ctx.globalAlpha = Math.min(1, hit / 0.15); ctx.strokeStyle = '#5a2a90'; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.arc(q.x, q.y, 24, 0, Math.PI * 2); ctx.stroke(); }
      ctx.restore();
    }
    // a boss hiding in a red blood cell is shown faded, with a dashed ring: nothing can touch it now
    const hide = hidden(s, p);
    if (hide) ctx.globalAlpha = 0.45;
    // each kind moves in its own way, so a glance tells them apart (still with reduced motion): a rod swims, surging
    // and wagging; a round bacterium pulses and slowly tumbles; an armoured kind lumbers, hardly swaying; a virus
    // jitters as it spins; a taken cell heaves; a boss breathes
    // (src/personality.ts: the mob jostles and bunches up, the swarm darts and loops, a file of strep sways in step,
    // a charger draws back and lunges, a tank lumbers; struck, each is knocked back; a death beside it makes it start)
    const st = CONFIG.pathogens[p.type], live = !motion.reduced && !hide, persona = personaOf(p.type);
    if (!hide && p.hp > 0 && !p.disguised) shownNow.push(q);
    const tilt = ((p.id * 2654435761) >>> 0) / 4294967296 - 0.5;
    // (what it is about to do shows first: a split draws it out and its daughter buds behind it; before a leap it crouches)
    const omen = st.boss || hide || p.hp <= 0 || p.disguised ? null : omenOf(p, st.jumps ? alongOwn(p.vessel, st.jumps.at) - p.s : undefined, CONFIG.placement.hijack.warn);
    let ang = facing(p.type, q.angle), k = artScale(p.type), dx = 0, dy = 0, sx = 1, sy = 1;
    if (!st.boss && st.taxon?.shape !== 'rod' && !isVirus(p.type)) ang += tilt * 0.5;
    if (st.boss) {
      if (live) k *= 1 + Math.sin(t * 1.5 + p.id) * 0.025;
      // a boss comes in its own way: rolling, spiralling, slithering or looming up, over its first stretch
      const lore = bossLore(p.type);
      if (lore && live && born < 1) { const e = entrancePose(lore.entrance, born, p.id); ang += e.turn; dx = -Math.sin(q.angle) * e.side; dy = Math.cos(q.angle) * e.side; k *= e.scale; }
    } else {
      const pose = poseOf({ persona, id: p.id, t, along: p.s, hit, slowed: p.slowT > 0, rush: (p.sprintT ?? 0) > 0 || (p.surgeT ?? 0) > 0, crowd: crowd.near.get(p.id) ?? 0, omen, scare: live ? scareOf(scares, q) : undefined }, !live);
      const off = poseOffset(pose, q.angle); dx = off.x; dy = off.y; sx = pose.sx; sy = pose.sy;
      ang += pose.turn + (live && isVirus(p.type) ? t * 0.7 + p.id : 0) + (live && persona === 'charger' ? tilt * 0.2 : 0);
    }
    // badly hurt, it falters: a small unsteady shake (not with reduced motion)
    const frac = p.maxHp > 0 ? p.hp / p.maxHp : 1;
    if (live && frac < 0.25) { dx += Math.sin(t * 23 + p.id) * 1.6; dy += Math.cos(t * 19 + p.id * 3) * 1.2; }
    if (st.boss && !p.disguised) bossMark(ctx, q.x + dx, q.y + dy, live ? t : 0, p.tele ? Math.min(1, p.tele.t / p.tele.dur) : 0);
    // its shadow on the vessel's floor, so it stands off the blood under it
    if (!hide) { const r = st.boss ? 46 : p.type === 'infected' ? 21 : st.taxon ? 16 : 13; ctx.fillStyle = 'rgba(48,20,18,0.2)'; ctx.beginPath(); ctx.ellipse(q.x + r * 0.16, q.y + r * 0.3, r, r * 0.74, 0, 0, Math.PI * 2); ctx.fill(); }
    // a virus is all spikes: in a column they mesh into one another, so each stands on a soft disc of the blood's own
    // pale colour, which hides the spikes of the one behind it and leaves each a body of its own
    if (!hide && !st.boss && isVirus(p.type) && !p.disguised) {
      const g = ctx.createRadialGradient(q.x + dx, q.y + dy, 6.5, q.x + dx, q.y + dy, 12.5);
      g.addColorStop(0, 'rgba(250,236,228,0.9)'); g.addColorStop(1, 'rgba(250,236,228,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(q.x + dx, q.y + dy, 12.5, 0, Math.PI * 2); ctx.fill();
    }
    if (omen?.kind === 'divide') {
      const back = 15 * omen.k;
      ctx.save(); ctx.globalAlpha *= 0.3 + 0.6 * omen.k; drawPathogen(ctx, p.type, q.x + dx - Math.cos(q.angle) * back, q.y + dy - Math.sin(q.angle) * back, ang, 0, k * 0.8, t + p.id); ctx.restore();
    } else if (omen?.kind === 'seize') {
      // a hijacker about to stun the node it has marked: a dark flush under it that beats with its body's pulse
      // (src/personality.ts keeps the same time; steady with reduced motion)
      const beat = live ? Math.pow(Math.max(0, Math.sin(t * (7 + 9 * omen.k) + p.id)), 3) : 0.5, r = 22 + 6 * beat, g = ctx.createRadialGradient(q.x + dx, q.y + dy, 4, q.x + dx, q.y + dy, r);
      g.addColorStop(0, `rgba(110,16,44,${(0.3 + 0.2 * beat) * omen.k})`); g.addColorStop(1, 'rgba(110,16,44,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(q.x + dx, q.y + dy, r, 0, Math.PI * 2); ctx.fill();
    } else if (omen) {
      const r = 34 - 14 * omen.k;
      ctx.save(); ctx.globalAlpha = omen.k; ctx.strokeStyle = '#6a2a98'; ctx.lineWidth = 2; ctx.setLineDash([5, 4]); ctx.beginPath(); ctx.arc(q.x + dx, q.y + dy, r, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    }
    // (stretched and squashed along its way: a lunge, a landing, a blow taken)
    const squash = sx !== 1 || sy !== 1;
    if (squash) { ctx.save(); ctx.translate(q.x + dx, q.y + dy); ctx.rotate(q.angle); ctx.scale(sx, sy); ctx.rotate(-q.angle); ctx.translate(-q.x - dx, -q.y - dy); }
    if (p.disguised) drawDisguise(ctx, q.x + dx, q.y + dy, ang, hit, t + p.id);
    // (a chain of strep bends in step: the sway runs down each chain, and from chain to chain down the file)
    else drawPathogen(ctx, p.type, q.x + dx, q.y + dy, ang, hit, k, t + p.id, live && persona === 'conga' && display.quality !== 'low' ? t * 4.2 - p.s * 0.09 : undefined);
    if (squash) ctx.restore();
    // a tank's coat: what is left of it at this health, and the pieces that have just come away
    const coat = ARMOUR[p.type];
    if (coat && !hide && !p.disguised) {
      // (one first seen already hurt, such as TB spilled from a nodule, has shed nothing in front of the player)
      const left = platesLeft(coat.plates, p.maxHp > 0 ? p.hp / p.maxHp : 1), was = coats.get(p) ?? left;
      if (left < was && live && shards.length < 24) shards.push({ x: q.x + dx, y: q.y + dy, n: was - left, t0: t, fill: coat.fill, edge: coat.edge, seed: p.id * 7 + left });
      coats.set(p, left);
      drawCoat(ctx, q.x + dx, q.y + dy, ang, st.taxon?.shape === 'rod', coat, left, p.id);
    }
    if (p.capsule && !hide) capsuleCoat(ctx, q.x + dx, q.y + dy, ang, st.taxon?.shape === 'rod', p.id);
    if (p.type === 'virus' && !p.disguised && !hide) cores.push({ qx: q.x, qy: q.y, z: Z * (0.55 + 0.45 * born), a: born < 1 ? 0.25 + 0.75 * born : 1, x: q.x + dx, y: q.y + dy, ang, hit, k });
    if (!hide && st.shield && (p.shield ?? 0) > 0) shieldMark(ctx, q.x, q.y, (p.shield ?? 0) / (st.shield.share * p.maxHp), motion.reduced ? 0 : t);
    if (!hide && st.adapts && p.adapted) adaptMarks(ctx, q.x, q.y, p, st.adapts);
    if (!hide && !p.disguised) wear(ctx, q.x + dx, q.y + dy, st.boss ? 46 : p.type === 'infected' ? 22 : 15, frac, p.id);
    if (p.phased && !hide) phaseMark(ctx, q.x, q.y, motion.reduced ? 0 : t + p.id);
    if (p.bleb && !hide) {
      // a meningococcus's decoy bleb: a pale bubble of its outer membrane budding off its side, which soaks up a strike
      const big = !!st.boss, a = (motion.reduced ? 0 : t * 0.8) + p.id, R0 = big ? 52 : 21, br = big ? 15 : 8;
      const bx = q.x + Math.cos(a) * R0, by = q.y + Math.sin(a) * R0 * 0.8;
      ctx.save(); ctx.globalAlpha = 0.9;
      ctx.fillStyle = BLEB; ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = INKC; ctx.lineWidth = big ? 2.4 : 1.7; ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.beginPath(); ctx.arc(bx - br * 0.35, by - br * 0.35, br * 0.28, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    if ((p.surgeT ?? 0) > 0 && !hide) {
      // a pneumococcus surging after its partner fell: short ink speed lines trailing it
      const back = ang + Math.PI;
      ctx.save(); ctx.strokeStyle = '#8a5a10'; ctx.lineCap = 'round'; ctx.lineWidth = 2.6; ctx.globalAlpha = Math.min(1, (p.surgeT ?? 0) * 1.5);
      for (const off of [-7, 0, 7]) {
        const ox = q.x + Math.cos(back) * 18 + Math.cos(ang + Math.PI / 2) * off, oy = q.y + Math.sin(back) * 18 + Math.sin(ang + Math.PI / 2) * off;
        const len = off === 0 ? 22 : 14;
        ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(ox + Math.cos(back) * len, oy + Math.sin(back) * len); ctx.stroke();
      }
      ctx.restore();
    }
    if (st.regen && !hide && p.hp < p.maxHp) regenMark(ctx, q.x + (st.boss ? -48 : -17), q.y - (st.boss ? 40 : 15), t + p.id);
    if (hide) {
      // out of reach until it shows again: its own size ringed in dashes, and one quiet word for all of a group
      const r = st.boss ? 58 : 24;
      ctx.globalAlpha = 0.85; ctx.strokeStyle = HIDDEN_INK; ctx.lineWidth = st.boss ? 2.6 : 1.7; ctx.setLineDash([5, 5]); ctx.lineDashOffset = motion.reduced ? 0 : -t * 8;
      ctx.beginPath(); ctx.arc(q.x, q.y, r, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]); ctx.lineDashOffset = 0; ctx.globalAlpha = 1;
      unseen.push({ x: q.x, y: q.y + r * Z + 14, word: (p.dormantT ?? 0) > 0 ? 'dormant' : st.burrows ? 'burrowed' : 'hiding', size: st.boss ? 20 : 15 });
    }
    const wl = wallLeft(p);
    if (wl > 0) {
      // the granuloma's wall: a ring of stone blocks, one fewer for each share of the strikes it has taken
      // (sized to what it walls in: the granuloma's great ring, or a small clot shield round a bacterium)
      const total = CONFIG.pathogens[p.type].walled!.hits, big = !!st.boss, n = big ? 20 : 10, R0 = big ? 55 : 23, bz = big ? 1 : 0.55, standing = Math.ceil((n * wl) / total);
      // (its blocks are one shape: a small shield alone was thirty strokes of the pen, and they come in dozens)
      ctx.save(); ctx.beginPath();
      for (let i = 0; i < standing; i++) {
        const a = (i / n) * Math.PI * 2 - Math.PI / 2;
        ctx.save(); ctx.translate(q.x + Math.cos(a) * R0, q.y + Math.sin(a) * R0); ctx.rotate(a + Math.PI / 2); ctx.roundRect(-7.5 * bz, -5 * bz, 15 * bz, 10 * bz, 2.5 * bz); ctx.restore();
      }
      ctx.fillStyle = big ? '#cfc6ba' : CLOT; ctx.fill();
      const hp = hatchPattern(ctx); if (hp) { ctx.fillStyle = hp; ctx.globalAlpha = 0.4; ctx.fill(); ctx.globalAlpha = 1; }
      ctx.strokeStyle = INKC; ctx.lineWidth = 1.4 * bz; ctx.stroke();
      ctx.restore();
      if (big) mapWord(ctx, `wall ${wl}`, q.x, q.y + 86, INK_RED, 18, true);
    }
    if (CONFIG.pathogens[p.type].boss && !p.disguised) { bar(ctx, q.x, q.y - BOSS_RING, 80, p.hp / p.maxHp, WASH.red, p); if (p.tele) drawWindup(ctx, p, q, t); }
    // (in a crowd one bar stands for all of it, under its count: its own bar shows only for the one being looked at,
    // one a basophil has marked, or a tank)
    else if (p.hp < p.maxHp && (!crowd.ids.has(p.id) || view.inspectId === p.id || p.marked || persona === 'tank')) bar(ctx, q.x, q.y - 36, CONFIG.pathogens[p.type].taxon || p.type === 'infected' ? 40 : 26, p.hp / p.maxHp, WASH.red, p);
    ctx.restore();
  }
  flushCores();
  for (const h of onePerGroup(unseen, 110)) mapWord(ctx, h.word, h.x, h.y, HIDDEN_INK, h.size, true);

  // bacteria grown resistant to antibiotics over the career: a small inked shield with an R on their shoulder
  if (s.perks.antibiotic) for (const p of s.pathogens) {
    if (p.hp <= 0 || p.s <= 0 || resistanceOf(s, p.type) < CONFIG.resistance.shows) continue;
    const q = shownPos(p), boss = !!CONFIG.pathogens[p.type].boss, x = q.x + (boss ? 40 : 15), y = q.y - (boss ? 40 : 15);
    ctx.save(); ctx.beginPath(); ctx.moveTo(x - 7, y - 7); ctx.lineTo(x + 7, y - 7); ctx.lineTo(x + 7, y + 1); ctx.quadraticCurveTo(x + 6, y + 7, x, y + 9); ctx.quadraticCurveTo(x - 6, y + 7, x - 7, y + 1); ctx.closePath();
    ctx.fillStyle = '#c4c9d2'; ctx.fill(); ctx.strokeStyle = INKC; ctx.lineWidth = 1.4; ctx.stroke(); ctx.restore();
    inkText(ctx, 'R', x, y + 4, '#2e3440', 11);
  }
  // pathogens a basophil has marked: a violet ring turning round it, the basophil clinging on its shoulder, and the
  // damage it now takes written beside it, so a marked one stands out at a glance
  for (const p of s.pathogens) {
    if (!p.marked || p.hp <= 0) continue;
    const q = shownPos(p), boss = !!CONFIG.pathogens[p.type].boss, r = boss ? 62 : 26, off = boss ? 44 : 18;
    ctx.save(); ctx.fillStyle = 'rgba(200,180,230,0.16)'; ctx.beginPath(); ctx.arc(q.x, q.y, r, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    markRing(ctx, q.x, q.y, r, p.id, p.markPulse ?? 0, t);
    drawBasophil(ctx, q.x + off, q.y - off, boss ? 13 : 10, t + p.id);
    mapWord(ctx, `×${CONFIG.cells.basophil.factor}`, q.x - off - (boss ? 6 : 2), q.y - off + 2, '#3a2a8a', boss ? 20 : 16);
  }

  drawShards(ctx, t);
  if (s.phase === 'combat') { approachWarning(ctx, s, t); stackCounts(ctx, s); }
  drawFxOver(ctx, s, t);
  drawShots(ctx, s, t);
  drawStrikesOver(ctx, s, t);
  drawWavePreview(ctx, s, t);
  drawFever(ctx, s, t);

  for (const c of s.cells) if (c.hp > 0 && !c.infected) { const q = cellPos(c); friendHalo(ctx, q.x, q.y, (c.kind === 'white' ? 25 : 19) * CELL_SHOW * figure); }
  for (const m of s.masts) { const q = mastPos(m); friendHalo(ctx, q.x, q.y, 22 * CELL_SHOW * figure); }
  for (const c of s.cells) {
    if (c.hp <= 0 || c.infected) continue;
    const q = cellPos(c);
    ctx.save(); ctx.translate(q.x, q.y); ctx.scale(CELL_SHOW * figure, CELL_SHOW * figure); ctx.translate(-q.x, -q.y);
    drawCell(ctx, s, c, q, t, shownNow);
    ctx.restore();
  }

  // mast cells: a round cell packed with dark purple granules, racing out along their vessels
  for (const m of s.masts) { const q = mastPos(m); drawMastCell(ctx, q.x, q.y, 23 * CELL_SHOW * figure, t + m.id); }

  if (view.coachAt) {
    // the tutorial points here
    const k = 0.5 + 0.5 * Math.sin(t * 5), q = view.coachAt;
    ctx.save(); ctx.strokeStyle = `rgba(232,160,40,${0.55 + 0.45 * k})`; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(q.x, q.y, 40 + 8 * k, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
  }
  drawComboLinks(ctx, s);
  for (const r of capped(s.rings, cap().rings)) {
    const k = r.t / r.dur;
    ctx.save();
    if (r.kind in COMBOS) noteLinks(s, r);
    if (r.kind === 'baso') {
      // a basophil latches on: a violet ring tightening round the pathogen
      ctx.strokeStyle = `rgba(58,42,138,${1 - k})`; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(r.x, r.y, r.r * (1.4 - 0.5 * k), 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = `rgba(200,180,220,${0.3 * (1 - k)})`; ctx.fill();
    } else if (r.kind === 'sacrifice') {
      // the cell bursts: ink spatters outward, blots land and fade
      const R = seeded(Math.round(r.x * 7 + r.y * 13)), e = 1 - Math.pow(1 - Math.min(1, k * 1.6), 3);
      ctx.globalAlpha = 1 - k; ctx.strokeStyle = INKC; ctx.fillStyle = INKC; ctx.lineCap = 'round';
      for (let i = 0; i < 14; i++) {
        const a = R() * Math.PI * 2, len = r.r * (0.5 + R() * 0.7), w = 1.3 + R() * 2;
        ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(r.x + Math.cos(a) * len * 0.25 * e, r.y + Math.sin(a) * len * 0.25 * e); ctx.lineTo(r.x + Math.cos(a) * len * e, r.y + Math.sin(a) * len * e); ctx.stroke();
        ctx.beginPath(); ctx.arc(r.x + Math.cos(a) * len * e * 1.08, r.y + Math.sin(a) * len * e * 1.08, w * 1.3, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = WASH.blue; ctx.globalAlpha = 0.6 * (1 - k); ctx.beginPath(); ctx.arc(r.x, r.y, r.r * 0.6 * e, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = INKC; ctx.globalAlpha = 0.8 * (1 - k); ctx.beginPath(); ctx.arc(r.x, r.y, 5 * (1 - e * 0.6), 0, Math.PI * 2); ctx.fill();
    } else if (r.kind === 'struck') {
      // the struck pathogen crossed out with two quick pen strokes
      const a = Math.min(1, k * 3), b = Math.min(1, Math.max(0, k * 3 - 1)), z = r.r;
      ctx.globalAlpha = k < 0.7 ? 1 : (1 - k) / 0.3; ctx.strokeStyle = INK_RED; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(r.x - z, r.y - z); ctx.lineTo(r.x - z + 2 * z * a, r.y - z + 2 * z * a); ctx.stroke();
      if (b > 0) { ctx.beginPath(); ctx.moveTo(r.x + z, r.y - z); ctx.lineTo(r.x + z - 2 * z * b, r.y - z + 2 * z * b); ctx.stroke(); }
    } else if (r.kind === 'bleb') {
      // the decoy bleb pops: a pale ring spreading and a few droplets of membrane
      ctx.globalAlpha = 1 - k; ctx.strokeStyle = 'rgba(150,120,80,0.9)'; ctx.lineWidth = 2; ctx.setLineDash([4, 3]);
      ctx.beginPath(); ctx.arc(r.x, r.y, r.r * (0.6 + 0.6 * k), 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(240,226,200,0.9)';
      for (let i = 0; i < 6; i++) { const a = i * 1.047 + 0.3, d = r.r * (0.7 + 0.7 * k); ctx.beginPath(); ctx.arc(r.x + Math.cos(a) * d, r.y + Math.sin(a) * d, 2.4 * (1 - k) + 0.6, 0, Math.PI * 2); ctx.fill(); }
    } else if (r.kind === 'interrupt') {
      // an attack broken off: a green burst and a jagged crack across where the ring was filling
      ctx.globalAlpha = 1 - k; ctx.strokeStyle = '#2a7a4a'; ctx.lineWidth = 4 * (1 - k) + 1;
      ctx.beginPath(); ctx.arc(r.x, r.y, r.r * (0.7 + 0.5 * k), 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = INKC; ctx.lineWidth = 2.5; ctx.beginPath();
      for (let i = 0; i <= 6; i++) { const x = r.x - 50 + i * 16.6, y = r.y - 52 + (i % 2 ? 10 : -6); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke();
    } else if (r.kind === 'bossMove') {
      // a boss's attack lands: a dark red wave rolling out to its reach
      const e = 1 - Math.pow(1 - k, 2);
      ctx.globalAlpha = (1 - k) * 0.9; ctx.strokeStyle = '#7a2a1a'; ctx.lineWidth = 5 * (1 - k) + 1.5;
      ctx.beginPath(); ctx.arc(r.x, r.y, r.r * e, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = `rgba(150,40,30,${0.12 * (1 - k)})`; ctx.fill();
    } else if (r.kind === 'atkCombo') {
      // an attack combination: a jagged ring in its colour spreading out, with spikes like a virus's coat
      const col = ATTACK_COMBOS[r.combo as AttackComboId]?.color ?? '#8a2a5a', e = 1 - Math.pow(1 - k, 2), n = 16;
      ctx.globalAlpha = 1 - k; ctx.strokeStyle = col; ctx.lineWidth = 3;
      ctx.beginPath();
      for (let i = 0; i <= n * 2; i++) { const a = (i / (n * 2)) * Math.PI * 2, rr = r.r * (0.3 + 0.7 * e) * (i % 2 ? 0.86 : 1.06); const px = r.x + Math.cos(a) * rr, py = r.y + Math.sin(a) * rr; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
      ctx.closePath(); ctx.stroke();
      ctx.fillStyle = col; ctx.globalAlpha = (1 - k) * 0.12; ctx.fill();
    } else if (r.kind === 'cascade') {
      // complement cascade: a membrane-attack pattern, rings of protein pores opening outward, and the membrane torn
      const e = 1 - Math.pow(1 - k, 2), R = seeded(Math.round(r.x * 5 + r.y));
      ctx.globalAlpha = 1 - k;
      for (let ring = 0; ring < 2; ring++) {
        const rr = r.r * (0.35 + 0.65 * e) * (ring ? 0.62 : 1), n = ring ? 8 : 12;
        ctx.strokeStyle = ring ? '#4a2470' : '#6a3a9a'; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.arc(r.x, r.y, rr, 0, Math.PI * 2); ctx.stroke();
        for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + ring * 0.3; const px = r.x + Math.cos(a) * rr, py = r.y + Math.sin(a) * rr; ctx.beginPath(); ctx.arc(px, py, 4.2, 0, Math.PI * 2); ctx.fillStyle = 'rgba(232,214,240,0.95)'; ctx.fill(); ctx.stroke(); }
      }
      ctx.strokeStyle = 'rgba(40,20,60,0.8)'; ctx.lineWidth = 1.6;
      for (let i = 0; i < 7; i++) { const a = R() * Math.PI * 2, l = r.r * (0.25 + 0.5 * e); ctx.beginPath(); ctx.moveTo(r.x + Math.cos(a) * 6, r.y + Math.sin(a) * 6); ctx.lineTo(r.x + Math.cos(a + 0.2) * l * 0.6, r.y + Math.sin(a + 0.2) * l * 0.6); ctx.lineTo(r.x + Math.cos(a) * l, r.y + Math.sin(a) * l); ctx.stroke(); }
    } else if (r.kind === 'agglut') {
      // agglutination: antibodies binding the clump, an inked web of Y-shaped links drawn tight round it
      const e = Math.min(1, k * 2.5), R = seeded(Math.round(r.x * 3 + r.y * 11));
      ctx.globalAlpha = k < 0.6 ? 1 : (1 - k) / 0.4; ctx.strokeStyle = '#8a6a1a'; ctx.lineWidth = 2;
      const pts = Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * Math.PI * 2 + R() * 0.4, d = r.r * (0.45 + 0.5 * R()); return [r.x + Math.cos(a) * d, r.y + Math.sin(a) * d]; });
      for (let i = 0; i < pts.length; i++) {
        const [x1, y1] = pts[i], [x2, y2] = pts[(i + 3) % pts.length];
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x1 + (x2 - x1) * e, y1 + (y2 - y1) * e); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x1 - 5, y1 - 7); ctx.moveTo(x1, y1); ctx.lineTo(x1 + 5, y1 - 7); ctx.stroke();
      }
      ctx.setLineDash([6, 4]); ctx.beginPath(); ctx.arc(r.x, r.y, r.r * (1.05 - 0.15 * e), 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    } else if (r.kind === 'net') {
      // the immune net: a fine mesh thrown over the slowed bacteria, drawing tight
      const z = r.r * (1.1 - 0.35 * Math.min(1, k * 2));
      ctx.globalAlpha = 1 - k * k; ctx.strokeStyle = '#1e6a78'; ctx.lineWidth = 1.4;
      ctx.save(); ctx.beginPath(); ctx.arc(r.x, r.y, z, 0, Math.PI * 2); ctx.clip();
      for (let d = -z; d <= z; d += 11) { ctx.beginPath(); ctx.moveTo(r.x + d - z, r.y - z); ctx.lineTo(r.x + d + z, r.y + z); ctx.stroke(); ctx.beginPath(); ctx.moveTo(r.x + d + z, r.y - z); ctx.lineTo(r.x + d - z, r.y + z); ctx.stroke(); }
      ctx.restore(); ctx.lineWidth = 2.4; ctx.beginPath(); ctx.arc(r.x, r.y, z, 0, Math.PI * 2); ctx.stroke();
    } else if (r.kind === 'antiviral') {
      // the antiviral cascade: green ripples spreading from each virus the ripple reaches
      ctx.globalAlpha = 1 - k; ctx.strokeStyle = '#2a7a4a';
      for (let i = 0; i < 3; i++) { const kk = Math.max(0, k - i * 0.15); if (kk <= 0) continue; ctx.lineWidth = 2.6 - i * 0.6; ctx.beginPath(); ctx.arc(r.x, r.y, r.r * (0.3 + 1.1 * kk), 0, Math.PI * 2); ctx.stroke(); }
    } else if (r.kind === 'degran') {
      // mass degranulation: a watercolour bloom and an ink shockwave, granules flung wide
      const e = 1 - Math.pow(1 - k, 3), R = seeded(Math.round(r.x * 7 + r.y * 3));
      const g = ctx.createRadialGradient(r.x, r.y, 0, r.x, r.y, r.r * e);
      g.addColorStop(0, `rgba(200,80,40,${0.35 * (1 - k)})`); g.addColorStop(0.7, `rgba(168,52,30,${0.22 * (1 - k)})`); g.addColorStop(1, 'rgba(168,52,30,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(r.x, r.y, r.r * e, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1 - k; ctx.strokeStyle = INKC; ctx.lineWidth = 3.2 * (1 - k) + 0.8;
      ctx.beginPath(); for (let i = 0; i <= 28; i++) { const a = (i / 28) * Math.PI * 2, rr = r.r * e * (0.94 + 0.12 * R()); i ? ctx.lineTo(r.x + Math.cos(a) * rr, r.y + Math.sin(a) * rr) : ctx.moveTo(r.x + Math.cos(a) * rr, r.y + Math.sin(a) * rr); } ctx.closePath(); ctx.stroke();
      ctx.fillStyle = '#8a2a50';
      for (let i = 0; i < 14; i++) { const a = R() * Math.PI * 2, d = r.r * e * (0.5 + 0.6 * R()); ctx.beginPath(); ctx.arc(r.x + Math.cos(a) * d, r.y + Math.sin(a) * d, 2 + 2 * R(), 0, Math.PI * 2); ctx.fill(); }
    } else if (r.kind === 'surge') {
      // a partner fallen: an ochre burst round the one that surges on
      ctx.globalAlpha = 1 - k; ctx.strokeStyle = '#b07a20'; ctx.lineWidth = 3 * (1 - k) + 1;
      ctx.beginPath(); ctx.arc(r.x, r.y, r.r * (0.5 + 0.8 * k), 0, Math.PI * 2); ctx.stroke();
    } else if (r.kind === 'heart') {
      // the organ struck: a restrained shock running out over it, as heavy as the harm done
      const heavy = Math.min(1, (r.w ?? 0.15) / 0.3);
      ctx.strokeStyle = `rgba(110,38,34,${(0.5 + 0.4 * heavy) * (1 - k)})`; ctx.lineWidth = 2 + 2.4 * heavy; ctx.setLineDash([10, 6]);
      ctx.beginPath(); ctx.arc(r.x, r.y, r.r * (0.8 + 0.4 * k), 0, Math.PI * 2); ctx.stroke();
    } else if (r.kind === 'cellDown' || r.kind === 'infect' || r.kind === 'jump' || r.kind === 'knock' || r.kind === 'lodge') {
      ctx.strokeStyle = r.kind === 'cellDown' ? `rgba(110,38,34,${1 - k})` : `rgba(90,40,120,${1 - k})`; ctx.lineWidth = 2.5; ctx.setLineDash([5, 4]);
      ctx.beginPath(); ctx.arc(r.x, r.y, r.r * (0.5 + k), 0, Math.PI * 2); ctx.stroke();
    } else if (r.kind === 'mast') {
      // a mast cell bursts: a purple flash and its granules thrown out
      const R = seeded(Math.round(r.x * 3 + r.y * 7)), e = 1 - Math.pow(1 - k, 3);
      ctx.globalAlpha = 1 - k;
      ctx.fillStyle = 'rgba(176,90,190,0.35)'; ctx.beginPath(); ctx.arc(r.x, r.y, r.r * e, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(106,42,120,0.9)'; ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = '#6a2a78';
      for (let i = 0; i < 18; i++) { const a = R() * Math.PI * 2, d = r.r * e * (0.3 + R() * 0.8); ctx.beginPath(); ctx.arc(r.x + Math.cos(a) * d, r.y + Math.sin(a) * d, 2 + R() * 2.5, 0, Math.PI * 2); ctx.fill(); }
    } else if (r.kind === 'strikeBack') {
      // the spleen strikes back: two pale rings spreading where the cell sets out, and a burst of small cells
      const R = seeded(Math.round(r.x * 3 + r.y * 5));
      for (const [d, a] of [[0, 1], [0.25, 0.7]] as const) {
        const kk = Math.max(0, k - d) / (1 - d); if (kk <= 0) continue;
        ctx.globalAlpha = a * (1 - kk); ctx.strokeStyle = '#4a7ab0'; ctx.lineWidth = 3.5 * (1 - kk) + 1;
        ctx.beginPath(); ctx.arc(r.x, r.y, r.r * (0.25 + kk), 0, Math.PI * 2); ctx.stroke();
      }
      if (!motion.reduced) { ctx.globalAlpha = 1 - k; ctx.fillStyle = 'rgba(236,240,250,0.95)'; ctx.strokeStyle = '#4a6a90'; ctx.lineWidth = 1.2;
        for (let i = 0; i < 8; i++) { const a = R() * Math.PI * 2, dd = r.r * (0.3 + k * (0.6 + R() * 0.5)); ctx.beginPath(); ctx.arc(r.x + Math.cos(a) * dd, r.y + Math.sin(a) * dd, 3 + R() * 2, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); } }
    } else if (r.kind === 'gut') {
      // the gut gives way under a vessel: a ragged brown tear opening, gut contents spattering out, and a ring
      const R = seeded(Math.round(r.x * 7 + r.y * 13)), e = 1 - Math.pow(1 - Math.min(1, k * 2.5), 3);
      ctx.globalAlpha = Math.max(0, 1 - k * k);
      ctx.beginPath();
      for (let i = 0; i <= 14; i++) { const a = (i / 14) * Math.PI * 2, rr = r.r * 0.5 * e * (0.5 + R() * 0.6); i ? ctx.lineTo(r.x + Math.cos(a) * rr, r.y + Math.sin(a) * rr) : ctx.moveTo(r.x + Math.cos(a) * rr, r.y + Math.sin(a) * rr); }
      ctx.closePath(); ctx.fillStyle = 'rgba(120,80,40,0.6)'; ctx.fill(); ctx.strokeStyle = 'rgba(70,36,20,0.9)'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = 'rgba(150,104,52,0.9)';
      if (!motion.reduced) for (let i = 0; i < 12; i++) { const a = R() * Math.PI * 2, d = r.r * (0.4 + R() * 0.9) * e; ctx.beginPath(); ctx.arc(r.x + Math.cos(a) * d, r.y + Math.sin(a) * d, 2 + R() * 3, 0, Math.PI * 2); ctx.fill(); }
      ctx.strokeStyle = `rgba(110,60,30,${1 - k})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(r.x, r.y, r.r * (0.3 + k), 0, Math.PI * 2); ctx.stroke();
    } else if (r.kind === 'burst') {
      // the gallbladder bursts: a green flash over the whole organ, then a splash of bile with drops flying out
      const R = seeded(Math.round(r.x * 5 + r.y * 11)), e = 1 - Math.pow(1 - Math.min(1, k * 2), 3);
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = `rgba(140,190,40,${motion.reduced ? 0 : 0.28 * Math.max(0, 1 - k * 2.5)})`; ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height); ctx.restore();
      ctx.globalAlpha = 1 - k * k;
      ctx.beginPath();
      for (let i = 0; i <= 20; i++) { const a = (i / 20) * Math.PI * 2, rr = r.r * e * (0.55 + R() * 0.45); i ? ctx.lineTo(r.x + Math.cos(a) * rr, r.y + Math.sin(a) * rr) : ctx.moveTo(r.x + Math.cos(a) * rr, r.y + Math.sin(a) * rr); }
      ctx.closePath(); ctx.fillStyle = 'rgba(130,176,40,0.7)'; ctx.fill(); ctx.strokeStyle = 'rgba(50,70,20,0.9)'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = 'rgba(90,130,30,0.9)';
      for (let i = 0; i < 16; i++) { const a = R() * Math.PI * 2, d = r.r * (0.8 + R() * 0.8) * e; ctx.beginPath(); ctx.arc(r.x + Math.cos(a) * d, r.y + Math.sin(a) * d, 3 + R() * 4, 0, Math.PI * 2); ctx.fill(); }
      ctx.strokeStyle = `rgba(62,106,30,${1 - k})`; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(r.x, r.y, r.r * (0.4 + 1.2 * k), 0, Math.PI * 2); ctx.stroke();
    } else if (r.kind === 'bile' && r.from) {
      // a jet of bile from the gallbladder to the node it destroys, then a splash there
      const f = r.from, e = Math.min(1, k * 2.2), hx = f.x + (r.x - f.x) * e, hy = f.y + (r.y - f.y) * e;
      ctx.globalAlpha = k < 0.6 ? 1 : (1 - k) / 0.4; ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(110,160,30,0.85)'; ctx.lineWidth = 9 * (1 - 0.5 * e);
      ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.lineTo(hx, hy); ctx.stroke();
      ctx.fillStyle = 'rgba(110,160,30,0.95)'; ctx.beginPath(); ctx.arc(hx, hy, 8, 0, Math.PI * 2); ctx.fill();
      if (e >= 1) {
        const q = Math.min(1, (k - 1 / 2.2) * 3);
        ctx.strokeStyle = 'rgba(62,106,30,0.9)'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(r.x, r.y, r.r * (0.3 + 0.7 * q), 0, Math.PI * 2); ctx.stroke();
        mapWord(ctx, 'dissolved', r.x, r.y - 44, '#3e6a1e', 16);
      }
    } else if (r.kind === 'levelUp') {
      // a node evolves: a bloom of light over it as its form changes, two gold rings spreading, gold sparks; its top
      // form adds a crown of rays and a second ring (its title and what it gains rise above it as floaters)
      const top = r.lv === 3;
      if (!motion.reduced) {
        const b = Math.max(0, 1 - k / 0.34), g = ctx.createRadialGradient(r.x, r.y, 0, r.x, r.y, 62);
        g.addColorStop(0, `rgba(255,246,214,${0.95 * b})`); g.addColorStop(0.55, `rgba(255,226,150,${0.5 * b})`); g.addColorStop(1, 'rgba(255,226,150,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(r.x, r.y, 62, 0, Math.PI * 2); ctx.fill();
      }
      if (top) {
        const q = Math.min(1, k * 1.6), n = 14;
        ctx.save(); ctx.lineCap = 'round';
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2 - Math.PI / 2, r0 = 52 + 10 * q, r1 = r0 + (i % 2 ? 16 : 28) * Math.sin(Math.min(1, k * 1.25) * Math.PI);
          ctx.globalAlpha = Math.max(0, 1 - k) * 0.95;
          for (const [c, w] of [['rgba(90,60,20,0.85)', 4.2], ['#f0c860', 2.4]] as const) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(r.x + Math.cos(a) * r0, r.y + Math.sin(a) * r0 * 0.82); ctx.lineTo(r.x + Math.cos(a) * r1, r.y + Math.sin(a) * r1 * 0.82); ctx.stroke(); }
        }
        ctx.restore(); ctx.globalAlpha = 1;
        ctx.strokeStyle = `rgba(240,200,96,${0.9 * (1 - k)})`; ctx.lineWidth = 4.5; ctx.beginPath(); ctx.arc(r.x, r.y, r.r * (0.9 + 1.5 * k), 0, Math.PI * 2); ctx.stroke();
      }
      for (const [d, w] of [[0, 3.2], [0.25, 2]] as const) {
        const q = Math.max(0, Math.min(1, (k - d) / (1 - d)));
        ctx.strokeStyle = `rgba(200,146,42,${0.9 * (1 - q)})`; ctx.lineWidth = w;
        ctx.beginPath(); ctx.arc(r.x, r.y, r.r * (0.7 + 0.6 * q), 0, Math.PI * 2); ctx.stroke();
      }
      // small four-pointed gold stars thrown out and rising, inked
      for (let i = 0, n = r.lv === 3 ? 12 : 7; i < n; i++) {
        const a = i * (Math.PI * 2 / n) + 0.3, d = r.r * (0.8 + (r.lv === 3 ? 1.1 : 0.8) * k), sx = r.x + Math.cos(a) * d, sy = r.y + Math.sin(a) * d - (motion.reduced ? 0 : 18 * k), z = (r.lv === 3 ? 10 : 8) * (1 - k * 0.4);
        ctx.globalAlpha = 1 - k; ctx.beginPath();
        for (let j = 0; j < 8; j++) { const b = (j / 8) * Math.PI * 2, rr = j % 2 ? z * 0.35 : z; j ? ctx.lineTo(sx + Math.cos(b) * rr, sy + Math.sin(b) * rr) : ctx.moveTo(sx + Math.cos(b) * rr, sy + Math.sin(b) * rr); }
        ctx.closePath(); ctx.fillStyle = '#f0c860'; ctx.fill(); ctx.strokeStyle = 'rgba(90,60,20,0.9)'; ctx.lineWidth = 0.9; ctx.stroke();
      }
      ctx.globalAlpha = 1;
    } else if (r.kind === 'build') {
      // a new node: a circle inked on in one stroke round it, then a few drops of ink settle and fade
      const e = Math.min(1, k * 2.2), a0 = -Math.PI / 2;
      ctx.globalAlpha = k < 0.6 ? 1 : (1 - k) / 0.4; ctx.strokeStyle = INKC; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(r.x, r.y, r.r, a0, a0 + Math.PI * 2 * e); ctx.stroke();
      const R = seeded(Math.round(r.x * 3 + r.y)); ctx.fillStyle = INKC;
      for (let i = 0; i < 5; i++) { const a = R() * Math.PI * 2, d = r.r * (1.15 + R() * 0.3); ctx.beginPath(); ctx.arc(r.x + Math.cos(a) * d, r.y + Math.sin(a) * d, 1.2 + R() * 1.4, 0, Math.PI * 2); ctx.fill(); }
    } else if (r.kind === 'pop') {
      // a kill: an ink splat bursts where it was, droplets flung out trailing streaks, then it soaks away
      const R = seeded(Math.round(r.x * 7 + r.y * 3)), big = r.r > 40, still = motion.reduced;
      const e = still ? 1 : 1 - Math.pow(1 - Math.min(1, k * 2.4), 3), fade = 1 - k;
      ctx.globalAlpha = fade * 0.85;
      // the blot: an uneven star of ink with a rose wash inside
      const n = big ? 14 : 10, base = r.r * (big ? 0.55 : 0.9);
      // a soft-edged blob: points round it at uneven distances, joined by curves through their midpoints
      const pts = Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2, rr = base * e * (0.7 + R() * 0.5); return [r.x + Math.cos(a) * rr, r.y + Math.sin(a) * rr]; });
      const blot = () => { ctx.beginPath(); const m = (i: number) => [(pts[i % n][0] + pts[(i + 1) % n][0]) / 2, (pts[i % n][1] + pts[(i + 1) % n][1]) / 2]; ctx.moveTo(m(0)[0], m(0)[1]); for (let i = 1; i <= n; i++) { const c = pts[i % n], q = m(i); ctx.quadraticCurveTo(c[0], c[1], q[0], q[1]); } ctx.closePath(); };
      blot(); ctx.fillStyle = 'rgba(200,110,100,0.35)'; ctx.fill(); ctx.strokeStyle = INKC; ctx.lineWidth = big ? 2.4 : 1.6; ctx.stroke();
      // droplets with streaks
      ctx.lineCap = 'round'; ctx.fillStyle = INKC; ctx.strokeStyle = INKC;
      for (let i = 0; i < (big ? 14 : 7); i++) {
        const a = R() * Math.PI * 2, far = r.r * (big ? 1 : 1.6) * (0.7 + R() * 0.6) * e, near = far * 0.55, sz = (big ? 2.6 : 1.7) + R() * 1.5;
        ctx.lineWidth = sz * 0.7; ctx.beginPath(); ctx.moveTo(r.x + Math.cos(a) * near, r.y + Math.sin(a) * near); ctx.lineTo(r.x + Math.cos(a) * far, r.y + Math.sin(a) * far); ctx.stroke();
        ctx.beginPath(); ctx.arc(r.x + Math.cos(a) * far, r.y + Math.sin(a) * far, sz, 0, Math.PI * 2); ctx.fill();
      }
      if (big) { ctx.globalAlpha = fade * 0.6; ctx.lineWidth = 2; ctx.setLineDash([8, 6]); ctx.beginPath(); ctx.arc(r.x, r.y, r.r * (0.6 + 0.6 * e), 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]); }
      if (r.ptype && !big) {
        const Z = shownSize(r.ptype) * figure, cause = noteRing(s, r);
        ctx.save(); ctx.translate(r.x, r.y); ctx.scale(Z, Z); ctx.translate(-r.x, -r.y);
        deathOf(ctx, r.ptype, r.x, r.y, k, R, still);
        killFlourish(ctx, cause, r.x, r.y, k, seeded(Math.round(r.x * 5 + r.y * 11)), still);
        ctx.restore();
      } else if (r.ptype) noteRing(s, r);
    } else if (r.kind === 'phase') {
      // a boss turns to its second phase: two red shock rings and a crown of spikes thrust out from it
      for (const [d, w] of [[0, 4], [0.2, 2.4]] as const) {
        const q = Math.max(0, Math.min(1, (k - d) / (1 - d)));
        ctx.strokeStyle = `rgba(170,40,30,${0.9 * (1 - q)})`; ctx.lineWidth = w;
        ctx.beginPath(); ctx.arc(r.x, r.y, r.r * (0.6 + 0.9 * q), 0, Math.PI * 2); ctx.stroke();
      }
      const e = motion.reduced ? 1 : Math.min(1, k * 3); ctx.globalAlpha = 1 - k; ctx.fillStyle = 'rgba(170,40,30,0.85)'; ctx.strokeStyle = INKC; ctx.lineWidth = 1.2;
      // (how many of its spikes: all twelve, fewer for a lighter drawing or fewer particles, never under five)
      const spikes = Math.max(5, Math.round(12 * scenery().fragments * display.particles));
      for (let i = 0; i < spikes; i++) {
        const a = (i / spikes) * Math.PI * 2, r0 = r.r * 0.75, r1 = r0 + 22 * e, w = 0.11;
        ctx.beginPath(); ctx.moveTo(r.x + Math.cos(a - w) * r0, r.y + Math.sin(a - w) * r0); ctx.lineTo(r.x + Math.cos(a) * r1, r.y + Math.sin(a) * r1); ctx.lineTo(r.x + Math.cos(a + w) * r0, r.y + Math.sin(a + w) * r0); ctx.closePath(); ctx.fill(); ctx.stroke();
      }
    } else if (r.kind === 'bossDown' && r.ptype) {
      // a boss destroyed: its body swells and pales, cracks run across it, then it breaks into inked shards flung out
      // (with reduced motion it just fades where it was)
      const R = seeded(Math.round(r.x * 5 + r.y * 13)), still = motion.reduced, swell = Math.min(1, k / 0.35);
      if (k < 0.45) {
        ctx.globalAlpha = 1 - k / 0.45;
        drawPathogen(ctx, r.ptype, r.x, r.y, 0, 0.15 * (1 - swell), 1.35 * (1 + (still ? 0 : 0.18 * swell)), 0);
        ctx.globalAlpha = Math.min(1, swell * 1.4) * (1 - k / 0.45); ctx.strokeStyle = INKC; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
        for (let i = 0; i < 6; i++) {
          let a = R() * Math.PI * 2, x = r.x, y = r.y; ctx.beginPath(); ctx.moveTo(x, y);
          for (let j = 0; j < 4; j++) { a += (R() - 0.5) * 0.9; const d = 12 * swell; x += Math.cos(a) * d; y += Math.sin(a) * d; ctx.lineTo(x, y); }
          ctx.stroke();
        }
      }
      const fall = bossLore(r.ptype)?.downfall ?? 'shatter';
      if (k > 0.3 && fall !== 'shatter') {
        // each boss goes its own way (src/personality.ts): a colony's bodies roll off whole, a walled one comes down
        // in blocks, a soft one sags and drips away, and one that was never a body gutters out
        const q = (k - 0.3) / 0.7, out = still ? 0.5 : 1 - Math.pow(1 - q, 2);
        ctx.globalAlpha = 1 - q; ctx.lineJoin = 'round';
        if (fall === 'scatter') {
          ctx.strokeStyle = `rgba(255,246,220,${0.9 * (1 - q)})`; ctx.lineWidth = 8 * (1 - q); ctx.beginPath(); ctx.arc(r.x, r.y, r.r * (0.8 + 1.4 * q), 0, Math.PI * 2); ctx.stroke();
          ctx.fillStyle = 'rgba(214,150,80,0.9)'; ctx.strokeStyle = INKC; ctx.lineWidth = 1.5;
          for (let i = 0; i < 14; i++) {
            const a = (i / 14) * Math.PI * 2 + R() * 0.4, d = r.r * (0.25 + 1.9 * out * (0.55 + R() * 0.6)), rr = (8 + R() * 5) * (1 - 0.5 * q), bx = r.x + Math.cos(a) * d, by = r.y + Math.sin(a) * d * 0.85 + (still ? 0 : Math.abs(Math.sin(q * Math.PI * 2 + i)) * -6 * (1 - q));
            ctx.beginPath(); ctx.arc(bx, by, rr, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.save(); ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.beginPath(); ctx.arc(bx - rr * 0.3, by - rr * 0.35, rr * 0.28, 0, Math.PI * 2); ctx.fill(); ctx.restore();
          }
        } else if (fall === 'crumble') {
          ctx.fillStyle = '#e4d6b8'; ctx.strokeStyle = INKC; ctx.lineWidth = 1.5;
          for (let i = 0; i < 18; i++) {
            const a = (i / 18) * Math.PI * 2 + R() * 0.2, d = r.r * (0.75 + 0.35 * out * R()), g = still ? 0 : 70 * q * q * (0.6 + R() * 0.7), bx = r.x + Math.cos(a) * d, by = Math.min(r.y + r.r * 0.9 + R() * 10, r.y + Math.sin(a) * d + g);
            ctx.save(); ctx.translate(bx, by); ctx.rotate(a + Math.PI / 2 + (still ? 0 : q * (R() * 4 - 2))); ctx.beginPath(); ctx.roundRect(-9, -6, 18, 12, 3); ctx.fill(); ctx.stroke(); ctx.restore();
          }
          // (the dust it raises)
          ctx.fillStyle = `rgba(190,170,140,${0.35 * (1 - q)})`; ctx.beginPath(); ctx.ellipse(r.x, r.y + r.r * 0.9, r.r * (0.8 + 0.8 * out), 12 + 10 * out, 0, 0, Math.PI * 2); ctx.fill();
        } else if (fall === 'deflate') {
          // sagging: what is left of it flattens and spreads, drops running off it
          ctx.save(); ctx.translate(r.x, r.y + r.r * 0.5 * out); ctx.scale(1 + 0.5 * out, Math.max(0.08, 1 - 0.9 * out));
          ctx.fillStyle = 'rgba(150,170,130,0.55)'; ctx.strokeStyle = INKC; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, r.r * 0.62, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.restore();
          ctx.fillStyle = 'rgba(120,150,110,0.8)'; ctx.strokeStyle = INKC; ctx.lineWidth = 1.1;
          for (let i = 0; i < 9; i++) { const bx = r.x + (R() - 0.5) * r.r * 1.8, by = r.y + r.r * 0.3 + (still ? 20 : 60 * q * (0.5 + R() * 0.7)), z = 3 + R() * 3; ctx.beginPath(); ctx.moveTo(bx, by - z * 1.8); ctx.quadraticCurveTo(bx + z, by, bx, by + z); ctx.quadraticCurveTo(bx - z, by, bx, by - z * 1.8); ctx.fill(); ctx.stroke(); }
        } else {
          // guttering: dark rings drawing in on where it was, and a last curl of smoke
          for (let i = 0; i < 3; i++) { const qq = Math.min(1, q * 1.3 + i * 0.12); ctx.strokeStyle = `rgba(60,40,70,${0.7 * (1 - qq)})`; ctx.lineWidth = 3 - i * 0.7; ctx.setLineDash([10, 8]); ctx.beginPath(); ctx.arc(r.x, r.y, r.r * (1.5 - 1.2 * qq), 0, Math.PI * 2); ctx.stroke(); }
          ctx.setLineDash([]); ctx.strokeStyle = `rgba(60,40,70,${0.6 * (1 - q)})`; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
          ctx.beginPath(); for (let j = 0; j <= 14; j++) { const u = j / 14, yy = r.y - u * (40 + 60 * out), xx = r.x + Math.sin(u * 7 + q * 5) * 10 * u; j ? ctx.lineTo(xx, yy) : ctx.moveTo(xx, yy); } ctx.stroke();
        }
      } else if (k > 0.3) {
        const q = (k - 0.3) / 0.7, out = still ? 0 : 1 - Math.pow(1 - q, 2);
        ctx.globalAlpha = 1 - q;
        // a pale flash ring as it breaks
        ctx.strokeStyle = `rgba(255,246,220,${0.9 * (1 - q)})`; ctx.lineWidth = 10 * (1 - q); ctx.beginPath(); ctx.arc(r.x, r.y, r.r * (0.8 + 1.6 * q), 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = 'rgba(200,110,100,0.7)'; ctx.strokeStyle = INKC; ctx.lineWidth = 1.4;
        for (let i = 0; i < 16; i++) {
          const a = (i / 16) * Math.PI * 2 + R() * 0.3, d = r.r * (0.3 + 1.8 * out * (0.6 + R() * 0.6)), sz = 6 + R() * 7, spin = a + q * (R() * 6 - 3);
          const sx = r.x + Math.cos(a) * d, sy = r.y + Math.sin(a) * d + (still ? 0 : 30 * q * q);
          ctx.beginPath(); for (let j = 0; j < 3; j++) { const b = spin + (j / 3) * Math.PI * 2, rr = sz * (0.6 + R() * 0.5); j ? ctx.lineTo(sx + Math.cos(b) * rr, sy + Math.sin(b) * rr) : ctx.moveTo(sx + Math.cos(b) * rr, sy + Math.sin(b) * rr); }
          ctx.closePath(); ctx.fill(); ctx.stroke();
        }
      }
    } else if (r.kind === 'nick') {
      // an antibody strikes home: a flash, a bow of shock and a spray in its own colour, heavier the more of its
      // target's health the blow really took (src/combatFeel.ts), on the body as it is drawn while it still stands
      const p = r.on == null ? undefined : s.pathogens.find((x) => x.id === r.on && x.hp > 0), at = p ? shownPos(p) : r;
      drawHit(ctx, { x: at.x, y: at.y, a: r.a ?? 0, k, by: r.by ?? 'igm', weight: impactOf(r.w ?? 0, !!r.good), size: figure, still: motion.reduced, particles: display.particles });
      // (a blow its target's defence turned, a capsule, a wall, a coat or an adaptation: it is seen to glance off)
      if (p && turnedOf(r.kept)) drawGlance(ctx, { x: at.x, y: at.y, a: r.a ?? 0, k, kept: r.kept ?? 1, r: CONFIG.pathogens[p.type].boss ? BOSS_RING * 0.86 : 17 * shownSize(p.type), size: figure, still: motion.reduced });
    } else {
      ctx.fillStyle = `rgba(35,26,20,${0.6 * (1 - k)})`;
      for (let i = 0; i < 6; i++) { const a = i * 1.05; ctx.beginPath(); ctx.arc(r.x + Math.cos(a) * r.r * k, r.y + Math.sin(a) * r.r * k, 2.4, 0, Math.PI * 2); ctx.fill(); }
    }
    ctx.restore();
  }
  drawTension(ctx, s);
  drawVitalEdge(ctx, s, t);
  drawCombo(ctx, s);
  drawCascade(ctx, s);
  drawAnnounce(ctx, s);
  drawCrossing(ctx, s, t);
  // floating words: in ink, nudged up until they clear each other
  ctx.font = 'italic 700 24px Palatino, Georgia, serif';
  const avoid: { x: number; y: number; w: number; h: number }[] = [];
  drawRewards(ctx, s, avoid);
  for (const f of capped(s.floaters, cap().floaters)) {
    if (f.dmg && !display.damageNumbers) continue;
    // (a combination's name is written when it is news, not for every routine one: src/spectacle.ts)
    if (f.combo) { let say = named.get(f); if (say === undefined) { say = nameCombo(streakOf(s), f.combo, f.caught ?? 1, s.time); named.set(f, say); } if (!say) continue; }
    if (f.slip) { drawSlip(ctx, f, W); continue; }
    const size = Math.round(Math.max(16, (f.size ?? 24) * 0.8) * label);
    ctx.font = `italic 700 ${size}px Palatino, Georgia, serif`;
    const tw = ctx.measureText(f.text).width, x = Math.max(tw / 2 + 24, Math.min(W - tw / 2 - 24, f.x));
    // (what the organ has lost stands clear of its drawing, over its topmost part)
    let y = (f.organ ? f.y - organImages(lastPx).top * organScale() - 14 : f.y) - f.t * 30;
    for (let tries = 0; tries < 8; tries++) {
      const hit = avoid.find((b) => x + tw / 2 > b.x && x - tw / 2 < b.x + b.w && y > b.y && y - size < b.y + b.h);
      if (!hit) break;
      y = hit.y - 4;
    }
    y = Math.max(size + 8, y);
    avoid.push({ x: x - tw / 2, y: y - size, w: tw, h: size * 1.25 });
    ctx.globalAlpha = Math.max(0, 1 - f.t / (f.life ?? 1.4));
    inkText(ctx, f.text, x, y, f.color, size);
    ctx.globalAlpha = 1;
  }
}


/** A combination's signalling lines (src/spectacle.ts): from each node that took part, a fine dotted line in the
 *  combination's own ink to where it happened, a bead running along it, and a ring round the node, so that it can be
 *  seen which nodes made it. They come up at once and fade out, standing a little longer than the combination's own
 *  ring; with reduced motion the lines stand, with no bead. */
function drawComboLinks(ctx: CanvasRenderingContext2D, s: State) {
  const links = linksAt(streakOf(s), s.time);
  if (!links.length) return;
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const l of links) {
    const k = (s.time - l.t0) / LINK_FOR, a = k < 0.08 ? k / 0.08 : Math.max(0, 1 - (k - 0.08) / 0.92), col = COMBOS[l.id].color;
    if (a <= 0.01) continue;
    for (const id of l.nodes) {
      const n = s.nodes.find((x) => x.id === id);
      if (!n) continue;
      const at = siteById(n.site), dx = l.x - at.x, dy = l.y - at.y, d = Math.hypot(dx, dy);
      // (a gentle bow, to the same side every time for the same node)
      const bow = (id % 2 ? 1 : -1) * Math.min(26, d * 0.14), mx = (at.x + l.x) / 2 + (d ? (-dy / d) * bow : 0), my = (at.y + l.y) / 2 + (d ? (dx / d) * bow : 0);
      const line = () => { ctx.beginPath(); ctx.moveTo(at.x, at.y); ctx.quadraticCurveTo(mx, my, l.x, l.y); };
      if (d > 8) {
        ctx.globalAlpha = a * 0.75; ctx.setLineDash([]); ctx.strokeStyle = PAPERC; ctx.lineWidth = 4.2; line(); ctx.stroke();
        ctx.globalAlpha = a; ctx.setLineDash([1.5, 6]); ctx.strokeStyle = col; ctx.lineWidth = 2.2; line(); ctx.stroke(); ctx.setLineDash([]);
        if (!motion.reduced && k < 0.34) {
          const u = k / 0.34, v = 1 - u, bx = v * v * at.x + 2 * v * u * mx + u * u * l.x, by = v * v * at.y + 2 * v * u * my + u * u * l.y;
          ctx.fillStyle = col; ctx.strokeStyle = INKC; ctx.lineWidth = 1.1; ctx.beginPath(); ctx.arc(bx, by, 3.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        }
      }
      // the node that took part: a fine ring round it
      ctx.globalAlpha = a; ctx.strokeStyle = PAPERC; ctx.lineWidth = 4.4; ctx.beginPath(); ctx.arc(at.x, at.y, 27 * figure, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = col; ctx.lineWidth = 1.8; ctx.stroke();
    }
  }
  ctx.restore();
}
/** Whether each combination's floating name is written (decided once, when the drawing first meets it). */
const named = new WeakMap<Floater, boolean>();
/** The energy kills have just paid (src/combatFeel.ts): a small figure rising from where each fell and fading, those
 *  that fell together gathered into one sum. The HUD's own bolt, in its blue, and the figure in ink. Fewer at the
 *  lower qualities (the newest kept); with reduced motion they stand where they are and fade. */
const REWARDS_SHOWN: Record<Quality, number> = { ultra: 6, high: 6, medium: 4, low: 3 };
function drawRewards(ctx: CanvasRenderingContext2D, s: State, avoid: { x: number; y: number; w: number; h: number }[]) {
  const list = streakOf(s).rewards;
  if (!list.length) return;
  for (const r of capped(list, REWARDS_SHOWN[display.quality] ?? 6)) {
    const L = rewardLook(r, s.time, motion.reduced);
    if (L.alpha <= 0) continue;
    const z = label * L.scale * (r.count > 1 ? 1.12 : 1), size = Math.round(15 * z), text = `+${r.n}`;
    ctx.font = `italic 700 ${size}px Palatino, Georgia, serif`;
    const tw = ctx.measureText(text).width, bw = size * 0.62, w = bw + 2 + tw, x = Math.max(w / 2 + 12, Math.min(W - w / 2 - 12, r.x)), y = Math.max(size + 8, r.y - 34 * figure - L.rise);
    ctx.save(); ctx.globalAlpha = L.alpha;
    // the bolt
    ctx.save(); ctx.translate(x - w / 2, y - size * 0.86); ctx.scale(size / 20, size / 20);
    ctx.beginPath(); ctx.moveTo(11, 1); ctx.lineTo(4, 11); ctx.lineTo(9, 11); ctx.lineTo(8, 19); ctx.lineTo(15, 9); ctx.lineTo(10, 9); ctx.closePath();
    ctx.lineJoin = 'round'; ctx.strokeStyle = PAPERC; ctx.lineWidth = 4.5; ctx.stroke(); ctx.fillStyle = WASH.blue; ctx.fill(); ctx.strokeStyle = INKC; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.restore();
    inkText(ctx, text, x - w / 2 + bw + 2, y, '#1e4a6a', size, 'left');
    ctx.restore();
    avoid.push({ x: x - w / 2, y: y - size, w, h: size * 1.25 });
  }
}

/** A small gold up-arrow in a ring, bobbing gently: this node can be levelled up with the energy to hand. */
/** A boss in its second phase: a ring of short red spikes round it, pulsing slowly (still with reduced motion). */
function phaseMark(ctx: CanvasRenderingContext2D, x: number, y: number, t: number) {
  const k = 1 + Math.sin(t * 5) * 0.06;
  ctx.save(); ctx.globalAlpha = 0.75; ctx.fillStyle = 'rgba(170,40,30,0.8)'; ctx.strokeStyle = INKC; ctx.lineWidth = 1;
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + t * 0.4, r0 = 50 * k, r1 = 61 * k, w = 0.09;
    ctx.beginPath(); ctx.moveTo(x + Math.cos(a - w) * r0, y + Math.sin(a - w) * r0); ctx.lineTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1); ctx.lineTo(x + Math.cos(a + w) * r0, y + Math.sin(a + w) * r0); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  ctx.restore();
}

/** The gold tag on a node an IgD strengthens: "+20%" and so on. */
/** A node's new title on a slip of parchment above it as it evolves, and under it what the form really adds: set down
 *  with a small bounce, held, then faded. The top form's slip is larger, edged in gold, with a sprig either side. */
function drawSlip(ctx: CanvasRenderingContext2D, f: Floater, W: number) {
  const top = f.slip === 'max', life = f.life ?? 1.9, k = f.t / life;
  const a = k < 0.78 ? 1 : Math.max(0, (1 - k) / 0.22);
  const p = motion.reduced ? 1 : Math.min(1, f.t / 0.2), sc = motion.reduced ? 1 : 0.6 + 0.4 * (1 - Math.pow(1 - p, 3)) + 0.08 * Math.sin(p * Math.PI);
  const big = top ? 31 : 26, small = top ? 15 : 16;
  ctx.save();
  ctx.font = `italic 700 ${big}px Palatino, Georgia, serif`; if (top) ctx.letterSpacing = '2px';
  const tw = ctx.measureText(f.text).width; if (top) ctx.letterSpacing = '0px';
  ctx.font = `600 ${small}px Palatino, Georgia, serif`; const sw = f.sub ? ctx.measureText(f.sub).width : 0;
  const w = Math.max(tw, sw) + (top ? 78 : 34), h = f.sub ? (top ? 70 : 60) : 40;
  const x = Math.max((w / 2) * label + 14, Math.min(W - (w / 2) * label - 14, f.x)), y = Math.max(h * label + 14, f.y - (motion.reduced ? 0 : 12 * Math.min(1, f.t / 0.6)));
  ctx.translate(x, y - (h / 2) * label); ctx.scale(sc * label, sc * label); ctx.globalAlpha = a;
  ctx.fillStyle = 'rgba(35,26,20,0.25)'; ctx.beginPath(); ctx.roundRect(-w / 2 + 3, -h / 2 + 4, w, h, 8); ctx.fill();
  ctx.fillStyle = top ? '#fbf1d2' : '#f6edd6'; ctx.strokeStyle = INKC; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, 8); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = top ? '#c8922a' : 'rgba(35,26,20,0.45)'; ctx.lineWidth = top ? 2 : 1; ctx.beginPath(); ctx.roundRect(-w / 2 + 4.5, -h / 2 + 4.5, w - 9, h - 9, 5); ctx.stroke();
  if (top) {
    // a sprig of gold leaves at each end of the title
    for (const sx of [-1, 1]) {
      ctx.save(); ctx.translate(sx * (w / 2 - 24), -10); ctx.scale(sx, 1);
      ctx.strokeStyle = '#8a5a12'; ctx.lineWidth = 1.4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-9, 8); ctx.quadraticCurveTo(0, 3, 9, -8); ctx.stroke();
      for (let i = 0; i < 4; i++) { const q = i / 3, lx = -7 + 14 * q, ly = 6.5 - 12 * q; for (const d of [-1, 1]) { ctx.save(); ctx.translate(lx, ly); ctx.rotate(-0.75 + d * 0.95); ctx.beginPath(); ctx.ellipse(4.2, 0, 4.4, 1.9, 0, 0, Math.PI * 2); ctx.fillStyle = '#e8b84a'; ctx.fill(); ctx.strokeStyle = '#8a5a12'; ctx.lineWidth = 0.8; ctx.stroke(); ctx.restore(); } }
      ctx.restore();
    }
  }
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = f.color; ctx.font = `italic 700 ${big}px Palatino, Georgia, serif`; if (top) ctx.letterSpacing = '2px';
  ctx.fillText(f.text, 0, f.sub ? (top ? -11 : -10) : 1); if (top) ctx.letterSpacing = '0px';
  if (f.sub) { ctx.fillStyle = top ? '#8a5a12' : '#2c6a2c'; ctx.font = `600 ${small}px Palatino, Georgia, serif`; ctx.fillText(f.sub, 0, top ? 19 : 17); }
  ctx.restore();
}

/** The marks a node has earned on this organ (src/evolution.ts), as small inked seals in a row from (x, y): a dot for
 *  its first kill, a chevron for a veteran, a C for a centurion, a crown for a boss felled, a heart for a kill at
 *  critical health, a star for a wave it led. For show only. */
const MARK_INK: Record<Marking, string> = { firstBlood: '#8a2a1a', veteran: '#3a5a8a', centurion: '#8a5a12', giantSlayer: '#6a1e4a', lastStand: '#b8321e', mvp: '#a8741a' };
function drawMarkings(ctx: CanvasRenderingContext2D, marks: Marking[], x: number, y: number) {
  marks.forEach((m, i) => {
    const cx = x + i * 15.5, c = MARK_INK[m];
    ctx.save(); ctx.translate(cx, y); ctx.scale(1.2, 1.2);
    ctx.beginPath(); ctx.arc(0, 0, 5.6, 0, Math.PI * 2); ctx.fillStyle = PAPERC; ctx.fill(); ctx.strokeStyle = c; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.strokeStyle = c; ctx.fillStyle = c; ctx.lineWidth = 1.5; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (m === 'firstBlood') { ctx.beginPath(); ctx.arc(0, 0, 2, 0, Math.PI * 2); ctx.fill(); }
    else if (m === 'veteran') { ctx.beginPath(); ctx.moveTo(-3, 1.8); ctx.lineTo(0, -2.2); ctx.lineTo(3, 1.8); ctx.stroke(); }
    else if (m === 'centurion') { ctx.beginPath(); ctx.arc(0.4, 0, 2.7, 0.9, Math.PI * 2 - 0.9); ctx.stroke(); }
    else if (m === 'giantSlayer') { ctx.beginPath(); ctx.moveTo(-3.2, 2.4); ctx.lineTo(-3.2, -1.8); ctx.lineTo(-1.4, 0.4); ctx.lineTo(0, -2.6); ctx.lineTo(1.4, 0.4); ctx.lineTo(3.2, -1.8); ctx.lineTo(3.2, 2.4); ctx.closePath(); ctx.fill(); }
    else if (m === 'lastStand') { ctx.beginPath(); ctx.moveTo(0, 3); ctx.bezierCurveTo(-4.6, -0.4, -2.4, -3.6, 0, -1.2); ctx.bezierCurveTo(2.4, -3.6, 4.6, -0.4, 0, 3); ctx.fill(); }
    else { ctx.beginPath(); for (let j = 0; j < 10; j++) { const a = -Math.PI / 2 + (j * Math.PI) / 5, q = j % 2 ? 1.5 : 3.4; ctx.lineTo(Math.cos(a) * q, Math.sin(a) * q); } ctx.closePath(); ctx.fill(); }
    ctx.restore();
  });
}

function boostTag(ctx: CanvasRenderingContext2D, x: number, y: number, boost: number) {
  const txt = `+${Math.round(boost * 100)}%`;
  ctx.save(); ctx.font = '800 17px Palatino, Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const w = ctx.measureText(txt).width + 14;
  ctx.translate(x, y); ctx.scale(label, label);
  inkTag(ctx, -w / 2, -12, w, 24, WASH.gold, 7);
  ctx.fillStyle = '#6a4a10'; ctx.fillText(txt, 0, 1); ctx.restore();
}
function levelArrow(ctx: CanvasRenderingContext2D, x: number, y: number, t: number) {
  const b = Math.sin(t * 3) * 2;
  ctx.save(); ctx.translate(x, y + b); ctx.scale(1.5 * Math.sqrt(label), 1.5 * Math.sqrt(label));
  ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.fillStyle = '#fff6dc'; ctx.fill(); ctx.strokeStyle = '#2a1e18'; ctx.lineWidth = 1.8; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -6.5); ctx.lineTo(5.5, 0); ctx.lineTo(2.2, 0); ctx.lineTo(2.2, 6); ctx.lineTo(-2.2, 6); ctx.lineTo(-2.2, 0); ctx.lineTo(-5.5, 0); ctx.closePath();
  ctx.fillStyle = '#d8a030'; ctx.fill(); ctx.strokeStyle = '#2a1e18'; ctx.lineWidth = 1.2; ctx.stroke();
  ctx.restore();
}
