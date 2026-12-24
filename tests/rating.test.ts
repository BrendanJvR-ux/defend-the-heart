// The ranking: a rating kept on the device, moved by rated matches (duels, Infect a Friend, the Daily Outbreak,
// endless runs). A win always earns, a loss always costs; how well it went and how strong the opponent was say how much.
import { describe, it, expect } from 'vitest';
import { RATING, expected, ratingChange, endlessChange, duelOpp, dailyOpp, rankOf, RANKS, matchEff, readRatingSave, applyRated, freshRating, cleanRating } from '../src/rating';
import { infectCode, readInfection, nextInfection, newThread } from '../src/infect';

describe('the ranking', () => {
  it('a win earns and a loss costs, always, whoever the opponent', () => {
    for (const mine of [0, 400, 1000, 1700, 3000]) for (const opp of [0, 600, 1000, 1400, 3000]) for (const eff of [0, 0.3, 1]) {
      expect(ratingChange(mine, { won: true, eff, opp }), `${mine} beat ${opp}`).toBeGreaterThanOrEqual(1);
      expect(ratingChange(mine, { won: false, eff, opp }), `${mine} lost to ${opp}`).toBeLessThanOrEqual(-1);
    }
  });
  it('between equals a clear win is worth about 25 and a rout lost costs about 25', () => {
    expect(expected(1000, 1000)).toBeCloseTo(0.5);
    expect(ratingChange(1000, { won: true, eff: 1, opp: 1000 })).toBe(25);
    expect(ratingChange(1000, { won: false, eff: 0, opp: 1000 })).toBe(-25);
  });
  it('a more effective match earns more, and a near miss costs less than a rout', () => {
    const win = (eff: number) => ratingChange(1000, { won: true, eff, opp: 1000 }), loss = (eff: number) => ratingChange(1000, { won: false, eff, opp: 1000 });
    expect(win(1)).toBeGreaterThan(win(0.5)); expect(win(0.5)).toBeGreaterThan(win(0.05));
    expect(loss(0.9)).toBeGreaterThan(loss(0.4)); expect(loss(0.4)).toBeGreaterThan(loss(0));
    expect(win(0.05)).toBeGreaterThan(loss(0.95)); // (the worst win is still better than the best loss)
  });
  it('a stronger opponent is worth more to beat and costs less to lose to', () => {
    const m = { won: true, eff: 0.6 };
    expect(ratingChange(1000, { ...m, opp: 1400 })).toBeGreaterThan(ratingChange(1000, { ...m, opp: 1000 }));
    expect(ratingChange(1000, { ...m, opp: 1000 })).toBeGreaterThan(ratingChange(1000, { ...m, opp: 600 }));
    expect(ratingChange(1000, { won: false, eff: 0, opp: 1400 })).toBeGreaterThan(ratingChange(1000, { won: false, eff: 0, opp: 600 }));
  });
  it('an effectiveness out of range is read as the nearest end', () => {
    expect(ratingChange(1000, { won: true, eff: 7, opp: 1000 })).toBe(ratingChange(1000, { won: true, eff: 1, opp: 1000 }));
    expect(ratingChange(1000, { won: false, eff: NaN, opp: 1000 })).toBe(ratingChange(1000, { won: false, eff: 0, opp: 1000 }));
  });
  it('an endless run earns above the stage a rating expects and costs below it', () => {
    let par = 0; while (endlessChange(1000, 'normal', par + 1) <= 0) par++; // the stages a rating of 1000 is expected to clear
    expect(par).toBeGreaterThan(0);
    expect(endlessChange(1000, 'normal', par + 2)).toBeGreaterThan(endlessChange(1000, 'normal', par + 1));
    expect(endlessChange(1000, 'normal', par + 1)).toBeGreaterThan(0);
    expect(endlessChange(1000, 'normal', 0)).toBeLessThan(0);
    expect(endlessChange(1000, 'brutal', 3)).toBeGreaterThan(endlessChange(1000, 'easy', 3));
    for (const st of [0, 1, 5, 40]) expect(Math.abs(endlessChange(1000, 'normal', st))).toBeLessThanOrEqual(RATING.k / 2);
  });
  it('the computer and the daily have ratings of their own, harder ones higher', () => {
    expect(duelOpp(10)).toBeGreaterThan(duelOpp(0));
    expect(dailyOpp(5)).toBeGreaterThan(dailyOpp(1));
  });
  it('a duel match is rated once, by how its attacks went together: the mean of them, nothing for no attack', () => {
    expect(matchEff([1, 0.5, 0])).toBeCloseTo(0.5); expect(matchEff([0.2])).toBeCloseTo(0.2); expect(matchEff([])).toBe(0);
    expect(matchEff([7, NaN, -3])).toBeCloseTo(1 / 3);
    // a match lost two attacks to none costs once what one lost attack did, not twice
    const m = { won: false, eff: matchEff([0, 0]), opp: duelOpp(0) };
    expect(ratingChange(1000, m)).toBe(ratingChange(1000, { won: false, eff: 0, opp: duelOpp(0) }));
  });
  it('ranks: every rating has one, a new player starts in the first above the bottom, the top has no next', () => {
    expect(rankOf(RATING.start).name).toBe(RANKS[1].name);
    expect(rankOf(0).name).toBe(RANKS[0].name);
    expect(rankOf(99999).next).toBeUndefined();
    expect(rankOf(RATING.start).next!.from).toBeGreaterThan(RATING.start);
    for (let i = 1; i < RANKS.length; i++) expect(RANKS[i].from).toBeGreaterThan(RANKS[i - 1].from);
  });
  it('a rated match moves the rating once: the same match again changes nothing', () => {
    let sv = freshRating();
    const a = applyRated(sv, 'infect:abc123:2:def', { date: '2026-12-24T10:00:00Z', kind: 'infect-defence', won: true, eff: 0.6, opp: 1100, vs: 'Sam' });
    expect(a.delta).toBeGreaterThan(0); sv = a.save;
    expect(sv.rating).toBe(RATING.start + a.delta); expect(sv.peak).toBe(sv.rating); expect(sv.games).toBe(1); expect(sv.wins).toBe(1);
    const again = applyRated(sv, 'infect:abc123:2:def', { date: '2026-12-24T10:05:00Z', kind: 'infect-defence', won: false, eff: 0, opp: 1100, vs: 'Sam' });
    expect(again.delta).toBe(0); expect(again.save).toBe(sv);
    const b = applyRated(sv, null, { date: '2026-12-24T11:00:00Z', kind: 'duel-attack', won: false, eff: 0.2, opp: 900 });
    expect(b.delta).toBeLessThan(0); expect(b.save.peak).toBe(sv.rating); expect(b.save.log.length).toBe(2); expect(b.save.log[1].after).toBe(b.save.rating);
  });
  it('the rating never leaves its range, and the log and the list of matches seen stay short', () => {
    let sv = { ...freshRating(), rating: 2 };
    sv = applyRated(sv, null, { date: 'd', kind: 'duel-defence', won: false, eff: 0, opp: 0 }).save;
    sv = applyRated(sv, null, { date: 'd', kind: 'duel-defence', won: false, eff: 0, opp: 0 }).save;
    expect(sv.rating).toBe(RATING.min);
    for (let i = 0; i < 400; i++) sv = applyRated(sv, `k${i}`, { date: 'd', kind: 'daily', won: true, eff: 1, opp: 1000 }).save;
    expect(sv.log.length).toBeLessThanOrEqual(RATING.keep); expect(sv.seen.length).toBeLessThanOrEqual(RATING.seenKeep);
    expect(sv.rating).toBeLessThanOrEqual(RATING.max); expect(sv.games).toBe(402);
  });
  it('a saved rating is read back checked: nonsense gives a fresh one', () => {
    expect(readRatingSave(null)).toEqual(freshRating());
    expect(readRatingSave({ rating: 'lots', log: 7 })).toEqual(freshRating());
    expect(readRatingSave({ rating: 1e9 }).rating).toBe(RATING.start);
    let sv = freshRating();
    sv = applyRated(sv, 'a', { date: 'd', kind: 'endless', delta: 9, vs: 'stage 6' }).save;
    expect(readRatingSave(JSON.parse(JSON.stringify(sv)))).toEqual(sv);
    expect(readRatingSave({ ...sv, log: [...sv.log, { kind: 'nonsense' }, null] }).log.length).toBe(1);
  });
  it('a rating travels in an infection link, and a link without one still reads', () => {
    expect(cleanRating(1234)).toBe(1234); expect(cleanRating(12.5)).toBeUndefined(); expect(cleanRating(-1)).toBeUndefined(); expect(cleanRating('9')).toBeUndefined(); expect(cleanRating(RATING.max + 1)).toBeUndefined();
    const ob = { level: 0, cards: [], plan: [{ type: 'saureus' as const, vessel: 'left', count: 4, delay: 0 }] };
    const x = nextInfection(newThread('abc123'), 'Sam', { outbreak: ob });
    const plain = readInfection(infectCode(x)); expect(plain.ok && plain.infection.rating).toBeUndefined();
    const rated = readInfection(infectCode({ ...x, rating: 1180 })); expect(rated.ok && rated.infection.rating).toBe(1180);
    const b64 = (v: unknown) => btoa(JSON.stringify(v)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    const bad = readInfection(`I1.${b64(['Sam', 'abc123', 1, 0, 0, [0, [], [['saureus', 'left', 4, 0]]], 0, 999999])}`); expect(bad.ok).toBe(false);
  });
});
