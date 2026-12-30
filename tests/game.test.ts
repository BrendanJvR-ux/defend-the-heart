import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { CONFIG, LEVELS, BACTERIA, DIFFICULTIES, type BacteriumType, type LevelDef, type NodeType, type PathogenType } from '../src/config';
import * as map from '../src/level';
import { siteById, dist } from '../src/level';
import { ROUTE_KEYS } from '../src/routes';
import { organCacheKey, organImageScale } from '../src/organCache';
import { inspectHtml } from '../src/inspect';
import { NO_PERKS, perksOf, freshCareer, snapshot, onOrganEnd, buy, TRIES, type Perks, type UpgradeId } from '../src/career';
import { assistEnergy, ASSIST } from '../src/firstHour';
// live bindings: always the currently loaded organ
const M = map;
import { acidOn,
  newGame, sendUnit, sendUnitCheck, buyUnit, covers, infect, surging, nextBreath, filtered, totalWaves, canStartWave, startWave, step, aliveCells, pathogenPos,
  placeNode, buildCheck, endlessWave, waveSpawns, resumeGame, nodeAt, hurt, hidden, iggMultiplier, retargetNode, advance, nextSpeed, SPEEDS, leakSummary, type State, type Pathogen,
  cancelNode, cancelCheck, stageLevel, stageMap, BOSSES, nodeCost, igeLife,
  bossName,
  PACE, unitPrice } from '../src/sim';

import {
  tick, finishWave, mk, go, guarding, quiet, bossHelp, sensibleBuild, sensibleSend, playPairs, noBuild, blindBuild, clumsyBuild, clumsySend, play, ALL_PERKS, careerRun,
} from './players';

describe('Defend the Heart: sending cells', () => {
  it('a wave starts with no cell waiting and nothing out, and needs no choice (no white cell comes free since 2026-12-23)', () => {
    const s = newGame(0); expect(canStartWave(s).ok).toBe(true); expect(startWave(s)).toBe(true);
    expect(s.cells).toEqual([]); expect(s.stock.white).toBe(0);
  });
  it('cells are sent only during a wave, unpaused, up a vessel of this organ, and paid for when none waits', () => {
    const s = newGame(0); expect(sendUnit(s, 'white', 'left')).toBe(false);
    expect(sendUnitCheck(s, 'white', 'left').reason).toMatch(/during a wave/);
    startWave(s); s.paused = true; expect(sendUnitCheck(s, 'white', 'left').reason).toBe('The game is paused: resume it first.');
    s.paused = false; expect(sendUnitCheck(s, 'white', 'nope' as never).reason).toBe('Not a vessel of this organ.');
    expect(sendUnit(s, 'white', 'left')).toBe(true); s.energy = 0; expect(sendUnitCheck(s, 'white', 'left').reason).toMatch(/Needs \d+ energy/);
  });
  it('on a fork, the pathogens take its branches in turn', () => {
    const s = newGame(2); startWave(s); quiet(s);
    const e = M.ENTRY_IDS.find((x) => M.routesOf(x).length === 2)!, [a, b] = M.routesOf(e);
    const ps = [mk(s, 'saureus', a, M.forkAt(a) - 3), mk(s, 'saureus', a, M.forkAt(a) - 3)]; for (const p of ps) { p.committed = false; p.hp = 9999; }
    tick(s, 1);
    expect(ps.map((p) => p.vessel).sort()).toEqual([a, b].sort());
  });
  it('cells walk off the map\'s edge if nothing stops them, and a cleared wave clears them all', () => {
    const s = newGame(0); go(s, 'left'); quiet(s); mk(s, 'saureus', 'upper', 0).hp = 9999;
    expect(s.cells.length).toBe(1); tick(s, 20); expect(s.cells.length).toBe(0);
    const t2 = newGame(0); go(t2, 'left'); quiet(t2); finishWave(t2); expect(t2.phase).toBe('prep'); expect(t2.cells).toEqual([]);
  });
});

describe('Defend the Heart: cells', () => {
  it('all four vessels admit pathogens, nodes fire on their own vessel, a white cell stays on the vessel it was sent up', () => {
    const s = newGame(0); s.wave = 7; s.energy = 999; // (the swarm: viruses up every vessel)
    for (const v of M.VESSEL_IDS) { const site = M.SITES.find((x) => x.vessel === v && !nodeAt(s, x.id))!; placeNode(s, site.id, 'igm'); }
    go(s, 'lower');
    const seen = new Set<string>(), shots = new Set<string>();
    tick(s, 30, (st) => {
      for (const p of st.pathogens) seen.add(p.vessel);
      for (const sh of st.shots) { shots.add(sh.vessel); expect(st.pathogens.find((p) => p.id === sh.targetId)?.vessel ?? sh.vessel).toBe(sh.vessel); }
      for (const c of st.cells) expect(c.vessel).toBe('lower');
    });
    expect([...seen].sort()).toEqual([...M.VESSEL_IDS].sort());
    expect([...shots].sort()).toEqual([...M.VESSEL_IDS].sort());
  });

  it('between waves: cells gone, none given for the next wave, energy awarded; heart damage persists', () => {
    const s = newGame(0); go(s, 'right'); quiet(s);
    mk(s, 'saureus', 'upper', M.VESSELS.upper.length - 20); // one bacterium, about to reach the heart
    const e0 = s.energy;
    finishWave(s);
    expect(s.phase).toBe('prep'); expect(s.wave).toBe(2); expect(s.heartHp).toBeLessThan(LEVELS[0].hp);
    expect(s.cells.length).toBe(0); expect(s.stock.white).toBe(0);
    expect(s.energy).toBeGreaterThan(e0);
    const hp = s.heartHp;
    startWave(s);
    expect(s.stock.white).toBe(0);
    expect(s.heartHp).toBe(hp);
  });

  it('defeat at zero heart health; restart restores everything', () => {
    const s = newGame(0); s.energy = 999; placeNode(s, 'lower-1', 'iga');
    go(s, 'left');
    s.heartHp = 1; mk(s, 'saureus', 'right', M.VESSELS.right.length - 1);
    tick(s, 0.2);
    expect(s.phase).toBe('defeat');
    const r = newGame(0);
    expect([r.heartHp, r.wave, r.cells, r.energy, r.nodes.length]).toEqual([LEVELS[0].hp, 1, [], LEVELS[0].startEnergy, M.ENTRY_IDS.length]);
  });
});

describe('Defend the Heart: placing lymph nodes', () => {
  it('nodes are placed only between waves, on free sites, and cost energy', () => {
    const s = newGame(0);
    const free = M.SITES.find((x) => !nodeAt(s, x.id))!;
    expect(buildCheck(s, free.id, 'igg', ['saureus']).ok).toBe(true);
    const e = s.energy;
    expect(placeNode(s, free.id, 'igg', ['saureus'])).toBe(true);
    expect(s.energy).toBe(e - CONFIG.nodes.igg.cost);
    expect(placeNode(s, free.id, 'igm')).toBe(false); // occupied
    s.energy = 0;
    expect(placeNode(s, M.SITES.find((x) => !nodeAt(s, x.id))!.id, 'iga')).toBe(false); // too poor
    s.energy = 999; go(s, 'left');
    expect(placeNode(s, M.SITES.find((x) => !nodeAt(s, x.id))!.id, 'iga')).toBe(false); // in combat
  });

  it('every vessel has several sites, each beside its own vessel', () => {
    newGame(0);
    for (const v of M.VESSEL_IDS) expect(M.SITES.filter((x) => x.vessel === v).length).toBeGreaterThanOrEqual(3);
    for (const x of M.SITES) { const a = siteById(x.id).anchor; expect(dist(x, a)).toBeLessThan(150); }
  });
});

/** Every IgG target unlocked, nothing else (for tests of the rules themselves). */
const ALL_TARGETS: Perks = { ...NO_PERKS, targets: [...BACTERIA] };

describe('Defend the Heart: the IgG match', () => {
  it('×2 on the species it is aimed at (its boss too), ×0.5 on every other bacterium (look-alikes included), ×0.25 on anything else', () => {
    expect(iggMultiplier(['spneumo'], 'spneumo')).toBe(2);
    expect(iggMultiplier(['spneumo'], 'saureus')).toBe(0.5); // same shape: no more than any other bacterium
    expect(iggMultiplier(['spneumo'], 'listeria')).toBe(0.5); // same wall
    expect(iggMultiplier(['spneumo'], 'ecoli')).toBe(0.5);
    expect(iggMultiplier(['spneumo'], 'nmening')).toBe(0.5);
    for (const x of ['virus', 'hijacker', 'infected', 'flu', 'hepatitis', 'sepsis'] as PathogenType[]) expect(iggMultiplier(['spneumo'], x)).toBe(0.25);
    expect(iggMultiplier(['saureus'], 'colony')).toBe(2);
    expect(iggMultiplier(['nmening'], 'meningo')).toBe(2);
  });
  it('a dual target hits either of its species at ×2, never the product', () => {
    expect(iggMultiplier(['ecoli', 'saureus'], 'spneumo')).toBe(0.5);
    expect(iggMultiplier(['ecoli', 'saureus'], 'kpneumo')).toBe(0.5);
    expect(iggMultiplier(['ecoli', 'listeria'], 'listeria')).toBe(2);
  });
  it('the bacteria, with their Gram stain and shape', () => {
    expect(BACTERIA).toEqual(['saureus', 'spneumo', 'listeria', 'nmening', 'ecoli', 'kpneumo', 'mtb', 'hpylori', 'salmonella', 'spyogenes', 'paeruginosa', 'chlamydia']);
    const tx = (b: BacteriumType) => { const x = CONFIG.pathogens[b].taxon!; return `${x.gram}${x.shape}`; };
    expect(BACTERIA.map(tx)).toEqual(['+coccus', '+coccus', '+rod', '-coccus', '-rod', '-rod', '+rod', '-rod', '-rod', '+coccus', '-rod', '-coccus']);
    for (const b of BACTERIA.slice(1, 6)) expect([CONFIG.pathogens[b].hp, CONFIG.pathogens[b].speed]).toEqual([70, 30]);
    // S. aureus has their health and is quicker
    expect(CONFIG.pathogens.saureus.hp).toBe(70); expect(CONFIG.pathogens.saureus.speed).toBeGreaterThan(30);
    // M. tuberculosis is slower and tougher
    expect(CONFIG.pathogens.mtb.hp).toBeGreaterThan(70); expect(CONFIG.pathogens.mtb.speed).toBeLessThan(30);
    // Salmonella is quicker and frailer; H. pylori is the one acid-proof bacterium
    expect(CONFIG.pathogens.salmonella.speed).toBeGreaterThan(30); expect(CONFIG.pathogens.salmonella.hp).toBeLessThan(70);
    expect(BACTERIA.filter((b) => CONFIG.pathogens[b].acidProof)).toEqual(['hpylori']);
  });
});

describe('Defend the Heart: lymph nodes', () => {
  function oneShot(type: NodeType, target: PathogenType, targets?: BacteriumType[]) {
    const s = newGame(0, ALL_TARGETS); s.nodes = []; s.energy = 999;
    const site = M.SITES.find((x) => x.vessel === 'left' && x.index === 1)!;
    placeNode(s, site.id, type, targets ?? (type === 'igg' ? ['saureus'] : undefined));
    go(s, 'right'); quiet(s); mk(s, 'saureus', 'upper', 0);
    const p = mk(s, target, 'left', 0);
    // park it right beside the node and let exactly one antibody land
    let sNear = 0, dmin = Infinity;
    for (let d = 0; d < M.VESSELS.left.length; d += 4) { p.s = d; const dd = dist(pathogenPos(p), site); if (dd < dmin) { dmin = dd; sNear = d; } }
    p.s = sNear; p.hp = p.maxHp = 1000;
    const speed = CONFIG.pathogens[target].speed; CONFIG.pathogens[target].speed = 0;
    let n = 0; while (p.hp === 1000 && n++ < 300) step(s, 1 / 30);
    CONFIG.pathogens[target].speed = speed;
    return { s, p, dmg: 1000 - p.hp };
  }

  it('there is no armour: an IgM hit takes exactly its damage from a bacterium', () => {
    expect(oneShot('igm', 'listeria').dmg).toBe(10);
    for (const st of Object.values(CONFIG.pathogens)) expect('armour' in st).toBe(false);
  });
  it('IgM hits everything for 10; IgA for 4.2 and slows (5.25 until 2026-12-28: a fifth less); IgE for 20', () => {
    for (const x of ['ecoli', 'virus'] as PathogenType[]) {
      expect(oneShot('igm', x).dmg).toBe(10);
      expect(oneShot('iga', x).dmg).toBeCloseTo(4.2, 10);
      expect(oneShot('ige', x).dmg).toBe(20);
    }
    expect(oneShot('iga', 'virus').p.slow).toBeLessThan(1);
    expect(oneShot('igm', 'virus').p.slow).toBe(1);
  });
  it('IgG damage is 10 × its match: 20 on its target, 5 on other bacteria, 2.5 on viruses', () => {
    expect(oneShot('igg', 'spneumo', ['spneumo']).dmg).toBe(20);
    expect(oneShot('igg', 'ecoli', ['spneumo']).dmg).toBe(5);
    expect(oneShot('igg', 'virus', ['spneumo']).dmg).toBe(2.5);
    expect(oneShot('igg', 'virus', ['spneumo']).p.slow).toBe(1);
  });
  it('IgG needs a target; a second target is refused without dual-target', () => {
    const s = newGame(0); const site = M.SITES.find((x) => !nodeAt(s, x.id))!;
    expect(buildCheck(s, site.id, 'igg').reason).toBe('Choose what this IgG targets.');
    expect(placeNode(s, site.id, 'igg', ['saureus', 'ecoli'])).toBe(false);
    expect(placeNode(s, site.id, 'igg', ['saureus'])).toBe(true);
    expect(nodeAt(s, site.id)!.targets).toEqual(['saureus']);
  });
  it('an IgG node can be re-aimed between waves for 20 energy, not during a wave', () => {
    const s = newGame(0, ALL_TARGETS); s.energy = 200; const site = M.SITES.find((x) => !nodeAt(s, x.id))!;
    placeNode(s, site.id, 'igg', ['saureus']); const e = s.energy;
    expect(retargetNode(s, site.id, ['ecoli'])).toBe(true);
    expect(s.energy).toBe(e - CONFIG.iggRetarget); expect(nodeAt(s, site.id)!.targets).toEqual(['ecoli']);
    startWave(s); expect(retargetNode(s, site.id, ['saureus'])).toBe(false);
  });
  it('IgE removed after its second cleared wave; its site is free for the next build', () => {
    const s = newGame(0); s.energy = 999; const site = M.SITES.find((x) => !nodeAt(s, x.id))!;
    placeNode(s, site.id, 'ige');
    for (let w = 1; w <= 2; w++) {
      startWave(s); quiet(s); finishWave(s);
      expect(s.phase).toBe('prep');
      if (w < 2) { expect(nodeAt(s, site.id)!.wavesFought).toBe(w); expect(s.spent).toEqual([]); }
    }
    expect(nodeAt(s, site.id)).toBeUndefined();
    expect(s.spent.map((x) => x.site)).toEqual([site.id]);
    expect(buildCheck(s, site.id, 'igm').ok).toBe(true);
    startWave(s); quiet(s); finishWave(s); expect(s.spent).toEqual([]);
  });
  it('IgE has no boss priority: it shoots the most advanced pathogen in reach, boss or not', () => {
    const s = newGame(0); s.wave = 6; go(s, 'right'); quiet(s); s.cells = [];
    const site = M.SITES.find((x) => x.vessel === 'left' && x.index === 1)!;
    s.nodes = [{ id: 999, site: site.id, vessel: 'left', type: 'ige', cd: 0, flash: 0, targets: [], wavesFought: 0 }];
    const probe = mk(s, 'virus', 'left', 0); let best = 0, bd = Infinity;
    for (let d = 0; d < M.VESSELS.left.length; d += 2) { probe.s = d; const dd = dist(pathogenPos(probe), site); if (dd < bd) { bd = dd; best = d; } }
    s.pathogens = [];
    const boss = mk(s, 'colony', 'left', best - 30), virus = mk(s, 'virus', 'left', best + 30); virus.hp = virus.maxHp = 1000;
    const saved = [CONFIG.pathogens.colony.speed, CONFIG.pathogens.virus.speed];
    CONFIG.pathogens.colony.speed = 0; CONFIG.pathogens.virus.speed = 0;
    tick(s, 0.5); [CONFIG.pathogens.colony.speed, CONFIG.pathogens.virus.speed] = saved;
    expect(virus.hp).toBeLessThan(1000); expect(boss.hp).toBe(boss.maxHp);
  });
});

describe('Defend the Heart: hijacker viruses', () => {
  it('a hijacker that touches a white cell turns it into an infected enemy heading for the heart (with no lymph node to go for)', () => {
    const s = newGame(0); go(s, 'left'); quiet(s); s.nodes = [];
    const c = s.cells[0]; s.cells = [c]; c.s = 400;
    const h = mk(s, 'hijacker', 'left', 390);
    step(s, 1 / 30);
    expect(h.hp).toBeLessThanOrEqual(0);
    expect(c.infected).toBe(true);
    expect(aliveCells(s).length).toBe(0);
    const enemy = s.pathogens.find((p) => p.type === 'infected')!;
    expect(enemy).toBeTruthy();
    expect(enemy.vessel).toBe('left');
    const s0 = enemy.s; tick(s, 1);
    expect(enemy.s).toBeGreaterThan(s0); // moving towards the heart
    expect(s.infections).toBe(1);
  });

  it('ordinary viruses never infect white cells', () => {
    const s = newGame(0); go(s, 'left'); quiet(s);
    const c = s.cells[0]; s.cells = [c]; c.s = 400;
    mk(s, 'virus', 'left', 395);
    tick(s, 1);
    expect(c.infected).toBe(false);
    expect(s.pathogens.some((p) => p.type === 'infected')).toBe(false);
  });
});

describe('Defend the Heart: balance', () => {
  // What a player spends in the shop between two tries at an organ (the game gives the next organ to clear three)
  const SHOP = ['dmg-igm', 'dmg-igm', 'dmg-igm', 'dmg-iga', 'dmg-iga', 'dmg-igm', 'cells'] as UpgradeId[];
  /** Tries at the heart, each after spending in the shop what the one before earned, until it is won or the run's three are gone. */
  const triesAtHeart = (run: (perks: Perks) => { s: ReturnType<typeof newGame>; hp: number[] }, mode: Perks['mode'] = 'normal') => {
    const c = freshCareer(); c.difficulty = mode ?? 'normal';
    const out = [run(perksOf(c))];
    while (out.length < TRIES && out.at(-1)!.s.phase !== 'victory') { onOrganEnd(c, out.at(-1)!.s); for (const id of SHOP) buy(c, id); out.push(run(perksOf(c))); }
    return out;
  };
  const told = (runs: { s: { phase: string }; hp: number[] }[]) => runs.map((r) => `${r.hp.join(' ')} ${r.s.phase}`).join(' | ');
  it('without upgrades the heart is not won on Normal within the three tries a run has, by a player who uses the immune combinations or by one who only builds nodes: its teaching waves stop both before any capsule is met, each try after spending what the last earned. On Easy both win it at the first try without a leak (2026-12-26: combinations are essential; with them the first try was won on Normal until 2026-12-28, when IgA and interferon came to do a fifth less and passing pathogens to wear nodes a fifth more, and the second try until later that day, when a kill came to pay 35% less energy and the first three organs\' pathogens to have 35% more health)', () => {
    const pairs = triesAtHeart((perks) => playPairs(newGame(0, perks))), plain = triesAtHeart((perks) => play(blindBuild, sensibleSend, 3, 0, perks));
    console.log('heart: with combinations', told(pairs), '; without', told(plain));
    expect(pairs.length).toBe(TRIES); expect(plain.length).toBe(TRIES);
    for (const r of [...pairs, ...plain]) {
      expect(r.s.phase).toBe('defeat');
      // the first two waves are held without a leak; the fourth to the sixth end it (the capsules come at the sixth:
      // until later on 2026-12-28 it was they that stopped both players, and the waves before them were held)
      expect(r.hp.slice(0, 2)).toEqual([LEVELS[0].hp, LEVELS[0].hp]); expect(r.hp.length).toBeGreaterThanOrEqual(4); expect(r.hp.length).toBeLessThanOrEqual(CONFIG.capsules.heart);
    }
    // the one who plays for combinations lasts as long as the one who does not at every try, and holds the third wave
    // whole, which the other never does. (It lasted a wave longer until 2026-12-29, when the vessels were laid out anew
    // on the map. The node it builds on the right vessel for the third wave now stands where that wave's twenty viruses
    // drain 61 of its 100 health, where they took 19; it mends it for 37 energy on top of the 32 for the node beside it,
    // has 10 left where it had 20 after an IgA on the upper vessel, and the fourth wave takes the whole heart where it
    // left 4 of 20. Both lose the heart at every try on both maps.)
    pairs.forEach((r, k) => { expect(r.hp.length).toBeGreaterThanOrEqual(plain[k].hp.length); expect(r.hp[2]).toBe(LEVELS[0].hp); expect(plain[k].hp[2]).toBeLessThan(LEVELS[0].hp); });
    for (const easy of [playPairs(newGame(0, { ...NO_PERKS, mode: 'easy' })), play(blindBuild, sensibleSend, 3, 0, { ...NO_PERKS, mode: 'easy' })]) { expect(easy.s.phase).toBe('victory'); expect(Math.min(...easy.hp)).toBe(LEVELS[0].hp); }
  });
  it('on Easy such a player wins the heart at its first try and, with what its runs pay for, the lungs within their three (on Normal it does not get past the heart: the test above. Until later on 2026-12-28 this test was of Normal, where the heart took a second try; until earlier that day the first try won it)', () => {
    const c = freshCareer(); c.difficulty = 'easy';
    const { s, hp } = playPairs(newGame(0, perksOf(c)));
    console.log('heart on Easy, no upgrades', hp, s.phase);
    expect(s.phase).toBe('victory');
    // the run on the lungs, lost or won, pays gold for its waves; spent in the shop, the next try wins
    onOrganEnd(c, s); c.cleared[0] = true;
    let lungs = playPairs(newGame(1, perksOf(c))).s;
    for (let tries = 1; lungs.phase !== 'victory' && tries < TRIES; tries++) {
      onOrganEnd(c, lungs);
      for (const id of SHOP) buy(c, id);
      lungs = playPairs(newGame(1, perksOf(c))).s;
    }
    console.log('lungs on Easy, with what earlier runs bought:', lungs.heartHp, lungs.phase, Object.keys(c.bought).join(','));
    expect(lungs.phase).toBe('victory');
  });

  it('a clumsy player (IgM only, first free sites, opens late, never pulses) holds the heart\'s first three waves on Easy without a leak and loses it in the fourth or the fifth: at each of a run\'s three tries, and with the game\'s help after a loss (it won the heart on Easy until later on 2026-12-28, when a kill came to pay 35% less energy and the heart\'s pathogens to have 35% more health)', () => {
    const runs = triesAtHeart((perks) => play(clumsyBuild, clumsySend, 999, 0, perks), 'easy');
    let given = false;
    const helped = (s: ReturnType<typeof newGame>) => { if (!given && s.wave === 1 && s.phase === 'prep') { given = true; s.energy += assistEnergy(LEVELS[0].startEnergy); s.stock.white += ASSIST.white; } clumsyBuild(s); };
    runs.push(play(helped, clumsySend, 999, 0, { ...NO_PERKS, mode: 'easy' }));
    console.log('heart clumsy, on Easy:', told(runs));
    expect(runs.length).toBe(TRIES + 1);
    for (const r of runs) { expect(r.s.phase).toBe('defeat'); expect(r.hp.slice(0, 3)).toEqual([20, 20, 20]); expect(r.hp.length).toBeLessThanOrEqual(5); }
  });

  it('a player who uses the combinations keeps the whole heart through its first three waves at the first try and loses it in the fourth; on Easy it keeps all of it to the end, the boss too (on Normal it lost it in the fifth until 2026-12-29, when the vessels were laid out anew: the test of the heart on Normal above says what changed. It kept half through five waves at the first try and until its boss at the second, until later on 2026-12-28; until earlier that day the first try kept it until the boss)', () => {
    const first = playPairs(newGame(0));
    expect(first.hp.slice(0, 3)).toEqual([20, 20, 20]); expect(first.s.phase).toBe('defeat'); expect(first.hp.length).toBe(4);
    const easy = playPairs(newGame(0, { ...NO_PERKS, mode: 'easy' }));
    expect(easy.s.phase).toBe('victory'); expect(easy.hp.length).toBe(LEVELS[0].waves.length); expect(Math.min(...easy.hp)).toBe(LEVELS[0].hp);
  });

  it('white cells alone cannot clear wave 1 without lymph nodes', () => {
    const s = newGame(0); s.nodes = []; startWave(s); finishWave(s, (st) => { sensibleSend(st); bossHelp(2)(st); });
    console.log('cells only wave 1:', s.heartHp);
    expect(s.heartHp).toBeLessThan(LEVELS[0].hp);
  });

  it('on Easy, a scripted career that never plays for combinations wins its first three organs on its first attempt and is stopped at the kidney: its three tries lost, the game\'s help taken after the first (one that plays for them wins every organ: see the difficulty tests)', () => {
    const run = careerRun(blindBuild, sensibleSend, { mode: 'easy', tries: TRIES, help: true });
    for (const r of run) console.log('career', LEVELS[r.level].id, r.hp, r.phase, 'try', r.tries, 'gold before', r.goldBefore, 'bought', r.bought.join(','));
    // (all eleven until 2026-12-27, when crowded nodes came to lose up to 45% and every pathogen to scrape nodes: it fell at
    // the knee, and this test asked for every organ up to the skin. With the numbers released that day it won all eleven
    // at the first try again, the kidney with 4 of 20. Since 2026-12-28 IgA does a fifth less, and the kidney stops it.
    // Measured with each change of that day alone: it is IgA that does it. With the weaker interferon and the heavier
    // wear on nodes but IgA as it was, it wins all eleven, the kidney with 4)
    const kidney = LEVELS.findIndex((l) => l.id === 'kidney');
    expect(run.slice(0, kidney).map((r) => `${r.phase} at try ${r.tries}`)).toEqual(LEVELS.slice(0, kidney).map(() => 'victory at try 1'));
    expect(run.length).toBe(kidney + 1); expect(run[kidney].phase).toBe('defeat'); expect(run[kidney].tries).toBe(TRIES);
  }, 60000);


  it('for comparison: a career player who builds only for the wave it can see (without combinations it scrapes through the heart at best, and never the lungs)', () => {
    // the contract's career player can't see the waves; for comparison, one who can
    const sighted = careerRun(sensibleBuild, sensibleSend, { levels: true });
    const show = (r: ReturnType<typeof careerRun>) => r.map((x) => `${LEVELS[x.level].id} ${x.phase === 'victory' ? x.hp[x.hp.length - 1] : 'lost'}`).join(', ');
    console.log('sighted career:', show(sighted));
    // the sighted player wins every organ up to the skin; there it builds for each wave's groups, and the wounds open
    // inside those defences, so it may fall (the blind career player, building round every vessel, does not)
    // with fewer sites and harder bosses, the player who builds only for what it sees coming falls early. Until
    // 2026-12-23 it still won the heart; with five places a vessel, no free white cell and dividing pathogens it holds
    // the heart through its teaching waves and falls late (measured: at the boss, wave 10); since 2026-12-26 capsules
    // come: this player, who knows every wave and sends a cell at the perfect moment, keeps a few points of the heart
    // when it evolves its nodes too (2 to 11 of 20 on four seeds), and loses the lungs
    expect(sighted.filter((r) => r.phase === 'victory').length).toBeLessThanOrEqual(1); expect(sighted[0].hp[1]).toBeGreaterThanOrEqual(10);
    expect(sighted[0].hp.at(-1)).toBeLessThanOrEqual(LEVELS[0].hp * 0.6);
  }, 60000);

  // these play whole careers: they yield between them, so the test worker is never blocked for long
  const breathe = () => new Promise((r) => setTimeout(r, 0));
  it('Normal is 15% tougher than the game as first tuned; Hard and Brutal stay above it, Easy below', () => {
    const D = CONFIG.difficulty;
    expect(D.normal.hp).toBeCloseTo(1.15); expect(D.hard.hp).toBeGreaterThan(D.normal.hp); expect(D.brutal.hp).toBeGreaterThan(D.hard.hp); expect(D.easy.hp).toBeLessThan(1);
  });
  it('the difficulties are in order: within the three tries the game gives an organ, Easy wins every organ up to the skin and no harder one gets past the heart; each harder one clears no more organs and keeps no more health', async () => {
    // (until 2026-12-28 this was measured at first tries alone: Easy won all eleven, Normal six and Hard five. With IgA
    // and interferon a fifth weaker and nodes worn a fifth more by what passes them, the first try at the heart is lost
    // on Normal and on Hard, so a career of first tries says nothing of them. A lost run pays gold for its waves, and
    // the next try spends it first, as a player does. Measured this way the numbers before that day gave Easy 11
    // organs, Normal 10 and Hard 5; those of that morning 11, 10 and 2. Since later that day a kill pays 35% less
    // energy, every boss has 35% more health and so have the first three organs' pathogens: Easy 8, the skin lost at
    // each of its three tries, and Normal, Hard and Brutal none, the heart lost at each of theirs. Since 2026-12-29 the
    // skin's wounds move from one end of their stretch to the other between waves, as the owner asked, and Easy wins
    // the skin, the knee and the eye too: all eleven at first tries, 205 health kept on the vessels laid out anew that
    // day. On the released vessels the new wounds alone gave 11 organs and 202 health, the old ones 8 and 149)
    const runs: ReturnType<typeof careerRun>[] = [];
    for (const mode of DIFFICULTIES) { runs.push(careerRun(blindBuild, sensibleSend, { mode, pairs: true, tries: TRIES })); // (played for combinations, as the game now asks)
      await breathe(); }
    const cleared = runs.map((r) => r.filter((x) => x.phase === 'victory').length), kept = runs.map((r) => r.filter((x) => x.phase === 'victory').reduce((a, x) => a + x.hp[x.hp.length - 1], 0));
    const again = (r: ReturnType<typeof careerRun>) => r.filter((x) => x.tries > 1).map((x) => `${LEVELS[x.level].id} ${x.phase === 'victory' ? `won at try ${x.tries}` : 'lost three times'}`).join(', ') || 'each at its first try';
    console.log('difficulty careers:', DIFFICULTIES.map((d, i) => `${d} ${cleared[i]} organs, ${kept[i]} health (${again(runs[i])})`).join('; '));
    const skin = LEVELS.findIndex((l) => l.id === 'skin');
    expect(cleared[0]).toBeGreaterThanOrEqual(skin); // Easy: every organ before the skin (all eleven until later on 2026-12-28, and again since 2026-12-29)
    for (let i = 1; i < runs.length; i++) { expect(cleared[i]).toBeLessThanOrEqual(cleared[i - 1]); if (cleared[i] === cleared[i - 1]) expect(kept[i]).toBeLessThanOrEqual(kept[i - 1]); }
    // on Easy the first try wins the first eight organs in a row (all eleven until 2026-12-28; the skin took its three tries that morning and was lost at each from later that day until 2026-12-29, when its wounds began to move farther: all eleven again)
    const firstRetry = runs[0].findIndex((x) => x.tries > 1); expect(firstRetry < 0 ? LEVELS.length : firstRetry).toBeGreaterThanOrEqual(skin);
    // on Normal, Hard and Brutal the heart is lost at each of its three tries, and the career ends there (until later on
    // 2026-12-28 Normal cleared at least nine organs and Hard at least one, the heart at the second try on both)
    for (const r of runs.slice(1)) { expect(r.length).toBe(1); expect(r[0].phase).toBe('defeat'); expect(r[0].tries).toBe(TRIES); }
  }, 120000);
  it('one organ is on a cliff since 2026-12-29 (two from 2026-12-28): with the career\'s upgrades (on Easy, within the three tries an organ has) every organ the career wins is still won with 5% less or 5% more starting energy, and every one but the lungs with 10% less and with 10% more; the lungs are lost with either, and a 5% step between two wins can cost most of an organ\'s health (from 2026-12-28 until the vessels were laid out anew the lungs and the kidney were lost with 10% more and won with 10% less; until later on 2026-12-28 no organ was on a cliff: each was won from 10% less to 10% more but for the skin at 10% less, and such a step cost at most three quarters of its health)', async () => {
    const career = careerRun(blindBuild, sensibleSend, { mode: 'easy', pairs: true, tries: TRIES }); await breathe();
    // (all eleven organs until later on 2026-12-28: a kill then paid 35% less energy and the first three organs'
    // pathogens had 35% more health, and the career ended at the skin, lost at each of its three tries. All eleven again
    // since 2026-12-29, each at its first try: the skin's wounds move from one end of their stretch to the other
    // between waves, as the owner asked, and this career wins the skin with them, on the released vessels too)
    const won = career.filter((r) => r.phase === 'victory');
    expect(won.length).toBe(LEVELS.length); for (const r of career) expect(r.tries, LEVELS[r.level].id).toBe(1);
    for (const r of won) {
      const L = LEVELS[r.level], keep = L.startEnergy, kept: (number | null)[] = [];
      for (const k of [0.9, 0.95, 1, 1.05, 1.1]) {
        L.startEnergy = Math.round(keep * k);
        // (the lungs with a tenth more energy: this player spends it on another node first and is overrun; and since
        // their vessels were laid out anew on 2026-12-29 with a tenth less too: 11, 11 and 9 of 20 kept at the other
        // three, where the released lungs kept 12 at each of the other four. The kidney, lost with a tenth more on its
        // released vessels (10, 19, 4 and 8 kept at the other four), is won at all five on the new ones, narrowly: 7, 7,
        // 7, 7 and 2 of 20. The 48 simulated players win the lungs as often as they did, 73%, and the kidney 98% for
        // 93%. Until later on 2026-12-28 the one exception was the skin with a tenth less.)
        const frail = L.id === 'lungs' && (k === 0.9 || k === 1.1);
        try { const g = playPairs(newGame(r.level, r.perks)).s; if (!frail) expect(g.phase, `${L.id} at ×${k}`).toBe('victory'); kept.push(g.phase === 'victory' ? g.heartHp : null); } finally { L.startEnergy = keep; }
        await breathe();
      }
      console.log(`cliff: ${L.id} of ${L.hp}: ${kept.map((x) => x ?? 'lost').join(', ')}`);
      // (half until 2026-12-27: with the weaker Immune Net and dearer crowding the stomach swings by 16 of 28, won each time.
      // Three fifths until 2026-12-28: with the weaker IgA the kidney keeps 19, 19, 5, 19 and 19 of 20, won each time.
      // Three quarters until later that day: the stomach now keeps 6, 4, 28, 16 and 17 of 28, the heart 9, 20, 20, 11 and 5 of 20.
      // On the vessels laid out anew on 2026-12-29 the stomach, which was left as it lay, keeps the same, and the heart 10, 15, 20, 17 and 17)
      for (let i = 1; i < kept.length; i++) { const a = kept[i - 1], b = kept[i]; if (a !== null && b !== null) expect(Math.abs(b - a), `${L.id}: ${kept.join(', ')}`).toBeLessThanOrEqual(L.hp * 0.9); }
    }
  }, 360000); // (240 s until 2026-12-29: the career now wins the skin, the knee and the eye too, fifteen more games)
  // (Until 2026-12-29 this asked that buying keep no more health than building at all: 352 against 362 then. With the
  // vessels laid out anew the two are level on the lungs, the one organ where they differ: 363 against 360, and over
  // the lungs as they lie and seven copies in which every vessel begins up to 12 px nearer or farther a mean of 359.4
  // against 359.0, where the released lungs gave 353.8 against 360.9. Both win the same three organs. What decides it
  // is the lungs' fifth wave: with three cells bought the career can pay for three nodes before it, and on the new map
  // the game's own defender gives the third to the right upper vessel, where on the old one it did not and the wave
  // took 9 of the lungs' 20. A tie, not a gain: so the test asks that buying win no more organs and keep at most 5
  // health more over the career.)
  it('spending energy on NO when low instead of on nodes does no better than building: it wins no more organs and keeps at most a few health more', async () => {
    const score = (r: ReturnType<typeof careerRun>) => r.filter((x) => x.phase === 'victory').reduce((a, x) => a + 100 + x.hp[x.hp.length - 1], 0);
    const won = (r: ReturnType<typeof careerRun>) => r.filter((x) => x.phase === 'victory').length;
    const builder = careerRun(blindBuild, sensibleSend, { mode: 'easy' }), base = score(builder); await breathe();
    const spender = careerRun(blindBuild, sensibleSend, { spend: true, mode: 'easy' }), spent = score(spender);
    console.log('energy spent on extras:', base, 'building only;', spent, 'buying extras', `(${spender.map((x) => `${LEVELS[x.level].id} ${x.bought.filter((b) => b === 'cell' || b === 'NO').length}`).join(', ')})`);
    expect(won(spender)).toBeLessThanOrEqual(won(builder));
    expect(spent).toBeLessThanOrEqual(base + 5);
  }, 120000);

  // (not the heart, the gentle tutorial organ: with every upgrade its free starting nodes level up and hold it alone)
  it('never building loses every organ but the heart, even with every upgrade', () => {
    for (let i = 1; i < LEVELS.length; i++) expect(play(noBuild, sensibleSend, 3, i, ALL_PERKS).s.phase, LEVELS[i].id).toBe('defeat');
  });
  it('no wave sends all its pathogens up one vessel (every organ, every difficulty, endless stages too)', () => {
    try {
      LEVELS.forEach((L, li) => {
        map.loadLevel(li);
        if (map.ENTRY_IDS.length < 2) return;
        for (const mode of Object.keys(CONFIG.difficulty) as (keyof typeof CONFIG.difficulty)[]) for (const stage of [0, 1, 3]) for (let n = 1; n <= L.waves.length; n++) {
          const entries = new Set(waveSpawns(n, li, stage, mode).map((x) => map.entryOf(x.vessel)));
          expect(entries.size, `${L.id} wave ${n}, ${mode}, stage ${stage}`).toBeGreaterThan(1);
        }
      });
    } finally { map.loadLevel(0); }
  });
});



describe('Defend the Heart: organ levels', () => {
  it('there are eleven organs, each with its own map, waves and a full set of build sites', () => {
    expect(LEVELS.map((l) => l.id)).toEqual(['heart', 'lungs', 'liver', 'kidney', 'spleen', 'marrow', 'stomach', 'lymphnode', 'skin', 'knee', 'eye']);
    for (let i = 0; i < LEVELS.length; i++) {
      const s = newGame(i);
      expect(s.level).toBe(i);
      expect(s.heartHp).toBe(LEVELS[i].hp);
      expect(totalWaves(s)).toBe(LEVELS[i].waves.length);
      expect(M.ENTRY_IDS).toEqual(LEVELS[i].map.vessels.map((v) => v.id));
      // one free IgM on every vessel, on its shared stem if it forks (one on each branch where the stem has no site:
      // the marrow's lower-right fork starts under the small map, which no site sits beneath)
      const stemless = (e: string) => M.routesOf(e).length > 1 && !M.SITES.some((x) => x.stem && x.index >= 0 && M.entryOf(x.vessel) === e);
      expect(s.nodes.length).toBe(M.ENTRY_IDS.reduce((a, e) => a + (stemless(e) ? M.routesOf(e).length : 1), 0));
      expect(s.nodes.every((n) => n.type === 'igm')).toBe(true);
      expect(new Set(s.nodes.map((n) => M.entryOf(n.vessel))).size).toBe(M.ENTRY_IDS.length);
      // every route has at least two sites guarding it (its own, or its fork's shared stem)
      for (const r of M.VESSEL_IDS) expect(guarding(r).length).toBeGreaterThanOrEqual(2);
      // every wave group names an entry vessel of this organ, and every entry is used by some wave
      const used = new Set<string>();
      for (const w of LEVELS[i].waves) for (const g of w.groups) { expect(M.ENTRY_IDS).toContain(g.vessel); used.add(g.vessel); }
      expect([...used].sort()).toEqual([...M.ENTRY_IDS].sort());
      // sites stay on the map and off the organ
      for (const x of M.SITES) { expect(map.organClearance(x)).toBeGreaterThan(CONFIG.placement.clear.organ); expect(x.x).toBeGreaterThan(40); expect(x.y).toBeLessThan(M.H - 40); expect(x.x).toBeLessThan(M.W - 40); expect(x.y).toBeGreaterThan(40); }
    }
  });

  it('every site has a readable position label', () => {
    LEVELS.forEach((_, i) => {
      newGame(i);
      for (const x of M.SITES) expect(M.siteLabel(x), x.id).toMatch(/^place \d+ of \d+, (far out|midway|near the organ)$/);
    });
  });

  it('build sites: at least four guarding each heart route, and two to four on the branches of the networks', () => {
    const atLeast = [4, 2, 2, 2, 2, 2, 3, 2, 2, 2, 2]; // a branch shares its stem's sites with its sibling
    LEVELS.forEach((_, i) => {
      newGame(i);
      for (const r of M.VESSEL_IDS) {
        const n = guarding(r).length;
        expect(n, `${LEVELS[i].id} ${r}`).toBeGreaterThanOrEqual(atLeast[i]);
      }
    });
  });

  it('S. aureus comes in every organ; each organ uses only its own species', () => {
    const own: BacteriumType[][] = [['saureus'], ['saureus', 'spneumo', 'kpneumo'], ['saureus', 'ecoli', 'kpneumo'], ['saureus', 'ecoli'], ['saureus', 'spneumo', 'nmening', 'kpneumo'], ['saureus', 'mtb', 'ecoli'], ['saureus', 'hpylori', 'salmonella'], ['saureus', 'spyogenes', 'ecoli'], ['saureus', 'spyogenes', 'paeruginosa'], ['saureus', 'spyogenes', 'paeruginosa', 'salmonella'], ['saureus', 'chlamydia', 'paeruginosa']];
    LEVELS.forEach((l, i) => {
      const kinds = new Set(l.waves.flatMap((w) => w.groups.map((g) => g.type)).filter((x) => CONFIG.pathogens[x].taxon && !CONFIG.pathogens[x].boss));
      expect([...kinds].sort()).toEqual([...own[i]].sort());
    });
  });

  it('every organ but the heart (the gentle first one) is a network of forking vessels, up to 12 routes', () => {
    const expected = [[4, 4, 0], [5, 10, 5], [6, 12, 6], [5, 10, 5], [6, 11, 5], [6, 10, 4], [7, 12, 5], [7, 12, 5], [6, 10, 4], [5, 10, 5], [5, 10, 5]]; // entries, routes, forks
    LEVELS.forEach((_, i) => {
      newGame(i);
      const forks = M.ENTRY_IDS.filter((e) => M.routesOf(e).length === 2).length;
      expect([M.ENTRY_IDS.length, M.VESSEL_IDS.length, forks]).toEqual(expected[i]);
    });
  });

  it('every route ends at its organ, and routes of different vessels keep apart', () => {
    LEVELS.forEach((_, i) => {
      newGame(i);
      for (const r of M.VESSEL_IDS) {
        const pts = M.VESSELS[r].pts;
        // the heart's outline is not the map ellipse, so it gets more slack
        expect(map.organClearance(pts[pts.length - 1])).toBeLessThan(i === 0 ? 60 : 20);
        for (const o of M.VESSEL_IDS) {
          if (M.entryOf(o) === M.entryOf(r)) continue;
          // away from the organ (where every vessel converges), vessels stay at least 40 apart
          for (let d = 0; d < M.VESSELS[r].length; d += 10) {
            const q = M.pointAt(M.VESSELS[r], d);
            if (map.organClearance(q) < 60) continue;
            expect(map.nearestOnVessel(M.VESSELS[o], q).d).toBeGreaterThan(40);
          }
        }
      }
    });
  });

  it('lungs: on each inhale the blood surges and pathogens move faster', () => {
    const s = newGame(1); const r = M.routesOf('left')[0]; go(s, r); quiet(s); s.cells = [];
    const sg = LEVELS[1].surge!;
    const p = mk(s, 'saureus', r, 50);
    s.waveTime = 0.5; const a = p.s; step(s, 0.1); const calm = p.s - a;
    expect(surging(s)).toBe(false);
    // how long until the next breath, for the note by the lungs: it counts down, and is 0 while they inhale
    s.waveTime = 0; const first = nextBreath(s);
    s.waveTime = 1; expect(nextBreath(s)).toBeCloseTo(first - 1);
    s.waveTime = first; expect(nextBreath(s)).toBe(0); expect(surging(s)).toBe(true);
    s.waveTime = sg.every - sg.length + 0.2; const b = p.s; step(s, 0.1); const surge = p.s - b;
    expect(surge / calm).toBeCloseTo(sg.factor, 1);
  });

  it('Neisseria meningitidis cannot be slowed by IgA', () => {
    expect(CONFIG.pathogens.nmening.slowImmune).toBe(true);
    const s = newGame(0); go(s, 'left'); quiet(s); s.cells = [];
    const p = mk(s, 'nmening', 'left', 0);
    const site = M.SITES.find((x) => x.vessel === 'left')!;
    s.nodes = [{ id: 999, site: site.id, vessel: 'left', type: 'iga', cd: 0, flash: 0, targets: [], wavesFought: 0 }];
    let best = 0, bd = Infinity;
    for (let d = 0; d < M.VESSELS.left.length; d += 4) { p.s = d; const dd = dist(pathogenPos(p), site); if (dd < bd) { bd = dd; best = d; } }
    p.s = best; p.hp = 1e6; p.maxHp = 1e6;
    const sp = CONFIG.pathogens.nmening.speed; CONFIG.pathogens.nmening.speed = 0;
    tick(s, 1.5);
    CONFIG.pathogens.nmening.speed = sp;
    expect(p.hp).toBeLessThan(p.maxHp);
    expect(p.slow).toBe(1);
  });

  it('a cell cannot be sent up a vessel from another organ', () => {
    const s = newGame(3); startWave(s);
    expect(sendUnit(s, 'white', 'portal')).toBe(false);
    expect(s.cells).toEqual([]);
  });


  it('liver: regains health after a cleared wave, never above full', () => {
    const s = newGame(2); s.heartHp = 10; go(s, 'portal'); quiet(s); finishWave(s);
    expect(s.phase).toBe('prep');
    expect(s.heartHp).toBe(10 + LEVELS[2].regenPerWave!);
    const t = newGame(2); go(t, 'portal'); quiet(t); finishWave(t);
    expect(t.heartHp).toBe(LEVELS[2].hp);
  });

  it('kidney: pathogens are slowed on the filtered last stretch of a vessel', () => {
    const s = newGame(3); go(s, M.routesOf('left')[0]); quiet(s); s.cells = [];
    const r = M.routesOf('lower')[0], L = M.VESSELS[r].length;
    const far = mk(s, 'virus', r, 40), near = mk(s, 'virus', r, L * 0.9);
    expect(filtered(s, far)).toBe(false); expect(filtered(s, near)).toBe(true);
    const a = far.s, b = near.s; step(s, 0.05);
    expect((near.s - b) / (far.s - a)).toBeCloseTo(LEVELS[3].filtration!.factor, 2);
  });


});

describe('Defend the Heart: bosses', () => {
  const lastWave = (i: number) => LEVELS[i].waves[LEVELS[i].waves.length - 1];
  it('every organ ends with a boss wave holding exactly one boss, different for each organ', () => {
    const bosses = LEVELS.map((l, i) => {
      const b = lastWave(i).groups.filter((g) => CONFIG.pathogens[g.type].boss);
      expect(b.length).toBe(1); expect(b[0].count).toBe(1);
      for (const w of l.waves.slice(0, -1)) for (const g of w.groups) expect(CONFIG.pathogens[g.type].boss).toBeFalsy();
      return b[0].type;
    });
    expect(new Set(bosses).size).toBe(LEVELS.length);
  });

  function bossOn(level: number) {
    const s = newGame(level); s.wave = LEVELS[level].waves.length;
    const g = lastWave(level).groups.find((x) => CONFIG.pathogens[x.type].boss)!;
    go(s, M.VESSEL_IDS.find((v) => v !== g.vessel)!); s.nodes = []; s.cells = [];
    s.spawns = s.spawns.filter((x) => x.type === g.type);
    tick(s, 2.5);
    const b = s.pathogens.find((p) => p.hp > 0 && CONFIG.pathogens[p.type].boss)!;
    expect(b).toBeTruthy();
    return { s, b };
  }

  it('heart: the staph colony bursts into bacteria', () => {
    const { s, b } = bossOn(0);
    hurt(s, b, 9999);
    expect(s.pathogens.filter((p) => p.type === 'saureus' && p.hp > 0).length).toBe(CONFIG.pathogens.colony.splitInto!.count);
  });

  it('lungs: the mother virus sheds new viruses as it travels', () => {
    const { s } = bossOn(1);
    tick(s, 6);
    expect(s.pathogens.filter((p) => p.type === 'virus').length).toBeGreaterThanOrEqual(2);
  });

  it('the meningococcus (a boss now met in endless) cannot be slowed by IgA', () => {
    expect(CONFIG.pathogens.meningo.slowImmune).toBe(true);
  });

  it('liver: the hepatitis giant heals over time', () => {
    const { s, b } = bossOn(2);
    b.hp = 100; tick(s, 2);
    expect(b.hp).toBeGreaterThan(100 + CONFIG.pathogens.hepatitis.regen! * 1.8);
  });

  it('kidney: the sepsis hijacker infects white cells and keeps going', () => {
    const { s, b } = bossOn(3);
    s.cells = [0, 1].map((i) => ({ id: 900 + i, kind: 'white' as const, vessel: b.vessel, s: b.s + 4 + i * 2, hp: 60, maxHp: 60, hit: 0, side: 0, infected: false }));
    tick(s, 0.2);
    expect(s.cells.every((c) => c.infected)).toBe(true);
    expect(b.hp).toBeGreaterThan(0);
    expect(s.pathogens.filter((p) => p.type === 'infected').length).toBe(2);
  });
});

describe('Defend the Heart: forking vessels', () => {
  // The heart, with its left vessel forking into an upper (A) and lower (B) branch on the way in.
  const ORIG = LEVELS[0];
  const FIXTURE: LevelDef = {
    ...ORIG, startingNodes: [],
    map: {
      ...ORIG.map,
      vessels: [
        { id: 'left', name: 'Left vessel', label: 'Left', pts: [{ x: -40, y: 500 }, { x: 170, y: 500 }, { x: 330, y: 460 }],
          fork: { branches: [
            { id: 'leftA', name: 'Left upper branch', label: 'Left upper', pts: [{ x: 460, y: 360 }, { x: 600, y: 380 }, { x: 700, y: 430 }] },
            { id: 'leftB', name: 'Left lower branch', label: 'Left lower', pts: [{ x: 470, y: 600 }, { x: 610, y: 590 }, { x: 710, y: 530 }] },
          ] } },
        ...ORIG.map.vessels.slice(1),
      ],
    },
  };
  const fixtureGame = () => newGame(0);
  beforeEach(() => { LEVELS[0] = FIXTURE; map.loadLevel(0); });
  afterEach(() => { LEVELS[0] = ORIG; map.loadLevel(0); });
  const undecided = (p: Pathogen) => Object.assign(p, { committed: false });
  const decided = (p: Pathogen) => Object.assign(p, { committed: true });

  it('a forked vessel becomes two routes sharing an identical stem', () => {
    expect(M.VESSEL_IDS).toEqual(['leftA', 'leftB', 'right', 'lower', 'upper']);
    expect(M.ENTRY_IDS).toEqual(['left', 'right', 'lower', 'upper']);
    expect(M.entryOf('leftB')).toBe('left');
    expect(M.routesOf('left')).toEqual(['leftA', 'leftB']);
    const f = M.forkAt('leftA'); expect(f).toBe(M.forkAt('leftB')); expect(f).toBeGreaterThan(300);
    for (const d of [0, f / 2, f - 1]) expect(dist(M.pointAt(M.VESSELS.leftA, d), M.pointAt(M.VESSELS.leftB, d))).toBeLessThan(0.01);
    expect(M.forkAt('right')).toBe(Infinity);
  });

  it('waves name the entry vessel; its pathogens spawn undecided on the stem', () => {
    const s = fixtureGame(); startWave(s); tick(s, 1.5);
    const p = s.pathogens.find((x) => M.entryOf(x.vessel) === 'left')!;
    expect(p).toBeTruthy(); expect(p.committed).toBe(false); expect(p.vessel).toBe('leftA');
  });

  it('with neither branch open they alternate, starting with A', () => {
    const s = fixtureGame(); startWave(s); quiet(s); mk(s, 'saureus', 'upper', 0); const f = M.forkAt('leftA');
    const ps = [0, 1, 2].map((i) => undecided(mk(s, 'virus', 'leftA', f - 1 - i * 0.5))); tick(s, 0.3);
    expect(ps.map((p) => p.vessel)).toEqual(['leftA', 'leftB', 'leftA']);
  });

  it('a stem site guards both branches; a branch site only its own', () => {
    const s = fixtureGame();
    const stem = M.SITES.find((x) => x.stem && M.entryOf(x.vessel) === 'left')!;
    const branchB = M.SITES.find((x) => !x.stem && x.vessel === 'leftB')!;
    expect(stem).toBeTruthy(); expect(branchB).toBeTruthy();
    const onA = decided(mk(s, 'virus', 'leftA', M.forkAt('leftA') + 30));
    const onStem = undecided(mk(s, 'virus', 'leftA', M.forkAt('leftA') - 30));
    expect(covers(stem.vessel, onA, true)).toBe(true);
    expect(covers(branchB.vessel, onA)).toBe(false);
    expect(covers(branchB.vessel, onStem)).toBe(true);
    expect(covers('right', onStem)).toBe(false);
  });

  it('stem sites are not duplicated across the two routes, and only the forked vessel has stem sites', () => {
    const stems = M.SITES.filter((x) => x.stem);
    expect(stems.length).toBeGreaterThan(0);
    expect(stems.every((x) => M.entryOf(x.vessel) === 'left' && x.vessel === 'leftA')).toBe(true);
    expect(new Set(M.SITES.map((x) => x.id)).size).toBe(M.SITES.length);
  });

  it('cells on a branch engage undecided pathogens up the stem', () => {
    const s = fixtureGame(); startWave(s); quiet(s); mk(s, 'saureus', 'upper', 0).hp = 1e9; sendUnit(s, 'white', 'leftB');
    const p = undecided(mk(s, 'saureus', 'leftA', M.forkAt('leftA') - 15)); const hp = p.hp;
    const speed = CONFIG.pathogens.saureus.speed; CONFIG.pathogens.saureus.speed = 0;
    tick(s, 12); CONFIG.pathogens.saureus.speed = speed;
    expect(p.hp).toBeLessThan(hp);
  });

  it('an infected cell made on the stem is undecided and chooses at the fork', () => {
    const s = fixtureGame(); startWave(s); quiet(s); s.nodes = []; mk(s, 'saureus', 'upper', 0); sendUnit(s, 'white', 'leftB');
    const c = s.cells[0]; c.s = M.forkAt('leftB') - 30;
    infect(s, c, mk(s, 'hijacker', 'leftB', c.s));
    const e = s.pathogens.find((x) => x.type === 'infected')!;
    expect(e.committed).toBe(false); expect(M.entryOf(e.vessel)).toBe('left');
    tick(s, 2); expect(e.vessel).toBe('leftA');
  });

  it('a split or shed pathogen from a parent just past the fork stays on its branch', () => {
    const s = fixtureGame(); startWave(s); quiet(s);
    const b = decided(mk(s, 'colony', 'leftB', M.forkAt('leftB') + 4)); hurt(s, b, 9999);
    const kids = s.pathogens.filter((p) => p.type === 'saureus' && p.hp > 0);
    expect(kids.length).toBe(3); expect(kids.every((k) => k.vessel === 'leftB' && k.committed)).toBe(true);
    const t2 = fixtureGame(); startWave(t2); quiet(t2); mk(t2, 'saureus', 'upper', 0);
    const f = decided(mk(t2, 'flu', 'leftB', M.forkAt('leftB') + 3)); f.shedT = 0.01;
    const speed = CONFIG.pathogens.flu.speed; CONFIG.pathogens.flu.speed = 0; step(t2, 1 / 30); CONFIG.pathogens.flu.speed = speed;
    const v = t2.pathogens.find((p) => p.type === 'virus')!;
    expect(v).toBeTruthy(); expect(v.vessel).toBe('leftB'); expect(v.committed).toBe(true);
  });

  it('a split or shed pathogen on the stem is undecided and chooses at the fork', () => {
    const s = fixtureGame(); startWave(s); quiet(s); s.nodes = []; mk(s, 'saureus', 'upper', 0);
    const b = undecided(mk(s, 'colony', 'leftA', M.forkAt('leftA') - 60)); hurt(s, b, 9999);
    const kids = s.pathogens.filter((p) => p.type === 'saureus' && p.vessel !== 'upper' && p.hp > 0);
    expect(kids.every((k) => !k.committed)).toBe(true);
    const f = undecided(mk(s, 'flu', 'leftA', M.forkAt('leftA') - 40)); f.shedT = 0.01; step(s, 1 / 30);
    const v = s.pathogens.find((p) => p.type === 'virus')!;
    expect(v.committed).toBe(false);
    tick(s, 3); expect(v.committed).toBe(true); expect(M.routesOf('left')).toContain(v.vessel);
  });

  it('a split pathogen made on a branch stays on that branch', () => {
    const s = fixtureGame(); startWave(s); quiet(s);
    const b = decided(mk(s, 'colony', 'leftB', M.forkAt('leftB') + 60)); hurt(s, b, 9999);
    const kids = s.pathogens.filter((p) => p.type === 'saureus' && p.hp > 0);
    expect(kids.length).toBe(3); expect(kids.every((k) => k.vessel === 'leftB' && k.committed)).toBe(true);
  });

  it('clicking the shared stem picks the open route, else branch A', () => {
    expect(M.routeAtStem('left', 'leftB')).toBe('leftB'); expect(M.routeAtStem('left', 'right')).toBe('leftA'); expect(M.routeAtStem('left', null)).toBe('leftA');
  });
});

describe('Defend the Heart: keys for the vessels', () => {
  it('every organ has at most 12 routes, so every route has a key', () => {
    for (let i = 0; i < LEVELS.length; i++) { newGame(i); expect(M.VESSEL_IDS.length, LEVELS[i].id).toBeLessThanOrEqual(ROUTE_KEYS.length); }
  });
});

describe('Defend the Heart: upgrades in play', () => {
  const perks = (over: Partial<Perks>): Perks => ({ ...NO_PERKS, ...over, dmg: { ...NO_PERKS.dmg, ...(over.dmg ?? {}) } });
  function hitOnce(s: State, type: NodeType, target: PathogenType, targets?: BacteriumType[]) {
    s.nodes = []; s.energy = 999;
    const site = M.SITES.find((x) => x.vessel === 'left' && x.index === 1)!;
    expect(placeNode(s, site.id, type, targets)).toBe(true);
    go(s, 'right'); quiet(s); mk(s, 'saureus', 'upper', 0);
    const p = mk(s, target, 'left', 0);
    let sNear = 0, dmin = Infinity;
    for (let d = 0; d < M.VESSELS.left.length; d += 4) { p.s = d; const dd = dist(pathogenPos(p), site); if (dd < dmin) { dmin = dd; sNear = d; } }
    p.s = sNear; p.hp = p.maxHp = 1000;
    const speed = CONFIG.pathogens[target].speed; CONFIG.pathogens[target].speed = 0;
    let n = 0; while (p.hp === 1000 && n++ < 300) step(s, 1 / 30);
    CONFIG.pathogens[target].speed = speed;
    return 1000 - p.hp;
  }

  it('a new game has no upgrades: S. aureus is the only IgG target', () => {
    const s = newGame(0); const site = M.SITES.find((x) => !nodeAt(s, x.id))!;
    expect(s.perks).toEqual(NO_PERKS);
    expect(buildCheck(s, site.id, 'igg', ['ecoli']).reason).toBe('Borrow this target for this organ first.');
    expect(buildCheck(s, site.id, 'igg', ['saureus']).ok).toBe(true);
  });
  it('a damage upgrade raises that node type\'s hits (six levels: +30%)', () => {
    expect(hitOnce(newGame(0, perks({ dmg: { igm: 1.3 } as Perks['dmg'] })), 'igm', 'ecoli')).toBeCloseTo(13);
    expect(hitOnce(newGame(0, perks({ dmg: { igm: 1.3 } as Perks['dmg'] })), 'iga', 'ecoli')).toBeCloseTo(4.2);
  });
  it('an IgG node aims at one target, and hits only that species hard', () => {
    const n = newGame(0), site = M.SITES.find((x) => !nodeAt(n, x.id))!;
    expect(buildCheck(n, site.id, 'igg', ['saureus', 'ecoli']).reason).toBe('An IgG node aims at one target.');
    // E. coli is a Gram− rod: N. meningitidis shares its stain and S. aureus neither, and both take half
    expect(iggMultiplier(['ecoli'], 'ecoli')).toBe(2); expect(iggMultiplier(['ecoli'], 'nmening')).toBe(0.5); expect(iggMultiplier(['ecoli'], 'saureus')).toBe(0.5);
  });
  it('a node placed since the last wave can be cancelled for everything paid; older nodes and the free IgMs cannot', () => {
    const s = newGame(0, perks({ targets: ['saureus', 'ecoli'], cheapFirst: true })); s.energy = 300;
    const [a, b] = M.SITES.filter((x) => !nodeAt(s, x.id));
    placeNode(s, a.id, 'igm'); placeNode(s, b.id, 'igg', ['saureus']); // the first at half price
    retargetNode(s, b.id, ['ecoli']);
    const igm = CONFIG.nodes.igm.cost, igg = CONFIG.nodes.igg.cost;
    expect(s.energy).toBe(300 - igm / 2 - igg - CONFIG.iggRetarget);
    expect(cancelNode(s, b.id)).toBe(igg + CONFIG.iggRetarget); expect(nodeAt(s, b.id)).toBeUndefined();
    expect(cancelNode(s, a.id)).toBe(igm / 2); expect(s.discountUsed).toBe(false); // the discount is back for the next node
    expect(s.energy).toBe(300);
    const free = s.nodes[0]; expect(cancelCheck(s, free.site).ok).toBe(false);
    placeNode(s, a.id, 'igm'); startWave(s); quiet(s); finishWave(s);
    expect(cancelCheck(s, a.id).reason).toBe('Only a node placed since the last wave can be cancelled.');
  });
  it('a cancellable node survives a save and reload', () => {
    const s = newGame(0); const a = M.SITES.find((x) => !nodeAt(s, x.id))!; placeNode(s, a.id, 'igm');
    const r = resumeGame(snapshot(s)); expect(cancelNode(r, a.id)).toBe(CONFIG.nodes.igm.cost);
  });

  it('cheaper first node halves only the first node each build phase', () => {
    const s = newGame(0, perks({ cheapFirst: true })); s.energy = 500;
    const free = M.SITES.filter((x) => !nodeAt(s, x.id));
    const igm = CONFIG.nodes.igm.cost;
    placeNode(s, free[0].id, 'igm'); expect(s.energy).toBe(500 - igm / 2);
    placeNode(s, free[1].id, 'igm'); expect(s.energy).toBe(500 - igm / 2 - igm);
    startWave(s); quiet(s); finishWave(s); const e = s.energy;
    placeNode(s, free[2].id, 'iga'); expect(s.energy).toBe(e - CONFIG.nodes.iga.cost / 2);
  });
  it('extra starting node places one more IgM', () => {
    const a = newGame(0), b = newGame(0, perks({ extraNode: true }));
    expect(b.nodes.length).toBe(a.nodes.length + 1); expect(b.nodes[b.nodes.length - 1].type).toBe('igm');
  });
  it('perksOf(freshCareer()) is NO_PERKS', () => { expect(perksOf(freshCareer())).toEqual(NO_PERKS); });
});

describe('Defend the Heart: game speed', () => {
  it('the speed button steps through ×1, ×1.5 and ×2, then back to ×1 (×1 is what ×2 was until 2026-12-23, so ×2 is the old ×4)', () => {
    expect(SPEEDS).toEqual([1, 1.5, 2]);
    expect([nextSpeed(1), nextSpeed(1.5), nextSpeed(2), nextSpeed(3)]).toEqual([1.5, 2, 1, 1]); // (a saved ×3 falls back to ×1)
    expect(nextSpeed(5)).toBe(1); // an unknown speed falls back to ×1
  });
  it('a frame at each speed moves the game on that many times as far', () => {
    for (const sp of SPEEDS) {
      const s = newGame(0); startWave(s); s.speed = sp;
      const t0 = s.waveTime; advance(s, 1 / 30);
      expect(s.waveTime - t0).toBeCloseTo(sp * PACE / 30, 6);
    }
  });
  it('a long frame at ×2 is split into small steps, never one big leap', () => {
    const s = newGame(0); startWave(s); quiet(s); s.speed = 2;
    const p = mk(s, 'saureus', 'left', 0); const t0 = s.waveTime;
    advance(s, 0.1);
    expect(s.waveTime - t0).toBeCloseTo(0.2 * PACE, 6);
    expect(p.s).toBeCloseTo(CONFIG.pathogens.saureus.speed * (LEVELS[0].handicap.speed ?? 1) * M.pace('left') * 0.2 * PACE, 3);
  });
});

describe('Defend the Heart: repeatable games', () => {
  it('the same game played the same way ends the same, every time', () => {
    const a = play(sensibleBuild, sensibleSend, 3, 1), b = play(sensibleBuild, sensibleSend, 3, 1);
    expect(b.hp).toEqual(a.hp);
    expect(b.s.killed).toBe(a.s.killed);
  });
  it('a different seed can play differently, but the same seed never does', () => {
    const x = newGame(0, NO_PERKS, 7), y = newGame(0, NO_PERKS, 7);
    startWave(x); startWave(y); tick(x, 5); tick(y, 5);
    expect(x.pathogens.map((p) => [p.side, p.wob])).toEqual(y.pathogens.map((p) => [p.side, p.wob]));
  });
});

describe('Defend the Heart: what leaked', () => {
  it('records the health each vessel and each pathogen cost', () => {
    const s = newGame(0); startWave(s); quiet(s);
    mk(s, 'saureus', 'lower', M.VESSELS.lower.length - 0.5); mk(s, 'virus', 'lower', M.VESSELS.lower.length - 1); mk(s, 'virus', 'upper', M.VESSELS.upper.length - 1);
    step(s, 1 / 30);
    expect(s.leaks.byVessel).toEqual({ lower: CONFIG.pathogens.saureus.heartDamage + CONFIG.pathogens.virus.heartDamage, upper: CONFIG.pathogens.virus.heartDamage });
    expect(s.leaks.byType).toEqual({ saureus: CONFIG.pathogens.saureus.heartDamage, virus: 2 * CONFIG.pathogens.virus.heartDamage });
  });
  it('leaks on a fork count against the vessel the player sees enter the map', () => {
    const s = newGame(2); startWave(s); quiet(s);
    const e = M.ENTRY_IDS.find((x) => M.routesOf(x).length === 2)!, r = M.routesOf(e)[1];
    mk(s, 'ecoli', r, M.VESSELS[r].length - 0.2); step(s, 1 / 30);
    expect(Object.keys(s.leaks.byVessel)).toEqual([e]);
  });
  it('the defeat tip says when its IgG target still has to be borrowed', () => {
    const s = newGame(3); s.leaks = { byVessel: { lower: 12 }, byType: { ecoli: 12 } };
    expect(leakSummary(s)!.advice).toMatch(/Borrow the E\. coli target for this organ/);
    const t = newGame(3, { ...NO_PERKS, targets: ['saureus', 'ecoli'] }); t.leaks = s.leaks;
    expect(leakSummary(t)!.advice).not.toMatch(/Unlock/);
  });

  it('the defeat summary names the worst vessel and pathogen and how to counter it', () => {
    const s = newGame(0);
    s.leaks = { byVessel: { lower: 9, left: 3 }, byType: { saureus: 9, virus: 3 } };
    const sum = leakSummary(s)!;
    if (sum.kind !== 'leak') throw new Error('expected a leak');
    expect(sum.vessel).toBe('lower'); expect(sum.type).toBe('saureus'); expect(sum.share).toBeCloseTo(0.75);
    expect(sum.advice).toMatch(/IgG aimed at Staph/);
    s.leaks = { byVessel: { right: 5 }, byType: { virus: 5 } }; expect(leakSummary(s)!.advice).toMatch(/IgA/);
    s.leaks = { byVessel: { right: 5 }, byType: { infected: 5 } }; expect(leakSummary(s)!.advice).toMatch(/hijacker/i);
    s.leaks = { byVessel: {}, byType: {} }; expect(leakSummary(s)).toBeNull();
    // the spleen's remake cost counts too, and can be the main cause
    s.leaks = { byVessel: { left: 2 }, byType: { virus: 2 }, remade: 6 };
    const r = leakSummary(s)!; expect(r.kind).toBe('remake'); expect(r.share).toBeCloseTo(0.75); expect(r.advice).toMatch(/remade/);
    s.leaks = { byVessel: {}, byType: {}, remade: 3 }; expect(leakSummary(s)!.kind).toBe('remake');
    // a boss that is not a virus is not called one
    s.leaks = { byVessel: { left: 8 }, byType: { plasmodium: 8 } }; expect(leakSummary(s)!.advice).not.toMatch(/virus/);
  });
});

describe('Defend the Heart: the bone marrow', () => {
  const MARROW = LEVELS.findIndex((l) => l.id === 'marrow');
  it('the granuloma takes a quarter damage until its wall has taken 40 antibody strikes', () => {
    const s = newGame(MARROW); const r = M.routesOf('topMid')[0]; go(s, r); quiet(s);
    const b = mk(s, 'granuloma', r, 100), wall = CONFIG.pathogens.granuloma.walled!;
    hurt(s, b, 40, true); expect(b.hp).toBe(b.maxHp - 40 * wall.factor);
    hurt(s, b, 40); expect(b.wallHits).toBe(1); // a white cell's steady fighting does not chip it
    for (let i = 1; i < wall.hits; i++) hurt(s, b, 0, true);
    const hp = b.hp; hurt(s, b, 40, true); expect(b.hp).toBe(hp - 40);
  });
  it('a neutrophil breaks the granuloma\'s wall at once and takes half a boss share of its health (TB\'s waxy wall)', () => {
    const s = newGame(MARROW); const r = M.routesOf('topMid')[0]; startWave(s); quiet(s); s.nodes = [];
    const b = mk(s, 'granuloma', r, M.VESSELS[r].length * 0.6); b.slow = 1e-6; b.slowT = 1e9;
    s.energy = 100; buyUnit(s, 'neutrophil'); sendUnit(s, 'neutrophil', r); tick(s, 6);
    expect(b.wallHits).toBe(CONFIG.pathogens.granuloma.walled!.hits);
    expect(b.hp).toBeCloseTo(b.maxHp * (1 - CONFIG.cells.neutrophil.bossShare * CONFIG.cells.neutrophil.tbFactor), 5);
  });
});

describe('Defend the Heart: endless mode', () => {
  it('stage n is organ after organ from the heart, round again after the eye; each stage winds longer and adds sites', () => {
    expect([1, 2, 11, 12, 13].map(stageLevel)).toEqual([0, 1, 10, 0, 1]);
    // (timed lengths: a route's drawn length over the pace along it)
    const lens = [1, 3, 6].map((k) => { newGame(stageLevel(1), NO_PERKS, undefined, k); return [M.VESSELS.left.length / M.pace('left'), M.SITES.length]; });
    expect(lens[1][0]).toBeGreaterThan(lens[0][0] * 1.08); expect(lens[2][0]).toBeGreaterThan(lens[1][0] * 1.1);
    expect(lens[1][1]).toBeGreaterThan(lens[0][1]); expect(lens[2][1]).toBeGreaterThan(lens[1][1]);
    expect(stageMap(100).wind).toBe(CONFIG.endless.maxWind);
  });
  it('a stage\'s waves are its organ\'s own, larger each stage, with bosses at random on some (more as stages go on)', () => {
    const L = LEVELS[0], k = 1 + CONFIG.endless.countGrowth * 4;
    const w = endlessWave(0, 1, 5), base = L.waves[0];
    base.groups.forEach((g, i) => expect(w.groups[i].count).toBe(Math.max(1, Math.round(g.count * k))));
    const bossesIn = (stage: number) => L.waves.slice(0, -1).filter((_, i) => endlessWave(0, i + 1, stage).groups.length > L.waves[i].groups.length).length;
    expect(bossesIn(1)).toBe(CONFIG.endless.bosses); expect(bossesIn(5)).toBeGreaterThan(bossesIn(1));
    // the same stage always brings the same bosses; a wave with one says which, up which vessel, and what it does
    expect(JSON.stringify(endlessWave(3, 2, 7))).toBe(JSON.stringify(endlessWave(3, 2, 7)));
    const withBoss = L.waves.slice(0, -1).map((_, i) => endlessWave(0, i + 1, 1)).find((w, i) => w.groups.length > L.waves[i].groups.length)!;
    const boss = CONFIG.pathogens[withBoss.groups.at(-1)!.type];
    expect(withBoss.hint).toContain(`the ${bossName(withBoss.groups.at(-1)!.type)}, up the`); expect(withBoss.hint).toContain(boss.blurb!);
    // no boss is described as if it were in one organ only
    for (const t of BOSSES) expect(CONFIG.pathogens[t].blurb, t).not.toMatch(/stomach|portal vein/);
  });
  it('a stage ends in victory like an organ; pathogens are tougher each stage', () => {
    const s = newGame(0, NO_PERKS, undefined, 3);
    for (let w = 1; w <= LEVELS[0].waves.length; w++) { startWave(s); quiet(s); finishWave(s); }
    expect(s.phase).toBe('victory');
    const t = newGame(0, NO_PERKS, undefined, 3); startWave(t); tick(t, 4);
    const p = t.pathogens[0]; expect(p.maxHp).toBe(Math.round(CONFIG.pathogens[p.type].hp * (LEVELS[0].handicap.hp ?? 1) * (1 + CONFIG.endless.hpGrowth * 2) * CONFIG.difficulty.normal.hp * (LEVELS[0].toughness ?? 1) * CONFIG.waveLength.hp));
  });
  it('with the upgrades an Easy career has at the stomach, endless runs on Easy on three seeds clear at least four stages (the middle one), and end; on Normal the same research clears the first stage and no more than on Easy', { timeout: 300000 }, async () => {
    // (it gives way between stages: 46 s in one piece kept its worker from answering the test runner, which on a busy
    // machine ended the whole run with "Timeout calling onTaskUpdate" although every test had passed)
    const pause = () => new Promise((r) => setTimeout(r, 0));
    // the research a career has when it reaches the stomach, within the three tries an organ has. (Until 2026-12-28
    // this was the last research of a Normal career of first tries, which ended at the stomach; that morning, of a
    // Normal career within its three tries: such runs cleared 4, 4 and 4 stages on Normal. Since later that day a kill
    // pays 35% less energy and the first three organs' pathogens have 35% more health: no career on Normal gets past
    // the heart, so the research is an Easy career's and the runs are on Easy, where they clear 4, 6 and 8 stages. On
    // Normal with the same research they clear one each and fall on the second, the lungs; without research no stage
    // is cleared, before that day or since.)
    const perks = careerRun(blindBuild, sensibleSend, { mode: 'easy', pairs: true, tries: TRIES }).find((r) => LEVELS[r.level].id === 'stomach')!.perks;
    await pause();
    const stagesCleared = async (p: Perks, seed: number | undefined) => {
      let stage = 1, s = newGame(stageLevel(1), p, seed, 1);
      while (stage <= 40) {
        playPairs(s, seed ?? 100);
        if (s.phase !== 'victory') break;
        stage++; s = newGame(stageLevel(stage), p, seed === undefined ? undefined : seed + stage, stage);
        await pause();
      }
      console.log(`endless on ${p.mode}: fell on stage ${stage} (${LEVELS[s.level].id}), ${stage - 1} cleared`);
      expect(stage).toBeLessThanOrEqual(30);
      return stage - 1;
    };
    const cleared: number[] = [], onNormal: number[] = [];
    for (const seed of [undefined, 104729, 209458]) { cleared.push(await stagesCleared(perks, seed)); onNormal.push(await stagesCleared({ ...perks, mode: 'normal' }, seed)); }
    // (eight before IgG was cut to ×2 on its target and ×0.5 on other bacteria, 2026-12-18: the runs then cleared 8, 4 and 4)
    expect([...cleared].sort((a, b) => a - b)[1]).toBeGreaterThanOrEqual(4);
    onNormal.forEach((n, k) => { expect(n).toBeGreaterThanOrEqual(1); expect(n).toBeLessThanOrEqual(cleared[k]); });
  });
  it('an endless stage is saved and continued as that stage', () => {
    const s = newGame(2, NO_PERKS, undefined, 14); s.wave = 3;
    const r = resumeGame(snapshot(s));
    expect([r.endless, r.stage, r.wave, M.SITES.length]).toEqual([true, 14, 3, (newGame(2, NO_PERKS, undefined, 14), M.SITES.length)]);
  });
});

describe('Defend the Heart: the new rules', () => {
  it('every vessel takes as long to cross as half as long again as its corner points; it is drawn straighter, at a slower pace', () => {
    newGame(0);
    for (const v of M.VESSEL_IDS) {
      const ves = M.VESSELS[v]; let corners = 0; for (let i = 1; i < ves.pts.length; i++) corners += dist(ves.pts[i - 1], ves.pts[i]);
      expect(ves.length / M.pace(v) / corners, v).toBeGreaterThan(1.4); expect(ves.length / M.pace(v) / corners, v).toBeLessThan(1.6);
      expect(ves.length / corners, v).toBeLessThan(1.3);
      // and its course is that long: consecutive points STEP apart along it
      let course = 0; for (let d = 4; d <= ves.length; d += 4) course += dist(M.pointAt(ves, d - 4), M.pointAt(ves, d));
      expect(Math.abs(course - ves.length) / ves.length).toBeLessThan(0.02);
    }
  });
  it('every organ has a feature and a slight disadvantage of its own', () => {
    for (const L of LEVELS) { expect(L.feature.length, L.id).toBeGreaterThan(5); expect(L.handicap.text.length, L.id).toBeGreaterThan(10); expect(Object.keys(L.handicap).length, L.id).toBeGreaterThan(1); }
    expect(new Set(LEVELS.map((l) => l.handicap.text)).size).toBe(LEVELS.length);
  });
  it('handicaps change the rules: the liver\'s nodes cost 5 more, the marrow\'s IgE lasts a wave less, the heart\'s pathogens are faster', () => {
    const liver = newGame(2); expect(nodeCost(liver, 'igm')).toBe(CONFIG.nodes.igm.cost + 5);
    const marrow = newGame(5); expect(igeLife(marrow)).toBe((CONFIG.nodes.ige.burnsOutAfter ?? 2) - 1);
    const heart = newGame(0); quiet(heart); heart.phase = 'combat'; const p = mk(heart, 'saureus', 'left', 10);
    tick(heart, 1); expect((p.s - 10) / (CONFIG.pathogens.saureus.speed * M.pace('left'))).toBeCloseTo(1.05, 1);
  });
  it('the difficulty scales pathogen health, group sizes and starting energy', () => {
    const hard = { ...NO_PERKS, mode: 'brutal' as const }, D = CONFIG.difficulty.brutal;
    expect(newGame(1, hard).energy).toBe(Math.round(LEVELS[1].startEnergy * D.energy));
    const n = waveSpawns(4, 1).length, m = waveSpawns(4, 1, 0, 'brutal').length; expect(m).toBeGreaterThan(n); // (past the first waves' cap)
    const s = newGame(1, hard); startWave(s); tick(s, 4);
    const p = s.pathogens[0]; expect(p.maxHp).toBe(Math.round(CONFIG.pathogens[p.type].hp * (1 + CONFIG.levelHpGrowth) * D.hp * (LEVELS[1].handicap.hp ?? 1) * (LEVELS[1].toughness ?? 1) * (LEVELS[1].earlyToughness ?? 1) * CONFIG.waveLength.hp));
  });
  it('no white cell comes free on any organ (one a wave until 2026-12-23); the marrow\'s grows 25% stronger a wave cleared', () => {
    for (let i = 0; i < LEVELS.length; i++) { const s = newGame(i); startWave(s); expect(s.stock.white, LEVELS[i].id).toBe(0); }
    expect([CONFIG.whiteCell.speed, CONFIG.whiteCell.dps]).toEqual([141, 14.7]);
    const MAR = LEVELS.findIndex((l) => l.id === 'marrow');
    for (const w of [1, 3, 5]) { const s = newGame(MAR); s.wave = w; startWave(s); sendUnit(s, 'white', M.VESSEL_IDS[0]); expect(s.cells[0].maxHp).toBe(Math.round(CONFIG.whiteCell.hp * (1 + 0.25 * (w - 1)))); }
    // none is given the next wave either: the one sent was paid for
    const h = newGame(1), e0 = h.energy; startWave(h); sendUnit(h, 'white', M.VESSEL_IDS[0]); expect(h.energy).toBe(e0 - unitPrice(h, 'white')); quiet(h); finishWave(h); startWave(h); expect(h.stock.white).toBe(0);
  });
  it('a jumping virus jumps once, a third of the way in, to a route of another vessel, as far along it', () => {
    const s = newGame(6); quiet(s); s.phase = 'combat';
    const p = mk(s, 'jumper', M.VESSEL_IDS[0], M.alongOwn(M.VESSEL_IDS[0], 0.34)), from = p.vessel;
    p.hp = p.maxHp = 1e6; tick(s, 1);
    expect(p.jumped).toBe(true); expect(M.entryOf(p.vessel)).not.toBe(M.entryOf(from));
    expect(M.ownShare(p.vessel, p.s)).toBeGreaterThan(0.33); expect(M.ownShare(p.vessel, p.s)).toBeLessThan(0.5); // (along the organ's own stretch)
    const v = p.vessel; tick(s, 3); expect(p.vessel).toBe(v); // once only
  });
  it('M. tuberculosis that reaches the organ lodges: 1 health at every wave\'s end until the organ ends', () => {
    const s = newGame(5); startWave(s); quiet(s);
    const v = M.VESSEL_IDS[0], p = mk(s, 'mtb', v, M.VESSELS[v].length - 1); p.hp = 999;
    mk(s, 'saureus', M.VESSEL_IDS[1], 0); // keeps the wave going
    tick(s, 0.2);
    expect(s.lodged.mtb).toBe(1);
    const hp = s.heartHp; quiet(s); finishWave(s); expect(s.heartHp).toBe(hp - 1);
    startWave(s); quiet(s); finishWave(s); expect(s.heartHp).toBe(hp - 2);
  });
  it('in the stomach, H. pylori hits twice as hard and lodges (1 a wave); elsewhere it does neither', () => {
    const s = newGame(6); startWave(s); quiet(s);
    const hp = s.heartHp, p = mk(s, 'hpylori', M.VESSEL_IDS[0], M.VESSELS[M.VESSEL_IDS[0]].length - 1); p.hp = 999;
    mk(s, 'saureus', M.VESSEL_IDS[1], 0); // keeps the wave going
    tick(s, 0.2);
    expect(hp - s.heartHp).toBe(2 * CONFIG.pathogens.hpylori.heartDamage); expect(s.lodged.hpylori).toBe(1);
    const h = s.heartHp; quiet(s); finishWave(s); expect(s.heartHp).toBe(h - 1);
    const o = newGame(0); startWave(o); quiet(o); const q = mk(o, 'hpylori', 'left', M.VESSELS.left.length - 1); q.hp = 999; tick(o, 0.2);
    expect(o.lodged.hpylori).toBeUndefined(); expect(o.heartHp).toBe(LEVELS[0].hp - CONFIG.pathogens.hpylori.heartDamage);
  });
  it('a white cell taken over by a hijacker goes for the nearest lymph node on its vessel and knocks it out for the wave', () => {
    const s = newGame(1); startWave(s); quiet(s);
    const node = s.nodes.find((n) => M.entryOf(n.vessel) === 'left')!, site = siteById(node.site);
    sendUnit(s, 'white', node.vessel); const c = s.cells[0]; c.s = site.at + 60;
    const h = mk(s, 'hijacker', node.vessel, c.s); h.hp = 1;
    s.nodes = s.nodes.filter((n) => n === node); // no other node to shoot it
    node.cd = 999;
    tick(s, 0.1);
    const inf = s.pathogens.find((p) => p.type === 'infected')!; expect(inf.goalSite).toBe(node.site);
    // (another pathogen far off keeps the wave going: the node is out for as long as the wave lasts)
    const far = mk(s, 'saureus', M.VESSEL_IDS.find((v) => M.entryOf(v) !== 'left')!, 0); far.hp = far.maxHp = 1e6; far.slow = 0.001; far.slowT = 999;
    inf.hp = 1e6; tick(s, 6);
    expect(s.phase).toBe('combat'); expect(nodeAt(s, node.site)!.off).toBe(true); expect(inf.hp).toBe(0);
    // itself again as soon as the wave is over (not greyed through the build), and in the next wave
    s.pathogens = []; finishWave(s); expect(nodeAt(s, node.site)!.off).toBe(false);
    startWave(s); expect(nodeAt(s, node.site)!.off).toBe(false);
  });
  it('a pathogen\'s card tells its new tricks: the jump, lodging, double damage in the stomach, the node an infected cell is after', () => {
    const s = newGame(6); startWave(s); quiet(s);
    const j = mk(s, 'jumper', M.VESSEL_IDS[0], 10);
    expect(inspectHtml(s, j)).toContain('leaps once to another vessel');
    const h = mk(s, 'hpylori', M.VESSEL_IDS[0], 10), card = inspectHtml(s, h);
    expect(card).toMatch(/lodges/i); expect(card).toMatch(new RegExp(`<b>${2 * CONFIG.pathogens.hpylori.heartDamage}</b>(<[^>]*>)?organ damage, ×2 here`));
    const t = mk(s, 'mtb', M.VESSEL_IDS[0], 10); expect(inspectHtml(s, t)).toContain('Lodges');
    const inf = mk(s, 'infected', s.nodes[0].vessel, 10); inf.goalSite = s.nodes[0].site;
    expect(inspectHtml(s, inf)).toContain('Going for the lymph node');
    const heart = newGame(0); expect(inspectHtml(heart, mk(heart, 'hpylori', 'left', 10))).not.toContain('Lodges'); // only in the stomach
  });
  it('a boss that comes up every vessel does its share of the boss\'s harm when it gets through', () => {
    const s = newGame(1); startWave(s); quiet(s); const v = M.VESSEL_IDS[0];
    const hp = s.heartHp, b = mk(s, 'flu', v, M.VESSELS[v].length - 0.1); b.hp = 9999; mk(s, 'saureus', M.VESSEL_IDS[1], 0); step(s, 1 / 30);
    expect(hp - s.heartHp).toBe(Math.round(CONFIG.pathogens.flu.heartDamage * CONFIG.bossEveryVessel.hpShare));
  });
  it('the meningococcus has 621 health (every boss 35% more since 2026-12-28: it had 460, itself 15% more than at first); every boss wave\'s bosses carry 60% of their health each', () => {
    expect(CONFIG.pathogens.meningo.hp).toBe(621); expect(CONFIG.bossEveryVessel.hpShare).toBe(0.6);
  });
});

describe('Defend the Heart: the kidney', () => {
  it('pathogens come tougher each wave: health ×(1 + 0.14 × waves before), on top of every organ\'s growth', () => {
    const K = LEVELS.findIndex((l) => l.id === 'kidney');
    for (const w of [1, 3, 5]) {
      const s = newGame(K); s.wave = w; startWave(s); tick(s, 4);
      const p = s.pathogens.find((x) => !CONFIG.pathogens[x.type].boss)!; // as the wave spawns it
      expect(p.maxHp).toBe(Math.round(CONFIG.pathogens[p.type].hp * (1 + CONFIG.waveHpGrowth * (w - 1)) * (1 + LEVELS[K].waveHpGrowth! * (w - 1)) * (1 + CONFIG.levelHpGrowth * K) * CONFIG.difficulty.normal.hp * (LEVELS[K].toughness ?? 1) * (w < CONFIG.capsules.from ? LEVELS[K].earlyToughness ?? 1 : 1) * CONFIG.waveLength.hp));
    }
  });  it('pathogens multiply the longer they live: every 20 s one splits off a copy at half health, twice at most; not bosses or copies', () => {
    const K = LEVELS.findIndex((l) => l.id === 'kidney');
    // as a wave brings them: each ordinary pathogen may split twice, a boss never; other organs, never
    const w = newGame(K); w.wave = 5; startWave(w); tick(w, 6);
    expect(w.pathogens.filter((x) => !CONFIG.pathogens[x.type].boss).every((x) => x.breeds === 2)).toBe(true);
    expect(w.pathogens.filter((x) => CONFIG.pathogens[x.type].boss).every((x) => x.breeds === undefined)).toBe(true);
    const h = newGame(0); startWave(h); tick(h, 6); expect(h.pathogens.every((x) => x.breeds === undefined)).toBe(true);
    // on its way: splits at 20 s and 40 s, the copy at half health and never splitting itself
    const s = newGame(K); quiet(s); s.nodes = []; s.phase = 'combat';
    const sp = CONFIG.pathogens.saureus.speed; CONFIG.pathogens.saureus.speed = 0;
    try {
      const p = mk(s, 'saureus', M.VESSEL_IDS[0], 100); p.hp = p.maxHp = 400; p.breedT = 20; p.breeds = 2;
      const kin = () => s.pathogens.filter((x) => x.type === 'saureus');
      tick(s, 19.5); expect(kin().length).toBe(1);
      tick(s, 1); expect(kin().length).toBe(2);
      expect(kin()[1].maxHp).toBe(200); expect(kin()[1].breeds).toBeUndefined();
      tick(s, 20); expect(kin().length).toBe(3);
      tick(s, 45); expect(kin().length).toBe(3);
    } finally { CONFIG.pathogens.saureus.speed = sp; }
  });
});

describe('Defend the Heart: the skin and the eye', () => {
  const SKIN = LEVELS.findIndex((l) => l.id === 'skin'), EYE = LEVELS.findIndex((l) => l.id === 'eye');
  it('skin: each group comes in through a wound partway along its vessel; bosses still come from the edge', () => {
    newGame(SKIN);
    const sp = waveSpawns(1, SKIN), w = LEVELS[SKIN].wounds!;
    expect(sp.every((x) => x.pos !== undefined && x.pos >= w.from && x.pos <= w.to)).toBe(true);
    expect(waveSpawns(LEVELS[SKIN].waves.length, SKIN).filter((x) => CONFIG.pathogens[x.type].boss).every((x) => x.pos === undefined)).toBe(true);
    const s = newGame(SKIN); startWave(s); tick(s, 1.2 * CONFIG.waveLength.start);
    const p = s.pathogens[0]; expect(p.s).toBeGreaterThan(w.from * M.VESSELS[p.vessel].length * 0.9);
  });
  it('the flesh-eating strep speeds up with every antibody strike, up to its limit', () => {
    const s = newGame(SKIN); go(s, 'topMid'); quiet(s);
    const b = mk(s, 'necrotizer', 'topMid', 50), fz = CONFIG.pathogens.necrotizer.frenzy!;
    hurt(s, b, 1); expect(b.frenzy ?? 1).toBe(1); // a white cell's fighting doesn't
    hurt(s, b, 1, true); expect(b.frenzy).toBeCloseTo(1 + fz.per, 6);
    for (let i = 0; i < 500; i++) hurt(s, b, 0, true);
    expect(b.frenzy).toBe(fz.max);
  });
  it('herpes goes dormant twice at half health, out of reach, and wakes a quarter healed', () => {
    const s = newGame(EYE); const r = M.routesOf('left')[0]; go(s, r); quiet(s); s.nodes = [];
    const b = mk(s, 'herpes', r, 50), dm = CONFIG.pathogens.herpes.dormant!;
    hurt(s, b, b.maxHp * 0.55, true);
    expect(hidden(s, b)).toBe(true); expect(b.dormantUsed).toBe(1);
    const hp = b.hp; tick(s, dm.for + 0.1);
    expect(hidden(s, b)).toBe(false); expect(b.hp).toBeCloseTo(hp + dm.heal * b.maxHp, 5);
    hurt(s, b, b.hp - b.maxHp * 0.4, true); expect(b.dormantUsed).toBe(2); tick(s, dm.for + 0.1);
    hurt(s, b, b.hp - b.maxHp * 0.3, true); expect(hidden(s, b)).toBe(false); // no third time
  });
  it('the eye has no white cells, neutrophils or basophils; a mast cell can still be sent', () => {
    const s = newGame(EYE); startWave(s); s.energy = 999;
    expect(s.stock.white).toBe(0); expect(buyUnit(s, 'white')).toBe(false); expect(buyUnit(s, 'basophil')).toBe(false);
    expect(buyUnit(s, 'mast')).toBe(true); expect(sendUnit(s, 'mast', M.routesOf('left')[0])).toBe(true);
  });
});

describe('Defend the Heart: the lymph node', () => {
  const NODE = LEVELS.findIndex((l) => l.id === 'lymphnode');
  it('every pathogen reaching the node weakens the lymph nodes on its vessel by 10%, down to half; a new wave restores them', () => {
    const s = newGame(NODE); go(s, 'top'); quiet(s); s.cells = [];
    const n = s.nodes.find((x) => M.entryOf(x.vessel) === 'bottomRight')!;
    const keep = mk(s, 'saureus', 'top', M.VESSELS.top.ext); keep.slow = 0.0001; keep.slowT = 999; // keeps the wave going (where the organ's own map begins, in reach of its node)
    expect(n.power).toBe(1);
    for (let i = 0; i < 7; i++) { const p = mk(s, 'virus', 'bottomRight', M.VESSELS.bottomRight.length - 1); tick(s, 0.1); expect(p.hp).toBeLessThanOrEqual(0); }
    expect(n.power).toBe(LEVELS[NODE].weakens!.min);
    const other = s.nodes.find((x) => M.entryOf(x.vessel) === 'top')!; expect(other.power).toBe(1);
    finishWave(s); startWave(s); expect(n.power).toBe(1);
  });
  it('a weakened node hits for less', () => {
    const s = newGame(NODE); go(s, 'top'); quiet(s); s.cells = [];
    const n = s.nodes.find((x) => M.entryOf(x.vessel) === 'bottomRight')!; n.power = 0.5;
    const p = mk(s, 'saureus', 'bottomRight', M.nearestOnVessel(M.VESSELS.bottomRight, siteById(n.site).anchor).s - 40); p.slow = 0.0001; p.slowT = 99;
    tick(s, 1.5);
    expect(p.maxHp - p.hp).toBeGreaterThan(0);
    expect((p.maxHp - p.hp) % (CONFIG.nodes.igm.damage * 0.5)).toBeCloseTo(0, 5);
  });
  it('HIV seizes the nearest lymph node every few seconds: silent while it lives, damaged for good; white cells can\'t touch it', () => {
    const s = newGame(NODE); go(s, 'bottomRight'); quiet(s);
    const n = s.nodes.find((x) => M.entryOf(x.vessel) === 'bottomRight')!, at = M.nearestOnVessel(M.VESSELS.bottomRight, siteById(n.site).anchor).s;
    const hiv = mk(s, 'hiv', 'bottomRight', at - 5); hiv.hp = hiv.maxHp = 1e6; hiv.slow = 1e-6; hiv.slowT = 1e9;
    expect(n.off).toBeFalsy();
    tick(s, 1.1); expect(n.heldBy).toBe(hiv.id); expect(n.off).toBe(true);
    // the seize's damage, and (it is a virus) a little drained as it sits beside the node
    expect(n.wear!).toBeGreaterThanOrEqual(CONFIG.pathogens.hiv.latches!.hit); expect(n.wear!).toBeLessThanOrEqual(CONFIG.pathogens.hiv.latches!.hit + CONFIG.virusDrain.dps * 1.2);
    // a white cell on its vessel can't fight it
    for (const c of s.cells) { c.vessel = 'bottomRight'; c.s = hiv.s; }
    const hp = hiv.hp; tick(s, 0.5); expect(hiv.hp).toBe(hp);
    // once it dies the node fires again, but the damage stays, into the next wave
    const worn = n.wear!; hiv.hp = 0; tick(s, 0.1); expect(n.heldBy).toBeUndefined(); expect(n.off).toBe(false);
    finishWave(s); startWave(s); expect(n.off).toBe(false); expect(n.wear).toBe(worn);
  });
});

describe('Defend the Heart: the stomach', () => {
  const STOMACH = LEVELS.findIndex((l) => l.id === 'stomach');
  /** The stomach with its acid lying fully on the left vessel (it sloshes round the vessels in turn). */
  const acidLeft = () => {
    const s = newGame(STOMACH); go(s, 'top'); quiet(s); s.cells = []; s.nodes = [];
    s.waveTime = M.ENTRY_IDS.indexOf('left') * LEVELS[STOMACH].acid!.every; return s;
  };
  it('acid on the last third of the vessel it lies in costs pathogens its health a second; nothing before it', () => {
    const s = acidLeft(), r = M.routesOf('left')[0], L = M.VESSELS[r].length, acid = LEVELS[STOMACH].acid!;
    expect(acidOn(s, 'left')).toBe(1);
    const out = mk(s, 'saureus', r, M.alongOwn(r, 0.3)), inside = mk(s, 'saureus', r, M.alongOwn(r, 1 - acid.fraction) + 10); void L;
    out.slow = inside.slow = 0.0001; out.slowT = inside.slowT = 99; // keep them where they are
    tick(s, 1);
    expect(out.hp).toBe(out.maxHp);
    expect(inside.hp).toBeCloseTo(inside.maxHp - acid.dps, 0);
  });
  it('the acid moves on: in turn it lies on each vessel, and the far side of the stomach is dry meanwhile', () => {
    const s = acidLeft(), A = LEVELS[STOMACH].acid!, n = M.ENTRY_IDS.length, far = M.ENTRY_IDS[(M.ENTRY_IDS.indexOf('left') + Math.floor(n / 2)) % n];
    expect(acidOn(s, far)).toBe(0);
    s.waveTime += A.every * Math.floor(n / 2); expect(acidOn(s, far)).toBe(1); expect(acidOn(s, 'left')).toBe(0);
  });
  it('H. pylori in the acid grows stronger: it heals, and shrugs off half of every hit', () => {
    const s = acidLeft(), r = M.routesOf('left')[0], L = M.VESSELS[r].length, A = LEVELS[STOMACH].acid!;
    const h = mk(s, 'hpylori', r, L * 0.8); h.slow = 0.0001; h.slowT = 99; h.hp = h.maxHp / 2;
    tick(s, 1); expect(h.hp).toBeCloseTo(h.maxHp / 2 + A.proofHeal, 0);
    const before = h.hp; hurt(s, h, 20, true); expect(before - h.hp).toBeCloseTo(20 * (1 - A.proofGuard), 5);
    expect(CONFIG.pathogens.burrower.acidProof).toBe(true);
  });
  it('the swarm burrows for 1.6 s in every 5: untouchable, and tunnelling three times as fast', () => {
    const s = newGame(STOMACH); go(s, 'top'); quiet(s); s.cells = []; s.nodes = [];
    const b = mk(s, 'burrower', M.routesOf('left')[0], 100), bw = CONFIG.pathogens.burrower.burrows!;
    s.waveTime = 0.5; expect(hidden(s, b)).toBe(false);
    const a = b.s; step(s, 0.1); const outStep = b.s - a;
    s.waveTime = bw.every - bw.for + 0.2; expect(hidden(s, b)).toBe(true);
    const c = b.s; step(s, 0.1); expect((b.s - c) / outStep).toBeCloseTo(bw.speed, 1);
    // it comes up in another vessel, as far along it
    const from = M.entryOf(b.vessel), share = b.s / M.VESSELS[b.vessel].length;
    s.waveTime = bw.every - 0.01; step(s, 0.05);
    expect(M.entryOf(b.vessel)).not.toBe(from); expect(b.s / M.VESSELS[b.vessel].length).toBeCloseTo(share, 1);
  });
});

describe('Defend the Heart: the spleen', () => {
  const SPLEEN = LEVELS.findIndex((l) => l.id === 'spleen');
  const outCell = (s: State) => { const v = M.VESSEL_IDS[0]; go(s, v); quiet(s); mk(s, 'saureus', M.VESSEL_IDS[1], 0).hp = 1e9; tick(s, 0.5); return s.cells[0]; };

  // (the spleen's old rule, remaking lost white cells, is kept as an organ option that no organ uses now: these
  // tests switch it on for the spleen and its new rule off)
  const remakes = () => { const L = LEVELS[SPLEEN], ct = L.counter; L.respawn = { after: 8, cost: 1 }; delete L.counter; return () => { delete L.respawn; L.counter = ct; }; };
  let undo: (() => void) | null = null;
  beforeEach(() => { undo = remakes(); });
  afterEach(() => { undo?.(); undo = null; });

  it('a lost white cell is remade 8 s later, to wait at the spleen, and the 1 health is paid when it is', () => {
    const s = newGame(SPLEEN); const c = outCell(s); const hp = s.heartHp;
    expect(s.stock.white).toBe(0);
    c.hp = 0.01; mk(s, 'saureus', c.vessel, c.s); step(s, 1 / 30); // a bacterium finishes it off
    s.pathogens = s.pathogens.filter((p) => p.type !== 'saureus' || p.vessel !== c.vessel); mk(s, 'saureus', M.VESSEL_IDS[1], 0).hp = 1e9;
    expect(s.heartHp).toBe(hp);
    tick(s, 7.8); expect(s.stock.white).toBe(0); expect(s.heartHp).toBe(hp);
    tick(s, 0.4); expect(s.stock.white).toBe(1); expect(s.heartHp).toBe(hp - 1);
    expect(s.leaks.remade).toBe(1);
  });
  it('a cell lost too late in a wave to be remade costs nothing', () => {
    const s = newGame(SPLEEN); const c = outCell(s); const hp = s.heartHp;
    infect(s, c, mk(s, 'hijacker', c.vessel, c.s)); s.pathogens = [];
    finishWave(s); expect(s.phase).toBe('prep'); expect(s.heartHp).toBe(hp); expect(s.leaks.remade ?? 0).toBe(0);
  });
  it('an infected cell is remade too; neutrophils and basophils are not', () => {
    const s = newGame(SPLEEN); const c = outCell(s);
    infect(s, c, mk(s, 'hijacker', c.vessel, c.s)); s.pathogens = s.pathogens.filter((p) => p.type !== 'infected');
    expect(s.stock.white).toBe(0); tick(s, 8.2); expect(s.stock.white).toBe(1);
    const n = newGame(SPLEEN); startWave(n); quiet(n); mk(n, 'saureus', M.VESSEL_IDS[1], 0).hp = 1e9; const v = M.VESSEL_IDS[0];
    n.energy = 100; buyUnit(n, 'neutrophil'); sendUnit(n, 'neutrophil', v); mk(n, 'saureus', v, M.VESSELS[v].length * 0.6);
    tick(n, 10); expect(n.respawns).toEqual([]);
  });
  it('remaking a cell at 1 health loses the spleen, never below 0', () => {
    const s = newGame(SPLEEN); const c = outCell(s); s.heartHp = 1;
    infect(s, c, mk(s, 'hijacker', c.vessel, c.s)); s.pathogens = s.pathogens.filter((p) => p.type !== 'infected');
    tick(s, 8.2);
    expect(s.phase).toBe('defeat'); expect(s.heartHp).toBe(0);
  });
  it('other organs do not remake cells', () => {
    const s = newGame(0); const c = outCell(s); const hp = s.heartHp;
    infect(s, c, mk(s, 'hijacker', c.vessel, c.s)); s.pathogens = s.pathogens.filter((p) => p.type !== 'infected'); tick(s, 9);
    expect(s.stock.white).toBe(0); expect(s.heartHp).toBe(hp);
  });

  it('the spleen strikes back: each pathogen through sends a fresh white cell out along its vessel, up to 3 a wave', () => {
    undo?.(); undo = null; // (the spleen's own rule)
    expect(LEVELS[SPLEEN].respawn).toBeUndefined();
    const s = newGame(SPLEEN); startWave(s); quiet(s); s.cells = []; s.nodes = [];
    const v = M.VESSEL_IDS[0], len = M.VESSELS[v].length;
    mk(s, 'saureus', M.VESSEL_IDS[M.VESSEL_IDS.length - 1], 0).hp = 1e9; // (keeps the wave going)
    const waiting = s.stock.white;
    const first = mk(s, 'saureus', v, len - 1); first.hp = first.maxHp = 1e9;
    for (let i = 0; i < 60 && !s.leaked; i++) step(s, 1 / 30);
    expect(s.leaked).toBe(1);
    const fresh = s.cells.filter((c) => c.back);
    expect(fresh.length).toBe(1);
    expect(fresh[0].kind).toBe('white'); expect(fresh[0].vessel).toBe(v); expect(fresh[0].hp).toBe(fresh[0].maxHp);
    for (let i = 0; i < 4; i++) { const p = mk(s, 'saureus', v, len - 1); p.hp = p.maxHp = 1e9; const n = s.leaked; for (let j = 0; j < 60 && s.leaked === n; j++) step(s, 1 / 30); }
    expect(s.leaked).toBe(5);
    expect(s.stats.struckBack).toBe(3);
    expect(s.stock.white).toBe(waiting); // (free: nothing taken from the waiting cells)
    expect(s.counterUsed).toBe(3);
    expect(s.notices.some((n) => n.includes('strikes back'))).toBe(true);
    // a new wave gives it three again
    s.pathogens = []; s.cells = []; s.spawns = []; tick(s, 0.1);
    if (s.phase === 'prep') { startWave(s); expect(s.counterUsed).toBe(0); }
  });
  it('no other organ strikes back', () => {
    undo?.(); undo = null;
    const s = newGame(0); startWave(s); quiet(s); s.cells = [];
    s.nodes = []; const v = M.VESSEL_IDS[0]; mk(s, 'saureus', M.VESSEL_IDS[M.VESSEL_IDS.length - 1], 0).hp = 1e9; mk(s, 'saureus', v, M.VESSELS[v].length - 1).hp = 1e9; tick(s, 0.5);
    expect(s.cells.length).toBe(0); expect(s.leaked).toBeGreaterThan(0);
  });

  it('plasmodium is not a bacterium: IgG hits it at ×0.25', () => { expect(iggMultiplier(['saureus'], 'plasmodium')).toBe(0.25); });

  it('plasmodium hides for 2 s in every 6, and while hidden nothing hits it', () => {
    const s = newGame(SPLEEN); const site = M.SITES.find((x) => !nodeAt(s, x.id))!;
    s.nodes = [{ id: 999, site: site.id, vessel: site.vessel, type: 'igm', cd: 0, flash: 0, targets: [], wavesFought: 0 }];
    startWave(s); quiet(s); mk(s, 'saureus', site.vessel === M.VESSEL_IDS[0] ? M.VESSEL_IDS[1] : M.VESSEL_IDS[0], 0);
    const b = mk(s, 'plasmodium', site.vessel, 0); let best = 0, bd = Infinity;
    for (let d = 0; d < M.VESSELS[site.vessel].length; d += 4) { b.s = d; const dd = dist(pathogenPos(b), site); if (dd < bd) { bd = dd; best = d; } }
    b.s = best; const sp = CONFIG.pathogens.plasmodium.speed; CONFIG.pathogens.plasmodium.speed = 0;
    const { every, for: span } = CONFIG.pathogens.plasmodium.hides!;
    s.waveTime = every - span + 0.01; expect(hidden(s, b)).toBe(true);
    s.shots = []; const hp = b.hp; tick(s, span - 0.1); expect(b.hp).toBe(hp);
    tick(s, 1.5); CONFIG.pathogens.plasmodium.speed = sp;
    expect(hidden(s, b)).toBe(false); expect(b.hp).toBeLessThan(hp);
  });
  it('white cells do not touch a hidden plasmodium, and it does not hurt them', () => {
    const s = newGame(SPLEEN); const c = outCell(s);
    const b = mk(s, 'plasmodium', c.vessel, c.s); const sp = CONFIG.pathogens.plasmodium.speed; CONFIG.pathogens.plasmodium.speed = 0;
    const { every, for: span } = CONFIG.pathogens.plasmodium.hides!; s.waveTime = every - span + 0.01;
    const hp = b.hp, chp = c.hp; tick(s, span - 0.2);
    expect(b.hp).toBe(hp); expect(c.hp).toBe(chp);
    CONFIG.pathogens.plasmodium.speed = sp;
  });
  it('a shot in flight when the boss hides misses', () => {
    const s = newGame(SPLEEN); startWave(s); quiet(s); const v = M.VESSEL_IDS[0];
    const b = mk(s, 'plasmodium', v, 100); const hp = b.hp;
    s.shots = [{ nodeId: -1, type: 'igm', targets: [], power: 1, level: 1, vessel: v, x: 0, y: 0, sx: 0, sy: 0, targetId: b.id, t: 0, dur: 0.2 }];
    const { every, for: span } = CONFIG.pathogens.plasmodium.hides!; s.waveTime = every - span + 0.01;
    tick(s, 0.3); expect(b.hp).toBe(hp);
  });
  it('a hidden plasmodium that reaches the spleen still costs health', () => {
    const s = newGame(SPLEEN); startWave(s); quiet(s); const v = M.VESSEL_IDS[0];
    const { every, for: span } = CONFIG.pathogens.plasmodium.hides!; s.waveTime = every - span + 0.01;
    const hp = s.heartHp; mk(s, 'plasmodium', v, M.VESSELS[v].length - 0.1); step(s, 1 / 30);
    // (one of the boss wave's bosses: it does its share of the boss's harm)
    expect(s.heartHp).toBe(hp - Math.round(CONFIG.pathogens.plasmodium.heartDamage * CONFIG.bossEveryVessel.hpShare));
  });
});

describe('Defend the Heart: organ images', () => {
  it('each organ, size and screen scale has its own image', () => {
    const keys = new Set(['heart', 'lungs', 'spleen'].flatMap((id) => [1, 1.5].map((px) => organCacheKey(id, 150, 210, px))));
    expect(keys.size).toBe(6);
    expect(organCacheKey('kidney', 130, 190, 1)).not.toBe(organCacheKey('kidney', 140, 190, 1));
  });
  it('the image scale follows the screen in half steps, never below ½ and never over 4096 px across', () => {
    expect(organImageScale(0.66)).toBe(0.5); expect(organImageScale(0.8)).toBe(1); expect(organImageScale(1.3)).toBe(1.5);
    expect(organImageScale(1.32)).toBe(organImageScale(1.4)); // small resizes don't rebuild it
    expect(organImageScale(40) * 840).toBeLessThanOrEqual(4096);
  });
});

describe('Defend the Heart: the first waves', () => {
  it('no group in an organ\'s first waves brings a swarm, on any organ or difficulty: a slope from 7 in the first wave (a flat 7 to the third until 2026-12-26); later waves may', () => {
    for (let i = 0; i < LEVELS.length; i++) for (const mode of DIFFICULTIES) for (let n = 1; n <= CONFIG.earlyGroupCap.length; n++) {
      newGame(i);
      const byGroup = new Map<string, number>();
      for (const sp of waveSpawns(n, i, 0, mode)) if (!CONFIG.pathogens[sp.type].boss) { const k = `${sp.type}|${M.entryOf(sp.vessel)}`; byGroup.set(k, (byGroup.get(k) ?? 0) + 1); }
      // (two groups of one kind up one vessel are counted together, so allow twice the cap there)
      for (const [k, c] of byGroup) expect(c, `${LEVELS[i].id} ${mode} wave ${n} ${k}`).toBeLessThanOrEqual(2 * CONFIG.earlyGroupCap[n - 1]);
    }
    expect(CONFIG.earlyGroupCap[0]).toBe(7); expect([...CONFIG.earlyGroupCap].sort((a, b) => a - b)).toEqual([...CONFIG.earlyGroupCap]);
    expect(LEVELS.some((L) => L.waves.slice(3).some((w) => w.groups.some((g) => g.count > CONFIG.earlyGroupCap[2])))).toBe(true);
  });
});

describe('Defend the Heart: the stomach\'s picture', () => {
  it('every vessel ends inside the stomach\'s outline, with room to spare', async () => {
    const { stomachEdge } = await import('../src/organs');
    const ST = LEVELS.findIndex((l) => l.id === 'stomach'); newGame(ST);
    const { rx, ry } = LEVELS[ST].map;
    for (const v of M.VESSEL_IDS) {
      const e = M.pointAt(M.VESSELS[v], M.VESSELS[v].length), x = (e.x - M.HEART.x) / rx, y = (e.y - M.HEART.y) / ry;
      const a = Math.atan2(y, x), r = Math.hypot(x, y);
      expect(r, v).toBeLessThan(stomachEdge(a) - 0.03);
    }
    for (let a = -Math.PI; a < Math.PI; a += 0.05) expect(stomachEdge(a)).toBeGreaterThan(1.03);
  });
  it('the stomach is a J: each vessel ends on it, or in the hollow of the J where the gastric arteries meet it, and the hollow is open', async () => {
    const { insideStomach, STOMACH_HOLLOW_ENDS } = await import('../src/organs');
    const ST = LEVELS.findIndex((l) => l.id === 'stomach'); newGame(ST);
    const { rx, ry } = LEVELS[ST].map;
    let onIt = 0;
    for (const v of M.VESSEL_IDS) {
      const e = M.pointAt(M.VESSELS[v], M.VESSELS[v].length), x = ((e.x - M.HEART.x) / rx) * 200, y = ((e.y - M.HEART.y) / ry) * 150;
      if (insideStomach(x, y)) { onIt++; continue; }
      expect(Math.min(...STOMACH_HOLLOW_ENDS.map(([hx, hy]) => Math.hypot(hx - x, hy - y))), v).toBeLessThan(8);
    }
    expect(onIt).toBe(M.VESSEL_IDS.length - STOMACH_HOLLOW_ENDS.length);
    // drawn from the front: the hollow of the J (the lesser curvature's side) at the upper left is not stomach; the body
    // and the fundus on the right (the patient's left) and the antrum on the left are
    expect([insideStomach(-120, -80), insideStomach(150, 0), insideStomach(150, -160), insideStomach(-150, 80)]).toEqual([false, true, true, true]);
  });
});
