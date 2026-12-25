import { describe, it, expect, afterEach } from 'vitest';
import { LEVELS } from '../src/config';
import * as M from '../src/level';
import { newGame, startWave, advance, placeNode, nodeAt, resumeGame, SPEEDS, STEP, MAX_FRAME, PACE, type State } from '../src/sim';
import { SAVE_KEY, freshCareer, loadCareer, snapshot, NO_PERKS, type KV, type RunSave } from '../src/career';
import { experiments } from '../src/experiments';
import { QUALITY, capped } from '../src/draw';
import { freshAuto, loadSettings } from '../src/settings';
import { freshTelemetry, recordOrganEnd, recordCard, recordFrame, telemetryText, saveTelemetry, loadTelemetry, TELEMETRY_KEY } from '../src/telemetry';

afterEach(() => { experiments.research = false; experiments.events = false; experiments.challenges = false; });
const memory = (o: Record<string, string> = {}): KV => { const m = new Map(Object.entries(o)); return { get: (k) => m.get(k) ?? null, set: (k, v) => void m.set(k, v) }; };

/** An organ's second wave, built up and played to its end by frames of the given lengths (cycled). */
function playAt(level: number, speed: number, frames: number[]) {
  const s = newGame(level); s.energy = 400; s.wave = 2;
  for (const x of M.SITES) if (!nodeAt(s, x.id) && s.energy >= 120) placeNode(s, x.id, 'igm');
  startWave(s); s.speed = speed;
  let i = 0;
  while (s.phase === 'combat' && i < 400000) advance(s, frames[i++ % frames.length]);
  return s;
}
const outcome = (s: State) => ({ phase: s.phase, wave: s.wave, hp: s.heartHp, energy: s.energy, killed: s.killed, leaked: s.leaked, waveTime: s.waveTime.toFixed(9) });
// (the wave's own clock: it stops when the wave ends, where the frame it ended in may carry on a step or two)

describe('Game speed and frame rate never change how a game plays out', () => {
  for (const level of [0, 3, 7]) it(`${LEVELS[level].id}: every speed, at 60, 144 and 30 frames a second and jittery frames, ends the same`, { timeout: 60000 }, () => {
    const base = outcome(playAt(level, 1, [1 / 60]));
    for (const sp of SPEEDS) for (const frames of [[1 / 60], [1 / 144], [1 / 30], [0.011, 0.023, 0.017, 0.004, 0.031]]) {
      expect(outcome(playAt(level, sp, frames)), `×${sp}, frames ${frames.join(',')}`).toEqual(base);
    }
  });
  it('a stalled frame is cut short, not played as one leap; leftover time waits for the next frame', () => {
    const s = newGame(0); startWave(s); s.speed = 1;
    const t0 = s.time; advance(s, 5); expect(s.time - t0).toBeCloseTo(MAX_FRAME * PACE, 6); // (a frame's quarter second at most, played at the standard pace)
    const t1 = s.time; advance(s, STEP / 2 / PACE); expect(s.time).toBe(t1); advance(s, STEP / 2 / PACE); expect(s.time - t1).toBeCloseTo(STEP, 9);
  });
});

describe('Saves from earlier versions still load', () => {
  const runOf = (o: Partial<RunSave>) => memory({ [SAVE_KEY]: JSON.stringify({ version: 1, run: { level: 0, wave: 2, heartHp: 18, energy: 90, nodes: [], ...o } }) });
  it('a run saved before targeting priorities and damage dealt: its nodes fire at the first, from nothing dealt', () => {
    const c = loadCareer(runOf({ nodes: [{ site: M.SITES.find((x) => x.index >= 0)!.id, type: 'igm', targets: [], wavesFought: 1 }] }));
    const s = resumeGame(c.run!, NO_PERKS);
    expect(s.nodes.some((n) => n.priority || n.dealt)).toBe(false);
    expect(s.nodes.length).toBeGreaterThan(0);
  });
  it('bad values in the newer fields are dropped, not trusted', () => {
    const site = M.SITES.find((x) => x.index >= 0)!.id;
    const c = loadCareer(runOf({ nodes: [{ site, type: 'igm', targets: [], wavesFought: 0, priority: 'aimed', dealt: Infinity } as RunSave['nodes'][0]], research: ['dmg-igm', 'nonsense', 7 as unknown as string], offer: ['nope'], challenges: ['swift', 'swift', 'fly'] }));
    const s = resumeGame(c.run!, NO_PERKS), n = nodeAt(s, site)!;
    expect(n.priority).toBeUndefined(); // IgM can't take "its target"
    expect(n.dealt).toBeUndefined();
    expect(s.research).toEqual(['dmg-igm']); expect(s.perks.dmg.igm).toBeCloseTo(NO_PERKS.dmg.igm * 1.12);
    expect(s.offer ?? null).toBeNull();
    expect(s.challenges).toEqual(['swift']);
  });
  it('research and challenges saved while switched on still hold with the switches off (what was chosen is kept)', () => {
    experiments.research = true; experiments.challenges = true;
    const s = newGame(0); s.research = ['range']; s.perks = { ...s.perks, range: 1.08 }; s.challenges = ['hardy'];
    const run = snapshot(s);
    experiments.research = false; experiments.challenges = false;
    const back = resumeGame(run, NO_PERKS);
    expect(back.perks.range).toBeCloseTo(1.08); expect(back.challenges).toEqual(['hardy']);
  });
  it('a save from a newer version is kept aside and a fresh career starts', () => {
    const kv = memory({ [SAVE_KEY]: JSON.stringify({ version: 2, gold: 999 }) });
    expect(loadCareer(kv)).toEqual(freshCareer());
  });
});

describe('Graphics quality', () => {
  const withStored = (o: object) => { (globalThis as { localStorage?: unknown }).localStorage = { getItem: () => JSON.stringify(o), setItem() {} }; };
  afterEach(() => { delete (globalThis as { localStorage?: unknown }).localStorage; });
  it('Automatic unless chosen, which starts with High; an unknown level is not trusted', () => {
    withStored({}); expect(loadSettings().graphics).toBe('auto'); expect(freshAuto().now).toBe('high');
    withStored({ graphics: 'low' }); expect(loadSettings().graphics).toBe('low');
    withStored({ graphics: 'extreme' }); expect(loadSettings().graphics).toBe('auto');
    withStored({ graphics: 'high' }); expect(loadSettings().graphics).toBe('high');
    withStored({ graphics: 'ultra' }); expect(loadSettings().graphics).toBe('ultra');
    withStored({ graphics: 'auto' }); expect(loadSettings().graphics).toBe('auto');
  });
  it('High draws as the game always did (sharpness 2, every strike the game keeps); lower levels draw less', () => {
    expect(QUALITY.high.dpr).toBe(2); expect(QUALITY.high.strikes).toBeGreaterThanOrEqual(60);
    for (const k of ['rings', 'floaters', 'strikes', 'fx', 'dpr'] as const) {
      expect(QUALITY.medium[k]).toBeLessThan(QUALITY.high[k]); expect(QUALITY.low[k]).toBeLessThan(QUALITY.medium[k]);
    }
  });
  it('a cap keeps the newest effects, in order, and leaves a short list alone', () => {
    const l = [1, 2, 3, 4, 5];
    expect(capped(l, 3)).toEqual([3, 4, 5]); expect(capped(l, 9)).toBe(l);
  });
});

describe('Play data: local only', () => {
  const won = (level: number, hp: number) => { const s = newGame(level); s.phase = 'victory'; s.heartHp = hp; s.time = 120; return s; };
  const lost = (level: number, wave: number) => { const s = newGame(level); s.phase = 'defeat'; s.wave = wave; s.time = 60; return s; };
  it('records organs won and lost (the wave of each loss, health left on a win), cards chosen and frames', () => {
    const t = freshTelemetry('2026-12-13T10:00:00Z');
    recordOrganEnd(t, won(0, 15)); recordOrganEnd(t, lost(0, 4)); recordOrganEnd(t, lost(0, 4));
    const s = newGame(0); s.phase = 'combat'; recordOrganEnd(t, s); // still going: nothing
    expect(t.organs.heart).toEqual({ plays: 3, wins: 1, losses: 2, lostAt: { 4: 2 }, hpLeft: 15, time: 240 });
    recordCard(t, 'range'); recordCard(t, 'range');
    expect(t.cards).toEqual({ range: 2 });
    recordFrame(t, 16); recordFrame(t, 70); recordFrame(t, 5000); recordFrame(t, -1);
    expect(t.frames).toEqual({ n: 2, slow: 1, ms: 86 });
    const text = telemetryText(t);
    expect(text).toContain('since 2026-12-13'); expect(text).toContain('wave 4: 2'); expect(text).toContain('range ×2');
  });
  it('kept and read back; anything that makes no sense is dropped', () => {
    const kv = memory(), t = freshTelemetry(); recordOrganEnd(t, won(1, 9)); t.visits = 3;
    saveTelemetry(kv, t); expect(loadTelemetry(kv)).toEqual(t);
    const bad = memory({ [TELEMETRY_KEY]: JSON.stringify({ version: 1, since: 'x', visits: -4, organs: { brain: { plays: 9 }, heart: { plays: 'a', wins: 2, lostAt: { 3: 1, 4: -2 } } }, cards: { a: Infinity }, frames: null }) });
    const back = loadTelemetry(bad);
    expect(back.visits).toBe(0); expect(back.organs.brain).toBeUndefined();
    expect(back.organs.heart).toEqual({ plays: 0, wins: 2, losses: 0, lostAt: { 3: 1 }, hpLeft: 0, time: 0 });
    expect(back.cards).toEqual({}); expect(back.frames).toEqual({ n: 0, slow: 0, ms: 0 });
    expect(loadTelemetry(memory({ [TELEMETRY_KEY]: '{not json' })).visits).toBe(0);
    expect(loadTelemetry(memory({ [TELEMETRY_KEY]: JSON.stringify({ version: 2 }) })).organs).toEqual({});
  });
  it('the code that records it has no way to send anything', async () => {
    const fs = await import('node:fs');
    const src = fs.readFileSync('src/telemetry.ts', 'utf8');
    for (const w of ['fetch(', 'XMLHttpRequest', 'sendBeacon', 'WebSocket', 'http://', 'https://']) expect(src).not.toContain(w);
  });
});

describe('The IgE\'s charging glow', () => {
  it('stays small and faint, even for an IgE long ready and waiting for a target (it used to swell into a fog)', async () => {
    const { igeCharge } = await import('../src/draw');
    for (const left of [1, 0.2, 0, -1, -17, -500]) {
      const radii: number[] = [], alphas: number[] = [];
      const ctx = { save() {}, restore() {}, beginPath() {}, fill() {}, set fillStyle(_: unknown) {}, arc(_x: number, _y: number, r: number) { radii.push(r); },
        createRadialGradient: () => ({ addColorStop: (_: number, c: string) => { const m = /,([\d.]+)\)$/.exec(c); if (m) alphas.push(Number(m[1])); } }) };
      igeCharge(ctx as unknown as CanvasRenderingContext2D, 0, 0, left, 0);
      for (const r of radii) expect(r, `left ${left}`).toBeLessThanOrEqual(27);
      for (const a of alphas) expect(a, `left ${left}`).toBeLessThanOrEqual(0.14);
      if (left >= 1) expect(radii).toEqual([]);
    }
  });
});
