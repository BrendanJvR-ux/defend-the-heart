import { describe, it, expect } from 'vitest';
import { CONFIG, LEVELS, type PathogenType } from '../src/config';
import * as M from '../src/level';
import { newGame, startWave, hurt, step, BOSSES, endlessWave, type State, type LymphNode } from '../src/sim';
import { attackOf, bossPace, tickBoss, findRallies, rallyPace } from '../src/bossAi';
import { immuneOf } from '../src/synergy';
import { mk, quiet, finishWave } from './players';

const A = CONFIG.bossAi;
function bare(level = 0): State { const s = newGame(level); startWave(s); quiet(s); s.nodes = []; return s; }
/** A boss partway along a vessel, its first attack due now. */
function boss(s: State, type: PathogenType) { const v = M.VESSEL_IDS[0], p = mk(s, type, v, M.VESSELS[v].length * 0.4); p.atkT = 0; return p; }
const run = (s: State, p: ReturnType<typeof boss>, sec: number) => { for (let t = 0; t < sec; t += 1 / 60) tickBoss(s, p, 1 / 60); };

describe('Boss signature attacks', () => {
  it('every boss has one', () => {
    for (const t of Object.keys(CONFIG.pathogens) as PathogenType[]) if (CONFIG.pathogens[t].boss) expect(attackOf({ type: t } as never), t).toBeTruthy();
  });
  it('winds up nearly still, then lands: a spawn breaks pathogens off it', () => {
    const s = bare(), p = boss(s, 'colony'), a = attackOf(p)!, n0 = s.pathogens.length;
    tickBoss(s, p, 1 / 60);
    expect(p.tele).toBeTruthy(); expect(bossPace(p)).toBe(A.windupPace);
    run(s, p, a.windup + 0.05);
    expect(p.tele).toBeUndefined(); expect(s.pathogens.length).toBe(n0 + (a.move.kind === 'spawn' ? a.move.count : 0));
    expect(s.stats.bossAttacks).toBe(1);
    expect(p.atkT).toBeGreaterThan(a.every - a.windup - 0.2); // the next one waits its interval
  });
  it('enough damage in the wind-up interrupts it: no attack, a stagger, a little energy', () => {
    const s = bare(), p = boss(s, 'flu'), a = attackOf(p)!, n0 = s.pathogens.length, e0 = s.energy;
    tickBoss(s, p, 1 / 60);
    hurt(s, p, a.break * p.maxHp + 1, true, 'node', 'igm');
    tickBoss(s, p, 1 / 60);
    expect(p.tele).toBeUndefined(); expect(s.pathogens.length).toBe(n0);
    expect(s.stats.interrupts).toBe(1); expect(s.energy).toBe(e0 + A.interruptPay);
    expect(bossPace(p)).toBe(A.staggerPace);
    run(s, p, A.stagger + 0.1); expect(bossPace(p)).toBe(1);
  });
  it('a little damage does not', () => {
    const s = bare(), p = boss(s, 'flu'), a = attackOf(p)!;
    tickBoss(s, p, 1 / 60); hurt(s, p, a.break * p.maxHp * 0.5, true, 'node', 'igm'); run(s, p, a.windup);
    expect(s.stats.interrupts).toBeUndefined(); expect(s.stats.bossAttacks).toBe(1);
  });
  it('a shock stuns the nodes in its reach and only those', () => {
    const s = bare(), p = boss(s, 'meningo'), a = attackOf(p)!, q = M.pointAt(M.VESSELS[p.vessel], p.s);
    if (a.move.kind !== 'shock') throw new Error('meningo shocks');
    const sorted = [...M.SITES].sort((x, y) => M.dist(x, q) - M.dist(y, q)), near = sorted[0], far = sorted[sorted.length - 1];
    const node = (site: typeof near): LymphNode => { const n: LymphNode = { id: s.nextId++, site: site.id, vessel: site.vessel, type: 'igm', cd: 0, flash: 0, targets: [], wavesFought: 0 }; s.nodes.push(n); return n; };
    const a1 = node(near), a2 = node(far);
    expect(M.dist(near, q)).toBeLessThanOrEqual(a.move.radius); expect(M.dist(far, q)).toBeGreaterThan(a.move.radius);
    tickBoss(s, p, 1 / 60); run(s, p, a.windup + 0.05);
    expect(a1.stunT).toBe(a.move.for); expect(a2.stunT ?? 0).toBe(0);
  });
  it('a heal restores health, never past full; a rush speeds it for a while', () => {
    const s = bare(), h = boss(s, 'hepatitis'), a = attackOf(h)!; h.hp = h.maxHp * 0.5;
    tickBoss(s, h, 1 / 60); run(s, h, a.windup + 0.05);
    expect(h.hp).toBeCloseTo(h.maxHp * (0.5 + (a.move.kind === 'heal' ? a.move.share : 0)), 5);
    const r = boss(s, 'plasmodium'), b = attackOf(r)!;
    tickBoss(s, r, 1 / 60); run(s, r, b.windup + 0.05);
    expect(bossPace(r)).toBe(b.move.kind === 'rush' ? b.move.factor : 1);
    run(s, r, 4); expect(bossPace(r)).toBe(1);
  });
  it('a hidden boss neither winds up nor attacks', () => {
    const s = bare(), p = boss(s, 'herpes'); p.dormantT = 5;
    tickBoss(s, p, 1 / 60); expect(p.tele).toBeUndefined();
  });
  it('a boss wave plays out the same twice', () => {
    const go = () => { const s = newGame(0); while (s.wave < LEVELS[0].waves.length && s.phase === 'prep') { startWave(s); finishWave(s); } return [s.phase, s.heartHp, s.stats.bossAttacks ?? 0, s.stats.interrupts ?? 0]; };
    expect(go()).toEqual(go());
  });
});

describe('The boss archetypes', () => {
  const P = CONFIG.pathogens;
  it('the superbug adapts to what hurts it most, and only that', () => {
    const s = bare(), p = boss(s, 'superbug'), A = P.superbug.adapts!; p.atkT = 1e9;
    const hit = (t: 'igg' | 'igm') => { const h = p.hp; hurt(s, p, 10, true, 'node', t); return h - p.hp; };
    expect(hit('igg')).toBeCloseTo(10, 5);
    while ((p.adapted?.igg ?? 0) < A.step * p.maxHp) hit('igg');
    expect(hit('igg')).toBeCloseTo(10 * (1 - A.per), 5);
    expect(hit('igm')).toBeCloseTo(10, 5);
    for (let i = 0; i < 400 && p.hp > 50; i++) hit('igg');
    expect(hit('igg')).toBeGreaterThanOrEqual(10 * A.min - 1e-9);
  });
  it('the trojan is invisible to nodes until unmasked, then bursts out viruses', () => {
    const s = bare(), v = M.VESSEL_IDS[0], p = mk(s, 'trojan', v, 30); p.atkT = 1e9;
    tickBoss(s, p, 1 / 60); expect(p.disguised).toBe(true);
    const n0 = s.pathogens.length; hurt(s, p, 5, true, 'cell');
    expect(p.disguised).toBe(false); expect(s.pathogens.length).toBe(n0 + P.trojan.disguise!.spill.count);
    const q = mk(s, 'trojan', v, M.VESSELS[v].length * 0.5); tickBoss(s, q, 1 / 60); expect(q.disguised).toBe(false); // already far in
  });
  it('the biofilm shield soaks hits first and regrows only after a lull', () => {
    const s = bare(), p = boss(s, 'biofilm'), S = P.biofilm.shield!; p.atkT = 1e9;
    tickBoss(s, p, 1 / 60); const full = S.share * p.maxHp; expect(p.shield).toBeCloseTo(full, 5);
    const h = p.hp; hurt(s, p, full + 5, true, 'node', 'igm'); expect(p.shield).toBe(0); expect(p.hp).toBeCloseTo(h - 5, 5);
    run(s, p, S.delay * 0.9); expect(p.shield).toBe(0);
    run(s, p, 1); expect(p.shield).toBeGreaterThan(0);
  });
  it('the fluke feeds on your energy, and gives back twice as much when killed', () => {
    const s = bare(), p = boss(s, 'fluke'), F = P.fluke.steals!; p.atkT = 1e9; s.energy = 100;
    run(s, p, F.every * 2 + 0.05); expect(s.energy).toBe(100 - 2 * F.amount); expect(p.stolen).toBe(2 * F.amount);
    const e = s.energy; p.bleb = false; hurt(s, p, p.hp + 1, true, 'node', 'igm');
    expect(s.energy - e).toBeGreaterThanOrEqual(2 * F.amount * F.refund);
  });
  it('the mimic throws off copies that pop at a touch, do no harm, and are no boss', () => {
    const s = bare(), p = boss(s, 'mimic'), a = attackOf(p)!; const h0 = s.heartHp;
    tickBoss(s, p, 1 / 60); run(s, p, a.windup + 0.05);
    const copies = s.pathogens.filter((x) => x.decoy);
    expect(copies.length).toBe(a.move.kind === 'decoys' ? a.move.count : 0);
    expect(copies.every((c) => c.hp === p.hp && c.maxHp === p.maxHp && attackOf(c) === undefined)).toBe(true);
    const k0 = s.killed; hurt(s, copies[0], 1, true, 'node', 'igm'); expect(copies[0].hp).toBe(0); expect(s.killed).toBe(k0);
    copies[1].s = M.VESSELS[copies[1].vessel].length + 1; step(s, 1 / 60); expect(s.heartHp).toBe(h0);
  });
  it('the plague rallies those near it: less damage and faster, but not itself', () => {
    const s = bare(), v = M.VESSEL_IDS[0], p = boss(s, 'plague'), R = P.plague.rallies!; p.atkT = 1e9;
    const near = mk(s, 'ecoli', v, p.s + 30), far = mk(s, 'ecoli', v, Math.max(5, p.s - 400));
    findRallies(s);
    const hit = (x: typeof p) => { const h = x.hp; hurt(s, x, 10, true, 'node', 'igm'); return h - x.hp; };
    expect(hit(near)).toBeCloseTo(10 * R.guard, 5); expect(hit(far)).toBeCloseTo(10, 5); expect(hit(p)).toBeCloseTo(10, 5);
    expect(rallyPace(s, near)).toBe(R.speed); expect(rallyPace(s, far)).toBe(1);
  });
  it('the cytokine storm drives immune activation up', () => {
    const s = bare(), p = boss(s, 'storm'); p.atkT = 1e9;
    run(s, p, 2); expect(immuneOf(s).act).toBeCloseTo(2 * P.storm.inflames!.rate, 0);
  });
  it('the final boss changes its attack by thirds, is never a random boss, and comes every few endless stages', () => {
    const s = bare(), p = boss(s, 'pandemic'), forms = CONFIG.bossAttacks.pandemic as unknown as { name: string }[];
    expect(attackOf(p)!.name).toBe(forms[0].name);
    p.hp = p.maxHp * 0.5; expect(attackOf(p)!.name).toBe(forms[1].name);
    p.hp = p.maxHp * 0.2; expect(attackOf(p)!.name).toBe(forms[2].name);
    expect(BOSSES).not.toContain('pandemic');
    for (const t of ['superbug', 'trojan', 'biofilm', 'fluke', 'mimic', 'plague', 'storm']) expect(BOSSES).toContain(t);
    const F = CONFIG.finalBoss, last = LEVELS[0].waves.length;
    expect(endlessWave(0, last, F.every).groups.some((g) => g.type === F.type)).toBe(true);
    expect(endlessWave(0, last, F.every - 1).groups.some((g) => g.type === F.type)).toBe(false);
  });
});
