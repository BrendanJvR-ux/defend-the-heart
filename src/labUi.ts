// The Immune Research Laboratory's page: its markup, built from a career and where the visitor stands in it. Pure
// strings (the page in main.ts places them and answers the clicks); every fact shown comes from lab.ts, career.ts and
// doctrine.ts, so the page cannot promise what the rules do not do.
//
// One laboratory, many rooms: the hall (every department at a glance), five research departments (each an inked tree
// with a panel to inspect what is picked), the doctrines, the specimen collection, the honours (stars, contracts,
// mastery: as the shop always showed them) and the list of every bonus in force.
import type { NodeType } from './config';
import { esc } from './text';
import { INFECT_LIVE } from './flags';
import {
  UPGRADES, DEPTS, DEPT_OF, COSMETICS, COSMETIC_IDS, COSMETIC_SLOTS, ownsCosmetic, resetValue, RESET_REFUND,
  type Career, type UpgradeId, type Dept, type Cosmetic, type CosmeticSlot,
} from './career';
import { DOCTRINES, DOCTRINE_IDS, type DoctrineId } from './doctrine';
import {
  DEPT_INFO, RESEARCH_DEPTS, TREE, deptIds, linksOf, linkLit, standing, deptProgress, labProgress, titleOf, effectAt, effectMax, whenLine, bonusLines, kitLines,
  newDepts, CONFIRM_FROM, roman, TREE_NAME, type ResearchDept, type Breakthrough, type Stand,
} from './lab';
import { DEPT_ART, RESEARCH_ART, DOCTRINE_ART, art, COIN, LOCK } from './labArt';
import { VESSEL_LOOKS, AURAS, PAPERS } from './looks';

/** A room of the laboratory. */
export type LabRoom = 'hall' | Dept | 'honours' | 'bonuses';
export const isResearchDept = (r: LabRoom): r is ResearchDept => (RESEARCH_DEPTS as string[]).includes(r);
/** Something the visitor is being asked to confirm. */
export type LabAsk = { kind: 'buy'; id: UpgradeId } | { kind: 'reset'; dept: ResearchDept } | { kind: 'doctrine'; id: DoctrineId } | { kind: 'cosmetic'; id: Cosmetic };
/** Where the visitor stands: the room, the research picked, a question open, the purchase just made (for the stamp
 *  and the slip showing what changed), and a journal page lying on top. */
export interface LabState {
  room: LabRoom;
  pick?: UpgradeId;
  ask?: LabAsk;
  just?: { id: string; before: string; after: string; lit?: UpgradeId[] };
  journal?: { title: string; line: string; art: string; kicker: string };
}
/** What the page knows beyond the career. */
export interface LabCtx {
  career: Career;
  seals: Record<string, string[]>;
  /** A node kind's own picture, as an image address. */ nodeIcon: (n: NodeType) => string;
  /** The stars, contracts and organ mastery (rewards.ts). */ honours: string;
  /** The game on screen, if one is being played: its organ and the doctrine it began under. */
  playing?: { organ: string; doctrine?: DoctrineId; midWave: boolean };
  /** What has been found, for the collection: [found, of]. */
  found: { label: string; have: number; of: number }[];
  /** Opened from an organ's end screen: Back returns there. */ fromEnd?: boolean;
  /** The room it was entered by (the hall, or a department an end screen recommends): Back leaves from there. */ entry?: LabRoom;
}

const num = (n: number) => Math.round(n).toLocaleString('en-GB');
const bar = (have: number, of: number, cls = '') => `<span class="labBar ${cls}" role="img" aria-label="${have} of ${of}"><i style="width:${of ? Math.round((have / of) * 1000) / 10 : 0}%"></i></span>`;
const NODE_OF: Partial<Record<UpgradeId, NodeType>> = { 'dmg-igm': 'igm', 'dmg-igg': 'igg', 'dmg-iga': 'iga', 'dmg-ige': 'ige', 'dmg-ifn': 'ifn', 'dmg-cmp': 'cmp', 'dmg-igd': 'igd' };
/** A research's picture: the node's own art for a training, an inked glyph for the rest. */
function pictureOf(x: LabCtx, id: UpgradeId): string {
  const n = NODE_OF[id];
  return n ? `<img class="labNode" alt="" src="${x.nodeIcon(n)}" width="48" height="37">` : art(RESEARCH_ART[id] ?? DEPT_ART[DEPT_OF[id]]);
}
/** The medal a research is shown on: its picture over a wash that has risen as far as its ranks. */
const medal = (x: LabCtx, id: UpgradeId, st: Stand, from?: number) =>
  `<span class="medal" style="--fill:${Math.round((st.rank / st.max) * 100)}%${from != null ? `;--from:${Math.round((from / st.max) * 100)}%` : ''}">${pictureOf(x, id)}${st.state === 'max' ? '<i class="seal" aria-hidden="true"></i>' : ''}</span>`;

// ── The head of every room: the title, the standing, the purse and the rooms' tabs ──
function headHtml(x: LabCtx, v: LabState): string {
  const c = x.career, p = labProgress(c), t = titleOf(c), fresh = newDepts(c);
  const tab = (room: LabRoom, label: string, picture: string, extra = '') => `<button type="button" class="labTab${v.room === room ? ' on' : ''}${extra}" data-menu="labRoom" data-room="${room}" ${v.room === room ? 'aria-current="page"' : ''} title="${esc(label)}">${art(picture)}<span>${esc(label)}</span></button>`;
  const deptTab = (d: Dept) => {
    const pr = deptProgress(c, d), can = isResearchDept(d) && pr.open && deptIds(d).some((id) => standing(c, id).state === 'affordable');
    return tab(d, DEPT_INFO[d].short, DEPT_ART[d], `${pr.open ? '' : ' shut'}${can ? ' can' : ''}${fresh.includes(d) ? ' fresh' : ''}${pr.of && pr.have >= pr.of ? ' done' : ''}`);
  };
  return `<header class="labHead">
      <div class="labTitle"><p class="kicker">${esc(t.title)}</p><h2>Immune Research Laboratory</h2></div>
      <div class="labPurse" id="labPurse" title="Your gold">${COIN}<b id="labGold" data-gold="${c.gold}">${num(c.gold)}</b><small>gold</small></div>
    </header>
    <div class="labOverall"><span>Research: <b>${p.have}</b> of ${p.of} ranks</span>${bar(p.have, p.of, 'wide')}<span class="next">${t.next ? `${t.next.ranks} more to ${esc(t.next.title)}` : 'Every line of research is finished.'}</span></div>
    <nav class="labTabs" aria-label="The laboratory's rooms">${tab('hall', 'Hall', DEPT_ART.hall)}${DEPTS.map(deptTab).join('')}${tab('honours', 'Honours', DEPT_ART.honours)}</nav>`;
}

// ── The hall: every department at a glance ──
/** The laboratory's shelf, drawn for the hall: the microscope, a jar for each department filled as far as its
 *  research has gone (a gold seal on a finished one, a faint jar for one not yet open), the journals and the pen. */
function benchSvg(c: Career): string {
  const LIQUID: Record<Dept, string> = { antibody: '#9dbbd8', cellular: '#a9cba3', organ: '#dc9c95', metabolic: '#e2c777', advanced: '#bfabd9', doctrine: '#d6a688', collection: '#9cc7b1' };
  const jar = (d: Dept, i: number) => {
    const x = 236 + i * 100, pr = deptProgress(c, d), share = pr.open && pr.of ? pr.have / pr.of : 0, tall = i % 2 === 1;
    const body = tall ? 'M-8 -74 V-63 C-8 -56 -21 -54 -21 -42 V-5 Q-21 0 -16 0 H16 Q21 0 21 -5 V-42 C21 -54 8 -56 8 -63 V-74 Z' : 'M-24 -60 H24 V-5 Q24 0 19 0 H-19 Q-24 0 -24 -5 Z';
    const top = tall ? '<rect x="-7" y="-83" width="14" height="10" rx="2" class="cork"/>' : '<rect x="-27" y="-67" width="54" height="8" rx="2.5" class="lid"/>';
    // (a jar with anything in it shows at least a finger of liquid, so one rank of 130 can be seen)
    const h = share > 0 ? Math.max(5, (tall ? 50 : 54) * share) : 0;
    const done = pr.open && pr.of > 0 && pr.have >= pr.of;
    return `<g transform="translate(${x} 112) scale(1.2)" class="jar${pr.open ? '' : ' shut'}"><title>${esc(DEPT_INFO[d].name)}: ${pr.open ? `${pr.have} of ${pr.of}` : 'not yet open'}</title>
        <clipPath id="jar-${d}"><path d="${body}"/></clipPath><path d="${body}" class="glass"/>
        ${h ? `<g clip-path="url(#jar-${d})"><rect x="-26" y="${-h}" width="52" height="${h}" fill="${LIQUID[d]}"/><path d="M-26 ${-h} H26" class="meniscus"/></g>` : ''}
        <path d="${body}" class="glassLine"/>${top}<path d="M${tall ? -14 : -17} ${tall ? -40 : -50} V-16" class="shine"/>
        <g transform="translate(-9 -34) scale(0.38)" class="jarMark">${DEPT_ART[d]}</g>
        ${done ? '<circle cx="14" cy="-11" r="8.5" class="waxGold"/><path d="M10.2 -11 l2.8 3 l4.8 -6" class="tick"/>' : ''}
      </g>`;
  };
  return `<svg class="bench" viewBox="0 6 1080 132" role="img" aria-label="The laboratory's shelf: a jar for each department, filled as far as its research has gone.">
      <path d="M170 121 V134 L154 121 Z M910 121 V134 L926 121 Z" class="bracket"/><rect x="8" y="112" width="1064" height="9" rx="2" class="board"/>
      <g transform="translate(104 112)" class="scope"><title>The microscope</title>
        <path d="M-36 0 H32 Q36 0 36 -4 V-9 H-32 Q-36 -9 -36 -4 Z" class="brassFill"/>
        <path d="M20 -9 C34 -32 30 -64 6 -80" class="armInk"/><path d="M20 -9 C34 -32 30 -64 6 -80" class="armBrass"/>
        <path d="M12 -94 L-11 -45" class="tubeInk"/><path d="M12 -94 L-11 -45" class="tubeBrass"/><path d="M14 -98 L10 -90" class="eyeInk"/><path d="M-11 -45 L-14 -38" class="tipInk"/>
        <path d="M-28 -30 H12" class="stage"/><path d="M-7 -29 V-9" class="post"/><circle cx="-7" cy="-18" r="5.5" class="mirror"/><circle cx="25" cy="-52" r="6.5" class="brassFill"/><circle cx="25" cy="-52" r="2" class="dot"/>
      </g>
      ${DEPTS.map(jar).join('')}
      <g transform="translate(950 112)" class="books"><title>The laboratory's journals</title>
        <rect x="-46" y="-14" width="92" height="14" rx="2" class="bookA"/><path d="M-34 -14 V0 M-30 -14 V0 M32 -14 V0" class="band"/>
        <rect x="-41" y="-27" width="80" height="13" rx="2" class="bookB"/><path d="M-30 -27 V-14 M27 -27 V-14 M-12 -23.5 H12 M-12 -19 H12" class="band"/>
        <rect x="-44" y="-39" width="84" height="12" rx="2" class="bookC"/><path d="M-33 -39 V-27 M29 -39 V-27" class="band"/><rect x="-10" y="-36" width="20" height="6" rx="1" class="label"/>
        <path d="M56 0 V-12 Q56 -18 62 -18 H70 Q76 -18 76 -12 V0 Z" class="ink"/><path d="M60 -18 V-22 H72 V-18" class="inkNeck"/>
        <path d="M70 -36 C80 -50 90 -68 100 -84 C84 -78 74 -60 70 -36 Z" class="quill"/><path d="M66 -19 C72 -40 86 -66 100 -84" class="quillLine"/>
      </g>
    </svg>`;
}
function hallHtml(x: LabCtx): string {
  const c = x.career, fresh = newDepts(c);
  const card = (d: Dept) => {
    const pr = deptProgress(c, d), can = isResearchDept(d) && pr.open ? deptIds(d).filter((id) => standing(c, id).state === 'affordable').length : 0;
    const what = d === 'doctrine' ? 'learnt' : d === 'collection' ? 'owned' : 'ranks';
    const isNew = pr.open && fresh.includes(d);
    return `<button type="button" class="deptCard${pr.open ? '' : ' shut'}${pr.of && pr.have >= pr.of ? ' done' : ''}${isNew ? ' fresh' : ''}" data-menu="labRoom" data-room="${d}">
        <span class="emblem">${art(DEPT_ART[d])}</span>
        <span class="deptText"><b>${esc(DEPT_INFO[d].name)}${isNew ? ' <em class="ribbon">New</em>' : ''}</b><small>${esc(pr.open ? DEPT_INFO[d].line : pr.needs)}</small>
          <span class="deptProg">${pr.open ? `${bar(pr.have, pr.of)}<i>${pr.have} of ${pr.of} ${what}</i>${can ? `<u>${can} within your gold</u>` : ''}` : `${LOCK}<i>Not yet open</i>`}</span></span>
      </button>`;
  };
  const worn = c.doctrine?.worn, play = x.playing;
  return `<p class="sub labIntro">Everything researched here is permanent. Every run earns gold for each wave it clears, won or lost; winning an organ adds a bonus (a quarter on a replay). Research works at once, in the organ you are playing too, unless its page says it begins with the next organ.</p>
    <div class="deptGrid">${DEPTS.map(card).join('')}
      <button type="button" class="deptCard" data-menu="labRoom" data-room="honours"><span class="emblem">${art(DEPT_ART.honours)}</span><span class="deptText"><b>Honours</b><small>Stars and what they unlock, contracts on offer, and organ mastery.</small></span></button>
    </div>
    <p class="sub labStand">${worn ? `Doctrine worn: <b>${esc(DOCTRINES[worn].name)}</b>.` : c.doctrine?.owned.length ? 'No doctrine worn.' : ''}${play ? ` ${esc(playLine(x))}` : ''}</p>
    <figure class="benchFig">${benchSvg(c)}<figcaption>The shelf: a jar for each department, filled as far as its research has gone.</figcaption></figure>`;
}
/** Under which doctrine the organ on screen was begun, in words. */
function playLine(x: LabCtx): string {
  const p = x.playing; if (!p) return '';
  return `The organ you are playing (the ${p.organ.toLowerCase()}) was begun ${p.doctrine ? `under ${DOCTRINES[p.doctrine].name}` : 'with no doctrine'}.`;
}

// ── A research department: its tree, and the panel for what is picked ──
/** The height of one row of a tree, and how far down it a medal's centre sits (the stylesheet uses the same). */
export const TREE_ROW = 138, TREE_MEDAL_Y = 50;
function treeHtml(x: LabCtx, v: LabState, d: ResearchDept): string {
  const c = x.career, T = TREE[d], pick = pickOf(x, v, d);
  const cx = (col: number) => (col - 0.5) * 100, cy = (row: number) => (row - 1) * TREE_ROW + TREE_MEDAL_Y;
  const links = linksOf(d).map((l) => {
    const [c1, r1] = T.at[l.from]!, [c2, r2] = T.at[l.to]!, lit = linkLit(c, l), isNew = lit && !!v.just?.lit?.includes(l.to);
    const path = r1 === r2 ? `M${cx(c1)} ${cy(r1)} H${cx(c2)}` : `M${cx(c1)} ${cy(r1)} H${(cx(c1) + cx(c2)) / 2} V${cy(r2)} H${cx(c2)}`;
    return `<path d="${path}" class="${lit ? 'lit' : ''}${isNew ? ' newlit' : ''}"/>`;
  }).join('');
  const node = (id: UpgradeId) => {
    const st = standing(c, id), [col, row] = T.at[id]!, u = UPGRADES[id], just = v.just?.id === id;
    const ranks = st.max <= 5 ? `<span class="rpips" aria-hidden="true">${u.prices.map((_, i) => `<i class="${i < st.rank ? 'on' : ''}"></i>`).join('')}</span>` : `<span class="rcount" aria-hidden="true">${st.rank} / ${st.max}</span>`;
    const foot = st.state === 'max' ? '<span class="rprice done">Complete</span>' : st.state === 'locked' ? `<span class="rprice">${LOCK}</span>` : `<span class="rprice">${COIN}${num(st.price)}</span>`;
    const say = `${u.name}: rank ${st.rank} of ${st.max}. ${st.state === 'max' ? 'Complete.' : st.state === 'locked' ? st.reason : `Next rank ${st.price} gold${st.state === 'affordable' ? ', within your gold' : ''}.`}`;
    return `<button type="button" class="rnode is-${st.state}${st.rank ? ' has' : ''}${pick === id ? ' picked' : ''}${just ? ' just' : ''}" style="grid-column:${col};grid-row:${row}" data-menu="labPick" data-up="${id}" aria-pressed="${pick === id}" aria-label="${esc(say)}">
        ${medal(x, id, st, just ? st.rank - 1 : undefined)}<span class="rname">${esc(TREE_NAME[id] ?? u.name)}</span>${ranks}${foot}</button>`;
  };
  const caps = T.caps.map(([col, row, text]) => `<span class="cap" style="grid-column:${col} / -1;grid-row:${row}">${esc(text)}</span>`).join('');
  return `<div class="tree" style="--cols:${T.cols};--rows:${T.rows}"><svg class="links" viewBox="0 0 ${T.cols * 100} ${T.rows * TREE_ROW}" preserveAspectRatio="none" aria-hidden="true" focusable="false">${links}</svg>${caps}${deptIds(d).map(node).join('')}</div>`;
}
/** The research the panel shows: the one picked if it is in this department, else the first within the visitor's
 *  gold, else the first of the tree. */
export function pickOf(x: LabCtx, v: LabState, d: ResearchDept): UpgradeId {
  const ids = deptIds(d);
  if (v.pick && ids.includes(v.pick)) return v.pick;
  return ids.find((id) => standing(x.career, id).state === 'affordable') ?? ids[0];
}
function inspectHtml(x: LabCtx, v: LabState, d: ResearchDept): string {
  const c = x.career, id = pickOf(x, v, d), u = UPGRADES[id], st = standing(c, id), just = v.just?.id === id ? v.just : undefined;
  const asking = v.ask?.kind === 'buy' && v.ask.id === id;
  const rows: string[] = [];
  rows.push(`<dt>Now</dt><dd${just ? ' class="slip"' : ''}>${just ? `<s>${esc(just.before)}</s> <b>${esc(just.after)}</b>` : esc(effectAt(id, st.rank))}</dd>`);
  if (st.rank < st.max) rows.push(`<dt>Next rank</dt><dd>${esc(effectAt(id, st.rank + 1))}</dd>`);
  if (st.max > 1 && st.rank + 1 < st.max) rows.push(`<dt>At most</dt><dd>${esc(effectMax(id))} <small>(rank ${st.max})</small></dd>`);
  const ladder = u.prices.length > 1 ? `<p class="insLadder"><span>Ranks</span>${u.prices.map((p, i) => `<i class="${i < st.rank ? 'got' : i === st.rank ? 'next' : ''}">${num(p)}</i>`).join('')}</p>` : '';
  let buy: string;
  if (st.state === 'max') buy = '<p class="insDone">Complete: there is nothing more to research here.</p>';
  else if (asking) buy = `<p class="insAsk">Spend <b>${num(st.price)}</b> of your ${num(c.gold)} gold on ${esc(u.name)}${st.max > 1 ? ` ${roman(st.rank + 1)}` : ''}?</p><div class="insRow"><button type="button" class="primary" data-menu="buyYes" data-up="${id}">${COIN}Spend ${num(st.price)} gold</button><button type="button" data-menu="labBack">Not now</button></div>`;
  else if (st.state === 'affordable') buy = `<div class="insRow"><button type="button" class="primary" data-menu="buy" data-up="${id}">${COIN}Research · ${num(st.price)} gold</button></div>`;
  else buy = `<p class="insWhy">${st.state === 'locked' ? LOCK : ''}${esc(st.reason === 'Not enough gold.' ? `${num(st.price - c.gold)} more gold needed (${num(st.price)} in all).` : st.reason)}</p>`;
  return `<aside class="insPanel" aria-live="polite">
      <div class="insHead">${medal(x, id, st)}<div><h3>${esc(u.name)}</h3><p class="insDept">${esc(DEPT_INFO[d].name)} · ${st.max > 1 ? `rank ${st.rank} of ${st.max}` : st.rank ? 'researched' : 'not researched'}</p></div></div>
      <p class="insBlurb">${esc(u.blurb)}</p>
      <dl class="insStats">${rows.join('')}</dl>
      <p class="insWhen">${esc(whenLine(id))}</p>
      ${ladder}${buy}
    </aside>`;
}
function deptHtml(x: LabCtx, v: LabState, d: ResearchDept): string {
  const c = x.career, pr = deptProgress(c, d), rv = resetValue(c, d);
  if (!pr.open) return `<div class="roomHead"><span class="emblem">${art(DEPT_ART[d])}</span><div><h3>${esc(DEPT_INFO[d].name)}</h3><p class="sub">${esc(DEPT_INFO[d].line)}</p></div></div>
    <p class="labShut">${LOCK}<b>${esc(pr.needs)}</b> You can look over what it will offer; nothing can be researched here yet.</p>
    <div class="labSplit">${treeHtml(x, v, d)}${inspectHtml(x, v, d)}</div>`;
  const lone = rv.ranks === 1, reset = v.ask?.kind === 'reset' && v.ask.dept === d
    ? `<div class="labReset asking"><p>Hand back ${lone ? 'the one rank' : `all ${rv.ranks} ranks`} of ${esc(DEPT_INFO[d].name)} for <b>${num(rv.gold)}</b> gold? That is ${Math.round(RESET_REFUND * 100)}% of what ${lone ? 'it costs' : 'they cost'} today; the rest is lost. ${x.playing ? 'The organ you are playing loses these bonuses at once (it keeps the aid it began with).' : ''}</p><div class="insRow"><button type="button" class="danger" data-menu="labResetYes" data-dept="${d}">Hand ${lone ? 'it' : 'them'} back</button><button type="button" data-menu="labBack">Keep ${lone ? 'it' : 'them'}</button></div></div>`
    : `<div class="labReset"><button type="button" class="quiet" data-menu="labReset" data-dept="${d}" ${rv.ranks ? '' : 'disabled'}>Hand back this department's research</button><small>${rv.ranks ? `Returns ${num(rv.gold)} gold: ${Math.round(RESET_REFUND * 100)}% of what its ${rv.ranks} rank${rv.ranks === 1 ? '' : 's'} cost today. Doctrines and cosmetics are never handed back.` : 'Nothing researched here yet.'}</small></div>`;
  return `<div class="roomHead"><span class="emblem${pr.have >= pr.of ? ' done' : ''}">${art(DEPT_ART[d])}</span><div><h3>${esc(DEPT_INFO[d].name)}</h3><p class="sub">${esc(DEPT_INFO[d].line)}</p></div><div class="roomProg">${bar(pr.have, pr.of)}<i>${pr.have} of ${pr.of} ranks</i></div></div>
    <div class="labSplit">${treeHtml(x, v, d)}${inspectHtml(x, v, d)}</div>${reset}`;
}

// ── Doctrines ──
function doctrineHtml(x: LabCtx, v: LabState): string {
  const c = x.career, pr = deptProgress(c, 'doctrine'), owned = c.doctrine?.owned ?? [], worn = c.doctrine?.worn;
  const cardOf = (id: DoctrineId) => {
    const D = DOCTRINES[id], has = owned.includes(id), on = worn === id, asking = v.ask?.kind === 'doctrine' && v.ask.id === id, just = v.just?.id === id;
    let act: string;
    if (on) act = '<em class="worn" tabindex="-1">Worn</em>'; // (takes the focus after Wear, so a keyboard keeps its place; not a tab stop)
    else if (has) act = `<button type="button" data-menu="docWear" data-doc="${id}">Wear</button>`;
    else if (!pr.open) act = `<em class="shut">${LOCK}</em>`;
    else if (asking) act = `<span class="docAsk">Spend ${num(D.price)} gold?<button type="button" class="primary" data-menu="docBuyYes" data-doc="${id}">Learn it</button><button type="button" data-menu="labBack">Not now</button></span>`;
    else act = `<button type="button" class="${c.gold >= D.price ? 'primary' : ''}" data-menu="docBuy" data-doc="${id}" ${c.gold >= D.price ? '' : 'disabled'} title="${c.gold >= D.price ? '' : `${num(D.price - c.gold)} more gold needed`}">${COIN}Learn · ${num(D.price)}</button>`;
    return `<li class="docCard${has ? ' has' : ''}${on ? ' on' : ''}${just ? ' just' : ''}"><span class="banner">${art(DOCTRINE_ART[id])}</span>
        <span class="docText"><b>${esc(D.name)}</b><i>“${esc(D.motto)}”</i><span class="gain">${esc(D.gain)}</span><span class="cost">${esc(D.cost)}</span></span><span class="docAct">${act}</span></li>`;
  };
  const none = `<li class="docCard none${worn ? '' : ' on'}"><span class="banner plain">${art('<path d="M13 5 V45"/><path d="M13 8 H38 L32 17 L38 26 H13 Z"/>')}</span><span class="docText"><b>No doctrine</b><i>The immune system as it comes.</i><span class="gain">Nothing gained, nothing given up.</span></span><span class="docAct">${worn ? '<button type="button" data-menu="docWear" data-doc="">Wear none</button>' : '<em class="worn" tabindex="-1">Worn</em>'}</span></li>`;
  return `<div class="roomHead"><span class="emblem">${art(DEPT_ART.doctrine)}</span><div><h3>Doctrines</h3><p class="sub">A doctrine is a way of fighting with a real price: it makes one thing better and another worse. Learn as many as you like; wear one at a time. Changing costs nothing.</p></div><div class="roomProg">${bar(pr.have, pr.of)}<i>${pr.have} of ${pr.of} learnt</i></div></div>
    ${pr.open ? '' : `<p class="labShut">${LOCK}<b>${esc(pr.needs)}</b> You can read them now; none can be learnt yet.</p>`}
    <p class="sub docRule"><b>A doctrine is fixed when an organ begins.</b> What you wear here takes effect from the next organ you start, never in the middle of one. ${esc(playLine(x))} The Daily Outbreak is played with no doctrine.</p>
    <ul class="docGrid">${none}${DOCTRINE_IDS.map(cardOf).join('')}</ul>`;
}

// ── The collection: what has been found, and how the map looks ──
/** A small plate showing a cosmetic on the map: its paper, a vessel and the organ with its glow. */
function previewSvg(look: { vessel?: string; aura?: string; paper?: string }): string {
  const V = VESSEL_LOOKS[look.vessel ?? 'plain'] ?? VESSEL_LOOKS.plain, A = look.aura ? AURAS[look.aura] : undefined, P = look.paper ? PAPERS[look.paper] : undefined;
  const id = `pv${(look.vessel ?? 'p')}${(look.aura ?? 'n')}${(look.paper ?? 'p')}`;
  return `<svg class="lookPlate" viewBox="0 0 120 78" aria-hidden="true" focusable="false">
      <defs><radialGradient id="${id}"><stop offset="0.45" stop-color="rgba(${A ?? '0,0,0'},${A ? 0.55 : 0})"/><stop offset="1" stop-color="rgba(${A ?? '0,0,0'},0)"/></radialGradient></defs>
      <rect width="120" height="78" fill="#efe6d6"/>${P ? `<rect width="120" height="78" fill="${P[0]}" opacity="${P[1]}" style="mix-blend-mode:multiply"/>` : ''}
      <circle cx="84" cy="40" r="34" fill="url(#${id})"/>
      <path d="M-4 16 Q28 10 44 30 Q54 42 70 40" fill="none" stroke="#231a14" stroke-width="13" stroke-linecap="round"/><path d="M-4 16 Q28 10 44 30 Q54 42 70 40" fill="none" stroke="${V[0]}" stroke-width="10" stroke-linecap="round"/><path d="M-4 16 Q28 10 44 30 Q54 42 70 40" fill="none" stroke="${V[1]}" stroke-width="5.5" stroke-linecap="round"/><path d="M-4 16 Q28 10 44 30 Q54 42 70 40" fill="none" stroke="${V[2]}" stroke-width="2" stroke-linecap="round"/>
      <path d="M84 62 C64 48 63 29 74 25 C80 23 84 27 84 31 C84 27 88 23 94 25 C105 29 104 48 84 62 Z" fill="#c9645c" stroke="#231a14" stroke-width="1.6"/><path d="M76 36 Q80 32 83 38 M88 34 Q92 39 89 45" fill="none" stroke="#231a14" stroke-width="1" opacity="0.6"/>
    </svg>`;
}
function collectionHtml(x: LabCtx, v: LabState): string {
  const c = x.career, worn = c.cosmetics ?? { owned: [] }, pr = deptProgress(c, 'collection'), t = titleOf(c);
  const SLOT: Record<CosmeticSlot, { title: string; plain: string; what: string }> = {
    vessel: { title: 'Vessel colourings', plain: 'Plain vessels', what: 'Colours every vessel.' },
    aura: { title: 'Auras', plain: 'No aura', what: 'A glow round the organ.' },
    paper: { title: 'Papers', plain: 'Plain paper', what: 'Tints the map\'s paper.' },
  };
  const lookWith = (slot: CosmeticSlot, id: Cosmetic | undefined) => ({ vessel: worn.vessel, aura: worn.aura, paper: worn.paper, [slot]: id });
  const plain = (slot: CosmeticSlot) => `<li class="lookCard${worn[slot] ? '' : ' on'}">${previewSvg(lookWith(slot, undefined))}<span class="lookText"><b>${SLOT[slot].plain}</b><small>The look the game started with.</small></span>${worn[slot] ? `<button type="button" data-menu="wearCos" data-slot="${slot}" data-cos="">Wear</button>` : `<em class="worn" tabindex="-1" data-slot="${slot}">Worn</em>`}</li>`;
  const item = (id: Cosmetic) => {
    const k = COSMETICS[id], own = ownsCosmetic(c, id), on = worn[k.slot] === id, asking = v.ask?.kind === 'cosmetic' && v.ask.id === id;
    const act = on ? `<em class="worn" tabindex="-1" data-slot="${k.slot}">Worn</em>` : own ? `<button type="button" data-menu="wearCos" data-slot="${k.slot}" data-cos="${id}">Wear</button>` : k.stars ? `<em class="shut">${k.stars} ★ needed</em>`
      : asking ? `<span class="docAsk">Spend ${num(k.price)} gold?<button type="button" class="primary" data-menu="buyCos" data-cos="${id}">Buy and wear</button><button type="button" data-menu="labBack">Not now</button></span>`
      : `<button type="button" data-menu="askCos" data-cos="${id}" ${c.gold >= k.price ? '' : 'disabled'} title="${c.gold >= k.price ? '' : `${num(k.price - c.gold)} more gold needed`}">${COIN}${num(k.price)}</button>`;
    return `<li class="lookCard${own ? ' has' : ''}${on ? ' on' : ''}">${previewSvg(lookWith(k.slot, id))}<span class="lookText"><b>${esc(k.name)}</b><small>${SLOT[k.slot].what}</small></span>${act}</li>`;
  };
  return `<div class="roomHead"><span class="emblem">${art(DEPT_ART.collection)}</span><div><h3>Specimen Collection</h3><p class="sub">What you have found, and how the map looks. Nothing here changes a fight: every look is for show, and each preview shows it with what you wear now.</p></div><div class="roomProg">${bar(pr.have, pr.of)}<i>${pr.have} of ${pr.of} looks owned</i></div></div>
    <ul class="foundGrid">${x.found.map((f) => `<li><b>${f.have}</b><small>of ${f.of}</small><span>${esc(f.label)}</span>${bar(f.have, f.of)}</li>`).join('')}
      <li class="standing"><b>${esc(t.title)}</b><span>Your standing in the laboratory</span><small>${t.next ? `${t.next.ranks} more rank${t.next.ranks === 1 ? '' : 's'} to ${esc(t.next.title)}` : 'The highest there is.'}</small></li></ul>
    ${COSMETIC_SLOTS.map((slot) => `<h4 class="lookTitle">${SLOT[slot].title}</h4><ul class="lookGrid">${plain(slot)}${COSMETIC_IDS.filter((id) => COSMETICS[id].slot === slot).map(item).join('')}</ul>`).join('')}`;
}

/** Whom the standard conditions are for (Infect a Friend only where the build has it: flags.ts). */
export const standardKitNote = (infect: boolean = INFECT_LIVE): string => `${infect ? 'Duels and Infect a Friend' : 'Duels'} use a fixed defender, with no research at all.`;

// ── Every bonus in force ──
function bonusesHtml(x: LabCtx): string {
  const lines = bonusLines(x.career, x.seals), groups = [...new Set(lines.map((l) => l.group))];
  const list = groups.map((g) => `<h4>${esc(g)}</h4><ul class="bonusList">${lines.filter((l) => l.group === g).map((l) => `<li><b>${esc(l.name)}</b><span>${esc(l.text)}</span></li>`).join('')}</ul>`).join('');
  return `<div class="roomHead"><span class="emblem">${art(DEPT_ART.advanced)}</span><div><h3>Every bonus in force</h3><p class="sub">All that is permanent and changes a game, in one list: research, the doctrine worn, star rewards and organ mastery.</p></div></div>
    ${lines.length ? list : '<p class="sub">Nothing yet: a new career fights with the immune system as it comes.</p>'}
    <h4>The Daily Outbreak</h4><p class="sub">The Daily Outbreak is not played with the list above. Everyone plays it with the same standard research kit and no doctrine, so nobody's result is bought: ${esc(kitLines().join(' · '))}. ${standardKitNote()}</p>`;
}

// ── The journal: a page for a breakthrough ──
export const journalFor = (b: Breakthrough, id: UpgradeId): NonNullable<LabState['journal']> =>
  ({ title: b.title, line: b.line, art: b.kind === 'department' ? DEPT_ART[b.dept] : RESEARCH_ART[id] ?? DEPT_ART[b.dept], kicker: b.kind === 'department' ? 'A department completed' : 'A breakthrough' });
export const journalForDoctrine = (id: DoctrineId): NonNullable<LabState['journal']> =>
  ({ title: DOCTRINES[id].name, line: `“${DOCTRINES[id].motto}” ${DOCTRINES[id].gain} ${DOCTRINES[id].cost}`, art: DOCTRINE_ART[id], kicker: 'A doctrine learnt' });
const journalHtml = (j: NonNullable<LabState['journal']>) => `<div class="journal" data-menu="labBack" role="dialog" aria-modal="true" aria-label="${esc(j.kicker)}: ${esc(j.title)}">
    <div class="journalPage"><p class="kicker">From the laboratory journal · ${esc(j.kicker)}</p><span class="journalSeal">${art(j.art)}</span><h3>${esc(j.title)}</h3><p>${esc(j.line)}</p>
      <button type="button" class="primary" data-menu="labBack">Carry on</button></div></div>`;

/** The whole page. */
export function labHtml(x: LabCtx, v: LabState): string {
  const r = v.room;
  const body = r === 'hall' ? hallHtml(x) : r === 'doctrine' ? doctrineHtml(x, v) : r === 'collection' ? collectionHtml(x, v) : r === 'honours' ? x.honours : r === 'bonuses' ? bonusesHtml(x) : deptHtml(x, v, r);
  return `<div class="labPage" data-room="${r}">${headHtml(x, v)}
      <section class="labRoom">${body}</section>
      <footer class="labFoot"><button type="button" data-menu="labBack">${r === 'hall' || r === x.entry ? (x.fromEnd ? 'Back to the result' : 'Back') : 'Back to the hall'}</button>${r === 'bonuses' ? '' : '<button type="button" class="quiet" data-menu="labRoom" data-room="bonuses">Every bonus in force</button>'}</footer>
      ${v.journal ? journalHtml(v.journal) : ''}</div>`;
}
/** Does buying this ask to be confirmed first? */
export const asksFirst = (price: number) => price >= CONFIRM_FROM;
