// The infection's combinations in a duel (the answer to the defender's immune combinations): five pairings that set
// off something stronger than either. Superinfection (a virus and a bacterium together on a vessel), Biofilm (a clump
// of one kind of bacterium), Pincer (pathogens reaching the organ up two vessels at once), Stealth Rush (Cloak and
// Surge together) and Outbreak (Divide while a swarm is out). Every number is in ATTACK_COMBO_CFG; each is bounded
// (shields last a moment, healing is slow and capped, the pincer has a cooldown, the outbreak makes nothing new). Only in duels, and for
// whichever side is the infection. Nothing here uses randomness, so a duel still plays out the same every time.

import { CONFIG, type PathogenType, type VesselId } from './config';
import { type State, type Pathogen, pathogenPos } from './sim';
import { entryOf, dist, HEART } from './level';

export type AttackComboId = 'superinfection' | 'biofilm' | 'pincer' | 'stealth' | 'outbreak';
export const ATTACK_COMBO_IDS: AttackComboId[] = ['superinfection', 'biofilm', 'pincer', 'stealth', 'outbreak'];
export const ATTACK_COMBOS: Record<AttackComboId, { name: string; pair: string; text: string; color: string }> = {
  superinfection: { name: 'Superinfection', pair: 'Virus + Bacterium', color: '#8a2a5a',
    text: 'A bacterium with a virus close by on its vessel shrugs off a quarter of every hit: the virus has opened the way.' },
  biofilm: { name: 'Biofilm', pair: '3 bacteria of one kind', color: '#5a6a2a',
    text: 'Three or more bacteria of one kind close together regrow a little health every second.' },
  pincer: { name: 'Pincer', pair: 'Two vessels at once', color: '#a3202a',
    text: 'Pathogens reaching the organ up two different vessels within a few seconds overwhelm it: one more health lost.' },
  stealth: { name: 'Stealth Rush', pair: 'Cloak + Surge', color: '#2a4a7a',
    text: 'Using Cloak and Surge together makes both last longer.' },
  outbreak: { name: 'Outbreak', pair: 'Divide + a swarm', color: '#6a3a9a',
    text: 'Divide while a swarm is out, and the viruses Divide copies join the swarm: faster, and shrugging off part of every hit.' },
};
export const ATTACK_COMBO_CFG = {
  superinfection: { radius: 90, guard: 0.15, hold: 0.6 },
  biofilm: { radius: 60, size: 3, heal: 0.008 },
  pincer: { window: 3, harm: 1, cooldown: 12 },
  stealth: { extend: 1 },
  /** Seconds between the checks for viruses and clumps near bacteria (cheap, and steady enough). */
  every: 0.25,
  /** Each combination is named on the map at most once in this many seconds (it is counted every time). */
  showGap: 2,
};

/** What the combos keep through a duel's wave: the check timer, when each vessel last breached, the pincer's cooldown. */
export interface AttackComboState { checkT: number; breach: Partial<Record<VesselId, number>>; pincerAt: number; shown?: Partial<Record<string, number>> }
const stateOf = (s: State): AttackComboState => (s.duel!.combos ??= { checkT: 0, breach: {}, pincerAt: -1e9 });

const isBacterium = (t: PathogenType) => !!CONFIG.pathogens[t].taxon && !CONFIG.pathogens[t].boss;
const isVirusType = (t: PathogenType) => !CONFIG.pathogens[t].taxon && !CONFIG.pathogens[t].boss && t !== 'infected' && t !== 'plasmodium';
/** An infection's pathogens on the map (not a disguise's copies). */
export const onMap = (s: State) => s.pathogens.filter((p) => p.hp > 0 && p.s > 0 && !p.decoy);

/** A combination went off: counted for the result, named on the map, with a ring in its colour. */
export function fireAttackCombo(s: State, id: AttackComboId, x: number, y: number, r = 60, caught = 1, label?: string) {
  const st = (s.stats.atkCombos ??= {});
  st[id] = (st[id] ?? 0) + 1;
  // (named on the map at most once every couple of seconds each, so a trickle of arrivals does not crowd it)
  const shown = (stateOf(s).shown ??= {});
  if (s.waveTime - (shown[id] ?? -1e9) < ATTACK_COMBO_CFG.showGap) return;
  shown[id] = s.waveTime;
  s.rings.push({ x, y, r, t: 0, dur: 0.9, kind: 'atkCombo', caught, combo: id });
  s.floaters.push({ x, y: y - r * 0.6 - 18, text: label ?? (caught > 1 ? `${ATTACK_COMBOS[id].name} ×${caught}` : ATTACK_COMBOS[id].name), t: 0, color: ATTACK_COMBOS[id].color, size: 21, life: 1.6 });
}

/** Each step of a duel's wave: superinfected bacteria shielded, biofilms regrowing; shields wearing off. */
export function attackCombosTick(s: State, dt: number) {
  const C = ATTACK_COMBO_CFG, cs = stateOf(s);
  for (const p of s.pathogens) if (p.guardT) p.guardT = Math.max(0, p.guardT - dt);
  // a biofilm regrows every step (capped at full health)
  for (const p of s.pathogens) if (p.hp > 0 && p.bioT && p.bioT > 0) { p.bioT = Math.max(0, p.bioT - dt); p.hp = Math.min(p.maxHp, p.hp + p.maxHp * C.biofilm.heal * dt); }
  cs.checkT -= dt;
  if (cs.checkT > 0) return;
  cs.checkT = C.every;
  const ps = onMap(s), pos = new Map<Pathogen, { x: number; y: number }>(ps.map((p) => [p, pathogenPos(p)]));
  const viruses = ps.filter((p) => isVirusType(p.type)), bacteria = ps.filter((p) => isBacterium(p.type));
  // superinfection: a virus near a bacterium on the same vessel
  let newly = 0, at: { x: number; y: number } | null = null;
  for (const b of bacteria) {
    const e = entryOf(b.vessel), q = pos.get(b)!;
    if (!viruses.some((v) => entryOf(v.vessel) === e && dist(pos.get(v)!, q) <= C.superinfection.radius)) continue;
    b.guardT = C.superinfection.hold; b.guardK = C.superinfection.guard;
    if (!b.coSeen) { b.coSeen = true; newly++; at ??= q; }
  }
  if (newly && at) fireAttackCombo(s, 'superinfection', at.x, at.y, C.superinfection.radius, newly);
  // biofilm: a clump of three or more of one kind of bacterium (counted once a clump: one joining a clump already
  // formed adds to it quietly)
  newly = 0; at = null;
  for (const b of bacteria) {
    const q = pos.get(b)!, e = entryOf(b.vessel);
    const clump = bacteria.filter((o) => o.type === b.type && entryOf(o.vessel) === e && dist(pos.get(o)!, q) <= C.biofilm.radius);
    if (clump.length < C.biofilm.size) continue;
    const formed = clump.some((o) => o.bioSeen && o !== b);
    b.bioT = C.every * 1.5;
    if (!b.bioSeen) { b.bioSeen = true; if (!formed) { newly++; at ??= q; } }
  }
  if (newly && at) fireAttackCombo(s, 'biofilm', at.x, at.y, C.biofilm.radius, newly);
}

/** A pathogen of the infection reached the organ up `entry`: with another vessel's breach in the last few seconds,
 *  the pincer overwhelms the organ (once a cooldown). Returns the extra harm (the simulation takes it). */
export function attackComboBreach(s: State, entry: VesselId): number {
  const C = ATTACK_COMBO_CFG.pincer, cs = stateOf(s), now = s.waveTime;
  const other = Object.entries(cs.breach).some(([v, t]) => v !== entry && now - (t ?? -1e9) <= C.window);
  cs.breach[entry] = now;
  if (!other || now - cs.pincerAt < C.cooldown) return 0;
  cs.pincerAt = now;
  fireAttackCombo(s, 'pincer', HEART.x, HEART.y, 90, 1, `Pincer −${C.harm}`);
  return C.harm;
}

/** An ability used: Cloak and Surge together both last longer. */
export function attackComboAbility(s: State, a: string) {
  const d = s.duel!, C = ATTACK_COMBO_CFG.stealth;
  if (((a === 'surge' && d.cloakT > 0) || (a === 'cloak' && d.surgeT > 0))) {
    d.cloakT += C.extend; d.surgeT += C.extend;
    // (named in the middle of the pathogens it hides and hurries)
    const ps = onMap(s).map((p) => pathogenPos(p)), n = Math.max(1, ps.length);
    fireAttackCombo(s, 'stealth', ps.reduce((a, q) => a + q.x, 0) / n, ps.reduce((a, q) => a + q.y, 0) / n, 70);
  }
}

/** Divide used while a swarm is out: the copies Divide just made join the swarm (its speed, and the share of each hit
 *  it shrugs off). Nothing more is made. */
export function attackComboDivide(s: State, copies: Pathogen[]) {
  const swarm = onMap(s).find((p) => p.swarm && !copies.includes(p));
  if (!swarm) return;
  const joined = copies.filter((q) => q.hp > 0 && !q.swarm && isVirusType(q.type));
  if (!joined.length) return;
  for (const q of joined) q.swarm = swarm.swarm;
  const at = pathogenPos(joined[0]);
  fireAttackCombo(s, 'outbreak', at.x, at.y, 80, joined.length);
}
