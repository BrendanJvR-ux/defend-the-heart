// Which of the game's three layouts a window gets, and what stands over the map in it: the side panel and the rail of
// cells. One answer for main.ts (which sets the page's classes from it) and the tests. Pure.

/** 'shell': the map fills the window, the top bar, the rail and the panel lie over it. 'compact': the same on a phone
 *  held sideways or in any small wide window (a web page's frame for a game), everything in one slim column at the
 *  right, which leaves the map the most room there. 'stacked': the parts one under another, for a tall, narrow
 *  window. */
export type LayoutKind = 'shell' | 'compact' | 'stacked';
export function layoutFor(w: number, h: number): LayoutKind {
  if (w / Math.max(1, h) < 1.1) return 'stacked';
  return h < 560 || w < 900 ? 'compact' : 'shell';
}

/** The player's choice, kept: 'auto' opens the panel between waves and folds it away while one is fought, 'pinned'
 *  keeps it open in a wave, 'slim' keeps it folded (Start wave then stands on the map). */
export type PanelMode = 'auto' | 'pinned' | 'slim';
export interface PanelIn {
  layout: LayoutKind;
  phase: 'prep' | 'combat' | 'victory' | 'defeat';
  mode: PanelMode;
  /** Opened by hand for now: until the wave ends, or on a phone until it is closed. */ peek: boolean;
  /** The controls in play live in it (an attack's plan and Launch, a replay's own buttons). */ forced: boolean;
}
export function panelShows(x: PanelIn): boolean {
  if (x.forced || x.layout === 'stacked') return true;
  if (x.phase === 'victory' || x.phase === 'defeat') return false; // (the end card says everything)
  if (x.peek) return true;
  if (x.layout === 'compact') return false; // (it would cover the map: it waits to be asked for)
  return x.mode === 'pinned' || (x.mode === 'auto' && x.phase === 'prep');
}
/** The cells, the fever and the antibiotics are sent in a wave: their rail shows only then. */
export const railShows = (phase: PanelIn['phase']) => phase === 'combat';
/** The next wave's pathogens in the top bar: while there is time to build for them, and only where no panel says it. */
export const comingOnBar = (x: { phase: PanelIn['phase']; layout: LayoutKind; panel: boolean }) => x.phase === 'prep' && x.layout !== 'stacked' && !x.panel;
