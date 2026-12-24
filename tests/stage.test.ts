// How the play is staged (src/stage.ts) and the combat spectacle's bookkeeping (src/spectacle.ts): both only draw,
// so what matters is that the drawing never disagrees with the game: the organ grows only into room its build sites
// leave, a pathogen is never shown far from where the game has it, and the words for a run of kills follow the rules
// (and never the simulation).
import { describe, it, expect } from 'vitest';
import { LEVELS, CONFIG, type PathogenType } from '../src/config';
import { loadLevel, SITES, LEVEL, VESSEL_IDS, VESSELS, pointAt } from '../src/level';
import { pathogenAt } from '../src/inspect';
import { organShow, beadRing, ringRoom, intoFootprint, SITE_ROOM, shownPos, shownSize, classOf, drawOrder, PATHOGEN_SHOW, SPREAD_MAX, figureScale } from '../src/stage';
import { newGame, pathogenPos, step, STEP, type Pathogen, type State } from '../src/sim';
import { act } from '../src/replay';
import { causeOf, noteKill, stepStreak, freshStreak, tierOf, TIERS, WINDOW, CALLOUT, SYNERGY, type Cause } from '../src/spectacle';

describe('the organ drawn larger than its footprint', () => {
  it('every organ grows (the heart by a third), and every build site keeps its room from the ring of beads', () => {
    LEVELS.forEach((_, i) => {
      loadLevel(i);
      const k = organShow(LEVEL, SITES);
      expect(k, LEVEL.id).toBeGreaterThanOrEqual(1.06);
      expect(k, LEVEL.id).toBeLessThanOrEqual(LEVEL.id === 'heart' ? 1.35 : 1.25);
      expect(ringRoom(LEVEL, k, SITES), LEVEL.id).toBeGreaterThanOrEqual(SITE_ROOM);
      // 12% to 80% more of the picture than before
      expect(k * k).toBeGreaterThanOrEqual(1.12);
    });
    loadLevel(0);
    expect(organShow(LEVEL, SITES)).toBe(1.34);
  });
  it('an endless stage with more sites still leaves each its room', () => {
    LEVELS.forEach((_, i) => {
      for (const extra of [3, 6, 9]) {
        loadLevel(i, { extraSites: extra });
        const k = organShow(LEVEL, SITES);
        expect(k, `${LEVEL.id} +${extra}`).toBeGreaterThanOrEqual(1);
        expect(ringRoom(LEVEL, k, SITES), `${LEVEL.id} +${extra}`).toBeGreaterThanOrEqual(SITE_ROOM);
      }
    });
    loadLevel(0);
  });
  it('the ring of beads stands outside the drawn organ, and nothing of the game moves: the vessels end where they did', () => {
    LEVELS.forEach((_, i) => {
      loadLevel(i);
      const k = organShow(LEVEL, SITES), ring = beadRing(LEVEL, k);
      if (LEVEL.id !== 'heart') { expect(ring.rx).toBeGreaterThan(LEVEL.map.rx * k); expect(ring.ry).toBeGreaterThan(LEVEL.map.ry * k); }
      // (the larger drawing covers no more than the last stretch of a vessel: its end is never deeper than 45 units in)
      for (const v of VESSEL_IDS) {
        const end = pointAt(VESSELS[v], VESSELS[v].length), c = LEVEL.map.center;
        const f = Math.hypot((end.x - c.x) / (LEVEL.map.rx * k), (end.y - c.y) / (LEVEL.map.ry * k));
        if (LEVEL.id !== 'heart' && !LEVEL.intoOrgan) expect((1 - f) * Math.min(LEVEL.map.rx, LEVEL.map.ry) * k, `${LEVEL.id} ${v}`).toBeLessThan(60);
      }
    });
    loadLevel(0);
  });
  it('a click on the drawn organ is a click on the organ', () => {
    loadLevel(0);
    const c = LEVEL.map.center, k = 1.34;
    // a point 120 units out lies outside the heart's footprint (100) but on its drawing
    const p = intoFootprint(LEVEL, k, { x: c.x + 120, y: c.y });
    expect(Math.hypot(p.x - c.x, p.y - c.y)).toBeLessThan(100);
    const far = intoFootprint(LEVEL, k, { x: c.x + 160, y: c.y });
    expect(Math.hypot(far.x - c.x, far.y - c.y)).toBeGreaterThan(100);
  });
});

describe('pathogens drawn larger and spread across the vessel', () => {
  const fight = (): State => {
    loadLevel(0);
    const s = newGame(0);
    s.wave = 7; act(s, 'start');
    for (let i = 0; i < 60 * 9; i++) step(s, STEP);
    return s;
  };
  it('each class is drawn larger, within the brief\'s ranges', () => {
    expect(PATHOGEN_SHOW.small).toBeGreaterThanOrEqual(1.25); expect(PATHOGEN_SHOW.small).toBeLessThanOrEqual(1.4);
    expect(PATHOGEN_SHOW.standard).toBeGreaterThanOrEqual(1.2); expect(PATHOGEN_SHOW.standard).toBeLessThanOrEqual(1.3);
    expect(PATHOGEN_SHOW.boss).toBeGreaterThanOrEqual(1.25); expect(PATHOGEN_SHOW.boss).toBeLessThanOrEqual(1.5);
    for (const t of Object.keys(CONFIG.pathogens) as PathogenType[]) expect(shownSize(t)).toBe(PATHOGEN_SHOW[classOf(t)]);
  });
  it('where a small window draws the whole map small, the figures on it are drawn a little larger again', () => {
    expect(figureScale(0.66)).toBe(1); // 1440 × 900 in a wave: the view alone makes them large enough
    expect(figureScale(0.46)).toBeGreaterThan(1.1); // 1024 × 768
    expect(figureScale(0.3)).toBeCloseTo(1.15, 9); // a phone held sideways: never more than that, or neighbours cover each other
    for (let x = 0.3, was = 2; x < 0.8; x += 0.01) { const k = figureScale(x); expect(k).toBeLessThanOrEqual(was + 1e-9); was = k; }
    // a click finds a pathogen as large as it is drawn
    const s = fight(), p = s.pathogens.find((q) => q.hp > 0 && q.s > 0)!, at = shownPos(p); s.pathogens = [p];
    const edge = (k: number) => { let d = 0; while (pathogenAt(s, { x: at.x + d, y: at.y }, 0, k)) d++; return d; };
    expect(edge(1.15) / edge(1)).toBeGreaterThan(1.08);
  });
  it('a pathogen is never drawn further than SPREAD_MAX from where the game has it, a boss exactly there', () => {
    const s = fight();
    expect(s.pathogens.length).toBeGreaterThan(3);
    for (const p of s.pathogens) {
      const a = pathogenPos(p), b = shownPos(p), d = Math.hypot(a.x - b.x, a.y - b.y);
      expect(d).toBeLessThanOrEqual(SPREAD_MAX + 1e-6);
      expect(b.angle).toBe(a.angle);
    }
    const boss = { ...s.pathogens[0], type: (Object.keys(CONFIG.pathogens) as PathogenType[]).find((t) => CONFIG.pathogens[t].boss)! } as Pathogen;
    expect(shownPos(boss)).toEqual(pathogenPos(boss));
  });
  it('drawing them changes nothing in the game: the same state plays on to the same end', () => {
    const a = fight(), b = fight();
    for (const p of a.pathogens) { shownPos(p); shownSize(p.type); }
    drawOrder(a.pathogens, (p) => p.s);
    for (let i = 0; i < 600; i++) { step(a, STEP); step(b, STEP); }
    expect(a.pathogens.map((p) => [p.id, p.s, p.hp])).toEqual(b.pathogens.map((p) => [p.id, p.s, p.hp]));
    expect([a.heartHp, a.killed, a.energy]).toEqual([b.heartHp, b.killed, b.energy]);
  });
  it('the dangerous are drawn last (on top): bosses over bacteria over the small, the nearer the organ the later', () => {
    const types = Object.keys(CONFIG.pathogens) as PathogenType[];
    const boss = types.find((t) => CONFIG.pathogens[t].boss)!, bact = types.find((t) => CONFIG.pathogens[t].taxon && !CONFIG.pathogens[t].boss)!;
    const list = [{ id: 1, type: boss, s: 10 }, { id: 2, type: 'virus' as PathogenType, s: 900 }, { id: 3, type: bact, s: 50 }, { id: 4, type: 'virus' as PathogenType, s: 100 }, { id: 5, type: bact, s: 500 }];
    const order = drawOrder(list, (p) => p.s).map((p) => p.id);
    expect(order).toEqual([4, 2, 3, 5, 1]);
    expect(list.map((p) => p.id)).toEqual([1, 2, 3, 4, 5]); // (the game's own list is left as it was)
  });
});

describe('what finished a pathogen, read from the game\'s own effects', () => {
  const fx = (o: Partial<State['fx']>) => ({ fx: { tethers: [], engulfs: [], breaches: [], strikes: [], recoil: null, beat: 0, beats: 0, bossKills: 0, ...o }, rings: [] }) as unknown as Pick<State, 'fx' | 'rings'>;
  const strike = (kind: string, tx: number, ty: number, t = 0.05) => ({ kind, nodeId: 1, pid: 1, x: 0, y: 0, tx, ty, t, dur: 0.3 });
  it('the freshest strike at the place names it; nothing near leaves it unnamed', () => {
    expect(causeOf(fx({}), { x: 100, y: 100 })).toBe('other');
    expect(causeOf(fx({ strikes: [strike('clamp', 104, 98)] as never }), { x: 100, y: 100 })).toBe('igm');
    expect(causeOf(fx({ strikes: [strike('sight', 104, 98)] as never }), { x: 100, y: 100 })).toBe('igg');
    expect(causeOf(fx({ strikes: [strike('bolt', 104, 98)] as never }), { x: 100, y: 100 })).toBe('ige');
    expect(causeOf(fx({ strikes: [strike('pore', 104, 98)] as never }), { x: 100, y: 100 })).toBe('cmp');
    expect(causeOf(fx({ strikes: [strike('clamp', 400, 98)] as never }), { x: 100, y: 100 })).toBe('other'); // (too far)
    expect(causeOf(fx({ strikes: [strike('clamp', 104, 98, 0.2), strike('sight', 101, 99, 0.02)] as never }), { x: 100, y: 100 })).toBe('igg');
    expect(causeOf(fx({ tethers: [{ nodeId: 1, pid: 1, x: 0, y: 0, tx: 100, ty: 100, t: 0.03, dur: 0.5 }] }), { x: 100, y: 100 })).toBe('iga');
    expect(causeOf(fx({ engulfs: [{ pid: 1, type: 'virus', x: 98, y: 100, angle: 0, boss: false, t: 0.01, dur: 0.5 }] }), { x: 100, y: 100 })).toBe('cell');
  });
});

describe('the words for a run of kills', () => {
  const kill = (t: number, cause: Cause = 'igm', x = 500, y = 400) => ({ t, x, y, cause });
  it('the tiers are 5, 8, 10 and 12: what the measured density of kills allows (the top one is the most ever seen)', () => {
    expect(TIERS.map((x) => x.n)).toEqual([5, 8, 10, 12]);
    expect([0, 4, 5, 7, 8, 9, 10, 11, 12, 60].map(tierOf)).toEqual([-1, -1, 0, 0, 1, 1, 2, 2, 3, 3]);
  });
  it('five kills inside the window set off the first; fewer, or five spread out, do not', () => {
    const a = freshStreak();
    for (const t of [1, 1.1, 1.2, 1.3]) expect(noteKill(a, kill(t))).toBeNull();
    const c = noteKill(a, kill(1.4));
    expect(c?.text).toBe('Immune cascade'); expect(c?.n).toBe(5); expect(c?.x).toBe(500);
    const b = freshStreak();
    for (const t of [1, 1 + WINDOW, 1 + 2 * WINDOW, 1 + 3 * WINDOW, 1 + 4 * WINDOW, 1 + 5 * WINDOW].map((t) => t + 0.1)) expect(noteKill(b, kill(t))).toBeNull();
  });
  it('a growing run moves up through the tiers, each shown once', () => {
    const st = freshStreak(), said: string[] = [];
    for (let i = 0; i < 24; i++) { const c = noteKill(st, kill(2 + i * 0.05)); if (c) said.push(`${c.text} ${c.n}`); }
    expect(said).toEqual(['Immune cascade 5', 'Mass clearance 8', 'Total eradication 10', 'Overwhelming response 12']);
  });
  it('a long dense fight is not a stream of words: a tier waits for the run to drop under it and for its cooldown', () => {
    const st = freshStreak(); let said = 0;
    // four kills a second for 30 seconds: the run never drops under the first tier
    for (let i = 0; i < 120; i++) if (noteKill(st, kill(5 + i * 0.25))) said++;
    expect(said).toBeLessThanOrEqual(2);
    // bursts of five, two seconds apart: no more often than the first tier's cooldown allows
    const b = freshStreak(), at: number[] = [];
    for (let burst = 0; burst < 12; burst++) for (let i = 0; i < TIERS[0].n; i++) { const t = 10 + burst * 2 + i * 0.1; if (noteKill(b, kill(t))) at.push(t); }
    for (let i = 1; i < at.length; i++) expect(at[i] - at[i - 1]).toBeGreaterThanOrEqual(TIERS[0].cool);
    expect(at.length).toBeGreaterThanOrEqual(2);
  });
  it('a run shared between antibodies and white cells is a perfect synergy, not more often than its cooldown', () => {
    const st = freshStreak();
    const causes: Cause[] = ['igm', 'cell', 'igg', 'cell', 'ige'];
    let last = null as ReturnType<typeof noteKill>;
    causes.forEach((c, i) => { last = noteKill(st, kill(3 + i * 0.1, c)) ?? last; });
    expect(last?.text).toBe(SYNERGY.text); expect(last?.tier).toBe(0);
    // nodes alone: the tier's own name
    const b = freshStreak(); let own = null as ReturnType<typeof noteKill>;
    for (let i = 0; i < 5; i++) own = noteKill(b, kill(3 + i * 0.1, 'igm')) ?? own;
    expect(own?.text).toBe('Immune cascade');
  });
  it('a callout shows for a moment and goes; the clock going back (a retried wave) clears the run', () => {
    const st = freshStreak();
    for (let i = 0; i < 5; i++) noteKill(st, kill(4 + i * 0.1));
    expect(st.now).not.toBeNull();
    stepStreak(st, 4.4 + CALLOUT + 0.1);
    expect(st.now).toBeNull();
    for (let i = 0; i < 5; i++) noteKill(st, kill(30 + i * 0.1));
    stepStreak(st, 2); // (the wave was retried: the game's clock is earlier than the run's kills)
    expect(st.kills.length).toBe(0); expect(st.now).toBeNull();
  });
});
