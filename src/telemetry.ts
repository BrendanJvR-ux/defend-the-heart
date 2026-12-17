// Play data, kept in this browser only: how each organ goes (plays, wins, the wave each loss came in, health left),
// research cards chosen, how smoothly the game draws, and the brief's player-experience events (the tutorial, waves
// cleared and lost, restarts, games started by mode, upgrades and reward cards chosen, shares, boss attempts and wins,
// how long to the first kill and the first combination, time played and the days it was played on). Nothing here is ever sent anywhere: the page has no
// address to send it to. The player can read it (Settings → Play data), copy it as text to share by hand, turn the
// recording off, or clear it.
import { readFeedback, feedbackLine, type Feedback } from './firstHour';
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
  /** Events counted by group and key (added after the first version: older data starts them empty). */
  events: Record<EventGroup, Record<string, number>>;
  /** Game seconds from an organ's start to its first kill, and to its first immune combination: summed, and how many. */
  firsts: Record<First, { n: number; sum: number }>;
  /** Seconds the page was open and in view. */
  seconds: number;
  /** The days it was played on (ISO dates, the last 120). */
  days: string[];
  /** What the player said in the feedback card (the last 10; src/firstHour.ts). */
  feedback?: Feedback[];
  /** Times help was taken after a loss, by organ id. */
  assists?: Record<string, number>;
}
/** What is counted: the tutorial (started, done, skipped), waves (cleared, lost), restarts (organ, wave), games
 *  started (by mode), shop upgrades and run reward cards chosen (by id), shares (by kind), boss attempts and wins (by boss). */
export type EventGroup = 'tutorial' | 'waves' | 'restarts' | 'games' | 'upgrades' | 'runCards' | 'shares' | 'bossTries' | 'bossWins';
export const EVENT_GROUPS: EventGroup[] = ['tutorial', 'waves', 'restarts', 'games', 'upgrades', 'runCards', 'shares', 'bossTries', 'bossWins'];
export type First = 'kill' | 'combo';
const MAX_DAYS = 120;
const freshEvents = () => Object.fromEntries(EVENT_GROUPS.map((g) => [g, {}])) as Record<EventGroup, Record<string, number>>;

export const freshTelemetry = (date = new Date().toISOString()): Telemetry =>
  ({ version: 1, since: date.slice(0, 10), visits: 0, organs: {}, cards: {}, frames: { n: 0, slow: 0, ms: 0 }, events: freshEvents(), firsts: { kill: { n: 0, sum: 0 }, combo: { n: 0, sum: 0 } }, seconds: 0, days: [] });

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
  if (o.events && typeof o.events === 'object') for (const g of EVENT_GROUPS) t.events[g] = counts((o.events as Record<string, unknown>)[g]);
  if (o.firsts && typeof o.firsts === 'object') for (const f of ['kill', 'combo'] as First[]) { const x = (o.firsts as Record<string, { n?: unknown; sum?: unknown }>)[f]; if (x && typeof x === 'object') t.firsts[f] = { n: count(x.n), sum: count(x.sum) }; }
  t.seconds = count(o.seconds);
  const fb = readFeedback(o.feedback); if (fb.length) t.feedback = fb;
  const as = counts(o.assists); if (Object.keys(as).length) t.assists = as;
  if (Array.isArray(o.days)) t.days = [...new Set(o.days.filter((d): d is string => typeof d === 'string' && /^\d{4}-\d\d-\d\d$/.test(d)))].sort().slice(-MAX_DAYS);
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
/** One more of an event (a group's key: see EventGroup). */
export function countEvent(t: Telemetry, g: EventGroup, key: string, n = 1) { const m = t.events[g]; m[key] = (m[key] ?? 0) + n; }
/** A game's first kill, or first combination, came this many game seconds in. */
export function recordFirst(t: Telemetry, f: First, seconds: number) { if (!(seconds >= 0)) return; t.firsts[f].n++; t.firsts[f].sum += seconds; }
/** Played today (an ISO date): kept once a day, the last 120 days. */
export function recordDay(t: Telemetry, date: string) { if (!t.days.includes(date)) t.days = [...t.days, date].sort().slice(-MAX_DAYS); }
/** Seconds the page was in view. */
export function recordSeconds(t: Telemetry, seconds: number) { if (seconds > 0 && seconds < 5) t.seconds += seconds; }
/** Days played, and how many of them came within a week of the one before (a player coming back). */
export function retention(t: Telemetry): { days: number; returns: number } {
  let returns = 0;
  for (let i = 1; i < t.days.length; i++) if ((Date.parse(t.days[i]) - Date.parse(t.days[i - 1])) / 864e5 <= 7) returns++;
  return { days: t.days.length, returns };
}
/** A frame drawn, taking this long (ms). Stalls over a second (a tab in the background) are not frames anyone saw. */
export function recordFrame(t: Telemetry, ms: number) {
  if (!(ms > 0) || ms > 1000) return;
  t.frames.n++; t.frames.ms += ms; if (ms > SLOW_FRAME) t.frames.slow++;
}

const pct = (a: number, b: number) => (b ? `${Math.round((100 * a) / b)}%` : '–');
const lossWaves = (d: OrganData) => Object.entries(d.lostAt).sort((a, b) => Number(a[0]) - Number(b[0])).map(([w, n]) => `wave ${w}: ${n}`).join(', ') || '–';
const avg = (x: { n: number; sum: number }) => (x.n ? `${Math.round(x.sum / x.n)} s` : '–');
const listOf = (m: Record<string, number>, name: (k: string) => string = (k) => k) => Object.entries(m).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${name(k)} ×${n}`).join(', ') || '–';
/** The player-experience events, a line each (for the text and the page). */
export function eventLines(t: Telemetry, cardName: (id: string) => string = (k) => k): [string, string][] {
  const e = t.events, ev = (g: EventGroup, k: string) => e[g][k] ?? 0, ret = retention(t);
  return [
    ['Tutorial', `started ${ev('tutorial', 'started')}, finished ${ev('tutorial', 'done')}, skipped ${ev('tutorial', 'skipped')}`],
    ['Waves', `cleared ${ev('waves', 'cleared')}, lost ${ev('waves', 'lost')}`],
    ['Time to the first kill', avg(t.firsts.kill)],
    ['Time to the first combination', avg(t.firsts.combo)],
    ['Restarts', `organ ${ev('restarts', 'organ')}, wave ${ev('restarts', 'wave')}`],
    ['Organs started, by mode', listOf(e.games)],
    ['Upgrades bought', listOf(e.upgrades)],
    ['Run cards chosen', listOf(e.runCards, cardName)],
    ['Shares', listOf(e.shares)],
    ['Boss attempts', listOf(e.bossTries)],
    ['Bosses defeated', listOf(e.bossWins)],
    ['Time played', `${Math.round(t.seconds / 60)} min, about ${t.visits ? Math.round(t.seconds / 60 / t.visits) : 0} min a visit`],
    ['Days played', `${ret.days}; came back within a week ${ret.returns} time${ret.returns === 1 ? '' : 's'}`],
  ];
}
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
  for (const [k, v] of eventLines(t)) lines.push(`${k}: ${v}`);
  if (t.assists) lines.push(`Help taken after a loss: ${Object.entries(t.assists).map(([k, n]) => `${k} ×${n}`).join(', ')}`);
  for (const f of t.feedback ?? []) lines.push(`Feedback: ${feedbackLine(f)}`);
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
    <h3>How play goes</h3><table class="bestTable"><tbody>${eventLines(t, cardName).map(([k, v]) => `<tr><td>${esc(k)}</td><td>${esc(v)}</td></tr>`).join('')}</tbody></table>
    ${t.feedback?.length ? `<h3>Your feedback</h3><ul>${t.feedback.map((f) => `<li>${esc(feedbackLine(f))}</li>`).join('')}</ul>` : ''}
    <h3>Drawing</h3><p>${t.frames.n ? `About ${fps(t)} frames a second; ${pct(t.frames.slow, t.frames.n)} of frames slow (over ${SLOW_FRAME} ms). If many are, try Graphics: Medium or Low.` : 'No frames recorded yet.'}</p>
    <textarea id="telemetryText" class="code" readonly rows="5" aria-label="Your play data as text">${esc(telemetryText(t))}</textarea>
    <div class="menuButtons"><button data-menu="copyTelemetry" class="primary">Copy as text</button><button data-menu="clearTelemetry">Clear</button><button data-menu="settings">Back</button></div>`;
}
