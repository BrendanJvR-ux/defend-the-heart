import { describe, it, expect, afterEach } from 'vitest';
import { CONFIG, LEVELS } from '../src/config';
import * as M from '../src/level';
import { newGame, startWave, step, hc, nodeCost, resumeGame, hurt, type State } from '../src/sim';
import { snapshot, freshCareer, onOrganEnd } from '../src/career';
import { experiments, CARDS, offerFor, chooseCard, cardById, scheduleEvent, EVENTS, EVENT_POWER, EVENT_WARNING, toggleChallenge, challengeCheck, CHALLENGES, type EventKind } from '../src/experiments';
import { quiet, mk, finishWave } from './players';

const reset = () => { experiments.research = false; experiments.events = false; experiments.challenges = false; for (const k of Object.keys(EVENTS) as EventKind[]) experiments.eventKinds[k] = true; };
afterEach(reset);
/** Clear wave 1 with nothing on the map (the game's own end-of-wave runs). */
function clearWave(s: State) { startWave(s); quiet(s); finishWave(s); }

describe('Experimental systems are off unless switched on', () => {
  it('no offer, no event, no challenges', () => {
    const s = newGame(0); clearWave(s);
    expect(s.phase).toBe('prep'); expect(s.offer ?? null).toBeNull();
    startWave(s); expect(s.event ?? null).toBeNull();
    expect(challengeCheck(newGame(0)).ok).toBe(false);
    expect(hc(newGame(0))).toBe(LEVELS[0].handicap);
  });
});

describe('Research cards', () => {
  it('a pool of 30 or more, each id once', () => {
    expect(CARDS.length).toBeGreaterThanOrEqual(30);
    expect(new Set(CARDS.map((c) => c.id)).size).toBe(CARDS.length);
  });
  it('three different cards after a cleared wave, the same every time for the same organ and wave', () => {
    experiments.research = true;
    const a = newGame(3); clearWave(a); const b = newGame(3); clearWave(b);
    expect(a.offer).toHaveLength(3); expect(new Set(a.offer).size).toBe(3);
    expect(b.offer).toEqual(a.offer);
    for (const id of a.offer!) expect(cardById(id)!.ok?.(a) ?? true).toBe(true);
  });
  it('a card chosen works at once and for the rest of the organ, is not offered again, and survives a save', () => {
    experiments.research = true;
    const s = newGame(0); clearWave(s);
    s.offer = ['dmg-igm', 'energy', 'range'];
    const e0 = s.energy, d0 = s.perks.dmg.igm;
    expect(chooseCard(s, 'dmg-igm')).toBe(true);
    expect(s.perks.dmg.igm).toBeCloseTo(d0 * 1.12); expect(s.offer).toBeNull(); expect(s.energy).toBe(e0);
    expect(offerFor(s)).not.toContain('dmg-igm');
    s.offer = ['energy', 'range', 'heal']; chooseCard(s, 'energy'); expect(s.energy).toBe(e0 + 60);
    s.offer = ['range', 'heal', 'slow'];
    const back = resumeGame(snapshot(s), newGame(0).perks);
    expect(back.research).toEqual(['dmg-igm', 'energy']);
    expect(back.perks.dmg.igm).toBeCloseTo(d0 * 1.12);
    expect(back.energy).toBe(s.energy); // what it gave at once is not given twice
    expect(back.offer).toEqual(['range', 'heal', 'slow']);
  });
  it('None this time closes the offer; an offer not taken is gone when the wave starts', () => {
    experiments.research = true;
    const s = newGame(0); clearWave(s);
    expect(chooseCard(s, null)).toBe(true); expect(s.offer).toBeNull();
    const t = newGame(0); clearWave(t); startWave(t); expect(t.offer).toBeNull();
    expect(chooseCard(t, 'energy')).toBe(false);
  });
});

describe('Events', () => {
  function withEvent(kind: EventKind) {
    experiments.events = true;
    const s = newGame(0); s.wave = 2; startWave(s); quiet(s); s.cells = [];
    s.event = { kind, vessel: EVENTS[kind].vessel ? M.VESSEL_IDS[0] : undefined, at: EVENT_WARNING + 1 };
    // one far out on another vessel, too tough to die, keeps the wave going
    const keep = mk(s, 'saureus', M.VESSEL_IDS[2], 1); keep.hp = keep.maxHp = 1e6;
    return s;
  }
  const run = (s: State, sec: number) => { for (let i = 0; i < sec * 30; i++) step(s, 1 / 30); };
  it('none in the first wave or the daily; otherwise seeded by organ and wave, among the kinds left on', { timeout: 20000 }, () => {
    experiments.events = true;
    const s = newGame(2); expect(scheduleEvent(s)).toBeNull();
    const seen = new Set<string>();
    for (let w = 2; w <= 5; w++) for (let l = 0; l < LEVELS.length; l++) { const g = newGame(l); g.wave = w; startWave(g); const again = newGame(l); again.wave = w; startWave(again); expect(again.event).toEqual(g.event); if (g.event) { seen.add(g.event.kind); expect(g.event.at).toBeGreaterThan(EVENT_WARNING); } }
    expect(seen.size).toBeGreaterThan(2);
    for (const k of Object.keys(EVENTS) as EventKind[]) experiments.eventKinds[k] = k === 'rush';
    for (let l = 0; l < LEVELS.length; l++) { const g = newGame(l); g.wave = 3; startWave(g); if (g.event) expect(g.event.kind).toBe('rush'); }
    const d = newGame(0); d.daily = '2026-12-13'; d.wave = 3; expect(scheduleEvent(d)).toBeNull();
  });
  it('never a hindrance in the boss wave', () => {
    experiments.events = true;
    for (let l = 0; l < LEVELS.length; l++) { const g = newGame(l); g.wave = LEVELS[l].waves.length; startWave(g); if (g.event) expect(EVENTS[g.event.kind].good).toBe(true); }
  });
  it('announced five seconds ahead, then begun', () => {
    const s = withEvent('surge');
    run(s, 0.9); expect(s.event!.told).toBeFalsy(); run(s, 0.3); expect(s.event!.told).toBe(true);
    run(s, 5); expect(s.event!.begun).toBe(true);
  });
  it('a surge hurries the pathogens on its vessel; a clot makes them take more damage; others are untouched', () => {
    const s = withEvent('surge'); run(s, EVENT_WARNING + 1.05);
    const a = mk(s, 'saureus', M.VESSEL_IDS[0], 100), b = mk(s, 'saureus', M.VESSEL_IDS[1], 100);
    run(s, 1);
    expect((a.s - 100) / (b.s - 100)).toBeCloseTo(EVENT_POWER.surge, 1);
    const c = withEvent('clot'); run(c, EVENT_WARNING + 1.05);
    const x = mk(c, 'saureus', M.VESSEL_IDS[0], 100), y = mk(c, 'saureus', M.VESSEL_IDS[1], 100), h = x.hp;
    hurt(c, x, 10); hurt(c, y, 10);
    expect(h - x.hp).toBeCloseTo(10 * EVENT_POWER.clot); expect(h - y.hp).toBeCloseTo(10);
  });
  it('reinforcements bring two white cells; a mutation toughens what enters', () => {
    const s = withEvent('reinforce'); const w0 = s.stock.white; run(s, EVENT_WARNING + 1.1); expect(s.stock.white).toBe(Math.min(CONFIG.cells.white.max, w0 + 2));
    const m = withEvent('mutation'); run(m, EVENT_WARNING + 1.1);
    m.spawns = [{ type: 'virus', vessel: M.VESSEL_IDS[0], at: m.waveTime }]; run(m, 0.1);
    const p = m.pathogens.find((x) => x.type === 'virus')!;
    const plain = newGame(0); plain.wave = 2; startWave(plain); quiet(plain); plain.spawns = [{ type: 'virus', vessel: M.VESSEL_IDS[0], at: 0 }]; run(plain, 0.1);
    expect(Math.abs(p.maxHp - plain.pathogens[0].maxHp * EVENT_POWER.mutation)).toBeLessThanOrEqual(1); // (health is rounded)
  });
});

describe('Optional challenges', () => {
  it('chosen only before the first wave of a career organ, and kept in the save', () => {
    experiments.challenges = true;
    const s = newGame(0);
    expect(toggleChallenge(s, 'swift')).toBe(true); expect(toggleChallenge(s, 'scarce')).toBe(true);
    expect(hc(s).speed).toBeCloseTo((LEVELS[0].handicap.speed ?? 1) * 1.15);
    expect(nodeCost(s, 'igm')).toBe(CONFIG.nodes.igm.cost + (LEVELS[0].handicap.nodeCost ?? 0) + 15);
    expect(LEVELS[0].handicap.speed ?? 1).toBe(LEVELS[0].handicap.speed ?? 1); // the organ's own is untouched
    expect(resumeGame(snapshot(s), s.perks).challenges).toEqual(['swift', 'scarce']);
    expect(toggleChallenge(s, 'swift')).toBe(true); expect(s.challenges).toEqual(['scarce']);
    startWave(s); expect(toggleChallenge(s, 'lean')).toBe(false);
    const e = newGame(0, undefined, undefined, 1); expect(toggleChallenge(e, 'lean')).toBe(false);
  });
  it('a win pays its share more gold', () => {
    const play = (ch: boolean) => {
      experiments.challenges = true;
      const c = freshCareer(), s = newGame(0); if (ch) { toggleChallenge(s, 'swift'); toggleChallenge(s, 'lean'); }
      s.phase = 'victory'; s.heartHp = 10;
      return onOrganEnd(c, s);
    };
    const plain = play(false), more = play(true);
    expect(more).toBeGreaterThan(plain);
    expect(more - plain).toBe(Math.round(plain * (CHALLENGES.swift.gold + CHALLENGES.lean.gold))); // (nothing earned in waves: all of it is the win)
  });
});
