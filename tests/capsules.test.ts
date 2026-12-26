// Capsules (2026-12-26, the owner's wish: combinations must be essential): some pathogens come in a capsule that soaks
// up most of what single defences do to them, and any immune combination that catches one opens it.
import { describe, it, expect } from 'vitest';
import { CONFIG, LEVELS } from '../src/config';
import * as M from '../src/level';
import { income, soakOf, step, newGame, startWave, sendUnit, hurt, waveSpawns, isVirus, type State, type LymphNode } from '../src/sim';
import { onIggHit, onIgmHit, degranulation } from '../src/synergy';
import { comboStatus, roster, waveCardHtml } from '../src/wavePanel';
import { pairCover } from '../src/pairs';
import { inspectHtml } from '../src/inspect';
import { mk, quiet, tick } from './players';

const K = CONFIG.capsules;
function bare(level = 0): State { const s = newGame(level); startWave(s); quiet(s); s.nodes = []; return s; }
const still = (p: { slow: number; slowT: number }) => { p.slow = 1e-6; p.slowT = 1e9; };
const node = (s: State, type: LymphNode['type'], site = M.SITES[0]): LymphNode => {
  const n: LymphNode = { id: s.nextId++, site: site.id, vessel: site.vessel, type, cd: 1e9, flash: 0, targets: [], wavesFought: 0 };
  s.nodes.push(n); return n;
};
const capsules = (w: number, level: number) => waveSpawns(w, level).filter((x) => x.capsule);

describe('a capsule', () => {
  it('soaks up most of what nodes and cells do, and nothing of an antibiotic', () => {
    const s = bare(), p = mk(s, 'saureus', M.VESSEL_IDS[0], 200); p.capsule = true;
    const h = p.hp; hurt(s, p, 10, false, 'node', 'igm'); const lost = h - p.hp;
    expect(lost).toBeCloseTo(10 * K.soak, 5); expect(K.soak).toBeLessThanOrEqual(0.4);
    const g = p.hp; hurt(s, p, 10, false, 'antibiotic'); expect(g - p.hp).toBeCloseTo(10, 5);
  });
  it('soaks up less on Easy, for a player still learning the pairs', () => {
    const at = (mode: 'easy' | 'normal' | 'hard' | 'brutal') => { const s = bare(); s.perks = { ...s.perks, mode }; return soakOf(s); };
    expect(at('easy')).toBeGreaterThan(2 * at('normal')); expect(at('normal')).toBe(K.soak); expect(at('hard')).toBe(K.soak); expect(at('brutal')).toBe(K.soak);
  });
  it('is opened by every combination that takes bacteria', () => {
    const v = M.VESSEL_IDS[0];
    { const s = bare(), p = mk(s, 'saureus', v, 200); p.capsule = true; p.cmp = 3; p.cmpT = 3; onIggHit(s, p); expect(p.capsule).toBeFalsy(); }
    { const s = bare(), n = node(s, 'igm'), p = mk(s, 'saureus', v, 200); p.capsule = true; p.cmp = 2; p.cmpT = 3; onIgmHit(s, p, 10, n.id); expect(p.capsule, 'agglutination, though it is alone').toBeFalsy(); }
    { const s = bare(1), p = mk(s, 'saureus', M.VESSEL_IDS[0], 200); p.capsule = true; p.igeT = 2; degranulation(s, M.pointAt(M.VESSELS[M.VESSEL_IDS[0]], 200), 90); expect(p.capsule).toBeFalsy(); }
  });
  it('slips a neutrophil, unless an IgA has coated the bacterium: then the net takes it whole', () => {
    for (const coated of [false, true]) {
      const s = bare(), v = M.VESSEL_IDS[0], p = mk(s, 'saureus', v, 300); p.capsule = true; still(p); if (coated) p.netT = 99;
      expect(sendUnit(s, 'neutrophil', v)).toBe(true); tick(s, 9);
      expect(p.hp > 0).toBe(!coated); expect(s.stats.combos?.net ?? 0).toBe(coated ? 1 : 0);
      if (!coated) expect(p.hp).toBeGreaterThan(p.maxHp * 0.5);
    }
  });
  it('pays a little energy when it is opened, so a combination helps to pay for itself', () => {
    const s = bare(), v = M.VESSEL_IDS[0], p = mk(s, 'saureus', v, 200), e = s.energy; p.capsule = true; p.cmp = 3; p.cmpT = 3;
    onIggHit(s, p); expect(p.hp).toBeGreaterThan(0); expect(s.energy - e).toBe(K.pays);
  });
  it('goes on to both halves when what it wraps divides', () => {
    const s = bare(), p = mk(s, 'saureus', M.VESSEL_IDS[0], 100); p.capsule = true; still(p); p.divideT = 0.01; p.slow = 1;
    tick(s, 0.5); expect(s.pathogens.length).toBe(2); expect(s.pathogens.every((x) => x.capsule)).toBe(true);
  });
});

describe('where capsules come', () => {
  it('on the heart from the wave that teaches the Immune Net, where there was none before', () => {
    for (let w = 1; w <= 5; w++) expect(capsules(w, 0), `wave ${w}`).toHaveLength(0);
    for (let w = 6; w <= 9; w++) { const c = capsules(w, 0); expect(c.length, `wave ${w}`).toBeGreaterThan(0); }
  });
  it('on every later organ from its second wave, only on bacteria, never on a boss', () => {
    for (let i = 1; i < LEVELS.length; i++) {
      expect(capsules(1, i)).toHaveLength(0);
      for (let w = 2; w < LEVELS[i].waves.length; w++) expect(capsules(w, i).length, `${LEVELS[i].id} ${w}`).toBeGreaterThan(0);
      expect(LEVELS[i].waves.every((_, w) => capsules(w + 1, i).every((x) => !!CONFIG.pathogens[x.type].taxon && !isVirus(x.type) && !CONFIG.pathogens[x.type].boss))).toBe(true);
    }
  });
  it('up one vessel at first and more later, so a pair of defences can be built for them; the same vessels again, wave after wave', () => {
    const up = (w: number, i: number) => new Set(capsules(w, i).map((x) => x.vessel)).size;
    for (let i = 0; i < LEVELS.length; i++) {
      const from = i ? K.from : K.heart, n = LEVELS[i].waves.length;
      expect(up(from, i), LEVELS[i].id).toBe(1);
      for (let w = from; w <= n; w++) expect(up(w, i)).toBeLessThanOrEqual(1 + Math.floor((w - from) / K.every));
      const all = Array.from({ length: n - from }, (_, k) => [...new Set(capsules(from + k, i).map((x) => x.vessel))]);
      expect(new Set(all.flat()).size, `${LEVELS[i].id}: not somewhere new each time`).toBeLessThan(M.VESSEL_IDS.length + 5);
      expect(all.slice(1).some((vs, k) => vs.some((v) => all[k].includes(v))), `${LEVELS[i].id}: a vessel comes again`).toBe(true);
    }
  });
  it('is the same every time a wave is asked for', () => expect(waveSpawns(4, 2)).toEqual(waveSpawns(4, 2)));
});

describe('the Immune Net reaches the bacteria as they come', () => {
  it('catches the next bacterium in a file, spaced as the heart\'s waves space them', () => {
    const w = waveSpawns(6, 0).filter((x) => x.type === 'saureus' && x.vessel === 'left');
    const gap = (w[1].at - w[0].at) * CONFIG.pathogens.saureus.speed;
    expect(CONFIG.synergy.net.radius).toBeGreaterThan(gap);
  });
});

describe('a cell sent as half of a pair is worth several sent alone', () => {
  const file = (s: State, type: 'saureus' | 'virus', n: number) => { const v = M.VESSEL_IDS[0]; return Array.from({ length: n }, (_, i) => { const p = mk(s, type, v, 700 - i * 60); still(p); return p; }); };
  it('a neutrophil that casts a net goes on to cast more, past the reach of the IgA too; one with nothing coated takes one bacterium', () => {
    for (const coated of [false, true]) {
      const s = bare(), ps = file(s, 'saureus', 12); if (coated) ps[0].netT = 99; // (the first it meets is enough: it carries the antibodies on)
      sendUnit(s, 'neutrophil', M.VESSEL_IDS[0]); tick(s, 9);
      expect(ps.filter((p) => p.hp <= 0).length).toBe(coated ? CONFIG.synergy.net.casts * (1 + CONFIG.synergy.net.extra) : 1);
      expect(s.cells.length).toBe(0);
    }
    expect(CONFIG.synergy.net.casts).toBeGreaterThanOrEqual(2);
  });
  it('a net takes the bacteria in capsules first', () => {
    const s = bare(), ps = file(s, 'saureus', 5), c = CONFIG.synergy.net.casts; ps[0].netT = 99; ps[1].netT = 99; ps[2].capsule = true;
    CONFIG.synergy.net.casts = 1; sendUnit(s, 'neutrophil', M.VESSEL_IDS[0]); tick(s, 9); CONFIG.synergy.net.casts = c;
    expect(ps[0].hp <= 0 && ps[2].hp <= 0).toBe(true); expect(ps.filter((p) => p.hp <= 0).length).toBe(3);
  });
  it('a lymphocyte an interferon has primed kills more before it dies', () => {
    const kills = (field: boolean) => {
      const s = bare(1), site = [...M.SITES].sort((a, b) => b.at - a.at)[0], v = site.vessel; if (field) node(s, 'ifn', site);
      const ps = Array.from({ length: 8 }, (_, i) => { const p = mk(s, 'virus', v, 20 + i * 1.5); p.hp = p.maxHp = 5; still(p); return p; }); s.energy = 500;
      const hops = CONFIG.synergy.antiviral.hops; CONFIG.synergy.antiviral.hops = 0; sendUnit(s, 'lymphocyte', v); tick(s, 12); CONFIG.synergy.antiviral.hops = hops;
      return ps.filter((p) => p.hp <= 0).length;
    };
    expect(kills(false)).toBe(CONFIG.cells.lymphocyte.kills); expect(kills(true)).toBe(CONFIG.cells.lymphocyte.kills + CONFIG.synergy.antiviral.primed); expect(CONFIG.synergy.antiviral.primed).toBeGreaterThanOrEqual(2);
  });
});

describe('whether a pair can work together', () => {
  it('two on one vessel that share no stretch of it are no pair, and one branch of a fork is only part', () => {
    const s = newGame(1), on = (type: LymphNode['type'], id: string): LymphNode => ({ id: 1, site: id, vessel: M.siteById(id).vessel, type, cd: 0, flash: 0, targets: [], wavesFought: 0 });
    const e = 'left', sites = M.SITES.filter((x) => M.entryOf(x.vessel) === e), get = (a: string, b: string) => pairCover(s, 'agglut', e, [on('igm', a), on('cmp', b)]);
    const seen = new Set(sites.flatMap((a) => sites.filter((b) => b !== a).map((b) => get(a.id, b.id))));
    expect([...seen].sort()).toEqual(['all', 'none', 'part']);
    expect(pairCover(s, 'agglut', e, [on('igm', sites[0].id)])).toBe('none');
  });
  it('a pair the card calls ready does open the capsules that come up the vessel; one that misses is told apart', () => {
    const fires = (want: 'all' | 'none') => {
      const s = bare(0), e = 'left', sites = M.SITES.filter((x) => M.entryOf(x.vessel) === e);
      for (const a of sites) for (const b of sites) if (a !== b) {
        s.nodes = []; const n = node(s, 'igm', a), c = node(s, 'cmp', b); n.cd = c.cd = 0;
        if (pairCover(s, 'agglut', e) === want) { const p = mk(s, 'saureus', e, 0); p.capsule = true; p.hp = p.maxHp = 1e4; tick(s, 40); return p.capsule ? 'shut' : 'open'; }
      }
      return 'no such pair';
    };
    expect(fires('all')).toBe('open'); expect(fires('none')).toBe('shut');
  });
  it('the card says when a pair stands too far apart', () => {
    const c = comboStatus([{ type: 'igm', entry: 'left' }, { type: 'cmp', entry: 'left' }], [], ['igm', 'cmp'], {}, () => 'part');
    expect(c[0]).toMatchObject({ ready: false, where: [], part: ['left'] });
    const html = waveCardHtml({ title: 'A', inWave: false, coming: [], capsules: ['left'], comingCount: 9, combosOpen: false, combos: c, vesselName: (v) => v, pic: () => '' });
    expect(html).toContain('a pair that misses some'); expect(html).toContain('too far apart on the left');
  });
});

describe('what the player is told', () => {
  const card = (nodes: { type: LymphNode['type']; entry: string }[]) => waveCardHtml({ title: 'A wave', inWave: false, coming: roster(waveSpawns(7, 0)), capsules: [...new Set(waveSpawns(7, 0).filter((x) => x.capsule).map((x) => M.entryOf(x.vessel)))], comingCount: 20, combosOpen: false, combos: comboStatus(nodes, ['neutrophil'], ['igm', 'iga', 'igg'], {}), vesselName: (v) => v, pic: () => '' });
  it('the wave card counts the capsules, says what opens them and up which vessel they come, and warns while nothing there can', () => {
    const bareCard = card([]);
    expect(bareCard).toMatch(/\d+ in capsules/); expect(bareCard).toContain('Only a combination opens a capsule'); expect(bareCard).toContain('<b>lower</b>: none ready');
    expect(bareCard).toMatch(/<details data-v="combos" open>/);
    const ready = card([{ type: 'iga', entry: 'lower' }]);
    expect(ready).toContain('Only a combination opens a capsule'); expect(ready).toContain('<b>lower</b>: Immune Net'); expect(ready).not.toContain('none ready');
    // one on another vessel does not help there
    expect(card([{ type: 'iga', entry: 'left' }])).toContain('<b>lower</b>: none ready');
    // nor does the one that takes viruses only
    const lungs = waveCardHtml({ title: 'A', inWave: false, coming: [], capsules: ['left'], comingCount: 9, combosOpen: false, combos: comboStatus([{ type: 'ifn', entry: 'left' }], ['lymphocyte'], ['igm', 'ifn'], {}), vesselName: (v) => v, pic: () => '' });
    expect(lungs).toContain('<b>left</b>: none ready');
  });
  it('a wave without capsules says nothing of them', () => {
    expect(waveCardHtml({ title: 'A', inWave: false, coming: roster(waveSpawns(1, 0)), comingCount: 5, combosOpen: false, combos: [], vesselName: (v) => v, pic: () => '' })).not.toContain('capsule');
  });
  it('a pathogen\'s card says it is in a capsule', () => {
    const s = bare(), p = mk(s, 'saureus', M.VESSEL_IDS[0], 200); expect(inspectHtml(s, p)).not.toContain('capsule');
    p.capsule = true; expect(inspectHtml(s, p)).toContain('In a capsule');
  });
});

describe('the waves before the capsules cost something too', () => {
  it('on the first four organs a pathogen is tougher before the first capsules come than after, on the campaign only', () => {
    for (let i = 0; i < 4; i++) {
      const from = i ? K.from : K.heart, hp = (w: number, stage = 0) => { const s = newGame(i, undefined, undefined, stage); s.wave = w; startWave(s); let n = 0; while (!s.pathogens.length && n++ < 600) step(s, 1 / 30); const p = s.pathogens[0]; return p.maxHp / CONFIG.pathogens[p.type].hp; };
      expect(hp(from - 1) / hp(from), LEVELS[i].id).toBeGreaterThan(1.05);
      expect(hp(1, 1) / hp(2, 1), 'not in endless').toBeLessThan(1.1);
    }
  });
});

describe('a tighter economy on the early organs', () => {
  /** What an organ can pay by the time wave `w` is built for, everything killed and nothing let through. */
  const purse = (i: number, w: number) => {
    const L = LEVELS[i]; let e = L.startEnergy;
    for (let k = 1; k < w; k++) {
      const s = newGame(i); s.wave = k; const mul = (L.income ?? 1) * ((1 + CONFIG.incomeRamp.taper * CONFIG.incomeRamp.pivot) / (1 + CONFIG.incomeRamp.taper * (k - 1)));
      e += waveSpawns(k, i).reduce((a, x) => a + Math.round(CONFIG.pathogens[x.type].bounty * (CONFIG.pathogens[x.type].boss ? 1 : CONFIG.waveLength.bounty) * mul), 0) + Math.round(CONFIG.waveClearEnergy(k) * mul);
    }
    return e;
  };
  /** The places filled and every node raised to its third form, at the average price of a kind. */
  const everything = (i: number) => {
    M.loadLevel(i); const n = M.SITES.length, kinds = (['igm', 'igg', 'iga'] as const), av = (f: (t: 'igm' | 'igg' | 'iga') => number) => kinds.reduce((a, t) => a + f(t), 0) / 3;
    return { fill: n * av((t) => CONFIG.nodes[t].cost), all: n * av((t) => CONFIG.nodes[t].cost + CONFIG.nodeLevels.energy[t][1] + CONFIG.nodeLevels.energy[t][2]) };
  };
  it('half way through each of the first four organs, all the energy there has been fills less than half of the places', () => {
    for (let i = 0; i < 4; i++) { const w = Math.ceil(LEVELS[i].waves.length / 2); expect(purse(i, w) / everything(i).fill, LEVELS[i].id).toBeLessThan(0.5); }
  });
  it('by the last wave of each, it buys less than a third of every place filled and every node at its third form', () => {
    for (let i = 0; i < 4; i++) expect(purse(i, LEVELS[i].waves.length) / everything(i).all, LEVELS[i].id).toBeLessThan(0.33);
  });
  it('duels keep the incomes they had: both sides were balanced on them', () => {
    const was: Record<string, number> = { heart: 0.79, lungs: 1.45, liver: 1.1, kidney: 1.6 };
    for (const [id, x] of Object.entries(was)) { const s = newGame(LEVELS.findIndex((L) => L.id === id)); s.attack = true as never; expect(income(s), id).toBeCloseTo(x * 1.7 * (LEVELS[s.level].handicap?.income ?? 1), 5); }
  });
  it('a third form costs a good deal more than another node of its kind', () => {
    for (const t of Object.keys(CONFIG.nodeLevels.energy) as LymphNode['type'][]) expect(CONFIG.nodeLevels.energy[t][2]).toBeGreaterThanOrEqual(CONFIG.nodes[t].cost * 1.75);
  });
});
