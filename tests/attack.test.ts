// Attack mode: the player sends the pathogens, the scripted defender holds the organ.
import { describe, expect, it } from 'vitest';
import { CONFIG, LEVELS } from '../src/config';
import {
  ATTACK, ATTACK_TYPES, pathogenCost, attackBudget, attackVessels, checkPlan, planCost, launchAttack, attackSpawns, isBoss,
  perVessel, freshMatch, recordAttack, matchWinner, matchRound, matchScore, learntKinds, defenderPerks, swarmOf, defenderTick, arrivalOf, type AttackGroup,
} from '../src/attack';
import { loadLevel } from '../src/level';
import * as M from '../src/level';
import { playMatch } from './balance/attackers';
import { step, hurt, newGame } from '../src/sim';
import { inspectHtml } from '../src/inspect';
import { mk, simulateAttack } from './players';

const vessels = (i: number) => attackVessels(i).map((v) => v.id);

/** A test of the rules, run with every budget at its full size (duels scale them all down by `ATTACK.overall`). */
// the rules at the full budget, with bacteria and viruses priced from their stats alone (the tuning's factors left out)
const fullBudget = <T>(f: () => T): T => { const o = ATTACK.overall, k = ATTACK.kindPrice; ATTACK.overall = 1; ATTACK.kindPrice = { bacterium: 1, virus: 1 }; try { return f(); } finally { ATTACK.overall = o; ATTACK.kindPrice = k; } };

describe('attack mode: prices and the budget', () => {
  it('prices come from the stats: tougher, faster or more harmful costs more', () => {
    expect(pathogenCost('virus')).toBeLessThan(pathogenCost('saureus'));
    expect(pathogenCost('mtb')).toBeGreaterThan(pathogenCost('saureus')); // more health, and it lodges
    expect(pathogenCost('hijacker')).toBeGreaterThan(pathogenCost('virus')); // it infects white cells
    for (const t of ATTACK_TYPES) {
      expect(pathogenCost(t)).toBeGreaterThanOrEqual(1);
      if (isBoss(t)) expect(pathogenCost(t)).toBeGreaterThan(pathogenCost('mtb'));
    }
    // the infected white cell is never sent: it is what a hijacker makes
    expect(ATTACK_TYPES).not.toContain('infected');
  });

  it('every organ has a budget, from its health and its defender\'s energy', () => {
    for (let i = 0; i < LEVELS.length; i++) expect(attackBudget(i)).toBeGreaterThan(3 * pathogenCost('saureus'));
    // from the organ's health and its defender's energy, scaled by organ and overall as tuned on simulated duels
    for (let i = 0; i < LEVELS.length; i++) expect(attackBudget(i)).toBe(Math.round((LEVELS[i].hp * ATTACK.budget.perHp + LEVELS[i].startEnergy * ATTACK.budget.perEnergy) * (ATTACK.scale[LEVELS[i].id] ?? 1) * ATTACK.overall));
  });

  it('a plan within the budget is allowed; one over it is not', () => {
    const v = vessels(0), B = attackBudget(0), n = Math.floor(B / pathogenCost('saureus'));
    const fits: AttackGroup[] = [];
    for (let left = n, k = 0; left > 0; k++) { const c = Math.min(ATTACK.maxCount, ATTACK.maxPerVessel, left); fits.push({ type: 'saureus', vessel: v[k % v.length], count: c, delay: 0 }); left -= c; }
    expect(planCost(fits)).toBeLessThanOrEqual(B);
    expect(checkPlan(0, fits)).toMatchObject({ ok: true, budget: B });
    const over = [...fits.slice(0, -1), { ...fits[fits.length - 1], count: fits[fits.length - 1].count + Math.ceil((B - planCost(fits) + 1) / pathogenCost('saureus')) }];
    if (over[over.length - 1].count <= Math.min(ATTACK.maxCount, ATTACK.maxPerVessel)) expect(checkPlan(0, over)).toMatchObject({ ok: false, reason: expect.stringMatching(/Over budget/) });
    const tooMuch: AttackGroup[] = Array.from({ length: 5 }, (_, k) => ({ type: 'mtb', vessel: v[k % v.length], count: 20, delay: 0 }));
    expect(checkPlan(0, tooMuch).ok).toBe(false);
    expect(checkPlan(0, tooMuch).cost).toBe(100 * pathogenCost('mtb'));
  });

  it('the plan rules: groups, vessels, counts, delays, one boss', () => {
    const v = vessels(0)[0];
    expect(checkPlan(0, []).ok).toBe(false);
    expect(checkPlan(0, [{ type: 'saureus', vessel: 'nowhere', count: 1, delay: 0 }]).reason).toMatch(/vessels/);
    expect(checkPlan(0, [{ type: 'saureus', vessel: v, count: 0, delay: 0 }]).ok).toBe(false);
    expect(checkPlan(0, [{ type: 'saureus', vessel: v, count: 1.5, delay: 0 }]).ok).toBe(false);
    expect(checkPlan(0, [{ type: 'virus', vessel: v, count: ATTACK.maxCount + 1, delay: 0 }]).ok).toBe(false);
    expect(checkPlan(0, [{ type: 'saureus', vessel: v, count: 1, delay: -1 }]).ok).toBe(false);
    expect(checkPlan(0, [{ type: 'saureus', vessel: v, count: 1, delay: ATTACK.maxDelay + 1 }]).ok).toBe(false);
    expect(checkPlan(0, [{ type: 'infected', vessel: v, count: 1, delay: 0 }]).ok).toBe(false);
    expect(checkPlan(0, [{ type: 'flu', vessel: v, count: 2, delay: 0 }]).reason).toMatch(/alone/);
    expect(checkPlan(0, [{ type: 'flu', vessel: v, count: 1, delay: 0 }, { type: 'colony', vessel: v, count: 1, delay: 5 }]).reason).toMatch(/boss/);
    expect(checkPlan(0, [{ type: 'flu', vessel: v, count: 1, delay: 0 }]).ok).toBe(true);
    const many = Array.from({ length: ATTACK.maxGroups + 1 }, () => ({ type: 'virus' as const, vessel: v, count: 1, delay: 0 }));
    expect(checkPlan(0, many).ok).toBe(false);
    // an illegal plan is never launched
    expect(launchAttack(0, [])).toBeNull();
  });

  it('a group enters as planned: its count, from its delay, spaced by kind, up its vessel', () => {
    loadLevel(0);
    const v = vessels(0);
    const sp = attackSpawns([{ type: 'saureus', vessel: v[1], count: 3, delay: 5 }, { type: 'virus', vessel: v[0], count: 2, delay: 0 }]);
    expect(sp.map((x) => [x.type, x.at])).toEqual([['virus', 0], ['virus', ATTACK.spacing.virus], ['saureus', 5], ['saureus', 5 + ATTACK.spacing.bacterium], ['saureus', 5 + 2 * ATTACK.spacing.bacterium]]);
    expect(sp.filter((x) => x.type === 'saureus').every((x) => x.vessel === v[1])).toBe(true);
  });
});

describe('attack mode: the AI defender', () => {
  it('builds with all its energy before the wave, without seeing the attack (at the full budget: the rules, whatever the tuning)', () => fullBudget(() => {
    for (let i = 0; i < LEVELS.length; i++) {
      const a = launchAttack(i, [{ type: 'virus', vessel: vessels(i)[0], count: 1, delay: 0 }])!;
      const b = launchAttack(i, [{ type: 'salmonella', vessel: vessels(i)[vessels(i).length - 1], count: 8, delay: 3 }])!;
      expect(a.phase).toBe('combat');
      expect(a.nodes.length).toBeGreaterThan(vessels(i).length); // more than the free IgM each vessel gets
      expect(a.energy).toBeLessThan(Math.min(...Object.values(CONFIG.nodes).map((n) => n.cost)) + 10 + (LEVELS[i].handicap.nodeCost ?? 0));
      // the same build, whatever is coming
      expect(b.nodes.map((n) => `${n.site}:${n.type}`)).toEqual(a.nodes.map((n) => `${n.site}:${n.type}`));
    }
  }));

  it('holds off a weak attack on every organ', () => {
    for (let i = 0; i < LEVELS.length; i++) {
      const v = vessels(i);
      const r = simulateAttack(i, [{ type: 'virus', vessel: v[0], count: 4, delay: 0 }, { type: 'saureus', vessel: v[1], count: 2, delay: 4 }])!;
      expect(r.outcome, LEVELS[i].id).toBe('held');
      expect(r.hp, LEVELS[i].id).toBeGreaterThan(r.maxHp / 2);
    }
  });

  it('holds off viruses scattered thinly over every vessel, in groups too small to swarm, on most organs', () => {
    let held = 0;
    for (let i = 0; i < LEVELS.length; i++) {
      const v = vessels(i), per = Math.min(ATTACK.swarm.from - 1, Math.floor(attackBudget(i) / pathogenCost('virus') / v.length));
      const plan = v.map((x) => ({ type: 'virus' as const, vessel: x, count: per, delay: 0 }));
      expect(checkPlan(i, plan).ok).toBe(true);
      if (simulateAttack(i, plan)!.outcome === 'held') held++;
    }
    expect(held).toBeGreaterThanOrEqual(LEVELS.length - 1);
  });
});

describe('attack mode: a strong attack can win', () => {
  it('a mixed attack (a hijacker swarm to take the white cell, staph massed up another vessel just behind it) wins on the heart (at the full budget: the rules, whatever the tuning)', () => fullBudget(() => {
    const v = vessels(0); // left, right, lower, upper
    // (ten of each up the left and upper vessels until 2026-12-27: with nodes standing further apart that is held with 4 health left; then 14 and 8 up the left and lower, until the hijackers grew tougher and dearer the same day; then 8 up the right and 10 up the lower, until the vessels were laid out anew on 2026-12-29: that is now held with 1 health left, and the staph win up the upper vessel)
    const plan: AttackGroup[] = [{ type: 'hijacker', vessel: v[1], count: 8, delay: 0 }, { type: 'saureus', vessel: v[3], count: 10, delay: 1 }];
    expect(checkPlan(0, plan).ok).toBe(true);
    expect(simulateAttack(0, plan)!.outcome).toBe('won');
    // the same budget in small groups, too few to swarm, is held
    expect(simulateAttack(0, v.map((x) => ({ type: 'virus' as const, vessel: x, count: ATTACK.swarm.from - 1, delay: 0 })))!.outcome).toBe('held');
  }));

});

describe('attack mode: the limit per vessel', () => {
  it('at most maxPerVessel pathogens up one vessel in an attack, counted over all its groups; a virus counts as half (at the full budget: the rules, whatever the tuning)', () => fullBudget(() => {
    const v = vessels(0)[0], N = ATTACK.maxPerVessel;
    expect(checkPlan(0, [{ type: 'saureus', vessel: v, count: N, delay: 0 }]).ok).toBe(true);
    expect(checkPlan(0, [{ type: 'saureus', vessel: v, count: N - 2, delay: 0 }, { type: 'saureus', vessel: v, count: 3, delay: 6 }]).reason).toMatch(/up one vessel/);
    expect(checkPlan(0, [{ type: 'virus', vessel: v, count: 2 * N, delay: 0 }]).ok).toBe(N * 2 <= ATTACK.maxCount);
    expect(checkPlan(0, [{ type: 'virus', vessel: v, count: N, delay: 0 }, { type: 'saureus', vessel: v, count: N / 2 + 1, delay: 0 }]).ok).toBe(false);
    expect(perVessel([{ type: 'virus', vessel: v, count: 4, delay: 0 }, { type: 'flu', vessel: v, count: 1, delay: 0 }], v)).toBe(3);
    // another vessel has its own room
    expect(checkPlan(0, [{ type: 'virus', vessel: v, count: N, delay: 0 }, { type: 'virus', vessel: vessels(0)[1], count: 2, delay: 0 }]).ok).toBe(true);
  }));
});

describe('attack mode: a match is the best of three', () => {
  it('two wins take it; a match ends as soon as one side has two', () => {
    const m = freshMatch(0), p: AttackGroup[] = [{ type: 'virus', vessel: vessels(0)[0], count: 1, delay: 0 }];
    expect(matchRound(m)).toBe(1); expect(matchWinner(m)).toBeNull();
    recordAttack(m, p, 'won'); expect(matchWinner(m)).toBeNull();
    recordAttack(m, p, 'held'); expect(matchRound(m)).toBe(3);
    recordAttack(m, p, 'won'); expect(matchWinner(m)).toBe('attacker'); expect(matchScore(m)).toEqual({ attacker: 2, defender: 1 });
    recordAttack(m, p, 'held'); expect(m.results.length).toBe(3); // nothing after the match is over
    const h = freshMatch(0); recordAttack(h, p, 'held'); recordAttack(h, p, 'held'); expect(matchWinner(h)).toBe('defender');
  });

  it('the defender learns: after attacks up one vessel it builds more on it, with the same energy (at the full budget: the rules, whatever the tuning)', () => fullBudget(() => {
    for (const i of [0, 3, 6]) {
      const v = vessels(i)[0], plan: AttackGroup[] = [{ type: 'saureus', vessel: v, count: 7, delay: 0 }];
      const m = freshMatch(i), first = launchAttack(i, plan, m)!;
      recordAttack(m, plan, 'won');
      const second = launchAttack(i, plan, m)!;
      const on = (s: typeof first) => s.nodes.filter((n) => M.entryOf(M.siteById(n.site).vessel) === v).length;
      expect(on(second), LEVELS[i].id).toBeGreaterThan(on(first));
      expect(second.energy).toBeLessThan(first.energy + 40);
    }
  }));

  it('balance: simulated attackers of every skill and style take about half their matches (40 matches, four per organ)', () => {
    const rs = [];
    for (let i = 0; i < LEVELS.length; i++) for (let k = 1; k <= 4; k++) rs.push(playMatch(i, 1000 + k * 13 + i));
    const share = rs.filter((x) => x.winner === 'attacker').length / rs.length;
    console.log('attack matches: attacker takes', Math.round(100 * share), '%');
    expect(share).toBeGreaterThanOrEqual(0.3);
    expect(share).toBeLessThanOrEqual(0.7);
  }, 60_000);
});

describe('attack mode: swarms, learning kinds, a slow switch', () => {
  it('eight or more viruses in a group are a swarm: faster, and they shrug off part of each hit (capped); bacteria never', () => {
    const S = ATTACK.swarm, v = vessels(0)[0];
    expect(swarmOf({ type: 'virus', vessel: v, count: S.from - 1, delay: 0 })).toBeNull();
    const a = swarmOf({ type: 'virus', vessel: v, count: S.from, delay: 0 })!, b = swarmOf({ type: 'hijacker', vessel: v, count: 20, delay: 0 })!;
    expect(a.speed).toBeCloseTo(1 + S.speedPer); expect(a.guard).toBeCloseTo(S.guardPer);
    expect(b.speed).toBeLessThanOrEqual(1 + S.speedMax); expect(b.guard).toBeLessThanOrEqual(S.guardMax); expect(b.guard).toBeGreaterThan(a.guard);
    expect(swarmOf({ type: 'saureus', vessel: v, count: 12, delay: 0 })).toBeNull();
    // in play: the swarm's viruses carry it, move faster, and take less from a hit
    const s = launchAttack(0, [{ type: 'virus', vessel: v, count: 20, delay: 0 }])!;
    while (!s.pathogens.length) step(s, 1 / 30);
    const p = s.pathogens[0]; expect(p.swarm).toEqual(swarmOf({ type: 'virus', vessel: v, count: 20, delay: 0 }));
    const hp = p.hp; hurt(s, p, 5); expect(hp - p.hp).toBeCloseTo(5 * (1 - p.swarm!.guard));
  });

  it('the defender learns kinds: after an attack of bacteria it does not expect, it aims IgG at them (at the full budget: the rules, whatever the tuning)', () => fullBudget(() => {
    const i = 0, v = vessels(i)[0], plan: AttackGroup[] = [{ type: 'salmonella', vessel: v, count: 10, delay: 0 }];
    expect(defenderPerks(i).targets).not.toContain('salmonella');
    const m = freshMatch(i); recordAttack(m, plan, 'won');
    expect(learntKinds(i, m.kinds)).toEqual(['salmonella']);
    expect(defenderPerks(i, m.kinds).targets).toContain('salmonella');
    const s = launchAttack(i, plan, m)!;
    expect(s.nodes.some((n) => n.type === 'igg' && n.targets.includes('salmonella'))).toBe(true);
    // viruses are never learnt as IgG targets, and at most ATTACK.learnKinds kinds
    const many = freshMatch(i);
    recordAttack(many, [{ type: 'virus', vessel: v, count: 10, delay: 0 }, { type: 'ecoli', vessel: v, count: 3, delay: 0 }, { type: 'listeria', vessel: v, count: 2, delay: 0 }, { type: 'mtb', vessel: v, count: 4, delay: 0 }], 'held');
    expect(learntKinds(i, many.kinds)).toHaveLength(ATTACK.learnKinds);
    expect(learntKinds(i, many.kinds)[0]).toBe('mtb');
  }));

  it('the defender is slow to react: its white cell goes up a vessel only once it has been in most danger for switchDelay s', () => {
    const v = vessels(0);
    const s = launchAttack(0, [{ type: 'virus', vessel: v[0], count: 1, delay: 0 }])!;
    s.spawns = []; s.pathogens = [];
    expect(s.stock.white).toBe(1); // the free one
    const put = (r: string, hp: number) => { const p = mk(s, 'saureus', r, M.VESSELS[r].length * 0.8); p.hp = hp; return p; };
    put(v[0], 30); put(v[1], 300);
    defenderTick(s); expect(s.cells).toEqual([]);
    s.waveTime += ATTACK.switchDelay - 0.5; defenderTick(s); expect(s.cells).toEqual([]);
    s.waveTime += 1; defenderTick(s); expect(s.cells.map((c) => c.vessel)).toEqual([v[1]]);
  });
});

describe('attack mode: a lone boss', () => {
  it('a boss sent alone does its full harm on arrival, not a boss-wave share', () => {
    const v = vessels(0)[0], s = launchAttack(0, [{ type: 'colony', vessel: v, count: 1, delay: 0 }])!;
    while (!s.pathogens.length) step(s, 1 / 30);
    const b = s.pathogens[0]; expect(b.harm).toBeCloseTo(ATTACK.bossHarm);
    s.spawns = []; b.s = M.VESSELS[b.vessel].length - 0.1; b.hp = 9999;
    const hp = s.heartHp; step(s, 1 / 30);
    expect(hp - s.heartHp).toBe(CONFIG.pathogens.colony.heartDamage);
  });


});

describe('attack mode: what the player is shown', () => {
  it('arrival times use the real route lengths, whichever organ the map has loaded', () => {
    for (const i of [0, 2, 6]) {
      loadLevel(i);
      for (const v of vessels(i)) { const r = M.routesOf(v)[0]; expect(M.entryLength(i, v)).toBeCloseTo(M.VESSELS[r].length / M.pace(r), 3); }
      const g: AttackGroup = { type: 'saureus', vessel: vessels(i)[0], count: 3, delay: 6 };
      loadLevel(0); // another organ's map in memory
      expect(arrivalOf(i, g)).toBeCloseTo(6 + M.entryLength(i, g.vessel) / CONFIG.pathogens.saureus.speed, 3);
    }
    // a swarm arrives sooner
    const v = vessels(0)[0];
    expect(arrivalOf(0, { type: 'virus', vessel: v, count: 20, delay: 0 })).toBeLessThan(arrivalOf(0, { type: 'virus', vessel: v, count: 2, delay: 0 }));
  });

  it("the pathogen card tells a swarm's boost and a lone boss's full harm; a boss-wave boss shows its share", () => {
    const v = vessels(0)[0], s = fullBudget(() => launchAttack(0, [{ type: 'virus', vessel: v, count: 20, delay: 0 }, { type: 'colony', vessel: vessels(0)[1], count: 1, delay: 0 }]))!;
    while (s.pathogens.length < 2) step(s, 1 / 30);
    const sw = s.pathogens.find((p) => p.type === 'virus')!, boss = s.pathogens.find((p) => p.type === 'colony')!;
    expect(inspectHtml(s, sw)).toMatch(/Swarm<\/b>: 15% faster, and shrugs off 20%/);
    expect(inspectHtml(s, boss)).toContain(`<b>${CONFIG.pathogens.colony.heartDamage}</b><small>organ damage</small>`);
    expect(inspectHtml(s, boss)).toContain('full harm');
    const camp = newGame(0); const b = mk(camp, 'colony', 'left', 10);
    expect(inspectHtml(camp, b)).toContain(`<b>${Math.round(CONFIG.pathogens.colony.heartDamage * CONFIG.bossEveryVessel.hpShare)}</b><small>organ damage</small>`);
  });
});
