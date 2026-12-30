// The skin's wounds move a long way from one wave to the next (the owner, 2026-12-29: "move the skin's wounds over a
// longer distance between waves"). They open on the stretch of a vessel they always did, a fifth to half of the way in
// along the organ's own stretch, so pathogens come in as deep on average as before. But a vessel's wounds now change
// ends each time they open: on the outer part of that stretch one time, on the inner part the next (each vessel in its
// own turn, and a wave that leaves the vessel alone does not count). Before, each wound was anywhere on the stretch,
// whatever the wave before: on average a tenth of the stretch from the last one, and one time in three hardly moved
// at all.
import { describe, it, expect } from 'vitest';
import { LEVELS } from '../src/config';
import * as M from '../src/level';
import { waveSpawns, stageMap } from '../src/sim';

const SKIN = LEVELS.findIndex((L) => L.id === 'skin'), W = LEVELS[SKIN].wounds!, WAVES = LEVELS[SKIN].waves.length;
/** A wave's wounds: for each vessel that has any, the shares of its own stretch at which they open (in the groups' order). */
const woundsOf = (n: number, stage = 0, vary = 0) => {
  const by = new Map<string, number[]>();
  for (const sp of waveSpawns(n, SKIN, stage, 'normal', vary)) {
    if (sp.pos === undefined) continue;
    const e = M.entryOf(sp.vessel), a = by.get(e) ?? []; if (!a.includes(sp.pos)) a.push(sp.pos); by.set(e, a);
  }
  return by;
};
const VARIES = [0, 1, 2, 7, 40, 1234, 99991];
/** Every wound against the wounds its vessel had LAST, in whichever earlier wave that was: how far apart (as a share
 *  of the vessel's own stretch) and how many waves back. */
const sinceLast = (stage = 0, vary = 0, waves = WAVES) => {
  const out: { vessel: string; wave: number; waves: number; gap: number }[] = [], last = new Map<string, { wave: number; at: number[] }>();
  for (let n = 1; n <= waves; n++) for (const [v, now] of woundsOf(n, stage, vary)) {
    const was = last.get(v);
    if (was) for (const a of now) for (const b of was.at) out.push({ vessel: v, wave: n, waves: n - was.wave, gap: Math.abs(a - b) });
    last.set(v, { wave: n, at: now });
  }
  return out;
};

describe('the skin\'s wounds move a long way between waves', () => {
  it('from one wave to the next, every wound of a vessel lies far from where its wounds were: over a seventh of its own stretch', () => {
    M.loadLevel(SKIN);
    const least = W.to - W.from - 2 * W.band!;
    expect(least).toBeGreaterThanOrEqual(0.14 - 1e-9);
    let pairs = 0;
    for (const vary of VARIES) for (let n = 1; n < WAVES; n++) {
      const a = woundsOf(n, 0, vary), b = woundsOf(n + 1, 0, vary);
      for (const [v, was] of a) for (const now of b.get(v) ?? []) for (const then of was) {
        pairs++; expect(Math.abs(now - then), `${v}, wave ${n} to ${n + 1}, variation ${vary}`).toBeGreaterThanOrEqual(least - 1e-9);
      }
    }
    expect(pairs).toBeGreaterThan(100);
    // in the map's own measure: on the long vessels more than 100 px, and on the shortest over 55
    const own = M.ENTRY_IDS.map((e) => M.ownLength(M.routesOf(e)[0]));
    expect(least * Math.max(...own)).toBeGreaterThan(100); expect(least * Math.min(...own)).toBeGreaterThan(55);
  });
  it('a vessel left alone for a wave is not wounded where it was: its wounds change ends each time they open, however many waves lie between', () => {
    // (found in the running game on 2026-12-30: by the wave's number alone, the vessel the campaign rests in its third
    // wave was wounded in the fourth within 35 px of its wound of the second)
    M.loadLevel(SKIN);
    const least = W.to - W.from - 2 * W.band!;
    let rested = 0;
    for (const vary of VARIES) for (const g of sinceLast(0, vary)) {
      if (g.waves > 1) rested++;
      expect(g.gap, `${g.vessel}, wave ${g.wave - g.waves} to ${g.wave}, variation ${vary}`).toBeGreaterThanOrEqual(least - 1e-9);
    }
    expect(rested).toBeGreaterThanOrEqual(VARIES.length); // (one vessel a game, the same in every variation of the waves)
  });
  it('the organ\'s last waves are the waves they were: a vessel\'s turn is counted back from its last wound', () => {
    // (the simulated players lose the skin in its sixth wave or not at all: the fourth to the sixth wave open where the
    // wave\'s number put them when they were measured, and the rested vessel\'s wound of the second wave is the one moved)
    M.loadLevel(SKIN);
    const ids = LEVELS[SKIN].map.vessels.map((v) => v.id), mid = (W.from + W.to) / 2;
    for (const vary of VARIES) for (let n = 4; n <= WAVES; n++) for (const [v, at] of woundsOf(n, 0, vary)) {
      const inner = ((ids.indexOf(v as typeof ids[number]) + n + vary) & 1) === 1;
      for (const p of at) expect(p > mid, `${v}, wave ${n}, variation ${vary}`).toBe(inner);
    }
  });
  it('on average a vessel\'s wound moves twice as far as it did (a tenth of the stretch then)', () => {
    M.loadLevel(SKIN);
    let sum = 0, k = 0;
    for (const vary of VARIES) for (let n = 1; n < WAVES; n++) {
      const a = woundsOf(n, 0, vary), b = woundsOf(n + 1, 0, vary);
      for (const [v, was] of a) if (b.has(v)) { sum += Math.abs(b.get(v)![0] - was[0]); k++; }
    }
    expect(k).toBeGreaterThan(60);
    expect(sum / k).toBeGreaterThan(0.2);
  });
  it('they open on the stretch they always did, and as deep on average: pathogens have as far to go', () => {
    M.loadLevel(SKIN);
    expect([W.from, W.to]).toEqual([0.2, 0.5]);
    const all: number[] = [];
    for (let vary = 0; vary < 40; vary++) for (let n = 1; n <= WAVES; n++) for (const a of woundsOf(n, 0, vary).values()) all.push(...a);
    for (const p of all) { expect(p).toBeGreaterThanOrEqual(W.from); expect(p).toBeLessThanOrEqual(W.to); }
    const mean = all.reduce((x, y) => x + y, 0) / all.length;
    expect(all.length).toBeGreaterThan(800); expect(mean).toBeGreaterThan(0.335); expect(mean).toBeLessThan(0.365);
    // the campaign as it is played (no variation): as many groups come in by an inner wound as by an outer one, nearly
    const mid = (W.from + W.to) / 2, played: number[] = [];
    for (let n = 1; n <= WAVES; n++) for (const a of woundsOf(n).values()) played.push(...a);
    const inner = played.filter((p) => p > mid).length;
    expect(Math.abs(inner - (played.length - inner))).toBeLessThanOrEqual(4);
  });
  it('in a wave some vessels\' wounds are out and others in: every wave of the campaign has both', () => {
    M.loadLevel(SKIN);
    const mid = (W.from + W.to) / 2;
    for (let n = 1; n <= WAVES; n++) {
      const all = [...woundsOf(n).values()].flat();
      expect(all.some((p) => p < mid), `wave ${n}: an outer wound`).toBe(true); expect(all.some((p) => p > mid), `wave ${n}: an inner wound`).toBe(true);
    }
  });
  it('each group still comes in through its own wound, and a wave is the same wave every time', () => {
    M.loadLevel(SKIN);
    const groups = LEVELS[SKIN].waves[3].groups.filter((g) => g.vessel === 'topMid').length;
    expect(groups).toBe(2); expect(woundsOf(4).get('topMid')!.length).toBe(2);
    expect(JSON.stringify(waveSpawns(4, SKIN))).toBe(JSON.stringify(waveSpawns(4, SKIN)));
    expect(JSON.stringify([...woundsOf(4, 0, 7)])).not.toBe(JSON.stringify([...woundsOf(4, 0, 8)]));
  });
  it('an endless stage keeps the rule, and no wound opens past its vessel\'s fork (both branches stay in play)', () => {
    for (const stage of [0, 3, 12]) {
      M.loadLevel(SKIN, stage ? stageMap(stage) : {});
      const least = W.to - W.from - 2 * W.band!;
      for (let n = 1; n <= WAVES; n++) {
        for (const sp of waveSpawns(n, SKIN, stage)) if (sp.pos !== undefined) expect(M.alongOwn(sp.vessel, sp.pos), `stage ${stage}, wave ${n}, ${sp.vessel}`).toBeLessThan(M.forkAt(sp.vessel));
      }
      const gaps = sinceLast(stage);
      expect(gaps.some((g) => g.waves > 1)).toBe(true);
      for (const g of gaps) expect(g.gap, `stage ${stage}: ${g.vessel}, wave ${g.wave - g.waves} to ${g.wave}`).toBeGreaterThanOrEqual(least - 1e-9);
    }
    M.loadLevel(0);
  });
  it('no other organ has wounds', () => {
    expect(LEVELS.filter((L) => L.wounds).map((L) => L.id)).toEqual(['skin']);
  });
});
