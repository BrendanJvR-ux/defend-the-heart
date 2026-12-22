// The Immune Research Laboratory, its pure side: what each research does at each rank in exact words, where it
// stands for a career (locked, available, affordable, purchased, at its maximum), each department's progress and tree,
// the standing research earns, the review of every permanent bonus in force, and what counts as a breakthrough.
// No DOM and no drawing: the page (labUi.ts) reads all of it from here, and the tests do too.
//
// The catalogue, the prices, the buying rules and the perks live in career.ts: the laboratory is the same shop the game
// always had, grown and given rooms. Nothing here changes a fight.
import { LEVELS } from './config';
import {
  UPGRADES, LAB, AFTER, NEEDS, DEPT_OF, DEPTS, DEPT_OPENS, deptOpen, deptNeeds, buyCheck, TRAIN, DMG_STEP, STANDARD_KIT, STAR_REWARDS, MASTERY_PERKS,
  masteredOrgan, starsOf, COSMETIC_IDS, ownsCosmetic, resetValue, type Career, type UpgradeId, type Dept,
} from './career';
import { DOCTRINES, DOCTRINE_IDS } from './doctrine';

/** A department that sells ranked research (the other two hold doctrines and the collection). */
export type ResearchDept = Exclude<Dept, 'doctrine' | 'collection'>;
export const RESEARCH_DEPTS: ResearchDept[] = ['antibody', 'cellular', 'organ', 'metabolic', 'advanced'];

export const DEPT_INFO: Record<Dept, { name: string; short: string; line: string }> = {
  antibody: { name: 'Antibody Engineering', short: 'Antibodies', line: 'The lymph nodes\' own craft: what each kind does best, and how hard, how fast and how far.' },
  cellular: { name: 'Cellular Immunity', short: 'Cells', line: 'The cells you send up the vessels: tougher, quicker, and waiting when the organ opens.' },
  organ: { name: 'Organ Resilience', short: 'Organ', line: 'What the organ itself can bear, and the medicine cabinet.' },
  metabolic: { name: 'Metabolic Research', short: 'Metabolism', line: 'Energy and gold: what an organ starts with, what a wave pays and what a win is worth.' },
  advanced: { name: 'Advanced Immunology', short: 'Advanced', line: 'Immune activation, and the fine work of evolving a node.' },
  doctrine: { name: 'Doctrines', short: 'Doctrines', line: 'Ways of fighting, each with its price. One is worn at a time.' },
  collection: { name: 'Specimen Collection', short: 'Collection', line: 'How the map looks, and what you have found. Nothing here changes a fight.' },
};

/** Research that takes effect when an organ starts (the rest works at once, in the organ being played too). */
export const AT_START: readonly UpgradeId[] = ['startEnergy', 'extraNode', 'headStart', 'veteran', 'marrow', 'reserve', 'repair', 'rally', 'second'];
/** Research about gold: it counts from the next organ that ends. */
const AT_PAYOUT: readonly UpgradeId[] = ['funding', 'perfect'];
/** When a research's effect begins, in words. */
export const whenLine = (id: UpgradeId) => (AT_START.includes(id) ? 'Takes effect from the next organ you start.' : AT_PAYOUT.includes(id) ? 'Counts from the next organ that ends.' : 'Works at once, in the organ you are playing too.');

/** A share as a percentage, to one decimal where it has one (0.075 → "7.5"). */
const pc = (x: number) => String(Math.round(x * 1000) / 10);
const s = (n: number) => (n === 1 ? '' : 's');

/** What holding `rank` ranks of a research gives, in words, with its numbers (rank 0: nothing yet). The numbers are
 *  the ones `perksOf` turns the ranks into, so the page cannot promise what the rules do not do. */
export function effectAt(id: UpgradeId, rank: number): string {
  const L = Math.max(0, Math.min(UPGRADES[id].prices.length, Math.floor(rank)));
  if (!L) return 'Not researched yet.';
  switch (id) {
    case 'dmg-igm': return `IgM fires ${pc(TRAIN.igmRate * L)}% faster.`;
    case 'dmg-igg': return `IgG hits what it is aimed at ${pc(TRAIN.iggAimed * L)}% harder.`;
    case 'dmg-iga': return `IgA's slow leaves ${pc(1 - TRAIN.igaSlow * L)}% of the speed it would, and lasts ${pc(TRAIN.igaTime * L)}% longer.`;
    case 'dmg-ige': return `IgE strikes ${pc(DMG_STEP * L)}% harder.`;
    case 'dmg-ifn': return `Interferon burns viruses ${pc(DMG_STEP * L)}% harder.`;
    case 'dmg-cmp': return `Complement's marks and hits are ${pc(DMG_STEP * L)}% stronger.`;
    case 'dmg-igd': return `Every IgD boosts ${pc(TRAIN.igdBoost * L)} point${s(L)} more.`;
    case 'cells': return `Cells cost ${10 * L}% less energy.`;
    case 'extraNode': return 'Every organ starts with one more IgM node placed.';
    case 'cheapFirst': return 'The first node of each build phase costs half.';
    case 'antibiotic': return 'Once a wave, one vessel can be treated with vancomycin or gentamicin.';
    case 'startEnergy': return `Every organ starts with ${10 * L} more energy.`;
    case 'headStart': return L >= 2 ? 'A mast cell and a neutrophil wait at the start of every organ.' : 'A mast cell waits at the start of every organ.';
    case 'whiteLevel': return `White cells fight ${10 * L}% harder and last ${10 * L}% longer.`;
    case 'veteran': return 'The free IgM node on every vessel starts at level 2.';
    case 'neutroEats': return 'A neutrophil engulfs two bacteria before it dies.';
    case 'mastBurst': return `Mast cells burst ${20 * L}% wider and harder.`;
    case 'abxDoses': return 'The antibiotics can be used twice a wave.';
    case 'broadSpectrum': return 'Each antibiotic works twice as well on the other kind of wall.';
    case 'igmSplash': return '30% of each IgM hit lands on every other pathogen close by on that vessel.';
    case 'igeLong': return 'IgE nodes last three waves, not two.';
    case 'tolerance': return `The cytokine storm and its warning start ${5 * L} points later.`;
    case 'inflammation': return `Nodes and cells hit ${5 * L}% harder while activation is heightened or storming.`;
    case 'affinity': return `Every lymph node hits ${pc(LAB.affinity * L)}% harder.`;
    case 'synthesis': return `IgM, IgG, IgA, IgE and complement fire ${pc(LAB.synthesis * L)}% faster.`;
    case 'recognition': return `Every lymph node reaches ${pc(LAB.recognition * L)}% further.`;
    case 'germinal': return `Lymph nodes cost ${pc(LAB.germinal * L)}% less energy to build.`;
    case 'memory': return `On an organ you have cleared before, every lymph node hits ${pc(LAB.memory * L)}% harder.`;
    case 'chemotaxis': return `Cells travel ${pc(LAB.chemotaxis * L)}% faster.`;
    case 'marrow': return `${L === 1 ? 'One more white cell waits' : `${LAB.marrow * L} more white cells wait`} at the start of every organ.`;
    case 'reserve': return `Every organ absorbs the first ${LAB.reserve * L} health a breach would take.`;
    case 'repair': return `${L === 1 ? 'Once' : L === 2 ? 'Twice' : `${L} times`} an organ, a wave with no health lost gives 1 back.`;
    case 'rally': return `The first time an organ falls to a third of its health, you gain ${LAB.rally} energy.`;
    case 'second': return 'Once an organ, the breach that would end it leaves it at 1 health.';
    case 'metabolism': return `Kills and cleared waves pay ${pc(LAB.metabolism * L)}% more energy.`;
    case 'funding': return `Campaign and endless organs pay ${pc(LAB.funding * L)}% more gold.`;
    case 'perfect': return `The flawless bonus is ${pc(LAB.perfect * L)}% bigger.`;
    case 'homeostasis': return `Immune activation settles ${pc(LAB.homeostasis * L)}% faster.`;
    case 'cytokines': return `Combinations and fevers raise immune activation ${pc(LAB.cytokines * L)}% more.`;
    case 'maturation': return `Evolving a lymph node costs ${pc(LAB.maturation * L)}% less energy.`;
  }
}
/** A research's effect at its last rank: the most it can ever give. */
export const effectMax = (id: UpgradeId) => effectAt(id, UPGRADES[id].prices.length);

// ── Where a research stands for a career ──
export type Standing = 'locked' | 'available' | 'affordable' | 'purchased' | 'max';
export interface Stand {
  state: Standing;
  /** Ranks held, and the most there are. */ rank: number; max: number;
  /** The next rank's price (0 at the maximum). */ price: number;
  /** Why it cannot be bought now ('' when it can). */ reason: string;
}
/** Where a research stands: at its maximum; locked (its department is closed, or what it grows from is missing);
 *  affordable (the next rank can be bought now); purchased (some held, the next not yet affordable); or available
 *  (open, none held, not yet affordable). */
export function standing(c: Career, id: UpgradeId): Stand {
  const max = UPGRADES[id].prices.length, rank = Math.min(max, c.bought[id] ?? 0), chk = buyCheck(c, id);
  if (rank >= max) return { state: 'max', rank, max, price: 0, reason: '' };
  const need = NEEDS[id], root = AFTER[id];
  const locked = !deptOpen(c, DEPT_OF[id]) || (need != null && !c.bought[need]) || (root != null && (c.bought[root.id] ?? 0) < root.rank);
  return { state: locked ? 'locked' : chk.ok ? 'affordable' : rank > 0 ? 'purchased' : 'available', rank, max, price: chk.price, reason: chk.ok ? '' : chk.reason };
}

/** The research a department sells, in the order of its tree. */
export const deptIds = (d: ResearchDept): UpgradeId[] => (Object.keys(TREE[d].at) as UpgradeId[]);

/** A department's progress: what is held of what there is (ranks, doctrines learnt, or cosmetics owned), whether it
 *  is open, and what it is waiting for if not. */
export function deptProgress(c: Career, d: Dept): { have: number; of: number; open: boolean; needs: string } {
  const open = deptOpen(c, d), needs = open ? '' : deptNeeds(d);
  if (d === 'doctrine') return { have: c.doctrine?.owned.length ?? 0, of: DOCTRINE_IDS.length, open, needs };
  if (d === 'collection') return { have: COSMETIC_IDS.filter((x) => ownsCosmetic(c, x)).length, of: COSMETIC_IDS.length, open, needs };
  let have = 0, of = 0;
  for (const id of deptIds(d)) { of += UPGRADES[id].prices.length; have += Math.min(UPGRADES[id].prices.length, c.bought[id] ?? 0); }
  return { have, of, open, needs };
}
/** All ranked research together: ranks held of all there are, and the gold still needed to hold every one. */
export function labProgress(c: Career): { have: number; of: number; share: number; toGo: number } {
  let have = 0, of = 0, toGo = 0;
  for (const d of RESEARCH_DEPTS) for (const id of deptIds(d)) {
    const P = UPGRADES[id].prices, n = Math.min(P.length, c.bought[id] ?? 0);
    of += P.length; have += n;
    for (let i = n; i < P.length; i++) toGo += P[i];
  }
  return { have, of, share: of ? have / of : 0, toGo };
}
/** The research within the career's gold now: its next rank can be bought. */
export const withinGold = (c: Career): UpgradeId[] => (Object.keys(UPGRADES) as UpgradeId[]).filter((id) => standing(c, id).state === 'affordable');
/** Departments that opened as the campaign went on and that the career has not looked into yet (for the "new"
 *  ribbon; the three open from the start are never news). */
export const newDepts = (c: Career): Dept[] => DEPTS.filter((d) => DEPT_OPENS[d] > 0 && deptOpen(c, d) && !(c.lab?.seen ?? []).includes(d));
/** Departments that would open at `organs` cleared and were closed at one fewer (for the end screen's news). */
export function deptsOpenedBy(before: Career, after: Career): Dept[] { return DEPTS.filter((d) => deptOpen(after, d) && !deptOpen(before, d)); }

// ── Standing: a title the research earns (for show only) ──
export const TITLES: { at: number; title: string }[] = [
  { at: 0, title: 'Laboratory Assistant' },
  { at: 0.1, title: 'Research Student' },
  { at: 0.25, title: 'Research Fellow' },
  { at: 0.5, title: 'Senior Immunologist' },
  { at: 0.75, title: 'Professor of Immunology' },
  { at: 1, title: 'Director of the Laboratory' },
];
/** The title a career's research has earned, and the next one with the ranks it still needs. */
export function titleOf(c: Career): { title: string; next?: { title: string; ranks: number } } {
  const p = labProgress(c), i = TITLES.reduce((k, t, j) => (p.share >= t.at ? j : k), 0), nx = TITLES[i + 1];
  return { title: TITLES[i].title, ...(nx ? { next: { title: nx.title, ranks: Math.max(1, Math.ceil(nx.at * p.of) - p.have) } } : {}) };
}

// ── The tree: where each research sits in its department (column, row), and what joins what ──
export interface Tree { cols: number; rows: number; at: Partial<Record<UpgradeId, [number, number]>>; caps: [number, number, string][] }
export const TREE: Record<ResearchDept, Tree> = {
  antibody: { cols: 7, rows: 3, caps: [[1, 1, 'Node training · fifteen ranks each'], [1, 2, 'The affinity line'], [5, 2, 'Germinal centres'], [1, 3, 'Node variants']],
    at: { 'dmg-igm': [1, 1], 'dmg-igg': [2, 1], 'dmg-iga': [3, 1], 'dmg-ige': [4, 1], 'dmg-ifn': [5, 1], 'dmg-cmp': [6, 1], 'dmg-igd': [7, 1],
      affinity: [1, 2], synthesis: [2, 2], recognition: [3, 2], germinal: [5, 2], memory: [6, 2], igmSplash: [1, 3], igeLong: [2, 3] } },
  cellular: { cols: 5, rows: 2, caps: [[1, 1, 'The cells themselves'], [1, 2, 'Movement and marrow']],
    at: { whiteLevel: [1, 1], cells: [2, 1], headStart: [3, 1], neutroEats: [4, 1], mastBurst: [5, 1], chemotaxis: [1, 2], marrow: [2, 2] } },
  organ: { cols: 6, rows: 2, caps: [[1, 1, 'The organ\'s own aid'], [4, 1, 'The medicine cabinet'], [6, 1, 'Tolerance']],
    at: { reserve: [1, 1], repair: [2, 1], second: [3, 1], rally: [2, 2], antibiotic: [4, 1], abxDoses: [5, 1], broadSpectrum: [5, 2], tolerance: [6, 1] } },
  metabolic: { cols: 7, rows: 1, caps: [[1, 1, 'Energy and gold'], [4, 1, 'A stronger start']],
    at: { metabolism: [1, 1], funding: [2, 1], perfect: [3, 1], startEnergy: [4, 1], cheapFirst: [5, 1], extraNode: [6, 1], veteran: [7, 1] } },
  advanced: { cols: 4, rows: 1, caps: [[1, 1, 'Immune activation'], [3, 1, 'Evolution'], [4, 1, 'Drive']],
    at: { homeostasis: [1, 1], cytokines: [2, 1], maturation: [3, 1], inflammation: [4, 1] } },
};
/** Shorter names for the tree's small labels, where the full one would not fit two lines (the panel beside the tree
 *  and the screen reader's label give the full name). */
export const TREE_NAME: Partial<Record<UpgradeId, string>> = { germinal: 'Germinal centres', perfect: 'Perfect defence', synthesis: 'Rapid synthesis', extraNode: 'Starting node' };
/** The joins of a department's tree: each research that grows from another, with the rank of it that is needed. */
export function linksOf(d: ResearchDept): { from: UpgradeId; to: UpgradeId; rank: number }[] {
  const out: { from: UpgradeId; to: UpgradeId; rank: number }[] = [];
  for (const to of deptIds(d)) {
    const a = AFTER[to], n = NEEDS[to];
    if (a) out.push({ from: a.id, to, rank: a.rank });
    else if (n) out.push({ from: n, to, rank: 1 });
  }
  return out;
}
/** Is a join's condition met (the research it leads to is open to buy, or held)? */
export const linkLit = (c: Career, l: { from: UpgradeId; rank: number }) => (c.bought[l.from] ?? 0) >= l.rank;

// ── Every permanent bonus in force, in one list ──
export interface BonusLine { group: string; name: string; text: string }
const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV'];
export const roman = (n: number) => ROMAN[n] ?? String(n);
/** Everything permanent the career holds that changes a game: research by department, the doctrine worn, star rewards
 *  and organ mastery. (The shared challenges are played with the standard kit instead: `kitLines`.) */
export function bonusLines(c: Career, seals: Record<string, string[]> = {}): BonusLine[] {
  const out: BonusLine[] = [];
  for (const d of RESEARCH_DEPTS) for (const id of deptIds(d)) {
    const n = Math.min(UPGRADES[id].prices.length, c.bought[id] ?? 0);
    if (n) out.push({ group: DEPT_INFO[d].name, name: `${UPGRADES[id].name}${UPGRADES[id].prices.length > 1 ? ` ${roman(n)}` : ''}`, text: effectAt(id, n) });
  }
  const worn = c.doctrine?.worn;
  if (worn && c.doctrine!.owned.includes(worn)) out.push({ group: 'Doctrine', name: DOCTRINES[worn].name, text: `${DOCTRINES[worn].gain} ${DOCTRINES[worn].cost}` });
  const stars = starsOf(c);
  for (const r of STAR_REWARDS) if (stars >= r.stars) out.push({ group: 'Stars', name: `${r.stars} ★`, text: r.text });
  for (const L of LEVELS) if (masteredOrgan(seals, L.id) && MASTERY_PERKS[L.id]) out.push({ group: 'Organ mastery', name: L.organ, text: MASTERY_PERKS[L.id] });
  return out;
}
/** The standard research kit, as a list of what it holds (the shared challenges' cards show it). */
export function kitLines(): string[] {
  return (Object.entries(STANDARD_KIT) as [UpgradeId, number][]).map(([id, n]) => `${UPGRADES[id].name}${UPGRADES[id].prices.length > 1 ? ` ${roman(n)}` : ''}`);
}

// ── Breakthroughs: the purchases worth a page of the journal ──
export interface Breakthrough { kind: 'research' | 'department'; title: string; line: string; dept: ResearchDept }
/** The price from which a purchase asks to be confirmed. */
export const CONFIRM_FROM = 500;
/** Is the purchase just made (the career already holds it) a breakthrough? A department completed is; so is a
 *  research brought to its maximum when that last step was a dear one (from `CONFIRM_FROM` gold), or the single
 *  step of a research that has only one. */
export function breakthrough(c: Career, id: UpgradeId): Breakthrough | null {
  const d = DEPT_OF[id], P = UPGRADES[id].prices, n = c.bought[id] ?? 0;
  const p = deptProgress(c, d);
  if (p.have >= p.of) return { kind: 'department', title: `${DEPT_INFO[d].name}: complete`, line: 'Every line of this department\'s research is finished. The seal on its door is gold.', dept: d };
  if (n >= P.length && (P.length === 1 ? P[0] >= 300 : P[P.length - 1] >= CONFIRM_FROM)) return { kind: 'research', title: UPGRADES[id].name, line: effectMax(id), dept: d };
  return null;
}
/** What a reset of a department would do, in words (the refund policy, stated before it is used). */
export function resetLine(c: Career, d: ResearchDept): string {
  const v = resetValue(c, d);
  return v.ranks ? `Hand back ${v.ranks} rank${s(v.ranks)} for ${v.gold} gold: three quarters of what they cost today.` : 'Nothing here to hand back yet.';
}
