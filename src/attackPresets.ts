// Ready-made attack plans: a start for a player planning their first attacks, filled in for the organ chosen and
// checked by the same rules as any plan (and leaving some infection held back for live squads). Each shows a different
// idea: a pincer timed to land together, a virus swarm, a boss with an escort, and a little up every vessel at once.
// Pure, so it is tested; the planner offers them and the player adjusts from there.

import { CONFIG, type PathogenType } from './config';
import { attackBudget, attackTypesFor, attackVessels, arrivalOf, checkPlan, isBoss, pathogenCost, room, ATTACK, type AttackGroup } from './attack';
import { organBacteria } from './career';

export interface Preset { id: string; name: string; text: string; groups: AttackGroup[]; cost: number }

/** At most this share of the budget, so infection is held back for squads during the attack. */
export const PRESET_SHARE = 0.75;

/** Delays so every group's leader reaches the organ at the same moment (the slowest sets off first). */
function together(level: number, groups: AttackGroup[]): AttackGroup[] {
  const lead = Math.max(...groups.map((g) => arrivalOf(level, { ...g, delay: 0 })));
  return groups.map((g) => ({ ...g, delay: Math.min(ATTACK.maxDelay, Math.max(0, Math.round(lead - arrivalOf(level, { ...g, delay: 0 })))) }));
}

/** Shrinks the groups (the largest first) until the plan fits the rules and the share of the budget; null if it can't. */
function fit(level: number, groups: AttackGroup[]): AttackGroup[] | null {
  const cap = Math.floor(attackBudget(level) * PRESET_SHARE), gs = groups.map((g) => ({ ...g }));
  for (let i = 0; i < 200; i++) {
    const chk = checkPlan(level, gs);
    if (chk.ok && chk.cost <= cap) return gs;
    const big = gs.filter((g) => !isBoss(g.type) && g.count > 1).sort((a, b) => b.count * pathogenCost(b.type) - a.count * pathogenCost(a.type))[0];
    if (!big) return null;
    big.count--;
  }
  return null;
}

/** The ready-made plans for an organ (those its pathogens and budget allow). */
export function presetPlans(level: number): Preset[] {
  const types = attackTypesFor(level), vs = attackVessels(level).map((v) => v.id);
  if (!vs.length) return [];
  // bacteria the defender's IgG is least likely aimed at: not S. aureus (any IgG can aim at it) and not the organ's own
  const own = new Set<PathogenType>(['saureus', ...organBacteria(level)]);
  const bacteria = types.filter((t) => !!CONFIG.pathogens[t].taxon && !isBoss(t));
  const bacterium = bacteria.find((t) => !own.has(t)) ?? bacteria[0];
  const virus = types.includes('virus') ? 'virus' as PathogenType : undefined;
  const boss = types.find((t) => isBoss(t));
  // vessels by how quickly the organ is reached up them (the shortest first)
  const quick = [...vs].sort((a, b) => arrivalOf(level, { type: bacterium ?? 'virus', vessel: a, count: 1, delay: 0 }) - arrivalOf(level, { type: bacterium ?? 'virus', vessel: b, count: 1, delay: 0 }));
  const out: Preset[] = [];
  const add = (id: string, name: string, text: string, groups: AttackGroup[] | null) => {
    const g = groups && groups.length ? fit(level, groups) : null;
    if (g) out.push({ id, name, text, groups: g, cost: checkPlan(level, g).cost });
  };
  if (bacterium && vs.length >= 2)
    add('pincer', 'Timed pincer', 'Bacteria up the two quickest vessels, timed to reach the organ together: the defender can only send its white cell one way.',
      together(level, [{ type: bacterium, vessel: quick[0], count: 5, delay: 0 }, { type: bacterium, vessel: quick[1], count: 5, delay: 0 }]));
  if (virus)
    add('swarm', 'Virus swarm', 'A big group of viruses up the quickest vessel: from eight in a group they swarm, faster and shrugging off part of every hit.',
      [{ type: virus, vessel: quick[0], count: Math.min(ATTACK.maxCount, Math.floor(ATTACK.maxPerVessel / room(virus))), delay: 0 }]);
  if (boss && bacterium && vs.length >= 2)
    add('boss', 'Boss with an escort', 'A boss up one vessel, and bacteria up another timed to arrive with it, so the defence is split between them.',
      together(level, [{ type: boss, vessel: quick[1], count: 1, delay: 0 }, { type: bacterium, vessel: quick[0], count: 4, delay: 0 }]));
  if (vs.length >= 3)
    add('spread', 'A little everywhere', 'A few pathogens up every vessel, all arriving together: nothing is left quiet for the defender.',
      together(level, vs.slice(0, ATTACK.maxGroups).map((v, i) => ({ type: (virus && i % 2 ? virus : bacterium ?? virus) as PathogenType, vessel: v, count: virus && i % 2 ? 4 : 2, delay: 0 }))));
  return out;
}
