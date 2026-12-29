import { entryOf, ENTRY_IDS } from '../src/level';
import { describe, it, expect } from 'vitest';
import { CONFIG, LEVELS } from '../src/config';
import * as M from '../src/level';
import { newGame, placeNode, nodeAt, startWave, step, resumeGame, type State } from '../src/sim';
import { type Fell, SAVE_KEY, BACKUP_KEY, freshCareer, loadCareer, saveCareer, snapshot, onOrganEnd, unlockedCount, goldFor, buy, perksOf, UPGRADES, NO_PERKS, organBacteria, recordEndless, restartStage, restartFalls, wavesGold, LAB, endlessOpen, exportCareer, importCareer, type KV } from '../src/career';

/** An in-memory store standing in for localStorage. */
function memory(init: Record<string, string> = {}): KV & { data: Record<string, string> } {
  const data = { ...init };
  return { data, get: (k) => (k in data ? data[k] : null), set: (k, v) => { data[k] = v; } };
}
/** A store whose every call throws, like localStorage in some private modes. */
const broken: KV = { get: () => { throw new Error('denied'); }, set: () => { throw new Error('denied'); } };

describe('Career: the save', () => {
  it('a fresh career has no gold, nothing cleared, no run', () => {
    const c = freshCareer();
    expect([c.version, c.gold, c.run]).toEqual([1, 0, null]);
    expect(c.cleared).toEqual([false, false, false, false, false, false, false, false, false, false, false]);
    expect(unlockedCount(c)).toBe(1);
  });

  it('saves and loads a career unchanged', () => {
    const kv = memory(); const c = freshCareer(); c.gold = 123; c.cleared[0] = true; c.best[0] = 14;
    saveCareer(kv, c);
    expect(loadCareer(kv)).toEqual(c);
    expect(unlockedCount(loadCareer(kv))).toBe(2);
  });

  it('migrates old progress: dth-unlocked 3 means the heart and lungs cleared, no gold', () => {
    const c = loadCareer(memory({ 'dth-unlocked': '3', 'dth-level': '2' }));
    expect(c.cleared).toEqual([true, true, false, false, false, false, false, false, false, false, false]);
    expect([c.gold, c.run]).toEqual([0, null]);
    expect(unlockedCount(c)).toBe(3);
  });

  it('an unreadable save starts a fresh career, kept aside rather than lost', () => {
    const kv = memory({ [SAVE_KEY]: '{"version":1,"gold":' });
    const c = loadCareer(kv);
    expect(c).toEqual(freshCareer());
    expect(kv.data[SAVE_KEY]).toBe('{"version":1,"gold":');
    expect(kv.data[BACKUP_KEY]).toBe('{"version":1,"gold":');
  });

  it('a save from a future version is kept aside, not overwritten', () => {
    const raw = JSON.stringify({ version: 2, gold: 999 });
    const kv = memory({ [SAVE_KEY]: raw });
    expect(loadCareer(kv)).toEqual(freshCareer());
    expect(kv.data[BACKUP_KEY]).toBe(raw);
  });

  it('missing fields in a version-1 save are filled in', () => {
    const kv = memory({ [SAVE_KEY]: JSON.stringify({ version: 1, gold: 50 }) });
    const c = loadCareer(kv);
    expect(c.gold).toBe(50); expect(c.cleared).toEqual([false, false, false, false, false, false, false, false, false, false, false]); expect(c.run).toBeNull();
  });

  it('with no storage at all, the game still gets a fresh career and saving does nothing', () => {
    expect(loadCareer(broken)).toEqual(freshCareer());
    expect(() => saveCareer(broken, freshCareer())).not.toThrow();
  });
});

describe('Career: continuing a game', () => {
  function midGame(): State {
    const s = newGame(1); s.energy = 999;
    const free = M.SITES.filter((x) => !nodeAt(s, x.id));
    placeNode(s, free[0].id, 'igg', ['spneumo']); placeNode(s, free[1].id, 'ige');
    s.wave = 3; s.heartHp = 13; s.energy = 140; s.stock.neutrophil = 2; s.stock.mast = 1;
    s.nodes.find((n) => n.type === 'ige')!.wavesFought = 2;
    return s;
  }

  it('snapshot and resume round-trip a build phase: wave, health, energy, cells waiting, nodes with targets and waves fought', () => {
    const s = midGame(); const run = snapshot(s);
    const r = resumeGame(run);
    expect([r.level, r.phase, r.wave, r.heartHp, r.energy, r.stock]).toEqual([1, 'prep', 3, 13, 140, { white: 0, neutrophil: 2, basophil: 0, lymphocyte: 0, mast: 1 }]);
    const sig = (x: State) => x.nodes.map((n) => [n.site, n.type, n.targets.join(), n.wavesFought].join(':')).sort();
    expect(sig(r)).toEqual(sig(s));
    expect(startWave(r)).toBe(true); step(r, 0.1);
  });

  it('a snapshot survives JSON (what localStorage stores)', () => {
    const s = midGame(); const run = JSON.parse(JSON.stringify(snapshot(s)));
    expect(resumeGame(run).nodes.length).toBe(s.nodes.length);
  });

  it('a saved node on a site that no longer exists is dropped; the rest load', () => {
    const run = snapshot(midGame());
    run.nodes.push({ site: 'nowhere-9', type: 'igm', targets: [], wavesFought: 0 });
    const r = resumeGame(run);
    expect(r.nodes.length).toBe(run.nodes.length - 1);
    expect(r.nodes.some((n) => n.site === 'nowhere-9')).toBe(false);
  });

  it('a run saved before every vessel had a free IgM gets the free IgMs it is missing, and only those', () => {
    const old = { level: 1, wave: 2, heartHp: 15, energy: 300, no: 80, nodes: [{ site: newGame(1).nodes[0].site, type: 'iga' as const, targets: [], wavesFought: 1 }] };
    const s = resumeGame(old);
    expect(new Set(s.nodes.map((n) => entryOf(n.vessel))).size).toBe(ENTRY_IDS.length); // every vessel has one
    expect(s.nodes.length).toBe(ENTRY_IDS.length); // the saved IgA counts for its own vessel
    expect(s.energy).toBe(300);
    // a newer save is left as it is (on the liver, bile may have taken a vessel's only node)
    const kept = resumeGame({ ...old, freeNodes: true });
    expect(kept.nodes.length).toBe(1);
  });

  it('a run for an organ that does not exist starts a fresh heart', () => {
    const run = snapshot(midGame()); run.level = 99;
    expect(resumeGame(run).level).toBe(0);
  });

  it('winning an organ marks it cleared, records the best health and ends the run', () => {
    const c = freshCareer(); const s = newGame(0); s.phase = 'victory'; s.heartHp = 15;
    c.run = snapshot(s);
    onOrganEnd(c, s);
    expect([c.cleared[0], c.best[0], c.run]).toEqual([true, 15, null]);
    onOrganEnd(c, { ...s, heartHp: 9 }); expect(c.best[0]).toBe(15); // (a later, worse win)
  });

  it('losing an organ ends the run and clears nothing', () => {
    const c = freshCareer(); const s = newGame(2); s.phase = 'defeat';
    c.run = snapshot(s); onOrganEnd(c, s);
    expect(c.run).toBeNull(); expect(c.cleared[2]).toBe(false);
  });

  it('every organ can be cleared and unlocks the next, up to eleven', () => {
    const c = freshCareer();
    for (let i = 0; i < LEVELS.length; i++) { const s = newGame(i); s.phase = 'victory'; onOrganEnd(c, s); }
    expect(unlockedCount(c)).toBe(11);
  });
});

describe('Career: gold and the shop', () => {
  it('gold: 88 × the organ\'s number + 4 × health left on a first clear, a quarter on a replay, scaled by the difficulty', () => {
    expect(goldFor(0, 12, true)).toBe(136); expect(goldFor(4, 10, true)).toBe(480); expect(goldFor(4, 10, false)).toBe(120);
    expect(goldFor(4, 10, true, 'easy')).toBe(Math.round(480 * 1.15)); expect(goldFor(4, 10, true, "brutal")).toBe(Math.round(480 * 0.7));
  });

  it('winning pays gold: full on the first clear, a quarter on a replay', () => {
    const c = freshCareer(); const s = newGame(0); s.phase = 'victory'; s.heartHp = 12;
    expect(onOrganEnd(c, s)).toBe(136); expect(c.gold).toBe(136);
    c.contracts!.list = []; // (no contract to meet on the replay)
    expect(onOrganEnd(c, { ...s })).toBe(34); expect(c.gold).toBe(170); // (another game of it: one game is settled once)
    const l = newGame(1); l.phase = 'defeat'; expect(onOrganEnd(c, l)).toBe(0);
  });

  it('buying spends exact gold, climbs a level, refuses when poor or maxed without spending', () => {
    const c = freshCareer(); c.gold = 20;
    expect(buy(c, 'dmg-igm')).toEqual({ ok: true, reason: '' }); expect(c.gold).toBe(0); expect(c.bought['dmg-igm']).toBe(1);
    expect(buy(c, 'dmg-igm')).toEqual({ ok: false, reason: 'Not enough gold.' }); expect(c.bought['dmg-igm']).toBe(1);
    c.gold = 17880; for (let i = 0; i < 14; i++) expect(buy(c, 'dmg-igm').ok).toBe(true);
    expect([c.bought['dmg-igm'], c.gold]).toEqual([15, 17880 - (30 + 40 + 50 + 60 + 70 + 80 + 90 + 100 + 110 + 1500 + 2250 + 3000 + 4500 + 6000)]);
    expect(buy(c, 'dmg-igm')).toEqual({ ok: false, reason: 'Already at the top rank.' }); expect(c.gold).toBe(0);
  });

  it('prices match the design (half again the base prices above 150 gold): fifteen damage levels (the last five dear), no IgG targets or broad IgG for sale', () => {
    expect(UPGRADES['dmg-igg'].prices).toEqual([20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 1500, 2250, 3000, 4500, 6000]);
    expect(UPGRADES.cells.prices).toEqual([100, 300]);
    expect([UPGRADES.extraNode.prices, UPGRADES.cheapFirst.prices]).toEqual([[150], [150]]);
    expect(Object.keys(UPGRADES).filter((k) => k.startsWith('target-') || k === 'broad')).toEqual([]);
  });

  it('perks: damage +5% per level, S. aureus the only target, cheaper cells, the difficulty', () => {
    const c = freshCareer(); expect(perksOf(c)).toEqual(NO_PERKS);
    c.bought = { 'dmg-ige': 7, cells: 2, extraNode: 1, cheapFirst: 1 }; c.difficulty = 'hard';
    const p = perksOf(c);
    expect(p.dmg.ige).toBeCloseTo(1.35); expect(p.dmg.igm).toBe(1);
    expect(p.targets).toEqual(['saureus']);
    expect([p.cheapCells, p.extraNode, p.cheapFirst, p.mode]).toEqual([2, true, true, 'hard']);
  });
  it('a career from the old shop: targets and broad IgG are refunded, each old damage level becomes three; read once', () => {
    const old = { version: 1, gold: 50, difficulty: 'brutal', bought: { 'dmg-igg': 2, 'dmg-igm': 3, 'target-ecoli': 1, 'target-listeria': 1, broad: 1, dual: 1, no: 1 } };
    const kv = memory({ [SAVE_KEY]: JSON.stringify(old) });
    const c = loadCareer(kv);
    expect(c.bought).toEqual({ 'dmg-igg': 6, 'dmg-igm': 9, cells: 1 }); // More NO became Cheaper cells
    expect(c.gold).toBe(50 + 120 + 120 + 400); // dual and broad were one purchase
    expect(c.difficulty).toBe('brutal'); expect(c.shop).toBe(2);
    // saved again, it is read as it is (not converted twice)
    saveCareer(kv, c); expect(loadCareer(kv)).toEqual(c);
    expect(loadCareer(memory({ [SAVE_KEY]: JSON.stringify({ version: 1, difficulty: 'impossible' }) })).difficulty).toBe('normal');
  });
  it('an old-shop run in progress keeps its IgG nodes\' targets, borrowed for that organ', () => {
    const s = newGame(1, { ...NO_PERKS, targets: ['saureus', 'spneumo', 'ecoli'] }); s.energy = 999;
    const free = M.SITES.filter((x) => !nodeAt(s, x.id));
    placeNode(s, free[0].id, 'igg', ['ecoli']); placeNode(s, free[1].id, 'igg', ['saureus']);
    const c = loadCareer(memory({ [SAVE_KEY]: JSON.stringify({ version: 1, bought: { 'target-ecoli': 1 }, run: snapshot(s) }) }));
    expect(c.run?.borrowed).toEqual(['ecoli']);
    const r = resumeGame(c.run!, perksOf(c));
    expect(r.nodes.filter((n) => n.type === 'igg').map((n) => n.targets.join('+')).sort()).toEqual(['ecoli', 'saureus']);
  });
});

describe('Career: hostile saves', () => {
  const withRun = (run: object) => memory({ [SAVE_KEY]: JSON.stringify({ version: 1, gold: 10, run }) });
  const base = { wave: 2, heartHp: 10, energy: 50, no: 40, nodes: [] };
  it('a saved run for an organ that does not exist, or not a whole number, is dropped', () => {
    for (const level of [99, -1, 1.5, NaN]) expect(loadCareer(withRun({ ...base, level })).run, String(level)).toBeNull();
    expect(loadCareer(withRun({ ...base, level: 2 })).run?.level).toBe(2);
  });
  it('upgrade levels in a save must be whole numbers within range, for known upgrades only', () => {
    const kv = memory({ [SAVE_KEY]: JSON.stringify({ version: 1, shop: 2, gold: 500, bought: { 'dmg-igm': -1, 'dmg-iga': 1.5, 'dmg-igg': 99, broad: 1, nonsense: 2 } }) });
    const c = loadCareer(kv);
    expect(c.bought).toEqual({ 'dmg-igg': 15 }); expect(c.gold).toBe(500);
    expect(buy(c, 'dmg-igm').ok).toBe(true); expect(Number.isFinite(c.gold)).toBe(true);
  });
});

describe('Career: more hostile saves', () => {
  it('a second unreadable save is kept as well, not lost', () => {
    const kv = memory({ [SAVE_KEY]: 'bad one' });
    loadCareer(kv);
    kv.data[SAVE_KEY] = 'bad two';
    loadCareer(kv);
    const kept = Object.entries(kv.data).filter(([k]) => k.startsWith(BACKUP_KEY)).map(([, v]) => v).sort();
    expect(kept).toEqual(['bad one', 'bad two']);
    loadCareer(kv); // the same bad save again is not copied twice
    expect(Object.keys(kv.data).filter((k) => k.startsWith(BACKUP_KEY)).length).toBe(2);
  });

  it('resumed IgG nodes only keep targets this organ has (S. aureus, or borrowed)', () => {
    const s = newGame(1, { ...NO_PERKS, targets: ['saureus', 'spneumo', 'ecoli'] }); s.energy = 999;
    const free = M.SITES.filter((x) => !nodeAt(s, x.id));
    placeNode(s, free[0].id, 'igg', ['ecoli']); placeNode(s, free[1].id, 'igg', ['spneumo']);
    const run = snapshot(s);
    const r = resumeGame(run, NO_PERKS); // nothing borrowed: S. aureus only
    expect(r.nodes.filter((n) => n.type === 'igg').map((n) => n.targets.join('+'))).toEqual(['saureus', 'saureus']);
    const d = resumeGame({ ...run, borrowed: ['ecoli'] }, NO_PERKS);
    expect(d.nodes.filter((n) => n.type === 'igg').map((n) => n.targets.join('+'))).toEqual(['ecoli', 'saureus']);
  });
});

describe('Career: saves from before the brain was removed', () => {
  it('an old save (organs in the old order, the brain third) keeps each organ\'s record; the brain\'s is dropped', () => {
    const kv = memory({ [SAVE_KEY]: JSON.stringify({ version: 1, gold: 5, cleared: [true, true, true, true, false], best: [1, 2, 3, 4, 0] }) });
    const c = loadCareer(kv);
    expect(c.cleared).toEqual([true, true, true, false, false, false, false, false, false, false, false]); expect(c.best).toEqual([1, 2, 4, 0, 0, 0, 0, 0, 0, 0, 0]);
    expect(c.organs).toEqual(LEVELS.map((L) => L.id));
    expect(unlockedCount(c)).toBe(4);
    c.cleared[3] = true; expect(unlockedCount(c)).toBe(5);
  });
  it('an eleven-organ save: a game on the liver carries on on the liver; a game on the brain is dropped, the rest kept', () => {
    const run = (level: number) => ({ level, wave: 2, heartHp: 15, energy: 300, no: 80, nodes: [] });
    const eleven = (level: number) => JSON.stringify({ version: 1, gold: 77, cleared: [true, true, true, true, ...Array(7).fill(false)], best: Array(11).fill(0), run: run(level) });
    const onLiver = loadCareer(memory({ [SAVE_KEY]: eleven(3) }));
    expect(LEVELS[onLiver.run!.level].id).toBe('liver'); expect(onLiver.gold).toBe(77);
    const onBrain = loadCareer(memory({ [SAVE_KEY]: eleven(2) }));
    expect(onBrain.run).toBeNull(); expect(onBrain.gold).toBe(77); expect(onBrain.cleared.slice(0, 3)).toEqual([true, true, true]);
  });
  it('a save made now records its organs, and reads back as it was', () => {
    const c = freshCareer(); c.cleared[2] = true; c.best[2] = 20;
    const kv = memory({}); saveCareer(kv, c);
    const back = loadCareer(kv); expect(back.cleared[2]).toBe(true); expect(back.best[2]).toBe(20);
  });
  it('the spleen (the fifth organ) pays 440 + 4 per health left on a first clear', () => { expect(goldFor(LEVELS.findIndex((L) => L.id === 'spleen'), 10, true)).toBe(480); });
});

describe('Career: endless leaderboard', () => {
  it('keeps the best ten runs per difficulty, most stages first (then waves); an equal later run goes below; reports the place', () => {
    const c = freshCareer();
    const places = [[2, 1], [4, 0], [1, 3], [4, 0]].map(([st, w], i) => recordEndless(c, st, w, `2026-11-0${i + 1}T10:00:00Z`));
    expect(places).toEqual([1, 1, 3, 2]);
    expect(c.endless.normal!.map((r) => r.stages)).toEqual([4, 4, 2, 1]);
    expect(c.endless.normal![0].date).toBe('2026-11-02');
    for (let i = 0; i < 12; i++) recordEndless(c, 10 + i, 0, '2026-11-20');
    expect(c.endless.normal!.length).toBe(10);
    expect(recordEndless(c, 0, 1, '2026-11-21')).toBe(0); // off the board
    c.difficulty = 'hard'; expect(recordEndless(c, 1, 0, '2026-11-22')).toBe(1); // a board of its own
  });
  it('an endless stage pays a little gold for every wave it survived and the run goes on; a stage lost puts the run on the board', () => {
    const c = freshCareer(); const s = newGame(3, undefined, undefined, 4); s.phase = 'victory'; s.goldEarned = 5 * CONFIG.endless.goldPerWave;
    expect(onOrganEnd(c, s)).toBe(5 * CONFIG.endless.goldPerWave); expect(c.gold).toBe(5 * CONFIG.endless.goldPerWave);
    expect(c.cleared[3]).toBe(false); expect(c.endless).toEqual({});
    // the next stage is saved, so leaving at the stage-cleared screen and coming back carries on there
    expect(c.run).toMatchObject({ level: 4, wave: 1, stage: 5, nodes: [] });
    const next = resumeGame(c.run!, { ...NO_PERKS, extraNode: true });
    expect([next.level, next.stage, next.wave, next.heartHp]).toEqual([4, 5, 1, LEVELS[4].hp]);
    expect(next.nodes.length).toBe(M.ENTRY_IDS.length + 1); // the free IgMs, and the extra starting node
    const t = newGame(4, undefined, undefined, 5); t.wave = 3; t.phase = 'defeat'; t.goldEarned = 2 * CONFIG.endless.goldPerWave;
    expect(onOrganEnd(c, t, '2026-11-24T09:00:00Z')).toBe(2 * CONFIG.endless.goldPerWave); // the waves it survived still pay
    expect(c.endless.normal).toEqual([{ stages: 4, waves: 2, date: '2026-11-24', falls: 1 }]);
  });
  it('a stage lost is not the end of the run: that same organ waits to be begun again, after a reload too', () => {
    const c = freshCareer(), t = newGame(4, undefined, undefined, 5, 77); t.wave = 3; t.phase = 'defeat'; t.adapt = { igm: 20 }; onOrganEnd(c, t, '2026-12-27T09:00:00Z');
    expect(c.run).toMatchObject({ level: 4, stage: 5, wave: 1, nodes: [], vary: 77, adapt: { igm: 20 }, fell: { n: 1, stages: 4, waves: 2 } });
    const kv = memory({}); saveCareer(kv, c); const back = loadCareer(kv), s = resumeGame(back.run!);
    expect([s.level, s.stage, s.wave, s.heartHp, s.endless, s.vary]).toEqual([4, 5, 1, LEVELS[4].hp, true, 77]); expect(s.adapt).toEqual({ igm: 20 }); expect(s.fell?.n).toBe(1);
    expect(s.energy).toBe(newGame(4, undefined, undefined, 5, 77).energy); expect(s.nodes.length).toBe(newGame(4, undefined, undefined, 5, 77).nodes.length);
    expect(resumeGame(snapshot(s)).fell).toEqual(s.fell); // (and is still known mid-stage)
    s.phase = 'victory'; onOrganEnd(c, s); expect(c.run).toMatchObject({ stage: 6, fell: { n: 1 } });
  });
  it('one run keeps one place on the board, its furthest, with how often it fell', () => {
    const c = freshCareer(); recordEndless(c, 2, 0, '2026-12-01');
    const fall = (stage: number, wave: number, fell?: Fell) => { const s = newGame(stage - 1, undefined, undefined, stage); s.wave = wave; s.phase = 'defeat'; if (fell) s.fell = fell; onOrganEnd(c, s, '2026-12-27'); return c.run!.fell!; };
    let f = fall(4, 5); f = fall(4, 2, f); expect(c.endless.normal).toEqual([{ stages: 3, waves: 4, date: '2026-12-27', falls: 2 }, { stages: 2, waves: 0, date: '2026-12-01' }]);
    f = fall(6, 1, f); expect(c.endless.normal!.map((r) => [r.stages, r.waves, r.falls])).toEqual([[5, 0, 3], [2, 0, undefined]]);
    const kv = memory({}); saveCareer(kv, c); expect(loadCareer(kv).endless).toEqual(c.endless);
    recordEndless(c, 5, 0, '2026-12-28'); expect(c.endless.normal![0].falls).toBeUndefined(); // (as far without a fall stands higher)
  });
  it('a game saved in the old one-organ endless (no stage) is not continued', () => {
    const c = loadCareer(memory({ [SAVE_KEY]: JSON.stringify({ version: 1, run: { level: 2, wave: 9, heartHp: 10, energy: 50, no: 80, nodes: [], endless: true } }) }));
    expect(c.run).toBeNull();
  });
  it('endless opens once the career is complete, every organ cleared', () => {
    const c = freshCareer(); expect(endlessOpen(c)).toBe(false);
    c.cleared = c.cleared.map(() => true); c.cleared[9] = false; expect(endlessOpen(c)).toBe(false);
    c.cleared[9] = true; expect(endlessOpen(c)).toBe(true);
    c.cleared[4] = false; expect(endlessOpen(c)).toBe(false); // the eye alone isn't enough: every organ, the whole career
  });
  it('a saved board is read back, junk and old one-organ boards dropped', () => {
    const kv = memory({ [SAVE_KEY]: JSON.stringify({ version: 1, endless: { normal: [{ stages: 4, waves: 1, date: '2026-11-01' }, { stages: -2, waves: 0, date: 'x' }, { stages: 1.5, waves: 0, date: 'y' }, 'junk'], lungs: [{ waves: 3, date: 'z' }] } }) });
    const c = loadCareer(kv);
    expect(c.endless).toEqual({ normal: [{ stages: 4, waves: 1, date: '2026-11-01' }] });
  });
});

describe('Career: an endless organ restarted from the menu (reported and asked on 2026-12-29)', () => {
  // ("when tryng to restart the knee in endless, it took me back to level one": the menu's Restart ended the run and
  // began a new one from the heart; only the fall screen's "Try the knee again" began the knee again)
  const KNEE = LEVELS.findIndex((L) => L.id === 'knee'), PER = CONFIG.endless.goldPerWave;
  /** Stage 10 of a run, the knee, at one of its waves, with the gold its cleared waves have earned. */
  const knee = (wave: number, phase: State['phase'] = 'combat', fell?: Fell) => {
    const s = newGame(KNEE, undefined, undefined, 10, 77); s.wave = wave; s.phase = phase; s.adapt = { igm: 20 }; s.goldEarned = (wave - 1) * PER; if (fell) s.fell = fell; return s;
  };
  it('begins that organ again at that stage: the knee as stage 10, not the heart as stage 1', () => {
    const c = freshCareer(), s = knee(4); s.heartHp = 2; c.run = snapshot(s);
    expect(restartStage(c, s, '2026-12-29T09:00:00Z')).not.toBeNull();
    expect(c.run).toMatchObject({ level: KNEE, stage: 10, wave: 1, nodes: [], vary: 77, adapt: { igm: 20 } });
    const kv = memory({}); saveCareer(kv, c); const again = resumeGame(loadCareer(kv).run!), fresh = newGame(KNEE, undefined, undefined, 10, 77);
    expect([LEVELS[again.level].id, again.stage, again.wave, again.phase, again.heartHp, again.endless, again.vary]).toEqual(['knee', 10, 1, 'prep', LEVELS[KNEE].hp, true, 77]);
    expect(again.energy).toBe(fresh.energy); expect(again.nodes.length).toBe(fresh.nodes.length); expect(again.adapt).toEqual({ igm: 20 });
  });
  it('with a wave of it cleared, that is a fall where the run stands: the waves survived paid, the run on its board, one more fall', () => {
    for (const phase of ['combat', 'prep'] as const) {
      const c = freshCareer(), s = knee(4, phase); s.stats.kills.node = 12;
      expect(restartFalls(s), phase).toBe(true); expect(wavesGold(c, s), 'what it will pay, for the page that asks').toBe(3 * PER);
      expect(restartStage(c, s, '2026-12-29T09:00:00Z'), phase).toEqual({ fall: true, paid: 3 * PER });
      expect(c.gold, phase).toBe(3 * PER); expect(c.endless.normal, phase).toEqual([{ stages: 9, waves: 3, date: '2026-12-29', falls: 1 }]);
      expect(c.run!.fell, phase).toEqual({ n: 1, stages: 9, waves: 3, date: '2026-12-29' });
      expect([c.totals!.losses, c.totals!.kills], phase).toEqual([1, 12]); // (counted as the fall it is, with what was fought)
      // (settled once: asked again of the same game, nothing more is paid or counted)
      expect(restartStage(c, s, '2026-12-29T09:00:05Z'), phase).toBeNull(); expect([c.gold, c.endless.normal![0].falls, c.totals!.losses], phase).toEqual([3 * PER, 1, 1]);
    }
  });
  it('so a restart cannot keep a fall off the board: the next is the run\'s second, and the run keeps one place, its furthest', () => {
    const c = freshCareer(); restartStage(c, knee(4), '2026-12-29T09:00:00Z');
    const next = resumeGame(c.run!); next.wave = 2; next.phase = 'combat'; expect(restartStage(c, next, '2026-12-29T10:00:00Z')).toMatchObject({ fall: true });
    expect(c.endless.normal).toEqual([{ stages: 9, waves: 3, date: '2026-12-29', falls: 2 }]); expect(c.run!.fell).toMatchObject({ n: 2, stages: 9, waves: 3 });
    // (and an organ that then fails is the same run's third fall)
    const third = resumeGame(c.run!); third.wave = 6; third.phase = 'defeat'; onOrganEnd(c, third, '2026-12-29T11:00:00Z');
    expect(c.endless.normal).toEqual([{ stages: 9, waves: 5, date: '2026-12-29', falls: 3 }]); expect(c.totals!.losses).toBe(3);
  });
  it('on the stage\'s first wave nothing of it is cleared yet: it costs nothing, and the stage waits as it began', () => {
    for (const phase of ['prep', 'combat'] as const) {
      const c = freshCareer(), s = knee(1, phase); c.gold = 50; s.stats.kills.node = 3; c.run = snapshot(s);
      expect(restartFalls(s), phase).toBe(false);
      expect(restartStage(c, s, '2026-12-29T09:00:00Z'), phase).toEqual({ fall: false, paid: 0 });
      expect([c.gold, c.endless, c.totals?.losses ?? 0], phase).toEqual([50, {}, 0]);
      expect(c.run, phase).toMatchObject({ level: KNEE, stage: 10, wave: 1, nodes: [], vary: 77, adapt: { igm: 20 } }); expect([c.run!.fell, c.run!.stats], phase).toEqual([undefined, undefined]);
      const again = resumeGame(c.run!), fresh = newGame(KNEE, undefined, undefined, 10, 77);
      expect([again.stage, again.wave, again.heartHp, again.energy, again.nodes.length], phase).toEqual([10, 1, LEVELS[KNEE].hp, fresh.energy, fresh.nodes.length]);
    }
    // (a run that has fallen before is still known to have)
    const c = freshCareer(), f: Fell = { n: 2, stages: 9, waves: 3, date: '2026-12-28' }; restartStage(c, knee(1, 'prep', f));
    expect(c.run!.fell).toEqual(f); expect(resumeGame(c.run!).fell).toEqual(f); expect(c.endless).toEqual({});
  });
  it('what the waves survived pay is worked out one way, for the page that asks and for the fall itself: with the funding research', () => {
    const c = freshCareer(); c.bought.funding = 2; const s = knee(4), due = wavesGold(c, s);
    expect(due).toBe(Math.round(3 * PER * (1 + 2 * LAB.funding))); expect(due).toBeGreaterThan(3 * PER);
    expect(restartStage(c, s, '2026-12-29T09:00:00Z')).toEqual({ fall: true, paid: due }); expect(c.gold).toBe(due);
    const t = knee(3, 'defeat'), owed = wavesGold(c, t); expect(onOrganEnd(c, t, '2026-12-29T10:00:00Z')).toBe(owed);
  });
  it('a fall it is in every way: what the stage dosed breeds resistance, as when an organ fails; a restart that costs nothing breeds none', () => {
    const c = freshCareer(), s = knee(4); s.stats.dosed = ['saureus'];
    restartStage(c, s, '2026-12-29T09:00:00Z'); expect(c.resistance?.saureus).toBe(CONFIG.resistance.per);
    const d = freshCareer(), t = knee(1); t.stats.dosed = ['saureus'];
    restartStage(d, t, '2026-12-29T09:00:00Z'); expect(d.resistance?.saureus ?? 0).toBe(0);
  });
  it('a game that is not an endless stage in play is left as it is', () => {
    const c = freshCareer(); c.gold = 9; const before = JSON.stringify(c);
    const organ = newGame(KNEE); organ.wave = 4; organ.phase = 'combat'; organ.goldEarned = 30;
    for (const g of [organ, knee(4, 'victory'), knee(4, 'defeat')]) { expect(restartFalls(organ)).toBe(false); expect(restartStage(c, g, '2026-12-29T09:00:00Z')).toBeNull(); }
    expect(JSON.stringify(c)).toBe(before);
  });
});

describe('Career: what an organ needs', () => {
  it('lists the bacteria each organ brings, bosses counted as their species', () => {
    expect(organBacteria(0)).toEqual(['saureus']);
    expect(organBacteria(3).sort()).toEqual(['ecoli', 'saureus']);
    expect(organBacteria(4)).toContain('nmening'); // the spleen's meningococci
  });
});

describe('Backup codes', () => {
  it('a career survives the trip through a code, game in progress and all', () => {
    const c = freshCareer(); c.gold = 345; c.cleared[0] = c.cleared[1] = true; c.best[0] = 18; c.difficulty = 'hard';
    c.bought['dmg-igm'] = 2; recordEndless(c, 4, 2, '2026-11-26'); c.run = snapshot(newGame(2, perksOf(c)));
    const code = exportCareer(c);
    expect(code.startsWith('DTH1.')).toBe(true); expect(/^[A-Za-z0-9+/=.]+$/.test(code)).toBe(true);
    // pasted with line breaks and spaces, it still reads
    const back = importCareer(`  ${code.slice(0, 40)}\n${code.slice(40)}  `)!;
    expect(back).toEqual(JSON.parse(JSON.stringify(c)));
  });
  it('anything else is refused, never half-read', () => {
    for (const bad of ['', 'hello', 'DTH1.', 'DTH1.!!!', 'DTH1.' + btoa('{"version":99}'), 'DTH1.' + btoa('not json'), 'DTH2.' + exportCareer(freshCareer()).slice(5)]) expect(importCareer(bad)).toBeNull();
  });
});

describe('Career: failing an organ', () => {
  it('costs a tenth of the gold held, after its cleared waves are paid; a win or an endless run costs nothing', async () => {
    const c = freshCareer(); c.gold = 200;
    const s = newGame(1); s.goldEarned = 20; s.phase = 'defeat';
    expect(onOrganEnd(c, s)).toBe(20); expect(c.gold).toBe(220 - 22);
    const career = await import('../src/career'); expect(career.lastGoldLost).toBe(22);
    const w = freshCareer(); w.gold = 200; const v = newGame(0); v.phase = 'victory'; onOrganEnd(w, v); expect(w.gold).toBeGreaterThan(200); expect(career.lastGoldLost).toBe(0);
    const e = freshCareer(); e.gold = 200; const x = newGame(0, NO_PERKS, undefined, 3); x.phase = 'defeat'; onOrganEnd(e, x); expect(e.gold).toBe(200); expect(career.lastGoldLost).toBe(0);
  });
  it('never costs more than the cap, however much gold is held', async () => {
    const career = await import('../src/career');
    const c = freshCareer(); c.gold = 5000; const s = newGame(1); s.phase = 'defeat';
    onOrganEnd(c, s); expect(career.lastGoldLost).toBe(CONFIG.defeatGoldCap); expect(c.gold).toBe(5000 - CONFIG.defeatGoldCap);
  });
});
