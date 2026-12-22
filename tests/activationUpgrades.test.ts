// Upgrades that interact with immune activation (brief, Phase 2): the shop's Immune tolerance and Inflammatory drive,
// the research (and run) cards Anti-inflammatory, Pro-inflammatory and Primed immunity, and the run's legendary
// Controlled inflammation.
import { describe, it, expect } from 'vitest';
import { CONFIG } from '../src/config';
import { newGame, startWave, type State } from '../src/sim';
import { activationOf, activationLevel, activationBoost, activate, tickImmune, immuneOf } from '../src/synergy';
import { freshCareer, buy, perksOf, UPGRADES } from '../src/career';
import { CARDS } from '../src/experiments';
import { cardOf } from '../src/rogue';
import { opened } from './labHelp';

const A = CONFIG.synergy.activation;
const game = (perks = perksOf(freshCareer())): State => { const s = newGame(0, perks); startWave(s); return s; };
const withCard = (id: string) => { const p = perksOf(freshCareer()), c = CARDS.find((x) => x.id === id) ?? cardOf(id)!; return c.perk!(p); };

describe('immune activation upgrades', () => {
  it('without any, activation is as configured', () => {
    const s = game(), x = activationOf(s);
    expect(x).toMatchObject({ decay: A.decay, heightened: A.heightened, storm: A.storm, warn: A.warn, heightenedDamage: A.heightenedDamage, stormDamage: A.stormDamage, stormEvery: A.stormEvery, gain: 1, start: 0 });
    expect(immuneOf(s).act).toBe(0);
  });
  it('Immune tolerance moves the storm (and its warning) 5 points later a level', () => {
    const c = opened(freshCareer()); c.gold = 1e6;
    expect(UPGRADES.tolerance.prices.length).toBe(2);
    buy(c, 'tolerance'); buy(c, 'tolerance');
    const s = game(perksOf(c));
    expect(activationOf(s).storm).toBe(A.storm + 10); expect(activationOf(s).warn).toBe(A.warn + 10);
    immuneOf(s).act = A.storm + 5;
    expect(activationLevel(s)).toBe('heightened');
    expect(activationLevel(game())).toBe('calm'); // (a fresh game: nothing raised)
  });
  it('Inflammatory drive adds 5% a level while heightened or storming, nothing while calm', () => {
    const c = opened(freshCareer()); c.gold = 1e6; buy(c, 'inflammation');
    const s = game(perksOf(c));
    expect(activationBoost(s)).toBe(1);
    immuneOf(s).act = A.heightened; expect(activationBoost(s)).toBeCloseTo(A.heightenedDamage + 0.05);
    immuneOf(s).act = A.storm; expect(activationBoost(s)).toBeCloseTo(A.stormDamage + 0.05);
  });
  it('Anti-inflammatory settles it 50% faster', () => {
    const plain = game(), calm = game(withCard('act-calm'));
    for (const s of [plain, calm]) { immuneOf(s).act = 60; tickImmune(s, 2); }
    expect(60 - immuneOf(calm).act).toBeCloseTo((60 - immuneOf(plain).act) * 1.5);
  });
  it('Pro-inflammatory raises it 30% more for each rise', () => {
    const s = game(withCard('act-gain'));
    activate(s, 10); expect(immuneOf(s).act).toBeCloseTo(13);
  });
  it('Primed immunity starts every wave heightened, and is offered only once', () => {
    const p = withCard('act-primed'), s = game(p);
    expect(immuneOf(s).act).toBe(A.heightened); expect(activationLevel(s)).toBe('heightened');
    const card = CARDS.find((x) => x.id === 'act-primed')!;
    expect(card.ok!(s)).toBe(false); expect(card.ok!(game())).toBe(true);
  });
  it('Controlled inflammation: the storm harms half as often, and activation hits 10% harder', () => {
    const s = game(withCard('run-storm'));
    expect(activationOf(s).stormEvery).toBe(A.stormEvery * 2);
    immuneOf(s).act = A.heightened; expect(activationBoost(s)).toBeCloseTo(A.heightenedDamage + 0.1);
    // a storm held for 20 s: half the harm of a plain one
    const harm = (g: State) => { const hp = g.heartHp; for (let i = 0; i < 200; i++) { immuneOf(g).act = 100; tickImmune(g, 0.1); } return hp - g.heartHp; };
    const plainHarm = harm(game()), heldHarm = harm(s);
    expect(heldHarm).toBeGreaterThan(0); expect(heldHarm).toBeLessThanOrEqual(Math.ceil(plainHarm / 2));
  });
});
