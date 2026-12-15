import { describe, it, expect } from 'vitest';
import { newGame, step, STEP, buildCheck, sendUnitCheck, levelUpCheck, feverCheck, type State } from '../src/sim';
import { SITES, VESSELS } from '../src/level';
import { NO_PERKS } from '../src/career';
import { act, beginRecording, finishRecording, startPlayback, playTo, stepPlayback, playbackOver, highlightsOf, readReplay, recordingOf } from '../src/replay';
import type { VesselId } from '../src/config';

/** A player that does everything through `act`: builds, levels, sends cells, raises a fever now and then. */
function playRecorded(level: number, seed = 7): State {
  const s = newGame(level, NO_PERKS, seed);
  beginRecording(s, 'test', '2026-12-15');
  let n = 0;
  while ((s.phase === 'prep' || s.phase === 'combat') && n++ < 400_000) {
    if (s.phase === 'prep') {
      // pass a few hundred steps thinking, as a player does
      for (let i = 0; i < 90; i++) step(s, STEP);
      for (const site of SITES) if (buildCheck(s, site.id, 'igm').ok) act(s, 'place', site.id, 'igm');
      for (const nd of s.nodes) if (levelUpCheck(s, nd.site).ok) act(s, 'level', nd.site);
      act(s, 'start');
    } else {
      step(s, STEP);
      if ((s.ticks ?? 0) % 97 === 0) for (const v of Object.keys(VESSELS) as VesselId[]) if (sendUnitCheck(s, 'white', v).ok) { act(s, 'send', 'white', v); break; }
      if ((s.ticks ?? 0) % 1500 === 0 && feverCheck(s).ok) act(s, 'fever');
    }
  }
  return s;
}

describe('replays', () => {
  for (const level of [0, 3, 6]) it(`play back the same game exactly (organ ${level + 1})`, () => {
    const s = playRecorded(level), r = finishRecording(s)!;
    expect(r.actions.length).toBeGreaterThan(5);
    expect(r.end!.phase === 'victory' || r.end!.phase === 'defeat').toBe(true);
    const p = startPlayback(JSON.parse(JSON.stringify(r)));
    playTo(p, Infinity);
    expect([p.s.phase, p.s.heartHp, p.s.killed, p.s.ticks, p.s.energy]).toEqual([s.phase, s.heartHp, s.killed, s.ticks, s.energy]);
  }, 60000);

  it('jumping ahead and stepping on agree', () => {
    const s = playRecorded(1), r = finishRecording(s)!;
    const a = startPlayback(r), b = startPlayback(r);
    playTo(a, 3000);
    for (let i = 0; i < 3000 && !playbackOver(b); i++) stepPlayback(b);
    expect(JSON.stringify(a.s)).toBe(JSON.stringify(b.s));
  }, 60000);

  it('only the game being recorded is recorded; a recording ends once', () => {
    const s = newGame(0, NO_PERKS), other = newGame(0, NO_PERKS);
    beginRecording(s, 't', 'd');
    act(other, 'start');
    expect(recordingOf(s)!.actions).toHaveLength(0);
    act(s, 'start');
    expect(recordingOf(s)!.actions).toEqual([[s.ticks ?? 0, 'start']]);
    expect(finishRecording(other)).toBeNull();
    expect(finishRecording(s)).not.toBeNull();
    expect(finishRecording(s)).toBeNull();
  });

  it('highlights: each wave, and the ending', () => {
    const s = playRecorded(0), r = finishRecording(s)!, h = highlightsOf(r);
    expect(h.filter((x) => x.label.startsWith('Wave ')).length).toBe(s.wave);
    expect(h[h.length - 1].label).toBe(s.phase === 'victory' ? 'The organ is safe' : 'The organ fails');
    for (let i = 1; i < h.length; i++) expect(h[i].tick).toBeGreaterThanOrEqual(h[i - 1].tick);
  }, 60000);

  it('reads only well-formed replays', () => {
    const s = playRecorded(0), r = finishRecording(s)!;
    expect(readReplay(JSON.parse(JSON.stringify(r)))).not.toBeNull();
    expect(readReplay(null)).toBeNull();
    expect(readReplay({ ...r, v: 2 })).toBeNull();
    expect(readReplay({ ...r, level: 99 })).toBeNull();
    expect(readReplay({ ...r, actions: [[1, 'hack']] })).toBeNull();
    expect(readReplay({ ...r, start: '{nope' })).toBeNull();
  }, 60000);
});
