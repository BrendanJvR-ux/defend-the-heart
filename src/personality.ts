// The pathogens' characters: how each family carries itself, how it takes a blow, how it reacts to a death beside it,
// and what its bosses are called. For the drawing only: everything here is read from the game's state and returns
// small offsets, turns and stretches for the picture. Nothing here moves a pathogen, changes its speed, or is read
// by targeting, collisions or damage, so replays and saves are untouched. Pure, so it is tested.
//
// The families are the game's own (no kind is invented): Staphylococcus, which comes in clusters, is "the mob";
// viruses are "the mischievous swarm"; the streptococci, in pairs and chains, are "the conga line"; rod-shaped
// bacteria are "the chargers"; the kinds with real protection (TB's waxy wall and great health, Klebsiella's healing
// mucus coat, the meningococcus's capsule and decoy blebs) are "the tanks". There are no fungi in the game, so there is
// no "garden".

import { CONFIG, type PathogenType } from './config';

export type Persona = 'mob' | 'swarm' | 'conga' | 'charger' | 'tank' | 'cell' | 'plain' | 'boss';

const BY_KIND: Partial<Record<PathogenType, Persona>> = {
  saureus: 'mob',
  spneumo: 'conga', spyogenes: 'conga',
  ecoli: 'charger', listeria: 'charger', salmonella: 'charger', hpylori: 'charger', paeruginosa: 'charger',
  mtb: 'tank', kpneumo: 'tank', nmening: 'tank',
  chlamydia: 'plain',
  virus: 'swarm', jumper: 'swarm', hijacker: 'swarm',
  infected: 'cell',
};
/** Which character a kind has. A boss is its own; a kind not listed keeps the plain motion of its shape. */
export function personaOf(type: PathogenType): Persona {
  const st = CONFIG.pathogens[type];
  if (st.boss) return 'boss';
  return BY_KIND[type] ?? (st.taxon ? (st.taxon.shape === 'rod' ? 'charger' : 'plain') : type === 'infected' ? 'cell' : 'swarm');
}
export const PERSONA_NAMES: Record<Persona, string> = {
  mob: 'the mob', swarm: 'the mischievous swarm', conga: 'the conga line', charger: 'the chargers', tank: 'the tanks', cell: 'the turned', plain: 'the lurkers', boss: 'a boss',
};
/** One line on how a family carries itself, for the Field Guide. */
export const PERSONA_NOTES: Record<Persona, string> = {
  mob: 'Travels as a jostling mob: it shoves, bunches up behind the one in front, and flinches as one when a neighbour dies.',
  swarm: 'Darts ahead and falls back, loops for the fun of it, and scatters when one of the swarm pops.',
  conga: 'Moves in file and in step: a sway runs down the line, and the line stumbles when one of it falls.',
  charger: 'Draws back, then lunges; struck, it recoils and comes on again.',
  tank: 'Lumbers on and hardly notices a hit. Its coat comes away in pieces as its health falls: at three quarters, at half, at a quarter.',
  cell: 'Lurches towards the lymph node it is after, heaving as it goes.',
  plain: 'Drifts and slowly tumbles, keeping itself to itself.',
  boss: '',
};

// ── Omens: what one is about to do, shown by its body before it does it ──
export interface Omen { kind: 'divide' | 'leap' | 'seize'; /** 0 as the warning begins, 1 as it happens. */ k: number }
/** How long beforehand each shows: a split in seconds, a leap in map units of the way left to it. */
export const OMEN = { divide: 1.1, leap: 70 };
/** What a pathogen is about to do by its own clocks, or null. `toLeap`: how far it still has to where it leaps.
 *  `warn`: how long a hijacker's mark stands on a node before it stuns it (the game's own figure). */
export function omenOf(p: { divideT?: number; breedT?: number; breeds?: number; jumped?: boolean; mark?: { t: number; node?: number } }, toLeap = Infinity, warn = 1): Omen | null {
  const split = 1 - Math.min(p.divideT ?? Infinity, p.breeds ? p.breedT ?? Infinity : Infinity) / OMEN.divide, leap = p.jumped ? -Infinity : 1 - toLeap / OMEN.leap;
  const seize = p.mark ? 1 - Math.max(0, p.mark.t) / warn : -Infinity, k = Math.max(split, leap, seize);
  return k > 0 ? { kind: seize >= split && seize >= leap ? 'seize' : split >= leap ? 'divide' : 'leap', k: Math.min(1, k) } : null;
}

// ── Pose ──
export interface PoseIn {
  persona: Persona; id: number;
  /** The drawing's clock, in seconds. */
  t: number;
  /** How far along its vessel it is (map units): a file of them shares one wave by it. */
  along: number;
  /** Seconds left of its hit flash (0 when it was not just struck). */
  hit: number;
  /** Bound by IgA now. */
  slowed: boolean;
  /** Really moving faster now (a bolt, a surge, a rush): the game's own state. */
  rush: boolean;
  /** Others of its family close by on its vessel. */
  crowd: number;
  /** What it is about to do (`omenOf`). */
  omen?: Omen | null;
  /** A death close by: the way directly away from it (a unit vector) and how fresh it is (1 just now, 0 forgotten). */
  scare?: { ux: number; uy: number; k: number };
}
export interface Pose {
  /** Along its way and across it, in map units. */
  fwd: number; side: number;
  /** Free of its way (a flinch from a death), in map units. */
  dx: number; dy: number;
  /** A turn added to its heading, in radians; `spin` is a steady turn of its own (viruses). */
  turn: number;
  /** Stretch along its way and across it. */
  sx: number; sy: number;
}
/** The furthest a pose ever moves a pathogen from its place (map units): inside its own body. */
export const POSE_MAX = 6.5;
/** How hard each family starts from a death beside it (map units at its freshest); a tank does not start at all. */
export const SCARE: Record<Persona, number> = { mob: 4.5, swarm: 6, conga: 3.2, charger: 2.4, tank: 0, cell: 2, plain: 3, boss: 0 };
/** How far a hit knocks each back along its way. */
export const FLINCH: Record<Persona, number> = { mob: 2.2, swarm: 3.4, conga: 2, charger: 3, tank: 0.5, cell: 1.6, plain: 2, boss: 0 };
/** How long a death is remembered by those round it (seconds), and how near it must be (map units). */
export const SCARE_FOR = 0.6, SCARE_REACH = 64;

const frac = (x: number) => x - Math.floor(x);
const bump = (u: number) => Math.sin(Math.max(0, Math.min(1, u)) * Math.PI);
/** The charger's cycle: draw back, lunge, recover. `u`: 0 to 1 through it. Returns how far along its way it is
 *  (map units) and how stretched (1 = at rest). */
export function chargeCycle(u: number): { fwd: number; stretch: number } {
  if (u < 0.34) { const k = u / 0.34, e = k * k * (3 - 2 * k); return { fwd: -2.6 * e, stretch: 1 - 0.09 * e }; }
  if (u < 0.48) { const k = (u - 0.34) / 0.14, e = 1 - Math.pow(1 - k, 2); return { fwd: -2.6 + 6.8 * e, stretch: 0.91 + 0.23 * e }; }
  const k = (u - 0.48) / 0.52, e = k * k * (3 - 2 * k); return { fwd: 4.2 * (1 - e), stretch: 1.14 - 0.14 * e };
}

/** How a pathogen holds itself this instant. With `still` (reduced motion) nothing moves: only what its state says
 *  (stretched while it really is rushing). */
export function poseOf(i: PoseIn, still = false): Pose {
  const o: Pose = { fwd: 0, side: 0, dx: 0, dy: 0, turn: 0, sx: 1, sy: 1 };
  if (i.rush && i.persona !== 'boss') { o.sx = 1.12; o.sy = 0.93; }
  // about to split it is drawn out along its way; about to leap it crouches; about to stun a node it gathers itself
  // (held a little larger: the pulse itself is below, and is not shown with reduced motion)
  if (i.omen && i.persona !== 'boss') {
    const e = i.omen.k * i.omen.k * (3 - 2 * i.omen.k), out = i.omen.kind === 'divide';
    if (i.omen.kind === 'seize') { o.sx *= 1 + 0.05 * e; o.sy *= 1 + 0.05 * e; }
    else { o.sx *= out ? 1 + 0.22 * e : 1 - 0.2 * e; o.sy *= out ? 1 - 0.1 * e : 1 + 0.12 * e; }
  }
  if (still || i.persona === 'boss') return o;
  const { t, id } = i, held = i.slowed ? 0.4 : 1;
  switch (i.persona) {
    case 'mob': {
      // jostling: a quick uneven bob, pressing up behind the one in front, and now and then a shove sideways
      const press = i.crowd > 0 ? 1.3 : 0.7;
      o.side = (Math.sin(t * 5.3 + id * 2.4) * 1.1 + Math.sin(t * 8.9 + id) * 0.5) * held;
      o.fwd = Math.sin(t * 3.1 + id * 1.3) * 1.4 * press * held;
      const u = frac((t + id * 0.37) / 2.6);
      if (u < 0.12) o.side += bump(u / 0.12) * 2.6 * (id % 2 ? 1 : -1) * held;
      const p = 1 + Math.sin(t * 3.4 + id) * 0.05; o.sx *= p; o.sy *= p; o.turn = Math.sin(t * 0.9 + id) * 0.35;
      break;
    }
    case 'swarm': {
      // darting ahead and falling back, a jitter across, and every few seconds a loop for the fun of it
      o.fwd = (Math.sin(t * 2.3 + id * 1.9) * 3 + Math.sin(t * 6.1 + id) * 1.1) * held;
      o.side = (Math.sin(t * 9.1 + id * 1.7) * 1.3 + Math.sin(t * 2.6 + id) * 1.4) * held;
      const u = frac((t + id * 0.53) / 3.4);
      if (u < 0.16 && !i.slowed) { const a = (u / 0.16) * Math.PI * 2; o.fwd += Math.cos(a) * 3 - 3; o.side += Math.sin(a) * 3; o.turn += a; }
      break;
    }
    case 'conga': {
      // in file and in step: a sway that runs down the line, a lean into it, and a hop on the beat all take together
      // (each chain also bends along its own length by the same wave: src/bacteria.ts draws that)
      const w = t * 4.2 - i.along * 0.09;
      o.side = Math.sin(w) * 2.6 * held; o.turn = Math.cos(w) * 0.16 * held;
      const beat = frac(t * 1.7);
      if (beat < 0.28) { const b = bump(beat / 0.28); o.fwd = b * 1.6 * held; o.sy *= 1 + b * 0.06; o.sx *= 1 - b * 0.04; }
      break;
    }
    case 'charger': {
      // draws back, lunges, recovers; its wag stills as it lunges (head down)
      const c = chargeCycle(frac((t + id * 0.41) / 1.9)), lunge = Math.max(0, c.stretch - 1) / 0.14;
      if (!i.rush) { o.fwd = c.fwd * held; o.sx *= c.stretch; o.sy *= 1 / Math.sqrt(c.stretch); }
      else o.fwd = 2 + Math.sin(t * 31 + id) * 0.5;
      o.turn = Math.sin(t * 7 + id) * 0.2 * (1 - 0.8 * lunge) * held;
      break;
    }
    case 'tank': {
      // lumbers: a slow roll from side to side and a heavy settle with each step
      const step = Math.max(0, Math.sin(t * 2.2 + id * 0.9));
      o.turn = Math.sin(t * 1.7 + id) * 0.07; o.sy *= 1 - 0.035 * step; o.sx *= 1 + 0.02 * step;
      o.fwd = Math.sin(t * 2.2 + id * 0.9) * 0.7;
      break;
    }
    case 'cell': {
      // lurches: a slow uneven stagger and a heave
      const w = Math.sin(t * 1.3 + id); o.side = w * Math.abs(w) * 2.2 * held; o.turn = w * 0.12;
      const p = 1 + Math.sin(t * 2.1 + id) * 0.04; o.sx *= p; o.sy *= p;
      break;
    }
    default: {
      const p = 1 + Math.sin(t * 3.4 + id) * 0.06; o.sx *= p; o.sy *= p; o.turn = Math.sin(t * 0.9 + id) * 0.35;
    }
  }
  if (i.omen?.kind === 'leap') o.side += Math.sin(t * 37 + id) * 1.3 * i.omen.k; // (and trembles)
  // a hijacker with its mark on a node: a predatory pulse, slow at first and quicker and deeper as the mark closes, and
  // it stops darting about (its eye is on the node)
  if (i.omen?.kind === 'seize') {
    const k = i.omen.k, beat = Math.pow(Math.max(0, Math.sin(t * (7 + 9 * k) + id)), 3), swell = 1 + 0.085 * (0.35 + 0.65 * k) * beat;
    o.sx *= swell; o.sy *= swell; o.fwd *= 1 - 0.7 * k; o.side *= 1 - 0.7 * k;
  }
  // bound by IgA: it strains against the threads, stretched forward and tugging
  if (i.slowed) { o.fwd += Math.sin(t * 14 + id) * 0.8; o.sx *= 1.05; o.sy *= 0.97; }
  // struck: knocked back along its way and squashed, springing out again as the flash fades
  if (i.hit > 0) { const h = Math.min(1, i.hit / 0.25), f = FLINCH[i.persona]; o.fwd -= f * h; o.sx *= 1 - 0.1 * h * Math.min(1, f / 2); o.sy *= 1 + 0.08 * h * Math.min(1, f / 2); }
  // a death beside it: it starts away, and settles back (a file breaks step: the sway is thrown off too)
  if (i.scare && SCARE[i.persona] > 0) {
    const e = i.scare.k * i.scare.k * (3 - 2 * i.scare.k), d = SCARE[i.persona] * e;
    o.dx = i.scare.ux * d; o.dy = i.scare.uy * d;
    if (i.persona === 'conga') o.side += Math.sin(t * 19 + id * 3) * 1.8 * e;
    if (i.persona === 'swarm') o.turn += e * 2.5;
  }
  return o;
}
/** A pose as an offset on the map, for a pathogen heading `angle`, never further than POSE_MAX. */
export function poseOffset(o: Pose, angle: number): { x: number; y: number } {
  let x = Math.cos(angle) * o.fwd - Math.sin(angle) * o.side + o.dx, y = Math.sin(angle) * o.fwd + Math.cos(angle) * o.side + o.dy;
  const d = Math.hypot(x, y);
  if (d > POSE_MAX) { x *= POSE_MAX / d; y *= POSE_MAX / d; }
  return { x, y };
}

// ── Formations: where across its vessel a family stands (the drawing only; src/stage.ts applies it) ──
/** A family's place across its vessel, from the game's own seeded side (−7 to 7) and its id: a file walks nearly in
 *  line, chargers come on in two staggered ranks, a tank keeps near the middle, and a mob or a swarm keeps the loose
 *  spread the game gave it. Never outside the side's own range. */
export function formationSide(type: PathogenType, id: number, side: number): number {
  const s = Math.max(-7, Math.min(7, side));
  switch (personaOf(type)) {
    case 'conga': return s * 0.22;
    case 'charger': return (id % 2 ? 4.4 : -4.4) + s * 0.3;
    case 'tank': return s * 0.5;
    case 'boss': return 0;
    default: return s;
  }
}

// ── Armour: what a tank's coat has left, by its real health ──
/** The kinds that wear a coat in the drawing, and what it is made of. */
export const ARMOUR: Partial<Record<PathogenType, { name: string; plates: number; fill: string; edge: string }>> = {
  mtb: { name: 'waxy wall', plates: 6, fill: '#cbb8d0', edge: '#5a3a62' },
  kpneumo: { name: 'mucus coat', plates: 6, fill: '#cfe6c4', edge: '#4a7a4a' },
  nmening: { name: 'capsule', plates: 6, fill: '#f0c2cc', edge: '#8a2c40' },
};
/** The clot a staph wraps itself in, and the decoy a meningococcus sheds (never the gold of the player's nodes). */
export const CLOT = '#b0564a', BLEB = '#f4ccd6';
/** The health at which a third of a coat comes away. */
export const ARMOUR_AT = [0.75, 0.5, 0.25];
/** How many of its plates a coat still has at this share of its health (all, two thirds, a third, none). */
export function platesLeft(plates: number, hpFrac: number): number {
  const lost = ARMOUR_AT.filter((th) => hpFrac <= th).length;
  return Math.round((plates * (ARMOUR_AT.length - lost)) / ARMOUR_AT.length);
}

// ── Bosses: a title and a line each, and how each comes in and goes ──
export type Entrance = 'roll' | 'spiral' | 'slither' | 'loom';
export type Downfall = 'scatter' | 'shatter' | 'deflate' | 'crumble' | 'gutter';
export interface BossLore { title: string; line: string; entrance: Entrance; downfall: Downfall }
/** Every boss in the game, by its own real behaviour (nothing here adds a mechanic). */
export const BOSS_LORE: Record<string, BossLore> = {
  colony: { title: 'The Golden Horde', line: 'A bunch that travels as one, and arrives as three.', entrance: 'roll', downfall: 'scatter' },
  flu: { title: 'The Brood Mother', line: 'She never travels alone for long.', entrance: 'spiral', downfall: 'shatter' },
  hepatitis: { title: 'The Tireless', line: 'What you take from it, it takes back.', entrance: 'spiral', downfall: 'shatter' },
  sepsis: { title: 'The Puppeteer', line: 'Every cell that touches it changes sides.', entrance: 'spiral', downfall: 'shatter' },
  plasmodium: { title: 'The Stowaway', line: 'It rides in borrowed cells, out of every reach.', entrance: 'slither', downfall: 'deflate' },
  granuloma: { title: 'The Walled City', line: 'Forty strikes to the gate; the garrison waits inside.', entrance: 'roll', downfall: 'crumble' },
  burrower: { title: 'The Undermine', line: 'It goes under what it cannot go through.', entrance: 'slither', downfall: 'scatter' },
  hiv: { title: 'The Saboteur', line: 'It does not fight the defenders. It unmakes them.', entrance: 'spiral', downfall: 'shatter' },
  necrotizer: { title: 'The Juggernaut', line: 'Every blow only hurries it on.', entrance: 'roll', downfall: 'scatter' },
  meningo: { title: 'The Decoy King', line: 'Strike it, and find you have struck a bubble.', entrance: 'roll', downfall: 'crumble' },
  herpes: { title: 'The Sleeper', line: 'It is never gone. It is only resting.', entrance: 'spiral', downfall: 'gutter' },
  superbug: { title: 'The Quick Study', line: 'Hurt it the same way twice, and it has learnt the lesson.', entrance: 'roll', downfall: 'scatter' },
  trojan: { title: 'The Masquerade', line: 'Your nodes wave it through. Send a cell to ask its name.', entrance: 'loom', downfall: 'shatter' },
  biofilm: { title: 'The Slime Keep', line: 'Its walls grow back the moment you rest.', entrance: 'slither', downfall: 'deflate' },
  fluke: { title: 'The Tithe-Taker', line: 'While it lives, it dines on your reserves.', entrance: 'slither', downfall: 'deflate' },
  mimic: { title: 'The Hall of Mirrors', line: 'Most of what you are shooting at was never there.', entrance: 'loom', downfall: 'shatter' },
  plague: { title: 'The Black Standard', line: 'Whatever marches under it marches harder.', entrance: 'loom', downfall: 'gutter' },
  storm: { title: 'The False Alarm', line: 'Not an invader: the alarm itself, with no one left to answer it.', entrance: 'loom', downfall: 'gutter' },
  pandemic: { title: 'The Last Chapter', line: 'It has read every defence you ever built.', entrance: 'loom', downfall: 'shatter' },
};
export const bossLore = (type: PathogenType): BossLore | undefined => BOSS_LORE[type];

/** How a boss comes in: over its first stretch (`born` 0 to 1) it turns, swings aside and overshoots its size by
 *  this much. All zero once it is in. */
export function entrancePose(e: Entrance, born: number, id: number): { turn: number; side: number; scale: number } {
  const k = 1 - Math.max(0, Math.min(1, born)), e2 = k * k;
  switch (e) {
    case 'roll': return { turn: e2 * Math.PI * 2.5 * (id % 2 ? 1 : -1), side: 0, scale: 1 };
    case 'spiral': return { turn: e2 * Math.PI * 4, side: Math.sin(k * Math.PI * 3) * 9 * k, scale: 1 };
    case 'slither': return { turn: Math.sin(k * Math.PI * 4) * 0.5 * k, side: Math.sin(k * Math.PI * 4) * 12 * k, scale: 1 };
    default: return { turn: 0, side: 0, scale: 1 + 0.28 * Math.sin(Math.min(1, born * 1.4) * Math.PI) };
  }
}
