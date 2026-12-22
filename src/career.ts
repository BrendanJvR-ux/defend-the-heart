// The career: gold, purchases, organs cleared and the game in progress, saved in one versioned
// localStorage entry. No DOM here, so it is tested directly; the store is passed in.
import { readRun, type RogueRun, type RogueRecord } from './rogue';
import type { OutbreakResult } from './social';
import { CONFIG, LEVELS, BACTERIA, DIFFICULTIES, NODE_TYPES, type BacteriumType, type Difficulty, type NodeType, type PathogenType } from './config';
import { challengeGold } from './experiments';
import { adaptAfter, type State, type RunStats, type Unit, type Priority } from './sim';

/** Things gold can buy (Stage 3 prices them). */
export type UpgradeId =
  | 'dmg-igm' | 'dmg-igg' | 'dmg-iga' | 'dmg-ige' | 'dmg-ifn' | 'dmg-cmp' | 'dmg-igd'
  | 'cells' | 'extraNode' | 'cheapFirst' | 'antibiotic'
  | 'startEnergy' | 'headStart' | 'veteran' | 'whiteLevel'
  | 'neutroEats' | 'mastBurst' | 'abxDoses' | 'broadSpectrum'
  | 'igmSplash' | 'igeLong'
  | 'tolerance' | 'inflammation';

/** Node training: each kind's own ability, 15 levels (the last five a long-term goal). Permanent, and apart from
 *  levelling a node up during an organ. (The ids keep their old "dmg-" names, so saves keep what was bought.) */
export const DMG_STEP = 0.05;
/** Per level of training: IgM fires faster, IgG hits what it is aimed at harder, IgA slows harder and longer, IgE,
 *  interferon and complement grow stronger, IgD boosts more. */
export const TRAIN = { igmRate: 0.05, iggAimed: 0.06, igaSlow: 0.025, igaTime: 0.04, igdBoost: 0.01 };
const DMG_PRICES = [20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 1000, 1500, 2000, 3000, 4000];

/** The shop: what each upgrade is called, does and costs per level. IgG targets are not sold: S. aureus is always
 *  there, and any other is borrowed for one organ with energy. */
export const UPGRADES: Record<UpgradeId, { name: string; blurb: string; prices: number[] }> = {
  'dmg-igm': { name: 'IgM rapid fire', blurb: 'The all-rounder fires 5% faster, every IgM node, per level.', prices: DMG_PRICES },
  'dmg-igg': { name: 'IgG precision', blurb: 'The sniper hits what it is aimed at 6% harder (its target, its shape or its wall), per level.', prices: DMG_PRICES },
  'dmg-iga': { name: 'IgA grip', blurb: 'The slower slows harder and for 4% longer, every IgA node, per level.', prices: DMG_PRICES },
  'dmg-ige': { name: 'IgE charge', blurb: 'The heavy hitter strikes 5% harder, every IgE node, per level.', prices: DMG_PRICES },
  'dmg-ifn': { name: 'Interferon burn', blurb: 'Every interferon field burns viruses 5% harder, per level.', prices: DMG_PRICES },
  'dmg-cmp': { name: 'Complement marks', blurb: 'Complement\'s marks make everything hit 5% harder still (and its own hits too), per level.', prices: DMG_PRICES },
  'dmg-igd': { name: 'IgD boost', blurb: 'Every IgD boosts the nodes near it one more point (+20% becomes +21%), per level.', prices: DMG_PRICES },
  cells: { name: 'Cheaper cells', blurb: 'White cells, neutrophils, basophils and mast cells cost 10% less energy, per level.', prices: [100, 200] },
  extraNode: { name: 'Extra starting node', blurb: 'Every organ starts with one more IgM node already placed.', prices: [150] },
  cheapFirst: { name: 'Cheaper first node', blurb: 'The first node you place in each build phase costs half.', prices: [150] },
  antibiotic: { name: 'Local antibiotics', blurb: 'Once a wave, treat one vessel with vancomycin (for thick-walled, Gram-positive bacteria) or gentamicin (for thin-walled, Gram-negative ones). Pick the one that matches what is coming.', prices: [300] },
  startEnergy: { name: 'Starting energy', blurb: 'Every organ starts with 10 more energy, per level.', prices: [100, 300, 800, 1600, 3000] },
  headStart: { name: 'Head start', blurb: 'Every organ starts with a mast cell waiting; at level 2, a neutrophil too.', prices: [400, 2000] },
  whiteLevel: { name: 'White cell training', blurb: 'Every white cell fights 10% harder and lasts 10% longer, per level.', prices: [150, 450, 1000, 2000, 3500] },
  veteran: { name: 'Veteran nodes', blurb: 'The free IgM node on every vessel starts at level 2.', prices: [4000] },
  neutroEats: { name: 'Hungry neutrophils', blurb: 'A neutrophil engulfs two bacteria before it dies, not one.', prices: [1800] },
  mastBurst: { name: 'Bigger bursts', blurb: 'Mast cells burst 20% wider and 20% harder, per level.', prices: [400, 1600] },
  abxDoses: { name: 'Second dose', blurb: 'The antibiotics can be used twice a wave. Needs the local antibiotics.', prices: [2500] },
  broadSpectrum: { name: 'Broad spectrum', blurb: 'Each antibiotic works twice as well on the other kind of wall. Needs the local antibiotics.', prices: [1500] },
  igmSplash: { name: 'IgM splash', blurb: 'IgM antibodies splash: 30% of each hit lands on every other pathogen close by on that vessel.', prices: [4500] },
  igeLong: { name: 'Long-lived IgE', blurb: 'IgE nodes last three waves before they burn out, not two.', prices: [500] },
  tolerance: { name: 'Immune tolerance', blurb: 'The cytokine storm (and its warning) starts 5 points of immune activation later, per level.', prices: [500, 1500] },
  inflammation: { name: 'Inflammatory drive', blurb: 'Nodes and cells hit 5% harder again while immune activation is heightened or storming, per level.', prices: [700, 2000] },
};
/** Every price in the shop (upgrades and cosmetics) above `SPARED` gold is half again its base, rounded to a tidy
 *  number; the cheap early levels a first career leans on (up to `SPARED`) keep their price. */
export const PRICE_RISE = 1.5, SPARED = 150;
export const dearer = (p: number) => { if (p <= SPARED) return p; const x = p * PRICE_RISE, step = x < 1000 ? 10 : 50; return Math.round(x / step) * step; };
for (const u of Object.values(UPGRADES)) u.prices = u.prices.map(dearer);

/** What Long-lived IgE's old second level cost, given back to a save that had it. */
export const IGE_SECOND_REFUND = 3000;
/** Lymphocyte training's prices (each lymphocyte kills two viruses now, without it): its gold comes back. */
export const LYMPHO_PRICES = [300, 1500, 3000, 5000];

/** Upgrades that need another bought first. */
export const NEEDS: Partial<Record<UpgradeId, UpgradeId>> = { abxDoses: 'antibiotic', broadSpectrum: 'antibiotic' };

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
  /** No free white cell each wave. */
  noFreeWhite?: boolean;
  /** Infection spread into each organ (by id) from its neighbours: its pathogens are this share tougher. */
  sepsis?: Record<string, number>;
  /** The patient this game is played for (absent: none, as in endless, the daily and attack mode). */
  patient?: PatientId;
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
  immuno: { name: 'An immunocompromised patient', short: 'Immunocompromised', text: 'Few white cells to spare: no free white cell comes each wave.', gold: 1.35 },
};
export const PATIENT_IDS = Object.keys(PATIENTS) as PatientId[];
/** A patient's body on the perks (in place): what each changes. The healthy adult changes nothing. */
export function withPatientPerks(p: Perks, pt: PatientId): Perks {
  if (pt === 'adult') return p;
  p.patient = pt;
  if (pt === 'athlete') p.startEnergy = (p.startEnergy ?? 0) + 20;
  if (pt === 'child') { p.pathogenHp = 0.9; p.income = Math.round((p.income ?? 1) * 0.9 * 100) / 100; }
  if (pt === 'smoker') p.range = 0.95;
  if (pt === 'diabetic') p.whiteBoost = Math.round((p.whiteBoost ?? 1) * 0.75 * 100) / 100;
  if (pt === 'elderly') { p.cellSpeed = Math.round((p.cellSpeed ?? 1) * 0.75 * 100) / 100; p.whiteBoost = Math.round((p.whiteBoost ?? 1) * 0.85 * 100) / 100; }
  if (pt === 'immuno') p.noFreeWhite = true;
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
export function perksOf(c: Career, seals: Record<string, string[]> = {}, withPatient = true): Perks {
  const lvl = (id: UpgradeId) => c.bought[id] ?? 0;
  const mastered = (id: string) => masteredOrgan(seals, id), stars = starsOf(c), star = (n: number) => stars >= n;
  const allDmg = star(STAR_REWARDS[2].stars) ? 0.03 : 0;
  // (IgM, IgG, IgA and IgD train their own abilities, below; the rest grow stronger)
  const trainsDmg = (t: NodeType) => t === 'ige' || t === 'ifn' || t === 'cmp';
  const dmg = (t: NodeType) => Math.round((1 + (trainsDmg(t) ? DMG_STEP * lvl(`dmg-${t}` as UpgradeId) : 0) + allDmg + (t === 'igg' && mastered('stomach') ? 0.05 : 0) + (t === 'cmp' && mastered('knee') ? 0.05 : 0)) * 100) / 100;
  const stock: Partial<Record<Unit, number>> = {};
  if (lvl('headStart') >= 1) stock.mast = 1;
  if (lvl('headStart') >= 2) stock.neutrophil = 1;
  if (mastered('kidney')) stock.white = 1;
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
  const income = 1 + (mastered('liver') ? 0.05 : 0) + (star(STAR_REWARDS[3].stars) ? 0.05 : 0);
  if (income > 1) p.income = Math.round(income * 100) / 100;
  if (mastered('lungs')) p.slowTime = 1.25;
  if (mastered('spleen')) p.basoOff = 5;
  if (mastered('lymphnode')) p.levelCost = 0.9;
  if (mastered('skin')) p.cellSpeed = 1.15;
  if (withPatient && c.sepsis && Object.keys(c.sepsis).length) p.sepsis = { ...c.sepsis };
  const pt = withPatient ? c.patient : undefined;
  if (pt) withPatientPerks(p, pt);
  return p;
}

// ── Organ mastery perks: earning all of an organ's seals gives a small lasting bonus on every organ ──
/** The seals an organ has (its three; the stewardship seal is apart). */
const SEALS_PER_ORGAN = 3;
export const masteredOrgan = (seals: Record<string, string[]>, id: string) => (seals[id] ?? []).filter((x) => x !== 'stewardship').length >= SEALS_PER_ORGAN;
export const MASTERY_PERKS: Record<string, string> = {
  heart: '+10 starting energy on every organ.',
  lungs: 'IgA slows last 25% longer.',
  liver: '+5% energy from kills and cleared waves.',
  kidney: 'A white cell waiting at the start of every organ, on top of the wave\'s free one.',
  spleen: 'Basophils cost 5 less energy.',
  marrow: 'Mast cells burst 20% wider and harder.',
  stomach: '+5% IgG damage.',
  lymphnode: 'Node level-ups cost 10% less energy.',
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

/** An organ's bacteria that need an IgG target borrowed (all but S. aureus, for a career). */
export const missingTargets = (level: number, perks: Perks): BacteriumType[] => organBacteria(level).filter((b) => !perks.targets.includes(b));

/** Gold for winning organ `level` (0-based) with `healthLeft`: full on the first clear, a quarter on a replay, scaled
 *  by the difficulty and the organ's own `goldMul` (the stomach, easier than its place, pays three quarters). */
export function goldFor(level: number, healthLeft: number, firstClear: boolean, mode: Difficulty = 'normal'): number {
  const full = Math.round((CONFIG.goldPerOrgan * (level + 1) + 4 * healthLeft) * CONFIG.difficulty[mode].gold * (LEVELS[level]?.goldMul ?? 1));
  return firstClear ? full : Math.floor(full / 4);
}

export function buyCheck(c: Career, id: UpgradeId): { ok: boolean; reason: string; price: number } {
  if (!UPGRADES[id]) return { ok: false, reason: 'Not sold in the shop.', price: 0 };
  const prices = UPGRADES[id].prices, have = c.bought[id] ?? 0, need = NEEDS[id];
  if (have >= prices.length) return { ok: false, reason: 'Already at the top level.', price: 0 };
  if (need && !c.bought[need]) return { ok: false, reason: `Needs ${UPGRADES[need].name} first.`, price: prices[have] };
  if (c.gold < prices[have]) return { ok: false, reason: 'Not enough gold.', price: prices[have] };
  return { ok: true, reason: '', price: prices[have] };
}
export function buy(c: Career, id: UpgradeId): { ok: boolean; reason: string } {
  const chk = buyCheck(c, id);
  if (!chk.ok) return { ok: false, reason: chk.reason };
  c.gold -= chk.price;
  c.bought[id] = (c.bought[id] ?? 0) + 1;
  return { ok: true, reason: '' };
}

/** A build phase, enough to put the player back where they were. */
export interface RunSave {
  level: number; wave: number; heartHp: number; energy: number;
  /** (Old saves: NO, no longer used.) */
  no?: number;
  nodes: { site: string; type: NodeType; targets: BacteriumType[]; wavesFought: number; kills?: number; bossKills?: number; lastStand?: number; mvp?: number; boostDealt?: number; dealt?: number; priority?: Priority; cost?: number; level?: 2 | 3; levelPaid?: number; paid?: number; discounted?: boolean; wear?: number }[];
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
  /** The daily challenge's date, when the game is one. */
  daily?: string;
  /** An organ of a One Body, One Life run, and whether it is the finale. */
  rogue?: boolean; finale?: boolean; custom?: string;
  /** This organ's fever is used. */
  feverUsed?: boolean;
  /** Endless: what killed pathogens in the run's earlier stages (the infection adapts to it). */
  adapt?: Partial<Record<NodeType | 'cell', number>>;
  /** Experimental: research cards chosen on this organ (in order), the three on offer, and the challenges taken on. */
  research?: string[]; offer?: string[]; challenges?: string[];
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
  /** The heart's guided first wave has been finished or skipped. */
  tutorialSeen: boolean;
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
  /** One Body, One Life: the run under way (null or absent: none), the best runs, and the seed for the next. */
  rogue?: RogueRun | null; rogueBoard?: RogueRecord[]; rogueSeed?: number;
  /** Daily Outbreaks played (social.ts), newest first: the last 30 days. */
  outbreaks?: OutbreakResult[];
  /** The run's patient, the three on offer when one is to be chosen, and the seed for the next offer. */
  patient?: PatientId; patientOffer?: PatientId[]; patientSeed?: number;
  /** Tries used on the next organ to clear (the run ends when the last fails). */
  tries?: { level: number; used: number };
  /** The daily challenge: the last date its gold was paid, and the streak of days in a row won. */
  daily?: { won: string; streak: number };
  // ── a new player's first hour (src/firstHour.ts) ──
  /** Menu modes opened at least once (no longer marked new). */ seenModes?: string[];
  /** The immune combinations set off at least once, in the order found: the collection in the Field Guide. */ combosFound?: string[];
  /** The most of the heart's waves cleared in one go (opens the early modes, src/firstHour.ts). */ heartWaves?: number;
  /** The organ the player has taken help on (more energy and a white cell each try, until it is cleared). */ assist?: number;
  /** The feedback card has been offered. */ feedbackAsked?: boolean;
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
export interface EndlessRun { stages: number; waves: number; date: string }

/** Where things are kept. localStorage, or a stand-in in tests. */
export interface KV { get(k: string): string | null; set(k: string, v: string): void }

export const SAVE_KEY = 'dth-career-v1';
/** An unreadable (or newer) save is copied here before a fresh career replaces it, so it is never lost. */
export const BACKUP_KEY = 'dth-career-unreadable';

export function freshCareer(): Career {
  const n = LEVELS.length;
  return { version: 1, organs: LEVELS.map((L) => L.id), gold: 0, cleared: Array(n).fill(false), best: Array(n).fill(0), bought: {}, shop: 2, run: null, tutorialSeen: false, tips: [], difficulty: 'normal', endless: {} };
}

const safeGet = (kv: KV, k: string) => { try { return kv.get(k); } catch { return null; } };
const safeSet = (kv: KV, k: string, v: string) => { try { kv.set(k, v); } catch { /* no storage: this visit only */ } };

export function loadCareer(kv: KV): Career {
  const raw = safeGet(kv, SAVE_KEY);
  if (raw != null) {
    const c = parse(raw);
    if (c) return c;
    // unreadable, or from a newer version: keep it aside (beside any kept before), play on with a fresh career
    keepAside(kv, raw);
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
  { const r = readRun(o.rogue); if (r) c.rogue = r; }
  if (Array.isArray(o.rogueBoard)) c.rogueBoard = o.rogueBoard.filter((x: RogueRecord) => x && Number.isInteger(x.steps) && typeof x.won === 'boolean' && (PATIENT_IDS as string[]).includes(x.patient)).slice(0, CONFIG.rogue.board);
  if (Number.isInteger(o.rogueSeed)) c.rogueSeed = o.rogueSeed;
  if (Array.isArray(o.outbreaks)) c.outbreaks = o.outbreaks.filter((x) => x && typeof x.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x.date) && Number.isInteger(x.cleared) && Number.isInteger(x.of)).slice(0, 30)
    .map((x) => ({ date: x.date, cleared: Math.max(0, x.cleared), of: Math.max(1, x.of), body: Math.max(0, Math.min(100, x.body | 0)), won: !!x.won, grid: typeof x.grid === 'string' ? x.grid.slice(0, 40) : '' }));
  if (o.daily && typeof o.daily === 'object' && typeof o.daily.won === 'string' && Number.isInteger(o.daily.streak) && o.daily.streak >= 1) c.daily = { won: o.daily.won.slice(0, 10), streak: o.daily.streak };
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
  c.difficulty = DIFFICULTIES.includes(o.difficulty as Difficulty) ? o.difficulty as Difficulty : 'normal';
  // endless boards, one per difficulty: whole non-negative counts and a date (boards from the old one-organ endless,
  // kept by organ, don't carry over)
  if (o.endless && typeof o.endless === 'object') for (const d of DIFFICULTIES) {
    const runs = (o.endless as Record<string, unknown>)[d];
    if (!Array.isArray(runs)) continue;
    const ok = (r: EndlessRun) => !!r && Number.isInteger(r.stages) && r.stages >= 0 && Number.isInteger(r.waves) && r.waves >= 0 && typeof r.date === 'string';
    c.endless[d] = runs.filter(ok).map((r) => ({ stages: r.stages, waves: r.waves, date: r.date.slice(0, 10) })).sort(byDistance).slice(0, CONFIG.endless.boardSize);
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
const byDistance = (a: EndlessRun, b: EndlessRun) => b.stages - a.stages || b.waves - a.waves;

// ── Tries: the next organ to clear has three; the third failing ends the run ──
export const TRIES = 3;
/** The next organ to clear (−1 once every organ is). */
export const frontier = (c: Career) => LEVELS.findIndex((_, i) => !c.cleared[i]);
/** Is this game one whose tries count: the next organ to clear, at the career's difficulty (not a replay, a challenge
 *  replay, the daily or endless)? */
export const countsTries = (c: Career, s: { level: number; endless: boolean; daily?: string; custom?: string; rogue?: boolean; perks: { mode?: Difficulty } }) =>
  !s.endless && !s.daily && !s.custom && !s.rogue && s.level === frontier(c) && (s.perks.mode ?? c.difficulty) === c.difficulty;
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
    nodes: s.nodes.map((n) => ({ site: n.site, type: n.type, targets: [...n.targets], wavesFought: n.wavesFought, ...(n.kills ? { kills: n.kills } : {}), ...(n.bossKills ? { bossKills: n.bossKills } : {}), ...(n.lastStand ? { lastStand: n.lastStand } : {}), ...(n.mvp ? { mvp: n.mvp } : {}), ...(n.boostDealt ? { boostDealt: Math.round(n.boostDealt) } : {}), ...(n.dealt ? { dealt: Math.round(n.dealt) } : {}), ...(n.priority ? { priority: n.priority } : {}), ...(n.cost ? { cost: n.cost } : {}), ...(n.level ? { level: n.level, levelPaid: n.levelPaid ?? 0 } : {}), ...(n.paid != null ? { paid: n.paid, discounted: !!n.discounted } : {}), ...(n.wear ? { wear: Math.round(n.wear) } : {}) })),
    borrowed: [...s.borrowed],
    bile: s.bile.map((p) => ({ x: p.x, y: p.y })),
    freeNodes: true,
    ...(s.stage ? { stage: s.stage } : {}),
    ...(Object.values(s.stock).some(Boolean) ? { stock: { ...s.stock } } : {}),
    ...(Object.keys(s.lodged).length ? { lodged: { ...s.lodged } } : {}),
    ...(s.vary ? { vary: s.vary } : {}),
    ...(s.goldEarned ? { goldEarned: s.goldEarned } : {}),
    ...(s.perks.mode !== undefined ? { mode: s.perks.mode } : {}),
    ...(s.daily ? { daily: s.daily } : {}),
    ...(s.rogue ? { rogue: true, ...(s.finale ? { finale: true } : {}) } : {}),
    ...(s.custom ? { custom: s.custom } : {}),
    ...(s.feverUsed ? { feverUsed: true } : {}),
    ...(s.adapt && Object.keys(s.adapt).length ? { adapt: { ...s.adapt } } : {}),
    ...(s.research?.length ? { research: [...s.research] } : {}),
    ...(s.offer?.length ? { offer: [...s.offer] } : {}),
    ...(s.challenges?.length ? { challenges: [...s.challenges] } : {}),
    stats: JSON.parse(JSON.stringify(s.stats)) as RunStats,
  };
}

/** Put a finished endless run on its difficulty's board (kept to the best `boardSize`). Returns its place (1 = best),
 *  or 0 if it didn't make the board. */
export function recordEndless(c: Career, stages: number, waves: number, date: string): number {
  const run = { stages, waves, date: date.slice(0, 10) };
  // a stable sort with the new run last: on a tie, the earlier run stays ahead
  const board = [...(c.endless[c.difficulty] ?? []), run].sort(byDistance);
  c.endless[c.difficulty] = board.slice(0, CONFIG.endless.boardSize);
  return c.endless[c.difficulty]!.indexOf(run) + 1;
}

/** Where the last endless run placed on its board (1 = best, 0 = off it), for the end screen. */
export let lastPlace = 0;

/** An organ was won or lost: record it, pay the gold earned for every wave cleared (and a bonus for a win) and end the
 *  run. Returns the gold paid. In endless, a stage won pays its waves and the run goes on (the caller starts the next
 *  stage); a stage lost pays its waves and ends the run, which goes on the leaderboard. */
/** Gold the last failed organ cost (0 after a win, or an endless run). */
export let lastGoldLost = 0;
export function onOrganEnd(c: Career, s: State, date = new Date().toISOString()): number {
  lastGoldLost = 0;
  if (s.rogue || s.custom) {
    // an organ of a One Body, One Life run, or a custom challenge: nothing to the career's organs, tries or stars; the run pays when it ends
    lastExtras = []; lastBests = []; lastStarsGained = 0; lastDaily = null;
    c.run = null;
    tally(c, s, 0);
    return 0;
  }
  if (s.daily) {
    // the daily: its gold once a day, on a win; nothing lost, no stars or records
    lastExtras = []; lastBests = []; lastStarsGained = 0; lastDaily = null;
    let paid = 0;
    if (s.phase === 'victory') {
      const d = c.daily, again = d?.won === s.daily, streak = again ? d!.streak : d && d.won === dayBefore(s.daily) ? d.streak + 1 : 1;
      paid = again ? 0 : dailyGold(s.level, streak);
      if (!again) c.daily = { won: s.daily, streak };
      lastDaily = { paid, streak, again };
      c.gold += paid;
    }
    c.run = null;
    tally(c, s, paid);
    return paid;
  }
  // a harder patient pays more for everything the organ earns (the daily and endless have none)
  const pg = patientGold(s);
  let paid = Math.round(s.goldEarned * pg);
  c.gold += paid;
  if (s.endless) {
    if (s.phase === 'victory') {
      // the run goes on: saved as the next stage's start, so leaving now and coming back carries on from there
      const k = s.stage + 1, next = LEVELS[(k - 1) % LEVELS.length];
      c.run = { level: (k - 1) % LEVELS.length, wave: 1, heartHp: next.hp, energy: Math.round(next.startEnergy * CONFIG.difficulty[c.difficulty].energy), nodes: [], stage: k, ...(s.vary ? { vary: s.vary + k } : {}), adapt: adaptAfter(s) };
      tally(c, s, paid);
      return paid;
    }
    lastPlace = recordEndless(c, s.stage - 1, Math.max(0, s.wave - 1), date);
    c.run = null;
    tally(c, s, paid);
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
    if (won && !won[s.level]) { bonus = Math.round(goldFor(s.level, s.heartHp, true, 'normal') * CHALLENGE_GOLD[mode]!); won[s.level] = true; lastExtras.push(`${CONFIG.difficulty[mode].name} first win: +${bonus}`); }
    else bonus = goldFor(s.level, s.heartHp, !c.cleared[s.level], mode);
    if (s.heartHp >= LEVELS[s.level].hp) { const f = Math.round(flawlessGold(s.level) * CONFIG.difficulty[mode].gold); bonus += f; lastExtras.push(`flawless: +${f}`); }
    // challenges taken on before the first wave (experimental): a share more of the win's gold
    if (s.challenges?.length) { const g = Math.round(bonus * challengeGold(s.challenges)); bonus += g; lastExtras.push(`challenges: +${g}`); }
    const starsBefore = starsOf(c);
    for (const k of [...(c.contracts?.list ?? [])]) if (contractMet(k, s)) {
      bonus += k.gold; lastExtras.push(`contract: +${k.gold}`);
      c.contracts!.list = c.contracts!.list.filter((x) => x !== k);
    }
    const sg = starGold(c) * pg;
    if (sg !== 1) bonus = Math.round(bonus * sg);
    if (pg !== 1) lastExtras.push(`${PATIENTS[s.perks.patient!].short.toLowerCase()} patient: gold ×${pg}`);
    c.gold += bonus; paid += bonus;
    c.cleared[s.level] = true;
    // a replay that beats the organ's records (a first clear sets them; it beats nothing)
    const f = (c.fewest ??= LEVELS.map(() => -1)), leaks = s.stats.leaks ?? 0, before = wasCleared;
    lastBests = [];
    if (before && s.heartHp > (c.best[s.level] ?? 0)) lastBests.push({ kind: 'health', was: c.best[s.level] ?? 0, now: s.heartHp });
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
/** The last daily win: gold paid (0 if today's was already won), and the streak. */
export let lastDaily: { paid: number; streak: number; again: boolean } | null = null;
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
