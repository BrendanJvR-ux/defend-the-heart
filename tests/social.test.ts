import { describe, it, expect } from 'vitest';
import { CONFIG, LEVELS } from '../src/config';
import { NO_PERKS, freshCareer, loadCareer, saveCareer, snapshot, onOrganEnd, type KV } from '../src/career';
import { newGame, resumeGame } from '../src/sim';
import { organDone, nextChoices, chooseOrgan, runGold, readRun, choicesAt } from '../src/rogue';
import {
  outbreakFor, newOutbreak, outbreakResult, outbreakStreak, runGrid, runShareText, organShareText, customCode, readCustom, customPerks,
  applyCustom, customName, runLink, customLink, readChallenge, CUSTOM_MODS, type Custom,
} from '../src/social';

const mem = (): KV => { const m = new Map<string, string>(); return { get: (k) => m.get(k) ?? null, set: (k, v) => { m.set(k, v); } }; };

describe('the Daily Outbreak', () => {
  it('is the same for a date, and differs between dates', () => {
    expect(outbreakFor('2026-12-15')).toEqual(outbreakFor('2026-12-15'));
    const days = Array.from({ length: 20 }, (_, i) => outbreakFor(`2026-12-${String(i + 1).padStart(2, '0')}`));
    expect(new Set(days.map((d) => d.seed)).size).toBe(20);
    expect(new Set(days.map((d) => d.patient)).size).toBeGreaterThan(2);
  });
  it('is a short run, deeper as it goes, ending at the heart, offering the same organs to everyone', () => {
    const a = newOutbreak('2026-12-15'), b = newOutbreak('2026-12-15');
    expect(a.steps).toBe(CONFIG.rogue.outbreakSteps); expect(a.outbreak).toBe('2026-12-15');
    expect(nextChoices(a)).toEqual(nextChoices(b));
    for (let i = 0; i < a.steps - 1; i++) { const ch = choicesAt(a, i); expect(ch).toHaveLength(2); expect(ch).not.toContain(0); }
    expect(choicesAt(a, a.steps - 1)).toEqual([0]);
    // later steps reach deeper organs than the first
    expect(Math.max(...choicesAt(a, a.steps - 2))).toBeGreaterThan(Math.max(...choicesAt(a, 0)));
  });
  it('pays more than an ordinary run, and keeps its date through a save', () => {
    const r = newOutbreak('2026-12-15');
    chooseOrgan(r, nextChoices(r)[0]); organDone(r, false, 0, 20, 5, 1, 0, '2026-12-15');
    const plain = { ...r, outbreak: undefined };
    r.log[0].left = 10; plain.log = r.log;
    expect(runGold(r)).toBeGreaterThan(runGold(plain));
    expect(Math.abs(runGold(r) - runGold(plain) * CONFIG.rogue.outbreakGold)).toBeLessThanOrEqual(1); // (each is rounded)
    expect(readRun(JSON.parse(JSON.stringify(r)))!.outbreak).toBe('2026-12-15');
  });
  it('results, the grid and the streak', () => {
    const r = newOutbreak('2026-12-15');
    chooseOrgan(r, nextChoices(r)[0]); organDone(r, true, 18, 20, 30, 0, 0, '2026-12-15'); r.offer = null;
    chooseOrgan(r, nextChoices(r)[0]); organDone(r, true, 5, 20, 30, 0, 0, '2026-12-15'); r.offer = null;
    chooseOrgan(r, nextChoices(r)[0]); organDone(r, false, 0, 20, 30, 0, 0, '2026-12-15');
    expect(runGrid(r)).toBe('🟩🟨🟥⬛');
    const res = outbreakResult(r);
    expect(res).toMatchObject({ date: '2026-12-15', cleared: 2, of: 4, won: false, grid: '🟩🟨🟥⬛' });
    const mk = (date: string) => ({ ...res, date });
    expect(outbreakStreak([mk('2026-12-15'), mk('2026-12-14'), mk('2026-12-13'), mk('2026-12-11')], '2026-12-15')).toBe(3);
    expect(outbreakStreak([mk('2026-12-14'), mk('2026-12-13')], '2026-12-15')).toBe(2); // today not played yet: still alive
    expect(outbreakStreak([mk('2026-12-12')], '2026-12-15')).toBe(0);
    const text = runShareText(r, 'https://x.test/');
    expect(text).toContain('Daily Outbreak 2026-12-15'); expect(text).toContain('🟩🟨🟥⬛'); expect(text).toContain('2 of 4 organs'); expect(text).toContain('https://x.test/');
  });
  it('the career keeps the history, and drops malformed entries', () => {
    const c = freshCareer(), kv = mem();
    c.outbreaks = [{ date: '2026-12-15', cleared: 2, of: 4, body: 60, won: false, grid: '🟩🟨🟥⬛' }, { date: 'nope', cleared: 1, of: 4, body: 1, won: false, grid: '' } as never];
    saveCareer(kv, c);
    expect(loadCareer(kv).outbreaks).toEqual([{ date: '2026-12-15', cleared: 2, of: 4, body: 60, won: false, grid: '🟩🟨🟥⬛' }]);
  });
});

describe('custom challenges', () => {
  const c: Custom = { level: 2, mode: 'hard', mod: 'lean', patient: 'smoker', vary: 12345 };
  it('a code reads back to the same challenge; bad codes are refused', () => {
    expect(readCustom(customCode(c))).toEqual(c);
    for (const bad of ['', '99.normal.none.adult.1', '2.silly.none.adult.1', '2.hard.hard.adult.1', '2.hard.lean.alien.1', '2.hard.lean.adult.-4', 5, null]) expect(readCustom(bad)).toBeNull();
    expect(CUSTOM_MODS).toContain('none'); expect(CUSTOM_MODS).not.toContain('hard');
  });
  it('plays with its difficulty, twist, patient and vessels', () => {
    const p = customPerks(NO_PERKS, c), s = newGame(c.level, p);
    const plain = newGame(c.level, { ...NO_PERKS, mode: 'hard' });
    applyCustom(s, c);
    expect(s.perks.mode).toBe('hard'); expect(s.perks.range).toBeCloseTo(0.95, 6); // a smoker's shorter reach
    expect(s.energy).toBe(Math.round(plain.energy / 2)); // a lean start
    expect(s.vary).toBe(12345); expect(s.custom).toBe(customCode(c));
    expect(customName(c)).toContain(LEVELS[2].title);
  });
  it('is not a career organ, and survives a save', () => {
    const career = freshCareer(), s = newGame(c.level, customPerks(NO_PERKS, c)); applyCustom(s, c);
    s.phase = 'victory'; s.heartHp = 5;
    expect(onOrganEnd(career, s)).toBe(0);
    expect(career.cleared[c.level]).toBeFalsy(); expect(career.gold).toBe(0);
    const t = newGame(c.level, customPerks(NO_PERKS, { ...c, mod: 'bare' })); applyCustom(t, { ...c, mod: 'bare' });
    const back = resumeGame(snapshot(t), customPerks(NO_PERKS, c));
    expect(back.custom).toBe(t.custom); expect(back.nodes).toHaveLength(0); // bare vessels stay bare
  });
});

describe('challenge links', () => {
  it('a run link carries its seed, patient, difficulty and result', () => {
    const r = newOutbreak('2026-12-15'); r.difficulty = 'brutal';
    chooseOrgan(r, nextChoices(r)[0]); organDone(r, false, 0, 20, 1, 1, 0, '2026-12-15');
    const link = runLink('https://x.test/', r), ch = readChallenge(new URL(link).search);
    expect(ch).toEqual({ kind: 'run', seed: r.seed, patient: r.patient, difficulty: 'brutal', vs: { cleared: 0, body: r.body, won: false } });
  });
  it('a custom link, with or without a result', () => {
    const c: Custom = { level: 4, mode: 'normal', mod: 'none', patient: 'adult', vary: 7 };
    expect(readChallenge(new URL(customLink('https://x.test/', c, { hp: 9, of: 20 })).search)).toEqual({ kind: 'custom', custom: c, vs: { hp: 9, of: 20 } });
    expect(readChallenge(new URL(customLink('https://x.test/', c)).search)).toEqual({ kind: 'custom', custom: c });
  });
  it('anything else is no challenge', () => {
    for (const q of ['', '?run=abc.adult.normal', '?run=5.alien.normal', '?run=5.adult.godlike', '?custom=1.2.3', '?other=1']) expect(readChallenge(q)).toBeNull();
  });
  it('an organ result reads well', () => {
    const t = organShareText({ title: 'The heart', won: true, hp: 18, of: 20, killed: 300, stars: 2 }, 'https://x.test/');
    expect(t).toContain('★★☆'); expect(t).toContain('18/20'); expect(t).toContain('https://x.test/');
  });
});
