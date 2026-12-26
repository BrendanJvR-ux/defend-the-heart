// The wave card at the head of the side panel: the wave that comes next, its name, its advice while there is still time
// to build, a picture of each pathogen in it with what it is weak to, and which immune combinations the build can set
// off and where (folded away). In a wave: what is still to arrive. The organ's health, its pulse and the immune
// activation are not here: the top bar and the rail of cells show them. Pure: main.ts gathers what it shows, this
// builds the markup, and it is tested.

import { NEEDS } from './pairs';
import { CONFIG, type NodeType, type PathogenType, type VesselId } from './config';
import { isVirus, type WaveSummary } from './sim';
import { COMBOS, COMBO_IDS, type ComboId } from './synergy';
import { esc } from './text';

/** Who is coming: each kind, how many, and whether it is a boss, in the order they first arrive. */
export interface Arrival { type: PathogenType; n: number; boss: boolean; /** How many of them come in a capsule. */ capsules?: number; /** Up which vessels, in words (the map's tags show it). */ up?: string; /** A set outbreak: up which vessel and when, in sight. */ when?: string }
/** `settled`: in one fixed order instead, for a list that is read while the arrivals thin out. */
export function roster(spawns: { type: PathogenType; capsule?: boolean }[], settled = false): Arrival[] {
  const m = new Map<PathogenType, Arrival>();
  for (const sp of spawns) {
    const a = m.get(sp.type) ?? { type: sp.type, n: 0, boss: !!CONFIG.pathogens[sp.type]?.boss };
    a.n++; if (sp.capsule) a.capsules = (a.capsules ?? 0) + 1; m.set(sp.type, a);
  }
  const all = [...m.values()];
  if (!settled) return all;
  const at = Object.keys(CONFIG.pathogens);
  return all.sort((a, b) => at.indexOf(a.type) - at.indexOf(b.type));
}

export interface ComboStatus { id: ComboId; ready: boolean; where: VesselId[]; /** Vessels with both, but not reaching the same stretch on every branch. */ part?: VesselId[]; fired: number }
/** Which combinations this build can set off, and on which vessels (nodes are given with their vessel's entry). Only
 *  those whose node kinds the player has met are listed. `cover`: how much of a vessel the pair there reaches together
 *  (src/pairs.ts); without it, standing on the same vessel is taken as enough. */
export function comboStatus(nodes: { type: NodeType; entry: VesselId }[], cells: string[], known: NodeType[], fired: Partial<Record<ComboId, number>>, cover?: (id: ComboId, v: VesselId) => 'all' | 'part' | 'none'): ComboStatus[] {
  const out: ComboStatus[] = [];
  for (const id of COMBO_IDS) {
    const need = NEEDS[id], cellPair = need.with === 'mast' || need.with === 'neutrophil' || need.with === 'lymphocyte';
    if (!known.includes(need.node) || (!cellPair && !known.includes(need.with as NodeType))) continue;
    if (cellPair && !cells.includes(need.with)) continue;
    const at = new Set(nodes.filter((n) => n.type === need.node).map((n) => n.entry));
    const both = cellPair ? [...at] : [...at].filter((e) => nodes.some((n) => n.type === need.with && n.entry === e));
    const where = cover ? both.filter((e) => cover(id, e) === 'all') : both, part = both.filter((e) => !where.includes(e));
    out.push({ id, ready: where.length > 0, where, ...(part.length ? { part } : {}), fired: fired[id] ?? 0 });
  }
  return out;
}

export interface WaveCardIn {
  /** The wave's name, and its advice (between waves only; not for a hidden wave). */ title: string; hint?: string;
  inWave: boolean;
  /** What is coming (null: kept hidden, only how many). */ coming: Arrival[] | null; comingCount: number;
  /** A hidden wave's bosses, which are always told. */ bosses?: Arrival[];
  /** The vessels some of the wave comes up in capsules, told of a hidden wave too. */ capsules?: VesselId[];
  combos: ComboStatus[]; combosOpen: boolean;
  vesselName: (v: VesselId) => string;
  /** A pathogen's picture (markup). */ pic: (t: PathogenType, boss: boolean) => string;
  /** What a boss does, in a line. */ bossNote?: (t: PathogenType) => string;
  /** The kinds of node the player has met (for what each coming pathogen is weak to; none said without it). */ nodes?: NodeType[];
  /** A node's picture (markup). */ nodePic?: (n: NodeType) => string;
  /** The energy it takes to borrow a bacterium as an IgG's target (0: it is known here). */ borrow?: (b: PathogenType) => number;
}

/** Which nodes a coming pathogen falls to, of those the player has met: a bacterium to an IgG aimed at it (and a
 *  thin-walled one to complement's marks); IgG does a quarter to anything else, so the others are given.
 *  Of a boss only when asked for (`boss`: on the coming wave's card its own row says more). */
export function weakness(t: PathogenType, nodes: NodeType[], boss = false): NodeType[] {
  const st = CONFIG.pathogens[t], has = (n: NodeType) => nodes.includes(n);
  if (st.boss && !boss) return [];
  if (st.taxon) return has('igg') ? ['igg', ...(st.taxon.gram === '-' && has('cmp') ? ['cmp' as const] : [])] : [];
  return (['igm', 'ige', ...(isVirus(t) || t === 'infected' ? ['ifn' as const] : [])] as NodeType[]).filter(has);
}
/** The same in a few words, and there too what does little to it. */
export function weakTo(t: PathogenType, nodes: NodeType[]): string {
  const good = weakness(t, nodes);
  if (!good.length) return '';
  return `weak to ${good.map((n) => (n === 'igg' ? 'IgG aimed at it' : CONFIG.nodes[n].short)).join(', ')}${nodes.includes('igg') && !good.includes('igg') ? ' (IgG does little)' : ''}`;
}

export function waveCardHtml(x: WaveCardIn): string {
  if (!(x.inWave ? '' : x.title) && !x.comingCount && !x.combos.length) return '';
  const many = `${x.comingCount} pathogen${x.comingCount === 1 ? '' : 's'}`;
  const weak = (t: PathogenType) => {
    const words = x.inWave || !x.nodes || !x.nodePic ? '' : weakTo(t, x.nodes);
    if (!words) return '';
    const fee = weakness(t, x.nodes!).includes('igg') ? x.borrow?.(t) ?? 0 : 0, said = esc(fee ? words.replace('IgG aimed at it', `IgG aimed at it (${fee} energy more to borrow its target)`) : words);
    return `<span class="weak" role="img" aria-label="${said}" title="${said}">${weakness(t, x.nodes!).map((n) => `${x.nodePic!(n)}${n === 'igg' && fee ? `<small>+${fee}</small>` : ''}`).join('')}</span>`;
  };
  const row = (a: Arrival) => {
    const st = CONFIG.pathogens[a.type], note = a.boss && !x.inWave ? x.bossNote?.(a.type) ?? '' : '';
    return `<li${a.boss ? ' class="boss"' : ''}>${x.pic(a.type, a.boss)}<span><b>${a.boss ? 'Boss' : `×${a.n}`}</b> ${esc(a.boss ? st.name : st.plural)}${a.boss && a.n > 1 ? ` ×${a.n}` : ''}${a.up && !a.when ? `<span class="vh"> up ${esc(a.up)}</span>` : ''}${a.when ? `<small class="when">${esc(a.when)}</small>` : ''}${a.capsules && !x.inWave ? `<small class="caps">${a.capsules} in capsules</small>` : ''}${note ? `<small>${esc(note)}</small>` : ''}</span>${weak(a.type)}</li>`;
  };
  const rows = x.coming ?? x.bosses ?? [], told = rows.some((a) => weak(a.type));
  const list = `${told ? '<p class="weakHead" aria-hidden="true">weak to</p>' : ''}${rows.length ? `<ul class="roster">${rows.map(row).join('')}</ul>` : ''}${x.coming || x.inWave ? '' : '<p class="hint small">What this wave brings is hidden: only the vessels it comes up are marked. Build for anything.</p>'}`;
  let combos = '';
  // capsules are coming: up which vessels, and what is ready there to open them (all but the one that takes viruses only)
  const caps = x.inWave ? [] : (x.capsules ?? []).map((v) => ({ v, by: x.combos.filter((c) => c.id !== 'antiviral' && c.where.includes(v)).map((c) => COMBOS[c.id].name), part: x.combos.some((c) => c.id !== 'antiviral' && c.part?.includes(v)) })), none = caps.some((c) => !c.by.length);
  const capsLine = caps.length ? `<p class="capsLine${none ? ' none' : ''}">Only a combination opens a capsule. ${caps.map((c) => `<b>${esc(x.vesselName(c.v))}</b>: ${c.by.length ? esc(c.by.join(', ')) : c.part ? 'a pair that misses some: build it close together, before the vessel divides' : 'none ready'}`).join('; ')}.</p>` : '';
  if (x.combos.length) {
    const ready = x.combos.filter((c) => c.ready).length;
    combos = `<details data-v="combos"${x.combosOpen || none ? ' open' : ''}><summary>Combinations: ${ready} of ${x.combos.length} ready</summary><ul class="combos">${x.combos.map((c) => {
      const C = COMBOS[c.id], where = c.ready ? `ready on the ${c.where.map((v) => esc(x.vesselName(v).toLowerCase())).join(', ')}` : c.part?.length ? `too far apart on the ${c.part.map((v) => esc(x.vesselName(v).toLowerCase())).join(', ')}` : 'not set up';
      return `<li class="${c.ready ? 'ready' : ''}"><i style="background:${C.color}"></i><div><b>${esc(C.name)}</b> <span class="pair">${esc(C.pair)}</span><small>${where}${c.fired ? ` · set off ${c.fired}×` : ''}</small></div></li>`;
    }).join('')}</ul></details>`;
  }
  return `<section class="card waveCard" aria-label="${x.inWave ? 'Still to come' : 'The next wave'}">${(x.inWave ? '' : x.title) || x.comingCount ? `<h3>${x.inWave ? 'Still to come' : esc(x.title)}${x.comingCount ? ` <span class="count">${many}</span>` : ''}</h3>` : ''}${!x.inWave && x.coming && x.hint ? `<p class="advice">${esc(x.hint)}</p>` : ''}${x.comingCount ? list : ''}${capsLine}${combos}</section>`;
}

/** One kind of node to build: its `cost` as this organ and the research have it, and `why` it cannot be paid for now. */
export interface KindRow { type: NodeType; name: string; title: string; cost: number; blurb: string; fresh: boolean; why: string }
/** The kinds to build from: each row picks its kind up, to be set down on a + (pressed again, it is put back).
 *  `picked`: the kind in hand. */
export function kindsHtml(rows: KindRow[], picked: NodeType | null, pic: (t: NodeType) => string): string {
  const list = rows.map((x) => `<li><button data-act="pickKind" data-type="${x.type}" class="kind${picked === x.type ? ' on' : ''}${x.why ? ' dear' : ''}" aria-pressed="${picked === x.type}" ${x.why ? 'aria-disabled="true"' : ''} title="${esc(x.why || x.blurb)}"><img alt="" src="${pic(x.type)}" width="34" height="26"><span><b>${esc(x.name)}</b> <i>${esc(x.title)}</i>${x.fresh ? ' <em class="newTag">new</em>' : ''}</span><span class="cost">${x.cost}</span></button></li>`).join('');
  return `<h3>Lymph nodes${picked ? ' <span class="count">now click a +</span>' : ''}</h3><ul class="kinds">${list}</ul>`;
}
/** The same kinds on a touch screen, where none can be pointed at first: each with a line on what it does, or on what
 *  stands in its way (that it costs more than the `energy` in hand, its price says). */
export function placeKindsHtml(rows: KindRow[], energy: number, pic: (t: NodeType) => string): string {
  return `<div class="types">${rows.map((x) => { const dear = x.cost > energy; return `<button data-act="build" data-type="${x.type}"${x.why ? ` disabled title="${esc(x.why)}"` : ''}><img alt="" src="${pic(x.type)}" width="44" height="34"><span><span class="cost${dear ? ' dear' : ''}">${x.cost}<span class="vh"> energy</span></span><b>${esc(x.name)}</b> <i>${esc(x.title)}</i>${x.fresh ? ' <em class="newTag">new</em>' : ''}<small>${esc(x.why && !dear ? x.why : x.blurb)}</small></span></button>`; }).join('')}</div>`;
}

/** What the last wave brought and took, by vessel: only where something got through, unless the wave was hidden (then
 *  nobody was told what came, and every vessel is listed). */
export function lastWaveHtml(log: { came: { entry: VesselId; type: PathogenType; n: number }[]; cost: Record<VesselId, number> } | null,
  x: { entries: VesselId[]; vessel: (v: VesselId) => string; kind: (t: PathogenType, n: number) => string; hidden: boolean }): string {
  const rows = !log ? '' : x.entries.map((e) => {
    const mine = log.came.filter((c) => c.entry === e), cost = log.cost[e] ?? 0;
    if (!mine.length || (!cost && !x.hidden)) return '';
    return `<li><b>${esc(x.vessel(e))}</b>: ${mine.map((c) => `${c.n} ${esc(x.kind(c.type, c.n))}`).join(', ')}${cost ? ` <span class="needs">· cost ${cost} health</span>` : ''}</li>`;
  }).join('');
  return rows ? `<section class="card"><h3>${x.hidden ? 'What the last wave brought' : 'What got through'}</h3><ul class="lastwave">${rows}</ul></section>` : '';
}

/** The card as a wave ends: how it went in two words, what it took and gave, and what was remarkable about it. A wave
 *  that let nothing through says so there, and not again below. `share`: the organ's health left; `still`: the figures
 *  stand as they are (reduced motion) instead of counting up; `news`: what the wave added to the Field Guide. */
export function waveEndHtml(w: WaveSummary, o: { share: number; beating: boolean; still: boolean; news?: string }): string {
  const perfect = w.loss === 0, close = !perfect && o.share < CONFIG.vitals.bands[3];
  const n = (x: number, sign = '') => `<b data-count="${x}" data-sign="${sign}">${sign}${o.still ? x : 0}</b>`, row = (name: string, x: string) => `<li>${name}</li><li>${x}</li>`;
  const tags = w.distinctions.filter((d) => !(perfect && d.id === 'flawless'));
  return `<div class="verdict${perfect ? ' perfect' : close ? ' close' : ''}">${perfect ? 'Perfect defence' : close ? (o.beating ? 'Still beating' : 'Still holding') : 'Infection contained'}</div><h4>Wave ${w.wave} cleared</h4>
    <ul>${row('Destroyed', n(w.kills))}${perfect ? '' : row('Organ damage', n(w.loss))}${w.mvp ? row('Most valuable', `<b>${esc(w.mvp)}</b>`) : ''}
    ${row('Energy', `${n(w.energy, '+')}${w.bonus ? ` and <b>+${w.bonus}</b> for distinctions` : ''}`)}${w.regrown ? row('Health regrown', n(w.regrown, '+')) : ''}</ul>
    ${tags.length ? `<div class="tags">${tags.map((d) => `<span title="${esc(d.why)}">${esc(d.name)}</span>`).join('')}</div>` : ''}<p class="news"${o.news ? '' : ' hidden'}>${guideLine(o.news)}</p>`;
}
/** What is new in the Field Guide, on the card of the wave or of the organ that brought it. */
export const guideLine = (news?: string) => (news ? `<b>New in the Field Guide:</b> ${esc(news)}.` : '');
