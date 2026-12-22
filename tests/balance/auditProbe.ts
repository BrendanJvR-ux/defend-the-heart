// The combinations and adaptations audit: which of them carry a game far more than the rest. Every part plays the same
// simulated players, organs and seeds, changing one thing at a time.
//   npx vite-node tests/balance/auditProbe.ts combos [players]     each immune combination switched off in turn (the
//                                                                   combination player and the usual one with the newer nodes)
//   npx vite-node tests/balance/auditProbe.ts research [players]   each research card taken at the start of the organ
//   npx vite-node tests/balance/auditProbe.ts patients [players]   each patient: wins, and wins × the gold they pay
//   npx vite-node tests/balance/auditProbe.ts mutations [per]      each mutation card on attacks by the simulated attackers
//   npx vite-node tests/balance/auditProbe.ts duelcombos [per]     each of the infection's combinations switched off in turn
// AUDIT_SET='{"synergy.cascade.burst":7}' sets CONFIG (or ATTACK_COMBO_CFG / MUTATIONS, with those prefixes) first.
import { CONFIG, LEVELS } from '../../src/config';
import { freshCareer, buy, perksOf, withPatientPerks, PATIENTS, PATIENT_IDS, UPGRADES, type UpgradeId } from '../../src/career';
import { newGame } from '../../src/sim';
import { CARDS, chooseCard } from '../../src/experiments';
import { cardOf } from '../../src/rogue';
import { ATTACK_COMBO_CFG, ATTACK_COMBO_IDS } from '../../src/attackCombos';
import { MUTATIONS, MUTATION_IDS, simulateAttack, freshMatch } from '../../src/attack';
import { makeSkill, playGame, type Skill } from './population';
import { makeAttacker, makePlan, type Style } from './attackers';
import { opened } from '../labHelp';

const what = process.argv[2] ?? 'combos', N = Number(process.argv[3] ?? 6);
if (process.env.AUDIT_SET) for (const [path, v] of Object.entries(JSON.parse(process.env.AUDIT_SET))) {
  const ks = path.split('.'), root = ks[0] === 'ATTACK_COMBO_CFG' ? (ks.shift(), ATTACK_COMBO_CFG) : ks[0] === 'MUTATIONS' ? (ks.shift(), MUTATIONS) : CONFIG;
  let o: Record<string, unknown> = root as unknown as Record<string, unknown>;
  for (const k of ks.slice(0, -1)) o = o[k] as Record<string, unknown>;
  o[ks[ks.length - 1]] = v;
}
const pct = (x: number, n: number) => `${Math.round((100 * x) / Math.max(1, n))}%`;

/** A mid-career player's upgrades (every upgrade, up to three times each), as the combination probe has them. */
function midCareer() {
  const c = opened(freshCareer()); c.gold = 1e6; // (four organs cleared: every department of the laboratory is open)
  const wish = Object.keys(UPGRADES) as UpgradeId[];
  for (let n = 0; n < wish.length * 3; n++) buy(c, wish[n % wish.length]);
  return c;
}
const player = (j: number, combos: boolean): Skill => ({ ...makeSkill(1000 + j * 7), u: 0.45 + 0.55 * (j / Math.max(1, N - 1)), newer: true, levels: true, pulses: true, extras: true, combos });

/** Plays every organ for N players of each kind; `prep` changes a game before it starts. Wins, health left and the
 *  combinations set off, by organ. */
function sweep(prep: (s: ReturnType<typeof newGame>) => void = () => {}, kinds = [false, true], perks = perksOf(midCareer())) {
  const out = { won: 0, hp: 0, n: 0, combos: {} as Record<string, number>, organ: LEVELS.map(() => 0) };
  for (let i = 0; i < LEVELS.length; i++) for (let j = 0; j < N; j++) for (const combos of kinds) {
    const seed = 77 + j * 13 + i, s = newGame(i, structuredClone(perks), seed);
    prep(s);
    playGame(s, player(j, combos), seed);
    const won = s.phase === 'victory';
    out.n++; out.won += +won; out.hp += won ? s.heartHp / LEVELS[i].hp : 0; out.organ[i] += +won;
    for (const [id, k] of Object.entries(s.stats.combos ?? {})) out.combos[id] = (out.combos[id] ?? 0) + (k as number);
  }
  return out;
}
const line = (name: string, r: ReturnType<typeof sweep>, base?: ReturnType<typeof sweep>) =>
  `${name.padEnd(22)} won ${pct(r.won, r.n).padStart(4)}${base ? ` (${r.won - base.won >= 0 ? '+' : ''}${Math.round((100 * (r.won - base.won)) / r.n)})` : ''}  health left ${pct(r.hp, r.n).padStart(4)}  by organ ${r.organ.map((x) => Math.round((100 * x) / (r.n / LEVELS.length))).join(' ')}  combos/game ${JSON.stringify(Object.fromEntries(Object.entries(r.combos).map(([k, v]) => [k, +(v / r.n).toFixed(1)])))}`;

if (what === 'combos') {
  const S = CONFIG.synergy, off: Record<string, () => () => void> = {
    cascade: () => { const k = S.cascade.marks; S.cascade.marks = 99; return () => { S.cascade.marks = k; }; },
    agglut: () => { const k = S.agglut.marks; S.agglut.marks = 99; return () => { S.agglut.marks = k; }; },
    net: () => { const k = S.net.extra; S.net.extra = 0; return () => { S.net.extra = k; }; },
    antiviral: () => { const k = S.antiviral.hops; S.antiviral.hops = 0; return () => { S.antiviral.hops = k; }; },
    degran: () => { const k = S.degran.primed; S.degran.primed = 0; return () => { S.degran.primed = k; }; },
  };
  const only = process.env.AUDIT_ONLY?.split(',');
  const base = sweep();
  console.log(line('every combination', base));
  for (const [id, f] of Object.entries(off)) { if (only && !only.includes(id)) continue; const undo = f(); console.log(line(`without ${id}`, sweep(), base)); undo(); }
  const undos = Object.values(off).map((f) => f());
  console.log(line('none', sweep(), base)); undos.forEach((u) => u());
}

if (what === 'research') {
  const base = sweep(undefined, [false]);
  console.log(line('no card', base));
  // (AUDIT_SHARD=k/m: only every m-th card from the k-th, to run in parallel)
  const rows: [number, string][] = [];
  const [k, m] = (process.env.AUDIT_SHARD ?? '0/1').split('/').map(Number);
  for (const [ci, c] of CARDS.entries()) {
    if (ci % m !== k || (process.env.AUDIT_CARDS && !process.env.AUDIT_CARDS.split(',').includes(c.id))) continue;
    const r = sweep((s) => { if (c.ok && !c.ok(s)) return; s.offer = [c.id]; chooseCard(s, c.id); }, [false]);
    rows.push([r.won + r.hp / 1000, line(`${c.id}${c.rare ? '*' : ''}`, r, base)]);
  }
  for (const [, l] of rows.sort((a, b) => b[0] - a[0])) console.log(l);
}

if (what === 'runcards') {
  // One Body, One Life's own reward cards (and pairs that work on each other), as the perks an organ is played with
  const base = sweep(undefined, [false]);
  console.log(line('no card', base));
  const ids = (process.env.AUDIT_CARDS ?? 'run-energy,run-stock,run-memory,run-thymus,run-storm,run-marrow,act-primed,act-gain,run-storm+act-primed,run-storm+act-primed+act-gain').split(',');
  for (const id of ids) {
    // ('x:cooldown*0.9&range*1.03': a made-up card multiplying those perks, to try values)
    const custom = (q: ReturnType<typeof perksOf>, x: string) => x.slice(2).split('&').reduce((r, kv) => { const [k, f] = kv.split('*'); return { ...r, [k]: ((r as unknown as Record<string, number>)[k] ?? 1) * Number(f) }; }, q);
    const p = id.split('+').reduce((q, x) => (x.startsWith('x:') ? custom(q, x) : cardOf(x)?.perk?.(q) ?? q), perksOf(midCareer()));
    console.log(line(id, sweep(undefined, [false], p), base));
  }
}

if (what === 'patients') {
  for (const pt of PATIENT_IDS) {
    if (process.env.AUDIT_CARDS && !process.env.AUDIT_CARDS.split(',').includes(pt)) continue;
    const c = midCareer(), perks = withPatientPerks(perksOf(c, {}, false), pt);
    const r = sweep(undefined, [false], perks);
    console.log(`${pt.padEnd(9)} gold ×${PATIENTS[pt].gold}  ${line('', r)}  → wins × gold ${(r.won * PATIENTS[pt].gold / r.n).toFixed(2)}`);
  }
}

/** Attacks by the simulated attackers (plans as they draw them up, the wave played live), every organ, with `cards`. */
function attacks(cards: string[], per = N) {
  let won = 0, n = 0;
  const combos: Record<string, number> = {}, byStyle: Record<string, [number, number]> = {};
  for (let i = 0; i < LEVELS.length; i++) for (let k = 1; k <= per; k++) {
    const seed = k * 13 + i, a = makeAttacker(seed), plan = makePlan(i, a, seed * 101);
    const r = simulateAttack(i, plan, freshMatch(i), { cards, live: a.u > 0.25 })!;
    const w = r.outcome === 'won';
    won += +w; n++;
    const st = (byStyle[a.style as Style] ??= [0, 0]); st[0] += +w; st[1]++;
    for (const [id, x] of Object.entries(r.s.stats.atkCombos ?? {})) combos[id] = (combos[id] ?? 0) + (x as number);
  }
  return { won, n, combos, byStyle };
}
const aline = (name: string, r: ReturnType<typeof attacks>, base?: ReturnType<typeof attacks>) =>
  `${name.padEnd(16)} attacker ${pct(r.won, r.n).padStart(4)}${base ? ` (${r.won - base.won >= 0 ? '+' : ''}${Math.round((100 * (r.won - base.won)) / r.n)})` : ''}  by style ${Object.entries(r.byStyle).map(([k, [w, m]]) => `${k} ${pct(w, m)}`).join(' ')}  combos/attack ${JSON.stringify(Object.fromEntries(Object.entries(r.combos).map(([k, v]) => [k, +(v / r.n).toFixed(2)])))}`;

if (what === 'mutations') {
  const base = attacks([]);
  console.log(aline('no card', base));
  for (const c of MUTATION_IDS) if (!process.env.AUDIT_CARDS || process.env.AUDIT_CARDS.split(',').includes(c)) console.log(aline(c, attacks([c]), base));
}

if (what === 'duelcombos') {
  const C = ATTACK_COMBO_CFG as unknown as Record<string, Record<string, number>>;
  const off: Record<string, [string, number]> = { superinfection: ['guard', 0], biofilm: ['heal', 0], pincer: ['harm', 0], stealth: ['extend', 0] };
  const base = attacks([]);
  console.log(aline('every combination', base));
  for (const id of ATTACK_COMBO_IDS) {
    if (!off[id]) continue;
    const [k, v] = off[id], was = C[id][k];
    C[id][k] = v; console.log(aline(`without ${id}`, attacks([]), base)); C[id][k] = was;
  }
}
