// Aiming an IgG: which bacteria are worth it on this organ, and the list they are chosen from. A target that is not yet
// known here is borrowed and aimed at in one press, its price in sight. Markup and choices only: main.ts shows the list
// and acts on its buttons.
import { BACTERIA, CONFIG, wallName, shapeName, type BacteriumType, type PathogenType } from './config';
import { attackTypesFor } from './attack';
import { organBacteria } from './career';
import { aimedAt, borrowCheck, buildCheck, hasTarget, iggLimit, nodeAt, nodeCost, retargetCheck, type State } from './sim';
import { esc } from './text';

/** The bacteria that come to this organ (its waves', the next wave's, whatever an IgG here is aimed at already and, in a
 *  duel against the AI, all it could send), and the others, on which an IgG would be wasted. */
export function aimChoices(s: State, coming: readonly { type: PathogenType }[]): { here: BacteriumType[]; rest: BacteriumType[] } {
  const sent: PathogenType[] = [...coming.map((x) => x.type), ...(s.duel && !s.plan ? attackTypesFor(s.level) : [])];
  const here = new Set([...organBacteria(s.level), ...s.nodes.flatMap((n) => n.targets), ...sent.flatMap((t) => CONFIG.pathogens[t].taxon?.species ?? [])]);
  return { here: BACTERIA.filter((b) => here.has(b)), rest: BACTERIA.filter((b) => !here.has(b)) };
}

/** One bacterium to aim at: what it is, how it stands, and `why` it cannot be chosen now. */
export interface AimRow { type: BacteriumType; note: string; why: string; now: boolean }
/** `site`: where the IgG is to stand ('aim'), or stands already ('reaim'). */
export function aimRow(s: State, b: BacteriumType, mode: 'aim' | 'reaim', site: string): AimRow {
  const now = mode === 'reaim' && !!nodeAt(s, site)?.targets.includes(b), price = mode === 'aim' ? nodeCost(s, 'igg') : CONFIG.iggRetarget;
  if (now) return { type: b, now, note: 'aimed here now', why: 'It is aimed at this one already.' };
  if (!hasTarget(s, b)) {
    const need = CONFIG.borrowTargetEnergy + price;
    return { type: b, now, note: `+${CONFIG.borrowTargetEnergy} energy to borrow its target`, why: borrowCheck(s, b).reason && s.energy >= need ? borrowCheck(s, b).reason : s.energy < need ? `Needs ${need} energy (you have ${s.energy}).` : '' };
  }
  const c = mode === 'aim' ? buildCheck(s, site, 'igg', [b]) : retargetCheck(s, site, [b]);
  return { type: b, now, note: `${aimedAt(s, b, site)} of ${iggLimit(s, b)} aimed at it`, why: c.reason };
}

/** The list: what comes here in sight, the rest folded away. `pics`: a bacterium's picture, and the look an IgG aimed at it takes on. */
export function aimListHtml(mode: 'aim' | 'reaim', here: AimRow[], rest: AimRow[], pics: { bug: (t: BacteriumType) => string; look: (t: BacteriumType) => string }): string {
  const row = (x: AimRow) => {
    const st = CONFIG.pathogens[x.type], gram = st.taxon!.gram, what = [wallName(gram).replace(/ \(.*/, ''), shapeName(st.taxon!.shape), st.short].filter(Boolean).join(', ');
    return `<button data-act="${mode}" data-target="${x.type}"${x.now ? ' class="now"' : ''}${x.why ? ' disabled' : ''}>${pics.bug(x.type)}${pics.look(x.type)}<span><b><i>${esc(st.plural)}</i></b><em class="gram ${gram === '+' ? 'pos' : 'neg'}">${esc(what)}</em><small>${esc(x.now || !x.why ? x.note : x.why)}</small></span></button>`;
  };
  return `<div class="aimList">${here.map(row).join('')}</div>${rest.length ? `<details class="away"><summary>Not in this organ (${rest.length})</summary><div class="aimList">${rest.map(row).join('')}</div></details>` : ''}`;
}
