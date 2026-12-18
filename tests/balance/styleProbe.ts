// Each attack style on its own: N matches per organ for each style, and how often the attacker takes them.
// npx vite-node tests/balance/styleProbe.ts [matches per organ per style]
import { LEVELS } from '../../src/config';
import { playMatch, type Style } from './attackers';
const per = Number(process.argv[2] ?? 6), styles: Style[] = ['swarm', 'bacteria', 'mixed', 'boss'];
const out: string[] = [];
let all = 0, n = 0;
for (const st of styles) {
  let w = 0, k = 0;
  for (let i = 0; i < LEVELS.length; i++) for (let j = 1; j <= per; j++) { const r = playMatch(i, j * 29 + i * 3 + 1, st); k++; if (r.winner === 'attacker') w++; }
  out.push(`${st} ${Math.round((100 * w) / k)}%`); all += w; n += k;
}
console.log(`${n} matches: attacker ${Math.round((100 * all) / n)}% · ${out.join(' · ')}`);
