// Asked by the owner on 2026-12-28, each by about 35%: a kill pays less energy, every boss is tougher, and the first
// three organs are harder (the career's first three levels, which are endless stages 1 to 3 too).
import { describe, it, expect } from 'vitest';
import { CONFIG, LEVELS, DIFFICULTIES, type PathogenType } from '../src/config';
import { NO_PERKS, snapshot } from '../src/career';
import * as M from '../src/level';
import { newGame, startWave, hurt, income, killPay, waveSpawns, newPathogen, stageLevel, resumeGame, type State } from '../src/sim';
import { inspectHtml } from '../src/inspect';
import { mk, quiet } from './players';

/** What a kill paid until 2026-12-28: a whole number, each kill rounded by itself. */
const paidBefore = (s: State, t: PathogenType) => { const st = CONFIG.pathogens[t]; return Math.round(st.bounty * (st.boss ? 1 : CONFIG.waveLength.bounty) * income(s)); };
/** An organ in the middle of a wave with nothing on its map, to kill what the test puts there. */
const field = (level = 0, wave = 1) => { const s = newGame(level); s.nodes = []; s.wave = Math.min(wave, LEVELS[level].waves.length); startWave(s); quiet(s); return s; };
/** One of these killed outright: the energy it paid. */
const kill = (s: State, t: PathogenType, extra = false) => {
  const e = s.energy, p = mk(s, t, M.VESSEL_IDS[0], 200); if (extra) p.extra = true;
  for (let n = 0; p.hp > 0 && n < 9; n++) hurt(s, p, 1e7, true, 'node', 'igm');
  expect(p.hp, `${t} is dead`).toBeLessThanOrEqual(0);
  return s.energy - e;
};
const hundredths = (x: number) => Math.round(x * 100);

describe('a kill pays about 35% less energy', () => {
  it('0.65 of what the same kill paid before, for every pathogen and every boss, on any organ and wave', () => {
    expect(CONFIG.killEnergy).toBe(0.65);
    for (const [level, wave] of [[0, 1], [0, 9], [3, 4], [6, 12], [10, 5]]) {
      const s = field(level, wave);
      for (const t of Object.keys(CONFIG.pathogens) as PathogenType[]) expect(killPay(s, t), `${t} on the ${LEVELS[level].id}, wave ${s.wave}`).toBeCloseTo(paidBefore(s, t) * 0.65, 9);
    }
  });
  it('energy stays a whole number: the part of a kill\'s pay that is not whole waits for the next kill, and none of it is lost', () => {
    const s = field(), each = hundredths(killPay(s, 'saureus')); expect(each).toBe(195); // (a staph on the heart's first wave: 3 before, 1.95 now)
    let got = 0;
    for (let k = 1; k <= 40; k++) {
      const pay = kill(s, 'saureus'); got += pay;
      expect(Number.isInteger(s.energy)).toBe(true); expect([1, 2]).toContain(pay); expect(got, `after ${k} kills`).toBe(Math.floor((k * each) / 100));
    }
    expect(got).toBe(78); // (40 × 1.95; 120 before)
  });
  it('a pathogen whose kill paid 1 energy pays 2 for every three now, not nothing', () => {
    const s = field(0, 3); expect(paidBefore(s, 'virus')).toBe(1);
    expect([1, 2, 3, 4, 5, 6].map(() => kill(s, 'virus'))).toEqual([0, 1, 0, 1, 1, 0]); // (0.65, 1.3, 1.95, 2.6, 3.25, 3.9 in all)
  });
  it('every organ\'s pathogens, all killed, pay 35% less than they did: no organ loses more by the rounding (the heart would have lost 57% had each kill been rounded by itself)', () => {
    for (let i = 0; i < LEVELS.length; i++) {
      const s = field(i); let before = 0, now = 0;
      for (let k = 1; k <= LEVELS[i].waves.length; k++) {
        s.wave = k;
        for (const x of waveSpawns(k, i)) { before += paidBefore(s, x.type); now += kill(s, x.type); s.pathogens = []; }
      }
      expect(now, LEVELS[i].id).toBe(Math.floor((before * 65) / 100)); expect(before).toBeGreaterThan(500);
    }
  });
  it('one of the extra an inflamed vessel brings still pays nothing, and puts nothing by', () => {
    const s = field(); expect(kill(s, 'saureus', true)).toBe(0); expect(kill(s, 'saureus', true)).toBe(0);
    expect(kill(s, 'saureus')).toBe(1); expect(kill(s, 'saureus')).toBe(2); // (1.95, then 3.9: as if the two before had never been)
  });
  it('a game begun before this, which has nothing put by, is paid like any other', () => {
    const s = field(); delete (s as { energyCents?: number }).energyCents;
    expect([kill(s, 'saureus'), kill(s, 'saureus')]).toEqual([1, 2]);
  });
  it('a game saved between waves and continued begins with nothing put by: its energy is whole, and less than one energy is left behind', () => {
    const s = field(0, 1); kill(s, 'saureus');
    expect(s.energyCents).toBeGreaterThan(0); expect(s.energyCents).toBeLessThan(100);
    const r = resumeGame(snapshot(s));
    expect(r.energyCents ?? 0).toBe(0); expect(r.energy).toBe(s.energy); expect(Number.isInteger(r.energy)).toBe(true);
  });
  it('a pathogen\'s card says what its kill pays now, to a tenth', () => {
    const s = field(), figs = (h: string) => [...h.matchAll(/<li[^>]*><b>([^<]+)<\/b><small>([^<]+)<\/small>/g)].map((m) => `${m[1]} ${m[2]}`);
    const said = (t: PathogenType) => figs(inspectHtml(s, mk(s, t, M.VESSEL_IDS[0], 200))).find((x) => x.endsWith('energy a kill'));
    expect(said('saureus')).toBe('+2 energy a kill'); // (1.95)
    s.wave = 3; expect(said('virus')).toBe('+0.7 energy a kill'); // (0.65)
    expect(said('colony')).toBe(`+${Math.round(killPay(s, 'colony') * 10) / 10} energy a kill`);
  });
});

/** Each boss's health until 2026-12-28. */
const BOSS_WAS: Record<string, number> = { colony: 435, flu: 485, meningo: 460, hepatitis: 600, sepsis: 390, granuloma: 575, burrower: 715, necrotizer: 600, herpes: 550, hiv: 400, superbug: 560, trojan: 470, biofilm: 520, fluke: 540, mimic: 500, plague: 520, storm: 480, pandemic: 900, plasmodium: 645 };
/** The first three organs' toughness until then, and what their bosses had on top (the lungs' boss alone had less). */
const TOUGH_WAS = [0.52, 0.53, 0.763], BOSS_TOUGH_WAS = [1, 0.61, 1];
const bossesOf = () => (Object.keys(CONFIG.pathogens) as PathogenType[]).filter((t) => CONFIG.pathogens[t].boss);
/** The health one of these comes with here, and the health it came with under the numbers before (put back at once). */
function healthNowAndBefore(s: State, t: PathogenType): [number, number] {
  const now = newPathogen(s, t, M.VESSEL_IDS[0]).maxHp, st = CONFIG.pathogens[t] as { hp: number }, L = LEVELS[s.level], keep = [st.hp, L.toughness, L.bossToughness] as const;
  try {
    if (BOSS_WAS[t]) st.hp = BOSS_WAS[t];
    if (s.level < 3) { L.toughness = TOUGH_WAS[s.level]; L.bossToughness = BOSS_TOUGH_WAS[s.level]; }
    return [now, newPathogen(s, t, M.VESSEL_IDS[0]).maxHp];
  } finally { st.hp = keep[0]; L.toughness = keep[1]; L.bossToughness = keep[2]; s.pathogens = []; }
}
/** Within a whole number's rounding of 35% more. */
const about35 = (now: number, before: number, what: string) => { expect(now, what).toBeGreaterThanOrEqual(Math.floor(before * 1.35) - 1); expect(now, what).toBeLessThanOrEqual(Math.ceil(before * 1.35) + 1); expect(now).toBeGreaterThan(before); };

describe('every boss has about 35% more health', () => {
  it('all nineteen, the final boss too: 1.35 times what each had, to the nearest whole number', () => {
    expect(bossesOf().sort()).toEqual(Object.keys(BOSS_WAS).sort());
    for (const t of bossesOf()) expect(CONFIG.pathogens[t].hp, t).toBe(Math.round(BOSS_WAS[t] * 1.35));
    expect(CONFIG.pathogens.colony.hp).toBe(587); expect(CONFIG.pathogens.pandemic.hp).toBe(1215);
  });
  it('nothing that is not a boss has changed its health', () => {
    const others = Object.fromEntries((Object.keys(CONFIG.pathogens) as PathogenType[]).filter((t) => !CONFIG.pathogens[t].boss).map((t) => [t, CONFIG.pathogens[t].hp]));
    expect(others).toEqual({ saureus: 70, spneumo: 70, listeria: 70, nmening: 70, ecoli: 70, kpneumo: 70, virus: 14, jumper: 19, hijacker: 23, infected: 55, mtb: 220, hpylori: 90, salmonella: 55, spyogenes: 75, paeruginosa: 80, chlamydia: 65 });
  });
  it('on the map each comes with 35% more than it did: in every organ on every difficulty, and in an endless stage', () => {
    for (let i = 0; i < LEVELS.length; i++) for (const mode of DIFFICULTIES) {
      const s = newGame(i, { ...NO_PERKS, mode }); s.wave = LEVELS[i].waves.length;
      for (const t of bossesOf()) { const [now, before] = healthNowAndBefore(s, t); about35(now, before, `${t} in the ${LEVELS[i].id} on ${mode}`); }
    }
    for (const stage of [1, 2, 3, 4, 7, 12]) {
      const s = newGame(stageLevel(stage), NO_PERKS, undefined, stage); s.wave = 3;
      for (const t of bossesOf()) { const [now, before] = healthNowAndBefore(s, t); about35(now, before, `${t} in endless stage ${stage}`); }
    }
  });
});

describe('the first three organs are about 35% harder: their pathogens have that much more health', () => {
  const ordinary = (i: number) => [...new Set(LEVELS[i].waves.flatMap((w) => w.groups.map((g) => g.type)))].filter((t) => !CONFIG.pathogens[t].boss);
  it('the heart\'s, the lungs\' and the liver\'s toughness is 1.35 times what it was', () => {
    for (const i of [0, 1, 2]) expect(LEVELS[i].toughness! / TOUGH_WAS[i], LEVELS[i].id).toBeCloseTo(1.35, 9);
    expect(LEVELS.slice(0, 3).map((l) => l.id)).toEqual(['heart', 'lungs', 'liver']);
  });
  it('in the career, every one of their pathogens comes with 35% more health on every wave and difficulty', () => {
    for (const i of [0, 1, 2]) for (const mode of DIFFICULTIES) for (let w = 1; w <= LEVELS[i].waves.length; w++) {
      const s = newGame(i, { ...NO_PERKS, mode }); s.wave = w;
      for (const t of ordinary(i)) { const [now, before] = healthNowAndBefore(s, t); about35(now, before, `${t} in the ${LEVELS[i].id}, wave ${w}, ${mode}`); }
    }
  });
  it('and in endless stages 1, 2 and 3, which are those organs', () => {
    for (const stage of [1, 2, 3]) {
      expect(stageLevel(stage)).toBe(stage - 1);
      for (const w of [1, 4]) { const s = newGame(stageLevel(stage), NO_PERKS, undefined, stage); s.wave = w;
        for (const t of ordinary(stage - 1)) { const [now, before] = healthNowAndBefore(s, t); about35(now, before, `${t} in endless stage ${stage}, wave ${w}`); } }
    }
  });
  it('their bosses are 35% tougher as every boss is, not 35% twice over', () => {
    for (const i of [0, 1, 2]) {
      const s = newGame(i); s.wave = LEVELS[i].waves.length;
      const boss = LEVELS[i].waves.at(-1)!.groups.map((g) => g.type).find((t) => CONFIG.pathogens[t].boss)!, [now, before] = healthNowAndBefore(s, boss);
      about35(now, before, `${boss}, the boss of the ${LEVELS[i].id}`); expect(now).toBeLessThan(before * 1.5);
    }
  });
  it('no other organ is tougher than it was (but for its boss)', () => {
    expect(LEVELS.slice(3).map((l) => [l.id, l.toughness ?? 1, l.bossToughness ?? 1])).toEqual([['kidney', 0.92, 1], ['spleen', 1.1, 1], ['marrow', 0.93, 1], ['stomach', 1.14, 0.96], ['lymphnode', 1.05, 0.8], ['skin', 0.67, 0.84], ['knee', 0.75, 0.8], ['eye', 0.76, 1]]);
    expect(LEVELS.map((l) => l.earlyToughness ?? 1)).toEqual([1.9, 2.04, 1.56, 1.54, 1, 1, 1, 1, 1, 1, 1]);
    for (let i = 3; i < LEVELS.length; i++) { const s = newGame(i); s.wave = 2;
      for (const t of ordinary(i)) { const [now, before] = healthNowAndBefore(s, t); expect(now, `${t} in the ${LEVELS[i].id}`).toBe(before); } }
  });
});
