// The Daily Outbreak: one scenario a day, the same for everyone on that date (dates are UTC, so it changes at the
// same moment everywhere). An organ, the shuffle of vessels its pathogens take, and the day's outbreak: a named twist
// on the organ's own waves. Everyone plays it with the same standard research kit (career.ts), so it can be won
// whatever a player has unlocked. It may be played as often as wished: a win pays its gold once a day, more for a
// streak of days, and every attempt can better the day's score. It touches nothing else in the career.
import { CONFIG, LEVELS, type PathogenType } from './config';
import { NO_PERKS, type Perks } from './career';
export { dailyGold, dailyStreak } from './career';
import { totalWaves, woundsFor, type State } from './sim';

export type DailyMod = 'hard' | 'lean' | 'fragile' | 'bare' | 'cellRush' | 'veterans' | 'golden' | 'storm';
/** Each outbreak: its name, what it is in a line (shown on the day's page), its special rule in plain words, and how
 *  hard it is before the organ is counted (1 to 4). */
export const DAILY_MODS: Record<DailyMod, { name: string; text: string; rule: string; rating: number }> = {
  golden: { name: 'The Golden Invasion', text: 'A great Staphylococcus outbreak: golden clusters in every vessel.', rule: 'Every bacterium of the organ comes as Staph: quick, and in clusters.', rating: 2 },
  lean: { name: 'The Silent Spread', text: 'It was in the blood before anyone noticed. There is little to meet it with.', rule: 'The organ starts with half its energy.', rating: 3 },
  hard: { name: 'The Resistant Strain', text: 'Thick-walled and stubborn: ordinary attacks tell slowly.', rule: 'Played on Hard: tougher pathogens, and more of them.', rating: 3 },
  fragile: { name: 'The Last Heartbeat', text: 'The organ is already failing. Nothing more may get through.', rule: 'The organ starts with 60% of its health.', rating: 3 },
  storm: { name: 'The Cytokine Storm', text: 'The defences rage, and the organ pays for it.', rule: 'Heightened and storming activation add 15% more damage, but a cytokine storm harms the organ more often.', rating: 2 },
  bare: { name: 'The Open Vessels', text: 'No guard was posted. Every vessel stands open.', rule: 'No free IgM nodes: every vessel starts unguarded, and their price is yours in energy to build as you choose.', rating: 3 },
  cellRush: { name: 'The Marrow Surge', text: 'The marrow answers in force.', rule: 'Cells cost half the energy, and five white cells are waiting at the start.', rating: 1 },
  veterans: { name: 'The Old Guard', text: 'Seasoned nodes hold the line on thin rations.', rule: 'The free IgM nodes start fully evolved, but the organ has 40% less energy.', rating: 1 },
};
const MODS = Object.keys(DAILY_MODS) as DailyMod[];
/** The six twists of the daily challenge before it became the Daily Outbreak, in the order its dates drew from. */
const LEGACY_MODS: DailyMod[] = ['hard', 'lean', 'fragile', 'bare', 'cellRush', 'veterans'];

export interface Daily { date: string; level: number; vary: number; mod: DailyMod }

/** Today's date as the Daily Outbreak numbers days: UTC, YYYY-MM-DD, so the day turns over at the same moment for
 *  every player. */
export function today(d = new Date()): string { return d.toISOString().slice(0, 10); }
/** Milliseconds until the next outbreak (the next UTC midnight). */
export function untilNext(now = new Date()): number {
  return Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1) - now.getTime();
}
/** That wait in words: "5 h 12 min", or "12 min". */
export function untilNextText(now = new Date()): string {
  const m = Math.max(1, Math.ceil(untilNext(now) / 60000)), h = Math.floor(m / 60);
  return h ? `${h} h ${m % 60} min` : `${m} min`;
}
/** A small, stable hash of a string (the same on every device). */
export function hash(t: string, salt: number): number {
  let h = 2166136261 ^ salt;
  for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

/** The bacteria an organ's own waves bring (not its bosses). */
const bacteriaOf = (level: number) => LEVELS[level].waves.flatMap((w) => w.groups).filter((g) => { const P = CONFIG.pathogens[g.type]; return !!P.taxon && !P.boss; });
/** Organs an outbreak is not drawn on: measured too hard to be a fair day with the standard kit (the balance lab's
 *  `daily` probe, tests/balance/researchProbe.ts; the figures are in RELEASE_CHECKLIST.md). */
export const DAILY_BARRED: Partial<Record<DailyMod, number[]>> = { bare: [2, 9], hard: [8] }; // (measured 2026-12-23, 3 simulated players an organ with the standard kit: none of them won these)
/** Can this scenario be played fairly: a real organ, a known outbreak not barred on it, and (the Golden Invasion)
 *  an organ whose waves bring bacteria to turn golden. */
export function validDaily(d: Daily): boolean {
  if (!Number.isInteger(d.level) || d.level < 0 || d.level >= LEVELS.length || !DAILY_MODS[d.mod]) return false;
  if (DAILY_BARRED[d.mod]?.includes(d.level)) return false;
  if (d.mod === 'golden' && bacteriaOf(d.level).length < 3) return false;
  return Number.isInteger(d.vary) && d.vary >= 1;
}
/** The day's scenario however it is drawn: always one that can be played. */
export const SAFE_DAILY = (date: string): Daily => ({ date, level: 0, vary: 1, mod: 'veterans' });
/** The outbreak for a date: its organ, the shuffle of vessels its pathogens take, and its twist. Drawn from the date
 *  alone; a draw that fails `validDaily` gives way to the next outbreak in turn on the same organ, and if none will do
 *  to the safe one (the heart, The Old Guard). */
export function dailyFor(date: string): Daily {
  const level = hash(date, 11) % LEVELS.length, vary = 1 + (hash(date, 12) % 1_000_000_000), k = hash(date, 13) % MODS.length;
  for (let i = 0; i < MODS.length; i++) { const d = { date, level, vary, mod: MODS[(k + i) % MODS.length] }; if (validDaily(d)) return d; }
  return SAFE_DAILY(date);
}
/** The daily challenge as it was drawn before it became the Daily Outbreak (for a game saved then and resumed now). */
export function legacyDailyFor(date: string): Daily {
  return { date, level: hash(date, 1) % LEVELS.length, vary: 1 + (hash(date, 2) % 1_000_000_000), mod: LEGACY_MODS[hash(date, 3) % LEGACY_MODS.length] };
}
/** A saved game's daily: the scenario it was begun as (`v2`: begun as a Daily Outbreak). */
export const dailyOfSave = (date: string, v2: boolean) => (v2 ? dailyFor(date) : legacyDailyFor(date));

/** The pathogen an outbreak's page shows: Staph for the Golden Invasion, else the organ's boss, else the kind its
 *  waves bring most of. */
export function featuredOf(d: Daily): PathogenType {
  if (d.mod === 'golden') return 'saureus';
  const groups = LEVELS[d.level].waves.flatMap((w) => w.groups), boss = [...groups].reverse().find((g) => CONFIG.pathogens[g.type].boss);
  if (boss) return boss.type;
  const n = new Map<PathogenType, number>();
  for (const g of groups) n.set(g.type, (n.get(g.type) ?? 0) + g.count);
  return [...n.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'saureus';
}
/** How hard the day is, 1 (gentle) to 5: the outbreak's own rating, one more on the career's later organs. */
export const dailyRating = (d: Daily) => Math.max(1, Math.min(5, DAILY_MODS[d.mod].rating + (d.level >= 7 ? 1 : 0)));
/** How today's Daily Outbreak stands, on its page: the best score so far, and whether that contained it. */
export const dailyBestText = (o: { best: number | null; done: boolean }) => (o.best === null ? 'not played yet' : `<b>${o.best}</b> points, ${o.done ? 'contained' : 'not yet contained'}`);

/** An attempt's score: a win is worth 1,000 and up to 1,000 more for the health kept; a loss, up to 900 for the waves
 *  cleared. So any win beats any loss, and a cleaner win beats a narrow one. */
export function dailyScore(s: State): number {
  const of = Math.max(1, LEVELS[s.level].hp);
  if (s.phase === 'victory') return 1000 + Math.round(1000 * Math.max(0, Math.min(of, s.heartHp)) / of);
  return Math.round(900 * Math.max(0, s.wave - 1) / Math.max(1, totalWaves(s)));
}

/** The perks a daily is played with: its base (the standard research kit, the same for every player: career.ts), on
 *  Normal (or Hard for the Resistant Strain), with its twist. */
export function dailyPerks(base: Perks = NO_PERKS, d: Daily): Perks {
  return modPerks({ ...base, mode: d.mod === 'hard' ? 'hard' : 'normal' }, d.mod);
}
/** A twist's part on the perks (in place). */
export function modPerks(p: Perks, mod: DailyMod): Perks {
  if (mod === 'cellRush') p.cheapCells = 5; // (−10% each: half price)
  if (mod === 'veterans') p.veteran = true;
  if (mod === 'storm') { p.actDamage = (p.actDamage ?? 0) + 0.15; p.stormEvery = (p.stormEvery ?? 1) * 0.6; }
  return p;
}
/** Set a new game up as the daily: its vessels and its twist (the perks come from `dailyPerks`). */
export function applyDaily(s: State, d: Daily) {
  s.daily = d.date; s.dailyV = 2; s.vary = d.vary; s.wounds = woundsFor(s);
  applyMod(s, d.mod);
}
/** A twist's part on a new game: its energy, health, nodes, cells and strain. */
export function applyMod(s: State, mod: DailyMod) {
  const L = LEVELS[s.level];
  if (mod === 'lean') s.energy = Math.round(s.energy / 2);
  if (mod === 'fragile') s.heartHp = Math.max(1, Math.ceil(L.hp * 0.6));
  if (mod === 'bare') { s.energy += s.nodes.length * CONFIG.nodes.igm.cost; s.nodes = []; }
  if (mod === 'cellRush') s.stock.white = 5;
  if (mod === 'veterans') { for (const n of s.nodes) if (n.type === 'igm' && !n.cost) { n.level = 3; n.levelPaid = 0; } s.energy = Math.round(s.energy * 0.6); }
  if (mod === 'golden') s.strain = 'saureus';
}
