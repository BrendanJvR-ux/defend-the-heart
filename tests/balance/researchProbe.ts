// The research probe (npx vite-node tests/balance/researchProbe.ts <what> [seeds]): how strong the laboratory makes a
// defence. Simulated players of every skill (tests/balance/population.ts) play each organ once on Normal with a fixed
// amount of research and no buying; the same players and the same games for every row, so rows compare.
//   levels     no research; each research at about a quarter, about half and all of its ranks; the standard kit
//   doctrines  half the research (or, with DOCTRINE_BASE=kit, the standard kit's research, where the simulated
//              players still lose some organs and a doctrine's effect can show), under no doctrine and each of the ten
//   daily      the daily challenge on every organ under every twist, with the standard kit (as the game plays it);
//              DAILY_BASE=none|half|all plays it with that share of every research instead, to judge the kit against
// A table per row: games won of games played and the mean share of health left in the games won, per organ. The
// records go to $RESEARCH_OUT as JSON when it is set. About 2 s a game.
import { writeFileSync } from 'node:fs';
import { LEVELS } from '../../src/config';
import { newGame } from '../../src/sim';
import { freshCareer, perksOf, standardPerks, UPGRADES, STANDARD_KIT, type Career, type UpgradeId } from '../../src/career';
import { DOCTRINE_IDS, DOCTRINES, DOCTRINE_NUMBERS, type DoctrineId } from '../../src/doctrine';
import { DAILY_MODS, dailyPerks, applyDaily, type Daily, type DailyMod } from '../../src/daily';
import { makeSkill, playGame } from './population';

const what = process.argv[2] ?? 'levels', n = Number(process.argv[3] ?? 12);
const IDS = Object.keys(UPGRADES) as UpgradeId[];
/** A career holding each research at a share of its ranks (rounded), on Normal, no organ cleared. */
function withShare(k: number, doctrine: DoctrineId | null = null): Career {
  const c = freshCareer();
  for (const id of IDS) { const r = Math.round(UPGRADES[id].prices.length * k); if (r) c.bought[id] = r; }
  if (doctrine) c.doctrine = { owned: [doctrine], worn: doctrine };
  return c;
}
/** KIT_EXTRA='{"affinity":5}' tries the standard kit with those ranks laid over it (to judge a change to the kit before making it). */
const KIT_EXTRA = (process.env.KIT_EXTRA ? JSON.parse(process.env.KIT_EXTRA) : {}) as Partial<Record<UpgradeId, number>>;
const kitCareer = (doctrine: DoctrineId | null = null): Career => { const c = freshCareer(); c.bought = { ...STANDARD_KIT, ...KIT_EXTRA }; if (doctrine) c.doctrine = { owned: [doctrine], worn: doctrine }; return c; };
const kitPerks = () => (process.env.KIT_EXTRA ? perksOf(kitCareer(), {}, false, { doctrine: null }) : standardPerks());
/** What a career's research cost at today's prices. */
const costOf = (c: Career) => IDS.reduce((g, id) => g + UPGRADES[id].prices.slice(0, c.bought[id] ?? 0).reduce((a, b) => a + b, 0), 0);
const ranksOf = (c: Career) => IDS.reduce((g, id) => g + (c.bought[id] ?? 0), 0);

interface Game { level: number; seed: number; u: number; won: boolean; hp: number; of: number; wave: number }
interface Row { name: string; note: string; games: Game[] }
const seedFor = (seed: number, level: number) => seed * 1009 + level * 97;
function playRow(name: string, note: string, perks: (level: number) => ReturnType<typeof perksOf>, setUp?: (s: ReturnType<typeof newGame>, level: number, seed: number) => void, levels = LEVELS.map((_, i) => i)): Row {
  const games: Game[] = [];
  for (const level of levels) for (let seed = 1; seed <= n; seed++) {
    const k = makeSkill(seed), s = newGame(level, perks(level), seedFor(seed, level));
    setUp?.(s, level, seed);
    const start = s.heartHp;
    playGame(s, k, seedFor(seed, level));
    games.push({ level, seed, u: k.u, won: s.phase === 'victory', hp: s.heartHp, of: start, wave: s.wave });
  }
  return { name, note, games };
}
const pct = (x: number) => (Number.isNaN(x) ? '  -' : `${Math.round(x * 100)}%`.padStart(4));
const mean = (a: number[]) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : NaN);
function table(rows: Row[], title: string): string {
  const out = [`── ${title} (${n} players an organ) ──`, `${'row'.padEnd(26)} ${LEVELS.map((L) => L.id.slice(0, 6).padStart(7)).join('')}     all  weak  mid strong  health left`];
  for (const r of rows) {
    const per = LEVELS.map((_, i) => { const g = r.games.filter((x) => x.level === i); return g.length ? `${g.filter((x) => x.won).length}/${g.length}`.padStart(7) : '      -'; });
    const band = (lo: number, hi: number) => { const g = r.games.filter((x) => x.u >= lo && x.u < hi); return pct(g.filter((x) => x.won).length / g.length); };
    const won = r.games.filter((x) => x.won);
    out.push(`${r.name.padEnd(26)} ${per.join('')}    ${pct(won.length / r.games.length)}  ${band(0, 1 / 3)} ${band(1 / 3, 2 / 3)}   ${band(2 / 3, 1.01)}   ${pct(mean(won.map((x) => x.hp / x.of)))}   ${r.note}`);
  }
  return out.join('\n');
}

const t0 = Date.now(), rows: Row[] = [];
if (what === 'levels') {
  const only = process.env.LEVEL_ROWS?.split(','); // (LEVEL_ROWS=kit plays only the rows named: none, quarter, half, all, kit)
  for (const [key, name, c] of [['none', 'no research', withShare(0)], ['quarter', 'a quarter of every rank', withShare(0.25)], ['half', 'half of every rank', withShare(0.5)], ['all', 'all research', withShare(1)], ['kit', 'the standard kit', kitCareer()]] as [string, string, Career][])
    if (!only || only.includes(key)) rows.push(playRow(name, `${ranksOf(c)} ranks, ${costOf(c)} gold`, (level) => perksOf(c, {}, true, { level })));
  console.log(table(rows, 'Research held, every organ once, Normal'));
} else if (what === 'doctrines') {
  const part = process.argv[4]; // "a" or "b": half the doctrines each, to run two at once
  const only = process.env.DOCTRINE_ONLY?.split(','); // (DOCTRINE_ONLY=none,rapid,citadel plays only those rows)
  // DOCTRINE_TRY='{"web":{"reach":0}}' plays with other numbers for a doctrine, in this process only (the row's words
  // are the game's own and do not follow): for telling a doctrine's gain from its price before a number is set.
  if (process.env.DOCTRINE_TRY) {
    const t = JSON.parse(process.env.DOCTRINE_TRY) as Record<string, Record<string, number>>;
    for (const [d, o] of Object.entries(t)) Object.assign((DOCTRINE_NUMBERS as unknown as Record<string, Record<string, number>>)[d], o);
    console.log(`(trial numbers: ${JSON.stringify(t)})`);
  }
  const ids = [null, ...DOCTRINE_IDS].filter((d, i) => (only ? only.includes(d ?? 'none') : !part || part === 'all' || (part === 'a' ? i % 2 === 0 : i % 2 === 1)));
  const kit = process.env.DOCTRINE_BASE === 'kit';
  for (const d of ids) { const c = kit ? kitCareer(d) : withShare(0.5, d); rows.push(playRow(d ? DOCTRINES[d].name : 'no doctrine', d ? `${DOCTRINES[d].gain} / ${DOCTRINES[d].cost}` : '', (level) => perksOf(c, {}, true, { level }))); }
  console.log(table(rows, `Doctrines, with ${kit ? "the standard kit's research" : 'half of every research rank'}, every organ once, Normal`));
} else if (what === 'daily') {
  const mods = (process.argv[4] ? process.argv[4].split(',') : Object.keys(DAILY_MODS)) as DailyMod[];
  for (const mod of mods) {
    const day = (level: number, seed: number): Daily => ({ date: `probe-${seed}`, level, vary: 1 + seed * 7919, mod });
    const base = process.env.DAILY_BASE, share = base === 'none' ? 0 : base === 'half' ? 0.5 : base === 'all' ? 1 : -1, own = share >= 0 ? withShare(share) : null;
    rows.push(playRow(DAILY_MODS[mod].name, DAILY_MODS[mod].text, (level) => dailyPerks(own ? perksOf(own, {}, false) : kitPerks(), day(level, 0)), (s, level, seed) => applyDaily(s, day(level, seed))));
  }
  console.log(table(rows, `The daily challenge with ${process.env.DAILY_BASE && process.env.DAILY_BASE !== 'kit' ? `${process.env.DAILY_BASE} of every research rank` : 'the standard kit'}`));
} else console.log('what: levels | doctrines [seeds] [a|b] | daily [seeds] [mods]');
console.log(`(${((Date.now() - t0) / 1000).toFixed(0)} s)`);
if (process.env.RESEARCH_OUT) writeFileSync(process.env.RESEARCH_OUT, JSON.stringify(rows));
