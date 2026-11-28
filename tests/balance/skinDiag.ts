// The skin under the scripted career player: health after each wave across starting energies (the cliff test's view).
// npx vite-node tests/balance/skinDiag.ts [energies]
import { LEVELS } from '../../src/config';
import { careerRun, play, blindBuild, sensibleDilate } from '../players';
const i = LEVELS.findIndex((l) => l.id === 'skin'), L = LEVELS[i], keep = L.startEnergy;
const r = careerRun().find((x) => x.level === i)!;
for (const e of (process.argv[2] ?? '450,500,525,550,575,610,650,700').split(',').map(Number)) {
  L.startEnergy = e;
  const g = play(blindBuild, sensibleDilate, 3, i, r.perks);
  console.log(`energy ${e} (×${(e / keep).toFixed(2)}): ${g.s.phase} hp per wave ${g.hp.join(' ')}`);
}
