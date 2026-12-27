// What to try next after an organ is lost, read from what actually happened in it: where the damage came in and what
// did it (sim.ts leakSummary), how thinly that vessel was guarded, energy and cells left unused, a fever never
// raised, a cytokine storm's cost, IgG nodes aimed at the wrong bacterium. Pure, so it is tested; main.ts shows it.
import { CONFIG, type BacteriumType, type VesselId } from './config';
import { leakSummary, nodeCost, nodeLevel, feverCost, UNITS, unitName, type Spawn, type State } from './sim';

export interface Tip { id: string; text: string }

/** Up to `max` recommendations, the most telling first. `entryOf`: the vessel a route belongs to (branches count
 *  for their vessel); `vesselName`: its name; `feverOpen`: Fever is offered on this organ. */
export function defeatTips(s: State, entryOf: (v: VesselId) => VesselId, vesselName: (v: VesselId) => string, feverOpen = true, max = 3): Tip[] {
  const out: Tip[] = [], sum = leakSummary(s);
  if (sum) out.push({ id: 'leak', text: sum.advice });
  // the vessel the damage came up, against the best-guarded one
  if (sum?.kind === 'leak') {
    const on = (v: VesselId) => s.nodes.filter((n) => entryOf(n.vessel) === v && !n.off).length;
    const v = entryOf(sum.vessel), here = on(v), counts = [...new Set(s.nodes.map((n) => entryOf(n.vessel)))].map((x) => [x, on(x)] as const);
    const best = counts.sort((a, b) => b[1] - a[1])[0];
    if (best && best[0] !== v && best[1] >= here + 2)
      out.push({ id: 'thin', text: `The ${vesselName(v).toLowerCase()} had ${here || 'no'} node${here === 1 ? '' : 's'} to the ${vesselName(best[0]).toLowerCase()}'s ${best[1]}: build where the damage comes in.` });
    else if (!here) out.push({ id: 'thin', text: `Nothing guarded the ${vesselName(v).toLowerCase()}: put a node beside it, as far out as you can.` });
  }
  // IgG nodes aimed at a bacterium other than the one that did the harm
  if (sum?.kind === 'leak') {
    const sp = CONFIG.pathogens[sum.type].taxon?.species as BacteriumType | undefined;
    const igg = s.nodes.filter((n) => n.type === 'igg');
    if (sp && igg.length && igg.every((n) => !n.targets.includes(sp)))
      out.push({ id: 'aim', text: `None of your ${igg.length} IgG node${igg.length === 1 ? ' was' : 's were'} aimed at ${CONFIG.pathogens[sp].plural}: click one between waves to aim it.` });
  }
  // energy left in the bank
  const cheapest = Math.min(...(['igm', 'iga', 'igg'] as const).map((t) => nodeCost(s, t)));
  if (s.energy >= cheapest * 2) out.push({ id: 'energy', text: `You lost with ${Math.floor(s.energy)} energy unspent: ${Math.floor(s.energy / cheapest)} more nodes. Spend it between waves, or on cells during one.` });
  // cells still waiting
  const waiting = UNITS.filter((u) => s.stock[u] > 0);
  const lone = waiting.length === 1 && s.stock[waiting[0]] === 1;
  if (waiting.length) out.push({ id: 'cells', text: `${waiting.map((u) => `${s.stock[u]} ${unitName(u).toLowerCase()}${s.stock[u] === 1 ? '' : 's'}`).join(' and ')} ${lone ? 'was' : 'were'} still waiting: send ${lone ? 'it' : 'them'} up the vessel taking damage.` });
  // a fever never raised
  if (feverOpen && !s.feverUsed && !s.attack) out.push({ id: 'fever', text: `Fever was never raised: once an organ, for ${feverCost(s)} health, every pathogen slows and burns for a few seconds. Save it for the wave that gets away from you.` });
  // the cytokine storm's cost
  const storm = s.stats.stormLoss ?? 0;
  if (storm >= 2) out.push({ id: 'storm', text: `The cytokine storm cost ${storm} health: when the meter nears the red line, hold back a combination and let it fall.` });
  return out.slice(0, max);
}

// ── The tips before the heart's waves: what each asks for, read against what stands on the map ──
export type HeartTipId = 'heart3' | 'heart4' | 'heart5' | 'heart6';
/** The words of one of the heart's tips, and whether what it asks for is done already (it then goes, or never comes).
 *  `coming`: the pathogens of the wave to come; `evolve`: how a node is made to evolve, and the game paused. */
export function heartTip(id: HeartTipId, s: State, coming: readonly Spawn[], entryOf: (v: VesselId) => VesselId, vesselName: (v: VesselId) => string, pauseKey = 'Space'): { body: string; done: boolean } {
  /** The vessels the wave's bacteria come up, or its viruses. */
  const up = (bacteria: boolean) => [...new Set(coming.filter((x) => !!CONFIG.pathogens[x.type].taxon === bacteria).map((x) => entryOf(x.vessel)))];
  const by = (v: VesselId) => `the ${vesselName(v).toLowerCase()}`, either = (vs: VesselId[]) => (vs.length ? vs.map(by).join(' or ') : 'a vessel they come up');
  const iga = s.nodes.filter((n) => n.type === 'iga').map((n) => entryOf(n.vessel)), igg = s.nodes.filter((n) => n.type === 'igg');
  if (id === 'heart3') {
    const to = up(false), price = CONFIG.nodes.iga.cost;
    return { done: iga.some((v) => to.includes(v)), body: iga.length
      ? `Fast viruses next, up ${either(to)}. Your IgA stands beside another vessel, where it cannot slow them: put one (${price} energy) beside theirs.`
      : `Fast viruses next. An IgA (${price} energy) is quick and light, and every hit slows what it strikes, so your other nodes can land theirs. Put one beside ${either(to)}, where the viruses come in.` };
  }
  if (id === 'heart4') return { done: s.nodes.some((n) => nodeLevel(n) > 1),
    body: `Two fronts this time. Energy is short and crowded nodes grow weak, so make the ones you have stronger: click one and Evolve (a gold arrow marks the ones you can afford). Press Pause (or press ${pauseKey}) whenever you need to think.` };
  if (id === 'heart5') return { done: igg.some((n) => n.targets.includes('saureus')), body: igg.length
    ? 'Your IgG is the sniper, but it is aimed at another bacterium: click it and re-aim it at staph, which it then hits twice as hard as an IgM. Staph\'s trick: a clot shield halves its first 2 antibody hits.'
    : `Place an IgG (${CONFIG.nodes.igg.cost} energy), the sniper, and aim it at staph: it hits staph twice as hard as an IgM, other bacteria half as hard, and barely touches viruses. Staph's trick: a clot shield halves its first 2 antibody hits.` };
  // (where the capsules come, for only a combination opens those)
  const caps = [...new Set(coming.filter((x) => x.capsule).map((x) => entryOf(x.vessel)))], to = caps.length ? caps : up(true), net = iga.find((v) => to.includes(v));
  return { done: (s.stats.sent?.neutrophil ?? 0) > 0,
    body: `A new cell beside the map: the neutrophil, the devourer (${CONFIG.cells.neutrophil.energy} energy). Sent up a vessel, it engulfs the first bacterium there, but slips off capsules. ${net
      ? `Up ${by(net)}, where your IgA stands, it casts Immune Nets: three at a time, capsules too.` : `With an IgA beside ${either(to)}, it casts Immune Nets there: three at a time, capsules too.`}` };
}
