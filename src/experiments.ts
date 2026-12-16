// Experimental systems, each off unless the player turns it on in Settings (the game as designed is untouched with
// them off): research cards offered after cleared waves, telegraphed events during waves, and optional challenges
// taken on before an organ's first wave for more gold. Everything here is seeded by the organ, the wave and the stage,
// never by the game's own random source, so turning a system on doesn't change how the rest of the game falls out.
import { CONFIG, LEVELS, NODE_TYPES, type Handicap, type NodeType, type VesselId } from './config';
import type { Perks } from './career';
import { unitAllowed, type State } from './sim';

/** What is switched on (Settings writes it; the simulation reads it when it offers, schedules or allows). */
export const experiments = {
  research: false,
  events: false,
  challenges: false,
  /** Each event kind can be left out on its own. */
  eventKinds: { surge: true, clot: true, rush: true, mutation: true, reinforce: true, blockage: true } as Record<EventKind, boolean>,
};

/** A seeded generator (mulberry32) from a few numbers: the same organ, wave and stage always give the same draws. */
export function seeded(...xs: number[]): () => number {
  let a = xs.reduce((h, x) => Math.imul(h ^ Math.round(x * 1000 + 7), 2654435761) >>> 0, 0x9e3779b9);
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
/** The organ's own seed, and the game's shuffle (each new game varies its vessels, kept in its save): the same game
 *  always offers and brings the same, but games differ. */
const organSeed = (s: State) => (LEVELS[s.level].seed ?? s.level + 1) + (s.vary ?? 0) * 0.001;

// ── Research cards ──
export interface Card {
  id: string; name: string; text: string; rare?: boolean;
  /** What it does for the rest of the organ (kept through a save, as the run's research is). */
  perk?: (p: Perks) => Perks;
  /** What it does once, the moment it is chosen. */
  now?: (s: State) => void;
  /** Offered only when it can help here. */
  ok?: (s: State) => boolean;
}
const mul = (k: keyof Perks, f: number) => (p: Perks): Perks => ({ ...p, [k]: ((p[k] as number | undefined) ?? 1) * f });
const add = (k: keyof Perks, n: number) => (p: Perks): Perks => ({ ...p, [k]: ((p[k] as number | undefined) ?? 0) + n });
const dmg = (types: NodeType[], f: number) => (p: Perks): Perks => ({ ...p, dmg: Object.fromEntries(NODE_TYPES.map((t) => [t, p.dmg[t] * (types.includes(t) ? f : 1)])) as Record<NodeType, number> });
/** A node kind that can be built on this organ. */
const opens = (t: NodeType) => (s: State) => s.endless || s.level >= (CONFIG.nodes[t].from ?? 0);
const stockUp = (u: keyof State['stock'], n: number) => (s: State) => { s.stock[u] = Math.min(u === 'mast' ? CONFIG.mastCell.max : CONFIG.cells[u].max, s.stock[u] + n); };
const NODE_NAMES: Partial<Record<NodeType, [string, string]>> = {
  igm: ['Pentamer binding', 'IgM'], igg: ['Affinity maturation', 'IgG'], iga: ['Mucosal priming', 'IgA'], ige: ['Sensitisation', 'IgE'],
  cmp: ['Classical pathway', 'complement'], ifn: ['Antiviral state', 'interferon'],
};
export const CARDS: Card[] = [
  ...(Object.entries(NODE_NAMES) as [NodeType, [string, string]][]).map(([t, [name, short]]): Card => ({ id: `dmg-${t}`, name, text: `${short} nodes deal 12% more damage.`, perk: dmg([t], 1.12), ok: opens(t) })),
  { id: 'dmg-all', name: 'Class switching', text: 'Every lymph node deals 6% more damage.', perk: dmg([...NODE_TYPES], 1.06) },
  { id: 'dmg-all-rare', name: 'Somatic hypermutation', text: 'Every lymph node deals 12% more damage.', perk: dmg([...NODE_TYPES], 1.12), rare: true },
  { id: 'range', name: 'Lymphatic reach', text: 'Lymph nodes reach 8% further.', perk: mul('range', 1.08) },
  { id: 'cooldown', name: 'Rapid response', text: 'Lymph nodes fire 8% more often.', perk: mul('cooldown', 0.92) },
  { id: 'cooldown-rare', name: 'Cytokine storm', text: 'Lymph nodes fire 15% more often.', perk: mul('cooldown', 0.85), rare: true },
  { id: 'income', name: 'Metabolic surplus', text: '10% more energy from kills and cleared waves.', perk: mul('income', 1.1) },
  { id: 'slow', name: 'Mucus coat', text: 'IgA\'s slowing lasts 30% longer.', perk: mul('slowTime', 1.3) },
  { id: 'levels', name: 'Germinal centres', text: 'Levelling up a node costs 20% less.', perk: mul('levelCost', 0.8) },
  { id: 'cellSpeed', name: 'Chemotaxis', text: 'Cells sent up vessels move 20% faster.', perk: mul('cellSpeed', 1.2) },
  { id: 'white', name: 'Primed leukocytes', text: 'White cells fight 15% harder and last 15% longer.', perk: mul('whiteBoost', 1.15) },
  { id: 'mast', name: 'Histamine stores', text: 'Mast cell bursts are 20% bigger and stronger.', perk: mul('mastBurst', 1.2) },
  { id: 'neutro', name: 'Voracious neutrophils', text: 'Each neutrophil engulfs one more bacterium before it dies.', perk: add('neutroEats', 1), ok: (s) => (s.perks.neutroEats ?? 1) < 3 },
  { id: 'splash', name: 'Agglutination', text: 'IgM hits splash 15% of their damage onto pathogens beside the target.', perk: add('igmSplash', 0.15) },
  { id: 'igeLife', name: 'Long-lived IgE', text: 'IgE nodes burn out one wave later.', perk: add('igeLife', 1) },
  // immune activation: calmer, quicker to rouse, or roused from the start
  { id: 'act-calm', name: 'Anti-inflammatory', text: 'Immune activation settles 50% faster.', perk: mul('actDecay', 1.5) },
  { id: 'act-gain', name: 'Pro-inflammatory', text: 'Combinations and fevers raise immune activation 30% more.', perk: mul('actGain', 1.3) },
  { id: 'act-primed', name: 'Primed immunity', text: 'Every wave starts with immune activation heightened (from the next wave).', perk: (p) => ({ ...p, actStart: Math.max(p.actStart ?? 0, CONFIG.synergy.activation.heightened) }), ok: (s) => (s.perks.actStart ?? 0) < CONFIG.synergy.activation.heightened, rare: true },
  { id: 'baso', name: 'Basophil recruitment', text: 'Basophils cost 5 energy less.', perk: add('basoOff', 5) },
  { id: 'cells', name: 'Marrow output', text: 'Every cell costs 10% less.', perk: add('cheapCells', 1), ok: (s) => (s.perks.cheapCells ?? 0) < 4 },
  { id: 'abx', name: 'Pharmacy stock', text: 'One more antibiotic dose every wave.', perk: add('abxExtra', 1), ok: (s) => !!s.perks.antibiotic },
  { id: 'abxOther', name: 'Broad spectrum', text: 'Antibiotics work 25% better on the other Gram stain.', perk: mul('abxOther', 1.25), ok: (s) => !!s.perks.antibiotic },
  { id: 'energy', name: 'Glycogen reserve', text: '+60 energy now.', now: (s) => { s.energy += 60; } },
  { id: 'energy-rare', name: 'Fat stores', text: '+120 energy now.', now: (s) => { s.energy += 120; }, rare: true },
  { id: 'heal', name: 'Tissue repair', text: 'The organ regains 3 health now.', now: (s) => { s.heartHp = Math.min(LEVELS[s.level].hp, s.heartHp + 3); }, ok: (s) => s.heartHp < LEVELS[s.level].hp },
  { id: 'heal-rare', name: 'Regeneration', text: 'The organ regains 6 health now.', now: (s) => { s.heartHp = Math.min(LEVELS[s.level].hp, s.heartHp + 6); }, ok: (s) => s.heartHp < LEVELS[s.level].hp - 2, rare: true },
  { id: 'whites', name: 'Reserve leukocytes', text: 'Two white cells join those waiting.', now: stockUp('white', 2), ok: (s) => unitAllowed(s, 'white') },
  { id: 'neutros', name: 'Left shift', text: 'Two neutrophils join those waiting.', now: stockUp('neutrophil', 2), ok: (s) => unitAllowed(s, 'neutrophil') },
  { id: 'basos', name: 'Basophilia', text: 'A basophil joins those waiting.', now: stockUp('basophil', 1), ok: (s) => unitAllowed(s, 'basophil') },
  { id: 'masts', name: 'Mast cell stores', text: 'A mast cell joins those waiting.', now: stockUp('mast', 1), ok: (s) => unitAllowed(s, 'mast') },
  { id: 'army', name: 'Bone marrow surge', text: 'Three white cells and a neutrophil join those waiting.', now: (s) => { stockUp('white', 3)(s); stockUp('neutrophil', 1)(s); }, ok: (s) => unitAllowed(s, 'white') && unitAllowed(s, 'neutrophil'), rare: true },
];
export const cardById = (id: string) => CARDS.find((c) => c.id === id);

/** The three cards offered after wave `s.wave - 1` (a rare card is a third as likely as another). */
export function offerFor(s: State): string[] {
  const R = seeded(organSeed(s), s.wave, s.stage, (s.research ?? []).length, 11);
  const pool = CARDS.filter((c) => !(s.research ?? []).includes(c.id) && (c.ok?.(s) ?? true));
  const out: string[] = [];
  while (out.length < 3 && pool.length) {
    const w = pool.map((c) => (c.rare ? 1 : 3)), total = w.reduce((a, b) => a + b, 0);
    let x = R() * total, i = 0;
    while (x >= w[i]) { x -= w[i]; i++; }
    out.push(pool[i].id); pool.splice(i, 1);
  }
  return out;
}
/** The run's perks with its research applied, in the order chosen. */
export const withResearch = (p: Perks, ids: string[]) => ids.reduce((q, id) => cardById(id)?.perk?.(q) ?? q, p);

/** Choose a card on offer (or `null`: none this time). */
export function chooseCard(s: State, id: string | null): boolean {
  if (!s.offer || s.phase !== 'prep') return false;
  if (id === null) { s.offer = null; return true; }
  const c = cardById(id);
  if (!c || !s.offer.includes(id)) return false;
  (s.research ??= []).push(id);
  if (c.perk) s.perks = c.perk(s.perks);
  c.now?.(s);
  s.offer = null;
  return true;
}

// ── Events: one now and then during a wave, announced a few seconds before it comes ──
export type EventKind = 'surge' | 'clot' | 'rush' | 'mutation' | 'reinforce' | 'blockage';
/** How strong each is (the simulation reads these): a surge's speed ×, the damage × a clot's trapped pathogens take,
 *  a rush's fire rate ×, a mutation's health ×. (A clot that slowed pathogens made them bunch up and arrive together
 *  when it cleared: worse than nothing, so it traps them for the nodes instead.) */
export const EVENT_POWER = { surge: 1.2, clot: 1.3, rush: 1.3, mutation: 1.15 };
export const EVENTS: Record<EventKind, { name: string; good: boolean; dur: number; vessel: boolean; text: string }> = {
  surge: { name: 'Blood surge', good: false, dur: 8, vessel: true, text: 'pathogens on it move 20% faster for 8 s' },
  clot: { name: 'Clotting', good: true, dur: 6, vessel: true, text: 'fibrin traps the pathogens on it: they take 30% more damage for 6 s' },
  rush: { name: 'Cytokine rush', good: true, dur: 8, vessel: false, text: 'every lymph node fires 30% more often for 8 s' },
  mutation: { name: 'Mutation', good: false, dur: 10, vessel: false, text: 'pathogens entering in the next 10 s have 15% more health' },
  reinforce: { name: 'Reinforcements', good: true, dur: 0, vessel: false, text: 'two white cells arrive to wait at the organ' },
  blockage: { name: 'Lymph blockage', good: false, dur: 3, vessel: true, text: 'its lymph nodes can\'t fire for 3 s' },
};
export const EVENT_WARNING = 5;
export interface LiveEvent { kind: EventKind; vessel?: VesselId; at: number; told?: boolean; begun?: boolean }

/** This wave's event, if one comes (most waves from the second on, never in the daily, and never a hindrance in the
 *  boss wave): what, where and when. */
export function scheduleEvent(s: State): LiveEvent | null {
  if (!experiments.events || s.daily || s.wave < 2) return null;
  const boss = s.wave >= LEVELS[s.level].waves.length;
  const kinds = (Object.keys(EVENTS) as EventKind[]).filter((k) => experiments.eventKinds[k] && (!boss || EVENTS[k].good));
  const R = seeded(organSeed(s), s.wave, s.stage, 23);
  if (!kinds.length || R() > 0.6) return null;
  const kind = kinds[Math.floor(R() * kinds.length)], vs = LEVELS[s.level].map.vessels;
  const last = Math.max(12, ...s.spawns.map((x) => x.at));
  return { kind, vessel: EVENTS[kind].vessel ? vs[Math.floor(R() * vs.length)].id : undefined, at: EVENT_WARNING + 1 + R() * Math.max(1, last * 0.6 - EVENT_WARNING - 1) };
}
/** Is the wave's event under way now? */
export const eventOn = (s: State, kind: EventKind) => !!s.event && s.event.kind === kind && s.event.begun === true && s.waveTime < s.event.at + EVENTS[kind].dur;

// ── Optional challenges: taken on before an organ's first wave, for more gold on a win ──
export type ChallengeId = 'swift' | 'hardy' | 'scarce' | 'sluggish' | 'lean' | 'costly';
export const CHALLENGES: Record<ChallengeId, { name: string; text: string; gold: number; h: Partial<Handicap> }> = {
  swift: { name: 'Quickened', text: 'Pathogens move 15% faster.', gold: 0.2, h: { speed: 1.15 } },
  hardy: { name: 'Hardy strains', text: 'Pathogens have 15% more health.', gold: 0.2, h: { hp: 1.15 } },
  scarce: { name: 'Scarce antibodies', text: 'Every lymph node costs 15 energy more.', gold: 0.15, h: { nodeCost: 15 } },
  sluggish: { name: 'Sluggish nodes', text: 'Lymph nodes take 15% longer between shots.', gold: 0.2, h: { cooldown: 1.15 } },
  lean: { name: 'Lean times', text: '15% less energy from kills and cleared waves.', gold: 0.15, h: { income: 0.85 } },
  costly: { name: 'Costly cells', text: 'Every cell costs 30% more.', gold: 0.1, h: { cellCost: 1.3 } },
};
export const CHALLENGE_IDS = Object.keys(CHALLENGES) as ChallengeId[];
/** Can challenges be taken on, or dropped, now? (Before an organ's first wave, on a campaign organ.) */
export function challengeCheck(s: State): { ok: boolean; reason: string } {
  if (!experiments.challenges) return { ok: false, reason: 'Challenges are off (Settings, Experimental).' };
  if (s.endless || s.daily) return { ok: false, reason: 'Challenges are for the career\'s organs.' };
  if (s.wave !== 1 || s.phase !== 'prep') return { ok: false, reason: 'Challenges are chosen before the first wave.' };
  return { ok: true, reason: '' };
}
export function toggleChallenge(s: State, id: ChallengeId): boolean {
  if (!challengeCheck(s).ok || !CHALLENGES[id]) return false;
  const cur = s.challenges ?? [];
  s.challenges = cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id];
  if (!s.challenges.length) s.challenges = undefined;
  return true;
}
/** The extra share of a win's gold the challenges taken on pay. */
export const challengeGold = (ids: ChallengeId[] = []) => ids.reduce((a, id) => a + (CHALLENGES[id]?.gold ?? 0), 0);
/** The organ's own handicap with the challenges taken on added to it (multipliers multiply, additions add). */
const merged = new WeakMap<object, { key: string; h: Handicap }>();
export function withChallenges(base: Handicap, ids: ChallengeId[] | undefined, owner: object): Handicap {
  if (!ids?.length) return base;
  const key = ids.join(','), m = merged.get(owner);
  if (m && m.key === key) return m.h;
  const h: Handicap = { ...base };
  for (const id of ids) for (const [k, v] of Object.entries(CHALLENGES[id].h) as [keyof Handicap, number][]) {
    if (k === 'nodeCost' || k === 'igeLife') (h[k] as number) = ((h[k] as number | undefined) ?? 0) + v;
    else (h[k] as number) = ((h[k] as number | undefined) ?? 1) * v;
  }
  merged.set(owner, { key, h });
  return h;
}
