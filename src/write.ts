// Writing to the page only what is not there already. A browser makes a new piece of text for every text it is given,
// the same words or not, and marks an attribute as changed whatever it held before; the page is then restyled and laid
// out again for it. Everything that is brought up to date on every frame is written through here.
import { morph } from './morph';

export const setText = (el: { textContent: string | null }, text: string) => { if (el.textContent !== text) el.textContent = text; };
export const setAttr = (el: Pick<Element, 'getAttribute' | 'setAttribute'>, name: string, value: string) => { if (el.getAttribute(name) !== value) el.setAttribute(name, value); };
export const setHidden = (el: { hidden: boolean }, hidden: boolean) => { if (el.hidden !== hidden) el.hidden = hidden; };

/** What was last written, for what a browser gives back in words of its own: compared with that it would never match. */
const written = new WeakMap<object, Map<string, string>>();
function isNew(el: object, what: string, value: string): boolean {
  let m = written.get(el);
  if (!m) { m = new Map(); written.set(el, m); }
  if (m.get(what) === value) return false;
  m.set(what, value);
  return true;
}
/** One property of an element's own style (a length, a colour, a variable); nothing else may write it. */
export const setStyle = (el: { style: Pick<CSSStyleDeclaration, 'setProperty'> }, name: string, value: string) => { if (isNew(el, name, value)) el.style.setProperty(name, value); };
/** An element's contents, patched in place (src/morph.ts): a button made anew under the pointer loses the click of
 *  anyone who presses it, since the part pressed is gone before the release. */
export const setHtml = (el: HTMLElement, html: string) => { if (isNew(el, '', html)) morph(el, html); };
/** Its contents were written another way: whatever comes next is written. */
export const forgetHtml = (el: HTMLElement) => { written.get(el)?.delete(''); };
