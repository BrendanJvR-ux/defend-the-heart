// The notes over a phone's map (a wave's advice, the organ's label, a short message, a wave's end, a tip, what the cell
// in hand does): each has a place of its own, where it hides no build site, no vessel's mouth and no tag, with all its
// words where there is room for them and one line of them where there is not; a touch on the line opens the rest. The
// places are worked out in src/callout.ts (clearSpot); here the page's elements are measured in their forms and put there.
import { clearSpot, type Circle, type Spot } from './callout';
import type { Rect } from './viewport';

export interface PhoneNote {
  el: HTMLElement;
  /** Its forms as classes, the fullest first ('': as the page has it). `open`: the player has opened it. */
  forms: (open: boolean) => readonly string[];
  /** Shown even where nothing is clear: there it hides as little as it can. */
  must?: boolean;
  /** It may lie over the sites beside vessels that nothing comes up (for a longer one, read while nothing moves). */
  overQuiet?: boolean;
  /** Kept off every vessel's whole course, not off the sites (for one read while the next touch is for a vessel). */
  offCourse?: boolean;
}
/** What the notes stand among, in the map's pixels: its free part, what may not be hidden, the sites of vessels that stay
 *  quiet, what is better not hidden, the vessels' courses; and where in the window the map's corner is. `cards`: cards
 *  over the map that say what to do next (the tutorial's callout): what a cell in hand does keeps off them as it keeps
 *  off the vessels (the other notes do by `hard`). */
export interface Ground { area: Rect; hard: Circle[]; quiet: Circle[]; soft: Circle[]; course: Circle[]; x: number; y: number; cards?: Circle[] }
const NONE = 'noRoom', GAP = 6;

/** `notes`: the first come first. `zoom`: how much larger than its own pixels an element is drawn. */
export function createPhoneNotes(notes: readonly PhoneNote[], zoom: (el: HTMLElement) => number = (el) => Number(getComputedStyle(el).zoom) || 1) {
  const all = new Set([NONE]), opened = new Set<HTMLElement>(), had = new Map<HTMLElement, Spot>(), shown = new Map<HTMLElement, string | null>();
  const wear = (el: HTMLElement, form: string) => { for (const c of all) if (c !== form) el.classList.remove(c); if (form) { all.add(form); el.classList.add(form); } };
  let sig = '';
  return {
    /** Put every note that shows where it belongs. `key`: all that its place depends on but the notes themselves (asked
     *  every frame: nothing is measured until that or a note has changed). */
    place(key: string, ground: () => Ground) {
      let now = key;
      for (const { el } of notes) { if (el.hidden) opened.delete(el); now += el.hidden ? '|' : `|${opened.has(el) ? 'o' : ''}${el.textContent}`; }
      if (now === sig) return;
      sig = now;
      const g = ground(), hard = [...g.hard], placed: Circle[] = [];
      const some = g.quiet.map((c) => ({ ...c, weight: 4 }));
      for (const { el, forms, must, overQuiet, offCourse } of notes) {
        if (el.hidden) { shown.delete(el); continue; }
        const open = opened.has(el), list = forms(open), z = zoom(el);
        const sizes = list.map((f) => { wear(el, f); return { w: Math.ceil(el.offsetWidth * z), h: Math.ceil(el.offsetHeight * z) }; });
        const at = offCourse ? clearSpot(sizes, g.area, [...placed, ...g.course, ...(g.cards ?? [])], [...g.soft, ...hard], had.get(el), must) : overQuiet || open ? clearSpot(sizes, g.area, hard, [...g.soft, ...some], had.get(el), must || open) : clearSpot(sizes, g.area, [...hard, ...g.quiet], g.soft, had.get(el), must);
        shown.set(el, at ? list[at.form] : null);
        if (!at) { wear(el, NONE); continue; }
        wear(el, list[at.form]); had.set(el, at);
        const in_ = el.offsetParent, from = in_?.getBoundingClientRect(), px = (n: number) => `${Math.round((n / z) * 100) / 100}px`;
        el.style.left = px(at.left + g.x - (from?.left ?? 0) - (in_?.clientLeft ?? 0)); el.style.top = px(at.top + g.y - (from?.top ?? 0) - (in_?.clientTop ?? 0));
        // (the next keep off it)
        const { w, h } = sizes[at.form], own = { x: at.left + w / 2, y: at.top + h / 2, r: w / 2 + GAP, ry: h / 2 + GAP, weight: 5 }; hard.push(own); placed.push(own);
      }
    },
    /** Let one have all its words until it goes. */
    open(el: HTMLElement) { opened.add(el); },
    isOpen: (el: HTMLElement) => opened.has(el),
    /** The form one is in now; null: there was no place for it. */
    formOf: (el: HTMLElement) => shown.get(el) ?? null,
    /** As the page has them (a larger window places them itself). */
    clear() {
      if (!sig) return;
      sig = ''; opened.clear(); had.clear(); shown.clear();
      for (const { el } of notes) { wear(el, ''); el.style.left = el.style.top = ''; }
    },
  };
}
