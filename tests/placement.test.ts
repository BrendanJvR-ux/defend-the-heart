// Free placement along the vessels' walls, vessel inflammation (too many nodes on one vessel), local crowding, moving a
// node (src/placement.ts). tests/inflammation.test.ts has the states' names, the previews and the forecast.
import { describe, it, expect, beforeEach } from 'vitest';
import { CONFIG, LEVELS, NODE_TYPES } from '../src/config';
import * as M from '../src/level';
import * as P from '../src/placement';
import { NODE_ROOM } from '../src/stage';
import { newGame, placeNode, buildCheck, sellNode, cancelNode, moveNode, moveCheck, moveCost, startWave, waveSpawns, levelUpNode, hitDamage, boostOf, nodeAt, resumeGame, step, STEP, igeLife, type State, type Spawn } from '../src/sim';
import { snapshot } from '../src/career';
import { act, beginRecording, finishRecording, startPlayback, playTo } from '../src/replay';

const C = CONFIG.placement;
const bare = (level = 0): State => { const s = newGame(level); s.nodes = []; s.energy = 1e5; return s; };
/** The first `n` free places along one vessel (as it enters the map), each as near the last as the spacing allows, or `gap` apart. */
function along(s: State, entry: string, n: number, gap = P.minSpacing()): string[] {
  const out: M.Site[] = s.nodes.map((x) => M.siteById(x.site)), ids: string[] = [];
  for (const w of M.wallsOf(entry)) { if (ids.length === n) break; if (out.every((o) => M.dist(o, w) >= gap)) { out.push(w); ids.push(w.id); } }
  if (ids.length < n) throw new Error(`only ${ids.length} places`);
  return ids;
}
const build = (s: State, ids: string[], type: 'igm' | 'iga' | 'igd' = 'igm') => ids.forEach((id) => expect(placeNode(s, id, type), buildCheck(s, id, type).reason).toBe(true));

describe('free placement', () => {
  it('on every organ: both walls of every vessel offer places, none in a lumen, in the organ or off the map', () => {
    for (let i = 0; i < LEVELS.length; i++) {
      M.loadLevel(i);
      for (const v of M.VESSEL_IDS) {
        const mine = M.wallsOf(M.entryOf(v)).filter((w) => w.vessel === v || w.stem);
        expect(new Set(mine.map((w) => w.side)).size, `${LEVELS[i].id} ${v}`).toBe(2);
        for (const w of mine) {
          expect(M.organClearance(w)).toBeGreaterThan(0); expect(w.x).toBeGreaterThan(0); expect(w.x).toBeLessThan(M.W); expect(w.y).toBeGreaterThan(0); expect(w.y).toBeLessThan(M.H);
          for (const o of M.VESSEL_IDS) expect(M.nearestOnVessel(M.VESSELS[o], w).d).toBeGreaterThan(CONFIG.vesselRestWidth / 2 + 20);
        }
      }
    }
  });
  it('is found from well away: 130 px from a wall by pointer, further by finger, and not from beyond', () => {
    const s = bare(), all = M.ENTRY_IDS.flatMap((e) => M.wallsOf(e)), off = (d: number) => { for (let x = 0; x < M.W; x += 10) for (let y = 0; y < M.H; y += 10) { const n = Math.min(...all.map((w) => Math.hypot(w.x - x, w.y - y))); if (Math.abs(n - d) < 3) return { x, y }; } return null; };
    const p = off(130)!, q = off(175)!; expect(P.snap(s, p)).not.toBeNull(); expect(P.snap(s, q)).toBeNull(); expect(P.snap(s, q, { touch: true })).not.toBeNull();
  });
  it('from further off, a wall whose nearest place is taken gives the free one beside it; right on a node it is refused', () => {
    const s = bare(), w = M.wallsOf('left').find((x) => x.at > 300 && x.side === 1)!; build(s, [w.id]); const n = M.siteById(s.nodes[0].site), away = Math.atan2(n.y - n.anchor.y, n.x - n.anchor.x);
    const q = P.snap(s, { x: n.x + Math.cos(away) * 70, y: n.y + Math.sin(away) * 70 })!; expect(q.near).toBeUndefined(); expect(M.dist(q.site, n)).toBeGreaterThanOrEqual(P.minSpacing() - 1e-6);
    expect(P.snap(s, n)!.near).toBe(s.nodes[0]);
  });
  it('snaps to the nearest wall, and says what it is: the vessel, how far along it and the side', () => {
    const s = bare(), w = M.wallsOf('left')[40], q = P.snap(s, { x: w.x + 3, y: w.y - 2 })!;
    expect(M.dist(q.site, w)).toBeLessThan(8); expect(q.site.vessel).toBe('left'); expect(q.site.id).toMatch(/^left@\d+[LR]$/);
    expect(M.siteById(q.site.id)).toEqual(q.site);
    expect(P.snap(s, M.HEART)).toBeNull();
  });
  it('a made-up or damaged place is no place', () => {
    const s = bare(); for (const id of ['left@999999L', 'left@13L', 'nowhere@40L', 'left@-4L', 'left@40X', '', 'left']) expect(buildCheck(s, id, 'igm').ok, id).toBe(false);
  });
  it('keeps nodes apart, across vessels too, and an invalid place costs nothing', () => {
    const s = bare(), [a] = along(s, 'left', 1); build(s, [a]);
    const at = M.siteById(a), near = M.wallsOf('left').find((w) => w.id !== a && M.dist(w, at) < P.minSpacing())!, e = s.energy;
    expect(placeNode(s, near.id, 'igm')).toBe(false); expect(s.energy).toBe(e); expect(s.nodes.length).toBe(1);
    expect(P.minSpacing()).toBeCloseTo(1.7 * C.nodeDiameter);
  });
  it('two nodes as near as they may stand do not overlap, fully evolved and with all they wear', () => {
    expect(P.minSpacing()).toBeGreaterThanOrEqual(2 * NODE_ROOM);
  });
  it('a node stands back from its vessel, off the pathogens in it, wherever there is room; nearer only where there is not', () => {
    for (let i = 0; i < LEVELS.length; i++) {
      M.loadLevel(i); const all = M.ENTRY_IDS.flatMap((e) => M.wallsOf(e)), back = all.filter((w) => M.dist(w, w.anchor) >= 66 - 1e-6);
      expect(back.length / all.length, LEVELS[i].id).toBeGreaterThan(0.75); for (const w of all) expect(M.dist(w, w.anchor)).toBeGreaterThanOrEqual(52 - 1e-6);
    }
  });
  it('nodes of an older save that stand nearer than that now are kept where they are', () => {
    const s = bare(), w = M.wallsOf('left').filter((x) => x.side === 1 && x.at > 200), a = w[0], b = w.find((x) => M.dist(x, a) >= 78 && M.dist(x, a) < 90)!; build(s, [a.id]);
    s.nodes.push({ ...s.nodes[0], id: s.nextId++, site: b.id }); s.wave = 2; const r = resumeGame(JSON.parse(JSON.stringify(snapshot(s)))); expect(r.nodes.map((n) => n.site)).toEqual([a.id, b.id]);
  });
  it('an old place by its old name still stands, beside the same vessel', () => {
    for (let i = 0; i < LEVELS.length; i++) { M.loadLevel(i); for (const x of M.SITES) { expect(M.siteById(x.id)).toBe(x); expect(x.vessel in M.VESSELS).toBe(true); } for (const [k, a] of M.SITES.entries()) for (const b of M.SITES.slice(k + 1)) expect(M.dist(a, b), `${LEVELS[i].id} ${a.id} ${b.id}`).toBeGreaterThanOrEqual(76); }
  });
});

describe('vessel inflammation: the numbers', () => {
  it('0-4 nodes nothing, 5-8 +10%, 9 and more +20%, never more', () => {
    expect([0, 4, 5, 8, 9, 14, 40].map(P.overloadPct)).toEqual([0, 0, 10, 10, 20, 20, 20]);
  });
  const twenty = (n: number): Spawn[] => Array.from({ length: n }, (_, i) => ({ type: 'saureus', vessel: 'left', at: i * 2 }));
  it('the brief\'s own examples', () => {
    for (const [n, k, want] of [[20, 4, 20], [20, 5, 22], [20, 8, 22], [20, 9, 24], [50, 4, 50], [50, 5, 55], [50, 9, 60]]) expect(P.overloaded(twenty(n), { left: k }).spawns.length, `${n} with ${k}`).toBe(want);
  });
  it('counts every kind once, on both sides, branches as their one vessel; evolving and selling are followed', () => {
    const s = bare(1), ids = along(s, 'left', 5); s.nodes = [];
    build(s, ids.slice(0, 4)); expect(P.nodesOn(s, 'left')).toBe(4); levelUpNode(s, ids[0]); expect(P.nodesOn(s, 'left')).toBe(4);
    build(s, [ids[4]], 'iga'); expect(P.nodesOn(s, 'left')).toBe(5); expect(P.overloadPct(P.nodesOn(s, 'left'))).toBe(10);
    cancelNode(s, ids[4]); expect(P.nodesOn(s, 'left')).toBe(4);
    delete s.nodes[1].paid; expect(sellNode(s, s.nodes[1].site)).toBeGreaterThanOrEqual(0); expect(P.nodesOn(s, 'left')).toBe(3);
  });
  it('small waves get the right average: what is left over is carried on', () => {
    let carry: Record<string, number> = {}, total = 0;
    for (let i = 0; i < 10; i++) { const r = P.overloaded(twenty(7), { left: 5 }, carry); total += r.spawns.length - 7; carry = r.carry; }
    expect(total).toBe(7);
  });
  it('never a boss, nor a vessel nothing comes up; the kinds keep their proportions and the beat its pace', () => {
    const plan: Spawn[] = [{ type: 'colony', vessel: 'left', at: 1 }, ...twenty(20), ...Array.from({ length: 20 }, (_, i) => ({ type: 'virus' as const, vessel: 'left', at: 5 + i * 0.35 }))];
    const r = P.overloaded(plan, { left: 9, right: 9 }), n = (t: string) => r.spawns.filter((x) => x.type === t).length;
    expect([n('colony'), n('saureus'), n('virus')]).toEqual([1, 24, 24]); expect(r.spawns.some((x) => x.vessel === 'right')).toBe(false);
    const v = r.spawns.filter((x) => x.type === 'virus').map((x) => x.at); for (let i = 1; i < v.length; i++) expect(v[i] - v[i - 1]).toBeGreaterThan(0.34);
  });
  it('what was promised before the wave is what comes, and nothing in the wave changes it', () => {
    const s = bare(), e = M.entryOf(waveSpawns(1)[0].vessel); build(s, along(s, e, 5));
    const base = waveSpawns(1).length, say = P.projected(s)[e]; startWave(s);
    expect(say.more).toBe(Math.floor((say.base * 10) / 100)); expect(s.spawns.length).toBe(base + say.more);
    const n = s.spawns.length; s.nodes = []; step(s, STEP); expect(s.spawns.length + s.pathogens.length).toBe(n);
  });
  it('what is left over goes through a save', () => {
    const s = bare(), e = M.entryOf(waveSpawns(1)[0].vessel); build(s, along(s, e, 5)); s.overCarry = { [e]: 40 };
    expect(resumeGame(JSON.parse(JSON.stringify(snapshot(s)))).overCarry).toEqual({ [e]: 40 });
  });
});

describe('local crowding', () => {
  it('along the walls: free, where one more would weaken a node, and where there is no room', () => {
    const s = bare(), kinds = () => new Set(P.roomAlong(s).map((z) => z.kind)), n = () => P.roomAlong(s).reduce((k, z) => k + z.sites.length, 0), all = M.ENTRY_IDS.reduce((k, e) => k + M.wallsOf(e).length, 0);
    expect([...kinds()]).toEqual(['free']); expect(n()).toBe(all);
    const ids = along(s, 'left', 3); build(s, ids); expect(kinds()).toEqual(new Set(['free', 'crowd', 'near'])); expect(n()).toBe(all);
    for (const z of P.roomAlong(s)) for (const w of z.sites) {
      expect(!!P.tooNear(s, w)).toBe(z.kind === 'near'); if (z.kind !== 'near') expect(P.crowdShare(P.crowdAt(s, w)) < 1 || P.weakened(s, w).length > 0).toBe(z.kind === 'crowd');
    }
  });
  it('names each node one more would weaken, and what it would be left with', () => {
    const s = bare(), ids = along(s, 'left', 4); build(s, ids.slice(0, 3)); const w = M.siteById(ids[3]), was = P.weakened(s, w); expect(was.length).toBeGreaterThan(0);
    build(s, [ids[3]]); for (const x of was) expect(P.crowdShare(P.crowdOf(s, s.nodes.find((n) => n.id === x.id)!))).toBe(x.share);
  });
  it('follows the table and stops at 55%', () => expect([1, 3, 4, 5, 6, 12].map(P.crowdShare)).toEqual([1, 1, 0.85, 0.7, 0.55, 0.55]));
  it('takes from an attacker its damage alone, once, and gives it back when the crowd thins', () => {
    const s = bare(), ids = along(s, 'left', 6); build(s, [ids[0]]); const n = s.nodes[0], full = hitDamage(s, n, 'saureus'), crowd = () => P.crowdOf(s, n);
    build(s, ids.slice(1));
    expect(hitDamage(s, n, 'saureus')).toBeCloseTo(full * P.crowdShare(crowd())); expect(crowd()).toBeGreaterThanOrEqual(3); expect(P.crowdShare(4)).toBeLessThan(1);
    step(s, STEP); step(s, STEP); expect(hitDamage(s, n, 'saureus')).toBeCloseTo(full * P.crowdShare(crowd()));
    s.nodes = [n]; expect(hitDamage(s, n, 'saureus')).toBeCloseTo(full);
  });
  it('takes from an IgD its boost', () => {
    const s = bare(2), ids = along(s, M.ENTRY_IDS[0], 6); s.endless = true; build(s, [ids[0]]); build(s, [ids[1]], 'igd'); const b = boostOf(s, s.nodes[0]);
    build(s, ids.slice(2)); const igd = s.nodes[1]; expect(boostOf(s, s.nodes[0])).toBeCloseTo(b * P.crowdShare(P.crowdOf(s, igd)), 2);
  });
  it('is apart from overload: five spread out are not crowded, four close on two vessels are', () => {
    const s = bare(), ids = along(s, 'left', 5, P.crowdRadius() + 1 > 200 ? 200 : P.crowdRadius() + 1); build(s, ids);
    expect(P.nodesOn(s, 'left')).toBe(5); for (const n of s.nodes) expect(P.crowdShare(P.crowdOf(s, n))).toBe(1);
  });
});

describe('moving a node', () => {
  it('costs a fifth of its price, keeps all it is, and counts on its new vessel', () => {
    const s = bare(5), [a] = along(s, M.ENTRY_IDS[0], 1), [b] = along(s, M.ENTRY_IDS[1], 1); s.endless = true; expect(placeNode(s, a, 'ige')).toBe(true); levelUpNode(s, a);
    const n = nodeAt(s, a)!; delete n.paid; n.wavesFought = 1; n.kills = 7; n.wear = 12; n.priority = 'strong'; const was = { ...n }, e = s.energy, life = igeLife(s, n) - n.wavesFought;
    expect(moveCost(s, n)).toBe(Math.round(0.2 * CONFIG.nodes.ige.cost)); expect(moveNode(s, a, b)).toBe(true);
    expect(s.energy).toBe(e - Math.round(0.2 * CONFIG.nodes.ige.cost)); expect(nodeAt(s, a)).toBeUndefined();
    expect(nodeAt(s, b)).toEqual({ ...was, site: b, vessel: M.siteById(b).vessel }); expect(igeLife(s, n) - n.wavesFought).toBe(life);
    expect([P.nodesOn(s, M.ENTRY_IDS[0]), P.nodesOn(s, M.ENTRY_IDS[1])]).toEqual([0, 1]);
  });
  it('is free for one just placed, refused in a wave, on a taken place, or without the energy, and then costs nothing', () => {
    const s = bare(), [a, b, c] = along(s, 'left', 3); build(s, [a, b]); const e = s.energy;
    expect(moveNode(s, a, b)).toBe(false); expect(moveNode(s, a, c)).toBe(true); expect(s.energy).toBe(e);
    delete nodeAt(s, c)!.paid; s.energy = 0; expect(moveCheck(s, c, a).ok).toBe(false); expect(moveNode(s, c, a)).toBe(false); expect(s.energy).toBe(0);
    startWave(s); s.energy = 500; expect(moveNode(s, c, a)).toBe(false); expect(s.energy).toBe(500);
  });
});

describe('places are kept exactly', () => {
  it('through a save and through a replay, which plays out the same', () => {
    const s = newGame(0); s.energy = 900; beginRecording(s, 'x', 'y'); const ids = along(s, 'left', 5);
    for (const id of ids) expect(act(s, 'place', id, 'igm')).toBe(true);
    const spare = M.wallsOf('upper').find((w) => buildCheck(s, w.id, 'igm').ok)!; expect(act(s, 'move', ids[0], spare.id)).toBe(true);
    expect(resumeGame(JSON.parse(JSON.stringify(snapshot(s)))).nodes.map((n) => n.site)).toEqual(s.nodes.map((n) => n.site));
    act(s, 'start'); for (let i = 0; i < 60 * 300 && s.phase === 'combat'; i++) step(s, STEP);
    const r = finishRecording(s)!, p = startPlayback(JSON.parse(JSON.stringify(r))); playTo(p, r.end!.ticks);
    expect([p.s.heartHp, p.s.killed, p.s.energy, p.s.rng]).toEqual([s.heartHp, s.killed, s.energy, s.rng]);
  });
  it('every kind of node can stand anywhere there is room', () => { for (const t of NODE_TYPES) { const s = bare(10), id = along(s, M.ENTRY_IDS[0], 1)[0]; s.endless = true; expect(buildCheck(s, id, t, t === 'igg' ? ['saureus'] : undefined).ok, t).toBe(true); } });
});
beforeEach(() => M.loadLevel(0));
