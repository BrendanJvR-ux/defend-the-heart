// Duels: infection against immunity. Attack mode: the player is the infection. Within a budget they choose which
// pathogens to send, up which vessels, how many and when, holding back infection to spend during the wave
// (reinforcements, and abilities with cooldowns), and take a mutation card before each attack; the organ is defended by
// the scripted defender (it builds lymph nodes without seeing the attack, then sends its white cell as the wave comes)
// or by a defence another player built and shared. The attack wins if the organ's health reaches 0. Defending, the
// player holds an organ against an outbreak another player drew up and shared, or against the AI's, which sees the
// defence before it strikes. Everything runs in the simulation (sim.ts calls in through `duelHooks`), so a duel replays
// exactly; codes are versioned and checked. Pure logic, no DOM. Nothing here reads or writes the career or its saves.
import { onMap, attackCombosTick, attackComboBreach, attackComboAbility, attackComboDivide } from './attackCombos';
import { CONFIG, LEVELS, BACTERIA, NODE_TYPES, foundIn, type BacteriumType, type NodeType, type PathogenType, type VesselId } from './config';
import { NO_PERKS, organBacteria, type Perks } from './career';
import { routesOf, entryOf, VESSEL_IDS, siteById, entryLength, VESSELS } from './level';
import { newGame, startWave, sendUnit, placeNode, borrowTarget, nodeAt, aliveCells, levelUpNode, nodeLevel, newPathogen, moveCost, roomCheck, duelHooks, STEP, type Spawn, type State, type Duel, type Pathogen } from './sim';
import { blindBuild, buildOn, guardsOn, danger, enough, bestPlace, levelUp } from './defender';

export interface AttackGroup {
  type: PathogenType;
  /** The vessel it comes up (as it enters the map). */
  vessel: VesselId;
  count: number;
  /** Seconds after the wave starts that the first one enters. */
  delay: number;
}

export const ATTACK = {
  maxGroups: 8,
  maxCount: 20,
  maxDelay: 40,
  /** Seconds between pathogens of one group: fast viruses close together, bacteria further apart. */
  spacing: { virus: 0.7, bacterium: 1.3 },
  /** Bosses: at most this many in one attack (each group of one). */
  maxBosses: 1,
  /** At most this many pathogens up any one vessel in an attack (a boss counts as one; a small virus, frail and quick,
   *  as half). */
  maxPerVessel: 12,
  /** Health is priced a little more than in proportion (a tough pathogen outlasts several hits): (health / 10) to this power. */
  toughness: 1.25,
  /** A boss's traits make it dearer than its stats alone, by this factor. */
  bossPremium: 1.4,
  /** Bacteria and the small viruses priced apart (tuned so each attack style wins about as often in simulated duels). */
  kindPrice: { bacterium: 1.35, virus: 0.8 },
  /** What infecting white cells adds to a price (a hijacker's lead takes the defender's cells for the rest). */
  infectCost: 3,
  /** Each organ's budget, scaled to give an attack an even chance against it (tuned on simulated matches). */
  scale: { heart: 0.96, lungs: 1.0, liver: 0.93, kidney: 0.55, spleen: 0.77, marrow: 0.84, stomach: 1.06, lymphnode: 0.86, skin: 0.74, knee: 0.85, eye: 0.87 } as Record<string, number>,
  /** Every budget, by this: tuned on simulated matches with the wave played live (squads, abilities, mutations). */
  overall: 0.55,
  /** The AI's outbreak (defending against it) has this share of the budget, by organ: it sees the defence before it
   *  strikes (tuned so it takes about half its games against the scripted defender's blind build, organ by organ:
   *  tests/balance/aiShareProbe.ts). */
  aiShare: { heart: 1.0, lungs: 0.55, liver: 0.53, kidney: 0.9, spleen: 1.05, marrow: 0.7, stomach: 0.705, lymphnode: 0.83, skin: 0.68, knee: 0.61, eye: 0.55 } as Record<string, number>,
  /** The budget: this much per point of the organ's health and per point of its defender's starting energy. */
  budget: { perHp: 8, perEnergy: 0.5 },
  /** A match is the best of three attacks on one organ. */
  rounds: 3,
  /** How strongly the defender reinforces the vessels earlier attacks came up: a vessel that took all of them gets
   *  its nodes counted at 1 / (1 + learn × the number of vessels), so far more of them. */
  learn: 0.5,
  /** The defender learns kinds too: after an attack it aims IgG at the bacteria it has met (most of the budget first),
   *  up to this many kinds besides its organ's own. */
  learnKinds: 2,
  /** A big group of viruses is a swarm: from `from` in a group, each one more adds speed and a share of every hit it
   *  shrugs off, up to the caps. */
  swarm: { from: 8, speedPer: 0.02, speedMax: 0.15, guardPer: 0.02, guardMax: 0.2 },
  /** The defender is slow to react: it sends its white cell up a vessel only once that vessel has been the one in most
   *  danger for this many seconds. */
  switchDelay: 3,
  /** A boss sent in an attack comes alone (not one up every vessel), so it does this times a boss-wave share's harm
   *  when it arrives (1 / 0.55: the boss's full harm). */
  bossHarm: 1 / CONFIG.bossEveryVessel.hpShare,
};

/** What the attacker may send: the bacteria, the small viruses, and the bosses (one at most). */
export const ATTACK_TYPES: PathogenType[] = [
  ...BACTERIA, 'virus', 'jumper', 'hijacker',
  ...(Object.keys(CONFIG.pathogens) as PathogenType[]).filter((t) => CONFIG.pathogens[t].boss),
];
export const isBoss = (t: PathogenType) => !!CONFIG.pathogens[t].boss;
/** What may be sent against this organ (H. pylori and its swarm only against the stomach). */
export const attackTypesFor = (level: number) => ATTACK_TYPES.filter((t) => foundIn(t, LEVELS[level].id));

/** A pathogen's price, from its stats: its health (a boss sends a share of its full health, as in a boss wave),
 *  (a little more than in proportion) weighted by its speed, plus the harm it does on arrival, plus its tricks (infecting cells, jumping, lodging);
 *  a boss's traits make it dearer by `ATTACK.bossPremium`. */
export function pathogenCost(t: PathogenType): number {
  const st = CONFIG.pathogens[t], share = st.boss ? CONFIG.bossEveryVessel.hpShare : 1;
  let c = ((st.hp * share) / 10) ** ATTACK.toughness * (0.5 + st.speed / 60) + st.heartDamage * share * (st.boss ? ATTACK.bossHarm : 1) * 1.5;
  if (st.infects) c += ATTACK.infectCost;
  if (st.jumps) c += 1;
  if (st.lodges) c += 2 * st.lodges.perWave;
  c *= st.boss ? ATTACK.bossPremium : st.taxon ? ATTACK.kindPrice.bacterium : ATTACK.kindPrice.virus;
  return Math.max(1, Math.round(c));
}

/** The attack budget for an organ: more for an organ with more health and a stronger defence (its starting energy). */
export const attackBudget = (level: number) => {
  const L = LEVELS[level];
  return Math.round((L.hp * ATTACK.budget.perHp + L.startEnergy * ATTACK.budget.perEnergy) * (ATTACK.scale[L.id] ?? 1) * ATTACK.overall);
};

export const groupCost = (g: AttackGroup) => pathogenCost(g.type) * g.count;
/** Roughly when a group's first pathogen reaches the organ: its send delay plus the vessel's length at its speed
 *  (swarm included; the organ's own flow, IgA and dilation left out). */
export function arrivalOf(level: number, g: AttackGroup): number {
  const sp = CONFIG.pathogens[g.type].speed * (swarmOf(g)?.speed ?? 1);
  return g.delay + entryLength(level, g.vessel) / sp;
}
export const planCost = (plan: AttackGroup[]) => plan.reduce((a, g) => a + groupCost(g), 0);
/** The vessels pathogens can come up on this organ (as they enter the map). */
export const attackVessels = (level: number) => LEVELS[level].map.vessels.map((v) => ({ id: v.id, name: v.name }));

/** Is this plan allowed? Every group a known type up one of the organ's vessels, sensible numbers, one boss at most,
 *  and the whole of it within the budget. */
export function checkPlan(level: number, plan: AttackGroup[]): { ok: boolean; reason: string; cost: number; budget: number } {
  const budget = attackBudget(level), cost = planCost(plan), A = ATTACK;
  const no = (reason: string) => ({ ok: false, reason, cost, budget });
  if (!LEVELS[level]) return no('Choose an organ.');
  if (!plan.length) return no('Add a group of pathogens to send.');
  if (plan.length > A.maxGroups) return no(`At most ${A.maxGroups} groups.`);
  const vessels = attackVessels(level).map((v) => v.id);
  for (const g of plan) {
    if (!ATTACK_TYPES.includes(g.type)) return no('That pathogen cannot be sent.');
    if (!foundIn(g.type, LEVELS[level].id)) return no(`${CONFIG.pathogens[g.type].plural} are found only in the ${CONFIG.pathogens[g.type].onlyIn}.`);
    if (!vessels.includes(g.vessel)) return no('Choose one of this organ\'s vessels.');
    if (!Number.isInteger(g.count) || g.count < 1) return no('Every group needs at least one pathogen.');
    if (g.count > (isBoss(g.type) ? 1 : A.maxCount)) return no(isBoss(g.type) ? 'A boss comes alone.' : `At most ${A.maxCount} in a group.`);
    if (!(g.delay >= 0 && g.delay <= A.maxDelay)) return no(`Send delays run from 0 to ${A.maxDelay} s.`);
  }
  for (const v of vessels) {
    const n = perVessel(plan, v);
    if (n > A.maxPerVessel) return no(`At most ${A.maxPerVessel} pathogens up one vessel (a virus counts as half): the ${attackVessels(level).find((x) => x.id === v)!.name.toLowerCase()} has ${n}.`);
  }
  if (plan.filter((g) => isBoss(g.type)).length > A.maxBosses) return no(`At most ${A.maxBosses} boss in an attack.`);
  if (cost > budget) return no(`Over budget: ${cost} of ${budget}.`);
  return { ok: true, reason: '', cost, budget };
}

/** The plan as the wave's spawns (the organ's map must be loaded: a forked vessel sends them up its first branch). */
/** A group's swarm boost (null below the swarm size, or for anything but the small viruses). */
export function swarmOf(g: AttackGroup, cards: string[] = []): { speed: number; guard: number; hp?: number } | null {
  const S = ATTACK.swarm, k = g.count - swarmFrom(cards) + 1;
  if (CONFIG.pathogens[g.type].taxon || isBoss(g.type) || k <= 0) return null;
  // (Quorum sensing: a swarm's viruses also have more health)
  const hp = cards.reduce((a, c) => a * (MUTATIONS[c]?.swarmHp ?? 1), 1);
  return { speed: 1 + Math.min(S.speedMax, S.speedPer * k), guard: Math.min(S.guardMax, S.guardPer * k), ...(hp !== 1 ? { hp } : {}) };
}

export function attackSpawns(plan: AttackGroup[], cards: string[] = []): Spawn[] {
  const out: Spawn[] = [];
  for (const g of plan) {
    const gap = CONFIG.pathogens[g.type].taxon ? ATTACK.spacing.bacterium : ATTACK.spacing.virus, swarm = swarmOf(g, cards);
    for (let i = 0; i < g.count; i++) out.push({ type: g.type, vessel: routesOf(g.vessel)[0], at: g.delay + i * gap, ...(swarm ? { swarm } : {}), ...(isBoss(g.type) ? { harm: ATTACK.bossHarm } : {}) });
  }
  return out.sort((a, b) => a.at - b.at);
}

/** The bacteria the defender has learnt to aim at, most of the budget first, beyond its organ's own. */
export function learntKinds(level: number, kinds: Partial<Record<PathogenType, number>> = {}): BacteriumType[] {
  const own = new Set<PathogenType>(['saureus', ...organBacteria(level)]);
  return (Object.entries(kinds) as [PathogenType, number][]).filter(([t]) => (BACTERIA as PathogenType[]).includes(t) && !own.has(t))
    .sort((a, b) => b[1] - a[1]).slice(0, ATTACK.learnKinds).map(([t]) => t as BacteriumType);
}
/** The defender's upgrades: IgG targets for S. aureus, for the bacteria this organ usually meets, and (in a match) for
 *  the ones it has learnt; nothing else. */
export const defenderPerks = (level: number, kinds: Partial<Record<PathogenType, number>> = {}): Perks =>
  ({ ...NO_PERKS, targets: [...new Set(['saureus' as const, ...organBacteria(level), ...learntKinds(level, kinds)])] });

/** How much of a vessel's room a pathogen takes: a small virus half, anything else one. */
export const room = (t: PathogenType) => (CONFIG.pathogens[t].taxon || isBoss(t) ? 1 : 0.5);
/** How much of a vessel's room a plan uses (towards `ATTACK.maxPerVessel`). */
export const perVessel = (plan: AttackGroup[], v: VesselId) => plan.filter((g) => g.vessel === v).reduce((a, g) => a + g.count * room(g.type), 0);

/** A match: the best of three attacks on one organ. `seen` is what the defender has learnt: for each vessel, how much
 *  of the earlier attacks' budget came up it. */
export interface Learnt { seen: Record<VesselId, number>; kinds?: Partial<Record<PathogenType, number>> }
export interface AttackMatch extends Learnt {
  level: number; results: ('won' | 'held')[]; kinds: Partial<Record<PathogenType, number>>;
  /** The mutation cards taken so far (one an attack), and the one chosen for the next; the seed their offers come from. */
  cards: string[]; pick?: string; seed: number;
  /** A shared defence the match is played against (it does not learn), and its code. */
  defence?: Defence; code?: string;
}
export const freshMatch = (level: number, seed = 1, defence?: Defence, code?: string): AttackMatch => ({ level, results: [], seen: {}, kinds: {}, cards: [], seed, ...(defence ? { defence, code } : {}) });
/** The cards offered before the match's next attack (none once the match is over). */
export const matchOffer = (m: AttackMatch) => (matchWinner(m) ? [] : mutationOffer(m.seed, m.results.length, m.cards));
/** The cards the next attack takes into the wave: the match's, and the one just chosen. */
export const nextCards = (m: AttackMatch) => [...m.cards, ...(m.pick ? [m.pick] : [])];
export const matchScore = (m: AttackMatch) => ({ attacker: m.results.filter((r) => r === 'won').length, defender: m.results.filter((r) => r === 'held').length });
/** Who has taken the match (two of three), or null while it is still open. */
export function matchWinner(m: AttackMatch): 'attacker' | 'defender' | null {
  const { attacker, defender } = matchScore(m), need = Math.floor(ATTACK.rounds / 2) + 1;
  return attacker >= need ? 'attacker' : defender >= need ? 'defender' : null;
}
/** The number of the next attack in the match (1 to 3). */
export const matchRound = (m: AttackMatch) => m.results.length + 1;
/** Record a finished attack: its result, and what the defender learns from it (where its budget came). */
export function recordAttack(m: AttackMatch, plan: AttackGroup[], outcome: 'won' | 'held') {
  if (matchWinner(m)) return;
  m.results.push(outcome);
  if (m.pick) { m.cards.push(m.pick); delete m.pick; }
  for (const g of plan) { m.seen[g.vessel] = (m.seen[g.vessel] ?? 0) + groupCost(g); m.kinds[g.type] = (m.kinds[g.type] ?? 0) + groupCost(g); }
}
/** The defender's weight for a route, from what it has seen: 1 everywhere before the first attack. */
export function learntWeight(level: number, seen: Record<VesselId, number>) {
  const total = Object.values(seen).reduce((a, x) => a + x, 0), n = LEVELS[level].map.vessels.length;
  return (r: VesselId) => (total ? 1 + ATTACK.learn * n * ((seen[entryOf(r)] ?? 0) / total) : 1);
}

/** Set up an attack: the organ, its defender's build (made without seeing the plan, all its energy spent; in a match,
 *  heavier on the vessels earlier attacks came up), or a shared defence as it was built; the mutations in force, the
 *  infection held back, and the wave started with the plan. Null if the plan (or the defence) is not allowed. */
export function launchAttack(level: number, plan: AttackGroup[], learnt: Learnt = { seen: {} }, opts: { cards?: string[]; defence?: Defence } = {}): State | null {
  if (!checkPlan(level, plan).ok) return null;
  const cards = opts.cards ?? [];
  const s = opts.defence ? buildDefence(opts.defence) : newGame(level, defenderPerks(level, learnt.kinds));
  if (!s || s.level !== level) return null;
  s.attack = true;
  if (!opts.defence) defenderBuild(s, learnt.seen, learntKinds(level, learnt.kinds));
  s.plan = attackSpawns(plan, cards);
  s.duel = freshDuel('attack', true, cards, Math.min(attackBudget(level) - planCost(plan), reserveCap(level)));
  startWave(s);
  return s;
}

/** A defending duel: the organ under standard conditions (no career upgrades; IgG aimed at its own bacteria), the
 *  player to build and then hold it against a shared outbreak, or (none given) the AI's, drawn up when the wave starts. */
export function launchDefence(level: number, outbreak: Outbreak | null): State | null {
  if (!LEVELS[level] || (outbreak && (outbreak.level !== level || !checkOutbreak(outbreak).ok))) return null;
  const s = newGame(level, defenderPerks(level));
  s.attack = true;
  s.plan = outbreak ? attackSpawns(outbreak.plan, outbreak.cards) : null;
  s.duel = freshDuel('defend', !outbreak, outbreak?.cards ?? [], 0);
  return s;
}

/** The defender spends its energy on lymph nodes, round after round, until nothing more can be placed. */
export function defenderBuild(s: State, seen: Record<VesselId, number> = {}, learnt: BacteriumType[] = []) {
  // IgG for the kinds it has learnt first, then its organ's own
  const bugs = [...learnt, ...organBacteria(s.level)];
  if (!Object.keys(seen).length) { for (let i = 0; i < 20; i++) { const before = s.energy; blindBuild(s); if (s.energy === before) break; } spendRest(s); return; }
  // having seen earlier attacks: one node at a time, on the route with the fewest nodes for its weight
  const w = learntWeight(s.level, seen), full = new Set<VesselId>();
  for (let i = 0; i < 200 && full.size < VESSEL_IDS.length; i++) {
    const v = VESSEL_IDS.filter((r) => !full.has(r)).sort((a, b) => guardsOn(s, a) / w(a) - guardsOn(s, b) / w(b))[0];
    if (!buildOn(s, v, bugs)) full.add(v);
  }
  spendRest(s);
}

/** What is left goes on evolving what stands, then (too little for that) on cheap IgAs on the vessels with room for one
 *  more, the emptiest first: never past what brings an overload. */
function spendRest(s: State) {
  if (VESSEL_IDS.every((v) => enough(s, v))) levelUp(s);
  for (let i = 0; i < 40; i++) {
    const v = VESSEL_IDS.filter((x) => !enough(s, x)).sort((a, b) => guardsOn(s, a) - guardsOn(s, b))[0], x = v && bestPlace(s, v, 'iga', true);
    if (!x || !placeNode(s, x.id, 'iga')) break;
  }
}

/** The defender's moves during the wave: its white cells (one a wave) go up the vessel in most danger, but only once
 *  that vessel has been in most danger for `ATTACK.switchDelay` s (one without a white cell of its own out). Kept in
 *  the duel, so a replay plays it the same. */
export function defenderTick(s: State) {
  if (s.phase !== 'combat' || !s.stock.white || !s.duel) return;
  const d = s.duel;
  const free = VESSEL_IDS.filter((v) => !aliveCells(s).some((c) => c.kind === 'white' && c.vessel === v));
  const best = free.sort((a, b) => danger(s, b) - danger(s, a))[0];
  if (!best || danger(s, best) === 0) { d.wait = null; return; }
  const w = d.wait;
  if (!w || w.v !== best) { d.wait = { v: best, since: s.waveTime }; return; }
  if (s.waveTime - w.since >= ATTACK.switchDelay) { sendUnit(s, 'white', best); d.wait = null; }
}

/** Where an attack stands: still going, the organ fell (the attacker wins), or the organ held. */
export function attackOutcome(s: State): 'running' | 'won' | 'held' {
  if (s.phase === 'defeat') return 'won';
  if (s.phase === 'prep' || s.phase === 'victory') return 'held';
  return 'running';
}


// ── Mutation cards: one taken before each attack of a match (of three offered), in force for the rest of it. Game
// mechanics only: fictional, abstract traits. ──
export interface Mutation { name: string; text: string; hp?: number; speed?: number; harm?: number; income?: number; cloak?: { for: number; cooldown: number }; divide?: { n: number; cooldown: number }; swarmFrom?: number; swarmHp?: number; passive: boolean }
export const MUTATIONS: Record<string, Mutation> = {
  capsule: { name: 'Thick capsule', text: 'Every pathogen has 12% more health.', hp: 1.12, passive: true },
  flagella: { name: 'Whip tails', text: 'Every pathogen moves 10% faster.', speed: 1.1, passive: true },
  toxin: { name: 'Potent toxin', text: 'Every pathogen that reaches the organ does 20% more harm.', harm: 1.2, passive: true },
  quorum: { name: 'Quorum sensing', text: 'Viruses form a swarm from 4 in a group, not 8, and a swarm\'s viruses have 25% more health.', swarmFrom: 4, swarmHp: 1.25, passive: true },
  drift: { name: 'Antigen drift', text: 'Cloak lasts 1 s longer and is ready 4 s sooner.', cloak: { for: 1, cooldown: -4 }, passive: false },
  spores: { name: 'Spore bank', text: 'Infection grows 75% faster during the wave.', income: 1.75, passive: false },
  binary: { name: 'Rapid division', text: 'Divide splits 2 more, and is ready 2 s sooner.', divide: { n: 2, cooldown: -2 }, passive: false },
};
export const MUTATION_IDS = Object.keys(MUTATIONS);
/** The cards a shared outbreak may carry (the ones that work without an attacker playing the wave). */
export const PASSIVE_MUTATIONS = MUTATION_IDS.filter((id) => MUTATIONS[id].passive);
/** Swarms form from this many viruses in a group. */
export const swarmFrom = (cards: string[]) => Math.min(ATTACK.swarm.from, ...cards.map((c) => MUTATIONS[c]?.swarmFrom ?? 99));
/** The multipliers the cards add up to. */
export function mutOf(cards: string[]): Duel['mut'] {
  const m = { hp: 1, speed: 1, harm: 1 };
  for (const c of cards) { const x = MUTATIONS[c]; if (!x) continue; m.hp *= x.hp ?? 1; m.speed *= x.speed ?? 1; m.harm *= x.harm ?? 1; }
  return m;
}
/** Three cards offered before an attack (never one already taken), the same for the same match seed and round. */
export function mutationOffer(seed: number, round: number, taken: string[]): string[] {
  const pool = MUTATION_IDS.filter((c) => !taken.includes(c));
  let h = (seed * 2654435761 + round * 40503) >>> 0;
  const out: string[] = [];
  while (out.length < 3 && pool.length) { h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0; out.push(pool.splice(h % pool.length, 1)[0]); }
  return out;
}

// ── The attacker's live wave: infection, reinforcements and abilities ──
export function freshDuel(side: Duel['side'], ai: boolean, cards: string[], infection: number): Duel {
  return { side, ai, cards: [...cards], mut: mutOf(cards), infection: Math.max(0, Math.round(infection)), surgeT: 0, cloakT: 0, cd: {}, wait: null, sentBy: {}, sent: 0 };
}
/** The most infection the attacker can hold. */
export const reserveCap = (level: number) => Math.round(attackBudget(level) * CONFIG.duel.reserveCap);
const income = (s: State) => attackBudget(s.level) * CONFIG.duel.income * (s.duel?.cards.reduce((a, c) => a * (MUTATIONS[c]?.income ?? 1), 1) ?? 1);
/** A reinforcement sent live: a squad of one kind (never a boss). */
export const squadOf = (t: PathogenType) => (CONFIG.pathogens[t].taxon ? CONFIG.duel.squad.bacterium : CONFIG.duel.squad.virus);
export const squadCost = (t: PathogenType) => pathogenCost(t) * squadOf(t);
/** What may be sent live against this organ. */
export const liveTypesFor = (level: number) => attackTypesFor(level).filter((t) => !isBoss(t));
/** Room for live squads up each vessel, apart from the plan's (a virus takes half a place). */
export const LIVE_ROOM = 6;

export function reinforceCheck(s: State, t: PathogenType, entry: VesselId): { ok: boolean; reason: string } {
  const d = s.duel;
  if (!d || (d.side !== 'attack' && !d.ai)) return { ok: false, reason: 'Only the attacker sends reinforcements.' };
  if (s.phase !== 'combat') return { ok: false, reason: 'Reinforcements go during the wave.' };
  if (!liveTypesFor(s.level).includes(t)) return { ok: false, reason: 'That pathogen cannot be sent live.' };
  if (!attackVessels(s.level).some((v) => v.id === entry)) return { ok: false, reason: 'Choose one of this organ\'s vessels.' };
  if ((d.sentBy[entry] ?? 0) + squadOf(t) * room(t) > LIVE_ROOM) return { ok: false, reason: `That vessel has taken all the reinforcements it can (${LIVE_ROOM} places).` };
  if (d.infection < squadCost(t)) return { ok: false, reason: `Needs ${squadCost(t)} infection (you have ${Math.floor(d.infection)}).` };
  return { ok: true, reason: '' };
}
/** Send a squad up a vessel now (it enters over the next second or two). */
export function reinforce(s: State, t: PathogenType, entry: VesselId): boolean {
  if (!reinforceCheck(s, t, entry).ok) return false;
  const d = s.duel!, n = squadOf(t), gap = CONFIG.pathogens[t].taxon ? ATTACK.spacing.bacterium : ATTACK.spacing.virus;
  d.infection -= squadCost(t); d.sentBy[entry] = (d.sentBy[entry] ?? 0) + n * room(t); d.sent += n;
  for (let i = 0; i < n; i++) s.spawns.push({ type: t, vessel: routesOf(entry)[0], at: s.waveTime + 0.05 + i * gap });
  s.spawns.sort((a, b) => a.at - b.at);
  return true;
}

export type Ability = 'surge' | 'cloak' | 'divide' | 'provoke';
/** `brief`: the same in a few words, for its button (the whole of it is the button's description). */
export const ABILITIES: Record<Ability, { name: string; text: string; brief: string }> = {
  surge: { name: 'Surge', text: `Everything of yours moves ${Math.round((CONFIG.duel.surge.speed - 1) * 100)}% faster for ${CONFIG.duel.surge.for} s.`, brief: `all ${Math.round((CONFIG.duel.surge.speed - 1) * 100)}% faster` },
  cloak: { name: 'Cloak', text: `Lymph nodes lose sight of your pathogens (not bosses) for ${CONFIG.duel.cloak.for} s.`, brief: 'nodes lose sight' },
  divide: { name: 'Divide', text: `Your ${CONFIG.duel.divide.n} healthiest pathogens (not bosses) each split off a copy with half their health.`, brief: `the ${CONFIG.duel.divide.n} healthiest split` },
  provoke: { name: 'Provoke', text: 'A boss of yours on the map starts its signature attack now.', brief: 'your boss strikes' },
};
export const ABILITY_IDS = Object.keys(ABILITIES) as Ability[];
/** An ability's cooldown and strength, with the mutations in force. */
export function abilityStats(cards: string[]) {
  const D = CONFIG.duel, add = (f: (m: Mutation) => number | undefined) => cards.reduce((a, c) => a + (MUTATIONS[c] ? f(MUTATIONS[c]) ?? 0 : 0), 0);
  return {
    surge: { cooldown: D.surge.cooldown, for: D.surge.for },
    cloak: { cooldown: D.cloak.cooldown + add((m) => m.cloak?.cooldown), for: D.cloak.for + add((m) => m.cloak?.for) },
    divide: { cooldown: D.divide.cooldown + add((m) => m.divide?.cooldown), n: D.divide.n + add((m) => m.divide?.n) },
    provoke: { cooldown: D.provoke.cooldown },
  };
}
const mine = onMap;
const bossOut = (s: State) => mine(s).find((p) => isBoss(p.type) && !p.tele);
export function abilityCheck(s: State, a: Ability): { ok: boolean; reason: string } {
  const d = s.duel;
  if (!d || (d.side !== 'attack' && !d.ai)) return { ok: false, reason: 'Only the attacker has abilities.' };
  if (s.phase !== 'combat') return { ok: false, reason: 'Abilities are used during the wave.' };
  if ((d.cd[a] ?? 0) > 0) return { ok: false, reason: `Ready in ${Math.ceil(d.cd[a])} s.` };
  if (a === 'provoke' && !bossOut(s)) return { ok: false, reason: 'No boss of yours is on the map.' };
  if ((a === 'divide' || a === 'cloak' || a === 'surge') && !mine(s).length) return { ok: false, reason: 'None of your pathogens is on the map yet.' };
  return { ok: true, reason: '' };
}
export function useAbility(s: State, a: Ability): boolean {
  if (!abilityCheck(s, a).ok) return false;
  const d = s.duel!, st = abilityStats(d.cards);
  d.cd[a] = st[a].cooldown;
  if (a === 'surge') d.surgeT = st.surge.for;
  else if (a === 'cloak') d.cloakT = st.cloak.for;
  else if (a === 'provoke') bossOut(s)!.atkT = 0;
  else {
    const top = mine(s).filter((p) => !isBoss(p.type)).sort((x, y) => y.hp - x.hp || x.id - y.id).slice(0, st.divide.n);
    const copies: Pathogen[] = [];
    for (const p of top) {
      const q = newPathogen(s, p.type, p.vessel, p.s);
      q.hp = q.maxHp = Math.max(1, Math.round(p.hp * CONFIG.duel.divide.share)); q.committed = p.committed;
      if (p.swarm) q.swarm = p.swarm;
      copies.push(q);
    }
    attackComboDivide(s, copies); // (an outbreak: with a swarm out, the copies join it)
  }
  if (a === 'surge' || a === 'cloak') attackComboAbility(s, a); // (a stealth rush: both together last longer)
  s.notices.push(`${ABILITIES[a].name}!`);
  return true;
}

/** Infection pressure, 0 to 1: the harm still on its way (the living, by how far in and how much health they keep,
 *  and those still to enter) against the health the organ has left. */
export function pressureOf(s: State): number {
  if (!s.duel || s.heartHp <= 0) return s.heartHp <= 0 ? 1 : 0;
  const harm = (t: PathogenType, h = 1) => CONFIG.pathogens[t].heartDamage * (isBoss(t) ? CONFIG.bossEveryVessel.hpShare : 1) * h * s.duel!.mut.harm;
  let sum = 0;
  for (const p of s.pathogens) if (p.hp > 0 && !p.decoy) sum += harm(p.type, p.harm) * Math.sqrt(p.hp / Math.max(1, p.maxHp)) * (0.4 + 0.6 * Math.min(1, p.s / VESSELS[p.vessel].length));
  for (const sp of s.spawns) sum += harm(sp.type, sp.harm) * 0.4;
  return Math.max(0, Math.min(1, sum / s.heartHp / 2));
}

/** Each step of a duel's wave (registered with the simulation): the timers, the attacker's infection, and the AI. */
export function duelTick(s: State, dt: number) {
  const d = s.duel!;
  d.surgeT = Math.max(0, d.surgeT - dt); d.cloakT = Math.max(0, d.cloakT - dt);
  attackCombosTick(s, dt);
  for (const k of Object.keys(d.cd)) d.cd[k] = Math.max(0, d.cd[k] - dt);
  if (d.side === 'attack') { d.infection = Math.min(reserveCap(s.level), d.infection + income(s) * dt); if (d.ai) defenderTick(s); }
  else if (d.ai) { d.infection = Math.min(reserveCap(s.level), d.infection + income(s) * dt); aiAttackerTick(s); }
}

/** Whether an ability pays now (the moment the AI uses it, and the planner's nudge suggests it): Provoke whenever a
 *  boss is out; Surge with 4 or more past halfway up their vessels; Cloak with 6 or more (not bosses) a third of the way
 *  in; Divide with 4 or more (not bosses) still in good health. Null if it doesn't, else how many of yours it helps. */
export function abilityPays(s: State, a: Ability): number | null {
  if (!abilityCheck(s, a).ok) return null;
  const live = mine(s), len = (p: { vessel: VesselId; s: number }) => p.s / VESSELS[p.vessel].length;
  const n = a === 'provoke' ? 1
    : a === 'surge' ? live.filter((p) => len(p) > 0.55).length
      : a === 'cloak' ? live.filter((p) => len(p) > 0.3 && !isBoss(p.type)).length
        : live.filter((p) => !isBoss(p.type) && p.hp > 0.6 * p.maxHp).length;
  return n >= { provoke: 1, surge: 4, cloak: 6, divide: 4 }[a] ? n : null;
}
/** Kinds worth sending live: not the bacteria the organ's IgG is likely aimed at (its own, and S. aureus). */
const unaimedLive = (level: number) => liveTypesFor(level).filter((t) => !organBacteria(level).includes(t as BacteriumType) && t !== 'saureus');
/** The vessels with room for this squad, the fewest nodes guarding them first. */
const squadVessels = (s: State, t: PathogenType) => attackVessels(s.level).map((x) => x.id).sort((a, b) => guardsOn(s, a) - guardsOn(s, b) || a.localeCompare(b))
  .filter((v) => reinforceCheck(s, t, v).ok);

/** The AI playing the infection's wave: abilities when they pay, and its infection on squads up the vessel with the
 *  fewest nodes guarding it. Deterministic (it reads only the game). */
export function aiAttackerTick(s: State) {
  const d = s.duel;
  if (!d || s.phase !== 'combat') return;
  for (const a of ['provoke', 'surge', 'cloak', 'divide'] as Ability[]) if (abilityPays(s, a) !== null) useAbility(s, a);
  // a squad every few seconds, when it can pay for one
  if (Math.floor(s.waveTime / 3) !== Math.floor((s.waveTime - STEP) / 3)) {
    const kinds = unaimedLive(s.level);
    const t = kinds[Math.floor(s.waveTime / 3) % kinds.length] ?? 'virus';
    const v = squadVessels(s, t)[0];
    if (v) reinforce(s, t, v);
  }
}

/** For a player attacking: the one thing most worth doing now, or null. An ability that pays (as the AI judges it);
 *  else, as soon as infection pays for one, a squad (the dearest it can pay for) of a kind the organ's IgG is not
 *  likely aimed at, up the vessel with room and the fewest nodes. (Measured with tests/balance/presetProbe.ts: the
 *  ready-made plans, which win no first attack left alone, win 57-84% for a player who only does what it says.) */
export type NextMove = { ability: Ability; text: string } | { squad: PathogenType; vessel: VesselId; text: string };
export function nextMove(s: State): NextMove | null {
  const d = s.duel;
  if (!d || d.side !== 'attack' || s.phase !== 'combat') return null;
  for (const a of ['provoke', 'surge', 'cloak', 'divide'] as Ability[]) {
    const n = abilityPays(s, a);
    if (n === null) continue;
    const why = a === 'provoke' ? 'your boss is on the map' : a === 'surge' ? `${n} of yours are past halfway` : a === 'cloak' ? `${n} of yours are well in` : `${n} of yours are in good health`;
    return { ability: a, text: `${ABILITIES[a].name} now: ${why}.` };
  }
  const cap = reserveCap(s.level);
  const kinds = unaimedLive(s.level).length ? unaimedLive(s.level) : liveTypesFor(s.level);
  for (const t of [...kinds].sort((a, b) => squadCost(b) - squadCost(a))) {
    const v = squadVessels(s, t)[0];
    if (!v) continue;
    const name = CONFIG.pathogens[t].taxon ? CONFIG.pathogens[t].plural : CONFIG.pathogens[t].name;
    const vn = (attackVessels(s.level).find((x) => x.id === v)?.name ?? v).toLowerCase();
    return { squad: t, vessel: v, text: `${d.infection >= cap ? 'Infection full, and no longer growing' : 'Infection to spend'}: send ${squadOf(t)} × ${name} up the ${vn}, the least guarded.` };
  }
  return null;
}

/** The AI's outbreak against a defence it can see: most of its budget up the two vessels with the fewest nodes on them
 *  (a swarm of viruses up one, bacteria the organ's IgG is not aimed at up the other, timed to arrive together), a
 *  boss up the weakest if one fits, and a reserve kept back for the wave. Seeded by the game, so it replays the same. */
export function aiOutbreak(s: State): Spawn[] {
  const level = s.level, B = Math.round(attackBudget(level) * ((ATTACK.aiShare[LEVELS[level].id] ?? 0.7) - AI_RESERVE));
  let h = (s.vary ^ (s.rng * 7919) ^ (level * 104729)) >>> 0;
  const r = () => { h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0; h = Math.imul(h ^ (h >>> 13), 3266489917) >>> 0; return (h >>> 0) / 4294967296; };
  const vs = attackVessels(level).map((v) => v.id).sort((a, b) => guardsOn(s, a) - guardsOn(s, b) || r() - 0.5);
  const aimed = new Set<PathogenType>(['saureus', ...organBacteria(level)]);
  const bact = attackTypesFor(level).filter((t) => CONFIG.pathogens[t].taxon && !aimed.has(t) && !isBoss(t));
  const plan: AttackGroup[] = [], left = () => B - planCost(plan);
  const bosses = attackTypesFor(level).filter(isBoss).filter((t) => pathogenCost(t) <= B * 0.45);
  if (bosses.length && r() < 0.5) plan.push({ type: bosses[Math.floor(r() * bosses.length)], vessel: vs[0], count: 1, delay: 0 });
  const add = (t: PathogenType, v: VesselId, want: number) => {
    const space = Math.floor((ATTACK.maxPerVessel - perVessel(plan, v)) / room(t)), n = Math.min(want, space, ATTACK.maxCount, Math.floor(left() / pathogenCost(t)));
    if (n > 0 && plan.length < ATTACK.maxGroups) plan.push({ type: t, vessel: v, count: n, delay: 0 });
  };
  add('virus', vs[0], 99);
  if (bact.length) add(bact[Math.floor(r() * bact.length)], vs[1 % vs.length], 99);
  if (r() < 0.6) add('hijacker', vs[1 % vs.length], 4);
  for (const v of vs) add('virus', v, 99);
  // timing: every vessel's leaders arrive together
  const T = Math.max(...plan.map((g) => arrivalOf(level, { ...g, delay: 0 })));
  for (const g of plan) g.delay = Math.max(0, Math.min(ATTACK.maxDelay, Math.round(T - arrivalOf(level, { ...g, delay: 0 }))));
  const cards = [PASSIVE_MUTATIONS[Math.floor(r() * PASSIVE_MUTATIONS.length)]];
  const d = s.duel!;
  d.cards = cards; d.mut = mutOf(cards); d.infection = Math.round(attackBudget(level) * AI_RESERVE);
  return attackSpawns(checkPlan(level, plan).ok ? plan : plan.slice(0, 1), cards);
}
/** The share of its budget the AI attacker keeps back for the wave. */
export const AI_RESERVE = 0.15;

duelHooks.tick = duelTick;
duelHooks.breach = attackComboBreach;
duelHooks.plan = aiOutbreak;

// ── Shared challenges: a defence built within the organ's standard energy, and an outbreak within its budget, as
// versioned codes (checked in full when read). ──
export const DUEL_VERSION = 1;
export interface Defence { level: number; nodes: { site: string; type: NodeType; lv: 1 | 2 | 3; targets?: BacteriumType[] }[]; borrowed?: BacteriumType[] }
export interface Outbreak { level: number; cards: string[]; plan: AttackGroup[] }
export const b64 = (x: unknown) => btoa(unescape(encodeURIComponent(JSON.stringify(x)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const unb64 = (t: string): unknown => { try { return JSON.parse(decodeURIComponent(escape(atob(t.replace(/-/g, '+').replace(/_/g, '/'))))); } catch { return null; } };
/** A defence as it stands in a game: every node, its type and level. */
export const defenceOf = (s: State): Defence => ({ level: s.level, nodes: s.nodes.map((n) => ({ site: n.site, type: n.type, lv: nodeLevel(n), ...(n.type === 'igg' ? { targets: [...n.targets] } : {}) })), ...(s.borrowed.length ? { borrowed: [...s.borrowed] } : {}) });
export const defenceCode = (d: Defence) => `D${DUEL_VERSION}.${b64([d.level, d.nodes.map((n) => [n.site, n.type, n.lv, ...(n.targets ? [n.targets] : [])]), ...(d.borrowed?.length ? [d.borrowed] : [])])}`;
export const outbreakCode = (o: Outbreak) => `O${DUEL_VERSION}.${b64([o.level, o.cards, o.plan.map((g) => [g.type, g.vessel, g.count, g.delay])])}`;
/** The most nodes a shared defence may list (no organ has room, nor energy, for as many). */
const DEFENCE_MAX = 60;
/** The organ with a shared defence built as the rules allow (its standard energy, places with room, node types and levels):
 *  null if any of it could not have been built. */
export function buildDefence(d: Defence): State | null {
  if (!LEVELS[d.level] || !Array.isArray(d.nodes) || d.nodes.length > DEFENCE_MAX) return null;
  const s = newGame(d.level, defenderPerks(d.level));
  const bug = (b: unknown): b is BacteriumType => (BACTERIA as string[]).includes(b as string);
  for (const b of d.borrowed ?? []) if (!bug(b) || !borrowTarget(s, b)) return null;
  // a free IgM that does not stand where it began was moved or sold: moved (at its price) to an IgM of the defence's
  const spare = s.nodes.filter((x) => !d.nodes.some((n) => n.site === x.site));
  s.nodes = s.nodes.filter((x) => !spare.includes(x));
  for (const n of d.nodes) {
    if (!siteById(n.site) || !NODE_TYPES.includes(n.type) || ![1, 2, 3].includes(n.lv)) return null;
    if (n.targets && (!Array.isArray(n.targets) || n.targets.length > 3 || !n.targets.every(bug))) return null;
    const from = n.type === 'igm' && !nodeAt(s, n.site) ? spare.pop() : undefined;
    if (from) { const price = moveCost(s, from); if (!roomCheck(s, n.site).ok || s.energy < price) return null; s.energy -= price; from.site = n.site; from.vessel = siteById(n.site).vessel; s.nodes.push(from); }
    const there = nodeAt(s, n.site);
    if (there ? there.type !== n.type : !placeNode(s, n.site, n.type, n.type === 'igg' ? n.targets : undefined)) return null;
    while (nodeLevel(nodeAt(s, n.site)!) < n.lv) if (!levelUpNode(s, n.site)) return null;
  }
  return s;
}
export function checkOutbreak(o: Outbreak): { ok: boolean; reason: string } {
  if (!Array.isArray(o.cards) || o.cards.length > 1 || o.cards.some((c) => !PASSIVE_MUTATIONS.includes(c))) return { ok: false, reason: 'An outbreak carries one mutation at most.' };
  const c = checkPlan(o.level, o.plan);
  return { ok: c.ok, reason: c.reason };
}
export type DuelCode = { kind: 'defence'; defence: Defence } | { kind: 'outbreak'; outbreak: Outbreak };
/** Read a shared code (from a link or pasted), checked in full; null if it is not one, or could not be played. */
export function readDuelCode(code: string): DuelCode | null {
  const m = /^([DO])(\d+)\.([A-Za-z0-9_-]+)$/.exec((code ?? '').trim());
  if (!m || Number(m[2]) !== DUEL_VERSION) return null;
  const x = unb64(m[3]);
  if (!Array.isArray(x) || !Number.isInteger(x[0]) || !LEVELS[x[0] as number]) return null;
  if (m[1] === 'D') {
    if (!Array.isArray(x[1])) return null;
    const d: Defence = { level: x[0] as number, nodes: (x[1] as unknown[]).map((n) => (Array.isArray(n) ? { site: String(n[0]), type: n[1] as NodeType, lv: n[2] as 1 | 2 | 3, ...(n[3] !== undefined ? { targets: n[3] as BacteriumType[] } : {}) } : { site: '', type: 'igm' as NodeType, lv: 1 as const })), ...(Array.isArray(x[2]) ? { borrowed: x[2] as BacteriumType[] } : {}) };
    return d.nodes.length && buildDefence(d) ? { kind: 'defence', defence: d } : null;
  }
  if (!Array.isArray(x[1]) || !Array.isArray(x[2])) return null;
  const o: Outbreak = { level: x[0] as number, cards: (x[1] as unknown[]).map(String), plan: (x[2] as unknown[]).map((g) => (Array.isArray(g) ? { type: g[0] as PathogenType, vessel: String(g[1]), count: Number(g[2]), delay: Number(g[3]) } : { type: 'virus' as PathogenType, vessel: '', count: 0, delay: 0 })) };
  return checkOutbreak(o).ok ? { kind: 'outbreak', outbreak: o } : null;
}

// ── The record of duels played (kept on the device), and links ──
export type DuelKind = 'attack-ai' | 'attack-code' | 'defend-ai' | 'defend-code';
export interface DuelRecord { date: string; kind: DuelKind; level: number; won: boolean; score: string; code?: string }
export const DUEL_KINDS: Record<DuelKind, string> = { 'attack-ai': 'Attacked the AI\'s defence', 'attack-code': 'Broke a shared defence', 'defend-ai': 'Held against the AI\'s outbreak', 'defend-code': 'Survived a shared outbreak' };
export function readDuelRecords(raw: unknown): DuelRecord[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((r): r is DuelRecord => !!r && typeof r === 'object' && typeof r.date === 'string' && r.kind in DUEL_KINDS && Number.isInteger(r.level) && !!LEVELS[r.level] && typeof r.won === 'boolean' && typeof r.score === 'string')
    .map((r) => ({ date: r.date, kind: r.kind, level: r.level, won: r.won, score: r.score.slice(0, 40), ...(typeof r.code === 'string' && r.code.length < 4000 ? { code: r.code } : {}) })).slice(-30);
}
/** A link that opens a shared code, with the sender's result to beat. */
export const duelLink = (base: string, code: string, vs?: string) => `${base}?duel=${encodeURIComponent(code)}${vs ? `&vs=${encodeURIComponent(vs)}` : ''}`;
export function readDuelLink(search: string): { code: DuelCode; raw: string; vs: string } | null {
  const q = new URLSearchParams(search), raw = q.get('duel');
  if (!raw) return null;
  const code = readDuelCode(raw);
  return code ? { code, raw, vs: (q.get('vs') ?? '').slice(0, 80).replace(/[<>]/g, '') } : null;
}
