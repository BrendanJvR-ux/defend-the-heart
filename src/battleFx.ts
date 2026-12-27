// The battlefield's bigger moments, drawn in the game's pen-and-ink and watercolour: a pathogen striking the organ
// (a watercolour bruise blooming where its vessel meets the organ, as large as the harm done, ink spattered inward and a crack), a boss arriving
// (a dark wash spreading at its vessel's mouth and a shadow rolling down the vessel ahead of it), a wave beginning
// (a tide of ink running in along every vessel from its mouth) and a wave cleared (a gold wash breathing out from the
// organ). Drawn only: everything here reads the game's state and never changes it, so replays stay identical. The
// clocks are the game's own (a breach's ripple, the wave's time, the game's time), so these pause and speed up with
// the game; only the wave-cleared bloom, which plays out between waves when the game's clock may stand still, keeps the
// screen's time. With reduced motion nothing travels or grows: each shows at its full size and fades where it is.

import { CONFIG } from './config';
import { W, H, HEART, LEVEL, VESSELS, VESSEL_IDS, pointAt, routesOf, type Vessel } from './level';
import { type State, pathogenPos, FX } from './sim';
import { seeded } from './ink';

/** How long each moment lasts (seconds of its own clock). */
export const BATTLE_FX = {
  /** the bruise starts this far into a breach's ripple (the ripple reaching the organ), and lasts this long */
  impactAt: FX.breachRipple * 0.8, impact: 1.8,
  /** a boss's arrival */
  arrival: 2.2,
  /** the tide running in at a wave's start */
  tide: 1.8,
  /** the gold bloom when a wave is cleared */
  clear: 1.9,
};

/** How far through its bruise a breach is (0 to 1), or -1 when it shows none (not yet, or over). Pure, so it is tested. */
export function impactPhase(ripple: number): number {
  const k = (ripple - BATTLE_FX.impactAt) / BATTLE_FX.impact;
  return k < 0 || k >= 1 ? -1 : k;
}
/** How far through its tide a wave's start is (0 to 1), or -1 once it has run in. */
export function tidePhase(waveTime: number): number {
  const k = waveTime / BATTLE_FX.tide;
  return k < 0 || k >= 1 ? -1 : k;
}
/** How far through a passing moment of `dur` seconds that began at `at` the clock `now` is (0 to 1), or -1. */
export function phaseOf(now: number, at: number, dur: number): number {
  const k = (now - at) / dur;
  return k < 0 || k >= 1 ? -1 : k;
}
const easeOut = (k: number) => 1 - Math.pow(1 - k, 3);
/** How large a bruise is drawn for the share of the organ's whole health lost through its vessel while it shows (the
 *  game notes it on the breach, for this alone): a virus's leak small, a bacterium's about as it always was, a
 *  boss's or a run of leaks larger, up to a limit. With nothing noted, as it always was. Pure. */
export function bruiseSize(share: number | undefined): number {
  return share === undefined ? 1 : Math.min(1.8, 0.55 + 1.55 * Math.sqrt(Math.max(0, Math.min(1, share))));
}

/** An uneven watercolour blot round (x, y): points at seeded distances joined by smooth curves. */
function blotPath(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, R: () => number, n = 12, squash = 1, rot = 0, wob = 0.42) {
  const pts = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2, rr = r * (1 - wob * 0.65 + R() * wob), ux = Math.cos(a) * rr, uy = Math.sin(a) * rr * squash;
    return [x + ux * Math.cos(rot) - uy * Math.sin(rot), y + ux * Math.sin(rot) + uy * Math.cos(rot)];
  });
  const mid = (i: number) => [(pts[i % n][0] + pts[(i + 1) % n][0]) / 2, (pts[i % n][1] + pts[(i + 1) % n][1]) / 2];
  ctx.beginPath(); const m0 = mid(0); ctx.moveTo(m0[0], m0[1]);
  for (let i = 1; i <= n; i++) { const c = pts[i % n], q = mid(i); ctx.quadraticCurveTo(c[0], c[1], q[0], q[1]); }
  ctx.closePath();
}
/** A watercolour wash: a soft fill and the darker rim pigment dries to, in `rgb`. */
function wash(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, rgb: string, a: number, R: () => number, squash = 1, rot = 0) {
  blotPath(ctx, x, y, r, R, 12, squash, rot);
  ctx.fillStyle = `rgba(${rgb},${0.32 * a})`; ctx.fill();
  ctx.strokeStyle = `rgba(${rgb},${0.55 * a})`; ctx.lineWidth = 2.2; ctx.stroke();
}

/** Where a vessel's blow lands on the organ: the point on the organ's rim (a little inside it) facing the vessel's end,
 *  and the way in, towards the organ's middle. */
export function mouthOf(v: Vessel) {
  const end = pointAt(v, v.length), m = LEVEL.map, c = m.center ?? HEART;
  const dx = end.x - c.x, dy = end.y - c.y, a = Math.atan2(dy, dx);
  // on the organ's outline (an ellipse rx by ry), drawn in a little, but never beyond the vessel's own end
  const rim = 0.82 / Math.hypot(Math.cos(a) / m.rx, Math.sin(a) / m.ry), d = Math.min(Math.hypot(dx, dy), rim);
  return { x: c.x + Math.cos(a) * d, y: c.y + Math.sin(a) * d, a: a + Math.PI };
}

/** A pathogen strikes the organ: where its vessel meets the organ, a red watercolour bruise blooms and soaks out, ink
 *  is spattered inward along the way it came, and a short crack is scored into the organ. Several leaks combined on a
 *  route bruise wider. `detail`: 1 for high quality, less to draw fewer drops. */
export function drawOrganImpacts(ctx: CanvasRenderingContext2D, s: State, still: boolean, detail = 1) {
  for (const b of s.fx.breaches) {
    const k = impactPhase(b.ripple), v = VESSELS[b.vessel];
    if (k < 0 || !v) continue;
    const { x, y, a } = mouthOf(v), R = seeded(b.vessel.length * 97 + b.n * 13 + Math.round(x + y));
    const grow = still ? 1 : easeOut(Math.min(1, k * 2.6)), fade = Math.pow(1 - k, 1.4), big = bruiseSize(b.w);
    // the bruise sits a little inside the organ, along the way the pathogen came in
    const cx = x + Math.cos(a) * 14, cy = y + Math.sin(a) * 14;
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    // the wash: three layers, the outer pale and wide, the inner dark, the pigment pooling at the rims
    wash(ctx, cx, cy, 92 * big * grow, '200,48,52', fade, R, 0.7, a);
    wash(ctx, cx, cy, 60 * big * grow, '170,30,38', fade * 1.3, R, 0.75, a);
    wash(ctx, cx + Math.cos(a) * 8, cy + Math.sin(a) * 8, 30 * big * grow, '110,20,25', fade * 1.6, R, 0.85, a);
    // the crack: three short scored ink lines running inward from the mouth
    const scratch = still ? 1 : Math.min(1, k * 5);
    ctx.strokeStyle = `rgba(35,26,20,${0.85 * fade})`;
    for (let i = 0; i < 3; i++) {
      let px = x, py = y, ang = a + (i - 1) * 0.55 + (R() - 0.5) * 0.3;
      ctx.lineWidth = 2.4 - i * 0.5; ctx.beginPath(); ctx.moveTo(px, py);
      const segs = 4, len = (16 + R() * 10) * big * scratch;
      for (let j = 0; j < segs; j++) { ang += (R() - 0.5) * 0.8; px += Math.cos(ang) * len / segs * 2; py += Math.sin(ang) * len / segs * 2; ctx.lineTo(px, py); }
      ctx.stroke();
    }
    // the spatter: drops flung inward in a fan, trailing streaks, landing and soaking away
    const drops = Math.round((10 + 4 * Math.min(3, b.n - 1)) * detail), fly = still ? 1 : easeOut(Math.min(1, k * 3.2));
    ctx.fillStyle = `rgba(35,26,20,${0.9 * fade})`; ctx.strokeStyle = `rgba(35,26,20,${0.7 * fade})`;
    for (let i = 0; i < drops; i++) {
      const ang = a + (R() - 0.5) * 2.1, far = (40 + R() * 70) * big * fly, near = far * (still ? 0.8 : 0.45 + 0.4 * fly), sz = 1.4 + R() * 2.6;
      if (!still && fly < 1) { ctx.lineWidth = sz * 0.8; ctx.beginPath(); ctx.moveTo(x + Math.cos(ang) * near, y + Math.sin(ang) * near); ctx.lineTo(x + Math.cos(ang) * far, y + Math.sin(ang) * far); ctx.stroke(); }
      ctx.beginPath(); ctx.arc(x + Math.cos(ang) * far, y + Math.sin(ang) * far, sz, 0, Math.PI * 2); ctx.fill();
    }
    // the first instant: a pale flash ring at the mouth, as the blow lands (not with reduced motion)
    if (!still && k < 0.2) {
      const f = k / 0.2;
      ctx.strokeStyle = `rgba(255,240,220,${0.85 * (1 - f)})`; ctx.lineWidth = 8 * (1 - f) + 1;
      ctx.beginPath(); ctx.arc(x, y, 18 + 40 * f, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
  }
}

/** When each boss was first seen on the map, by the game it is in (game time), so its arrival is drawn once. */
const seenBoss = new WeakMap<State, Map<number, number>>();
/** A boss arrives: at the mouth of its vessel a dark violet-red wash spreads and two ink rings ring out, and a shadow
 *  rolls down the vessel ahead of it towards the organ. */
export function drawBossArrivals(ctx: CanvasRenderingContext2D, s: State, still: boolean) {
  if (s.phase !== 'combat') return;
  let seen = seenBoss.get(s);
  if (!seen) { seen = new Map(); seenBoss.set(s, seen); }
  for (const p of s.pathogens) {
    if (!CONFIG.pathogens[p.type].boss || p.hp <= 0) continue;
    if (!seen.has(p.id)) seen.set(p.id, s.time);
    const k = phaseOf(s.time, seen.get(p.id)!, BATTLE_FX.arrival), v = VESSELS[p.vessel];
    if (k < 0 || !v) continue;
    // where it shows on the map: its own place, kept inside the map's edge (it comes in from beyond it)
    const q = pathogenPos(p), x = Math.max(70, Math.min(W - 70, q.x)), y = Math.max(70, Math.min(H - 70, q.y));
    const R = seeded(p.id * 53 + 11), fade = Math.pow(1 - k, 1.2), grow = still ? 1 : easeOut(Math.min(1, k * 1.8));
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    // the shadow running down the vessel: a dark band travelling from the boss to the organ
    if (!still) {
      const from = Math.max(0, p.s), span = v.length - from, head = from + span * easeOut(Math.min(1, k * 1.4)), tail = Math.max(from, head - 160);
      if (span > 40 && head > tail) {
        ctx.beginPath(); let first = true;
        for (let d = tail; d <= head + 0.1; d += 10) { const c = pointAt(v, Math.min(d, v.length)); if (first) { ctx.moveTo(c.x, c.y); first = false; } else ctx.lineTo(c.x, c.y); }
        ctx.strokeStyle = `rgba(60,20,50,${0.4 * fade})`; ctx.lineWidth = 34; ctx.stroke();
        ctx.strokeStyle = `rgba(35,26,20,${0.6 * fade})`; ctx.lineWidth = 3; ctx.setLineDash([14, 9]); ctx.stroke(); ctx.setLineDash([]);
      }
    }
    // the wash where it enters
    wash(ctx, x, y, 120 * grow, '90,24,60', fade, R);
    wash(ctx, x, y, 76 * grow, '120,30,48', fade, R);
    // two ink rings ringing out (with reduced motion: one, still, fading)
    for (const [d, w] of (still ? [[0, 3]] : [[0, 4.5], [0.18, 2.5]]) as [number, number][]) {
      const kk = still ? 0.6 : Math.max(0, Math.min(1, (k - d) / (1 - d)));
      if (kk <= 0) continue;
      ctx.strokeStyle = `rgba(35,26,20,${0.85 * (1 - kk)})`; ctx.lineWidth = w * (1 - kk) + 0.8;
      ctx.beginPath();
      for (let i = 0; i <= 40; i++) { const a = (i / 40) * Math.PI * 2, rr = (60 + 130 * kk) * (0.97 + 0.06 * Math.sin(a * 5 + p.id)); i ? ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr) : ctx.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
      ctx.closePath(); ctx.stroke();
    }
    ctx.restore();
  }
}

/** A wave begins: a tide of dark ink runs in along every vessel from its mouth towards the organ, and each mouth is
 *  ringed. With reduced motion, only the rings, fading. */
export function drawWaveTide(ctx: CanvasRenderingContext2D, s: State, still: boolean) {
  if (s.phase !== 'combat') return;
  const k = tidePhase(s.waveTime);
  if (k < 0) return;
  const fade = Math.pow(1 - k, 0.8);
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const done = new Set<string>();
  for (const id of VESSEL_IDS) {
    const route = routesOf(id)[0], v = VESSELS[route];
    if (!v || done.has(route)) continue;
    done.add(route);
    if (!still) {
      const head = v.length * easeOut(k), tail = Math.max(0, head - 220);
      ctx.beginPath(); let first = true;
      for (let d = tail; d <= head + 0.1; d += 10) { const c = pointAt(v, Math.min(d, v.length)); if (first) { ctx.moveTo(c.x, c.y); first = false; } else ctx.lineTo(c.x, c.y); }
      ctx.strokeStyle = `rgba(120,28,34,${0.42 * fade})`; ctx.lineWidth = 34; ctx.stroke();
      ctx.strokeStyle = `rgba(35,26,20,${0.75 * fade})`; ctx.lineWidth = 3; ctx.setLineDash([18, 10]); ctx.stroke(); ctx.setLineDash([]);
      // the tide's head: a blot of ink pushing in
      const h = pointAt(v, Math.min(head, v.length));
      ctx.fillStyle = `rgba(90,20,26,${0.6 * fade})`; ctx.beginPath(); ctx.arc(h.x, h.y, 13, 0, Math.PI * 2); ctx.fill();
    }
    // the vessel's mouth, ringed in ink (kept inside the map)
    const m = pointAt(v, 40), x = Math.max(30, Math.min(W - 30, m.x)), y = Math.max(30, Math.min(H - 30, m.y));
    const kk = still ? 0.5 : Math.min(1, k * 1.5);
    ctx.strokeStyle = `rgba(110,38,34,${0.8 * (1 - kk)})`; ctx.lineWidth = 3.5 * (1 - kk) + 1;
    ctx.beginPath(); ctx.arc(x, y, 18 + 46 * kk, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
}

/** When each game last cleared a wave (screen time), so the bloom plays once. */
const cleared = new WeakMap<State, { phase: string; wave: number; at: number }>();
/** A wave cleared: a warm gold wash breathes out from the organ and two soft gold rings spread, like the organ easing.
 *  `now`: the screen's clock (seconds). With reduced motion, one still ring fading. */
export function drawWaveCleared(ctx: CanvasRenderingContext2D, s: State, now: number, still: boolean) {
  const was = cleared.get(s);
  if (!was) { cleared.set(s, { phase: s.phase, wave: s.wave, at: -1e9 }); return; }
  if (was.phase === 'combat' && s.phase === 'prep' && s.wave > was.wave) was.at = now;
  was.phase = s.phase; was.wave = s.wave;
  if (s.phase !== 'prep') return;
  const k = phaseOf(now, was.at, BATTLE_FX.clear);
  if (k < 0) return;
  const c = LEVEL.map.center ?? HEART, base = Math.max(160, LEVEL.map.rx, LEVEL.map.ry), fade = Math.pow(1 - k, 1.5);
  const R = seeded(s.wave * 31 + 7);
  ctx.save();
  if (!still) {
    // a halo round the organ (its middle left clear), widening as it fades
    const out = base * (1.4 + 1.8 * easeOut(k)), g = ctx.createRadialGradient(c.x, c.y, base * 0.85, c.x, c.y, out);
    g.addColorStop(0, 'rgba(240,200,110,0)'); g.addColorStop(0.3, `rgba(240,196,96,${0.34 * fade})`); g.addColorStop(1, 'rgba(240,200,110,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(c.x, c.y, out, 0, Math.PI * 2); ctx.fill();
  }
  for (const [d, w] of (still ? [[0, 3]] : [[0, 4], [0.22, 2.4]]) as [number, number][]) {
    const kk = still ? 0.4 : Math.max(0, Math.min(1, (k - d) / (1 - d)));
    if (kk <= 0) continue;
    ctx.strokeStyle = `rgba(160,108,20,${0.9 * (1 - kk)})`; ctx.lineWidth = w * (1.4 - 0.6 * kk);
    blotPath(ctx, c.x, c.y, base * (1.12 + 1.5 * easeOut(kk)), R, 18, 1, 0, 0.1);
    ctx.stroke();
  }
  ctx.restore();
}
