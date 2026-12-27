import { describe, it, expect } from 'vitest';
import * as M from '../src/level';
import { newGame, placeNode, nodeAt, startWave, step, sendUnit, type State } from '../src/sim';
import { startTutorial, tutorialTick, tutorialNext, tutorialHolds, tutorialTarget, tutorialText, otherFront, type Tutorial } from '../src/tutorial';
import { freshCareer, loadCareer, saveCareer, SAVE_KEY, type KV } from '../src/career';

/** Step the game the way the screen does: time stops while the tutorial holds. */
function play(s: State, t: Tutorial, seconds: number, each?: () => void) {
  for (let k = 0; k < seconds * 30; k++) { tutorialTick(t, s); each?.(); if (!tutorialHolds(t, s)) step(s, 1 / 30); }
}

describe('Tutorial: the guided first wave', () => {
  it('walks through welcome, map, build, nodes, start, send, more, cells and done, waiting for each', () => {
    const s = newGame(0); const t = startTutorial(s);
    expect(t.step).toBe('welcome');
    tutorialTick(t, s); expect(t.step).toBe('welcome'); // waits for Next
    tutorialNext(t); expect(t.step).toBe('map');
    tutorialTick(t, s); expect(t.step).toBe('map'); tutorialNext(t); expect(t.step).toBe('build');
    const target = tutorialTarget(t, s)!; // a free site beside the left vessel
    expect(M.SITES.find((x) => x.id === target.site)!.vessel).toBe('left'); expect(nodeAt(s, target.site!)).toBeUndefined();
    placeNode(s, target.site!, 'igm'); tutorialTick(t, s); expect(t.step).toBe('nodes');
    tutorialTick(t, s); expect(t.step).toBe('nodes'); tutorialNext(t); expect(t.step).toBe('start');
    startWave(s); tutorialTick(t, s); expect(t.step).toBe('send');
    // no hold until a pathogen is well on its way in
    expect(tutorialHolds(t, s)).toBe(false);
    play(s, t, 60, () => undefined);
    expect(tutorialHolds(t, s)).toBe(true); // held: on its way in, the white cell still waiting
    const before = s.waveTime; play(s, t, 2); expect(s.waveTime).toBe(before); // time stopped
    expect(sendUnit(s, 'white', 'left')).toBe(true); tutorialTick(t, s);
    // the wave sends staph up the lower vessel too: the tutorial turns to it, and holds when they are on their way in
    expect(t.step).toBe('more'); expect(t.other).toBe('lower'); expect(tutorialText(t, s)!.body).toContain('lower vessel');
    expect(tutorialTarget(t, s)!.at).toBeTruthy();
    play(s, t, 60); expect(tutorialHolds(t, s)).toBe(true);
    const held = s.waveTime; play(s, t, 2); expect(s.waveTime).toBe(held);
    expect(sendUnit(s, 'white', 'lower')).toBe(true); tutorialTick(t, s);
    expect(t.step).toBe('cells'); expect(tutorialHolds(t, s)).toBe(false);
    tutorialNext(t); expect(t.step).toBe('done');
    tutorialNext(t); expect(t.step).toBeNull();
  });

  it('starting the wave before building does not strand the tutorial on "place a node": it moves on to sending', () => {
    const s = newGame(0); const t = startTutorial(s);
    tutorialNext(t); tutorialNext(t); expect(t.step).toBe('build');
    expect(startWave(s)).toBe(true); tutorialTick(t, s);
    expect(t.step).toBe('send');
  });
  it('the build step names the vessel the first wave really comes up, not a fixed one', () => {
    const s = newGame(0); const t = startTutorial(s);
    tutorialNext(t); tutorialNext(t);
    const lead = M.VESSELS[s.spawns.length ? s.spawns[0].vessel : 'left'];
    expect(tutorialText(t, s)!.body.toLowerCase()).toContain(lead.name.toLowerCase());
    expect(tutorialText(t, s)!.body).toMatch(/inside the ring/);
  });
  it('skips the send step if the wave ends first', () => {
    const s = newGame(0); const t = startTutorial(s); t.step = 'send';
    startWave(s); s.spawns = []; s.pathogens = [];
    play(s, t, 20);
    expect(t.step).toBe('done');
    // and with no energy for a white cell there is nothing to send: the lesson moves on instead of stopping time for ever
    const s2 = newGame(0); const t2 = startTutorial(s2); t2.step = 'send'; startWave(s2); s2.energy = 0;
    tutorialTick(t2, s2); expect(t2.step).not.toBe('send'); expect(tutorialHolds(t2, s2)).toBe(false);
  });

  it('the second front can be passed over, and is skipped when nothing comes up another vessel', () => {
    const s = newGame(0); const t = startTutorial(s); t.step = 'send'; startWave(s);
    expect(otherFront(s)).toBe('lower');
    expect(sendUnit(s, 'white', 'left')).toBe(true); tutorialTick(t, s); expect(t.step).toBe('more');
    tutorialNext(t); expect(t.step).toBe('cells'); // Not now
    const s2 = newGame(0); const t2 = startTutorial(s2); t2.step = 'send'; startWave(s2);
    s2.spawns = s2.spawns.filter((x) => x.vessel === 'left');
    expect(otherFront(s2)).toBeNull();
    expect(sendUnit(s2, 'white', 'left')).toBe(true); tutorialTick(t2, s2); expect(t2.step).toBe('cells');
  });

  it('only the send steps ever hold the game', () => {
    const s = newGame(0); const t = startTutorial(s); startWave(s);
    for (const st of ['welcome', 'map', 'build', 'nodes', 'start', 'cells', 'done'] as const) { t.step = st; expect(tutorialHolds(t, s)).toBe(false); }
    t.step = null; expect(tutorialHolds(t, s)).toBe(false);
  });

  it('the career remembers the tutorial was seen; older saves with cleared organs count as seen', () => {
    expect(freshCareer().tutorialSeen).toBe(false);
    const data: Record<string, string> = {}; const kv: KV = { get: (k) => data[k] ?? null, set: (k, v) => { data[k] = v; } };
    const c = freshCareer(); c.tutorialSeen = true; saveCareer(kv, c); expect(loadCareer(kv).tutorialSeen).toBe(true);
    data[SAVE_KEY] = JSON.stringify({ version: 1, gold: 0, cleared: [true, false, false, false, false] });
    expect(loadCareer(kv).tutorialSeen).toBe(true);
    data[SAVE_KEY] = JSON.stringify({ version: 1, gold: 0 });
    expect(loadCareer(kv).tutorialSeen).toBe(false);
  });
});
