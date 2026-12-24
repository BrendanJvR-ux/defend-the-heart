// The lymph nodes' evolution on the page: the marks a node has earned, and the Field Guide's section of every form
// found. HTML only; what the words are is in src/evolution.ts, a placed node's own card in src/nodeCard.ts.
import { NODE_TYPES, CONFIG, type NodeType } from './config';
import { EVOLUTION, MARKINGS, MAX_LEVEL, ALL_FORMS, formKnown, markingsOf, nodeClass, nodeTitle, nodeFullName, levelGain, type Marking } from './evolution';
import { formIcon } from './icons';
import type { IggSkin } from './nodeArt';
import { esc } from './text';

/** What draws a form's picture (the page's own, unless a test passes another). */
type Pic = (t: NodeType, level: 1 | 2 | 3, skin: IggSkin, silhouette: boolean) => string;

/** The role beside a title, where it says something the title does not ("Hunter · sniper", but plain "Guardian"). */
export const roleBeside = (t: NodeType, level = 1) => (CONFIG.nodes[t].role.toLowerCase() === nodeTitle(t, level).toLowerCase() ? '' : CONFIG.nodes[t].role);

/** The marks a node wears, named (nothing when it has none). */
export function markingsHtml(n: { kills?: number; bossKills?: number; lastStand?: number; mvp?: number }): string {
  const ms = markingsOf(n);
  if (!ms.length) return '';
  return ms.map((m: Marking) => `<span class="evoMark ${m}" title="${esc(MARKINGS[m].text)}">${esc(MARKINGS[m].name)}</span>`).join(' ');
}

/** The Field Guide's defenders: every kind of lymph node (those the player has been shown: `kinds`), its three forms,
 *  and the top form's line once it is found. */
export function defendersHtml(found: readonly string[] | undefined, kinds: readonly NodeType[] = NODE_TYPES, pic: Pic = formIcon): string {
  const have = ALL_FORMS.filter((k) => { const [t, l] = k.split(':'); return kinds.includes(t as NodeType) && formKnown(found, t as NodeType, Number(l)); }).length;
  const rows = kinds.map((t) => {
    const top = formKnown(found, t, MAX_LEVEL);
    const forms = ([1, 2, 3] as const).map((l) => {
      const known = formKnown(found, t, l), img = `<img alt="" src="${pic(t, l, 'classic', !known)}" width="96" height="75">`;
      if (!known) return `<li class="hidden">${img}<b aria-hidden="true">?</b><span class="vh">Not yet found</span></li>`;
      return `<li>${img}<b>${esc(nodeTitle(t, l))}</b><small>${esc(EVOLUTION[t].forms[l - 1])}</small>${l > 1 ? `<small class="gain">${esc(levelGain(t, l as 2 | 3))}</small>` : ''}</li>`;
    }).join('');
    return `<section class="defender"><h4>${esc(nodeClass(t))} <i class="role">${esc(CONFIG.nodes[t].role)}</i></h4><ol class="evoForms">${forms}</ol>${top ? `<p class="motto">“${esc(EVOLUTION[t].motto)}” <small>${esc(nodeFullName(t, MAX_LEVEL))}</small></p>` : ''}</section>`;
  }).join('');
  const all = kinds.length * MAX_LEVEL;
  return `<h3 class="defHead">The defenders <small>${have} of ${all} forms found</small></h3>${have < all ? '<p class="sub">A silhouette is a form none of your nodes has reached yet: a node evolves twice on an organ, between waves.</p>' : ''}<div class="defenders">${rows}</div>`;
}
