// The card of a placed lymph node: what it is, what it does now, what evolving it would add and cost, and which
// pathogens it fires at. Every number comes from the rules (src/sim.ts), so the card can never say something else than
// the node does. HTML only: main.ts opens it beside the node and answers its buttons (`data-act`).
import { CONFIG, igaHold, type BacteriumType, type NodeType } from './config';
import {
  CMP, PRIORITIES, boostOf, boostersOf, broken, cancelCheck, hitDamage, igdBoost, igeLife, levelUpCheck, levelUpPrice, nodeHp, nodeLevel, nodeRange,
  prioritiesFor, moveCheck, moveCost, repairCheck, repairPrice, selectableTargets, sellCheck, sellValue, type LymphNode, type State,
} from './sim';
import { EVOLUTION, EVOLVED, MAX_LEVEL, abilitiesOf, formKnown, fullNameOf, nodeTitle } from './evolution';
import { markingsHtml, roleBeside } from './evolutionUi';
import { formIcon, icon } from './icons';
import { iggSkin, type IggSkin } from './nodeArt';
import { esc } from './text';
import { crowdOf, crowdShare, specialOf, SPECIAL } from './placement';
import { strengthRows } from './placeInfo';

export interface CardView {
  /** The vessel the node stands on, by name. */
  vessel: string;
  /** The forms the player has found so far (the last one stays a silhouette until then). */
  found?: readonly string[];
  /** What draws a form's picture and a pathogen's (the page's own, unless a test passes others). */
  pic?: (t: NodeType, level: 1 | 2 | 3, skin: IggSkin, silhouette: boolean) => string;
  bug?: (b: BacteriumType, size: number) => string;
  /** A narrow card (a phone's): what the node fires at is one line with two arrows, large enough for a thumb. */
  narrow?: boolean;
}
/** One number of a node: `value` over a short `label`; `full`: how it is said in the list of what evolving changes. */
export interface Figure { id: string; value: string; label: string; word: string; full: string }

const num = (v: number) => (v >= 10 ? String(Math.round(v)) : String(Math.round(v * 10) / 10)), pc = (x: number) => `${Math.round(x * 100)}%`;
/** What a node does now, in the few numbers that matter for its kind; `form`: as it would be at another form. */
export function figuresOf(s: State, node: LymphNode, form: 1 | 2 | 3 = nodeLevel(node)): Figure[] {
  const n: LymphNode = { ...node, level: form === 1 ? undefined : form }, t = n.type, st = CONFIG.nodes[t];
  const fig = (id: string, value: string, label: string, word: string, full = value): Figure => ({ id, value, label, word, full });
  const reach = fig('reach', String(Math.round(nodeRange(s, n))), 'reach', 'Reach');
  if (t === 'igd') {
    const lifts = s.nodes.filter((o) => o !== node && !o.off && boostersOf(s, o).includes(node)).length;
    return [fig('boost', `+${pc(igdBoost(s, n))}`, 'damage lent', 'Lends'), fig('boosts', String(lifts), lifts === 1 ? 'node lifted' : 'nodes lifted', 'Nodes'), reach];
  }
  const hit = hitDamage(s, n, t === 'igg' ? n.targets[0] ?? 'saureus' : 'virus'), damage = num(hit);
  if (t === 'ifn') return [fig('damage', damage, 'a second, to viruses', 'Damage a second'), fig('slow', pc(CONFIG.evolve.ifn.slow[form - 1]), 'their speed', 'Virus speed'), reach];
  const out = [fig('damage', damage, t === 'igg' ? 'on its target' : 'damage', 'Damage'), fig('every', `${st.cooldown} s`, 'between shots', 'Every')];
  if (t === 'iga') { const h = igaHold(form, s.perks), sec = `${Math.round(h.sec * 10) / 10}\u00a0s`; out.push(fig('slow', pc(h.to), `speed, for\u00a0${sec}`, 'Slows to', `${pc(h.to)} for ${sec}`)); }
  if (t === 'ige') { const left = igeLife(s, n) - n.wavesFought; out.push(fig('waves', String(left), left === 1 ? 'wave left' : 'waves left', 'Waves left')); }
  if (t === 'cmp') out.push(fig('mark', `+${pc(CMP.perMark * CMP.thin * (hit / CONFIG.nodes.cmp.damage))}`, 'a mark', 'A mark'));
  return [...out, reach];
}

export interface Gain { id: string; word: string; from: string; to: string }
/** What the next form changes, from what to what: only what changes. */
export function gainsOf(s: State, n: LymphNode): Gain[] {
  const lv = nodeLevel(n);
  if (lv === MAX_LEVEL) return [];
  const next = figuresOf(s, n, (lv + 1) as 2 | 3);
  return figuresOf(s, n).flatMap((a) => { const b = next.find((x) => x.id === a.id)!; return a.full === b.full ? [] : [{ id: a.id, word: a.word, from: a.full, to: b.full }]; });
}

const M = CONFIG.iggMatch, share = (x: number) => ({ 2: 'half', 3: 'a third', 4: 'a quarter' } as Record<number, string>)[Math.round(1 / x)] ?? pc(x), times = (x: number) => ({ 2: 'double', 0.5: 'half', 0.25: 'a quarter' } as Record<number, string>)[x] ?? `×${x}`;
/** What each kind does at every form, beside its numbers. */
const TRAIT: Record<NodeType, { name: string; text: string }> = {
  igm: { name: 'All-rounder', text: 'Hits bacteria and viruses alike.' },
  igg: { name: 'Aimed', text: `Does ${times(M.target)} damage to its target, ${times(M.other)} to other bacteria, ${times(M.nonBacterium)} to viruses.` },
  iga: { name: 'Sticky', text: 'Slows whatever it strikes, which then splits later, too.' },
  ige: { name: 'Heavy', text: 'Hits hardest and furthest, then burns out for good.' },
  ifn: { name: 'Field', text: 'Fires nothing: it slows and burns every virus in its reach. White cells in it cannot be hijacked, nor nodes drained.' },
  cmp: { name: 'Marks', text: `Each hit marks its target, up to ${CMP.max} times. A mark makes all damage to it higher: in full if it is thin-walled, ${share(CMP.thick / CMP.thin)} if thick-walled, ${share(CMP.virus / CMP.thin)} for a virus.` },
  igd: { name: 'Booster', text: `Fires nothing: it lifts every other node in its reach, on any vessel. Several add up, to +${pc(CONFIG.evolve.igd.cap)}.` },
};
/** A kind in one line, where it is chosen by touch: a narrow list, so that the site stays in sight beside it. */
export function kindLine(s: State, t: NodeType): string {
  const waves = igeLife(s);
  const lines: Record<NodeType, string> = {
    igm: TRAIT.igm.text, igg: 'Double on its target, little else.', iga: 'Slows what it hits; it splits later.',
    ige: `Hits hardest; lasts ${waves} wave${waves === 1 ? '' : 's'}.`, ifn: 'Slows and burns viruses in reach.',
    cmp: 'Marks a target: all hits hurt more.', igd: 'Lifts the other nodes in its reach.',
  };
  return lines[t];
}

/** What an IgG is aimed at: the pathogen's picture, its name, its shape and stain, and (`button`) the way to change it. */
function aimHtml(targets: readonly BacteriumType[], bug: NonNullable<CardView['bug']>, button: string): string {
  return targets.map((b, i) => {
    const st = CONFIG.pathogens[b], gram = st.taxon?.gram;
    return `<div class="aimCard"><span class="aimPic">${bug(b, 40)}</span><span class="aimWho"><small>Aimed at</small><b><i>${esc(st.plural)}</i></b>${gram ? `<em class="gram ${gram === '+' ? 'pos' : 'neg'}">${gram === '+' ? 'Thick-walled' : 'Thin-walled'}</em>` : ''}</span>${i === 0 ? button : ''}</div>`;
  }).join('');
}

/** The whole card. In a wave it is only read: nothing can be changed then. */
export function nodeCardHtml(s: State, n: LymphNode, v: CardView): string {
  const t = n.type, lv = nodeLevel(n), prep = s.phase === 'prep', pic = v.pic ?? formIcon, skin = iggSkin(n), role = roleBeside(t, lv);
  const ability = (a: { name: string; text: string }, won = true) => `<p class="ncAbility${won ? ' won' : ''}"><b>${esc(a.name)}</b> ${esc(a.text)}</p>`;
  const head = `<div class="ncHead"><img alt="" src="${pic(t, lv, skin, false)}" width="74" height="58"><div><h3>${esc(fullNameOf(n))}</h3><p class="sub">Form ${lv} of ${MAX_LEVEL}${role ? ` · ${esc(role)}` : ''}<span class="where"><br>Beside the ${esc(v.vessel.toLowerCase())}</span></p></div></div>`;
  const figs = `<ul class="ncFigs">${figuresOf(s, n).map((f) => `<li class="${f.id}"><b>${esc(f.value)}</b><small>${esc(f.label)}</small></li>`).join('')}</ul>`;
  const aim = t === 'igg' ? aimHtml(n.targets, v.bug ?? icon, prep && selectableTargets(s).length > 1 ? `<button data-act="toreaim">Re-aim<small>${CONFIG.iggRetarget} energy</small></button>` : '') : '';

  // what stands in its way or helps it: worn or broken, boosted, no one to boost
  const notes: string[] = [];
  if (n.wear) notes.push(`<p class="notice${broken(n) ? ' danger' : ''}"><b>Health ${Math.round(nodeHp(n))} of ${CONFIG.nodeHealth.max}</b>${broken(n) ? ': broken, silent until repaired.' : ': what pathogens do to it stays until it is repaired.'}</p>`);
  const by = n.off ? [] : boostersOf(s, n);
  if (by.length) { const b = boostOf(s, n); notes.push(`<p class="notice boostNote">+${pc(b)} from ${by.length === 1 ? 'an IgD' : `${by.length} IgDs`} near it${b >= CONFIG.evolve.igd.cap ? ' (the most they can add)' : ''}, counted above.</p>`); }

  const crowd = crowdOf(s, n), special = specialOf(s, n);
  if (special) notes.push(`<p class="notice boostNote"><b>${SPECIAL[special].name}</b>: ${SPECIAL[special].gain}${special === 'germinal' && n.matured ? ` (${pc(n.matured)} so far)` : ''}.</p>`);
  if (crowdShare(crowd) < 1) notes.push(`<p class="notice crowdNote"><b>Local efficiency: ${pc(crowdShare(crowd))}</b> ${crowd} nodes concentrated in this area.</p>`);
  // its strength, line by line, where anything adds to it or takes from it
  const rows = strengthRows(s, n);
  if (rows.length) notes.push(`<details class="ncSum" data-v="ncSum"><summary>${esc(rows[rows.length - 1].label)} <b>${esc(rows[rows.length - 1].value)}</b></summary><ul class="facts">${rows.map((r, i) => `<li class="${i === rows.length - 1 ? 'total' : r.k < 1 && i ? 'warn' : ''}"><span>${esc(r.label)}</span><b>${esc(r.value)}</b></li>`).join('')}</ul></details>`);

  // which pathogen in its reach it goes for
  const can = prioritiesFor(t), at = n.priority ?? 'first', picks = PRIORITIES.filter((p) => can.includes(p.id));
  const now = Math.max(0, picks.findIndex((p) => p.id === at)), turn = (by: number, mark: string) => { const p = picks[(now + by + picks.length) % picks.length]; return `<button data-act="prio" data-prio="${p.id}" aria-label="Fire at: ${esc(p.label)}">${mark}</button>`; };
  const fires = !picks.length ? '' : !prep ? `<p class="sub">Fires at: <b>${esc(picks[now].label)}</b></p>`
    : v.narrow ? `<div class="prioStep" role="group" aria-label="Fires at">${turn(-1, '‹')}<p><small>Fires at</small> <b>${esc(picks[now].label)}</b> <small>${esc(picks[now].brief)}</small></p>${turn(1, '›')}</div>`
    : `<div class="prio" role="group" aria-label="Fires at"><span class="sub">Fires at:</span> ${picks.map((p) => `<button data-act="prio" data-prio="${p.id}" class="${at === p.id ? 'on' : ''}" aria-pressed="${at === p.id}" title="${esc(p.blurb)}">${esc(p.label)}</button>`).join('')}</div>`;

  // the next form: its picture and name (kept back while the last one has not been found), what it brings, its price
  let evolve = '';
  if (lv === MAX_LEVEL) evolve = `<p class="motto">“${esc(EVOLUTION[t].motto)}”</p>`;
  else if (prep) {
    const to = (lv + 1) as 2 | 3, known = to < MAX_LEVEL || formKnown(v.found, t, to), chk = levelUpCheck(s, n.site), a = EVOLVED[t][to - 2];
    const gains = gainsOf(s, n).map((g) => `${esc(g.word)} <b>${esc(g.from)} → ${esc(g.to)}</b>`).join(' · ');
    evolve = `<button data-act="levelUp" class="evolve" ${chk.ok ? '' : 'disabled'} title="${esc(chk.reason)}"><img alt="" src="${pic(t, to, skin, !known)}" width="54" height="42"><b>Evolve into ${esc(known ? nodeTitle(t, to) : 'its final form')}</b><em>${levelUpPrice(n, s)} energy</em><small><b>${esc(a.name)}</b> ${esc(a.text)}</small>${gains ? `<small>${gains}</small>` : ''}${chk.ok ? '' : `<small class="why">${esc(chk.reason)}</small>`}</button>`;
  }

  // what it has done here, and the ways to repair it or be rid of it
  const deeds = t === 'igd' ? `Its boost has added ${Math.round(n.boostDealt ?? 0)} damage.` : `${n.kills ?? 0} destroyed, ${Math.round(n.dealt ?? 0)} damage done.`;
  const rp = repairCheck(s, n.site);
  const repair = prep && n.wear ? `<button data-act="repair" ${rp.ok ? '' : 'disabled'} title="${esc(rp.reason)}">Repair · ${repairPrice(s, n)} energy${rp.ok ? '' : `<small>${esc(rp.reason)}</small>`}</button>` : '';
  const rid = cancelCheck(s, n.site).ok ? `<button data-act="cancel" class="danger" title="Everything paid for it comes back">Cancel<small>+${n.paid} energy</small></button>`
    : sellCheck(s, n.site).ok ? `<button data-act="sell" class="danger" title="Half of what it cost comes back">Sell<small>+${sellValue(n)} energy</small></button>` : '';
  const mv = moveCheck(s, n.site), price = moveCost(s, n), move = prep ? `<button data-act="move" ${mv.ok ? '' : 'disabled'} title="${esc(mv.reason || 'It keeps its form, health and record')}">Move<small>${price ? `${price} energy` : 'free'}</small></button>` : '';
  const last = `<div class="ncLast"><p>${deeds} ${markingsHtml(n)}${prep ? '' : ' It can be changed between waves.'}</p>${move}${rid}</div>`;
  return `<button class="x" data-act="close" aria-label="Close">×</button><div class="ncNow">${head}${figs}${ability(TRAIT[t], false)}${abilitiesOf(t, lv).map((a) => ability(a)).join('')}</div><div class="ncDo">${aim}${notes.join('')}${repair}${fires}${evolve}${last}</div>`;
}
