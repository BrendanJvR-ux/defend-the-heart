import { describe, it, expect } from 'vitest';
import { CONFIG, NODE_TYPES, LEVELS } from '../src/config';
import * as M from '../src/level';
import { newGame, startWave, step, placeNode, nodeAt, buildCheck, iggBuildCheck, setPriority, prioritiesFor, resumeGame, distinctionsOf, freshTally, type State } from '../src/sim';
import { snapshot } from '../src/career';
import { revealed, HEART_FEVER_WAVE, HEART_ACTIVATION_WAVE } from '../src/reveal';
import { quiet, mk, finishWave } from './players';

const run = (s: State, sec: number) => { for (let k = 0; k < sec * 30; k++) step(s, 1 / 30); };
function beside(v: string, x: { x: number; y: number }) {
  const ves = M.VESSELS[v as keyof typeof M.VESSELS]; let at = 0, best = Infinity;
  for (let d = 0; d < ves.length; d += 4) { const q = M.pointAt(ves, d), e = Math.hypot(q.x - x.x, q.y - x.y); if (e < best) { best = e; at = d; } }
  return at;
}
/** One IgM on vessel 0 (its first own site), two pathogens in its reach: a weak one further in, a strong one behind. */
function duel(priority?: 'first' | 'strong' | 'weak' | 'last') {
  const s = newGame(0); s.nodes = []; s.energy = 999;
  const v = M.VESSEL_IDS[0], site = M.SITES.find((x) => x.vessel === v && x.index >= 0 && !nodeAt(s, x.id))!;
  placeNode(s, site.id, 'igm'); if (priority) setPriority(s, site.id, priority);
  startWave(s); quiet(s);
  const at = beside(v, site), weak = mk(s, 'saureus', v, at + 20), strong = mk(s, 'saureus', v, at - 20);
  weak.hp = weak.maxHp = 500; strong.hp = strong.maxHp = 5000;
  for (const p of [weak, strong]) { p.slow = 0.0001; p.slowT = 99; }
  run(s, 1.5);
  return { s, weak, strong, site };
}

describe('Targeting priorities', () => {
  it('unset, a node fires at the one furthest in, as before; Strongest or Last turns it to the other', () => {
    const a = duel(), b = duel('first'), c = duel('strong'), d = duel('last');
    expect(a.weak.hp).toBeLessThan(500); expect(a.strong.hp).toBe(5000);
    expect(b.weak.hp).toBe(a.weak.hp);
    expect(c.strong.hp).toBeLessThan(5000); expect(c.weak.hp).toBe(500);
    expect(d.strong.hp).toBeLessThan(5000);
  });
  it('only nodes that fire take one, only IgG may prefer its target; the choice is saved and comes back', () => {
    expect(prioritiesFor('ifn')).toEqual([]); expect(prioritiesFor('igd')).toEqual([]);
    expect(prioritiesFor('igm')).not.toContain('aimed'); expect(prioritiesFor('igg')).toContain('aimed');
    const s = newGame(0); s.energy = 999;
    const site = M.SITES.find((x) => x.index >= 0 && !nodeAt(s, x.id))!;
    placeNode(s, site.id, 'igm');
    expect(setPriority(s, site.id, 'aimed')).toBe(false);
    expect(setPriority(s, site.id, 'weak')).toBe(true);
    const back = resumeGame(snapshot(s), s.perks);
    expect(nodeAt(back, site.id)!.priority).toBe('weak');
  });
  it('a node counts the damage it deals', () => {
    const { s, site } = duel();
    expect(nodeAt(s, site.id)!.dealt).toBeGreaterThan(0);
  });
});

describe('Wave summary and distinctions', () => {
  it('each distinction only when it was met', () => {
    const t = freshTally(20);
    expect(distinctionsOf(t, 0, 20, 20)).toEqual([]); // nothing destroyed: no flawless
    t.kills = 6; t.furthest = 0.3; t.sent = 0;
    expect(distinctionsOf(t, 0, 20, 20).map((d) => d.id)).toEqual(['flawless', 'nocells', 'overwhelming']);
    expect(distinctionsOf(t, 2, 18, 20).map((d) => d.id)).toEqual(['overwhelming']);
    t.chain = 5; t.bosses = 1; t.rescue = true; t.iggHits = 8; t.iggGood = 8; t.hpStart = 5; t.furthest = 1;
    expect(distinctionsOf(t, 0, 2, 20).map((d) => d.id)).toEqual(['flawless', 'rescue', 'targeting', 'chain', 'nocells', 'comeback', 'odds', 'boss']);
  });
  it('a cleared wave leaves its summary, and pays its distinctions up to the cap', () => {
    const s = newGame(0); startWave(s); quiet(s);
    s.wt!.kills = 6; s.wt!.furthest = 0.2;
    const e0 = s.energy; finishWave(s);
    const w = s.lastSummary!;
    expect(w.wave).toBe(1); expect(w.loss).toBe(0);
    expect(w.distinctions.length).toBeGreaterThan(0);
    expect(w.bonus).toBe(Math.min(CONFIG.distinctions.maxEnergy, w.distinctions.length * CONFIG.distinctions.energy));
    expect(s.energy - e0).toBe(w.energy + w.bonus);
  });
});

describe('The heart opens a little at a time, a first time only', () => {
  it('IgM and a white cell first; more each wave; everything for anyone else', () => {
    expect(revealed(true, 1)).toMatchObject({ nodes: ['igm'], units: ['white'] });
    expect(revealed(true, 2).nodes).toEqual(['igm']);
    expect(revealed(true, 3).nodes).toEqual(['igm', 'iga']);
    expect([...revealed(true, 3).fresh]).toEqual(['iga']);
    expect(revealed(true, 5).nodes).toEqual(['igm', 'igg', 'iga']);
    expect(revealed(true, 6).units).toEqual(['white', 'neutrophil']);
    expect([...revealed(true, 6).fresh]).toEqual(['neutrophil']);
    // the rest wait until the heart is cleared
    expect(revealed(true, 10).nodes).not.toContain('ige');
    expect(revealed(true, 10).units).not.toContain('basophil');
    expect(revealed(false, 1).nodes).toEqual(NODE_TYPES);
  });
});

describe('The kinds of node an organ offers', () => {
  it('are those that can be placed on it, on every organ: none is listed that a site then refuses', () => {
    // (the panel and the ring offered complement and IgD on the lungs, and a replayed heart interferon; a press said “unlocks on the liver”)
    for (let i = 0; i < LEVELS.length; i++) {
      const s = newGame(i); s.energy = 9999;
      expect(revealed(false, 1, i).nodes, LEVELS[i].organ).toEqual(NODE_TYPES.filter((t) => (t === 'igg' ? iggBuildCheck(s, M.SITES[0].id) : buildCheck(s, M.SITES[0].id, t)).ok));
    }
    expect(revealed(false, 1, 0).nodes).toEqual(['igm', 'igg', 'iga', 'ige']); expect(revealed(false, 1, 1).nodes).toContain('cmp'); expect(revealed(false, 1, 1).nodes).not.toContain('ifn'); expect(revealed(false, 1, 3).nodes).toEqual(NODE_TYPES);
    expect(revealed(true, 10, 0).nodes).toEqual(['igm', 'igg', 'iga']); // (a first time on the heart: as its waves bring them)
  });
});

describe('the heart as ten teaching waves', () => {
  it('has ten waves ending with its boss, no hijackers (the lungs bring them), and each wave says what it teaches', () => {
    const W = LEVELS[0].waves;
    expect(W).toHaveLength(10);
    expect(W[9].groups.some((g) => g.type === 'colony')).toBe(true);
    expect(W.flatMap((w) => w.groups).some((g) => g.type === 'hijacker')).toBe(false);
    expect(LEVELS[1].waves.flatMap((w) => w.groups).some((g) => g.type === 'hijacker')).toBe(true);
    for (const w of W) expect(w.hint.length).toBeGreaterThan(40);
    // a kind is shown on the wave whose note teaches it
    expect(W[2].hint).toMatch(/IgA/); expect(W[4].hint).toMatch(/IgG/); expect(W[5].hint).toMatch(/neutrophil/);
    expect(W[7].hint).toMatch(/fever/); expect(W[8].hint).toMatch(/activation/);
    expect(HEART_FEVER_WAVE).toBe(8); expect(HEART_ACTIVATION_WAVE).toBe(9);
  });
  it('the friendly names stand beside the real ones, and the descriptions still say what each does', () => {
    expect([CONFIG.nodes.igm.role, CONFIG.nodes.igg.role, CONFIG.nodes.iga.role, CONFIG.cells.neutrophil.role, CONFIG.cells.basophil.role])
      .toEqual(['guardian', 'sniper', 'binder', 'devourer', 'amplifier']);
    expect(CONFIG.nodes.iga.blurb).toMatch(/slow/i);
  });
});
