// A new player's first hour: what the main menu shows as the career opens up (and which modes are new), the help
// offered after an organ is lost, and the short feedback card. Pure, so it is tested; main.ts shows it.

/** The menu's modes that open up as the career goes. */
export type Mode = 'daily' | 'rogue' | 'outbreak' | 'endless' | 'duels' | 'infect' | 'creator' | 'collection';
export const MODES: Mode[] = ['daily', 'rogue', 'outbreak', 'endless', 'duels', 'infect', 'creator', 'collection'];
export const MODE_NAMES: Record<Mode, string> = {
  daily: 'the daily challenge', rogue: 'One Body, One Life', outbreak: 'the Daily Outbreak', endless: 'Endless',
  duels: 'Duels', infect: 'Infect a Friend', creator: 'Make a challenge', collection: 'the Atlas, Field Guide, Stats and Replays',
};

/** The heart's wave that, once cleared, opens each early mode (the rest open with the heart cleared). */
export const UNLOCK_WAVES = { infect: 2, daily: 3, duels: 3 } as const;

export interface MenuState {
  /** The heart is cleared (every mode but Endless opens). */ heartCleared: boolean;
  /** The heart's waves cleared at best, on a first go (Infect a Friend opens after 2, the daily and Duels after 3). */ heartWaves?: number;
  /** Every organ is cleared (endless opens). */ careerDone: boolean;
  /** Anything has been played (the collection pages have something in them). */ started: boolean;
  /** Modes the player has opened before (no longer new). */ seen: string[];
  /** Has used a duel or a challenge already (from a link, say): those stay shown. */ usedDuels?: boolean; usedCreator?: boolean;
  /** Has sent or opened an infection link (Infect a Friend stays shown). */ usedInfect?: boolean;
}

/** Which modes the main menu shows, which of them are new (open, never visited), and the line saying what opens
 *  next. Locked modes are left out rather than shown greyed, so a new player sees only what they can play. */
export function menuModes(m: MenuState): { show: Record<Mode, boolean>; fresh: Record<Mode, boolean>; next: string } {
  const w = m.heartCleared ? Infinity : m.heartWaves ?? 0;
  const open: Record<Mode, boolean> = {
    daily: w >= UNLOCK_WAVES.daily, rogue: m.heartCleared, outbreak: m.heartCleared, endless: m.careerDone,
    duels: w >= UNLOCK_WAVES.duels || !!m.usedDuels, infect: w >= UNLOCK_WAVES.infect || !!m.usedDuels || !!m.usedInfect,
    creator: m.heartCleared || !!m.usedCreator, collection: m.started,
  };
  // (new: opened, and the player has been playing a while, so it is not the whole menu at once on a first visit)
  const fresh = Object.fromEntries(MODES.map((k) => [k, open[k] && m.started && !m.seen.includes(k) && k !== 'collection'])) as Record<Mode, boolean>;
  const next = w < UNLOCK_WAVES.infect ? `Clear the heart's wave ${UNLOCK_WAVES.infect} to open Infect a Friend: you send the pathogens.`
    : w < UNLOCK_WAVES.daily ? `Clear the heart's wave ${UNLOCK_WAVES.daily} to open the daily challenge and Duels.`
    : !m.heartCleared ? 'Clear the heart to open One Body, One Life, the Daily Outbreak and your own challenges.'
    : !m.careerDone ? 'Clear every organ to open Endless.' : '';
  return { show: open, fresh, next };
}

/** The menu pages that belong under the main menu's Play button: Back (and Escape) from them returns to the Play
 *  list, not the main menu. */
export const PLAY_PAGES = ['organs', 'endless', 'daily', 'rogue', 'rogueRoute', 'outbreak', 'duels', 'infect', 'infectOpen', 'infectBad', 'infectReady', 'creator', 'difficulty'] as const;
/** The infection's pages: under Infect on the title, not the Defend (Play) list. */
export const INFECT_PAGES = ['duels', 'infect', 'infectOpen', 'infectBad', 'infectReady'] as const;
/** Where Back (or Escape) goes from a menu page: the Infect page for the infection's pages, the Defend (Play) list
 *  for the other modes' pages, the main menu for the rest (the two lists themselves included). */
export const menuParent = (page: string): 'play' | 'infectHub' | 'main' =>
  (INFECT_PAGES as readonly string[]).includes(page) ? 'infectHub' : (PLAY_PAGES as readonly string[]).includes(page) ? 'play' : 'main';
/** The modes listed under Play (the collection pages stay on the main menu). */
export const PLAY_MODES: Mode[] = MODES.filter((k) => k !== 'collection');
/** Is a mode under Play new (so the Play button on the main menu carries the "new" marker too)? */
export const playHasNew = (fresh: Record<Mode, boolean>) => PLAY_MODES.some((k) => fresh[k]);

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
