// Immune Evolution Update, phase 8: the end screens' debrief (src/debrief.ts). What it says is read from the game's
// own records, and the research it recommends answers the weakness those records show.
import { describe, it, expect } from 'vitest';
import * as M from '../src/level';
import { newGame, resumeGame, placeNode, startWave, sendUnit, step, STEP, type State } from '../src/sim';
import { quiet, mk } from './players';
import { freshCareer, buy, UPGRADES, snapshot, saveCareer, loadCareer, type Career, type UpgradeId, type KV } from '../src/career';
import { findings, adviceFor, debriefOf, trainedKind } from '../src/debrief';
import { opened } from './labHelp';

/** A heart in mid-defence with a few nodes, to write a run's records onto. */
function run(phase: State['phase'] = 'defeat'): State {
  const s = newGame(0); s.nodes = []; s.energy = 1000;
  for (const site of M.SITES.slice(0, 5)) placeNode(s, site.id, 'igm');
  s.energy = 0; s.phase = phase; if (phase === 'defeat') s.heartHp = 0;
  return s;
}
const ids = (s: State) => findings(s).map((f) => f.id);
const rich = (n = 4): Career => { const c = opened(freshCareer(), n); c.gold = 100000; return c; };

describe('the debrief: what the run showed', () => {
  it('fast viruses that kept reaching the organ are named, with the health they cost', () => {
    const s = run(); s.leaks.byType = { virus: 6, saureus: 1 }; s.stats.waveLoss = [0, 3, 4];
    const f = findings(s)[0];
    expect(f.id).toBe('viruses'); expect(f.said).toMatch(/fast-moving viruses: 6 of the 7 health/); expect(f.want[0]).toBe('affinity');
  });
  it('a bacterium that kept getting through points at IgG; a boss at the heavy hitters', () => {
    const a = run(); a.leaks.byType = { saureus: 8 }; a.stats.waveLoss = [0, 8];
    expect(findings(a)[0]).toMatchObject({ id: 'bacterium', want: ['dmg-igg', 'affinity'] });
    expect(findings(a)[0].said).toMatch(/kept getting through: 8 of the 8/);
    const b = run(); b.leaks.byType = { flu: 5 }; b.stats.waveLoss = [0, 5]; // (the Mother virus: a boss first, a virus second)
    expect(findings(b)[0].id).toBe('boss'); expect(findings(b)[0].want[0]).toBe('dmg-ige');
  });
  it('a storm that cost a real share of the health lost comes first', () => {
    const s = run(); s.stats.stormLoss = 3; s.stats.waveLoss = [0, 5]; s.leaks.byType = { virus: 2 };
    expect(ids(s)[0]).toBe('storm'); expect(findings(s)[0].want).toEqual(['tolerance', 'homeostasis']);
    const mild = run(); mild.stats.stormLoss = 1; mild.stats.waveLoss = [0, 9]; mild.leaks.byType = { virus: 8 };
    expect(ids(mild)).not.toContain('storm');
  });
  it('white cells lost or taken over, three or more, are a finding of their own', () => {
    const s = run(); s.stats.cellsLost = 2; s.stats.infections = 1;
    expect(ids(s)).toContain('cells');
    expect(findings(s).find((f) => f.id === 'cells')!.said).toMatch(/2 white cells lost, 1 taken over/);
    const few = run(); few.stats.cellsLost = 2;
    expect(ids(few)).not.toContain('cells');
  });
  it('the sim counts a white cell killed on a vessel', () => {
    const s = newGame(0); s.nodes = []; startWave(s); quiet(s);
    // (a cell walks on through what it meets: a file of twelve meningococci is more than one white cell survives)
    const v = M.VESSEL_IDS[0];
    for (let k = 0; k < 12; k++) { const p = mk(s, 'meningo', v, M.VESSELS[v].length * (0.2 + 0.04 * k)); p.hp = p.maxHp = 1e9; }
    s.stock.white = 1; s.energy = 5000;
    expect(sendUnit(s, 'white', v)).toBe(true);
    for (let i = 0; i < 60 * 90 && !(s.stats.cellsLost ?? 0) && s.phase === 'combat'; i++) step(s, STEP);
    expect(s.stats.cellsLost).toBe(1);
  });
  it('a lost organ with sites standing empty and no energy for a node lacked resources', () => {
    const s = run(); s.leaks.byType = {}; // (five nodes on the heart's sites, no energy)
    expect(M.SITES.length - s.nodes.length).toBeGreaterThanOrEqual(Math.ceil(M.SITES.length / 3));
    expect(ids(s)).toContain('resources');
    expect(findings(s).find((f) => f.id === 'resources')!.want[0]).toBe('startEnergy');
    const flush = run(); flush.energy = 900;
    expect(ids(flush)).not.toContain('resources');
  });
  it('breaches that took a real share of the health point at the organ\'s own aid', () => {
    const s = run('victory'); s.heartHp = 9; s.energy = 500; s.leaks.byType = { saureus: 1, virus: 1, ecoli: 1, strep: 1, pneumo: 1, kleb: 1, hib: 1, tb: 1 } as never; s.stats.waveLoss = [0, 8];
    expect(ids(s)).toContain('breaches'); expect(findings(s).find((f) => f.id === 'breaches')!.want[0]).toBe('reserve');
  });
  it('a flawless win is said to be one, and the node kind that did the work is named last', () => {
    const s = run('victory'); s.energy = 500; s.stats.nodeKills = { igm: 20, igg: 4 }; s.stats.waveLoss = [0, 0, 0];
    expect(ids(s)).toEqual(['flawless', 'strength']);
    expect(findings(s)[0].want).toEqual(['perfect', 'funding', 'dmg-igm', 'affinity']);
    expect(findings(s)[1].said).toBe('Your IgM nodes did the most work: 20 kills.');
  });
  it('what got through before a reload or a wave tried again is still known after it', () => {
    // a heart that viruses and one bacterium really reached, by two vessels
    const s = newGame(0); startWave(s); quiet(s);
    const [a, b] = M.VESSEL_IDS, through = (type: Parameters<typeof mk>[1], v: string) => { mk(s, type, v, M.VESSELS[v].length + 1); step(s, STEP); };
    const far = mk(s, 'virus', M.VESSEL_IDS[2], 0); far.hp = far.maxHp = 1e9; // (keeps the wave open)
    through('virus', a); through('virus', a); through('virus', b); through('saureus', b);
    expect(Object.keys(s.leaks.byType).sort()).toEqual(['saureus', 'virus']); expect(Object.keys(s.leaks.byVessel)).toHaveLength(2);
    const c = rich(), before = debriefOf(c, s); expect(before.danger?.type).toBe('virus'); expect(before.danger!.health).toBeGreaterThan(0);
    // the save holds the tally, and the game read back from it says the same
    const run = snapshot(s); expect(run.leaks).toEqual({ byVessel: s.leaks.byVessel, byType: s.leaks.byType });
    const back = resumeGame(run); expect(back.leaks).toEqual(s.leaks); expect(debriefOf(c, back).danger).toEqual(before.danger);
    const d: Record<string, string> = {}, kv: KV = { get: (k) => d[k] ?? null, set: (k, v) => { d[k] = v; } };
    c.run = run; saveCareer(kv, c); expect(resumeGame(loadCareer(kv).run!).leaks).toEqual(s.leaks);
    // a game with nothing lost saves no tally; an older save, with none, starts from nothing as it always did
    expect(snapshot(newGame(0)).leaks).toBeUndefined();
    const old = snapshot(s); delete old.leaks; expect(resumeGame(old).leaks).toEqual({ byVessel: {}, byType: {} });
    // and a tally from elsewhere is read with care
    const odd = snapshot(s); odd.leaks = { byVessel: { nowhere: 5, [a]: -2, [b]: 3 }, byType: { virus: 4, dragon: 9, saureus: Infinity } as Record<string, number>, remade: 1e9 };
    expect(resumeGame(odd).leaks).toEqual({ byVessel: { [b]: 3 }, byType: { virus: 4 } });
  });
  it('nothing is made up when the records are empty', () => {
    const s = run('victory'); s.energy = 500; s.stats.waveLoss = [0, 2]; s.heartHp = 18; // (2 health to a storm-free, leak-free cause: nothing to say)
    expect(findings(s)).toEqual([]);
    expect(debriefOf(rich(), s)).toEqual({ tower: null, damage: null, combo: 0, danger: null, finding: null, advice: null });
  });
});

describe('the debrief: the research recommended', () => {
  it('is the first wish that is open and not finished', () => {
    const c = rich();
    expect(adviceFor(c, ['affinity', 'dmg-iga'])!.id).toBe('affinity');
    expect(adviceFor(c, ['affinity'])!.next).toBe('Every lymph node hits 2% harder.');
    for (let i = 0; i < UPGRADES.affinity.prices.length; i++) expect(buy(c, 'affinity').ok).toBe(true);
    expect(adviceFor(c, ['affinity', 'dmg-iga'])!.id).toBe('dmg-iga'); // (the first is at its maximum)
  });
  it('skips a department not yet open, and gives nothing when every wish is closed or finished', () => {
    const c = freshCareer(); c.gold = 100000; // (only the antibody, metabolic and collection departments are open)
    expect(adviceFor(c, ['reserve', 'repair', 'second', 'affinity'])!.id).toBe('affinity');
    expect(adviceFor(c, ['reserve', 'tolerance'])).toBeNull();
  });
  it('gives the research a locked wish needs first, as the way to it', () => {
    const c = rich();
    const a = adviceFor(c, ['second'])!; // second ← repair ← reserve
    expect(a.id).toBe('reserve'); expect(a.toward).toBe('second');
    expect(buy(c, 'reserve').ok).toBe(true);
    expect(adviceFor(c, ['second'])).toMatchObject({ id: 'repair', toward: 'second' });
    expect(buy(c, 'repair').ok).toBe(true);
    const direct = adviceFor(c, ['second'])!;
    expect(direct.id).toBe('second'); expect(direct.toward).toBeUndefined();
  });
  it('says whether the next rank is within the career\'s gold', () => {
    const poor = opened(freshCareer()); poor.gold = 10;
    expect(adviceFor(poor, ['affinity'])!.stand).toMatchObject({ state: 'available', price: 15, rank: 0 });
    poor.gold = 15;
    expect(adviceFor(poor, ['affinity'])!.stand.state).toBe('affordable');
  });
  it('the whole debrief: the best node, the worst pathogen, the finding and its research', () => {
    const s = run(); s.leaks.byType = { virus: 6, saureus: 1 }; s.stats.waveLoss = [0, 7];
    s.nodes[0].kills = 3; s.nodes[2].kills = 9; s.stats.nodeKills = { igm: 12 };
    const d = debriefOf(rich(), s);
    expect(d.tower).toEqual({ name: 'IgM — Guardian', kills: 9, vessel: s.nodes[2].vessel });
    // the node that dealt the most damage is its own line (it need not be the one with the most kills), and the best combo
    expect(d.damage).toBeNull(); expect(d.combo).toBe(0);
    s.nodes[0].dealt = 812.6; s.nodes[2].dealt = 300; s.stats.bestCombo = 7;
    const d2 = debriefOf(rich(), s);
    expect(d2.damage).toEqual({ name: 'IgM — Guardian', dealt: 813, vessel: s.nodes[0].vessel }); expect(d2.combo).toBe(7);
    expect(d.danger).toEqual({ type: 'virus', name: 'Virus', health: 6 });
    expect(d.finding!.id).toBe('viruses'); expect(d.advice!.id).toBe('affinity');
    // with that research finished and the rest of the wish list too, the next finding that research can answer is used
    const c = rich(); for (const id of ['affinity', 'dmg-iga', 'dmg-igm'] as UpgradeId[]) while (buy(c, id).ok);
    const e = debriefOf(c, s);
    expect(e.finding!.id).not.toBe('viruses'); expect(e.advice).not.toBeNull();
  });
  it('trainedKind reads a training\'s node kind', () => {
    expect(trainedKind('dmg-igg')).toBe('igg'); expect(trainedKind('affinity')).toBeNull();
  });
});
