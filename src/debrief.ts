// The debrief: what an organ's end screen says about the run just played, and the one research it recommends for the
// weakness the game really showed. Everything is read from the game's own records (health lost by pathogen kind, the
// storm's cost, cells lost, kills by node, sites left empty); nothing is guessed, and when the records show no
// weakness it says what worked instead. Pure: main.ts draws it.
import { CONFIG, LEVELS, NODE_TYPES, type NodeType, type PathogenType, type VesselId } from './config';
import { nodeCost, isVirus, unguarded, type State } from './sim';
import { UPGRADES, AFTER, NEEDS, DEPT_OF, deptOpen, type Career, type UpgradeId } from './career';
import { standing, effectAt, type Stand } from './lab';
import { fullNameOf } from './evolution';
import * as M from './level';
import { plural } from './text';

/** What the run showed, in one sentence, and the research that answers it (the first of `want` that can be had). */
export interface Finding { id: 'storm' | 'viruses' | 'bacterium' | 'boss' | 'cells' | 'resources' | 'breaches' | 'flawless' | 'strength'; said: string; want: UpgradeId[] }
export interface Advice {
  id: UpgradeId; stand: Stand;
  /** What its next rank does, in the laboratory's own words. */ next: string;
  /** Recommended as the way to this one, which the finding really wants but which needs it first. */ toward?: UpgradeId;
}
export interface Debrief {
  /** The node with the most kills. */ tower: { name: string; kills: number; vessel: VesselId } | null;
  /** The node that dealt the most damage (it need not be the same one). */ damage: { name: string; dealt: number; vessel: VesselId } | null;
  /** The longest chain of kills. */ combo: number;
  /** The kind that cost the organ the most health. */ danger: { type: PathogenType; name: string; health: number } | null;
  finding: Finding | null;
  advice: Advice | null;
}

const sum = (xs: (number | undefined)[]) => xs.reduce<number>((a, n) => a + (n ?? 0), 0);
const kindName = (t: PathogenType) => { const st = CONFIG.pathogens[t]; return st.taxon ? CONFIG.pathogens[st.taxon.species].plural : st.name; };

/** Every reading of the run that holds, the gravest first. */
export function findings(s: State): Finding[] {
  const st = s.stats, L = LEVELS[s.level], out: Finding[] = [];
  const byType = Object.entries(s.leaks.byType) as [PathogenType, number][], leaked = sum(byType.map(([, n]) => n));
  const lost = sum(st.waveLoss), storm = st.stormLoss ?? 0, won = s.phase === 'victory';
  const [top, topCost] = [...byType].sort((a, b) => b[1] - a[1])[0] ?? [undefined, 0];
  // the storm: the defence's own heat did a real share of the harm
  if (storm >= 2 && storm >= lost * 0.25) out.push({ id: 'storm', said: `The cytokine storm cost ${storm} health: your own immune activation ran too hot.`, want: ['tolerance', 'homeostasis'] });
  // what got through, by what it was (a kind counts when it cost 2 health or more and was the worst of them)
  if (top && topCost >= 2) {
    const P = CONFIG.pathogens[top], of = `${topCost} of the ${leaked} health lost to breaches`;
    if (P.boss) out.push({ id: 'boss', said: `${P.name} did the damage: ${of}.`, want: ['dmg-ige', 'dmg-igm', 'affinity'] });
    else if (P.taxon) out.push({ id: 'bacterium', said: `${kindName(top)} kept getting through: ${of}. An IgG aimed at a bacterium hits it twice as hard.`, want: ['dmg-igg', 'affinity'] });
    else if (isVirus(top)) out.push({ id: 'viruses', said: `Your defence struggled against fast-moving viruses: ${of}.`, want: ['affinity', 'dmg-iga', 'dmg-igm'] });
  }
  // the cells: several died or were turned
  const cellsDown = (st.cellsLost ?? 0) + st.infections;
  if (cellsDown >= 3) out.push({ id: 'cells', said: `Your immune cells struggled to survive: ${plural(st.cellsLost ?? 0, 'white cell')} lost${st.infections ? `, ${st.infections} taken over` : ''}.`, want: ['whiteLevel', 'chemotaxis', 'cells'] });
  // resources: the organ fell (or nearly) with sites standing empty and not the energy to fill one
  // (a vessel is guarded once something reaches it: src/sim.ts)
  const bare = unguarded(s), cheapest = Math.min(...NODE_TYPES.filter((t) => (CONFIG.nodes[t].from ?? 0) <= s.level).map((t) => nodeCost(s, t)));
  if ((!won || s.heartHp <= L.hp * 0.35) && bare.length >= 1 && s.energy < cheapest)
    out.push({ id: 'resources', said: `Your defence lacked resources: ${bare.length === 1 ? `nothing guarded the ${M.entryDef(bare[0]).name.toLowerCase()}` : `${bare.length} vessels stood unguarded`}, with not the energy for one more node.`, want: ['startEnergy', 'metabolism', 'germinal', 'cheapFirst'] });
  // breaches in general: a real share of the organ's health went to them
  if (leaked >= 2 && (!won || leaked >= L.hp * 0.35)) out.push({ id: 'breaches', said: `Breaches took ${leaked} of the ${L.organ.toLowerCase()}'s ${L.hp} health.`, want: ['reserve', 'repair', 'second', 'affinity'] });
  // nothing got through at all
  const kills = st.nodeKills ?? {}, best = [...NODE_TYPES].filter((t) => kills[t]).sort((a, b) => (kills[b] ?? 0) - (kills[a] ?? 0))[0];
  if (won && !lost) out.push({ id: 'flawless', said: 'Nothing got through: a flawless defence.', want: ['perfect', 'funding', ...(best ? [`dmg-${best}` as UpgradeId] : []), 'affinity'] });
  // and what did the work, when there is no weakness to answer (or none that research can)
  if (best) out.push({ id: 'strength', said: `Your ${CONFIG.nodes[best].short} nodes did the most work: ${plural(kills[best] ?? 0, 'kill')}.`, want: [`dmg-${best}` as UpgradeId, 'affinity'] });
  return out;
}

/** The research to recommend for a list of wishes: the first that is not finished and whose department is open; one
 *  that needs another first gives that other, as the way to it. */
export function adviceFor(c: Career, want: UpgradeId[]): Advice | null {
  for (const wish of want) {
    let id: UpgradeId = wish, toward: UpgradeId | undefined;
    for (let hop = 0; hop < 4; hop++) {
      if (!UPGRADES[id] || !deptOpen(c, DEPT_OF[id])) break;
      const st = standing(c, id);
      if (st.state === 'max') break;
      if (st.state !== 'locked') return { id, stand: st, next: effectAt(id, st.rank + 1), ...(toward ? { toward } : {}) };
      const root = AFTER[id]?.id ?? NEEDS[id];
      if (!root) break;
      toward = toward ?? wish; id = root;
    }
  }
  return null;
}

/** The debrief of the organ just ended. */
export function debriefOf(c: Career, s: State): Debrief {
  const top = [...s.nodes].filter((n) => (n.kills ?? 0) > 0).sort((a, b) => (b.kills ?? 0) - (a.kills ?? 0))[0];
  const hard = [...s.nodes].filter((n) => (n.dealt ?? 0) >= 1).sort((a, b) => (b.dealt ?? 0) - (a.dealt ?? 0))[0];
  const byType = (Object.entries(s.leaks.byType) as [PathogenType, number][]).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1])[0];
  const all = findings(s);
  let finding: Finding | null = null, advice: Advice | null = null;
  for (const f of all) { const a = adviceFor(c, f.want); if (a) { finding = f; advice = a; break; } }
  return {
    tower: top ? { name: fullNameOf(top), kills: top.kills ?? 0, vessel: top.vessel } : null,
    damage: hard ? { name: fullNameOf(hard), dealt: Math.round(hard.dealt ?? 0), vessel: hard.vessel } : null,
    combo: s.stats.bestCombo ?? 0,
    danger: byType ? { type: byType[0], name: kindName(byType[0]), health: byType[1] } : null,
    finding: finding ?? all[0] ?? null,
    advice,
  };
}
/** Which kind of node a research trains, if it is a training (for the page's picture of it). */
export const trainedKind = (id: UpgradeId): NodeType | null => (id.startsWith('dmg-') ? (id.slice(4) as NodeType) : null);
