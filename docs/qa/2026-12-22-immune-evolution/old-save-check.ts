// A save made by the released build's own code (commit 3c6a726), read by this build's loader; and the same organs
// played by the same simulated player under both builds' rules. Kept here as the record of how the migration was
// checked. It runs beside a copy of the released build's source, from the repository's root:
//   mkdir -p .claude/old-3c6a726
//   git archive 3c6a726 src tests/balance/population.ts tests/players.ts | tar -x -C .claude/old-3c6a726
//   cp docs/qa/2026-12-22-immune-evolution/old-save-check.ts .claude/old-3c6a726/migrate.ts
//   npx vite-node .claude/old-3c6a726/migrate.ts
// (.claude/ is not in the repository; the relative imports below are the released build's files.)
import * as OC from './src/career';
import * as OS from './src/sim';
import * as OP from './tests/balance/population';
import * as NC from '../../src/career';
import * as NS from '../../src/sim';
import * as NP from '../../tests/balance/population';
import { RULES as NEW_RULES } from '../../src/replay';
import { RULES as OLD_RULES } from './src/replay';

const out: string[] = []; let bad = 0;
const ok = (what: string, pass: boolean, more = '') => { out.push(`${pass ? 'ok  ' : 'FAIL'} ${what}${more ? ` (${more})` : ''}`); if (!pass) bad++; };
const kv = () => { const m = new Map<string, string>(); return { m, get: (k: string) => m.get(k) ?? null, set: (k: string, v: string) => { m.set(k, v); } }; };

// ── 1. a rich career made with the old code ──
const c = OC.freshCareer();
c.gold = 300000;
for (let i = 0; i < 7; i++) { c.cleared[i] = true; c.best[i] = 12 + i; }
const oldIds = Object.keys(OC.UPGRADES) as OC.UpgradeId[];
let boughtRanks = 0;
for (let round = 0; round < 9; round++) for (const id of oldIds) if (OC.buy(c, id).ok) boughtRanks++;
const looks = OC.COSMETIC_IDS.filter((id) => !OC.COSMETICS[id].stars).slice(0, 3);
for (const id of looks) if (c.gold >= OC.COSMETICS[id].price) { OC.buyCosmetic(c, id); OC.wearCosmetic(c, OC.COSMETICS[id].slot, id); }
c.difficulty = 'hard'; c.tutorialSeen = true;
OC.recordEndless(c, 3, 4, '2026-12-01T10:00:00.000Z');
// a run in progress: the kidney, two waves in, nodes built by the old simulated player's own first moves
const sOld = OS.newGame(3, OC.perksOf(c), 4242);
OS.startWave(sOld); for (let i = 0; i < 60 * 200 && sOld.phase === 'combat'; i++) OS.advance(sOld, 1 / 60);
c.run = OC.snapshot(sOld);
const store = kv(); OC.saveCareer(store, c);
const raw = store.m.get(OC.SAVE_KEY)!;
out.push(`old save: ${raw.length} characters, gold ${c.gold}, ${boughtRanks} ranks of ${Object.keys(c.bought).length} kinds of research, ${c.cosmetics?.owned.length ?? 0} looks, run at wave ${c.run.wave} of the ${OS.levelDef ? 'kidney' : 'kidney'} (phase ${sOld.phase})`);

// ── 2. read by the new loader ──
const n = NC.loadCareer(store);
ok('the save is read (not set aside as unreadable)', store.m.size === 1 && n.gold === c.gold, `gold ${c.gold} → ${n.gold}`);
ok('every research kept at its rank', oldIds.every((id) => (n.bought[id as NC.UpgradeId] ?? 0) === (c.bought[id] ?? 0)) && Object.keys(n.bought).length === Object.keys(c.bought).length, `${Object.keys(n.bought).length} kinds`);
ok('no new research appears from nowhere', NC.LAB_IDS.every((id) => !(id in n.bought)));
ok('cleared organs and best results kept', JSON.stringify(n.cleared) === JSON.stringify(c.cleared) && JSON.stringify(n.best) === JSON.stringify(c.best));
ok('looks owned and worn kept', JSON.stringify(n.cosmetics) === JSON.stringify(c.cosmetics), JSON.stringify(n.cosmetics));
ok('difficulty, tutorial, endless records, totals kept', n.difficulty === c.difficulty && n.tutorialSeen === c.tutorialSeen && JSON.stringify(n.endless) === JSON.stringify(c.endless) && JSON.stringify(n.totals) === JSON.stringify(c.totals));
ok('the run in progress kept as it was', JSON.stringify(n.run) === JSON.stringify(c.run));
ok('no doctrine is owned or worn', !n.doctrine || (!n.doctrine.worn && !(n.doctrine.owned ?? []).length));
// every field of the old save is still there with the same value
const lost = Object.keys(c).filter((k) => JSON.stringify((n as unknown as Record<string, unknown>)[k]) !== JSON.stringify((c as unknown as Record<string, unknown>)[k]));
ok('every field of the old save reads back unchanged', lost.length === 0, lost.join(', '));
// saved by the new code and read again: stable
const store2 = kv(); NC.saveCareer(store2, n); const n2 = NC.loadCareer(store2); const store3 = kv(); NC.saveCareer(store3, n2);
ok('saved by the new build and read again: the same text', store2.m.get(NC.SAVE_KEY) === store3.m.get(NC.SAVE_KEY));
// and the old build still reads what the new build saved (a player who goes back loses nothing they had)
const back = OC.loadCareer(store2 as never);
ok('the old build reads the new build\'s save', back.gold === c.gold && JSON.stringify(back.bought) === JSON.stringify(c.bought) && JSON.stringify(back.cleared) === JSON.stringify(c.cleared));

// ── 3. the perks are the same as before ──
const pOld = OC.perksOf(c) as unknown as Record<string, unknown>, pNew = NC.perksOf(n, {}, true, { level: 3 }) as unknown as Record<string, unknown>;
const differs = Object.keys(pOld).filter((k) => JSON.stringify(pOld[k]) !== JSON.stringify(pNew[k]));
ok('every perk the old build gave this career is the same in the new', differs.length === 0, differs.map((k) => `${k}: ${JSON.stringify(pOld[k])} → ${JSON.stringify(pNew[k])}`).join('; '));
out.push(`     perks only the new build has: ${Object.keys(pNew).filter((k) => !(k in pOld)).map((k) => `${k}=${JSON.stringify(pNew[k])}`).join(', ') || 'none'}`);

// ── 4. the run in progress resumes to the same game, and plays on the same ──
const rOld = OS.resumeGame(c.run!, OC.perksOf(c)), rNew = NS.resumeGame(n.run!, NC.perksOf(n, {}, true, { level: n.run!.level }));
const view = (s: { heartHp: number; energy: number; wave: number; phase: string; kills: unknown[]; goldEarned: number; nodes: { type: string; level: number; site: string }[]; pathogens: { hp: number; type: string }[] }) => JSON.stringify([s.heartHp, Math.round(s.energy * 1000), s.wave, s.phase, JSON.stringify(s.kills), s.goldEarned, s.nodes.map((x) => [x.type, x.level, x.site]), s.pathogens.map((p) => [p.type, Math.round(p.hp * 1000)])]);
ok('the resumed run is the same game', view(rOld as never) === view(rNew as never));
OS.startWave(rOld); NS.startWave(rNew);
for (let i = 0; i < 60 * 45; i++) { OS.advance(rOld, 1 / 60); NS.advance(rNew, 1 / 60); }
ok('and after 45 seconds of its next wave it is still the same', view(rOld as never) === view(rNew as never), `health ${rOld.heartHp}/${rNew.heartHp}, pathogens ${rOld.pathogens.length}/${rNew.pathogens.length}`);

// ── 5. whole organs, the same simulated player, old rules and new ──
ok('the rules stamp is unchanged', OLD_RULES === NEW_RULES, `${OLD_RULES} / ${NEW_RULES}`);
let same = 0, games = 0; const diffs: string[] = [];
for (const level of [0, 2, 4, 6, 8, 10]) for (const seed of [11, 12, 13]) {
  const a = OP.playOrgan(level, c, OP.makeSkill(seed), seed) as unknown as { phase: string; heartHp: number; kills: unknown; goldEarned: number; wave: number; energy: number };
  // (the new playOrgan counts Memory response on an organ cleared before; this career holds none, so the perks are the same)
  const b = NP.playOrgan(level, n, NP.makeSkill(seed), seed) as unknown as { phase: string; heartHp: number; kills: unknown; goldEarned: number; wave: number; energy: number };
  games++; const eq = a.phase === b.phase && a.heartHp === b.heartHp && JSON.stringify(a.kills) === JSON.stringify(b.kills) && a.goldEarned === b.goldEarned && a.wave === b.wave && a.energy === b.energy;
  if (eq) same++; else diffs.push(`organ ${level} seed ${seed}: ${a.phase} ${a.heartHp} ${a.goldEarned} ${a.wave} / ${b.phase} ${b.heartHp} ${b.goldEarned} ${b.wave}`);
  if (games === 1) out.push(`     (a game's record: ${a.phase}, health ${a.heartHp}, wave ${a.wave}, gold earned ${a.goldEarned}, kills ${JSON.stringify(a.kills).slice(0, 90)}…)`);
}
ok(`${games} whole organs played by the same simulated player end the same under the old rules and the new`, same === games, diffs.slice(0, 4).join(' | '));
console.log(out.join('\n')); console.log(bad ? `${bad} FAILED` : 'all ok');
