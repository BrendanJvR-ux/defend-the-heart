import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { CONFIG, LEVELS } from '../src/config';
import * as M from '../src/level';
import { newGame, unguarded, placeNode, nodeAt, resumeGame, startWave, waveSpawns, waveHidden, HIDDEN_SHARE } from '../src/sim';
import { NO_PERKS } from '../src/career';
import { freshCareer, onOrganEnd, snapshot, lastBests, lastDaily, dayBefore, exportCareer, importCareer, loadCareer, saveCareer, standardPerks, dailyStreakNow, SAVE_KEY, BEFORE_KEY, type KV } from '../src/career';
import { dailyBestText, dailyFor, legacyDailyFor, dailyOfSave, validDaily, SAFE_DAILY, DAILY_BARRED, featuredOf, dailyRating, dailyScore, untilNext, untilNextText, dailyPerks, applyDaily, today, dailyGold, DAILY_MODS, type Daily, type DailyMod } from '../src/daily';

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
  it('an organ cleared before its record was kept has none to beat: never “was 0”', () => {
    const c = freshCareer(); c.cleared[0] = true; c.best[0] = 0;
    const s = newGame(0); s.heartHp = 12; s.phase = 'victory'; onOrganEnd(c, s);
    expect(lastBests).toEqual([]); expect(c.best[0]).toBe(12);
  });
});

const MODS = Object.keys(DAILY_MODS) as DailyMod[];
const memory = (init: Record<string, string> = {}): KV & { data: Record<string, string> } => { const data = { ...init }; return { data, get: (k) => data[k] ?? null, set: (k, v) => { data[k] = v; } }; };

describe('The Daily Outbreak: the day\'s scenario', () => {
  it('is the same for a date everywhere, and changes from day to day', () => {
    expect(dailyFor('2026-12-09')).toEqual(dailyFor('2026-12-09'));
    const days = Array.from({ length: 60 }, (_, i) => dailyFor(`2027-0${1 + Math.floor(i / 30)}-${String((i % 30) + 1).padStart(2, '0')}`));
    expect(new Set(days.map((d) => d.level)).size).toBeGreaterThan(6);
    expect(new Set(days.map((d) => d.mod)).size).toBe(MODS.length); // every outbreak comes round
    expect(days.every(validDaily)).toBe(true);
    expect(dayBefore('2027-03-01')).toBe('2027-02-28');
  });
  it('days are UTC: the outbreak changes at the same moment for every player', () => {
    expect(today(new Date('2026-12-09T23:59:59Z'))).toBe('2026-12-09');
    expect(today(new Date('2026-12-10T00:00:00Z'))).toBe('2026-12-10');
    // the same instant is the same day whatever the player's own clock says
    expect(today(new Date('2026-12-10T01:30:00+02:00'))).toBe('2026-12-09');
    expect(untilNext(new Date('2026-12-09T23:00:00Z'))).toBe(3600_000);
    expect(untilNextText(new Date('2026-12-09T18:48:00Z'))).toBe('5 h 12 min');
    expect(untilNextText(new Date('2026-12-09T23:48:30Z'))).toBe('12 min');
  });
  it('every outbreak has a name, a line and a rule; none is called after the old modes', () => {
    for (const m of MODS) { const M2 = DAILY_MODS[m]; expect(M2.name).toMatch(/^The /); expect(M2.text.length).toBeGreaterThan(20); expect(M2.rule.length).toBeGreaterThan(20); expect(M2.rating).toBeGreaterThanOrEqual(1); }
    expect(new Set(MODS.map((m) => DAILY_MODS[m].name)).size).toBe(MODS.length);
  });
  it('a scenario that cannot be played fairly is never drawn: it gives way to another, and at last to the safe one', () => {
    expect(validDaily({ date: 'x', level: 99, vary: 1, mod: 'lean' })).toBe(false);
    expect(validDaily({ date: 'x', level: 0, vary: 1, mod: 'nonsense' as DailyMod })).toBe(false);
    expect(validDaily({ date: 'x', level: 0, vary: 0, mod: 'lean' })).toBe(false);
    expect(validDaily(SAFE_DAILY('2027-01-01'))).toBe(true);
    // the Golden Invasion needs bacteria to turn golden
    const noBacteria = LEVELS.findIndex((L) => L.waves.flatMap((w) => w.groups).filter((g) => CONFIG.pathogens[g.type].taxon && !CONFIG.pathogens[g.type].boss).length < 3);
    if (noBacteria >= 0) expect(validDaily({ date: 'x', level: noBacteria, vary: 1, mod: 'golden' })).toBe(false);
    // a barred pairing is never the day's draw, over three years of days
    const barred = Object.entries(DAILY_BARRED) as [DailyMod, number[]][];
    for (let i = 0; i < 1100; i++) { const d = dailyFor(new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10)); expect(validDaily(d)).toBe(true); for (const [m, ls] of barred) expect(d.mod === m && ls.includes(d.level)).toBe(false); }
  });
  it('the page has what it shows: a featured pathogen of the organ, and a rating from 1 to 5', () => {
    for (let l = 0; l < LEVELS.length; l++) for (const mod of MODS) {
      const d: Daily = { date: '2027-01-01', level: l, vary: 5, mod }, f = featuredOf(d);
      expect(CONFIG.pathogens[f], `${l} ${mod}`).toBeTruthy();
      if (mod === 'golden') expect(f).toBe('saureus'); else expect(LEVELS[l].waves.some((w) => w.groups.some((g) => g.type === f))).toBe(true);
      expect(dailyRating(d)).toBeGreaterThanOrEqual(1); expect(dailyRating(d)).toBeLessThanOrEqual(5);
    }
  });
});

describe('The Daily Outbreak: the game', () => {
  it('its twist is applied, and kept through a save', () => {
    for (const mod of MODS) {
      const d = { ...dailyFor('2026-12-09'), mod, level: 1 }, plain = newGame(1, dailyPerks(standardPerks(), { ...d, mod: 'hard' }));
      const s = newGame(1, dailyPerks(standardPerks(), d)); applyDaily(s, d);
      expect(s.daily).toBe('2026-12-09'); expect(s.dailyV).toBe(2); expect(s.vary).toBe(d.vary);
      if (mod === 'lean') expect(s.energy).toBe(Math.round(newGame(1, dailyPerks(standardPerks(), d)).energy / 2));
      if (mod === 'fragile') expect(s.heartHp).toBe(Math.ceil(LEVELS[1].hp * 0.6));
      if (mod === 'bare') { expect(s.nodes).toEqual([]); expect(unguarded(s).length).toBeGreaterThan(0); const plainGame = newGame(1, dailyPerks(standardPerks(), d)); expect(plainGame.nodes.length).toBeGreaterThan(0); expect(s.energy).toBe(plainGame.energy + plainGame.nodes.length * CONFIG.nodes.igm.cost); }
      if (mod === 'cellRush') { expect(s.stock.white).toBe(5); expect(s.perks.cheapCells).toBe(5); }
      if (mod === 'veterans') expect(s.nodes.every((n) => n.level === 3)).toBe(true);
      if (mod === 'hard') expect(s.perks.mode).toBe('hard'); else expect(s.perks.mode).toBe('normal');
      if (mod === 'storm') { expect(s.perks.actDamage).toBeCloseTo((standardPerks().actDamage ?? 0) + 0.15, 6); expect(s.perks.stormEvery).toBeCloseTo((standardPerks().stormEvery ?? 1) * 0.6, 6); }
      if (mod === 'golden') expect(s.strain).toBe('saureus'); else expect(s.strain).toBeUndefined();
      const r = resumeGame(snapshot(s), dailyPerks(standardPerks(), d));
      expect(r.daily).toBe('2026-12-09'); expect(r.dailyV).toBe(2); expect(r.strain).toBe(s.strain); expect(r.nodes.length).toBe(s.nodes.length); expect(r.energy).toBe(s.energy);
      void plain;
    }
  });
  it('the Golden Invasion: every bacterium of the organ\'s waves comes as Staph; viruses and bosses are left as they are', () => {
    const level = 1, d: Daily = { date: '2027-01-02', level, vary: 7, mod: 'golden' };
    expect(validDaily(d)).toBe(true);
    const s = newGame(level, dailyPerks(standardPerks(), d)); applyDaily(s, d);
    const last = LEVELS[level].waves.length;
    for (const w of [1, 3, last]) {
      s.wave = w; s.phase = 'prep'; s.spawns = []; s.pathogens = [];
      const own = waveSpawns(w, level, 0, s.perks.mode, s.vary);
      expect(startWave(s)).toBe(true);
      const turned = s.spawns.filter((x, i) => x.type !== own[i]?.type);
      for (const x of s.spawns) { const P = CONFIG.pathogens[x.type]; if (P.taxon && !P.boss) expect(x.type).toBe('saureus'); }
      // the same number come, up the same vessels, at the same moments
      expect(s.spawns.length).toBe(own.length);
      expect(s.spawns.map((x) => [x.vessel, x.at])).toEqual(own.map((x) => [x.vessel, x.at]));
      expect(s.spawns.filter((x) => CONFIG.pathogens[x.type].boss).length).toBe(own.filter((x) => CONFIG.pathogens[x.type].boss).length);
      expect(s.spawns.filter((x) => !CONFIG.pathogens[x.type].taxon).map((x) => x.type)).toEqual(own.filter((x) => !CONFIG.pathogens[x.type].taxon).map((x) => x.type));
      void turned;
    }
    // an ordinary game has no strain
    const plain = newGame(level); startWave(plain); expect(plain.spawns.map((x) => x.type)).toEqual(waveSpawns(1, level, 0, plain.perks.mode, plain.vary).map((x) => x.type));
  });
  it('a game saved as the old daily challenge resumes as the scenario it was begun as', () => {
    const date = '2026-12-20', old = legacyDailyFor(date);
    expect(['hard', 'lean', 'fragile', 'bare', 'cellRush', 'veterans']).toContain(old.mod);
    expect(dailyOfSave(date, false)).toEqual(old); expect(dailyOfSave(date, true)).toEqual(dailyFor(date));
    const s = newGame(old.level, dailyPerks(standardPerks(), old)); applyDaily(s, old); delete s.dailyV;
    const save = snapshot(s); expect(save.dailyV).toBeUndefined();
    const r = resumeGame(save, dailyPerks(standardPerks(), dailyOfSave(save.daily!, save.dailyV === 2)));
    expect(r.level).toBe(old.level); expect(r.vary).toBe(old.vary); expect(r.dailyV).toBeUndefined();
  });
  it('the score: any win beats any loss, a cleaner win beats a narrow one, a loss counts the waves cleared', () => {
    const s = newGame(0); s.phase = 'victory'; s.heartHp = LEVELS[0].hp; expect(dailyScore(s)).toBe(2000);
    s.heartHp = 1; const narrow = dailyScore(s); expect(narrow).toBeGreaterThan(1000); expect(narrow).toBeLessThan(1100);
    const l = newGame(0); l.phase = 'defeat'; l.wave = LEVELS[0].waves.length; expect(dailyScore(l)).toBeLessThan(900); expect(dailyScore(l)).toBeGreaterThan(700);
    l.wave = 1; expect(dailyScore(l)).toBe(0);
  });
});

describe('The Daily Outbreak: rewards and records', () => {
  const play = (c: ReturnType<typeof freshCareer>, date: string, won: boolean, hp = 10) => { const d = dailyFor(date), s = newGame(d.level, dailyPerks(standardPerks(), d)); applyDaily(s, d); s.goldEarned = 40; s.phase = won ? 'victory' : 'defeat'; s.heartHp = won ? Math.min(hp, LEVELS[d.level].hp) : 0; if (!won) s.wave = 3; return { paid: onOrganEnd(c, s), d, s }; };
  it('a win pays once a day, more for a streak; a loss costs nothing; records, stars and clears are untouched', () => {
    const c = freshCareer(); c.gold = 500;
    const lost = play(c, '2026-12-08', false);
    expect(lost.paid).toBe(0); expect(c.gold).toBe(500); expect(lastDaily!.lost).toBe(true); expect(lastDaily!.score).toBeGreaterThan(0);
    const a = play(c, '2026-12-08', true);
    expect(a.paid).toBe(dailyGold(a.d.level, 1)); expect(lastDaily).toMatchObject({ paid: a.paid, streak: 1, again: false, better: true });
    expect(play(c, '2026-12-08', true).paid).toBe(0); expect(lastDaily!.again).toBe(true);
    const b = play(c, '2026-12-09', true);
    expect(b.paid).toBe(dailyGold(b.d.level, 2)); expect(c.daily).toMatchObject({ won: '2026-12-09', streak: 2 });
    const later = play(c, '2026-12-12', true); expect(c.daily!.streak).toBe(1); expect(later.paid).toBe(dailyGold(later.d.level, 1));
    expect(c.cleared.some(Boolean)).toBe(false); expect(c.best.every((x) => x === 0)).toBe(true);
    expect(c.totals!.wins).toBe(4); expect(c.totals!.losses).toBe(1);
    expect(importCareer(exportCareer(c))!.daily).toEqual(c.daily);
    expect(dailyGold(3, 9)).toBe(Math.round((120 + 90) * 1.5));
  });
  it('many attempts: the reward is never paid twice, but a better attempt raises the day\'s best score', () => {
    const c = freshCareer(), date = '2027-02-03';
    const first = play(c, date, true, 5), gold = c.gold;
    expect(first.paid).toBeGreaterThan(0); const s1 = c.daily!.best!.score;
    for (let i = 0; i < 6; i++) expect(play(c, date, true, 5).paid).toBe(0);
    expect(c.gold).toBe(gold);
    play(c, date, true, 999); expect(c.gold).toBe(gold); expect(c.daily!.best!.score).toBeGreaterThan(s1); expect(lastDaily!.better).toBe(true);
    play(c, date, true, 5); expect(c.daily!.best!.score).toBeGreaterThan(s1); expect(lastDaily!.better).toBe(false); // a worse attempt keeps the best
    play(c, date, false); expect(c.daily!.best!.score).toBeGreaterThan(s1);
    expect(c.daily!.log!.filter((x) => x.date === date).length).toBe(1); expect(c.daily!.log![0]).toMatchObject({ date, won: true });
    // through a save and back
    const kv = memory(); saveCareer(kv, c); expect(loadCareer(kv).daily).toEqual(c.daily);
  });
  it('a day lost and never won is remembered as played, with its score; the streak shown is only one still alive', () => {
    const c = freshCareer();
    play(c, '2027-02-03', false);
    expect(c.daily).toMatchObject({ won: '', streak: 0 }); expect(c.daily!.log![0]).toMatchObject({ date: '2027-02-03', won: false });
    expect(dailyStreakNow(c, '2027-02-03')).toBe(0);
    const kv = memory(); saveCareer(kv, c); expect(loadCareer(kv).daily).toEqual(c.daily);
    play(c, '2027-02-03', true); play(c, '2027-02-04', true);
    expect(dailyStreakNow(c, '2027-02-04')).toBe(2); expect(dailyStreakNow(c, '2027-02-05')).toBe(2); expect(dailyStreakNow(c, '2027-02-06')).toBe(0);
  });
  it('a save whose last paid day is today or later (its days were the player\'s own, not UTC) is not paid again for it', () => {
    const c = freshCareer(); c.daily = { won: '2027-02-04', streak: 3 }; const gold = c.gold;
    expect(play(c, '2027-02-03', true).paid).toBe(0); expect(play(c, '2027-02-04', true).paid).toBe(0);
    expect(c.gold).toBe(gold); expect(c.daily).toMatchObject({ won: '2027-02-04', streak: 3 });
    expect(play(c, '2027-02-05', true).paid).toBe(dailyGold(dailyFor('2027-02-05').level, 4)); expect(c.daily!.streak).toBe(4);
  });
});

describe('Saves from before version 1.0: the retired modes', () => {
  const base = () => JSON.parse(JSON.stringify(freshCareer())) as Record<string, unknown>;
  const run = (over?: object) => ({ seed: 9, patient: 'smoker', difficulty: 'hard', steps: 7, path: [1, 3, 4], playing: true, body: 80, cards: [], offer: null, log: [{ level: 1, left: 20, of: 25 }, { level: 3, left: 9, of: 30 }], kills: 80, leaks: 3, gold: 0, started: '2026-12-01', ...(over ? { over } : {}) });
  it('a One Body run under way is closed and paid once for the organs it had cleared; its organ in play is not resumed', () => {
    const o = base(); o.gold = 300; o.rogue = run(); o.run = { level: 4, wave: 2, heartHp: 10, energy: 100, nodes: [], rogue: true };
    const kv = memory({ [SAVE_KEY]: JSON.stringify(o) });
    const c = loadCareer(kv), paid = Math.round(25 * 2 * 1.15 * 1.4);
    expect(c.gold).toBe(300 + paid); expect(c.run).toBeNull(); expect(c.migrated).toContain(`paid ${paid} gold`);
    expect((c as unknown as Record<string, unknown>).rogue).toBeUndefined();
    // the save as it was is kept beside it, and what is written now cannot be paid again
    expect(kv.data[BEFORE_KEY]).toBe(JSON.stringify(o));
    saveCareer(kv, c); const again = loadCareer(kv); expect(again.gold).toBe(300 + paid);
    expect(kv.data[BEFORE_KEY]).toBe(JSON.stringify(o)); // (the first copy is never overwritten)
  });
  it('a finished run is not paid again; the best runs are kept as they were', () => {
    const o = base(); o.gold = 300; o.rogue = run({ won: false, step: 2, date: '2026-12-02' }); o.rogueBoard = [{ steps: 4, won: false, patient: 'adult', body: 40, cards: 3, date: '2026-11-30', seed: 2 }];
    const c = loadCareer(memory({ [SAVE_KEY]: JSON.stringify(o) }));
    expect(c.gold).toBe(300); expect(c.retired?.rogueBoard).toEqual(o.rogueBoard); expect(c.migrated).toMatch(/retired/);
    const kv = memory(); saveCareer(kv, c); expect(loadCareer(kv).retired).toEqual(c.retired);
  });
  it('the old Daily Outbreak days join the days played; the daily streak and its paid day are untouched', () => {
    const o = base(); o.daily = { won: '2026-12-20', streak: 4 };
    o.outbreaks = [{ date: '2026-12-21', cleared: 4, of: 4, body: 70, won: true, grid: 'x' }, { date: '2026-12-19', cleared: 1, of: 4, body: 30, won: false, grid: 'y' }, { date: 'nonsense' }];
    const c = loadCareer(memory({ [SAVE_KEY]: JSON.stringify(o) }));
    expect(c.daily).toMatchObject({ won: '2026-12-20', streak: 4 });
    expect(c.daily!.log).toEqual([{ date: '2026-12-21', won: true, score: 1700 }, { date: '2026-12-19', won: false, score: 225 }]);
    expect(c.gold).toBe(0); expect(c.migrated).toBeUndefined();
  });
  it('a custom challenge\'s saved game is closed; an ordinary saved game and career are left exactly as they were', () => {
    const o = base(); o.gold = 77; o.cleared = (o.cleared as boolean[]).map((_, i) => i < 3);
    o.run = { level: 2, wave: 3, heartHp: 10, energy: 100, nodes: [], custom: '2.normal.lean.adult.5' };
    const c = loadCareer(memory({ [SAVE_KEY]: JSON.stringify(o) }));
    expect(c.run).toBeNull(); expect(c.gold).toBe(77); expect(c.cleared.slice(0, 4)).toEqual([true, true, true, false]);
    const plain = base(); plain.gold = 77; plain.run = { level: 2, wave: 3, heartHp: 10, energy: 100, nodes: [] };
    const kv = memory({ [SAVE_KEY]: JSON.stringify(plain) }), p = loadCareer(kv);
    expect(p.run).toMatchObject({ level: 2, wave: 3 }); expect(p.migrated).toBeUndefined(); expect(kv.data[BEFORE_KEY]).toBeUndefined();
  });
});

describe('The Daily Outbreak\'s page', () => {
  it('says once how today stands: with the best score, not in a line of its own', () => {
    expect(dailyBestText({ best: null, done: false })).toBe('not played yet');
    expect(dailyBestText({ best: 340, done: false })).toBe('<b>340</b> points, not yet contained');
    expect(dailyBestText({ best: 1850, done: true })).toBe('<b>1850</b> points, contained');
    const page = readFileSync('src/main.ts', 'utf8');
    expect(page).toMatch(/dailyBestText\(/); expect(page).not.toMatch(/outbreakStatus|Awaiting you/);
    // (its words stand in the wide column, beside the picture: no place of their own in the grid)
    expect(readFileSync('src/style.css', 'utf8')).not.toMatch(/\.outbreakText \{[^}]*grid-/);
  });
});

import { storageState, loadState } from '../src/career';
describe('The Daily Outbreak\'s page on a phone', () => {
  it('its standing words fit: two lines under the card, one for the streak (they were cut in mid-sentence by the page\'s foot)', () => {
    const src = readFileSync('src/main.ts', 'utf8'), page = src.slice(src.indexOf('function dailyPageHtml'), src.indexOf('const dailyOpen'));
    const under = page.match(/<p class="sub">(Everyone[^<]+)<\/p>/)![1], streak = page.match(/'(none yet[^']+)'/)![1];
    expect(under.length, under).toBeLessThanOrEqual(180); expect(streak.length, streak).toBeLessThanOrEqual(44);
    for (const w of ['same standard research', 'do not count', '1,000 points', 'Losing costs nothing']) expect(under).toContain(w);
    expect(streak).toContain(`${5 * 10}% more`);
  });
});

describe('Saves: the player is told when something is wrong', () => {
  it('storage that refuses to write, or forgets what was written, is found out at once', () => {
    expect(storageState(memory())).toBe('ok');
    expect(storageState({ get: () => null, set: () => { throw new Error('QuotaExceededError'); } })).toBe('unavailable');
    expect(storageState({ get: () => { throw new Error('SecurityError'); }, set: () => {} })).toBe('unavailable');
    expect(storageState({ get: () => null, set: () => {} })).toBe('unavailable'); // (accepts the write and keeps nothing)
    // the probe leaves the save alone
    const kv = memory({ [SAVE_KEY]: 'x' }); storageState(kv); expect(kv.data[SAVE_KEY]).toBe('x');
  });
  it('loading says what it found: a save, none, or one it could not read (kept aside, never erased)', () => {
    const kv = memory(); loadCareer(kv); expect(loadState()).toBe('none');
    saveCareer(kv, freshCareer()); loadCareer(kv); expect(loadState()).toBe('ok');
    const bad = memory({ [SAVE_KEY]: '{"version":1,"organs":' }); const c = loadCareer(bad);
    expect(loadState()).toBe('unreadable'); expect(c.gold).toBe(0);
    expect(bad.data['dth-career-unreadable']).toBe('{"version":1,"organs":'); expect(bad.data[SAVE_KEY]).toBe('{"version":1,"organs":'); // still there until a new save is written
    const newer = memory({ [SAVE_KEY]: JSON.stringify({ ...JSON.parse(JSON.stringify(freshCareer())), version: 99 }) }); loadCareer(newer);
    expect(loadState()).toBe('unreadable'); expect(newer.data['dth-career-unreadable']).toBeTruthy();
  });
});
