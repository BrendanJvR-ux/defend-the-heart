// The wave card at the head of the side panel: the wave that comes next, its name, its advice while there is still time
// to build, a picture of each pathogen in it with what it is weak to, and which immune combinations the build can set
// off and where (folded away). In a wave: what is still to arrive. The organ's health, its pulse and the immune
// activation are not here: the top bar and the rail of cells show them. Pure: main.ts gathers what it shows, this
// builds the markup, and it is tested.

import { CONFIG, type BacteriumType, type NodeType, type PathogenType, type VesselId } from './config';
import { COMBOS, COMBO_IDS, type ComboId } from './synergy';

/** Who is coming: each kind, how many, and whether it is a boss, in the order they first arrive. */
export interface Arrival { type: PathogenType; n: number; boss: boolean }
/** `settled`: in one fixed order instead, for a list that is read while the arrivals thin out. */
export function roster(spawns: { type: PathogenType }[], settled = false): Arrival[] {
  const m = new Map<PathogenType, Arrival>();
  for (const sp of spawns) {
    const a = m.get(sp.type) ?? { type: sp.type, n: 0, boss: !!CONFIG.pathogens[sp.type]?.boss };
    a.n++; m.set(sp.type, a);
  }
  const all = [...m.values()];
  if (!settled) return all;
  const at = Object.keys(CONFIG.pathogens);
  return all.sort((a, b) => at.indexOf(a.type) - at.indexOf(b.type));
}

/** What each combination needs: two kinds of node on the same vessel, or a node and a cell to send. */
const NEEDS: Record<ComboId, { node: NodeType; with: NodeType | 'mast' | 'neutrophil' | 'lymphocyte' }> = {
  cascade: { node: 'igg', with: 'cmp' },
  agglut: { node: 'igm', with: 'cmp' },
  degran: { node: 'ige', with: 'mast' },
  net: { node: 'iga', with: 'neutrophil' },
  antiviral: { node: 'ifn', with: 'lymphocyte' },
};

export interface ComboStatus { id: ComboId; ready: boolean; where: VesselId[]; fired: number }
/** Which combinations this build can set off, and on which vessels (nodes are given with their vessel's entry). Only
 *  those whose node kinds the player has met are listed. */
export function comboStatus(nodes: { type: NodeType; entry: VesselId }[], cells: string[], known: NodeType[], fired: Partial<Record<ComboId, number>>): ComboStatus[] {
  const out: ComboStatus[] = [];
  for (const id of COMBO_IDS) {
    const need = NEEDS[id], cellPair = need.with === 'mast' || need.with === 'neutrophil' || need.with === 'lymphocyte';
    if (!known.includes(need.node) || (!cellPair && !known.includes(need.with as NodeType))) continue;
    if (cellPair && !cells.includes(need.with)) continue;
    const at = new Set(nodes.filter((n) => n.type === need.node).map((n) => n.entry));
    const where = cellPair ? [...at] : [...at].filter((e) => nodes.some((n) => n.type === need.with && n.entry === e));
    out.push({ id, ready: where.length > 0, where, fired: fired[id] ?? 0 });
  }
  return out;
}

export interface WaveCardIn {
  /** The wave's name, and its advice (between waves only; not for a hidden wave). */ title: string; hint?: string;
  inWave: boolean;
  /** What is coming (null: kept hidden, only how many). */ coming: Arrival[] | null; comingCount: number;
  /** A hidden wave's bosses, which are always told. */ bosses?: Arrival[];
  combos: ComboStatus[]; combosOpen: boolean;
  vesselName: (v: VesselId) => string;
  /** A pathogen's picture (markup). */ pic: (t: PathogenType, boss: boolean) => string;
  /** What a boss does, in a line. */ bossNote?: (t: PathogenType) => string;
  /** The kinds of node the player has met (for what each coming pathogen is weak to; none said without it). */ nodes?: NodeType[];
  /** A node's picture (markup). */ nodePic?: (n: NodeType) => string;
}

const esc = (t: string) => t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

/** Bacteria that come here and that no IgG can aim at yet: said once, with each one's button to borrow it as a target. */
export function borrowHtml(missing: BacteriumType[], can: (b: BacteriumType) => boolean): string {
  if (!missing.length) return '';
  const names = missing.map((b) => `<i>${esc(CONFIG.pathogens[b].plural)}</i>`);
  return `<div class="notice borrow"><p>No IgG target for ${names.length > 1 ? `${names.slice(0, -1).join(', ')} or ${names[names.length - 1]}` : names[0]} here yet. Borrow it for this organ, ${CONFIG.borrowTargetEnergy} energy${names.length > 1 ? ' each' : ''}:</p>
    <div class="flist">${missing.map((b, i) => `<button data-act="borrow" data-target="${b}" ${can(b) ? '' : 'disabled'}>${names[i]}</button>`).join('')}</div></div>`;
}

/** Which nodes a coming pathogen falls to, of those the player has met: a bacterium to an IgG aimed at it (and a
 *  thin-walled one to complement's marks); IgG does a quarter to anything else, so the others are given.
 *  None for a boss (its own row says more), nor when there is nothing true to say yet. */
function weakness(t: PathogenType, nodes: NodeType[]): NodeType[] {
  const st = CONFIG.pathogens[t], has = (n: NodeType) => nodes.includes(n);
  if (st.boss) return [];
  if (st.taxon) return has('igg') ? ['igg', ...(st.taxon.gram === '-' && has('cmp') ? ['cmp' as const] : [])] : [];
  return (['igm', 'ige', 'ifn'] as NodeType[]).filter(has);
}
/** The same in a few words, and there too what does little to it. */
export function weakTo(t: PathogenType, nodes: NodeType[]): string {
  const good = weakness(t, nodes);
  if (!good.length) return '';
  return `weak to ${good.map((n) => (n === 'igg' ? 'IgG aimed at it' : CONFIG.nodes[n].short)).join(', ')}${nodes.includes('igg') && !good.includes('igg') ? ' (IgG does little)' : ''}`;
}

export function waveCardHtml(x: WaveCardIn): string {
  if (!x.title && !x.comingCount && !x.combos.length) return '';
  const many = `${x.comingCount} pathogen${x.comingCount === 1 ? '' : 's'}`;
  const weak = (t: PathogenType) => {
    const said = x.inWave || !x.nodes || !x.nodePic ? '' : esc(weakTo(t, x.nodes));
    return said && `<span class="weak" role="img" aria-label="${said}" title="${said}">${weakness(t, x.nodes!).map((n) => x.nodePic!(n)).join('')}</span>`;
  };
  const row = (a: Arrival) => {
    const st = CONFIG.pathogens[a.type], note = a.boss && !x.inWave ? x.bossNote?.(a.type) ?? '' : '';
    return `<li${a.boss ? ' class="boss"' : ''}>${x.pic(a.type, a.boss)}<span><b>${a.boss ? 'Boss' : `×${a.n}`}</b> ${esc(a.boss ? st.name : st.plural)}${a.boss && a.n > 1 ? ` ×${a.n}` : ''}${note ? `<small>${esc(note)}</small>` : ''}</span>${weak(a.type)}</li>`;
  };
  const rows = x.coming ?? x.bosses ?? [], told = rows.some((a) => weak(a.type));
  const list = `${told ? '<p class="weakHead" aria-hidden="true">weak to</p>' : ''}${rows.length ? `<ul class="roster">${rows.map(row).join('')}</ul>` : ''}${x.coming ? '' : '<p class="hint small">What this wave brings is hidden: only the vessels it comes up are marked. Build for anything.</p>'}`;
  let combos = '';
  if (x.combos.length) {
    const ready = x.combos.filter((c) => c.ready).length;
    combos = `<details data-v="combos"${x.combosOpen ? ' open' : ''}><summary>Combinations: ${ready} of ${x.combos.length} ready</summary><ul class="combos">${x.combos.map((c) => {
      const C = COMBOS[c.id], where = c.ready ? `ready on the ${c.where.map((v) => esc(x.vesselName(v).toLowerCase())).join(', ')}` : 'not set up';
      return `<li class="${c.ready ? 'ready' : ''}"><i style="background:${C.color}"></i><div><b>${esc(C.name)}</b> <span class="pair">${esc(C.pair)}</span><small>${where}${c.fired ? ` · set off ${c.fired}×` : ''}</small></div></li>`;
    }).join('')}</ul></details>`;
  }
  return `<section class="card waveCard" aria-label="${x.inWave ? 'Still to come' : 'The next wave'}"><h3>${x.inWave ? 'Still to come' : esc(x.title)}${x.comingCount ? ` <span class="count">${many}</span>` : ''}</h3>${!x.inWave && x.coming && x.hint ? `<p class="advice">${esc(x.hint)}</p>` : ''}${x.comingCount ? list : ''}${combos}</section>`;
}
