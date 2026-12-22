// Does anything in a game's state keep growing? Plays organs and a late endless stage through, then lists the state's
// arrays and maps by size. Run: npx vite-node tests/balance/leakProbe.ts (s.kills grows here only because the page,
// which empties it every frame into the Field Guide, is not running).
import { newGame, stageLevel } from '../../src/sim';
import { freshCareer, buy, perksOf, UPGRADES, type UpgradeId } from '../../src/career';
import { LEVELS } from '../../src/config';
import { playGame, type Skill } from './population';
import { opened } from '../labHelp';
const c = opened(freshCareer()); c.gold = 1e8; // (four organs cleared: every department of the laboratory is open)
for (const id of Object.keys(UPGRADES) as UpgradeId[]) for (let i = 0; i < 20; i++) buy(c, id);
const perks = perksOf(c, {}, false);
const k: Skill = { u: 0.95, budget: 1, slips: 0, watch: 0.75, react: 0.3, pulses: true, extras: true, levels: true, newer: true };
const sizes = (s: object) => Object.entries(s).map(([key, v]) => [key, Array.isArray(v) ? v.length : v && typeof v === 'object' ? Object.keys(v).length : -1] as const).filter(([, n]) => n > 8).sort((a, b) => b[1] - a[1]);
for (const [name, make] of [['eye', () => newGame(LEVELS.length - 1, perks, 5)], ['heart', () => newGame(0, perks, 5)], ['endless 15', () => newGame(stageLevel(15), perks, 9, 15)]] as const) {
  const s = make();
  playGame(s, k, 3);
  console.log(name, s.phase, 'wave', s.wave, 'ticks', s.ticks, 'json', Math.round(JSON.stringify(s).length / 1024), 'KB', JSON.stringify(sizes(s)));
}
