import { describe, it, expect } from 'vitest';
import { LEVELS } from '../src/config';
import * as M from '../src/level';
import { newGame, unguarded, placeNode, nodeAt, resumeGame, waveSpawns, waveHidden, HIDDEN_SHARE } from '../src/sim';
import { NO_PERKS } from '../src/career';
import { freshCareer, onOrganEnd, snapshot, lastBests, lastDaily, dayBefore, perksOf, exportCareer, importCareer } from '../src/career';
import { dailyFor, dailyPerks, applyDaily, today, dailyGold, DAILY_MODS } from '../src/daily';

describe('The danger warning before a wave', () => {
  it('names a vessel the next wave comes up with no node in reach, and drops it once one is built', () => {
    const s = newGame(0);
    expect(unguarded(s)).toEqual([]); // every vessel starts with its free IgM
    const sp = waveSpawns(s.wave, s.level), e = M.entryOf(sp[0].vessel);
    s.nodes = s.nodes.filter((n) => M.entryOf(n.vessel) !== e);
    expect(unguarded(s)).toEqual([e]);
    s.energy = 999; const site = M.SITES.find((x) => M.entryOf(x.vessel) === e && !nodeAt(s, x.id))!;
    placeNode(s, site.id, 'igm');
    expect(unguarded(s)).toEqual([]);
  });
});

describe('Hidden waves', () => {
  it('some waves keep what is coming hidden, more the harder the difficulty; never the heart or a first wave; fixed for a game', () => {
    const share = (mode: keyof typeof HIDDEN_SHARE) => {
      let hidden = 0, all = 0;
      for (let level = 1; level < LEVELS.length; level++) { const s = newGame(level, { ...NO_PERKS, mode }); for (let vary = 1; vary <= 40; vary++) {
        s.vary = vary;
        for (let n = 1; n <= LEVELS[level].waves.length; n++) {
          const h = waveHidden(s, n); expect(waveHidden(s, n)).toBe(h);
          if (n === 1) expect(h).toBe(false); else { all++; if (h) hidden++; }
        }
      } }
      return hidden / all;
    };
    const got = (['easy', 'normal', 'hard', 'brutal'] as const).map(share);
    for (let i = 1; i < got.length; i++) expect(got[i]).toBeGreaterThan(got[i - 1]);
    expect(got[0]).toBeGreaterThan(0.1); expect(got[3]).toBeGreaterThan(0.6);
    const heart = newGame(0, { ...NO_PERKS, mode: 'brutal' });
    expect(LEVELS[0].waves.map((_, i) => waveHidden(heart, i + 1)).some(Boolean)).toBe(false);
    // spread out: on Normal, never two hidden waves in a row
    const s2 = newGame(2); for (let vary = 1; vary <= 40; vary++) { const s = s2; s.vary = vary; for (let n = 2; n < LEVELS[2].waves.length; n++) expect(waveHidden(s, n) && waveHidden(s, n + 1)).toBe(false); }
  });
});

describe('A new best', () => {
  it('a replay that beats the most health left or the fewest leaks is marked; a first clear is not', () => {
    const c = freshCareer(), win = (hp: number, leaks: number) => { const s = newGame(0); s.heartHp = hp; s.stats.leaks = leaks; s.phase = 'victory'; onOrganEnd(c, s); return [...lastBests]; };
    expect(win(10, 5)).toEqual([]);
    expect(win(8, 6)).toEqual([]);
    expect(win(14, 2)).toEqual([{ kind: 'health', was: 10, now: 14 }, { kind: 'leaks', was: 5, now: 2 }]);
  });
});

describe('The daily challenge', () => {
  it('is the same for a date everywhere, and changes from day to day', () => {
    expect(dailyFor('2026-12-09')).toEqual(dailyFor('2026-12-09'));
    const days = Array.from({ length: 30 }, (_, i) => dailyFor(`2027-01-${String(i + 1).padStart(2, '0')}`));
    expect(new Set(days.map((d) => d.level)).size).toBeGreaterThan(4);
    expect(new Set(days.map((d) => d.mod)).size).toBeGreaterThan(3);
    expect(days.every((d) => d.level >= 0 && d.level < LEVELS.length && DAILY_MODS[d.mod])).toBe(true);
    expect(today(new Date(2026, 11, 9))).toBe('2026-12-09'); expect(dayBefore('2027-03-01')).toBe('2027-02-28');
  });

  it('its twist is applied, and kept through a save', () => {
    const c = freshCareer();
    for (const mod of Object.keys(DAILY_MODS) as (keyof typeof DAILY_MODS)[]) {
      const d = { ...dailyFor('2026-12-09'), mod, level: 1 }, plain = newGame(1);
      const s = newGame(1, dailyPerks(perksOf(c), d)); applyDaily(s, d);
      expect(s.daily).toBe('2026-12-09'); expect(s.vary).toBe(d.vary);
      if (mod === 'lean') expect(s.energy).toBe(Math.round(plain.energy / 2));
      if (mod === 'fragile') expect(s.heartHp).toBe(Math.ceil(LEVELS[1].hp * 0.6));
      if (mod === 'bare') { expect(s.nodes).toEqual([]); expect(unguarded(s).length).toBeGreaterThan(0); }
      if (mod === 'cellRush') { expect(s.stock.white).toBe(5); expect(s.perks.cheapCells).toBe(5); }
      if (mod === 'veterans') expect(s.nodes.every((n) => n.level === 3)).toBe(true);
      if (mod === 'hard') expect(s.perks.mode).toBe('hard');
      const r = resumeGame(snapshot(s), dailyPerks(perksOf(c), d));
      expect(r.daily).toBe('2026-12-09'); expect(r.nodes.length).toBe(s.nodes.length); expect(r.energy).toBe(s.energy);
    }
  });

  it('a win pays once a day, more for a streak; a loss costs nothing; records, stars and clears are untouched', () => {
    const c = freshCareer(); c.gold = 500;
    const play = (date: string, won: boolean) => { const d = dailyFor(date), s = newGame(d.level, dailyPerks(perksOf(c), d)); applyDaily(s, d); s.goldEarned = 40; s.phase = won ? 'victory' : 'defeat'; return { paid: onOrganEnd(c, s), d }; };
    const lost = play('2026-12-08', false);
    expect(lost.paid).toBe(0); expect(c.gold).toBe(500);
    const a = play('2026-12-08', true);
    expect(a.paid).toBe(dailyGold(a.d.level, 1)); expect(lastDaily).toEqual({ paid: a.paid, streak: 1, again: false });
    expect(play('2026-12-08', true).paid).toBe(0); expect(lastDaily!.again).toBe(true);
    const b = play('2026-12-09', true);
    expect(b.paid).toBe(dailyGold(b.d.level, 2)); expect(c.daily).toEqual({ won: '2026-12-09', streak: 2 });
    const later = play('2026-12-12', true); expect(c.daily!.streak).toBe(1); expect(later.paid).toBe(dailyGold(later.d.level, 1));
    expect(c.cleared.some(Boolean)).toBe(false); expect(c.best.every((x) => x === 0)).toBe(true);
    expect(c.totals!.wins).toBe(4); expect(c.totals!.losses).toBe(1);
    expect(importCareer(exportCareer(c))!.daily).toEqual(c.daily);
    expect(dailyGold(3, 9)).toBe(Math.round((120 + 90) * 1.5));
  });
});
