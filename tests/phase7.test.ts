// Phase 7 (polish and validation): the play data's player-experience events, and saves from every earlier version.
import { describe, it, expect } from 'vitest';
import type { KV } from '../src/career';
import { freshTelemetry, countEvent, recordFirst, recordDay, recordSeconds, retention, eventLines, telemetryText, saveTelemetry, loadTelemetry, TELEMETRY_KEY, EVENT_GROUPS } from '../src/telemetry';
import { readFileSync } from 'node:fs';
import { loadCareer, saveCareer, perksOf, freshCareer, SAVE_KEY, BACKUP_KEY } from '../src/career';
import { loadProgress, PROGRESS_KEY } from '../src/progress';
import { resumeGame, startWave, step, STEP, newGame } from '../src/sim';
import * as M from '../src/level';
import { readReplay, startPlayback, playTo, playbackOver, beginRecording, finishRecording, act, sameRules, RULES } from '../src/replay';

const memory = (o: Record<string, string> = {}): KV => { const m = new Map(Object.entries(o)); return { get: (k) => m.get(k) ?? null, set: (k, v) => void m.set(k, v) }; };

describe('play data: the player-experience events (kept on the device only)', () => {
  it('counts events by group and key, times the first kill and combination, and keeps them through a save', () => {
    const t = freshTelemetry('2026-12-01T00:00:00Z');
    countEvent(t, 'tutorial', 'started'); countEvent(t, 'tutorial', 'done');
    countEvent(t, 'waves', 'cleared', 3); countEvent(t, 'waves', 'lost');
    countEvent(t, 'restarts', 'organ'); countEvent(t, 'shares', 'picture'); countEvent(t, 'bossTries', 'Endocarditis'); countEvent(t, 'bossWins', 'Endocarditis');
    recordFirst(t, 'kill', 6); recordFirst(t, 'kill', 10); recordFirst(t, 'combo', 40); recordFirst(t, 'combo', NaN);
    recordSeconds(t, 0.5); recordSeconds(t, 30); // a gap over a few seconds (a tab asleep) is not time played
    expect(t.events.waves).toEqual({ cleared: 3, lost: 1 });
    expect(t.firsts.kill).toEqual({ n: 2, sum: 16 });
    expect(t.firsts.combo).toEqual({ n: 1, sum: 40 });
    expect(t.seconds).toBe(0.5);
    const kv = memory(); saveTelemetry(kv, t); expect(loadTelemetry(kv)).toEqual(t);
    const lines = Object.fromEntries(eventLines(t));
    expect(lines['Tutorial']).toBe('started 1, finished 1, skipped 0');
    expect(lines['Time to the first kill']).toBe('8 s');
    expect(lines['Boss attempts']).toBe('Endocarditis ×1');
    expect(telemetryText(t)).toContain('Waves: cleared 3, lost 1');
  });

  it('keeps each day played once, the last 120, and counts the returns within a week', () => {
    const t = freshTelemetry();
    for (const d of ['2026-12-01', '2026-12-01', '2026-12-03', '2026-12-20', '2026-12-24']) recordDay(t, d);
    expect(t.days).toEqual(['2026-12-01', '2026-12-03', '2026-12-20', '2026-12-24']);
    expect(retention(t)).toEqual({ days: 4, returns: 2 });
    for (let i = 0; i < 200; i++) recordDay(t, new Date(Date.UTC(2027, 0, 1) + i * 864e5).toISOString().slice(0, 10));
    expect(t.days).toHaveLength(120);
    expect(t.days.at(-1)).toBe('2027-07-19');
  });

  it('play data from before the events loads, with them empty; nonsense in them is dropped', () => {
    const old = JSON.stringify({ version: 1, since: '2026-11-02', visits: 4, organs: { heart: { plays: 2, wins: 1, losses: 1, lostAt: { 3: 1 }, hpLeft: 15, time: 300 } }, cards: {}, frames: { n: 10, slow: 1, ms: 200 } });
    const t = loadTelemetry(memory({ [TELEMETRY_KEY]: old }));
    expect(t.visits).toBe(4);
    expect(t.organs.heart.wins).toBe(1);
    for (const g of EVENT_GROUPS) expect(t.events[g]).toEqual({});
    expect(t.firsts).toEqual({ kill: { n: 0, sum: 0 }, combo: { n: 0, sum: 0 } });
    expect(t.days).toEqual([]);
    const bad = loadTelemetry(memory({ [TELEMETRY_KEY]: JSON.stringify({ version: 1, events: { waves: { cleared: -2, lost: 'x', ok: 2 }, nope: { a: 1 } }, firsts: { kill: { n: 'a', sum: 5 } }, seconds: -9, days: ['2026-12-01', 'yesterday', 7] }) }));
    expect(bad.events.waves).toEqual({ ok: 2 });
    expect((bad.events as Record<string, unknown>).nope).toBeUndefined();
    expect(bad.firsts.kill).toEqual({ n: 0, sum: 5 });
    expect(bad.seconds).toBe(0);
    expect(bad.days).toEqual(['2026-12-01']);
  });
});

// Saves made by older versions of the game itself (tests/fixtures/saves: made with makeSave.ts and a replay script run
// in a checkout of each version): the one on the live site (67a568f), the end of Phase 4 (27de015) and of Phase 5 (008c2e5).

const fixture = (name: string) => JSON.parse(readFileSync(`tests/fixtures/saves/${name}.json`, 'utf8'));
describe('saves from earlier versions load, keep everything and play on', () => {
  for (const v of ['67a568f', '27de015', '008c2e5']) it(`a save made by ${v}`, () => {
    const f = fixture(v), raw = JSON.parse(f[SAVE_KEY]), kv = memory({ [SAVE_KEY]: f[SAVE_KEY], [PROGRESS_KEY]: f[PROGRESS_KEY] });
    const c = loadCareer(kv);
    expect(c.cleared).toEqual(raw.cleared);
    expect(c.cleared.filter(Boolean)).toHaveLength(2);
    // (a One Body run under way is closed and paid for the organs it had cleared: checked below)
    if (raw.rogue) expect(c.gold).toBeGreaterThanOrEqual(raw.gold); else expect(c.gold).toBe(raw.gold);
    expect(c.bought).toEqual(raw.bought);
    expect(c.best).toEqual(raw.best);
    expect(kv.get(BACKUP_KEY)).toBeNull(); // read, not put aside as unreadable
    // the game in progress resumes where it was and plays on
    expect(c.run).toBeTruthy();
    const s = resumeGame(c.run!, perksOf(c));
    // (a game is saved at the start of each build phase, so it reopens there)
    expect([s.level, s.wave, s.phase, s.nodes.length, s.heartHp, s.energy]).toEqual([raw.run.level, raw.run.wave, 'prep', raw.run.nodes.length, raw.run.heartHp, raw.run.energy]);
    expect(startWave(s)).toBe(true);
    for (let i = 0; i < 60 * 30 && s.phase === 'combat'; i++) step(s, STEP);
    expect(['combat', 'prep', 'victory', 'defeat']).toContain(s.phase);
    // a One Body, One Life run between organs, where the version had them: the mode is retired, so the run is closed
    // (paid for the organs it had cleared, and the player told once), and nothing of it is written back
    if (raw.rogue) { expect(c.migrated).toMatch(/One Body, One Life has been retired/); expect((c as unknown as Record<string, unknown>).rogue).toBeUndefined(); expect(c.gold).toBeGreaterThanOrEqual(raw.gold); }
    // the permanent progress, and a save written now reads back the same
    expect(loadProgress(kv, c)).toBeTruthy();
    const kv2 = memory(); saveCareer(kv2, c); expect(loadCareer(kv2)).toEqual(c);
  });

  it('replays recorded by Phase 5 still load and play to an end, marked as recorded under earlier rules', { timeout: 60000 }, () => {
    // (the rules have changed since: viruses are tougher, so these need not end as they did, and the viewer says so)
    for (const r of fixture('replays-008c2e5') as unknown[]) {
      const rp = readReplay(r);
      expect(rp).toBeTruthy(); expect(sameRules(rp!)).toBe(false);
      const p = startPlayback(rp!);
      playTo(p, Infinity);
      // (it plays to its recorded end; the heart has had ten waves since, and nodes reach more, so it may stop between two or in one)
      expect(playbackOver(p)).toBe(true);
      expect(['victory', 'defeat', 'prep', 'combat']).toContain(p.s.phase);
    }
  });
  it('a replay recorded under today\'s rules is stamped with them and plays back to the same end, also from a file', { timeout: 60000 }, () => {
    const s = newGame(0, perksOf(freshCareer()), 7);
    beginRecording(s, 'The heart', '2026-12-17');
    for (const x of M.SITES.slice(0, 4)) act(s, 'place', x.id, 'igm');
    act(s, 'start');
    for (let i = 0; i < 60 * 240 && s.phase === 'combat'; i++) step(s, STEP);
    const rec = finishRecording(s)!;
    expect(rec.rules).toBe(RULES); expect(sameRules(rec)).toBe(true);
    const rp = readReplay(JSON.parse(JSON.stringify(rec)))!;
    expect(sameRules(rp)).toBe(true);
    const p = startPlayback(rp); playTo(p, Infinity);
    expect([p.s.phase, p.s.heartHp, p.s.killed, p.s.ticks]).toEqual([rec.end!.phase, rec.end!.heartHp, rec.end!.killed, rec.end!.ticks]);
  });
});
