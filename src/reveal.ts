// A first time on the heart, the build menu and the cell bar open a little at a time, wave by wave, in the order its
// ten teaching waves bring them: IgM and the white cell (waves 1 and 2), IgA for the fast viruses (3), IgG for the
// staph clusters (5), the neutrophil for the Immune Net (6). Fever opens at wave 8 and the activation meter at 9 (or
// earlier, should it rise). IgE, lymphocytes, mast cells and basophils wait until the heart is cleared: the heart
// teaches the basics, the later organs the rest. Only what is shown changes: the game itself is the same, so a
// returning player, a replay or another organ shows at once everything that can be placed there.
import { CONFIG, NODE_TYPES, type NodeType } from './config';
import { UNITS, type Unit } from './sim';

export const HEART_REVEAL: { wave: number; nodes: NodeType[]; units: Unit[] }[] = [
  { wave: 1, nodes: ['igm'], units: ['white'] },
  { wave: 3, nodes: ['iga'], units: [] },
  { wave: 5, nodes: ['igg'], units: [] },
  { wave: 6, nodes: [], units: ['neutrophil'] },
];
/** A first time on the heart: the wave fever opens on, and the wave the activation meter shows from. */
export const HEART_FEVER_WAVE = 8, HEART_ACTIVATION_WAVE = 9;

/** What is shown on this wave, and what is new on it. `firstTime`: the heart, with nothing yet cleared, not endless
 *  or a daily. Everything otherwise; with `organ`, the kinds of node that can be placed on that one (complement from the
 *  lungs on, interferon from the liver, IgD from the kidney). */
export function revealed(firstTime: boolean, wave: number, organ = Infinity): { nodes: NodeType[]; units: Unit[]; fresh: Set<NodeType | Unit> } {
  if (!firstTime) return { nodes: NODE_TYPES.filter((t) => (CONFIG.nodes[t].from ?? 0) <= organ), units: [...UNITS], fresh: new Set() };
  const open = HEART_REVEAL.filter((r) => r.wave <= wave), now = HEART_REVEAL.find((r) => r.wave === wave);
  const nodes = new Set(open.flatMap((r) => r.nodes)), units = new Set(open.flatMap((r) => r.units));
  return { nodes: NODE_TYPES.filter((t) => nodes.has(t)), units: UNITS.filter((u) => units.has(u)), fresh: new Set(wave > 1 ? [...(now?.nodes ?? []), ...(now?.units ?? [])] : []) };
}
