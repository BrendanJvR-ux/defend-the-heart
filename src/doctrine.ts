// Doctrines: the laboratory's specialisations. Each is a way of fighting with a real price: it makes one thing
// better and another worse, through numbers the rules already read (the perks). One is worn at a time; it is fixed
// when an organ's game starts and changes from the next organ started. Pure: only the numbers and the words.
//
// Nothing here is in CONFIG, so the rules stamp of old replays is unchanged; a game's perks carry the doctrine's
// effect as plain numbers, and its id for the page to name it.
import type { Perks } from './career';

export type DoctrineId = 'citadel' | 'web' | 'executioner' | 'calamity' | 'army' | 'fortress' | 'glass' | 'rapid' | 'efficient' | 'laststand';

const r3 = (x: number) => Math.round(x * 1000) / 1000;

export interface Doctrine {
  name: string;
  /** One line in its own voice. */ motto: string;
  /** What it gives, and what it costs: both stated with their numbers. */ gain: string; cost: string;
  /** Gold to learn it (once; wearing and changing are free). */ price: number;
  /** Its effect on a game's perks (in place). */ apply: (p: Perks) => void;
}

/** The numbers each doctrine works with (the texts below are built from them, so they cannot drift apart). */
export const DOCTRINE_NUMBERS = {
  citadel: { igmRate: 0.1, cells: 0.2 },
  web: { slow: 0.25, reach: 0.04 },
  executioner: { aimed: 0.25, igmRate: 0.06 },
  calamity: { ige: 0.2, storm: 8 },
  army: { cellLevels: 2, speed: 0.15, nodeCost: 0.08 },
  fortress: { reserve: 2, income: 0.1 },
  glass: { dmg: 0.12 },
  rapid: { rate: 0.08, levelCost: 0.2 },
  efficient: { income: 0.08, energy: 20, dmg: 0.05 },
  laststand: { second: 1, hp: 0.03 },
} as const;
const N = DOCTRINE_NUMBERS, pc = (x: number) => `${Math.round(x * 100)}%`;
const allDmg = (p: Perks, k: number) => { for (const t of Object.keys(p.dmg) as (keyof Perks['dmg'])[]) p.dmg[t] = r3(p.dmg[t] * k); };

export const DOCTRINES: Record<DoctrineId, Doctrine> = {
  citadel: { name: 'The Citadel Doctrine', motto: 'Hold the wall and the wall holds you.', price: 250,
    gain: `IgM nodes fire ${pc(N.citadel.igmRate)} faster.`, cost: `White cells fight and last ${pc(N.citadel.cells)} less.`,
    apply: (p) => { p.rate = { ...p.rate, igm: r3((p.rate?.igm ?? 1) * (1 + N.citadel.igmRate)) }; p.whiteBoost = r3((p.whiteBoost ?? 1) * (1 - N.citadel.cells)); } },
  web: { name: 'The Widow\'s Web', motto: 'Nothing hurried ever got away.', price: 250,
    gain: `IgA's slows last ${pc(N.web.slow)} longer.`, cost: `Every lymph node reaches ${pc(N.web.reach)} less far.`,
    apply: (p) => { p.slowTime = r3((p.slowTime ?? 1) * (1 + N.web.slow)); p.range = r3((p.range ?? 1) * (1 - N.web.reach)); } },
  executioner: { name: 'The Executioner', motto: 'One name on the list at a time.', price: 400,
    gain: `IgG hits what it is aimed at ${pc(N.executioner.aimed)} harder.`, cost: `IgM nodes fire ${pc(N.executioner.igmRate)} slower.`,
    apply: (p) => { p.iggAimed = r3((p.iggAimed ?? 1) * (1 + N.executioner.aimed)); p.rate = { ...p.rate, igm: r3((p.rate?.igm ?? 1) * (1 - N.executioner.igmRate)) }; } },
  calamity: { name: 'Controlled Calamity', motto: 'A little too much, on purpose.', price: 400,
    gain: `IgE strikes ${pc(N.calamity.ige)} harder.`, cost: `The cytokine storm, and its warning, start ${N.calamity.storm} points of immune activation sooner.`,
    apply: (p) => { p.dmg.ige = r3(p.dmg.ige * (1 + N.calamity.ige)); p.stormLater = (p.stormLater ?? 0) - N.calamity.storm; } },
  army: { name: 'The Cellular Army', motto: 'Send everyone.', price: 500,
    gain: `Cells cost ${N.army.cellLevels * 10}% less energy and travel ${pc(N.army.speed)} faster.`, cost: `Lymph nodes cost ${pc(N.army.nodeCost)} more to build.`,
    apply: (p) => { p.cheapCells = (p.cheapCells ?? 0) + N.army.cellLevels; p.cellSpeed = r3((p.cellSpeed ?? 1) * (1 + N.army.speed)); p.nodeCost = r3((p.nodeCost ?? 1) * (1 + N.army.nodeCost)); } },
  fortress: { name: 'Fortress Body', motto: 'Let them knock.', price: 600,
    gain: `Every organ absorbs ${N.fortress.reserve} more of the health that breaches would take.`, cost: `Kills and cleared waves pay ${pc(N.fortress.income)} less energy.`,
    apply: (p) => { p.reserve = (p.reserve ?? 0) + N.fortress.reserve; p.income = r3((p.income ?? 1) * (1 - N.fortress.income)); } },
  glass: { name: 'Glass Cannon', motto: 'Hit first. There is no second.', price: 600,
    gain: `Every lymph node hits ${pc(N.glass.dmg)} harder.`, cost: 'No free white cell each wave, and the organ has no reserve and no tissue repair.',
    apply: (p) => { allDmg(p, 1 + N.glass.dmg); p.noFreeWhite = true; delete p.reserve; delete p.mend; } },
  rapid: { name: 'Rapid Response', motto: 'Be early; be done.', price: 500,
    gain: `Every lymph node fires ${pc(N.rapid.rate)} faster.`, cost: `Evolving a node costs ${pc(N.rapid.levelCost)} more energy.`,
    apply: (p) => { p.cooldown = r3((p.cooldown ?? 1) / (1 + N.rapid.rate)); p.levelCost = r3((p.levelCost ?? 1) * (1 + N.rapid.levelCost)); } },
  efficient: { name: 'The Efficient System', motto: 'Waste nothing, least of all effort.', price: 750,
    gain: `Kills and cleared waves pay ${pc(N.efficient.income)} more energy, and every organ starts with ${N.efficient.energy} more.`, cost: `Every lymph node hits ${pc(N.efficient.dmg)} less hard.`,
    apply: (p) => { p.income = r3((p.income ?? 1) * (1 + N.efficient.income)); p.startEnergy = (p.startEnergy ?? 0) + N.efficient.energy; allDmg(p, 1 - N.efficient.dmg); } },
  laststand: { name: 'The Last Stand', motto: 'Not yet.', price: 1000,
    gain: 'One more second chance on every organ: the breach that would end it leaves it at 1 health.', cost: `Every pathogen has ${pc(N.laststand.hp)} more health.`,
    apply: (p) => { p.second = (p.second ?? 0) + N.laststand.second; p.pathogenHp = r3((p.pathogenHp ?? 1) * (1 + N.laststand.hp)); } },
};
export const DOCTRINE_IDS = Object.keys(DOCTRINES) as DoctrineId[];
export const isDoctrine = (x: unknown): x is DoctrineId => typeof x === 'string' && Object.prototype.hasOwnProperty.call(DOCTRINES, x);

/** A game's perks under a doctrine (in place; no doctrine: as they are). The id stays on the perks so the page can
 *  name it and a purchase made mid-organ keeps the doctrine the organ began with. */
export function applyDoctrine(p: Perks, id: DoctrineId | null | undefined): Perks {
  if (!id || !isDoctrine(id)) { delete p.doctrine; return p; }
  DOCTRINES[id].apply(p);
  p.doctrine = id;
  return p;
}
