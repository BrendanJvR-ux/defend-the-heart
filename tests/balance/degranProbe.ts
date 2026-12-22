// What the combination player's Mass Degranulation plan does in a game: mast cells sent, bursts that degranulate,
// the IgE built, storm losses. npx vite-node tests/balance/degranProbe.ts [players]
import { LEVELS, CONFIG } from '../../src/config';
import { freshCareer, buy, perksOf, UPGRADES, type UpgradeId } from '../../src/career';
import { newGame } from '../../src/sim';
import { makeSkill, playGame } from './population';
import { opened } from '../labHelp';
const N = Number(process.argv[2] ?? 6);
// DEG='{"damage":2.5}' sets CONFIG.synergy.degran first; COMBOS=0 plays the usual player instead, for comparison
Object.assign(CONFIG.synergy.degran, JSON.parse(process.env.DEG ?? '{}'));
Object.assign(CONFIG.mastCell, JSON.parse(process.env.MAST ?? '{}')); // (MAST='{"energy":20}' sets the mast cell's numbers)
const combos = process.env.COMBOS !== '0';
const c = opened(freshCareer()); c.gold = 1e6; const wish = Object.keys(UPGRADES) as UpgradeId[];
for (let n = 0; n < wish.length * 3; n++) buy(c, wish[n % wish.length]);
const perks = perksOf(c);
let games = 0, mast = 0, fires = 0, ige = 0, storm = 0, won = 0;
for (let i = 0; i < LEVELS.length; i++) for (let j = 0; j < N; j++) {
  const seed = 77 + j * 13 + i, s = newGame(i, structuredClone(perks), seed);
  playGame(s, { ...makeSkill(1000 + j * 7), u: 0.45 + 0.55 * (j / Math.max(1, N - 1)), newer: true, levels: true, pulses: true, extras: true, combos }, seed);
  games++; won += +(s.phase === 'victory'); mast += s.stats.sent?.mast ?? 0; fires += s.stats.combos?.degran ?? 0;
  ige += s.nodes.filter((x) => x.type === 'ige').length; storm += s.stats.stormLoss ?? 0;
}
const f = (x: number) => (x / games).toFixed(2);
console.log(`${games} games, won ${Math.round((100 * won) / games)}%: mast cells sent ${f(mast)}/game, degranulations ${f(fires)}/game, IgE nodes ${f(ige)}/game, storm loss ${f(storm)}/game`);
