// Combat spectacle: what a kill looked like it was caused by, the stain it leaves, and the words for a rapid run of
// kills ("Immune cascade", "Mass clearance" ...). Presentation only: everything here is read from the game's own
// passing effects (its rings, strikes, tethers and engulfings) and kept beside the game, never in it, so the
// simulation, its replays and its saves are exactly as they were. The timing uses the game's own clock, so it pauses
// and speeds up with the game.

import { nodeRange, type State, type Ring, type LymphNode } from './sim';
import type { PathogenType, NodeType } from './config';
import type { ComboId } from './synergy';
import { siteById, dist } from './level';
import { noteFeat, freshFeats, FEATS, addReward, type Feat, type FeatState, type Reward } from './combatFeel';

type Vec = { x: number; y: number };

// ── What finished it ──
/** What a kill is drawn as caused by: one of the antibody nodes' strikes, complement's pore, a white cell engulfing
 *  it, a burst (a mast cell, a basophil's mark), or anything else. */
export type Cause = 'igm' | 'igg' | 'ige' | 'iga' | 'cmp' | 'cell' | 'burst' | 'other';
const STRIKE_CAUSE: Record<string, Cause> = { clamp: 'igm', sight: 'igg', bolt: 'ige', cascade: 'cmp', pore: 'cmp' };
/** Read from the effects the game is showing at the place of a kill: the freshest strike, tether or engulfing that
 *  ended within `reach` of it. Pure. */
export function causeOf(s: Pick<State, 'fx' | 'rings'>, at: Vec, reach = 44): Cause {
  let best: Cause = 'other', age = 0.3;
  const near = (x: number, y: number) => Math.hypot(x - at.x, y - at.y) <= reach;
  for (const e of s.fx.engulfs) if (e.t < age && near(e.x, e.y)) { best = 'cell'; age = e.t; }
  for (const k of s.fx.strikes) { const c = STRIKE_CAUSE[k.kind]; if (c && k.t < age && near(k.tx, k.ty)) { best = c; age = k.t; } }
  for (const k of s.fx.tethers) if (k.t < age && near(k.tx, k.ty)) { best = 'iga'; age = k.t; }
  if (best === 'other') for (const r of s.rings) if ((r.kind === 'mast' || r.kind === 'baso') && r.t < 0.3 && Math.hypot(r.x - at.x, r.y - at.y) <= r.r + reach) return 'burst';
  return best;
}
/** The ink each cause leaves: its colour (r,g,b) for the flourish and the stain. */
export const CAUSE_INK: Record<Cause, string> = { igm: '176,128,30', igg: '30,95,168', ige: '176,50,110', iga: '24,138,128', cmp: '190,100,40', cell: '40,100,150', burst: '90,50,130', other: '90,40,36' };

// ── A run of kills ──
/** The words for a run of kills inside WINDOW game seconds, by how many. Set from how dense the killing really is
 *  (tests/balance/densityProbe.ts: in 526 simulated waves, a wave's best 1.6 seconds held 5 kills or more in 71% of
 *  waves, 8 in 28%, 10 in 8%, and 12 at the very most; twenty never happened, so the old top tier could not show). */
export const TIERS: { n: number; text: string; cool: number }[] = [
  { n: 5, text: 'Immune cascade', cool: 7 },
  { n: 8, text: 'Mass clearance', cool: 9 },
  { n: 10, text: 'Total eradication', cool: 11 },
  { n: 12, text: 'Overwhelming response', cool: 13 },
];
/** A run of five or more shared between antibodies and white cells (two of each at least) is named for it instead. */
export const SYNERGY = { text: 'Perfect synergy', cool: 16 };
export const WINDOW = 1.6;
/** How long a callout shows, in game seconds. */
export const CALLOUT = 1.7;

export interface Kill { t: number; x: number; y: number; cause: Cause }
export interface Callout { text: string; n: number; tier: number; x: number; y: number; t0: number;
  /** A feat's (src/combatFeel.ts): which, and what its slip says in place of the count ('' for none). */ feat?: Feat; tag?: string }
/** The size a feat's words are drawn at (as the second tier of a run). */
export const FEAT_TIER = 1;
export interface Streak {
  kills: Kill[];
  /** When each tier (and the synergy) last showed, and whether the run has dropped back under it since. */
  last: number[]; armed: boolean[]; lastSynergy: number; lastAny: number;
  now: Callout | null;
  /** Stains left where things died: fading ink. */
  stains: (Kill & { r: number })[];
  /** The feats' own memory, and one waiting while a great run's words are up. */
  feats: FeatState; pending: Callout | null;
  /** The energy kills have just paid: the figures rising from where they fell (src/combatFeel.ts). */
  rewards: Reward[];
  /** When each combination's name was last written on the map (game time). */
  named: Partial<Record<string, number>>;
  /** The signalling lines of the combinations just made. */
  links: Link[];
}
export const freshStreak = (): Streak => ({ kills: [], last: TIERS.map(() => -1e9), armed: TIERS.map(() => true), lastSynergy: -1e9, lastAny: -1e9, now: null, stains: [], feats: freshFeats(), pending: null, rewards: [], named: {}, links: [] });

const isCell = (c: Cause) => c === 'cell' || c === 'burst';
const isNode = (c: Cause) => c === 'igm' || c === 'igg' || c === 'ige' || c === 'iga' || c === 'cmp';

/** The highest tier `n` kills reach (-1: none). */
export function tierOf(n: number): number { let t = -1; TIERS.forEach((x, i) => { if (n >= x.n) t = i; }); return t; }

/** Note a kill at game time `t`, and say whether it sets off a callout. A tier shows when the run first reaches it:
 *  not again until the run has dropped back under it and its cooldown has passed, and never a lesser one while a
 *  greater has just shown, so a long dense fight is not a stream of words. Pure but for `st`, which it steps. */
export function noteKill(st: Streak, k: Kill): Callout | null {
  st.kills.push(k);
  st.stains.push({ ...k, r: 1 }); if (st.stains.length > 40) st.stains.shift();
  return stepStreak(st, k.t);
}
/** Step the run to game time `t` (kills older than the window leave it; tiers it has dropped under are armed again). */
export function stepStreak(st: Streak, t: number): Callout | null {
  while (st.kills.length && t - st.kills[0].t > WINDOW) st.kills.shift();
  if (st.kills.length && st.kills[st.kills.length - 1].t > t + 0.01) st.kills = []; // (the clock went back: a retry)
  const n = st.kills.length, tier = tierOf(n);
  TIERS.forEach((x, i) => { if (n < x.n) st.armed[i] = true; });
  if (st.now && t - st.now.t0 > CALLOUT) st.now = null;
  if (st.now && t < st.now.t0) { st.now = null; st.pending = null; }
  // (a feat that waited for a great run's words to go now has its turn)
  if (!st.now && st.pending) { st.now = { ...st.pending, t0: t }; st.pending = null; st.lastAny = t; return st.now; }
  if (tier < 0 || !st.armed[tier] || t - st.last[tier] < TIERS[tier].cool) return null;
  // (a lesser tier waits while any callout has shown in the last few seconds; a greater one replaces it at once)
  if (st.now && tier <= st.now.tier) return null;
  if (!st.now && t - st.lastAny < 3.5 && tier <= 0) return null;
  for (let i = 0; i <= tier; i++) { st.armed[i] = false; st.last[i] = t; }
  const cx = st.kills.reduce((a, k) => a + k.x, 0) / n, cy = st.kills.reduce((a, k) => a + k.y, 0) / n;
  const nodes = st.kills.filter((k) => isNode(k.cause)).length, cells = st.kills.filter((k) => isCell(k.cause)).length;
  const synergy = nodes >= 2 && cells >= 2 && t - st.lastSynergy >= SYNERGY.cool;
  if (synergy) st.lastSynergy = t;
  st.lastAny = t;
  st.now = { text: synergy ? SYNERGY.text : TIERS[tier].text, n, tier, x: cx, y: cy, t0: t };
  return st.now;
}

// ── Kept beside each game ──
const streaks = new WeakMap<object, Streak>(), seen = new WeakSet<Ring>();
export function streakOf(s: State): Streak {
  let st = streaks.get(s);
  if (!st) { st = freshStreak(); streaks.set(s, st); }
  return st;
}
/** A kill's ring, met for the first time by the drawing: its cause is read and kept with it, and the run steps.
 *  Returns the cause (the same one every time for the same ring). */
const causes = new WeakMap<Ring, Cause>();
export function noteRing(s: State, r: Ring & { ptype?: PathogenType }): Cause {
  const have = causes.get(r);
  if (have) return have;
  const cause = causeOf(s, r);
  causes.set(r, cause);
  if (!seen.has(r)) {
    seen.add(r);
    if (r.t < 0.2) {
      const st = streakOf(s);
      noteKill(st, { t: s.time, x: r.x, y: r.y, cause });
      // (what it paid rises from where it fell, gathered with those that fell beside it)
      if (r.pay) addReward(st.rewards, { x: r.x, y: r.y, pay: r.pay }, s.time);
      // a feat, if this kill completes one (read from how the game says the kill happened; never a made-up event)
      if (r.how) { const f = noteFeat(st.feats, { t: s.time, x: r.x, y: r.y, how: r.how }, mapEmpty(s)); if (f) showFeat(st, f, s.time); }
    }
  }
  return cause;
}
/** Nothing alive on the map and nothing more to come this wave (a mimic's copies do not count). */
export const mapEmpty = (s: Pick<State, 'pathogens' | 'spawns'>) => s.spawns.length === 0 && !s.pathogens.some((p) => p.hp > 0 && !p.decoy);
/** Put a feat's words up: at once, unless a great run's words (the third tier or above) are showing, when it waits
 *  its turn. */
export function showFeat(st: Streak, f: { feat: Feat; n: number; x: number; y: number }, t: number): Callout {
  const c: Callout = { text: FEATS[f.feat].text, n: f.n, tier: FEAT_TIER, x: f.x, y: f.y, t0: t, feat: f.feat, tag: f.feat === 'team' ? `${f.n} kinds` : f.feat === 'perfect' ? '' : `×${f.n}` };
  if (st.now && !st.now.feat && st.now.tier >= 2 && t - st.now.t0 <= CALLOUT) { st.pending = c; return c; }
  st.now = c; st.lastAny = t;
  return c;
}

// ── The nodes that made a combination ──
/** The kinds of node each combination takes (its other half, where it has one, is a white cell). */
export const COMBO_NODES: Record<ComboId, NodeType[]> = { cascade: ['igg', 'cmp'], agglut: ['igm', 'cmp'], net: ['iga'], antiviral: ['ifn'], degran: ['ige'] };
/** The nodes a combination's ring is drawn linked to, so that it can be seen why it happened. Where the game noted
 *  which nodes set it off (an IgG's or an IgM's strike, and the complement node whose marks it was), those; else, of
 *  each kind it takes, the nearest working node whose reach covers the place. Read from the game as it stands; pure. */
export function comboNodes(s: State, r: Ring): LymphNode[] {
  const kinds = COMBO_NODES[r.kind as ComboId];
  if (!kinds) return [];
  if (r.nodes) return r.nodes.map((id) => s.nodes.find((n) => n.id === id)).filter((n): n is LymphNode => !!n);
  const out: LymphNode[] = [];
  for (const kind of kinds) {
    let best: LymphNode | undefined, bd = Infinity;
    for (const n of s.nodes) { if (n.type !== kind || n.off) continue; const d = dist(siteById(n.site), r); if (d <= nodeRange(s, n) && d < bd) { bd = d; best = n; } }
    if (best) out.push(best);
  }
  return out;
}

/** A combination's lines stand this long (game seconds: a little longer than its ring, so they can be read). */
export const LINK_FOR = 1.3;
export interface Link { x: number; y: number; id: ComboId; /** The nodes it runs to (their ids). */ nodes: number[]; /** When the combination happened (game time). */ t0: number }
const linked = new WeakSet<Ring>();
/** A combination's ring, met by the drawing: its lines are noted, once, beside the game. */
export function noteLinks(s: State, r: Ring): void {
  if (!(r.kind in COMBO_NODES) || linked.has(r)) return;
  linked.add(r);
  const nodes = comboNodes(s, r).map((n) => n.id);
  if (!nodes.length) return;
  const st = streakOf(s);
  st.links.push({ x: r.x, y: r.y, id: r.kind as ComboId, nodes, t0: s.time - r.t });
  if (st.links.length > 8) st.links.shift();
}
/** The lines standing at game time `t`: the spent are dropped, and all of them when the clock has gone back (a retry). */
export function linksAt(st: Pick<Streak, 'links'>, t: number): Link[] {
  st.links = st.links.filter((l) => t - l.t0 < LINK_FOR && l.t0 <= t + 0.01);
  return st.links;
}

// ── A combination's name on the map ──
/** A combination's name is written where it happens when it is news: its first in a while, or a catch of several.
 *  A routine one, soon after the last of its kind, keeps its ring, its lines and its sound, and says nothing. */
export const NAME_EVERY = 7, NAME_CATCH = 3;
/** Should this activation's name be written (game time `t`)? Steps `st`: a name written is remembered. */
export function nameCombo(st: Pick<Streak, 'named'>, id: string, caught: number, t: number): boolean {
  const last = st.named[id];
  if (last !== undefined && last > t + 0.01) delete st.named[id]; // (the clock went back: a retry)
  const was = st.named[id];
  if (caught < NAME_CATCH && was !== undefined && t - was < NAME_EVERY) return false;
  st.named[id] = t; return true;
}
