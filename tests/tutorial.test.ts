// The tutorial's coach (re-set 2026-12-31): the tutorial is now its own run of twelve lessons, apart from the campaign
// (tests/lessons.test.ts has the lessons themselves). Before, these tests walked the guided first wave of the heart.
import { describe, it, expect } from 'vitest';
import * as M from '../src/level';
import { nodeAt, placeNode, cancelNode, startWave, step, sendUnit, STEP, type State } from '../src/sim';
import { LESSONS, lessonGame, lessonWords } from '../src/lessons';
import { LEVELS } from '../src/config';
import { beadRing } from '../src/ring';
import { startTutorial, lessonOf, manualStep, tutorialTick, tutorialNext, tutorialHolds, tutorialTarget, tutorialText, tutorialKeepClear, tutorialOver, lessonRefuses, lessonPlace, lessonLearned, resumeAt, type Tutorial } from '../src/tutorial';
import { freshCareer, loadCareer, saveCareer, exportCareer, importCareer, SAVE_KEY, type KV } from '../src/career';

const at = (id: string) => LESSONS.findIndex((l) => l.id === id);
const begin = (id: string) => { const i = at(id); return { i, l: LESSONS[i], w: lessonWords(LESSONS[i]), s: lessonGame(i), t: startTutorial(i) }; };
/** Step the game the way the screen does: time stops while the coach holds it. */
function play(s: State, t: Tutorial, seconds: number) {
  for (let k = 0; k < seconds / STEP; k++) { tutorialTick(t, s); if (!tutorialHolds(t, s)) step(s, STEP); }
  tutorialTick(t, s);
}
/** Play on until the coach holds time (or the wave is over). */
function untilHeld(s: State, t: Tutorial) { for (let k = 0; k < 120 / STEP && !tutorialHolds(t, s) && s.phase === 'combat'; k++) { tutorialTick(t, s); step(s, STEP); } }
const card = (t: Tutorial, s: State) => { const c = tutorialText(t, s)!; return { title: c.title, body: c.body }; };

describe('The coach: a lesson with a node to place', () => {
  it('reads the lesson\'s words, rings the place, waits for the node, the wave and its end, then says what was seen', () => {
    const { l, w, s, t } = begin('iga');
    expect([t.step, t.lesson, lessonOf(t)]).toEqual(['intro', at('iga'), l]);
    expect(tutorialText(t, s)).toEqual({ kicker: `Lesson ${at('iga') + 1} of 12`, ...w.intro[0], next: 'Next' });
    tutorialTick(t, s); expect(t.step).toBe('intro'); // (waits for Next)
    expect(tutorialNext(t)).toBeNull(); expect(t.step).toBe('build');
    // the ringed place is the lesson's own, free, on the left vessel
    const target = tutorialTarget(t, s)!; expect(target.site).toBe(l.build!.site); expect(target.at).toEqual({ x: M.siteById(l.build!.site).x, y: M.siteById(l.build!.site).y });
    expect(nodeAt(s, target.site!)).toBeUndefined(); expect(card(t, s)).toEqual(w.build);
    tutorialTick(t, s); expect(t.step).toBe('build'); // (waits for the node)
    expect(placeNode(s, target.site!, 'iga')).toBeTruthy(); tutorialTick(t, s); expect(t.step).toBe('start');
    expect(tutorialTarget(t, s)).toEqual({ panel: 'start' }); expect(card(t, s)).toEqual(w.start);
    startWave(s); tutorialTick(t, s); expect(t.step).toBe('watch'); expect(card(t, s)).toEqual(w.watch);
    expect(tutorialTarget(t, s)!.at).toBeTruthy();
    play(s, t, 60);
    expect([t.step, t.passed, s.phase, s.heartHp]).toEqual(['after', true, 'victory', 20]);
    expect(tutorialText(t, s)).toEqual({ kicker: `Lesson ${at('iga') + 1} of 12`, ...w.after, next: 'Next lesson' });
    expect(tutorialTarget(t, s)).toBeNull();
    // the next lesson is the screen's to start: the coach only says so
    expect(tutorialNext(t)).toBe('lesson'); expect(t.step).toBe('after');
  });
  it('never holds time in a lesson with no cell to send', () => {
    const { s, t } = begin('ige'); tutorialNext(t); placeNode(s, 'left-0', 'ige'); tutorialTick(t, s); startWave(s);
    for (let k = 0; k < 40 / STEP && s.phase === 'combat'; k++) { tutorialTick(t, s); expect(tutorialHolds(t, s)).toBe(false); step(s, STEP); }
    expect(s.phase).toBe('victory');
  });
});

describe('The coach: the first lesson', () => {
  it('reads its two cards on the game itself first, the second pointing at the heart\'s health', () => {
    const { w, s, t } = begin('igm');
    expect(card(t, s).title).toBe('Defend the heart'); expect(tutorialTarget(t, s)).toBeNull();
    expect(tutorialNext(t)).toBeNull(); expect(t.step).toBe('intro'); expect(card(t, s)).toEqual(w.intro[1]);
    // (a bead of the ring round the heart, the one at its far left: "the red dots round the heart are its health")
    const ring = beadRing(LEVELS[0], M.SHOW), at = tutorialTarget(t, s)!.at!;
    expect(at).toEqual({ x: M.HEART.x - ring.rx, y: M.HEART.y + 4 }); expect(ring.rx).toBeGreaterThan(120);
    expect(LEVELS[0].hp % 4, 'a bead stands at the far left of the ring').toBe(0);
    tutorialNext(t); expect(t.step).toBe('build'); expect(card(t, s).body).toMatch(/choose IgM \(70 energy\)/);
  });
  it('stops time when the staph on the lower vessel is well on its way in, until a white cell has gone up it', () => {
    const { w, s, t } = begin('igm'); tutorialNext(t); tutorialNext(t);
    placeNode(s, 'left-0', 'igm'); tutorialTick(t, s); startWave(s); tutorialTick(t, s);
    expect(t.step).toBe('watch'); expect(tutorialHolds(t, s)).toBe(false); expect(card(t, s)).toEqual(w.watch);
    // a cell sent before its moment is not sent: the lesson would be lost on it
    expect(lessonRefuses(t, s, 'send', ['white', 'lower'])).toMatch(/Not yet/);
    untilHeld(s, t); expect(tutorialHolds(t, s)).toBe(true);
    const lower = s.pathogens.find((p) => p.vessel === 'lower' && p.hp > 0)!; expect(lower.s / M.VESSELS.lower.length).toBeGreaterThanOrEqual(0.3);
    const held = s.waveTime; play(s, t, 3); expect(s.waveTime).toBe(held); // (time has stopped)
    expect(card(t, s)).toEqual(w.send); expect(tutorialTarget(t, s, null)!.at).toBeTruthy(); // (a white cell needs no picking: the vessel is pointed at)
    expect(lessonRefuses(t, s, 'send', ['white', 'left'])).toMatch(/lower vessel/); expect(lessonRefuses(t, s, 'send', ['white', 'lower'])).toBe('');
    expect(sendUnit(s, 'white', 'lower')).toBe(true);
    expect(tutorialHolds(t, s)).toBe(false); expect(card(t, s)).toEqual(w.sent);
    expect(lessonRefuses(t, s, 'send', ['white', 'lower'])).toMatch(/One is enough/);
    play(s, t, 60); expect([t.step, t.passed, s.heartHp]).toEqual(['after', true, 20]);
  });
});

describe('The coach: a lesson with a cell to send', () => {
  it('goes from its words straight to the wave, stops time at the cell\'s moment, and points at the cells, then at the vessel', () => {
    const { l, w, s, t } = begin('net');
    expect(tutorialNext(t)).toBeNull(); expect(t.step).toBe('start'); // (nothing to place: its IgA stands)
    startWave(s); tutorialTick(t, s); expect(card(t, s)).toEqual(w.watch);
    expect(lessonRefuses(t, s, 'send', ['neutrophil', 'left'])).toMatch(/Not yet/);
    untilHeld(s, t); expect(tutorialHolds(t, s)).toBe(true); expect(card(t, s)).toEqual(w.send);
    expect(s.pathogens.some((p) => (p.netT ?? 0) > 0)).toBe(true); // (a staph is coated)
    expect(tutorialTarget(t, s, null)).toEqual({ panel: 'cells' });
    expect(tutorialTarget(t, s, 'neutrophil')!.at).toBeTruthy(); expect(tutorialTarget(t, s, 'neutrophil')!.panel).toBeUndefined();
    expect(lessonRefuses(t, s, 'send', ['white', 'left'])).toMatch(/neutrophil/);
    expect(lessonRefuses(t, s, 'send', [l.send!.unit, l.send!.vessel])).toBe('');
    sendUnit(s, 'neutrophil', 'left'); expect(card(t, s)).toEqual(w.sent);
    play(s, t, 60); expect([t.step, t.passed]).toEqual(['after', true]); expect(s.stats.combos?.net).toBe(1);
  });
  it('a cell that cannot go (none waiting, no energy for one) never stops time for ever', () => {
    const { s, t } = begin('net'); tutorialNext(t); startWave(s); s.stock.neutrophil = 0; s.energy = 0;
    for (let k = 0; k < 60 / STEP && s.phase === 'combat'; k++) { tutorialTick(t, s); expect(tutorialHolds(t, s)).toBe(false); step(s, STEP); }
    tutorialTick(t, s); expect(t.step).toBe('after'); expect(t.passed).toBe(false);
  });
});

describe('The coach never strands a player', () => {
  it('a wave started before its node is placed goes on to its end, and the lesson is offered again', () => {
    for (const from of ['intro', 'build'] as const) {
      const { w, s, t } = begin('iga'); if (from === 'build') tutorialNext(t);
      expect(startWave(s)).toBe(true); tutorialTick(t, s); expect(t.step).toBe('watch');
      play(s, t, 60); expect([t.step, t.passed]).toEqual(['after', false]);
      expect(tutorialText(t, s)).toEqual({ kicker: 'Lesson 2 of 12', ...w.missed, again: true, next: 'Go on' });
      expect(tutorialNext(t)).toBe('lesson'); // (and may be left behind all the same)
    }
  });
  it('a node cancelled before the wave is asked for again', () => {
    const { s, t } = begin('igg'); tutorialNext(t);
    placeNode(s, 'left-0', 'igg', ['saureus']); tutorialTick(t, s); expect(t.step).toBe('start');
    expect(cancelNode(s, 'left-0')).toBeGreaterThan(0); tutorialTick(t, s); expect(t.step).toBe('build');
  });
  it('a combination that did not go off says why, and offers the lesson again', () => {
    const { w, s, t } = begin('cascade'); tutorialNext(t); startWave(s); // (the IgG never placed)
    play(s, t, 90); expect([t.step, t.passed]).toEqual(['after', false]);
    expect(card(t, s)).toEqual(w.missed); expect(tutorialText(t, s)!.again).toBe(true);
  });
  it('every lesson can be walked from its first card to its last by doing what each card asks, and no health is lost', () => {
    for (const i of LESSONS.keys()) {
      const l = LESSONS[i], s = lessonGame(i), t = startTutorial(i);
      for (let k = 0; k < 200000 && t.step !== 'after'; k++) {
        tutorialTick(t, s);
        if (t.step === 'intro') tutorialNext(t);
        else if (t.step === 'build') {
          const site = tutorialTarget(t, s)!.site!, targets = l.build!.type === 'igg' ? ['saureus' as const] : undefined;
          expect(lessonRefuses(t, s, 'place', [site, l.build!.type, targets]), l.id).toBe(''); expect(placeNode(s, site, l.build!.type, targets), l.id).toBeTruthy();
        } else if (t.step === 'start') { expect(lessonRefuses(t, s, 'start', [])).toBe(''); startWave(s); }
        else if (tutorialHolds(t, s)) { expect(lessonRefuses(t, s, 'send', [l.send!.unit, l.send!.vessel]), l.id).toBe(''); expect(sendUnit(s, l.send!.unit, l.send!.vessel), l.id).toBe(true); }
        else step(s, STEP);
      }
      expect([t.step, t.passed, s.heartHp], l.id).toEqual(['after', true, 20]);
      expect(tutorialText(t, s)!.title, l.id).toBe(lessonWords(l).after.title);
    }
  });
});

describe('The coach: only what a lesson asks for is done in it', () => {
  it('its node goes on the ringed place, and nowhere else; no other kind, and nothing where its nodes stand already', () => {
    const { s, t } = begin('iga'); tutorialNext(t); expect(t.step).toBe('build');
    expect(lessonRefuses(t, s, 'place', ['left-0', 'iga'])).toBe('');
    expect(lessonRefuses(t, s, 'place', ['left-2', 'iga'])).toMatch(/ringed place/); expect(lessonRefuses(t, s, 'place', ['upper-0', 'iga'])).toMatch(/ringed place/);
    expect(lessonRefuses(t, s, 'place', ['left-0', 'igm'])).toMatch(/IgA/);
    const net = begin('net'); expect(lessonRefuses(net.t, net.s, 'place', ['left-1', 'igm'])).toMatch(/stand already/);
  });
  it('while its cards are still being read no place is ringed yet: a press elsewhere is told to read on, and the place itself is never refused', () => {
    const { s, t } = begin('iga'); expect(t.step).toBe('intro');
    expect(lessonRefuses(t, s, 'place', ['left-2', 'iga'])).toMatch(/read on/i); expect(lessonRefuses(t, s, 'place', ['left-2', 'iga'])).not.toMatch(/ringed place/);
    expect(lessonRefuses(t, s, 'place', ['left-0', 'iga'])).toBe('');
  });
  it('a press near the ringed place means it: places lie close together along a wall, and the lesson\'s is one of them', () => {
    const { t, l } = begin('iga'), ring = M.siteById(l.build!.site);
    expect(lessonPlace(t, 'left-0')).toBe('left-0');
    // the wall's own places round it, by the names a press on the map gives them
    const near = M.wallsOf('left').filter((w) => Math.hypot(w.x - ring.x, w.y - ring.y) <= 60);
    expect(near.length).toBeGreaterThan(1); for (const w of near) expect(lessonPlace(t, w.id), w.id).toBe('left-0');
    // one far from it is not meant, on its own vessel or on another
    for (const far of ['left-2', 'left-3', 'upper-0', 'right-0']) expect(lessonPlace(t, far), far).toBeNull();
    const far = M.wallsOf('left').filter((w) => Math.hypot(w.x - ring.x, w.y - ring.y) > 120);
    expect(far.length).toBeGreaterThan(5); for (const w of far) expect(lessonPlace(t, w.id), w.id).toBeNull();
    const net = begin('net'); expect(lessonPlace(net.t, 'left-0')).toBeNull(); // (nothing is built in it)
    expect(lessonPlace(t, 'nowhere')).toBeNull();
  });
  it('an IgG placed in a lesson is aimed at the staph its wave brings: no other bacterium is chosen or borrowed for it', () => {
    const aim = 'Aim it at Staph: the bacterium this wave brings.';
    for (const id of ['igg', 'cascade']) {
      const { l, s, t } = begin(id); tutorialNext(t); expect(t.step).toBe('build');
      expect(lessonRefuses(t, s, 'borrow', ['ecoli'])).toBe(aim);
      expect(lessonRefuses(t, s, 'place', [l.build!.site, 'igg', ['ecoli']])).toBe(aim);
      expect(lessonRefuses(t, s, 'place', [l.build!.site, 'igg', ['saureus']])).toBe('');
      expect(lessonRefuses(t, s, 'place', [l.build!.site, 'igg'])).toBe(''); // (the place is tried before the aim is chosen)
    }
    const { s, t } = begin('iga'); expect(lessonRefuses(t, s, 'borrow', ['ecoli'])).toBe('Nothing else is changed in a lesson: its nodes stay as they are.');
  });
  it('the wave waits for the lesson\'s node: Start is refused until it stands, and never in a lesson that builds nothing', () => {
    const { s, t } = begin('iga');
    expect(lessonRefuses(t, s, 'start', [])).toBe('First place the IgA.'); // (its cards are still being read: no place is ringed yet)
    tutorialNext(t); expect(t.step).toBe('build'); expect(lessonRefuses(t, s, 'start', [])).toBe('First place the IgA on the ringed place.');
    placeNode(s, 'left-0', 'iga'); expect(lessonRefuses(t, s, 'start', [])).toBe('');
    const net = begin('net'); expect(lessonRefuses(net.t, net.s, 'start', [])).toBe('');
  });
  it('once its node stands the wave can be started, and the node just placed taken back; nothing else about the nodes is changed', () => {
    const { s, t } = begin('iga'); placeNode(s, 'left-0', 'iga');
    expect(lessonRefuses(t, s, 'start', [])).toBe(''); expect(lessonRefuses(t, s, 'cancel', ['left-0'])).toBe('');
    expect(lessonRefuses(t, s, 'cancel', ['left-1'])).not.toBe(''); // (the IgM that stood there)
    for (const op of ['move', 'sell', 'level', 'repair', 'priority', 'retarget', 'borrow', 'fever', 'abx'] as const) expect(lessonRefuses(t, s, op, ['left-1']), op).toMatch(/lesson/);
  });
  it('no cell goes in a lesson that sends none', () => {
    const { s, t } = begin('iga'); placeNode(s, 'left-0', 'iga'); startWave(s); tutorialTick(t, s);
    expect(lessonRefuses(t, s, 'send', ['white', 'left'])).toMatch(/no cell/i);
  });
});

describe('The coach: the last lesson and the end', () => {
  it('after the last lesson comes one card more, and Finish ends the tutorial', () => {
    const last = LESSONS.length - 1, s = lessonGame(last), t = startTutorial(last); t.step = 'after'; t.passed = true;
    expect(tutorialText(t, s)!.next).toBe('Next');
    expect(tutorialNext(t)).toBeNull(); expect(t.step).toBe('end');
    const c = tutorialText(t, s)!; expect([c.kicker, c.title, c.next, c.again]).toEqual(['Tutorial', 'Tutorial complete', 'Finish', undefined]);
    expect(c.body.length).toBeLessThanOrEqual(215); expect(tutorialTarget(t, s)).toBeNull();
    expect(tutorialNext(t)).toBe('finish'); expect(t.step).toBeNull(); expect(tutorialText(t, s)).toBeNull();
  });
  it('is over once its last lesson has shown what it teaches, Finish pressed or not: left there, it was not left before its end', () => {
    // (2027-01-01, from a review: "Leave" on the twelfth lesson's last card counted the tutorial as skipped and said it
    // waits at lesson 1, though the career already had it as done)
    const last = LESSONS.length - 1, t = startTutorial(last);
    for (const st of ['intro', 'build', 'start', 'watch'] as const) { t.step = st; expect(tutorialOver(t), st).toBe(false); }
    t.step = 'after'; t.passed = false; expect(tutorialOver(t)).toBe(false); // (missed: it is offered again, and waits here)
    t.passed = true; expect(tutorialOver(t)).toBe(true);
    tutorialNext(t); expect(t.step).toBe('end'); expect(tutorialOver(t)).toBe(true);
    // an earlier lesson's last card is not the tutorial's
    for (let i = 0; i < last; i++) { const e = startTutorial(i); e.step = 'after'; e.passed = true; expect(tutorialOver(e), LESSONS[i].id).toBe(false); }
    // and a last lesson left behind with Go on is behind the player all the same: the closing card is up
    const m = startTutorial(last); m.step = 'after'; m.passed = false; tutorialNext(m); expect(m.step).toBe('end'); expect(tutorialOver(m)).toBe(true);
  });
  it('the steps a button ends are the cards to read; the others wait for the player to act', () => {
    const t = startTutorial(0);
    for (const st of ['intro', 'after', 'end'] as const) { t.step = st; expect(manualStep(t), st).toBe(true); }
    for (const st of ['build', 'start', 'watch'] as const) { t.step = st; expect(manualStep(t), st).toBe(false); }
    t.step = null; expect(manualStep(t)).toBe(false);
  });
  it('only the watching step ever holds time', () => {
    const { s, t } = begin('net'); startWave(s); untilHeld(s, Object.assign(t, { step: 'watch' as const })); expect(tutorialHolds(t, s)).toBe(true);
    for (const st of ['intro', 'build', 'start', 'after', 'end', null] as const) { t.step = st; expect(tutorialHolds(t, s), String(st)).toBe(false); }
  });
});

describe('What the callout leaves in view', () => {
  it('the heart and its beads, the taught vessel all along, the nodes on it and every pathogen on the map', () => {
    const { s, t } = begin('igm'); tutorialNext(t); tutorialNext(t); placeNode(s, 'left-0', 'igm'); tutorialTick(t, s); startWave(s);
    const clear = tutorialKeepClear(s, t), has = (x: number, y: number) => clear.some((q) => Math.hypot(q.x - x, q.y - y) < 1);
    // (the heart with its whole ring of beads, and a little air: the beads are what the first lesson points at)
    expect(clear[0]).toEqual({ x: M.HEART.x, y: M.HEART.y + 4, r: beadRing(LEVELS[0], M.SHOW).rx + 14 });
    expect(has(M.siteById('left-0').x, M.siteById('left-0').y)).toBe(true);
    const mid = M.pointAt(M.VESSELS.left, 450); expect(has(mid.x, mid.y)).toBe(true);
    // the wave on, a white cell still to go up the lower vessel: that vessel as well, and the IgM's own stays in view (the
    // card says to watch the IgM at work on it)
    tutorialTick(t, s); expect(t.step).toBe('watch'); expect(tutorialHolds(t, s)).toBe(false);
    const low = M.pointAt(M.VESSELS.lower, 450), both = tutorialKeepClear(s, t), on = (q: { x: number; y: number }) => both.some((c) => Math.hypot(c.x - q.x, c.y - q.y) < 1);
    expect(on(low)).toBe(true); expect(on(mid)).toBe(true); expect(on(M.siteById('left-0'))).toBe(true);
    // and so it stays while time is held for the cell
    untilHeld(s, t); const then = tutorialKeepClear(s, t);
    expect(then.some((q) => Math.hypot(q.x - low.x, q.y - low.y) < 1)).toBe(true); expect(then.some((q) => Math.hypot(q.x - mid.x, q.y - mid.y) < 1)).toBe(true);
    for (const p of s.pathogens.filter((x) => x.hp > 0)) { const q = M.pointAt(M.VESSELS[p.vessel], p.s); expect(then.some((c) => Math.hypot(c.x - q.x, c.y - q.y) < 1)).toBe(true); }
  });
});

describe('The career remembers the tutorial', () => {
  const store = () => { const data: Record<string, string> = {}; const kv: KV = { get: (k) => data[k] ?? null, set: (k, v) => { data[k] = v; } }; return { data, kv }; };
  it('a new career has not done it, and begins at its first lesson', () => {
    const c = freshCareer(); expect([c.tutorialDone, c.tutorialAt, resumeAt(c)]).toEqual([false, 0, 0]);
  });
  it('each lesson learned moves the place to carry on from; the last one completes the tutorial and goes back to the first', () => {
    const c = freshCareer();
    lessonLearned(c, 0); expect([c.tutorialDone, c.tutorialAt]).toEqual([false, 1]);
    lessonLearned(c, 6); expect([c.tutorialDone, resumeAt(c)]).toEqual([false, 7]);
    lessonLearned(c, LESSONS.length - 1); expect([c.tutorialDone, c.tutorialAt, resumeAt(c)]).toEqual([true, 0, 0]);
    // played again once completed, it stays completed wherever it is left
    lessonLearned(c, 2); expect([c.tutorialDone, resumeAt(c)]).toEqual([true, 3]);
  });
  it('is kept by the save and by a backup code', () => {
    const { kv } = store(), c = freshCareer(); lessonLearned(c, 4); saveCareer(kv, c);
    expect([loadCareer(kv).tutorialDone, loadCareer(kv).tutorialAt]).toEqual([false, 5]);
    c.tutorialDone = true; c.tutorialAt = 0; const back = importCareer(exportCareer(c))!; expect([back.tutorialDone, back.tutorialAt]).toEqual([true, 0]);
  });
  it('an older save has not done it, whatever it has cleared: the menu points every player at it until they have', () => {
    const { data, kv } = store();
    data[SAVE_KEY] = JSON.stringify({ version: 1, gold: 50, cleared: [true, true, false] });
    expect([loadCareer(kv).tutorialDone, loadCareer(kv).tutorialAt]).toEqual([false, 0]);
    // and what is not a lesson's number is no place to carry on from
    for (const bad of [-1, 2.5, '3', 99, null]) { data[SAVE_KEY] = JSON.stringify({ version: 1, gold: 0, tutorialDone: 'yes', tutorialAt: bad }); const c = loadCareer(kv); expect([c.tutorialDone, resumeAt(c)], String(bad)).toEqual([false, 0]); }
  });
  it('still knows whether a first career has begun; older saves with cleared organs count as begun', () => {
    expect(freshCareer().tutorialSeen).toBe(false);
    const { data, kv } = store();
    const c = freshCareer(); c.tutorialSeen = true; saveCareer(kv, c); expect(loadCareer(kv).tutorialSeen).toBe(true);
    data[SAVE_KEY] = JSON.stringify({ version: 1, gold: 0, cleared: [true, false, false, false, false] });
    expect(loadCareer(kv).tutorialSeen).toBe(true);
    data[SAVE_KEY] = JSON.stringify({ version: 1, gold: 0 });
    expect(loadCareer(kv).tutorialSeen).toBe(false);
  });
});
