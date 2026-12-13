// Play data, kept in this browser only: how each organ goes (plays, wins, the wave each loss came in, health left),
// research cards chosen, and how smoothly the game draws. Nothing here is ever sent anywhere: the page has no
// address to send it to. The player can read it (Settings → Play data), copy it as text to share by hand, turn the
// recording off, or clear it.
import { LEVELS } from './config';
import type { State } from './sim';
import type { KV } from './career';
import { esc } from './text';

export const TELEMETRY_KEY = 'dth-telemetry-v1';
/** A frame slower than this (ms) counts as a slow one (under 20 frames a second). */
export const SLOW_FRAME = 50;

export interface OrganData {
  plays: number; wins: number; losses: number;
  /** Losses by the wave they came in. */
  lostAt: Record<string, number>;
  /** Organ health left, summed over wins (an average is this over wins). */
  hpLeft: number;
  /** Game seconds played on the organ, over every play. */
  time: number;
}
export interface Telemetry {
  version: 1;
  /** When recording began (an ISO date). */
  since: string;
  /** Times the game was opened. */
  visits: number;
  organs: Record<string, OrganData>;
  /** Research cards chosen, by id. */
  cards: Record<string, number>;
  /** Frames drawn, the slow ones among them, and their time in all (ms). */
  frames: { n: number; slow: number; ms: number };
}

export const freshTelemetry = (date = new Date().toISOString()): Telemetry =>
  ({ version: 1, since: date.slice(0, 10), visits: 0, organs: {}, cards: {}, frames: { n: 0, slow: 0, ms: 0 } });

const count = (x: unknown) => (Number.isFinite(x) && (x as number) >= 0 ? (x as number) : 0);
const counts = (o: unknown): Record<string, number> => {
  const out: Record<string, number> = {};
  if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) if (count(v) > 0) out[k] = count(v);
  return out;
};

/** Read stored play data, keeping only what makes sense (anything else starts fresh). */
export function loadTelemetry(kv: KV): Telemetry {
  let raw: unknown;
  try { raw = JSON.parse(kv.get(TELEMETRY_KEY) ?? 'null'); } catch { raw = null; }
  const t = freshTelemetry();
  if (!raw || typeof raw !== 'object' || (raw as Telemetry).version !== 1) return t;
  const o = raw as Partial<Telemetry>;
  if (typeof o.since === 'string' && /^\d{4}-\d\d-\d\d$/.test(o.since)) t.since = o.since;
  t.visits = count(o.visits);
  if (o.organs && typeof o.organs === 'object') for (const [id, d] of Object.entries(o.organs)) {
    if (!LEVELS.some((L) => L.id === id) || !d || typeof d !== 'object') continue;
    t.organs[id] = { plays: count(d.plays), wins: count(d.wins), losses: count(d.losses), lostAt: counts(d.lostAt), hpLeft: count(d.hpLeft), time: count(d.time) };
  }
  t.cards = counts(o.cards);
  if (o.frames && typeof o.frames === 'object') t.frames = { n: count(o.frames.n), slow: count(o.frames.slow), ms: count(o.frames.ms) };
  return t;
}
export function saveTelemetry(kv: KV, t: Telemetry) { try { kv.set(TELEMETRY_KEY, JSON.stringify(t)); } catch { /* no storage: this visit only */ } }

/** An organ (or endless stage) has just ended: won or lost, in which wave, with how much health left, after how long. */
export function recordOrganEnd(t: Telemetry, s: State) {
  if (s.phase !== 'victory' && s.phase !== 'defeat') return;
  const id = LEVELS[s.level].id, d = (t.organs[id] ??= { plays: 0, wins: 0, losses: 0, lostAt: {}, hpLeft: 0, time: 0 });
  d.plays++; d.time += Math.max(0, s.time);
  if (s.phase === 'victory') { d.wins++; d.hpLeft += Math.max(0, s.heartHp); }
  else { d.losses++; d.lostAt[s.wave] = (d.lostAt[s.wave] ?? 0) + 1; }
}
export function recordCard(t: Telemetry, id: string) { t.cards[id] = (t.cards[id] ?? 0) + 1; }
/** A frame drawn, taking this long (ms). Stalls over a second (a tab in the background) are not frames anyone saw. */
export function recordFrame(t: Telemetry, ms: number) {
  if (!(ms > 0) || ms > 1000) return;
  t.frames.n++; t.frames.ms += ms; if (ms > SLOW_FRAME) t.frames.slow++;
}

const pct = (a: number, b: number) => (b ? `${Math.round((100 * a) / b)}%` : '–');
const lossWaves = (d: OrganData) => Object.entries(d.lostAt).sort((a, b) => Number(a[0]) - Number(b[0])).map(([w, n]) => `wave ${w}: ${n}`).join(', ') || '–';
const fps = (t: Telemetry) => (t.frames.n ? Math.round(1000 / (t.frames.ms / t.frames.n)) : 0);

/** The play data as plain text, to copy and share by hand. */
export function telemetryText(t: Telemetry): string {
  const lines = [`Defend the Heart: play data since ${t.since} (${t.visits} visit${t.visits === 1 ? '' : 's'})`];
  for (const L of LEVELS) {
    const d = t.organs[L.id];
    if (!d) continue;
    lines.push(`${L.organ}: ${d.plays} played, ${d.wins} won (${pct(d.wins, d.plays)}), health left on a win ${d.wins ? Math.round(d.hpLeft / d.wins) : '–'}/${L.hp}, losses ${lossWaves(d)}, ${Math.round(d.time / 60)} min`);
  }
  const cards = Object.entries(t.cards).sort((a, b) => b[1] - a[1]);
  if (cards.length) lines.push(`Research chosen: ${cards.map(([k, n]) => `${k} ×${n}`).join(', ')}`);
  lines.push(`Frames: ${t.frames.n}, about ${fps(t)} a second, ${pct(t.frames.slow, t.frames.n)} slow (over ${SLOW_FRAME} ms)`);
  return lines.join('\n');
}

/** The Play data page of the menu. `on`: recording is on. */
export function telemetryHtml(t: Telemetry, on: boolean, cardName: (id: string) => string): string {
  const rows = LEVELS.filter((L) => t.organs[L.id]).map((L) => {
    const d = t.organs[L.id];
    return `<tr><td>${esc(L.organ)}</td><td>${d.plays}</td><td>${pct(d.wins, d.plays)}</td><td>${d.wins ? Math.round(d.hpLeft / d.wins) : '–'}/${L.hp}</td><td>${esc(lossWaves(d))}</td></tr>`;
  }).join('');
  const cards = Object.entries(t.cards).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${esc(cardName(k))} ×${n}`).join(', ');
  return `<h2>Play data</h2>
    <p class="sub">Kept in this browser only and never sent anywhere. ${on ? 'Recording' : 'Recording is off; this is what was kept'} since ${esc(t.since)}, over ${t.visits} visit${t.visits === 1 ? '' : 's'}.</p>
    ${rows ? `<table class="bestTable"><thead><tr><th>Organ</th><th>Played</th><th>Won</th><th>Health left</th><th>Lost in</th></tr></thead><tbody>${rows}</tbody></table>` : '<p>No organ finished yet.</p>'}
    ${cards ? `<h3>Research chosen</h3><p>${cards}</p>` : ''}
    <h3>Drawing</h3><p>${t.frames.n ? `About ${fps(t)} frames a second; ${pct(t.frames.slow, t.frames.n)} of frames slow (over ${SLOW_FRAME} ms). If many are, try Graphics: Medium or Low.` : 'No frames recorded yet.'}</p>
    <textarea id="telemetryText" class="code" readonly rows="5" aria-label="Your play data as text">${esc(telemetryText(t))}</textarea>
    <div class="menuButtons"><button data-menu="copyTelemetry" class="primary">Copy as text</button><button data-menu="clearTelemetry">Clear</button><button data-menu="settings">Back</button></div>`;
}
