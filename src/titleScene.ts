// The title screen's living plate: the game's own inked heart, drawn large on the page of an old anatomy book,
// beating; arteries out from it to the page's edges with red cells carried along them; now and then a pathogen drifting
// in along an artery and a white cell going out to meet it; an ECG traced across the foot of the page in time with the
// beat; faint labels and diagrams around the heart. The heart leans a little towards the pointer and beats faster while
// a dangerous choice is under it. Drawn only: it reads nothing of the game. With reduced motion it is drawn once, still.
import { LEVELS, type PathogenType } from './config';
import { organArt, motion, display, tooSoon, QUALITY } from './draw';
import { paper, seeded } from './ink';
import { icon, unitIcon } from './icons';

/** How tall the title's choices are in an upright window, from the game's name to the foot (CSS pixels), and where they
 *  begin there: a little below the middle, or higher if they would not fit (the style sheet's .titleScreen has the same). */
export const TITLE_ROOM = 545;
export const titleTop = (H: number) => Math.max(H * 0.2, Math.min(H * 0.52, H - TITLE_ROOM));
/** A phone held sideways: the choices take more of the width, so the heart moves left. */
const short = (H: number) => H <= 540;
/** Where the choices begin in a wide window, beside the heart (the style sheet's .titleScreen has the same). */
export const titleChoices = (W: number, H: number) => W - (short(H) ? 10 + W * 0.56 : W * 0.03 + Math.min(W * 0.46, 560));
/** Where the heart sits and how big, from the screen's size (CSS pixels). */
export function titleLayout(W: number, H: number): { cx: number; cy: number; size: number } {
  // wide screens: the heart on the left, the choices on the right; tall ones: the heart in the room above the choices
  if (W / H <= 1.15) { const top = titleTop(H); return { cx: W * 0.5, cy: top * 0.47, size: Math.min(W * 0.62, top * 0.6) }; }
  return { cx: W * (short(H) ? 0.22 : 0.32), cy: H * 0.5, size: Math.min(H * 0.62, W * (short(H) ? 0.32 : 0.4)) };
}

/** The heart's beat: two bumps a cycle (the lub, the dub), 0 at rest and 1 at the strongest contraction. */
export function beatCurve(p: number): number {
  const bump = (c: number, w: number) => Math.exp(-((p - c) * (p - c)) / (2 * w * w));
  return Math.min(1, bump(0.06, 0.035) + 0.62 * bump(0.24, 0.04));
}

/** The ECG's height at `p` of a beat (−1 to 1): P wave, the QRS spike, the T wave. */
export function ecgAt(p: number): number {
  const g = (c: number, w: number, a: number) => a * Math.exp(-((p - c) * (p - c)) / (2 * w * w));
  return g(0.9, 0.025, 0.12) - g(0.995, 0.006, 0.18) + g(0.01, 0.007, 1) - g(0.03, 0.008, 0.3) + g(0.26, 0.05, 0.26) + (p < 0.02 ? g(p + 1, 0.025, 0.12) : 0);
}

/** How many samples of the trace are due after another `dt` seconds: one every sixtieth of a second, however many
 *  pictures the screen shows meanwhile (`over`: the part of one carried from picture to picture). */
export function samplesDue(over: { owed: number }, dt: number): number {
  over.owed += dt * 60;
  const n = Math.max(0, Math.round(over.owed));
  over.owed -= n;
  return n;
}

interface Artery { pts: { x: number; y: number }[]; len: number; w: number }
interface Raider { a: number; s: number; kind: PathogenType; img: HTMLImageElement; out?: number; pop?: number }

let canvas: HTMLCanvasElement | null = null, ctx: CanvasRenderingContext2D | null = null;
let raf = 0, running = false, W = 0, H = 0, dpr = 1, laidFor = '';
let bg: HTMLCanvasElement | null = null, heartImg: { img: HTMLCanvasElement; px: number; half: number } | null = null;
let arteries: Artery[] = [], labels: PageLabel[] | null = null;
let raiders: Raider[] = [];
let nextRaider = 3;
let mood = 0, moodTarget = 0, phase = 0, last = 0, t = 0;
const lean = { x: 0, y: 0, tx: 0, ty: 0 };
const imgs = new Map<string, HTMLImageElement>();
const ecgTrail: number[] = [], ecgOver = { owed: 0 };
let onBeat: ((strong: boolean) => void) | null = null;

const image = (src: string) => { let im = imgs.get(src); if (!im) { im = new Image(); im.src = src; imgs.set(src, im); } return im; };
const srcOf = (html: string) => /src="([^"]+)"/.exec(html)?.[1] ?? '';

/** Points along a quadratic curve, so things can be carried along it. */
function curve(a: { x: number; y: number }, c: { x: number; y: number }, b: { x: number; y: number }, n = 40) {
  const pts = Array.from({ length: n + 1 }, (_, i) => { const u = i / n, v = 1 - u; return { x: v * v * a.x + 2 * v * u * c.x + u * u * b.x, y: v * v * a.y + 2 * v * u * c.y + u * u * b.y }; });
  let len = 0; for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
  return { pts, len };
}
function along(a: Artery, s: number) {
  const k = Math.max(0, Math.min(0.9999, s)) * (a.pts.length - 1), i = Math.floor(k), f = k - i, p = a.pts[i], q = a.pts[i + 1];
  return { x: p.x + (q.x - p.x) * f, y: p.y + (q.y - p.y) * f, ang: Math.atan2(q.y - p.y, q.x - p.x) };
}

/** The arteries, from the heart's top and sides out past the page's edges. None lies behind the game's name: in a wide
 *  window the one towards the choices sinks at once and runs on behind the buttons; in an upright one, where the name
 *  stands below the heart, the lower ones leave by the sides. */
export function titleArteries(W: number, H: number): Artery[] {
  const { cx, cy, size } = titleLayout(W, H), wide = W / H > 1.15, R = seeded(5);
  // (upright: how low one ends that has passed the name's end by the height the name begins at)
  const past = (k: number) => (cy + (titleTop(H) - cy) * k) / H;
  const ends = [[-0.15, -0.2], [-0.2, 0.55], ...(wide ? [[0.08, 1.15], [0.62, 1.2], [1.2, 0.86], [1.18, 0.47]] : [[-0.15, past(2.6)], [1.2, 0.5], [1.25, past(2.9)], [1.18, 0.12]]), [0.55, -0.2]];
  return ends.map(([ex, ey], i) => {
    const a = { x: cx + (ex - 0.5) * size * 0.25, y: cy - size * 0.18 + ((i === 5 ? 0.12 : ey) - 0.5) * size * 0.2 };
    const b = { x: ex * W, y: ey * H }, c = { x: (a.x + b.x) / 2 + (R() - 0.5) * W * 0.25, y: (a.y + b.y) / 2 + (R() - 0.5) * H * 0.25 };
    if (i === 5 && wide) { c.x = titleChoices(W, H); c.y = H * 0.53; }
    return { ...curve(a, c, b), w: Math.max(9, size * (0.05 - i * 0.002)) };
  });
}

/** The trace across the foot of the page: its height at rest and the tallest it beats. */
// (in a low window it runs lower and beats less, so that the caption stands on clean paper between it and the heart's shadow)
export const titleTrace = (W: number, H: number) => { const { cy, size } = titleLayout(W, H); return short(H) ? { y: H - 26, amp: 10 } : { y: Math.min(H - 34, cy + size * 0.78), amp: Math.max(14, size * 0.07) }; };
/** The heart's shadow on the page. */
export const titleShadow = (W: number, H: number) => { const { cx, cy, size } = titleLayout(W, H); return { x: cx + size * 0.06, y: cy + size * 0.5, rx: size * 0.36, ry: size * 0.07 }; };
const labelEm = (size: number) => Math.max(11, size * 0.034);
interface PageLabel { text: string; /** Its left edge and its baseline. */ x: number; y: number; w: number; /** The part of the heart it names, and where the line from there ends. */ line?: [number, number, number, number] }
/** The page's words: the heart's parts, each with a line to it, and the plate's caption. Each stands clear of the
 *  arteries, the heart's shadow and the others, above the trace and beside the choices, a little higher or lower than its own place if
 *  need be, and is left out where nothing is free. `width`: how wide a text is. */
export function titleLabels(W: number, H: number, width: (text: string) => number): PageLabel[] {
  const { cx, cy, size } = titleLayout(W, H), wide = W / H > 1.15, em = labelEm(size), room = wide ? titleChoices(W, H) - em * 1.5 : W - 28, arteries = titleArteries(W, H), trace = titleTrace(W, H), dark = titleShadow(W, H);
  const out: PageLabel[] = [], near = [0, -0.05, 0.05, -0.1, 0.1, -0.16, 0.16, -0.22, 0.22];
  const shaded = (x: number, y: number, w: number) => ((Math.max(x, Math.min(x + w, dark.x)) - dark.x) / dark.rx) ** 2 + ((Math.max(y - em * 0.75, Math.min(y, dark.y)) - dark.y) / dark.ry) ** 2 < 1.02;
  const free = (x: number, y: number, w: number) => x >= 28 && x + w <= room && y - em > 28 && y < trace.y - trace.amp && !shaded(x, y, w)
    && out.every((l) => x >= l.x + l.w + em * 1.5 || l.x >= x + w + em * 1.5 || Math.abs(y - l.y) >= em * 1.8)
    && arteries.every((a) => a.pts.every((p) => Math.hypot(Math.max(x - p.x, 0, p.x - x - w), Math.max(y - em * 0.8 - p.y, 0, p.y - y)) > a.w / 2 + 3));
  const parts: [string, number, number, number, number][] = [
    ['Aorta', 0.18, -0.37, 0.42, -0.62], ['Vena cava superior', -0.17, -0.4, -0.62, wide ? -0.58 : -0.3], ['Ventriculus sinister', 0.22, 0.14, 0.6, 0.3],
    ['Atrium dextrum', -0.25, -0.05, -0.66, wide ? 0.05 : -0.04], ['Apex cordis', 0.03, 0.34, wide ? 0.38 : 0.57, 0.55],
  ];
  // the plate's caption first, under the heart; then each label where there is room for it, clear of the caption too
  const caption = 'Fig. 1 · Cor humanum, a fronte', cw = width(caption), y = Math.min(cy + size * 0.66, trace.y - trace.amp - 4), at = cx - cw / 2;
  const shift = near.concat(0.3, -0.3, 0.4, -0.4).find((o) => free(at + o * size, y, cw));
  if (shift !== undefined) out.push({ text: caption, x: at + shift * size, y, w: cw });
  for (const [text, ax, ay, lx, ly] of parts) {
    const w = width(text), end = cx + lx * size, x = lx < 0 ? end - 4 - w : end + 4, off = near.find((o) => free(x, cy + (ly + o) * size + 4, w));
    if (off !== undefined) out.push({ text, x, y: cy + (ly + off) * size + 4, w, line: [cx + ax * size, cy + ay * size, end, cy + (ly + off) * size] });
  }
  return out;
}

/** Lay the page out for the screen's size: the paper, the arteries, the heart's picture at a size that stays sharp. */
function layout() {
  if (!canvas) return;
  // (as sharp as the Graphics setting allows: Medium and Low draw it at a lower resolution)
  dpr = Math.min(QUALITY[display.quality]?.dpr ?? 2, window.devicePixelRatio || 1); laidFor = display.quality;
  W = canvas.clientWidth; H = canvas.clientHeight;
  canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
  bg = document.createElement('canvas'); bg.width = canvas.width; bg.height = canvas.height;
  const b = bg.getContext('2d')!; b.scale(dpr, dpr); paper(b, W, H, 11);
  const { size } = titleLayout(W, H);
  // the heart's picture: its drawing is about 330 map units tall, so this many pixels a unit
  const px = Math.max(0.3, Math.round(((size / 330) * dpr) * 4) / 4);
  if (!heartImg || heartImg.px !== px) { const a = organArt(LEVELS[0], px); heartImg = { img: a.img, px, half: a.half }; }
  arteries = titleArteries(W, H); labels = null;
}

function drawArteries(beat: number) {
  const g = ctx!;
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
  for (const [i, a] of arteries.entries()) {
    const w = a.w * (1 + beat * 0.12);
    const path = () => { g.beginPath(); g.moveTo(a.pts[0].x, a.pts[0].y); for (const p of a.pts) g.lineTo(p.x, p.y); };
    path(); g.strokeStyle = 'rgba(35,26,20,0.55)'; g.lineWidth = w + 3.5; g.stroke();
    path(); g.strokeStyle = i % 3 === 1 ? '#c9d2e6' : '#efc7bd'; g.lineWidth = w; g.stroke();
    path(); g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = w * 0.22; g.stroke();
    // red cells carried out from the heart, faster on the beat
    const n = display.quality === 'low' ? 3 : 7;
    for (let k = 0; k < n; k++) {
      const s = ((t * 0.07 + k / n + i * 0.13) % 1);
      const p = along(a, s), off = Math.sin(k * 2.3 + i) * w * 0.22;
      g.fillStyle = i % 3 === 1 ? '#7d8fc0' : '#b8343a'; g.strokeStyle = 'rgba(35,26,20,0.6)'; g.lineWidth = 1;
      g.beginPath(); g.ellipse(p.x - Math.sin(p.ang) * off, p.y + Math.cos(p.ang) * off, w * 0.26, w * 0.17, p.ang, 0, Math.PI * 2); g.fill(); g.stroke();
    }
  }
  g.restore();
}

/** The page of the book round the heart: a ruled frame, faint labels with leader lines, the plate's caption. */
function drawPage(size: number) {
  const g = ctx!;
  g.save();
  g.strokeStyle = 'rgba(35,26,20,0.35)'; g.lineWidth = 1;
  g.strokeRect(14.5, 14.5, W - 29, H - 29); g.strokeRect(19.5, 19.5, W - 39, H - 39);
  g.font = `italic ${labelEm(size)}px Palatino, 'Palatino Linotype', Georgia, serif`; g.fillStyle = 'rgba(35,26,20,0.52)'; g.textAlign = 'left';
  for (const l of (labels ??= titleLabels(W, H, (x) => g.measureText(x).width))) {
    if (l.line) {
      const [ax, ay, lx, ly] = l.line, x = ax + lean.x * 0.5, y = ay + lean.y * 0.5;
      g.strokeStyle = 'rgba(35,26,20,0.35)'; g.lineWidth = 1; g.setLineDash([2, 3]); g.beginPath(); g.moveTo(x, y); g.lineTo(lx, ly); g.stroke(); g.setLineDash([]);
      g.beginPath(); g.arc(x, y, 1.8, 0, Math.PI * 2); g.fill();
    }
    // (the paper shows round the letters, so no line of the page runs through a word)
    g.strokeStyle = 'rgba(240,229,203,0.8)'; g.lineWidth = 4; g.lineJoin = 'round'; g.strokeText(l.text, l.x, l.y); g.fillText(l.text, l.x, l.y);
  }
  g.restore();
}

function drawHeart(cx: number, cy: number, size: number, beat: number) {
  const g = ctx!, h = heartImg!;
  // the heart's picture: its drawing's centre is a little above its middle
  const scale = (size / 330) / (h.px / dpr) * (1 + 0.05 * beat - 0.012);
  const side = h.img.width * scale / dpr;
  const x = cx + lean.x, y = cy + lean.y + size * 0.08;
  // its shadow on the page, tightening as it contracts
  g.save(); g.fillStyle = `rgba(70,40,30,${0.16 + beat * 0.05})`;
  const dark = titleShadow(W, H);
  g.beginPath(); g.ellipse(dark.x + lean.x, dark.y + lean.y, dark.rx - size * beat * 0.02, dark.ry, 0, 0, Math.PI * 2); g.fill(); g.restore();
  g.drawImage(h.img, x - side / 2, y - side / 2 - size * 0.12, side, side);
  // a faint warm glow on the beat
  if (beat > 0.05) {
    g.save(); g.globalCompositeOperation = 'soft-light'; g.globalAlpha = beat * 0.35;
    const r = g.createRadialGradient(x, y - size * 0.1, 0, x, y - size * 0.1, size * 0.5);
    r.addColorStop(0, '#ff7060'); r.addColorStop(1, 'rgba(255,112,96,0)'); g.fillStyle = r;
    g.fillRect(x - size * 0.6, y - size * 0.7, size * 1.2, size * 1.2); g.restore();
  }
}

/** Now and then a pathogen drifts in along an artery and a white cell goes out to meet it. */
function drawRaiders(dt: number) {
  const g = ctx!;
  if (display.quality === 'low') return;
  nextRaider -= dt;
  if (nextRaider <= 0 && raiders.length < 3) {
    const kinds: PathogenType[] = ['saureus', 'virus', 'spneumo', 'ecoli'];
    const kind = kinds[Math.floor(Math.random() * kinds.length)];
    raiders.push({ a: Math.floor(Math.random() * arteries.length), s: 1, kind, img: image(srcOf(icon(kind, 64))) });
    nextRaider = 4 + Math.random() * 4;
  }
  const cell = image(unitIcon('white', 64));
  for (const r of raiders) {
    const a = arteries[r.a];
    if (r.pop !== undefined) { r.pop += dt; continue; }
    r.s -= dt * 0.05;
    if (r.out === undefined && r.s < 0.75) r.out = 0;
    if (r.out !== undefined) { r.out += dt * 0.16; if (r.out >= r.s - 0.02) r.pop = 0; }
    const p = along(a, r.s), z = a.w * 2.4;
    if (r.img.complete) g.drawImage(r.img, p.x - z / 2, p.y - z / 2, z, z);
    if (r.out !== undefined) { const q = along(a, r.out), c = a.w * 2.6; if (cell.complete) g.drawImage(cell, q.x - c / 2, q.y - c / 2, c, c); }
  }
  // the meeting: a burst of ink rings where they met
  for (const r of raiders) if (r.pop !== undefined) {
    const p = along(arteries[r.a], r.s), k = r.pop / 0.6;
    g.save(); g.strokeStyle = `rgba(47,127,160,${1 - k})`; g.lineWidth = 2.5;
    for (const m of [1, 1.6]) { g.beginPath(); g.arc(p.x, p.y, arteries[r.a].w * (1 + k * 2.5) * m, 0, Math.PI * 2); g.stroke(); }
    g.restore();
  }
  raiders = raiders.filter((r) => r.pop === undefined || r.pop < 0.6);
}

/** The ECG across the foot of the page, the newest of it at the right, in time with the beat. */
function drawEcg() {
  const g = ctx!, { y: y0, amp } = titleTrace(W, H);
  const x0 = W * 0.06, x1 = W * 0.94, n = ecgTrail.length;
  if (n < 2) return;
  g.save(); g.lineJoin = 'round';
  for (let i = 1; i < n; i++) {
    const a = i / n;
    g.strokeStyle = `rgba(160,40,44,${0.08 + a * 0.6})`; g.lineWidth = 1.6;
    g.beginPath(); g.moveTo(x0 + (x1 - x0) * (i - 1) / n, y0 - ecgTrail[i - 1] * amp); g.lineTo(x0 + (x1 - x0) * i / n, y0 - ecgTrail[i] * amp); g.stroke();
  }
  g.fillStyle = '#b8343a'; g.beginPath(); g.arc(x1, y0 - ecgTrail[n - 1] * amp, 3, 0, Math.PI * 2); g.fill();
  g.restore();
}

function frame(now: number) {
  if (!running || !ctx || !canvas) return;
  // on Low graphics, about 30 frames a second
  if (last && !motion.reduced && (tooSoon(now - last) || (display.quality === 'low' && now - last < 30))) { raf = requestAnimationFrame(frame); return; }
  const dt = Math.min(0.05, last ? (now - last) / 1000 : 0); last = now; t += dt;
  if (canvas.clientWidth !== W || canvas.clientHeight !== H || laidFor !== display.quality) layout();
  mood += (moodTarget - mood) * Math.min(1, dt * 2.5);
  const bpm = 64 + mood * 34, before = phase;
  phase = (phase + dt * bpm / 60) % 1;
  if (phase < before) onBeat?.(true);
  if (before < 0.22 && phase >= 0.22) onBeat?.(false);
  const beat = motion.reduced ? 0 : beatCurve(phase);
  // the ECG: about three seconds across, whatever the frame rate
  const sample = ecgAt(phase) * (1 - mood * 0.15) + (mood > 0.5 ? Math.sin(t * 31) * 0.03 * mood : 0);
  for (let k = samplesDue(ecgOver, dt); k > 0; k--) ecgTrail.push(sample);
  while (ecgTrail.length > 180) ecgTrail.shift();
  lean.x += (lean.tx - lean.x) * Math.min(1, dt * 3); lean.y += (lean.ty - lean.y) * Math.min(1, dt * 3);
  const { cx, cy, size } = titleLayout(W, H);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.drawImage(bg!, 0, 0, W, H);
  drawArteries(beat);
  drawPage(size);
  drawRaiders(dt);
  drawHeart(cx, cy, size, beat);
  drawEcg();
  if (!motion.reduced) raf = requestAnimationFrame(frame);
}

function onPointer(e: PointerEvent) {
  if (!canvas) return;
  const { cx, cy, size } = titleLayout(W, H);
  lean.tx = Math.max(-1, Math.min(1, (e.clientX - cx) / W)) * size * 0.03;
  lean.ty = Math.max(-1, Math.min(1, (e.clientY - cy) / H)) * size * 0.03;
}

/** Start the plate on `c` (a full-screen canvas). `beat`: called on each lub (true) and dub (false), for the sound. */
export function startTitle(c: HTMLCanvasElement, beat?: (strong: boolean) => void) {
  canvas = c; ctx = c.getContext('2d'); onBeat = beat ?? null;
  if (running) return;
  running = true; last = 0; layout();
  window.addEventListener('pointermove', onPointer);
  window.addEventListener('resize', redrawTitle); // (still, with reduced motion: drawn again at the new size)
  raf = requestAnimationFrame(frame);
}
export function stopTitle() {
  running = false; cancelAnimationFrame(raf); window.removeEventListener('pointermove', onPointer); window.removeEventListener('resize', redrawTitle);
  raiders = []; ecgTrail.length = 0;
}
/** 0: calm; 1: a dangerous choice is under the pointer (the heart races). */
export function setTitleMood(m: number) { moodTarget = m; }
/** The heart's painted picture has come: the plate is laid out again with it. */
export function repaintTitle() { heartImg = null; if (running) { layout(); redrawTitle(); } }
/** Draw the plate again (after a resize while still, with reduced motion). */
export function redrawTitle() { if (running && motion.reduced) { cancelAnimationFrame(raf); raf = requestAnimationFrame(frame); } }
