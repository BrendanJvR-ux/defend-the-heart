// The way back through the menu's pages. Back, Escape and a press on the shade round a page all lead to where the page
// was opened from, wherever that was: a page has no fixed parent (the Daily Outbreak opened from the title goes back to
// the title, opened from Defend to Defend), and one opened over the game goes back to the game. Pure, so it is tested;
// src/main.ts keeps the trail and draws the pages.

/** A page left for another: what it was, how far down it was scrolled, and the button that led on (a selector). */
export interface Stop<P> { page: P; scroll: number; from: string | null }

/** Pages that ask one thing, or are about one link: Back never returns to one once it is passed. */
const PASSING = new Set(['switch', 'abandon', 'lastTry', 'patient', 'importConfirm', 'duelCode', 'infectOpen', 'infectBad', 'infectReady', 'infectHeld', 'share', 'feedback']);

/** The pages behind `to` once it is opened from `from` (null: from the game, with no menu open). */
export function goTo<P extends { page: string }>(trail: readonly Stop<P>[], from: Stop<P> | null, to: P): Stop<P>[] {
  if (!from || to.page === 'main') return [];
  if (from.page.page === to.page) return [...trail]; // (drawn again: its next entry, a choice made on it)
  const i = trail.findIndex((x) => x.page.page === to.page);
  if (i >= 0) return trail.slice(0, i); // (already passed on the way: returned to, not opened twice)
  return PASSING.has(from.page.page) ? [...trail] : [...trail, from];
}

/** One page back, and the pages still behind it; null when there is none (back to the game, or the title). */
export const goBack = <P>(trail: readonly Stop<P>[]): { to: Stop<P>; trail: Stop<P>[] } | null =>
  (trail.length ? { to: trail[trail.length - 1], trail: trail.slice(0, -1) } : null);

/** Whether `to` is the page on the screen, drawn again after a choice made on it (a rating, a code it could not read):
 *  it then keeps its place. Its next entry (another organ, another pathogen) is read from its top; so is the main page,
 *  which is the game's menu or the title. */
export function sameView<P extends { page: string }>(on: P | null, to: P): boolean {
  const about = (p: object) => JSON.stringify({ ...p, rating: undefined });
  return !!on && to.page !== 'main' && about(on) === about(to);
}

/** What finds a button again when its page is drawn anew: what it does, and what it is about. (An organ pressed on the
 *  body map finds its button in the list: a drawing cannot take the focus.) */
export function selectorOf(data: Record<string, string | undefined>): string | null {
  const parts = Object.entries(data).filter(([, v]) => v !== undefined).map(([k, v]) => `[data-${k.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}="${v!.replace(/["\\]/g, '\\$&')}"]`);
  return data.menu !== undefined || data.act !== undefined ? `button${parts.join('')}` : null;
}
