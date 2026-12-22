// The combination player against the usual one: the same simulated players, organs and seeds, once building and
// playing for the immune combinations and once not. Each organ is played with the upgrades a mid-career player has
// would have (every upgrade, up to three times each). Prints wins, health left and combinations set off.  Run: npx vite-node tests/balance/comboProbe.ts [players]
import { LEVELS } from '../../src/config';
import { freshCareer, buy, UPGRADES, type UpgradeId } from '../../src/career';
import { makeSkill, playOrgan } from './population';
import { opened } from '../labHelp';

const N = Number(process.argv[2] ?? 24);
const wish = Object.keys(UPGRADES) as UpgradeId[];
const rows: string[] = [];
const byKind: Record<string, number> = {};
let tot = { off: 0, on: 0, combosOn: 0, combosOff: 0, plays: 0 };
for (let i = 0; i < LEVELS.length; i++) {
  const r = { off: 0, on: 0, hpOff: 0, hpOn: 0, cOff: 0, cOn: 0 };
  for (let j = 0; j < N; j++) {
    const base = makeSkill(1000 + j * 7);
    const k = { ...base, u: 0.45 + 0.55 * (j / Math.max(1, N - 1)), newer: true, levels: true, pulses: true, extras: true };
    const c = opened(freshCareer()); c.gold = 1e6; // (four organs cleared: every department of the laboratory is open)
    for (let n = 0; n < wish.length * 3; n++) buy(c, wish[n % wish.length]);
    for (const combos of [false, true]) {
      const s = playOrgan(i, c, { ...k, combos }, 77 + j * 13 + i);
      const won = s.phase === 'victory', hp = won ? s.heartHp / LEVELS[i].hp : 0, cs = Object.values(s.stats.combos ?? {}).reduce((a: number, x) => a + (x as number), 0);
      if (combos) { r.on += +won; r.hpOn += hp; r.cOn += cs; for (const [id, n] of Object.entries(s.stats.combos ?? {})) byKind[id] = (byKind[id] ?? 0) + (n as number); } else { r.off += +won; r.hpOff += hp; r.cOff += cs; }
    }
  }
  tot.off += r.off; tot.on += r.on; tot.combosOn += r.cOn; tot.combosOff += r.cOff; tot.plays += N;
  const p = (x: number) => `${Math.round((100 * x) / N)}%`;
  rows.push(`${LEVELS[i].id.padEnd(10)} won ${p(r.off).padStart(4)} → ${p(r.on).padStart(4)}   health left ${p(r.hpOff).padStart(4)} → ${p(r.hpOn).padStart(4)}   combinations a game ${(r.cOff / N).toFixed(1)} → ${(r.cOn / N).toFixed(1)}`);
}
console.log(rows.join('\n'));
console.log(`all organs: won ${Math.round((100 * tot.off) / tot.plays)}% → ${Math.round((100 * tot.on) / tot.plays)}%, combinations a game ${(tot.combosOff / tot.plays).toFixed(1)} → ${(tot.combosOn / tot.plays).toFixed(1)}; the combination player's, by kind: ${JSON.stringify(byKind)}`);
