// The tutorial's coach (2026-12-31: the tutorial is its own run of lessons, apart from the campaign; before, this was
// the guided first wave of the heart). It walks a player through one lesson at a time (src/lessons.ts): the lesson's
// words to read, the ringed place for its node, the wave to start, what to watch, the cell to send when time stops, and
// what was seen. No DOM here: the screen asks what to show (tutorialText, tutorialTarget), whether time should stop
// (tutorialHolds), and whether something the player tries is part of the lesson (lessonRefuses).
import { VESSELS, HEART, LEVEL, SHOW, pointAt, siteById, type Vec } from './level';
import { beadRing } from './ring';
import { unitPrice, type State, type Unit } from './sim';
import { CONFIG, type VesselId } from './config';
import { LESSONS, lessonWords, lessonPassed, sendNow, cellSent, vesselWord, unitWord, type Card, type Lesson } from './lessons';
import type { Career } from './career';

/** `intro`: the lesson's words (a card or two, each ended with a button); `build`: its node is to be placed; `start`:
 *  its wave is to be started; `watch`: the wave is on (time stops in it for a cell to be sent); `after`: the wave is
 *  over; `end`: every lesson is. */
export type TutStep = 'intro' | 'build' | 'start' | 'watch' | 'after' | 'end';
/** `lesson`: which of LESSONS; `card`: which of its opening cards; `passed`: once its wave is over, whether it showed
 *  what it teaches. */
export interface Tutorial { lesson: number; step: TutStep | null; card: number; passed: boolean }

/** The vessel every lesson is taught on. */
const TAUGHT: VesselId = 'left';

export const startTutorial = (lesson = 0): Tutorial => ({ lesson, step: 'intro', card: 0, passed: false });
export const lessonOf = (t: Tutorial): Lesson => LESSONS[t.lesson];

/** Steps the player finishes with a button rather than by playing: the cards to read. */
export const manualStep = (t: Tutorial) => t.step === 'intro' || t.step === 'after' || t.step === 'end';

/** The card's button. What is left to the screen comes back: 'lesson' (the next lesson's game is to be started),
 *  'finish' (the tutorial is over); otherwise the coach has moved on by itself. */
export function tutorialNext(t: Tutorial): 'lesson' | 'finish' | null {
  const l = lessonOf(t);
  if (t.step === 'intro') { if (t.card + 1 < lessonWords(l).intro.length) t.card++; else t.step = l.build ? 'build' : 'start'; }
  else if (t.step === 'after') { if (t.lesson + 1 < LESSONS.length) return 'lesson'; t.step = 'end'; }
  else if (t.step === 'end') { t.step = null; return 'finish'; }
  return null;
}

/** The lesson's node stands on the ringed place. */
const built = (l: Lesson, s: State) => !!l.build && s.nodes.some((n) => n.site === l.build!.site && n.type === l.build!.type);
/** Can the lesson's cell go now (one waiting, or the energy for one)? */
const canSend = (l: Lesson, s: State) => !!l.send && (s.stock[l.send.unit] > 0 || s.energy >= unitPrice(s, l.send.unit));

/** Move on when the player has done what the current step asks. Call every frame. A player is never stranded: a wave
 *  started early goes on to its end (the lesson is then offered again), and a node taken back is asked for again. */
export function tutorialTick(t: Tutorial, s: State) {
  const l = lessonOf(t);
  if (t.step === 'intro' || t.step === 'build' || t.step === 'start') {
    if (s.phase !== 'prep') t.step = 'watch';
    else if (t.step === 'build' && built(l, s)) t.step = 'start';
    else if (t.step === 'start' && l.build && !built(l, s)) t.step = 'build';
  }
  if (t.step === 'watch' && s.phase !== 'combat' && s.phase !== 'prep') { t.step = 'after'; t.passed = lessonPassed(l, s); }
}

/** Should time stand still? Only at the one moment that can't wait: the lesson's cell is to be sent, and can be. */
export function tutorialHolds(t: Tutorial, s: State): boolean {
  const l = lessonOf(t);
  return t.step === 'watch' && s.phase === 'combat' && !!l.send && !cellSent(l, s) && canSend(l, s) && sendNow(l, s);
}

/** A point on vessel v, a share `k` of the way in. */
function along(v: VesselId, k: number): Vec {
  const ves = VESSELS[v], d = ves.length * k;
  let i = 1; while (i < ves.cum.length - 1 && ves.cum[i] < d) i++;
  const a = ves.pts[i - 1], b = ves.pts[i], f = (d - ves.cum[i - 1]) / (ves.cum[i] - ves.cum[i - 1] || 1);
  return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f };
}
/** The vessel the coach is talking about: the one its cell is still to go up, else the taught one. */
const vesselNow = (t: Tutorial, s: State): VesselId => { const l = lessonOf(t); return t.step === 'watch' && l.send && !cellSent(l, s) ? l.send.vessel : TAUGHT; };

export type TutTarget = { site?: string; at?: Vec; panel?: 'start' | 'cells' };

/** What the callout points at. `picked`: the cell the player has in hand (any cell but a white one is picked from
 *  those by the map before the vessel is clicked: until it is, the cells are what the callout is about). */
export function tutorialTarget(t: Tutorial, s: State, picked?: Unit | null): TutTarget | null {
  const l = lessonOf(t);
  switch (t.step) {
    // reading the screen: a bead of the heart's health, the one at the far left of its ring (the callout lies beside it)
    case 'intro': return t.lesson === 0 && t.card === 1 ? { at: { x: HEART.x - beadRing(LEVEL, SHOW).rx, y: HEART.y + 4 } } : null;
    case 'build': { if (!l.build) return null; const x = siteById(l.build.site); return { site: x.id, at: { x: x.x, y: x.y } }; }
    case 'start': return { panel: 'start' };
    case 'watch': return tutorialHolds(t, s) && l.send!.unit !== 'white' && picked !== l.send!.unit ? { panel: 'cells' } : { at: along(vesselNow(t, s), 0.6) };
    default: return null;
  }
}

/** What the callout should leave in view, in map units: the heart and its ring of health beads (with a little air
 *  round it), the vessel every lesson is taught on and the one a cell is still to go up (every stretch of them) with
 *  the lymph nodes on them, and the pathogens on the map. */
export function tutorialKeepClear(s: State, t?: Tutorial | null): { x: number; y: number; r: number }[] {
  const out = [{ x: HEART.x, y: HEART.y + 4, r: beadRing(LEVEL, SHOW).rx + 14 }];
  // (the taught vessel always: its node is what a card says to watch; and the vessel a cell is still to go up)
  const taught = [...new Set<VesselId>([TAUGHT, ...(t ? [vesselNow(t, s)] : [])])];
  for (const x of s.nodes.map((n) => siteById(n.site))) if (taught.includes(x.vessel)) out.push({ x: x.x, y: x.y, r: 30 });
  for (const v of taught.map((id) => VESSELS[id])) if (v) for (let d = 0; d <= v.length; d += 45) { const q = pointAt(v, d); out.push({ x: q.x, y: q.y, r: 26 }); }
  for (const p of s.pathogens) if (p.hp > 0 && VESSELS[p.vessel]) { const q = pointAt(VESSELS[p.vessel], p.s); out.push({ x: q.x, y: q.y, r: 30 }); }
  return out;
}

/** A callout: which lesson, its words, and its buttons (`next`: the one that goes on; `again`: the lesson once more). */
export interface CoachCard extends Card { kicker: string; next?: string; again?: boolean }

/** The callout for the step the coach is on. */
export function tutorialText(t: Tutorial, s: State): CoachCard | null {
  if (!t.step) return null;
  if (t.step === 'end') return { kicker: 'Tutorial', title: 'Tutorial complete', body: 'That is every lymph node and every combination. The campaign opens them organ by organ as you clear it. The Tutorial on the menu plays these lessons again whenever you like.', next: 'Finish' };
  const l = lessonOf(t), w = lessonWords(l), kicker = `Lesson ${t.lesson + 1} of ${LESSONS.length}`;
  switch (t.step) {
    case 'intro': return { kicker, ...w.intro[t.card], next: 'Next' };
    case 'build': return { kicker, ...(w.build ?? w.start) };
    case 'start': return { kicker, ...w.start };
    case 'watch': return { kicker, ...(l.send && cellSent(l, s) ? w.sent! : tutorialHolds(t, s) ? w.send! : w.watch) };
    case 'after': return t.passed ? { kicker, ...w.after, next: t.lesson + 1 < LESSONS.length ? 'Next lesson' : 'Next' } : { kicker, ...w.missed, again: true, next: 'Go on' };
  }
}

/** How near the ringed place a press must fall to mean it, in map units (the ring itself is 48 at its widest; the next
 *  place a lesson uses is over 200 away). */
const NEAR_RING = 90;
/** The place a press near the ringed one means: the ringed one. Places lie every few units along a vessel's wall, so a
 *  press on the ring seldom names the lesson's own. `null`: too far from it to be meant, or nothing is built here. */
export function lessonPlace(t: Tutorial, id: string): string | null {
  const l = lessonOf(t), ring = l.build ? siteById(l.build.site) : null, got = ring ? siteById(id) : null;
  return ring && got && Math.hypot(got.x - ring.x, got.y - ring.y) <= NEAR_RING ? l.build!.site : null;
}

const STAYS = 'Nothing else is changed in a lesson: its nodes stay as they are.';
const AIM = `Aim it at ${CONFIG.pathogens.saureus.common}: the bacterium this wave brings.`;
/** Why something the player tries is not done in this lesson ('' if it is part of it). In a lesson only what it teaches
 *  is done: its node on the ringed place (which may be taken back before the wave), its wave started once that node
 *  stands, its cell sent up its vessel at the moment time stops for it. So a lesson always shows what it is about. `op`, `args`: the act, as
 *  the game's rules take it (src/replay.ts). */
export function lessonRefuses(t: Tutorial, s: State, op: string, args: readonly unknown[]): string {
  const l = lessonOf(t);
  switch (op) {
    case 'perks': return '';
    // (the wave waits for the lesson's node: started without it, it would show nothing of what the lesson is about)
    case 'start': return !l.build || built(l, s) ? '' : `First place the ${CONFIG.nodes[l.build.type].short}${t.step === 'intro' ? '' : ' on the ringed place'}.`;
    case 'place':
      if (!l.build) return 'Nothing is built in this lesson: its nodes stand already.';
      if (args[1] !== l.build.type) return `This lesson's node is the ${CONFIG.nodes[l.build.type].short}.`;
      if (args[0] !== l.build.site) return built(l, s) ? 'This lesson has one node to place, and it stands.' : t.step === 'intro' ? 'The lesson will ring the place to build on: read on.' : 'In this lesson, build at the ringed place.';
      if (l.build.type === 'igg' && Array.isArray(args[2]) && (args[2].length !== 1 || args[2][0] !== 'saureus')) return AIM;
      return '';
    // (an IgG's target from another organ is borrowed for it: the lesson's wave brings staph, which the heart knows)
    case 'borrow': return l.build?.type === 'igg' ? AIM : STAYS;
    case 'cancel': return l.build && args[0] === l.build.site ? '' : STAYS;
    case 'send': {
      if (!l.send) return 'No cell is sent in this lesson: watch the nodes work.';
      const unit = unitWord(l.send.unit);
      if (args[0] !== l.send.unit) return `This lesson's cell is the ${unit}.`;
      if (cellSent(l, s)) return 'One is enough here.';
      if (args[1] !== l.send.vessel) return `In this lesson the ${unit} goes up the ${vesselWord(l.send.vessel)}.`;
      if (!tutorialHolds(t, s)) return 'Not yet: time will stop when it is the moment to send it.';
      return '';
    }
    default: return STAYS;
  }
}

/** Every lesson is behind the player: the last one has shown what it teaches (its own last card is up), or the closing
 *  card is. A tutorial left then was not left before its end. */
export const tutorialOver = (t: Tutorial): boolean => t.step === 'end' || (t.step === 'after' && t.passed && t.lesson >= LESSONS.length - 1);

// ── What the career remembers of it ─────────────────────────────────────────
/** A lesson is behind the player: the next is where the tutorial carries on from. The last one completes the tutorial
 *  (the menu no longer points at it), and it begins again at the first. */
export function lessonLearned(c: Career, i: number) {
  if (i >= LESSONS.length - 1) { c.tutorialDone = true; c.tutorialAt = 0; } else c.tutorialAt = i + 1;
}
/** The lesson the tutorial opens on: the one after the last learned, or the first. */
export const resumeAt = (c: Career): number => (Number.isInteger(c.tutorialAt) && c.tutorialAt > 0 && c.tutorialAt < LESSONS.length ? c.tutorialAt : 0);
