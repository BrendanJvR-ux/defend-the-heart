// A new player's first hour: what the main menu shows as the career opens up (and which modes are new), the help
// offered after an organ is lost, and the short feedback card. Pure, so it is tested; main.ts shows it.

import type { Career } from './career';
import { INFECT_LIVE } from './flags';

/** The menu's modes that open up as the career goes. */
export type Mode = 'daily' | 'endless' | 'duels' | 'infect' | 'collection';
export const MODES: Mode[] = ['daily', 'endless', 'duels', 'infect', 'collection'];

/** The heart's wave that, once cleared, opens each early mode (the rest open with the heart cleared). */
export const UNLOCK_WAVES = { infect: 2, daily: 3, duels: 3 } as const;

export interface MenuState {
  /** The heart is cleared (every mode but Endless opens). */ heartCleared: boolean;
  /** The heart's waves cleared at best, on a first go (Infect a Friend opens after 2, the daily and Duels after 3). */ heartWaves?: number;
  /** Every organ is cleared (endless opens). */ careerDone: boolean;
  /** Anything has been played (the collection pages have something in them). */ started: boolean;
  /** Modes the player has opened before (no longer new). */ seen: string[];
  /** Has used a duel already (from a link, say): it stays shown. */ usedDuels?: boolean;
  /** Has sent or opened an infection link (Infect a Friend stays shown). */ usedInfect?: boolean;
  /** Is Infect a Friend part of this build (flags.ts)? Held back, it is never shown and nothing says it opens.
   *  Left out: as the build has it. */ infectLive?: boolean;
}

/** Which modes the main menu shows, which of them are new (open, never visited), and the line saying what opens
 *  next. Locked modes are left out rather than shown greyed, so a new player sees only what they can play. */
export function menuModes(m: MenuState): { show: Record<Mode, boolean>; fresh: Record<Mode, boolean>; next: string } {
  const w = m.heartCleared ? Infinity : m.heartWaves ?? 0, infect = m.infectLive ?? INFECT_LIVE;
  const open: Record<Mode, boolean> = {
    daily: w >= UNLOCK_WAVES.daily, endless: m.careerDone,
    duels: w >= UNLOCK_WAVES.duels || !!m.usedDuels, infect: infect && (w >= UNLOCK_WAVES.infect || !!m.usedDuels || !!m.usedInfect),
    collection: m.started,
  };
  // (new: opened, and the player has been playing a while, so it is not the whole menu at once on a first visit)
  const fresh = Object.fromEntries(MODES.map((k) => [k, open[k] && m.started && !m.seen.includes(k) && k !== 'collection'])) as Record<Mode, boolean>;
  const next = infect && w < UNLOCK_WAVES.infect ? `Clear the heart's wave ${UNLOCK_WAVES.infect} to open Infect a Friend: you send the pathogens.`
    : w < UNLOCK_WAVES.daily ? `Clear the heart's wave ${UNLOCK_WAVES.daily} to open the Daily Outbreak and Duels.`
    : !m.careerDone ? 'Clear every organ to open Endless.' : '';
  return { show: open, fresh, next };
}

/** Has anything been played: a game under way, or one that has ended, won or lost? Then the Atlas, the Field Guide and
 *  Stats & Replays have something in them. (Not what `careerStarted` in main.ts asks, which is whether there is a career
 *  to keep: a heart lost in its very first wave leaves none, but it was played.) `replays`: the games kept to watch again. */
export const hasPlayed = (c: Career, replays: number) => replays > 0 || !!c.run || c.cleared.some(Boolean) || c.gold > 0 || (!!c.totals && c.totals.wins + c.totals.losses > 0);

/** The heart's wave that opens the first mode under the title's Infect choice: Duels', while Infect a Friend is held
 *  back (flags.ts). */
export const hubOpensAt = (infect: boolean = INFECT_LIVE): number => (infect ? Math.min(UNLOCK_WAVES.infect, UNLOCK_WAVES.duels) : UNLOCK_WAVES.duels);

/** The modes under each of the title's two choices (the collection is on its shelf). */
export const DEFEND_MODES: Mode[] = ['daily', 'endless'], INFECT_MODES: Mode[] = ['duels', 'infect'];
/** Is one of these modes new (so the choice that leads to it says so)? */
export const hasNew = (fresh: Record<Mode, boolean>, modes: readonly Mode[]) => modes.some((k) => fresh[k]);

/** Help for a struggling player: after a loss on the next organ to clear, its following tries start with a share
 *  more energy and an extra white cell, until it is cleared. */
export const ASSIST = { energy: 0.25, white: 1 };
/** Is help on offer for this organ (the next to clear, a try already used)? */
export const assistOffered = (level: number, frontier: number, triesUsed: number) => level === frontier && triesUsed >= 1;
/** The extra energy help gives on an organ that starts with `startEnergy`. */
export const assistEnergy = (startEnergy: number) => Math.round(startEnergy * ASSIST.energy);

// ── Feedback: a quick rating and a comment, kept with the play data on this device ──
export type Rating = 'love' | 'good' | 'ok' | 'confusing' | 'hard';
export const RATINGS: { id: Rating; label: string }[] = [
  { id: 'love', label: 'Loving it' }, { id: 'good', label: 'Good' }, { id: 'ok', label: 'It\'s OK' },
  { id: 'confusing', label: 'Confusing' }, { id: 'hard', label: 'Too hard' },
];
export interface Feedback { date: string; rating: Rating; text: string; organs: number }
export const FEEDBACK_KEEP = 10, FEEDBACK_CHARS = 600;
/** Ask for feedback once, after this many organs are cleared. */
export const FEEDBACK_AFTER = 3;
export const shouldAskFeedback = (cleared: number, asked: boolean) => !asked && cleared >= FEEDBACK_AFTER;

/** Saved feedback read back, checked: anything malformed dropped, text cut to length, the last `FEEDBACK_KEEP`. */
export function readFeedback(o: unknown): Feedback[] {
  if (!Array.isArray(o)) return [];
  return o.filter((f): f is Feedback => !!f && typeof f === 'object' && RATINGS.some((r) => r.id === (f as Feedback).rating) && typeof (f as Feedback).date === 'string')
    .map((f) => ({ date: f.date.slice(0, 10), rating: f.rating, text: typeof f.text === 'string' ? f.text.slice(0, FEEDBACK_CHARS) : '', organs: Number.isInteger(f.organs) && f.organs >= 0 ? f.organs : 0 }))
    .slice(-FEEDBACK_KEEP);
}
export const addFeedback = (list: Feedback[], f: Feedback): Feedback[] => readFeedback([...list, f]);
/** Feedback as a line of plain text (for the play data's text, to copy and send). */
export function feedbackLine(f: Feedback): string {
  const label = RATINGS.find((r) => r.id === f.rating)?.label ?? f.rating;
  return `${f.date} after ${f.organs} organ${f.organs === 1 ? '' : 's'}: ${label}${f.text.trim() ? ` · "${f.text.trim().replace(/\s+/g, ' ')}"` : ''}`;
}
/** Feedback as a message to paste somewhere (the game's own page, say): the words, how far, the kind of device, the build. */
export function feedbackMessage(f: Feedback, on: { build: string; touch: boolean }): string {
  const label = RATINGS.find((r) => r.id === f.rating)?.label ?? f.rating, text = f.text.split('\n').map((l) => l.trim()).filter(Boolean).join('\n');
  return [`Defend the Heart: ${label}`, text, `(${f.organs ? `${f.organs} organ${f.organs === 1 ? '' : 's'} cleared` : 'no organ cleared yet'}, on a ${on.touch ? 'touch screen' : 'computer'}, build ${on.build})`].filter(Boolean).join('\n');
}
