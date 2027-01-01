// Defend the Heart: state, rules and simulation. Pure logic, no DOM, so it runs in tests too.
import { CONFIG, igaHold, LEVELS, NODE_TYPES, foundIn, type Drug, type BacteriumType, type BossType, type Handicap, type LevelDef, type NodeType, type PathogenType, type VesselId, type WaveDef, type WaveGroup } from './config';
import { NO_PERKS, validFell, type Fell, type Perks, type RunSave } from './career';
import { fullNameOf, titleOf, levelGainShort } from './evolution';
import { seeded, experiments, offerFor, withResearch, cardById, scheduleEvent, eventOn, withChallenges, EVENTS, EVENT_POWER, EVENT_WARNING, CHALLENGE_IDS, type ChallengeId, type LiveEvent } from './experiments';
import { tickBoss, bossPace, traitDamage, rallyPace, findRallies, onBossDeath } from './bossAi';
import { openCapsule, netSprung, fieldAt, type Immune, type ComboId, activationBoost, activate, tickImmune, noteKill, activationOf, onIggHit, onIgmHit, netAfterEngulf, onLymphoKill, degranulation, primeHit, fadePrimes, immuneOf, announce } from './synergy';
import * as Place from './placement';
import { VESSELS, VESSEL_IDS, ENTRY_IDS, SITES, siteById, wallsOf, HEART, LEVEL_INDEX, BASE_WIND, loadLevel, pointAt, dist, entryOf, entryDef, forkAt, routesOf, pace, alongOwn, ownShare, GUT, type Vec, type Site } from './level';

export type Phase = 'prep' | 'combat' | 'victory' | 'defeat';

export interface Pathogen {
  /** Struck by an IgE (seconds the prime lasts: a mast cell bursting by it degranulates); slowed by an IgA (caught in
   *  a neutrophil's net). See synergy.ts. */
  igeT?: number; netT?: number;
  /** A biofilm colony: seconds to the next stretch of slime it lays. */ slimeT?: number;
  /** One of the extra a vascular overload brought: it pays no energy (nor do its daughters). */ extra?: boolean;
  /** A hijacker marking a node in a crowd before it stuns it (seconds left); whether it has had its go. */ mark?: { node: number; t: number }; marked1?: boolean;
  /** A jumping virus crouching before its leap: seconds left, and where it will land. */ leap?: { t: number; vessel: VesselId; s: number };
  /** A duel's attack combinations (attackCombos.ts): a shield for a moment (seconds left, share of each hit shrugged
   *  off), a biofilm's regrowth (seconds left), and whether each has been counted for this pathogen. */
  guardT?: number; guardK?: number; bioT?: number; coSeen?: boolean; bioSeen?: boolean;
  /** A boss's signature attack (bossAi.ts): seconds to the next; its wind-up under way (seconds in, of how long, and its health when it began); staggered after an interruption; rushing (seconds left, how much faster). */
  atkT?: number; tele?: { t: number; dur: number; hp0: number }; staggerT?: number; rushT?: number; rushK?: number;
  /** The archetypes (bossAi.ts): a mimic's harmless copy; a trojan still in disguise; a biofilm's shield and seconds since it was hit; a fluke's seconds to its next feed and what it has taken; what an adapting boss has taken from each kind; the final boss's form. */
  decoy?: boolean; disguised?: boolean; shield?: number; calmT?: number; stealT?: number; stolen?: number; adapted?: Partial<Record<NodeType | 'cell', number>>; form?: number;
  /** A node-seizing boss: seconds to its next seizure. A trampling boss: the nodes it has passed. */
  latchT?: number; trampled?: number[];
  /** Complement marks on it (it takes more damage from everything while they last), the seconds they last, the node
   *  that made them, and that node's strength. */
  cmp?: number; cmpT?: number; cmpNode?: number; cmpPow?: number; /** The highest form of a node that marked it. */ cmpLv?: number;
  /** `vessel` is the route it travels. On a forked vessel it is the first branch until it reaches the fork
   *  (`committed` false); there it picks a branch for good. */
  id: number; type: PathogenType; vessel: VesselId; committed: boolean; s: number; hp: number; maxHp: number; hit: number; side: number; wob: number;
  /** Seconds left of the pulse on a basophil's mark, after a hit it made stronger. */
  markPulse?: number;
  /** IgA: speed multiplier and how long it lasts. */
  slow: number; slowT: number;
  /** Held all but still (its speed × this) for this many more seconds, apart from any slow on it: a hold ends when it
   *  should, however long something goes on slowing what it held. */
  hold?: number; holdT?: number;
  /** A virus a form 3 interferon has already held as it entered. */
  cordoned?: boolean;
  /** Seconds left in which it sheds nothing (inside a form 2 interferon's field). */
  hushT?: number;
  /** A walled boss: antibody strikes its wall has taken. */
  wallHits?: number;
  /** A frenzied boss: its speed multiplier, raised by every strike. */
  frenzy?: number;
  /** A duel's virus swarm: a speed multiplier, and the share of each hit it shrugs off (and, with Quorum sensing, a
   *  health multiplier, taken when it enters). */
  swarm?: { speed: number; guard: number; hp?: number };
  /** A duel's lone boss: a multiplier on the harm it does on arrival. */
  harm?: number;
  /** A boss that goes dormant: seconds of dormancy left, and how many times it has gone dormant. */
  dormantT?: number; dormantUsed?: number;
  /** A later boss in its second phase (CONFIG.pathogens[type].phase2). */
  phased?: boolean;
  /** Bosses that shed: seconds until the next one. */
  shedT?: number;
  /** A jumping virus that has made its one jump. */
  jumped?: boolean;
  /** A burrowing boss: underground at the last step (it comes up in another vessel). */
  burrowed?: boolean;
  /** An infected white cell going for a lymph node (the site it is heading to), not the organ: it knocks it out. */
  goalSite?: string;
  /** A divider: seconds until it splits (absent once it has, and for a daughter). */
  divideT?: number;
  /** An organ where pathogens multiply (the kidney): seconds until it next splits, and splits left. */
  breedT?: number; breeds?: number;
  /** One of the two that a split leaves: the side of the vessel it is drawn on, clear of its twin, and whether it is
   *  only half of what split. Read by the drawing alone (src/stage.ts). */
  apart?: 1 | -1; half?: boolean;
  /** A sprinter: seconds of its sprint left, and whether it has sprinted. */
  sprintT?: number; sprinted?: boolean;
  /** A pneumococcus whose partner died: seconds of its surge left. */
  surgeT?: number;
  /** A meningococcus: whether it carries a decoy bleb, and seconds until it grows the next. */
  bleb?: boolean; blebT?: number;
  /** Wrapped in a capsule (CONFIG.capsules) until an immune combination opens it. */
  capsule?: boolean;
  /** A basophil has attached to it: it takes more damage from everything until it dies. */
  marked?: boolean;
}
/** The cells sent up a vessel during a wave: the white cell (fights its way out), the neutrophil (engulfs the first
 *  bacterium it meets) and the basophil (attaches to the first pathogen it meets, which then takes more damage). */
export type CellKind = 'white' | 'neutrophil' | 'basophil' | 'lymphocyte';
/** Everything bought with energy to send up a vessel: the cells and the mast cell (bursts at the first pathogen). */
export type Unit = CellKind | 'mast';
export const UNITS: Unit[] = ['white', 'neutrophil', 'basophil', 'lymphocyte', 'mast'];
/** A cell sent up a vessel, walking out from the organ (its `s` falling) until it is used up, dies or leaves the map. */
export interface WhiteCell { id: number; kind: CellKind; vessel: VesselId; s: number; hp: number; maxHp: number; hit: number; side: number; infected: boolean;
  /** A neutrophil: bacteria it swept up in an immune net. */
  netted?: number; /** Nets it has cast. */ nets?: number;
  /** A lymphocyte that has passed through an interferon's field: its kills ripple on (synergy.ts). */
  primed?: boolean;
  /** Spleen: sent back out when it was breached. */
  back?: boolean;
  /** A lymphocyte: viruses it may still kill. */
  left?: number }
/** The viruses (what a lymphocyte kills): not bacteria, an infected cell or a parasite. */
export const isVirus = (t: PathogenType) => !CONFIG.pathogens[t].taxon && t !== 'infected' && t !== 'plasmodium';
/** When a pathogen divides and what its daughter has: its own rule (E. coli), or the one every bacterium and every
 *  virus has; none for a boss or an infected white cell. */
export function dividesOf(t: PathogenType): { after: number; hp: number } | undefined {
  const st = CONFIG.pathogens[t];
  if (st.boss || t === 'infected') return undefined;
  return st.divides ?? (st.taxon ? CONFIG.splitting.bacterium : isVirus(t) ? CONFIG.splitting.virus : undefined);
}
/** What dealt a pathogen its final blow. */
export type KillMethod = 'node' | 'cell' | 'pulse' | 'antibiotic' | 'organ';
/** The local antibiotic, working in one vessel. */
export interface Treatment { route: VesselId; t: number; dur: number; dps: number; profile: 'standard' | 'burst'; drug: Drug }
/** What happened in this organ so far, for its mastery seals (kept in the save between waves). */
export interface RunStats {
  /** Vessels where any white cell met a pathogen. */
  cellHits: VesselId[];
  mastsBought: number; unitsBought: number; pulses: number; infections: number; doses: number; remade: number;
  /** Spleen: white cells it sent back out when breached, and the pathogens they finished. */ struckBack?: number; backKills?: number;
  /** Lymph nodes broken by pathogens, repaired, and whether the first break was explained. */ nodesBroken?: number; repairs?: number; toldBroken?: boolean;
  /** Waves with an antibiotic dose used. */
  doseWaves: number[];
  /** Organ health lost in each wave (index = wave number). */
  waveLoss: number[];
  /** The most white cells out on vessels at once; the weakest any lymph node got (lymph node organ). */
  maxOut: number; minPower: number;
  kills: Partial<Record<KillMethod, number>>; iggKills: number;
  /** Stewardship: doses used in the marked wave, and bacteria they defeated. */
  stewardDoses: number; stewardKills: number;
  // ── for the organ's summary and the career's totals (absent in older saves: none) ──
  /** Pathogens finished off by each kind of node. */
  nodeKills?: Partial<Record<NodeType, number>>;
  /** Cells sent up vessels, by kind. */
  sent?: Partial<Record<Unit, number>>;
  /** Bacterial species an antibiotic was used on in this organ (their resistance grows when it ends). */
  dosed?: BacteriumType[];
  /** Pathogens that got through to the organ, and the health they cost by the vessel they came up. */
  leaks?: number; leakBy?: Partial<Record<VesselId, number>>;
  /** Immune combinations set off, the most each caught at once, the best kill combo, and health the storm cost. */
  combos?: Partial<Record<ComboId, number>>; comboBest?: Partial<Record<ComboId, number>>; /** Capsules they opened. */ capsules?: number; bestCombo?: number; stormLoss?: number;
  /** The laboratory's aid at work on this organ: health the reserve absorbed, health repaired, times a second chance
   *  held the organ, and whether the emergency response came. */
  absorbed?: number; mended?: number; saved?: number; rallied?: boolean;
  /** White cells killed on the vessels (the end screen's debrief reads it). */ cellsLost?: number;
  /** A duel's attack combinations set off, by id (attackCombos.ts). */ atkCombos?: Partial<Record<string, number>>;
  /** Boss attacks landed, and interrupted (bossAi.ts). */ bossAttacks?: number; interrupts?: number;
}
export const freshStats = (): RunStats => ({ cellHits: [], mastsBought: 0, unitsBought: 0, pulses: 0, infections: 0, doses: 0, remade: 0, doseWaves: [], waveLoss: [], maxOut: 0, minPower: 1, kills: {}, iggKills: 0, stewardDoses: 0, stewardKills: 0 });
/** `targets`: what an IgG node is aimed at (one); empty for other types.
 *  `wavesFought`: cleared waves since it was placed (IgE burns out). */
/** Which pathogen in reach a node fires at: the one furthest in (as every node did), the one furthest back, the one
 *  with most health or least, the fastest, or (IgG) its own target first. */
export type Priority = 'first' | 'last' | 'strong' | 'weak' | 'fast' | 'threat' | 'aimed';
export const PRIORITIES: { id: Priority; label: string; blurb: string; brief: string }[] = [
  { id: 'first', label: 'First', blurb: 'the one furthest in', brief: 'the one furthest in' },
  { id: 'last', label: 'Last', blurb: 'the one furthest back', brief: 'the one furthest back' },
  { id: 'strong', label: 'Strongest', blurb: 'the one with the most health', brief: 'the most health' },
  { id: 'weak', label: 'Weakest', blurb: 'the one with the least health, to finish it off', brief: 'the least health' },
  { id: 'fast', label: 'Fastest', blurb: 'the quickest mover', brief: 'the quickest mover' },
  { id: 'threat', label: 'Threats', blurb: 'whatever damages lymph nodes first (Pseudomonas, HIV, flesh-eating strep), then the one furthest in', brief: 'what harms your nodes' },
  { id: 'aimed', label: 'Its target', blurb: 'what it is aimed at first, then the one furthest in', brief: 'what it is aimed at' },
];
/** The priorities a node of this kind can take (interferon and IgD fire nothing; only IgG has a target). */
export const prioritiesFor = (t: NodeType): Priority[] => (CONFIG.nodes[t].kind ? [] : PRIORITIES.map((p) => p.id).filter((p) => p !== 'aimed' || t === 'igg'));

/** What happened in the wave being fought, for its summary and distinctions (not saved: a wave is never saved
 *  half-fought). */
export interface WaveTally {
  kills: number; byNode: Record<number, number>; byMethod: Partial<Record<KillMethod, number>>; bosses: number; sent: number;
  /** Kills in the last second, and the most in any one second. */
  recent: number[]; chain: number;
  /** Immune combinations set off this wave. */
  combos?: number;
  /** A pathogen killed after it was 95% of the way in. */
  rescue: boolean;
  /** How far in any pathogen got (a share of its route's organ stretch; 1 = it reached the organ). */
  furthest: number;
  iggHits: number; iggGood: number; hpStart: number;
}
export const freshTally = (hp: number): WaveTally => ({ kills: 0, byNode: {}, byMethod: {}, bosses: 0, sent: 0, recent: [], chain: 0, rescue: false, furthest: 0, iggHits: 0, iggGood: 0, hpStart: hp });

/** A distinction a wave can earn: its name and what earned it. */
export interface Distinction { id: string; name: string; why: string }
/** A cleared wave's summary, shown as the next build phase opens. */
export interface WaveSummary { wave: number; kills: number; loss: number; mvp: string | null; energy: number; bonus: number; distinctions: Distinction[];
  /** Health the organ got back after it (the liver regrows; the laboratory's repairs). */ regrown?: number;
  /** The node that destroyed the most in the wave (absent when the white cells did, or nothing did). */ mvpNode?: { type: NodeType; level: number; kills: number; site: string } }

/** The distinctions a wave earned (each only when it was truly met). */
export function distinctionsOf(t: WaveTally, loss: number, hpEnd: number, maxHp: number): Distinction[] {
  const out: Distinction[] = [], D = (id: string, name: string, why: string) => out.push({ id, name, why });
  if (loss === 0 && t.kills >= 5) D('flawless', 'Flawless defence', 'nothing reached the organ');
  if (t.rescue) D('rescue', 'Last-second rescue', 'stopped one at the organ\'s edge');
  if (t.iggHits >= 8 && t.iggGood === t.iggHits) D('targeting', 'Perfect targeting', `all ${t.iggHits} IgG hits on their target`);
  if (t.chain >= 5) D('chain', 'Chain reaction', `${t.chain} destroyed within a second`);
  if (t.sent === 0 && loss === 0 && t.kills >= 5) D('nocells', 'No cells required', 'the nodes held it alone');
  if (t.furthest < 0.5 && t.kills >= 5) D('overwhelming', 'Overwhelming immunity', 'none got halfway in');
  if (t.hpStart <= maxHp * 0.3 && loss === 0 && t.kills >= 3) D('comeback', 'Comeback', 'held, from low health');
  if (hpEnd > 0 && hpEnd <= Math.max(2, maxHp * 0.15) && t.bosses > 0) D('odds', 'Against all odds', 'a boss down, at the very edge');
  if (t.bosses > 0) D('boss', 'Boss slayer', t.bosses > 1 ? `${t.bosses} bosses destroyed` : 'the boss destroyed');
  return out;
}

export interface LymphNode {
  id: number; site: string; vessel: VesselId; type: NodeType; cd: number; flash: number; targets: BacteriumType[]; wavesFought: number;
  /** An IgM: the game time before which it can't agglutinate again. */
  aggCd?: number;
  /** The way it last fired (drawn only: it kicks back from it as it fires). */
  aim?: number;
  /** Which pathogen in reach it fires at (the one furthest in if not set). */
  priority?: Priority;
  /** Damage it has dealt on this organ. */
  dealt?: number;
  /** An IgM: shots fired this wave (every third is a volley). An IgG: the pathogen it is zeroing in on, and its hits on it in a row. */
  fired?: number; zero?: { id: number; n: number };
  /** An IgE: the game time it last struck (a mast cell bursting in its reach in the seconds after degranulates). */
  struckAt?: number;
  /** Lymph node organ: its damage this wave (1 = full), worn down by pathogens reaching the organ on its vessel. */
  power?: number;
  /** Silent now (it fires and boosts nothing): knocked out, broken, seized by HIV or trampled (set each step from those). */
  off?: boolean;
  /** Knocked out by an infected cell, for the rest of the wave. */
  knocked?: boolean;
  /** Health it has lost to pathogens, for good (until repaired between waves); at `CONFIG.nodeHealth.max` it is broken. */
  wear?: number;
  /** Seized by this HIV (silent while it lives). */
  heldBy?: number;
  /** Knocked out by the flesh-eating strep for this many more seconds. */
  stunT?: number;
  /** Energy paid for it in this build phase (placing and re-aiming): it can be cancelled for all of it back until the
   *  wave starts. `discounted`: it took the cheaper-first-node discount. */
  paid?: number; discounted?: boolean;
  /** Pathogens it has finished off on this organ. */
  kills?: number;
  /** Bosses it finished off, kills it landed while the organ was at critical health, and waves in which it destroyed
   *  more than any other node, all on this organ: the marks it wears (src/evolution.ts). For show only. */
  bossKills?: number; lastStand?: number; mvp?: number;
  /** An IgD: the damage its boost has added to the nodes near it on this organ. */
  boostDealt?: number;
  /** Energy paid to place it (absent for a free node): half of this and its levels comes back if it is sold. */
  cost?: number;
  /** In a germinal centre: the share of its next evolution the waves it fought there have paid. */
  matured?: number;
  /** Not to be stunned by another hijacker before this time in the wave. */
  calmTill?: number;
  /** Its level, bought with energy between waves (1 when absent), and the energy paid for it. */
  level?: 2 | 3;
  levelPaid?: number;
}
export interface Shot { /** What its crowd and passing troubles leave of an IgA's slow and a complement's marks (all of it if absent). */ hold?: number; nodeId: number; type: NodeType; targets: BacteriumType[]; power: number; level: 1 | 2 | 3; vessel: VesselId; x: number; y: number; sx: number; sy: number; targetId: number; t: number; dur: number;
  /** One of a volley: which way it is drawn swinging out from the others (0 the middle). The rules never read it. */ fan?: number }
/** An IgA hit that slowed a pathogen: an elastic ink line from the node to it, stretching as it moves, then fading. */
/** A node's attack, shown where it struck: IgM's clamp, IgG's sight (`good`: a strong match), IgE's bolt, complement's
 *  pore as its ring of marks closes, interferon's ripple through its field, and IgD's spark to a node it strengthens.
 *  The evolved forms' own: IgE's burst, IgG's last word, interferon's cordon round a virus it holds, IgD's beat. */
export interface Strike { kind: 'clamp' | 'sight' | 'bolt' | 'cascade' | 'pore' | 'ripple' | 'spark' | 'erupt' | 'last' | 'cordon' | 'beat'; nodeId: number; pid: number; x: number; y: number; tx: number; ty: number; t: number; dur: number; good?: boolean; r?: number;
  /** The striking node's level (1 to 3): higher levels strike bigger. */ lv?: number;
  /** An IgG zeroing in: how many hits in a row this was on the same pathogen. */ row?: number;
  /** The share of the target's whole health this blow took (0 to 1): how heavy it is drawn. */ w?: number }
export interface Tether { nodeId: number; pid: number; x: number; y: number; tx: number; ty: number; t: number; dur: number; /** The IgA node's level (its top form's thread ends in a web). */ lv?: number;
  /** A strand spun on from the pathogen it struck (this one's id) to one close by, which is slowed too. */ via?: number }
/** A neutrophil wrapping round what it engulfs: the target as it was (a bacterium vanishes at once; the drawing keeps
 *  its ghost inside the closing outline), or a boss that shrugs it off and moves on (followed by `pid`). */
export interface Engulf { pid: number; type: PathogenType; x: number; y: number; angle: number; boss: boolean; t: number; dur: number;
  /** Not a boss but it pulls free all the same (TB, whose waxy wall halves a neutrophil's harm). */ slips?: boolean }
/** A leak into the organ along a route: a red ripple down its last stretch, then a trace that fades slowly. Leaks on
 *  the same route while it shows are combined: the ripple runs again and `n` counts them. */
export interface Breach { vessel: VesselId; t: number; dur: number; ripple: number; n: number;
  /** The share of the organ's whole health lost through it while it shows (for how large its bruise is drawn). */ w?: number }
export interface Fx {
  tethers: Tether[]; engulfs: Engulf[]; breaches: Breach[];
  /** Every node's attacks (see `Strike`), each fading on its own clock. */
  strikes: Strike[];
  /** The organ's recoil from the last leak: away from where it came in (unit vector), and how long ago. */
  recoil: { dx: number; dy: number; t: number } | null;
  /** The heart's beat: the phase of the current beat (0 to 1) and beats so far (for the lub-dub). */
  beat: number; beats: number;
  /** Bosses destroyed in this game (the page slows time for a moment on each). */
  bossKills: number;
  /** Boss wind-ups begun (a sound each). */ teles?: number;
  /** Combinations set off (drawn and heard), the word across the map now, and great moments (the page slows time). */
  combos?: number; announce?: { text: string; t: number; dur: number; sub?: string } | null; bigMoments?: number;
}
export const freshFx = (): Fx => ({ tethers: [], engulfs: [], breaches: [], strikes: [], recoil: null, beat: 0, beats: 0, bossKills: 0 });
/** How long the feedback lasts, in game seconds. */
export const FX = { tether: 0.55, engulf: 0.5, engulfBoss: 0.7, breachTrace: 6, breachRipple: 0.7, recoil: 0.35, markPulse: 0.3, maxTethers: 30,
  /** How long each node's attack shows, and how many at once at most. */
  strike: { clamp: 0.32, sight: 0.38, bolt: 0.26, cascade: 0.34, pore: 0.5, ripple: 1.1, spark: 0.34, erupt: 0.42, last: 0.5, cordon: 1.2, beat: 0.8 } as Record<Strike['kind'], number>, maxStrikes: 60, rippleEvery: 1.4 };
/** Show a node's attack (the oldest goes when there are too many). */
export function strike(s: State, kind: Strike['kind'], nodeId: number, pid: number, x: number, y: number, tx: number, ty: number, extra: Partial<Strike> = {}): Strike {
  const S = s.fx.strikes, one: Strike = { kind, nodeId, pid, x, y, tx, ty, t: 0, dur: FX.strike[kind], ...extra }; S.push(one);
  if (S.length > FX.maxStrikes) S.shift();
  return one;
}
/** The beat's shape, over one beat (phase 0 to 1): a quick contraction (systole, the 'lub' as it starts), a slower
 *  relaxation (the 'dub' as the valves shut, at DUB_AT), then rest until the next. 0 relaxed, 1 fully contracted. */
export const DUB_AT = 0.3;
export function beatShape(phase: number): number {
  if (phase < 0.12) { const u = phase / 0.12; return 1 - (1 - u) * (1 - u); }       // fast in
  if (phase < 0.5) { const u = (phase - 0.12) / 0.38; return 1 - u * u * (3 - 2 * u); } // slow out
  return 0;
}
/** Beats a minute: resting, and racing as the organ weakens. */
export const heartRate = (s: State) => 66 + 50 * (1 - s.heartHp / Math.max(1, LEVELS[s.level].hp));

/** The organ's own aid, from the laboratory: health a pathogen would take that is absorbed first (`reserve`), times it
 *  regains 1 health after a wave with nothing lost (`mend`), times it survives at 1 health the pathogen that would end
 *  it (`second`), and the energy gained the first time it falls to a third of its health or less (`rally`). */
export interface Aid { reserve?: number; mend?: number; second?: number; rally?: number }
/** A game's aid at the start of an organ, from its perks (nothing bought: none). */
export function aidOf(perks: Perks): Aid | undefined {
  const a: Aid = {};
  if ((perks.reserve ?? 0) > 0) a.reserve = Math.floor(perks.reserve!);
  if ((perks.mend ?? 0) > 0) a.mend = Math.floor(perks.mend!);
  if ((perks.second ?? 0) > 0) a.second = Math.floor(perks.second!);
  if ((perks.rally ?? 0) > 0) a.rally = Math.floor(perks.rally!);
  return Object.keys(a).length ? a : undefined;
}
/** The most aid an organ can ever begin with: every rank of the research that gives it, under the doctrine that adds
 *  most to it (tests/lab.test.ts holds these to the catalogue, so a rank added there must be added here). */
export const AID_MAX: Required<Aid> = { reserve: 5, mend: 2, second: 2, rally: 30 };
/** A saved game's aid, read with care (whole, non-negative, no more than an organ could ever begin with). */
export function readAid(x: unknown): Aid | undefined {
  if (!x || typeof x !== 'object') return undefined;
  const o = x as Record<string, unknown>, a: Aid = {};
  for (const k of ['reserve', 'mend', 'second', 'rally'] as const) { const v = o[k]; if (Number.isInteger(v) && (v as number) > 0) a[k] = Math.min(AID_MAX[k], v as number); }
  return Object.keys(a).length ? a : undefined;
}
/** Is this the save of an endless stage that has not begun? When a stage is won the next one is saved as a bare
 *  marker (its organ, wave 1, no nodes and no record of play: `onOrganEnd` in career.ts), so that leaving and coming
 *  back carries on from there; a game that has been on screen is saved whole, with its record. */
export const stageNotBegun = (run: RunSave) => !!run.stage && Math.floor(run.wave) === 1 && !run.nodes.length && !run.stats;
export interface Ring { x: number; y: number; r: number; t: number; dur: number; /** (a combination's: how many it caught) */ caught?: number; /** (an attack combination's id) */ combo?: string; kind: 'atkCombo' | 'mast' | 'baso' | 'pop' | 'engulf' | 'nick' | 'levelUp' | 'cellDown' | 'heart' | 'infect' | 'build' | 'sacrifice' | 'struck' | 'jump' | 'knock' | 'lodge' | 'cancel' | 'burst' | 'gut' | 'strikeBack' | 'bile' | 'phase' | 'bossDown' | 'bleb' | 'surge' | 'interrupt' | 'bossMove' | ComboId;
  /** Bile: where the spray came from. */ from?: Vec;
  /** A hit: the direction it came from. */ a?: number; /** What threw it, and the pathogen it struck (for the drawing alone). */ by?: NodeType; on?: number;
  /** A kill: what died (its death is drawn for its kind). */ ptype?: PathogenType;
  /** A kill: how it happened, for the drawing's words about it (never read by the rules). */ how?: KillHow;
  /** A hit: the share of the target's whole health it took (0 to 1), for how heavy it is drawn. */ w?: number;
  /** A hit: an IgG's, on what it is aimed at (the rules' own strongest blow: drawn as the heaviest). */ good?: boolean;
  /** A hit: the share of itself the blow kept past its target's defences (1: all of it; under that a capsule, a wall,
   *  a coat or an adaptation took part of it), for the drawing alone: a turned blow is drawn glancing off. */ kept?: number;
  /** A kill: the energy it paid (none for one of the extra an inflamed vessel brought), for the figure that rises from it. */ pay?: number;
  /** A combination: the nodes that set it off, where the game knows them (for the lines drawn to them). */ nodes?: number[];
  /** A node levelled up: its kind and the level it reached (its evolution is drawn and named). */ ntype?: NodeType; lv?: number }
/** How a pathogen was destroyed: what did it (and which kind of node), whether IgA had it bound at that moment,
 *  the share of its whole health the last blow took (1: one blow from full health), and whether that blow was an
 *  IgG's on what it is aimed at. Kept on the kill's ring for the drawing alone: the callouts for real feats are read
 *  from it (src/combatFeel.ts). */
export interface KillHow { by: KillMethod; node?: NodeType; bound: boolean; share: number; aimed?: boolean }
/** The ring of the kill the last `hurt` made, if it made one (for the caller that knows more about the blow). */
let lastKill: Ring | null = null;
/** The share of itself the last `hurt` let through the target's defences (1: all of it; 0: a decoy bleb took it whole).
 *  Read by the caller that draws the hit; no rule reads it. */
let keptLast = 1;
export const lastKept = () => keptLast;
export interface Floater {
  x: number; y: number; text: string; t: number; color: string; size?: number; /** Seconds shown (1.4 if not given). */ life?: number; /** A damage number (hidden when the player turns them off). */ dmg?: boolean;
  /** A node's new title on a slip of parchment as it evolves ('max': its top form, edged in gold), with a line under it. */
  slip?: 'form' | 'max'; sub?: string;
  /** What the organ itself has lost: written just above it as it is drawn, whatever its size (`x`, `y` are then only its centre). */
  organ?: boolean;
  /** A combination's name, and how many it caught: the drawing writes it when it is news, not for every routine one
   *  (src/spectacle.ts). */
  combo?: string; caught?: number;
}
/** A pathogen due to enter: when, up which route, and (skin wounds) how far along it, as a share of its length. */
export interface Spawn {
  type: PathogenType; vessel: VesselId; at: number; pos?: number;
  /** It comes in a capsule (CONFIG.capsules). */
  capsule?: boolean;
  /** Brought by a vascular overload (src/placement.ts). */
  extra?: boolean;
  /** Liver: breaking out of the gut where it passes under this route, this far along it. */
  gut?: number;
  /** A duel: a big swarm of viruses moves faster and shrugs off part of each hit (with Quorum sensing, more health). */
  swarm?: { speed: number; guard: number; hp?: number };
  /** A duel: a boss sent alone does this times the harm a boss-wave share would on arrival. */
  harm?: number;
  /** A boss whose coming has been announced. */
  warned?: boolean;
}

/** A duel (attack.ts): the side the player takes, mutations, the attacker's live resources and the AI's memory. */
export interface Duel {
  /** 'attack': the player is the infection against the AI's defence (or a shared one); 'defend': the player holds the
   *  organ against a set or AI outbreak. */
  side: 'attack' | 'defend';
  /** The AI plays the other side: the defender's white cells, or (defending) the outbreak, drawn up at the wave's start. */
  ai: boolean;
  /** Multipliers from the mutations in force. */
  mut: { hp: number; speed: number; harm: number };
  /** The mutation cards in force (ids). */
  cards: string[];
  /** The attacker's infection: spent live on reinforcements; it grows during the wave. */
  infection: number;
  /** Abilities: seconds left of a surge and a cloak; cooldowns by ability. */
  surgeT: number; cloakT: number; cd: Record<string, number>;
  /** The AI defender's pending decision: the vessel in most danger, and since when. */
  wait?: { v: VesselId; since: number } | null;
  /** Reinforcements sent live, by entry vessel (for the per-vessel limit), and in all. */
  sentBy: Record<string, number>; sent: number;
  /** Health the organ lost to pathogens a vascular overload brought: no credit to the attacker's rating. */ overHarm?: number;
  /** The attack combinations' own record through the wave (attackCombos.ts). */
  combos?: { checkT: number; breach: Partial<Record<VesselId, number>>; pincerAt: number; shown?: Partial<Record<string, number>> };
}
/** What attack.ts runs every step of a duel's wave (registered when it loads, so sim.ts needs no import of it). */
export const duelHooks: { tick?: (s: State, dt: number) => void; plan?: (s: State) => Spawn[]; breach?: (s: State, entry: VesselId) => number } = {};

export interface State {
  /** Vascular overload: what rounding has left over on each vessel, in hundredths of a pathogen (src/placement.ts). */
  overCarry?: Record<VesselId, number>;
  /** The wave's passing troubles (an inflamed vessel, slime, a storm over a crowd), and when the next storm may strike. */
  troubles?: Place.Trouble[]; stormAt?: number;
  /** The wave time before which no hijacker marks another node. */ hijackAt?: number;
  /** The immune system: activation, the kill combo (synergy.ts). Absent in older saves: calm. */
  immune?: Immune;
  /** The rallying bosses this step, and their halos (bossAi.ts; not saved). */
  rally?: { id: number; x: number; y: number; radius: number; guard: number; speed: number }[];
  /** Index into LEVELS: which organ is being defended. */
  level: number;
  /** Endless: this organ is one stage of a run through organ after organ (`stage` 1, 2 …; 0 outside endless). */
  endless: boolean;
  stage: number;
  /** Cells bought (and the white cell given each wave) waiting to be sent up a vessel; they last the rest of the organ. */
  stock: Record<Unit, number>;
  /** The lymphocyte's level for this organ (1 to 5): how many viruses each one sent kills. */
  lymphoLevel: number;
  /** A neutrophil has been sent this wave (for the seal that wants one every wave). */
  neutroWave: boolean;
  /** Pathogens lodged in the organ (M. tuberculosis; H. pylori in the stomach): each costs health at every wave's end. */
  lodged: Partial<Record<PathogenType, number>>;
  /** IgG targets borrowed for this organ only (bought with energy; gone when the organ ends). */
  borrowed: BacteriumType[];
  /** Skin: this wave's wounds, where its pathogens come in (a route and how far along it), marked on the map. */
  wounds: { vessel: VesselId; at: number }[];
  /** This game's shuffle of which vessel each group of pathogens takes (0: as the organ lists them). */
  vary: number;
  /** Gold earned so far on this organ (paid when it ends, won or lost). */
  goldEarned: number;
  /** Bosses announced: the vessel each is coming up, and the wave time it arrives. */
  warnings: { vessel: VesselId; at: number }[];
  /** Liver: where the gallbladder's bile destroyed lymph nodes (empty until it bursts; it bursts once). */
  bile: Vec[];
  /** Liver: the player has been told bacteria break out of the gut (once an organ). */
  gutTold?: boolean;
  /** The wave just fought (or being fought): what came up each vessel, and the organ health it cost; shown afterwards. */
  waveLog: { came: { entry: VesselId; type: PathogenType; n: number }[]; cost: Record<VesselId, number> } | null;
  phase: Phase;
  paused: boolean;
  speed: number;
  wave: number;
  heartHp: number;
  energy: number;
  /** Hundredths of an energy that kills have paid and that do not make a whole one yet (absent: none; not kept in a
   *  save: a game continued begins with none). */
  energyCents?: number;
  /** Per forked entry vessel: how many undecided pathogens have alternated at its fork. */
  forkFlip: Record<VesselId, number>;
  /** IgE nodes that burnt out at the end of the last wave (their sites are free again). Cleared when a wave starts. */
  spent: { site: string; at: Vec }[];
  /** What the career's upgrades do in this game. */
  perks: Perks;
  /** The cheaper-first-node discount has been used this build phase. */
  discountUsed: boolean;
  /** State of the game's own random source (seeded, so the same game always plays the same way). */
  rng: number;
  /** Spleen: wave times at which lost white cells come back (to wait at the organ). */
  respawns: number[];
  /** Spleen: white cells it has sent back out this wave. */
  counterUsed?: number;
  /** Organ health lost, by the vessel it came up (as it enters the map) and by pathogen. */
  leaks: { byVessel: Record<VesselId, number>; byType: Partial<Record<PathogenType, number>>; remade?: number };
  nodes: LymphNode[];
  pathogens: Pathogen[];
  cells: WhiteCell[];
  /** Mast cells on their way out along a vessel, each to burst at the first pathogen it meets. (Sent white cells,
   *  neutrophils and basophils are `cells`.) */
  masts: { id: number; vessel: VesselId; s: number }[];
  shots: Shot[];
  rings: Ring[];
  floaters: Floater[];
  /** Messages for the player (shown beside the map, not on it); the page takes them as it shows them. */
  notices: string[];
  /** What the map shows by itself, in words: for a screen reader, not written over the play as well. */ asides?: string[];
  spawns: Spawn[];
  waveTime: number;
  time: number;
  /** Steps taken since the game began (replay.ts stamps the player's actions with it). */
  ticks?: number;
  /** A duel's outbreak: the wave's spawns in place of the organ's own (a duel is one wave). */
  plan?: Spawn[] | null;
  /** A duel's game: its pathogens are the attacker's, so the organ's own toughness and the career's are left out. */
  attack?: boolean;
  /** One of the tutorial's lessons (src/lessons.ts): a game of one wave under the lesson's own title and words, which
   *  brings what its `plan` lists and no more (nothing divides), and in which every kind of node can be built whatever
   *  the organ. Never saved, recorded or counted. */
  lesson?: WaveDef;
  /** A duel's live state: who plays which side, the mutations in force, the attacker's infection and abilities, and
   *  the AI's memory (attack.ts runs it each step through `duelHooks`, so a replay plays it the same). */
  duel?: Duel;
  heartKick: number;
  /** Combat feedback, in game time (so it pauses and speeds up with the game); a new game starts with none. */
  fx: Fx;
  nextId: number;
  leaked: number;
  killed: number;
  infections: number;
  message: string;
  /** The local antibiotic working now, and doses used this wave. */
  abx: Treatment | null;
  /** The laboratory's research: what is left, in this game, of the organ's own aid (absent: none was bought when the
   *  organ began). Set when the organ starts and never refilled, so a purchase or a reload mid-organ adds nothing. */
  aid?: Aid;
  abxUsed: number;
  /** Fever: seconds of it left (0: none), and whether this organ's one fever is used. */
  feverT: number; feverUsed: boolean;
  stats: RunStats;
  /** The wave being fought, tallied for its summary; and the last cleared wave's summary. */
  wt?: WaveTally; lastSummary?: WaveSummary | null;
  /** Time carried to the next frame, short of a whole step (see `advance`). */
  acc?: number;
  /** The optional rules (experiments.ts): research cards chosen on this organ, in order, and the three on offer now; the
   *  challenges taken on; and the wave's event. */
  research?: string[]; offer?: string[] | null; challenges?: ChallengeId[]; event?: LiveEvent | null;
  /** Pathogens defeated, and kinds seen for the first time in this game, for the page to record (it empties them). */
  kills: { type: PathogenType; method: KillMethod }[];
  seen: PathogenType[];
  seenTypes: PathogenType[];
  /** The Daily Outbreak's date, when this game is one (it pays only its daily gold); `dailyV` 2: begun as a Daily
   *  Outbreak (absent: as the daily challenge before it, whose dates drew differently: daily.ts). */
  daily?: string; dailyV?: 2;
  /** An outbreak's strain (daily.ts): every bacterium of the organ's own waves comes as this kind. */
  strain?: PathogenType;
  /** Endless: what has killed pathogens in the stages before this one (each node type, and your cells), for the
   *  infection to adapt to. */
  adapt?: Partial<Record<NodeType | 'cell', number>>;
  /** Endless: the run has fallen before, and began that organ again (career.ts; no rule reads it). */
  fell?: Fell;
}

/** The difficulty mode's multipliers for this game. */
export const diffOf = (p: Perks) => CONFIG.difficulty[p.mode ?? 'normal'];
/** The share of a node's or a cell's damage that gets through a capsule in this game (Easy's lets more through). */
export const soakOf = (s: State) => diffOf(s.perks).soak ?? CONFIG.capsules.soak;
/** The organ's slight disadvantage. */
export const hc = (s: State): Handicap => withChallenges(LEVELS[s.level].handicap, s.challenges, s);
/** Endless: which organ stage n is (the heart first, round again after the eye), and how its map grows. */
export const stageLevel = (stage: number) => (stage - 1) % LEVELS.length;
export const stageMap = (stage: number) => ({
  wind: Math.min(CONFIG.endless.maxWind, BASE_WIND + CONFIG.endless.windGrowth * (stage - 1)),
  extraSites: Math.floor((stage - 1) / CONFIG.endless.sitesEvery),
});

/** The page sets `vary`: every new game then shuffles which vessel each group takes (tests keep the organs as listed). */
export const play = { vary: false };
/** A fresh game on the given organ (default: the one already loaded). Loads that organ's map. `stage`: an endless
 *  stage (its map winds longer and has more sites), or 0. `vary`: its shuffle, where that is known already (a saved
 *  game's, a Daily Outbreak's): what is placed for the first wave is placed by it. */
export function newGame(level = LEVEL_INDEX, perks: Perks = NO_PERKS, seed = LEVELS[level]?.seed ?? 1 + level, stage = 0, vary = play.vary ? 1 + Math.floor(Math.random() * 1e9) : 0): State {
  loadLevel(level, stage ? stageMap(stage) : {});
  const L = LEVELS[level];
  const s: State = {
    level, phase: 'prep', paused: false, speed: 1, wave: 1, heartHp: L.hp, energy: Math.round(L.startEnergy * diffOf(perks).energy * (stage > 0 ? 1 + CONFIG.endless.energyGrowth * (stage - 1) : 1)),
    perks, endless: stage > 0, stage, stock: { white: 0, neutrophil: 0, basophil: 0, lymphocyte: 0, mast: 0 }, lymphoLevel: CONFIG.cells.lymphocyte.kills, neutroWave: false, lodged: {}, borrowed: [], wounds: [], vary, goldEarned: 0, warnings: [], bile: [], waveLog: null, discountUsed: false, rng: seed >>> 0, respawns: [], leaks: { byVessel: {}, byType: {} },
    forkFlip: {}, spent: [], nodes: [], pathogens: [], cells: [], masts: [], shots: [], rings: [], floaters: [], notices: [], spawns: [],
    waveTime: 0, time: 0, heartKick: 0, fx: freshFx(), nextId: 1, leaked: 0, killed: 0, infections: 0, message: '',
    abx: null, abxUsed: 0, feverT: 0, feverUsed: false, stats: freshStats(), kills: [], seen: [], seenTypes: [],
  };
  for (const n of L.startingNodes ?? []) {
    const site = SITES.find((x) => x.vessel === n.vessel && x.index === n.site);
    if (site) s.nodes.push({ id: s.nextId++, site: site.id, vessel: site.vessel, type: n.type, cd: 0, flash: 0, targets: n.type === 'igg' ? ['saureus'] : [], wavesFought: 0 });
  }
  giveFreeNodes(s);
  // the shop's veteran nodes: every free IgM starts at level 2 (nothing paid for it, so nothing back on a cancel)
  if (perks.veteran) for (const n of s.nodes) if (n.type === 'igm' && !n.level) { n.level = 2; n.levelPaid = 0; }
  if (perks.startEnergy) s.energy += perks.startEnergy;
  { const aid = aidOf(perks); if (aid) s.aid = aid; }
  for (const [u, k] of Object.entries(perks.startStock ?? {}) as [Unit, number][]) if (unitAllowed(s, u)) s.stock[u] = Math.min(unitConf(u).max, k);
  if (perks.extraNode) {
    // one more IgM, on the entrance that brings the most into wave 1 (this game's own: its vessels are shuffled), where
    // the most of it passes; on the organ's own sites, not the zoomed-out map's far outer ones
    const hp = new Map<VesselId, number>();
    for (const sp of waveSpawns(1, level, stage, perks.mode, s.vary)) hp.set(sp.vessel, (hp.get(sp.vessel) ?? 0) + CONFIG.pathogens[sp.type].hp);
    const sum = (up: (r: VesselId) => boolean) => [...hp].reduce((n, [r, h]) => n + (up(r) ? h : 0), 0);
    const comes = (x: Site) => sum((r) => entryOf(r) === entryOf(x.vessel)), passes = (x: Site) => sum((r) => r === x.vessel || (x.stem && entryOf(r) === entryOf(x.vessel)));
    const free = SITES.filter((x) => !s.nodes.some((n) => n.site === x.id)), own = free.filter((x) => x.index >= 0);
    const site = own.sort((a, b) => comes(b) - comes(a) || passes(b) - passes(a))[0] ?? free[0];
    if (site) s.nodes.push({ id: s.nextId++, site: site.id, vessel: site.vessel, type: 'igm', cd: 0, flash: 0, targets: [], wavesFought: 0 });
  }
  s.wounds = woundsFor(s);
  return s;
}

/** Would leaving this game throw anything away: a wave begun, or something built, raised or borrowed for its first? (Not
 *  its energy, which research, a patient, help or a daily's rule set before the player has done anything.) */
export const somethingToLose = (s: State) => s.wave > 1 || s.stage > 1 || s.phase !== 'prep' || s.borrowed.length > 0 || s.nodes.some((n) => (n.cost ?? 0) > 0 || (n.levelPaid ?? 0) > 0);

/** Skin: where the coming wave's pathogens come in (they move every wave). */
/** Where on a route a wound a share `pos` of the way in opens: measured along the organ's own stretch (past the
 *  zoomed-out map's added outer one), so the wounds lie where they always did. */
const woundAt = (v: VesselId, pos: number) => alongOwn(v, pos);
export function woundsFor(s: State): { vessel: VesselId; at: number }[] {
  if (!LEVELS[s.level].wounds || s.wave > totalWaves(s)) return [];
  const out: { vessel: VesselId; at: number }[] = [];
  for (const sp of s.plan ?? waveSpawns(s.wave, s.level, s.stage, s.perks.mode, s.vary)) {
    if (!sp.pos) continue;
    const at = woundAt(sp.vessel, sp.pos);
    if (!out.some((w) => w.vessel === sp.vessel && Math.abs(w.at - at) < 20)) out.push({ vessel: sp.vessel, at });
  }
  return out;
}

/** Every vessel without a lymph node gets one free IgM: on its second site out (its first if it has only one),
 *  on the shared stem of a fork; a fork whose stem has no site gets one on each branch instead. */
function giveFreeNodes(s: State) {
  for (const e of ENTRY_IDS) {
    if (s.nodes.some((n) => entryOf(n.vessel) === e)) continue;
    // (the organ's own sites: never the zoomed-out map's far outer ones)
    const all = SITES.filter((x) => entryOf(x.vessel) === e && x.index >= 0), stem = all.filter((x) => x.stem);
    const groups = stem.length ? [stem] : routesOf(e).map((r) => all.filter((x) => x.vessel === r));
    for (const g of groups) {
      const mine = g.sort((a, b) => a.index - b.index);
      const site = mine.find((x) => x.index === 1 && !s.nodes.some((n) => n.site === x.id)) ?? mine.find((x) => !s.nodes.some((n) => n.site === x.id));
      if (site) s.nodes.push({ id: s.nextId++, site: site.id, vessel: site.vessel, type: 'igm', cd: 0, flash: 0, targets: [], wavesFought: 0 });
    }
  }
}

/** Put a saved build phase back: the organ, wave, health, energy, cells waiting and nodes. Nodes on sites this
 *  organ no longer has are dropped; an organ that does not exist starts a fresh heart. */
export function resumeGame(run: RunSave, perks: Perks = NO_PERKS): State {
  if (!(run.level >= 0 && run.level < LEVELS.length)) return newGame(0, perks);
  const s = newGame(run.level, perks, undefined, Math.max(0, Math.floor(run.stage ?? 0)), Number.isInteger(run.vary) && run.vary! > 0 ? run.vary! : 0);
  const L = LEVELS[run.level];
  s.wave = Math.max(1, Math.min(L.waves.length, Math.floor(run.wave)));
  // an endless stage saved before it began starts as its "Stage" button starts it: the new organ's own energy, the
  // cells waiting for it and its aid (all set by `newGame` above); only what the run has learnt comes from the save
  const fresh = stageNotBegun(run);
  if (!fresh) for (const u of UNITS) {
    const n = u === 'mast' ? run.stock?.mast ?? run.mastStock : run.stock?.[u];
    if (unitAllowed(s, u)) s.stock[u] = Math.max(0, Math.min(unitConf(u).max, Math.floor(n ?? 0)));
  }
  s.lymphoLevel = CONFIG.cells.lymphocyte.kills; // (every lymphocyte kills the same few now; a saved level is ignored)
  for (const [k, n] of Object.entries(run.lodged ?? {})) if (CONFIG.pathogens[k as PathogenType] && lodgePer(s.level, k as PathogenType) > 0 && Number.isInteger(n) && n > 0) s.lodged[k as PathogenType] = n;
  s.heartHp = Math.max(1, Math.min(L.hp, run.heartHp));
  if (!fresh) s.energy = Math.max(0, Math.floor(run.energy));
  s.borrowed = (run.borrowed ?? []).filter((b, i, a) => CONFIG.pathogens[b]?.taxon && a.indexOf(b) === i);
  s.goldEarned = Math.max(0, Math.floor(run.goldEarned ?? 0));
  if (typeof run.daily === 'string') { s.daily = run.daily.slice(0, 10); if (run.dailyV === 2) s.dailyV = 2; }
  if (run.strain && CONFIG.pathogens[run.strain]?.taxon && !CONFIG.pathogens[run.strain].boss) s.strain = run.strain;
  if (run.feverUsed) s.feverUsed = true;
  // the organ's aid is what the save holds of it: what is left of what the organ began with, never a fresh supply
  // from the perks of today. Research handed back since leaves it as it is, as a doctrine changed since leaves the
  // doctrine the organ began under: a reload, a wave tried again and a game carried on all give the game that was left.
  if (!fresh) { const aid = readAid(run.aid); if (aid) s.aid = aid; else delete s.aid; }
  // what got through so far (for the advice after a defeat and the debrief; nothing in the rules reads it)
  if (run.leaks && typeof run.leaks === 'object') {
    const ok = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n) && n > 0 && n < 1e6;
    for (const [v, n] of Object.entries(run.leaks.byVessel ?? {})) if ((VESSEL_IDS as string[]).includes(v) && ok(n)) s.leaks.byVessel[v as VesselId] = n;
    for (const [t, n] of Object.entries(run.leaks.byType ?? {})) if (CONFIG.pathogens[t as PathogenType] && ok(n)) s.leaks.byType[t as PathogenType] = n;
    if (ok(run.leaks.remade)) s.leaks.remade = run.leaks.remade;
  }
  // the optional rules: research chosen (its lasting part goes back on the perks; what it gave at once is in the save
  // already), the offer still open, and the challenges taken on. Unknown ids (a save from elsewhere) are dropped.
  if (Array.isArray(run.research)) { s.research = run.research.filter((id) => typeof id === 'string' && !!cardById(id)).slice(0, 20); s.perks = withResearch(s.perks, s.research); }
  if (Array.isArray(run.offer)) { const o = run.offer.filter((id) => typeof id === 'string' && !!cardById(id)).slice(0, 3); if (o.length) s.offer = o; }
  if (Array.isArray(run.challenges)) { const c = [...new Set(run.challenges)].filter((id): id is ChallengeId => (CHALLENGE_IDS as string[]).includes(id)); if (c.length) s.challenges = c; }
  if (s.endless && run.fell) { const f = validFell(run.fell); if (f) s.fell = f; }
  if (run.adapt && typeof run.adapt === 'object' && s.endless) { const a: Partial<Record<Adapter, number>> = {}; for (const [k, n] of Object.entries(run.adapt)) if ((k === 'cell' || (CONFIG.nodes as Record<string, unknown>)[k]) && Number.isFinite(n) && (n as number) > 0) a[k as Adapter] = Math.floor(n as number); s.adapt = a; }
  if (run.overCarry && typeof run.overCarry === 'object') { const c: Record<VesselId, number> = {}; for (const [v, n] of Object.entries(run.overCarry)) if (ENTRY_IDS.includes(v) && Number.isInteger(n) && n > 0 && n < 100) c[v] = n; if (Object.keys(c).length) s.overCarry = c; }
  s.wounds = woundsFor(s);
  s.bile = (run.bile ?? []).filter((p) => Number.isFinite(p?.x) && Number.isFinite(p?.y)).slice(0, 8);
  if (run.stats && typeof run.stats === 'object') s.stats = { ...freshStats(), ...run.stats, kills: { ...(run.stats.kills ?? {}) }, dosed: [...(run.stats.dosed ?? [])], nodeKills: { ...(run.stats.nodeKills ?? {}) }, sent: { ...(run.stats.sent ?? {}) }, leakBy: { ...(run.stats.leakBy ?? {}) }, doseWaves: Array.isArray(run.stats.doseWaves) ? [...run.stats.doseWaves] : [] };
  // a save of an organ not yet begun (the next endless stage) keeps the fresh organ's own starting nodes
  if (!run.nodes.length && s.wave === 1 && !run.daily) return s; // (a daily on bare vessels has none on purpose)
  s.nodes = [];
  // a node saved on a place the organ no longer has is not lost: once the others are back it moves to the nearest free
  // place on its vessel, or is paid back in full. (A vessel had up to seven named sites until 2026-12-23, five at most
  // since. And nine organs' vessels were laid out anew on 2026-12-29: a place along a wall is named by its vessel, how
  // far along it and its side, and on a new course that may be a spot with no room for a node. A node whose place
  // still stands is kept where it is, as ever, however near another the new course brings it.)
  const gap = Place.minSpacing() - 1e-6, room = (x: Site) => !s.nodes.some((y) => y.site === x.id || dist(siteById(y.site), x) < gap);
  const here = run.nodes.filter((n) => !!siteById(n.site)), homeless = run.nodes.filter((n) => !siteById(n.site) && CONFIG.nodes[n.type]);
  let moved = 0, repaid = 0;
  for (const n0 of [...here, ...homeless]) {
    let n = n0;
    if (homeless.includes(n0)) {
      const wall = /^(\w+)@(\d{1,5})([LR])$/.exec(n0.site);
      let to: Site | undefined;
      if (wall) {
        // along a wall: the nearest place on its own vessel with room for a node (its own side first), then on the
        // vessel's other branch; never nearer to another node than nodes may stand
        const v = wall[1], want = Number(wall[2]), side = wall[3] === 'L' ? 1 : -1;
        if (Object.hasOwn(VESSELS, v)) to = wallsOf(entryOf(v)).filter(room).sort((a, b) => (a.vessel === v ? 0 : 1) - (b.vessel === v ? 0 : 1) || Math.abs(a.at! - want) - Math.abs(b.at! - want) || (a.side === side ? 0 : 1) - (b.side === side ? 0 : 1))[0];
      } else {
        // a named site: the nearest free one of its vessel
        const cut = n0.site.lastIndexOf('-'), v = n0.site.slice(0, cut), tail = n0.site.slice(cut + 1), want = tail.startsWith('o') ? -1 : Number(tail) || 0;
        to = SITES.filter((x) => x.vessel === v && !s.nodes.some((y) => y.site === x.id)).sort((a, b) => Math.abs(a.index - want) - Math.abs(b.index - want))[0];
      }
      if (!to) { const back = Math.max(0, (n0.cost ?? 0) | 0) + Math.max(0, (n0.levelPaid ?? 0) | 0); s.energy += back; repaid += back; continue; }
      n = { ...n0, site: to.id }; moved++;
    }
    const site = siteById(n.site);
    if (!site || !CONFIG.nodes[n.type] || s.nodes.some((x) => x.site === n.site)) continue;
    // IgG: one target this organ has (S. aureus, or one borrowed for it; S. aureus if none)
    let targets = n.type === 'igg' ? n.targets.filter((b) => hasTarget(s, b)).slice(0, 1) : [];
    if (n.type === 'igg' && !targets.length) targets = ['saureus'];
    const node: LymphNode = { id: s.nextId++, site: site.id, vessel: site.vessel, type: n.type, cd: 0, flash: 0, targets, wavesFought: n.wavesFought | 0 };
    if (Number.isInteger(n.kills) && n.kills! > 0) node.kills = n.kills;
    for (const k of ['bossKills', 'lastStand', 'mvp'] as const) if (Number.isInteger(n[k]) && n[k]! > 0) node[k] = n[k];
    if (typeof n.boostDealt === 'number' && n.boostDealt > 0) node.boostDealt = n.boostDealt;
    if (Number.isFinite(n.dealt) && n.dealt! > 0) node.dealt = n.dealt;
    if (n.priority && prioritiesFor(n.type).includes(n.priority) && n.priority !== 'first') node.priority = n.priority;
    if (n.level === 2 || n.level === 3) { node.level = n.level; node.levelPaid = Math.max(0, (n.levelPaid ?? 0) | 0); }
    if (typeof n.paid === 'number' && n.paid > 0) { node.paid = n.paid; node.discounted = !!n.discounted; }
    if (Number.isInteger(n.cost) && n.cost! > 0) node.cost = n.cost;
    if (Number.isFinite(n.matured) && n.matured! > 0) node.matured = Math.min(CONFIG.placement.special.germinal.most, n.matured!);
    if (Number.isFinite(n.wear) && n.wear! > 0) { node.wear = Math.min(CONFIG.nodeHealth.max, Math.round(n.wear!)); node.off = broken(node); }
    s.nodes.push(node);
  }
  // a save from before every vessel started with a free IgM gets the ones it is missing
  if (!run.freeNodes) giveFreeNodes(s);
  if (moved || repaid) s.message = `This organ's places to build have changed${moved ? `: ${moved} node${moved === 1 ? '' : 's'} moved to the nearest free place` : ''}${repaid ? `${moved ? ', and' : ':'} ${repaid} energy paid back for what no longer fits` : ''}.`;
  return s;
}

export const levelDef = (s: State): LevelDef => LEVELS[s.level];
export const totalWaves = (s: State) => (s.attack || s.lesson ? 1 : LEVELS[s.level].waves.length);
export const wave = (s: State): WaveDef => {
  if (s.lesson) return s.lesson;
  const def = s.endless ? endlessWave(s.level, s.wave, s.stage) : LEVELS[s.level].waves[s.wave - 1];
  return s.vary ? { ...def, hint: mixText(def.hint, s.level, s.vary) } : def;
};

/** This game's shuffle of an organ's vessels: which vessel takes the pathogens each listed vessel would bring. */
export function mixOf(level: number, vary: number): Record<VesselId, VesselId> {
  const ids = LEVELS[level].map.vessels.map((v) => v.id), out: Record<VesselId, VesselId> = {};
  if (!vary) { for (const id of ids) out[id] = id; return out; }
  const to = [...ids];
  let r = (vary * 2654435761 + level * 40503) >>> 0;
  const next = () => { r = (r + 0x6d2b79f5) >>> 0; let x = r; x = Math.imul(x ^ (x >>> 15), x | 1); x ^= x + Math.imul(x ^ (x >>> 7), x | 61); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
  for (let i = to.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [to[i], to[j]] = [to[j], to[i]]; }
  ids.forEach((id, i) => { out[id] = to[i]; });
  return out;
}
/** A wave's hint with its vessel names swapped as this game's shuffle swaps the vessels. */
export function mixText(text: string, level: number, vary: number): string {
  const m = mixOf(level, vary), vs = LEVELS[level].map.vessels, name = (id: VesselId) => vs.find((v) => v.id === id)!.name.toLowerCase();
  // longest names first, so "upper-left vessel" is swapped whole before "left vessel" could be
  const ids = [...vs].sort((a, b) => b.name.length - a.name.length).map((v) => v.id);
  let out = text;
  ids.forEach((id, i) => { out = out.split(name(id)).join(`\u0000${i}\u0000`); });
  ids.forEach((id, i) => { out = out.split(`\u0000${i}\u0000`).join(name(m[id])); });
  return out;
}

/** A pathogen's name inside a sentence: lower case, but an abbreviation keeps its capitals (TB nodule, HIV,
 *  H. pylori swarm). */
export const bossName = (t: PathogenType) => { const n = CONFIG.pathogens[t].name; return /^([A-Z]{2}|[A-Z]\.)/.test(n) ? n : n[0].toLowerCase() + n.slice(1); };
/** Every boss there is (endless stages send them at random). */
export const BOSSES = (Object.keys(CONFIG.pathogens) as PathogenType[]).filter((t) => CONFIG.pathogens[t].boss && !CONFIG.pathogens[t].final) as BossType[];
/** A fixed pseudo-random number in [0, 1) from a few integers: the same stage always plays the same way. */
const hash = (a: number, b: number, c = 0) => { const x = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453; return x - Math.floor(x); };

/** Endless stage `stage`, wave n of its organ: the organ's own wave, every group `countGrowth` larger a stage, and on
 *  some waves (more as the stages go on) a boss chosen at random, up a vessel chosen at random. */
export function endlessWave(level: number, n: number, stage: number): WaveDef {
  const L = LEVELS[level], E = CONFIG.endless, base = L.waves[n - 1], k = 1 + E.countGrowth * (stage - 1);
  const groups: WaveGroup[] = base.groups.map((g) => ({ ...g, count: CONFIG.pathogens[g.type].boss ? g.count : Math.max(1, Math.round(g.count * k)) }));
  // never in the first wave (little is built yet), nor the organ's own boss wave
  const ordinary = Array.from({ length: L.waves.length - 2 }, (_, i) => i + 2).sort((a, b) => hash(stage, a) - hash(stage, b));
  const bosses = Math.min(ordinary.length, E.bosses + Math.floor((stage - 1) / E.bossEvery));
  let extra = '', hint = base.hint;
  if (ordinary.slice(0, bosses).includes(n)) {
    const can = BOSSES.filter((b) => foundIn(b, L.id)), type = can[Math.floor(hash(stage, n, 7) * can.length)], vessel = L.map.vessels[Math.floor(hash(stage, n, 11) * L.map.vessels.length)].id;
    groups.push({ type, vessel, count: 1, start: 6, interval: 1 });
    extra = ` + ${bossName(type)}`;
    hint = `${base.hint} A boss joins this wave at random: the ${bossName(type)}, up the ${L.map.vessels.find((x) => x.id === vessel)!.name.toLowerCase()}. ${CONFIG.pathogens[type].blurb ?? ''}`.trim();
  }
  // every few stages the organ's own boss gives way to the final boss
  const F = CONFIG.finalBoss;
  if (stage % F.every === 0 && n === L.waves.length) {
    for (const g of groups) if (CONFIG.pathogens[g.type].boss) g.type = F.type;
    return { title: `Stage ${stage}: the final boss, ${CONFIG.pathogens[F.type].name}`, hint: `${CONFIG.pathogens[F.type].blurb ?? ''}`.trim(), groups };
  }
  return { title: `Stage ${stage}: ${base.title.replace(/^Boss: /, 'boss, ')}${extra}`, hint, groups };
}
/** Does wave n of this organ send its boss up every vessel? (Its last wave.) */
const bossWave = (level: number, n: number) => n === LEVELS[level].waves.length;
/** How much of the organ's income a wave pays: more than its share early, less late, so energy grows gently from the
 *  first wave to the boss instead of piling up (even at the pivot wave). */
export const incomeRamp = (wave: number) => { const R = CONFIG.incomeRamp; return (1 + R.taper * R.pivot) / (1 + R.taper * (wave - 1)); };
/** Energy income multiplier: the organ's, its handicap's and the difficulty's, × the wave's share (incomeRamp), and endless's own boost. */
export const income = (s: State) => ((s.attack ? CONFIG.duelIncome.organs[LEVELS[s.level].id] : undefined) ?? LEVELS[s.level].income ?? 1) * (hc(s).income ?? 1) * diffOf(s.perks).energy * (s.perks.income ?? 1) * (s.attack ? CONFIG.duelIncome.ramp : incomeRamp(s.wave)) * (s.stage > 0 ? CONFIG.endless.income : 1);
/** What killing one of these pays here and now: its bounty × the income, the whole number a kill always paid, less
 *  the share CONFIG.killEnergy takes. Seldom whole: what is left over waits in `energyCents` for the next kill. */
export const killPay = (s: State, type: PathogenType): number => { const st = CONFIG.pathogens[type]; return Math.round(st.bounty * (st.boss ? 1 : CONFIG.waveLength.bounty) * income(s)) * CONFIG.killEnergy; };
/** Lungs: true while the lungs are inhaling and the blood surges. */
export function surging(s: State): boolean {
  const sg = LEVELS[s.level].surge;
  if (!sg || s.phase !== 'combat') return false;
  return s.waveTime % sg.every >= sg.every - sg.length;
}
/** Lungs: seconds until the next inhale of this wave (0 while they inhale, and anywhere else). */
export function nextBreath(s: State): number {
  const sg = LEVELS[s.level].surge;
  return !sg || s.phase !== 'combat' || surging(s) ? 0 : sg.every - sg.length - (s.waveTime % sg.every);
}
/** Kidney: true when a pathogen is in the filtered last stretch of its vessel. */
export function filtered(s: State, p: { vessel: VesselId; s: number }): boolean {
  const f = LEVELS[s.level].filtration;
  return !!f && p.s >= alongOwn(p.vessel, 1 - f.fraction);
}
/** Speed multiplier from the organ itself (surges, filtration). */
/** Stomach: how much acid lies on an entry vessel's last stretch now, 0 to 1. It sloshes round the vessels in turn,
 *  lying fully on one and partly on its neighbours. */
export function acidOn(s: State, entry: VesselId): number {
  const a = LEVELS[s.level].acid;
  if (!a) return 0;
  const n = ENTRY_IDS.length, i = ENTRY_IDS.indexOf(entry), at = (s.waveTime / a.every) % n;
  const d = Math.min(Math.abs(i - at), n - Math.abs(i - at));
  return Math.max(0, Math.min(1, (a.width - d) / 0.6));
}
/** Stomach: how strong the acid is where a pathogen is (0 when it is not on an acid stretch). */
export function acidAt(s: State, p: { vessel: VesselId; s: number }): number {
  const a = LEVELS[s.level].acid;
  return a && p.s >= alongOwn(p.vessel, 1 - a.fraction) ? acidOn(s, entryOf(p.vessel)) : 0;
}
/** Stomach: true when a pathogen is in the acid. */
export const inAcid = (s: State, p: { vessel: VesselId; s: number }) => acidAt(s, p) > 0.3;

export function organFlow(s: State, p: Pathogen): number {
  let k = 1;
  const b = CONFIG.pathogens[p.type].burrows;
  if (b && hidden(s, p)) k *= b.speed; // tunnelling through the lining
  if (surging(s)) k *= LEVELS[s.level].surge!.factor;
  if (filtered(s, p)) k *= LEVELS[s.level].filtration!.factor;
  return k;
}
/** Every boss still alive (the last wave sends one up each vessel). */
export const activeBosses = (s: State) => s.pathogens.filter((p) => p.hp > 0 && !p.decoy && CONFIG.pathogens[p.type].boss);
export const aliveCells = (s: State) => s.cells.filter((c) => c.hp > 0 && !c.infected);
export const nodeAt = (s: State, site: string) => s.nodes.find((n) => n.site === site);
/** A node's level (1 to 3), bought with energy on this organ. */
export const nodeLevel = (n: { level?: 2 | 3 }): 1 | 2 | 3 => n.level ?? 1;
/** The energy for the node's next level, or 0 at the top. */
export function levelUpPrice(n: { type: NodeType; level?: 2 | 3 }, s?: State): number {
  const lv = nodeLevel(n);
  return lv < 3 ? Math.round(CONFIG.nodeLevels.energy[n.type][lv as 1 | 2] * (s?.perks.levelCost ?? 1) * (s && 'site' in n ? Place.evolveShare(s, n as LymphNode) : 1)) : 0; // (less in a memory cell niche, or once matured in a germinal centre)
}
/** Can this node evolve with the organ's energy? Between waves, up to its third form. */
export function levelUpCheck(s: State, siteId: string): { ok: boolean; reason: string } {
  const n = nodeAt(s, siteId);
  if (!n) return { ok: false, reason: 'No lymph node here.' };
  if (s.phase !== 'prep') return { ok: false, reason: 'A node evolves between waves.' };
  if (nodeLevel(n) >= 3) return { ok: false, reason: 'Already fully evolved.' };
  const price = levelUpPrice(n, s);
  if (s.energy < price) return { ok: false, reason: `Needs ${price} energy (you have ${s.energy}).` };
  return { ok: true, reason: '' };
}
/** Evolve the node to its next form, paying the organ's energy; returns the energy paid (0 if it can't). */
export function levelUpNode(s: State, siteId: string): number {
  if (!levelUpCheck(s, siteId).ok) return 0;
  const n = nodeAt(s, siteId)!, price = levelUpPrice(n, s), site = siteById(siteId);
  s.energy -= price;
  if (n.paid != null) n.paid += price; // a node placed this build phase can still be cancelled, levels and all
  delete n.matured;
  n.level = (nodeLevel(n) + 1) as 2 | 3; n.levelPaid = (n.levelPaid ?? 0) + price; n.flash = 1;
  // (its evolution is drawn and named over it: a little longer for the top form)
  const top = n.level === 3;
  s.rings.push({ x: site.x, y: site.y, r: 44, t: 0, dur: top ? 1.05 : 0.8, kind: 'levelUp', ntype: n.type, lv: n.level });
  // its new title, and under it the one thing the level really adds (the top form: its class, at its last evolution)
  s.floaters.push({ x: site.x, y: site.y - 58, text: top ? titleOf(n).toUpperCase() : titleOf(n), sub: top ? `${levelGainShort(n.type, 3)} · Maximum Evolution` : levelGainShort(n.type, n.level), slip: top ? 'max' : 'form', t: 0, color: '#6e2622', life: (top ? 5.2 : 3.6) * s.speed }); // (as long to read at every speed)
  return price;
}
// ── The newer nodes: interferon's field, complement's marks, IgD's boost ──
/** Complement opsonises: each hit puts a mark on what it hits (up to `max`), each mark making it take `perMark` more
 *  damage from everything, scaled by its wall (thin-walled bacteria the most, viruses the least) and the node's
 *  strength. The marks last `last` seconds from the latest hit. */
export const CMP = { perMark: 0.2, max: 4, last: 3, thin: 1.5, thick: 0.75, virus: 0.5 };
/** How much more damage complement's marks make a pathogen take (1: none). */
export function cmpAmp(p: Pathogen): number {
  if (!p.cmp || !((p.cmpT ?? 0) > 0)) return 1;
  const tx = CONFIG.pathogens[p.type].taxon, share = !tx ? CMP.virus : tx.gram === '-' ? CMP.thin : CMP.thick;
  return 1 + CMP.perMark * Math.min(CMP.max, p.cmp) * share * (p.cmpPow ?? 1);
}
/** One IgD's boost: by its level, and the shop's training. */
export const igdBoost = (s: State, d: LymphNode) => (CONFIG.evolve.igd.boost[nodeLevel(d) - 1] + (s.perks.igdBoost ?? 0)) * Place.strengthOf(s, d); // (a crowd round the IgD itself takes from its boost)
/** Every IgD whose reach takes in this node (on any vessel), and switched on. */
export function boostersOf(s: State, n: LymphNode): LymphNode[] {
  if (n.type === 'igd') return [];
  const site = siteById(n.site);
  return s.nodes.filter((d) => d.type === 'igd' && !d.off && dist(siteById(d.site), site) <= nodeRange(s, d));
}
/** How much harder the IgDs near it make a node hit (0 if none): their boosts add up, to `CONFIG.evolve.igd.cap` at most. */
export function boostOf(s: State, n: LymphNode): number {
  const sum = boostersOf(s, n).reduce((a, d) => a + igdBoost(s, d), 0);
  return Math.min(CONFIG.evolve.igd.cap, Math.round(sum * 1000) / 1000);
}
/** Health a boosted node has just taken off: the part its boost added goes to the IgDs behind it, each by its share. */
function creditBoost(s: State, n: LymphNode | undefined, dealt: number) {
  if (!n || !(dealt > 0)) return;
  const ds = boostersOf(s, n); if (!ds.length) return;
  const b = boostOf(s, n), extra = (dealt * b) / (1 + b), whole = ds.reduce((a, d) => a + igdBoost(s, d), 0);
  for (const d of ds) d.boostDealt = (d.boostDealt ?? 0) + (extra * igdBoost(s, d)) / whole;
}
/** Is this white cell inside an interferon field (and so can't be hijacked)? */
export function shielded(s: State, c: WhiteCell): boolean {
  const q = cellPos(c);
  return s.nodes.some((n) => n.type === 'ifn' && !n.off && dist(siteById(n.site), q) <= nodeRange(s, n));
}
/** What a pathogen held by a cordon still moves at. */
const HOLD = 0.02;
/** Hold a pathogen all but still for a moment: false for one that nothing can slow. */
export function holdStill(p: Pathogen, to: number, sec: number): boolean {
  if (CONFIG.pathogens[p.type].slowImmune) return false;
  p.hold = Math.min((p.holdT ?? 0) > 0 ? p.hold ?? 1 : 1, to); p.holdT = Math.max(p.holdT ?? 0, sec);
  return true;
}
/** How fast it goes for what slows and holds it (1: unhindered). */
export const hindered = (p: Pathogen) => ((p.holdT ?? 0) > 0 ? Math.min(p.slow, p.hold ?? 1) : p.slow);
/** Interferon slows the bacteria in its field to this (it burns viruses alone). */
export const IFN_BACTERIA_SLOW = 0.85;
/** Interferon: every virus (and infected cell) in reach slows and burns, a little more at each form; bacteria in it
 *  slow a little. From form 2 what it has touched stops copying itself; form 3 holds each virus as it enters. */
function fields(s: State, dt: number) {
  for (const n of s.nodes) {
    if (n.type !== 'ifn' || n.off) continue;
    const site = siteById(n.site), lv = nodeLevel(n), reach = nodeRange(s, n);
    const dps = hitDamage(s, n, 'virus');
    const slow = CONFIG.evolve.ifn.slow[lv - 1];
    const burning: Pathogen[] = [];
    n.cd -= dt; if (n.cd <= 0) { n.cd = FX.rippleEvery; strike(s, 'ripple', n.id, 0, site.x, site.y, site.x, site.y, { r: reach, lv }); }
    for (const p of s.pathogens) {
      if (p.hp <= 0 || p.s <= 0 || hidden(s, p)) continue;
      if (dist(pathogenPos(p), site) > reach) continue;
      // bacteria in the field are only slowed a little (it burns viruses alone)
      if (!(isVirus(p.type) || p.type === 'infected')) { if (!CONFIG.pathogens[p.type].slowImmune) { p.slow = Math.min(p.slow, IFN_BACTERIA_SLOW); p.slowT = Math.max(p.slowT, 0.25); } continue; }
      if (!CONFIG.pathogens[p.type].slowImmune) { p.slow = Math.min(p.slow, slow); p.slowT = Math.max(p.slowT, 0.25); }
      if (lv >= 2) { delete p.divideT; delete p.breeds; delete p.breedT; p.hushT = 0.25; }
      if (lv === 3 && !p.cordoned && isVirus(p.type)) {
        p.cordoned = true; const q = pathogenPos(p), F = CONFIG.evolve.ifn, dur = CONFIG.pathogens[p.type].boss ? F.bossHold : F.hold;
        if (holdStill(p, HOLD, dur)) strike(s, 'cordon', n.id, p.id, site.x, site.y, q.x, q.y, { lv, dur });
      }
      burning.push(p);
    }
    // it burns only the few furthest along at a time (every one of them at once, 25 viruses took 25 times its damage)
    for (const p of burning.sort((a, b) => b.s - a.s || a.id - b.id).slice(0, CONFIG.evolve.ifn.burns)) {
      const h0 = p.hp; hurt(s, p, dps * dt, false, 'node', 'ifn'); creditBoost(s, n, h0 - Math.max(0, p.hp));
      if (p.hp <= 0) creditKill(s, n.id, p);
    }
  }
}
/** Complement's marks are gone from it (worn off, or spent in a cascade). */
export function clearMarks(p: Pathogen) { delete p.cmp; delete p.cmpT; delete p.cmpNode; delete p.cmpPow; delete p.cmpLv; }
/** Is a pore open in it (a full set of marks left by a form 3 complement node)? */
export const bleeding = (p: Pathogen) => p.hp > 0 && p.cmpLv === 3 && (p.cmp ?? 0) >= CMP.max && (p.cmpT ?? 0) > 0;
/** Complement's marks wear off a few seconds after the latest hit; until then, through an open pore, it bleeds. */
function fadeMarks(s: State, dt: number) {
  for (const p of s.pathogens) {
    if (p.cmpT == null) continue;
    p.cmpT -= dt;
    if (p.cmpT <= 0) { clearMarks(p); continue; }
    if (!bleeding(p) || hidden(s, p)) continue;
    const C = CONFIG.evolve.cmp, h0 = p.hp, n = s.nodes.find((x) => x.id === p.cmpNode), had = n?.dealt ?? 0;
    // (the share is of its full health as it stands: the marks make every other harm worse, not this one)
    hurt(s, p, (p.maxHp * (CONFIG.pathogens[p.type].boss ? C.bossBleed : C.bleed) * dt) / cmpAmp(p), false, 'node', 'cmp');
    if (n) { n.dealt = had + h0 - Math.max(0, p.hp); if (p.hp <= 0) creditKill(s, n.id, p); }
  }
}
/** Complement marks what it hits: one more mark, two from form 2 (up to the most), the marks renewed, the ring closing
 *  into a pore when the last mark lands (one that bleeds, from form 3). */
function markWithComplement(s: State, p: Pathogen, nodeId: number, pow: number, level: number) {
  const was = p.cmp ?? 0;
  p.cmp = Math.min(CMP.max, was + CONFIG.evolve.cmp.marks[level - 1]); p.cmpT = CMP.last; p.cmpNode = nodeId; p.cmpPow = Math.max(p.cmpPow ?? 0, pow); p.cmpLv = Math.max(p.cmpLv ?? 1, level);
  if (p.cmp === CMP.max && was < CMP.max) { const q = pathogenPos(p); strike(s, 'pore', nodeId, p.id, q.x, q.y, q.x, q.y, { r: 14 + 3 * CMP.max, lv: level }); }
}

// ── Endless: the infection adapts to the defence ──
export type Adapter = NodeType | 'cell';
/** How much of its damage something has lost to the infection's adaptation (0 outside endless, or early on). */
export function adaptation(s: State, kind: Adapter): number {
  const A = CONFIG.endless.adapt, k = s.adapt;
  if (!s.endless || !k || s.stage < 2) return 0;
  const total = Object.values(k).reduce((a, n) => a + (n ?? 0), 0);
  if (total < A.min) return 0;
  const share = (k[kind] ?? 0) / total;
  return Math.round(Math.min(A.max, Math.max(0, share - A.from) * A.rate) * Math.min(1, (s.stage - 1) / (A.full - 1)) * 100) / 100;
}
/** What the next stage's infection has learnt: this one's adaptations plus what killed pathogens in this stage. */
export function adaptAfter(s: State): Partial<Record<Adapter, number>> {
  const out: Partial<Record<Adapter, number>> = { ...(s.adapt ?? {}) };
  for (const [t, n] of Object.entries(s.stats.nodeKills ?? {}) as [NodeType, number][]) out[t] = (out[t] ?? 0) + n;
  if (s.stats.kills.cell) out.cell = (out.cell ?? 0) + s.stats.kills.cell;
  return out;
}
/** A node's reach, with its organ's handicap and its level. */
export const nodeRange = (s: State, n: LymphNode) => CONFIG.nodes[n.type].range * (hc(s).range ?? 1) * (s.perks.range ?? 1) * CONFIG.nodeLevels.range[nodeLevel(n) - 1] * Place.rangeOf(s, n);
/** The reach a node of this kind would have at a place: the same sum, before it is bought (`moving`: the node moved there). */
export const rangeAt = (s: State, type: NodeType, site: { x: number; y: number }, moving?: LymphNode) =>
  CONFIG.nodes[type].range * (hc(s).range ?? 1) * (s.perks.range ?? 1) * CONFIG.nodeLevels.range[(moving ? nodeLevel(moving) : 1) - 1] * (Place.specialFor(s, site, moving) === 'network' ? CONFIG.placement.special.network.range : 1);

/** Does something on `route` (a cell, a node's site) share the stretch of vessel `p` is on?
 *  Same route; or p is still undecided on the shared stem; or a stem site, which guards the whole fork. */
export function covers(route: VesselId, p: Pathogen, stemSite = false): boolean {
  if (entryOf(p.vessel) !== entryOf(route)) return false;
  return p.vessel === route || !p.committed || stemSite;
}

/** IgG match: ×`target` on a bacterium of a species it is aimed at, ×`other` on every other bacterium, ×`nonBacterium`
 *  on anything else (look-alikes of the same shape or wall get no more than any other bacterium). */
export function iggMultiplier(targets: BacteriumType[], type: PathogenType): number {
  const M = CONFIG.iggMatch, tx = CONFIG.pathogens[type].taxon;
  if (!tx) return M.nonBacterium;
  return targets.some((g) => CONFIG.pathogens[g].taxon!.species === tx.species) ? M.target : M.other;
}

/** One antibody's damage from a node of `type` (aimed at `targets`) against a pathogen of `ptype`. */
export function antibodyDamage(type: NodeType, targets: BacteriumType[], ptype: PathogenType): number {
  return CONFIG.nodes[type].damage * (type === 'igg' ? iggMultiplier(targets, ptype) : 1);
}
/** What makes this node's hits harder or softer than the antibody itself: its form, what has worn it down, what the
 *  infection has learnt of it, and the IgDs near it. */
const hitPower = (s: State, n: LymphNode) => heldBack(s, n) * (n.type === 'iga' ? 1 : CONFIG.nodeLevels.damage[nodeLevel(n) - 1]) * (1 - adaptation(s, n.type)) * bonusOf(s, n);
/** What the IgDs near it and its place add to a node's damage, all together (never past the limit). */
export const bonusOf = (s: State, n: LymphNode) => Math.min(CONFIG.placement.limits.bonus, (1 + boostOf(s, n)) * Place.placeBonus(s, n));
/** An IgA's use is its slow and a complement's its marks: a crowd and passing troubles take from those, not from their
 *  light damage as well. Everything else loses damage. */
const helps = (t: NodeType) => t === 'iga' || t === 'cmp';
const heldBack = (s: State, n: LymphNode) => (helps(n.type) ? n.power ?? 1 : Place.strengthOf(s, n));
/** The share of an IgA's slow or a complement's marks a node still has. */
export const holdOf = (s: State, n: LymphNode) => Math.min(1, Place.strengthOf(s, n) / (n.power || 1));
/** What one hit of this node takes off a pathogen of this type (an interferon: a second in its field), before the
 *  pathogen's own armour and marks. The number on the node's card. */
export const hitDamage = (s: State, n: LymphNode, type: PathogenType) => antibodyDamage(n.type, n.targets, type) * s.perks.dmg[n.type] * aimed(s, n.type, n.targets, type) * hitPower(s, n);
/** The same before anything near the node adds to it or takes from it: its kind, form and research alone. */
export const antibodyBase = (s: State, n: LymphNode) => { const t: PathogenType = n.type === 'igg' ? n.targets[0] ?? 'saureus' : 'virus'; return antibodyDamage(n.type, n.targets, t) * s.perks.dmg[n.type] * aimed(s, n.type, n.targets, t) * (n.type === 'iga' ? 1 : CONFIG.nodeLevels.damage[nodeLevel(n) - 1]); };
/** IgG's training: × on what it is aimed at, 1 on anything else. */
export const aimed = (s: State, type: NodeType, targets: BacteriumType[], ptype: PathogenType) =>
  type === 'igg' && s.perks.iggAimed && iggMultiplier(targets, ptype) >= CONFIG.iggMatch.target ? s.perks.iggAimed : 1;

export function pathogenPos(p: Pathogen): Vec & { angle: number } {
  const q = pointAt(VESSELS[p.vessel], p.s);
  const off = p.side * 0.6 + Math.sin(p.wob) * 2;
  return { x: q.x - Math.sin(q.angle) * off, y: q.y + Math.cos(q.angle) * off, angle: q.angle };
}
/** Where a pathogen is, worked out once however many nodes look at it before it moves on (to be read only). */
const seenAt = new WeakMap<Pathogen, { path: (typeof VESSELS)[VesselId]; s: number; side: number; wob: number; q: Vec }>();
function whereIs(p: Pathogen): Vec {
  const path = VESSELS[p.vessel], had = seenAt.get(p);
  if (had && had.path === path && had.s === p.s && had.side === p.side && had.wob === p.wob) return had.q;
  const q = pathogenPos(p);
  if (had) { had.path = path; had.s = p.s; had.side = p.side; had.wob = p.wob; had.q = q; } else seenAt.set(p, { path, s: p.s, side: p.side, wob: p.wob, q });
  return q;
}
export function cellPos(c: WhiteCell): Vec & { angle: number } {
  const q = pointAt(VESSELS[c.vessel], c.s);
  return { x: q.x - Math.sin(q.angle) * c.side, y: q.y + Math.cos(q.angle) * c.side, angle: q.angle };
}

// ── Preparation ─────────────────────────────────────────────────────────────


/** Is there room for a node at this place: against a vessel's wall, and far enough from every other node (`but`: the one
 *  being moved there)? */
export function roomCheck(s: State, siteId: string, but?: LymphNode): { ok: boolean; reason: string } {
  const site = siteById(siteId);
  if (!site) return { ok: false, reason: 'No room for a lymph node there: it stands against a vessel\'s wall, clear of the blood, the organ and the edge.' };
  if (s.nodes.some((n) => n !== but && n.site === siteId)) return { ok: false, reason: 'A lymph node is already there.' };
  if (Place.tooNear(s, site, but)) return { ok: false, reason: 'Too near another lymph node: each needs room round it.' };
  return { ok: true, reason: '' };
}
export function buildCheck(s: State, siteId: string, type: NodeType, targets?: BacteriumType[]): { ok: boolean; reason: string } {
  if (s.phase !== 'prep') return { ok: false, reason: 'Lymph nodes can only be placed between waves.' };
  const room = roomCheck(s, siteId); if (!room.ok) return room;
  const from = CONFIG.nodes[type].from ?? 0;
  if (!s.endless && !s.lesson && s.level < from) return { ok: false, reason: `Unlocks on the ${LEVELS[from].organ.toLowerCase()} (organ ${from + 1}).` };
  if (type === 'igg') {
    const t = targetsCheck(s, targets ?? []);
    if (t) return { ok: false, reason: t };
  }
  const cost = nodeCost(s, type);
  if (s.energy < cost) return { ok: false, reason: `Needs ${cost} energy (you have ${s.energy}).` };
  return { ok: true, reason: '' };
}

/** Can an IgG node be started on this site, its target to be picked next? Yes if any target you have can take
 *  another IgG, or, once every one has its two, if another can be borrowed in that next step and you can pay for both. */
export function iggBuildCheck(s: State, siteId: string): { ok: boolean; reason: string } {
  const mine = selectableTargets(s);
  const checks = mine.map((b) => buildCheck(s, siteId, 'igg', [b]));
  const first = checks.find((c) => c.ok) ?? checks[0];
  if (first.ok || !mine.every((b) => aimedAt(s, b) >= iggLimit(s, b))) return first;
  // every target you have is full: only that stops it (the phase, site and unlock are checked before the target)?
  if (first.reason !== targetsCheck(s, [mine[0]])) return first;
  const more = (Object.keys(CONFIG.pathogens) as PathogenType[]).filter((b) => CONFIG.pathogens[b].taxon && !hasTarget(s, b as BacteriumType));
  if (!more.length) return first;
  const fee = CONFIG.borrowTargetEnergy, need = nodeCost(s, 'igg') + fee;
  if (s.energy < need) return { ok: false, reason: `Every IgG target you have has its full number of IgG aimed at it: borrow another (${fee} energy) for more. Needs ${need} energy in all (you have ${s.energy}).` };
  return { ok: true, reason: '' };
}

/** Why these IgG targets can't be used ('' if they can). */
/** Can IgG be aimed at this bacterium here: S. aureus always, any other once borrowed for this organ. */
export const hasTarget = (s: State, b: BacteriumType) => s.perks.targets.includes(b) || s.borrowed.includes(b);

/** Can this target be borrowed now? */
export function borrowCheck(s: State, b: BacteriumType): { ok: boolean; reason: string } {
  if (hasTarget(s, b) || !CONFIG.pathogens[b]?.taxon) return { ok: false, reason: 'Already yours.' };
  if (s.phase !== 'prep') return { ok: false, reason: 'Borrow targets between waves.' };
  const cost = CONFIG.borrowTargetEnergy;
  if (s.energy < cost) return { ok: false, reason: `Needs ${cost} energy (you have ${s.energy}).` };
  return { ok: true, reason: '' };
}
/** Borrow an IgG target for the rest of this organ, paying the organ's energy. */
export function borrowTarget(s: State, b: BacteriumType): boolean {
  if (!borrowCheck(s, b).ok) return false;
  s.energy -= CONFIG.borrowTargetEnergy;
  s.borrowed.push(b);
  return true;
}

/** How many IgG nodes are aimed at this bacterium (leaving out the one on `except`). */
export const aimedAt = (s: State, b: BacteriumType, except?: string) => s.nodes.filter((n) => n.type === 'igg' && n.site !== except && n.targets.includes(b)).length;

/** How many IgG nodes may aim at this bacterium on this organ (the bone marrow allows a third at TB). */
export const iggLimit = (s: State, b: BacteriumType): number => levelDef(s).iggPerTarget?.[b] ?? CONFIG.iggPerTarget;
function targetsCheck(s: State, targets: BacteriumType[], except?: string): string {
  if (!targets.length) return 'Choose what this IgG targets.';
  if (targets.length > 1) return 'An IgG node aims at one target.';
  if (targets.some((b) => !hasTarget(s, b))) return 'Borrow this target for this organ first.';
  const full = targets.find((b) => aimedAt(s, b, except) >= iggLimit(s, b));
  if (full) return `Already ${iggLimit(s, full)} IgG nodes aimed at ${CONFIG.pathogens[full].plural} on this organ.`;
  return '';
}

/** Energy to place a node: an organ may add to every node; the first node of a build phase may be half price. */
export function nodeCost(s: State, type: NodeType): number {
  const full = CONFIG.nodes[type].cost + (hc(s).nodeCost ?? 0), base = s.perks.nodeCost ? Math.max(1, Math.round(full * s.perks.nodeCost)) : full;
  return s.perks.cheapFirst && !s.discountUsed ? Math.floor(base / 2) : base;
}

export function placeNode(s: State, siteId: string, type: NodeType, targets?: BacteriumType[]): boolean {
  if (!buildCheck(s, siteId, type, targets).ok) return false;
  const site = siteById(siteId), cost = nodeCost(s, type), discounted = s.perks.cheapFirst && !s.discountUsed;
  s.energy -= cost;
  s.discountUsed = true;
  const node: LymphNode = { id: s.nextId++, site: siteId, vessel: site.vessel, type, cd: 0.3, flash: 1, targets: type === 'igg' ? [...targets!] : [], wavesFought: 0, paid: cost, discounted, cost };
  s.nodes.push(node);
  s.rings.push({ x: site.x, y: site.y, r: 40, t: 0, dur: 0.5, kind: 'build' });
  return true;
}

/** Can the node on this site be cancelled? Only one placed in this build phase, before the wave starts. */
export function cancelCheck(s: State, siteId: string): { ok: boolean; reason: string } {
  const n = nodeAt(s, siteId);
  if (s.phase !== 'prep') return { ok: false, reason: 'Nodes can only be cancelled between waves.' };
  if (!n) return { ok: false, reason: 'No lymph node here.' };
  if (n.paid == null) return { ok: false, reason: 'Only a node placed since the last wave can be cancelled.' };
  return { ok: true, reason: '' };
}
/** Cancel a node placed in this build phase: it goes, and everything paid for it comes back. */
export function cancelNode(s: State, siteId: string): number {
  if (!cancelCheck(s, siteId).ok) return 0;
  const n = nodeAt(s, siteId)!, back = n.paid!, site = siteById(siteId);
  s.energy += back;
  if (n.discounted) s.discountUsed = false;
  s.nodes = s.nodes.filter((x) => x !== n);
  s.rings.push({ x: site.x, y: site.y, r: 34, t: 0, dur: 0.4, kind: 'cancel' });
  return back;
}

/** Energy back for selling a node placed before this build phase: half of what was paid to place it and level it. */
export const sellValue = (n: LymphNode) => Math.floor(((n.cost ?? 0) + (n.levelPaid ?? 0)) / 2);
/** Can the node on this site be sold? Between waves, one placed before this build phase (a newer one is cancelled,
 *  for all of it back). */
export function sellCheck(s: State, siteId: string): { ok: boolean; reason: string } {
  const n = nodeAt(s, siteId);
  if (s.phase !== 'prep') return { ok: false, reason: 'Nodes can only be sold between waves.' };
  if (!n) return { ok: false, reason: 'No lymph node here.' };
  if (n.paid != null) return { ok: false, reason: 'A node placed since the last wave is cancelled instead, for all of it back.' };
  return { ok: true, reason: '' };
}
/** Sell a node: it goes, and half of what it cost comes back. Returns the energy back (−1 if it can't be sold). */
export function sellNode(s: State, siteId: string): number {
  if (!sellCheck(s, siteId).ok) return -1;
  const n = nodeAt(s, siteId)!, back = sellValue(n), site = siteById(siteId);
  s.energy += back;
  s.nodes = s.nodes.filter((x) => x !== n);
  s.rings.push({ x: site.x, y: site.y, r: 34, t: 0, dur: 0.4, kind: 'cancel' });
  return back;
}

// ── Moving a node between waves ──
/** The energy to move a node: a fifth of what its kind costs to build; nothing for one placed since the last wave. */
export const moveCost = (_s: State, n: LymphNode) => (n.paid != null ? 0 : Math.max(1, Math.round(CONFIG.nodes[n.type].cost * CONFIG.placement.moveCost)));
export function moveCheck(s: State, from: string, to?: string): { ok: boolean; reason: string } {
  const n = nodeAt(s, from);
  if (s.phase !== 'prep') return { ok: false, reason: 'Nodes can only be moved between waves.' };
  if (!n) return { ok: false, reason: 'No lymph node here.' };
  const price = moveCost(s, n);
  if (s.energy < price) return { ok: false, reason: `Needs ${price} energy (you have ${s.energy}).` };
  if (to === undefined) return { ok: true, reason: '' };
  return to === from ? { ok: false, reason: 'It stands there already.' } : roomCheck(s, to, n);
}
/** Move a node: it is the same node (its form, kills, wear, target and the waves it has fought), somewhere else. */
export function moveNode(s: State, from: string, to: string): boolean {
  if (!moveCheck(s, from, to).ok) return false;
  const n = nodeAt(s, from)!, was = siteById(from), site = siteById(to);
  s.energy -= moveCost(s, n);
  n.site = to; n.vessel = site.vessel;
  s.rings.push({ x: was.x, y: was.y, r: 34, t: 0, dur: 0.4, kind: 'cancel' }, { x: site.x, y: site.y, r: 40, t: 0, dur: 0.5, kind: 'build' });
  return true;
}

/** How many waves an IgE node lasts on this organ (each evolution adds one: `n`, the node). */
export const igeLife = (s: State, n?: { level?: 2 | 3 }) => (CONFIG.nodes.ige.burnsOutAfter ?? 2) + (hc(s).igeLife ?? 0) + (s.perks.igeLife ?? 0) + (n ? CONFIG.evolve.ige.waves[nodeLevel(n) - 1] : 0);
/** Is this a form 3 IgE in the last wave before it burns out? It blazes. */
export const blazing = (s: State, n: LymphNode) => n.type === 'ige' && nodeLevel(n) === 3 && n.wavesFought >= igeLife(s, n) - 1;

/** The IgG targets this player can choose: S. aureus and the ones borrowed for this organ. */
export const selectableTargets = (s: State): BacteriumType[] => [...new Set([...s.perks.targets, ...s.borrowed])];

/** Re-aim a placed IgG node between waves. */
export function retargetCheck(s: State, siteId: string, targets: BacteriumType[]): { ok: boolean; reason: string } {
  const n = nodeAt(s, siteId);
  if (s.phase !== 'prep') return { ok: false, reason: 'Lymph nodes can only be changed between waves.' };
  if (!n || n.type !== 'igg') return { ok: false, reason: 'Only an IgG node can be re-aimed.' };
  const t = targetsCheck(s, targets, siteId);
  if (t) return { ok: false, reason: t };
  const cost = CONFIG.iggRetarget;
  if (s.energy < cost) return { ok: false, reason: `Needs ${cost} energy (you have ${s.energy}).` };
  return { ok: true, reason: '' };
}
export function retargetNode(s: State, siteId: string, targets: BacteriumType[]): boolean {
  if (!retargetCheck(s, siteId, targets).ok) return false;
  const n = nodeAt(s, siteId)!;
  s.energy -= CONFIG.iggRetarget;
  if (n.paid != null) n.paid += CONFIG.iggRetarget;
  n.targets = [...targets];
  return true;
}

// ── Cells, sent up a vessel during a wave and paid for with energy as they go ───────────

/** A unit's settings (its price, how many may wait). */
export const unitConf = (u: Unit) => (u === 'mast' ? CONFIG.mastCell : CONFIG.cells[u]);
export const unitName = (u: Unit) => (u === 'mast' ? 'Mast cell' : CONFIG.cells[u].name);
/** Energy to buy one: the organ's handicap and the shop's cheaper cells change it. */
export const unitPrice = (s: State, u: Unit) => Math.max(1, Math.round(unitConf(u).energy * (hc(s).cellCost ?? 1) * (u === 'white' ? s.perks.whitePrice ?? 1 : 1) * (1 - 0.1 * (s.perks.cheapCells ?? 0))) - (u === 'basophil' ? s.perks.basoOff ?? 0 : 0));
/** No white cells, neutrophils or basophils come to the eye (immune privilege); mast cells live in the tissue. */
export const unitAllowed = (s: State, u: Unit) => u === 'mast' || LEVELS[s.level].cells > 0;

export function buyUnitCheck(s: State, u: Unit): { ok: boolean; reason: string } {
  const C = unitConf(u), name = unitName(u).toLowerCase(), price = unitPrice(s, u);
  if (s.phase !== 'prep' && s.phase !== 'combat') return { ok: false, reason: `Buy ${name}s during an organ.` };
  if (!unitAllowed(s, u)) return { ok: false, reason: `No ${name}s come to the ${LEVELS[s.level].organ.toLowerCase()}.` };
  if (s.stock[u] >= C.max) return { ok: false, reason: `At most ${C.max} ${name}s waiting at once.` };
  if (s.energy < price) return { ok: false, reason: `Needs ${price} energy (you have ${s.energy}).` };
  return { ok: true, reason: '' };
}
/** One more waiting at the organ, paid for with energy, to send up a vessel in a wave. */
export function buyUnit(s: State, u: Unit): boolean {
  if (!buyUnitCheck(s, u).ok) return false;
  s.energy -= unitPrice(s, u);
  s.stock[u]++;
  s.stats.unitsBought++;
  if (u === 'mast') s.stats.mastsBought++;
  return true;
}
/** Why nothing can be sent or used while the game is held still. */
const HELD = 'The game is paused: resume it first.';
/** Can one be sent (up vessel v) now: one waiting, or else one paid for with energy as it goes? */
export function sendUnitCheck(s: State, u: Unit, v?: VesselId): { ok: boolean; reason: string } {
  const name = unitName(u).toLowerCase();
  if (s.phase !== 'combat') return { ok: false, reason: `Send a ${name} during a wave.` };
  if (s.paused) return { ok: false, reason: HELD };
  if (s.stock[u] <= 0) { const pay = buyUnitCheck(s, u); if (!pay.ok) return pay; }
  if (v && !VESSELS[v]) return { ok: false, reason: 'Not a vessel of this organ.' };
  return { ok: true, reason: '' };
}
/** Send one out from the organ along vessel v: a free one waiting goes first, or one is paid for as it goes. */
export function sendUnit(s: State, u: Unit, v: VesselId): boolean {
  if (!sendUnitCheck(s, u, v).ok) return false;
  if (s.stock[u] <= 0 && !buyUnit(s, u)) return false;
  s.stock[u]--;
  if (s.wt) s.wt.sent++;
  if (u === 'mast') { s.masts.push({ id: s.nextId++, vessel: v, s: VESSELS[v].length - 8 }); const m = (s.stats.sent ??= {}); m.mast = (m.mast ?? 0) + 1; return true; }
  launchCell(s, u, v);
  const sent = (s.stats.sent ??= {}); sent[u] = (sent[u] ?? 0) + 1;
  if (u === 'neutrophil' && !s.neutroWave) { s.neutroWave = true; s.stats.pulses++; }
  s.stats.maxOut = Math.max(s.stats.maxOut, aliveCells(s).length);
  return true;
}
/** A cell setting out from the organ along vessel v. */
function launchCell(s: State, u: Exclude<Unit, 'mast'>, v: VesselId, back = false) {
  const hp = u === 'white' ? Math.round(CONFIG.whiteCell.hp * (hc(s).cellHp ?? 1) * cellBoost(s)) : 1;
  const out = s.cells.filter((c) => c.vessel === v).length;
  s.cells.push({ id: s.nextId++, kind: u, vessel: v, s: VESSELS[v].length - 8, hp, maxHp: hp, hit: 0, side: (out % 2 ? 1 : -1) * 9, infected: false, ...(u === 'lymphocyte' ? { left: s.lymphoLevel } : {}), ...(back ? { back } : {}) });
}
/** Spleen: a pathogen got through along route v, and the spleen sends a fresh white cell straight back out along it
 *  (free, up to its few a wave). */
function strikeBack(s: State, v: VesselId) {
  const ct = LEVELS[s.level].counter;
  if (!ct || (s.counterUsed ?? 0) >= ct.perWave || !VESSELS[v]) return;
  s.counterUsed = (s.counterUsed ?? 0) + 1;
  launchCell(s, 'white', v, true);
  s.stats.struckBack = (s.stats.struckBack ?? 0) + 1;
  const at = pointAt(VESSELS[v], VESSELS[v].length - 40);
  s.rings.push({ x: at.x, y: at.y, r: 60, t: 0, dur: 0.8, kind: 'strikeBack' });
  const left = ct.perWave - s.counterUsed;
  s.notices.push(`The spleen strikes back: a white cell goes out along the ${(entryDef(entryOf(v))?.name ?? 'vessel').toLowerCase()}${left ? ` (${left} more this wave)` : ' (its last this wave)'}`);
}
// ── Fever: once an organ, the body runs hot ──
/** The organ health a fever costs here. */
export const feverCost = (s: State) => Math.ceil(LEVELS[s.level].hp * CONFIG.fever.cost);
export function feverCheck(s: State): { ok: boolean; reason: string } {
  if (s.feverUsed) return { ok: false, reason: 'Fever is used: once an organ.' };
  if (s.phase !== 'combat') return { ok: false, reason: 'Raise a fever during a wave.' };
  if (s.paused) return { ok: false, reason: HELD };
  if (s.heartHp <= feverCost(s)) return { ok: false, reason: `Too weak for a fever: it costs ${feverCost(s)} health.` };
  return { ok: true, reason: '' };
}
/** Raise a fever: for a few seconds every pathogen slows and burns; the organ pays for it in health. */
export function feverUp(s: State): boolean {
  if (!feverCheck(s).ok) return false;
  s.heartHp -= feverCost(s); s.feverT = CONFIG.fever.dur; s.feverUsed = true;
  activate(s, CONFIG.synergy.fever); // a fever is the immune system roused
  s.rings.push({ x: HEART.x, y: HEART.y, r: Math.max(LEVELS[s.level].map.rx, LEVELS[s.level].map.ry) + 60, t: 0, dur: 0.9, kind: 'burst' });
  s.floaters.push({ x: HEART.x, y: HEART.y, organ: true, text: `Fever! −${feverCost(s)} ${LEVELS[s.level].organ.toLowerCase()} health`, t: 0, color: '#c8501a', size: 20 });
  return true;
}

export const mastPos = (m: { vessel: VesselId; s: number }) => pointAt(VESSELS[m.vessel], m.s);
/** Mast cells run out along their vessels; each bursts at the first pathogen it reaches (or the vessel's end). */
function moveMasts(s: State, dt: number) {
  const M = CONFIG.mastCell;
  for (const m of s.masts) {
    m.s -= M.speed * pace(m.vessel) * dt;
    const q = mastPos(m), e = entryOf(m.vessel);
    const near = (r: number) => s.pathogens.filter((p) => p.hp > 0 && p.s > 0 && entryOf(p.vessel) === e && !hidden(s, p) && dist(pathogenPos(p), q) <= r);
    if (m.s > 0 && !near(M.trigger).length) continue;
    const k = s.perks.mastBurst ?? 1, D = degranulation(s, q, M.radius * k); // by an IgE-struck pathogen or in a striking IgE's reach: harder, wider, stunning
    for (const p of near(M.radius * k * D.reach)) {
      hurt(s, p, M.damage * k * D.k * (1 - adaptation(s, 'cell')), false, 'cell');
      if (D.stun && p.hp > 0 && !CONFIG.pathogens[p.type].slowImmune) { holdStill(p, 0.05, D.stun); }
    }
    s.rings.push({ x: q.x, y: q.y, r: M.radius * k * D.reach, t: 0, dur: 0.7, kind: 'mast' });
    m.s = -1;
  }
  s.masts = s.masts.filter((m) => m.s >= 0);
}

export function canStartWave(s: State): { ok: boolean; reason: string } {
  if (s.phase !== 'prep') return { ok: false, reason: '' };
  return { ok: true, reason: '' };
}

const ordinal = (n: number) => ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth'][n - 1] ?? `${n}th`;
export { ordinal };

// ── The local antibiotic: one dose a wave into one vessel ──────────────────

/** The antibiotics, bought once in the shop, work on every organ. */
export function abxAvailable(s: State) { return !!s.perks.antibiotic; }
export const isBacterium = (t: PathogenType) => !!CONFIG.pathogens[t].taxon;
/** Energy for one dose on this organ (the eye's drops cost less). */
export const abxCost = (s: State) => Math.round(CONFIG.antibiotic.cost * (LEVELS[s.level].abxCost ?? 1));
/** How well a drug works on a pathogen: fully on its own Gram stain, weakly on the other; nothing on a virus; less on a
 *  bacterial boss. (A biofilm's resistance is taken off as the damage lands.) */
export function drugFactor(drug: Drug, type: PathogenType, otherBoost = 1): number {
  const st = CONFIG.pathogens[type], D = CONFIG.antibiotic.drugs[drug];
  if (!st.taxon) return 0;
  return (st.taxon.gram === D.gram ? 1 : Math.min(1, D.other * otherBoost)) * (st.boss ? CONFIG.antibiotic.bossFactor : 1);
}
/** The Stewardship wave: the marked wave of the organ that sets the challenge. */
export const stewardWave = (s: State) => !s.endless && LEVELS[s.level].id === CONFIG.antibiotic.stewardship.organ && s.wave === CONFIG.antibiotic.stewardship.wave;
export function abxCheck(s: State, r?: VesselId): { ok: boolean; reason: string } {
  const A = CONFIG.antibiotic, cost = abxCost(s);
  if (!s.perks.antibiotic) return { ok: false, reason: 'Research the antibiotics in the laboratory (in the menu).' };
  if (s.phase !== 'combat') return { ok: false, reason: 'An antibiotic is used during a wave.' };
  if (s.paused) return { ok: false, reason: HELD };
  const doses = A.perWave + (s.perks.abxExtra ?? 0);
  if (s.abxUsed >= doses) return { ok: false, reason: doses > 1 ? `${doses} doses a wave: they are used.` : 'One dose a wave: it is used.' };
  if (s.energy < cost) return { ok: false, reason: `Needs ${cost} energy (you have ${s.energy}).` };
  if (r && !VESSELS[r]) return { ok: false, reason: 'Not a vessel of this organ.' };
  return { ok: true, reason: '' };
}
/** How resistant to antibiotics a pathogen's species has become over the career (0 to `maxResistance`). */
export const resistanceOf = (s: State, type: PathogenType) => { const sp = CONFIG.pathogens[type].taxon?.species; return sp ? s.perks.resistance?.[sp] ?? 0 : 0; };
/** A dose's harm to one bacterium: its drug's match, less the resistance its species has built; the species is noted
 *  as dosed in this organ (resistance grows from it when the organ ends). */
function dose(s: State, p: Pathogen, amount: number, drug: Drug) {
  const sp = CONFIG.pathogens[p.type].taxon?.species;
  if (sp && !(s.stats.dosed ??= []).includes(sp)) s.stats.dosed.push(sp);
  hurt(s, p, amount * drugFactor(drug, p.type, s.perks.abxOther) * (1 - resistanceOf(s, p.type)), false, 'antibiotic');
}
/** Bacteria the antibiotic works on in route r now. */
const treated = (s: State, r: VesselId) => s.pathogens.filter((p) => p.hp > 0 && p.s > 0 && isBacterium(p.type) && !hidden(s, p) && covers(r, p));
/** Commit a dose of `drug` into route r: energy is spent only now. */
export function deployAntibiotic(s: State, r: VesselId, profile: 'standard' | 'burst' = 'standard', drug: Drug = 'vanco'): boolean {
  if (!abxCheck(s, r).ok) return false;
  const P = CONFIG.antibiotic[profile];
  s.energy -= abxCost(s); s.abxUsed++;
  s.abx = { route: r, t: P.duration, dur: P.duration, dps: P.dps, profile, drug };
  s.stats.doses++;
  if (!s.stats.doseWaves.includes(s.wave)) s.stats.doseWaves.push(s.wave);
  if (stewardWave(s)) s.stats.stewardDoses++;
  if (P.now) for (const p of treated(s, r)) dose(s, p, P.now, drug);
  return true;
}

/** The vessels whose bacteria come in capsules in wave `n` (as the organ's own waves name them): of those they come
 *  up now, the ones most of the organ's bacteria use. */
const capsulesFrom = (level: number, stage = 0) => (level === 0 && !stage ? CONFIG.capsules.heart : CONFIG.capsules.from);
function capsuleVessels(level: number, n: number, stage: number, groups: readonly WaveGroup[]): Set<VesselId> {
  const K = CONFIG.capsules, from = capsulesFrom(level, stage), use = new Map<VesselId, number>();
  for (const w of LEVELS[level].waves) for (const g of w.groups) if (wraps(g.type)) use.set(g.vessel, (use.get(g.vessel) ?? 0) + g.count);
  const now = [...new Set(groups.filter((g) => wraps(g.type)).map((g) => g.vessel))].sort((a, b) => (use.get(b) ?? 0) - (use.get(a) ?? 0) || (a < b ? -1 : 1));
  return new Set(now.slice(0, 1 + Math.floor(Math.max(0, n - from) / K.every)));
}
/** The share of the bacteria on those vessels that come in a capsule in wave `n`: none before the wave they start with. */
export function capsuleShare(level: number, n: number, stage = 0): number {
  const K = CONFIG.capsules, from = capsulesFrom(level, stage);
  return n < from ? 0 : Math.min(K.max, K.share + K.more * (n - from));
}
const wraps = (type: PathogenType) => !CONFIG.pathogens[type].boss && !!CONFIG.pathogens[type].taxon;

/** On the skin a group comes in through a wound of its own: all but bosses and jumping viruses, which come in from
 *  the edge (a jumper would leap on arrival). */
const opensWound = (type: PathogenType): boolean => !CONFIG.pathogens[type].boss && !CONFIG.pathogens[type].jumps;
export function waveSpawns(n: number, level = LEVEL_INDEX, stage = 0, mode: Perks['mode'] = 'normal', vary = 0): Spawn[] {
  const out: Spawn[] = [], L = LEVELS[level], defAt = (m: number) => (stage ? endlessWave(level, m, stage) : L.waves[m - 1]), def = defAt(n), dc = CONFIG.difficulty[mode].count * (L.countMul ?? 1);
  const mix = mixOf(level, vary);
  // skin: each group comes in through its own wound, a (seeded) way along its vessel, somewhere new every wave. And a
  // long way from the last (the owner, 2026-12-29: "move the skin's wounds over a longer distance between waves"): a
  // vessel's wounds change ends each time they open, on the outer part of the stretch one time and on the inner part
  // the next, each vessel in its own turn, so a wave has wounds of both kinds and pathogens come in as deep on
  // average as they did. A vessel's turn is counted back from the last wave that wounds it: by the wave's number
  // alone, a vessel left alone for a wave came back where it was two waves before
  const wound = (gi: number, entry: VesselId) => {
    const w = L.wounds; if (!w) return undefined;
    const x = Math.sin(n * 12.9898 + gi * 78.233 + (vary % 997) * 3.17) * 43758.5453, u = x - Math.floor(x);
    if (w.band === undefined) return w.from + (w.to - w.from) * u;
    let last = n, after = 0;
    for (let m = n + 1; m <= L.waves.length; m++) if (defAt(m).groups.some((g) => opensWound(g.type) && (mix[g.vessel] ?? g.vessel) === entry)) { last = m; after++; }
    const inner = ((L.map.vessels.findIndex((v) => v.id === entry) + last + after + Math.floor(vary)) & 1) === 1;
    return inner ? w.to - w.band * u : w.from + w.band * u;
  };
  const capped = capsuleVessels(level, n, stage, def.groups);
  def.groups.forEach((g, gi) => {
    // bosses and jumping viruses come in from the edge, not through wounds (a jumper would leap on arrival)
    const WL = CONFIG.waveLength;
    const boss = CONFIG.pathogens[g.type].boss, pos = opensWound(g.type) ? wound(gi, mix[g.vessel] ?? g.vessel) : undefined, count = boss ? g.count : Math.min(CONFIG.earlyGroupCap[n - 1] ?? Infinity, Math.max(1, Math.round(g.count * dc * WL.count)));
    // longer waves: everything but a boss comes as a longer, more spread-out stream
    const start = boss ? g.start : g.start * WL.start, gap = boss ? g.interval : g.interval * WL.interval;
    const cap = wraps(g.type) && capped.has(g.vessel) ? capsuleShare(level, n, stage) : 0;
    for (let i = 0; i < count; i++) out.push({ type: g.type, vessel: routesOf(mix[g.vessel] ?? g.vessel)[0], at: start + i * gap, pos, ...(cap && Math.floor((i + 1) * cap + 0.5) > Math.floor(i * cap + 0.5) ? { capsule: true } : {}) }); // (evenly through the group)
  });
  // a boss wave sends its boss up every vessel, one after another
  if (bossWave(level, n)) {
    for (const g of def.groups.filter((x) => CONFIG.pathogens[x.type].boss)) {
      const first = mix[g.vessel] ?? g.vessel;
      L.map.vessels.filter((v) => v.id !== first).forEach((v, k) => out.push({ type: g.type, vessel: routesOf(v.id)[0], at: g.start + (k + 1) * CONFIG.bossEveryVessel.gap }));
    }
  }
  return out.sort((a, b) => a.at - b.at);
}

/** Free white cells given at the start of every wave: none since 2026-12-23 (CONFIG.freeCells), but in a duel, where
 *  the scripted defender still has the one a wave its attacker plans against (none on the eye). */
export const cellCount = (s: State): number => (s.attack ? LEVELS[s.level].cells : Math.min(LEVELS[s.level].cells, CONFIG.freeCells)); // (a duel's defender keeps its one a wave: the attacker plans against it)
/** White cells' strength (damage and health) ×: the organ's own boost each wave cleared (the marrow's), and the
 *  research's training. */
export const cellBoost = (s: State): number => (1 + (LEVELS[s.level].cellBoost?.perWave ?? 0) * (s.wave - 1)) * (s.perks.whiteBoost ?? 1);

/** The share of waves whose pathogens are kept hidden before they start (only the vessels they come up are marked),
 *  by difficulty: the harder, the more. */
export const HIDDEN_SHARE: Record<NonNullable<Perks['mode']>, number> = { easy: 0.2, normal: 0.35, hard: 0.55, brutal: 0.75 };
/** Does the build phase keep this wave's pathogens hidden? Spread evenly through the organ (never two waves in a row
 *  more than the share calls for) from an offset this game sets, so a reload shows the same. The heart (where the game
 *  is learnt) and every organ's first wave are always shown. */
export function waveHidden(s: State, n = s.wave): boolean {
  if (s.attack) return !!(s.duel?.side === 'defend' && s.duel.ai); // a set outbreak is shown; the AI's is drawn up at the wave's start
  if (n <= 1 || LEVELS[s.level].id === 'heart') return false;
  const share = HIDDEN_SHARE[s.perks.mode ?? 'normal'];
  let h = 2166136261 ^ (s.vary + 7919 * s.level + 104729 * s.stage);
  h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0; h = Math.imul(h ^ (h >>> 13), 3266489917) >>> 0;
  const o = ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  return Math.floor(n * share + o) > Math.floor((n - 1) * share + o);
}

/** Before a wave: the vessels (by entry) the next wave comes up that no lymph node can reach, where it comes in (a
 *  wound part way along counts: a node behind it, nearer the edge, sees nothing). */
export function unguarded(s: State, spawns: Spawn[] = s.plan ?? waveSpawns(s.wave, s.level, s.stage, s.perks.mode, s.vary)): VesselId[] {
  const out: VesselId[] = [];
  for (const sp of spawns) {
    if (!VESSELS[sp.vessel]) continue;
    const e = entryOf(sp.vessel), from = (sp.pos ?? 0) * VESSELS[sp.vessel].length;
    if (out.includes(e)) continue;
    if (!s.nodes.some((n) => entryOf(n.vessel) === e ? siteById(n.site).at + nodeRange(s, n) >= from : (Place.reached(siteById(n.site), nodeRange(s, n))[e] ?? 0) >= 60)) out.push(e); // (or one on another vessel that reaches a good stretch of this one)
  }
  return out;
}

/** Liver: the bacteria breaking out of the gut this wave, onto the vessels it passes under, each at a random one
 *  of those crossings on a vessel the wave comes up, and a random time (seeded by the organ, wave and game, so a
 *  retry brings the same). They are not shown before the wave: they come where the gut gives way. */
export function gutSpawns(s: State, rest: Spawn[]): Spawn[] {
  const g = LEVELS[s.level].gut;
  if (!g || !GUT?.spots.length || s.wave > totalWaves(s)) return [];
  const R = seeded(s.level, s.wave, s.stage, s.vary ?? 0, 41);
  const n = Math.max(1, Math.round(g.perWave[Math.min(g.perWave.length, s.wave) - 1] * CONFIG.difficulty[s.perks.mode ?? 'normal'].count));
  const until = Math.max(g.from + 4, ...rest.map((x) => x.at));
  // a vessel first, each as likely (however often the gut crosses it), then one of its crossings: one of the vessels
  // this wave comes up (so the defence built for the wave counts), or any the gut crosses if it comes up none of them
  const crossed = [...new Set(GUT.spots.map((x) => entryOf(x.vessel)))], attacked = new Set(rest.map((x) => entryOf(x.vessel)));
  const entries = crossed.some((e) => attacked.has(e)) ? crossed.filter((e) => attacked.has(e)) : crossed;
  return Array.from({ length: n }, () => {
    const e = entries[Math.floor(R() * entries.length)], mine = GUT!.spots.filter((x) => entryOf(x.vessel) === e);
    const spot = mine[Math.floor(R() * mine.length)];
    return { type: g.type, vessel: spot.vessel, at: g.from + R() * (until - g.from), gut: spot.s };
  });
}

Place.schedule.due = (s) => (s.wave > totalWaves(s) || s.phase !== 'prep' ? [] : s.plan ?? (s.attack ? [] : waveSpawns(s.wave, s.level, s.stage, s.perks.mode, s.vary)));

// ── The passing troubles of a wave (src/placement.ts) ──
/** Where vessels inflame (the later organs): one stretch of a vessel the wave comes up, a while into it, the same for a
 *  retry. Told `warn` seconds before. */
function inflammation(s: State): Place.Trouble[] {
  const I = CONFIG.placement.inflamed;
  if (!CONFIG.placement.organs[LEVELS[s.level].id]?.inflames || s.attack || s.wave < I.fromWave || !s.spawns.length) return [];
  const R = seeded(s.level, s.wave, s.stage, s.vary ?? 0, 67), on = [...new Set(s.spawns.map((x) => entryOf(x.vessel)))].sort(), rs = routesOf(on[Math.floor(R() * on.length)]);
  const v = rs[Math.floor(R() * rs.length)], at = alongOwn(v, 0.2 + R() * 0.4), q = pointAt(VESSELS[v], at), from = I.warn + 6 + R() * 16;
  return [{ kind: 'inflamed', x: q.x, y: q.y, r: I.reach, vessel: v, at, from, to: from + I.lasts }];
}
const vesselIn = (v: VesselId) => (entryDef(entryOf(v))?.name ?? 'vessel').toLowerCase();
/** The troubles' clock: told as they come and go, a storm over the thickest crowd, a biofilm washed off by a cell. */
function tickTroubles(s: State, dt: number) {
  const P = CONFIG.placement, T = (s.troubles ??= []), was = s.waveTime - dt, crosses = (t: number) => was < t && s.waveTime >= t;
  for (const t of T) if (t.kind === 'inflamed') {
    if (crosses(t.from - P.inflamed.warn)) s.notices.push(`A flare-up on the ${vesselIn(t.vessel!)}: in ${P.inflamed.warn} s the nodes near the red stretch lose ${Math.round((1 - P.inflamed.share) * 100)}% of their strength, for ${P.inflamed.lasts} s.`);
    if (crosses(t.to)) s.notices.push('The flare-up settles: the nodes near it are themselves again.');
  }
  // a cell that meets the slime breaks it up; so does the end of the colony that laid it
  for (const t of T) if (t.kind === 'biofilm' && s.waveTime < t.to && (!s.pathogens.some((p) => p.id === t.by && p.hp > 0) || aliveCells(s).some((c) => dist(cellPos(c), t) <= 40))) { t.to = s.waveTime; s.rings.push({ x: t.x, y: t.y, r: 60, t: 0, dur: 0.6, kind: 'cancel' }); }
  // a cytokine storm falls on the thickest crowd of nodes (none crowded: on none)
  if (activationOf(s).storm <= immuneOf(s).act && s.waveTime >= (s.stormAt ?? 0)) {
    let top: LymphNode | null = null; for (const n of s.nodes) if (!broken(n) && Place.crowdOf(s, n) >= P.storm.crowd && (!top || Place.crowdOf(s, n) > Place.crowdOf(s, top))) top = n;
    if (top) {
      const q = siteById(top.site), from = s.waveTime + P.storm.warn; s.stormAt = from + P.storm.lasts + P.storm.every;
      T.push({ kind: 'storm', x: q.x, y: q.y, r: Place.crowdRadius(), from, to: from + P.storm.lasts });
      s.notices.push(`The cytokine storm gathers over your most crowded nodes: in ${P.storm.warn} s they lose ${Math.round((1 - P.storm.share) * 100)}% of their strength for ${P.storm.lasts} s.`);
    }
  }
  if (T.some((t) => s.waveTime >= t.to + 1)) s.troubles = T.filter((t) => s.waveTime < t.to + 1);
}
/** A biofilm colony lays slime on the vessel it is passing, one stretch at a time. */
function laySlime(s: State, p: Pathogen, dt: number) {
  const B = CONFIG.placement.biofilm; if (p.type !== 'biofilm' || p.hp <= 0 || p.s <= 0) return;
  p.slimeT = (p.slimeT ?? 3) - dt; if (p.slimeT > 0) return;
  p.slimeT = B.every; const q = pathogenPos(p), from = s.waveTime + B.warn;
  (s.troubles ??= []).push({ kind: 'biofilm', x: q.x, y: q.y, r: B.reach, vessel: p.vessel, at: p.s, from, to: from + B.lasts, by: p.id });
  s.floaters.push({ x: q.x, y: q.y - 74, text: 'Laying biofilm…', t: 0, color: '#4a6a3a', size: 18 });
}
/** A hijacker passing a crowd of nodes marks one, and stuns it unless it is killed, slowed by an IgA or kept off by an
 *  interferon first. One go each, and never two nodes close together in time. */
function hijackNodes(s: State, p: Pathogen, dt: number) {
  const H = CONFIG.placement.hijack; if (p.type !== 'hijacker' || p.hp <= 0 || p.s <= 0 || p.marked1 || s.attack) return;
  const n = p.mark && s.nodes.find((x) => x.id === p.mark!.node), q = pathogenPos(p);
  if (p.mark) {
    if (!n || n.off || p.slowT > 0 || nodeShielded(s, n)) { delete p.mark; p.marked1 = true; return; }
    if ((p.mark.t -= dt) > 0) return;
    delete p.mark; p.marked1 = true; n.stunT = Math.max(n.stunT ?? 0, H.stun); n.calmTill = s.waveTime + H.stun + H.rest;
    const at = siteById(n.site); s.rings.push({ x: at.x, y: at.y, r: 40, t: 0, dur: 0.7, kind: 'knock' }); s.floaters.push({ x: at.x, y: at.y - 34, text: 'Disrupted', t: 0, color: '#5a2878', size: 17 });
    return;
  }
  if (p.slowT > 0 || s.waveTime < (s.hijackAt ?? 0)) return;
  let best: LymphNode | null = null, bd = H.reach;
  for (const x of s.nodes) { if (x.off || s.waveTime < (x.calmTill ?? 0) || Place.crowdOf(s, x) < H.crowd) continue; const d = dist(siteById(x.site), q); if (d <= bd && !nodeShielded(s, x)) { bd = d; best = x; } }
  if (best) { p.mark = { node: best.id, t: H.warn }; s.hijackAt = s.waveTime + H.every; }
}

export function startWave(s: State): boolean {
  if (!canStartWave(s).ok) return false;
  s.phase = 'combat';
  s.paused = false; // a wave always starts running
  { const im = immuneOf(s), A = activationOf(s); im.act = A.start; im.combo = 0; im.comboT = 0; im.stormT = A.stormEvery; }
  s.waveTime = 0;
  s.neutroWave = false;
  // a duel's outbreak (an AI attacker draws its up now, having seen the defence), else the organ's own wave
  if (s.duel?.side === 'defend' && s.duel.ai && duelHooks.plan) s.plan = duelHooks.plan(s);
  if (s.plan) s.spawns = s.plan.map((x) => ({ ...x })).sort((a, b) => a.at - b.at);
  else {
    s.spawns = waveSpawns(s.wave, s.level, s.stage, s.perks.mode, s.vary);
    s.spawns = [...s.spawns, ...gutSpawns(s, s.spawns)].sort((a, b) => a.at - b.at);
  }
  // an outbreak's strain: the organ's own bacteria all come as it (never a boss, a virus or a duel's plan)
  if (s.strain && !s.plan) for (const x of s.spawns) { const P = CONFIG.pathogens[x.type]; if (P.taxon && !P.boss) x.type = s.strain; }
  // too many nodes on a vessel bring more up it: settled now, for the whole wave (src/placement.ts)
  { const o = Place.overloaded(s.spawns, Place.countsOf(s), s.overCarry); s.spawns = o.spawns; s.overCarry = o.carry; }
  s.troubles = inflammation(s); s.stormAt = 0; s.hijackAt = 0;
  s.wounds = woundsFor(s);
  s.warnings = [];
  s.abx = null; s.abxUsed = 0; s.masts = []; s.feverT = 0;
  s.wt = freshTally(s.heartHp); s.lastSummary = null;
  s.offer = null; // a research offer not taken is gone
  s.event = s.attack ? null : scheduleEvent(s);
  // what this wave brings, by vessel and kind: shown once it is over
  const came: { entry: VesselId; type: PathogenType; n: number }[] = [];
  for (const sp of s.spawns) {
    const e = entryOf(sp.vessel), row = came.find((x) => x.entry === e && x.type === sp.type);
    if (row) row.n++; else came.push({ entry: e, type: sp.type, n: 1 });
  }
  s.waveLog = { came, cost: {} };
  s.respawns = [];
  s.counterUsed = 0;
  s.spent = [];
  // worn-down and switched-off nodes recover; what was placed before the wave can no longer be cancelled
  for (const n of s.nodes) { n.cd = 0.3; n.power = 1; n.knocked = false; delete n.heldBy; n.stunT = 0; n.off = broken(n); delete n.paid; delete n.discounted; delete n.fired; delete n.zero; delete n.calmTill; }
  // the organ's free white cell for this wave waits to be sent
  s.cells = [];
  if (unitAllowed(s, 'white') && !s.perks.noFreeWhite) s.stock.white = Math.min(CONFIG.cells.white.max, s.stock.white + cellCount(s));
  s.message = '';
  return true;
}

// ── Simulation ──────────────────────────────────────────────────────────────

/** How many more antibody strikes a walled boss's wall can take (0: broken, or no wall). */
export function wallLeft(p: Pathogen): number {
  const w = CONFIG.pathogens[p.type].walled;
  return w ? Math.max(0, w.hits - (p.wallHits ?? 0)) : 0;
}

function wallBroken(s: State, p: Pathogen) {
  if (!CONFIG.pathogens[p.type].boss) return; // a small shield (S. aureus) just goes
  const q = pathogenPos(p);
  s.rings.push({ x: q.x, y: q.y, r: 80, t: 0, dur: 0.9, kind: 'pop' });
  s.floaters.push({ x: q.x, y: q.y - 70, text: 'The wall is broken!', t: 0, color: '#6e2622' });
}

/** Damage a pathogen. `struck`: an antibody hit (it chips a walled boss's wall); white cells' steady fighting is not.
 *  `by`: what is dealing it; the blow that finishes a pathogen is credited to it (`nodeType` for a node's). */
export function hurt(s: State, p: Pathogen, dmg: number, struck = false, by: KillMethod = 'organ', nodeType?: NodeType) {
  lastKill = null; keptLast = 1;
  if (p.hp <= 0) return;
  // a mimic's copy pops at the first touch, and is nothing
  if (p.decoy) { if (dmg > 0) { p.hp = 0; const q = pathogenPos(p); s.rings.push({ x: q.x, y: q.y, r: 50, t: 0, dur: 0.5, kind: 'bleb' }); s.floaters.push({ x: q.x, y: q.y - 50, text: 'a copy', t: 0, color: '#5a4a3a', size: 16 }); } return; }
  // a meningococcus's decoy bleb soaks up a whole antibody strike, and pops
  if (struck && p.bleb && CONFIG.pathogens[p.type].blebs) {
    p.bleb = false; p.blebT = CONFIG.pathogens[p.type].blebs!.every; keptLast = 0;
    const q = pathogenPos(p); s.rings.push({ x: q.x, y: q.y, r: CONFIG.pathogens[p.type].boss ? 56 : 24, t: 0, dur: 0.45, kind: 'bleb' });
    return;
  }
  // a basophil clinging to it: everything hurts it more
  if (p.marked) { dmg *= CONFIG.cells.basophil.factor; if (dmg > 0) p.markPulse = FX.markPulse; }
  const came = dmg; // (what the blow brings, before the target's own defences: read back below, for the drawing alone)
  // some shrug off part of what one kind of attacker does
  const res = CONFIG.pathogens[p.type].resists;
  if (res) dmg *= (by === 'node' && nodeType ? res[nodeType] : by === 'cell' ? res.cell : by === 'antibiotic' ? res.abx : undefined) ?? 1;
  dmg = traitDamage(s, p, dmg, by, nodeType);
  if (p.swarm) dmg *= 1 - p.swarm.guard;
  // a capsule soaks up most of what nodes and cells do, until a combination opens it
  if (p.capsule && (by === 'node' || by === 'cell' || by === 'pulse')) dmg *= soakOf(s);
  // a duel's superinfection: a virus close by opens the way, and a bacterium shrugs off part of each hit
  if ((p.guardT ?? 0) > 0) dmg *= 1 - (p.guardK ?? 0);
  const wall = CONFIG.pathogens[p.type].walled;
  // a boss's wall soaks up everything; a small clot shield (S. aureus) only antibody hits
  if (wall && (p.wallHits ?? 0) < wall.hits && (struck || CONFIG.pathogens[p.type].boss)) {
    dmg *= wall.factor;
    if (struck) { p.wallHits = (p.wallHits ?? 0) + 1; if (p.wallHits >= wall.hits) wallBroken(s, p); }
  }
  // H. pylori in the stomach's acid: strengthened by it, it shrugs off part of every hit
  const acid = LEVELS[s.level].acid;
  if (acid && CONFIG.pathogens[p.type].acidProof && inAcid(s, p)) dmg *= 1 - acid.proofGuard;
  if (came > 0) keptLast = Math.min(1, dmg / came);
  // a clot on its vessel (an event, one of the optional rules) holds it for the nodes: it takes more
  if (s.event?.vessel && entryOf(p.vessel) === s.event.vessel && eventOn(s, 'clot')) dmg *= EVENT_POWER.clot;
  // a heightened immune response (or a storm) hits harder
  if (by === 'node' || by === 'cell' || by === 'pulse') dmg *= activationBoost(s);
  // complement's marks: everything hurts it more, and what they add counts as the complement node's damage
  const amp = cmpAmp(p);
  if (amp > 1 && dmg > 0) {
    const before = dmg; dmg *= amp;
    const from = s.nodes.find((n) => n.id === p.cmpNode);
    if (from) from.dealt = (from.dealt ?? 0) + Math.min(dmg, Math.max(0, p.hp)) * (1 - before / dmg);
  }
  p.hp -= dmg;
  p.hit = 0.15;
  const fz = CONFIG.pathogens[p.type].frenzy;
  if (fz && struck) p.frenzy = Math.min(fz.max, (p.frenzy ?? 1) + fz.per);
  const sp = CONFIG.pathogens[p.type].sprint;
  if (sp && struck && !p.sprinted && p.hp > 0) { p.sprinted = true; p.sprintT = sp.for; }
  const dm = CONFIG.pathogens[p.type].dormant;
  if (dm && p.hp > 0 && p.hp <= p.maxHp / 2 && !(p.dormantT ?? 0) && (p.dormantUsed ?? 0) < dm.times) {
    p.dormantT = dm.for; p.dormantUsed = (p.dormantUsed ?? 0) + 1;
    const q = pathogenPos(p);
    s.floaters.push({ x: q.x, y: q.y - 82, text: 'Dormant!', t: 0, color: '#5a2878' });
  }
  const ph = CONFIG.pathogens[p.type].phase2;
  if (ph && !p.phased && p.hp > 0 && p.hp <= p.maxHp * CONFIG.bossPhase.at) enterPhase(s, p);
  if (p.hp <= 0) {
    const st = CONFIG.pathogens[p.type];
    s.killed++;
    s.kills.push({ type: p.type, method: by });
    if (s.wt) {
      const w = s.wt; w.kills++; w.byMethod[by] = (w.byMethod[by] ?? 0) + 1; if (st.boss) w.bosses++;
      w.recent = w.recent.filter((x) => s.waveTime - x < 1); w.recent.push(s.waveTime); w.chain = Math.max(w.chain, w.recent.length);
      if (p.s >= alongOwn(p.vessel, 0.95)) w.rescue = true;
    }
    s.stats.kills[by] = (s.stats.kills[by] ?? 0) + 1;
    if (s.phase === 'combat') noteKill(s, p, by);
    if (st.boss) onBossDeath(s, p);
    if (nodeType === 'igg') s.stats.iggKills++;
    if (by === 'antibiotic' && stewardWave(s)) s.stats.stewardKills++;
    // (in hundredths, so that nothing is lost or made by rounding: the energy itself stays whole)
    const cents = (s.energyCents ?? 0) + (p.extra ? 0 : Math.round(killPay(s, p.type) * 100)), pay = Math.floor(cents / 100);
    s.energyCents = cents - pay * 100;
    s.energy += pay;
    const q = pathogenPos(p);
    // a pneumococcus's partner (the nearest of its kind) surges on
    if (st.partners) {
      let mate: Pathogen | null = null, md = st.partners.reach;
      for (const o of s.pathogens) { if (o === p || o.type !== p.type || o.hp <= 0 || o.s <= 0) continue; const d = dist(pathogenPos(o), q); if (d <= md) { md = d; mate = o; } }
      if (mate) { mate.surgeT = st.partners.for; const m = pathogenPos(mate); s.rings.push({ x: m.x, y: m.y, r: 26, t: 0, dur: 0.5, kind: 'surge' }); }
    }
    lastKill = { x: q.x, y: q.y, r: st.boss ? 70 : 18, t: 0, dur: st.boss ? 0.9 : 0.55, kind: 'pop', ptype: p.type, how: { by, ...(nodeType ? { node: nodeType } : {}), bound: p.slowT > 0, share: p.maxHp > 0 ? Math.min(1, Math.max(0, p.hp + dmg) / p.maxHp) : 1 }, ...(pay > 0 ? { pay } : {}) };
    s.rings.push(lastKill);
    if (st.boss) {
      s.floaters.push({ x: q.x, y: q.y - 50, text: `${st.name} destroyed!`, t: 0, color: '#1e6a8a' }); s.fx.bossKills++;
      s.rings.push({ x: q.x, y: q.y, r: 60, t: 0, dur: 1.5, kind: 'bossDown', ptype: p.type });
    }
    // the colony bursts: its bacteria spill out around where it died
    if (st.splitInto) spill(s, p, st.splitInto.type, st.splitInto.count, st.splitInto.hpFactor ?? 1);
  }
}

/** Pathogens breaking off `p`, just behind it on its vessel. */
export function spill(s: State, p: Pathogen, type: PathogenType, count: number, hpFactor: number) {
  for (let i = 0; i < count; i++) {
    const b = newPathogen(s, type, p.vessel, Math.max(0, p.s - 10 + i * 8));
    if (p.extra) b.extra = true;
    if (p.committed) b.committed = true; // spilled just behind a parent past the fork: same branch
    b.side = (i % 2 ? 1 : -1) * (4 + i * 2);
    b.hp = b.maxHp = Math.round(b.maxHp * hpFactor);
  }
}

/** The wave's event, if any: announced `EVENT_WARNING` seconds before, then begun (experiments.ts). */
function tickEvent(s: State) {
  const ev = s.event;
  if (!ev) return;
  const E = EVENTS[ev.kind], where = ev.vessel ? ` up the ${(entryDef(ev.vessel)?.name ?? 'vessel').toLowerCase()}` : '';
  if (!ev.told && s.waveTime >= ev.at - EVENT_WARNING) { ev.told = true; s.notices.push(`In ${EVENT_WARNING} s, ${E.name.toLowerCase()}${where}: ${E.text}.`); }
  if (!ev.begun && s.waveTime >= ev.at) {
    ev.begun = true;
    s.notices.push(`${E.name}${where}!`);
    if (ev.kind === 'reinforce') s.stock.white = Math.min(CONFIG.cells.white.max, s.stock.white + 2);
  }
}
/** An event's hold on a pathogen's speed: a blood surge on its vessel hurries it. */
function eventPace(s: State, p: Pathogen): number {
  if (!s.event?.vessel || entryOf(p.vessel) !== s.event.vessel) return 1;
  return eventOn(s, 'surge') ? EVENT_POWER.surge : 1;
}

/** A later boss turns to its second phase: told on the map and in the notices, with what changes. */
function enterPhase(s: State, p: Pathogen) {
  const st = CONFIG.pathogens[p.type], ph = st.phase2!, q = pathogenPos(p);
  p.phased = true;
  if (ph.spill) spill(s, p, ph.spill.type, ph.spill.count, ph.spill.hpFactor);
  s.rings.push({ x: q.x, y: q.y, r: 64, t: 0, dur: 1.1, kind: 'phase', ptype: p.type });
  s.floaters.push({ x: q.x, y: q.y - 82, text: 'Second phase!', t: 0, color: '#9a2a1e', size: 26 });
  // told once: the boss wave sends one up every vessel, and the rest turn the same way
  if (!s.pathogens.some((o) => o !== p && o.type === p.type && o.phased)) s.notices.push(`The ${bossName(p.type)} turns at half health: ${ph.text}.`);
}

/** How a node with a priority rates a pathogen in its reach (the highest is fired at). */
function priorityScore(n: LymphNode): (p: Pathogen) => number {
  switch (n.priority) {
    case 'last': return (p) => -p.s;
    case 'strong': return (p) => p.hp + p.s * 1e-6;
    case 'weak': return (p) => -p.hp + p.s * 1e-6;
    case 'fast': return (p) => CONFIG.pathogens[p.type].speed * hindered(p) + p.s * 1e-6;
    case 'aimed': return (p) => (n.targets.includes(p.type as BacteriumType) ? 1e6 : 0) + p.s;
    case 'threat': return (p) => (hurtsNodes(p.type) ? 2e6 : drainsNodes(p.type) ? 1e6 : 0) + p.s;
    default: return (p) => p.s;
  }
}
/** The pathogen in a node's reach that its priority picks (the one furthest in, unless set otherwise), but for any that `but` rules out. */
function pick(s: State, n: LymphNode, but?: (p: Pathogen) => boolean): Pathogen | null {
  const site = siteById(n.site), reach = nodeRange(s, n), score = priorityScore(n);
  let best: Pathogen | null = null, top = -Infinity;
  for (const p of s.pathogens) {
    if (!(p.hp > 0 && p.s > 0) || p.disguised) continue;
    const q = whereIs(p), dx = q.x - site.x, dy = q.y - site.y;
    if (dx * dx + dy * dy > reach * reach || hidden(s, p) || but?.(p)) continue;
    const v = score(p); if (v > top) { top = v; best = p; }
  }
  return best;
}
/** What a shot takes off a pathogen as it lands, before its armour and its marks. */
const shotDamage = (s: State, sh: Shot, type: PathogenType) => antibodyDamage(sh.type, sh.targets, type) * s.perks.dmg[sh.type] * aimed(s, sh.type, sh.targets, type) * sh.power;
/** Will the shots in flight finish this pathogen? (Its armour counted; marks and moods left out, so never over-rated.) */
export function doomed(s: State, p: Pathogen): boolean {
  if (p.bleb) return false;
  const st = CONFIG.pathogens[p.type]; let left = p.hp, walls = st.walled ? st.walled.hits - (p.wallHits ?? 0) : 0;
  for (const sh of s.shots) {
    if (sh.targetId !== p.id) continue;
    left -= shotDamage(s, sh, p.type) * (st.resists?.[sh.type] ?? 1) * (p.swarm ? 1 - p.swarm.guard : 1) * (walls-- > 0 ? st.walled!.factor : 1);
    if (left <= 0) return true;
  }
  return false;
}
/** Is one of the IgDs that take in this node at this form or above? */
const ledBy = (s: State, n: LymphNode, form: 2 | 3) => boostersOf(s, n).some((d) => nodeLevel(d) >= form);
/** Fire a node at the pathogen its priority picks: false if there is nothing to fire at. An IgM's every third shot goes
 *  for several at once from its second form; with a form 2 IgD near, none goes to a pathogen already as good as dead. */
function fire(s: State, n: LymphNode): boolean {
  let best = pick(s, n);
  if (best && doomed(s, best) && ledBy(s, n, 2)) best = pick(s, n, (p) => doomed(s, p));
  if (!best) return false;
  const site = siteById(n.site), lv = nodeLevel(n), at = [best], V = CONFIG.evolve.igm;
  if (n.type === 'igm' && (n.fired = (n.fired ?? 0) + 1) % V.every === 0) while (at.length < V.strikes[lv - 1]) { const more = pick(s, n, (p) => at.includes(p)); if (!more) break; at.push(more); }
  n.flash = 0.4;
  for (const d of boostersOf(s, n)) { const a = siteById(d.site); strike(s, 'spark', d.id, 0, a.x, a.y, site.x, site.y, { lv: nodeLevel(d) }); }
  const tp = pathogenPos(best), power = hitPower(s, n);
  n.aim = Math.atan2(tp.y - site.y, tp.x - site.x);
  for (const [i, p] of at.entries()) s.shots.push({ ...(at.length > 1 ? { fan: i - (at.length - 1) / 2 } : {}), ...(helps(n.type) && holdOf(s, n) < 1 ? { hold: holdOf(s, n) } : {}), nodeId: n.id, type: n.type, targets: n.targets, power, level: lv, vessel: n.vessel, x: site.x, y: site.y, sx: site.x, sy: site.y, targetId: p.id, t: 0, dur: Math.max(0.08, dist(site, pathogenPos(p)) / CONFIG.nodes[n.type].shotSpeed) });
  return true;
}
/** The other pathogens within `r` of one, on the same vessel, that can be struck: the nearest first. */
function beside(s: State, p: Pathogen, r: number): Pathogen[] {
  const q = pathogenPos(p), e = entryOf(p.vessel), far = (o: Pathogen) => dist(pathogenPos(o), q);
  return s.pathogens.filter((o) => o !== p && o.hp > 0 && o.s > 0 && entryOf(o.vessel) === e && !hidden(s, o) && far(o) <= r).sort((a, b) => far(a) - far(b));
}
/** A share of a hit landing on every pathogen close by its target. */
function splash(s: State, sh: Shot, p: Pathogen, dmg: number, r: number) {
  for (const o of beside(s, p, r)) { const n = s.nodes.find((x) => x.id === sh.nodeId), h0 = o.hp; hurt(s, o, dmg, true, 'node', sh.type); if (n) n.dealt = (n.dealt ?? 0) + h0 - Math.max(0, o.hp); if (o.hp <= 0) creditKill(s, sh.nodeId, o); }
}
/** An IgA's slow on one pathogen, harder and longer at each form; `via`: the pathogen the strand came from, if it is not
 *  the one that was struck. */
function entangle(s: State, sh: Shot, p: Pathogen, via?: Pathogen) {
  if (CONFIG.pathogens[p.type].slowImmune) return;
  const h0 = igaHold(sh.level, s.perks), h = { to: 1 - (1 - h0.to) * (sh.hold ?? 1), sec: h0.sec };
  p.slow = Math.min(p.slow, h.to); p.slowT = h.sec;
  primeHit(p, 'iga', p.slowT);
  // the slowing tether: one per node and pathogen (a fresh hit renews it), and never too many at once
  const q = pathogenPos(p), T = s.fx.tethers, old = T.find((x) => x.nodeId === sh.nodeId && x.pid === p.id);
  if (old) { old.t = 0; old.tx = q.x; old.ty = q.y; old.lv = sh.level; old.via = via?.id; }
  else { T.push({ nodeId: sh.nodeId, pid: p.id, x: sh.sx, y: sh.sy, tx: q.x, ty: q.y, t: 0, dur: FX.tether, lv: sh.level, ...(via ? { via: via.id } : {}) }); if (T.length > FX.maxTethers) T.shift(); }
}
/** Set which pathogen a node fires at. */
export function setPriority(s: State, siteId: string, p: Priority): boolean {
  const n = nodeAt(s, siteId);
  if (!n || !prioritiesFor(n.type).includes(p)) return false;
  n.priority = p === 'first' ? undefined : p;
  return true;
}

/** A node finished a pathogen off: count it. */
function creditKill(s: State, nodeId: number, p?: Pathogen) {
  const n = s.nodes.find((x) => x.id === nodeId);
  if (!n) return;
  n.kills = (n.kills ?? 0) + 1;
  // (the marks a node wears, for show: a boss felled, a kill with the organ at critical health)
  if (p && CONFIG.pathogens[p.type].boss && !p.decoy) n.bossKills = (n.bossKills ?? 0) + 1;
  if (s.heartHp > 0 && s.heartHp / LEVELS[s.level].hp < CONFIG.vitals.bands[3]) n.lastStand = (n.lastStand ?? 0) + 1;
  if (s.wt) s.wt.byNode[n.id] = (s.wt.byNode[n.id] ?? 0) + 1;
  const k = (s.stats.nodeKills ??= {}); k[n.type] = (k[n.type] ?? 0) + 1;
}

export function newPathogen(s: State, type: PathogenType, vessel: VesselId, at = 0): Pathogen {
  const st = CONFIG.pathogens[type];
  // every wave tougher than the last, and an organ's own growth (the kidney's) on top
  const grow = LEVELS[s.level].waveHpGrowth;
  let hp = st.hp * (1 + CONFIG.waveHpGrowth * (s.wave - 1)) * (grow ? 1 + grow * (s.wave - 1) : 1);
  if (st.boss) hp *= CONFIG.bossEveryVessel.hpShare; // one comes up every vessel (an endless stage's random boss is one of them)
  else hp *= CONFIG.waveLength.hp; // longer waves bring more of them, each a little weaker
  if (!s.endless) hp *= 1 + CONFIG.levelHpGrowth * s.level; // every organ tougher than the one before
  hp *= diffOf(s.perks).hp * (hc(s).hp ?? 1); // the difficulty, and the organ's own handicap
  if (!s.attack) hp *= (1 + (s.endless || s.daily ? 0 : s.perks.sepsis?.[LEVELS[s.level].id] ?? 0)) * (s.perks.pathogenHp ?? 1) * (LEVELS[s.level].toughness ?? 1) * (!s.stage && s.wave < capsulesFrom(s.level) ? LEVELS[s.level].earlyToughness ?? 1 : 1) * (st.boss ? LEVELS[s.level].bossToughness ?? 1 : 1) * (eventOn(s, 'mutation') ? EVENT_POWER.mutation : 1); // the organ's place in the curve
  if (s.duel) hp *= s.duel.mut.hp; // a duel's mutations
  if (s.endless) hp *= 1 + CONFIG.endless.hpGrowth * (s.stage - 1); // endless stages grow tougher
  hp = Math.round(hp);
  if (!s.seenTypes.includes(type)) { s.seenTypes.push(type); s.seen.push(type); }
  const p: Pathogen = { id: s.nextId++, type, vessel, committed: at >= forkAt(vessel), s: at, hp, maxHp: hp, hit: 0, side: st.boss ? 0 : (rand(s) * 2 - 1) * 7, wob: rand(s) * 6, slow: 1, slowT: 0, shedT: st.sheds?.every, divideT: (s.lesson ? undefined : s.attack ? st.divides : dividesOf(type))?.after }; // (in a duel only E. coli divides: an attacker pays for every pathogen it sends; in a lesson nothing does)
  const mul = hc(s).multiply;
  if (mul && !st.boss) { p.breedT = mul.every; p.breeds = mul.times; }
  s.pathogens.push(p);
  // (a boss is announced by the boss bar beside the map)
  return p;
}

/** A white cell has been lost (killed or infected). The spleen will remake it later; the health is paid when it does,
 *  so a cell lost too late in a wave to come back costs nothing. */
function loseCell(s: State, c: WhiteCell) {
  s.stats.cellsLost = (s.stats.cellsLost ?? 0) + 1; // (for the end screen's reading of the run: a note, read by no rule)
  const r = LEVELS[s.level].respawn;
  if (c.kind !== 'white') return;
  if (!r) return;
  s.respawns.push(s.waveTime + r.after);
  s.notices.push(`The spleen will remake it in ${r.after} s`);
}

/** Liver: where the gallbladder hangs, under the right lobe (on the left of the plate) (as shares of the organ's half-widths).
 *  Its drawing, the note about it and the bile it sprays all go by this one place; no rule does. */
export const GALLBLADDER = { x: -124 / 300, y: 97 / 150 };
export function gallbladderAt(level: number): Vec {
  const { center: c, rx, ry } = LEVELS[level].map;
  return { x: c.x + GALLBLADDER.x * rx, y: c.y + GALLBLADDER.y * ry };
}
/** Liver: the first time its health falls to the threshold, the gallbladder bursts and bile destroys lymph nodes
 *  at random (chosen with the game's seeded random source), leaving green stains where they stood. */
export function burstGallbladder(s: State) {
  const gb = LEVELS[s.level].gallbladder;
  if (!gb || s.bile.length || s.heartHp <= 0 || s.heartHp > LEVELS[s.level].hp * gb.at) return;
  const pool = [...s.nodes], from = gallbladderAt(s.level);
  // the burst itself: a big green splash where the gallbladder was, then bile sprays out to the nodes it destroys
  s.rings.push({ x: from.x, y: from.y, r: 110, t: 0, dur: 1.6, kind: 'burst' });
  for (let i = 0; i < gb.nodes && pool.length; i++) {
    const n = pool.splice(Math.floor(rand(s) * pool.length), 1)[0], site = siteById(n.site);
    s.nodes = s.nodes.filter((x) => x !== n);
    s.bile.push({ x: site.x, y: site.y });
    s.rings.push({ x: site.x, y: site.y, r: 60, t: 0, dur: 1.4, kind: 'bile', from });
  }
  if (!s.bile.length) s.bile.push({ x: HEART.x, y: HEART.y }); // nothing to destroy: it has still burst
  s.notices.push('The gallbladder bursts! Bile destroys lymph nodes.');
  s.heartKick = 1;
}

/** A hiding boss inside a red blood cell: nothing can target or hit it. */
/** A duel's pace: its mutations, and the attacker's surge. */
export const duelPace = (s: State) => (s.duel ? s.duel.mut.speed * (s.duel.surgeT > 0 ? CONFIG.duel.surge.speed : 1) : 1);
export function hidden(s: State, p: Pathogen): boolean {
  const st = CONFIG.pathogens[p.type], h = st.hides ?? st.burrows;
  // (small ones that hide each keep their own time, so a group is never all out of reach at once)
  if ((s.duel?.cloakT ?? 0) > 0 && p.s > 0 && !p.decoy && !CONFIG.pathogens[p.type].boss) return true; // a duel attacker's cloak (bosses keep their own ways)
  return (p.dormantT ?? 0) > 0 || (!!h && s.phase === 'combat' && (s.waveTime + (st.boss ? 0 : p.id * 1.37)) % h.every >= h.every - h.for);
}

/** A hijacker virus enters a white cell: the cell is lost and rises again as an infected cell heading for the heart.
 *  An ordinary hijacker is used up; the sepsis boss keeps going. */
export function infect(s: State, c: WhiteCell, virus: Pathogen) {
  if (!CONFIG.pathogens[virus.type].infectsMany) virus.hp = 0;
  c.hp = 0;
  c.infected = true;
  s.infections++;
  s.stats.infections++;
  loseCell(s, c);
  const q = cellPos(c);
  const enemy = newPathogen(s, 'infected', c.vessel, c.s);
  enemy.side = c.side;
  // a hijacked cell goes for the nearest lymph node guarding its vessel (back the way it came if need be)
  let best: LymphNode | null = null, bd = Infinity;
  for (const n of s.nodes) {
    const site = siteById(n.site);
    // only a node on its own route (or the shared stem): an undecided cell on a stem doesn't go for the other branch
    if (n.off || entryOf(n.vessel) !== entryOf(enemy.vessel) || !(n.vessel === enemy.vessel || site.stem)) continue;
    const d = Math.abs(site.at - c.s);
    if (d < bd) { bd = d; best = n; }
  }
  if (best) enemy.goalSite = best.site;
  s.rings.push({ x: q.x, y: q.y, r: 34, t: 0, dur: 0.8, kind: 'infect' });
  s.floaters.push({ x: q.x, y: q.y - 30, text: 'White cell infected!', t: 0, color: '#8a2ab8' });
}

/** The game's random source: a small seeded generator (mulberry32), so a game can be replayed exactly. */
export function rand(s: State): number {
  s.rng = (s.rng + 0x6d2b79f5) >>> 0;
  let x = s.rng;
  x = Math.imul(x ^ (x >>> 15), x | 1);
  x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
  return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
}

export type LeakSummary =
  | { kind: 'leak'; vessel: VesselId; type: PathogenType; share: number; advice: string }
  | { kind: 'remake'; share: number; advice: string };

/** What cost the most organ health, and what would have helped: for the defeat screen. Null if nothing was lost. */
export function leakSummary(s: State): LeakSummary | null {
  const leaked = Object.values(s.leaks.byVessel).reduce((a, n) => a + n, 0), remade = s.leaks.remade ?? 0, total = leaked + remade;
  if (!total) return null;
  const top = <K extends string>(r: Partial<Record<K, number>>) => (Object.entries(r) as [K, number][]).sort((a, b) => b[1] - a[1])[0]?.[0];
  const type = top(s.leaks.byType);
  if (!leaked || remade >= (s.leaks.byType[type!] ?? 0)) {
    return { kind: 'remake', share: remade / total, advice: 'Every white cell the spleen remade cost it 1 health: keep your cells away from hijackers, and close a vessel before its cells are overwhelmed.' };
  }
  const vessel = top(s.leaks.byVessel)!, st = CONFIG.pathogens[type!];
  const name = st.taxon ? CONFIG.pathogens[st.taxon.species].plural : st.name;
  let advice: string;
  if (type === 'sepsis') advice = 'The sepsis hijacker infects every white cell it touches: keep your cells off its vessel and let IgM and IgE nodes kill it.';
  else if (st.taxon) advice = `An IgG aimed at ${name} hits it twice as hard; IgG aimed at any other bacterium hits it only half as hard.`
    + (hasTarget(s, st.taxon.species) ? '' : ` Borrow the ${name} target for this organ with energy: you don't have it yet.`);
  else if (type === 'necrotizer') advice = 'The flesh-eating strep speeds up with every hit: slow it with IgA where it enters, and finish it with IgE before it gets going.';
  else if (type === 'herpes') advice = 'Herpes goes dormant twice and comes back healed: keep enough IgM and IgE on its vessel to finish it after it wakes.';
  else if (type === 'hiv') advice = 'HIV switches off every lymph node it passes and white cells can\'t touch it: stack IgM and IgE far out on its vessel, so it dies before it gets far.';
  else if (type === 'burrower') advice = 'The swarm is acid-proof and burrows out of reach every few seconds: put many nodes on its vessel, IgG aimed at H. pylori first, so it is worn down in the moments it is out.';
  else if (type === 'granuloma') advice = 'The TB nodule\'s wall soaks up three quarters of every hit until enough antibodies have struck it: build many fast-firing nodes on its vessel, or break it at once with the pulse.';
  else if (type === 'plasmodium') advice = 'The malaria parasite is not a bacterium: IgM and IgE wear it down, and time the pulse for when it comes out of its red blood cell.';
  else if (st.boss) advice = `${st.name}: IgM and IgE hit it hardest; IgG barely scratches a virus.`;
  else if (type === 'virus') advice = 'Viruses are fast and come in groups: an IgA node slows them so your other nodes can land their hits.';
  else advice = 'Hijacker viruses turned your white cells against you: kill them before they reach your cells, or keep the cells on another vessel.';
  return { kind: 'leak', vessel, type: type!, share: (s.leaks.byVessel[vessel] ?? 0) / total, advice };
}

/** Game speeds the Speed button steps through. */
/** How much faster than the simulation's own clock the game plays at ×1: the old ×2 is the standard speed since
 *  2026-12-23. Only the frame loop knows (advance); a step, a wave's times and a replay are what they were. */
export const PACE = 2;
/** The speed settings: ×1, ×1.5 and ×2 are the old ×2, ×3 and ×4. */
export const SPEEDS = [1, 1.5, 2];
export const nextSpeed = (sp: number) => SPEEDS[(SPEEDS.indexOf(sp) + 1) % SPEEDS.length] ?? 1;

/** The feedback's clocks: tethers, engulfing, breaches, the recoil, marks' pulses, and the heart's beat. */
function stepFx(s: State, dt: number) {
  const F = s.fx;
  if (F.announce) { F.announce.t += dt; if (F.announce.t >= F.announce.dur) F.announce = null; }
  for (const x of F.tethers) x.t += dt;
  F.tethers = F.tethers.filter((x) => x.t < x.dur);
  for (const x of F.strikes) x.t += dt;
  F.strikes = F.strikes.filter((x) => x.t < x.dur);
  for (const x of F.engulfs) x.t += dt;
  F.engulfs = F.engulfs.filter((x) => x.t < x.dur);
  for (const x of F.breaches) { x.t += dt; x.ripple += dt; }
  F.breaches = F.breaches.filter((x) => x.t < x.dur);
  if (F.recoil) { F.recoil.t += dt; if (F.recoil.t >= FX.recoil) F.recoil = null; }
  for (const p of s.pathogens) if (p.markPulse) p.markPulse = Math.max(0, p.markPulse - dt);
  F.beat += (dt * heartRate(s)) / 60;
  if (F.beat >= 1) { F.beats += Math.floor(F.beat); F.beat %= 1; }
}

/** Move the game on by one frame of real time at the game's speed, in equal sub-steps no longer than a real frame. */
/** The simulation's one step: every frame, at every speed, it moves on in steps of exactly this, so a game plays out
 *  the same whatever the speed or the screen's frame rate (time left over waits for the next frame). */
export const STEP = 1 / 60;
/** A frame longer than this (a tab in the background, a stall) is cut to it: the game skips nothing, it just waits. */
export const MAX_FRAME = 0.25;
/** Move the game on by a frame of `dt` real seconds at its speed, in fixed steps. */
export function advance(s: State, dt: number) {
  s.acc = (s.acc ?? 0) + Math.min(Math.max(0, dt), MAX_FRAME) * (SPEEDS.includes(s.speed) ? s.speed : 1) * PACE;
  // (a hair's tolerance, so a frame of exactly two steps is two steps, not one and a remainder)
  while (s.acc >= STEP - 1e-9) { step(s, STEP); s.acc -= STEP; }
  if (s.acc < 0) s.acc = 0;
}

/** A breach's harm once the organ's own aid has answered it (the laboratory's research; none bought: the harm as it
 *  is). The reserve absorbs what it can first; then, if what is left would end the organ and a second chance is left,
 *  the organ holds at 1 health. What is used is gone for the rest of the organ. */
function organAid(s: State, harm: number): number {
  const a = s.aid;
  if (!a || harm <= 0) return harm;
  let dmg = harm;
  if (a.reserve) {
    const soak = Math.min(a.reserve, dmg);
    a.reserve -= soak; dmg -= soak;
    if (!a.reserve) delete a.reserve;
    s.stats.absorbed = (s.stats.absorbed ?? 0) + soak;
  }
  if (a.second && dmg > 0 && dmg >= s.heartHp && s.heartHp > 0) {
    a.second -= 1;
    if (!a.second) delete a.second;
    dmg = s.heartHp - 1;
    s.stats.saved = (s.stats.saved ?? 0) + 1;
    s.notices.push(`Second chance: the ${LEVELS[s.level].organ.toLowerCase()} holds at 1 health`);
  }
  return dmg;
}
/** The laboratory's emergency response: the first time the organ is alive at a third of its health or less, its
 *  energy arrives, once an organ. Looked at wherever health can have fallen (every moment of a wave, and its end). */
function rally(s: State) {
  const e = s.aid?.rally;
  if (!e || s.heartHp <= 0 || s.heartHp * 3 > LEVELS[s.level].hp) return;
  delete s.aid!.rally;
  s.energy += e;
  s.stats.rallied = true;
  s.notices.push(`Emergency response: +${e} energy`);
}

export function step(s: State, dtRaw: number) {
  const dt = Math.min(dtRaw, 0.1);
  s.time += dt;
  s.ticks = (s.ticks ?? 0) + 1;
  for (const r of s.rings) r.t += dt;
  s.rings = s.rings.filter((r) => r.t < r.dur);
  for (const f of s.floaters) f.t += dt;
  s.floaters = s.floaters.filter((f) => f.t < (f.life ?? 1.4));
  for (const n of s.nodes) n.flash = Math.max(0, n.flash - dt * 2);
  s.heartKick = Math.max(0, s.heartKick - dt * 2.5);
  stepFx(s, dt);
  if (s.phase !== 'combat') return;

  s.waveTime += dt;
  if (s.feverT > 0) s.feverT = Math.max(0, s.feverT - dt);
  rally(s);
  tickImmune(s, dt);
  if (s.duel) duelHooks.tick?.(s, dt);
  // a boss is announced a few seconds before it comes onto the map
  for (const sp of s.spawns) {
    if (sp.warned || !CONFIG.pathogens[sp.type].boss || sp.at - s.waveTime > CONFIG.bossWarning) continue;
    sp.warned = true;
    s.warnings.push({ vessel: sp.vessel, at: sp.at });
    if (s.warnings.filter((w) => w.at > s.waveTime).length === 1) (s.asides ??= []).push(`Boss incoming: the ${bossName(sp.type)}, up the ${(entryDef(entryOf(sp.vessel))?.name ?? 'vessel').toLowerCase()} in ${Math.max(1, Math.round(sp.at - s.waveTime))} s!`);
  }
  s.warnings = s.warnings.filter((w) => w.at > s.waveTime - 1.5);
  tickEvent(s);
  tickTroubles(s, dt);
  if (s.wt) for (const p of s.pathogens) if (p.hp > 0 && p.s > 0) { const f = ownShare(p.vessel, p.s); if (f > s.wt.furthest) s.wt.furthest = f; }
  while (s.spawns.length && s.spawns[0].at <= s.waveTime) {
    const sp = s.spawns.shift()!, at = sp.gut ?? (sp.pos ? woundAt(sp.vessel, sp.pos) : 0);
    const np = newPathogen(s, sp.type, sp.vessel, at);
    if (sp.swarm) { np.swarm = sp.swarm; if (sp.swarm.hp) np.hp = np.maxHp = Math.round(np.hp * sp.swarm.hp); }
    if (sp.harm) np.harm = sp.harm;
    if (sp.capsule) np.capsule = true;
    if (sp.extra) np.extra = true;
    if (sp.gut != null) {
      // the gut gives way under the vessel: a tear, and the bacterium spills out onto it
      const q = pointAt(VESSELS[sp.vessel], at);
      s.rings.push({ x: q.x, y: q.y, r: 46, t: 0, dur: 0.9, kind: 'gut' });
      if (!s.gutTold) { s.gutTold = true; s.notices.push(`${CONFIG.pathogens[sp.type].plural ?? CONFIG.pathogens[sp.type].name} is breaking out of the gut, onto the vessels it runs under!`); }
      continue;
    }
    // a wound opening for the first time stays marked for the rest of the organ
    if (sp.pos && !s.wounds.some((w) => w.vessel === sp.vessel && Math.abs(w.at - at) < 20)) s.wounds.push({ vessel: sp.vessel, at });
  }

  // Pathogens drift with the blood towards the heart (IgA slows them). Bosses heal or shed as they go.
  const shed: [PathogenType, VesselId, number, boolean][] = [];
  const divided: Pathogen[] = [], bred: Pathogen[] = [];
  findRallies(s);
  for (const p of s.pathogens) {
    p.hit = Math.max(0, p.hit - dt);
    p.wob += dt * 4;
    if (p.slowT > 0) { p.slowT -= dt; if (p.slowT <= 0) p.slow = 1; }
    if ((p.holdT ?? 0) > 0 && (p.holdT! -= dt) <= 0) { delete p.hold; delete p.holdT; }
    if ((p.hushT ?? 0) > 0) p.hushT! -= dt;
    if ((p.sprintT ?? 0) > 0) p.sprintT! -= dt;
    if ((p.surgeT ?? 0) > 0) p.surgeT! -= dt;
    fadePrimes(p, dt);
    if (CONFIG.pathogens[p.type].boss) tickBoss(s, p, dt);
    { const bl = CONFIG.pathogens[p.type].blebs; if (bl) { if (p.blebT == null) { p.bleb = true; p.blebT = bl.every; } else if (!p.bleb && (p.blebT -= dt) <= 0) p.bleb = true; } }
    const sprint = ((p.sprintT ?? 0) > 0 ? CONFIG.pathogens[p.type].sprint!.factor : 1) * ((p.surgeT ?? 0) > 0 ? CONFIG.pathogens[p.type].partners!.factor : 1);
    laySlime(s, p, dt); hijackNodes(s, p, dt);
    // (the vessel's own shape: a narrow stretch makes slowing bite harder, a wide one hurries everything along)
    const shape = Place.stretchAt(p)?.kind, held = hindered(p);
    const v = CONFIG.pathogens[p.type].speed * (shape === 'narrow' && held < 1 ? Math.max(Math.min(held, 0.02), 1 - (1 - held) * CONFIG.placement.narrow) : held) * (shape === 'dilated' ? CONFIG.placement.dilated : 1) * (p.leap ? 0 : 1) * sprint * (p.frenzy ?? 1) * bossPace(p) * rallyPace(s, p) * (p.phased ? CONFIG.pathogens[p.type].phase2?.speed ?? 1 : 1) * eventPace(s, p) * organFlow(s, p) * (hc(s).speed ?? 1) * pace(p.vessel) * (s.feverT > 0 ? CONFIG.fever.slow : 1) * (p.swarm?.speed ?? 1) * duelPace(s) * dt;
    if (p.goalSite) {
      // a hijacked cell heads for its lymph node, either way along the vessel; arriving, it bursts against it and
      // knocks it out for the rest of the wave
      const n = nodeAt(s, p.goalSite);
      if (!n || n.off) delete p.goalSite;
      else {
        const site = siteById(p.goalSite), gap = site.at - p.s;
        p.s += Math.sign(gap) * Math.min(Math.abs(gap), v);
        if (Math.abs(site.at - p.s) < 1) {
          n.knocked = true; n.off = true;
          p.hp = 0;
          s.rings.push({ x: site.x, y: site.y, r: 46, t: 0, dur: 0.8, kind: 'knock' });
          s.floaters.push({ x: site.x, y: site.y - 34, text: 'Knocked out by an infected cell', t: 0, color: '#8a2ab8', size: 18 });
        }
      }
    } else p.s += v;
    // a jumping virus leaps, once, to another vessel, landing as far along it
    const jp = CONFIG.pathogens[p.type].jumps;
    if (p.leap && p.hp > 0) { if ((p.leap.t -= dt) <= 0) land(s, p); }
    else if (jp && !p.jumped && p.hp > 0 && p.s >= alongOwn(p.vessel, jp.at)) jump(s, p);
    // a burrowing boss tunnels under the tissue between vessels: it comes up in another one
    if (CONFIG.pathogens[p.type].burrows && p.hp > 0 && p.s > 0) { const h = hidden(s, p); if (p.burrowed && !h) burrowAcross(s, p); p.burrowed = h; }
    // a dormant boss wakes when its time is up, a quarter healed
    if ((p.dormantT ?? 0) > 0) { p.dormantT! -= dt; if (p.dormantT! <= 0) { p.dormantT = 0; p.hp = Math.min(p.maxHp, p.hp + CONFIG.pathogens[p.type].dormant!.heal * p.maxHp); } }
    const st = CONFIG.pathogens[p.type];
    if (st.regen && p.hp > 0) p.hp = Math.min(p.maxHp, p.hp + st.regen * dt);
    // fever burns every pathogen on the map
    if (s.feverT > 0 && p.hp > 0 && p.s > 0) hurt(s, p, p.maxHp * (st.boss ? CONFIG.fever.bossShare : CONFIG.fever.share) * dt, false, 'organ');
    const acid = LEVELS[s.level].acid;
    const k = acid && p.hp > 0 && p.s > 0 ? acidAt(s, p) : 0;
    if (k > 0) {
      if (st.acidProof) p.hp = Math.min(p.maxHp, p.hp + acid!.proofHeal * k * dt); // H. pylori feeds on the acid
      else hurt(s, p, acid!.dps * k * dt, false, 'organ');
    }
    // a divider splits once, a little while after it comes in: a daughter, weaker, just behind it
    if (p.divideT != null && p.hp > 0 && p.s > 0) {
      p.divideT -= dt * hindered(p); // (what is slowed splits later too: slowing it never gives it more time to divide)
      if (p.divideT <= 0) { delete p.divideT; divided.push(p); }
    }
    // where pathogens multiply (the kidney), one that lives long enough splits off another, and again later
    if (p.breeds && p.hp > 0 && p.s > 0) {
      p.breedT = (p.breedT ?? 0) - dt * hindered(p);
      if (p.breedT <= 0) { p.breeds--; p.breedT += hc(s).multiply!.every; bred.push(p); }
    }
    if (st.sheds && p.hp > 0 && p.s > 0 && !((p.hushT ?? 0) > 0)) {
      p.shedT = (p.shedT ?? st.sheds.every) - dt;
      if (p.shedT <= 0) { p.shedT += st.sheds.every; shed.push([st.sheds.type, p.vessel, Math.max(0, p.s - 6), p.committed]); }
    }
  }
  // pathogens that damage lymph nodes, for good
  hurtNodes(s, dt);
  for (const [type, v, at, committed] of shed) { const q = newPathogen(s, type, v, at); if (committed) q.committed = true; }
  for (const p of bred) {
    const q = newPathogen(s, p.type, p.vessel, Math.max(0, p.s - 10));
    if (p.capsule) q.capsule = true;
    if (p.extra) q.extra = true;
    delete q.divideT; delete q.breedT; delete q.breeds; if (p.committed) q.committed = true; q.side = -p.side;
    q.hp = q.maxHp = Math.max(1, Math.round(p.maxHp * hc(s).multiply!.hp)); q.half = true; part(p, q);
    const at = pathogenPos(q);
    s.rings.push({ x: at.x, y: at.y, r: 22, t: 0, dur: 0.4, kind: 'jump' });
  }
  for (const p of divided) {
    const q = newPathogen(s, p.type, p.vessel, Math.max(0, p.s - 10));
    if (p.extra) q.extra = true;
    if (p.capsule) q.capsule = true; // (what is still wrapped divides inside its capsule)
    delete q.divideT; if (p.committed) q.committed = true; q.side = -p.side;
    const rule = dividesOf(p.type), share = rule?.hp ?? 0.5;
    q.half = true; part(p, q);
    if (CONFIG.pathogens[p.type].divides) q.hp = q.maxHp = Math.max(1, Math.round(p.maxHp * share)); // (E. coli: a whole daughter, the mother untouched)
    else {
      // fission: what the mother has left is shared between the two, so there are two to stop, each smaller
      const give = Math.max(1, Math.round(p.hp * share)); p.half = true;
      q.hp = q.maxHp = give; p.hp = Math.max(1, p.hp - give); p.maxHp = Math.max(p.hp, Math.round(p.maxHp * (1 - share)));
    }
    const at = pathogenPos(q);
    s.rings.push({ x: at.x, y: at.y, r: 22, t: 0, dur: 0.4, kind: 'jump' });
  }
  for (const p of s.pathogens) if (!p.committed && p.s >= forkAt(p.vessel)) chooseBranch(s, p);

  // Lymph nodes: each fires its immunoglobulin at the most advanced pathogen on its own vessel within reach. A form 3
  // IgD beats time: every few seconds all the nodes in its reach fire together, between their own shots.
  const B = CONFIG.evolve.igd.beat, beat = Math.floor(s.waveTime / B) > Math.floor((s.waveTime - dt) / B);
  if (beat) for (const d of s.nodes) if (d.type === 'igd' && nodeLevel(d) === 3 && !d.off) { const a = siteById(d.site); strike(s, 'beat', d.id, 0, a.x, a.y, a.x, a.y, { r: nodeRange(s, d), lv: 3 }); }
  for (const n of s.nodes) {
    if (CONFIG.nodes[n.type].kind) continue; // (interferon and IgD fire nothing; interferon keeps its own clock)
    n.cd -= dt;
    if (n.off || (n.cd > 0 && !beat)) continue;
    if (eventOn(s, 'blockage') && entryOf(n.vessel) === s.event!.vessel) continue; // its lymph is blocked for now
    if (n.cd <= 0 && fire(s, n)) n.cd = CONFIG.nodes[n.type].cooldown * (hc(s).cooldown ?? 1) * (s.perks.cooldown ?? 1) / (s.perks.rate?.[n.type] ?? 1) / (eventOn(s, 'rush') ? EVENT_POWER.rush : 1) / (blazing(s, n) ? CONFIG.evolve.ige.blaze : 1) / Place.rateOf(s, n);
    if (beat && ledBy(s, n, 3)) fire(s, n);
  }
  for (const sh of s.shots) {
    sh.t += dt;
    const p = s.pathogens.find((x) => x.id === sh.targetId && x.hp > 0);
    const k = Math.min(1, sh.t / sh.dur);
    if (p) { const q = pathogenPos(p); sh.x = sh.sx + (q.x - sh.sx) * k; sh.y = sh.sy + (q.y - sh.sy) * k; }
    // a shot that arrives while its boss is hiding in a red cell misses
    if (k >= 1 && p && !hidden(s, p)) {
      const from = s.nodes.find((n) => n.id === sh.nodeId), G = CONFIG.evolve.igg, match = sh.type === 'igg' && iggMultiplier(sh.targets, p.type) >= CONFIG.iggMatch.target;
      let dmg = shotDamage(s, sh, p.type);
      if (sh.type === 'igg') {
        // from its second form it zeroes in: each hit in a row on the same pathogen is harder
        if (sh.level >= 2 && from) { if (from.zero?.id !== p.id) from.zero = { id: p.id, n: 0 }; dmg *= 1 + Math.min(G.max, G.per * from.zero.n++); }
        // a strong match is the game's critical hit: its number, big and blue (a poor one only greys the sight)
        if (match) { const q = pathogenPos(p); s.floaters.push({ x: q.x, y: q.y - 26, text: `${Math.round(dmg)}!`, t: 0, color: '#1e5fa8', size: 25, dmg: true }); }
      }
      let blow: Strike | undefined, share = 0, kept = 1;
      { const q = pathogenPos(p);
        if (sh.type === 'igm') blow = strike(s, 'clamp', sh.nodeId, p.id, sh.sx, sh.sy, q.x, q.y, { lv: sh.level });
        else if (sh.type === 'igg') { blow = strike(s, 'sight', sh.nodeId, p.id, sh.sx, sh.sy, q.x, q.y, { good: match, lv: sh.level, ...(sh.level >= 2 && from?.zero ? { row: from.zero.n } : {}) }); if (s.wt) { s.wt.iggHits++; if (match) s.wt.iggGood++; } }
        else if (sh.type === 'ige') blow = strike(s, 'bolt', sh.nodeId, p.id, sh.sx, sh.sy, q.x, q.y, { lv: sh.level });
        else if (sh.type === 'cmp') blow = strike(s, 'cascade', sh.nodeId, p.id, sh.sx, sh.sy, q.x, q.y, { lv: sh.level }); }
      { const h0 = p.hp; hurt(s, p, dmg, true, 'node', sh.type); kept = keptLast;
        // the last word: a hit from a form 3 IgG that leaves what it is aimed at under a third of its health finishes it
        if (match && sh.level === 3 && p.hp > 0 && p.hp < p.maxHp * (CONFIG.pathogens[p.type].boss ? G.bossFinish : G.finish)) { const q = pathogenPos(p); strike(s, 'last', sh.nodeId, p.id, sh.sx, sh.sy, q.x, q.y, { lv: 3 }); hurt(s, p, p.hp * 1e3, true, 'node', sh.type); }
        creditBoost(s, from, h0 - Math.max(0, p.hp)); if (from) from.dealt = (from.dealt ?? 0) + Math.max(0, h0 - Math.max(0, p.hp));
        // (for the drawing only: how much of it this one blow took, and whether an IgG's kill was of what it is aimed at)
        share = p.maxHp > 0 ? Math.max(0, h0 - Math.max(0, p.hp)) / p.maxHp : 0; if (blow) blow.w = share;
        if (lastKill?.how && sh.type === 'igg') lastKill.how.aimed = match; }
      // the immune combinations a strike can set off (synergy.ts)
      if (p.hp > 0 && sh.type === 'igg') onIggHit(s, p, sh.nodeId);
      if (p.hp > 0 && sh.type === 'igm') onIgmHit(s, p, dmg, sh.nodeId);
      if (p.hp > 0 && sh.type === 'ige') primeHit(p, 'ige');
      if (sh.type === 'ige' && from) from.struckAt = s.time; // (a kill arms the mast cells too: the IgE's strikes so often kill what they mark)
      // complement marks what it hits, so everything hurts it more while the marks last
      if (sh.type === 'cmp' && p.hp > 0) markWithComplement(s, p, sh.nodeId, s.perks.dmg.cmp * sh.power * (sh.hold ?? 1), sh.level);
      if (p.hp > 0) { const iq = pathogenPos(p); s.rings.push({ x: iq.x, y: iq.y, r: 9, t: 0, dur: 0.36, kind: 'nick', by: sh.type, on: p.id, a: Math.atan2(iq.y - sh.sy, iq.x - sh.sx), w: share, kept, ...(blow?.good ? { good: true } : {}) }); } // where it struck (a kill has its own splat)
      if (p.hp <= 0) creditKill(s, sh.nodeId, p);
      // the shop's IgM splash: a share of the hit lands on every other pathogen close by on the vessel
      if (sh.type === 'igm' && s.perks.igmSplash) splash(s, sh, p, dmg * s.perks.igmSplash, SPLASH_RADIUS);
      // from its second form an IgE's hit bursts on what is round its target
      if (sh.type === 'ige' && sh.level >= 2) { const q = pathogenPos(p), I = CONFIG.evolve.ige; strike(s, 'erupt', sh.nodeId, 0, q.x, q.y, q.x, q.y, { r: I.radius, lv: sh.level }); splash(s, sh, p, dmg * I.burst, I.radius); }
      // IgA slows what it hits (one the hit killed needs no slowing), and at its later forms what is close to it
      if (sh.type === 'iga') { if (p.hp > 0) entangle(s, sh, p); const W = CONFIG.evolve.iga; if (sh.level >= 2) for (const o of beside(s, p, W.radius).slice(0, W.strands[sh.level - 1])) entangle(s, sh, o, p); }
    }
  }
  s.shots = s.shots.filter((sh) => sh.t < sh.dur);
  fields(s, dt);
  fadeMarks(s, dt);

  moveMasts(s, dt);

  // the spleen remakes lost white cells: each comes back to wait at the organ, for some of its health
  while (s.respawns.length && s.respawns[0] <= s.waveTime) {
    s.respawns.shift();
    const cost = LEVELS[s.level].respawn!.cost;
    s.heartHp = Math.max(0, s.heartHp - cost);
    s.stats.waveLoss[s.wave] = (s.stats.waveLoss[s.wave] ?? 0) + cost;
    s.leaks.remade = (s.leaks.remade ?? 0) + cost;
    s.stats.remade++;
    s.stock.white++;
    s.notices.push(`−${cost} to remake a white cell: it waits at the spleen`);
  }
  // the local antibiotic: every bacterium in the treated vessel, including any that enter it while it lasts
  if (s.abx) {
    for (const p of treated(s, s.abx.route)) dose(s, p, s.abx.dps * dt, s.abx.drug);
    s.abx.t -= dt;
    if (s.abx.t <= 0) s.abx = null;
  }
  moveCells(s, dt);

  // Reaching the heart
  for (const p of s.pathogens) {
    if (p.hp > 0 && p.s >= VESSELS[p.vessel].length) {
      p.hp = 0;
      if (p.decoy) continue; // a mimic's copy: nothing
      // a boss that comes up every vessel carries a share of the boss, and does that share of its harm: one leak too
      // many costs a few health, not a third of the organ
      const st = CONFIG.pathogens[p.type], L = LEVELS[s.level], share = st.boss ? CONFIG.bossEveryVessel.hpShare : 1;
      const harm = Math.round(st.heartDamage * share * (L.damageMul?.[p.type] ?? 1) * (p.harm ?? 1) * (s.duel?.mut.harm ?? 1));
      // some lodge in the organ, and go on costing health at every wave's end
      const per = lodgePer(s.level, p.type);
      if (per > 0) {
        s.lodged[p.type] = (s.lodged[p.type] ?? 0) + 1;
        s.rings.push({ x: HEART.x, y: HEART.y, r: Math.min(L.map.rx, L.map.ry) * 0.7, t: 0, dur: 0.9, kind: 'lodge' });
        s.notices.push(`${st.plural} ${L.septic && !st.lodges ? 'settled in the joint' : 'lodged'}: −${per} every wave`);
      }
      // (what the organ lost, which is what the records below keep and the end screens print as health: a breach
      // that costs more than it has left took what was left, and one landing after the last of it took nothing)
      const dmg = Math.min(organAid(s, harm), s.heartHp);
      s.heartHp = Math.max(0, s.heartHp - dmg);
      if (p.extra && s.duel) s.duel.overHarm = (s.duel.overHarm ?? 0) + dmg;
      s.stats.waveLoss[s.wave] = (s.stats.waveLoss[s.wave] ?? 0) + dmg;
      const entry = entryOf(p.vessel);
      s.leaks.byVessel[entry] = (s.leaks.byVessel[entry] ?? 0) + dmg;
      s.leaks.byType[p.type] = (s.leaks.byType[p.type] ?? 0) + dmg;
      s.stats.leaks = (s.stats.leaks ?? 0) + 1;
      const lb = (s.stats.leakBy ??= {}); lb[entry] = (lb[entry] ?? 0) + dmg;
      if (s.waveLog) s.waveLog.cost[entry] = (s.waveLog.cost[entry] ?? 0) + dmg;
      const wk = LEVELS[s.level].weakens;
      if (wk) for (const n of s.nodes) if (covers(n.vessel, p, siteById(n.site).stem)) { n.power = Math.max(wk.min, (n.power ?? 1) - wk.per); s.stats.minPower = Math.min(s.stats.minPower, n.power); }
      s.leaked++;
      s.heartKick = 1;
      breach(s, p.vessel, dmg / L.hp);
      strikeBack(s, p.vessel);
      // (for the drawing alone: the share of the organ's whole health it took, and what got through)
      s.rings.push({ x: HEART.x, y: HEART.y, r: Math.max(LEVELS[s.level].map.rx, LEVELS[s.level].map.ry) + 30, t: 0, dur: 0.6, kind: 'heart', w: dmg / L.hp, ptype: p.type });
      // a duel's pincer: breaches up two vessels at once overwhelm the organ (attackCombos.ts)
      if (s.duel && duelHooks.breach && s.heartHp > 0) { const extra = duelHooks.breach(s, entry); if (extra > 0) { s.heartHp = Math.max(0, s.heartHp - extra); s.stats.waveLoss[s.wave] = (s.stats.waveLoss[s.wave] ?? 0) + extra; } }
      s.floaters.push({ x: HEART.x, y: HEART.y, organ: true, text: dmg < harm && !dmg ? 'Absorbed by the reserve' : `−${dmg} ${LEVELS[s.level].organ.toLowerCase()} health`, t: 0, color: dmg ? '#c8202a' : '#8a5a12' });
    }
  }
  s.pathogens = s.pathogens.filter((p) => p.hp > 0);

  burstGallbladder(s);
  if (s.heartHp <= 0) { s.phase = 'defeat'; s.shots = []; return; }
  if (!s.spawns.length && !s.pathogens.length) { s.shots = []; endWave(s); }
}

/** How near (px) another pathogen must be to take an IgM hit's splash. */
export const SPLASH_RADIUS = 45;

// ── Lymph node health ──
/** Does this kind of pathogen damage lymph nodes? */
export const hurtsNodes = (t: PathogenType) => { const st = CONFIG.pathogens[t]; return !!(st.toxin || st.latches || st.tramples); };
/** Does this kind drain the nodes it passes (every virus does, a little)? */
export const drainsNodes = (t: PathogenType) => isVirus(t) && CONFIG.virusDrain.dps > 0;
/** Does this kind scrape the nodes it passes (every one that neither drains nor has a worse trick for them)? */
export const scrapesNodes = (t: PathogenType) => !isVirus(t) && !hurtsNodes(t) && CONFIG.nodeScrape.dps > 0;
/** Is this node inside a working interferon's field (and so shielded from viruses draining it)? */
export function nodeShielded(s: State, n: LymphNode): boolean {
  const site = siteById(n.site);
  return s.nodes.some((f) => f.type === 'ifn' && !f.off && dist(siteById(f.site), site) <= nodeRange(s, f));
}
/** A node's health left (out of `CONFIG.nodeHealth.max`). */
export const nodeHp = (n: LymphNode) => CONFIG.nodeHealth.max - (n.wear ?? 0);
/** Broken: no health left, silent until repaired. */
export const broken = (n: LymphNode) => nodeHp(n) <= 0;
/** Energy to repair a node to full between waves (0 if it is unharmed). */
export const repairPrice = (s: State, n: LymphNode) => (n.wear ? Math.max(1, Math.ceil(((n.wear ?? 0) / CONFIG.nodeHealth.max) * CONFIG.nodeHealth.repair * (CONFIG.nodes[n.type].cost + (LEVELS[s.level].handicap.nodeCost ?? 0)))) : 0);
export function repairCheck(s: State, site: string): { ok: boolean; reason: string } {
  const n = nodeAt(s, site);
  if (!n) return { ok: false, reason: 'No node here.' };
  if (s.phase !== 'prep') return { ok: false, reason: 'Repair nodes between waves.' };
  if (!n.wear) return { ok: false, reason: 'It is unharmed.' };
  const price = repairPrice(s, n);
  if (s.energy < price) return { ok: false, reason: `Needs ${price} energy (you have ${s.energy}).` };
  return { ok: true, reason: '' };
}
/** Repair a node to full health (between waves): returns the energy paid, or 0. */
export function repairNode(s: State, site: string): number {
  if (!repairCheck(s, site).ok) return 0;
  const n = nodeAt(s, site)!, price = repairPrice(s, n);
  s.energy -= price; delete n.wear; n.off = false;
  s.stats.repairs = (s.stats.repairs ?? 0) + 1;
  return price;
}
/** A pathogen takes `amount` of a node's health, for good; at none left the node breaks. */
function wearNode(s: State, n: LymphNode, amount: number) {
  if (broken(n) || amount <= 0) return;
  n.wear = Math.min(CONFIG.nodeHealth.max, (n.wear ?? 0) + amount);
  if (broken(n)) {
    const site = siteById(n.site);
    n.off = true;
    s.stats.nodesBroken = (s.stats.nodesBroken ?? 0) + 1;
    s.rings.push({ x: site.x, y: site.y, r: 46, t: 0, dur: 0.8, kind: 'knock' });
    s.floaters.push({ x: site.x, y: site.y - 34, text: 'Broken: repair it between waves', t: 0, color: INK_BROKEN, size: 17 });
    if (!s.stats.toldBroken) { s.stats.toldBroken = true; s.notices.push('A lymph node is broken: it stays silent until you repair it between waves (click it).'); }
  }
}
const INK_BROKEN = '#8a2a1a';
/** The two a split leaves walk almost in one place: each is drawn on a side of its own, so they are seen as two. */
function part(p: Pathogen, q: Pathogen) { p.apart = p.side < 0 ? -1 : 1; q.apart = p.apart === 1 ? -1 : 1; }
/** The node HIV would seize now: the nearest one guarding its vessel within its reach, neither held nor broken. */
export function latchTarget(s: State, p: Pathogen): LymphNode | null {
  const q = pathogenPos(p);
  let best: LymphNode | null = null, bd = CONFIG.pathogens[p.type].latches?.reach ?? -1;
  for (const n of s.nodes) { if (n.heldBy != null || broken(n)) continue; const site = siteById(n.site), d = Math.hypot(site.x - q.x, site.y - q.y); if (d <= bd && covers(n.vessel, p, site.stem)) { bd = d; best = n; } }
  return best;
}
/** The next node the flesh-eating strep will trample on its way, and how far off it is. */
export function trampleNext(s: State, p: Pathogen): { node: LymphNode; gap: number } | null {
  let node: LymphNode | null = null, gap = Infinity;
  if (CONFIG.pathogens[p.type].tramples) for (const n of s.nodes) {
    const site = siteById(n.site), d = site.at - p.s;
    if (d > 0 && d < gap && !broken(n) && !p.trampled?.includes(n.id) && covers(n.vessel, p, site.stem)) { node = n; gap = d; }
  }
  return node && { node, gap };
}
/** Pseudomonas' toxin wears down the nodes near it; HIV seizes the nearest node every few seconds; the flesh-eating
 *  strep tramples each node it passes; viruses drain and all others scrape those they pass. Then every node's silence is brought up to date. */
function hurtNodes(s: State, dt: number) {
  const VD = CONFIG.virusDrain, NS = CONFIG.nodeScrape;
  const at = s.pathogens.length ? s.nodes.map((n) => siteById(n.site)) : []; // where each stands, looked up once a step
  let guard: Map<number, boolean> | null = null; // which nodes an interferon shields, worked out once a step if needed
  for (const p of s.pathogens) {
    const st = CONFIG.pathogens[p.type], drains = drainsNodes(p.type), scrapes = !p.decoy && scrapesNodes(p.type);
    if (p.hp <= 0 || p.s <= 0 || hidden(s, p) || !(st.toxin || st.latches || st.tramples || drains || scrapes)) continue;
    const q = pathogenPos(p);
    if (drains) {
      guard ??= new Map(s.nodes.map((n) => [n.id, nodeShielded(s, n)]));
      for (const n of s.nodes) { if (guard.get(n.id)) continue; const site = siteById(n.site); if (Math.hypot(site.x - q.x, site.y - q.y) <= VD.reach) wearNode(s, n, VD.dps * dt); }
    }
    if (scrapes) for (let i = 0; i < at.length; i++) { const dx = at[i].x - q.x, dy = at[i].y - q.y; if (dx * dx + dy * dy <= NS.reach * NS.reach) wearNode(s, s.nodes[i], NS.dps * dt); }
    if (st.toxin) for (const n of s.nodes) { const site = siteById(n.site); if (Math.hypot(site.x - q.x, site.y - q.y) <= st.toxin.reach) wearNode(s, n, st.toxin.dps * dt); }
    if (st.latches) {
      p.latchT = (p.latchT ?? 1) - dt;
      if (p.latchT <= 0) {
        p.latchT += st.latches.every;
        const best = latchTarget(s, p);
        if (best) {
          // it holds one node at a time: the last one it seized fires again (its damage stays)
          for (const n of s.nodes) if (n.heldBy === p.id) delete n.heldBy;
          const site = siteById(best.site);
          best.heldBy = p.id; wearNode(s, best, st.latches.hit);
          s.rings.push({ x: site.x, y: site.y, r: 36, t: 0, dur: 0.7, kind: 'infect' });
          s.floaters.push({ x: site.x, y: site.y - 34, text: 'Seized', t: 0, color: '#5a2878', size: 17 });
        }
      }
    }
    if (st.tramples) for (const n of s.nodes) {
      const site = siteById(n.site);
      if ((p.trampled ??= []).includes(n.id) || !covers(n.vessel, p, site.stem) || p.s < site.at) continue;
      p.trampled.push(n.id); wearNode(s, n, st.tramples.hit); n.stunT = Math.max(n.stunT ?? 0, st.tramples.stun);
      s.rings.push({ x: site.x, y: site.y, r: 46, t: 0, dur: 0.8, kind: 'knock' });
      s.floaters.push({ x: site.x, y: site.y - 34, text: 'Trampled', t: 0, color: INK_BROKEN, size: 17 });
    }
  }
  for (const n of s.nodes) {
    if ((n.stunT ?? 0) > 0) n.stunT = Math.max(0, n.stunT! - dt);
    if (n.heldBy != null && !s.pathogens.some((p) => p.id === n.heldBy && p.hp > 0)) delete n.heldBy;
    n.off = !!n.knocked || broken(n) || n.heldBy != null || (n.stunT ?? 0) > 0;
  }
}

/** A pathogen got through along route v: a ripple down its last stretch and a fading trace there (several on the
 *  same route combine into one, its ripple running again), and the organ recoils away from where it came in. */
function breach(s: State, v: VesselId, share = 0) {
  const F = s.fx, have = F.breaches.find((b) => b.vessel === v);
  if (have) { have.t = 0; have.ripple = 0; have.n++; have.w = (have.w ?? 0) + share; }
  else F.breaches.push({ vessel: v, t: 0, dur: FX.breachTrace, ripple: 0, n: 1, w: share });
  const pts = VESSELS[v].pts, end = pts[pts.length - 1], before = pts[Math.max(0, pts.length - 2)];
  const dx = end.x - before.x, dy = end.y - before.y, k = Math.hypot(dx, dy) || 1;
  F.recoil = { dx: dx / k, dy: dy / k, t: 0 };
}

/** Cells sent up vessels walk out from the organ. A white cell stops to fight everything it touches (a hijacker
 *  gets inside it); a neutrophil engulfs the first bacterium it meets, and a basophil clings to the first pathogen it
 *  meets, each used up doing it. One that walks off the map's edge is gone. */
function moveCells(s: State, dt: number) {
  const WC = CONFIG.whiteCell, C = CONFIG.cells, slow = (hc(s).cellSpeed ?? 1) * (s.perks.cellSpeed ?? 1);
  for (const c of aliveCells(s)) {
    c.hit = Math.max(0, c.hit - dt);
    const k = pace(c.vessel);
    const mine = s.pathogens.filter((p) => p.hp > 0 && p.s > 0 && !hidden(s, p) && !CONFIG.pathogens[p.type].ignoresCells && covers(c.vessel, p));
    if (c.kind === 'white') {
      // (its reach along the route shrinks with the pace, as pathogens crowd closer on a straighter vessel)
      const near = mine.filter((p) => Math.abs(p.s - c.s) <= WC.attackRange * k);
      const hijacker = shielded(s, c) ? undefined : near.find((p) => CONFIG.pathogens[p.type].infects); // (interferon keeps it from being hijacked)
      if (hijacker) { infect(s, c, hijacker); continue; }
      if (near.length) {
        // a white cell fights everything it touches at once, and stands its ground while it does
        for (const p of near) {
          const was = p.hp > 0;
          hurt(s, p, WC.dps * cellBoost(s) * (1 - adaptation(s, 'cell')) * dt, false, 'cell');
          if (c.back && was && p.hp <= 0) s.stats.backKills = (s.stats.backKills ?? 0) + 1; // (one the spleen sent back)
        }
        const e = entryOf(c.vessel);
        if (!s.stats.cellHits.includes(e)) s.stats.cellHits.push(e);
        for (const p of near) { c.hp -= CONFIG.pathogens[p.type].contactDps * (LEVELS[s.level].damageMul?.[p.type] ?? 1) * dt; c.hit = 0.12; }
        if (c.hp <= 0) { const q = cellPos(c); s.rings.push({ x: q.x, y: q.y, r: 30, t: 0, dur: 0.6, kind: 'cellDown' }); s.floaters.push({ x: q.x, y: q.y - 24, text: 'White cell lost', t: 0, color: '#c8402a' }); loseCell(s, c); }
        continue;
      }
      c.s -= WC.speed * slow * k * dt;
    } else {
      const conf = C[c.kind];
      if (c.kind === 'lymphocyte' && !c.primed && fieldAt(s, cellPos(c))) { c.primed = true; c.left = (c.left ?? 1) + CONFIG.synergy.antiviral.primed; }
      const want = c.kind === 'neutrophil' ? mine.filter((p) => isBacterium(p.type)) : c.kind === 'lymphocyte' ? mine.filter((p) => isVirus(p.type)) : mine.filter((p) => !p.marked);
      const hit = want.filter((p) => Math.abs(p.s - c.s) <= conf.trigger * k).sort((a, b) => b.s - a.s)[0];
      if (hit) {
        if (c.kind === 'neutrophil') engulf(s, c, hit); else if (c.kind === 'lymphocyte') killVirus(s, c, hit); else attach(s, c, hit);
        continue;
      }
      c.s -= conf.speed * slow * k * dt;
    }
    if (c.s <= 0) c.hp = 0; // off the map's edge
  }
  s.cells = s.cells.filter((c) => c.hp > 0 && !c.infected);
}

/** A neutrophil engulfs a bacterium: it is destroyed (a boss loses a share of its full health, and a walled one's wall
 *  breaks), and the neutrophil dies doing it. */
function engulf(s: State, c: WhiteCell, p: Pathogen) {
  const q = cellPos(c), tq = pathogenPos(p), boss = !!CONFIG.pathogens[p.type].boss, N = CONFIG.cells.neutrophil;
  // (TB's waxy wall halves the harm: one takes half its full health, and survives it if it had more)
  const waxy = CONFIG.pathogens[p.type].taxon?.species === 'mtb', harm = boss ? p.maxHp * N.bossShare : p.hp / (p.marked ? CONFIG.cells.basophil.factor : 1);
  const slips = waxy && !boss && p.hp > p.maxHp * N.tbFactor;
  // the neutrophil's outline wraps round its target (the drawing shows it); its chime still sounds
  s.fx.engulfs.push({ pid: p.id, type: p.type, x: tq.x, y: tq.y, angle: tq.angle, boss, t: 0, dur: boss || slips ? FX.engulfBoss : FX.engulf, ...(slips ? { slips } : {}) });
  s.rings.push({ x: q.x, y: q.y, r: 0, t: 0, dur: 0.5, kind: 'engulf' }); // (heard, not drawn: the wrap is the picture)
  if (boss) s.rings.push({ x: tq.x, y: tq.y, r: 46, t: 0, dur: 0.9, kind: 'struck' });
  const wall = CONFIG.pathogens[p.type].walled;
  if (wall && (p.wallHits ?? 0) < wall.hits) { p.wallHits = wall.hits; wallBroken(s, p); }
  // a capsule: it slips the neutrophil's grip, unless an IgA has coated it (or bacteria round it): then the net is cast
  if (p.capsule && !c.nets && !netSprung(s, p)) {
    hurt(s, p, (p.maxHp * CONFIG.capsules.grip) / soakOf(s), false, 'pulse');
    c.left = (c.left ?? s.perks.neutroEats ?? 1) - 1; if (c.left <= 0) c.hp = 0;
    s.floaters.push({ x: q.x, y: q.y - 30, text: p.hp > 0 ? 'Slips off the capsule: coat it with IgA' : 'Engulfed', t: 0, color: '#1e5a78', size: 16 });
    return;
  }
  const wrapped = !!p.capsule; openCapsule(s, p);
  if (waxy) hurt(s, p, (boss ? harm : p.maxHp) * N.tbFactor, false, 'pulse');
  else hurt(s, p, harm, false, 'pulse');
  if (p.hp > 0 && !boss && !waxy) p.hp = 0; // (whatever shrugs off part of a hit is still engulfed whole)
  // an immune net: the IgA-slowed bacteria round it are swept up too, free
  if (!boss && netAfterEngulf(s, c, p, (o) => {
    const oq = pathogenPos(o), ox = CONFIG.pathogens[o.type].taxon?.species === 'mtb';
    openCapsule(s, o);
    s.fx.engulfs.push({ pid: o.id, type: o.type, x: oq.x, y: oq.y, angle: oq.angle, boss: false, t: 0, dur: FX.engulf });
    hurt(s, o, ox ? o.maxHp * N.tbFactor : o.hp, false, 'pulse');
    if (o.hp > 0 && !ox) o.hp = 0;
  }, wrapped || !!c.nets) && (c.nets = (c.nets ?? 0) + 1) < CONFIG.synergy.net.casts) { s.floaters.push({ x: q.x, y: q.y - 30, text: 'Engulfed', t: 0, color: '#1e5a78', size: 16 }); return; } // (a net cast does not use it up, until its last)
  // (the shop's hungry neutrophils engulf more than one before they die)
  c.left = (c.left ?? s.perks.neutroEats ?? 1) - 1;
  if (c.left <= 0) c.hp = 0;
  s.floaters.push({ x: q.x, y: q.y - 30, text: boss ? 'Gripped: it pulls free' : p.hp > 0 ? 'Waxy wall: half harm, it pulls free' : 'Engulfed', t: 0, color: '#1e5a78', size: 16 });
}

/** A lymphocyte kills a virus (a boss virus loses a share of its full health): one of its kills, and when it has none
 *  left it dies. */
function killVirus(s: State, c: WhiteCell, p: Pathogen) {
  const tq = pathogenPos(p), boss = !!CONFIG.pathogens[p.type].boss;
  s.rings.push({ x: tq.x, y: tq.y, r: boss ? 46 : 22, t: 0, dur: 0.8, kind: 'struck' });
  const primed = !!c.primed || fieldAt(s, tq);
  hurt(s, p, boss ? p.maxHp * CONFIG.cells.lymphocyte.bossShare : p.hp / (p.marked ? CONFIG.cells.basophil.factor : 1), false, 'cell');
  if (p.hp > 0 && !boss) p.hp = 0;
  if (p.hp <= 0) onLymphoKill(s, p, primed); // in an interferon field, the kill ripples on
  c.left = (c.left ?? 1) - 1;
  if (c.left <= 0) { c.hp = 0; const q = cellPos(c); s.rings.push({ x: q.x, y: q.y, r: 26, t: 0, dur: 0.6, kind: 'sacrifice' }); }
}

/** A basophil clings to a pathogen: from now on everything does it more damage. The basophil is used up. */
function attach(s: State, c: WhiteCell, p: Pathogen) {
  p.marked = true;
  c.hp = 0;
  const q = pathogenPos(p);
  s.rings.push({ x: q.x, y: q.y, r: CONFIG.pathogens[p.type].boss ? 50 : 26, t: 0, dur: 0.7, kind: 'baso' });
  s.floaters.push({ x: q.x, y: q.y - 34, text: `Marked: ×${CONFIG.cells.basophil.factor} damage`, t: 0, color: '#3a2a8a', size: 16 });
}

/** A jumping virus's one jump: to a route of another vessel (chosen with the game's random source), as far along. */
function jump(s: State, p: Pathogen) {
  p.jumped = true;
  const L = CONFIG.placement.leap, to = p.s + L.ahead, ahead = pointAt(VESSELS[p.vessel], p.s + L.ahead / 2);
  // a crowd of nodes over the stretch ahead: it may leap on past that much of it (never far into the organ's last stretch)
  if (!s.attack && to <= alongOwn(p.vessel, L.limit) && s.nodes.filter((n) => !n.off && dist(siteById(n.site), ahead) <= nodeRange(s, n)).length >= L.crowd && rand(s) < L.chance) { p.leap = { t: L.warn, vessel: p.vessel, s: to }; return; }
  const others = VESSEL_IDS.filter((r) => entryOf(r) !== entryOf(p.vessel));
  if (!others.length) return;
  const share = ownShare(p.vessel, p.s), r = others[Math.floor(rand(s) * others.length)];
  p.leap = { t: L.warn, vessel: r, s: Math.max(0, alongOwn(r, share)) };
}
/** It lands where it was seen to be going. */
function land(s: State, p: Pathogen) {
  const from = pathogenPos(p), L = p.leap!; delete p.leap;
  p.vessel = L.vessel; p.s = L.s; p.committed = p.s >= forkAt(L.vessel);
  const to = pathogenPos(p);
  s.rings.push({ x: from.x, y: from.y, r: 22, t: 0, dur: 0.4, kind: 'cancel' }, { x: to.x, y: to.y, r: 28, t: 0, dur: 0.5, kind: 'jump' });
  s.floaters.push({ x: to.x, y: to.y - 26, text: 'Jumped!', t: 0, color: '#8a2ab8', size: 16 });
}

const ACROSS = 'Burrowed across!';
/** A burrowing boss surfaces in a neighbouring vessel (the next one round, as they enter the map), as far along it. */
function burrowAcross(s: State, p: Pathogen) {
  const e = entryOf(p.vessel), i = ENTRY_IDS.indexOf(e);
  if (ENTRY_IDS.length < 2) return;
  const next = ENTRY_IDS[(i + (rand(s) < 0.5 ? 1 : ENTRY_IDS.length - 1)) % ENTRY_IDS.length];
  const from = pathogenPos(p), share = ownShare(p.vessel, p.s), r = routesOf(next)[Math.floor(rand(s) * routesOf(next).length)];
  p.vessel = r; p.s = Math.max(0, alongOwn(r, share)); p.committed = p.s >= forkAt(r);
  const to = pathogenPos(p);
  s.rings.push({ x: from.x, y: from.y, r: 30, t: 0, dur: 0.5, kind: 'cancel' }, { x: to.x, y: to.y, r: 40, t: 0, dur: 0.6, kind: 'jump' });
  // (a swarm goes down as one: said once; over a boss clear of its ring)
  if (!s.floaters.some((f) => f.text === ACROSS && f.t < 1)) s.floaters.push({ x: to.x, y: to.y - (CONFIG.pathogens[p.type].boss ? 78 : 40), text: ACROSS, t: 0, color: '#6a2a1a', size: 20 });
}

/** An undecided pathogen reaches its vessel's fork: the vessel's pathogens take its branches in turn, first branch
 *  first. */
function chooseBranch(s: State, p: Pathogen) {
  const entry = entryOf(p.vessel), [a, b] = routesOf(entry);
  const n = s.forkFlip[entry] ?? 0; p.vessel = n % 2 ? b : a; s.forkFlip[entry] = n + 1;
  p.committed = true;
}

/** The wave is cleared: cells still out are gone, nodes age (IgE burns out), lodged infection costs health, gold
 *  is earned, and the next build phase begins (or the organ is won). */
function endWave(s: State) {
  // the emergency response is owed for where this wave left the organ, before anything grows back: the breach that
  // took it to a third can be the very one that ended the wave (not after the last wave: nothing is left to spend it on)
  if (s.wave < totalWaves(s)) rally(s);
  // the rare words a wave can earn: none lost and three or more combinations, or cleared at critical health
  { const lost = s.stats.waveLoss[s.wave] ?? 0, crit = s.heartHp / LEVELS[s.level].hp < CONFIG.vitals.bands[3];
    if (!lost && (s.wt?.combos ?? 0) >= 3) announce(s, 'Perfect Immune Response', true, true);
    else if (crit && s.heartHp > 0) announce(s, 'Against All Odds', true, true); }
  s.cells = [];
  s.abx = null;
  // every node has fought one more wave; IgE nodes burn out after their last
  for (const n of s.nodes) n.wavesFought++;
  Place.mature(s); s.troubles = [];
  for (const n of s.nodes.filter((x) => x.type === 'ige' && x.wavesFought >= igeLife(s, x))) {
    const site = siteById(n.site);
    s.spent.push({ site: n.site, at: { x: site.x, y: site.y } });
    s.rings.push({ x: site.x, y: site.y, r: 46, t: 0, dur: 0.7, kind: 'pop' });
    s.floaters.push({ x: site.x, y: site.y - 34, text: 'IgE spent', t: 0, color: '#6a1e4a' });
  }
  s.nodes = s.nodes.filter((x) => !s.spent.some((sp) => sp.site === x.site));
  // what is lodged in the organ costs it health at the end of every wave
  const lodgedCost = lodgeCost(s);
  if (lodgedCost) {
    // (the records keep what the organ lost: no more than it had, shared out among the kinds in their order)
    let left = Math.min(lodgedCost, s.heartHp);
    s.heartHp -= left;
    s.stats.waveLoss[s.wave] = (s.stats.waveLoss[s.wave] ?? 0) + left;
    for (const [t, n] of Object.entries(s.lodged) as [PathogenType, number][]) { const took = Math.min(n * lodgePer(s.level, t), left); left -= took; s.leaks.byType[t] = (s.leaks.byType[t] ?? 0) + took; }
    s.notices.push(`−${lodgedCost}: infection lodged in the ${LEVELS[s.level].organ.toLowerCase()}`);
    s.heartKick = 1;
    if (s.heartHp <= 0) { s.phase = 'defeat'; return; }
    rally(s);
  }
  // every wave cleared earns gold, paid when the organ ends, won or lost
  s.goldEarned += waveGold(s);
  // the wave's summary and the distinctions it earned (each pays a little energy, up to a cap: a retried wave starts
  // from its build phase's save, so nothing can be farmed)
  const loss = s.stats.waveLoss[s.wave] ?? 0, t = s.wt, Ld = LEVELS[s.level];
  const earned = t ? distinctionsOf(t, loss, s.heartHp, Ld.hp) : [];
  const last = s.wave >= totalWaves(s);
  const prize = last ? 0 : Math.min(CONFIG.distinctions.maxEnergy, earned.length * CONFIG.distinctions.energy);
  if (t) {
    const top = Object.entries(t.byNode).sort((a, b) => b[1] - a[1])[0], node = top ? s.nodes.find((n) => n.id === Number(top[0])) : undefined;
    const cellKills = t.byMethod.cell ?? 0;
    const best = cellKills > (top?.[1] ?? 0) ? undefined : node;
    const mvp = cellKills > (top?.[1] ?? 0) ? `White cells (${cellKills})` : node ? `${fullNameOf(node)} by the ${(entryDef(entryOf(node.vessel))?.name ?? 'vessel').toLowerCase()} (${top![1]})` : null;
    if (best) best.mvp = (best.mvp ?? 0) + 1;
    s.lastSummary = { wave: s.wave, kills: t.kills, loss, mvp, energy: last ? 0 : Math.round(CONFIG.waveClearEnergy(s.wave) * income(s)), bonus: prize, distinctions: earned, ...(best ? { mvpNode: { type: best.type, level: nodeLevel(best), kills: top![1], site: best.site } } : {}) };
  }
  s.wt = undefined;
  if (last) { s.phase = 'victory'; return; }
  const bonus = Math.round(CONFIG.waveClearEnergy(s.wave) * income(s));
  s.energy += bonus + prize;
  s.discountUsed = false;
  const L = LEVELS[s.level];
  let regen = L.regenPerWave ? Math.min(L.regenPerWave, L.hp - s.heartHp) : 0;
  s.heartHp += regen;
  // the laboratory's tissue repair: after a wave in which the organ lost nothing, 1 health back, while repairs are left
  if (s.aid?.mend && !loss && s.heartHp < L.hp) { s.aid.mend -= 1; if (!s.aid.mend) delete s.aid.mend; s.heartHp += 1; regen += 1; s.stats.mended = (s.stats.mended ?? 0) + 1; }
  if (regen > 0 && s.lastSummary) s.lastSummary.regrown = regen;
  s.wave += 1;
  // the wave is over: a node knocked out, trampled or seized in it is itself again at once (it was reset only as the
  // next wave began, so it stood greyed through the whole build); a broken one stays out until it is repaired
  for (const n of s.nodes) { n.knocked = false; delete n.heldBy; n.stunT = 0; n.off = broken(n); }
  s.phase = 'prep'; s.masts = [];
  s.wounds = woundsFor(s);
  s.event = null;
  if (experiments.research && !s.daily) s.offer = offerFor(s);

}

/** Gold for one wave cleared here: endless pays a little a wave; a campaign organ more, the later the organ. */
export const waveGold = (s: State) => Math.round((s.endless ? CONFIG.endless.goldPerWave : CONFIG.goldPerWave.base + CONFIG.goldPerWave.perOrgan * s.level) * diffOf(s.perks).gold);

/** Health the lodged infections take at each wave's end. */
/** What one lodged pathogen of a kind costs at every wave's end here: its own lodging, or the knee's septic joint (any
 *  bacterium but a boss). 0 if it doesn't lodge here. */
export function lodgePer(level: number, t: PathogenType): number {
  const st = CONFIG.pathogens[t], L = LEVELS[level];
  if (st.lodges && (!st.lodges.only || st.lodges.only === L.id)) return st.lodges.perWave;
  return L.septic && st.taxon && !st.boss ? L.septic.perWave : 0;
}
export const lodgeCost = (s: State) => (Object.entries(s.lodged) as [PathogenType, number][]).reduce((a, [t, n]) => a + n * lodgePer(s.level, t), 0);


export { HEART, NODE_TYPES };
