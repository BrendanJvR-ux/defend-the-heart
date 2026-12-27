// How the fighting feels, read from what the game really did (never written back to it): how heavy each blow is
// drawn, a node gathering itself before it fires, the words for real feats, and a white cell's manner as it works.
// Pure, so it is tested. The game's own records are the only source: a blow's weight is the share of its target's
// health it actually took; a feat is named only when the kills it needs really happened (src/sim.ts notes how each
// kill came about on its ring, `KillHow`, for this file alone).
//
// There are no random critical hits in the rules, and none is pretended. The heaviest blow drawn is the one the
// rules themselves make the strongest: an IgG's strike on what it is aimed at, which does double.

import type { KillHow } from './sim';
import { esc } from './text';

// ── How heavy a blow is ──
export type Impact = 'light' | 'medium' | 'heavy' | 'decisive';
/** The share of a target's whole health one blow must take to be drawn medium, and heavy. */
export const IMPACT_AT = { medium: 0.12, heavy: 0.34 };
/** A blow's weight: by the share of its target's health it took (0 to 1); an IgG's on what it is aimed at is
 *  decisive whatever it took. */
export function impactOf(share: number, aimed = false): Impact {
  if (aimed) return 'decisive';
  return share >= IMPACT_AT.heavy ? 'heavy' : share >= IMPACT_AT.medium ? 'medium' : 'light';
}
/** How much bigger each weight is drawn, and how many flecks fly from it. */
export const IMPACT_LOOK: Record<Impact, { scale: number; flecks: number; ring: boolean }> = {
  light: { scale: 0.85, flecks: 0, ring: false },
  medium: { scale: 1.1, flecks: 2, ring: false },
  heavy: { scale: 1.5, flecks: 5, ring: true },
  decisive: { scale: 1.75, flecks: 7, ring: true },
};

// ── A node gathering itself ──
/** How long before it fires a node is drawn gathering (seconds), never more than a third of its own cooldown. */
export const WINDUP = 0.28;
/** 0 (at rest) to 1 (about to fire), from the node's real cooldown: only while there is something for it to fire at. */
export function windup(cd: number, cooldown: number, busy: boolean): number {
  if (!busy || cooldown <= 0) return 0;
  const span = Math.min(WINDUP, cooldown / 3);
  // (a node's cooldown runs on below zero while nothing is in its reach: ready and still waiting, it settles again
  // over the same time, so a node standing idle is drawn at rest)
  const k = cd >= 0 ? 1 - cd / span : 1 + cd / span;
  if (k <= 0) return 0;
  return k * k * (3 - 2 * k);
}

// ── Feats: words for what really happened ──
export type Feat = 'bound' | 'perfect' | 'team' | 'clear';
export interface FeatDef { text: string; /** game seconds before it can show again */ cool: number; note: string }
/** The share of its target's whole health an aimed IgG's killing strike must take to count as a perfect one. (In 526
 *  simulated waves an aimed IgG took something from full health in one strike once; half or more, in 7% of waves.) */
export const PERFECT_SHARE = 0.5;
/** How many kills, inside how many game seconds, each feat needs. Set from measured play (tests/balance/densityProbe.ts,
 *  526 simulated waves): five bound kills in 4 s happen in about a quarter of waves, four kinds of killer in 3 s in
 *  about one in eight, eight kills in a wave's last 5 s in one in ten. */
export const FEAT_NEEDS = {
  /** Kills of a pathogen IgA had bound at that moment, finished by a node other than the IgA. */
  bound: { n: 5, within: 4 },
  /** An IgG's kill of what it is aimed at, the one strike taking PERFECT_SHARE of its whole health or more. */
  perfect: { n: 1, within: 6 },
  /** Different kinds of defender (each kind of node, white cells, antibiotics) that each destroyed something. */
  team: { kinds: 4, within: 3 },
  /** The map emptied with nothing left to come: this many destroyed in the seconds before. */
  clear: { n: 8, within: 5 },
};
export const FEATS: Record<Feat, FeatDef> = {
  bound: { text: 'Bound & broken', cool: 14, note: `IgA holds them and another node finishes them: ${FEAT_NEEDS.bound.n} such kills inside ${FEAT_NEEDS.bound.within} seconds.` },
  perfect: { text: 'Perfect strike', cool: 14, note: `An IgG destroys what it is aimed at with one strike that takes ${Math.round(PERFECT_SHARE * 100)}% of its whole health or more.` },
  team: { text: 'Team response', cool: 18, note: `${FEAT_NEEDS.team.kinds} different kinds of defender each destroy something inside ${FEAT_NEEDS.team.within} seconds.` },
  clear: { text: 'Total clearance', cool: 20, note: `The map is emptied, with nothing more to come this wave, and ${FEAT_NEEDS.clear.n} or more destroyed in the ${FEAT_NEEDS.clear.within} seconds before.` },
};
export const FEAT_IDS = Object.keys(FEATS) as Feat[];

/** A kill as the feats see it. */
export interface FeatKill { t: number; x: number; y: number; how: KillHow }
/** Which kind of defender a kill is credited to: each kind of node its own, then cells, antibiotics, the rest. */
export const defenderOf = (h: KillHow): string => (h.by === 'node' ? h.node ?? 'node' : h.by);
const isBound = (h: KillHow) => h.bound && h.by === 'node' && h.node !== 'iga';
const isPerfect = (h: KillHow) => h.by === 'node' && h.node === 'igg' && !!h.aimed && h.share >= PERFECT_SHARE - 1e-6;

export interface FeatState { kills: FeatKill[]; last: Record<Feat, number>; found: Feat[] }
export const freshFeats = (): FeatState => ({ kills: [], last: { bound: -1e9, perfect: -1e9, team: -1e9, clear: -1e9 }, found: [] });
/** The longest any feat looks back. */
const KEEP = Math.max(FEAT_NEEDS.bound.within, FEAT_NEEDS.perfect.within, FEAT_NEEDS.team.within, FEAT_NEEDS.clear.within);

/** Note a kill at game time `k.t` and say which feat, if any, it completes. `empty`: this kill left nothing alive on
 *  the map and nothing more to come this wave. A feat shows when its kills really happened and its own cooldown has
 *  passed; of two completed by the same kill, the rarer one. Pure but for `st`. */
export function noteFeat(st: FeatState, k: FeatKill, empty: boolean): { feat: Feat; n: number; x: number; y: number } | null {
  if (st.kills.length && st.kills[st.kills.length - 1].t > k.t + 0.01) st.kills = []; // (the clock went back: a retry)
  st.kills.push(k);
  while (st.kills.length && k.t - st.kills[0].t > KEEP) st.kills.shift();
  const within = (sec: number, ok: (h: KillHow) => boolean = () => true) => st.kills.filter((x) => k.t - x.t <= sec && ok(x.how));
  const ready = (f: Feat) => k.t - st.last[f] >= FEATS[f].cool;
  const at = (ks: FeatKill[]) => ({ x: ks.reduce((a, b) => a + b.x, 0) / ks.length, y: ks.reduce((a, b) => a + b.y, 0) / ks.length });
  const done = (feat: Feat, ks: FeatKill[], n: number) => { st.last[feat] = k.t; if (!st.found.includes(feat)) st.found.push(feat); return { feat, n, ...at(ks) }; };
  // (in order of rarity: the rarest that this kill completes is the one named)
  if (empty && ready('clear')) { const ks = within(FEAT_NEEDS.clear.within); if (ks.length >= FEAT_NEEDS.clear.n) return done('clear', ks, ks.length); }
  if (ready('team')) {
    const ks = within(FEAT_NEEDS.team.within), kinds = new Set(ks.map((x) => defenderOf(x.how)));
    // (the organ's own defences and a pathogen's own end are not a defender)
    kinds.delete('organ');
    if (kinds.size >= FEAT_NEEDS.team.kinds && defenderOf(k.how) !== 'organ') return done('team', ks, kinds.size);
  }
  if (isPerfect(k.how) && ready('perfect')) { const ks = within(FEAT_NEEDS.perfect.within, isPerfect); if (ks.length >= FEAT_NEEDS.perfect.n) return done('perfect', ks, ks.length); }
  if (isBound(k.how) && ready('bound')) { const ks = within(FEAT_NEEDS.bound.within, isBound); if (ks.length >= FEAT_NEEDS.bound.n) return done('bound', ks, ks.length); }
  return null;
}

// ── A health bar's trail ──
/** A health bar falls smoothly behind a blow. What the blow took stays up as a pale band for `hold` seconds, so it
 *  can be read, then drains away at `fall` of the bar a second. Each new blow (a loss of `blow` of the whole in one
 *  step, at least) holds it again, though never past `most` seconds from when the band opened: under a ceaseless
 *  rain of blows it still drains. A slow burn opens no band at all: the bar simply follows. */
export const TRAIL = { hold: 0.16, fall: 1.9, blow: 0.02, most: 0.5 };
export interface Trail { /** The share the pale band reaches to. */ k: number; /** The health's share when last seen. */ hp: number;
  /** Seconds since the last blow, and since the band opened. */ held: number; age: number }
/** Step a bar's trail to the health's present `share` (0 to 1), `dt` seconds on. Pure. It never shows less than the
 *  health, follows healing at once, and stands still while no time passes. */
export function trailStep(tr: Trail | undefined, share: number, dt: number): Trail {
  if (!tr || share >= tr.k) return { k: share, hp: share, held: TRAIL.hold, age: 0 };
  const age = tr.age + dt, blow = tr.hp - share >= TRAIL.blow && age < TRAIL.most;
  const held = blow ? 0 : tr.held + dt;
  const k = held >= TRAIL.hold && dt > 0 ? Math.max(share, tr.k - TRAIL.fall * dt) : tr.k;
  return { k, hp: share, held, age: k > share ? age : 0 };
}

// ── The energy a kill pays, rising from where it fell ──
/** A small figure rises from a kill and fades: what it paid (the game notes it on the kill's ring, for this alone).
 *  Kills within `reach` of one another and `join` seconds apart are gathered into one figure that says the sum, so a
 *  dense fight shows a few sums and not a cloud of numbers; never more than `most` at once (a kill past that joins
 *  the nearest). Times are the game's own clock, so they pause and quicken with it (at the standard speed it runs at
 *  twice the wall's: a figure is up for three quarters of a second). */
export const REWARD = { life: 1.5, join: 0.5, reach: 90, most: 6, rise: 26 };
export interface Reward { x: number; y: number; /** The energy it says, and how many kills are in it. */ n: number; count: number;
  /** When the last kill joined it (its life runs from then), and when the first fell (its rise runs from then). */ t0: number; born: number }
/** Note what a kill at (x, y) paid, at game time `t`. Steps `list` in place. */
export function addReward(list: Reward[], k: { x: number; y: number; pay: number }, t: number): void {
  // (the spent are cleared away; and all of them when the clock has gone back: a retry)
  for (let i = list.length - 1; i >= 0; i--) if (t - list[i].t0 > REWARD.life || list[i].t0 > t + 0.01) list.splice(i, 1);
  if (!(k.pay > 0)) return;
  const d = (r: Reward) => Math.hypot(r.x - k.x, r.y - k.y);
  let near: Reward | undefined, nd = REWARD.reach;
  for (const r of list) if (t - r.t0 <= REWARD.join && d(r) <= nd) { nd = d(r); near = r; }
  if (near) { const w = near.count; near.x = (near.x * w + k.x) / (w + 1); near.y = (near.y * w + k.y) / (w + 1); near.n += k.pay; near.count++; near.t0 = t; return; }
  if (list.length >= REWARD.most) { let best = list[0]; for (const r of list) if (d(r) < d(best)) best = r; best.n += k.pay; best.count++; best.t0 = t; return; }
  list.push({ x: k.x, y: k.y, n: k.pay, count: 1, t0: t, born: t });
}
/** How a figure is drawn at game time `t`: how clear, how far it has risen (not at all when `still`: reduced motion),
 *  and a small swell as another kill joins it. */
export function rewardLook(r: Reward, t: number, still = false): { alpha: number; rise: number; scale: number } {
  const age = t - r.t0, k = age / REWARD.life;
  if (age < 0 || k >= 1) return { alpha: 0, rise: still ? 0 : REWARD.rise, scale: 1 };
  const up = Math.max(0, Math.min(1, (t - r.born) / REWARD.life));
  return { alpha: k < 0.55 ? 1 : 1 - (k - 0.55) / 0.45, rise: still ? 0 : REWARD.rise * (1 - (1 - up) * (1 - up)), scale: r.count > 1 && !still ? 1 + 0.22 * Math.max(0, 1 - age / 0.2) : 1 };
}

// ── A body's hit flash under a rain of blows ──
/** A blow flashes its target: the game holds a short flash up from each one (`full` seconds of its own clock, set
 *  afresh by every blow, and by every moment of a burn). Drawn as it stands, a rain of blows would strobe and a burn
 *  would hold the body pale for as long as it lasted. So the drawing shows each flash `for` seconds of the wall's
 *  clock (the game runs quicker and slower), and starts a new one only once `rest` seconds have passed since the
 *  last began. Every blow still has its own spray and takes its own share off the health bar. */
export const FLASH = { full: 0.15, for: 0.08, rest: 0.24 };
export interface Flash { /** The game's flash when last seen. */ seen: number; /** When the flash being shown began (the wall's clock). */ at: number }
/** Step a body's shown flash: `hit` is the game's own (0 when it was not just struck), `t` the wall's clock in
 *  seconds. Returns what to draw in the game's own measure (0 to `full`). Pure. */
export function flashStep(f: Flash | undefined, hit: number, t: number): { f: Flash; shown: number } {
  const was = f ?? { seen: 0, at: -1e9 };
  // (set again, or seen for the first time: another blow)
  const blow = hit > was.seen + 1e-9, at = blow && t - was.at >= FLASH.rest ? t : was.at, age = t - at;
  return { f: { seen: hit, at }, shown: hit > 0 && age >= 0 && age < FLASH.for ? FLASH.full * (1 - age / FLASH.for) : 0 };
}

// ── The map's tremor when the organ is struck ──
/** The map moves for a leak only when it is a major one (it took `major` of the organ's whole health, or it was a
 *  boss's), and not again within `rest` seconds of the last (the wall's clock) unless a boss's: a run of leaks is one
 *  tremor, not a rattle. `least` to `most`: how far, by how much it took. */
export const LEAK_SHAKE = { major: 0.12, rest: 1.4, least: 2, most: 4 };
/** How far the map moves for a leak that took `share` of the organ's health, `since` seconds after the last tremor. */
export function leakShake(share: number, boss: boolean, since: number): number {
  if (!boss && (share < LEAK_SHAKE.major || since < LEAK_SHAKE.rest)) return 0;
  return Math.min(LEAK_SHAKE.most, LEAK_SHAKE.least + (LEAK_SHAKE.most - LEAK_SHAKE.least) * Math.min(1, Math.max(0, share) / 0.4) + (boss ? 1 : 0));
}

// ── A blow a defence turned ──
/** The share of itself a blow must keep to be drawn as landing whole. Under it, a capsule, a wall, a coat or an
 *  adaptation took a good part (the game notes the share on the hit, for the drawing alone), and the drawing says
 *  so: the blow glances off. A weak blow that landed whole is not one. */
export const TURNED_AT = 0.8;
export const turnedOf = (kept: number | undefined): boolean => kept !== undefined && kept < TURNED_AT;

// ── A white cell's manner ──
export type Mood = 'crawl' | 'reach' | 'brace' | 'feed' | 'spent';
export interface MoodIn {
  /** How far the nearest live pathogen ahead of it on its vessel is (map units; Infinity when none). */
  ahead: number;
  /** Seconds since something was engulfed or destroyed by a cell right beside it (Infinity when nothing was). */
  sinceMeal: number;
  /** Its health as a share of full. */
  hp: number;
}
/** How near a pathogen must be for a cell to reach for it, and to brace for it. */
export const REACH_AT = 150, BRACE_AT = 46, MEAL_FOR = 1.3, SPENT_AT = 0.35;
/** What a cell is doing, and how far into it (0 to 1): feeding after a kill beside it, braced for the one about to
 *  reach it, reaching for one coming, worn out, or simply crawling. */
export function moodOf(i: MoodIn): { mood: Mood; k: number } {
  if (i.sinceMeal < MEAL_FOR) return { mood: 'feed', k: i.sinceMeal / MEAL_FOR };
  if (i.ahead <= BRACE_AT) return { mood: 'brace', k: 1 - Math.max(0, i.ahead) / BRACE_AT };
  if (i.ahead <= REACH_AT) return { mood: 'reach', k: 1 - (i.ahead - BRACE_AT) / (REACH_AT - BRACE_AT) };
  if (i.hp < SPENT_AT) return { mood: 'spent', k: 1 - i.hp / SPENT_AT };
  return { mood: 'crawl', k: 0 };
}
/** How a mood shapes the cell: how far its leading foot reaches (× its radius), how it is stretched along its way
 *  and across it, and how fast it ripples (× usual). */
export function moodShape(m: { mood: Mood; k: number }): { reach: number; sx: number; sy: number; pace: number } {
  switch (m.mood) {
    case 'reach': return { reach: 0.25 + 0.5 * m.k, sx: 1 + 0.08 * m.k, sy: 1 - 0.05 * m.k, pace: 1 + 0.4 * m.k };
    case 'brace': return { reach: 0.2, sx: 1 - 0.12 * m.k, sy: 1 + 0.1 * m.k, pace: 0.6 };
    // feeding: it swells with what it took and settles as it digests (a quick swallow, a slow settling)
    case 'feed': { const gulp = Math.sin(Math.min(1, m.k * 2.2) * Math.PI); return { reach: 0, sx: 1 + 0.1 * gulp, sy: 1 + 0.1 * gulp, pace: 0.7 }; }
    case 'spent': return { reach: 0, sx: 1, sy: 1 - 0.06 * m.k, pace: 1 - 0.45 * m.k };
    default: return { reach: 0, sx: 1, sy: 1, pace: 1 };
  }
}

// ── The Field Guide's page of feats ──
/** Every feat with what it takes, ticked once it has been seen in the player's own games. */
export function featsHtml(found: readonly string[] = []): string {
  const have = FEAT_IDS.filter((f) => found.includes(f));
  return `<h3 class="defHead">Feats <small>${have.length} of ${FEAT_IDS.length} seen</small></h3>
    <p class="sub">Words stamped over the battle when something worth naming really happens. Each needs the kills it describes; none is shown for show.</p>
    <ul class="feats">${FEAT_IDS.map((f) => `<li class="${have.includes(f) ? 'done' : ''}"><b>${have.includes(f) ? '✓ ' : ''}${esc(FEATS[f].text)}</b><small>${esc(FEATS[f].note)}</small></li>`).join('')}</ul>`;
}
