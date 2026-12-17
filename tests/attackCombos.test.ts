// The infection's combinations in a duel: each one does what it says, within its bounds.
import { describe, it, expect } from 'vitest';
import { launchAttack, attackVessels, useAbility, type AttackGroup } from '../src/attack';
import { ATTACK_COMBO_CFG as C, ATTACK_COMBO_IDS, ATTACK_COMBOS } from '../src/attackCombos';
import { hurt, step, STEP, type State } from '../src/sim';
import { mk, quiet } from './players';
import { CONFIG } from '../src/config';

const vs = attackVessels(0).map((v) => v.id);
/** A duel on the heart, its wave under way, emptied of pathogens and of the defence's nodes and cells. */
function duel(plan: AttackGroup[] = [{ type: 'virus', vessel: vs[0], count: 1, delay: 0 }]): State {
  const s = launchAttack(0, plan)!;
  quiet(s); s.nodes = []; s.cells = [];
  return s;
}
const tick = (s: State, sec: number) => { for (let i = 0; i < Math.round(sec / STEP); i++) step(s, STEP); };
const still = (p: { slow: number; slowT: number }) => { p.slow = 1e-6; p.slowT = 1e9; };

describe('the infection\'s combinations', () => {
  it('there are five, each with a name, a pairing, a description and a colour', () => {
    expect(ATTACK_COMBO_IDS.length).toBe(5);
    for (const id of ATTACK_COMBO_IDS) expect(ATTACK_COMBOS[id].name && ATTACK_COMBOS[id].pair && ATTACK_COMBOS[id].text && ATTACK_COMBOS[id].color).toBeTruthy();
  });
  it('Superinfection: a bacterium with a virus close by shrugs off part of each hit, counted once', () => {
    const s = duel(), b = mk(s, 'saureus', vs[0], 300), v = mk(s, 'virus', vs[0], 320), alone = mk(s, 'saureus', vs[1], 300);
    for (const p of [b, v, alone]) still(p);
    tick(s, 0.5);
    expect(s.stats.atkCombos?.superinfection).toBe(1);
    const [hb, ha] = [b.hp, alone.hp];
    hurt(s, b, 10, false, 'cell'); hurt(s, alone, 10, false, 'cell');
    expect(hb - b.hp).toBeCloseTo(10 * (1 - C.superinfection.guard));
    expect(ha - alone.hp).toBeCloseTo(10);
    tick(s, 1); expect(s.stats.atkCombos?.superinfection).toBe(1); // (each bacterium counted once)
  });
  it('Biofilm: three of one kind together regrow slowly, never past full health', () => {
    const s = duel(), ps = [300, 320, 340].map((at) => mk(s, 'saureus', vs[0], at));
    for (const p of ps) { still(p); p.hp = p.maxHp * 0.5; }
    tick(s, 5);
    expect(s.stats.atkCombos?.biofilm).toBe(1);
    for (const p of ps) { expect(p.hp).toBeGreaterThan(p.maxHp * 0.5); expect(p.hp).toBeLessThanOrEqual(p.maxHp * (0.5 + C.biofilm.heal * 5.5)); }
    const two = duel(), pair = [300, 320].map((at) => mk(two, 'saureus', vs[0], at));
    for (const p of pair) { still(p); p.hp = p.maxHp * 0.5; }
    tick(two, 2); expect(two.stats.atkCombos?.biofilm).toBeUndefined(); expect(pair[0].hp).toBe(pair[0].maxHp * 0.5);
  });
  it('Pincer: breaches up two vessels at once cost the organ one more health, then cool down', () => {
    const s = duel(), hp0 = s.heartHp;
    const a = mk(s, 'virus', vs[0], 0), b = mk(s, 'virus', vs[1], 0);
    a.s = 1e6; b.s = 1e6; // (both at the organ: they reach it this step)
    tick(s, STEP * 2);
    const harm = 2 * CONFIG.pathogens.virus.heartDamage;
    expect(s.stats.atkCombos?.pincer).toBe(1);
    expect(hp0 - s.heartHp).toBe(harm + C.pincer.harm);
    const c = mk(s, 'virus', vs[2], 0), d = mk(s, 'virus', vs[3], 0); c.s = 1e6; d.s = 1e6;
    tick(s, STEP * 2);
    expect(s.stats.atkCombos?.pincer).toBe(1); // (cooling down)
  });
  it('Stealth Rush: Cloak and Surge together both last longer', () => {
    const s = duel(), d = s.duel!;
    still(mk(s, 'virus', vs[0], 300)); // (an ability needs pathogens of yours on the map)
    d.cd = {};
    expect(useAbility(s, 'cloak')).toBe(true);
    expect(useAbility(s, 'surge')).toBe(true);
    expect(s.stats.atkCombos?.stealth).toBe(1);
    expect(d.surgeT).toBeCloseTo(CONFIG.duel.surge.for + C.stealth.extend);
  });
  it('Outbreak: Divide with a swarm out makes the copies join the swarm, and nothing more', () => {
    const s = duel(), d = s.duel!;
    const sw = mk(s, 'virus', vs[0], 300); sw.swarm = { speed: 1.1, guard: 0.1 };
    const lone = mk(s, 'virus', vs[1], 300);
    for (const p of [sw, lone]) still(p);
    const before = s.pathogens.length;
    d.cd = {};
    expect(useAbility(s, 'divide')).toBe(true);
    expect(s.pathogens.length).toBe(before + 2); // (Divide's own copies, no more)
    expect(s.pathogens.filter((p) => p.swarm).length).toBe(3);
    expect(s.stats.atkCombos?.outbreak).toBe(1);
  });
});
