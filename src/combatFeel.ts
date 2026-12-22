// How the fighting feels, read from what the game really did (never written back to it): how heavy each blow is
// drawn, a node gathering itself before it fires, the words for real feats, and a white cell's manner as it works.
// Pure, so it is tested. The game's own records are the only source: a blow's weight is the share of its target's
// health it actually took; a feat is named only when the kills it needs really happened (src/sim.ts notes how each
// kill came about on its ring, `KillHow`, for this file alone).
//
// There are no random critical hits in the rules, and none is pretended. The heaviest blow drawn is the one the
// rules themselves make the strongest: an IgG's strike on what it is aimed at, which does double.

import type { KillHow } from './sim';
import type { NodeType } from './config';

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

// ── A top form's own mark on its strike ──
/** What a node's top form adds to its strike, by kind (drawn in src/draw.ts): the words are the Field Guide's. */
export const SIGNATURE: Partial<Record<NodeType, string>> = {
  igm: 'The Citadel\'s net lands as two rings, one inside the other.',
  igg: 'The Last Word ends its strike with a full stop: a blot of ink where it landed.',
  iga: 'The Widow\'s thread splits into a web as it catches.',
  ige: 'The Calamity\'s bolt forks.',
  cmp: 'The Unmaker\'s chain runs double.',
};

// ── The Field Guide's page of feats ──
const esc = (x: string) => x.replace(/&/g, '&amp;').replace(/</g, '&lt;');
/** Every feat with what it takes, ticked once it has been seen in the player's own games. */
export function featsHtml(found: readonly string[] = []): string {
  const have = FEAT_IDS.filter((f) => found.includes(f));
  return `<h3 class="defHead">Feats <small>${have.length} of ${FEAT_IDS.length} seen</small></h3>
    <p class="sub">Words stamped over the battle when something worth naming really happens. Each needs the kills it describes; none is shown for show.</p>
    <ul class="feats">${FEAT_IDS.map((f) => `<li class="${have.includes(f) ? 'done' : ''}"><b>${have.includes(f) ? '✓ ' : ''}${esc(FEATS[f].text)}</b><small>${esc(FEATS[f].note)}</small></li>`).join('')}</ul>`;
}
