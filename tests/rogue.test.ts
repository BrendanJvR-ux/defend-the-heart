import { describe, it, expect } from 'vitest';
import { CONFIG, LEVELS } from '../src/config';
import { newRun, choicesAt, chooseOrgan, nextChoices, organDone, takeCard, startHp, runPerks, offerCards, recordRun, runGold, readRun, isFinale, patientChoices, cardOf, runCards, type RogueRun } from '../src/rogue';
import { freshCareer, perksOf, snapshot, loadCareer, saveCareer, onOrganEnd, type KV } from '../src/career';
import { newGame, startWave, resumeGame } from '../src/sim';
import { finishWave, quiet } from './players';

const R = CONFIG.rogue, D = '2026-12-15';
const memory = (): KV => { const m = new Map<string, string>(); return { get: (k) => m.get(k) ?? null, set: (k, v) => { m.set(k, v); } }; };
/** Play a run's organs, winning each with `left` of its health, taking the first card each time. */
function walk(r: RogueRun, left = 0.8, upTo = r.steps) {
  for (let i = 0; i < upTo && !r.over; i++) {
    expect(chooseOrgan(r, nextChoices(r)[0])).toBe(true);
    const lv = r.path[r.path.length - 1]; organDone(r, true, Math.round(LEVELS[lv].hp * left), LEVELS[lv].hp, 10, 1, 5, D);
    if (r.offer) takeCard(r, r.offer[0]);
  }
}

describe('One Body, One Life: the route', () => {
  it('the same seed gives the same route and cards; another seed differs', () => {
    const a = newRun(7, 'adult', 'normal', D), b = newRun(7, 'adult', 'normal', D), c = newRun(8, 'adult', 'normal', D);
    walk(a); walk(b); walk(c);
    expect(a.path).toEqual(b.path); expect(a.cards).toEqual(b.cards);
    expect(a.path.join() === c.path.join() && a.cards.join() === c.cards.join()).toBe(false);
  });
  it('two organs a step, never one already played, climbing the career; the finale is the heart', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const r = newRun(seed, 'adult', 'normal', D);
      for (let i = 0; i < r.steps; i++) {
        const ch = nextChoices(r);
        if (i < r.steps - 1) { expect(ch.length).toBe(2); expect(ch).not.toContain(0); for (const l of ch) expect(r.path).not.toContain(l); }
        else { expect(ch).toEqual([0]); }
        chooseOrgan(r, ch[ch.length - 1]); if (i === r.steps - 1) expect(isFinale(r)).toBe(true);
        organDone(r, true, 10, 20, 0, 0, 0, D); if (r.offer) takeCard(r, null);
      }
      expect(r.over?.won).toBe(true); expect(new Set(r.path).size).toBe(r.steps);
    }
  });
  it('only an organ on offer can be chosen, and only one at a time', () => {
    const r = newRun(3, 'adult', 'normal', D), off = choicesAt(r, 0), not = LEVELS.findIndex((_, l) => l > 0 && !off.includes(l));
    expect(chooseOrgan(r, not)).toBe(false); expect(chooseOrgan(r, off[0])).toBe(true); expect(nextChoices(r)).toEqual([]);
  });
});

describe('One Body, One Life: the body, cards and the end', () => {
  it('the body pays for the health an organ lost, rests a little, and sets the next organ\'s health', () => {
    const r = newRun(1, 'adult', 'normal', D); chooseOrgan(r, nextChoices(r)[0]);
    organDone(r, true, 10, 20, 0, 0, 0, D);
    expect(r.body).toBe(Math.round(100 - 50 * R.carry + R.rest));
    expect(startHp(r, 1)).toBe(Math.round(LEVELS[1].hp * r.body / 100));
    r.body = 5; expect(startHp(r, 1)).toBe(Math.round(LEVELS[1].hp * R.minStart));
  });
  it('losing an organ ends the run: no card, no next organ', () => {
    const r = newRun(1, 'adult', 'normal', D); walk(r, 0.8, 2);
    chooseOrgan(r, nextChoices(r)[0]); organDone(r, false, 0, 20, 3, 9, 0, D);
    expect(r.over).toEqual({ won: false, step: 2, date: D }); expect(r.offer).toBeNull(); expect(nextChoices(r)).toEqual([]);
  });
  it('three cards after a win, by rarity; a lasting card goes on the perks, a mending one heals the body', () => {
    const r = newRun(5, 'adult', 'normal', D); chooseOrgan(r, nextChoices(r)[0]); organDone(r, true, 5, 20, 0, 0, 0, D);
    expect(r.offer?.length).toBe(3); expect(nextChoices(r)).toEqual([]); // the card first
    expect(takeCard(r, 'nonsense')).toBe(false);
    const body = r.body; r.offer = ['run-mend', 'run-memory', 'range']; takeCard(r, 'run-mend'); expect(r.body).toBe(Math.min(100, body + 20));
    r.cards.push('run-memory');
    const base = perksOf(freshCareer(), {}, false), p = runPerks(base, r);
    expect(p.dmg.igm).toBeCloseTo(base.dmg.igm * 1.2, 6); expect(p.patient).toBeUndefined(); // the healthy adult changes nothing
    const ath = runPerks(base, { ...r, patient: 'athlete' }); expect(ath.patient).toBe('athlete'); expect(ath.startEnergy).toBe((base.startEnergy ?? 0) + 20);
    expect(runPerks(base, { ...r, patient: 'smoker' }).range).toBeCloseTo((base.range ?? 1) * 0.95, 6);
    // rarities: over many offers, commons come most, legendaries least
    const n = { common: 0, rare: 0, legendary: 0 };
    for (let seed = 0; seed < 300; seed++) for (const id of offerCards({ ...newRun(seed, 'adult', 'normal', D), path: [1] })) n[cardOf(id)!.rarity]++;
    expect(n.common).toBeGreaterThan(n.rare); expect(n.rare).toBeGreaterThan(n.legendary); expect(n.legendary).toBeGreaterThan(0);
    expect(runCards().every((c) => c.perk || c.body)).toBe(true);
  });
  it('a run on the record: wins first, then the furthest; gold for organs cleared and a win', () => {
    const won = newRun(1, 'adult', 'normal', D); walk(won); expect(won.over?.won).toBe(true);
    const lost = newRun(2, 'smoker', 'normal', D); walk(lost, 0.8, 3); chooseOrgan(lost, nextChoices(lost)[0]); organDone(lost, false, 0, 20, 0, 0, 0, D);
    let b = recordRun([], lost); expect(b.place).toBe(1);
    b = recordRun(b.board, won); expect(b.place).toBe(1); expect(b.board[1].steps).toBe(3);
    expect(runGold(won)).toBe(Math.round((R.goldPerOrgan * won.steps + R.winGold) * R.modeGold.normal));
    expect(runGold({ ...won, difficulty: "brutal" })).toBe(Math.round((R.goldPerOrgan * won.steps + R.winGold) * R.modeGold.brutal));
  });
  it('patients offered are three, all different', () => {
    for (let seed = 0; seed < 20; seed++) { const p = patientChoices(seed); expect(new Set(p).size).toBe(3); }
  });
  it('a saved run comes back the same; a broken one is dropped', () => {
    const r = newRun(9, 'child', 'hard', D); walk(r, 0.7, 2);
    expect(readRun(JSON.parse(JSON.stringify(r)))).toEqual(r);
    expect(readRun({ ...r, patient: 'alien' })).toBeNull(); expect(readRun(null)).toBeNull();
    const kv = memory(), c = freshCareer(); c.rogue = r; saveCareer(kv, c); expect(loadCareer(kv).rogue).toEqual(r);
  });
});

describe('One Body, One Life in play', () => {
  it('a run organ is no career organ: no tries, no stars, no clear; it saves and resumes as a run organ', () => {
    const c = freshCareer(), s = newGame(1, perksOf(c, {}, false)); s.rogue = true;
    const snap = snapshot(s); expect(snap.rogue).toBe(true);
    expect(resumeGame(snap, s.perks).rogue).toBe(true);
    s.phase = 'victory'; s.goldEarned = 50; const g = c.gold;
    expect(onOrganEnd(c, s, D)).toBe(0); expect(c.gold).toBe(g); expect(c.cleared[1]).toBe(false); expect(c.tries).toBeUndefined();
  });
  it('the finale sends the final boss in the heart\'s boss wave, at its reduced health', () => {
    const s = newGame(0); s.finale = true; s.rogue = true; s.wave = LEVELS[0].waves.length; startWave(s);
    expect(s.spawns.some((x) => x.type === CONFIG.finalBoss.type)).toBe(true);
    expect(s.spawns.filter((x) => CONFIG.pathogens[x.type].boss).every((x) => x.type === CONFIG.finalBoss.type)).toBe(true);
    quiet(s); finishWave(s);
  });
});
