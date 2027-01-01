// The menu's Tutorial is a practice on the heart, apart from the campaign: it takes nothing from it (its research,
// patient, tries, gold) and leaves nothing in it. What the player keeps is put aside whole while the practice runs,
// copies stand in for it, and the very same things come back when it ends. Nothing of a practice is written to storage
// meanwhile (src/main.ts; only which lesson the player has come to, in the career they keep), so a page closed or
// refreshed in a practice opens on the campaign as it was. Pure, so it is tested.
import { freshCareer, perksOf, countsTries, triesUsed, TRIES, type Career, type Perks, type RunSave } from './career';
import type { Progress } from './progress';
import { newGame, type State } from './sim';

/** What a practice stands apart from: the career, the permanent progress (Field Guide, seals), the game on the screen,
 *  whether one was shown at all, and the build phase that game's Retry goes back to. */
export interface Kept { career: Career; progress: Progress; s: State; gameShown: boolean; retryRun: RunSave | null }

const copy = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;

/** What the practice is played with: what every new player has, on Normal, whatever the career. */
export const practicePerks = (): Perks => perksOf(freshCareer(), {}, false, { doctrine: null });

/** Puts what the player keeps aside (`held`, untouched), and gives what the practice works on instead (`now`). `game`:
 *  the game it is played in (one of the tutorial's lessons: src/lessons.ts); a fresh heart if none is given. */
export function beginPractice(k: Kept, game?: State): { held: Kept; now: Kept } {
  const career = copy(k.career);
  career.tips = career.tips.filter((x) => !x.startsWith('heart')); // the heart's notes come again too
  return { held: { ...k }, now: { career, progress: copy(k.progress), s: game ?? newGame(0, practicePerks()), gameShown: true, retryRun: null } };
}

/** "try 2 of 3", in a game whose tries count (the next organ to clear); nothing in a practice, nor while the tutorial
 *  guides a player's first wave. */
export const triesLine = (c: Career, s: State, o: { practice: boolean; guided: boolean }): string =>
  (o.practice || o.guided || s.attack || !countsTries(c, s) ? '' : `try ${Math.max(1, triesUsed(c, s.level))} of ${TRIES}`);
