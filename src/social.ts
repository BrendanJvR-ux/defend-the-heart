// Sharing, without a server: the Daily Outbreak (one short One Body, One Life run, the same for everyone on a date),
// results as text with an emoji grid, challenge links that carry a run's seed (or a custom challenge) in the address,
// and the custom challenges themselves. Pure: no page, no randomness of its own. Nothing here sends anything anywhere;
// the player shares the text or link themselves.
import { CONFIG, LEVELS, DIFFICULTIES, type Difficulty } from './config';
import { PATIENT_IDS, PATIENTS, withPatientPerks, type Perks, type PatientId } from './career';
import { DAILY_MODS, hash, modPerks, applyMod, type DailyMod } from './daily';
import { newRun, type RogueRun } from './rogue';
import { woundsFor, type State } from './sim';
import { destroyed } from './text';

// ── The Daily Outbreak ──
export interface Outbreak { date: string; seed: number; patient: PatientId; difficulty: Difficulty; steps: number }
/** The outbreak for a date: its seed (so its route and cards) and its patient, the same on every device. */
export function outbreakFor(date: string): Outbreak {
  return { date, seed: 1 + (hash(date, 7) % 1_000_000_000), patient: PATIENT_IDS[hash(date, 8) % PATIENT_IDS.length], difficulty: 'normal', steps: CONFIG.rogue.outbreakSteps };
}
/** The outbreak's run, at its start. */
export function newOutbreak(date: string): RogueRun {
  const o = outbreakFor(date);
  return { ...newRun(o.seed, o.patient, o.difficulty, date, o.steps), outbreak: date };
}
/** A finished outbreak, kept for the history and the streak. */
export interface OutbreakResult { date: string; cleared: number; of: number; body: number; won: boolean; grid: string }
export const outbreakResult = (r: RogueRun): OutbreakResult => ({ date: r.outbreak ?? r.started, cleared: cleared(r), of: r.steps, body: r.body, won: !!r.over?.won, grid: runGrid(r) });
/** Days in a row with an outbreak played, ending today or yesterday. */
export function outbreakStreak(results: OutbreakResult[], today: string): number {
  const days = new Set(results.map((x) => x.date));
  const d = new Date(`${today}T12:00:00`);
  if (!days.has(today)) d.setDate(d.getDate() - 1);
  let n = 0;
  while (days.has(d.toISOString().slice(0, 10))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

// ── Results as text ──
const cleared = (r: RogueRun) => r.log.filter((x) => x.left > 0).length;
/** One square an organ: green with most of its health left, yellow with some, red if lost, black if never reached. */
export function runGrid(r: RogueRun): string {
  const sq: string[] = r.log.map((x) => (x.left <= 0 ? '🟥' : x.left / x.of >= 0.7 ? '🟩' : '🟨'));
  while (sq.length < r.steps) sq.push('⬛');
  return sq.join('');
}
/** A run's result to paste anywhere: what it was, the grid, how far and with how much body left, and a link. */
export function runShareText(r: RogueRun, link: string): string {
  const head = r.outbreak ? `Defend the Heart · Daily Outbreak ${r.outbreak}` : 'Defend the Heart · One Body, One Life';
  const how = r.over?.won ? 'the body is saved' : `${cleared(r)} of ${r.steps} organs`;
  return `${head}\n${PATIENTS[r.patient].short} · ${CONFIG.difficulty[r.difficulty].name}\n${runGrid(r)} ${how} · body ${r.body}%\n${link}`;
}
/** An organ's result: which, won or lost, health left, and a link. */
export function organShareText(o: { title: string; won: boolean; hp: number; of: number; killed: number; stars?: number; extra?: string }, link: string): string {
  const st = o.stars !== undefined ? ` ${'★'.repeat(o.stars)}${'☆'.repeat(3 - o.stars)}` : '';
  return `Defend the Heart · ${o.title}${st}\n${o.won ? `Safe, ${o.hp}/${o.of} health left` : 'Lost'} · ${destroyed(o.killed)}${o.extra ? `\n${o.extra}` : ''}\n${link}`;
}

// ── Custom challenges (creator mode) ──
/** A challenge anyone can make: an organ, a difficulty, a twist, a patient, and the shuffle of its vessels. */
export interface Custom { level: number; mode: Difficulty; mod: DailyMod | 'none'; patient: PatientId; vary: number }
/** The twists a custom challenge may have (Hard day is a difficulty here, chosen on its own). */
export const CUSTOM_MODS = (['none', ...Object.keys(DAILY_MODS).filter((m) => m !== 'hard')] as (DailyMod | 'none')[]);
/** A custom challenge as a short code, for its link. */
export const customCode = (c: Custom) => `${c.level}.${c.mode}.${c.mod}.${c.patient}.${c.vary}`;
/** A code read back (from a link or a save), or null if it is not a valid one. */
export function readCustom(code: unknown): Custom | null {
  if (typeof code !== 'string') return null;
  const [l, mode, mod, patient, v] = code.split('.'), level = Number(l), vary = Number(v);
  if (!Number.isInteger(level) || level < 0 || level >= LEVELS.length) return null;
  if (!DIFFICULTIES.includes(mode as Difficulty) || !CUSTOM_MODS.includes(mod as DailyMod) || !PATIENT_IDS.includes(patient as PatientId)) return null;
  if (!Number.isInteger(vary) || vary < 0 || vary > 2_000_000_000) return null;
  return { level, mode: mode as Difficulty, mod: mod as DailyMod | 'none', patient: patient as PatientId, vary };
}
/** The perks a custom challenge is played with: its base (the standard research kit, the same for whoever plays it:
 *  career.ts), its difficulty, twist and patient. */
export function customPerks(base: Perks, c: Custom): Perks {
  const p = withPatientPerks({ ...base, mode: c.mode }, c.patient);
  return c.mod === 'none' ? p : modPerks(p, c.mod);
}
/** Set a new game up as the custom challenge: its vessels and its twist. */
export function applyCustom(s: State, c: Custom) {
  s.custom = customCode(c); s.vary = c.vary; s.wounds = woundsFor(s);
  if (c.mod !== 'none') applyMod(s, c.mod);
}
/** A custom challenge in words. */
export function customName(c: Custom): string {
  return `${LEVELS[c.level].title} · ${CONFIG.difficulty[c.mode].name}${c.mod === 'none' ? '' : ` · ${DAILY_MODS[c.mod].name}`} · ${PATIENTS[c.patient].short}`;
}

// ── Challenge links ──
export type Challenge =
  | { kind: 'run'; seed: number; patient: PatientId; difficulty: Difficulty; vs?: { cleared: number; body: number; won: boolean } }
  | { kind: 'custom'; custom: Custom; vs?: { hp: number; of: number } };
/** A link to a run (its seed, patient and difficulty) or a custom challenge, with the sender's result to beat. */
export function runLink(base: string, r: RogueRun): string {
  return `${base}?run=${r.seed}.${r.patient}.${r.difficulty}${r.over ? `&vs=${cleared(r)}.${r.body}.${r.over.won ? 1 : 0}` : ''}`;
}
export function customLink(base: string, c: Custom, result?: { hp: number; of: number }): string {
  return `${base}?custom=${customCode(c)}${result ? `&vs=${result.hp}.${result.of}` : ''}`;
}
/** A challenge read from a page's address (its search part), or null. */
export function readChallenge(search: string): Challenge | null {
  const q = new URLSearchParams(search), vs = (q.get('vs') ?? '').split('.').map(Number);
  const run = q.get('run');
  if (run) {
    const [sd, patient, difficulty] = run.split('.'), seed = Number(sd);
    if (!Number.isInteger(seed) || seed < 1 || seed > 2_000_000_000 || !PATIENT_IDS.includes(patient as PatientId) || !DIFFICULTIES.includes(difficulty as Difficulty)) return null;
    const ok = vs.length === 3 && vs.every((n) => Number.isInteger(n) && n >= 0);
    return { kind: 'run', seed, patient: patient as PatientId, difficulty: difficulty as Difficulty, ...(ok ? { vs: { cleared: Math.min(vs[0], CONFIG.rogue.steps), body: Math.min(vs[1], 100), won: vs[2] === 1 } } : {}) };
  }
  const custom = readCustom(q.get('custom'));
  if (custom) {
    const ok = vs.length === 2 && vs.every((n) => Number.isInteger(n) && n >= 0) && vs[0] <= vs[1];
    return { kind: 'custom', custom, ...(ok ? { vs: { hp: vs[0], of: vs[1] } } : {}) };
  }
  return null;
}
