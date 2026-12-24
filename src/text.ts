/** Text made safe to put inside HTML. */
/** "1 wave", "3 waves". */
export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
/** "a", "a and b", "a, b and c". */
export const listWords = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);

export const esc = (x: string) => x.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

/** A touch screen (a phone or tablet): no mouse to click with and no keys to press. */
export const touchScreen = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;

/** Words written for a mouse and keyboard, said for a finger: "click" becomes "tap", and key hints go. */
export function forTouch(x: string, touch = touchScreen): string {
  if (!touch) return x;
  return x
    .replace(/\b([Cc])lick or tap\b/g, (_m, c: string) => (c === 'C' ? 'Tap' : 'tap'))
    .replace(/\b([Cc])lick(s|ed|ing)?\b/g, (_m, c: string, end = '') => `${c === 'C' ? 'T' : 't'}ap${end === 'ed' || end === 'ing' ? 'p' : ''}${end}`)
    .replace(/ \(or press [^)]+\)/g, '')
    .replace(/ or press its key/g, '')
    .replace(/ Space bar works too\./g, '');
}

/** "1 pathogen destroyed", "12 pathogens destroyed". */
export const destroyed = (n: number) => `${n} pathogen${n === 1 ? '' : 's'} destroyed`;
/** The foot of every page of the menu, in view however long the page is: its one way back (see pageTrail.ts), and
 *  beside it the one thing the page is for, if there is one. */
export const backRow = (action = '', back = 'Back') => `<p class="backRow">${action}<button data-menu="back">${back}</button></p>`;
