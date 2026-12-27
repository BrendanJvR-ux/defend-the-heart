// Eight ways of placing nodes, played by the same hand (the same cells, repairs, pulses and reserve): only where nodes go
// and what is built differs. npx vite-node tests/balance/placeStyles.ts <organ indices, comma separated> [games each]
import { CONFIG, LEVELS, type NodeType, type VesselId } from '../../src/config';
import * as M from '../../src/level';
import * as P from '../../src/placement';
import { NO_PERKS, organBacteria, type Perks } from '../../src/career';
import { newGame, startWave, placeNode, levelUpCheck, levelUpNode, levelUpPrice, nodeCost, waveSpawns, type State } from '../../src/sim';
import { bestPlace, levelUp } from '../../src/defender';
import { ALL_PERKS, bestAim, bossHelp, finishWave, repairWorn, sensibleBuild, sensibleSend } from '../players';

const lean = (s: State) => s.energy * 0.25; // (what every style keeps back for cells)
const load = (s: State): [VesselId, number][] => { const by: Record<string, number> = {}; for (const x of waveSpawns(s.wave, s.level, s.stage, s.perks.mode, s.vary)) by[M.entryOf(x.vessel)] = (by[M.entryOf(x.vessel)] ?? 0) + CONFIG.pathogens[x.type].hp; return Object.entries(by).sort((a, b) => b[1] - a[1]) as [VesselId, number][]; };
const valid = (s: State, e: VesselId) => M.wallsOf(e).filter((w) => w.at % 12 === 0 && !P.tooNear(s, w));
const best = (xs: M.Site[], f: (w: M.Site) => number) => xs.reduce<M.Site | undefined>((a, b) => (!a || f(b) > f(a) ? b : a), undefined);
const mainKind = (s: State, e: VesselId): NodeType => (bestAim(s, s.wave, M.routesOf(e)[0]) && s.nodes.filter((n) => n.type === 'igg').length < 2 * s.perks.targets.length ? 'igg' : 'igm');
const put = (s: State, w: M.Site | undefined, t: NodeType, e: VesselId) => !!w && (placeNode(s, w.id, t, t === 'igg' ? bestAim(s, s.wave, M.routesOf(e)[0]) ?? organBacteria(s.level).slice(0, 1) : undefined) || (t === 'igg' && placeNode(s, w.id, 'igm')));
/** Build with `pick` (a vessel and a kind to put on it, a place for them) until nothing more is to be had. */
const fill = (s: State, pick: () => [VesselId, NodeType, M.Site | undefined] | null, keep = lean(s)) => { for (let k = 0; k < 30; k++) { const q = pick(); if (!q || s.energy - nodeCost(s, q[1]) < keep || !put(s, q[2], q[1], q[0])) break; } };
const fewest = (s: State, cap: number) => load(s).map(([e, hp]) => ({ e, k: P.nodesOn(s, e), hp })).filter((x) => x.k < cap).sort((a, b) => a.k / Math.sqrt(a.hp) - b.k / Math.sqrt(b.hp))[0]?.e;
/** The same mix of kinds for every style that is about where nodes go: a hitter, an IgA, complement to open capsules, then hitters. */
const next = (s: State, e: VesselId): NodeType => { const on = s.nodes.filter((n) => M.entryOf(n.vessel) === e).map((n) => n.type), can = (t: NodeType) => (CONFIG.nodes[t].from ?? 0) <= s.level; return !on.length ? mainKind(s, e) : can('cmp') && !on.includes('cmp') ? 'cmp' : !on.includes('iga') ? 'iga' : on.length === 3 && !on.includes('igm') ? 'igm' : mainKind(s, e); };
const STYLES: Record<string, (s: State) => void> = {
  distributed: (s) => { fill(s, () => { const e = fewest(s, 4); return e ? [e, next(s, e), best(valid(s, e), (w) => -P.crowdAt(s, w) + (P.reached(w, 175)[e] ?? 0) / 400)] : null; }); levelUp(s); },
  concentrated: (s) => { fill(s, () => { const e = load(s).map(([v]) => v).find((v) => P.nodesOn(s, v) < 8); return e ? [e, next(s, e), best(valid(s, e), (w) => P.crowdAt(s, w) * 100 - Math.abs(w.frac - 0.5) * 50)] : null; }); levelUp(s); },
  'organ-centred': (s) => { fill(s, () => { const e = fewest(s, 8); return e ? [e, next(s, e), best(valid(s, e), (w) => -M.organClearance(w))] : null; }); levelUp(s); },
  upstream: (s) => { fill(s, () => { const e = fewest(s, 8); return e ? [e, next(s, e), best(valid(s, e), (w) => -w.at)] : null; }); levelUp(s); },
  'synergy-heavy': (s) => { fill(s, () => { const e = fewest(s, 4); if (!e) return null; const on = s.nodes.filter((n) => M.entryOf(n.vessel) === e).map((n) => n.type), can = (t: NodeType) => (CONFIG.nodes[t].from ?? 0) <= s.level; const t: NodeType = on.length === 0 ? mainKind(s, e) : !on.includes('iga') ? 'iga' : can('cmp') && !on.includes('cmp') ? 'cmp' : can('igd') && s.nodes.filter((n) => n.type === 'igd').length < 2 ? 'igd' : 'igm'; return [e, t, bestPlace(s, M.routesOf(e)[0], t, true)]; }); levelUp(s); },
  'low-cost spam': (s) => fill(s, () => { const e = fewest(s, 99)!; const t: NodeType = s.nodes.filter((n) => n.type === 'iga' && M.entryOf(n.vessel) === e).length * 2 < P.nodesOn(s, e) ? 'iga' : mainKind(s, e) === 'igg' ? 'igg' : 'igm'; return [e, t, best(valid(s, e), (w) => -Math.abs(w.frac - 0.45))]; }),
  'few, evolved': (s) => { fill(s, () => { const e = fewest(s, 3); return e ? [e, next(s, e), bestPlace(s, M.routesOf(e)[0], next(s, e), true)] : null; }); for (let k = 0; k < 12; k++) { const n = s.nodes.filter((x) => levelUpCheck(s, x.site).ok).sort((a, b) => levelUpPrice(a, s) - levelUpPrice(b, s))[0]; if (!n || s.energy - levelUpPrice(n, s) < lean(s) * 0.6 || !levelUpNode(s, n.site)) break; } },
  mixed: (s) => { sensibleBuild(s); },
};
const organs = (process.argv[2] ?? '0').split(',').map(Number), N = Number(process.argv[3] ?? 4);
for (const i of organs) for (const [name, build] of Object.entries(STYLES)) {
  let wins = 0, waves = 0, hp = 0, over = 0, preps = 0, extra = 0, eff = 0, nodes = 0;
  for (let g = 0; g < N; g++) {
    const perks: Perks = i < 2 ? NO_PERKS : { ...ALL_PERKS, targets: organBacteria(i) }, s = newGame(i, perks, 50 + g * 17), pulse = bossHelp(3); let k = 0;
    while (s.phase === 'prep') {
      repairWorn(s); build(s); const q = Object.values(P.projected(s)); if (q.some((x) => x.pct)) over++; extra += q.reduce((a, x) => a + x.more, 0); preps++;
      eff += s.nodes.reduce((a, n) => a + P.crowdShare(P.crowdOf(s, n)), 0) / Math.max(1, s.nodes.length); nodes += s.nodes.length;
      startWave(s); finishWave(s, (st) => { sensibleSend(st); pulse(st); }); if ((s.phase as string) !== 'defeat') k++;
    }
    if (s.phase === 'victory') wins++; waves += k / LEVELS[i].waves.length; hp += Math.max(0, s.heartHp) / LEVELS[i].hp;
  }
  console.log([LEVELS[i].id, name, `${Math.round((100 * wins) / N)}`, `${Math.round((100 * waves) / N)}`, `${Math.round((100 * hp) / N)}`, `${Math.round((100 * over) / preps)}`, (extra / N).toFixed(1), Math.round((100 * eff) / preps), (nodes / preps).toFixed(1)].join('\t'));
}
