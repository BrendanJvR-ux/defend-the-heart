// The ranking: one rating for the player, kept on this device (`dth-rating-v1`), moved by rated matches: duels,
// Infect a Friend, the Daily Outbreak and endless runs. It works as chess and team games rate their players: every
// match is against a rating (a friend's, carried in their link; the computer's, the daily's or an endless stage's,
// fixed), a win earns and a loss costs, more against a stronger opponent, and how well it went moves it further (an
// attack by the health it took, a defence by the health it kept). There is no server: nothing here is sent anywhere,
// and a friend's rating is what their link says it is. Pure: no page, no clock, no randomness.
import type { Difficulty } from './config';
import { INFECT_LIVE } from './flags';

export const RATING = {
  /** Where a new player starts. */ start: 1000, min: 0, max: 5000,
  /** The most one match can move it (between equals a clear win is half of it). */ k: 50,
  /** How much of a match's score is the result itself; the rest is how well it went. */ winShare: 0.7,
  /** Matches kept in the log, and matches remembered so that none is counted twice. */ keep: 30, seenKeep: 200,
} as const;

export type RatedKind = 'duel-attack' | 'duel-defence' | 'infect-attack' | 'infect-defence' | 'daily' | 'endless';
const KINDS: RatedKind[] = ['duel-attack', 'duel-defence', 'infect-attack', 'infect-defence', 'daily', 'endless'];
export const KIND_WORDS: Record<RatedKind, string> = { 'duel-attack': 'Duel, attacking', 'duel-defence': 'Duel, defending', 'infect-attack': 'Your outbreak', 'infect-defence': "A friend's outbreak", daily: 'Daily Outbreak', endless: 'Endless run' };

const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));
const unit = (n: number) => (Number.isFinite(n) ? clamp(n, 0, 1) : 0);
/** The share of matches a player of rating `mine` is expected to win against `opp` (0 to 1). */
export const expected = (mine: number, opp: number) => 1 / (1 + 10 ** ((opp - mine) / 400));

/** What a match does to a rating: `eff` is how well it went, 0 to 1 (an attack: the share of the organ's health
 *  taken; a defence: the share kept). A win is never worth less than 1, a loss never costs less than 1. */
export function ratingChange(mine: number, m: { won: boolean; eff: number; opp: number }): number {
  const score = (m.won ? RATING.winShare : 0) + (1 - RATING.winShare) * unit(m.eff);
  const d = Math.round(RATING.k * (score - expected(mine, m.opp)));
  return m.won ? Math.max(1, d) : Math.min(-1, d);
}

/** How a duel match went as a whole: the mean of its attacks (each 0 to 1), 0 for a match with no attack in it. */
export const matchEff = (effs: number[]) => (effs.length ? effs.reduce((a, e) => a + unit(e), 0) / effs.length : 0);

/** The computer's rating in a duel on an organ (later organs are harder to take and to hold). */
export const duelOpp = (level: number) => 900 + 40 * level;
/** A Daily Outbreak's rating, from its difficulty (1 to 5). */
export const dailyOpp = (stars: number) => 800 + 100 * clamp(Math.round(stars), 1, 5);

const ENDLESS = { base: 700, step: 150, by: { easy: -200, normal: 0, hard: 200, brutal: 400 } as Record<Difficulty, number> };
/** The rating an endless run played like: more for every stage cleared, and for the difficulty. */
export const endlessShown = (difficulty: Difficulty, stages: number) => ENDLESS.base + ENDLESS.step * Math.max(0, stages) + (ENDLESS.by[difficulty] ?? 0);
/** What an endless run does to a rating: it earns above the stage the rating expects and costs below it (at most
 *  half of what a match can move). */
export const endlessChange = (mine: number, difficulty: Difficulty, stages: number) => Math.round((RATING.k / 2) * clamp((endlessShown(difficulty, stages) - mine) / 400, -1, 1));

/** The ranks, lowest first: a name and the rating it starts at. */
export const RANKS: { name: string; from: number }[] = [
  { name: 'Student', from: 0 }, { name: 'Intern', from: 900 }, { name: 'Resident', from: 1100 }, { name: 'Registrar', from: 1300 },
  { name: 'Fellow', from: 1500 }, { name: 'Consultant', from: 1700 }, { name: 'Professor', from: 1900 }, { name: 'Chief of Immunology', from: 2100 },
];
/** A rating's rank, and the next one up (none at the top). */
export function rankOf(rating: number): { name: string; from: number; next?: { name: string; from: number } } {
  let i = 0; while (i + 1 < RANKS.length && rating >= RANKS[i + 1].from) i++;
  return { ...RANKS[i], ...(RANKS[i + 1] ? { next: RANKS[i + 1] } : {}) };
}

/** A rating as a link may carry it: a whole number in range, or nothing. */
export const cleanRating = (n: unknown): number | undefined => (Number.isInteger(n) && (n as number) >= RATING.min && (n as number) <= RATING.max ? (n as number) : undefined);

/** What moves the ranking, in words (the card on Stats & Replays). Infect a Friend, and the friend's ranking its
 *  links carry, only where the build has it (flags.ts). */
export const ratingRules = (infect: boolean = INFECT_LIVE): string => `Duels, ${infect ? 'Infect a Friend, ' : ''}the Daily Outbreak (the day's first result) and endless runs move it. A win earns and a loss costs: more against a stronger opponent, and more the more health an attack takes or a defence keeps. It is kept on this device${infect ? "; a friend's ranking comes in their link" : ''}.`;

export interface RatedLog { date: string; kind: RatedKind; won?: boolean; delta: number; after: number; vs?: string }
export interface RatingSave { rating: number; peak: number; games: number; wins: number; log: RatedLog[]; seen: string[] }
export const freshRating = (): RatingSave => ({ rating: RATING.start, peak: RATING.start, games: 0, wins: 0, log: [], seen: [] });

/** A match to rate: against an opponent (`won`, `eff`, `opp`), or with its change worked out already (an endless run). */
export type RatedMatch = { date: string; kind: RatedKind; vs?: string } & ({ won: boolean; eff: number; opp: number } | { delta: number });

/** Rate a match. `key` names it, so that the same match is rated once (null: every time, as a duel against the
 *  computer). Returns the save after it and the change (0, and the same save, for a match rated before). */
export function applyRated(save: RatingSave, key: string | null, m: RatedMatch): { save: RatingSave; delta: number } {
  if (key && save.seen.includes(key)) return { save, delta: 0 };
  const want = 'delta' in m ? Math.round(m.delta) : ratingChange(save.rating, m);
  const rating = clamp(save.rating + want, RATING.min, RATING.max), delta = rating - save.rating;
  const won = 'delta' in m ? undefined : m.won;
  const entry: RatedLog = { date: m.date, kind: m.kind, ...(won === undefined ? {} : { won }), delta, after: rating, ...(m.vs ? { vs: m.vs.slice(0, 40) } : {}) };
  return { delta, save: { rating, peak: Math.max(save.peak, rating), games: save.games + 1, wins: save.wins + ((won ?? want > 0) ? 1 : 0),
    log: [...save.log, entry].slice(-RATING.keep), seen: key ? [...save.seen, key].slice(-RATING.seenKeep) : save.seen } };
}

/** The saved rating read back, checked: anything malformed dropped, a rating out of range started afresh. */
export function readRatingSave(o: unknown): RatingSave {
  const x = (o && typeof o === 'object' ? o : {}) as Partial<RatingSave>, rating = cleanRating(x.rating);
  if (rating === undefined) return freshRating();
  const count = (n: unknown) => (Number.isInteger(n) && (n as number) >= 0 && (n as number) < 1e7 ? (n as number) : 0);
  const log = (Array.isArray(x.log) ? x.log : []).filter((e): e is RatedLog => !!e && typeof e === 'object' && typeof e.date === 'string' && KINDS.includes(e.kind)
    && Number.isInteger(e.delta) && Math.abs(e.delta) <= RATING.max && cleanRating(e.after) !== undefined)
    .map((e) => ({ date: e.date.slice(0, 24), kind: e.kind, ...(typeof e.won === 'boolean' ? { won: e.won } : {}), delta: e.delta, after: e.after, ...(typeof e.vs === 'string' && e.vs ? { vs: e.vs.slice(0, 40) } : {}) }));
  const games = count(x.games);
  return { rating, peak: Math.max(rating, cleanRating(x.peak) ?? rating), games, wins: Math.min(games, count(x.wins)), log: log.slice(-RATING.keep),
    seen: (Array.isArray(x.seen) ? x.seen : []).filter((k): k is string => typeof k === 'string' && k.length <= 60).slice(-RATING.seenKeep) };
}
