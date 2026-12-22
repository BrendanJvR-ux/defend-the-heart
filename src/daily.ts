// The daily challenge: one organ a day, with the same vessels and the same twist for everyone on that date. Winning it
// pays gold once a day, more for a streak of days. It touches nothing else in the career: no stars, records or gold lost.
import { LEVELS } from './config';
import { NO_PERKS, type Perks } from './career';
export { dailyGold, dailyStreak } from './career';
import { woundsFor, type State } from './sim';

export type DailyMod = 'hard' | 'lean' | 'fragile' | 'bare' | 'cellRush' | 'veterans';
export const DAILY_MODS: Record<DailyMod, { name: string; text: string }> = {
  hard: { name: 'Hard day', text: 'Played on Hard: tougher pathogens, and more of them.' },
  lean: { name: 'Lean start', text: 'The organ starts with half its energy.' },
  fragile: { name: 'Fragile organ', text: 'The organ starts with 60% of its health.' },
  bare: { name: 'Bare vessels', text: 'No free IgM nodes: every vessel starts unguarded, with 100 more energy to build with.' },
  cellRush: { name: 'Cell rush', text: 'Cells cost half the energy, and five white cells are waiting at the start.' },
  veterans: { name: 'Veterans', text: 'The free IgM nodes start at level 3, but the organ has 40% less energy.' },
};
const MODS = Object.keys(DAILY_MODS) as DailyMod[];

export interface Daily { date: string; level: number; vary: number; mod: DailyMod }

/** Today's date where the player is, as the daily challenge numbers days (YYYY-MM-DD). */
export function today(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
/** A small, stable hash of a string (the same on every device). */
export function hash(t: string, salt: number): number {
  let h = 2166136261 ^ salt;
  for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
/** The challenge for a date: its organ, the shuffle of vessels its pathogens take, and its twist. */
export function dailyFor(date: string): Daily {
  return { date, level: hash(date, 1) % LEVELS.length, vary: 1 + (hash(date, 2) % 1_000_000_000), mod: MODS[hash(date, 3) % MODS.length] };
}


/** The perks a daily is played with: its base (the standard research kit, the same for every player: career.ts), on
 *  Normal (or Hard on a hard day), with its twist. */
export function dailyPerks(base: Perks = NO_PERKS, d: Daily): Perks {
  return modPerks({ ...base, mode: d.mod === 'hard' ? 'hard' : 'normal' }, d.mod);
}
/** A twist's part on the perks (in place). The daily's twists are also a custom challenge's (social.ts). */
export function modPerks(p: Perks, mod: DailyMod): Perks {
  if (mod === 'cellRush') p.cheapCells = 5; // (−10% each: half price)
  if (mod === 'veterans') p.veteran = true;
  return p;
}
/** Set a new game up as the daily: its vessels and its twist (the perks come from `dailyPerks`). */
export function applyDaily(s: State, d: Daily) {
  s.daily = d.date; s.vary = d.vary; s.wounds = woundsFor(s);
  applyMod(s, d.mod);
}
/** A twist's part on a new game: its energy, health, nodes and cells. */
export function applyMod(s: State, mod: DailyMod) {
  const L = LEVELS[s.level], d = { mod };
  if (d.mod === 'lean') s.energy = Math.round(s.energy / 2);
  if (d.mod === 'fragile') s.heartHp = Math.max(1, Math.ceil(L.hp * 0.6));
  if (d.mod === 'bare') { s.nodes = []; s.energy += 100; }
  if (d.mod === 'cellRush') s.stock.white = 5;
  if (d.mod === 'veterans') { for (const n of s.nodes) if (n.type === 'igm' && !n.cost) { n.level = 3; n.levelPaid = 0; } s.energy = Math.round(s.energy * 0.6); }
}
