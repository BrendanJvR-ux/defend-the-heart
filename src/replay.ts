// Replays: a game recorded as where it began (a copy of the whole state) and the player's actions, each stamped with the
// simulation step it came on. The simulation is deterministic, so playing the actions back on the copy, step for step,
// plays the same game again. Pure: no page, no randomness. Highlights are found by playing a replay through once.
import { reinforce, useAbility, ATTACK, MUTATIONS } from './attack';
import { CONFIG, LEVELS } from './config';
import { loadLevel, siteById } from './level';
import {
  step, STEP, stageMap, placeNode, retargetNode, levelUpNode, borrowTarget, cancelNode, sellNode, moveNode, repairNode, buyUnit, sendUnit,
  feverUp, deployAntibiotic, setPriority, startWave, type State,
} from './sim';
import { chooseCard, toggleChallenge } from './experiments';
import type { Perks } from './career';

/** Every way the player changes a game, by name: the replay calls the same function with the same arguments. */
const OPS = {
  place: placeNode, retarget: retargetNode, level: levelUpNode, borrow: borrowTarget, cancel: cancelNode, sell: sellNode, move: moveNode,
  repair: repairNode, buy: buyUnit, send: sendUnit, fever: feverUp, abx: deployAntibiotic, priority: setPriority,
  start: startWave, card: chooseCard, challenge: toggleChallenge,
  // a duel's attacker, during the wave
  reinforce, ability: useAbility,
  perks: (s: State, p: Perks) => { s.perks = p; return true; },
} satisfies Record<string, (s: State, ...a: never[]) => unknown>;
export type Op = keyof typeof OPS;
export type Args<K extends Op> = (typeof OPS)[K] extends (s: State, ...a: infer A) => unknown ? A : never;
export type Ret<K extends Op> = ReturnType<(typeof OPS)[K]>;
export type Action = [tick: number, op: Op, ...args: unknown[]];

/** A fingerprint of the game's rules (every number, id and short name in CONFIG, the organs, a duel's ATTACK and the
 *  mutation cards; long descriptions left out, so rewording one changes nothing). A replay keeps the one it was recorded under: played back under different
 *  rules (a later balance change), it may not end as it did, and the viewer says so. */
export const RULES: string = (() => {
  const json = JSON.stringify([CONFIG, LEVELS, ATTACK, MUTATIONS], (_k, v) => (typeof v === 'string' && v.length > 24 ? undefined : v));
  let h = 0x811c9dc5;
  for (let i = 0; i < json.length; i++) { h ^= json.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(36);
})();
/** Was this replay recorded under the rules the game has now? (One from before the stamp: unknown, so no.) */
export const sameRules = (r: Replay) => r.rules === RULES;

export interface Replay {
  v: 1;
  /** The rules it was recorded under (RULES); absent in replays from before the stamp. */
  rules?: string;
  /** What was played, for the list: the organ and the kind of game. */
  title: string; date: string;
  level: number; stage: number;
  /** The whole state where the recording began (JSON). */
  start: string;
  actions: Action[];
  /** How it ended: to check a replay plays true. */
  end?: { phase: State['phase']; heartHp: number; killed: number; ticks: number };
}

// ── Recording ──
let rec: { r: Replay; s: State } | null = null;
/** Begin recording this game from where it stands (a new organ, a resumed one, a retried wave). */
export function beginRecording(s: State, title: string, date: string) {
  rec = { s, r: { v: 1, rules: RULES, title, date, level: s.level, stage: s.stage ?? 0, start: JSON.stringify(s), actions: [] } };
}
/** The recording of this game, ended where it stands; null if it is not the game being recorded. */
export function finishRecording(s: State): Replay | null {
  if (!rec || rec.s !== s) return null;
  const r = rec.r; rec = null;
  r.end = { phase: s.phase, heartHp: s.heartHp, killed: s.killed, ticks: s.ticks ?? 0 };
  return r;
}
export const recordingOf = (s: State) => (rec?.s === s ? rec.r : null);
/** Do something to the game as the player, and note it if the game is being recorded. */
export function act<K extends Op>(s: State, op: K, ...args: Args<K>): Ret<K> {
  if (rec?.s === s) rec.r.actions.push([s.ticks ?? 0, op, ...(JSON.parse(JSON.stringify(args)) as unknown[])]);
  return (OPS[op] as (s: State, ...a: unknown[]) => Ret<K>)(s, ...args);
}

/** Apply an action by name, unrecorded (a live match's commands, by net.ts); false if there is no such action. */
export function applyOp(s: State, op: string, args: unknown[]): unknown {
  if (!(op in OPS)) return false;
  return (OPS[op as Op] as (s: State, ...a: unknown[]) => unknown)(s, ...args);
}
export const isOp = (op: string): op is Op => op in OPS;

// ── Playing back ──
export interface Playback { r: Replay; s: State; next: number }
/** A replay set up at its start (the organ's map loaded). */
export function startPlayback(r: Replay): Playback {
  loadLevel(r.level, r.stage ? stageMap(r.stage) : {});
  const s = JSON.parse(r.start) as State;
  // (a replay recorded when vessels had more places to build: a node on a place that is gone cannot be shown)
  s.nodes = s.nodes.filter((n) => !!siteById(n.site));
  return { r, s, next: 0 };
}
/** The actions due now, applied (an action stamped with step n came just before step n + 1). */
function applyDue(p: Playback) {
  const a = p.r.actions;
  while (p.next < a.length && a[p.next][0] <= (p.s.ticks ?? 0)) {
    const [, op, ...args] = a[p.next++];
    if (op in OPS) (OPS[op] as (s: State, ...x: unknown[]) => unknown)(p.s, ...args);
  }
}
/** Whether the replay has come to its end. */
export const playbackOver = (p: Playback) => p.next >= p.r.actions.length && (p.s.phase === 'victory' || p.s.phase === 'defeat' || (p.r.end ? (p.s.ticks ?? 0) >= p.r.end.ticks : true));
/** One step of the replay. */
export function stepPlayback(p: Playback) {
  applyDue(p);
  if (playbackOver(p)) return;
  step(p.s, STEP);
  applyDue(p);
}
/** Play on to a step (or the end), as fast as it will go. */
export function playTo(p: Playback, ticks: number) {
  let guard = 0;
  while ((p.s.ticks ?? 0) < ticks && !playbackOver(p) && guard++ < 2_000_000) stepPlayback(p);
}

// ── Highlights ──
export interface Highlight { tick: number; label: string }
/** The moments worth watching again: waves, bosses destroyed, attacks interrupted, combinations announced, a close
 *  call. Found by playing the replay through (a few hundred milliseconds for an organ). */
export function highlightsOf(r: Replay): Highlight[] {
  const p = startPlayback(r), out: Highlight[] = [], hp0 = LEVELS[r.level].hp;
  let wave = -1, bosses = p.s.fx.bossKills, ints = p.s.stats.interrupts ?? 0, said = '', low = false, guard = 0;
  while (!playbackOver(p) && guard++ < 2_000_000) {
    stepPlayback(p);
    const s = p.s, t = s.ticks ?? 0;
    if (s.phase === 'combat' && s.wave !== wave) { wave = s.wave; out.push({ tick: t, label: `Wave ${s.wave}` }); }
    if (s.fx.bossKills > bosses) { bosses = s.fx.bossKills; out.push({ tick: t, label: 'A boss destroyed' }); }
    if ((s.stats.interrupts ?? 0) > ints) { ints = s.stats.interrupts ?? 0; out.push({ tick: t, label: 'A boss attack interrupted' }); }
    const a = s.fx.announce?.text ?? '';
    if (a && a !== said) out.push({ tick: t, label: a });
    said = a;
    if (!low && s.phase === 'combat' && s.heartHp > 0 && s.heartHp <= Math.max(1, Math.floor(hp0 * 0.25))) { low = true; out.push({ tick: t, label: 'A close call' }); }
  }
  if (p.s.phase === 'victory' || p.s.phase === 'defeat') out.push({ tick: p.s.ticks ?? 0, label: p.s.duel?.side === 'attack' ? (p.s.phase === 'victory' ? 'The organ held' : 'The organ fell: the attack wins') : p.s.phase === 'victory' ? 'The organ is safe' : 'The organ fails' });
  return out;
}

/** A replay read back from a file or the save, or null if it is not one. */
export function readReplay(o: unknown): Replay | null {
  const r = o as Replay;
  if (!r || typeof r !== 'object' || r.v !== 1 || typeof r.start !== 'string' || !Array.isArray(r.actions)) return null;
  if (!Number.isInteger(r.level) || r.level < 0 || r.level >= LEVELS.length || !Number.isInteger(r.stage ?? 0)) return null;
  if (!r.actions.every((a) => Array.isArray(a) && typeof a[0] === 'number' && typeof a[1] === 'string' && a[1] in OPS)) return null;
  try { const s = JSON.parse(r.start); if (!s || s.level !== r.level) return null; } catch { return null; }
  return { v: 1, ...(typeof r.rules === 'string' ? { rules: r.rules.slice(0, 16) } : {}), title: String(r.title ?? 'A game'), date: String(r.date ?? ''), level: r.level, stage: r.stage ?? 0, start: r.start, actions: r.actions, end: r.end };
}
