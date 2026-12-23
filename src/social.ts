// Sharing, without a server: an organ's result as text to paste anywhere. Pure: no page, no randomness of its own.
// Nothing here sends anything anywhere; the player shares the text themselves. (Infect a Friend's links are
// infect.ts; a duel's codes are attack.ts.)
import { destroyed } from './text';

/** An organ's result: which, won or lost, health left, and a link. */
export function organShareText(o: { title: string; won: boolean; hp: number; of: number; killed: number; stars?: number; extra?: string }, link: string): string {
  const st = o.stars !== undefined ? ` ${'★'.repeat(o.stars)}${'☆'.repeat(3 - o.stars)}` : '';
  return `Defend the Heart · ${o.title}${st}\n${o.won ? `Safe, ${o.hp}/${o.of} health left` : 'Lost'} · ${destroyed(o.killed)}${o.extra ? `\n${o.extra}` : ''}\n${link}`;
}

/** Was the page opened from a link to a mode the game no longer has (a One Body, One Life run, or a custom
 *  challenge)? Such a link opens the game as usual, with a line saying so. */
export const retiredLink = (search: string): boolean => { const q = new URLSearchParams(search); return q.has('run') || q.has('custom'); };
