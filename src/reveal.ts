// A first time on the heart, the build menu and the cell list open a little at a time, wave by wave, in the order
// its waves teach them (IgM and a white cell; IgA for the viruses of two fronts; IgG and the neutrophil for staph
// clusters; IgE, lymphocytes and mast cells for the swarm; the basophil for the boss). Only what is shown changes:
// the game itself is the same, so a returning player, a replay or another organ shows everything at once.
import { NODE_TYPES, type NodeType } from './config';
import { UNITS, type Unit } from './sim';

export const HEART_REVEAL: { wave: number; nodes: NodeType[]; units: Unit[] }[] = [
  { wave: 1, nodes: ['igm'], units: ['white'] },
  { wave: 2, nodes: ['iga'], units: [] },
  { wave: 3, nodes: ['igg'], units: ['neutrophil'] },
  { wave: 4, nodes: ['ige'], units: ['lymphocyte', 'mast'] },
  { wave: 6, nodes: [], units: ['basophil'] },
];

/** What is shown on this wave, and what is new on it. `firstTime`: the heart, with nothing yet cleared, not endless
 *  or a daily. Everything otherwise. */
export function revealed(firstTime: boolean, wave: number): { nodes: NodeType[]; units: Unit[]; fresh: Set<NodeType | Unit> } {
  if (!firstTime) return { nodes: [...NODE_TYPES], units: [...UNITS], fresh: new Set() };
  const open = HEART_REVEAL.filter((r) => r.wave <= wave), now = HEART_REVEAL.find((r) => r.wave === wave);
  const nodes = new Set(open.flatMap((r) => r.nodes)), units = new Set(open.flatMap((r) => r.units));
  return { nodes: NODE_TYPES.filter((t) => nodes.has(t)), units: UNITS.filter((u) => units.has(u)), fresh: new Set(wave > 1 ? [...(now?.nodes ?? []), ...(now?.units ?? [])] : []) };
}
