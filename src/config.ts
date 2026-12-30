import type { BossAttack } from './bossAi';
// ─────────────────────────────────────────────────────────────────────────────
//  DEFEND THE HEART · tuning. Every number that shapes play lives here,
//  shared rules first, then one entry per organ level.
// ─────────────────────────────────────────────────────────────────────────────

/** Vessel ids are per level ('left', 'portal', 'lowerLeft' …). */
export type VesselId = string;
/** The named bacteria. */
export type BacteriumType = 'saureus' | 'spneumo' | 'listeria' | 'nmening' | 'ecoli' | 'kpneumo' | 'mtb' | 'hpylori' | 'salmonella' | 'spyogenes' | 'paeruginosa' | 'chlamydia';
export const BACTERIA: BacteriumType[] = ['saureus', 'spneumo', 'listeria', 'nmening', 'ecoli', 'kpneumo', 'mtb', 'hpylori', 'salmonella', 'spyogenes', 'paeruginosa', 'chlamydia'];
export type PathogenType = BacteriumType | 'virus' | 'hijacker' | 'jumper' | 'infected' | BossType;
/** A bacterium's taxonomy: Gram stain, shape and species (IgG recognises the species; antibiotics the stain). */
export interface Taxon { gram: '+' | '-'; shape: 'coccus' | 'rod'; species: BacteriumType }
/** One boss per organ, met in that organ's last wave. */
export type BossType = 'colony' | 'flu' | 'meningo' | 'hepatitis' | 'sepsis' | 'plasmodium' | 'granuloma' | 'burrower' | 'hiv' | 'necrotizer' | 'herpes' | ArchetypeType;
/** The seven boss archetypes and the final boss (bossAi.ts): endless only, at random, the final boss every few stages. */
export type ArchetypeType = 'superbug' | 'trojan' | 'biofilm' | 'fluke' | 'mimic' | 'plague' | 'storm' | 'pandemic';
export type NodeType = 'igm' | 'igg' | 'iga' | 'ige' | 'ifn' | 'cmp' | 'igd';
/** The two local antibiotics. */
export type Drug = 'vanco' | 'genta';
export const DRUGS: Drug[] = ['vanco', 'genta'];

export interface PathogenStats {
  name: string;
  /** Its everyday name, where it has one ("Staph"), shown before the Latin. */
  common?: string;
  plural: string;
  hp: number;
  /** Map units per second, carried with the blood flow towards the heart. */
  speed: number;
  /** Bacteria (and bacterial bosses): what an IgG antibody can match. Absent for viruses and infected cells. */
  taxon?: Taxon;
  /** Short line for the panel, e.g. "Gram+ coccus". */
  short?: string;
  /** Heart health lost when it reaches the heart. */
  heartDamage: number;
  /** Damage per second dealt to a white cell in contact. */
  contactDps: number;
  /** Energy earned for destroying it. */
  bounty: number;
  /** Hijacker viruses enter a white cell they touch and turn it into an infected cell. */
  infects?: boolean;
  // ── Boss traits ──
  boss?: boolean;
  /** Found only in this organ (by id): it never comes anywhere else, endless and attack mode included. */
  onlyIn?: string;
  /** The final boss: never one of endless's random bosses; it comes every `CONFIG.finalBoss.every` stages instead. */
  final?: boolean;
  /** Adapts (bossAi.ts): every `step` of its full health one kind of attacker does to it, that kind does `per` less, down
   *  to `min`. */
  adapts?: { step: number; per: number; min: number };
  /** Comes disguised as a red blood cell: nodes cannot see it until it is `at` of the way along, or a cell or anything
   *  else hurts it; then it bursts out `spill`. */
  disguise?: { at: number; spill: { type: PathogenType; count: number; hpFactor: number } };
  /** A biofilm shield of `share` of its full health that takes damage first, regrown at `regrow` of it a second once
   *  `delay` s have passed without a hit. */
  shield?: { share: number; regrow: number; delay: number };
  /** Feeds on your energy: `amount` every `every` s while it lives; kill it and you take back `refund` times that. */
  steals?: { every: number; amount: number; refund: number };
  /** Rallies the pathogens within `radius` (not itself): they take `guard` of the damage and move `speed` times as fast. */
  rallies?: { radius: number; guard: number; speed: number };
  /** Inflames: while it lives, immune activation rises `rate` a second (synergy.ts), towards a cytokine storm. */
  inflames?: { rate: number };
  /** One line for the panel. */
  blurb?: string;
  /** On death, breaks into this many of that pathogen. */
  splitInto?: { type: PathogenType; count: number; hpFactor?: number };
  /** Releases one of these every `every` seconds as it travels. */
  sheds?: { type: PathogenType; every: number };
  /** Health regained per second. */
  regen?: number;
  /** IgA cannot slow it. */
  slowImmune?: boolean;
  /** Infects every white cell it touches and keeps going. */
  infectsMany?: boolean;
  /** Hides inside a red blood cell for `for` seconds in every `every`: nothing can target or hit it then. */
  hides?: { every: number; for: number };
  /** Walled in: takes only `factor` of any damage until antibodies have struck it `hits` times (a neutrophil breaks it at once). */
  walled?: { hits: number; factor: number };
  /** Burrows into the lining for `for` seconds in every `every`: nothing can target or hit it then, and it
   *  tunnels on at ×`speed`. */
  burrows?: { every: number; for: number; speed: number };
  /** Stomach acid does not harm it: it feeds on it, regaining that much health instead. */
  acidProof?: boolean;
  /** White cells can't touch it (nor it them): neither white cells, neutrophils nor basophils touch it. */
  ignoresCells?: boolean;
  /** Damages lymph nodes (for good: a node's health only comes back with a paid repair between waves). `toxin`: wears
   *  down every node within `reach` of it, `dps` a second. `latches`: every `every` s it seizes the nearest node guarding
   *  its vessel within `reach` (taking `hit` of its health), which stays silent while it lives. `tramples`: each node it passes on its
   *  route takes `hit` and is knocked out for `stun` s. */
  toxin?: { dps: number; reach: number };
  latches?: { every: number; hit: number; reach: number };
  tramples?: { hit: number; stun: number };
  /** Frenzy: every antibody strike makes it this much faster (a share of its speed), up to `max` times its speed. */
  frenzy?: { per: number; max: number };
  /** Goes dormant the first `times` times its health falls to half: out of reach for `for` seconds, regaining `heal`
   *  of its full health. */
  dormant?: { times: number; for: number; heal: number };
  /** A later boss's second phase, once, when its health first falls to `CONFIG.bossPhase.at`: it moves `speed` times
   *  as fast, and/or `spill` pathogens break off it (at `hpFactor` of their health). `text` is what the player is told. */
  phase2?: { text: string; speed?: number; spill?: { type: PathogenType; count: number; hpFactor: number } };
  /** Jumps once to another vessel (one not of its own fork) when it is `at` of the way along its route, landing as far
   *  along the new one. */
  jumps?: { at: number };
  /** Lodges in the organ when it reaches it: from then on, every wave's end costs `perWave` organ health for each one
   *  lodged, until the organ ends. `only`: just on that organ; `cancer`: drawn as a small cancer on the organ. */
  lodges?: { perWave: number; only?: OrganKind; cancer?: boolean };
  /** Its own trick, in a few words for the panel, the inspector and the Field Guide. */
  ability?: string;
  /** Shrugs off part of the harm from these: the multiplier on damage from that node type, white cells, or antibiotics. */
  resists?: Partial<Record<NodeType | 'cell' | 'abx', number>>;
  /** Divides once, `after` seconds out on the vessel: a daughter at `hp` of its full health appears just behind it. */
  divides?: { after: number; hp: number };
  /** The first antibody strike sends it sprinting: ×`factor` speed for `for` seconds. */
  sprint?: { factor: number; for: number };
  /** Pairs: when one dies, the nearest of its kind within `reach` surges at ×`factor` speed for `for` seconds. */
  partners?: { reach: number; factor: number; for: number };
  /** Blebs: it carries a decoy bleb (one at a time, regrown `every` seconds after one is used) that soaks up the next
   *  antibody strike whole. */
  blebs?: { every: number };
}

/** The four difficulty modes, chosen for a career: pathogen health, how many come, energy and gold, as multipliers. */
export type Difficulty = 'easy' | 'normal' | 'hard' | 'brutal';
export const DIFFICULTIES: Difficulty[] = ['easy', 'normal', 'hard', 'brutal'];

export interface NodeStats {
  name: string;
  short: string;
  /** Its job in a word or two, for players who don't know their immunoglobulins: "guardian". */
  role: string;
  /** The first organ (by its place) it can be built on, in the career and the daily (absent: from the start; endless has
   *  them all). */
  from?: number;
  /** How it works, if not by firing antibodies: a `field` (interferon) acts on everything in reach every moment; a
   *  `support` (IgD) fires nothing and strengthens the nodes near it. */
  kind?: 'field' | 'support';
  cost: number;
  /** Damage per antibody (IgG: before its match multiplier). */
  damage: number;
  cooldown: number;
  range: number;
  shotSpeed: number;
  /** IgA: target speed multiplied by this for a while. */
  slow?: number;
  slowSeconds?: number;
  /** IgE: the node bursts after this many cleared waves, freeing its site. */
  burnsOutAfter?: number;
  blurb: string;
}

/** The special places beside a vessel: what each gives is CONFIG.placement.special. */
export type SpecialKind = 'junction' | 'reservoir' | 'germinal' | 'network' | 'niche';
export interface WaveGroup { type: PathogenType; vessel: VesselId; count: number; start: number; interval: number }
export interface WaveDef { title: string; hint: string; groups: WaveGroup[] }

export const CONFIG = {
  /** Energy for a cleared wave (energy pays for lymph nodes). */
  waveClearEnergy: (wave: number) => 40 + 4 * wave,
  /** A cleared wave's distinctions (flawless, chain reaction …): energy for each, and the most a wave can earn. */
  distinctions: { energy: 5, maxEnergy: 10 },
  /** Energy income ramps gently through an organ: kills and the wave-clear bonus in wave `w` pay
   *  (1 + `taper` × `pivot`) / (1 + `taper` × (w − 1)) of the organ's income: more early, less late, even at wave
   *  `pivot` + 1. Later waves bring more pathogens with bigger bounties, so without it energy piled up towards the boss. */
  incomeRamp: { taper: 0.1, pivot: 2 },
  /** A duel is one wave, and both sides' energy and outbreaks were balanced on the incomes of before the tighter economy
   *  (2026-12-26): it keeps them. `ramp`: what a first wave paid; `organs`: the ones whose income has changed since. */
  duelIncome: { ramp: 1.7, organs: { heart: 0.79, lungs: 1.45 } as Record<string, number> },

  vesselRestWidth: 30,

  /** Where nodes may stand and what it does to them (src/placement.ts): every number of it is here. Lengths are map
   *  px; a node counts as a disc of `nodeDiameter`, whatever its picture or its form. */
  placement: {
    /** The rules' own number: raised when they change shape (a replay's stamp is taken from all of CONFIG). */
    version: 1,
    nodeDiameter: 60,
    /** The least distance between two nodes, in diameters. */
    spacing: 1.7, // (1.3 until 2026-12-27: evolved nodes ran into one another)
    /** How far from a vessel's middle a node stands: the first of these with room (nearer only where there is none further back). */
    offsets: [66, 74, 60, 52],
    /** How near the pointer (or a finger) must be to a wall for a node to snap to it. */
    snap: 140, snapTouch: 190, // (90 and 130 until 2026-12-27)
    /** Room kept clear: from any lumen's middle, the organ's edge, the map's edge, and where a vessel enters and ends. */
    clear: { lumen: 46, organ: 34, edge: 46, entry: 90, end: 46 },
    /** Vascular overload: this many nodes on one vessel bring this many percent more pathogens up it (never added up). */
    overload: [{ from: 5, pct: 10 }, { from: 9, pct: 20 }],
    /** Immune congestion: nodes within `radius` diameters of a node (itself counted), and the share of its strength left. */
    congestion: { radius: 3, steps: [{ from: 4, share: 0.85 }, { from: 5, share: 0.7 }, { from: 6, share: 0.55 }] },
    /** Moving a node between waves: a share of what its kind costs to build. */
    moveCost: 0.2,
    /** The special places: how near one a node must stand, and what each gives. */
    special: { reach: 34, junction: { rate: 1.15 }, reservoir: { damage: 1.2 }, germinal: { perWave: 0.25, most: 0.5 }, network: { range: 1.15 }, niche: { cost: 0.8 } },
    /** The vessels' own shape: slowing works this much better where one is narrow; pathogens go this much faster where one is wide. */
    narrow: 1.1, dilated: 1.1,
    /** The organ in danger: at this share of its health or less, nodes this near it hit this much harder. */
    lastStand: { health: 0.25, near: 170, damage: 1.1 },
    /** Passing troubles: the reach of each, its seconds of warning, how long it lasts, and the strength left to nodes in it. */
    inflamed: { reach: 150, warn: 4, lasts: 8, share: 0.8, fromWave: 3 },
    biofilm: { reach: 120, warn: 1.5, lasts: 7, every: 14, share: 0.8 },
    storm: { warn: 2, lasts: 4, every: 12, crowd: 4, share: 0.75 },
    /** A hijacker at a crowd of nodes: it marks one for `warn` s, then stuns it; not the same node again for `rest` s, nor any for `every` s. */
    hijack: { crowd: 4, reach: 120, warn: 1.4, stun: 2.5, rest: 12, every: 4 },
    /** A jumping virus crouches this long before it leaps; past `crowd` nodes ahead it may leap this far on instead, never beyond `limit` of the way in. */
    leap: { warn: 0.6, crowd: 3, ahead: 170, chance: 0.5, limit: 0.75 },
    /** Limits on what adds up: passing troubles, wear and congestion together leave at least `floor` of a node's
     *  strength; support, place and last stand together add at most up to `bonus`. */
    limits: { floor: 0.4, bonus: 2 },
    /** Each organ's special places (a share of the way along the organ's own stretch, and the side), its narrow and wide
     *  stretches, and whether its vessels inflame. */
    organs: {
      liver: { special: [['reservoir', 'arteryLower', 0.3, 1], ['junction', 'upperLeft', 0.4, -1], ['network', 'lowerRight', 0.35, 1]] },
      kidney: { special: [['junction', 'leftUpper', 0.35, 1], ['niche', 'rightUpper', 0.35, -1]], shape: [['narrow', 'leftUpper', 0.2, 0.45], ['narrow', 'rightUpper', 0.2, 0.45]] },
      spleen: { special: [['germinal', 'leftUpper', 0.3, -1], ['junction', 'lowerRightInner', 0.3, 1], ['network', 'upperLeft', 0.35, 1]], shape: [['dilated', 'rightUpper', 0.2, 0.45]] },
      marrow: { special: [['niche', 'topMid', 0.35, 1], ['reservoir', 'bottomMid', 0.35, -1]], shape: [['narrow', 'topLeftOuter', 0.15, 0.4]] },
      stomach: { special: [['reservoir', 'right', 0.3, 1], ['junction', 'leftLower', 0.3, -1], ['niche', 'top', 0.4, 1]], shape: [['dilated', 'leftLower', 0.15, 0.4]], inflames: true },
      lymphnode: { special: [['germinal', 'top', 0.35, 1], ['network', 'leftUpper', 0.3, 1], ['junction', 'rightUpper', 0.3, -1], ['reservoir', 'bottomRight', 0.4, 1]] },
      skin: { special: [['network', 'topMid', 0.35, 1], ['niche', 'bottomMid', 0.35, -1]], shape: [['narrow', 'leftUpper', 0.2, 0.45], ['dilated', 'bottomMid', 0.2, 0.5]], inflames: true },
      knee: { special: [['junction', 'leftUpper', 0.4, 1], ['reservoir', 'lowerRightUpper', 0.35, -1]], shape: [['narrow', 'upperRightInner', 0.2, 0.45], ['dilated', 'leftUpper', 0.15, 0.4]], inflames: true },
      eye: { special: [['germinal', 'topLeftInner', 0.3, 1], ['network', 'topRightInner', 0.3, -1], ['reservoir', 'leftLower', 0.35, 1], ['niche', 'bottomRight', 0.4, 1]], shape: [['narrow', 'leftLower', 0.2, 0.45], ['dilated', 'rightUpper', 0.2, 0.45]], inflames: true },
    } as Record<string, { special?: [SpecialKind, string, number, 1 | -1][]; shape?: ['narrow' | 'dilated', string, number, number][]; inflames?: boolean }>,
  },

  nodes: {
    igm: { name: 'IgM lymph node', short: 'IgM', role: 'guardian', cost: 70, damage: 10, cooldown: 0.9, range: 180, shotSpeed: 520, blurb: 'The all-rounder: steady hits on any pathogen, bacteria and viruses alike.' },
    igg: { name: 'IgG lymph node', short: 'IgG', role: 'sniper', cost: 45, damage: 10, cooldown: 0.8, range: 180, shotSpeed: 560,
      blurb: 'Cheap and aimed at one bacterium you pick: double damage on it, but half on every other bacterium and almost nothing on viruses.' },
    iga: { name: 'IgA lymph node', short: 'IgA', role: 'binder', cost: 40, damage: 4.2, cooldown: 0.7, range: 180, shotSpeed: 560, slow: 0.55, slowSeconds: 2.2, blurb: 'The cheapest: quick, light hits that slow whatever they strike (it splits later, too), buying your other nodes time. Good against fast viruses.' },
    ige: { name: 'IgE lymph node', short: 'IgE', role: 'heavy hitter', cost: 80, damage: 20, cooldown: 0.9, range: 234, shotSpeed: 440, burnsOutAfter: 2,
      blurb: 'The heavy hitter: double damage and the longest reach, but it burns out after two waves.' },
    // ── the newer three, unlocked one an organ from the lungs: complement first (the pair for capsules that needs no cell), then interferon, IgD ──
    ifn: { name: 'Interferon node', short: 'Interferon', role: 'antiviral', from: 2, kind: 'field', cost: 55, damage: 4.8, cooldown: 1, range: 155, shotSpeed: 1,
      blurb: 'Fires nothing: a field. Viruses in it slow to 60%, the leading two lose 4.8 health a second, white cells in it cannot be hijacked, and nodes in it are shielded from viruses. Bacteria in it only slow a little, to 85%.' },
    cmp: { name: 'Complement node', short: 'Complement', role: 'weakener', from: 1, cost: 50, damage: 3, cooldown: 0.6, range: 180, shotSpeed: 600,
      blurb: 'Barely hurts on its own: each hit marks its target (up to 4 marks, lasting 3 s from the latest), and every mark makes everything hurt it 30% more if it is a thin-walled bacterium, 15% if thick-walled, 10% a virus. Build it beside your heavy hitters.' },
    igd: { name: 'IgD lymph node', short: 'IgD', role: 'booster', from: 3, kind: 'support', cost: 45, damage: 0, cooldown: 1, range: 420, shotSpeed: 1,
      blurb: 'Fires nothing: every other node in its reach, on any vessel, does 20% more damage. Several IgDs add up, to +60% at most.' },
  } as Record<NodeType, NodeStats>,

  /** A white cell, sent up a vessel: it walks out from the organ, stopping to fight everything it touches (`dps` a
   *  second to each) until it dies or walks off the map's edge. Each is bought with energy as it is sent (none come to the eye). */
  whiteCell: {
    hp: 90,
    speed: 141,
    attackRange: 26,
    /** Damage a second to every pathogen it touches. */
    dps: 14.7,
  },

  /** Cells sent up a vessel during a wave, each paid for with the organ's energy as it goes (a free one waiting goes
   *  first; up to `max` of each may wait). The white
   *  cell fights its way out; the neutrophil engulfs the first bacterium it meets (a boss loses `bossShare` of its full
   *  health instead) and dies doing it, passing viruses by; the basophil attaches to the first pathogen it meets, which
   *  then takes `factor` × damage from everything until it dies; the lymphocyte kills the viruses it meets, `kills` of
   *  them, passing bacteria by (a boss virus loses `bossShare` of its health, and counts as one). */
  cells: {
    white: { name: 'White cell', energy: 25, max: 5 },
    neutrophil: { name: 'Neutrophil', role: 'devourer', energy: 30, max: 5, speed: 165, trigger: 30, bossShare: 1 / 4,
      /** TB's waxy wall: a neutrophil does it half the harm (half its full health, or half a boss's share). */ tbFactor: 0.5 },
    basophil: { name: 'Basophil', role: 'amplifier', energy: 30, max: 5, speed: 150, trigger: 30, factor: 2 },
    lymphocyte: { name: 'Lymphocyte', role: 'virus killer', energy: 30, max: 5, speed: 150, trigger: 30, bossShare: 1 / 4,
      /** Viruses each one kills before it dies. */ kills: 2 },
  },
  /** Lymph node health: a node damaged by a pathogen (Pseudomonas, HIV, flesh-eating strep) keeps the damage from wave
   *  to wave; at 0 it is broken and silent. Between waves it can be repaired, to full, for `repair` × its price × the
   *  share of health it has lost. */
  nodeHealth: { max: 100, repair: 0.85 },
  /** Every bacterium and every virus divides once, a while after it enters: the mother's health at that moment is shared, `hp` of it
   *  going to a daughter just behind her, which does not divide again: two to stop, each smaller. (A kind with its own `divides`, E. coli, keeps that; bosses and infected
   *  white cells do not divide.) A virus is up its vessel in a few seconds, so it divides sooner. */
  splitting: { bacterium: { after: 12, hp: 0.5 }, virus: { after: 12, hp: 0.5 } },
  /** Free white cells at a wave's start: none since 2026-12-23 (one before). Every cell is bought with energy. */
  freeCells: 0,
  /** Every virus (viral bosses too) drains the lymph nodes it passes close by: `dps` of a node's health a second within
   *  `reach` of it, for good, like Pseudomonas' toxin but slight. A node inside an interferon's field is shielded. */
  virusDrain: { dps: 1.2, reach: 130 },
  /** Every other pathogen scrapes the nodes it passes, more slightly still (they are slower, so near a node for longer):
   *  `dps` of a node's health a second within `reach`, for good. Those with a worse trick of their own (toxin, trampling)
   *  keep to that; an interferon is no shield from it. */
  nodeScrape: { dps: 0.204, reach: 130 },
  /** How the organ shows its condition (drawn and heard only: nothing here changes how a game plays). `bands`: the
   *  shares of health where it turns stressed, damaged, severe and critical. `weakBeat`: how much weaker an irregular
   *  beat can be; `dropped`: the share of beats dropped at the most irregular. `fail`: seconds the failure takes before
   *  the defeat screen (`failReduced` with reduced motion). `recover`: seconds the recovery glow lasts. */
  /** Immune chain reactions (src/synergy.ts). `cascade`: an IgG strike on a pathogen with `marks` complement marks
   *  bursts it for `burst` a mark, then each marked pathogen within `radius` for `spread` a mark, on from any it kills,
   *  `depth` times at most. `agglut`: an IgM strike on one with `marks` marks holds the pathogens within `radius` (2 or
   *  more, no bosses) to `hold` of their speed for `for` s, each taking `share` of the hit; once a node every `cooldown`
   *  s. `net`: an IgA hit coats a bacterium for `coat` s (or as long as it slows it, if longer); a neutrophil engulfing a
   *  bacterium that is coated, or has coated ones round it, takes up to `extra` more bacteria within `radius` (coated first),
   *  and casts `casts` nets in all before it is spent.
   *  `antiviral`: a lymphocyte that has been through an interferon field kills `primed` more, and each of its kills ripples `hops` times to the nearest virus within
   *  `radius` (a boss loses `bossShare` of its health). `degran`: a mast cell bursting by a pathogen struck by
   *  an IgE in the last `primed` s, or in the reach of an IgE node that struck in the last `armed` s, does ×`damage`
   *  over ×`reach`, holding what it catches for `stun` s, and pays back `refund` of the mast cell's price; once every
   *  `cooldown` s. `activation`: what each combination (`gain`) and fever add, lost at `decay` a second; from
   *  `heightened` nodes and cells do ×`heightenedDamage`; from `storm` ×`stormDamage`, and the organ loses 1 health
   *  every `stormEvery` s (never its last); a warning at `warn`. `combo`: kills within `window` s of each other count
   *  as one combo; the `words` at its milestones (time slows from `slowFrom`). Announcements: one every `announceGap` s;
   *  a combination catching `bigCatch` or more is announced. `lastLine`: how far in (share of the vessel) a kill at
   *  critical health counts as the last line of defence. */
  synergy: {
    cascade: { marks: 3, burst: 9, spread: 6, radius: 80, depth: 3 },
    agglut: { marks: 2, radius: 60, hold: 0.08, for: 0.9, share: 0.5, cooldown: 3 },
    net: { extra: 2, radius: 170, coat: 6, casts: 1 },
    antiviral: { hops: 3, radius: 120, bossShare: 0.08, primed: 2 },
    degran: { primed: 3, armed: 3, refund: 0.5, damage: 1.5, reach: 1.25, stun: 1.0, cooldown: 5 },
    gain: { cascade: 10, net: 8, antiviral: 7, degran: 14, agglut: 8 } as Record<'cascade' | 'net' | 'antiviral' | 'degran' | 'agglut', number>,
    fever: 25,
    activation: { decay: 3, heightened: 40, heightenedDamage: 1.1, storm: 80, stormDamage: 1.25, stormEvery: 4, warn: 65 },
    combo: { window: 1.0, words: { 40: 'Immune Surge', 80: 'Unstoppable Immunity', 120: 'Total Eradication' } as Record<number, string>, slowFrom: 80 },
    announceGap: 8, bigCatch: 5, lastLine: 0.92,
  },
  /** Capsules: from its second wave an organ (the heart: from `heart`, the wave that teaches the Immune Net) sends a
   *  share of its bacteria in a capsule (viruses have none), up one vessel at first and one more
   *  every `every` waves: `share` of those that come up it in the first such wave, `more` each wave after, `max` at most. They keep to
   *  the vessels the organ's bacteria use most, so that a pair of defences built for them serves again. What nodes and cells do to one is cut to `soak`; a neutrophil on its own
   *  takes only `grip` of its health. Any immune combination that catches one opens the capsule
   *  for good, and pays `pays` energy, so
   *  that a combination helps to pay for itself. (`pays` 6 until the Immune Net was cut from nine bacteria to three, 2026-12-27.) Halves of an encapsulated mother keep it. Antibiotics, fever and the like go through. */
  capsules: { soak: 0.15, grip: 0.35, pays: 12, from: 2, heart: 6, share: 0.4, more: 0.06, max: 0.7, every: 3 },
  vitals: { bands: [0.8, 0.6, 0.4, 0.2] as [number, number, number, number], weakBeat: 0.55, dropped: 0.18, fail: 2.2, failReduced: 0.7, recover: 1.6, alarmEvery: 2.6 },
  /** Lymph node evolution: every node starts in its first form; between waves the player can raise it, with energy, to its
   *  second and then its third, for the rest of the organ (the next organ starts afresh). `energy`: the price of each
   *  step, by kind: about three quarters of what the node costs, then about one and three quarter times its price: a form is a
   *  choice against another node, never small change. `damage` and `range`: × at each form.
   *  IgA's forms deepen its slow instead of its damage: its target's speed × `igaSlow` more, for `igaSlowTime` × as long. */
  nodeLevels: {
    energy: { igm: [0, 55, 125], igg: [0, 35, 80], iga: [0, 30, 70], ige: [0, 60, 140], ifn: [0, 45, 100], cmp: [0, 40, 90], igd: [0, 35, 80] } as Record<NodeType, [number, number, number]>,
    damage: [1, 1.1, 1.2], range: [1, 1, 1.1], igaSlow: [1, 0.8, 0.62], igaSlowTime: [1, 1.25, 1.5],
  },
  /** What each kind learns as it evolves: one ability at its second form, one more at its third (their names and words are
   *  in src/evolution.ts). Three numbers in a row are for the three forms.
   *  IgM: every `every`th shot strikes up to `strikes` pathogens in reach at once.
   *  IgG: from form 2 each hit in a row on the same pathogen does `per` more, up to `max`; form 3 finishes what it is
   *  aimed at when a hit leaves it under `finish` of its health (a boss `bossFinish`).
   *  IgA: its slow also takes `strands` more pathogens, the nearest within `radius` of its target.
   *  IgE: from form 2 each hit does `burst` of its damage to every pathogen within `radius` of its target; `waves` are added
   *  to its life; form 3 strikes `blaze` times as fast in its last wave.
   *  Interferon: `slow` is the speed it leaves viruses; `burns` is how many of them it burns at a time, those furthest along; no virus a form 2 field has touched splits again, and nothing in it
   *  sheds viruses; form 3 holds each virus still for `hold` s as it enters (a boss `bossHold`).
   *  Complement: `marks` left by each hit; a full set from form 3 opens a pore, and the pathogen loses `bleed` of its full
   *  health a second (a boss `bossBleed`) while the marks last.
   *  IgD: `boost` to the damage of every node in its reach, all of them together `cap` at most; with a form 2 near, nodes
   *  waste no shot on a pathogen that is already as good as dead; every `beat` s a form 3 has them all fire at once. */
  evolve: {
    igm: { every: 3, strikes: [1, 2, 4] },
    igg: { per: 0.12, max: 0.6, finish: 1 / 3, bossFinish: 0.1 },
    iga: { strands: [0, 1, 99], radius: 60 },
    ige: { burst: 0.3, radius: 60, waves: [0, 1, 2], blaze: 2 },
    ifn: { slow: [0.6, 0.5, 0.45], burns: 2, hold: 1.2, bossHold: 0.5 },
    cmp: { marks: [1, 2, 2], bleed: 0.03, bossBleed: 0.01 },
    igd: { boost: [0.2, 0.2, 0.25], cap: 0.6, beat: 8 },
  },
  /** IgG damage multipliers: `target` on the bacterium it is aimed at (its boss too), `other` on every other bacterium,
   *  `nonBacterium` on viruses and the rest. */
  iggMatch: { target: 2, other: 0.5, nonBacterium: 0.25 },
  /** Energy to re-aim a placed IgG node between waves. */
  iggRetarget: 20,
  /** Endless (once the career is complete, every organ cleared): organ after organ, from the heart round again, each a stage. Every stage
   *  cleared, the vessels wind `windGrowth` longer (up to `maxWind` times their corner points), every `sitesEvery`
   *  stages each vessel's list of suggested places has one more, pathogens have `hpGrowth` more health and come `countGrowth` more
   *  in every group, and bosses turn up at random: `bosses` of them in the first stage, one more every `bossEvery`.
   *  Every wave survived pays `goldPerWave`; each difficulty keeps your best `boardSize` runs. */
  endless: { income: 1.3, energyGrowth: 0.2, windGrowth: 0.08, maxWind: 1.9, sitesEvery: 2, hpGrowth: 0.06, countGrowth: 0.04, bosses: 1, bossEvery: 2, goldPerWave: 6, boardSize: 10,
    /** The infection adapts over a run: whatever (a kind of node, or your cells) has more than `from` of the kills so far
     *  loses `rate` × the excess of its damage, up to `max`, from the second stage, in full by stage `full`; after `min`
     *  kills. */
    adapt: { from: 0.3, rate: 1, max: 0.45, full: 4, min: 30 } },
  /** The last wave sends its boss up every vessel, a few seconds apart; each has this share of the boss's health. */
  bossEveryVessel: { gap: 3, hpShare: 0.6 },
  /** Fever, once an organ: for `dur` seconds every pathogen moves at ×`slow` and loses `share` of its full health a
   *  second (a boss `bossShare`); it costs the organ `cost` of its full health (rounded up). */
  /** Antibiotic resistance: an organ in which a species is dosed raises its resistance by `per` (to `max`); an organ won
   *  without dosing it lowers it by `fade`. Resistance takes that share off every dose's harm to the species. */
  resistance: { per: 0.1, max: 0.6, fade: 0.05, shows: 0.2 },
  /** Sepsis: an organ lost spreads `per` infection to each uncleared neighbour (to `max`); a flawless win calms each by
   *  `calm`. Infection makes an organ's pathogens tougher by that share. Kept small: the late organs are tuned close,
   *  and a bigger share snowballed (in the balance lab, 15% let no career finish). */
  sepsis: { per: 0.05, max: 0.05, calm: 0.05 },
  fever: { dur: 6, slow: 0.55, share: 0.03, bossShare: 0.015, cost: 0.1 },
  /** Every organ is tougher than the one before: pathogens have this much more health for each organ before it. */
  levelHpGrowth: 0.015,
  /** Bosses' signature attacks (bossAi.ts): every `every` s (the first at `bossAi.first` of that), a wind-up of
   *  `windup` s, nearly still, that `break` of its full health in damage interrupts; then the move: `spawn` pathogens
   *  break off it, `shock` stuns the nodes within `radius` for `for` s, `heal` restores `share` of its health, `rush`
   *  makes it `factor` times as fast for `for` s. */
  bossAttacks: {
    colony: { name: 'Budding', every: 14, windup: 1.8, break: 0.1, move: { kind: 'spawn', type: 'saureus', count: 1, hpFactor: 0.5 } },
    flu: { name: 'Viral burst', every: 12, windup: 1.8, break: 0.1, move: { kind: 'spawn', type: 'virus', count: 3, hpFactor: 0.8 } },
    meningo: { name: 'Endotoxin shock', every: 12, windup: 1.6, break: 0.1, move: { kind: 'shock', radius: 150, for: 3 } },
    hepatitis: { name: 'Regrowth', every: 11, windup: 2, break: 0.1, move: { kind: 'heal', share: 0.12 } },
    sepsis: { name: 'Septic shock', every: 12, windup: 1.6, break: 0.1, move: { kind: 'shock', radius: 160, for: 3 } },
    plasmodium: { name: 'Merozoite rush', every: 12, windup: 1.6, break: 0.1, move: { kind: 'rush', factor: 2, for: 3 } },
    granuloma: { name: 'Walling off', every: 12, windup: 2, break: 0.1, move: { kind: 'heal', share: 0.1 } },
    burrower: { name: 'Tunnel rush', every: 12, windup: 1.6, break: 0.1, move: { kind: 'rush', factor: 1.8, for: 3 } },
    hiv: { name: 'Immune collapse', every: 14, windup: 1.8, break: 0.1, move: { kind: 'shock', radius: 130, for: 2 } },
    necrotizer: { name: 'Toxin surge', every: 12, windup: 1.6, break: 0.1, move: { kind: 'rush', factor: 1.8, for: 3 } },
    herpes: { name: 'Reactivation', every: 12, windup: 1.8, break: 0.1, move: { kind: 'spawn', type: 'virus', count: 2, hpFactor: 1 } },
    superbug: { name: 'Repair', every: 11, windup: 2, break: 0.1, move: { kind: 'heal', share: 0.08 } },
    trojan: { name: 'Breakout', every: 11, windup: 1.6, break: 0.1, move: { kind: 'rush', factor: 1.8, for: 3 } },
    biofilm: { name: 'Dispersal', every: 12, windup: 1.8, break: 0.1, move: { kind: 'spawn', type: 'paeruginosa', count: 2, hpFactor: 0.6 } },
    fluke: { name: 'Lunge', every: 11, windup: 1.6, break: 0.1, move: { kind: 'rush', factor: 2, for: 2.5 } },
    mimic: { name: 'Mimicry', every: 10, windup: 1.6, break: 0.1, move: { kind: 'decoys', count: 3 } },
    plague: { name: 'Flea swarm', every: 12, windup: 1.8, break: 0.1, move: { kind: 'spawn', type: 'ecoli', count: 3, hpFactor: 0.6 } },
    storm: { name: 'Fever spike', every: 12, windup: 1.6, break: 0.1, move: { kind: 'shock', radius: 170, for: 3 } },
    // the final boss changes its attack each third of its health
    pandemic: [
      { name: 'Outbreak', every: 10, windup: 1.8, break: 0.08, move: { kind: 'spawn', type: 'virus', count: 4, hpFactor: 1 } },
      { name: 'Mimicry', every: 9, windup: 1.6, break: 0.08, move: { kind: 'decoys', count: 4 } },
      { name: 'Collapse', every: 9, windup: 1.6, break: 0.08, move: { kind: 'shock', radius: 190, for: 3.5 } },
    ],
  } as Partial<Record<PathogenType, BossAttack | BossAttack[]>>,
  /** Duels (attack.ts): the attacker's live infection and abilities. */
  duel: {
    /** Infection held back from the plan carries into the wave, and grows by this share of the budget a second. */
    income: 0.006,
    /** It never holds more than this share of the budget. */
    reserveCap: 0.6,
    /** A reinforcement sent live: this many bacteria, or viruses (a boss is never sent live). */
    squad: { bacterium: 3, virus: 4 },
    /** Surge: everything of the attacker's moves faster for a while. */
    surge: { speed: 1.35, for: 4, cooldown: 18 },
    /** Cloak: lymph nodes lose sight of the attacker's pathogens (not bosses) for a moment. */
    cloak: { for: 2.5, cooldown: 24 },
    /** Divide: the healthiest few split off a copy with a share of their health. */
    divide: { n: 5, share: 0.5, cooldown: 30 },
    /** Provoke: a boss on the map starts its signature attack now. */
    provoke: { cooldown: 25 },
  },
  /** The final boss: endless sends it as the organ's boss every `every` stages (at the stage's toughness). */
  finalBoss: { type: 'pandemic' as PathogenType, every: 5 },
  /** How a boss moves while it winds up (`windupPace` of its speed) and after an interruption (`staggerPace` for
   *  `stagger` s); its first attack comes `first` of the way to its interval; an interruption pays `interruptPay`; a wind-up called off
   *  by hiding is tried again `retry` s later. */
  bossAi: { windupPace: 0.2, staggerPace: 0.5, stagger: 1.5, first: 0.6, interruptPay: 4, retry: 1 },
  /** Seconds of warning before a boss comes onto the map. */
  bossWarning: 5,
  /** A later boss turns to its second phase when its health first falls to this share. */
  bossPhase: { at: 0.5 },
  /** Gold for every wave cleared in a campaign organ, won or lost: this + `perOrgan` × the organ's number (0 for the
   *  heart). A win adds the organ's bonus on top. */
  goldPerWave: { base: 8, perOrgan: 2 },
  /** Difficulty modes: pathogen health, group sizes, starting energy and income, and gold earned. Normal is the game
   *  as tuned. */
  difficulty: {
    easy: { name: 'Easy', blurb: 'Weaker pathogens, fewer of them, more energy.', hp: 0.8, count: 0.85, energy: 1.15, gold: 1.15, soak: 0.4 }, // (`soak`: a capsule lets more through than CONFIG.capsules' own)
    normal: { name: 'Normal', blurb: 'The game as designed.', hp: 1.15, count: 1, energy: 1, gold: 1 },
    hard: { name: 'Hard', blurb: 'Tougher pathogens, more of them, less gold.', hp: 1.23, count: 1.05, energy: 1, gold: 0.85 },
    brutal: { name: 'Brutal', blurb: 'Much tougher, many more, and little to spare.', hp: 1.29, count: 1.1, energy: 0.95, gold: 0.7 },
  } as Record<Difficulty, { name: string; blurb: string; hp: number; count: number; energy: number; gold: number; soak?: number }>,
  /** Gold for clearing an organ the first time: this × the organ's number, + 4 per organ health left (a quarter on a
   *  replay), × the difficulty's gold. */
  goldPerOrgan: 88,
  /** An organ's first waves never bring a big swarm: the most pathogens one group has in its first wave, its second and so on
   *  (a slope, not a step: with 7 in the first three waves and no limit after, a fourth wave could be four times the third). */
  earlyGroupCap: [7, 7, 10, 15, 22] as readonly number[],
  /** Longer waves: every group (not a boss) sends `count` times as many pathogens, `interval` times further apart, and
   *  starts `start` times later, so a wave comes as a long, staggered stream that nodes alone fall behind on (send cells).
   *  Each of them has `hp` of its health and pays `bounty` of its energy, so a wave's total is not far from before. */
  waveLength: { count: 1.5, interval: 1.3, start: 1.4, hp: 0.86, bounty: 0.7 },
  /** Of the energy a kill would pay (its bounty × the organ's and the wave's income, a whole number), this share is
   *  paid: every pathogen's and every boss's, in every mode. What is not a whole energy waits for the next kill
   *  (sim.ts killPay; each kill rounded by itself, most of the heart's pathogens would pay nothing). (1 until
   *  2026-12-28: the owner asked for about 35% less energy from kills.) */
  killEnergy: 0.65,
  /** Failing an organ (not an endless run) costs this share of the gold held, after its cleared waves are paid, but
   *  never more than `defeatGoldCap`, so saving up for a dear upgrade isn't punished. */
  defeatGoldLoss: 0.1,
  defeatGoldCap: 150,
  /** Mast cells, bought with `energy` at any time during an organ (up to `max` waiting), and sent up a vessel during a
   *  wave: one runs out along it at `speed` and bursts at the first pathogen it comes within `trigger` of (or at the vessel's far end), dealing `damage` to
   *  every pathogen within `radius` on that vessel, and dies. */
  mastCell: { role: 'bomb', energy: 30, max: 5, speed: 170, trigger: 36, radius: 90, damage: 50 },
  /** Every wave of an organ is tougher than the last: pathogens have this much more health a wave after the first
   *  (on top of any growth the organ has of its own). */
  waveHpGrowth: 0.05,
  /** The local antibiotics: bought once in the shop, then used on any organ. One dose a wave, for `cost` energy (× the
   *  organ's own `abxCost`), into one vessel: every bacterium on it takes damage (a bacterial boss ×`bossFactor`);
   *  viruses and your own cells are untouched. Two drugs to choose from at each dose: each works fully on one Gram
   *  stain and only `other` as well on the other.
   *  Standard: `dps` for `duration` s. Burst (earned by Stewardship): `now` at once, then `dps` for `duration` s, about
   *  the same total to a bacterium on the vessel throughout. */
  antibiotic: {
    cost: 100, perWave: 1, bossFactor: 0.3,
    drugs: {
      vanco: { name: 'Vancomycin', gram: '+', other: 0.2, blurb: 'Breaks the thick wall of thick-walled (Gram-positive) bacteria; barely touches thin-walled ones.' },
      genta: { name: 'Gentamicin', gram: '-', other: 0.3, blurb: 'Slips through the thin outer membrane of thin-walled (Gram-negative) bacteria; weak on thick-walled ones.' },
    } as Record<Drug, { name: string; gram: '+' | '-'; other: number; blurb: string }>,
    standard: { now: 0, dps: 20, duration: 6 },
    burst: { now: 80, dps: 20, duration: 2 },
    /** The Stewardship challenge: in this organ's marked wave, exactly one dose that defeats at least `kills` bacteria. */
    stewardship: { organ: 'lymphnode', wave: 1, kills: 3 },
  },
  /** At most this many IgG nodes may be aimed at any one bacterium on an organ . */
  iggPerTarget: 2,
  /** Energy to borrow an IgG target for the rest of one organ (gone when it ends; S. aureus needs none). */
  borrowTargetEnergy: 40,


  pathogens: {
    saureus: { name: 'Staphylococcus aureus', common: 'Staph', plural: 'Staph', short: 'in clusters, quick', hp: 70, speed: 38, heartDamage: 3, contactDps: 3, bounty: 7, taxon: { gram: '+', shape: 'coccus', species: 'saureus' },
      walled: { hits: 2, factor: 0.5 }, ability: 'Clot shield: it wraps itself in clotted blood, so its first 2 antibody hits do half damage.' },
    spneumo: { name: 'Streptococcus pneumoniae', common: 'Pneumococcus', plural: 'Pneumococci', short: 'in pairs', hp: 70, speed: 30, heartDamage: 3, contactDps: 3, bounty: 7, taxon: { gram: '+', shape: 'coccus', species: 'spneumo' },
      resists: { igm: 0.75 }, partners: { reach: 140, factor: 1.3, for: 3 }, ability: 'Slippery capsule: IgM does only 75% damage to it. Comes in pairs: when one dies, the nearest pneumococcus surges 30% faster for 3 s.' },
    listeria: { name: 'Listeria monocytogenes', plural: 'Listeria', hp: 70, speed: 30, heartDamage: 3, contactDps: 3, bounty: 7, taxon: { gram: '+', shape: 'rod', species: 'listeria' },
      ignoresCells: true, ability: 'Hides inside cells: white cells can\'t catch it, so only lymph nodes can kill it.' },
    nmening: { name: 'Neisseria meningitidis', common: 'Meningococcus', plural: 'Meningococci', short: 'in pairs', hp: 70, speed: 30, heartDamage: 3, contactDps: 3, bounty: 7, taxon: { gram: '-', shape: 'coccus', species: 'nmening' },
      slowImmune: true, blebs: { every: 4 }, ability: 'Thick capsule: IgA can\'t slow it. Sheds decoy blebs: it carries one that soaks up an antibody strike whole, and grows another 4 s later.', blurb: 'Its thick capsule shrugs off IgA: nothing slows it, and the decoy bleb it carries soaks up an antibody strike every few seconds. Aim IgG at meningococci, and plenty of fast-firing nodes.' },
    ecoli: { name: 'Escherichia coli', plural: 'E. coli', hp: 70, speed: 30, heartDamage: 3, contactDps: 3, bounty: 7, taxon: { gram: '-', shape: 'rod', species: 'ecoli' },
      divides: { after: 6, hp: 0.5 }, ability: 'Fast divider: 6 s after it enters, it splits off a second E. coli at half health.' },
    kpneumo: { name: 'Klebsiella pneumoniae', plural: 'Klebsiella', short: 'slimy coat', hp: 70, speed: 30, heartDamage: 3, contactDps: 3, bounty: 7, taxon: { gram: '-', shape: 'rod', species: 'kpneumo' },
      regen: 1.5, ability: 'Mucus coat: it heals 1.5 health a second.' },
    virus: { name: 'Virus', plural: 'Viruses', hp: 14, speed: 74, heartDamage: 1, contactDps: 2, bounty: 2,
      resists: { cell: 0.5 }, ability: 'Tiny: white cells do only half damage to it.' },
    jumper: { name: 'Jumping virus', plural: 'Jumping viruses', hp: 19, speed: 64, heartDamage: 1, contactDps: 2, bounty: 3, jumps: { at: 0.35 },
      ability: 'Jumps: a third of the way in, it leaps once to another vessel.' },
    hijacker: { name: 'Hijacker virus', plural: 'Hijacker viruses', hp: 23, speed: 58, heartDamage: 1, contactDps: 0, bounty: 4, infects: true,
      ability: 'Hijacks: it gets inside a white cell it touches and turns it against you.' },
    infected: { name: 'Infected white cell', plural: 'Infected white cells', hp: 55, speed: 46, heartDamage: 3, contactDps: 4, bounty: 6,
      ability: 'Goes for your lymph nodes: it knocks out the first one it reaches.' },
    colony: { name: 'Staph colony', plural: 'Staph colonies', hp: 587, speed: 30, heartDamage: 6, contactDps: 3, bounty: 60, boss: true, taxon: { gram: '+', shape: 'coccus', species: 'saureus' },
      splitInto: { type: 'saureus', count: 3, hpFactor: 0.5 }, blurb: 'A grape-bunch of staph. Burst it and three weakened staph spill out. IgG aimed at staph hits it twice as hard.' },
    flu: { name: 'Mother virus', plural: 'Mother viruses', hp: 655, speed: 20, heartDamage: 6, contactDps: 6, bounty: 60, boss: true,
      sheds: { type: 'virus', every: 2.4 }, blurb: 'Releases a new virus every few seconds as it travels. Kill it fast: IgM and IgE do it best.' },
    meningo: { name: 'Meningococcus', plural: 'Meningococci', hp: 621, speed: 20, heartDamage: 7, contactDps: 9, bounty: 60, boss: true, taxon: { gram: '-', shape: 'coccus', species: 'nmening' },
      slowImmune: true, blebs: { every: 2.5 }, phase2: { text: 'septic shock: it races on, a fifth faster', speed: 1.2 }, blurb: 'A giant meningococcus. IgA cannot slow it, and every few seconds it sheds a decoy bleb that soaks up an antibody strike whole; IgG aimed at meningococci hits it twice as hard.' },
    hepatitis: { name: 'Hepatitis giant', plural: 'Hepatitis giants', hp: 810, speed: 17, heartDamage: 6, contactDps: 6, bounty: 60, boss: true,
      regen: 9, blurb: 'Heals itself as it travels. Damage must outpace its regrowth: IgM and IgE, not IgG.' },
    sepsis: { name: 'Blood hijacker', plural: 'Blood hijackers', hp: 527, speed: 19, heartDamage: 8, contactDps: 0, bounty: 60, boss: true,
      infects: true, infectsMany: true, blurb: 'A giant hijacker: it infects every white cell it touches and keeps going.' },
    mtb: { name: 'Mycobacterium tuberculosis', common: 'TB', plural: 'TB', short: 'waxy wall, slow and very tough', hp: 220, speed: 24, heartDamage: 1, contactDps: 4, bounty: 10, taxon: { gram: '+', shape: 'rod', species: 'mtb' },
      lodges: { perWave: 1 }, ability: 'Lodges: any that reaches the organ stays, and takes 1 health at the end of every wave after. A neutrophil takes only half its health: its waxy wall pulls free.' },
    granuloma: { name: 'TB nodule', plural: 'TB nodules', hp: 776, speed: 14, heartDamage: 8, contactDps: 4, bounty: 60, boss: true, taxon: { gram: '+', shape: 'rod', species: 'mtb' },
      walled: { hits: 40, factor: 0.25 }, phase2: { text: 'the nodule cracks open and TB spills out', spill: { type: 'mtb', count: 2, hpFactor: 0.5 } }, blurb: 'A granuloma: TB walled in by the body\'s own cells. Every antibody strike chips the wall; until it breaks, everything does a quarter damage. A neutrophil breaks it at once.' },
    hpylori: { name: 'Helicobacter pylori', plural: 'H. pylori', short: 'curved, acid-proof', hp: 90, speed: 28, heartDamage: 3, contactDps: 3, bounty: 8, acidProof: true, onlyIn: 'stomach', taxon: { gram: '-', shape: 'rod', species: 'hpylori' },
      lodges: { perWave: 1, only: 'stomach', cancer: true }, ability: 'Acid-proof: stomach acid heals it. One that reaches the stomach lodges there: a cancer, and 1 health lost at the end of every wave.' },
    salmonella: { name: 'Salmonella enterica', plural: 'Salmonella', short: 'fast, in groups', hp: 55, speed: 46, heartDamage: 2, contactDps: 3, bounty: 6, taxon: { gram: '-', shape: 'rod', species: 'salmonella' },
      sprint: { factor: 2, for: 2 }, ability: 'Bolts: the first hit it takes sends it racing at double speed for 2 s.' },
    burrower: { name: 'H. pylori swarm', plural: 'H. pylori swarms', hp: 965, speed: 15, heartDamage: 8, contactDps: 5, bounty: 60, boss: true, acidProof: true, onlyIn: 'stomach', taxon: { gram: '-', shape: 'rod', species: 'hpylori' },
      burrows: { every: 5, for: 1.6, speed: 3 }, phase2: { text: 'the swarm surges, a quarter faster', speed: 1.25 }, blurb: 'A swarm of H. pylori, untouched by acid. Every few seconds it burrows into the lining, where nothing can touch it, tunnels on three times as fast, and comes up in a neighbouring vessel.' },
    spyogenes: { name: 'Streptococcus pyogenes', common: 'Strep', plural: 'Strep', short: 'in long chains', hp: 75, speed: 32, heartDamage: 3, contactDps: 9, bounty: 8, taxon: { gram: '+', shape: 'coccus', species: 'spyogenes' },
      ability: 'Cell-killing toxin: it hurts white cells three times as fast as other bacteria.' },
    paeruginosa: { name: 'Pseudomonas aeruginosa', plural: 'Pseudomonas', short: 'slim, blue-green, one long whip', hp: 80, speed: 32, heartDamage: 3, contactDps: 4, bounty: 8, toxin: { dps: 1.5, reach: 130 }, taxon: { gram: '-', shape: 'rod', species: 'paeruginosa' },
      resists: { abx: 0.25 }, ability: 'Biofilm: antibiotics do only a quarter of their harm to it.' },
    chlamydia: { name: 'Chlamydia trachomatis', plural: 'Chlamydia', short: 'hides inside cells', hp: 65, speed: 34, heartDamage: 3, contactDps: 3, bounty: 8, taxon: { gram: '-', shape: 'coccus', species: 'chlamydia' },
      hides: { every: 5, for: 1.2 }, ability: 'Lives inside cells: every 5 s it ducks out of reach for a moment.' },
    necrotizer: { name: 'Flesh-eating strep', plural: 'Flesh-eating strep', hp: 810, speed: 13, heartDamage: 8, contactDps: 6, bounty: 60, boss: true, tramples: { hit: 30, stun: 8 }, taxon: { gram: '+', shape: 'coccus', species: 'spyogenes' },
      frenzy: { per: 0.02, max: 2.2 }, phase2: { text: 'it tears loose two chains of strep', spill: { type: 'spyogenes', count: 2, hpFactor: 0.6 } }, blurb: 'Necrotising fasciitis: strep tearing through tissue. Every antibody strike makes it faster, up to more than twice its speed, and it tramples each lymph node it passes (damage for good, and out for 8 s): slow it with IgA, or kill it fast with IgE.' },
    herpes: { name: 'Herpes virus', plural: 'Herpes viruses', hp: 743, speed: 15, heartDamage: 8, contactDps: 5, bounty: 60, boss: true,
      dormant: { times: 2, for: 3, heal: 0.25 }, blurb: 'Herpes simplex, which hides in nerves. Twice, when its health falls to half, it goes dormant for 3 s, out of reach, and comes back with a quarter of its health restored. IgM and IgE.' },
    hiv: { name: 'HIV', plural: 'HIV', hp: 540, speed: 18, heartDamage: 8, contactDps: 0, bounty: 60, boss: true, ignoresCells: true, latches: { every: 7, hit: 20, reach: 170 }, phase2: { text: 'it buds off new viruses', spill: { type: 'virus', count: 2, hpFactor: 1 } },
      blurb: 'The virus that attacks the immune system itself. White cells can\'t touch it, and every 7 s it seizes the nearest lymph node on its vessel, damaging it for good and silencing it until it seizes the next (or dies). Kill it before it gets far: IgM and IgE.' },
    superbug: { name: 'MRSA superbug', plural: 'MRSA superbugs', hp: 756, speed: 17, heartDamage: 8, contactDps: 5, bounty: 70, boss: true, taxon: { gram: '+', shape: 'coccus', species: 'saureus' },
      adapts: { step: 0.15, per: 0.25, min: 0.4 }, resists: { abx: 0.2 }, blurb: 'A Staphylococcus that has learnt to resist. Every time one kind of node (or your cells) does it a seventh of its health, it adapts: that kind does a quarter less, down to two-fifths. Mix your nodes. Antibiotics barely touch it.' },
    trojan: { name: 'Trojan virus', plural: 'Trojan viruses', hp: 635, speed: 19, heartDamage: 8, contactDps: 4, bounty: 70, boss: true,
      disguise: { at: 0.35, spill: { type: 'virus', count: 4, hpFactor: 1 } }, blurb: 'It comes disguised as a red blood cell, and your nodes cannot see it. Send a cell to unmask it (or wait till it is a third of the way in); unmasked, it bursts out four viruses.' },
    biofilm: { name: 'Biofilm colony', plural: 'Biofilm colonies', hp: 702, speed: 15, heartDamage: 8, contactDps: 4, bounty: 70, boss: true, taxon: { gram: '-', shape: 'rod', species: 'paeruginosa' },
      shield: { share: 0.3, regrow: 0.08, delay: 3 }, resists: { abx: 0.4 }, blurb: 'Pseudomonas in a slime of its own making. Its biofilm shield takes every hit first, and regrows once nothing has hit it for 3 s: keep up the pressure.' },
    fluke: { name: 'Blood fluke', plural: 'Blood flukes', hp: 729, speed: 16, heartDamage: 8, contactDps: 5, bounty: 70, boss: true,
      steals: { every: 4, amount: 3, refund: 2 }, blurb: 'Schistosoma, a parasitic worm of the blood. While it lives it feeds on your energy, 3 every 4 s; kill it and you take back twice what it took.' },
    mimic: { name: 'Mimic strep', plural: 'Mimic streps', hp: 675, speed: 17, heartDamage: 8, contactDps: 5, bounty: 70, boss: true, taxon: { gram: '+', shape: 'coccus', species: 'spyogenes' },
      blurb: 'Molecular mimicry: it wears the body\'s own markers. Every so often it throws off copies of itself; a copy pops at the first hit and does no harm, but your nodes waste their shots on them.' },
    plague: { name: 'Plague bacillus', plural: 'Plague bacilli', hp: 702, speed: 16, heartDamage: 8, contactDps: 5, bounty: 70, boss: true,
      rallies: { radius: 130, guard: 0.7, speed: 1.2 }, blurb: 'Yersinia pestis. The pathogens around it rally: within its dark halo they take 30% less damage and move a fifth faster. Kill it first.' },
    storm: { name: 'Cytokine storm', plural: 'Cytokine storms', hp: 648, speed: 18, heartDamage: 8, contactDps: 6, bounty: 70, boss: true,
      inflames: { rate: 6 }, blurb: 'Not a germ but the body\'s own alarm gone wild. While it lives, immune activation climbs on its own towards a cytokine storm that costs the organ health. Kill it before the storm breaks.' },
    pandemic: { name: 'The Pandemic', plural: 'Pandemics', hp: 1215, speed: 14, heartDamage: 12, contactDps: 7, bounty: 150, boss: true, final: true,
      adapts: { step: 0.2, per: 0.2, min: 0.5 }, rallies: { radius: 140, guard: 0.75, speed: 1.15 }, blurb: 'The final boss, every few endless stages. It adapts to whatever hurts it most, rallies the pathogens round it, and changes its attack each third of its health: shedding viruses, throwing off copies, then a shock that stuns your nodes.' },
    plasmodium: { name: 'Malaria parasite', plural: 'Malaria parasites', hp: 871, speed: 16, heartDamage: 8, contactDps: 5, bounty: 60, boss: true,
      hides: { every: 6, for: 2 }, blurb: 'The malaria parasite. Every few seconds it hides inside a red blood cell, where nothing can touch it. Not a bacterium: IgM and IgE, not IgG.' },
  } as Record<PathogenType, PathogenStats>,
};

// ── Levels ──────────────────────────────────────────────────────────────────

export type OrganKind = 'heart' | 'lungs' | 'liver' | 'kidney' | 'spleen' | 'marrow' | 'stomach' | 'lymphnode' | 'skin' | 'knee' | 'eye';
type P = { x: number; y: number };

export interface BranchDef { id: VesselId; name: string; label: string; pts: P[] }
export interface VesselDef { id: VesselId; name: string; label: string; pts: P[]; fork?: { branches: [BranchDef, BranchDef] };
  /** The zoomed-out map's added outer stretch: how long it is along the corner points. Set by `zoomMap` for a map
   *  drawn for the old 1600 × 1000; given here by one laid out for the zoomed-out world. Such a vessel's first point
   *  lies where that length leaves it, at the world's edge: beyond it, or up to 40 px onto the map, where the vessel
   *  is drawn surfacing under a fold of tissue (its points are in the old frame all the same). */
  ext?: number }

/** An organ's slight disadvantage: `text` says it; the rest change the rules (multipliers default to 1, additions to 0). */
export interface Handicap {
  text: string;
  /** Pathogen speed ×. */ speed?: number;
  /** Pathogen health ×. */ hp?: number;
  /** Energy price of every cell sent (white, neutrophil, basophil, mast) ×. */ cellCost?: number;
  /** Lymph node reach ×, and time between shots ×. */ range?: number; cooldown?: number;
  /** Energy added to every node's cost. */ nodeCost?: number;
  /** Energy income ×. */ income?: number;
  /** White cell speed ×, and health ×. */ cellSpeed?: number; cellHp?: number;
  /** Waves added to an IgE node's life (negative: it burns out sooner). */ igeLife?: number;
  /** Pathogens multiply the longer they live: every `every` seconds out on a vessel, one splits off a copy at `hp` of
   *  its full health just behind it, up to `times` times (bosses and the copies themselves don't). */ multiply?: { every: number; hp: number; times: number };
}

export interface LevelDef {
  id: OrganKind;
  /** Shown in the level list: "Level 2 · The Lungs". */
  title: string;
  /** "Heart", "Lung", "Liver"… used for "Heart health", "−3 liver health". */
  organ: string;
  tagline: string;
  /** The one rule that makes this organ different, in a sentence for the panel. */
  twist: string;
  /** Its unique feature in a few words, for the label at the organ's start. */
  feature: string;
  /** A slight disadvantage of this organ's own, shown with its feature. Multipliers (1 = none) and additions. */
  handicap: Handicap;
  /** The organ's own random seed (how its waves fall out), kept when organs are added or removed. */
  seed?: number;
  /** Pathogens that hit this organ harder: heart damage and contact damage ×. */
  damageMul?: Partial<Record<PathogenType, number>>;
  hp: number;
  startEnergy: number;
  cells: number;
  /** Nodes placed before the first wave besides the free IgM every vessel gets (none of the organs use this now). */
  startingNodes?: { vessel: VesselId; site: number; type: NodeType }[];
  /** Lungs: every `every` seconds the blood surges for `length` seconds, pathogens move ×`factor`. */
  surge?: { every: number; length: number; factor: number };
  /** Liver: organ health regained after every cleared wave. */
  regenPerWave?: number;
  /** How tough this organ's pathogens are: health × this (absent: 1), and its bosses' × `bossToughness` on top; set
   *  from the balance simulation so each organ is a little harder than the one before. */
  toughness?: number;
  /** Pathogen health × in the waves before the first capsules come (CONFIG.capsules), when plain nodes are all there is to
   *  stop them: those waves must cost something too. */
  earlyToughness?: number; bossToughness?: number;
  /** More IgG nodes than `iggPerTarget` may aim at these bacteria on this organ. */
  iggPerTarget?: Partial<Record<BacteriumType, number>>;
  /** Gold for clearing it × this (absent: 1); an organ easier than its place in the career pays less. */
  goldMul?: number;
  /** Kidney: on the last `fraction` of every vessel, pathogens are filtered to ×`factor` speed. */
  filtration?: { fraction: number; factor: number };
  /** Energy income multiplier for this organ (kill bounties and the wave-clear bonus). Every organ starts with the same
   *  energy, so the tougher ones pay more for kills to keep up. */
  income?: number;
  /** An organ that remakes white cells (the spleen's old rule; none uses it now): a lost white cell is remade `after`
   *  seconds later, costing `cost` organ health. */
  respawn?: { after: number; cost: number };
  /** Spleen: its reservoir of immune cells fights back. Each pathogen that gets through makes it send a fresh white
   *  cell straight back out along that vessel, free, up to `perWave` a wave. */
  counter?: { perWave: number };
  /** Bone marrow: its white cell grows stronger each cleared wave: health and damage ×(1 + `perWave` × waves before). */
  cellBoost?: { perWave: number };
  /** Stomach: acid pools on the last `fraction` of the vessels, sloshing round from vessel to vessel (it takes `every`
   *  seconds to move on to the next, and lies on about `width` of them at once). Where it lies it costs pathogens up to
   *  `dps` health a second; the acid-proof (H. pylori) feed on it instead, healing `proofHeal` a second and shrugging
   *  off `proofGuard` of every hit. */
  acid?: { fraction: number; dps: number; every: number; width: number; proofHeal: number; proofGuard: number };
  /** Liver: when its health first falls to `at` (a share of full health) or below, the gallbladder bursts and
   *  bile destroys `nodes` lymph nodes at random. */
  gallbladder?: { at: number; nodes: number };
  /** Lymph node: every pathogen that reaches the organ weakens the lymph nodes guarding its route by `per` (a share of
   *  their damage), down to `min`, until the wave ends. */
  weakens?: { per: number; min: number };
  /** Skin: pathogens enter through wounds, partway along their vessels: each group starts between `from` and `to`
   *  (shares of the route's length). With `band`, a vessel's wounds change ends each time they open: within `band`
   *  of `from` one time and within `band` of `to` the next (a wave that leaves the vessel alone does not count), so
   *  they move at least `to - from - 2 * band` from the vessel's last. */
  wounds?: { from: number; to: number; band?: number };
  /** Liver: the gut runs behind the map along these courses (map points, as the vessels' are), and in a wave
   *  `perWave[wave - 1]` (the last for later waves, times the difficulty's count) of `type` break out of it onto the
   *  vessels it passes under, each at a random one of those crossings and a random time from `from` seconds until
   *  the wave's last pathogen is due. */
  gut?: { courses: P[][]; perWave: number[]; type: PathogenType; from: number };
  /** Knee: a septic joint. Every bacterium that reaches it settles in the joint fluid and costs `perWave` health at the
   *  end of every wave after (bosses only do their harm). */
  septic?: { perWave: number };
  /** Antibiotic doses cost this × the usual energy here. */
  abxCost?: number;
  /** Every group of every wave is this many times its listed size (longer waves). */
  countMul?: number;
  /** Lungs: the vessels run on into the organ's image, drawn over it. */
  intoOrgan?: boolean;
  /** Kidney: pathogens grow tougher every wave: health ×(1 + `waveHpGrowth` × waves before this one). */
  waveHpGrowth?: number;
  map: {
    center: P;
    /** Rough organ size, for drawing and keeping build sites off the organ. */
    rx: number; ry: number;
    /** Where on each vessel (fractions of its length) lymph nodes may stand. */
    siteFractions: number[];
    /** Blood flows from the first point (at the map's edge: beyond it, or a little way onto the map) to the last (the
     *  organ). A vessel with a `fork` ends its points at the fork, and each branch's points carry on from there to
     *  the organ. */
    vessels: VesselDef[];
  };
  waves: WaveDef[];
}

const g = (type: PathogenType, vessel: VesselId, count: number, start: number, interval: number): WaveGroup => ({ type, vessel, count, start, interval });

/** The first three organs (the career's first three levels, and so endless stages 1 to 3): their pathogens have this
 *  much more health than the balance simulation gave them. Their bosses do not have it on top of what every boss
 *  gained the same day (CONFIG.pathogens: each boss's health × 1.35), so `bossToughness` takes it off again.
 *  (2026-12-28: the owner asked for the first three stages to be about 35% harder.) */
const FIRST_THREE = 1.35;
/** The organs. Nine of them had their vessels laid out anew on 2026-12-29 (the owner: "make better use of the
 *  distribution of the vessels on the battlefield, avoiding large open areas and clumped areas"): every one but the
 *  liver and the stomach. A vessel was turned as a whole about its end on the organ (a forked one about its fork), so
 *  its own course, its length, its fork and its places are the ones it had, and it is written with its outer stretch
 *  (`ext`: 200 from the left or the right, 125 from the top or the bottom, the length the zoomed-out map had given it),
 *  so pathogens have as far to come as they had. Its corner points are written to a tenth of a pixel and its first to
 *  a hundredth, to keep those lengths. tests/vesselSpread.test.ts holds the layouts to this. */
export const LEVELS: LevelDef[] = [
  {
    id: 'heart', title: 'The Heart', organ: 'Heart', tagline: 'Four vessels, one beating target.',
    twist: 'The first organ: learn lymph nodes, and sending cells up the vessels during the wave.',
    feature: 'Four vessels, one beating target',
    handicap: { text: 'Racing pulse: pathogens move 5% faster.', speed: 1.05 },
    toughness: 0.52 * FIRST_THREE, earlyToughness: 1.9, bossToughness: 1 / FIRST_THREE, // (0.52 until 2026-12-28; 0.65 and 1.21 until later on 2026-12-27: waves 1 to 5 a quarter tougher, the later ones gentler as viruses grew tougher)
    hp: 20, startEnergy: 200, cells: 1, income: 0.55,
    map: {
      center: { x: 800, y: 480 }, rx: 100, ry: 100, siteFractions: [0.2, 0.4, 0.6, 0.8],
      vessels: [
        { id: 'left', name: 'Left vessel', label: 'Left', ext: 200, pts: [{ x: -162.89, y: 158.58 }, { x: 37.1, y: 160 }, { x: 222.6, y: 258.4 }, { x: 401.5, y: 262.7 }, { x: 555.3, y: 378.2 }, { x: 682, y: 485 }] },
        { id: 'right', name: 'Right vessel', label: 'Right', ext: 200, pts: [{ x: 1761.85, y: 820.47 }, { x: 1562.8, y: 839.9 }, { x: 1355.9, y: 765 }, { x: 1232.8, y: 635.3 }, { x: 1063.5, y: 574 }, { x: 918, y: 500 }] },
        { id: 'lower', name: 'Lower vessel', label: 'Lower', ext: 125, pts: [{ x: 91.67, y: 1086.99 }, { x: 158.1, y: 981.1 }, { x: 234.6, y: 828.3 }, { x: 422.1, y: 767.8 }, { x: 585.4, y: 744.9 }, { x: 735, y: 615 }] },
        { id: 'upper', name: 'Upper vessel', label: 'Upper', ext: 125, pts: [{ x: 1420.87, y: -164 }, { x: 1420.8, y: -39 }, { x: 1370.5, y: 120.9 }, { x: 1190.4, y: 190.6 }, { x: 1010.2, y: 250.3 }, { x: 880, y: 372 }] },
      ],
    },
    // Ten teaching waves, each bringing one thing (the build menu and the cell bar open with them on a first time,
    // reveal.ts): 1 IgM, 2 the white cell, 3 IgA, 4 levelling up and a second front, 5 IgG, 6 the neutrophil and the
    // Immune Net, 7 viruses in numbers, 8 fever, 9 immune activation, 10 the boss. Hijackers wait for the lungs.
    waves: [
      {
        title: 'First infection',
        hint: 'Staph is coming: the map marks the vessel. Step 1: click beside that vessel, close to its wall, and place an IgM. Step 2: start the wave. Step 3: when the bacteria are on their way in, click their vessel to send a white cell up it to meet them (it costs energy). A few more come up a second vessel later: send another up that one.',
        groups: [{ type: 'saureus', vessel: 'left', count: 6, start: 1, interval: 3.4 }, { type: 'saureus', vessel: 'lower', count: 3, start: 14, interval: 3.4 }],
      },
      { title: 'Two vessels', hint: 'Staph up two vessels at once. One node cannot guard both: send a white cell up the vessel your node does not cover.',
        groups: [g('saureus', 'left', 4, 1, 3.4), g('saureus', 'lower', 4, 6, 3.4)] },
      { title: 'Fast viruses', hint: 'Viruses race in, too fast for an IgM alone. Put an IgA beside their vessel: its light hits slow whatever they strike, so your other nodes can land theirs.',
        groups: [g('saureus', 'lower', 3, 1, 4), g('virus', 'right', 9, 3, 0.35), g('virus', 'right', 7, 14, 0.35)] },
      { title: 'Two fronts', hint: 'Viruses up one vessel, staph up another. Click a node you have to evolve it: it grows stronger and learns something of its own. Build on any vessel the map marks as unguarded.',
        groups: [g('virus', 'right', 9, 4, 0.35), g('saureus', 'upper', 5, 1, 3.6), g('virus', 'right', 7, 16, 0.35)] },
      { title: 'Staph clusters', hint: 'More staph. Place an IgG, the sniper, and aim it at staph: it hits staph twice as hard as an IgM, and other bacteria half as hard.',
        groups: [g('saureus', 'upper', 7, 1, 3.4), g('saureus', 'left', 5, 8, 3.5), g('virus', 'lower', 9, 12, 0.4)] },
      { title: 'The net', hint: 'Some staph come in a capsule, a pale jelly coat your nodes barely get through. Only a combination opens it. Yours is the Immune Net: an IgA beside their vessel to coat them, then a neutrophil sent up it, which takes up to three at once. Keep energy for neutrophils.',
        groups: [g('saureus', 'left', 7, 1, 2.8), g('saureus', 'lower', 6, 6, 3), g('virus', 'right', 8, 10, 0.35)] },
      { title: 'Swarm', hint: 'Fast viruses up every vessel, and staph in capsules up one. IgA slows the viruses long enough for the rest to land, and coats the staph for the net.',
        groups: [g('virus', 'upper', 11, 2, 0.35), g('virus', 'right', 13, 8, 0.3), g('saureus', 'lower', 7, 4, 3), g('virus', 'left', 11, 16, 0.3), g('virus', 'upper', 9, 22, 0.35)] },
      { title: 'Fever', hint: 'Everything at once. If the wave gets away from you, raise a fever (the golden square with your cells, once an organ): for a few seconds every pathogen slows and burns, for a little of the heart\'s health.',
        groups: [g('saureus', 'upper', 8, 1, 3), g('virus', 'left', 12, 2, 0.3), g('virus', 'right', 10, 6, 0.3), g('virus', 'lower', 12, 10, 0.3), g('saureus', 'left', 6, 14, 3), g('virus', 'right', 10, 20, 0.3)] },
      { title: 'Immune activation', hint: 'Combinations raise immune activation, the meter with your cells: past its first line your defences hit harder. Past the red line a cytokine storm hits harder still, but hurts the heart.',
        groups: [g('saureus', 'left', 8, 1, 2.8), g('saureus', 'lower', 8, 4, 2.8), g('virus', 'right', 12, 6, 0.3), g('saureus', 'upper', 6, 10, 3), g('virus', 'upper', 10, 18, 0.35)] },
      {
        title: 'Boss: the staph colony',
        hint: 'A huge bacterial colony rushes in: the map marks its vessel. When it bursts, three bacteria spill out: keep nodes behind it.',
        groups: [{ type: 'colony', vessel: 'left', count: 1, start: 2, interval: 1 }, { type: 'virus', vessel: 'right', count: 11, start: 10, interval: 0.35 }],
      },
    ],
  },
  {
    id: 'lungs', title: 'The Lungs', organ: 'Lung', tagline: 'Every breath drags the infection deeper.',
    twist: 'Breathing: every few seconds the lungs inhale and everything in the vessels surges forward.',
    feature: 'Breathing surges',
    handicap: { text: 'Mucus: lymph nodes reach 5% less.', range: 0.95 },
    toughness: 0.53 * FIRST_THREE, earlyToughness: 2.04, bossToughness: 0.61 / FIRST_THREE, // (0.53 until 2026-12-28)
    hp: 20, startEnergy: 180, cells: 1, income: 0.94,
    surge: { every: 6, length: 1.4, factor: 2.2 }, intoOrgan: true,
    map: {
      center: { x: 800, y: 450 }, rx: 225, ry: 175, siteFractions: [0.2, 0.4, 0.6, 0.8],
      vessels: [
        { id: 'left', name: 'Left vessel', label: 'Left', ext: 200, pts: [{ x: -216.61, y: 470.21 }, { x: -49, y: 361.1 }, { x: 169.9, y: 339.8 }, { x: 319.9, y: 435.7 }],
          fork: { branches: [
            { id: 'leftLower', name: 'Lower left branch', label: 'Left lower', pts: [{ x: 451.5, y: 542.8 }, { x: 560, y: 524 }, { x: 665, y: 520 }] },
            { id: 'leftUpper', name: 'Upper left branch', label: 'Left upper', pts: [{ x: 472.1, y: 453.2 }, { x: 560, y: 432 }, { x: 655, y: 425 }] },
          ] } },
        { id: 'right', name: 'Right vessel', label: 'Right', ext: 200, pts: [{ x: 1782.5, y: 888.27 }, { x: 1597.7, y: 811.8 }, { x: 1363.4, y: 759.7 }, { x: 1245.2, y: 600.3 }],
          fork: { branches: [
            { id: 'rightUpper', name: 'Upper right branch', label: 'Right upper', pts: [{ x: 1133.5, y: 473.2 }, { x: 1040, y: 432 }, { x: 945, y: 425 }] },
            { id: 'rightLower', name: 'Lower right branch', label: 'Right lower', pts: [{ x: 1103.4, y: 533.9 }, { x: 1040, y: 524 }, { x: 935, y: 520 }] },
          ] } },
        { id: 'lower', name: 'Lower vessel', label: 'Lower', ext: 125, pts: [{ x: 601.6, y: 1170.83 }, { x: 583.8, y: 1047.1 }, { x: 574.3, y: 907.4 }, { x: 708.6, y: 818.1 }],
          fork: { branches: [
            { id: 'lowerRight', name: 'Right lower branch', label: 'Lower right', pts: [{ x: 836.5, y: 763.5 }, { x: 870, y: 660 }, { x: 880, y: 575 }] },
            { id: 'lowerLeft', name: 'Left lower branch', label: 'Lower left', pts: [{ x: 761.5, y: 717.9 }, { x: 730, y: 660 }, { x: 720, y: 575 }] },
          ] } },
        { id: 'upperLeft', name: 'Upper-left vessel', label: 'Upper left', ext: 125, pts: [{ x: 385.56, y: -170.75 }, { x: 393.5, y: -46 }, { x: 412.6, y: 104.1 }, { x: 552, y: 205 }],
          fork: { branches: [
            { id: 'upperLeftOuter', name: 'Outer upper-left branch', label: 'Upper left outer', pts: [{ x: 572.8, y: 290.8 }, { x: 610, y: 340 }, { x: 665, y: 370 }] },
            { id: 'upperLeftInner', name: 'Inner upper-left branch', label: 'Upper left inner', pts: [{ x: 639.2, y: 220.6 }, { x: 690, y: 285 }, { x: 728, y: 335 }] },
          ] } },
        { id: 'upperRight', name: 'Upper-right vessel', label: 'Upper right', ext: 125, pts: [{ x: 1316.34, y: -90.69 }, { x: 1285.7, y: 30.5 }, { x: 1229, y: 170.9 }, { x: 1068.5, y: 232.9 }],
          fork: { branches: [
            { id: 'upperRightInner', name: 'Inner upper-right branch', label: 'Upper right inner', pts: [{ x: 980.5, y: 243.1 }, { x: 910, y: 285 }, { x: 872, y: 335 }] },
            { id: 'upperRightOuter', name: 'Outer upper-right branch', label: 'Upper right outer', pts: [{ x: 1047.9, y: 318.7 }, { x: 990, y: 340 }, { x: 935, y: 370 }] },
          ] } },
      ],
    },
    waves: [
      { title: 'First breath', hint: 'Pneumococci are coming: an IgG aimed at them hits twice as hard. On every inhale, pathogens surge forward.',
        groups: [g('spneumo', 'left', 6, 1, 3.4), g('virus', 'right', 8, 6, 0.35), g('virus', 'upperRight', 6, 12, 0.35)] },
      { title: 'Deep breaths', hint: 'Viruses and bacteria on separate vessels, some bacteria in capsules. The new complement node beside an IgM or IgG opens them: put one on the vessel the card names.',
        groups: [g('virus', 'left', 8, 2, 0.3), g('saureus', 'lower', 5, 1, 3.2), g('virus', 'right', 8, 14, 0.3), g('kpneumo', 'upperLeft', 4, 8, 3.2)] },
      { title: 'Pneumonia', hint: 'Bacteria on four vessels, viruses on the last: pneumococci and staph are both round, thick-walled bacteria, so one IgG aimed at either hits both hard. Klebsiella is a thin-walled rod.',
        groups: [g('spneumo', 'left', 5, 1, 3.2), g('kpneumo', 'right', 5, 4, 3.2), g('spneumo', 'lower', 4, 10, 3.2), g('virus', 'lower', 8, 20, 0.3), g('saureus', 'upperRight', 4, 6, 3.2), g('virus', 'upperLeft', 8, 14, 0.3)] },
      { title: 'Coughing fit', hint: 'New: hijacker viruses. One that touches a white cell gets inside it and turns it against the lung. Kill them before they reach your cells, or keep your cells away from them; they ride the surges.',
        groups: [g('kpneumo', 'lower', 6, 1, 2.6), g('virus', 'right', 10, 2, 0.3), g('hijacker', 'left', 5, 4, 1), g('hijacker', 'right', 4, 16, 1), g('virus', 'left', 8, 20, 0.3), g('virus', 'upperRight', 8, 10, 0.3)] },
      { title: 'Short of breath', hint: 'Pneumonia, hijackers and viruses, each on vessels of their own. Spread your nodes: the mother virus comes next.',
        groups: [g('spneumo', 'lower', 6, 1, 3), g('kpneumo', 'upperLeft', 5, 3, 3), g('saureus', 'left', 5, 4, 3), g('virus', 'right', 10, 6, 0.3), g('hijacker', 'upperRight', 5, 10, 1), g('virus', 'lower', 8, 18, 0.3)] },
      { title: 'Boss: the mother virus', hint: 'A mother virus is coming, shedding new viruses as it goes. Every breath carries the brood faster.',
        groups: [g('flu', 'lower', 1, 2, 1), g('spneumo', 'left', 4, 6, 3), g('virus', 'upperLeft', 6, 14, 0.3)] },
    ],
  },
  {
    id: 'liver', seed: 4, title: 'The Liver', organ: 'Liver', tagline: 'Everything from the gut comes here first.',
    twist: 'The portal vein brings a long column of gut bacteria, and during a wave E. coli breaks out of the gut behind the map, at random times, onto the vessels it runs under. But the liver regrows: it regains health after every wave. Fall to half health and the gallbladder bursts: bile destroys two of your lymph nodes.',
    feature: 'Regrows; the gallbladder can burst',
    handicap: { text: 'Fatty liver: every lymph node costs 5 more energy.', nodeCost: 5 },
    toughness: 0.763 * FIRST_THREE, earlyToughness: 1.56, bossToughness: 1 / FIRST_THREE, // (0.763 until 2026-12-28)
    hp: 24, startEnergy: 240, cells: 1, regenPerWave: 2, income: 1.1, gallbladder: { at: 0.5, nodes: 2 },
    // the small bowel, looping behind the map: under the portal vein, the lower vessel and the artery along the
    // bottom, down the left past the bile duct and across the top under the upper vessels; E. coli leaks out of it
    // (bacterial translocation)
    gut: {
      courses: [
        [{ x: 104, y: 825 }, { x: 220, y: 985 }, { x: 360, y: 1045 }, { x: 440, y: 695 }, { x: 580, y: 985 }, { x: 760, y: 1055 }, { x: 870, y: 775 }, { x: 980, y: 865 }, { x: 1100, y: 1055 }, { x: 1250, y: 975 }, { x: 1380, y: 835 }, { x: 1500, y: 635 }, { x: 1680, y: 495 }, { x: 1840, y: 435 }],
        [{ x: -20, y: -165 }, { x: 50, y: -5 }, { x: -80, y: 125 }, { x: 10, y: 295 }, { x: 180, y: 415 }, { x: 30, y: 575 }, { x: -90, y: 675 }, { x: -160, y: 805 }],
        [{ x: 130, y: -65 }, { x: 320, y: -85 }, { x: 500, y: -15 }, { x: 700, y: -65 }, { x: 900, y: 15 }, { x: 1100, y: -55 }, { x: 1300, y: 15 }, { x: 1500, y: -25 }, { x: 1650, y: 55 }, { x: 1840, y: 35 }],
      ],
      perWave: [3, 4, 6, 7, 7, 6], type: 'ecoli', from: 4,
    },
    map: {
      center: { x: 900, y: 360 }, rx: 300, ry: 150, siteFractions: [0.18, 0.36, 0.54, 0.72, 0.88],
      vessels: [
        { id: 'portal', name: 'Portal vein', label: 'Portal vein (from the gut)', pts: [{ x: -40, y: 900 }, { x: 220, y: 900 }, { x: 400, y: 820 }, { x: 330, y: 690 }, { x: 470, y: 600 }],
          fork: { branches: [
            { id: 'portalLeft', name: 'Left portal branch', label: 'Portal left', pts: [{ x: 560, y: 520 }, { x: 645, y: 452 }] },
            { id: 'portalRight', name: 'Right portal branch', label: 'Portal right', pts: [{ x: 640, y: 610 }, { x: 760, y: 560 }, { x: 800, y: 505 }] },
          ] } },
        { id: 'artery', name: 'Hepatic artery', label: 'Artery', pts: [{ x: 1640, y: 820 }, { x: 1420, y: 800 }, { x: 1300, y: 740 }],
          fork: { branches: [
            { id: 'arteryLower', name: 'Lower artery branch', label: 'Artery lower', pts: [{ x: 1200, y: 690 }, { x: 1100, y: 580 }, { x: 1000, y: 480 }] },
            { id: 'arteryUpper', name: 'Upper artery branch', label: 'Artery upper', pts: [{ x: 1320, y: 640 }, { x: 1250, y: 520 }, { x: 1172, y: 432 }] },
          ] } },
        { id: 'upperRight', name: 'Upper-right vessel', label: 'Upper right', pts: [{ x: 1500, y: -40 }, { x: 1450, y: 100 }, { x: 1300, y: 180 }],
          fork: { branches: [
            { id: 'upperRightInner', name: 'Inner upper-right branch', label: 'Upper right inner', pts: [{ x: 1198, y: 185 }, { x: 1070, y: 235 }] },
            { id: 'upperRightOuter', name: 'Outer upper-right branch', label: 'Upper right outer', pts: [{ x: 1232, y: 257 }, { x: 1174, y: 296 }] },
          ] } },
        { id: 'upper', name: 'Upper vessel', label: 'Upper', pts: [{ x: 420, y: -40 }, { x: 440, y: 100 }, { x: 560, y: 180 }],
          fork: { branches: [
            { id: 'upperLeft', name: 'Left upper branch', label: 'Upper left', pts: [{ x: 621, y: 245 }, { x: 651, y: 265 }] },
            { id: 'upperRight', name: 'Right upper branch', label: 'Upper right', pts: [{ x: 649, y: 171 }, { x: 782, y: 215 }] },
          ] } },
        { id: 'lower', name: 'Lower vessel', label: 'Lower', pts: [{ x: 1000, y: 1040 }, { x: 960, y: 900 }, { x: 860, y: 780 }],
          fork: { branches: [
            { id: 'lowerRight', name: 'Right lower branch', label: 'Lower right', pts: [{ x: 920, y: 652 }, { x: 980, y: 507 }] },
            { id: 'lowerLeft', name: 'Left lower branch', label: 'Lower left', pts: [{ x: 840, y: 640 }, { x: 820, y: 507 }] },
          ] } },
        // the bile duct: gut bacteria climbing it against the flow of bile (ascending cholangitis)
        { id: 'bile', name: 'Bile duct', label: 'Bile duct (from the gut)', pts: [{ x: -40, y: 250 }, { x: 90, y: 300 }, { x: 70, y: 430 }, { x: 190, y: 510 }, { x: 310, y: 440 }, { x: 260, y: 320 }, { x: 380, y: 270 }, { x: 440, y: 350 }],
          fork: { branches: [
            { id: 'bileUpper', name: 'Upper bile branch', label: 'Bile upper', pts: [{ x: 500, y: 300 }, { x: 600, y: 322 }] },
            { id: 'bileLower', name: 'Lower bile branch', label: 'Bile lower', pts: [{ x: 500, y: 410 }, { x: 600, y: 396 }] },
          ] } },
      ],
    },
    waves: [
      { title: 'From the gut', hint: 'E. coli comes up from the gut. Line its vessel with nodes; IgG aimed at E. coli (or any thin-walled rod) hits hard.',
        groups: [g('ecoli', 'portal', 7, 1, 3), g('virus', 'upperRight', 11, 10, 0.35)] },
      { title: 'Two supplies', hint: 'The gut keeps sending bacteria, now up a second vessel too; viruses arrive by others.',
        groups: [g('ecoli', 'portal', 13, 1, 2.6), g('ecoli', 'bile', 2, 14, 3), g('virus', 'artery', 16, 6, 0.3), g('virus', 'upper', 11, 14, 0.3), g('saureus', 'upperRight', 6, 4, 3)] },
      { title: 'Abscess', hint: 'Klebsiella on two vessels, with viruses on two more.',
        groups: [g('kpneumo', 'lower', 8, 4, 3), g('kpneumo', 'bile', 2, 12, 3.5), g('virus', 'artery', 17, 12, 0.3), g('virus', 'upperRight', 13, 16, 0.3)] },
      { title: 'Hepatitis', hint: 'Hijackers on two vessels while the gut keeps up the pressure.',
        groups: [g('kpneumo', 'portal', 10, 1, 2.2), g('ecoli', 'bile', 2, 18, 3), g('hijacker', 'artery', 10, 5, 1), g('virus', 'lower', 20, 8, 0.3), g('hijacker', 'upper', 7, 14, 1), g('saureus', 'upperRight', 9, 6, 3)] },
      { title: 'Cirrhosis', hint: 'The gut floods one vessel with E. coli, Klebsiella climbs another and hijackers come by a third. Hold the vessel the E. coli take: the giant comes next.',
        groups: [g('ecoli', 'portal', 12, 1, 2.4), g('kpneumo', 'lower', 7, 4, 3), g('saureus', 'upper', 7, 6, 3), g('virus', 'artery', 18, 8, 0.3), g('ecoli', 'bile', 2, 12, 3), g('hijacker', 'upperRight', 6, 12, 1)] },
      { title: 'Boss: the hepatitis giant', hint: 'It regrows as it climbs. Stack enough damage along its vessel to outpace it.',
        groups: [g('hepatitis', 'portal', 1, 2, 1), g('ecoli', 'bile', 2, 10, 3), g('virus', 'artery', 16, 10, 0.3), g('virus', 'upperRight', 14, 16, 0.3)] },
    ],
  },
  {
    id: 'kidney', seed: 5, title: 'The Kidney', organ: 'Kidney', tagline: 'The filter, and the last stand.',
    twist: 'Filtration: pathogens crawl through the last stretch of every vessel, so nodes near the kidney get extra time. Each wave, the pathogens come 14% tougher.',
    feature: 'Filtration; tougher every wave',
    handicap: { text: 'Stagnant blood: every 20 s a pathogen survives, it splits off another at half health (twice at most; not bosses).', multiply: { every: 20, hp: 0.5, times: 2 } },
    toughness: 0.92, earlyToughness: 1.54, // (0.88 and 1.3 until nodes could stand anywhere, 2026-12-27: they reach more)
    hp: 20, startEnergy: 170, cells: 1, income: 1.6, waveHpGrowth: 0.14,
    filtration: { fraction: 0.28, factor: 0.6 },
    map: {
      center: { x: 800, y: 470 }, rx: 130, ry: 190, siteFractions: [0.2, 0.4, 0.6, 0.8],
      vessels: [
        { id: 'left', name: 'Left vessel', label: 'Left', ext: 200, pts: [{ x: -226.02, y: 388.66 }, { x: -37, y: 454 }, { x: 201.4, y: 405.1 }, { x: 383.9, y: 468.4 }],
          fork: { branches: [
            { id: 'leftUpper', name: 'Left upper branch', label: 'Left upper', pts: [{ x: 560, y: 420.6 }, { x: 675, y: 420 }] },
            { id: 'leftLower', name: 'Left lower branch', label: 'Left lower', pts: [{ x: 531.5, y: 581.6 }, { x: 682, y: 560 }] },
          ] } },
        { id: 'right', name: 'Right vessel', label: 'Right', ext: 200, pts: [{ x: 1798.73, y: 427.34 }, { x: 1638.7, y: 547.3 }, { x: 1401, y: 591.9 }, { x: 1228.3, y: 552.3 }],
          fork: { branches: [
            { id: 'rightUpper', name: 'Right upper branch', label: 'Right upper', pts: [{ x: 1050.4, y: 458.2 }, { x: 926, y: 460 }] },
            { id: 'rightLower', name: 'Right lower branch', label: 'Right lower', pts: [{ x: 1081.1, y: 637.3 }, { x: 910, y: 570 }] },
          ] } },
        { id: 'upper', name: 'Upper vessel', label: 'Upper', ext: 125, pts: [{ x: 1026.86, y: -187.14 }, { x: 1001.2, y: -64.8 }, { x: 966.3, y: 86.5 }, { x: 918.4, y: 148.1 }],
          fork: { branches: [
            { id: 'upperInner', name: 'Upper inner branch', label: 'Upper inner', pts: [{ x: 872, y: 183.4 }, { x: 830, y: 286 }] },
            { id: 'upperOuter', name: 'Upper outer branch', label: 'Upper outer', pts: [{ x: 992.9, y: 234.5 }, { x: 905, y: 355 }] },
          ] } },
        { id: 'topLeft', name: 'Top-left vessel', label: 'Top left', ext: 125, pts: [{ x: 346.1, y: -130.14 }, { x: 374.9, y: -8.5 }, { x: 435.6, y: 147.8 }, { x: 592, y: 237.5 }],
          fork: { branches: [
            { id: 'topLeftLower', name: 'Lower top-left branch', label: 'Top left lower', pts: [{ x: 618, y: 321.4 }, { x: 692, y: 363 }] },
            { id: 'topLeftUpper', name: 'Upper top-left branch', label: 'Top left upper', pts: [{ x: 679.3, y: 249.4 }, { x: 755, y: 291 }] },
          ] } },
        { id: 'lower', name: 'Lower vessel', label: 'Lower', ext: 125, pts: [{ x: 246.7, y: 1144.5 }, { x: 297.3, y: 1030.2 }, { x: 396.7, y: 870.8 }, { x: 584.9, y: 812.6 }],
          fork: { branches: [
            { id: 'lowerRight', name: 'Right lower branch', label: 'Lower right', pts: [{ x: 745.9, y: 763.2 }, { x: 810, y: 659 }] },
            { id: 'lowerLeft', name: 'Left lower branch', label: 'Lower left', pts: [{ x: 681.3, y: 679.8 }, { x: 733, y: 632 }] },
          ] } },
      ],
    },
    waves: [
      { title: 'Filtration', hint: 'E. coli climbs from the bladder. Pathogens slow down near the kidney (the striped stretch), so nodes there fire for longer.',
        groups: [g('ecoli', 'left', 6, 1, 3.2), g('virus', 'upper', 10, 6, 0.3), g('virus', 'topLeft', 6, 12, 0.3)] },
      { title: 'Stones and swarms', hint: 'Viruses, bacteria and, behind them, hijackers: each on a vessel of its own.',
        groups: [g('virus', 'right', 8, 2, 0.3), g('ecoli', 'lower', 4, 1, 3.2), g('hijacker', 'left', 3, 12, 1), g('saureus', 'topLeft', 4, 4, 3)] },
      { title: 'Infection spreads', hint: 'Hijackers on two vessels. Only send a white cell where you can keep it safe.',
        groups: [g('ecoli', 'right', 6, 1, 2.6), g('hijacker', 'upper', 7, 3, 1), g('virus', 'left', 10, 6, 0.3), g('hijacker', 'lower', 7, 10, 1), g('virus', 'topLeft', 8, 14, 0.3)] },
      { title: 'Sepsis', hint: 'Everything at once, up every vessel: hijackers behind the bacteria, and viruses in numbers.',
        groups: [g('ecoli', 'left', 6, 1, 3), g('saureus', 'right', 6, 2, 3), g('virus', 'upper', 10, 6, 0.3), g('hijacker', 'left', 4, 10, 1), g('hijacker', 'right', 4, 14, 1), g('virus', 'lower', 8, 18, 0.3), g('hijacker', 'upper', 4, 22, 1), g('virus', 'topLeft', 8, 8, 0.3)] },
      { title: 'Pyelonephritis', hint: 'The infection climbs to the kidney itself: E. coli on two vessels, staph on another, hijackers on another. Each wave here is tougher than the last.',
        groups: [g('ecoli', 'right', 7, 1, 2.8), g('saureus', 'upper', 5, 3, 3), g('virus', 'left', 10, 4, 0.3), g('ecoli', 'topLeft', 5, 5, 3), g('hijacker', 'lower', 5, 8, 1), g('virus', 'right', 8, 16, 0.3)] },
      { title: 'Boss: sepsis', hint: 'A giant hijacker infects every white cell it touches. Keep white cells off its vessel unless your nodes can kill it first; a basophil makes that easier.',
        groups: [g('sepsis', 'upper', 1, 2, 1), g('ecoli', 'left', 6, 4, 3), g('virus', 'right', 8, 12, 0.3), g('saureus', 'topLeft', 4, 8, 3)] },
    ],
  },
  {
    id: 'spleen', seed: 6, title: 'The Spleen', organ: 'Spleen', tagline: 'The body\'s own immune organ.',
    twist: 'It fights back: the spleen is a reservoir of immune cells, so each pathogen that gets through makes it send a fresh white cell straight back out along that vessel, free (up to 3 a wave).',
    feature: 'Strikes back when breached',
    handicap: { text: 'Enlarged: white cells move 15% slower.', cellSpeed: 0.85 },
    toughness: 1.1,
    hp: 22, startEnergy: 180, cells: 1, income: 1.1,
    counter: { perWave: 3 },
    map: {
      center: { x: 800, y: 480 }, rx: 150, ry: 210, siteFractions: [0.2, 0.4, 0.6, 0.8],
      vessels: [
        { id: 'left', name: 'Left vessel', label: 'Left', ext: 200, pts: [{ x: -169.27, y: 420.72 }, { x: -32.5, y: 274.8 }, { x: 207.5, y: 255.1 }, { x: 387.4, y: 305.3 }],
          fork: { branches: [
            { id: 'leftUpper', name: 'Left upper branch', label: 'Left upper', pts: [{ x: 527, y: 315.2 }, { x: 665, y: 390 }] },
            { id: 'leftLower', name: 'Left lower branch', label: 'Left lower', pts: [{ x: 504.7, y: 437.8 }, { x: 650, y: 480 }] },
          ] } },
        { id: 'right', name: 'Right vessel', label: 'Right', ext: 200, pts: [{ x: 1763.72, y: 349.53 }, { x: 1618.7, y: 211.8 }, { x: 1377.9, y: 214.6 }, { x: 1203.4, y: 281.4 }],
          fork: { branches: [
            { id: 'rightUpper', name: 'Right upper branch', label: 'Right upper', pts: [{ x: 1065.2, y: 303.9 }, { x: 935, y: 395 }] },
            { id: 'rightLower', name: 'Right lower branch', label: 'Right lower', pts: [{ x: 1086.1, y: 413.8 }, { x: 950, y: 480 }] },
          ] } },
        { id: 'lowerLeft', name: 'Lower-left vessel', label: 'Lower left', ext: 125, pts: [{ x: 195.1, y: 1085.79 }, { x: 254.3, y: 975.7 }, { x: 345.5, y: 821.8 }, { x: 490.8, y: 752 }],
          fork: { branches: [
            { id: 'lowerLeftInner', name: 'Lower-left inner branch', label: 'Inner', pts: [{ x: 617.5, y: 707.9 }, { x: 720, y: 660 }] },
            { id: 'lowerLeftOuter', name: 'Lower-left outer branch', label: 'Outer', pts: [{ x: 516, y: 633 }, { x: 668, y: 585 }] },
          ] } },
        { id: 'lowerRight', name: 'Lower-right vessel', label: 'Lower right', ext: 125, pts: [{ x: 1409.39, y: 1090.37 }, { x: 1310.9, y: 1013.4 }, { x: 1232.2, y: 852.8 }, { x: 1073, y: 751.5 }],
          fork: { branches: [
            { id: 'lowerRightInner', name: 'Inner lower-right branch', label: 'Lower right inner', pts: [{ x: 1020.3, y: 649.8 }, { x: 920, y: 609 }] },
            { id: 'lowerRightOuter', name: 'Outer lower-right branch', label: 'Lower right outer', pts: [{ x: 961.3, y: 729.4 }, { x: 853, y: 678 }] },
          ] } },
        { id: 'upper', name: 'Upper vessel', label: 'Upper', ext: 125, pts: [{ x: 630.85, y: -187.13 }, { x: 643.8, y: -62.8 }, { x: 687.6, y: 73.5 }, { x: 807, y: 168.6 }],
          fork: { branches: [
            { id: 'upperLeft', name: 'Left upper branch', label: 'Upper left', pts: [{ x: 776, y: 225 }, { x: 763, y: 277 }] },
            { id: 'upperRight', name: 'Right upper branch', label: 'Upper right', pts: [{ x: 849.2, y: 217.2 }, { x: 837, y: 277 }] },
          ] } },
        { id: 'lower', name: 'Lower vessel', label: 'Lower', ext: 125, pts: [{ x: 1062.33, y: 1147.91 }, { x: 993.3, y: 1043.7 }, { x: 956, y: 903 }, { x: 857.9, y: 801.1 }, { x: 800, y: 690 }] },
      ],
    },
    waves: [
      { title: 'Encapsulated', hint: 'The spleen clears bacteria in thick capsules: pneumococci, meningococci, Klebsiella. Aim IgG at them. Whatever gets through, the spleen strikes back: a fresh white cell goes out along that vessel, free, up to 3 a wave.',
        groups: [g('spneumo', 'left', 8, 1, 3.2), g('saureus', 'upper', 5, 4, 3.4), g('virus', 'right', 8, 8, 0.35)] },
      { title: 'Two capsules', hint: 'Meningococci on one vessel, Klebsiella on another: both wear capsules, so an IgG aimed at either does well.',
        groups: [g('nmening', 'lowerLeft', 4, 1, 3), g('kpneumo', 'right', 4, 3, 3.2), g('virus', 'upper', 6, 10, 0.3), g('saureus', 'lower', 3, 6, 3)] },
      { title: 'Hijacked', hint: 'Hijackers are among them: keep your white cells, and the ones the spleen sends back, away from their vessel.',
        groups: [g('spneumo', 'left', 8, 1, 3), g('nmening', 'lowerRight', 7, 3, 3), g('hijacker', 'upper', 4, 8, 1), g('kpneumo', 'lower', 6, 5, 3), g('virus', 'right', 10, 14, 0.3)] },
      { title: 'Sepsis of the blood', hint: 'Everything at once, up every vessel.',
        groups: [g('spneumo', 'right', 8, 1, 2.8), g('nmening', 'left', 8, 3, 2.8), g('kpneumo', 'lowerLeft', 7, 5, 3), g('saureus', 'lowerRight', 6, 2, 3), g('hijacker', 'upper', 5, 10, 1), g('virus', 'lower', 12, 14, 0.3)] },
      { title: 'Overwhelming infection', hint: 'Capsules on most vessels: pneumococcus, meningococcus and Klebsiella, and hijackers on one. Let the spleen strike back where they get through.',
        groups: [g('spneumo', 'lower', 8, 1, 2.8), g('nmening', 'upper', 7, 3, 2.8), g('saureus', 'lowerRight', 5, 4, 3), g('kpneumo', 'right', 6, 5, 3), g('hijacker', 'lowerLeft', 5, 10, 1), g('virus', 'left', 12, 12, 0.3)] },
      { title: 'Boss: malaria', hint: 'The malaria parasite (Plasmodium) hides in red blood cells: nothing can hit it then. IgM and IgE wear it down; IgG barely scratches it.',
        groups: [g('plasmodium', 'lowerLeft', 1, 2, 1), g('spneumo', 'left', 8, 6, 3), g('virus', 'right', 13, 12, 0.3)] },
    ],
  },
  {
    id: 'marrow', seed: 7, title: 'The Bone Marrow', organ: 'Marrow', tagline: 'Where white cells are born.',
    twist: 'It makes white cells: yours come out stronger every wave, with 25% more health and damage for each wave cleared.',
    feature: 'Stronger white cells every wave',
    handicap: { text: 'Brittle bone: IgE burns out a wave sooner.', igeLife: -1 },
    iggPerTarget: { mtb: 3 },
    hp: 24, startEnergy: 200, cells: 1, income: 1.36, toughness: 0.93, // (0.63 until nodes could stand anywhere, 2026-12-27: they reach more)
    cellBoost: { perWave: 0.25 },
    map: {
      center: { x: 800, y: 480 }, rx: 260, ry: 120, siteFractions: [0.2, 0.4, 0.6, 0.8],
      vessels: [
        { id: 'topLeft', name: 'Upper-left vessel', label: 'Upper left', ext: 125, pts: [{ x: 169.1, y: -170.99 }, { x: 167.4, y: -46 }, { x: 225.1, y: 114.8 }, { x: 403.9, y: 197.4 }],
          fork: { branches: [
            { id: 'topLeftOuter', name: 'Upper-left outer branch', label: 'Outer', pts: [{ x: 469.9, y: 300.1 }, { x: 576, y: 418 }] },
            { id: 'topLeftInner', name: 'Upper-left inner branch', label: 'Inner', pts: [{ x: 584, y: 236.7 }, { x: 690, y: 372 }] },
          ] } },
        { id: 'topMid', name: 'Upper vessel', label: 'Upper', ext: 125, pts: [{ x: 858.81, y: -165.1 }, { x: 858.8, y: -40.1 }, { x: 899.2, y: 109.8 }, { x: 839.6, y: 239.9 }, { x: 822, y: 360 }] },
        { id: 'topRight', name: 'Upper-right vessel', label: 'Upper right', ext: 125, pts: [{ x: 1567.94, y: -86.11 }, { x: 1478.3, y: 1 }, { x: 1396.9, y: 151.3 }, { x: 1207.6, y: 205.8 }],
          fork: { branches: [
            { id: 'topRightOuter', name: 'Upper-right outer branch', label: 'Outer', pts: [{ x: 1130.3, y: 300.3 }, { x: 1024, y: 418 }] },
            { id: 'topRightInner', name: 'Upper-right inner branch', label: 'Inner', pts: [{ x: 1027.9, y: 247 }, { x: 910, y: 372 }] },
          ] } },
        { id: 'bottomLeft', name: 'Lower-left vessel', label: 'Lower left', ext: 125, pts: [{ x: 53.24, y: 1087.4 }, { x: 91.5, y: 968.4 }, { x: 182.8, y: 823.9 }, { x: 375.3, y: 782.2 }],
          fork: { branches: [
            { id: 'bottomLeftOuter', name: 'Lower-left outer branch', label: 'Outer', pts: [{ x: 453.8, y: 688.2 }, { x: 576, y: 542 }] },
            { id: 'bottomLeftInner', name: 'Lower-left inner branch', label: 'Inner', pts: [{ x: 555.1, y: 741.2 }, { x: 690, y: 588 }] },
          ] } },
        { id: 'bottomMid', name: 'Lower vessel', label: 'Lower', ext: 125, pts: [{ x: 641.5, y: 1147.13 }, { x: 693.6, y: 1033.5 }, { x: 669.7, y: 880.1 }, { x: 743.1, y: 757.2 }, { x: 778, y: 600 }] },
        { id: 'bottomRight', name: 'Lower-right vessel', label: 'Lower right', ext: 125, pts: [{ x: 1521.49, y: 1086.18 }, { x: 1487.1, y: 966 }, { x: 1382.9, y: 830.6 }, { x: 1187.3, y: 806.8 }],
          fork: { branches: [
            { id: 'bottomRightOuter', name: 'Lower-right outer branch', label: 'Outer', pts: [{ x: 1112.1, y: 710.6 }, { x: 1024, y: 542 }] },
            { id: 'bottomRightInner', name: 'Lower-right inner branch', label: 'Inner', pts: [{ x: 1007.1, y: 767.6 }, { x: 910, y: 588 }] },
          ] } },
      ],
    },
    waves: [
      { title: 'Osteomyelitis', hint: 'Staph has reached the bone. White cells start plain here: the marrow sends them out stronger after every wave you clear.',
        groups: [g('saureus', 'topLeft', 8, 1, 2.8), g('saureus', 'bottomRight', 6, 4, 3), g('virus', 'topMid', 8, 8, 0.35)] },
      { title: 'A slow cough', hint: 'TB (tuberculosis): slow, tough and hard to see. Aim IgG at it if you have the target.',
        groups: [g('mtb', 'topRight', 6, 1, 3.4), g('saureus', 'topLeft', 7, 3, 3), g('ecoli', 'bottomMid', 4, 6, 3), g('virus', 'bottomRight', 8, 10, 0.3)] },
      { title: 'Seeded in the bone', hint: 'Tuberculosis on several vessels, hijackers on another.',
        groups: [g('mtb', 'topLeft', 5, 1, 3.2), g('mtb', 'bottomRight', 4, 4, 3.2), g('ecoli', 'topMid', 7, 6, 3), g('hijacker', 'bottomMid', 4, 9, 1), g('saureus', 'bottomLeft', 6, 3, 3), g('virus', 'topRight', 10, 14, 0.3)] },
      { title: 'Every side', hint: 'Every vessel at once. Your white cells come out almost twice as strong by now: send them where the bacteria are thickest.',
        groups: [g('mtb', 'bottomLeft', 5, 1, 3.2), g('saureus', 'topRight', 9, 2, 2.6), g('ecoli', 'bottomRight', 6, 4, 3.2), g('mtb', 'topMid', 3, 6, 3.4), g('hijacker', 'topLeft', 5, 10, 1), g('virus', 'bottomMid', 12, 14, 0.3)] },
      { title: 'Spreading through bone', hint: 'TB, staph and hijackers, each on vessels of their own. TB is slow and very tough, and a neutrophil only does it half harm.',
        groups: [g('mtb', 'topMid', 5, 1, 3.2), g('saureus', 'bottomLeft', 8, 2, 2.6), g('ecoli', 'topRight', 6, 4, 3), g('mtb', 'bottomRight', 4, 5, 3.2), g('hijacker', 'bottomMid', 5, 10, 1), g('virus', 'topLeft', 12, 14, 0.3)] },
      { title: 'Boss: the TB nodule', hint: 'A TB nodule (a granuloma): bacteria walled in by your own cells. Every antibody strike chips the wall; until it breaks, everything does a quarter damage. A neutrophil breaks it at once.',
        groups: [g('granuloma', 'topLeft', 1, 2, 1), g('mtb', 'bottomRight', 6, 6, 3), g('virus', 'topRight', 10, 12, 0.3)] },
    ],
  },
  {
    id: 'stomach', seed: 8, goldMul: 0.75, title: 'The Stomach', organ: 'Stomach', tagline: 'A bath of acid at the end of every vessel.',
    damageMul: { hpylori: 2 },
    twist: 'Acid: on the last third of every vessel, pathogens lose 2 health a second. H. pylori feeds on it and gains health there instead.',
    feature: 'Acid; H. pylori feeds on it',
    handicap: { text: 'Churning: cells cost 15% more energy.', cellCost: 1.15 },
    toughness: 1.14, bossToughness: 0.96, // (1.02 and 0.88 until nodes could stand anywhere)
    hp: 28, startEnergy: 180, cells: 1, income: 1.35,
    acid: { fraction: 0.33, dps: 3, every: 6, width: 1.3, proofHeal: 7, proofGuard: 0.5 },
    map: {
      // seven vessels and a boss that tunnels between them: the stomach keeps five sites a vessel
      center: { x: 800, y: 500 }, rx: 200, ry: 150, siteFractions: [0.2, 0.35, 0.5, 0.65, 0.8],
      vessels: [
        { id: 'topLeft', name: 'Upper-left vessel', label: 'Upper left', pts: [{ x: 180, y: -40 }, { x: 240, y: 120 }, { x: 410, y: 200 }],
          fork: { branches: [
            { id: 'topLeftOuter', name: 'Upper-left outer branch', label: 'Outer', pts: [{ x: 500, y: 300 }, { x: 628, y: 424 }] },
            { id: 'topLeftInner', name: 'Upper-left inner branch', label: 'Inner', pts: [{ x: 590, y: 220 }, { x: 706, y: 368 }] },
          ] } },
        { id: 'top', name: 'Upper vessel', label: 'Upper', pts: [{ x: 820, y: -40 }, { x: 780, y: 110 }, { x: 810, y: 240 }, { x: 800, y: 350 }] },
        { id: 'topRight', name: 'Upper-right vessel', label: 'Upper right', pts: [{ x: 1420, y: -40 }, { x: 1360, y: 120 }, { x: 1190, y: 200 }],
          fork: { branches: [
            { id: 'topRightOuter', name: 'Upper-right outer branch', label: 'Outer', pts: [{ x: 1100, y: 300 }, { x: 972, y: 424 }] },
            { id: 'topRightInner', name: 'Upper-right inner branch', label: 'Inner', pts: [{ x: 1010, y: 220 }, { x: 894, y: 368 }] },
          ] } },
        { id: 'left', name: 'Left vessel', label: 'Left', pts: [{ x: -40, y: 500 }, { x: 180, y: 470 }, { x: 400, y: 510 }],
          fork: { branches: [
            { id: 'leftLower', name: 'Lower left branch', label: 'Left lower', pts: [{ x: 502, y: 545 }, { x: 608, y: 542 }] },
            { id: 'leftUpper', name: 'Upper left branch', label: 'Left upper', pts: [{ x: 498, y: 465 }, { x: 608, y: 458 }] },
          ] } },
        { id: 'right', name: 'Right vessel', label: 'Right', pts: [{ x: 1640, y: 500 }, { x: 1420, y: 530 }, { x: 1200, y: 490 }, { x: 1000, y: 500 }] },
        { id: 'bottomLeft', name: 'Lower-left vessel', label: 'Lower left', pts: [{ x: 180, y: 1040 }, { x: 240, y: 880 }, { x: 410, y: 800 }],
          fork: { branches: [
            { id: 'bottomLeftOuter', name: 'Lower-left outer branch', label: 'Outer', pts: [{ x: 500, y: 700 }, { x: 628, y: 576 }] },
            { id: 'bottomLeftInner', name: 'Lower-left inner branch', label: 'Inner', pts: [{ x: 590, y: 780 }, { x: 706, y: 632 }] },
          ] } },
        // (it comes up from the bottom left of the corner the small map covers, so its stem has room for sites)
        { id: 'bottomRight', name: 'Lower-right vessel', label: 'Lower right', pts: [{ x: 1300, y: 1040 }, { x: 1230, y: 900 }, { x: 1110, y: 810 }],
          fork: { branches: [
            { id: 'bottomRightOuter', name: 'Lower-right outer branch', label: 'Outer', pts: [{ x: 1080, y: 700 }, { x: 972, y: 576 }] },
            { id: 'bottomRightInner', name: 'Lower-right inner branch', label: 'Inner', pts: [{ x: 1010, y: 780 }, { x: 894, y: 632 }] },
          ] } },
      ],
    },
    waves: [
      { title: 'Something it ate', hint: 'Salmonella: fast, in groups. The acid sloshes from vessel to vessel, pooling on the last third of whichever it lies in: it wears down everything that gets that far, so slow them before they arrive.',
        groups: [g('salmonella', 'left', 4, 1, 1.8), g('salmonella', 'bottomLeft', 3, 5, 1.8), g('saureus', 'right', 5, 4, 3), g('virus', 'top', 7, 8, 0.35)] },
      { title: 'Acid-proof', hint: 'H. pylori shrugs off acid and does double harm to the stomach: kill it before it arrives. An IgG aimed at H. pylori (borrow the target) hits it twice as hard.',
        groups: [g('hpylori', 'topLeft', 2, 1, 3.2), g('hpylori', 'bottomRight', 2, 4, 3.2), g('hpylori', 'top', 1, 7, 3.2), g('salmonella', 'right', 5, 3, 1.8), g('salmonella', 'bottomLeft', 4, 8, 1.8), g('saureus', 'left', 5, 6, 3), g('virus', 'top', 9, 10, 0.3)] },
      { title: 'Ulcer', hint: 'H. pylori on two vessels, hijackers on another, and jumping viruses: a third of the way in, each leaps once to another vessel.',
        groups: [g('hpylori', 'topRight', 3, 1, 3), g('hpylori', 'topLeft', 3, 5, 3.2), g('hpylori', 'bottomLeft', 2, 3, 3.2), g('hpylori', 'left', 3, 8, 3.2), g('salmonella', 'left', 9, 3, 1.8), g('salmonella', 'bottomLeft', 11, 9, 1.6), g('hijacker', 'top', 10, 9, 1), g('saureus', 'right', 14, 2, 3), g('jumper', 'bottomRight', 15, 14, 0.4)] },
      { title: 'Every side', hint: 'Everything at once. The acid helps against all but H. pylori.',
        groups: [g('hpylori', 'bottomLeft', 4, 1, 3.2), g('salmonella', 'topRight', 12, 2, 1.6), g('salmonella', 'bottomRight', 11, 8, 1.6), g('saureus', 'left', 14, 4, 2.8), g('hpylori', 'right', 4, 6, 3), g('hpylori', 'topRight', 3, 9, 3.4), g('hijacker', 'topLeft', 10, 10, 1), g('jumper', 'bottomRight', 18, 14, 0.4)] },
      { title: 'Gastritis', hint: 'H. pylori, Salmonella in quick runs, staph, hijackers and jumpers, spread over every vessel. The swarm comes next.',
        groups: [g('hpylori', 'top', 3, 1, 3.2), g('salmonella', 'left', 10, 2, 1.6), g('saureus', 'bottomLeft', 10, 4, 2.8), g('hpylori', 'bottomRight', 3, 5, 3.2), g('salmonella', 'topLeft', 8, 8, 1.6), g('hijacker', 'right', 8, 10, 1), g('jumper', 'topRight', 14, 14, 0.4)] },
      { title: 'Boss: the burrowing swarm', hint: 'A swarm of H. pylori comes up one vessel first, then one up every other vessel. It is acid-proof, and every few seconds it burrows into the lining, where nothing can touch it, tunnels on three times as fast, and comes up in a neighbouring vessel. Guard every vessel, and hit it hard while it is out.',
        groups: [g('burrower', 'topLeft', 1, 2, 1), g('hpylori', 'bottomLeft', 3, 4, 3), g('hpylori', 'topRight', 3, 8, 3), g('salmonella', 'bottomRight', 10, 6, 1.6), g('salmonella', 'right', 9, 10, 1.6), g('virus', 'right', 17, 12, 0.3)] },
    ],
  },
  {
    id: 'lymphnode', seed: 9, title: 'The Lymph Node', organ: 'Node', tagline: 'Your own defences are the target.',
    twist: 'Every pathogen that reaches the node weakens the lymph nodes guarding its vessel by 10% until the wave ends. The boss, HIV, seizes the nearest lymph node every 7 s, damaging it for good.',
    feature: 'Leaks weaken your nodes; HIV',
    handicap: { text: 'Fever: white cells have 20% less health.', cellHp: 0.8 },
    toughness: 1.05, bossToughness: 0.8,
    hp: 29, startEnergy: 180, cells: 1, income: 1.4,
    weakens: { per: 0.1, min: 0.5 },
    map: {
      center: { x: 800, y: 500 }, rx: 190, ry: 150, siteFractions: [0.2, 0.4, 0.6, 0.8],
      vessels: [
        { id: 'topLeft', name: 'Upper-left vessel', label: 'Upper left', ext: 125, pts: [{ x: 184.39, y: -168.39 }, { x: 182.5, y: -43.4 }, { x: 243.5, y: 116.2 }, { x: 414, y: 195.1 }],
          fork: { branches: [
            { id: 'topLeftOuter', name: 'Upper-left outer branch', label: 'Outer', pts: [{ x: 507.6, y: 292 }, { x: 636, y: 425 }] },
            { id: 'topLeftInner', name: 'Upper-left inner branch', label: 'Inner', pts: [{ x: 593.8, y: 217 }, { x: 712, y: 368 }] },
          ] } },
        { id: 'top', name: 'Upper vessel', label: 'Upper', ext: 125, pts: [{ x: 821.15, y: -164.99 }, { x: 820, y: -40 }, { x: 780, y: 110 }, { x: 810, y: 240 }, { x: 800, y: 350 }] },
        { id: 'topRight', name: 'Upper-right vessel', label: 'Upper right', ext: 125, pts: [{ x: 1484.11, y: -147.14 }, { x: 1416.5, y: -42 }, { x: 1354.3, y: 117.2 }, { x: 1183.2, y: 194.9 }],
          fork: { branches: [
            { id: 'topRightOuter', name: 'Upper-right outer branch', label: 'Outer', pts: [{ x: 1101.9, y: 302.1 }, { x: 964, y: 425 }] },
            { id: 'topRightInner', name: 'Upper-right inner branch', label: 'Inner', pts: [{ x: 1003.2, y: 214.6 }, { x: 888, y: 368 }] },
          ] } },
        { id: 'left', name: 'Left vessel', label: 'Left', ext: 200, pts: [{ x: -160.89, y: 682.49 }, { x: -34, y: 527.9 }, { x: 164.2, y: 487.4 }, { x: 335.5, y: 508.4 }],
          fork: { branches: [
            { id: 'leftUpper', name: 'Left upper branch', label: 'Upper', pts: [{ x: 470.5, y: 446.2 }, { x: 612, y: 468 }] },
            { id: 'leftLower', name: 'Left lower branch', label: 'Lower', pts: [{ x: 473.3, y: 573.3 }, { x: 612, y: 532 }] },
          ] } },
        { id: 'right', name: 'Right vessel', label: 'Right', ext: 200, pts: [{ x: 1811.11, y: 574.86 }, { x: 1636.8, y: 476.8 }, { x: 1438.1, y: 439 }, { x: 1267.1, y: 462.4 }],
          fork: { branches: [
            { id: 'rightUpper', name: 'Right upper branch', label: 'Upper', pts: [{ x: 1123.8, y: 422.8 }, { x: 988, y: 468 }] },
            { id: 'rightLower', name: 'Right lower branch', label: 'Lower', pts: [{ x: 1132.7, y: 534.1 }, { x: 988, y: 532 }] },
          ] } },
        { id: 'bottomLeft', name: 'Lower-left vessel', label: 'Lower left', ext: 125, pts: [{ x: 198.81, y: 1170.55 }, { x: 192.7, y: 1045.7 }, { x: 269.7, y: 893.1 }, { x: 447.3, y: 832 }],
          fork: { branches: [
            { id: 'bottomLeftOuter', name: 'Lower-left outer branch', label: 'Outer', pts: [{ x: 520.3, y: 719 }, { x: 636, y: 575 }] },
            { id: 'bottomLeftInner', name: 'Lower-left inner branch', label: 'Inner', pts: [{ x: 626.2, y: 803.5 }, { x: 712, y: 632 }] },
          ] } },
        { id: 'bottomRight', name: 'Lower-right vessel', label: 'Lower right', ext: 125, pts: [{ x: 1539.06, y: 1092.34 }, { x: 1440.7, y: 1015.2 }, { x: 1372.9, y: 858.4 }, { x: 1199.1, y: 786.9 }, { x: 1004.4, y: 696.4 }, { x: 930, y: 610 }] },
      ],
    },
    waves: [
      { title: 'Strep throat', hint: 'Strep in long chains on one vessel, staph on another. Every pathogen that reaches the node weakens the lymph nodes on its vessel until the wave ends.',
        groups: [g('spyogenes', 'left', 8, 1, 2.6), g('saureus', 'right', 6, 4, 3), g('virus', 'top', 8, 8, 0.35)] },
      { title: 'Swollen glands', hint: 'Bacteria on several vessels, and hijackers on one: mind where you send your white cells.',
        groups: [g('spyogenes', 'topLeft', 8, 1, 2.6), g('saureus', 'bottomRight', 7, 3, 3), g('ecoli', 'left', 6, 6, 3), g('hijacker', 'top', 3, 9, 1), g('virus', 'right', 10, 12, 0.3)] },
      { title: 'Drainage', hint: 'Everything the body drains comes here: up most of the vessels now.',
        groups: [g('spyogenes', 'topRight', 9, 1, 2.4), g('ecoli', 'bottomLeft', 7, 3, 3), g('saureus', 'left', 7, 2, 3), g('hijacker', 'right', 4, 9, 1), g('jumper', 'bottomRight', 8, 12, 0.4)] },
      { title: 'Overwhelmed', hint: 'Six vessels at once. Whatever gets through wears down the lymph nodes on its vessel, so hold the edges.',
        groups: [g('spyogenes', 'bottomLeft', 10, 1, 2.2), g('saureus', 'topRight', 8, 2, 2.6), g('ecoli', 'topLeft', 8, 4, 2.8), g('spyogenes', 'right', 6, 6, 2.6), g('hijacker', 'bottomRight', 5, 10, 1), g('jumper', 'top', 9, 14, 0.4)] },
      { title: 'Lymphadenitis', hint: 'The node swells: strep, staph, E. coli, hijackers and jumpers, spread over six vessels.',
        groups: [g('spyogenes', 'topLeft', 9, 1, 2.4), g('saureus', 'bottomLeft', 8, 2, 2.6), g('ecoli', 'right', 7, 4, 2.8), g('spyogenes', 'top', 6, 6, 2.6), g('hijacker', 'left', 5, 10, 1), g('jumper', 'bottomRight', 10, 14, 0.4)] },
      { title: 'Boss: HIV', hint: 'HIV attacks the immune system itself: white cells can\'t touch it, and every 7 s it seizes the nearest lymph node guarding its vessel, which falls silent until it seizes the next (or dies) and keeps the damage. Kill it early, with IgM and IgE.',
        groups: [g('hiv', 'topLeft', 1, 2, 1), g('spyogenes', 'bottomRight', 8, 6, 2.6), g('virus', 'left', 10, 12, 0.3)] },
    ],
  },
  {
    id: 'skin', seed: 10, title: 'The Skin', organ: 'Skin', tagline: 'The body\'s first wall, broken open.',
    twist: 'Open wounds: pathogens enter through cuts, partway along their vessels, not from the edge of the map. The cuts move every wave.',
    feature: 'Pathogens enter through wounds',
    handicap: { text: 'Inflamed: pathogens have 10% more health.', hp: 1.1 },
    toughness: 0.67, bossToughness: 0.84, // (0.7 and 0.88 until nodes could stand anywhere)
    hp: 20, startEnergy: 200, cells: 1, income: 0.87,
    wounds: { from: 0.2, to: 0.5, band: 0.08 }, // (no band until 2026-12-29: each wound anywhere on the stretch, on average a tenth of it from the last wave's; now over a fifth, never under a seventh)
    map: {
      center: { x: 800, y: 430 }, rx: 280, ry: 110, siteFractions: [0.35, 0.5, 0.65, 0.8],
      vessels: [
        { id: 'left', name: 'Left vessel', label: 'Left', ext: 200, pts: [{ x: -169.45, y: 102.09 }, { x: -17.9, y: 232.6 }, { x: 198.4, y: 277.2 }, { x: 326.6, y: 336.9 }],
          fork: { branches: [
            { id: 'leftUpper', name: 'Left upper branch', label: 'Upper', pts: [{ x: 462.5, y: 276.6 }, { x: 537, y: 392 }] },
            { id: 'leftLower', name: 'Left lower branch', label: 'Lower', pts: [{ x: 394.4, y: 477.6 }, { x: 537, y: 468 }] },
          ] } },
        { id: 'right', name: 'Right vessel', label: 'Right', ext: 200, pts: [{ x: 1763.2, y: 415.9 }, { x: 1629.9, y: 266.8 }, { x: 1410.2, y: 290.5 }, { x: 1276.9, y: 337.7 }],
          fork: { branches: [
            { id: 'rightUpper', name: 'Right upper branch', label: 'Upper', pts: [{ x: 1140.5, y: 278.6 }, { x: 1063, y: 392 }] },
            { id: 'rightLower', name: 'Right lower branch', label: 'Lower', pts: [{ x: 1205.6, y: 476.7 }, { x: 1063, y: 468 }] },
          ] } },
        { id: 'topMid', name: 'Upper vessel', label: 'Upper', ext: 125, pts: [{ x: 799.95, y: -165 }, { x: 799.5, y: -40 }, { x: 759.7, y: 120.1 }, { x: 819.9, y: 240 }, { x: 800, y: 320 }] },
        { id: 'bottomLeft', name: 'Lower-left vessel', label: 'Lower left', ext: 125, pts: [{ x: 175.39, y: 1101.55 }, { x: 208.8, y: 981.1 }, { x: 294.4, y: 811.7 }, { x: 467.2, y: 736 }],
          fork: { branches: [
            { id: 'bottomLeftOuter', name: 'Lower-left outer branch', label: 'Outer', pts: [{ x: 535.3, y: 629.4 }, { x: 602, y: 508 }] },
            { id: 'bottomLeftInner', name: 'Lower-left inner branch', label: 'Inner', pts: [{ x: 607.2, y: 676 }, { x: 704, y: 533 }] },
          ] } },
        { id: 'bottomMid', name: 'Lower vessel', label: 'Lower', ext: 125, pts: [{ x: 739.83, y: 1156.08 }, { x: 785.7, y: 1039.8 }, { x: 830.3, y: 881 }, { x: 774.9, y: 719.4 }, { x: 800, y: 540 }] },
        { id: 'bottomRight', name: 'Lower-right vessel', label: 'Lower right', ext: 125, pts: [{ x: 1207.2, y: 1159.79 }, { x: 1277.6, y: 1056.5 }, { x: 1231.4, y: 872.5 }, { x: 1079.5, y: 760.6 }],
          fork: { branches: [
            { id: 'bottomRightOuter', name: 'Lower-right outer branch', label: 'Outer', pts: [{ x: 1040.6, y: 640 }, { x: 998, y: 508 }] },
            { id: 'bottomRightInner', name: 'Lower-right inner branch', label: 'Inner', pts: [{ x: 939.7, y: 700.1 }, { x: 896, y: 533 }] },
          ] } },
      ],
    },
    waves: [
      { title: 'A graze', hint: 'Pathogens come in through cuts, partway along the vessels, not from the edge of the map: guard their inner stretches too.',
        groups: [g('saureus', 'left', 4, 1, 2.8), g('spyogenes', 'bottomRight', 3, 4, 2.8), g('virus', 'topMid', 4, 8, 0.35)] },
      { title: 'Burn wound', hint: 'Pseudomonas, the burn-ward bacterium: tough, and quick through wounds.',
        groups: [g('paeruginosa', 'right', 7, 1, 3), g('saureus', 'left', 7, 3, 2.8), g('spyogenes', 'bottomMid', 6, 6, 3), g('paeruginosa', 'topMid', 4, 10, 3), g('virus', 'bottomRight', 9, 10, 0.3)] },
      { title: 'Infected cut', hint: 'Pseudomonas on two vessels, strep on another, and jumping viruses that leap once to another vessel.',
        groups: [g('paeruginosa', 'left', 8, 1, 2.8), g('paeruginosa', 'bottomRight', 7, 4, 3), g('spyogenes', 'topMid', 8, 6, 2.8), g('saureus', 'bottomLeft', 8, 3, 2.8), g('virus', 'bottomMid', 10, 9, 0.35), g('jumper', 'right', 7, 14, 0.4)] },
      { title: 'Cellulitis', hint: 'The infection spreads under the skin: every vessel at once, and a few hijackers. Keep your white cells away from them.',
        groups: [g('paeruginosa', 'bottomLeft', 7, 1, 2.6), g('paeruginosa', 'left', 6, 5, 2.6), g('saureus', 'right', 7, 2, 2.4), g('saureus', 'topMid', 6, 7, 2.4), g('spyogenes', 'bottomRight', 6, 4, 2.6), g('spyogenes', 'bottomMid', 6, 8, 2.6), g('paeruginosa', 'topMid', 5, 12, 2.8), g('paeruginosa', 'right', 5, 14, 2.8), g('hijacker', 'left', 3, 16, 1.2), g('jumper', 'bottomMid', 12, 14, 0.4)] },
      { title: 'Abscess', hint: 'Pseudomonas, staph, strep, hijackers and jumpers, spread over every vessel: the map shows which comes where.',
        groups: [g('paeruginosa', 'right', 7, 1, 2.6), g('saureus', 'bottomLeft', 8, 2, 2.4), g('spyogenes', 'left', 7, 4, 2.6), g('paeruginosa', 'bottomMid', 6, 6, 2.6), g('spyogenes', 'topMid', 6, 8, 2.6), g('hijacker', 'bottomRight', 3, 14, 1.2), g('jumper', 'left', 12, 14, 0.4)] },
      { title: 'Boss: flesh-eating strep', hint: 'Necrotising fasciitis. Every antibody strike makes it faster, up to more than twice its speed: slow it with IgA, or hit it hard and fast with IgE. Strep and Pseudomonas pour in through the wounds behind it.',
        groups: [g('necrotizer', 'left', 1, 2, 1), g('paeruginosa', 'bottomRight', 14, 4, 1.8), g('paeruginosa', 'topMid', 10, 7, 2), g('spyogenes', 'bottomLeft', 12, 3, 1.8), g('spyogenes', 'right', 12, 9, 1.8), g('saureus', 'bottomMid', 9, 6, 2), g('saureus', 'left', 10, 12, 2), g('hijacker', 'topMid', 3, 16, 1.2), g('virus', 'right', 17, 14, 0.3)] },
    ],
  },
  {
    id: 'knee', seed: 12, title: 'The Knee', organ: 'Knee', tagline: 'A joint with little blood to spare.',
    twist: 'A septic joint: every bacterium that reaches the knee settles in the joint fluid and costs 1 health at the end of every wave after. Your white cells crawl here: the joint has little blood supply.',
    feature: 'Bacteria settle in the joint',
    handicap: { text: 'Poor blood supply: white cells move 30% slower.', cellSpeed: 0.7 },
    toughness: 0.75, bossToughness: 0.8, // (0.92 until nodes could stand anywhere)
    hp: 20, startEnergy: 180, cells: 1, income: 1.05,
    septic: { perWave: 1 },
    map: {
      center: { x: 800, y: 500 }, rx: 150, ry: 200, siteFractions: [0.2, 0.4, 0.6, 0.8],
      vessels: [
        { id: 'left', name: 'Left genicular artery', label: 'Left', ext: 200, pts: [{ x: -162.66, y: 776.69 }, { x: -32.9, y: 624.5 }, { x: 213.4, y: 538.8 }, { x: 450.5, y: 496.8 }],
          fork: { branches: [
            { id: 'leftUpper', name: 'Left upper branch', label: 'Upper', pts: [{ x: 559.8, y: 442.4 }, { x: 657, y: 438 }] },
            { id: 'leftLower', name: 'Left lower branch', label: 'Lower', pts: [{ x: 560.4, y: 549.9 }, { x: 657, y: 562 }] },
          ] } },
        { id: 'upperLeft', name: 'Upper-left genicular artery', label: 'Upper left', ext: 125, pts: [{ x: 345.84, y: -121.51 }, { x: 403.5, y: -10.6 }, { x: 464.7, y: 142.5 }, { x: 604.3, y: 204.2 }],
          fork: { branches: [
            { id: 'upperLeftOuter', name: 'Upper-left outer branch', label: 'Outer', pts: [{ x: 637.9, y: 283.4 }, { x: 712, y: 338 }] },
            { id: 'upperLeftInner', name: 'Upper-left inner branch', label: 'Inner', pts: [{ x: 765, y: 217.7 }, { x: 800, y: 300 }] },
          ] } },
        { id: 'upperRight', name: 'Upper-right genicular artery', label: 'Upper right', ext: 200, pts: [{ x: 1824.98, y: 148.24 }, { x: 1633.5, y: 90.5 }, { x: 1376.8, y: 171.7 }, { x: 1079.2, y: 234.6 }],
          fork: { branches: [
            { id: 'upperRightInner', name: 'Upper-right inner branch', label: 'Inner', pts: [{ x: 961, y: 271.1 }, { x: 888, y: 338 }] },
            { id: 'upperRightOuter', name: 'Upper-right outer branch', label: 'Outer', pts: [{ x: 1057, y: 374.3 }, { x: 943, y: 438 }] },
          ] } },
        { id: 'lowerRight', name: 'Lower-right genicular artery', label: 'Lower right', ext: 200, pts: [{ x: 1809.27, y: 735.67 }, { x: 1643.8, y: 848 }, { x: 1356.8, y: 798.8 }, { x: 1083.1, y: 687.9 }],
          fork: { branches: [
            { id: 'lowerRightUpper', name: 'Lower-right upper branch', label: 'Upper', pts: [{ x: 1026, y: 589.2 }, { x: 943, y: 562 }] },
            { id: 'lowerRightLower', name: 'Lower-right lower branch', label: 'Lower', pts: [{ x: 982, y: 746.1 }, { x: 888, y: 662 }] },
          ] } },
        { id: 'lowerLeft', name: 'Recurrent tibial artery', label: 'Lower', ext: 125, pts: [{ x: 549.73, y: 1185.74 }, { x: 553.6, y: 1060.8 }, { x: 613.5, y: 900.8 }, { x: 753.5, y: 840.8 }],
          fork: { branches: [
            { id: 'lowerLeftInner', name: 'Recurrent tibial inner branch', label: 'Inner', pts: [{ x: 809.6, y: 775.6 }, { x: 800, y: 700 }] },
            { id: 'lowerLeftOuter', name: 'Recurrent tibial outer branch', label: 'Outer', pts: [{ x: 708.5, y: 752.6 }, { x: 712, y: 662 }] },
          ] } },
      ],
    },
    waves: [
      { title: 'A sore knee', hint: 'Every bacterium that reaches the joint settles there and goes on costing health, wave after wave: stop them early.',
        groups: [g('saureus', 'upperLeft', 4, 1, 2.8), g('spyogenes', 'lowerRight', 4, 4, 2.8), g('saureus', 'left', 3, 8, 3)] },
      { title: 'Swollen joint', hint: 'Your white cells crawl here: send them early, and let the nodes do most of the work.',
        groups: [g('saureus', 'upperRight', 7, 1, 2.6), g('spyogenes', 'lowerLeft', 6, 3, 2.8), g('paeruginosa', 'upperLeft', 5, 6, 3), g('virus', 'left', 8, 10, 0.35)] },
      { title: 'After surgery', hint: 'Pseudomonas, from the operating theatre: tough and thin-walled, the work for complement and gentamicin.',
        groups: [g('paeruginosa', 'upperLeft', 6, 1, 2.8), g('paeruginosa', 'lowerRight', 5, 4, 3), g('saureus', 'upperRight', 6, 3, 2.8), g('salmonella', 'left', 5, 8, 3), g('spyogenes', 'lowerLeft', 5, 10, 2.8)] },
      { title: 'Septic arthritis', hint: 'Every vessel at once, and hijackers among them: keep your white cells clear of those.',
        groups: [g('saureus', 'upperLeft', 6, 1, 2.6), g('saureus', 'lowerRight', 5, 4, 2.6), g('spyogenes', 'upperRight', 5, 2, 2.6), g('paeruginosa', 'lowerLeft', 5, 6, 2.8), g('paeruginosa', 'left', 4, 9, 2.8), g('salmonella', 'upperRight', 4, 13, 2.8), g('hijacker', 'lowerLeft', 2, 16, 1.2), g('virus', 'upperLeft', 8, 14, 0.3)] },
      { title: 'Joint effusion', hint: 'Staph, strep, Pseudomonas and Salmonella, each by an artery of its own. Whatever reaches the joint stays.',
        groups: [g('saureus', 'lowerLeft', 7, 1, 2.6), g('spyogenes', 'upperLeft', 6, 3, 2.6), g('paeruginosa', 'upperRight', 5, 5, 2.8), g('salmonella', 'lowerRight', 5, 8, 2.8), g('saureus', 'left', 5, 11, 2.6), g('virus', 'lowerRight', 10, 14, 0.3), g('hijacker', 'upperLeft', 2, 16, 1.2)] },
      { title: 'Boss: meningococcus', hint: 'A giant meningococcus, which can seed a joint from the blood: IgA cannot slow it, but it is thin-walled, so complement\'s marks make everything hit it hard. Staph and strep come behind it, and whatever reaches the joint stays.',
        groups: [g('meningo', 'upperLeft', 1, 2, 1), g('saureus', 'upperRight', 12, 4, 1.8), g('saureus', 'left', 10, 7, 2), g('spyogenes', 'lowerLeft', 11, 3, 1.9), g('spyogenes', 'lowerRight', 11, 9, 1.9), g('paeruginosa', 'upperLeft', 9, 10, 2), g('hijacker', 'upperRight', 3, 16, 1.2), g('virus', 'left', 10, 12, 0.3)] },
    ],
  },
  {
    id: 'eye', seed: 11, title: 'The Eye', organ: 'Eye', tagline: 'Immune-privileged: you defend it alone.',
    twist: 'Immune privilege: no white cells, neutrophils, basophils or lymphocytes come to the eye, only mast cells. Your lymph nodes defend it, and antibiotic eye drops cost half.',
    feature: 'No white cells: nodes alone',
    handicap: { text: 'Blurred: lymph nodes fire 10% slower.', cooldown: 1.1 },
    toughness: 0.76, // (0.65 until nodes could stand anywhere; 0.98 until 2026-12-23: no white cells come here, and its bacteria divide now)
    hp: 22, startEnergy: 180, cells: 0, income: 1.08, abxCost: 0.5,
    map: {
      center: { x: 800, y: 500 }, rx: 150, ry: 150, siteFractions: [0.2, 0.4, 0.6, 0.8],
      vessels: [
        { id: 'topLeft', name: 'Upper-left vessel', label: 'Upper left', ext: 125, pts: [{ x: 82.97, y: -96.91 }, { x: 174.8, y: -12.1 }, { x: 286.1, y: 171.5 }, { x: 471.8, y: 260.4 }],
          fork: { branches: [
            { id: 'topLeftInner', name: 'Upper-left inner branch', label: 'Inner', pts: [{ x: 558.7, y: 332.9 }, { x: 694, y: 394 }] },
            { id: 'topLeftOuter', name: 'Upper-left outer branch', label: 'Outer', pts: [{ x: 497.4, y: 409.6 }, { x: 659, y: 449 }] },
          ] } },
        { id: 'topRight', name: 'Upper-right vessel', label: 'Upper right', ext: 125, pts: [{ x: 1514.45, y: -85.32 }, { x: 1426.7, y: 3.7 }, { x: 1309.3, y: 183.4 }, { x: 1120.7, y: 266 }],
          fork: { branches: [
            { id: 'topRightInner', name: 'Upper-right inner branch', label: 'Inner', pts: [{ x: 1048.8, y: 353.4 }, { x: 906, y: 394 }] },
            { id: 'topRightOuter', name: 'Upper-right outer branch', label: 'Outer', pts: [{ x: 1104.2, y: 416.4 }, { x: 941, y: 449 }] },
          ] } },
        { id: 'left', name: 'Left vessel', label: 'Left', ext: 200, pts: [{ x: -182.94, y: 757.59 }, { x: -25.7, y: 634 }, { x: 261.2, y: 692.5 }, { x: 465.9, y: 625.4 }],
          fork: { branches: [
            { id: 'leftLower', name: 'Lower left branch', label: 'Left lower', pts: [{ x: 579.7, y: 636.1 }, { x: 667, y: 569 }] },
            { id: 'leftUpper', name: 'Upper left branch', label: 'Left upper', pts: [{ x: 544.1, y: 542.1 }, { x: 650, y: 507 }] },
          ] } },
        { id: 'right', name: 'Right vessel', label: 'Right', ext: 200, pts: [{ x: 1761.56, y: 884.28 }, { x: 1621.3, y: 741.7 }, { x: 1328.8, y: 730.4 }, { x: 1145.9, y: 616.7 }],
          fork: { branches: [
            { id: 'rightUpper', name: 'Upper right branch', label: 'Right upper', pts: [{ x: 1052.7, y: 550.7 }, { x: 950, y: 507 }] },
            { id: 'rightLower', name: 'Lower right branch', label: 'Right lower', pts: [{ x: 1031.6, y: 618 }, { x: 933, y: 569 }] },
          ] } },
        { id: 'bottom', name: 'Lower vessel', label: 'Lower', ext: 125, pts: [{ x: 760.96, y: 1167.3 }, { x: 772.1, y: 1042.8 }, { x: 735.4, y: 901.9 }, { x: 778, y: 792.8 }],
          fork: { branches: [
            { id: 'bottomLeft', name: 'Lower left branch', label: 'Left', pts: [{ x: 684.6, y: 714.2 }, { x: 725, y: 630 }] },
            { id: 'bottomRight', name: 'Lower right branch', label: 'Right', pts: [{ x: 878.4, y: 723.3 }, { x: 875, y: 630 }] },
          ] } },
      ],
    },
    waves: [
      { title: 'Conjunctivitis', hint: 'The eye keeps white cells out: only mast cells come here, so your lymph nodes have to do the work.',
        groups: [g('saureus', 'left', 4, 1, 3), g('chlamydia', 'right', 4, 4, 3), g('virus', 'topRight', 5, 8, 0.35)] },
      { title: 'Trachoma', hint: 'Chlamydia, the commonest infectious cause of blindness: aim IgG at it.',
        groups: [g('chlamydia', 'left', 8, 1, 2.8), g('paeruginosa', 'bottom', 6, 3, 3), g('saureus', 'right', 6, 6, 3), g('virus', 'topLeft', 9, 10, 0.3)] },
      { title: 'Contact-lens ulcer', hint: 'Pseudomonas on the cornea: tough and fast.',
        groups: [g('paeruginosa', 'right', 10, 1, 2.8), g('chlamydia', 'topRight', 9, 3, 2.8), g('saureus', 'left', 9, 2, 3), g('jumper', 'bottom', 9, 12, 0.4)] },
      { title: 'Red eye', hint: 'Up every vessel: nothing but your nodes stands in the way.',
        groups: [g('chlamydia', 'topLeft', 11, 1, 2.6), g('paeruginosa', 'left', 10, 2, 2.6), g('saureus', 'bottom', 10, 4, 2.6), g('chlamydia', 'right', 8, 6, 2.8), g('jumper', 'topRight', 11, 12, 0.4)] },
      { title: 'Keratitis', hint: 'Pseudomonas, chlamydia, staph and jumpers, on four vessels.',
        groups: [g('paeruginosa', 'topLeft', 11, 1, 2.6), g('chlamydia', 'bottom', 10, 2, 2.6), g('saureus', 'right', 10, 4, 2.6), g('chlamydia', 'left', 8, 6, 2.8), g('jumper', 'topLeft', 12, 12, 0.4)] },
      { title: 'Boss: herpes', hint: 'Herpes simplex hides in nerves. Twice, when its health falls to half, it goes dormant for 3 s, out of reach, and comes back a quarter healed. IgM and IgE.',
        groups: [g('herpes', 'topRight', 1, 2, 1), g('chlamydia', 'left', 9, 6, 2.8), g('virus', 'right', 14, 12, 0.3)] },
    ],
  },
];

/** The battlefield is zoomed out: the world is this many times the 1600 × 1000 it was drawn for, every organ sits at
 *  its centre, and each vessel runs on out to the new edge, so routes are longer and have room for more nodes. */
export const MAP_ZOOM = 1.25;
export const WORLD = { w: Math.round(1600 * MAP_ZOOM), h: Math.round(1000 * MAP_ZOOM) };
/** Build sites on the added outer stretch of every vessel, as shares of that stretch (the organ's own sites stay
 *  where they were, measured back from the organ). */
// (one, since 2026-12-23: two before. Fewer places to build, so where a node goes matters more.)
export const OUTER_SITES = [0.7];
/** Move one organ's map into the zoomed-out world: shift it to the middle, carry each vessel's first point on out
 *  across the edge it came from. Done once, as the organs load. A vessel that gives its own outer stretch (`ext`) was
 *  laid out for the zoomed-out world already (2026-12-29): it is moved with the rest and nothing is added to it. */
export function zoomMap(L: LevelDef) {
  const m = L.map as LevelDef['map'] & { zoomed?: boolean };
  if (m.zoomed) return; m.zoomed = true;
  const dx = (WORLD.w - 1600) / 2, dy = (WORLD.h - 1000) / 2, sh = (q: P): P => ({ x: q.x + dx, y: q.y + dy });
  m.center = sh(m.center);
  for (const v of m.vessels) {
    if (v.fork) for (const b of v.fork.branches) b.pts = b.pts.map(sh);
    if (v.ext !== undefined) { v.pts = v.pts.map(sh); continue; }
    const p0 = v.pts[0];
    // the edge it came in from, and the point just across the new edge, straight out from the old one
    const out: P = p0.x < 0 ? { x: -40, y: p0.y + dy } : p0.x > 1600 ? { x: WORLD.w + 40, y: p0.y + dy } : p0.y < 0 ? { x: p0.x + dx, y: -40 } : { x: p0.x + dx, y: WORLD.h + 40 };
    v.pts = [out, ...v.pts.map(sh)];
    v.ext = Math.hypot(v.pts[1].x - out.x, v.pts[1].y - out.y);
  }
  if (L.gut) L.gut.courses = L.gut.courses.map((c) => c.map(sh));
  // (each added only where none stands within 0.06 of it already)
}
LEVELS.forEach(zoomMap);

export const NODE_TYPES: NodeType[] = ['igm', 'igg', 'iga', 'ige', 'ifn', 'cmp', 'igd'];

/** Can this pathogen come to this organ (by its id)? Those found in one organ only (H. pylori: the stomach) come nowhere else. */
export const foundIn = (t: PathogenType, organ: string) => !CONFIG.pathogens[t].onlyIn || CONFIG.pathogens[t].onlyIn === organ;

// ── Plain words for the lab's terms, used wherever bacteria are described ──
/** A bacterium's wall, as the Gram stain shows it. */
export const wallName = (gram: '+' | '-') => (gram === '+' ? 'thick-walled (Gram+)' : 'thin-walled (Gram−)');
/** A bacterium's shape. */
export const shapeName = (shape: string) => (shape === 'coccus' ? 'round' : shape === 'rod' ? 'rod-shaped' : shape);
/** A bacterium described in plain words: its wall, its shape and what else marks it ('' if not a bacterium). */
export function describeBug(t: PathogenType): string {
  const st = CONFIG.pathogens[t], tx = st.taxon;
  if (!tx) return st.short ?? '';
  return [wallName(tx.gram), shapeName(tx.shape), st.short].filter(Boolean).join(', ');
}
/** What an IgA's hit does at a form: the speed it slows to (a share) and for how long, the player's research counted. */
export function igaHold(form: number, perks: { igaSlow?: number; slowTime?: number; igaTime?: number } = {}): { to: number; sec: number } {
  const NL = CONFIG.nodeLevels, st = CONFIG.nodes.iga;
  return { to: st.slow! * NL.igaSlow[form - 1] * (perks.igaSlow ?? 1), sec: st.slowSeconds! * NL.igaSlowTime[form - 1] * (perks.slowTime ?? 1) * (perks.igaTime ?? 1) };
}
/** An organ's name without its article: "Heart", "Bone Marrow". */
export const organTitle = (i: number) => LEVELS[i].title.replace(/^The /, '');
/** The same in a sentence: "the bone marrow". (LEVELS' `organ`, "Marrow", is for labels: "Marrow health".) */
export const organWord = (i: number) => organTitle(i).toLowerCase();
/** Does its verb go in the plural ("the lungs are safe")? */
export const organMany = (i: number) => organTitle(i).endsWith('s');
