// How dense the killing really is, for setting the kill-run tiers and the feats' thresholds from play and not from
// guesswork: simulated careers (the lab's players, buying as they go) with every kill's ring read as it appears.
// Run: npx vite-node tests/balance/densityProbe.ts [careers]
import { watch } from './population';
import { econCareer, POLICIES } from './economy';
import type { State, Ring, KillHow } from '../../src/sim';

interface K { t: number; how: KillHow; type: string }
const waves = new Map<string, K[]>(), seen = new WeakSet<Ring>();
let game = 0, lastState: State | null = null;
watch.each = (s) => {
  if (s !== lastState) { lastState = s; game++; }
  for (const r of s.rings) {
    if (r.kind !== 'pop' || !r.how || seen.has(r)) continue;
    seen.add(r);
    const key = `${game}:${s.level}:${s.wave}`;
    (waves.get(key) ?? waves.set(key, []).get(key)!).push({ t: s.time, how: r.how, type: r.ptype ?? '' });
  }
};
const n = Number(process.argv[2] ?? 6);
for (let i = 0; i < n; i++) econCareer(1000 + i * 7, POLICIES.lab);

const maxIn = (ks: K[], win: number, ok: (k: K) => boolean = () => true) => { const ts = ks.filter(ok).map((k) => k.t); let best = 0, j = 0; for (let i = 0; i < ts.length; i++) { while (ts[i] - ts[j] > win) j++; best = Math.max(best, i - j + 1); } return best; };
const kindOf = (k: K) => (k.how.by === 'node' ? k.how.node ?? 'node' : k.how.by);
const kindsIn = (ks: K[], win: number) => { let best = 0; for (let i = 0; i < ks.length; i++) { const set = new Set<string>(); for (let j = i; j < ks.length && ks[j].t - ks[i].t <= win; j++) set.add(kindOf(ks[j])); best = Math.max(best, set.size); } return best; };
const pct = (xs: number[], p: number) => { const s = [...xs].sort((a, b) => a - b); return s.length ? s[Math.min(s.length - 1, Math.floor(p * s.length))] : 0; };
const share = (xs: number[], at: number) => `${Math.round((xs.filter((x) => x >= at).length / Math.max(1, xs.length)) * 100)}%`;
const all = [...waves.values()];
const row = (name: string, xs: number[], ats: number[]) => `${name.padEnd(34)} median ${pct(xs, 0.5)}  p75 ${pct(xs, 0.75)}  p90 ${pct(xs, 0.9)}  p99 ${pct(xs, 0.99)}  max ${Math.max(0, ...xs)}   waves reaching ${ats.map((a) => `${a}: ${share(xs, a)}`).join(', ')}`;
console.log(`${all.length} waves from ${game} games (${n} careers), ${all.reduce((a, w) => a + w.length, 0)} kills`);
console.log(row('kills in 1.6 s (a run)', all.map((w) => maxIn(w, 1.6)), [3, 5, 8, 10, 12, 15, 20, 40]));
console.log(row('kills in 2.5 s', all.map((w) => maxIn(w, 2.5)), [5, 10, 20, 40]));
console.log(row('bound kills in a wave', all.map((w) => w.filter((k) => k.how.bound).length), [1, 3, 5, 10]));
console.log(row('bound kills by another node, 4 s', all.map((w) => maxIn(w, 4, (k) => k.how.bound && k.how.by === 'node' && k.how.node !== 'iga')), [1, 2, 3, 4, 5]));
for (const sh of [1, 0.75, 0.5, 0.34]) console.log(row(`IgG aimed kills taking >= ${sh}, wave`, all.map((w) => w.filter((k) => k.how.aimed && k.how.share >= sh - 1e-6).length), [1, 2, 3, 5]));
for (const sh of [0.5, 0.34]) for (const win of [3, 6]) console.log(row(`  ... >= ${sh} within ${win} s`, all.map((w) => maxIn(w, win, (k) => !!k.how.aimed && k.how.share >= sh - 1e-6)), [1, 2, 3, 4]));
console.log(row('IgG aimed kills in 3 s', all.map((w) => maxIn(w, 3, (k) => !!k.how.aimed)), [1, 2, 3, 4, 5]));
for (const sh of [0.5, 0.75, 1]) console.log(row(`any node's kill taking >= ${sh}, wave`, all.map((w) => w.filter((k) => k.how.by === 'node' && k.how.share >= sh - 1e-6).length), [1, 3, 5, 10]));
console.log(row('IgG aimed kills, wave', all.map((w) => w.filter((k) => k.how.aimed).length), [1, 3, 5, 10]));
console.log(row('kinds of killer in 3 s', all.map((w) => kindsIn(w, 3)), [2, 3, 4, 5]));
console.log(row('kills in the wave\'s last 5 s', all.map((w) => (w.length ? w.filter((k) => w[w.length - 1].t - k.t <= 5).length : 0)), [4, 6, 8, 10, 15]));
console.log(row('kills in a wave', all.map((w) => w.length), [10, 20, 40]));
const kinds = new Map<string, number>(); for (const w of all) for (const k of w) kinds.set(kindOf(k), (kinds.get(kindOf(k)) ?? 0) + 1);
console.log('killers:', [...kinds.entries()].sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', '));
