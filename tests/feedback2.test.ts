// The polish pass's combat feedback, read from what the game really did and kept beside it (src/combatFeel.ts,
// src/spectacle.ts): a health bar that falls smoothly behind a blow, the energy a kill pays rising from where it fell
// (several close together gathered into one figure), a blow a defence turned, and the nodes that made a combination.
// And the two facts the game notes for them on its passing effects, which change no rule.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { CONFIG, LEVELS } from '../src/config';
import * as M from '../src/level';
import { newGame, startWave, step, STEP, hurt, lastKept, placeNode, nodeRange, type State, type Ring, type LymphNode } from '../src/sim';
import { onIggHit, onIgmHit } from '../src/synergy';
import { trailStep, TRAIL, addReward, rewardLook, REWARD, turnedOf, TURNED_AT, flashStep, FLASH, leakShake, LEAK_SHAKE, type Reward, type Flash } from '../src/combatFeel';
import { bruiseSize } from '../src/battleFx';
import { comboNodes, COMBO_NODES, nameCombo, NAME_EVERY, NAME_CATCH, freshStreak, noteLinks, linksAt, streakOf, LINK_FOR } from '../src/spectacle';
import { snapshot } from '../src/career';
import { glanceLook } from '../src/impactArt';
import { mk, quiet } from './players';

describe('a health bar falls smoothly behind a blow', () => {
  it('first seen, it is where the health is; a blow leaves a pale trail that waits a moment, then falls to it', () => {
    let tr = trailStep(undefined, 1, 0.016); expect(tr.k).toBe(1);
    tr = trailStep(tr, 0.6, 0.016); expect(tr.k).toBe(1); // (just struck: the loss still shows)
    let t = 0; while (tr.k > 0.6 + 1e-6 && t < 3) { const was = tr.k; tr = trailStep(tr, 0.6, 1 / 60); t += 1 / 60; expect(tr.k).toBeLessThanOrEqual(was); expect(tr.k).toBeGreaterThanOrEqual(0.6); }
    expect(t).toBeGreaterThan(TRAIL.hold); expect(t).toBeLessThan(0.7);
  });
  it('never shows less than the health, follows healing at once, and waits again for each new blow', () => {
    let tr = trailStep(undefined, 0.5, 0.016); tr = trailStep(tr, 0.8, 0.016); expect(tr.k).toBe(0.8);
    tr = trailStep(tr, 0.7, 0.016); const held = tr.k; tr = trailStep(tr, 0.7, TRAIL.hold * 0.5); expect(tr.k).toBe(held);
    tr = trailStep(tr, 0.55, 0.016); tr = trailStep(tr, 0.55, TRAIL.hold * 0.6); expect(tr.k, 'the second blow holds it again').toBe(held);
    for (let i = 0; i < 400; i++) tr = trailStep(tr, 0.55, 1 / 60); expect(tr.k).toBeCloseTo(0.55, 9);
  });
  it('under a ceaseless rain of blows it still drains: the band never waits longer than its limit', () => {
    let tr = trailStep(undefined, 1, 1 / 60), hp = 1, widest = 0;
    for (let i = 0; i < 180; i++) { if (i % 5 === 0) hp -= 0.03; tr = trailStep(tr, hp, 1 / 60); widest = Math.max(widest, tr.k - hp); }
    expect(widest).toBeLessThan(0.03 * (TRAIL.most + TRAIL.hold) * 12 + 0.03 + 1e-9); expect(widest).toBeGreaterThan(0.03);
  });
  it('a slow burn opens no band: the bar simply follows', () => {
    let tr = trailStep(undefined, 1, 1 / 60), hp = 1;
    for (let i = 0; i < 120; i++) { hp -= TRAIL.blow * 0.3; tr = trailStep(tr, hp, 1 / 60); expect(tr.k - hp).toBeLessThan(1e-9); }
  });
  it('stands still while no time passes (the game paused)', () => { let tr = trailStep(undefined, 1, 0); tr = trailStep(tr, 0.4, 0); const k = tr.k; for (let i = 0; i < 50; i++) tr = trailStep(tr, 0.4, 0); expect(tr.k).toBe(k); });
});

describe('the energy a kill pays, rising from where it fell', () => {
  it('one kill, one small figure: it rises, and fades by the end of its life', () => {
    const list: Reward[] = []; addReward(list, { x: 100, y: 100, pay: 6 }, 10); expect(list).toHaveLength(1); expect(list[0].n).toBe(6);
    const a = rewardLook(list[0], 10.05), b = rewardLook(list[0], 10 + REWARD.life * 0.6), c = rewardLook(list[0], 10 + REWARD.life + 0.01);
    expect(a.alpha).toBeGreaterThan(0); expect(b.rise).toBeGreaterThan(a.rise); expect(c.alpha).toBe(0);
  });
  it('several close together, close in time, are gathered into one figure that says the sum', () => {
    const list: Reward[] = []; for (let i = 0; i < 5; i++) addReward(list, { x: 100 + i * 12, y: 100 - i * 6, pay: 4 }, 10 + i * 0.05);
    expect(list).toHaveLength(1); expect(list[0].n).toBe(20); expect(list[0].count).toBe(5);
    expect(rewardLook(list[0], 10.2 + REWARD.life * 0.9).alpha, 'its life runs from the last that joined it').toBeGreaterThan(0);
  });
  it('far apart, or long after, each is its own', () => {
    const list: Reward[] = []; addReward(list, { x: 100, y: 100, pay: 4 }, 10); addReward(list, { x: 100 + REWARD.reach + 30, y: 100, pay: 4 }, 10.02); addReward(list, { x: 100, y: 100, pay: 4 }, 10 + REWARD.join + 0.2);
    expect(list.map((r) => r.n)).toEqual([4, 4, 4]);
  });
  it('a dense wave never fills the map with figures: past the most allowed, a kill joins the nearest', () => {
    const list: Reward[] = []; for (let i = 0; i < 40; i++) addReward(list, { x: (i % 10) * 200, y: Math.floor(i / 10) * 200, pay: 3 }, 10 + i * 0.01);
    expect(list.length).toBeLessThanOrEqual(REWARD.most); expect(list.reduce((k, r) => k + r.n, 0), 'none is lost from the sum').toBe(120);
  });
  it('nothing paid, nothing shown; and the spent are cleared away', () => {
    const list: Reward[] = []; addReward(list, { x: 1, y: 1, pay: 0 }, 5); expect(list).toHaveLength(0);
    addReward(list, { x: 1, y: 1, pay: 2 }, 5); addReward(list, { x: 900, y: 1, pay: 2 }, 5 + REWARD.life + 1); expect(list).toHaveLength(1); expect(list[0].x).toBe(900);
  });
  it('the game notes what each kill paid on its ring, and pays exactly what it paid before', () => {
    const s = newGame(0); s.nodes = []; startWave(s); quiet(s);
    const p = mk(s, 'saureus', M.VESSEL_IDS[0], 200), e0 = s.energy; hurt(s, p, 1e6, true, 'node', 'igm');
    const ring = s.rings.find((r) => r.kind === 'pop')!; expect(ring.pay).toBeGreaterThan(0); expect(s.energy - e0).toBe(ring.pay);
    // (one of the extra an inflamed vessel brought pays nothing, and says nothing)
    const x = mk(s, 'saureus', M.VESSEL_IDS[0], 220); x.extra = true; const e1 = s.energy; s.rings.length = 0; hurt(s, x, 1e6, true, 'node', 'igm');
    expect(s.energy).toBe(e1); expect(s.rings.find((r) => r.kind === 'pop')!.pay).toBeUndefined();
  });
});

describe('a blow a defence turned', () => {
  it('is one that lost a good part of itself to a capsule, a wall or a coat: not a weak blow that landed whole', () => {
    expect(turnedOf(1)).toBe(false); expect(turnedOf(TURNED_AT + 0.01)).toBe(false); expect(turnedOf(TURNED_AT - 0.01)).toBe(true); expect(turnedOf(undefined)).toBe(false);
  });
  it('the game notes on the hit how much of it got through: all of it on a bare bacterium, a part on one in a capsule', () => {
    const land = (capsule: boolean) => {
      const s = newGame(0); s.nodes = []; s.energy = 1e5; const site = M.wallsOf(M.ENTRY_IDS[0])[6]; placeNode(s, site.id, 'igm'); startWave(s); quiet(s);
      const p = mk(s, 'spyogenes', site.vessel, site.at); p.hp = p.maxHp = 1e6; p.slow = 1e-6; p.slowT = 1e9; if (capsule) p.capsule = true; // (a Strep has no defence of its own)
      for (let i = 0; i < 600 && !s.rings.some((r) => r.kind === 'nick'); i++) step(s, STEP);
      return s.rings.find((r) => r.kind === 'nick')!;
    };
    const bare = land(false), coated = land(true);
    expect(bare.kept).toBeCloseTo(1, 6); expect(coated.kept!).toBeLessThan(TURNED_AT); expect(turnedOf(coated.kept)).toBe(true);
  });
  it('a Staph\'s clot shield turns its first antibody hits, and what helps a blow (a basophil\'s mark) never hides that a defence took part', () => {
    const s = newGame(0); s.nodes = []; startWave(s); quiet(s);
    const p = mk(s, 'saureus', M.VESSEL_IDS[0], 200); p.hp = p.maxHp = 1e6; p.marked = true;
    hurt(s, p, 10, true, 'node', 'igm'); expect(lastKept()).toBeCloseTo(CONFIG.pathogens.saureus.walled!.factor, 6);
    const q = mk(s, 'spyogenes', M.VESSEL_IDS[0], 220); q.hp = q.maxHp = 1e6; q.marked = true;
    hurt(s, q, 10, true, 'node', 'igm'); expect(lastKept()).toBe(1);
  });
});

describe('how a turned blow is drawn', () => {
  it('a guard arc that is wider the more the defence took, clear at first and gone by the end, its skids sliding out along it', () => {
    const a = glanceLook(0, 0.75), b = glanceLook(0, 0.15); expect(b.span).toBeGreaterThan(a.span); expect(a.alpha).toBe(1);
    expect(glanceLook(1, 0.5).alpha).toBe(0); expect(glanceLook(0.5, 0.5).skid).toBeGreaterThan(glanceLook(0.1, 0.5).skid);
    for (const k of [0, 0.3, 0.7, 1]) { const L = glanceLook(k, 0.2); expect(L.span).toBeLessThan(Math.PI / 2); expect(L.skid).toBeLessThanOrEqual(1); }
  });
});

describe('the nodes that made a combination', () => {
  const ring = (kind: Ring['kind'], x: number, y: number): Ring => ({ x, y, r: 60, t: 0, dur: 0.9, kind });
  const game = (): State => { const s = newGame(0); s.nodes = []; s.energy = 1e5; return s; };
  /** A node of `type` standing at `site` (set down directly: some kinds are not yet to be had on the first organ). */
  const stand = (s: State, site: M.Site, type: LymphNode['type']): LymphNode => { const n: LymphNode = { id: s.nextId++, site: site.id, vessel: site.vessel, type, cd: 1e9, flash: 0, targets: [], wavesFought: 0 }; s.nodes.push(n); return n; };
  it('each combination names the kinds of node that take part', () => {
    expect(COMBO_NODES.cascade).toEqual(['igg', 'cmp']); expect(COMBO_NODES.agglut).toEqual(['igm', 'cmp']); expect(COMBO_NODES.net).toEqual(['iga']); expect(COMBO_NODES.antiviral).toEqual(['ifn']); expect(COMBO_NODES.degran).toEqual(['ige']);
  });
  it('they are the nearest of each kind whose reach covers the place; a node out of reach or switched off takes no part', () => {
    const s = game(), walls = M.wallsOf(M.ENTRY_IDS[0]), a = walls[4], b = walls.find((w) => M.dist(w, a) > 110 && M.dist(w, a) < 170)!;
    stand(s, a, 'igm'); stand(s, b, 'cmp'); const at = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    const got = comboNodes(s, ring('agglut', at.x, at.y)); expect(got.map((n) => n.type).sort()).toEqual(['cmp', 'igm']);
    expect(comboNodes(s, ring('cascade', at.x, at.y)).map((n) => n.type), 'no IgG stands here').toEqual(['cmp']);
    const far = ring('agglut', at.x + nodeRange(s, s.nodes[0]) * 4, at.y + 900); expect(comboNodes(s, far)).toEqual([]);
    s.nodes[0].off = true; expect(comboNodes(s, ring('agglut', at.x, at.y)).map((n) => n.type)).toEqual(['cmp']);
  });
  it('where the game knows which nodes set it off it notes them on the ring, and those are the ones linked, nearer or not', () => {
    const s = game(), walls = M.wallsOf(M.ENTRY_IDS[0]), a = walls[4], b = walls.find((w) => M.dist(w, a) > 110 && M.dist(w, a) < 170)!, c = walls.find((w) => M.dist(w, a) > 220 && M.dist(w, b) > 110)!;
    const near = stand(s, a, 'igg'), cmp = stand(s, b, 'cmp'), far = stand(s, c, 'igg'); startWave(s); quiet(s);
    const p = mk(s, 'spyogenes', a.vessel, a.at); p.cmp = CONFIG.synergy.cascade.marks; p.cmpT = 5; p.cmpNode = cmp.id;
    onIggHit(s, p, far.id); const cascade = s.rings.find((r) => r.kind === 'cascade')!;
    expect(cascade.nodes).toEqual([far.id, cmp.id]); expect(comboNodes(s, cascade).map((n) => n.id)).toEqual([far.id, cmp.id]); expect(near.id).not.toBe(far.id);
    // (agglutination: the IgM that struck and the complement node whose marks it was)
    const igm = stand(s, walls.find((w) => [a, b, c].every((o) => M.dist(w, o) > 105))!, 'igm');
    const p2 = mk(s, 'spyogenes', a.vessel, a.at + 30), p3 = mk(s, 'spyogenes', a.vessel, a.at + 40); p2.cmp = CONFIG.synergy.agglut.marks; p2.cmpT = 5; p2.cmpNode = cmp.id; void p3;
    onIgmHit(s, p2, 10, igm.id); expect(s.rings.find((r) => r.kind === 'agglut')!.nodes).toEqual([igm.id, cmp.id]);
    // (a node since sold is simply not linked)
    s.nodes = s.nodes.filter((n) => n !== far); expect(comboNodes(s, cascade).map((n) => n.id)).toEqual([cmp.id]);
  });
  it('its lines are noted once when the drawing meets its ring, and stand a little longer than the ring: then they are dropped', () => {
    const s = game(), walls = M.wallsOf(M.ENTRY_IDS[0]), a = walls[4], n = stand(s, a, 'iga'); s.time = 50;
    const r = ring('net', a.x + 30, a.y + 30); r.t = 0.2; noteLinks(s, r); noteLinks(s, r);
    const st = streakOf(s), now = linksAt(st, s.time); expect(now).toHaveLength(1); expect(now[0]).toMatchObject({ id: 'net', nodes: [n.id], t0: 50 - 0.2 });
    expect(LINK_FOR).toBeGreaterThan(r.dur); expect(linksAt(st, 50 - 0.2 + LINK_FOR - 0.05)).toHaveLength(1); expect(linksAt(st, 50 - 0.2 + LINK_FOR + 0.05)).toHaveLength(0);
    // (a combination no node of its kind stands by leaves no line; nor does a ring that is no combination; a retry forgets)
    noteLinks(s, ring('degran', a.x, a.y)); noteLinks(s, ring('pop', a.x, a.y)); expect(linksAt(st, s.time)).toHaveLength(0);
    noteLinks(s, ring('net', a.x + 30, a.y + 30)); expect(linksAt(st, s.time)).toHaveLength(1); expect(linksAt(st, 3), 'the clock went back').toHaveLength(0);
  });
  it('a ring that is no combination has none', () => { const s = game(); stand(s, M.wallsOf(M.ENTRY_IDS[0])[4], 'igm'); expect(comboNodes(s, ring('pop', 0, 0))).toEqual([]); });
});

describe('a combination\'s name on the map', () => {
  it('is written for the first of its kind, not for a routine one soon after, and again once a while has passed', () => {
    const st = freshStreak();
    expect(nameCombo(st, 'cascade', 1, 10)).toBe(true); expect(nameCombo(st, 'cascade', 1, 11)).toBe(false); expect(nameCombo(st, 'cascade', 2, 10 + NAME_EVERY - 0.5)).toBe(false);
    expect(nameCombo(st, 'cascade', 1, 10 + NAME_EVERY + 0.1)).toBe(true);
  });
  it('each kind keeps its own time, a catch of several is always named, and a retry forgets', () => {
    const st = freshStreak();
    expect(nameCombo(st, 'cascade', 1, 10)).toBe(true); expect(nameCombo(st, 'agglut', 1, 10.5)).toBe(true);
    expect(nameCombo(st, 'cascade', NAME_CATCH, 11)).toBe(true); expect(nameCombo(st, 'cascade', 1, 12)).toBe(false);
    expect(nameCombo(st, 'cascade', 1, 3), 'the clock went back').toBe(true);
  });
  it('the game marks a combination\'s name among its floating words, so the drawing can tell it from the rest', () => {
    const s = newGame(0); s.nodes = []; s.energy = 1e5; const a = M.wallsOf(M.ENTRY_IDS[0])[4]; startWave(s); quiet(s);
    const p = mk(s, 'spyogenes', a.vessel, a.at); p.cmp = CONFIG.synergy.cascade.marks; p.cmpT = 5; onIggHit(s, p);
    const f = s.floaters.find((x) => x.combo === 'cascade')!; expect(f.text).toContain('Complement Cascade'); expect(f.caught).toBe(1);
  });
});

describe('a body\'s hit flash under a rain of blows', () => {
  /** Draw `frames` pictures a sixtieth of a second apart with the game's flash at `hit(i)`, and count the flashes that begin. */
  const run = (frames: number, hit: (i: number) => number) => { let f: Flash | undefined, n = 0, was = 0; const shown: number[] = []; for (let i = 0; i < frames; i++) { const r = flashStep(f, hit(i), i / 60); f = r.f; if (r.shown > 0 && was <= 0) n++; was = r.shown; shown.push(r.shown); } return { n, shown }; };
  /** The game's own flash: set full by each blow at the given frames, then counted down (at the standard speed). */
  const blows = (at: number[]) => (i: number) => { const last = Math.max(...at.filter((b) => b <= i), -1e9); return Math.max(0, FLASH.full - (i - last) / 60 * 2); };
  it('one blow, one flash: full at once, and gone within a tenth of a second', () => {
    const r = run(30, blows([3])); expect(r.n).toBe(1); expect(r.shown[3]).toBe(FLASH.full); expect(r.shown[2]).toBe(0);
    expect(FLASH.for).toBeGreaterThanOrEqual(0.05); expect(FLASH.for).toBeLessThanOrEqual(0.09); expect(r.shown[3 + Math.ceil(FLASH.for * 60) + 1]).toBe(0);
  });
  it('blows well apart each flash', () => { expect(run(120, blows([0, 40, 80])).n).toBe(3); });
  it('a rain of blows does not strobe: a new flash waits for the rest after the last one began', () => {
    const every6 = Array.from({ length: 20 }, (_, i) => i * 6), r = run(120, blows(every6));
    expect(r.n).toBeLessThanOrEqual(Math.ceil(2 / FLASH.rest) + 1); expect(r.n).toBeGreaterThanOrEqual(2);
  });
  it('a steady burn (the game holds its flash up all the while) flashes once as it begins, not for as long as it lasts', () => {
    const r = run(180, () => FLASH.full); expect(r.n).toBe(1); expect(r.shown[60]).toBe(0);
    // (and once it has stopped a while, the next blow flashes again)
    const again = run(240, (i) => (i < 100 ? FLASH.full : i >= 200 ? Math.max(0, FLASH.full - (i - 200) / 30) : Math.max(0, FLASH.full - (i - 100) / 30))); expect(again.n).toBe(2);
  });
});

describe('when the organ is struck', () => {
  it('the bruise is as large as the harm: a virus\'s leak small, a bacterium\'s as it was, a boss\'s larger, never past its limit', () => {
    const virus = bruiseSize(1 / 20), bact = bruiseSize(3 / 20), boss = bruiseSize(5 / 20);
    expect(virus).toBeLessThan(1); expect(bact).toBeGreaterThan(1); expect(bact).toBeLessThan(1.25); expect(boss).toBeGreaterThan(bact);
    expect(bruiseSize(5)).toBe(bruiseSize(1)); expect(bruiseSize(1)).toBeLessThanOrEqual(1.8); expect(bruiseSize(0)).toBeGreaterThan(0.4); expect(bruiseSize(undefined)).toBe(1);
  });
  it('the map moves only for a major blow or a boss, and not again at once: a run of leaks is one tremor', () => {
    expect(leakShake(0.05, false, 99)).toBe(0); expect(leakShake(LEAK_SHAKE.major, false, 99)).toBeGreaterThan(0); expect(leakShake(0.05, true, 99)).toBeGreaterThan(0);
    expect(leakShake(0.3, false, LEAK_SHAKE.rest - 0.1), 'too soon after the last').toBe(0); expect(leakShake(0.3, false, LEAK_SHAKE.rest + 0.1)).toBeGreaterThan(0);
    expect(leakShake(0.3, true, 0.1), 'a boss\'s is felt even so').toBeGreaterThan(0); expect(leakShake(0.9, false, 99)).toBeLessThanOrEqual(LEAK_SHAKE.most);
    expect(leakShake(0.5, false, 99)).toBeGreaterThan(leakShake(LEAK_SHAKE.major, false, 99));
  });
  it('the top bar keeps a pale band where the health just was, which follows it down a moment later (none with reduced motion)', () => {
    const page = readFileSync('index.html', 'utf8'), css = readFileSync('src/style.css', 'utf8'), main = readFileSync('src/main.ts', 'utf8');
    expect(page, 'the band is behind the bar, in the same frame').toMatch(/<span class="bar"><i id="hptrail"><\/i><i id="hpbar"><\/i><\/span>/);
    const rule = css.match(/#hptrail \{([^}]*)\}/)?.[1] ?? '';
    expect(rule).toMatch(/position: absolute/); expect(rule, 'it waits, then falls').toMatch(/transition: width [\d.]+s [\d.]+s/);
    expect(css).toMatch(/body\.reduce-motion #hptrail \{ display: none; \}/);
    expect(main, 'and it is set to the same health as the bar').toMatch(/setStyle\(\$\('hptrail'\), 'width'/);
  });
  it('the game notes on the leak how much of the organ it took, and what got through', () => {
    const s = newGame(0); s.nodes = []; startWave(s); quiet(s);
    const v = M.VESSEL_IDS[0], hp0 = s.heartHp, whole = LEVELS[0].hp, far = mk(s, 'saureus', v, 0); far.hp = far.maxHp = 1e9; // (one far out keeps the wave going)
    mk(s, 'saureus', v, M.VESSELS[v].length + 1); step(s, STEP);
    const lost = hp0 - s.heartHp, ring = s.rings.find((r) => r.kind === 'heart')!; expect(lost).toBeGreaterThan(0);
    expect(ring.w).toBeCloseTo(lost / whole, 9); expect(ring.ptype).toBe('saureus');
    const b = s.fx.breaches.find((x) => x.vessel === v)!; expect(b.w).toBeCloseTo(lost / whole, 9);
    // (another through the same vessel while its bruise shows: the bruise is of both)
    mk(s, 'saureus', v, M.VESSELS[v].length + 1); step(s, STEP); expect(b.w).toBeCloseTo((hp0 - s.heartHp) / whole, 9); expect(b.n).toBe(2);
  });
});

describe('what the game notes for the drawing changes no rule', () => {
  it('two games played alike are alike to the last figure, and a save holds none of the notes', () => {
    const play = () => { const s = newGame(0); s.energy = 400; placeNode(s, M.wallsOf(M.ENTRY_IDS[0])[5].id, 'igm'); startWave(s); for (let i = 0; i < 60 * 25; i++) step(s, STEP); return s; };
    const a = play(), b = play(); expect(a.heartHp).toBe(b.heartHp); expect(a.energy).toBe(b.energy); expect(a.pathogens.map((p) => [p.id, p.hp, p.s])).toEqual(b.pathogens.map((p) => [p.id, p.hp, p.s]));
    expect(JSON.stringify(snapshot(a))).not.toMatch(/"pay"|"kept"/);
    expect(CONFIG.waveLength.bounty).toBeGreaterThan(0);
  });
});
