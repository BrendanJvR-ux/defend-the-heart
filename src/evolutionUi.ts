// The lymph nodes' evolution on the page: the strip of a kind's three forms in a node's own panel, the marks it has
// earned, and the Field Guide's section of every form found. HTML only; what the words are is in src/evolution.ts.
import { NODE_TYPES, CONFIG, type NodeType } from './config';
import { EVOLUTION, MARKINGS, MAX_LEVEL, ALL_FORMS, formKnown, markingsOf, nodeClass, nodeTitle, nodeFullName, levelGain, type Marking } from './evolution';
import { formIcon } from './icons';
import type { IggSkin } from './nodeArt';
import { esc } from './text';
import { SIGNATURE } from './combatFeel';

/** What draws a form's picture (the page's own, unless a test passes another). */
type Pic = (t: NodeType, level: 1 | 2 | 3, skin: IggSkin, silhouette: boolean) => string;

/** The role beside a title, where it says something the title does not ("Hunter · sniper", but plain "Guardian"). */
export const roleBeside = (t: NodeType, level = 1) => (CONFIG.nodes[t].role.toLowerCase() === nodeTitle(t, level).toLowerCase() ? '' : CONFIG.nodes[t].role);

/** A kind's three forms in a row, the one it has now marked: each with its picture and title. The top form is a
 *  silhouette with no name until one of the player's nodes has reached it (`found`: the forms found so far). */
export function evolutionStrip(t: NodeType, level: number, found: readonly string[] | undefined, skin: IggSkin = 'classic', pic: Pic = formIcon): string {
  const cell = (l: 1 | 2 | 3) => {
    const known = l <= level || l < MAX_LEVEL || formKnown(found, t, l), now = l === level;
    const name = known ? nodeTitle(t, l) : 'Final form';
    return `<li class="${now ? 'now' : l < level ? 'past' : 'next'}${known ? '' : ' hidden'}" title="${esc(known ? EVOLUTION[t].forms[l - 1] : 'Its last form: not yet seen. Evolve one to find out.')}"><img alt="" src="${pic(t, l, skin, !known)}" width="74" height="58"><b>${esc(name)}</b></li>`;
  };
  return `<ol class="evoStrip" aria-label="${esc(`Evolution: form ${level} of ${MAX_LEVEL}, ${nodeTitle(t, level)}`)}">${cell(1)}<li class="evoArrow" aria-hidden="true">›</li>${cell(2)}<li class="evoArrow" aria-hidden="true">›</li>${cell(3)}</ol>`;
}

/** The marks a node wears, named (nothing when it has none). */
export function markingsHtml(n: { kills?: number; bossKills?: number; lastStand?: number; mvp?: number }): string {
  const ms = markingsOf(n);
  if (!ms.length) return '';
  return `<p class="evoMarks"><span class="sub">Marks earned here:</span> ${ms.map((m: Marking) => `<span class="evoMark ${m}" title="${esc(MARKINGS[m].text)}">${esc(MARKINGS[m].name)}</span>`).join(' ')}</p>`;
}

/** The Field Guide's defenders: every kind of lymph node (those the player has been shown: `kinds`), its three forms,
 *  and the top form's line once it is found. */
export function defendersHtml(found: readonly string[] | undefined, kinds: readonly NodeType[] = NODE_TYPES, pic: Pic = formIcon): string {
  const have = ALL_FORMS.filter((k) => { const [t, l] = k.split(':'); return kinds.includes(t as NodeType) && formKnown(found, t as NodeType, Number(l)); }).length;
  const rows = kinds.map((t) => {
    const top = formKnown(found, t, MAX_LEVEL);
    const forms = ([1, 2, 3] as const).map((l) => {
      const known = formKnown(found, t, l);
      return `<li class="${known ? '' : 'hidden'}"><img alt="" src="${pic(t, l, 'classic', !known)}" width="96" height="75"><b>${esc(known ? nodeTitle(t, l) : l === MAX_LEVEL ? 'Final form' : 'Not yet evolved')}</b><small>${esc(known ? EVOLUTION[t].forms[l - 1] : l === MAX_LEVEL ? 'A silhouette until one of your nodes reaches it.' : `Evolve ${l === 2 ? 'one' : 'one again'} between waves to see it.`)}</small>${known && l > 1 ? `<small class="gain">${esc(levelGain(t, l as 2 | 3))}</small>` : ''}</li>`;
    }).join('');
    return `<section class="defender"><h4>${esc(nodeClass(t))} <i class="role">${esc(CONFIG.nodes[t].role)}</i></h4><ol class="evoForms">${forms}</ol>${top ? `<p class="motto">“${esc(EVOLUTION[t].motto)}” <small>${esc(nodeFullName(t, MAX_LEVEL))}</small></p>${SIGNATURE[t] ? `<p class="sign"><span class="sub">Its mark:</span> ${esc(SIGNATURE[t]!)}</p>` : ''}` : ''}</section>`;
  }).join('');
  return `<h3 class="defHead">The defenders <small>${have} of ${kinds.length * MAX_LEVEL} forms found · a lymph node evolves twice on an organ, with energy, between waves</small></h3><div class="defenders">${rows}</div>`;
}
