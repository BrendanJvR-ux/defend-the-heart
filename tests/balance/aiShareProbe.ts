// How often the AI's outbreak takes each organ (against the scripted defender's blind build) at given budget shares,
// to tune ATTACK.aiShare towards half:
// npx vite-node tests/balance/aiShareProbe.ts <seeds per organ> [organ=share,share,... ...]
// With no organs named, every organ at its current share.
import { LEVELS } from '../../src/config';
import { ATTACK } from '../../src/attack';
import { aiOutbreakFalls } from './attackers';
const per = Number(process.argv[2] ?? 30);
const asks = process.argv.slice(3).map((a) => { const [id, xs] = a.split('='); return { id, shares: xs.split(',').map(Number) }; });
const runs = asks.length ? asks : LEVELS.map((L) => ({ id: L.id, shares: [ATTACK.aiShare[L.id]] }));
for (const { id, shares } of runs) {
  const level = LEVELS.findIndex((L) => L.id === id), keep = ATTACK.aiShare[id];
  const row = shares.map((sh) => {
    ATTACK.aiShare[id] = sh;
    const falls = Array.from({ length: per }, (_, k) => aiOutbreakFalls(level, k * 31 + 7)).filter(Boolean).length;
    return `${sh}: ${Math.round((100 * falls) / per)}%`;
  });
  ATTACK.aiShare[id] = keep;
  console.log(`${id.padEnd(10)} ${row.join('  ')}`);
}
