// Seeing an attack before it is launched: while planning, the planned pathogens march up their vessels on the map as
// faint ghosts, at their own speed, spacing and send delays, looping; a timeline in the panel shows each group as a bar
// from when it sets off to when its last one reaches the organ, lane by vessel, with a playhead moving with the
// ghosts. Timing as arrivalOf has it: the vessel's length at the pathogen's speed (a swarm's boost included), leaving
// out IgA, the organ's own flow and the defence. Pure, so it is tested; the map and the panel only draw it.

import { CONFIG, type PathogenType, type VesselId } from './config';
import { ATTACK, swarmOf, attackVessels, type AttackGroup } from './attack';
import { entryLength, routesOf } from './level';

/** How a group moves: its speed (with a swarm's boost), the gap between its members and its vessel's length. */
function motionOf(level: number, g: AttackGroup, cards: string[]) {
  const sw = swarmOf(g, cards);
  return { speed: CONFIG.pathogens[g.type].speed * (sw?.speed ?? 1), gap: CONFIG.pathogens[g.type].taxon ? ATTACK.spacing.bacterium : ATTACK.spacing.virus, len: entryLength(level, g.vessel), swarm: !!sw };
}

export interface Bar { group: number; type: PathogenType; n: number; boss: boolean; swarm: boolean; from: number; first: number; last: number }
export interface Lane { vessel: VesselId; name: string; bars: Bar[] }
/** The plan as a timeline: a lane for each vessel it uses, each group a bar from its send delay to its last member's
 *  arrival (and when its first arrives); and how long the whole attack takes to arrive, plus a breath. */
export function timeline(level: number, plan: AttackGroup[], cards: string[] = []): { length: number; lanes: Lane[] } {
  const lanes: Lane[] = [];
  let end = 0;
  for (const v of attackVessels(level)) {
    const bars = plan.map((g, i) => ({ g, i })).filter(({ g }) => g.vessel === v.id).map(({ g, i }): Bar => {
      const m = motionOf(level, g, cards), first = g.delay + m.len / m.speed;
      return { group: i, type: g.type, n: g.count, boss: !!CONFIG.pathogens[g.type].boss, swarm: m.swarm, from: g.delay, first, last: first + (g.count - 1) * m.gap };
    });
    for (const b of bars) end = Math.max(end, b.last);
    if (bars.length) lanes.push({ vessel: v.id, name: v.name, bars });
  }
  return { length: plan.length ? Math.ceil(end + 2) : 0, lanes };
}

export interface Ghost { type: PathogenType; route: VesselId; s: number; group: number }
/** Where every planned pathogen is `t` seconds into the attack (those on the map: set off, not yet arrived), and the
 *  routes where one has just reached the organ (in the last `flash` seconds). */
export function ghostsAt(level: number, plan: AttackGroup[], t: number, cards: string[] = [], flash = 0.6): { ghosts: Ghost[]; arrived: VesselId[] } {
  const ghosts: Ghost[] = [], arrived = new Set<VesselId>();
  plan.forEach((g, i) => {
    const m = motionOf(level, g, cards), route = routesOf(g.vessel)[0];
    for (let k = 0; k < g.count; k++) {
      const s = (t - g.delay - k * m.gap) * m.speed;
      if (s >= 0 && s <= m.len) ghosts.push({ type: g.type, route, s, group: i });
      else if (s > m.len && s <= m.len + flash * m.speed) arrived.add(route);
    }
  });
  return { ghosts, arrived: [...arrived] };
}
