// The early organs wave by wave: what a player can afford and how hard it is. For the first organs, players of three
// skills (each on a career that has cleared the organs before and shopped), with and without playing for combinations:
//   npx vite-node tests/balance/earlyProbe.ts [games] [organs "0,1,2,3"] [who]
// A row: per wave, energy in hand before building / share of the sites built / share of all nodes' forms bought / health left.
// EARLY_SET='{"incomeRamp.taper":0.5}' sets CONFIG; L_SET='{"0":{"income":0.6}}' sets fields of organs, first.
import { CONFIG, LEVELS } from '../../src/config';
import { SITES, VESSELS } from '../../src/level';
import { freshCareer, onOrganEnd, buy, perksOf, type Career, type UpgradeId } from '../../src/career';
import { newGame, nodeLevel, type State } from '../../src/sim';
import { playGame, prepSeen, watch, type Skill } from './population';

const set = (o: Record<string, unknown>, root: object) => { for (const [k, v] of Object.entries(o)) { const p = k.split('.'), last = p.pop()!; (p.reduce((a, x) => (a as Record<string, object>)[x], root) as Record<string, unknown>)[last] = v; } };
set(JSON.parse(process.env.EARLY_SET || '{}'), CONFIG);
for (const [i, o] of Object.entries(JSON.parse(process.env.L_SET || '{}'))) set(o as Record<string, unknown>, LEVELS[+i]);
const N = Number(process.argv[2] ?? 8), organs = (process.argv[3] ?? '0,1,2,3').split(',').map(Number), only = process.argv[4];
const skill = (u: number, combos: boolean): Skill => ({ u, budget: 0.72 + 0.28 * u, slips: 0.35 * (1 - u), watch: 0.82 - 0.25 * u, react: 0.25 + 1.4 * (1 - u), pulses: u > 0.4, extras: u > 0.4, levels: u > 0.3, newer: u > 0.3 || combos, combos, planner: u > 0.3 });
const WHO: [string, Skill][] = [['weak', skill(0.1, false)], ['mid', skill(0.5, false)], ['mid+combos', skill(0.5, true)], ['strong', skill(0.9, false)], ['strong+combos', skill(0.9, true)]];
/** A career that has won the organs before this one, at the gold a clean run pays, spent on damage and cells. */
const career = (level: number): Career => {
  const c = freshCareer(), d = (t: string) => Array<UpgradeId>(3).fill(`dmg-${t}` as UpgradeId);
  for (let i = 0; i < level; i++) { const s = newGame(i, perksOf(c, {}, true, { level: i }), 1); s.phase = 'victory'; s.wave = LEVELS[i].waves.length; s.heartHp = LEVELS[i].hp * 0.7; onOrganEnd(c, s); for (const u of [...d('igm'), ...d('igg'), ...d('iga'), 'cells', ...d('igm'), ...d('ige')] as UpgradeId[]) buy(c, u); }
  return c;
};
// LEAKS=1: what got through, by wave and kind (a capsule still on it: ‘c’), and the cells sent
const leaks: Record<string, number> = {}, last = new Map<string, string>();
let trace = false;
if (process.env.LEAKS) watch.each = (s) => {
  if (!trace) return;
  const now = new Set<string>();
  for (const p of s.pathogens) { const k = `${p.id}`; now.add(k); const f = p.s / VESSELS[p.vessel].length; if (f > 0.97 && p.hp > 0) last.set(k, `w${s.wave} ${p.type}${p.capsule ? '(c)' : ''}`); else last.delete(k); }
  for (const [k, v] of last) if (!now.has(k)) { leaks[v] = (leaks[v] ?? 0) + 1; last.delete(k); }
};
interface W { e: number; fill: number; forms: number; hp: number; n: number }
const pc = (x: number) => `${Math.round(100 * x)}`.padStart(3);
for (const level of organs) {
  const L = LEVELS[level], c = career(level);
  if (!process.env.SHORT) console.log(`\n== ${L.id}  (${L.waves.length} waves; per wave: energy/sites%/forms%/health%)`);
  const short: string[] = []; // (SHORT=1: a line an organ: wins, waves reached, combinations, places filled half way)
  for (const [name, k] of WHO) {
    if (only && !name.startsWith(only)) continue;
    const ws: W[] = L.waves.map(() => ({ e: 0, fill: 0, forms: 0, hp: 0, n: 0 })); let won = 0, combos = 0, caps = 0; const sent: Record<string, number> = {}, kinds: Record<string, number> = {}; const lost: number[] = [];
    for (let g = 0; g < N; g++) {
      trace = true; let s: State; prepSeen.before = (q) => { ws[q.wave - 1].e += q.energy; ws[q.wave - 1].n++; };
      prepSeen.after = (q) => { const w = ws[q.wave - 1]; w.fill += q.nodes.length / SITES.length; w.forms += q.nodes.reduce((a, n) => a + nodeLevel(n) - 1, 0) / Math.max(1, 2 * q.nodes.length); };
      prepSeen.end = (q, w) => { ws[w - 1].hp += Math.max(0, q.heartHp) / L.hp; };
      s = playGame(newGame(level, perksOf(c, {}, true, { level }), 100 + g * 17), k, 100 + g * 17);
      if (s.phase === 'victory') won++; else lost.push(s.wave);
      caps += s.stats.capsules ?? 0; for (const [k, v] of Object.entries(s.stats.sent ?? {})) sent[k] = (sent[k] ?? 0) + (v ?? 0) / N; for (const [k, v] of Object.entries(s.stats.combos ?? {})) kinds[k] = (kinds[k] ?? 0) + (v ?? 0) / N;
      combos += Object.values(s.stats.combos ?? {}).reduce((a, x) => a + (x ?? 0), 0);
    }
    if (process.env.SHORT) { short.push(`${name} ${pc(won / N)}% (w${(ws.reduce((a, w) => a + w.n, 0) / N).toFixed(1)} c${Math.round(combos / N)} e${pc(ws[Math.ceil(L.waves.length / 2) - 1].fill / Math.max(1, ws[Math.ceil(L.waves.length / 2) - 1].n)).trim()})`); continue; }
    console.log(`${name.padEnd(14)} won ${pc(won / N)}%  combos ${(combos / N).toFixed(0).padStart(3)} | ${ws.map((w) => (w.n ? `${Math.round(w.e / w.n)}/${pc(w.fill / w.n).trim()}/${pc(w.forms / w.n).trim()}/${pc(w.hp / w.n).trim()}` : '-')).join('  ')}${lost.length ? `  lost at ${lost.sort().join(',')}` : ''}`);
    if (process.env.LEAKS) { console.log('   sent', JSON.stringify(sent), 'by kind', JSON.stringify(kinds), 'capsules opened', caps / N, '\n   through:', Object.entries(leaks).sort((a, b) => a[0].localeCompare(b[0])).map(([k, v]) => `${k} ${(v / N).toFixed(1)}`).join(', ')); for (const k of Object.keys(leaks)) delete leaks[k]; last.clear(); }
  }
  if (process.env.SHORT) console.log(`${(process.env.TAG ?? '').padEnd(26)} ${L.id.padEnd(7)} ${short.join(' | ')}`);
}
