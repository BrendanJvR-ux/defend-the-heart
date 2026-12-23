// Where a wave comes from, written from the wave's own spawns. An organ's vessels are shuffled from game to game
// (sim.ts, mixOf), so no text may name a direction by hand: every route the player reads is made here.
import { CONFIG, LEVELS, type PathogenType } from './config';
import type { Spawn } from './sim';
import type { VesselId } from './config';

export interface Route { type: PathogenType; count: number; vessels: VesselId[] }

/** A wave's pathogens by kind: how many, and up which vessels (in the order they first appear). Bosses first, then the most numerous. */
export function routesOf(spawns: readonly Spawn[], _level: number): Route[] {
  const by = new Map<PathogenType, Route>();
  for (const x of spawns) {
    let r = by.get(x.type);
    if (!r) by.set(x.type, (r = { type: x.type, count: 0, vessels: [] }));
    r.count++;
    if (!r.vessels.includes(x.vessel)) r.vessels.push(x.vessel);
  }
  const boss = (t: PathogenType) => (CONFIG.pathogens[t].boss ? 1 : 0);
  return [...by.values()].sort((a, b) => boss(b.type) - boss(a.type) || b.count - a.count);
}

const words = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
/** A vessel's name as this organ's map has it, in lower case ("left vessel", "portal vein"). A fork's branch is
 *  named by the vessel it belongs to: once a wave starts its pathogens are on their branches, and the map's tags
 *  name the vessel where it enters. */
export const vesselWords = (level: number, id: VesselId) => (LEVELS[level].map.vessels.find((v) => v.id === id || v.fork?.branches.some((b) => b.id === id))?.name ?? 'vessel').toLowerCase();

/** The routes as one line: "Staph ×11 up the left vessel and the lower vessel · Viruses ×6 up the right vessel". */
export function routeLine(spawns: readonly Spawn[], level: number): string {
  return routesOf(spawns, level).map((r) => `${CONFIG.pathogens[r.type].plural} ×${r.count} up the ${words([...new Set(r.vessels.map((v) => vesselWords(level, v)))]).replace(/, | and /g, (m) => `${m}the `)}`).join(' · ');
}

/** The vessels that bring pathogens now and brought none in the wave before (none on the first wave: nothing to compare). */
export function newVessels(before: readonly VesselId[] | null | undefined, now: readonly VesselId[]): VesselId[] {
  if (!before) return [];
  return [...new Set(now)].filter((v) => !before.includes(v));
}
