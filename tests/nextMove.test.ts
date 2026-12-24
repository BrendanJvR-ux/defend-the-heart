// Help for a weaker attacker: the live panel's "Next move" (an ability when it pays, else a squad once infection
// builds up), and ready-made plans that send bacteria the defender's IgG is not aimed at.
import { describe, it, expect } from 'vitest';
import { nextMove, squadCost, isBoss, attackTypesFor, launchAttack, reserveCap, useAbility, reinforce, abilityPays, attackOutcome, type NextMove } from '../src/attack';
import { simulateAttack } from './players';
import { presetPlans } from '../src/attackPresets';
import { attackPanelHtml } from '../src/attackUi';
import { organBacteria } from '../src/career';
import { CONFIG, LEVELS, type PathogenType } from '../src/config';
import { loadLevel } from '../src/level';
import { step, STEP } from '../src/sim';
import { freshMatch } from '../src/attack';

const follow = (s: Parameters<typeof nextMove>[0], nx: NextMove) => ('ability' in nx ? useAbility(s, nx.ability) : reinforce(s, nx.squad, nx.vessel));

describe('the next move, for a player attacking', () => {
  it('is nothing before the wave; during it, every move it names can be made, and a player who follows it does better', () => {
    loadLevel(0);
    const plan = presetPlans(0).find((p) => p.id === 'swarm')!.groups;
    const s = launchAttack(0, plan)!;
    s.phase = 'prep'; expect(nextMove(s)).toBeNull(); s.phase = 'combat';
    const seen = new Set<string>();
    for (let n = 0; n < 60 * 600 && attackOutcome(s) === 'running'; n++) {
      if (n % 30 === 0) {
        const nx = nextMove(s);
        if (nx) { seen.add('ability' in nx ? nx.ability : 'squad'); expect(follow(s, nx), nx.text).toBe(true); }
      }
      step(s, STEP);
    }
    expect(seen.has('squad')).toBe(true);
    expect([...seen].some((x) => x !== 'squad')).toBe(true);
    // the same plan left alone does no better
    const alone = simulateAttack(0, plan)!;
    expect(s.heartHp).toBeLessThanOrEqual(alone.hp);
  });
  it('names an ability only when it pays, and a squad only when infection pays for one', () => {
    loadLevel(0);
    const s = launchAttack(0, presetPlans(0)[0].groups)!;
    s.duel!.infection = 0;
    for (let n = 0; n < 60 * 20; n++) {
      const nx = nextMove(s);
      if (nx && 'ability' in nx) expect(abilityPays(s, nx.ability)).not.toBeNull();
      if (nx && 'squad' in nx) expect(s.duel!.infection).toBeGreaterThanOrEqual(squadCost(nx.squad));
      step(s, STEP);
    }
    s.duel!.infection = reserveCap(0); s.duel!.cd = { surge: 99, cloak: 99, divide: 99, provoke: 99 };
    const nx = nextMove(s)!;
    expect('squad' in nx && nx.text).toMatch(/full/);
    // and the live panel shows it, with a button that makes it
    const html = attackPanelHtml(s, freshMatch(0), null);
    expect(html).toContain('Next move');
    expect(html).toContain(`data-vessel="${'squad' in nx ? nx.vessel : ''}"`);
    // one button does it and says why, not a card with a heading, a paragraph and a button
    expect(html).toMatch(/<button[^>]*class="nextMove[^"]*"[^>]*>.*?Next move.*?<\/button>/s);
    // what the player acts with comes first: the suggestion, the abilities, the squads; then how it is going
    const at = (t: string) => { const i = html.indexOf(t); expect(i, t).toBeGreaterThan(-1); return i; };
    expect(at('Next move')).toBeLessThan(at('data-act="ability"'));
    expect(at('data-act="ability"')).toBeLessThan(at('data-act="aim"'));
    expect(at('data-act="aim"')).toBeLessThan(at('Infection pressure'));
    // the organ's health and how many are in the vessels are in the top bar and on the map: not repeated here
    expect(html).not.toContain('health</span>'); expect(html).not.toContain('in the vessels');
  });
});

describe('ready-made plans send bacteria the defender is not aiming at', () => {
  it('not S. aureus or the organ\'s own bacteria, wherever the organ has another kind', () => {
    for (let i = 0; i < LEVELS.length; i++) {
      loadLevel(i);
      const own = new Set<PathogenType>(['saureus', ...organBacteria(i)]);
      if (!attackTypesFor(i).some((t) => CONFIG.pathogens[t].taxon && !isBoss(t) && !own.has(t))) continue;
      for (const p of presetPlans(i)) for (const g of p.groups) {
        if (!CONFIG.pathogens[g.type].taxon || isBoss(g.type)) continue;
        expect(own.has(g.type), `${LEVELS[i].id} ${p.id} sends ${g.type}`).toBe(false);
      }
    }
  });
});
