// The career: gold, purchases, organs cleared and the game in progress, saved in one versioned
// localStorage entry. No DOM here, so it is tested directly; the store is passed in.
import { CONFIG, LEVELS, BACTERIA, DIFFICULTIES, NODE_TYPES, type BacteriumType, type Difficulty, type NodeType, type PathogenType, type VesselId } from './config';
import { challengeGold } from './experiments';
import { adaptAfter, stageNotBegun, type State, type RunStats, type Unit, type Priority, type Aid } from './sim';
import { applyDoctrine, isDoctrine, DOCTRINES, type DoctrineId } from './doctrine';
import { safeGet, safeSet, type KV } from './store';

/** Things gold can buy (Stage 3 prices them). */
export type UpgradeId =
  | 'dmg-igm' | 'dmg-igg' | 'dmg-iga' | 'dmg-ige' | 'dmg-ifn' | 'dmg-cmp' | 'dmg-igd'
  | 'cells' | 'extraNode' | 'cheapFirst' | 'antibiotic'
  | 'startEnergy' | 'headStart' | 'veteran' | 'whiteLevel'
  | 'neutroEats' | 'mastBurst' | 'abxDoses' | 'broadSpectrum'
  | 'igmSplash' | 'igeLong'
  | 'tolerance' | 'inflammation'
  // ── research added with the Immune Research Laboratory (LAB_IDS) ──
  | 'affinity' | 'synthesis' | 'recognition' | 'germinal' | 'memory'
  | 'chemotaxis' | 'marrow'
  | 'reserve' | 'repair' | 'rally' | 'second'
  | 'metabolism' | 'funding' | 'perfect'
  | 'homeostasis' | 'cytokines' | 'maturation';

/** Node training: each kind's own ability, 15 levels (the last five a long-term goal). Permanent, and apart from
 *  levelling a node up during an organ. (The ids keep their old "dmg-" names, so saves keep what was bought.) */
export const DMG_STEP = 0.05;
/** Per level of training: IgM fires faster, IgG hits what it is aimed at harder, IgA slows harder and longer, IgE,
 *  interferon and complement grow stronger, IgD boosts more. */
export const TRAIN = { igmRate: 0.05, iggAimed: 0.06, igaSlow: 0.025, igaTime: 0.04, igdBoost: 0.01 };
const DMG_PRICES = [20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 1000, 1500, 2000, 3000, 4000];

/** What one rank of each of the laboratory's research gives (a share, or a count). Outside CONFIG, so the rules
 *  stamp of old replays is unchanged: a game's perks carry the effect as plain numbers. Every one is modest by
 *  design: the campaign is balanced against the older training, and none of this is needed to finish it. */
export const LAB = {
  affinity: 0.02, synthesis: 0.015, recognition: 0.02, germinal: 0.02, memory: 0.04,
  chemotaxis: 0.05, marrow: 1,
  reserve: 1, repair: 1, rally: 30, second: 1,
  metabolism: 0.02, funding: 0.03, perfect: 0.25,
  homeostasis: 0.1, cytokines: 0.08, maturation: 0.03,
} as const;
/** Price ladders for the new research, in gold: the brief's provisional prices, kept after being tried against what
 *  an organ really pays (tests/balance/economyProbe.ts, 18 simulated careers a row). A first clear pays about 250
 *  gold (the heart) rising to about 1,300 to 1,450 (the eye), and a whole campaign 8,500 to 9,800: so the first two
 *  ranks of a common line are bought after one organ, a whole common line (440) after two, and all the new research
 *  together (14,560) is more than one campaign can buy. Two steeper ladders for the upper ranks were tried
 *  (LAB_PRICES_TRY in tests/balance/economy.ts): the careers that finish fell from 15 of 18 to 7 and to 9 for the
 *  buyer who mixes old and new research, and from 18 to 15 for the cheapest-first buyer under the second, because
 *  gold saved for a dear rank is gold not spent on the cheap ones that win organs. They were not adopted.
 *  A reset refunds a share of every price as it stands today (`RESET_REFUND`), not of what was paid, which the save
 *  has never recorded. For the older training that has already differed once: on 9 December 2026 (commit 963ed3a)
 *  every price above 150 gold was raised by half, so a rank bought before then returns up to 112.5% of the gold paid
 *  for it (75% of a price half as large again), once: buying it again costs today's price, so nothing can be made by
 *  going round. Do not raise a price here after release without deciding what a refund should then be. */
export const LAB_PRICES = { common: [15, 35, 70, 120, 200], specialised: [50, 100, 200, 350, 550], advanced: [150, 350, 750] };
const pct = (x: number) => `${Math.round(x * 1000) / 10}%`;

/** The shop: what each upgrade is called, does and costs per level. IgG targets are not sold: S. aureus is always
 *  there, and any other is borrowed for one organ with energy. */
export const UPGRADES: Record<UpgradeId, { name: string; blurb: string; prices: number[] }> = {
  'dmg-igm': { name: 'IgM rapid fire', blurb: 'The all-rounder fires 5% faster, every IgM node, per rank.', prices: DMG_PRICES },
  'dmg-igg': { name: 'IgG precision', blurb: 'The sniper hits the bacterium it is aimed at 6% harder, per rank.', prices: DMG_PRICES },
  'dmg-iga': { name: 'IgA grip', blurb: 'The slower slows harder and for 4% longer, every IgA node, per rank.', prices: DMG_PRICES },
  'dmg-ige': { name: 'IgE charge', blurb: 'The heavy hitter strikes 5% harder, every IgE node, per rank.', prices: DMG_PRICES },
  'dmg-ifn': { name: 'Interferon burn', blurb: 'Every interferon field burns viruses 5% harder, per rank.', prices: DMG_PRICES },
  'dmg-cmp': { name: 'Complement marks', blurb: 'Complement\'s marks make everything hit 5% harder still (and its own hits too), per rank.', prices: DMG_PRICES },
  'dmg-igd': { name: 'IgD boost', blurb: 'Every IgD boosts the nodes near it one more point (+20% becomes +21%), per rank.', prices: DMG_PRICES },
  cells: { name: 'Cheaper cells', blurb: 'Every cell you send costs 10% less energy, per rank.', prices: [100, 200] },
  extraNode: { name: 'Extra starting node', blurb: 'Every organ starts with one more IgM node already placed.', prices: [150] },
  cheapFirst: { name: 'Cheaper first node', blurb: 'The first node you place in each build phase costs half.', prices: [150] },
  antibiotic: { name: 'Local antibiotics', blurb: 'Once a wave, treat one vessel with vancomycin (for thick-walled, Gram-positive bacteria) or gentamicin (for thin-walled, Gram-negative ones). Pick the one that matches what is coming.', prices: [300] },
  startEnergy: { name: 'Starting energy', blurb: 'Every organ starts with 10 more energy, per rank.', prices: [100, 300, 800, 1600, 3000] },
  headStart: { name: 'Head start', blurb: 'Every organ starts with a mast cell waiting, and at the second rank a neutrophil too.', prices: [400, 2000] },
  whiteLevel: { name: 'White cell training', blurb: 'Every white cell fights 10% harder and lasts 10% longer, per rank.', prices: [150, 450, 1000, 2000, 3500] },
  veteran: { name: 'Veteran nodes', blurb: 'The free IgM node on every vessel starts evolved, at its second form.', prices: [4000] },
  neutroEats: { name: 'Hungry neutrophils', blurb: 'A neutrophil engulfs two bacteria before it dies, not one.', prices: [1800] },
  mastBurst: { name: 'Bigger bursts', blurb: 'Mast cells burst 20% wider and 20% harder, per rank.', prices: [400, 1600] },
  abxDoses: { name: 'Second dose', blurb: 'The antibiotics can be used twice a wave. Needs the local antibiotics.', prices: [2500] },
  broadSpectrum: { name: 'Broad spectrum', blurb: 'Each antibiotic works twice as well on the other kind of wall. Needs the local antibiotics.', prices: [1500] },
  igmSplash: { name: 'IgM splash', blurb: 'IgM antibodies splash: 30% of each hit lands on every other pathogen close by on that vessel.', prices: [4500] },
  igeLong: { name: 'Long-lived IgE', blurb: 'IgE nodes last a wave longer before they burn out.', prices: [500] },
  tolerance: { name: 'Immune tolerance', blurb: 'The cytokine storm (and its warning) starts 5 points of immune activation later, per rank.', prices: [500, 1500] },
  inflammation: { name: 'Inflammatory drive', blurb: 'Nodes and cells hit 5% harder again while immune activation is heightened or storming, per rank.', prices: [700, 2000] },
  // ── the laboratory's research (prices are final: set against what a career really earns, see LAB_PRICES) ──
  affinity: { name: 'Antibody affinity', blurb: `Every kind of lymph node hits ${pct(LAB.affinity)} harder, per rank.`, prices: LAB_PRICES.common },
  synthesis: { name: 'Rapid synthesis', blurb: `Every node that fires (IgM, IgG, IgA, IgE, complement) fires ${pct(LAB.synthesis)} faster, per rank.`, prices: LAB_PRICES.common },
  recognition: { name: 'Extended recognition', blurb: `Every lymph node reaches ${pct(LAB.recognition)} further, per rank.`, prices: LAB_PRICES.specialised },
  germinal: { name: 'Efficient germinal centres', blurb: `Lymph nodes cost ${pct(LAB.germinal)} less energy to build, per rank.`, prices: LAB_PRICES.common },
  memory: { name: 'Memory response', blurb: `On an organ you have cleared before, every lymph node hits ${pct(LAB.memory)} harder, per rank. (A first clear is fought without it.)`, prices: [100, 250, 500] },
  chemotaxis: { name: 'Chemotaxis', blurb: `Cells you send up a vessel travel ${pct(LAB.chemotaxis)} faster, per rank.`, prices: [35, 70, 120] },
  marrow: { name: 'Bone marrow reserve', blurb: 'One more white cell is waiting at the start of every organ, per rank.', prices: [400, 1200] },
  reserve: { name: 'Cardiovascular reserve', blurb: 'On every organ, the first health a breach would take is absorbed: 1 point per rank. Shown beside the organ\'s health.', prices: [150, 400, 900] },
  repair: { name: 'Tissue repair', blurb: 'After a wave in which the organ lost no health, it regains 1 (never above full): once an organ, per rank.', prices: [300, 800] },
  rally: { name: 'Emergency response', blurb: `The first time an organ falls to a third of its health or less, you gain ${LAB.rally} energy at once (once an organ).`, prices: [350] },
  second: { name: 'Second chance', blurb: 'Once an organ, the breach that would end it leaves it at 1 health.', prices: [750] },
  metabolism: { name: 'Efficient metabolism', blurb: `Kills and cleared waves pay ${pct(LAB.metabolism)} more energy, per rank.`, prices: LAB_PRICES.common },
  funding: { name: 'Research funding', blurb: `Campaign and endless organs pay ${pct(LAB.funding)} more gold, per rank (the waves cleared and the win). The Daily Outbreak pays everyone the same.`, prices: LAB_PRICES.specialised },
  perfect: { name: 'Perfect defence bonus', blurb: `The flawless bonus (a win at full health) is ${pct(LAB.perfect)} bigger, per rank.`, prices: [35, 70, 120] },
  homeostasis: { name: 'Homeostasis', blurb: `Immune activation settles ${pct(LAB.homeostasis)} faster, per rank: the storm is easier to stay out of.`, prices: LAB_PRICES.advanced },
  cytokines: { name: 'Cytokine signalling', blurb: `Combinations and fevers raise immune activation ${pct(LAB.cytokines)} more, per rank: the heightened state comes sooner (and so does the storm, if you let it run).`, prices: LAB_PRICES.advanced },
  maturation: { name: 'Affinity maturation', blurb: `Evolving a lymph node costs ${pct(LAB.maturation)} less energy, per rank.`, prices: LAB_PRICES.advanced },
};
/** The research the laboratory added (its prices are final; the older shop's above SPARED gold are half again their base). */
export const LAB_IDS: readonly UpgradeId[] = ['affinity', 'synthesis', 'recognition', 'germinal', 'memory', 'chemotaxis', 'marrow', 'reserve', 'repair', 'rally', 'second', 'metabolism', 'funding', 'perfect', 'homeostasis', 'cytokines', 'maturation'];
/** Every price in the shop (upgrades and cosmetics) above `SPARED` gold is half again its base, rounded to a tidy
 *  number; the cheap early levels a first career leans on (up to `SPARED`) keep their price. */
export const PRICE_RISE = 1.5, SPARED = 150;
export const dearer = (p: number) => { if (p <= SPARED) return p; const x = p * PRICE_RISE, step = x < 1000 ? 10 : 50; return Math.round(x / step) * step; };
for (const [id, u] of Object.entries(UPGRADES)) u.prices = LAB_IDS.includes(id as UpgradeId) ? [...u.prices] : u.prices.map(dearer);

/** What Long-lived IgE's old second level cost, given back to a save that had it. */
export const IGE_SECOND_REFUND = 3000;
/** Lymphocyte training's prices (each lymphocyte kills two viruses now, without it): its gold comes back. */
export const LYMPHO_PRICES = [300, 1500, 3000, 5000];

/** Upgrades that need another bought first. */
export const NEEDS: Partial<Record<UpgradeId, UpgradeId>> = { abxDoses: 'antibiotic', broadSpectrum: 'antibiotic' };
/** The laboratory's research that grows from other research: the rank of another it needs first (its branch of the
 *  tree). Only research the laboratory added has such a root; nothing the older shop sold gained a condition. */
export const AFTER: Partial<Record<UpgradeId, { id: UpgradeId; rank: number }>> = {
  synthesis: { id: 'affinity', rank: 2 }, recognition: { id: 'synthesis', rank: 2 }, memory: { id: 'germinal', rank: 2 },
  marrow: { id: 'chemotaxis', rank: 1 },
  repair: { id: 'reserve', rank: 1 }, rally: { id: 'reserve', rank: 1 }, second: { id: 'repair', rank: 1 },
  funding: { id: 'metabolism', rank: 2 }, perfect: { id: 'funding', rank: 1 },
  cytokines: { id: 'homeostasis', rank: 1 },
};

// ── The laboratory's departments: every upgrade belongs to one; a department opens as the campaign goes on ──
export type Dept = 'antibody' | 'cellular' | 'organ' | 'metabolic' | 'advanced' | 'doctrine' | 'collection';
export const DEPTS: Dept[] = ['antibody', 'cellular', 'organ', 'metabolic', 'advanced', 'doctrine', 'collection'];
/** Which department sells each upgrade. */
export const DEPT_OF: Record<UpgradeId, Exclude<Dept, 'doctrine' | 'collection'>> = {
  'dmg-igm': 'antibody', 'dmg-igg': 'antibody', 'dmg-iga': 'antibody', 'dmg-ige': 'antibody', 'dmg-ifn': 'antibody', 'dmg-cmp': 'antibody', 'dmg-igd': 'antibody',
  igmSplash: 'antibody', igeLong: 'antibody', affinity: 'antibody', synthesis: 'antibody', recognition: 'antibody', germinal: 'antibody', memory: 'antibody',
  whiteLevel: 'cellular', cells: 'cellular', headStart: 'cellular', neutroEats: 'cellular', mastBurst: 'cellular', chemotaxis: 'cellular', marrow: 'cellular',
  antibiotic: 'organ', abxDoses: 'organ', broadSpectrum: 'organ', tolerance: 'organ', reserve: 'organ', repair: 'organ', rally: 'organ', second: 'organ',
  startEnergy: 'metabolic', cheapFirst: 'metabolic', extraNode: 'metabolic', veteran: 'metabolic', metabolism: 'metabolic', funding: 'metabolic', perfect: 'metabolic',
  inflammation: 'advanced', homeostasis: 'advanced', cytokines: 'advanced', maturation: 'advanced',
};
/** Organs that must have been cleared (ever: a run that ended does not close a department again) for each to open. */
export const DEPT_OPENS: Record<Dept, number> = { antibody: 0, metabolic: 0, collection: 0, cellular: 1, organ: 2, doctrine: 3, advanced: 4 };
/** Organs cleared at least once in this career (their best result outlasts a run that ended). */
export const organsEverCleared = (c: Career) => LEVELS.filter((_, i) => c.cleared[i] || (c.best[i] ?? 0) > 0).length;
/** Is a department open? By its milestone, or because the career already owns something in it (a save from before the
 *  laboratory keeps everything it could buy). */
export function deptOpen(c: Career, d: Dept): boolean {
  if (organsEverCleared(c) >= DEPT_OPENS[d] || c.lab?.kept?.includes(d)) return true;
  if (d === 'doctrine') return !!c.doctrine?.owned.length;
  if (d === 'collection') return true;
  return (Object.keys(DEPT_OF) as UpgradeId[]).some((id) => DEPT_OF[id] === d && (c.bought[id] ?? 0) > 0);
}
/** What a closed department is waiting for, in words. */
export const deptNeeds = (d: Dept) => (DEPT_OPENS[d] === 1 ? 'Opens when you have cleared the heart.' : `Opens when you have cleared ${DEPT_OPENS[d]} organs.`);

/** What the career's upgrades do in play. */
export interface Perks {
  /** Damage multiplier per node type. */
  dmg: Record<NodeType, number>;
  /** IgG targets there without borrowing: S. aureus for a career (Attack mode's defender is given more). */
  targets: BacteriumType[];
  /** The career's difficulty mode. */
  mode: Difficulty;
  /** Levels of the shop's cheaper cells (10% off each). */
  cheapCells: number;
  extraNode: boolean;
  cheapFirst: boolean;
  /** The local antibiotics are bought. */
  antibiotic?: boolean;
  // ── from the newer shop, organ mastery and stars (absent: none) ──
  /** Energy added at the start of every organ. */
  startEnergy?: number;
  /** Cells waiting at the start of every organ. */
  startStock?: Partial<Record<Unit, number>>;
  /** The free IgM nodes start at level 2. */
  veteran?: boolean;
  /** Bacteria a neutrophil engulfs before it dies. */
  neutroEats?: number;
  /** Mast cell burst: radius and damage ×. */
  mastBurst?: number;
  /** Extra antibiotic doses a wave. */
  abxExtra?: number;
  /** A drug's work on the other Gram stain ×. */
  abxOther?: number;
  /** Share of an IgM hit that splashes onto pathogens near its target. */
  igmSplash?: number;
  /** Waves added to an IgE node's life. */
  igeLife?: number;
  /** Fire rate × by node type (IgM's training). */
  rate?: Partial<Record<NodeType, number>>;
  /** IgG's damage × on what it is aimed at (any match better than unrelated). */
  iggAimed?: number;
  /** IgA's slow: the speed it leaves × this (lower: a harder slow), and its time ×. */
  igaSlow?: number; igaTime?: number;
  /** Added to every IgD's boost. */
  igdBoost?: number;
  /** Energy from kills and cleared waves ×. */
  income?: number;
  /** IgA slows last ×. */
  slowTime?: number;
  /** Energy off every basophil. */
  basoOff?: number;
  /** Node level-ups cost ×. */
  levelCost?: number;
  /** Cells sent up vessels walk ×. */
  cellSpeed?: number;
  /** White cells' damage and health ×. */
  whiteBoost?: number;
  /** Antibiotic resistance built up over the career, by bacterial species (0 to 0.6). */
  resistance?: Partial<Record<BacteriumType, number>>;
  // ── the run's patient ──
  // ── immune activation (shop, research and run cards) ──
  /** Points the cytokine storm (and its warning) start later. */ stormLater?: number;
  /** Added to the damage while heightened or storming. */ actDamage?: number;
  /** Activation settles × faster. */ actDecay?: number;
  /** Combinations and fevers raise activation ×. */ actGain?: number;
  /** Activation each wave starts at. */ actStart?: number;
  /** Seconds between a storm's harms ×. */ stormEvery?: number;
  /** Pathogens' health ×. */
  pathogenHp?: number;
  /** Lymph nodes' reach ×. */
  range?: number;
  /** Time between a lymph node's shots × (research cards). */
  cooldown?: number;
  /** A white cell's price × this (the immunocompromised patient). */
  whitePrice?: number;
  /** No free white cell each wave (nobody has one since 2026-12-23: kept so older saves and replays read). */
  noFreeWhite?: boolean;
  /** Infection spread into each organ (by id) from its neighbours: its pathogens are this share tougher. */
  sepsis?: Record<string, number>;
  /** The patient this game is played for (absent: none, as in endless, the daily and attack mode). */
  patient?: PatientId;
  // ── the laboratory's research and doctrines (absent: none) ──
  /** A lymph node's building price ×. */
  nodeCost?: number;
  /** Health a pathogen would take that the organ absorbs first, on each organ. */
  reserve?: number;
  /** Times an organ regains 1 health after a wave in which it lost nothing. */
  mend?: number;
  /** Times an organ survives, at 1 health, the pathogen that would end it. */
  second?: number;
  /** Energy gained the first time an organ falls to a third of its health or less. */
  rally?: number;
  /** The doctrine this game is fought under (its effect is already in the numbers above). */
  doctrine?: DoctrineId;
}

// ── The body map: organs and their neighbours, linked by the blood; infection spreads between them ──
/** Where each organ sits on the body (a 200 × 300 figure) and the organs it neighbours. */
export const BODY: Record<string, { x: number; y: number; near: string[] }> = {
  eye: { x: 100, y: 28, near: ['lymphnode', 'skin'] },
  lymphnode: { x: 134, y: 60, near: ['eye', 'lungs', 'stomach', 'marrow', 'skin'] },
  lungs: { x: 70, y: 82, near: ['heart', 'lymphnode', 'liver'] },
  heart: { x: 104, y: 98, near: ['lungs', 'liver', 'kidney', 'spleen'] },
  liver: { x: 76, y: 134, near: ['heart', 'lungs', 'stomach', 'spleen', 'kidney'] },
  stomach: { x: 110, y: 146, near: ['liver', 'spleen', 'lymphnode'] },
  spleen: { x: 138, y: 124, near: ['heart', 'liver', 'stomach', 'kidney', 'marrow'] },
  kidney: { x: 92, y: 190, near: ['heart', 'liver', 'spleen'] },
  marrow: { x: 72, y: 250, near: ['spleen', 'lymphnode', 'skin', 'knee'] },
  skin: { x: 164, y: 168, near: ['marrow', 'lymphnode', 'eye', 'knee'] },
  knee: { x: 124, y: 232, near: ['marrow', 'skin'] },
};
/** An organ (or attempt at one) has ended in the career: a loss spreads infection to each uncleared neighbour; a
 *  flawless win calms them; a cleared organ is cured. `lastSpread` keeps what changed. */
export function spreadInfection(c: Career, s: State) {
  const S = CONFIG.sepsis, id = LEVELS[s.level].id, hp = LEVELS[s.level].hp, out: { organ: string; was: number; now: number }[] = [];
  const sep = (c.sepsis ??= {}), lost = s.phase === 'defeat' ? 1 : 0;
  const idx = (o: string) => LEVELS.findIndex((L) => L.id === o);
  for (const o of BODY[id]?.near ?? []) {
    const i = idx(o); if (i < 0 || c.cleared[i]) continue;
    const was = sep[o] ?? 0;
    const now = s.phase === 'victory' && s.heartHp >= hp ? Math.max(0, was - S.calm) : Math.min(S.max, was + S.per * lost);
    const r = Math.round(now * 100) / 100;
    if (r !== was) { if (r) sep[o] = r; else delete sep[o]; out.push({ organ: o, was, now: r }); }
  }
  if (s.phase === 'victory') delete sep[id];
  lastSpread = out;
}
/** What the last organ to end spread or calmed. */
export let lastSpread: { organ: string; was: number; now: number }[] = [];

// ── Patients: each run is played for one, chosen from three when the career begins and whenever a run ends ──
export type PatientId = 'adult' | 'athlete' | 'child' | 'smoker' | 'diabetic' | 'elderly' | 'immuno';
export const PATIENTS: Record<PatientId, { name: string; short: string; text: string; gold: number }> = {
  adult: { name: 'A healthy adult', short: 'Healthy adult', text: 'The game as it is.', gold: 1 },
  athlete: { name: 'An athlete', short: 'Athlete', text: 'Fit and strong: 20 more energy at the start of every organ.', gold: 0.9 },
  child: { name: 'A child', short: 'Child', text: 'Infections are milder (pathogens 10% weaker), but a small body yields 10% less energy.', gold: 0.9 },
  smoker: { name: 'A smoker', short: 'Smoker', text: 'Inflamed, clogged vessels: lymph nodes reach 5% less far.', gold: 1.15 },
  diabetic: { name: 'A diabetic', short: 'Diabetic', text: 'High blood sugar dulls the immune response: white cells fight 25% weaker.', gold: 1.2 },
  elderly: { name: 'An elderly patient', short: 'Elderly', text: 'An ageing immune system: cells walk 25% slower and white cells fight 15% weaker.', gold: 1.25 },
  immuno: { name: 'An immunocompromised patient', short: 'Immunocompromised', text: 'Few white cells to spare: a white cell costs half as much again.', gold: 1.35 },
};
export const PATIENT_IDS = Object.keys(PATIENTS) as PatientId[];
/** A patient's body on the perks (in place): what each changes. The healthy adult changes nothing. Every change is
 *  laid over what is already there (research, a doctrine), never written in its place: a smoker's nodes reach 5% less
 *  far than they otherwise would, whatever Extended recognition or the Widow's Web have made of their reach. */
export function withPatientPerks(p: Perks, pt: PatientId): Perks {
  if (pt === 'adult') return p;
  p.patient = pt;
  if (pt === 'athlete') p.startEnergy = (p.startEnergy ?? 0) + 20;
  if (pt === 'child') { p.pathogenHp = Math.round((p.pathogenHp ?? 1) * 0.9 * 1000) / 1000; p.income = Math.round((p.income ?? 1) * 0.9 * 100) / 100; }
  if (pt === 'smoker') p.range = Math.round((p.range ?? 1) * 0.95 * 1000) / 1000;
  if (pt === 'diabetic') p.whiteBoost = Math.round((p.whiteBoost ?? 1) * 0.75 * 100) / 100;
  if (pt === 'elderly') { p.cellSpeed = Math.round((p.cellSpeed ?? 1) * 0.75 * 100) / 100; p.whiteBoost = Math.round((p.whiteBoost ?? 1) * 0.85 * 100) / 100; }
  if (pt === 'immuno') p.whitePrice = 1.5;
  return p;
}
/** Offer three patients to choose from (the healthy adult among them when `withAdult`), seeded by the career. */
export function offerPatients(c: Career, withAdult = false) {
  const seed = (c.patientSeed = (c.patientSeed ?? 0) + 1);
  const pool = PATIENT_IDS.filter((p) => !withAdult || p !== 'adult'), out: PatientId[] = withAdult ? ['adult'] : [];
  let h = seed * 2654435761;
  while (out.length < 3) { h = (Math.imul(h ^ (h >>> 13), 1274126177) + 1013904223) >>> 0; const p = pool[h % pool.length]; if (!out.includes(p)) out.push(p); }
  c.patientOffer = out;
}
/** Take one of the patients offered: they are the run's patient until it ends. */
export function choosePatient(c: Career, id: PatientId): boolean {
  if (!c.patientOffer?.includes(id)) return false;
  c.patient = id; c.patientOffer = undefined;
  return true;
}
/** The gold a game pays is × this for its patient (1 outside the career's organs). */
export const patientGold = (s: State) => (s.perks.patient ? PATIENTS[s.perks.patient].gold : 1);
export const NO_PERKS: Perks = { dmg: { igm: 1, igg: 1, iga: 1, ige: 1, ifn: 1, cmp: 1, igd: 1 }, targets: ['saureus'], mode: 'normal', cheapCells: 0, extraNode: false, cheapFirst: false, antibiotic: false };

/** What the career's upgrades do, with the organ mastery perks (from `seals`, the seals earned per organ) and the
 *  star rewards. */
/** What the career's upgrades do; with `withPatient`, the run's patient too (not for endless or the daily). */
export function perksOf(c: Career, seals: Record<string, string[]> = {}, withPatient = true, o: PerkOptions = {}): Perks {
  const lvl = (id: UpgradeId) => c.bought[id] ?? 0;
  const mastered = (id: string) => masteredOrgan(seals, id), stars = starsOf(c), star = (n: number) => stars >= n;
  // (the laboratory: antibody affinity on every organ; the memory response only on an organ cleared before)
  const remembered = o.level != null && (!!c.cleared[o.level] || (c.best[o.level] ?? 0) > 0);
  const allDmg = (star(STAR_REWARDS[2].stars) ? 0.03 : 0) + LAB.affinity * lvl('affinity') + (remembered ? LAB.memory * lvl('memory') : 0);
  // (IgM, IgG, IgA and IgD train their own abilities, below; the rest grow stronger)
  const trainsDmg = (t: NodeType) => t === 'ige' || t === 'ifn' || t === 'cmp';
  const dmg = (t: NodeType) => Math.round((1 + (trainsDmg(t) ? DMG_STEP * lvl(`dmg-${t}` as UpgradeId) : 0) + allDmg + (t === 'igg' && mastered('stomach') ? 0.05 : 0) + (t === 'cmp' && mastered('knee') ? 0.05 : 0)) * 100) / 100;
  const stock: Partial<Record<Unit, number>> = {};
  if (lvl('headStart') >= 1) stock.mast = 1;
  if (lvl('headStart') >= 2) stock.neutrophil = 1;
  if (mastered('kidney') || lvl('marrow')) stock.white = (mastered('kidney') ? 1 : 0) + LAB.marrow * lvl('marrow');
  const p: Perks = {
    dmg: { igm: dmg('igm'), igg: dmg('igg'), iga: dmg('iga'), ige: dmg('ige'), ifn: dmg('ifn'), cmp: dmg('cmp'), igd: dmg('igd') },
    targets: ['saureus'], mode: c.difficulty, cheapCells: lvl('cells'), extraNode: lvl('extraNode') > 0, cheapFirst: lvl('cheapFirst') > 0,
    antibiotic: lvl('antibiotic') > 0,
  };
  const energy = 10 * lvl('startEnergy') + (mastered('heart') ? 10 : 0) + (star(STAR_REWARDS[1].stars) ? 10 : 0);
  if (energy) p.startEnergy = energy;
  if (Object.keys(stock).length) p.startStock = stock;
  if (lvl('veteran')) p.veteran = true;
  if (c.resistance && Object.keys(c.resistance).length) p.resistance = { ...c.resistance };
  if (lvl('whiteLevel')) p.whiteBoost = Math.round((1 + 0.1 * lvl('whiteLevel')) * 100) / 100;
  if (lvl('neutroEats')) p.neutroEats = 2;
  const burst = 1 + 0.2 * lvl('mastBurst') + (mastered('marrow') ? 0.2 : 0);
  if (burst > 1) p.mastBurst = Math.round(burst * 100) / 100;
  if (p.antibiotic && lvl('abxDoses')) p.abxExtra = 1;
  if (p.antibiotic && lvl('broadSpectrum')) p.abxOther = 2;
  const r2x = (x: number) => Math.round(x * 100) / 100;
  if (lvl('igmSplash')) p.igmSplash = 0.3;
  if (lvl('tolerance')) p.stormLater = 5 * lvl('tolerance');
  if (lvl('inflammation')) p.actDamage = r2x(0.05 * lvl('inflammation'));
  const r2 = (x: number) => Math.round(x * 1000) / 1000;
  if (lvl('dmg-igm')) p.rate = { igm: r2(1 + TRAIN.igmRate * lvl('dmg-igm')) };
  if (lvl('dmg-igg')) p.iggAimed = r2(1 + TRAIN.iggAimed * lvl('dmg-igg'));
  if (lvl('dmg-iga')) { p.igaSlow = r2(1 - TRAIN.igaSlow * lvl('dmg-iga')); p.igaTime = r2(1 + TRAIN.igaTime * lvl('dmg-iga')); }
  if (lvl('dmg-igd')) p.igdBoost = r2(TRAIN.igdBoost * lvl('dmg-igd'));
  const ige = lvl('igeLong') + (mastered('eye') ? 1 : 0);
  if (ige) p.igeLife = ige;
  const income = 1 + (mastered('liver') ? 0.05 : 0) + (star(STAR_REWARDS[3].stars) ? 0.05 : 0) + LAB.metabolism * lvl('metabolism');
  if (income > 1) p.income = Math.round(income * 100) / 100;
  if (mastered('lungs')) p.slowTime = 1.25;
  if (mastered('spleen')) p.basoOff = 5;
  if (mastered('lymphnode') || lvl('maturation')) p.levelCost = r2((mastered('lymphnode') ? 0.9 : 1) * (1 - LAB.maturation * lvl('maturation')));
  if (mastered('skin') || lvl('chemotaxis')) p.cellSpeed = r2((mastered('skin') ? 1.15 : 1) * (1 + LAB.chemotaxis * lvl('chemotaxis')));
  // ── the laboratory's research ──
  if (lvl('synthesis')) { const k = 1 + LAB.synthesis * lvl('synthesis'), rate = { ...p.rate }; for (const t of FIRING) rate[t] = r2((rate[t] ?? 1) * k); p.rate = rate; }
  if (lvl('recognition')) p.range = r2(1 + LAB.recognition * lvl('recognition'));
  if (lvl('germinal')) p.nodeCost = r2(1 - LAB.germinal * lvl('germinal'));
  if (lvl('reserve')) p.reserve = LAB.reserve * lvl('reserve');
  if (lvl('repair')) p.mend = LAB.repair * lvl('repair');
  if (lvl('rally')) p.rally = LAB.rally;
  if (lvl('second')) p.second = LAB.second;
  if (lvl('homeostasis')) p.actDecay = r2(1 + LAB.homeostasis * lvl('homeostasis'));
  if (lvl('cytokines')) p.actGain = r2(1 + LAB.cytokines * lvl('cytokines'));
  if (withPatient && c.sepsis && Object.keys(c.sepsis).length) p.sepsis = { ...c.sepsis };
  const pt = withPatient ? c.patient : undefined;
  if (pt) withPatientPerks(p, pt);
  // the doctrine: the one worn (or the one a game already running began with), if it has been learnt
  const d = o.doctrine === undefined ? c.doctrine?.worn : o.doctrine;
  if (d && c.doctrine?.owned.includes(d)) applyDoctrine(p, d);
  return p;
}
/** The lymph nodes that fire shots (interferon burns steadily and IgD boosts: neither has a rate of fire). */
const FIRING: NodeType[] = ['igm', 'igg', 'iga', 'ige', 'cmp'];
/** What a game's perks depend on beyond the career: the organ (for the memory response) and the doctrine (absent:
 *  the one worn; null: none; an id: that one, as for a game already begun under it). */
export interface PerkOptions { level?: number; doctrine?: DoctrineId | null }

// ── Organ mastery perks: earning all of an organ's seals gives a small lasting bonus on every organ ──
/** The seals an organ has (its three; the stewardship seal is apart). */
const SEALS_PER_ORGAN = 3;
export const masteredOrgan = (seals: Record<string, string[]>, id: string) => (seals[id] ?? []).filter((x) => x !== 'stewardship').length >= SEALS_PER_ORGAN;
export const MASTERY_PERKS: Record<string, string> = {
  heart: '+10 starting energy on every organ.',
  lungs: 'IgA slows last 25% longer.',
  liver: '+5% energy from kills and cleared waves.',
  kidney: 'A white cell waiting, already paid for, at the start of every organ.',
  spleen: 'Basophils cost 5 less energy.',
  marrow: 'Mast cells burst 20% wider and harder.',
  stomach: '+5% IgG damage.',
  lymphnode: 'Evolving a node costs 10% less energy.',
  skin: 'Cells you send walk 15% faster.',
  knee: '+5% complement damage.',
  eye: 'IgE nodes last one more wave.',
};

// ── Stars: up to three per organ, from its best result; totals unlock rewards ──
/** Stars for an organ: 1 for clearing it, 2 with at least 60% of its health left, 3 at full health. */
export function organStars(c: Career, i: number): number {
  // (from the organ's best win, so stars outlast a run that ends and locks the organ again)
  if (!c.cleared[i] && !((c.best[i] ?? 0) > 0)) return 0;
  const hp = LEVELS[i].hp, best = c.best[i] ?? 0;
  return best >= hp ? 3 : best >= Math.ceil(hp * 0.6) ? 2 : 1;
}
export const starsOf = (c: Career) => LEVELS.reduce((a, _, i) => a + organStars(c, i), 0);
/** Rewards that unlock (free, for good) as the star total grows. */
export const STAR_REWARDS = [
  { stars: 5, text: '+5% gold from every organ.' },
  { stars: 10, text: '+10 starting energy on every organ.' },
  { stars: 15, text: '+3% damage for every node.' },
  { stars: 20, text: '+5% energy from kills and cleared waves.' },
  { stars: 25, text: 'Another +10% gold from every organ.' },
  { stars: 30, text: 'The golden heart: a gold aura for every organ (a cosmetic).' },
];
/** Gold ×, from the star rewards. */
export const starGold = (c: Career) => 1 + (starsOf(c) >= STAR_REWARDS[0].stars ? 0.05 : 0) + (starsOf(c) >= STAR_REWARDS[4].stars ? 0.1 : 0);

// ── Contracts: three at a time, each a cleared organ to replay a certain way, for gold ──
export type ContractKind = 'health' | 'noMast' | 'fewCells' | 'hard';
export interface Contract { organ: number; kind: ContractKind; n: number; gold: number }
export function contractText(k: Contract): string {
  const org = LEVELS[k.organ]?.organ.toLowerCase() ?? 'organ';
  switch (k.kind) {
    case 'health': return `Win the ${org} with at least ${k.n} health left.`;
    case 'noMast': return `Win the ${org} without buying a mast cell.`;
    case 'fewCells': return `Win the ${org} buying at most ${k.n} cells.`;
    case 'hard': return `Win the ${org} on Hard or Brutal (a challenge replay).`;
  }
}
/** Was a contract met by this won game? */
export function contractMet(k: Contract, s: State): boolean {
  if (s.phase !== 'victory' || s.endless || s.level !== k.organ) return false;
  switch (k.kind) {
    case 'health': return s.heartHp >= k.n;
    case 'noMast': return s.stats.mastsBought === 0;
    case 'fewCells': return s.stats.unitsBought <= k.n;
    case 'hard': return s.perks.mode === 'hard' || s.perks.mode === 'brutal';
  }
}
/** A new contract, chosen by `seed` among the cleared organs (null with none cleared). */
export function makeContract(c: Career, seed: number, avoid: Contract[] = []): Contract | null {
  const organs = LEVELS.map((_, i) => i).filter((i) => c.cleared[i]);
  if (!organs.length) return null;
  const kinds: ContractKind[] = ['health', 'noMast', 'fewCells', 'hard'];
  for (let k = 0; k < 40; k++) {
    const h = Math.abs(Math.sin((seed + k * 7.31) * 12.9898) * 43758.5453) % 1, h2 = Math.abs(Math.sin((seed + k * 3.17) * 78.233) * 12345.678) % 1;
    const organ = organs[Math.floor(h * organs.length)], kind = kinds[Math.floor(h2 * kinds.length)];
    if (avoid.some((a) => a.organ === organ && a.kind === kind)) continue;
    const hp = LEVELS[organ].hp;
    const n = kind === 'health' ? Math.ceil(hp * 0.8) : kind === 'fewCells' ? 2 : 0;
    return { organ, kind, n, gold: (kind === 'hard' ? 90 : 60) + (kind === 'hard' ? 20 : 15) * organ };
  }
  return null;
}
/** Keep three contracts on offer (as organs are cleared, more can be offered). */
export function refreshContracts(c: Career) {
  const k = (c.contracts ??= { next: 1, list: [] });
  k.list = k.list.filter((x) => x.organ < LEVELS.length && c.cleared[x.organ]);
  while (k.list.length < 3) { const n = makeContract(c, k.next++, k.list); if (!n) break; k.list.push(n); }
}

// ── Challenge replays: a cleared organ played again on a harder difficulty than the career's ──
const RANK: Record<Difficulty, number> = { easy: 0, normal: 1, hard: 2, brutal: 3 };
/** The harder difficulties a cleared organ can be replayed at. */
export const challengeModes = (c: Career): Difficulty[] => DIFFICULTIES.filter((d) => RANK[d] > RANK[c.difficulty] && RANK[d] >= RANK.hard);
/** Gold for a first win at a challenge difficulty: the organ's full first-clear gold (at Normal's rate) × this. */
export const CHALLENGE_GOLD: Partial<Record<Difficulty, number>> = { hard: 1.25, brutal: 1.5 };
/** Gold for winning at full health, every time (× the difficulty's gold). */
export const flawlessGold = (level: number) => 25 + 5 * level;

// ── Cosmetics: bought with gold, chosen in the shop ──
export type Cosmetic = 'vesselCrimson' | 'vesselBlue' | 'vesselInk' | 'vesselGold' | 'vesselViolet' | 'vesselSea'
  | 'auraGold' | 'auraBlue' | 'auraGreen' | 'auraViolet' | 'auraRose' | 'auraEmber'
  | 'paperSepia' | 'paperSlate' | 'paperMoss' | 'paperNight';
/** The slots a cosmetic is worn in: the vessels' colouring, a glow round the organ, and the map's paper. */
export type CosmeticSlot = 'vessel' | 'aura' | 'paper';
export const COSMETIC_SLOTS: CosmeticSlot[] = ['vessel', 'aura', 'paper'];
export const COSMETICS: Record<Cosmetic, { name: string; slot: CosmeticSlot; price: number; stars?: number }> = {
  vesselCrimson: { name: 'Crimson vessels', slot: 'vessel', price: 1500 },
  vesselBlue: { name: 'Venous blue vessels', slot: 'vessel', price: 1500 },
  vesselInk: { name: 'Ink-wash vessels', slot: 'vessel', price: 2000 },
  vesselSea: { name: 'Sea-glass vessels', slot: 'vessel', price: 2000 },
  vesselViolet: { name: 'Violet vessels', slot: 'vessel', price: 2500 },
  vesselGold: { name: 'Gilded vessels', slot: 'vessel', price: 4000 },
  auraBlue: { name: 'Blue aura', slot: 'aura', price: 2500 },
  auraGreen: { name: 'Green aura', slot: 'aura', price: 2500 },
  auraRose: { name: 'Rose aura', slot: 'aura', price: 2500 },
  auraViolet: { name: 'Violet aura', slot: 'aura', price: 3000 },
  auraEmber: { name: 'Ember aura', slot: 'aura', price: 3500 },
  auraGold: { name: 'Golden heart aura', slot: 'aura', price: 0, stars: 30 },
  paperSepia: { name: 'Old sepia paper', slot: 'paper', price: 1500 },
  paperMoss: { name: 'Herbarium paper', slot: 'paper', price: 2000 },
  paperSlate: { name: 'Blueprint slate paper', slot: 'paper', price: 2500 },
  paperNight: { name: 'Lamplight paper', slot: 'paper', price: 3500 },
};
for (const k of Object.values(COSMETICS)) k.price = dearer(k.price);
export const COSMETIC_IDS = Object.keys(COSMETICS) as Cosmetic[];
export const ownsCosmetic = (c: Career, id: Cosmetic) => COSMETICS[id].stars ? starsOf(c) >= COSMETICS[id].stars! : !!c.cosmetics?.owned.includes(id);
export function buyCosmetic(c: Career, id: Cosmetic): { ok: boolean; reason: string } {
  const k = COSMETICS[id];
  if (ownsCosmetic(c, id)) return { ok: false, reason: 'Already yours.' };
  if (k.stars) return { ok: false, reason: `Unlocks at ${k.stars} stars.` };
  if (c.gold < k.price) return { ok: false, reason: 'Not enough gold.' };
  c.gold -= k.price;
  (c.cosmetics ??= { owned: [] }).owned.push(id);
  return { ok: true, reason: '' };
}
/** Wear a cosmetic (or take its slot off, with null). */
export function wearCosmetic(c: Career, slot: CosmeticSlot, id: Cosmetic | null) {
  const k = (c.cosmetics ??= { owned: [] });
  if (id && (!ownsCosmetic(c, id) || COSMETICS[id].slot !== slot)) return;
  k[slot] = id ?? undefined;
}

/** The bacteria an organ's waves bring (bosses counted as their species), in order of first appearance. */
export function organBacteria(level: number): BacteriumType[] {
  const out: BacteriumType[] = [];
  for (const w of LEVELS[level].waves) for (const g of w.groups) {
    const sp = CONFIG.pathogens[g.type].taxon?.species;
    if (sp && !out.includes(sp)) out.push(sp);
  }
  return out;
}


/** Gold for winning organ `level` (0-based) with `healthLeft`: full on the first clear, a quarter on a replay, scaled
 *  by the difficulty and the organ's own `goldMul` (the stomach, easier than its place, pays three quarters). */
export function goldFor(level: number, healthLeft: number, firstClear: boolean, mode: Difficulty = 'normal'): number {
  const full = Math.round((CONFIG.goldPerOrgan * (level + 1) + 4 * healthLeft) * CONFIG.difficulty[mode].gold * (LEVELS[level]?.goldMul ?? 1));
  return firstClear ? full : Math.floor(full / 4);
}

export function buyCheck(c: Career, id: UpgradeId): { ok: boolean; reason: string; price: number } {
  if (!UPGRADES[id]) return { ok: false, reason: 'Not a research the laboratory has.', price: 0 };
  const prices = UPGRADES[id].prices, have = c.bought[id] ?? 0, need = NEEDS[id];
  if (have >= prices.length) return { ok: false, reason: 'Already at the top rank.', price: 0 };
  if (need && !c.bought[need]) return { ok: false, reason: `Needs ${UPGRADES[need].name} first.`, price: prices[have] };
  if (!deptOpen(c, DEPT_OF[id])) return { ok: false, reason: deptNeeds(DEPT_OF[id]), price: prices[have] };
  const root = AFTER[id];
  if (root && (c.bought[root.id] ?? 0) < root.rank) return { ok: false, reason: `Needs ${UPGRADES[root.id].name}${UPGRADES[root.id].prices.length > 1 ? ` at rank ${root.rank}` : ''} first.`, price: prices[have] };
  if (!(c.gold >= prices[have])) return { ok: false, reason: 'Not enough gold.', price: prices[have] };
  return { ok: true, reason: '', price: prices[have] };
}
/** Buy one rank. One transaction: it is checked, the gold leaves and the rank arrives together, or nothing changes
 *  (a rank is never sold twice, and the gold held never goes below zero). */
export function buy(c: Career, id: UpgradeId): { ok: boolean; reason: string } {
  const chk = buyCheck(c, id);
  if (!chk.ok) return { ok: false, reason: chk.reason };
  c.gold = Math.max(0, c.gold - chk.price);
  c.bought[id] = (c.bought[id] ?? 0) + 1;
  return { ok: true, reason: '' };
}

// ── Doctrines: learnt once with gold, worn one at a time, changed freely between organs ──
export function doctrineCheck(c: Career, id: DoctrineId): { ok: boolean; reason: string; price: number } {
  if (!isDoctrine(id)) return { ok: false, reason: 'No such doctrine.', price: 0 };
  const price = DOCTRINES[id].price;
  if (c.doctrine?.owned.includes(id)) return { ok: false, reason: 'Already learnt.', price: 0 };
  if (!deptOpen(c, 'doctrine')) return { ok: false, reason: deptNeeds('doctrine'), price };
  if (!(c.gold >= price)) return { ok: false, reason: 'Not enough gold.', price };
  return { ok: true, reason: '', price };
}
export function buyDoctrine(c: Career, id: DoctrineId): { ok: boolean; reason: string } {
  const chk = doctrineCheck(c, id);
  if (!chk.ok) return { ok: false, reason: chk.reason };
  c.gold = Math.max(0, c.gold - chk.price);
  (c.doctrine ??= { owned: [] }).owned.push(id);
  return { ok: true, reason: '' };
}
/** Wear a doctrine that has been learnt (or none, with null). It takes effect from the next organ started. */
export function wearDoctrine(c: Career, id: DoctrineId | null): boolean {
  const d = (c.doctrine ??= { owned: [] });
  if (id && !d.owned.includes(id)) return false;
  if (id) d.worn = id; else delete d.worn;
  return true;
}

/** The doctrine a saved game is fought under: the one its organ began with, kept in its save (null: none). An endless
 *  stage saved before it began has none yet: it takes whichever is worn when it begins (undefined: the career's). */
export const runDoctrine = (r: RunSave): DoctrineId | null | undefined => (stageNotBegun(r) ? undefined : r.doctrine ?? null);

// ── Resetting a department: its research is handed back for most of its price ──
/** The share of today's price a reset returns. */
export const RESET_REFUND = 0.75;
/** What a reset of this department would return now, and the ranks it would remove. */
export function resetValue(c: Career, d: Dept): { gold: number; ranks: number } {
  let gold = 0, ranks = 0;
  for (const id of Object.keys(DEPT_OF) as UpgradeId[]) {
    if (DEPT_OF[id] !== d) continue;
    const n = Math.min(c.bought[id] ?? 0, UPGRADES[id].prices.length);
    for (let i = 0; i < n; i++) gold += UPGRADES[id].prices[i];
    ranks += n;
  }
  return { gold: Math.floor(gold * RESET_REFUND), ranks };
}
/** Hand a department's research back: every rank in it goes, and `RESET_REFUND` of today's prices comes back as gold.
 *  Doctrines and cosmetics are never reset (they are learnt or owned, not ranked). Returns the gold returned. */
export function resetDept(c: Career, d: Dept): number {
  const v = resetValue(c, d);
  if (!v.ranks) return 0;
  const lab = (c.lab ??= { v: 1 });
  // a department that was open only because the career owned something in it (a save from before the laboratory)
  // stays open once that is handed back: what was just returned can be researched again
  if (organsEverCleared(c) < DEPT_OPENS[d] && !lab.kept?.includes(d)) (lab.kept ??= []).push(d);
  for (const id of Object.keys(DEPT_OF) as UpgradeId[]) if (DEPT_OF[id] === d) delete c.bought[id];
  c.gold += v.gold;
  lab.resets = (lab.resets ?? 0) + 1;
  return v.gold;
}

// ── The standard research kit: what the shared challenges are played with, the same for everyone ──
/** One fixed set of research: 66 ranks, 5,180 gold at today's prices, which is less than a simulated career has
 *  spent by the time it finishes the campaign (7,100 to 8,300; tests/balance/economyProbe.ts). The Daily Outbreak
 *  is played with exactly this and no doctrine, whatever the player's own career holds, so nobody's result is
 *  bought, and a player who has unlocked little can win the day.
 *  Its strength was set by play, not guessed (tests/balance/researchProbe.ts, the lab's simulated players): plain
 *  organs are won 98% of the time; a Hard day 78%, a Lean start 73%, a Fragile organ 75%; Cell rush and Veterans
 *  95%; Bare vessels 11%, as hard for them with every research there is (30%). Without the last line below the same
 *  players won 82% of plain organs and under half of the hard days; with five ranks of each, 92% of the hard days. */
export const STANDARD_KIT: Partial<Record<UpgradeId, number>> = {
  'dmg-igm': 10, 'dmg-igg': 10, 'dmg-iga': 10, 'dmg-ige': 8, 'dmg-cmp': 5, 'dmg-ifn': 5, 'dmg-igd': 3,
  cells: 2, extraNode: 1, cheapFirst: 1, igeLong: 1, startEnergy: 2,
  affinity: 2, synthesis: 2, recognition: 2, germinal: 2,
};
/** The standard kit's perks (no seals, no stars, no patient, no doctrine; the caller sets the difficulty). */
export function standardPerks(): Perks {
  const c = freshCareer(); c.bought = { ...STANDARD_KIT };
  return perksOf(c, {}, false, { doctrine: null });
}
/** The gold × from the laboratory's research funding. */
export const researchGold = (c: Career) => 1 + LAB.funding * (c.bought.funding ?? 0);

/** A build phase, enough to put the player back where they were. */
export interface RunSave {
  level: number; wave: number; heartHp: number; energy: number;
  /** (Old saves: NO, no longer used.) */
  no?: number;
  /** What a vascular overload's rounding has left over on each vessel (hundredths of a pathogen). */
  overCarry?: Record<string, number>;
  nodes: { site: string; type: NodeType; targets: BacteriumType[]; wavesFought: number; /** Grown in a germinal centre: the share of its next evolution already paid. */ matured?: number; kills?: number; bossKills?: number; lastStand?: number; mvp?: number; boostDealt?: number; dealt?: number; priority?: Priority; cost?: number; level?: 2 | 3; levelPaid?: number; paid?: number; discounted?: boolean; wear?: number }[];
  /** Lymph vessels from an older version (no longer built; ignored). */
  lymph?: [string, string][];
  /** This game's shuffle of the vessels the pathogens take (absent: as listed). */
  vary?: number;
  /** Gold earned so far on this organ, paid when it ends. */
  goldEarned?: number;
  /** IgG targets borrowed for this organ. */
  borrowed?: BacteriumType[];
  /** Liver: where the gallbladder's bile fell (it has burst if any). */
  bile?: { x: number; y: number }[];
  /** An endless run: which stage this organ is (absent: an ordinary organ). */
  stage?: number;
  /** White cells bought with gold for this organ. */
  /** (Old saves: white cells bought for the organ; no longer sold, so ignored.) */
  extraCells?: number;
  /** Cells bought (or given) and not yet sent, by kind. */
  stock?: Partial<Record<Unit, number>>;
  /** The lymphocyte's level for the organ (1 when absent). */
  /** (Old saves: the lymphocytes' level for the organ; ignored now.) */
  lymphoLevel?: number;
  /** (Old saves: mast cells bought and not yet sent.) */
  mastStock?: number;
  /** Infections lodged in the organ, by kind. */
  lodged?: Partial<Record<PathogenType, number>>;
  /** Saved since every vessel started with a free IgM (older saves get theirs when they are continued). */
  freeNodes?: boolean;
  /** What happened in this organ so far, for its mastery seals. */
  stats?: RunStats;
  /** A challenge replay's difficulty (absent: the career's). */
  mode?: Difficulty;
  /** The Daily Outbreak's date, when the game is one; `dailyV` 2: begun as a Daily Outbreak (absent: as the daily
   *  challenge before it); `strain`: its outbreak's strain. */
  daily?: string; dailyV?: 2; strain?: PathogenType;
  /** This organ's fever is used. */
  feverUsed?: boolean;
  /** Endless: what killed pathogens in the run's earlier stages (the infection adapts to it). */
  adapt?: Partial<Record<NodeType | 'cell', number>>;
  /** Endless: the run has fallen before, and began that organ again. */
  fell?: Fell;
  /** The optional rules: research cards chosen on this organ (in order), the three on offer, and the challenges taken on. */
  research?: string[]; offer?: string[]; challenges?: string[];
  /** The laboratory: what is left of the organ's own aid in this game (reserve, repairs, second chances, the rally),
   *  so a reload never refills it; and the doctrine the organ began under. */
  aid?: Aid; doctrine?: DoctrineId;
  /** The health lost so far, by the vessel it came in by and by what took it (and what lodged infections remade):
   *  the advice after a defeat and the debrief read it, so it must outlast a reload and a wave tried again. */
  leaks?: { byVessel?: Partial<Record<VesselId, number>>; byType?: Partial<Record<PathogenType, number>>; remade?: number };
}

export interface Career {
  version: 1;
  gold: number;
  /** The organs, in order, as this save numbers them (`cleared`, `best` and `run.level` count in this order). */
  organs?: string[];
  /** Per organ: cleared at least once. */
  cleared: boolean[];
  /** Per organ: the most organ health left on a win. */
  best: number[];
  /** Upgrade levels bought. */
  bought: Partial<Record<UpgradeId, number>>;
  /** 2: the shop of ten +5% damage levels and no IgG targets. Older careers are converted when read. */
  shop?: 2;
  /** The game in progress, saved at the start of each build phase; null when none. */
  run: RunSave | null;
  /** A first career has begun (once: the heart's guided first wave finished or skipped). The first one starts on the
   *  healthy adult, without the choice of a patient; every later one offers it. */
  tutorialSeen: boolean;
  /** The tutorial (src/lessons.ts) has been played to its end once: the menu no longer points at it. */
  tutorialDone: boolean;
  /** The lesson it carries on from: the one after the last learned (0: from the first). */
  tutorialAt: number;
  /** One-time tips already shown (each new rule is explained once, the first time it matters). */
  tips: string[];
  /** The difficulty mode, chosen when the career began. */
  difficulty: Difficulty;
  /** Endless: your best runs at each difficulty, furthest first. */
  endless: Partial<Record<Difficulty, EndlessRun[]>>;
  /** Per challenge difficulty: the organs won at it (their full gold is paid once). */
  challenge?: Partial<Record<Difficulty, boolean[]>>;
  /** The contracts on offer, and the seed for the next. */
  contracts?: { next: number; list: Contract[] };
  /** Cosmetics bought, and the ones worn. */
  cosmetics?: { owned: Cosmetic[]; vessel?: Cosmetic; aura?: Cosmetic; paper?: Cosmetic };
  /** Per organ: the fewest pathogens that got through on a win (absent or −1: no record yet). */
  fewest?: number[];
  /** The career's totals, added up as each organ (or endless stage) ends. */
  totals?: Totals;
  /** Antibiotic resistance each bacterial species has built over the career. */
  resistance?: Partial<Record<BacteriumType, number>>;
  /** Infection spread into uncleared organs (by id) from neighbours that lost health. */
  sepsis?: Record<string, number>;
  /** Records of modes the game no longer has (One Body, One Life's best runs), kept as they were saved: nothing a
   *  player earned is erased, though nothing reads them now. */
  retired?: { rogueBoard?: unknown[] };
  /** A line to show the player once, after a save from an older version was brought up to date (then cleared). */
  migrated?: string;
  /** The run's patient, the three on offer when one is to be chosen, and the seed for the next offer. */
  patient?: PatientId; patientOffer?: PatientId[]; patientSeed?: number;
  /** Tries used on the next organ to clear (the run ends when the last fails). */
  tries?: { level: number; used: number };
  /** The Daily Outbreak: the last date its gold was paid, and the streak of days in a row won; the best score of
   *  the latest day played; and the days played, newest first (the last 30). */
  daily?: { won: string; streak: number; best?: { date: string; score: number }; log?: DailyDay[] };
  // ── a new player's first hour (src/firstHour.ts) ──
  /** Menu modes opened at least once (no longer marked new). */ seenModes?: string[];
  /** The immune combinations set off at least once, in the order found: the collection in the Field Guide. */ combosFound?: string[];
  /** The most of the heart's waves cleared in one go (opens the early modes, src/firstHour.ts). */ heartWaves?: number;
  /** The organ the player has taken help on (more energy and a white cell each try, until it is cleared). */ assist?: number;
  /** The feedback card has been offered. */ feedbackAsked?: boolean;
  // ── the Immune Research Laboratory ──
  /** Written since the laboratory (v 1): the departments whose opening has been shown, and how often one was reset. */
  lab?: { v: 1; seen?: Dept[]; resets?: number; /** Departments kept open after their research was handed back before their milestone. */ kept?: Dept[] };
  /** Doctrines learnt, and the one worn (it takes effect from the next organ started). */
  doctrine?: { owned: DoctrineId[]; worn?: DoctrineId };
}

/** What a career adds up over every organ played. `play`: seconds spent playing (not paused, not in the menus). */
export interface Totals {
  kills: number; wins: number; losses: number; gold: number; play: number; cells: number; leaks: number;
  nodeKills: Partial<Record<NodeType, number>>;
}
export const freshTotals = (): Totals => ({ kills: 0, wins: 0, losses: 0, gold: 0, play: 0, cells: 0, leaks: 0, nodeKills: {} });
/** Add an organ (or endless stage) that has just ended to the career's totals. */
export function tally(c: Career, s: State, gold: number) {
  breedResistance(c, s);
  const T = (c.totals ??= freshTotals()), st = s.stats;
  T.kills += Object.values(st.kills).reduce((a, n) => a + (n ?? 0), 0);
  if (s.phase === 'victory') T.wins++; else if (s.phase === 'defeat') T.losses++;
  T.gold += Math.max(0, gold);
  T.cells += Object.values(st.sent ?? {}).reduce((a, n) => a + (n ?? 0), 0);
  T.leaks += st.leaks ?? 0;
  for (const [k, n] of Object.entries(st.nodeKills ?? {}) as [NodeType, number][]) T.nodeKills[k] = (T.nodeKills[k] ?? 0) + n;
}
/** An organ (or endless stage) has ended: every species an antibiotic was used on grows more resistant; on a win,
 *  every species left untreated loses a little. `lastResistance` keeps the changes for the end screen. */
export function breedResistance(c: Career, s: State) {
  const R = CONFIG.resistance, dosed = s.stats.dosed ?? [], out: { species: BacteriumType; was: number; now: number }[] = [];
  const res = (c.resistance ??= {});
  for (const b of dosed) { const was = res[b] ?? 0, now = Math.min(R.max, Math.round((was + R.per) * 100) / 100); if (now !== was) { res[b] = now; out.push({ species: b, was, now }); } }
  if (s.phase === 'victory') for (const b of Object.keys(res) as BacteriumType[]) {
    if (dosed.includes(b)) continue;
    const was = res[b]!, now = Math.max(0, Math.round((was - R.fade) * 100) / 100);
    if (now) res[b] = now; else delete res[b];
    if (now !== was) out.push({ species: b, was, now });
  }
  lastResistance = out;
}
/** The resistance the last organ to end changed. */
export let lastResistance: { species: BacteriumType; was: number; now: number }[] = [];
/** The node type with the most kills over the career (null before any). */
export function favouriteNode(T: Totals): NodeType | null {
  const top = (Object.entries(T.nodeKills) as [NodeType, number][]).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1])[0];
  return top ? top[0] : null;
}

/** One endless run on the leaderboard: stages (organs) cleared, waves into the stage it fell on, and the date, so a
 *  board reads as a history. */
export interface EndlessRun { stages: number; waves: number; date: string; /** How often it fell and began that organ again (absent: never). */ falls?: number }
/** An endless run that has fallen and goes on: how often, and the place it holds on the board. */
export interface Fell { n: number; stages: number; waves: number; date: string }
export const validFell = (f: unknown): Fell | undefined => { const x = f as Fell; return x && typeof x === 'object' && [x.n, x.stages, x.waves].every((n) => Number.isInteger(n) && n >= 0) && x.n > 0 && typeof x.date === 'string' ? { n: x.n, stages: x.stages, waves: x.waves, date: x.date.slice(0, 10) } : undefined; };

/** Where things are kept. localStorage, or a stand-in in tests. */
export type { KV };

export const SAVE_KEY = 'dth-career-v1';
/** An unreadable (or newer) save is copied here before a fresh career replaces it, so it is never lost. */
export const BACKUP_KEY = 'dth-career-unreadable';

export function freshCareer(): Career {
  const n = LEVELS.length;
  return { version: 1, organs: LEVELS.map((L) => L.id), gold: 0, cleared: Array(n).fill(false), best: Array(n).fill(0), bought: {}, shop: 2, run: null, tutorialSeen: false, tutorialDone: false, tutorialAt: 0, tips: [], difficulty: 'normal', endless: {} };
}


/** What the last load found: a save that read, none at all, or one that could not be read (kept aside). */
let lastLoadState: 'ok' | 'none' | 'unreadable' = 'none';
export const loadState = () => lastLoadState;
/** Can this storage keep a save? Written, read back and found again (a browser may refuse, or accept and forget). */
export function storageState(kv: KV): 'ok' | 'unavailable' {
  const key = 'dth-storage-check', mark = String(Date.now() % 100000);
  try { kv.set(key, mark); return kv.get(key) === mark ? 'ok' : 'unavailable'; } catch { return 'unavailable'; }
}

export function loadCareer(kv: KV): Career {
  const raw = safeGet(kv, SAVE_KEY);
  lastLoadState = raw == null ? 'none' : 'ok';
  if (raw != null) {
    const c = parse(raw);
    // a save about to be brought up to date is first kept as it was (once: an earlier copy is never overwritten)
    if (c && holdsOldModes(raw) && safeGet(kv, BEFORE_KEY) == null) safeSet(kv, BEFORE_KEY, raw);
    if (c) return c;
    // unreadable, or from a newer version: keep it aside (beside any kept before), play on with a fresh career
    keepAside(kv, raw);
    lastLoadState = 'unreadable';
    return freshCareer();
  }
  // older saves kept only how many organs were unlocked (one more than cleared)
  const c = freshCareer();
  const unlocked = Number(safeGet(kv, 'dth-unlocked'));
  if (Number.isFinite(unlocked)) for (let i = 0; i < Math.min(LEVELS.length, unlocked - 1); i++) c.cleared[i] = true;
  return c;
}

/** Copy an unreadable save to the first free backup slot (dth-career-unreadable, -2, -3 …), unless it is already kept. */
function keepAside(kv: KV, raw: string) {
  for (let i = 1; i <= 20; i++) {
    const key = i === 1 ? BACKUP_KEY : `${BACKUP_KEY}-${i}`, have = safeGet(kv, key);
    if (have === raw) return;
    if (have == null) { safeSet(kv, key, raw); return; }
  }
}

export function saveCareer(kv: KV, c: Career): void { safeSet(kv, SAVE_KEY, JSON.stringify(c)); }

// ── Backup: the whole career as one code to copy, and back again on another device or browser ──
const CODE_PREFIX = 'DTH1.';
/** The career as a code: a prefix and the save, base64 (letters, digits, + / =), safe to paste anywhere. */
export function exportCareer(c: Career): string {
  const bytes = new TextEncoder().encode(JSON.stringify(c));
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return CODE_PREFIX + btoa(bin);
}
/** A career from a code made by `exportCareer` (spaces and line breaks ignored); null if it is not one. */
export function importCareer(code: string): Career | null {
  const t = code.replace(/\s+/g, '');
  if (!t.startsWith(CODE_PREFIX)) return null;
  try {
    const bin = atob(t.slice(CODE_PREFIX.length)), bytes = Uint8Array.from(bin, (ch) => ch.charCodeAt(0));
    return parse(new TextDecoder().decode(bytes));
  } catch { return null; }
}

/** Read a stored career, filling in anything missing; null if it is not a version-1 career. */
function parse(raw: string): Career | null {
  let v: unknown;
  try { v = JSON.parse(raw); } catch { return null; }
  if (!v || typeof v !== 'object' || (v as { version?: unknown }).version !== 1) return null;
  const o = v as Partial<Career>, c = freshCareer();
  if (typeof o.gold === 'number' && o.gold >= 0) c.gold = Math.floor(o.gold);
  // the save's organs may be in another order, or include one the game no longer has (the brain, removed): each
  // organ's record goes to that organ, wherever it is now; records of organs that are gone are dropped
  const from = savedOrgans(o), to = (i: number) => LEVELS.findIndex((L) => L.id === from[i]);
  if (Array.isArray(o.cleared)) o.cleared.forEach((x, i) => { const j = to(i); if (j >= 0) c.cleared[j] = x === true; });
  if (Array.isArray(o.best)) o.best.forEach((x, i) => { const j = to(i); if (j >= 0 && typeof x === 'number') c.best[j] = x; });
  const moved = from.length !== LEVELS.length || from.some((id, i) => LEVELS[i].id !== id);
  // only known upgrades, at whole-number levels, capped at the top level
  const oldShop = o.shop !== 2;
  if (o.bought && typeof o.bought === 'object') for (const [k, n] of Object.entries(o.bought)) {
    if (!Number.isInteger(n) || (n as number) < 1) continue;
    // the old shop: IgG targets (120 gold), broad IgG (400) and dual-target IgG (its forerunner) are no longer sold,
    // and their gold comes back; its damage levels were +15% each, now three of +5%
    if (oldShop && (k.startsWith('target-') || k === 'broad' || k === 'dual')) { if (k !== 'dual' || !(o.bought as Record<string, unknown>).broad) c.gold += k.startsWith('target-') ? 120 : 400; continue; }
    if (k === 'no') { c.bought.cells = Math.min(n as number, UPGRADES.cells.prices.length); continue; } // More NO became Cheaper cells
    if (k === 'lymphoMemory') { c.gold += LYMPHO_PRICES.slice(0, n as number).reduce((a, b) => a + b, 0); continue; }
    if (!Object.prototype.hasOwnProperty.call(UPGRADES, k)) continue;
    // (the old shop's damage converts into the first ten levels; the five dearer ones came later)
    const lv = oldShop && k.startsWith('dmg-') ? Math.min(10, (n as number) * 3) : (n as number);
    // Long-lived IgE had a second level (3000 gold, a fifth wave); now one level takes IgE from two waves to three,
    // and the second level's gold comes back
    if (k === 'igeLong' && lv > 1) c.gold += IGE_SECOND_REFUND;
    c.bought[k as UpgradeId] = Math.min(lv, UPGRADES[k as UpgradeId].prices.length);
  }
  c.run = null;
  if (o.run && typeof o.run === 'object' && Number.isInteger((o.run as RunSave).level)) {
    const r = { ...(o.run as RunSave) }, j = to(r.level);
    // an organ's game carries on at that organ (none if the organ is gone); an endless run is numbered by stage over
    // the whole round of organs, so it can't carry on across a change to them
    if (j >= 0 && !(moved && r.stage)) { r.level = j; c.run = validRun(r) ? r : null; }
    // from the old shop: an IgG aimed at a target that was bought for good keeps it, borrowed for that organ
    if (c.run && oldShop) {
      const keep = new Set([...(c.run.borrowed ?? []), ...c.run.nodes.filter((n) => n.type === 'igg').flatMap((n) => n.targets).filter((b) => b !== 'saureus')]);
      c.run = { ...c.run, borrowed: [...keep] };
    }
  }
  // a run from the old one-organ endless (it had no stages) can't be continued in the endless of organ after organ
  if (c.run && (c.run as { endless?: unknown }).endless === true && !c.run.stage) c.run = null;
  // older saves had no flag: a player who has cleared an organ has no need of the tutorial
  c.tutorialSeen = typeof o.tutorialSeen === 'boolean' ? o.tutorialSeen : c.cleared.some(Boolean);
  // (the tutorial of lessons came on 2026-12-31: a save from before has not done it, whatever it has cleared)
  c.tutorialDone = o.tutorialDone === true;
  c.tutorialAt = Number.isInteger(o.tutorialAt) && (o.tutorialAt as number) >= 0 ? (o.tutorialAt as number) : 0;
  if (o.challenge && typeof o.challenge === 'object') for (const d of DIFFICULTIES) {
    const a = (o.challenge as Record<string, unknown>)[d];
    if (Array.isArray(a)) (c.challenge ??= {})[d] = LEVELS.map((_, i) => a[i] === true);
  }
  if (o.contracts && typeof o.contracts === 'object' && Number.isInteger(o.contracts.next) && Array.isArray(o.contracts.list)) {
    const kinds = ['health', 'noMast', 'fewCells', 'hard'];
    c.contracts = { next: o.contracts.next, list: o.contracts.list.filter((k) => k && Number.isInteger(k.organ) && k.organ >= 0 && k.organ < LEVELS.length && kinds.includes(k.kind) && Number.isFinite(k.n) && Number.isFinite(k.gold)).slice(0, 3) };
  }
  if (Array.isArray(o.fewest)) { c.fewest = LEVELS.map(() => -1); o.fewest.forEach((x, i) => { const j = to(i); if (j >= 0 && Number.isInteger(x) && x >= 0) c.fewest![j] = x; }); }
  if (o.totals && typeof o.totals === 'object') {
    const T = freshTotals(), n = (x: unknown) => (typeof x === 'number' && Number.isFinite(x) && x >= 0 ? x : 0);
    for (const k of ['kills', 'wins', 'losses', 'gold', 'cells', 'leaks'] as const) T[k] = Math.floor(n(o.totals[k]));
    T.play = n(o.totals.play);
    if (o.totals.nodeKills && typeof o.totals.nodeKills === 'object') for (const k of NODE_TYPES) { const v = Math.floor(n(o.totals.nodeKills[k])); if (v) T.nodeKills[k] = v; }
    c.totals = T;
  }
  if (o.tries && typeof o.tries === 'object' && Number.isInteger(o.tries.level) && Number.isInteger(o.tries.used) && o.tries.used >= 1) {
    const j = to(o.tries.level); if (j >= 0) c.tries = { level: j, used: Math.min(TRIES, o.tries.used) };
  }
  if (o.resistance && typeof o.resistance === 'object') {
    const r: Partial<Record<BacteriumType, number>> = {};
    for (const b of BACTERIA) { const v = (o.resistance as Record<string, unknown>)[b]; if (typeof v === 'number' && v > 0) r[b] = Math.min(CONFIG.resistance.max, v); }
    if (Object.keys(r).length) c.resistance = r;
  }
  if (o.sepsis && typeof o.sepsis === 'object') {
    const sp: Record<string, number> = {};
    for (const L of LEVELS) { const v = (o.sepsis as Record<string, unknown>)[L.id]; if (typeof v === 'number' && v > 0) sp[L.id] = Math.min(CONFIG.sepsis.max, v); }
    if (Object.keys(sp).length) c.sepsis = sp;
  }
  if (typeof o.patient === 'string' && (PATIENT_IDS as string[]).includes(o.patient)) c.patient = o.patient as PatientId;
  if (Array.isArray(o.patientOffer)) { const off = o.patientOffer.filter((x): x is PatientId => (PATIENT_IDS as string[]).includes(x)); if (off.length) c.patientOffer = off.slice(0, 3); }
  if (Number.isInteger(o.patientSeed)) c.patientSeed = o.patientSeed;
  if (o.daily && typeof o.daily === 'object') {
    // a paid day and its streak, or (days played and never won) neither; then the best score and the days played
    const d = o.daily, paid = typeof d.won === 'string' && DAY.test(d.won.slice(0, 10)) && Number.isInteger(d.streak) && d.streak >= 1;
    const b = d.best, log = readDailyLog(d.log), best = b && typeof b === 'object' && typeof b.date === 'string' && DAY.test(b.date) && Number.isInteger(b.score) && b.score >= 0 ? { date: b.date, score: Math.min(2000, b.score) } : null;
    if (paid || log.length || best) c.daily = { won: paid ? d.won.slice(0, 10) : '', streak: paid ? d.streak : 0, ...(best ? { best } : {}), ...(log.length ? { log } : {}) };
  }
  if (o.retired && typeof o.retired === 'object' && Array.isArray(o.retired.rogueBoard)) c.retired = { rogueBoard: o.retired.rogueBoard.slice(0, 10) };
  if (typeof o.migrated === 'string') c.migrated = o.migrated.slice(0, 300);
  retireOldModes(o as Record<string, unknown>, c);
  if (o.cosmetics && typeof o.cosmetics === 'object' && Array.isArray(o.cosmetics.owned)) {
    const owned = o.cosmetics.owned.filter((x): x is Cosmetic => (COSMETIC_IDS as string[]).includes(x as string));
    c.cosmetics = { owned };
    for (const slot of COSMETIC_SLOTS) { const w = o.cosmetics[slot]; if (w && (COSMETIC_IDS as string[]).includes(w) && COSMETICS[w].slot === slot) c.cosmetics[slot] = w; }
  }
  c.tips = Array.isArray(o.tips) ? o.tips.filter((x): x is string => typeof x === 'string').slice(0, 100) : [];
  if (Array.isArray(o.seenModes)) c.seenModes = o.seenModes.filter((x): x is string => typeof x === 'string').slice(0, 20);
  if (typeof o.heartWaves === 'number' && Number.isFinite(o.heartWaves)) c.heartWaves = Math.max(0, Math.min(99, Math.floor(o.heartWaves)));
  if (Array.isArray(o.combosFound)) c.combosFound = [...new Set(o.combosFound.filter((x): x is string => typeof x === 'string' && x.length < 20))].slice(0, 12);
  if (Number.isInteger(o.assist)) { const j = to(o.assist as number); if (j >= 0) c.assist = j; } // (by organ, as saved)
  if (o.feedbackAsked === true) c.feedbackAsked = true;
  // the laboratory: a save from before it has neither field (every department it owns something in is open to it)
  if (o.lab && typeof o.lab === 'object') {
    c.lab = { v: 1 };
    if (Array.isArray(o.lab.seen)) { const seen = [...new Set(o.lab.seen.filter((x): x is Dept => (DEPTS as string[]).includes(x as string)))]; if (seen.length) c.lab.seen = seen; }
    if (Number.isInteger(o.lab.resets) && (o.lab.resets as number) > 0) c.lab.resets = Math.min(9999, o.lab.resets as number);
    if (Array.isArray(o.lab.kept)) { const kept = [...new Set(o.lab.kept.filter((x): x is Dept => (DEPTS as string[]).includes(x as string)))]; if (kept.length) c.lab.kept = kept; }
  }
  if (o.doctrine && typeof o.doctrine === 'object' && Array.isArray(o.doctrine.owned)) {
    const owned = [...new Set(o.doctrine.owned.filter(isDoctrine))];
    if (owned.length) { c.doctrine = { owned }; if (isDoctrine(o.doctrine.worn) && owned.includes(o.doctrine.worn)) c.doctrine.worn = o.doctrine.worn; }
  }
  c.difficulty = DIFFICULTIES.includes(o.difficulty as Difficulty) ? o.difficulty as Difficulty : 'normal';
  // endless boards, one per difficulty: whole non-negative counts and a date (boards from the old one-organ endless,
  // kept by organ, don't carry over)
  if (o.endless && typeof o.endless === 'object') for (const d of DIFFICULTIES) {
    const runs = (o.endless as Record<string, unknown>)[d];
    if (!Array.isArray(runs)) continue;
    const ok = (r: EndlessRun) => !!r && Number.isInteger(r.stages) && r.stages >= 0 && Number.isInteger(r.waves) && r.waves >= 0 && typeof r.date === 'string';
    c.endless[d] = runs.filter(ok).map((r) => ({ stages: r.stages, waves: r.waves, date: r.date.slice(0, 10), ...(Number.isInteger(r.falls) && r.falls! > 0 ? { falls: r.falls } : {}) })).sort(byDistance).slice(0, CONFIG.endless.boardSize);
  }
  return c;
}

/** The organs of the old eleven, in order, for saves made before the order was recorded (the brain was third). */
const ELEVEN = ['heart', 'lungs', 'brain', 'liver', 'kidney', 'spleen', 'marrow', 'stomach', 'lymphnode', 'skin', 'eye'];
function savedOrgans(o: Partial<Career>): string[] {
  if (Array.isArray(o.organs) && o.organs.every((x) => typeof x === 'string')) return o.organs;
  // saves made before the order was recorded grew one organ at a time, always in the old order (the brain third)
  if (!Array.isArray(o.cleared)) return LEVELS.map((L) => L.id);   // nothing to go by: today's order
  return ELEVEN.slice(0, Math.min(o.cleared.length, ELEVEN.length));
}

function validRun(r: unknown): r is RunSave {
  if (!r || typeof r !== 'object') return false;
  const x = r as RunSave;
  return Number.isInteger(x.level) && x.level >= 0 && x.level < LEVELS.length
    && [x.wave, x.heartHp, x.energy].every((n) => typeof n === 'number' && Number.isFinite(n)) && Array.isArray(x.nodes)
    && x.nodes.every((n) => n && typeof n.site === 'string' && typeof n.type === 'string' && Array.isArray(n.targets)
      && n.targets.every((b) => (BACTERIA as string[]).includes(b)))
    && (x.borrowed === undefined || (Array.isArray(x.borrowed) && x.borrowed.every((b) => (BACTERIA as string[]).includes(b))))
    // the newer fields: whole, non-negative counts where present
    && (x.mode === undefined || DIFFICULTIES.includes(x.mode)) && (x.daily === undefined || typeof x.daily === 'string')
    && [x.stage, x.extraCells, x.mastStock, x.vary, x.goldEarned, x.lymphoLevel].every((n) => n === undefined || (Number.isInteger(n) && n >= 0))
    && (x.stock === undefined || (typeof x.stock === 'object' && x.stock !== null && Object.values(x.stock).every((n) => Number.isInteger(n) && (n as number) >= 0)))
    && (x.lymph === undefined || (Array.isArray(x.lymph) && x.lymph.every((p) => Array.isArray(p) && p.length === 2 && p.every((v) => typeof v === 'string'))))
    && (x.lodged === undefined || (typeof x.lodged === 'object' && x.lodged !== null && Object.values(x.lodged).every((n) => Number.isInteger(n) && (n as number) >= 0)));
}

/** Furthest first: more stages, then more waves into the next. */
const byDistance = (a: Omit<EndlessRun, 'date'>, b: Omit<EndlessRun, 'date'>) => b.stages - a.stages || b.waves - a.waves || (a.falls ?? 0) - (b.falls ?? 0);

// ── Tries: the next organ to clear has three; the third failing ends the run ──
export const TRIES = 3;
/** The next organ to clear (−1 once every organ is). */
export const frontier = (c: Career) => LEVELS.findIndex((_, i) => !c.cleared[i]);
/** Is this game one whose tries count: the next organ to clear, at the career's difficulty (not a replay, a challenge
 *  replay, the daily or endless)? */
export const countsTries = (c: Career, s: { level: number; endless: boolean; daily?: string; perks: { mode?: Difficulty } }) =>
  !s.endless && !s.daily && s.level === frontier(c) && (s.perks.mode ?? c.difficulty) === c.difficulty;
/** Tries used on an organ (0 if none yet, or it is not the one being tried). */
export const triesUsed = (c: Career, level: number) => (c.tries?.level === level ? c.tries.used : 0);
/** A fresh try at an organ begins (a first play, a restart or a retry). False if it is the next organ to clear and its
 *  tries are all used (the caller ends the run, or refuses). Any other organ is played freely. */
export function useTry(c: Career, level: number): boolean {
  if (level !== frontier(c)) return true;
  const used = triesUsed(c, level);
  if (used >= TRIES) return false;
  c.tries = { level, used: used + 1 };
  return true;
}
/** Checkpoints: the heart and every third organ after it. A run that ends goes back to the last one reached. */
export const CHECKPOINTS = ['heart', 'kidney', 'stomach', 'knee', 'eye'];
/** The checkpoint at or before an organ (by its place): where a run that ends on it goes back to. */
export function checkpointFor(level: number): number {
  for (let i = Math.min(level, LEVELS.length - 1); i > 0; i--) if (CHECKPOINTS.includes(LEVELS[i].id)) return i;
  return 0;
}
/** The run is over: back to the last checkpoint at or before the next organ to clear. That checkpoint and every organ
 *  after it lock again (those before it stay cleared), and the gold held is lost. Upgrades, stars, records, cosmetics,
 *  the daily streak and endless boards are kept. Returns the gold lost; `lastCheckpoint` is where it went back to. */
export function endRun(c: Career): number {
  const lost = c.gold, f = frontier(c), to = checkpointFor(f < 0 ? LEVELS.length - 1 : f);
  c.gold = 0; c.cleared = LEVELS.map((_, i) => i < to && !!c.cleared[i]); c.run = null; c.tries = undefined;
  offerPatients(c); // a new run, a new patient
  lastCheckpoint = to;
  refreshContracts(c);
  return lost;
}
/** The checkpoint the last run that ended went back to. */
export let lastCheckpoint = 0;

/** Endless opens once the career is complete: every organ cleared. */
export const endlessOpen = (c: Career) => LEVELS.every((_, i) => !!c.cleared[i]);

/** How many organs can be played: every cleared one, and the next. */
export function unlockedCount(c: Career): number {
  const cleared = c.cleared.filter(Boolean).length;
  return Math.min(LEVELS.length, cleared + 1);
}

export function snapshot(s: State): RunSave {
  return {
    level: s.level, wave: s.wave, heartHp: s.heartHp, energy: s.energy,
    nodes: s.nodes.map((n) => ({ site: n.site, type: n.type, targets: [...n.targets], wavesFought: n.wavesFought, ...(n.kills ? { kills: n.kills } : {}), ...(n.bossKills ? { bossKills: n.bossKills } : {}), ...(n.lastStand ? { lastStand: n.lastStand } : {}), ...(n.mvp ? { mvp: n.mvp } : {}), ...(n.boostDealt ? { boostDealt: Math.round(n.boostDealt) } : {}), ...(n.dealt ? { dealt: Math.round(n.dealt) } : {}), ...(n.priority ? { priority: n.priority } : {}), ...(n.cost ? { cost: n.cost } : {}), ...(n.level ? { level: n.level, levelPaid: n.levelPaid ?? 0 } : {}), ...(n.paid != null ? { paid: n.paid, discounted: !!n.discounted } : {}), ...(n.wear ? { wear: Math.round(n.wear) } : {}), ...(n.matured ? { matured: n.matured } : {}) })),
    ...(s.overCarry && Object.values(s.overCarry).some(Boolean) ? { overCarry: { ...s.overCarry } } : {}),
    borrowed: [...s.borrowed],
    bile: s.bile.map((p) => ({ x: p.x, y: p.y })),
    freeNodes: true,
    ...(s.stage ? { stage: s.stage } : {}),
    ...(Object.values(s.stock).some(Boolean) ? { stock: { ...s.stock } } : {}),
    ...(Object.keys(s.lodged).length ? { lodged: { ...s.lodged } } : {}),
    ...(s.vary ? { vary: s.vary } : {}),
    ...(s.goldEarned ? { goldEarned: s.goldEarned } : {}),
    ...(s.perks.mode !== undefined ? { mode: s.perks.mode } : {}),
    ...(s.daily ? { daily: s.daily, ...(s.dailyV ? { dailyV: s.dailyV } : {}) } : {}),
    ...(s.strain ? { strain: s.strain } : {}),
    ...(s.feverUsed ? { feverUsed: true } : {}),
    ...(s.adapt && Object.keys(s.adapt).length ? { adapt: { ...s.adapt } } : {}),
    ...(s.fell ? { fell: { ...s.fell } } : {}),
    ...(s.research?.length ? { research: [...s.research] } : {}),
    ...(s.offer?.length ? { offer: [...s.offer] } : {}),
    ...(s.challenges?.length ? { challenges: [...s.challenges] } : {}),
    ...(s.aid ? { aid: { ...s.aid } } : {}),
    ...(s.perks.doctrine ? { doctrine: s.perks.doctrine } : {}),
    ...(Object.keys(s.leaks.byVessel).length || Object.keys(s.leaks.byType).length || s.leaks.remade ? { leaks: { byVessel: { ...s.leaks.byVessel }, byType: { ...s.leaks.byType }, ...(s.leaks.remade ? { remade: s.leaks.remade } : {}) } } : {}),
    stats: JSON.parse(JSON.stringify(s.stats)) as RunStats,
  };
}

/** Put a finished endless run on its difficulty's board (kept to the best `boardSize`). Returns its place (1 = best),
 *  or 0 if it didn't make the board. `fell`: the run has fallen before (`n` times by now) and holds a place already:
 *  it keeps one place, its furthest. */
export function recordEndless(c: Career, stages: number, waves: number, date: string, fell?: Fell, falls = fell?.n ?? 0): number {
  const had = c.endless[c.difficulty] ?? [], old = fell ? had.find((r) => r.stages === fell.stages && r.waves === fell.waves && (r.falls ?? 0) === fell.n) : undefined;
  let run: EndlessRun = { stages, waves, date: date.slice(0, 10) }; if (fell && byDistance(fell, run) < 0) run = { stages: fell.stages, waves: fell.waves, date: fell.date }; if (falls) run.falls = falls;
  // a stable sort with the new run last: on a tie, the earlier run stays ahead
  const board = [...had.filter((r) => r !== old), run].sort(byDistance);
  c.endless[c.difficulty] = board.slice(0, CONFIG.endless.boardSize);
  return c.endless[c.difficulty]!.indexOf(run) + 1;
}

/** Where the last endless run placed on its board (1 = best, 0 = off it), for the end screen. */
export let lastPlace = 0;

/** An endless stage's start, as a save: a bare marker (no nodes, no record of play, no aid, no doctrine). `resumeGame`
 *  knows it by that (`stageNotBegun`) and starts the stage as a new organ starts, under the research and doctrine held
 *  then, against the same waves and an infection adapted as it was when the stage began. `fell`: how the run has
 *  fallen so far. */
const stageStart = (c: Career, s: State, fell?: Fell): RunSave => ({
  level: s.level, wave: 1, heartHp: LEVELS[s.level].hp, energy: Math.round(LEVELS[s.level].startEnergy * CONFIG.difficulty[c.difficulty].energy), nodes: [], stage: s.stage,
  ...(s.vary ? { vary: s.vary } : {}), ...(s.adapt ? { adapt: { ...s.adapt } } : {}), ...(fell ? { fell: { ...fell } } : {}),
});
/** Endless: does beginning the stage in play again, from the menu, count as a fall? Once a wave of it is cleared: the
 *  restart gives back the health those waves cost. On its first wave it gives back nothing that trying the wave
 *  again from its build would not. */
export const restartFalls = (s: State) => !!s.endless && s.wave > 1;
/** The gold an organ's (or endless stage's) cleared waves pay when it ends, as `onOrganEnd` pays it: more in a harder
 *  patient and with the funding research. */
export const wavesGold = (c: Career, s: State) => Math.round(s.goldEarned * patientGold(s) * researchGold(c));
/** Endless: the stage in play is given up from the menu ("Restart this organ"), to be begun again; the run goes on.
 *  Where that counts as a fall (`restartFalls`) it is settled as one, as `onOrganEnd` settles an organ that fails: the
 *  waves survived pay, the run takes its place on the board where it stands with one more fall, and it is counted
 *  among the career's losses. So a restart cannot keep a fall off the board. Before that nothing is paid, counted or
 *  recorded. Either way that same organ waits to be begun again (`c.run`, the stage's start). Returns what it was and
 *  the gold paid; or null for a game that is no endless stage in play, or one settled already, which is left alone. */
export function restartStage(c: Career, s: State, date = new Date().toISOString()): { fall: boolean; paid: number } | null {
  if (!s.endless || !s.stage || (s.phase !== 'prep' && s.phase !== 'combat') || settledGames.has(s)) return null;
  if (restartFalls(s)) return { fall: true, paid: onOrganEnd(c, s, date) };
  c.run = stageStart(c, s, s.fell);
  return { fall: false, paid: 0 };
}

/** An organ was won or lost: record it, pay the gold earned for every wave cleared (and a bonus for a win) and end the
 *  run. Returns the gold paid. In endless, a stage won pays its waves and the run goes on (the caller starts the next
 *  stage); a stage lost pays its waves and puts the run on the leaderboard, and that same organ waits to be begun again
 *  (so does a stage given up from the menu while it is still in play: `restartStage`, below). */
/** Gold the last failed organ cost (0 after a win, or an endless run). */
export let lastGoldLost = 0;
/** Games whose end has been settled with a career (kept beside the game, not in it: a game's state stays exactly what
 *  the rules made it, for saves and replays). */
const settledGames = new WeakSet<State>();
export function onOrganEnd(c: Career, s: State, date = new Date().toISOString()): number {
  // an organ's end is settled once: a second call for the same game (a repeated event) pays and takes nothing
  if (settledGames.has(s)) return 0;
  settledGames.add(s);
  lastGoldLost = 0;
  if (s.daily) {
    // the Daily Outbreak: its gold once a day, on a win; nothing lost, no stars or records. It may be played again
    // and again: each attempt can better the day's score, none is paid twice. (`again`: a day already paid, or one
    // before the last paid day, so a save whose dates were local days cannot be paid twice for one.)
    lastExtras = []; lastBests = []; lastStarsGained = 0; lastDaily = null;
    let paid = 0;
    const won = s.phase === 'victory', score = dailyScoreOf(s), d0 = c.daily, before = d0?.best?.date === s.daily ? d0.best.score : -1;
    if (won) {
      const d = c.daily, again = !!d && !!d.won && d.won >= s.daily, streak = again ? d!.streak : d && d.won === dayBefore(s.daily) ? d.streak + 1 : 1;
      paid = again ? 0 : dailyGold(s.level, streak);
      if (!again) c.daily = { ...(d ?? {}), won: s.daily, streak };
      c.gold += paid;
      lastDaily = { paid, streak, again, score, best: Math.max(score, before), better: score > before };
    } else lastDaily = { paid: 0, streak: dailyStreakNow(c, s.daily), again: false, score, best: Math.max(score, before), better: score > before, lost: true };
    const dd = (c.daily ??= { won: '', streak: 0 });
    if (score > before) dd.best = { date: s.daily, score };
    const old = dd.log?.find((x) => x.date === s.daily);
    dd.log = [{ date: s.daily, won: won || !!old?.won, score: Math.max(score, old?.score ?? 0) }, ...(dd.log ?? []).filter((x) => x.date !== s.daily)].sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 30);
    c.run = null;
    tally(c, s, paid);
    return paid;
  }
  // a harder patient pays more for everything the organ earns (the daily and endless have none)
  const pg = patientGold(s), rg = researchGold(c);
  let paid = wavesGold(c, s);
  c.gold += paid;
  if (s.endless) {
    if (s.phase === 'victory') {
      // the run goes on: saved as the next stage's start, so leaving now and coming back carries on from there. It
      // is a bare marker on purpose (no nodes, no record of play, no aid, no doctrine): `resumeGame` knows it by that
      // (`stageNotBegun`) and starts the stage as a new organ starts, under the research and doctrine held then
      const k = s.stage + 1, next = LEVELS[(k - 1) % LEVELS.length];
      c.run = { level: (k - 1) % LEVELS.length, wave: 1, heartHp: next.hp, energy: Math.round(next.startEnergy * CONFIG.difficulty[c.difficulty].energy), nodes: [], stage: k, ...(s.vary ? { vary: s.vary + k } : {}), adapt: adaptAfter(s), ...(s.fell ? { fell: s.fell } : {}) };
      tally(c, s, paid);
      return paid;
    }
    // it falls, and may begin this same organ again: saved as this stage's start (a bare marker, as above), against
    // the same waves and an infection adapted as it was when the stage began
    const n = (s.fell?.n ?? 0) + 1, here = { stages: s.stage - 1, waves: Math.max(0, s.wave - 1), date: date.slice(0, 10) }, best = s.fell && byDistance(s.fell, here) < 0 ? s.fell : here;
    lastPlace = recordEndless(c, here.stages, here.waves, date, s.fell, n);
    c.run = stageStart(c, s, { ...best, n });
    tally(c, s, paid);
    // (a stage still in play here is one given up from the menu: a fall all the same, and counted among the losses)
    if (s.phase !== 'defeat') c.totals!.losses++;
    return paid;
  }
  // failing an organ costs a share of the gold held (after its waves are paid): what the next try can buy is less;
  // failing the last try at the next organ to clear ends the run, and all the gold held goes
  lastRunEnded = false;
  const counted = countsTries(c, s);
  // (a game begun before its try was counted, such as a new player's first heart or an older save, is try 1)
  if (counted && s.phase === 'defeat' && c.tries?.level !== s.level) c.tries = { level: s.level, used: 1 };
  lastSpread = [];
  if (!s.attack) spreadInfection(c, s);
  if (s.phase === 'defeat' && counted && triesUsed(c, s.level) >= TRIES) {
    lastGoldLost = endRun(c); lastRunEnded = true; lastExtras = []; lastBests = [];
    tally(c, s, paid);
    return paid;
  }
  if (s.phase === 'defeat') {
    lastGoldLost = Math.min(CONFIG.defeatGoldCap, Math.floor(c.gold * CONFIG.defeatGoldLoss));
    c.gold -= lastGoldLost;
  }
  if (s.phase === 'victory' && c.tries?.level === s.level) c.tries = undefined;
  lastExtras = []; lastBests = [];
  const wasCleared = !!c.cleared[s.level];
  if (s.phase === 'victory') {
    const mode = s.perks.mode ?? c.difficulty, chall = mode !== c.difficulty && !!CHALLENGE_GOLD[mode];
    const won = chall ? ((c.challenge ??= {})[mode] ??= LEVELS.map(() => false)) : null;
    let bonus: number;
    if (won && !won[s.level]) { bonus = Math.round(goldFor(s.level, s.heartHp, true, 'normal') * CHALLENGE_GOLD[mode]!); won[s.level] = true; lastExtras.push(`+${bonus} for the first win on ${CONFIG.difficulty[mode].name}`); }
    else bonus = goldFor(s.level, s.heartHp, !c.cleared[s.level], mode);
    if (s.heartHp >= LEVELS[s.level].hp) { const f = Math.round(flawlessGold(s.level) * CONFIG.difficulty[mode].gold * (1 + LAB.perfect * (c.bought.perfect ?? 0))); bonus += f; lastExtras.push(`+${f} for letting nothing through`); }
    // challenges taken on before the first wave (an optional rule): a share more of the win's gold
    if (s.challenges?.length) { const g = Math.round(bonus * challengeGold(s.challenges)); bonus += g; lastExtras.push(`+${g} for its challenges`); }
    const starsBefore = starsOf(c);
    const met = (c.contracts?.list ?? []).filter((k) => contractMet(k, s)), forThem = met.reduce((a, k) => a + k.gold, 0);
    if (met.length) { bonus += forThem; lastExtras.push(`+${forThem} for ${met.length === 1 ? 'a contract' : `${met.length} contracts`} met`); c.contracts!.list = c.contracts!.list.filter((k) => !met.includes(k)); }
    const sg = starGold(c) * pg * rg;
    if (sg !== 1) bonus = Math.round(bonus * sg);
    if (rg !== 1) lastExtras.push(`research funding ×${rg.toFixed(2)}`);
    if (pg !== 1) lastExtras.push(`${PATIENTS[s.perks.patient!].short.toLowerCase()} patient ×${pg}`);
    c.gold += bonus; paid += bonus;
    c.cleared[s.level] = true;
    // a replay that beats the organ's records (a first clear sets them; it beats nothing)
    const f = (c.fewest ??= LEVELS.map(() => -1)), leaks = s.stats.leaks ?? 0, before = wasCleared;
    lastBests = [];
    if (before && c.best[s.level] > 0 && s.heartHp > c.best[s.level]) lastBests.push({ kind: 'health', was: c.best[s.level], now: s.heartHp });
    if (before && f[s.level] >= 0 && leaks < f[s.level]) lastBests.push({ kind: 'leaks', was: f[s.level], now: leaks });
    c.best[s.level] = Math.max(c.best[s.level] ?? 0, s.heartHp);
    if (f[s.level] == null || f[s.level] < 0 || leaks < f[s.level]) f[s.level] = leaks;
    lastStarsGained = starsOf(c) - starsBefore;
    refreshContracts(c);
  }
  c.run = null;
  tally(c, s, paid);
  return paid;
}
/** What the last win paid beyond its organ's gold (challenge, flawless, contracts), and the stars it added. */
export let lastExtras: string[] = [];
export let lastStarsGained = 0;
/** The last organ failed was the last try: the run ended (`lastGoldLost` is the gold it took). */
export let lastRunEnded = false;
/** The last Daily Outbreak attempt: gold paid (0 if the day was already paid, or it was lost), the streak, the
 *  attempt's score, the day's best, and whether this attempt bettered it. */
export let lastDaily: { paid: number; streak: number; again: boolean; score: number; best: number; better: boolean; lost?: boolean } | null = null;
/** A day of the Daily Outbreak played: won or not, and its best score. */
export interface DailyDay { date: string; won: boolean; score: number }
const DAY = /^\d{4}-\d{2}-\d{2}$/;
function readDailyLog(a: unknown): DailyDay[] {
  if (!Array.isArray(a)) return [];
  return a.filter((x) => x && typeof x === 'object' && DAY.test(x.date) && Number.isFinite(x.score)).slice(0, 30).map((x) => ({ date: x.date as string, won: !!x.won, score: Math.max(0, Math.min(2000, Math.round(x.score))) }));
}
/** An attempt's score (as daily.ts's `dailyScore`, which cannot be imported here: it imports this module). */
function dailyScoreOf(s: State): number {
  const of = Math.max(1, LEVELS[s.level].hp);
  return s.phase === 'victory' ? 1000 + Math.round(1000 * Math.max(0, Math.min(of, s.heartHp)) / of) : Math.round(900 * Math.max(0, s.wave - 1) / Math.max(1, LEVELS[s.level].waves.length));
}
/** The streak of days won that is still alive on `date` (0 once a day has been missed). */
export const dailyStreakNow = (c: Career, date: string) => (c.daily && c.daily.won && (c.daily.won === date || c.daily.won === dayBefore(date)) ? c.daily.streak : 0);

/** A save from before version 1.0 may hold modes the game no longer has: One Body, One Life (a run, its best runs,
 *  its old Daily Outbreak days) and custom challenges. Brought up to date here, once: a run under way is closed and
 *  paid for the organs it had cleared, at the old rates (a finished run was paid when it ended); its organ in play,
 *  or a custom challenge's, is no longer a game that can be resumed; the best runs are kept as they were; the old
 *  outbreak days join the Daily Outbreak's days played. The old fields are not written back, so none of this can
 *  happen twice. */
function retireOldModes(o: Record<string, unknown>, c: Career) {
  const notes: string[] = [];
  const r = o.rogue as { over?: unknown; log?: { left?: number }[]; patient?: string; difficulty?: string; outbreak?: unknown } | null | undefined;
  if (r && typeof r === 'object' && Array.isArray(r.log)) {
    if (!r.over) {
      const cleared = r.log.filter((x) => x && typeof x.left === 'number' && x.left > 0).length;
      const mode = ({ easy: 0.8, normal: 1, hard: 1.4, brutal: 1.8 } as Record<string, number>)[String(r.difficulty)] ?? 1;
      const gold = Math.max(0, Math.round(25 * Math.min(7, cleared) * (PATIENTS[r.patient as PatientId]?.gold ?? 1) * mode * (r.outbreak ? 1.5 : 1)));
      c.gold += gold;
      notes.push(`One Body, One Life has been retired. Your run under way was closed${gold ? ` and paid ${gold} gold for the organs it had cleared` : ''}.`);
    } else notes.push('One Body, One Life has been retired. Your career, research and gold are as they were.');
  }
  if (Array.isArray(o.rogueBoard) && o.rogueBoard.length) c.retired = { rogueBoard: o.rogueBoard.slice(0, 10) };
  const run = o.run as { rogue?: unknown; custom?: unknown } | null | undefined;
  if (run && typeof run === 'object' && (run.rogue || run.custom)) { c.run = null; if (run.custom && !notes.length) notes.push('Make a challenge has been retired: the custom challenge you had under way is closed.'); }
  if (Array.isArray(o.outbreaks)) {
    const days = (o.outbreaks as { date?: unknown; won?: unknown; cleared?: unknown; of?: unknown; body?: unknown }[])
      .filter((x) => x && typeof x.date === 'string' && DAY.test(x.date))
      .map((x): DailyDay => ({ date: x.date as string, won: !!x.won, score: x.won ? 1000 + Math.round(10 * Math.max(0, Math.min(100, Number(x.body) || 0))) : Math.round(900 * Math.max(0, Math.min(1, (Number(x.cleared) || 0) / Math.max(1, Number(x.of) || 1)))) }));
    if (days.length) {
      const d = (c.daily ??= { won: '', streak: 0 }), have = new Set((d.log ?? []).map((x) => x.date));
      d.log = [...(d.log ?? []), ...days.filter((x) => !have.has(x.date))].sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 30);
    }
  }
  if (notes.length) c.migrated = notes.join(' ');
}
/** Does a stored save hold anything `retireOldModes` will change? (Then a copy is kept before it is brought up to date.) */
export const BEFORE_KEY = 'dth-career-before-1.0';
function holdsOldModes(raw: string): boolean {
  try { const o = JSON.parse(raw) as Record<string, unknown>; return !!o.rogue || Array.isArray(o.rogueBoard) || Array.isArray(o.outbreaks) || !!(o.run && typeof o.run === 'object' && ((o.run as Record<string, unknown>).rogue || (o.run as Record<string, unknown>).custom)); } catch { return false; }
}
/** The day before a YYYY-MM-DD date. */
export function dayBefore(date: string): string {
  const d = new Date(`${date}T12:00:00Z`); d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}
/** The streak a daily win today would make (1 if the last win was not yesterday or today). */
export const dailyStreak = (c: Career, date: string) => (c.daily?.won === date ? c.daily.streak : c.daily?.won === dayBefore(date) ? c.daily.streak + 1 : 1);
/** The gold a daily win pays: more for later organs, and up to half more for a streak of days. */
export const dailyGold = (level: number, streak = 1) => Math.round((120 + 30 * level) * (1 + 0.1 * Math.min(5, Math.max(0, streak - 1))));

/** The organ's records the last win beat (none on a first clear). */
export let lastBests: { kind: 'health' | 'leaks'; was: number; now: number }[] = [];
