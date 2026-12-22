// The economy as simulated players meet it: what each organ pays on a first clear and on a failed try, what a
// campaign earns in all, and how far a career gets when it buys nothing, or buys by a policy. Run by
// tests/balance/economyProbe.ts.
import { LEVELS } from '../../src/config';
import { freshCareer, onOrganEnd, lastGoldLost, buy, buyCheck, UPGRADES, LAB_IDS, LAB_PRICES, type Career, type UpgradeId } from '../../src/career';

// LAB_PRICES_TRY='{"common":[15,35,150,500,1200]}' plays the careers under other price ladders for the laboratory's
// research, without touching the game's files (every research priced on that ladder gets the trial one, in this
// process only): for judging a price before it is set.
if (process.env.LAB_PRICES_TRY) {
  const t = JSON.parse(process.env.LAB_PRICES_TRY) as Partial<typeof LAB_PRICES>;
  for (const k of Object.keys(t) as (keyof typeof LAB_PRICES)[]) {
    const was = JSON.stringify(LAB_PRICES[k]);
    for (const id of LAB_IDS) if (JSON.stringify(UPGRADES[id].prices) === was) UPGRADES[id].prices = [...t[k]!];
  }
  console.log(`(trial prices: ${LAB_IDS.map((id) => `${id} ${UPGRADES[id].prices.join('/')}`).join(', ')})`);
}
import { makeSkill, playOrgan } from './population';

export type Policy = (c: Career, level: number) => void;
const d = (t: string, n: number) => Array<UpgradeId>(n).fill(`dmg-${t}` as UpgradeId);
/** The lab's own wish-list (as tests/balance/population.ts buys). */
const LAB: UpgradeId[] = [...d('igm', 3), 'igeLong', ...d('igg', 3), ...d('iga', 3), ...d('igm', 3), ...d('igg', 3), 'cells', ...d('ige', 3), ...d('iga', 3), 'extraNode', 'cheapFirst', 'cells', ...d('cmp', 3), ...d('ifn', 3), ...d('igm', 4), ...d('igg', 4), ...d('ige', 4), ...d('iga', 4), ...d('ige', 3)];
/** The laboratory's newer research, in the order a player who reads its pages might want it (the cheap and general
 *  first; each entry is one more rank, skipped while it is locked or too dear). */
const NEWER: UpgradeId[] = ['affinity', 'affinity', 'metabolism', 'metabolism', 'germinal', 'synthesis', 'chemotaxis', 'funding', 'reserve', 'affinity', 'germinal', 'synthesis',
  'recognition', 'repair', 'homeostasis', 'funding', 'metabolism', 'affinity', 'chemotaxis', 'cytokines', 'maturation', 'perfect', 'reserve', 'memory', 'rally', 'marrow', 'synthesis', 'recognition', 'germinal', 'second'];
const IDS = Object.keys(UPGRADES) as UpgradeId[];
export const POLICIES: Record<string, Policy> = {
  none: () => {},
  // the wish-list from before the laboratory (its entries now wait for their departments to open)
  lab: (c) => { for (const id of LAB) buy(c, id); },
  // the old list and the newer research, turn about
  mixed: (c) => { for (let i = 0; i < Math.max(LAB.length, NEWER.length); i++) { if (LAB[i]) buy(c, LAB[i]); if (NEWER[i]) buy(c, NEWER[i]); } },
  // whatever is cheapest, again and again, until nothing is within its gold
  cheapest: (c) => cheapestOf(c, IDS),
  // the same, from the research the shop sold before the laboratory only (a control: what the newer research adds)
  cheapestOld: (c) => cheapestOf(c, IDS.filter((id) => !LAB_IDS.includes(id))),
  // the same, from the newer research only
  cheapestNew: (c) => cheapestOf(c, LAB_IDS),
};
function cheapestOf(c: Career, ids: readonly UpgradeId[]) {
  for (let guard = 0; guard < 400; guard++) {
    let best: UpgradeId | null = null, price = Infinity;
    for (const id of ids) { const k = buyCheck(c, id); if (k.ok && k.price < price) { best = id; price = k.price; } }
    if (!best || !buy(c, best).ok) break;
  }
}

export interface EconOrgan { level: number; tries: number; won: boolean; firstGold: number; failGold: number[]; lost: number[]; hp: number; grinds: number; grindGold: number }
export interface EconCareer { seed: number; u: number; finished: boolean; organs: EconOrgan[]; earned: number; spent: number; left: number; plays: number; /** The research held at the end. */ bought: Partial<Record<UpgradeId, number>> }

/** A career in the lab's way (retry after a loss; from the second loss, replay the organ before for gold), keeping
 *  what every game paid. */
export function econCareer(seed: number, policy: Policy, maxTries = 8): EconCareer {
  const k = makeSkill(seed), c = freshCareer(), organs: EconOrgan[] = [];
  let earned = 0, plays = 0, lostAll = 0;
  for (let i = 0; i < LEVELS.length; i++) {
    const rec: EconOrgan = { level: i, tries: 0, won: false, firstGold: 0, failGold: [], lost: [], hp: 0, grinds: 0, grindGold: 0 };
    while (rec.tries < maxTries) {
      policy(c, i);
      const s = playOrgan(i, c, k, seed * 1009 + i * 97 + rec.tries * 13);
      rec.tries++; plays++;
      const paid = onOrganEnd(c, s); earned += paid;
      if (s.phase === 'victory') { rec.won = true; rec.firstGold = paid; rec.hp = s.heartHp; break; }
      rec.failGold.push(paid); rec.lost.push(lastGoldLost); lostAll += lastGoldLost;
      if (rec.tries >= 2 && i > 0) {
        policy(c, i - 1);
        const g = playOrgan(i - 1, c, k, seed * 7919 + i * 31 + rec.tries);
        plays++; rec.grinds++;
        const p = onOrganEnd(c, g); earned += p; rec.grindGold += p;
      }
    }
    organs.push(rec);
    if (!rec.won) break;
  }
  const finished = organs.length === LEVELS.length && organs[organs.length - 1].won;
  return { seed, u: k.u, finished, organs, earned, spent: earned - lostAll - c.gold, left: c.gold, plays, bought: { ...c.bought } };
}

const mean = (a: number[]) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : NaN);
const f0 = (x: number) => (Number.isNaN(x) ? '   -' : String(Math.round(x)).padStart(5));
export function econTable(rs: EconCareer[], title: string): string {
  const out: string[] = [`── ${title}: ${rs.length} careers, finished ${rs.filter((r) => r.finished).length} ──`];
  out.push('organ       reached  won  tries  first-clear gold  failed-try gold  gold lost/defeat  replays  cumulative earned');
  let cum = 0;
  LEVELS.forEach((L, i) => {
    const at = rs.map((r) => r.organs[i]).filter(Boolean); if (!at.length) return;
    const won = at.filter((o) => o.won), first = mean(won.map((o) => o.firstGold)), fails = at.flatMap((o) => o.failGold), lost = at.flatMap((o) => o.lost);
    cum += (Number.isNaN(first) ? 0 : first) + mean(at.map((o) => o.failGold.reduce((a, b) => a + b, 0) + o.grindGold));
    out.push(`${L.id.padEnd(11)} ${String(at.length).padStart(5)} ${String(won.length).padStart(5)}  ${mean(at.map((o) => o.tries)).toFixed(2)}  ${f0(first).padStart(12)}  ${f0(mean(fails)).padStart(12)}  ${f0(mean(lost)).padStart(12)}  ${mean(at.map((o) => o.grinds)).toFixed(2).padStart(7)}  ${f0(cum).padStart(10)}`);
  });
  const fin = rs.filter((r) => r.finished);
  out.push(`finished careers: earned ${f0(mean(fin.map((r) => r.earned)))} gold (min ${f0(Math.min(...fin.map((r) => r.earned)))}, max ${f0(Math.max(...fin.map((r) => r.earned)))}), spent ${f0(mean(fin.map((r) => r.spent)))}, left ${f0(mean(fin.map((r) => r.left)))}, games played ${mean(fin.map((r) => r.plays)).toFixed(1)}`);
  const band = (lo: number, hi: number) => { const g = rs.filter((r) => r.u >= lo && r.u < hi); return `${g.filter((r) => r.finished).length}/${g.length}`; };
  out.push(`finished by skill: weak ${band(0, 1 / 3)}, middling ${band(1 / 3, 2 / 3)}, strong ${band(2 / 3, 1.01)}`);
  return out.join('\n');
}
