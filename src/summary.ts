// What an organ came to, for its win and loss screens, and the career's totals, for the Stats page. Plain HTML from the
// state and the career; no DOM here.
import { CONFIG, LEVELS, NODE_TYPES, organWord, organMany, type NodeType, type VesselId } from './config';
import { UNITS, unitName, type State } from './sim';
import { favouriteNode, freshTotals, organStars, type Career } from './career';
import { backRow, esc, plural } from './text';
import { fullNameOf, nodeFullName } from './evolution';
import { COMBOS, COMBO_IDS } from './synergy';


/** The organ just won or lost, in a few lines: kills by node, the best node, leaks by vessel, cells sent. */
export function organSummaryHtml(s: State, vesselName: (v: VesselId) => string): string {
  const st = s.stats, nk = st.nodeKills ?? {}, sent = st.sent ?? {}, leakBy = st.leakBy ?? {};
  const kills = Object.values(st.kills).reduce((a, n) => a + (n ?? 0), 0);
  const byNode = NODE_TYPES.filter((t) => nk[t]).map((t) => `${CONFIG.nodes[t].short} ${nk[t]}`);
  const other = kills - NODE_TYPES.reduce((a, t) => a + (nk[t] ?? 0), 0);
  const best = [...s.nodes].filter((n) => (n.kills ?? 0) > 0).sort((a, b) => (b.kills ?? 0) - (a.kills ?? 0))[0];
  const cells = UNITS.filter((u) => sent[u]).map((u) => `${sent[u]} ${unitName(u).toLowerCase()}${sent[u] === 1 ? '' : 's'}`);
  const leaks = (Object.entries(leakBy) as [VesselId, number][]).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]);
  const rows = [
    `<li><b>${plural(kills, 'pathogen')}</b> destroyed${byNode.length ? `: ${byNode.join(', ')}${other > 0 ? `, ${other} by cells and the rest` : ''}` : ''}.</li>`,
    best ? `<li>Best node: <b>${esc(fullNameOf(best))}</b> on the ${esc(vesselName(best.vessel).toLowerCase())}, ${plural(best.kills ?? 0, 'kill')}.</li>` : '',
    `<li>${st.leaks ? `<b>${plural(st.leaks, 'leak')}</b>${leaks.length ? `: ${leaks.map(([v, n]) => `${esc(vesselName(v).toLowerCase())} −${n}`).join(', ')}` : ''}` : '<b>No leaks</b>'}.</li>`,
    `<li>${cells.length ? `Cells sent: ${cells.join(', ')}` : 'No cells sent'}.</li>`,
    combosLine(s),
  ].join('');
  return `<details class="summary"><summary>How it went</summary><ul>${rows}</ul></details>`;
}

/** The immune combinations set off, the most one caught, the best kill combo, and any health the storm cost. */
function combosLine(s: State): string {
  const st = s.stats, c = st.combos ?? {}, done = COMBO_IDS.filter((k) => c[k]);
  const top = [...done].sort((a, b) => (st.comboBest?.[b] ?? 0) - (st.comboBest?.[a] ?? 0))[0];
  const parts = done.map((k) => `${esc(COMBOS[k].name)} ×${c[k]}`);
  return `<li>${parts.length ? `Combinations: ${parts.join(', ')}${top && (st.comboBest?.[top] ?? 0) > 1 ? `; the biggest, a ${esc(COMBOS[top].name.toLowerCase())} catching ${st.comboBest![top]}` : ''}` : 'No immune combinations'}. Best combo: <b>${st.bestCombo ?? 0}</b>${st.stormLoss ? `; the cytokine storm cost ${st.stormLoss} health` : ''}.</li>${st.bossAttacks || st.interrupts ? `<li>Boss attacks: ${st.bossAttacks ?? 0} landed, <b>${st.interrupts ?? 0} interrupted</b>.</li>` : ''}`;
}

/** Seconds as hours and minutes. */
export function playTime(sec: number): string {
  const m = Math.floor(sec / 60), h = Math.floor(m / 60);
  return h ? `${h} h ${m % 60} min` : m ? `${m} min` : sec > 0 ? 'under a minute' : 'none yet';
}

/** The menu's Stats & Replays page: the way to the `kept` games to watch again, the career's totals and each organ's best. */
export function careerStatsHtml(c: Career, kept = 0): string {
  const T = c.totals ?? freshTotals(), fav = favouriteNode(T) as NodeType | null;
  const cleared = c.cleared.filter(Boolean).length;
  const cell = (label: string, value: string) => `<div><small>${label}</small><b>${value}</b></div>`;
  const organs = LEVELS.map((L, i) => c.cleared[i]
    ? `<tr><td>${esc(L.organ)}</td><td class="stars">${'★'.repeat(organStars(c, i))}${'☆'.repeat(3 - organStars(c, i))}</td><td>${c.best[i]}/${L.hp}</td><td>${(c.fewest?.[i] ?? -1) >= 0 ? c.fewest![i] : '–'}</td></tr>`
    : `<tr class="locked"><td>${esc(L.organ)}</td><td colspan="3">not cleared yet</td></tr>`).join('');
  return `<h2>Stats & Replays</h2>
    <div class="menuButtons"><button data-menu="replays">Watch a replay<small>${kept ? `your last ${kept === 1 ? 'game' : `${kept} games`}, move for move` : 'every organ you play is recorded, to watch again'}</small></button></div>
    <div class="statGrid">
      ${cell('Pathogens destroyed', T.kills.toLocaleString())}
      ${cell('Organs cleared', `${cleared} of ${LEVELS.length}`)}
      ${cell('Wins · losses', `${T.wins} · ${T.losses}`)}
      ${cell('Gold earned', T.gold.toLocaleString())}
      ${cell('Time played', playTime(T.play))}
      ${cell('Favourite node', fav ? `${esc(nodeFullName(fav, 1))} <small>and its later forms · ${T.nodeKills[fav]!.toLocaleString()} kills</small>` : '–')}
      ${cell('Cells sent', T.cells.toLocaleString())}
      ${cell('Leaks', T.leaks.toLocaleString())}
    </div>
    <h3>Your best on each organ</h3>
    <table class="bestTable"><thead><tr><th>Organ</th><th>Stars</th><th>Most health</th><th>Fewest leaks</th></tr></thead><tbody>${organs}</tbody></table>
    <p class="sub">Totals count from when an organ (or an endless stage) ends, won or lost; a restarted organ adds only what was finished.</p>
    ${backRow()}`;
}
/** The end screen's note on infection an organ spread to its neighbours, and on what a flawless clear calmed. */
export function spreadNoteHtml(rows: readonly { organ: string; was: number; now: number }[]): string {
  const at = (o: string) => LEVELS.findIndex((L) => L.id === o), name = (o: string) => esc(organWord(at(o)));
  const up = rows.filter((x) => x.now > x.was), down = rows.filter((x) => x.now < x.was), whose = up.length > 1 || (up[0] && organMany(at(up[0].organ))) ? 'their' : 'its';
  return (up.length ? `<p class="spreadNote"><b>Infection spread</b> to the ${up.map((x) => `${name(x.organ)} (+${Math.round(x.now * 100)}%)`).join(', ')}: ${whose} pathogens are tougher now.</p>` : '')
    + (down.length ? `<p class="spreadNote calm"><b>Calmed:</b> the ${down.map((x) => name(x.organ)).join(', ')}, by a flawless clear.</p>` : '');
}
/** A share of the damage in words. */
export const damageShare = (share: number) => (share >= 0.995 ? 'All the damage' : `${Math.round(share * 100)}% of the damage`);
