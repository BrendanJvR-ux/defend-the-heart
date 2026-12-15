// The patient's ECG in the top bar: a trace in ink that runs with the organ's beat (it keeps game time, so pausing
// stills it and speed quickens it), irregular as the organ weakens, red when critical, and flat once it has failed.
// Drawn only: nothing here changes the game.

import { type State, heartRate } from './sim';
import { conditionOf, ecgAt } from './vitals';

/** How many beats the strip shows. */
const SPAN = 2.6;

/** Draw the strip into `cv` for the game as it stands. `fail`: how far the organ's failure has gone (0 to 1). */
export function drawEcg(cv: HTMLCanvasElement, s: State, maxHp: number, fail: number) {
  const ctx = cv.getContext('2d');
  if (!ctx) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1), w = cv.clientWidth || 120, h = cv.clientHeight || 28;
  if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  const cond = conditionOf(s.heartHp / Math.max(1, maxHp)), dead = s.phase === 'defeat' && fail >= 1;
  // the graph paper: faint squares, as on a printed strip
  ctx.strokeStyle = 'rgba(150,60,50,0.16)'; ctx.lineWidth = 0.6;
  for (let x = 0.5; x < w; x += 6) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
  for (let y = 0.5; y < h; y += 6) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
  const now = s.fx.beats + s.fx.beat, mid = h * 0.62, amp = h * 0.5;
  ctx.beginPath();
  for (let x = 0; x <= w; x += 1) {
    const back = ((w - x) / w) * SPAN, at = now - back, n = Math.floor(at), ph = at - n;
    // failing, the newest part of the strip fades to flat; once failed, all of it is flat
    const fade = dead ? 0 : fail > 0 ? Math.max(0, 1 - fail * 1.4 * (1 - back / SPAN) - fail * 0.3) : 1;
    const y = mid - ecgAt(ph, n, cond.irregular, dead) * amp * fade;
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.strokeStyle = cond.critical || s.phase === 'defeat' ? '#a3202a' : '#2a1d16'; ctx.lineWidth = 1.5; ctx.lineJoin = 'round'; ctx.stroke();
}

/** Beats a minute to show beside the strip (none once the organ has failed). */
export const ecgRate = (s: State) => (s.phase === 'defeat' ? 0 : Math.round(heartRate(s)));
