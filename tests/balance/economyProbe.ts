// The economy probe (npx vite-node tests/balance/economyProbe.ts [seeds] [policies]): simulated careers under each
// buying policy, as a table; the records are written as JSON to $ECON_OUT when set. About 20 s a career.
import { writeFileSync } from 'node:fs';
import { econCareer, econTable, POLICIES, type EconCareer } from './economy';
const n = Number(process.argv[2] ?? 12), names = (process.argv[3] ?? 'none,lab').split(',');
const all: Record<string, EconCareer[]> = {};
for (const name of names) {
  if (!POLICIES[name]) { console.log(`no policy "${name}" (have: ${Object.keys(POLICIES).join(', ')})`); continue; }
  const t0 = Date.now(), rs: EconCareer[] = [];
  for (let seed = 1; seed <= n; seed++) rs.push(econCareer(seed, POLICIES[name]));
  all[name] = rs;
  console.log(econTable(rs, `policy "${name}"`)); console.log(`(${((Date.now() - t0) / 1000).toFixed(0)} s)\n`);
}
if (process.env.ECON_OUT) writeFileSync(process.env.ECON_OUT, JSON.stringify(all));
