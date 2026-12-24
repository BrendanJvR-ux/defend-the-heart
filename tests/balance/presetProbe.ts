// How the ready-made attack plans do as a first attack, with each mutation: left alone, played by someone who only
// does what the live panel's "Next move" says (checked each half second), and played live as the AI plays:
// npx vite-node tests/balance/presetProbe.ts
import { LEVELS } from '../../src/config';
import { launchAttack, attackOutcome, nextMove, useAbility, reinforce, MUTATION_IDS } from '../../src/attack';
import { simulateAttack } from '../players';
import { presetPlans } from '../../src/attackPresets';
import { step, STEP } from '../../src/sim';
import './attackers';
function nudged(level: number, plan: Parameters<typeof launchAttack>[1], cards: string[]): boolean {
  const s = launchAttack(level, plan, { seen: {} }, { cards })!;
  for (let n = 0; n < 60 * 600 && attackOutcome(s) === 'running'; n++) {
    if (n % 30 === 0) { const nx = nextMove(s); if (nx) { if ('ability' in nx) useAbility(s, nx.ability); else reinforce(s, nx.squad, nx.vessel); } }
    step(s, STEP);
  }
  return attackOutcome(s) === 'won';
}
const tally: Record<string, number[]> = {};
console.log('each preset: won left alone / following Next move / played as the AI plays');
for (let i = 0; i < LEVELS.length; i++) {
  const row: string[] = [];
  for (const p of presetPlans(i)) {
    const w = [0, 0, 0], n = MUTATION_IDS.length;
    for (const c of MUTATION_IDS) {
      if (simulateAttack(i, p.groups, { seen: {} }, { cards: [c] })?.outcome === 'won') w[0]++;
      if (nudged(i, p.groups, [c])) w[1]++;
      if (simulateAttack(i, p.groups, { seen: {} }, { cards: [c], live: true })?.outcome === 'won') w[2]++;
    }
    const t = (tally[p.id] ??= [0, 0, 0, 0]); t[0] += w[0]; t[1] += w[1]; t[2] += w[2]; t[3] += n;
    row.push(`${p.id} ${w.map((x) => Math.round((100 * x) / n)).join('/')}%`);
  }
  console.log(`${LEVELS[i].id.padEnd(10)} ${row.join(' · ')}`);
}
console.log(Object.entries(tally).map(([k, [a, b, c, n]]) => `${k} ${[a, b, c].map((x) => Math.round((100 * x) / n)).join('/')}%`).join(' · '));
