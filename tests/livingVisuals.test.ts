// Phase 1's remaining visuals: each organ's own motion, infected vessels, the music following the pressure, and the
// vitals card in the panel. All drawn or heard only; these check the pure parts that decide what is drawn.
import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { idleStrength, liverShift, perfusionPhase, peristalsis, marrowCells, gaze, drawOrganIdle } from '../src/organIdle';
import { invasion, scar, stepLook, freshLook } from '../src/vesselWear';
import { pressureOf, notesAt } from '../src/music';
import { roster, comboStatus, waveCardHtml, weakTo, type WaveCardIn } from '../src/wavePanel';
import { conditionOf } from '../src/vitals';
import { LEVELS } from '../src/config';

/** A canvas context that accepts every call and draws nothing. */
function nullCtx(): CanvasRenderingContext2D {
  const grad = { addColorStop: () => {} };
  return new Proxy({}, {
    get: (_t, k) => (k === 'createRadialGradient' || k === 'createLinearGradient' ? () => grad : () => {}),
    set: () => true,
  }) as unknown as CanvasRenderingContext2D;
}

describe('each organ\'s own motion', () => {
  it('is full when healthy, weaker as the organ greys and gone once it has failed', () => {
    expect(idleStrength(conditionOf(1))).toBe(1);
    const mid = idleStrength(conditionOf(0.4)), low = idleStrength(conditionOf(0.1));
    expect(mid).toBeLessThan(1); expect(low).toBeLessThan(mid); expect(low).toBeGreaterThan(0);
    expect(idleStrength(conditionOf(0.5), 1)).toBe(0);
  });
  it('the liver rides the diaphragm a few units, quicker as it weakens', () => {
    for (let t = 0; t < 20; t += 0.37) expect(Math.abs(liverShift(t, 0))).toBeLessThanOrEqual(3.2);
    // count the swings in 20 s: more breaths when it is labouring
    const swings = (e: number) => { let n = 0; for (let t = 0.01; t < 20; t += 0.01) if (Math.sign(liverShift(t, e)) !== Math.sign(liverShift(t - 0.01, e))) n++; return n; };
    expect(swings(1)).toBeGreaterThan(swings(0));
  });
  it('a kidney pulse spreads once a beat, from the hilum out', () => {
    for (let t = 0; t < 5; t += 0.13) { const p = perfusionPhase(t, 1.1); expect(p).toBeGreaterThanOrEqual(0); expect(p).toBeLessThan(1); }
    expect(perfusionPhase(0.5, 1)).toBeCloseTo(0.5);
  });
  it('peristalsis runs down the stomach about three times a minute, and less often as it fails', () => {
    const waves = (h: number) => { let n = 0, was = -1; for (let t = 0; t < 120; t += 0.05) { const p = peristalsis(t, h); if (p >= 0 && was < 0) n++; was = p; } return n; };
    expect(waves(1)).toBe(6);
    expect(waves(0.4)).toBeLessThan(waves(1));
    for (let t = 0; t < 40; t += 0.3) { const p = peristalsis(t, 1); expect(p === -1 || (p >= 0 && p < 1)).toBe(true); }
  });
  it('the marrow sends out fewer new cells as it weakens, the same ones every frame', () => {
    expect(marrowCells(3, 1).length).toBe(14);
    expect(marrowCells(3, 0.5).length).toBe(7);
    expect(marrowCells(3, 0).length).toBe(0);
    expect(marrowCells(4.2, 1)).toEqual(marrowCells(4.2, 1));
    for (const c of marrowCells(7.7, 1)) { expect(c.alpha).toBeGreaterThanOrEqual(0); expect(c.alpha).toBeLessThanOrEqual(1); }
    expect(new Set(marrowCells(1, 1).map((c) => c.kind))).toEqual(new Set(['red', 'white', 'platelet']));
  });
  it('the eye holds its gaze, then flicks to a new point', () => {
    expect(gaze(0.1)).toEqual(gaze(2.2));
    expect(gaze(0.1)).not.toEqual(gaze(2.4));
  });
  it('draws for every organ, healthy, failing and recovering, without error', () => {
    const ctx = nullCtx();
    for (const L of LEVELS) for (const [frac, heal, fail] of [[1, 0, 0], [0.2, 0, 0], [0.5, 1, 0], [0, 0, 0.5]] as const) {
      expect(() => drawOrganIdle(ctx, L.id, L.map.center, L.map.rx, L.map.ry, 12.3, conditionOf(frac), frac, heal, 1.1, fail)).not.toThrow();
    }
  });
});

describe('infected vessels', () => {
  it('reads how heavily a vessel is invaded, a boss counting for many', () => {
    expect(invasion(0, false)).toBe(0);
    expect(invasion(4, false)).toBe(0.5);
    expect(invasion(20, false)).toBe(1);
    expect(invasion(1, true)).toBeGreaterThan(invasion(6, false));
  });
  it('scars a vessel by what has leaked up it, for good', () => {
    expect(scar(0)).toBe(0);
    expect(scar(2)).toBeGreaterThan(0); expect(scar(8)).toBeGreaterThan(scar(2)); expect(scar(100)).toBeLessThanOrEqual(1);
    let v = freshLook();
    for (let i = 0; i < 600; i++) v = stepLook(v, 0, false, 6, 0.1); // a minute with nothing in it
    expect(v.wear).toBeCloseTo(scar(6));
  });
  it('glows quickly when invaded and settles more slowly once it is clear', () => {
    let v = freshLook();
    for (let i = 0; i < 10; i++) v = stepLook(v, 8, false, 0, 0.1);
    expect(v.load).toBeGreaterThan(0.9);
    const up = v.load;
    for (let i = 0; i < 10; i++) v = stepLook(v, 0, false, 0, 0.1);
    expect(v.load).toBeLessThan(up); expect(v.load).toBeGreaterThan(0.4);
  });
  it('wears from pathogens lingering in it, cleared slowly, never past its limit', () => {
    let v = freshLook();
    for (let i = 0; i < 300; i++) v = stepLook(v, 8, false, 0, 0.1); // 30 s full of pathogens
    expect(v.soil).toBeGreaterThan(0.3); expect(v.wear).toBe(v.soil);
    for (let i = 0; i < 3000; i++) v = stepLook(v, 8, false, 0, 0.1);
    expect(v.soil).toBe(0.7);
    const worn = v.soil;
    for (let i = 0; i < 100; i++) v = stepLook(v, 0, false, 0, 0.1);
    expect(v.soil).toBeLessThan(worn); expect(v.soil).toBeGreaterThan(0.6);
  });
});

describe('music that follows the pressure', () => {
  it('reads the pressure from pathogens near the organ, how many, the health gone and a boss', () => {
    const calm = pressureOf({ near: 0, count: 0, health: 1, boss: false });
    expect(calm).toBe(0);
    expect(pressureOf({ near: 4, count: 25, health: 0, boss: true })).toBe(1);
    expect(pressureOf({ near: 2, count: 5, health: 1, boss: false })).toBeGreaterThan(calm);
    expect(pressureOf({ near: 2, count: 5, health: 0.5, boss: false })).toBeGreaterThan(pressureOf({ near: 2, count: 5, health: 1, boss: false }));
  });
  it('without pressure, plays as before', () => {
    for (const mood of ['calm', 'wave', 'boss'] as const) for (let st = 0; st < 64; st++) expect(notesAt(mood, st, 0)).toEqual(notesAt(mood, st));
  });
  it('thickens a wave as the pressure rises', () => {
    const count = (p: number, voice: string) => { let n = 0; for (let st = 0; st < 64; st++) n += notesAt('wave', st, p).filter((x) => x.voice === voice).length; return n; };
    expect(count(0, 'pulse')).toBe(0);
    expect(count(0.4, 'pulse')).toBe(32);
    expect(count(0.6, 'arp')).toBeGreaterThan(count(0.4, 'arp'));
    expect(count(0.9, 'pulse')).toBeGreaterThan(count(0.6, 'pulse'));
  });
  it('between waves, rings fewer bells as the organ weakens', () => {
    const bells = (p: number) => { let n = 0; for (let st = 0; st < 400; st++) n += notesAt('calm', st, p).filter((x) => x.voice === 'bell').length; return n; };
    expect(bells(0.35)).toBeLessThan(bells(0));
  });
});

describe('the wave card', () => {
  const base = (over: Partial<WaveCardIn> = {}): WaveCardIn => ({ title: 'Two vessels', inWave: false, coming: [], comingCount: 0, combos: [], vesselName: (v) => `${v} vessel`, combosOpen: false, pic: (t) => `[${t}]`, ...over });
  it('lists who is coming, by kind in the order they arrive, a boss marked', () => {
    expect(roster([{ type: 'saureus' }, { type: 'ecoli' }, { type: 'saureus' }])).toEqual([{ type: 'saureus', n: 2, boss: false }, { type: 'ecoli', n: 1, boss: false }]);
    expect(roster([{ type: 'colony' }])[0].boss).toBe(true);
  });
  it('keeps its rows in one order while a wave is fought, however the arrivals thin out', () => {
    const of = (ts: string[]) => roster(ts.map((type) => ({ type: type as 'saureus' })), true).map((a) => a.type);
    const full = of(['virus', 'ecoli', 'saureus', 'ecoli']);
    expect(of(['ecoli', 'saureus', 'virus'])).toEqual(full);
    expect(of(['saureus', 'ecoli'])).toEqual(full.filter((t) => t !== 'virus'));
  });
  it('finds the combinations the build can set off, and where', () => {
    const known = ['igg', 'igm', 'cmp', 'iga'] as const;
    const st = comboStatus([{ type: 'igg', entry: 'left' }, { type: 'cmp', entry: 'left' }, { type: 'igm', entry: 'right' }, { type: 'iga', entry: 'lower' }], ['white', 'neutrophil'], [...known], { cascade: 3 });
    const by = Object.fromEntries(st.map((c) => [c.id, c]));
    expect(by.cascade).toMatchObject({ ready: true, where: ['left'], fired: 3 });
    expect(by.agglut).toMatchObject({ ready: false, where: [] }); // IgM and complement on different vessels
    expect(by.net).toMatchObject({ ready: true, where: ['lower'] }); // IgA, and neutrophils to send
    expect(by.degran).toBeUndefined(); // IgE not met yet
    expect(by.antiviral).toBeUndefined();
    // neutrophils not on this organ: the net isn't offered
    expect(comboStatus([], ['white'], [...known], {}).some((c) => c.id === 'net')).toBe(false);
  });
  it('says what each coming pathogen is weak to, from the nodes the player has met', () => {
    // a bacterium: an IgG aimed at it; thin-walled ones also complement, once it is known
    expect(weakTo('saureus', ['igm', 'igg'])).toBe('weak to IgG aimed at it');
    expect(weakTo('ecoli', ['igm', 'igg'])).toBe('weak to IgG aimed at it');
    expect(weakTo('ecoli', ['igm', 'igg', 'cmp'])).toBe('weak to IgG aimed at it, Complement');
    // not a bacterium: IgG does a quarter, so the others are named (only those met)
    expect(weakTo('virus', ['igm', 'igg'])).toBe('weak to IgM (IgG does little)');
    expect(weakTo('virus', ['igm', 'igg', 'ige', 'ifn'])).toBe('weak to IgM, IgE, Interferon (IgG does little)');
    // a boss has its own card; a player who has met no IgG yet is told nothing untrue
    expect(weakTo('colony', ['igm', 'igg'])).toBe('');
    expect(weakTo('saureus', ['igm'])).toBe('');
  });
  it('shows it as those nodes\' own pictures, one short row to a kind, the words kept for a hover and a screen reader', () => {
    const h = waveCardHtml(base({ coming: [{ type: 'saureus', n: 3, boss: false }, { type: 'virus', n: 2, boss: false }], comingCount: 5, nodes: ['igm', 'igg'], nodePic: (n) => `{${n}}` }));
    expect(h).toContain('role="img" aria-label="weak to IgG aimed at it" title="weak to IgG aimed at it">{igg}</span>');
    // under "weak to" stand only the nodes it is weak to: that IgG does little is said in the words, never drawn there
    expect(h).toContain('role="img" aria-label="weak to IgM (IgG does little)" title="weak to IgM (IgG does little)">{igm}</span>');
    // the column says once what it is, not on every row
    expect(h.match(/>weak to</g)).toHaveLength(1);
    // in a wave the list is only what is still to come: no advice there, the map is busy enough
    expect(waveCardHtml(base({ inWave: true, coming: [{ type: 'saureus', n: 3, boss: false }], comingCount: 3, nodes: ['igm', 'igg'], nodePic: (n) => `{${n}}` }))).not.toContain('weak to');
    // nothing to say yet (no IgG met): no empty column
    expect(waveCardHtml(base({ coming: [{ type: 'saureus', n: 3, boss: false }], comingCount: 3, nodes: ['igm'], nodePic: (n) => `{${n}}` }))).not.toContain('weak to');
  });
  it('where an IgG would first have to borrow its target, the price stands by its picture, and nowhere else in the panel', () => {
    const h = waveCardHtml(base({ coming: [{ type: 'saureus', n: 3, boss: false }, { type: 'ecoli', n: 2, boss: false }, { type: 'virus', n: 2, boss: false }], comingCount: 7, nodes: ['igm', 'igg'], nodePic: (n) => `{${n}}`, borrow: (b) => (b === 'ecoli' ? 40 : 0) }));
    expect(h).toContain('aria-label="weak to IgG aimed at it (40 energy more to borrow its target)" title="weak to IgG aimed at it (40 energy more to borrow its target)">{igg}<small>+40</small></span>');
    expect(h.match(/\+40/g)).toHaveLength(1);
    expect(readFileSync('src/main.ts', 'utf8')).not.toMatch(/borrowHtml|a === 'borrow'|what === 'borrow'/);
  });
  it('shows a picture of each pathogen that is coming, and how many', () => {
    const h = waveCardHtml(base({ coming: [{ type: 'saureus', n: 3, boss: false }, { type: 'virus', n: 2, boss: false }], comingCount: 5 }));
    expect(h).toContain('[saureus]'); expect(h).toContain('[virus]'); expect(h).toContain('×3'); expect(h).toContain('5 pathogens');
  });
  it('gives the wave its name and its advice between waves, when there is still time to build', () => {
    const w = { title: 'Fast viruses', hint: 'Put an IgA beside their vessel.' };
    expect(waveCardHtml(base({ ...w }))).toContain('Fast viruses'); expect(waveCardHtml(base({ ...w }))).toContain('Put an IgA beside their vessel.');
    expect(waveCardHtml(base({ ...w, inWave: true }))).not.toContain('Put an IgA');
  });
  it('says what a boss does in its own row, so it needs no card of its own', () => {
    const h = waveCardHtml(base({ coming: [{ type: 'colony', n: 4, boss: true }], comingCount: 4, bossNote: () => 'Burst it and three staph spill out.' }));
    expect(h).toContain('class="boss"'); expect(h).toContain('Boss'); expect(h).toContain('Burst it and three staph spill out.');
  });
  it('repeats nothing the top bar and the rail of cells already show: no health, pulse or immune meter', () => {
    const h = waveCardHtml(base({ inWave: true, coming: [{ type: 'saureus', n: 3, boss: false }], comingCount: 3 }));
    for (const w of ['Health', 'a min', 'Stable', 'Immune', 'Combo<']) expect(h).not.toContain(w);
    expect(h).toContain('Still to come'); expect(h).toContain('3 pathogens');
  });
  it('keeps a hidden wave hidden, but for a boss in it', () => {
    const h = waveCardHtml(base({ coming: null, comingCount: 9, hint: 'Viruses first.' }));
    expect(h).toContain('hidden'); expect(h).not.toContain('Viruses first.');
    expect(waveCardHtml(base({ comingCount: 0, title: '', combos: [] }))).toBe('');
  });
  it('names the vessels a combination is ready on', () => {
    const h = waveCardHtml(base({ combos: [{ id: 'cascade', ready: true, where: ['left'], fired: 0 }, { id: 'agglut', ready: false, where: [], fired: 2 }] }));
    expect(h).toContain('Combinations: 1 of 2 ready'); expect(h).toContain('ready on the left vessel'); expect(h).toContain('set off 2×');
  });
});
