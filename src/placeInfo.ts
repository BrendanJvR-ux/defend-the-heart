// What the player is told of a place, a node and a vessel, in the rules' own numbers (src/placement.ts, src/sim.ts): the
// preview while a node is in hand, the lines on a node's card, the card of a vessel. Text only: main.ts and draw.ts show it.
import { CONFIG, igaHold, type SpecialKind, type NodeType, type VesselId } from './config';
import * as M from './level';
import * as P from './placement';
import { esc } from './text';
import { adaptation, antibodyBase, boostOf, boostersOf, buildCheck, holdOf, igdBoost, iggBuildCheck, moveCheck, moveCost, nodeCost, nodeLevel, nodeRange, roomCheck, waveHidden, type LymphNode, type State } from './sim';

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
}
/** The kinds that make each other stronger on one stretch, whichever is placed second. */
const PAIRS: [NodeType, NodeType, string][] = [['igg', 'cmp', 'its hits bite harder on what complement marks'], ['igm', 'cmp', 'together they open capsules'], ['iga', 'igm', 'what the IgA slows stays longer in reach'], ['iga', 'igg', 'what the IgA slows stays longer in reach'], ['iga', 'ige', 'what the IgA slows stays longer in reach']];

export const overloadLine = (p: number) => (p ? `${p >= 20 ? 'Severe vascular overload' : 'Vascular overload'}: +${p}% pathogens next wave.` : '');
/** A place, with a node of this kind in hand (`moving`: that node, being moved there). */
export function preview(s: State, site: M.Site, type: NodeType, moving?: LymphNode): Preview {
  const lines: Preview['lines'] = [], say = (text: string, tone: Tone | '' = '') => { lines.push({ text, tone }); };
  const cost = moving ? moveCost(s, moving) : nodeCost(s, type), e = M.entryOf(site.vessel), name = M.entryDef(e).name;
  const near = P.tooNear(s, site, moving), chk = moving ? moveCheck(s, moving.site, site.id) : type === 'igg' ? iggBuildCheck(s, site.id) : buildCheck(s, site.id, type);
  const crowd = P.crowdAt(s, site, moving), share = P.crowdShare(crowd);
  const done = (tone: Tone, partners: number[] = [], crowds: Preview['crowds'] = []): Preview => ({ share, crowd, site, ok: chk.ok, tone, cost, lines, text: lines.map((l) => l.text).join(' '), partners, crowds, ...(near ? { near: near.id } : {}) });
  if (!chk.ok) { say(roomCheck(s, site.id, moving).ok || near ? chk.reason : roomCheck(s, site.id, moving).reason, 'bad'); return done('bad'); }

  // what it brings on: more pathogens up this vessel, less from each node of a crowd
  const from = moving ? M.entryOf(moving.vessel) : undefined, was = P.projected(s)[e], will = P.projected(s, e, from)[e], before = moving ? P.crowdShare(P.crowdOf(s, moving)) : 1;
  let warn = false;
  if (will.pct > was.pct) {
    warn = true; say(overloadLine(will.pct), 'warn');
    if (will.more > was.more && !waveHidden(s)) say(`${moving ? 'Moving it here' : 'Placing this node'} will increase incoming pathogens from ${was.base + was.more} to ${will.base + will.more}.`, 'warn');
    else if (!will.base && !waveHidden(s)) say('None come up it in the next one, so nothing is added yet.');
  } else if (will.pct) { warn = true; say(`${name}: overloaded already (+${will.pct}% pathogens).`, 'warn'); }
  if (share < 1) { warn = true; say(`Local efficiency: ${before !== share && moving ? `${pct(before)} → ` : ''}${pct(share)}. ${crowd} nodes concentrated in this area.`, 'warn'); }
  const crowds = P.weakened(s, site, moving), low = Math.min(...crowds.map((x) => x.share)), first = CONFIG.placement.congestion.steps[0];
  if (crowds.length) { warn = true; say(`Too close together: ${crowds.length === 1 ? 'one node' : `${crowds.length} nodes`} near it would lose strength too, down to ${pct(low)}.`, 'warn'); }
  else if (crowd === first.from - 1) say(`One more this close and nodes here lose ${pct(1 - first.share)} strength.`);

  // what it gains: an IgD, a partner in reach, a special place
  const range = (n: { type: NodeType }) => CONFIG.nodes[n.type].range * (n.type === 'igd' ? 1 : s.perks.range ?? 1), reach = type === 'igd' ? CONFIG.nodes.igd.range : range({ type });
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
  say(`${name}: ${was.nodes === will.nodes ? '' : `${was.nodes} → `}${will.nodes} node${will.nodes === 1 ? '' : 's'}${will.pct ? '' : ', no overload'}.${share < 1 ? '' : ` Local efficiency: ${before < 1 ? `${pct(before)} → ` : ''}100%.`}`);
  if (type !== 'igd' && on.length) say(`Reaches ${on.length === 1 ? `the ${M.entryDef(on[0]).name.toLowerCase()} too` : `${on.length} more vessels`}.`);
  const shapes = new Set(P.stretches().filter((x) => { for (let at = x.from; at <= x.to; at += 20) if (M.dist(M.pointAt(M.VESSELS[x.vessel], at), site) <= reach) return true; return false; }).map((x) => x.kind));
  if (shapes.has('narrow')) say(`Narrow stretch in reach: slowing works ${pct(CONFIG.placement.narrow - 1)} better there.`);
  if (shapes.has('dilated')) say(`Wide stretch in reach: pathogens run ${pct(CONFIG.placement.dilated - 1)} faster there.`);
  const step = CONFIG.placement.overload.find((x) => x.from === will.nodes + 1);
  if (step) say(`One more node on it would bring +${step.pct}% pathogens.`);
  return done(warn ? 'warn' : lines.some((l) => l.tone === 'synergy') ? 'synergy' : 'good', [...partners], crowds);
}

export interface VesselFacts { name: string; nodes: number; incoming: number; pct: number; more: number; notes: string[] }
/** A vessel, as it enters the map: what stands on it, what comes up it, and what its shape does. */
export function vesselFacts(s: State, entry: VesselId): VesselFacts {
  const q = P.projected(s)[entry], notes: string[] = [], shapes = P.stretches().filter((x) => M.entryOf(x.vessel) === entry), C = CONFIG.placement;
  const step = C.overload.find((x) => x.from > q.nodes);
  if (step && step.from - q.nodes <= 2) notes.push(`${step.from - q.nodes === 1 ? 'One more node brings' : 'Two more nodes bring'} +${step.pct}% pathogens.`);
  if (shapes.some((x) => x.kind === 'narrow')) notes.push(`Narrow stretch: slowing works ${pct(C.narrow - 1)} better.`);
  if (shapes.some((x) => x.kind === 'dilated')) notes.push(`Wide stretch: pathogens run ${pct(C.dilated - 1)} faster.`);
  for (const t of s.troubles ?? []) if (t.vessel && M.entryOf(t.vessel) === entry && s.waveTime < t.to) notes.push(`${P.TROUBLE[t.kind].name}: nodes near it at ${pct(P.TROUBLE[t.kind].share)}.`);
  for (const x of P.specials()) if (M.entryOf(x.site.vessel) === entry) notes.push(`${P.SPECIAL[x.kind].name}: ${P.SPECIAL[x.kind].gain}.`);
  return { name: M.entryDef(entry).name, nodes: q.nodes, incoming: q.base + q.more, pct: q.pct, more: q.more, notes };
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
  add('Weakened by leaks', n.power ?? 1); add('Congestion', crowd); loss *= crowd;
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
  { organ: 'stomach', title: 'Inflamed vessels', body: `From wave ${C.inflamed.fromWave} a stretch of vessel can flare up during a wave: nodes in the red wash work at ${pct(C.inflamed.share)} for ${C.inflamed.lasts} s. A broken ring marks it ${C.inflamed.warn} s before. Keep strength in more than one place.` },
  { organ: 'lymphnode', title: 'A network of support', body: 'Interferon belongs where viruses come in, complement just before the nodes that hit hardest, and IgD between groups of them.', show: 'special' },
  { organ: 'skin', title: 'Many ways in', body: 'Pathogens break in all along these vessels. Cover each with a little rather than one with everything: jumping viruses leap past a crowd.' },
  { organ: 'knee', title: 'Hard to cover', body: 'The arteries run far apart: a bend, or a place with longer reach, makes one node do for two.' },
  { organ: 'eye', title: 'Everything at once', body: 'Bends, narrows, flare-ups and good places all meet here, and only your nodes and mast cells to use them.', show: 'special' },
];

/** The Field Guide's section on placing nodes. `pic`: a special place's picture. */
export function placingHtml(pic: (k: SpecialKind) => string): string {
  const row = (a: string, b: string) => `<li><span>${a}</span><b>${b}</b></li>`, O = C.overload, G = C.congestion.steps;
  return `<h3 class="defHead">Placing lymph nodes</h3><p class="sub">A node stands anywhere along a vessel's wall and fires at everything in its reach. Its vessel is the one it stands beside: both sides, and both branches of a fork, count as one.</p>
    <div class="placing"><section><h4>Vascular overload</h4><p>Nodes on one vessel, and the pathogens that come up it</p><ul class="facts">${row(`up to ${O[0].from - 1}`, 'as planned')}${row(`${O[0].from} to ${O[1].from - 1}`, `+${O[0].pct}%`)}${row(`${O[1].from} or more`, `+${O[1].pct}%`)}</ul><small>It is settled as a wave starts. Bosses are never added to, and the extra pay no energy.</small></section>
    <section><h4>Immune congestion</h4><p>Nodes close together, itself included, and how well each works</p><ul class="facts">${row(`up to ${G[0].from - 1}`, '100%')}${G.map((g, i) => row(i === G.length - 1 ? `${g.from} or more` : String(g.from), pct(g.share))).join('')}</ul><small>Damage for nodes that fire, the strength of their help for the others. An amber line under a node shows it.</small></section>
    <section><h4>The vessels</h4><ul class="facts">${row('Narrow stretch', `slowing +${pct(C.narrow - 1)}`)}${row('Wide stretch', `+${pct(C.dilated - 1)} speed`)}${row('Inflamed stretch', `nodes at ${pct(C.inflamed.share)}, ${C.inflamed.lasts} s`)}${row('Biofilm slime', `nodes at ${pct(C.biofilm.share)}, ${C.biofilm.lasts} s`)}${row('Cytokine storm', `crowds at ${pct(C.storm.share)}, ${C.storm.lasts} s`)}</ul><small>Beside the organ, below ${pct(C.lastStand.health)} of its health, nodes hit ${pct(C.lastStand.damage - 1)} harder. All together, nothing passing takes a node below ${pct(C.limits.floor)}.</small></section></div>
    <h4 class="specialsHead">Good places to stand <small>each helps the one node there</small></h4><ul class="key specials">${(Object.keys(P.SPECIAL) as SpecialKind[]).map((k) => `<li><img alt="" src="${pic(k)}" width="48" height="48"><span><b>${esc(P.SPECIAL[k].name)}</b><small>${esc(P.SPECIAL[k].gain)}</small></span></li>`).join('')}</ul>`;
}
