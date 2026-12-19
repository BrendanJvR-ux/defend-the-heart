// The combinations and adaptations audit (2026-12-19): the cards that carried games far more than the rest were
// toned down, the ones that did nothing given a use, and the values the balance probes settled on are pinned here
// (tests/balance/auditProbe.ts measured them; DEVELOPMENT_PROGRESS.md has the numbers).
import { describe, it, expect } from 'vitest';
import { MUTATIONS, abilityStats, swarmOf, launchAttack, attackVessels, type AttackGroup } from '../src/attack';
import { cardById } from '../src/experiments';
import { cardOf } from '../src/rogue';
import { freshCareer, perksOf, PATIENTS, withPatientPerks } from '../src/career';
import { step, STEP } from '../src/sim';

describe('mutation cards: none far above the rest', () => {
  it('Antigen drift and Rapid division are toned down', () => {
    const base = abilityStats([]), drift = abilityStats(['drift']), binary = abilityStats(['binary']);
    expect(drift.cloak.for).toBeCloseTo(base.cloak.for + 1, 6); // was +1.5 s
    expect(drift.cloak.cooldown).toBe(base.cloak.cooldown - 4); // was 8 s sooner
    expect(binary.divide.n).toBe(base.divide.n + 2); // was 3 more
    expect(binary.divide.cooldown).toBe(base.divide.cooldown - 2); // was 10 s sooner
  });
  it('Spore bank grows the infection 75% faster (was 50%)', () => {
    expect(MUTATIONS.spores.income).toBe(1.75);
  });
  it('Quorum sensing: a swarm from 4 viruses, and its viruses have a quarter more health', () => {
    expect(MUTATIONS.quorum.swarmFrom).toBe(4);
    const g: AttackGroup = { type: 'virus', vessel: attackVessels(2)[0].id, count: 5, delay: 0 };
    expect(swarmOf(g)).toBeNull();
    expect(swarmOf(g, ['quorum'])?.hp).toBe(1.25);
    expect(swarmOf({ ...g, count: 12 })?.hp).toBeUndefined(); // without the card, no more health
    // in a wave: the swarm's viruses enter with 25% more health than the same group's without the card
    const hpOf = (cards: string[]) => {
      const s = launchAttack(2, [{ ...g, count: 12 }], { seen: {} }, { cards })!;
      for (let n = 0; n < 60 * 3 && !s.pathogens.length; n++) step(s, STEP);
      return s.pathogens[0].maxHp;
    };
    expect(hpOf(['quorum']) / hpOf([])).toBeCloseTo(1.25, 1);
  });
});

describe('research and run cards: the fire-rate cards in line with the damage cards', () => {
  const p = perksOf(freshCareer(), {}, false);
  it('Rapid response and Cytokine storm', () => {
    expect(cardById('cooldown')!.perk!(p).cooldown).toBeCloseTo((p.cooldown ?? 1) * 0.95, 6); // was 0.92
    expect(cardById('cooldown-rare')!.perk!(p).cooldown).toBeCloseTo((p.cooldown ?? 1) * 0.9, 6); // was 0.85
  });
  it('Thymic education: 10% more often and cheaper levels, no longer further reach', () => {
    const q = cardOf('run-thymus')!.perk!(p);
    expect(q.cooldown).toBeCloseTo((p.cooldown ?? 1) * 0.9, 6); // was 0.8
    expect(q.levelCost).toBeCloseTo((p.levelCost ?? 1) * 0.9, 6);
    expect(q.range ?? 1).toBe(p.range ?? 1); // was ×1.1
  });
});

describe('patients: none a trap, none a free win', () => {
  const p = () => perksOf(freshCareer(), {}, false);
  it('a smoker\'s nodes reach 5% less far (was 10%); a child pays 0.9 of the gold (was 1)', () => {
    expect(withPatientPerks(p(), 'smoker').range).toBe(0.95);
    expect(PATIENTS.child.gold).toBe(0.9);
    expect(PATIENTS.athlete.gold).toBe(0.9);
  });
});
