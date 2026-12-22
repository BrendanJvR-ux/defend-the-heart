// Endless with the newer nodes (npm run endless): how far a strong, fully upgraded player gets, with and without them,
// on four seeds, and what the infection learns. About a minute.
import { CONFIG } from '../../src/config';
import { newGame, stageLevel, adaptAfter } from '../../src/sim';
import { freshCareer, buy, perksOf, UPGRADES, type UpgradeId } from '../../src/career';
import { playGame, type Skill } from './population';
import { opened } from '../labHelp';
const c = opened(freshCareer()); c.gold = 1e8; // (four organs cleared: every department of the laboratory is open)
for (const id of Object.keys(UPGRADES) as UpgradeId[]) for (let i = 0; i < 20; i++) buy(c, id);
const perks = perksOf(c, {}, false);
const out: string[] = [];
for (const newer of [false, true]) for (const seed of [11, 22, 33, 44]) {
  const k: Skill = { u: 0.95, budget: 1, slips: 0, watch: 0.75, react: 0.3, pulses: true, extras: true, levels: true, newer };
  let stage = 1, s = newGame(stageLevel(1), perks, seed, 1), learnt = {};
  const kills: Record<string, number> = {};
  while (stage <= 40) {
    s.adapt = learnt;
    playGame(s, k, seed + stage);
    for (const n of s.nodes) kills[n.type] = (kills[n.type] ?? 0) + (n.kills ?? 0);
    if (s.phase !== 'victory') break;
    learnt = adaptAfter(s); stage++;
    s = newGame(stageLevel(stage), perks, seed + stage, stage);
  }
  out.push(`newer=${newer} seed ${seed}: fell on stage ${stage}, adapt ${JSON.stringify(learnt)}, kills ${JSON.stringify(kills)}`);
}
console.log(out.join('\n'));
void CONFIG;
