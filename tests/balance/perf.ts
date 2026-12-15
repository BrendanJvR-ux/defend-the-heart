// A benchmark: one organ, every build site filled, a swarm of pathogens over its vessels; times the simulation step.
// Run: npx vite-node tests/balance/perf.ts [pathogens] [level] [real: pathogens of their usual health, fought and killed]
import { newGame, startWave, step, placeNode, newPathogen, STEP, type State } from '../../src/sim';
import { SITES, VESSEL_IDS } from '../../src/level';
import { LEVELS, NODE_TYPES, type VesselId } from '../../src/config';

const N = Number(process.argv[2] ?? 300), level = Number(process.argv[3] ?? 1), real = process.argv[4] === 'real';
function setup(): State {
  const s = newGame(level);
  s.energy = 1e7;
  SITES.forEach((x, i) => placeNode(s, x.id, NODE_TYPES[i % NODE_TYPES.length], NODE_TYPES[i % NODE_TYPES.length] === 'igg' ? ['saureus'] : undefined));
  startWave(s);
  const vs = [...VESSEL_IDS] as VesselId[];
  const types = ['saureus', 'virus', 'ecoli', 'spyogenes', 'salmonella'] as const;
  for (let i = 0; i < N; i++) { const p = newPathogen(s, types[i % types.length], vs[i % vs.length], 150 + (i % 60) * 5); if (!real) p.hp = p.maxHp = p.hp * 50; }
  s.heartHp = 1e6;
  return s;
}
const s = setup();
const nodes = s.nodes.length;
let worst = 0; const times: number[] = [];
for (let t = 0; t < 600; t++) { const a = performance.now(); step(s, STEP); const d = performance.now() - a; times.push(d); worst = Math.max(worst, d); }
times.sort((a, b) => a - b);
const mean = times.reduce((a, b) => a + b, 0) / times.length;
console.log(`${LEVELS[level].id}: ${nodes} nodes, ${N} pathogens (${s.pathogens.length} left, ${s.cells.length} cells): step mean ${mean.toFixed(3)} ms, median ${times[300].toFixed(3)}, p99 ${times[594].toFixed(3)}, worst ${worst.toFixed(2)}`);
