// The vitals card at the top of the side panel (Phase 1 of the brief: "animated patient vital signs, organ condition,
// upcoming wave preview, active synergies", in "expandable panels" so they don't crowd it): the organ's condition with
// a pulse that beats at its rate, its health, the immune activation and the kill combo; what is coming (the next
// wave between waves, what is still to arrive during one), folded away; and which immune combinations the build can
// set off and where, folded away too. Pure: main.ts gathers what it shows, this builds the markup, and it is tested.

import { CONFIG, type NodeType, type PathogenType, type VesselId } from './config';
import { COMBOS, COMBO_IDS, type ComboId } from './synergy';
import { BAND_NAMES, bandOf } from './vitals';

/** Who is coming: each kind, how many, and whether it is a boss, in the order they first arrive. */
export interface Arrival { type: PathogenType; n: number; boss: boolean }
export function roster(spawns: { type: PathogenType }[]): Arrival[] {
  const m = new Map<PathogenType, Arrival>();
  for (const sp of spawns) {
    const a = m.get(sp.type) ?? { type: sp.type, n: 0, boss: !!CONFIG.pathogens[sp.type]?.boss };
    a.n++; m.set(sp.type, a);
  }
  return [...m.values()];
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

export interface VitalsIn {
  hp: number; max: number;
  /** Beats a minute (none once failed). */ bpm: number;
  /** Immune activation, 0 to 100, and what it does now. */ act: number; actLevel: 'calm' | 'heightened' | 'storm';
  /** The kill combo now (shown in a wave from two). */ combo: number;
  inWave: boolean;
  /** What is coming (null: kept hidden, only how many). */ coming: Arrival[] | null; comingCount: number;
  combos: ComboStatus[];
  vesselName: (v: VesselId) => string;
  open: { coming: boolean; combos: boolean };
  /** The kinds of node the player has met (for what each coming pathogen is weak to; none said without it). */ nodes?: NodeType[];
}

const esc = (t: string) => t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const ACT_WORD = { calm: 'calm', heightened: 'heightened', storm: 'cytokine storm' };

/** What a coming pathogen is weak to, in a few words, naming only nodes the player has met: a bacterium falls to an
 *  IgG aimed at it (and a thin-walled one to complement's marks); IgG does a quarter to anything else, so the others
 *  are named. Nothing for a boss (its own card says more), nor when there is nothing true to say yet. */
export function weakTo(t: PathogenType, nodes: NodeType[]): string {
  const st = CONFIG.pathogens[t], has = (n: NodeType) => nodes.includes(n);
  if (st.boss) return '';
  if (st.taxon) {
    if (!has('igg')) return '';
    return `weak to IgG aimed at it${st.taxon.gram === '-' && has('cmp') ? ', Complement' : ''}`;
  }
  const good = (['igm', 'ige', 'ifn'] as NodeType[]).filter(has).map((n) => CONFIG.nodes[n].short);
  return good.length ? `weak to ${good.join(', ')}${has('igg') ? ' (IgG does little)' : ''}` : '';
}

export function vitalsHtml(x: VitalsIn): string {
  const frac = x.hp / Math.max(1, x.max), band = bandOf(frac), beat = x.bpm > 0 ? (60 / x.bpm).toFixed(2) : '0';
  const rows = [
    `<div class="vrow"><span>Health</span><span class="vbar vhp band-${band}"><i style="width:${Math.round(Math.max(0, Math.min(1, frac)) * 100)}%"></i></span><b>${Math.max(0, x.hp)}/${x.max}</b></div>`,
  ];
  // immune activation: in a wave, or while some is left over (between waves an empty "calm" meter only adds words)
  if (x.inWave || x.act > 0) rows.push(`<div class="vrow"><span>Immune</span><span class="vbar act act-${x.actLevel}"><i style="width:${Math.round(Math.max(0, Math.min(100, x.act)))}%"></i></span><b>${ACT_WORD[x.actLevel]}</b></div>`);
  if (x.inWave && x.combo >= 2) rows.push(`<div class="vrow"><span>Combo</span><b class="combo">×${x.combo}</b></div>`);
  let coming = '';
  if (x.comingCount > 0) {
    const list = x.coming ? `<ul class="roster">${x.coming.map((a) => `<li${a.boss ? ' class="boss"' : ''}><b>${a.boss ? 'Boss' : `×${a.n}`}</b> ${esc(a.boss ? CONFIG.pathogens[a.type].name : CONFIG.pathogens[a.type].plural)}${!x.inWave && x.nodes && weakTo(a.type, x.nodes) ? ` <small>${esc(weakTo(a.type, x.nodes))}</small>` : ''}</li>`).join('')}</ul>` : '<p class="hint small">What they are is hidden this wave: build for anything.</p>';
    coming = `<details data-v="coming"${x.open.coming ? ' open' : ''}><summary>${x.inWave ? 'Still to come' : 'Next wave'}: ${x.comingCount} pathogen${x.comingCount === 1 ? '' : 's'}</summary>${list}</details>`;
  }
  let combos = '';
  if (x.combos.length) {
    const ready = x.combos.filter((c) => c.ready).length;
    combos = `<details data-v="combos"${x.open.combos ? ' open' : ''}><summary>Combinations: ${ready} of ${x.combos.length} ready</summary><ul class="combos">${x.combos.map((c) => {
      const C = COMBOS[c.id], where = c.ready ? `ready on the ${c.where.map((v) => esc(x.vesselName(v).toLowerCase())).join(', ')}` : 'not set up';
      return `<li class="${c.ready ? 'ready' : ''}"><i style="background:${C.color}"></i><div><b>${esc(C.name)}</b> <span class="pair">${esc(C.pair)}</span><small>${where}${c.fired ? ` · set off ${c.fired}×` : ''}</small></div></li>`;
    }).join('')}</ul></details>`;
  }
  return `<section class="card vitalsCard" aria-label="Vitals"><h3><span class="pulse${x.bpm > 0 ? '' : ' flat'}" style="--beat:${beat}s" aria-hidden="true"></span>${esc(BAND_NAMES[band])}<span class="bpm">${x.bpm > 0 ? `${x.bpm} a min` : 'no pulse'}</span></h3>${rows.join('')}${coming}${combos}</section>`;
}
