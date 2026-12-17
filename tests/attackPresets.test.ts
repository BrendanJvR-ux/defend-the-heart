// Ready-made attack plans: legal on every organ, leaving infection held back, and doing what they say.
import { describe, it, expect } from 'vitest';
import { presetPlans, PRESET_SHARE } from '../src/attackPresets';
import { checkPlan, attackBudget, arrivalOf, isBoss, swarmOf } from '../src/attack';
import { LEVELS } from '../src/config';
import { loadLevel } from '../src/level';

describe('ready-made attack plans', () => {
  it('every organ has some, each a legal plan within three quarters of the budget', () => {
    for (let i = 0; i < LEVELS.length; i++) {
      loadLevel(i);
      const ps = presetPlans(i);
      expect(ps.length, LEVELS[i].id).toBeGreaterThanOrEqual(2);
      for (const p of ps) {
        const chk = checkPlan(i, p.groups);
        expect(chk.ok, `${LEVELS[i].id} ${p.id}: ${chk.reason}`).toBe(true);
        expect(p.cost).toBe(chk.cost);
        expect(p.cost).toBeLessThanOrEqual(Math.floor(attackBudget(i) * PRESET_SHARE));
      }
    }
  });
  it('the pincer and the boss\'s escort arrive together; the swarm is a swarm', () => {
    for (let i = 0; i < LEVELS.length; i++) {
      loadLevel(i);
      for (const p of presetPlans(i)) {
        if (p.id === 'pincer' || p.id === 'boss') {
          const t = p.groups.map((g) => arrivalOf(i, g));
          expect(Math.max(...t) - Math.min(...t), `${LEVELS[i].id} ${p.id}`).toBeLessThanOrEqual(1);
          if (p.id === 'boss') expect(p.groups.filter((g) => isBoss(g.type)).length).toBe(1);
        }
        if (p.id === 'swarm') expect(swarmOf(p.groups[0])).not.toBeNull();
      }
    }
  });
});
