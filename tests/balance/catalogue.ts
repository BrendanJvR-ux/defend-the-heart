// The laboratory's catalogue as the game holds it (npx vite-node tests/balance/catalogue.ts): every research with its
// ranks, prices and effects, the doctrines, the looks, what opens each department and the standard kit, in Markdown.
// Printed from the game's own tables, so a document made from it cannot drift from the rules.
import { UPGRADES, AFTER, NEEDS, DEPT_OPENS, COSMETICS, COSMETIC_IDS, RESET_REFUND, STANDARD_KIT, LAB_IDS, type UpgradeId } from '../../src/career';
import { RESEARCH_DEPTS, DEPT_INFO, deptIds, effectAt, effectMax, whenLine, TITLES, CONFIRM_FROM } from '../../src/lab';
import { DOCTRINES, DOCTRINE_IDS } from '../../src/doctrine';

const sum = (a: number[]) => a.reduce((x, y) => x + y, 0), num = (n: number) => n.toLocaleString('en-GB');
const out: string[] = [];
const ids = Object.keys(UPGRADES) as UpgradeId[];
out.push(`Research: ${ids.length} kinds, ${sum(ids.map((id) => UPGRADES[id].prices.length))} ranks, ${num(sum(ids.map((id) => sum(UPGRADES[id].prices))))} gold in all `
  + `(${LAB_IDS.length} kinds added by this update: ${sum(LAB_IDS.map((id) => UPGRADES[id].prices.length))} ranks, ${num(sum(LAB_IDS.map((id) => sum(UPGRADES[id].prices))))} gold; `
  + `the ${ids.length - LAB_IDS.length} from the old shop keep their names and prices: ${num(sum(ids.filter((id) => !LAB_IDS.includes(id)).map((id) => sum(UPGRADES[id].prices))))} gold).`, '');
for (const d of RESEARCH_DEPTS) {
  const list = deptIds(d);
  out.push(`### ${DEPT_INFO[d].name}`, '', `${DEPT_INFO[d].line} Opens ${DEPT_OPENS[d] ? `after ${DEPT_OPENS[d]} organ${DEPT_OPENS[d] === 1 ? '' : 's'} cleared` : 'from the start'}. `
    + `${sum(list.map((id) => UPGRADES[id].prices.length))} ranks, ${num(sum(list.map((id) => sum(UPGRADES[id].prices))))} gold.`, '',
    '| Research | New | Ranks | Prices (gold) | One rank | At its maximum | Needs | Begins |', '|---|---|---|---|---|---|---|---|');
  for (const id of list) {
    const U = UPGRADES[id], p = U.prices, a = AFTER[id], n = NEEDS[id];
    const prices = p.length > 6 ? `${p.slice(0, 3).join(', ')} … ${p.slice(-2).map(num).join(', ')} (${num(sum(p))} in all)` : `${p.map(num).join(', ')}${p.length > 1 ? ` (${num(sum(p))} in all)` : ''}`;
    const needs = a ? `${UPGRADES[a.id].name} ${a.rank}` : n ? UPGRADES[n].name : '';
    const when = whenLine(id).startsWith('Works at once') ? 'at once' : whenLine(id).startsWith('Takes effect') ? 'next organ started' : 'next organ ended';
    out.push(`| ${U.name} | ${LAB_IDS.includes(id) ? 'new' : ''} | ${p.length} | ${prices} | ${effectAt(id, 1)} | ${p.length > 1 ? effectMax(id) : ''} | ${needs} | ${when} |`);
  }
  out.push('');
}
out.push('### Doctrines', '', `${DEPT_INFO.doctrine.line} Opens after ${DEPT_OPENS.doctrine} organs cleared. ${num(sum(DOCTRINE_IDS.map((d) => DOCTRINES[d].price)))} gold for all ten.`, '',
  '| Doctrine | Gold | Gains | Gives up |', '|---|---|---|---|');
for (const d of DOCTRINE_IDS) out.push(`| ${DOCTRINES[d].name} | ${num(DOCTRINES[d].price)} | ${DOCTRINES[d].gain} | ${DOCTRINES[d].cost} |`);
out.push('', '### Specimen Collection (looks only)', '', '| Look | Kind | Gold |', '|---|---|---|');
for (const id of COSMETIC_IDS) out.push(`| ${COSMETICS[id].name} | ${COSMETICS[id].slot} | ${COSMETICS[id].stars ? `earned at ${COSMETICS[id].stars} stars` : num(COSMETICS[id].price)} |`);
out.push('', '### Other numbers', '',
  `- Titles by share of all ranks researched: ${TITLES.map((t) => `${t.title} (${Math.round(t.at * 100)}%)`).join(', ')}.`,
  `- A purchase of ${CONFIRM_FROM} gold or more asks to be confirmed.`,
  `- Handing a department back returns ${Math.round(RESET_REFUND * 100)}% of today's prices for the ranks held.`,
  `- The standard kit (shared challenges): ${(Object.entries(STANDARD_KIT) as [UpgradeId, number][]).map(([id, r]) => `${UPGRADES[id].name} ${r}`).join(', ')}; `
  + `${num(sum((Object.entries(STANDARD_KIT) as [UpgradeId, number][]).map(([id, r]) => sum(UPGRADES[id].prices.slice(0, r)))))} gold of research, no doctrine.`);
console.log(out.join('\n'));
