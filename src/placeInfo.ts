// What the player is told of a place, a node and a vessel, in the rules' own numbers (src/placement.ts, src/sim.ts): the
// preview while a node is in hand, the lines on a node's card, the card of a vessel. Text only: main.ts and draw.ts show it.
import { CONFIG, igaHold, type SpecialKind, type NodeType, type VesselId } from './config';
import * as M from './level';
import * as P from './placement';
import { esc } from './text';
import { adaptation, antibodyBase, boostOf, boostersOf, buildCheck, holdOf, igdBoost, iggBuildCheck, moveCheck, moveCost, nodeCost, nodeLevel, nodeRange, rangeAt, roomCheck, unguarded, waveHidden, type LymphNode, type State } from './sim';

const C = CONFIG.placement;
const pct = (k: number) => `${Math.round(k * 100)}%`, signed = (k: number) => `${k >= 1 ? '+' : '−'}${Math.round(Math.abs(k - 1) * 100)}%`;
const HURTS: NodeType[] = ['igm', 'igg', 'ige', 'ifn', 'cmp', 'iga'];
export type Tone = 'good' | 'warn' | 'bad' | 'synergy';
export interface Preview {
  site: M.Site; ok: boolean; tone: Tone; cost: number;
  /** What to say of it, most important first; `text`: all of it together. */
  lines: { text: string; tone: Tone | '' }[]; text: string;
  /** The nodes it would work with (ids), those it would crowd, and the one it stands too near. */
  partners: number[]; crowds: { id: number; share: number }[]; near?: number;
  /** The share of its strength it would have there, and how many would stand close together, itself counted. */
  share: number; crowd: number;
  /** How far it would reach from there (the circle drawn round it): what the node then has. */ reach: number;
  /** Its vessel, before and after: the nodes on it, its state, the more pathogens that brings, and the next wave's count
   *  up it (null where the wave is kept hidden, or none is set yet); `note`: what that means, in a line. */
  vessel: { entry: VesselId; name: string; nodes: [number, number]; state: [P.Inflammation, P.Inflammation]; pct: [number, number]; next: [number, number] | null; note: string };
  /** Local crowding, a different matter from the vessel's state: how many would stand close together, the share of
   *  its strength this node has before and after, and each neighbour it would weaken (null: none). */
  local: { crowd: number; share: [number, number]; others: { id: number; was: number; will: number }[] } | null;
}
/** The kinds that make each other stronger on one stretch, whichever is placed second. */
const PAIRS: [NodeType, NodeType, string][] = [['igg', 'cmp', 'its hits bite harder on what complement marks'], ['igm', 'cmp', 'together they open capsules'], ['iga', 'igm', 'what the IgA slows stays longer in reach'], ['iga', 'igg', 'what the IgA slows stays longer in reach'], ['iga', 'ige', 'what the IgA slows stays longer in reach']];

// ── Vessel inflammation, in words: a vessel's state for the nodes on it (the rules are src/placement.ts's) ──
/** `mark`: the sign that stands with the colour wherever the state is shown, so it is never told by colour alone. */
export const INFLAMMATION: Record<P.Inflammation, { name: string; mark: string; tone: Tone }> = {
  stable: { name: 'Stable', mark: '', tone: 'good' }, inflamed: { name: 'Inflamed', mark: '▲', tone: 'warn' }, severe: { name: 'Severely inflamed', mark: '▲▲', tone: 'bad' },
};
const stateOfPct = (p: number): P.Inflammation => (!p ? 'stable' : p >= C.overload[C.overload.length - 1].pct ? 'severe' : 'inflamed');
/** A vessel's state in a line, for the percentage it brings ('' where it is stable). */
export const inflameLine = (p: number) => (p ? `${INFLAMMATION[stateOfPct(p)].name}: +${p}% pathogens on this vessel.` : '');
/** What to say as a vessel passes from one state to another (null: it has not). */
export function crossing(from: P.Inflammation, to: P.Inflammation): { title: string; body: string; tone: Tone; state: P.Inflammation } | null {
  if (from === to) return null;
  const up = P.INFLAMMATIONS.indexOf(to) > P.INFLAMMATIONS.indexOf(from), [first, last] = [C.overload[0].pct, C.overload[C.overload.length - 1].pct];
  if (to === 'severe') return { title: 'Severe inflammation', body: `+${last}% pathogens on this vessel.`, tone: 'bad', state: to };
  if (to === 'inflamed') return up ? { title: 'Vessel inflamed', body: `+${first}% pathogens on this vessel.`, tone: 'warn', state: to } : { title: 'Inflammation reduced', body: `Pathogen load reduced to +${first}%.`, tone: 'good', state: to };
  return { title: 'Vessel stabilised', body: 'Normal pathogen load restored.', tone: 'good', state: to };
}
/** A place, with a node of this kind in hand (`moving`: that node, being moved there). */
export function preview(s: State, site: M.Site, type: NodeType, moving?: LymphNode): Preview {
  const lines: Preview['lines'] = [], say = (text: string, tone: Tone | '' = '') => { lines.push({ text, tone }); };
  const cost = moving ? moveCost(s, moving) : nodeCost(s, type), e = M.entryOf(site.vessel), name = M.entryDef(e).name;
  const near = P.tooNear(s, site, moving), chk = moving ? moveCheck(s, moving.site, site.id) : type === 'igg' ? iggBuildCheck(s, site.id) : buildCheck(s, site.id, type);
  const crowd = P.crowdAt(s, site, moving), share = P.crowdShare(crowd);
  // its vessel before and after, by the one calculation the wave itself is made with (src/placement.ts)
  const from = moving ? M.entryOf(moving.vessel) : undefined, was = P.projected(s)[e], will = P.projected(s, e, from)[e], before = moving ? P.crowdShare(P.crowdOf(s, moving)) : 1;
  const told = !waveHidden(s) && !(s.attack && !s.plan) && s.phase === 'prep', states: [P.Inflammation, P.Inflammation] = [P.inflammationOf(was.nodes), P.inflammationOf(will.nodes)];
  const note = will.pct > was.pct ? `${states[1] === 'severe' ? 'Severe inflammation increases the incoming pathogen load.' : 'Crowding attracts more pathogens.'}${told && !will.base ? ' None come up it in the next wave, so nothing is added yet.' : ''}`
    : will.pct < was.pct ? '' : will.pct ? `${INFLAMMATION[states[1]].name} already: one more node here changes nothing.` : '';
  const vessel: Preview['vessel'] = { entry: e, name, nodes: [was.nodes, will.nodes], state: states, pct: [was.pct, will.pct], next: told ? [was.base + was.more, will.base + will.more] : null, note };
  const crowds = P.weakened(s, site, moving), others = crowds.map((x) => ({ id: x.id, was: P.crowdShare(P.crowdOf(s, s.nodes.find((n) => n.id === x.id)!)), will: x.share }));
  const local: Preview['local'] = share < 1 || others.length ? { crowd, share: [before, share], others } : null;
  const done = (tone: Tone, partners: number[] = []): Preview => ({ share, crowd, site, ok: chk.ok, tone, cost, reach: rangeAt(s, type, site, moving), lines, text: lines.map((l) => l.text).join(' '), partners, crowds: chk.ok ? crowds : [], vessel, local: chk.ok ? local : null, ...(near ? { near: near.id } : {}) });
  if (!chk.ok) { say(roomCheck(s, site.id, moving).ok || near ? chk.reason : roomCheck(s, site.id, moving).reason, 'bad'); return done('bad'); }

  // what it brings on: more pathogens up this vessel, less from each node of a crowd. Two matters, told apart.
  let warn = false;
  if (will.pct > was.pct) {
    warn = true; say(inflameLine(will.pct), 'warn');
    if (will.more > was.more && told) say(`${moving ? 'Moving it here' : 'Placing this node'} will increase incoming pathogens from ${was.base + was.more} to ${will.base + will.more}.`, 'warn');
    else if (!will.base && told) say('None come up it in the next wave, so nothing is added yet.');
  } else if (will.pct) { warn = true; say(`${name}: ${INFLAMMATION[states[1]].name.toLowerCase()} already (+${will.pct}% pathogens).`, 'warn'); }
  if (share < 1) { warn = true; say(`Local efficiency: ${before !== share && moving ? `${pct(before)} → ` : ''}${pct(share)}. ${crowd} nodes concentrated in this area.`, 'warn'); }
  const low = Math.min(...crowds.map((x) => x.share)), first = CONFIG.placement.congestion.steps[0];
  if (crowds.length) { warn = true; say(`Too close together: ${crowds.length === 1 ? 'one node' : `${crowds.length} nodes`} near it would lose strength too, down to ${pct(low)}.`, 'warn'); }
  else if (crowd === first.from - 1) say(`One more this close and nodes here lose ${pct(1 - first.share)} strength.`);

  // what it gains: an IgD, a partner in reach, a special place
  const reach = rangeAt(s, type, site, moving);
  const d = (n: LymphNode) => M.dist(M.siteById(n.site), site), live = s.nodes.filter((n) => n !== moving && !n.off), partners = new Set<number>();
  if (type === 'igd') { const by = live.filter((n) => n.type !== 'igd' && d(n) <= reach); by.forEach((n) => partners.add(n.id)); if (by.length) say(`Lifts ${by.length} node${by.length === 1 ? '' : 's'} in its reach.`, 'synergy'); }
  else { const by = live.filter((n) => n.type === 'igd' && d(n) <= nodeRange(s, n)); if (by.length) { by.forEach((n) => partners.add(n.id)); say(`IgD support: +${pct(Math.min(CONFIG.evolve.igd.cap, by.reduce((k, n) => k + igdBoost(s, n), 0)))}.`, 'synergy'); } }
  for (const [a, b, why] of PAIRS) {
    const other = type === a ? b : type === b ? a : null, n = other && live.filter((x) => x.type === other && d(x) <= reach).sort((x, y) => d(x) - d(y))[0];
    if (n && !partners.has(n.id)) { partners.add(n.id); say(`With the ${CONFIG.nodes[n.type].short} beside it: ${why}.`, 'synergy'); break; }
  }
  const sp = P.specialAt(site), taken = sp && live.some((n) => P.specialOf(s, n) === sp && d(n) < P.minSpacing() * 2);
  if (sp && !taken) say(`${P.SPECIAL[sp].name}: ${P.SPECIAL[sp].gain}.`, 'synergy');

  // the vessel, and what shape of vessel it reaches
  const on = Object.keys(P.reached(site, reach)).filter((x) => x !== e);
  say(`${name}: ${was.nodes === will.nodes ? '' : `${was.nodes} → `}${will.nodes} node${will.nodes === 1 ? '' : 's'}${will.pct ? '' : ', stable'}.${share < 1 ? '' : ` Local efficiency: ${before < 1 ? `${pct(before)} → ` : ''}100%.`}`);
  if (type !== 'igd' && on.length) say(`Reaches ${on.length === 1 ? `the ${M.entryDef(on[0]).name.toLowerCase()} too` : `${on.length} more vessels`}.`);
  const shapes = new Set(P.stretches().filter((x) => { for (let at = x.from; at <= x.to; at += 20) if (M.dist(M.pointAt(M.VESSELS[x.vessel], at), site) <= reach) return true; return false; }).map((x) => x.kind));
  if (shapes.has('narrow')) say(`Narrow stretch in reach: slowing works ${pct(CONFIG.placement.narrow - 1)} better there.`);
  if (shapes.has('dilated')) say(`Wide stretch in reach: pathogens run ${pct(CONFIG.placement.dilated - 1)} faster there.`);
  const step = CONFIG.placement.overload.find((x) => x.from === will.nodes + 1);
  if (step) say(`One more node on it would bring +${step.pct}% pathogens.`);
  return done(warn ? 'warn' : lines.some((l) => l.tone === 'synergy') ? 'synergy' : 'good', [...partners]);
}

/** The preview as the slip beside the place shows it: the node and its price, its vessel before and after (load, state,
 *  the more pathogens that brings, the next wave's count), then local crowding under its own heading, then what it
 *  gains. `brief` (a small screen): only what changes or costs. `touch`: with its two buttons. */
export function previewHtml(p: Preview, o: { name: string; move?: boolean; brief?: boolean; touch?: boolean }): string {
  const head = `<h3>${o.move ? 'Move' : 'Place'} ${esc(o.name)} <b>${p.cost ? `${p.cost} energy` : 'free'}</b></h3>`;
  const buttons = o.touch ? `<div class="slipDo"><button data-slip="yes" class="primary" ${p.ok ? '' : 'disabled'}>${p.ok ? (o.move ? 'Move' : 'Place') : 'Not here'}</button><button data-slip="no">Cancel</button></div>` : '';
  if (!p.ok) return `${head}${p.lines.slice(0, 2).map((l) => `<p class="${l.tone}">${esc(l.text)}</p>`).join('')}${buttons}`;
  const v = p.vessel, row = (a: string, b: string, cls = '') => `<div${cls ? ` class="${cls}"` : ''}><dt>${a}</dt><dd>${b}</dd></div>`, arrow = <T,>(q: [T, T], f: (x: T) => string) => (q[0] === q[1] ? f(q[1]) : `${f(q[0])} → ${f(q[1])}`);
  const changes = v.state[0] !== v.state[1], tone = changes ? (P.INFLAMMATIONS.indexOf(v.state[1]) > P.INFLAMMATIONS.indexOf(v.state[0]) ? INFLAMMATION[v.state[1]].tone : 'good') : v.pct[1] ? 'warn' : '';
  const mark = (x: P.Inflammation) => `${INFLAMMATION[x].name}${INFLAMMATION[x].mark ? `<i class="inflMark ${x}" aria-hidden="true"></i>` : ''}`;
  const rows = [
    o.brief && !changes && !v.pct[1] ? '' : row('Vessel load', `${arrow(v.nodes, String)} node${v.nodes[1] === 1 ? '' : 's'}`),
    o.brief && !changes && !v.pct[1] ? '' : row('Vessel state', arrow(v.state, mark), tone),
    o.brief && !v.pct[0] && !v.pct[1] ? '' : row('Additional pathogens', v.pct[0] || v.pct[1] ? arrow(v.pct, (x) => (x ? `+${x}%` : 'none')) : 'none', tone),
    v.next && (v.next[0] || v.next[1]) && !(o.brief && v.next[0] === v.next[1]) ? row('Next wave', `${arrow(v.next, String)} pathogen${v.next[1] === 1 ? '' : 's'}`, v.next[1] > v.next[0] ? tone : '') : '',
    o.brief ? '' : row('Reach', String(Math.round(p.reach))),
  ].join('');
  const facts = `${rows ? `<dl class="slipFacts" aria-label="${esc(v.name)}">${rows}</dl>` : ''}${v.note ? `<p class="${tone || 'sub'}">${esc(v.note)}</p>` : ''}`;
  // local crowding: under its own name, never run together with the vessel's state
  const L = p.local, low = L && L.others.length ? Math.min(...L.others.map((x) => x.will)) : 1;
  const local = !L ? '' : `<div class="slipLocal"><h4>Local crowding</h4><p>${L.crowd} nodes within the affected area.</p>${L.share[1] < 1 ? `<p>Efficiency: ${pct(L.share[0])} → ${pct(L.share[1])}</p>` : ''}${L.others.length ? `<p>${L.others.length === 1 ? 'One node' : `${L.others.length} nodes`} near it: down to ${pct(low)}.</p>` : ''}${o.brief ? '' : '<p class="sub">Spread nodes further apart to restore their effectiveness.</p>'}</div>`;
  const said = new Set([inflameLine(v.pct[1])]), rest = p.lines.filter((l) => l.tone === 'synergy' || (l.tone === '' && /^(Reaches|Narrow|Wide|One more)/.test(l.text) && !said.has(l.text)));
  return `${head}${facts}${local}${rest.slice(0, o.brief ? 1 : 3).map((l) => `<p class="${l.tone}">${esc(l.text)}</p>`).join('')}${buttons}`;
}

export interface VesselFacts {
  name: string; state: P.Inflammation; nodes: number; pct: number;
  /** The next wave's ordinary pathogens up it as scheduled, how many more its state adds, and what comes in all. */
  base: number; more: number; incoming: number;
  /** Are the wave's counts kept from the player (a hidden wave, or one not drawn up yet)? Then only the percentage is told. */
  hidden: boolean;
  /** Its nodes that a crowd round them weakens. */ crowded: number;
  /** One line on what to do about it, and what else is to be known of the vessel. */ advice: string; notes: string[];
}
/** A vessel, as it enters the map: what stands on it, the state that puts it in, what comes up it, and what its shape does. */
export function vesselFacts(s: State, entry: VesselId): VesselFacts {
  const q = P.projected(s)[entry], notes: string[] = [], shapes = P.stretches().filter((x) => M.entryOf(x.vessel) === entry), C = CONFIG.placement;
  const state = P.inflammationOf(q.nodes), crowded = P.crowdedOn(s, entry), step = C.overload.find((x) => x.from > q.nodes), room = step ? step.from - 1 - q.nodes : 0;
  const hidden = waveHidden(s) || !!(s.attack && !s.plan) || s.phase !== 'prep', bare = s.phase === 'prep' && !hidden && unguarded(s).includes(entry);
  const advice = state === 'severe' ? `Severe: every wave brings ${q.pct}% more up it. Move or sell nodes down to ${C.overload[C.overload.length - 1].from - 1} to ease it, or to ${C.overload[0].from - 1} to settle it.`
    : state === 'inflamed' ? `Consider strengthening another vessel or evolving the nodes here rather than adding more: ${C.overload[0].from - 1} or fewer settle it${step ? `, and ${step.from} make it severe (+${step.pct}%)` : ''}.`
    : crowded ? `${crowded === 1 ? 'One node here is' : `${crowded} nodes here are`} crowded: spread them further apart to restore their strength.`
    : room === 0 && step ? `One more node here inflames it: +${step.pct}% pathogens up it every wave.`
    : !q.nodes ? (bare ? 'Nothing guards it, and the next wave comes up it.' : `No nodes stand on it. Room for ${room} before it inflames.`)
    : `Room for ${room} more node${room === 1 ? '' : 's'} before it inflames.`;
  if (shapes.some((x) => x.kind === 'narrow')) notes.push(`Narrow stretch: slowing works ${pct(C.narrow - 1)} better.`);
  if (shapes.some((x) => x.kind === 'dilated')) notes.push(`Wide stretch: pathogens run ${pct(C.dilated - 1)} faster.`);
  for (const t of s.troubles ?? []) if (t.vessel && M.entryOf(t.vessel) === entry && s.waveTime < t.to) notes.push(`${P.TROUBLE[t.kind].name}: nodes near it at ${pct(P.TROUBLE[t.kind].share)}.`);
  for (const x of P.specials()) if (M.entryOf(x.site.vessel) === entry) notes.push(`${P.SPECIAL[x.kind].name}: ${P.SPECIAL[x.kind].gain}.`);
  return { name: M.entryDef(entry).name, state, nodes: q.nodes, pct: q.pct, base: q.base, more: q.more, incoming: q.base + q.more, hidden, crowded, advice, notes };
}
/** A vessel's card, written out: its state in words and with its sign, then the figures, a recommendation, and its notes. */
export function vesselCardHtml(f: VesselFacts): string {
  const row = (a: string, b: string, cls = '') => `<li${cls ? ` class="${cls}"` : ''}><span>${a}</span><b>${b}</b></li>`, I = INFLAMMATION[f.state], cls = f.state === 'stable' ? '' : f.state === 'severe' ? 'bad' : 'warn';
  return `<h3>${esc(f.name)}</h3><p class="vesselState ${f.state}">${I.mark ? `<i class="inflMark ${f.state}" aria-hidden="true"></i>` : ''}<b>${I.name}</b>${f.pct ? ` <span>+${f.pct}% pathogens</span>` : ''}</p>
    <ul class="facts">${row('Lymph nodes', String(f.nodes))}${row('Pathogen increase', f.pct ? `+${f.pct}%` : 'none', cls)}${f.hidden ? '' : `${row('Base incoming', String(f.base))}${row('Actual incoming', f.more ? `${f.incoming} <small>(+${f.more})</small>` : String(f.incoming), f.more ? cls : '')}`}${row('Crowded nodes', f.crowded ? `${f.crowded} of ${f.nodes}` : 'none', f.crowded ? 'warn' : '')}</ul>
    <p class="advice">${esc(f.advice)}</p>${f.notes.map((x) => `<p class="sub">${esc(x)}</p>`).join('')}`;
}

// ── The next wave, vessel by vessel ──
export interface Forecast {
  /** Each vessel the wave comes up, or that is inflamed: what was due (bosses apart), what its state adds, what comes. */
  rows: { entry: VesselId; name: string; nodes: number; state: P.Inflammation; pct: number; base: number; more: number; bosses: number }[];
  /** Everything the wave starts with, counted once, and how much of it inflammation adds. */ total: number; more: number;
  /** Are the counts kept from the player? */ hidden: boolean;
}
/** What the coming wave brings up each vessel, by the same calculation the wave is made with as it starts. */
export function forecast(s: State): Forecast {
  const due = P.schedule.due?.(s) ?? [], q = P.projected(s), all = (e: VesselId) => due.filter((x) => M.entryOf(x.vessel) === e).length;
  const rows = M.ENTRY_IDS.filter((e) => all(e) || q[e].pct).map((e) => ({ entry: e, name: M.entryDef(e).name, nodes: q[e].nodes, state: P.inflammationOf(q[e].nodes), pct: q[e].pct, base: q[e].base, more: q[e].more, bosses: all(e) - q[e].base }));
  const more = rows.reduce((k, r) => k + r.more, 0);
  return { rows, total: due.length + more, more, hidden: waveHidden(s) || !!(s.attack && !s.plan) };
}
/** The forecast, written out for the panel: only while a vessel is inflamed (a stable defence has nothing to add). */
export function forecastHtml(f: Forecast): string {
  const hot = f.rows.filter((r) => r.state !== 'stable'); if (!hot.length) return '';
  const li = (r: Forecast['rows'][number]) => `<li class="${r.state}"><span><i class="inflMark ${r.state}" aria-hidden="true"></i>${esc(r.name)}<small>${INFLAMMATION[r.state].name} · ${r.nodes} nodes</small></span><b>${f.hidden ? `+${r.pct}%` : !r.base ? 'none due' : `${r.base} + ${r.more} = ${r.base + r.more}`}<small>${f.hidden ? 'inflammation' : `+${r.pct}% inflammation${r.bosses ? ', and a boss' : ''}`}</small></b></li>`;
  const foot = f.hidden ? '<p class="sub">This wave is hidden: the percentages apply to whatever it brings.</p>'
    : `<p class="flowTotal">Total incoming: ${f.total} pathogen${f.total === 1 ? '' : 's'} <small>${f.more ? `${f.more} additional due to inflammation: they pay no energy.` : 'None added this wave.'}</small></p>`;
  return `<section class="card flowCard${hot.some((r) => r.state === 'severe') ? ' severe' : ''}" aria-label="Vessel inflammation"><h3>Vessel inflammation</h3><ul class="facts">${hot.map(li).join('')}</ul>${foot}</section>`;
}

export interface Row { label: string; value: string; k: number }
const num = (v: number) => (v >= 10 ? String(Math.round(v * 10) / 10) : String(Math.round(v * 100) / 100));
/** Where a node's strength comes from, line by line: its own, each thing that adds to it or takes from it, and what it
 *  comes to. The lines multiply out to what the node does. Nothing where nothing changes it. */
export function strengthRows(s: State, n: LymphNode): Row[] {
  const rows: Row[] = [], add = (label: string, k: number) => { if (Math.abs(k - 1) > 1e-9) rows.push({ label, value: signed(k), k }); }, L = CONFIG.placement.limits;
  const helper = n.type === 'iga' || n.type === 'cmp' || n.type === 'igd', crowd = P.crowdShare(P.crowdOf(s, n));
  const hurts = HURTS.includes(n.type) && !helper;
  let gain = 1, loss = n.power ?? 1;
  if (hurts || n.type !== 'igd') {
    const boost = boostOf(s, n), place = P.specialOf(s, n) === 'reservoir' ? CONFIG.placement.special.reservoir.damage : 1, stand = P.placeBonus(s, n) / place;
    if (hurts) { gain = (1 + boost) * place * stand; add(boostersOf(s, n).length > 1 ? 'IgDs\' support' : 'IgD support', 1 + boost); add('Antibody reservoir', place); add('Organ in danger', stand); if (gain > L.bonus) add('Most that can add up', L.bonus / gain); }
    if (hurts) add('Immune adaptation', 1 - adaptation(s, n.type));
  }
  add('Weakened by leaks', n.power ?? 1); add('Local crowding', crowd); loss *= crowd;
  const seen = new Set<string>();
  for (const t of P.troublesOf(s, n)) if (!seen.has(t.kind)) { seen.add(t.kind); add(P.TROUBLE[t.kind].name, P.TROUBLE[t.kind].share); loss *= P.TROUBLE[t.kind].share; }
  const real = P.strengthOf(s, n); if (real > loss + 1e-9) add('Least it can fall to', real / loss);
  if (!rows.length) return [];
  const all = rows.reduce((k, x) => k * x.k, 1);
  if (hurts) { const base = antibodyBase(s, n); return [{ label: 'Base damage', value: num(base), k: base }, ...rows, { label: 'Effective damage', value: num(base * all), k: 1 }]; }
  // a helper: what it lends, slows or marks
  const what = n.type === 'igd' ? 'boost' : n.type === 'iga' ? 'slow' : 'marks', base = n.type === 'igd' ? CONFIG.evolve.igd.boost[nodeLevel(n) - 1] + (s.perks.igdBoost ?? 0) : n.type === 'iga' ? 1 - igaHold(nodeLevel(n), s.perks).to : 1;
  const now = n.type === 'igd' ? igdBoost(s, n) : base * holdOf(s, n);
  return [{ label: `Base ${what}`, value: pct(base), k: base }, ...rows, { label: `Effective ${what}`, value: pct(now), k: 1 }];
}

// ── What is taught of it ──
/** One lesson an organ, the first time it is played: short, about what is on that map. `show`: what it circles there. */
export const PLACE_LESSONS: { organ: string; title: string; body: string; show?: 'special' | 'narrow' | 'dilated' }[] = [
  { organ: 'lungs', title: 'One node, two vessels', body: 'A node fires at every vessel in its reach, so one placed between two guards both. Slowing works best upstream: put an IgA farther out than the nodes that hit hard.' },
  { organ: 'liver', title: 'Good places to stand', body: 'Some places by the walls help the one node that stands there. Try a node there to read what it gives. Support nodes do most in the middle of those they help.', show: 'special' },
  { organ: 'kidney', title: 'Bends and narrows', body: `Inside a tight bend a node reaches more of the vessel. In a narrow stretch slowing works ${pct(C.narrow - 1)} better.`, show: 'narrow' },
  { organ: 'spleen', title: 'Support without a crowd', body: `An IgD reaches far: keep it within reach of many nodes rather than right among them, and none is crowded. In a wide stretch pathogens run ${pct(C.dilated - 1)} faster.`, show: 'dilated' },
  { organ: 'marrow', title: 'Little room', body: 'Nodes on neighbouring vessels crowd each other too, and room runs out. A few evolved nodes, well placed, beat many.' },
  { organ: 'stomach', title: 'Flare-ups', body: `From wave ${C.inflamed.fromWave} a stretch of vessel can flare up during a wave: nodes in the red wash work at ${pct(C.inflamed.share)} for ${C.inflamed.lasts} s. A broken ring marks it ${C.inflamed.warn} s before. Keep strength in more than one place.` },
  { organ: 'lymphnode', title: 'A network of support', body: 'Interferon belongs where viruses come in, complement just before the nodes that hit hardest, and IgD between groups of them.', show: 'special' },
  { organ: 'skin', title: 'Many ways in', body: 'Pathogens break in all along these vessels. Cover each with a little rather than one with everything: jumping viruses leap past a crowd.' },
  { organ: 'knee', title: 'Hard to cover', body: 'The arteries run far apart: a bend, or a place with longer reach, makes one node do for two.' },
  { organ: 'eye', title: 'Everything at once', body: 'Bends, narrows, flare-ups and good places all meet here, and only your nodes and mast cells to use them.', show: 'special' },
];

/** The Field Guide's section on placing nodes. `pic`: a special place's picture. */
export function placingHtml(pic: (k: SpecialKind) => string): string {
  const row = (a: string, b: string) => `<li><span>${a}</span><b>${b}</b></li>`, O = C.overload, G = C.congestion.steps;
  return `<h3 class="defHead">Placing lymph nodes</h3><p class="sub">A node stands anywhere along a vessel's wall and fires at everything in its reach. Its vessel is the one it stands beside: both sides, and both branches of a fork, count as one.</p>
    <div class="placing"><section><h4>Vessel inflammation</h4><p>Lymph nodes on one vessel, and the pathogens that come up it</p><ul class="facts">${row(`up to ${O[0].from - 1} · ${INFLAMMATION.stable.name}`, 'as planned')}${row(`<i class="inflMark inflamed" aria-hidden="true"></i>${O[0].from} to ${O[1].from - 1} · ${INFLAMMATION.inflamed.name}`, `+${O[0].pct}%`)}${row(`<i class="inflMark severe" aria-hidden="true"></i>${O[1].from} or more · ${INFLAMMATION.severe.name}`, `+${O[1].pct}%`)}</ul><small>The +${O[1].pct}% stands in place of the +${O[0].pct}%: they are never added together. It is that vessel's alone, settled as a wave starts. Bosses are never added to, and the extra pay no energy. Evolving a node adds none; a broken node still counts until it is repaired, moved or sold. Click a vessel between waves to see how it stands.</small></section>
    <section><h4>Local crowding</h4><p>Nodes close together, itself included, and how well each works</p><ul class="facts">${row(`up to ${G[0].from - 1}`, '100%')}${G.map((g, i) => row(i === G.length - 1 ? `${g.from} or more` : String(g.from), pct(g.share))).join('')}</ul><small>A different matter from the vessel's state: it is about how near the nodes stand, whatever vessels they are on. Damage for nodes that fire, the strength of their help for the others. An amber line under a node shows it.</small></section>
    <section><h4>The vessels</h4><ul class="facts">${row('Narrow stretch', `slowing +${pct(C.narrow - 1)}`)}${row('Wide stretch', `+${pct(C.dilated - 1)} speed`)}${row('Flare-up', `nodes at ${pct(C.inflamed.share)}, ${C.inflamed.lasts} s`)}${row('Biofilm slime', `nodes at ${pct(C.biofilm.share)}, ${C.biofilm.lasts} s`)}${row('Cytokine storm', `crowds at ${pct(C.storm.share)}, ${C.storm.lasts} s`)}</ul><small>Beside the organ, below ${pct(C.lastStand.health)} of its health, nodes hit ${pct(C.lastStand.damage - 1)} harder. All together, nothing passing takes a node below ${pct(C.limits.floor)}.</small></section></div>
    <h4 class="specialsHead">Good places to stand <small>each helps the one node there</small></h4><ul class="key specials">${(Object.keys(P.SPECIAL) as SpecialKind[]).map((k) => `<li><img alt="" src="${pic(k)}" width="48" height="48"><span><b>${esc(P.SPECIAL[k].name)}</b><small>${esc(P.SPECIAL[k].gain)}</small></span></li>`).join('')}</ul>`;
}
