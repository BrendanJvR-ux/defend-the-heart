// Attack mode's pages: the organ picker, the attack planner, the panel while it plays out, and the result.
// HTML only; main.ts wires the buttons (data-menu in the menu, data-act on the panel and the result screen).
import { CONFIG, LEVELS, BACTERIA, describeBug, type PathogenType } from './config';
import { organBacteria } from './career';
import { ATTACK, attackTypesFor, attackBudget, attackVessels, checkPlan, groupCost, isBoss, pathogenCost, perVessel, room, matchScore, matchWinner, matchRound, learntKinds, swarmOf, arrivalOf, type AttackGroup, type AttackMatch } from './attack';
import { aliveCells, type State } from './sim';
import { VESSELS, entryOf } from './level';
import { esc } from './text';

export interface AttackDraft { level: number; groups: AttackGroup[] }
const organName = (i: number) => LEVELS[i].title.replace(/^The /, '');

/** A first plan for an organ: ten S. aureus up its first vessel. */
export const freshDraft = (level: number): AttackDraft => ({ level, groups: [{ type: 'saureus', vessel: attackVessels(level)[0].id, count: 10, delay: 0 }] });

/** The most of this group's kind the budget still allows, the rest of the plan as it is. */
export function maxCount(d: AttackDraft, i: number): number {
  const g = d.groups[i], others = d.groups.reduce((a, x, k) => a + (k === i ? 0 : groupCost(x)), 0);
  const cap = isBoss(g.type) ? 1 : ATTACK.maxCount;
  // the vessel's room left once the other groups up it are counted
  const space = Math.floor((ATTACK.maxPerVessel - perVessel(d.groups.filter((_, k) => k !== i), g.vessel)) / room(g.type));
  return Math.max(1, Math.min(cap, space, Math.floor((attackBudget(d.level) - others) / pathogenCost(g.type))));
}

export function organPickerHtml(): string {
  return `<h2>Attack mode</h2><p class="kicker">You are the infection</p>
    <p class="sub">Choose an organ to attack: a match is the best of ${ATTACK.rounds} attacks. Its defender builds lymph nodes with all its energy, without seeing your plan, then sends its one white cell as your pathogens come; it is slow to decide where, so arrivals up two vessels at once stretch it. After each attack it reinforces the vessels you came up and aims IgG at the bacteria you sent. Bring the organ's health to 0 to win an attack; win two to take the organ. Nothing here touches your career, its saves or its gold.</p>
    <div class="menuButtons attackOrgans">${LEVELS.map((l, i) => `<button data-menu="attackPick" data-level="${i}">${i + 1}. ${esc(organName(i))}<small>${l.hp} health · ${l.map.vessels.length} vessels · budget ${attackBudget(i)}</small></button>`).join('')}</div>
    <p><button data-menu="back">Back</button></p>`;
}

const typeLabel = (t: PathogenType) => `${CONFIG.pathogens[t].taxon ? CONFIG.pathogens[t].plural : CONFIG.pathogens[t].name} · ${pathogenCost(t)}`;
function typeSelect(g: AttackGroup, i: number, bossTaken: boolean, level: number): string {
  const opt = (t: PathogenType) => `<option value="${t}" ${t === g.type ? 'selected' : ''} ${isBoss(t) && bossTaken && !isBoss(g.type) ? 'disabled' : ''}>${esc(typeLabel(t))}</option>`;
  const can = attackTypesFor(level), viruses = can.filter((t) => !isBoss(t) && !CONFIG.pathogens[t].taxon), bosses = can.filter(isBoss), bacteria = BACTERIA.filter((b) => can.includes(b));
  return `<select data-ag="type" data-i="${i}" aria-label="Pathogen for group ${i + 1}"><optgroup label="Bacteria">${bacteria.map(opt).join('')}</optgroup><optgroup label="Viruses">${viruses.map(opt).join('')}</optgroup><optgroup label="Bosses (one, alone)">${bosses.map(opt).join('')}</optgroup></select>`;
}
/** One line on what a kind of pathogen is like, from its stats. */
function statLine(t: PathogenType): string {
  const st = CONFIG.pathogens[t];
  const tricks = [st.infects ? 'infects white cells' : '', st.jumps ? 'jumps vessel' : '', st.lodges ? 'lodges' : '', st.slowImmune ? 'IgA can\'t slow it' : ''].filter(Boolean);
  const hp = Math.round(st.hp * (st.boss ? CONFIG.bossEveryVessel.hpShare : 1));
  return `${hp} health · speed ${st.speed} · ${Math.round(st.heartDamage * (st.boss ? CONFIG.bossEveryVessel.hpShare : 1))} damage${describeBug(t) ? ` · ${describeBug(t)}` : ''}${tricks.length ? ` · ${tricks.join(', ')}` : ''}`;
}

/** The match so far: which attack this is, the score, and where the defender has learnt to look. */
export function matchLine(m: AttackMatch): string {
  const { attacker, defender } = matchScore(m), w = matchWinner(m);
  const top = Object.entries(m.seen).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([v]) => attackVessels(m.level).find((x) => x.id === v)?.name.toLowerCase() ?? v);
  const head = w ? `Match over: ${w === 'attacker' ? 'you took the organ' : 'the organ held'}, ${attacker}–${defender}` : `Attack ${matchRound(m)} of ${ATTACK.rounds} · you ${attacker}, the defender ${defender}`;
  const kinds = learntKinds(m.level, m.kinds).map((t) => CONFIG.pathogens[t].plural);
  const learnt = !w && top.length ? `<small>The defender has seen your attacks: it is building more on the ${esc(top.join(' and the '))}${kinds.length ? `, and aiming IgG at ${esc(kinds.join(' and '))}` : ''}.</small>` : '';
  return `<p class="matchLine"><b>${head}</b>${learnt}</p>`;
}

/** A virus group's swarm boost, or how many more would make it a swarm. */
function swarmNote(g: AttackGroup): string {
  if (CONFIG.pathogens[g.type].taxon || isBoss(g.type)) return '';
  const sw = swarmOf(g);
  return sw ? ` · <b>swarm: ${Math.round((sw.speed - 1) * 100)}% faster, shrugs off ${Math.round(sw.guard * 100)}% of each hit</b>` : ` · ${ATTACK.swarm.from - g.count} more make a swarm (faster and tougher)`;
}

/** A word on timing: which groups up different vessels arrive together, the defender being slow to switch. */
function timingNote(d: AttackDraft): string {
  const lead = new Map<string, number>();
  for (const g of d.groups) lead.set(g.vessel, Math.min(lead.get(g.vessel) ?? Infinity, arrivalOf(d.level, g)));
  const ts = [...lead.values()].sort((a, b) => a - b);
  if (ts.length < 2) return `<p class="hint small">Arrival times leave out IgA and the organ's own flow. The defender has one white cell a wave, and takes ${ATTACK.switchDelay} s to decide where to send it: groups reaching the organ together up different vessels stretch it.</p>`;
  const close = ts.some((t, i) => i > 0 && t - ts[i - 1] <= ATTACK.switchDelay);
  return `<p class="hint small">${close ? `<b>Timed:</b> two or more vessels' leaders arrive within ${ATTACK.switchDelay} s of each other, faster than the defender can answer.` : `Your vessels' leaders arrive more than ${ATTACK.switchDelay} s apart: the defender has time to answer each. Change the delays to bring them together.`}</p>`;
}

/** One group's controls: pathogen, vessel, how many, when; its arrival, cost and what it is like. */
function groupRow(d: AttackDraft, i: number): string {
  const g = d.groups[i], vs = attackVessels(d.level), bossTaken = d.groups.some((x) => isBoss(x.type));
  return `<li class="agroup">
      <div class="agTop">${typeSelect(g, i, bossTaken, d.level)}
        <select data-ag="vessel" data-i="${i}" aria-label="Vessel for group ${i + 1}">${vs.map((v) => `<option value="${v.id}" ${v.id === g.vessel ? 'selected' : ''}>${esc(v.name)}</option>`).join('')}</select>
        <button data-menu="agRemove" data-i="${i}" class="x" aria-label="Remove group ${i + 1}">×</button></div>
      <div class="agBottom">
        <span class="stepper" aria-label="How many"><button data-menu="agStep" data-i="${i}" data-f="count" data-d="-1" ${g.count > 1 ? '' : 'disabled'} aria-label="One fewer">−</button><b>${g.count}</b><button data-menu="agStep" data-i="${i}" data-f="count" data-d="1" ${g.count < maxCount(d, i) ? '' : 'disabled'} aria-label="One more">+</button><button data-menu="agMax" data-i="${i}" class="small" ${g.count < maxCount(d, i) ? '' : 'disabled'}>Max</button></span>
        <span class="stepper" aria-label="Send delay"><small>after</small><button data-menu="agStep" data-i="${i}" data-f="delay" data-d="-2" ${g.delay > 0 ? '' : 'disabled'} aria-label="Send sooner">−</button><b>${g.delay} s</b><button data-menu="agStep" data-i="${i}" data-f="delay" data-d="2" ${g.delay < ATTACK.maxDelay ? '' : 'disabled'} aria-label="Send later">+</button></span>
        <span class="agArrive" title="When the first of them reaches the organ, if nothing slows it">arrives ≈ ${Math.round(arrivalOf(d.level, g))} s</span><span class="agCost">${groupCost(g)}</span></div>
      <small class="agInfo">${esc(statLine(g.type))}${swarmNote(g)}</small></li>`;
}

const budgetBar = (d: AttackDraft) => {
  const chk = checkPlan(d.level, d.groups), pct = Math.min(100, (chk.cost / chk.budget) * 100);
  return `<p class="budget ${chk.cost > chk.budget ? 'over' : ''}"><span><b>${chk.cost}</b> of ${chk.budget} spent</span><span class="bar"><i style="width:${pct}%"></i></span></p>`;
};

/** The pop-up beside a vessel tapped while planning: what is going up it, and what more can be sent. */
export function vesselPopHtml(d: AttackDraft, entry: string): string {
  const v = attackVessels(d.level).find((x) => x.id === entry)!, chk = checkPlan(d.level, d.groups);
  const mine = d.groups.map((g, i) => [g, i] as const).filter(([g]) => g.vessel === entry);
  const roomUsed = perVessel(d.groups, entry), full = roomUsed >= ATTACK.maxPerVessel;
  const canAdd = d.groups.length < ATTACK.maxGroups && chk.cost < chk.budget && !full;
  return `<button class="x" data-act="close" aria-label="Close">×</button><h3>Up the ${esc(v.name.toLowerCase())}</h3>
    <p class="sub">${roomUsed} of ${ATTACK.maxPerVessel} places used (a virus takes half) · ${chk.budget - chk.cost} of ${chk.budget} budget left</p>
    ${mine.length ? `<ol class="attackGroups">${mine.map(([, i]) => groupRow(d, i)).join('')}</ol>` : '<p class="hint small">Nothing is coming up this vessel yet.</p>'}
    <p class="agAdds">${canAdd ? `<button data-menu="agAdd" data-vessel="${esc(entry)}" data-type="saureus">+ Bacteria</button><button data-menu="agAdd" data-vessel="${esc(entry)}" data-type="virus">+ Viruses</button>${d.groups.some((g) => isBoss(g.type)) ? '' : `<button data-menu="agAdd" data-vessel="${esc(entry)}" data-type="boss">+ A boss</button>`}` : `<small>${full ? 'This vessel is full.' : d.groups.length >= ATTACK.maxGroups ? `At most ${ATTACK.maxGroups} groups.` : 'The budget is spent.'}</small>`}</p>`;
}

/** The side panel while planning on the map: the match, the budget, the groups (tap one to open its vessel), timing
 *  and the launch. */
export function planPanelHtml(d: AttackDraft, m: AttackMatch): string {
  const L = LEVELS[d.level], chk = checkPlan(d.level, d.groups), vs = attackVessels(d.level);
  const name = (id: string) => vs.find((v) => v.id === id)?.name.toLowerCase() ?? id;
  const list = d.groups.map((g, i) => {
    const sw = swarmOf(g);
    return `<li><button data-menu="planOpen" data-vessel="${esc(g.vessel)}" class="planGroup"><b>${g.count} × ${esc(CONFIG.pathogens[g.type].taxon ? CONFIG.pathogens[g.type].plural : CONFIG.pathogens[g.type].name)}</b>${sw ? ' <i class="swarmTag">swarm</i>' : ''}<small>${esc(name(g.vessel))} · after ${g.delay} s · arrives ≈ ${Math.round(arrivalOf(d.level, g))} s · ${groupCost(g)}</small></button><button data-menu="agRemove" data-i="${i}" class="x" aria-label="Remove group ${i + 1}">×</button></li>`;
  }).join('');
  return `<h2><small>Attack mode</small>Attack the ${esc(organName(d.level).toLowerCase())}</h2>
    ${matchLine(m)}
    <section class="card"><p class="hint small"><b>Tap a vessel on the map</b> to send pathogens up it. The defender has ${L.startEnergy} energy for lymph nodes, ${L.cells} white cell${L.cells === 1 ? '' : 's'} and ${L.hp} health; it builds when you launch, without seeing your plan.</p>
    ${budgetBar(d)}
    ${d.groups.length ? `<ol class="planList">${list}</ol>` : '<p class="hint small">No groups yet.</p>'}
    ${d.groups.length ? timingNote(d) : ''}
    ${chk.ok ? '' : `<p class="needs small">${esc(chk.reason)}</p>`}</section>
    <div class="flist"><button data-menu="attackLaunch" class="primary" ${chk.ok ? '' : 'disabled'}>${matchWinner(m) ? 'Launch a new match' : `Launch attack ${matchRound(m)} of ${ATTACK.rounds}`}</button><button data-menu="attack">Another organ</button></div>`;
}

/** The panel while an attack plays out: how much is still to come, what the defender is doing. */
export function attackPanelHtml(s: State, d: AttackDraft, m: AttackMatch): string {
  const L = LEVELS[s.level], waiting = s.spawns.length, live = s.pathogens.filter((p) => p.hp > 0).length;
  const sent = d.groups.reduce((a, g) => a + g.count, 0);
  const out = aliveCells(s).map((c) => esc((VESSELS[c.vessel]?.name ?? c.vessel).toLowerCase()));
  const byEntry = attackVessels(s.level).map((v) => [v.name, s.pathogens.filter((p) => p.hp > 0 && entryOf(p.vessel) === v.id).length] as const).filter(([, n]) => n);
  return `<h2><small>Attack mode</small>Attacking the ${esc(organName(s.level).toLowerCase())}</h2>
    ${matchLine(m)}
    <section class="card"><h3>Your attack <span class="count">${sent} sent</span></h3>
      <p class="hint small">${waiting ? `${waiting} still to enter · ` : ''}${live} in the vessels · ${s.killed} destroyed</p>
      ${byEntry.length ? `<p class="hint small">${byEntry.map(([n, k]) => `${esc(n)}: ${k}`).join(' · ')}</p>` : ''}</section>
    <section class="card"><h3>The defender <span class="count">${s.heartHp}/${L.hp} health</span></h3>
      <p class="hint small">${s.nodes.length} lymph nodes · ${s.stock.white} white cell${s.stock.white === 1 ? '' : 's'} waiting</p>
      <p class="hint small">${out.length ? `A white cell is out on the ${out.join(' and the ')}.` : 'No white cell out yet.'}</p></section>
    <div class="flist"><button data-act="attackReplan">${s.phase === 'combat' ? 'Give up this attack<small>it counts as held</small>' : 'Re-plan'}</button><button data-act="attackOrgans">Another organ</button></div>`;
}

/** One thing to try next, for what went wrong this time. */
function nextTry(s: State, d: AttackDraft, m: AttackMatch): string {
  if (s.infections) return 'the hijackers took white cells: send more of them first, and something tough right behind.';
  const small = d.groups.find((g) => !CONFIG.pathogens[g.type].taxon && !isBoss(g.type) && g.count < ATTACK.swarm.from);
  if (small) return `put your viruses in groups of ${ATTACK.swarm.from} or more: a swarm is faster and shrugs off part of every hit.`;
  const lead = new Map<string, number>();
  for (const g of d.groups) lead.set(g.vessel, Math.min(lead.get(g.vessel) ?? Infinity, arrivalOf(d.level, g)));
  const ts = [...lead.values()].sort((a, b) => a - b);
  if (ts.length < 2 || !ts.some((t, i) => i > 0 && t - ts[i - 1] <= ATTACK.switchDelay)) return 'send groups up two or more vessels timed to arrive together (the planner shows when): the defender is slow to decide where its white cell goes.';
  const aimed = new Set<PathogenType>(['saureus', ...organBacteria(d.level), ...learntKinds(d.level, m.kinds)]);
  if (d.groups.some((g) => aimed.has(g.type))) return 'send bacteria it is not aiming at: an IgG aimed at a kind hits it three times as hard.';
  return 'come up the vessels it has not learnt to watch, and mass your toughest there.';
}

/** The result: the organ fell, or held, and a word on why. */
export function attackResultHtml(s: State, d: AttackDraft, won: boolean, m: AttackMatch): string {
  const L = LEVELS[s.level], org = organName(s.level).toLowerCase(), cost = d.groups.reduce((a, g) => a + groupCost(g), 0);
  const leaks = Object.entries(s.leaks.byVessel).sort((a, b) => b[1] - a[1]);
  const top = leaks[0] ? `Most damage came up the ${esc(attackVessels(s.level).find((v) => v.id === leaks[0][0])?.name.toLowerCase() ?? leaks[0][0])}.` : 'Nothing reached it.';
  const tip = won ? '' : `<p class="tip"><b>Try:</b> ${esc(nextTry(s, d, m))}</p>`;
  return `<div class="plate"><p class="kicker">Attack mode · ${cost} of ${attackBudget(s.level)} spent</p>
    <h2>${won ? `The ${esc(org)} has fallen` : `The ${esc(org)} held`}</h2>${matchLine(m)}
    <p>${won ? `Your attack brought its ${L.hp} health to 0 in ${Math.round(s.waveTime)} s.` : `It kept ${s.heartHp} of ${L.hp} health; ${s.killed} of your pathogens were destroyed.`} ${top}${s.infections ? ` ${s.infections} white cell${s.infections === 1 ? ' was' : 's were'} infected.` : ''}</p>${tip}
    ${matchWinner(m) ? '<button data-act="attackNewMatch" class="primary">A new match</button>' : `<button data-act="attackReplan" class="primary">Plan attack ${matchRound(m)} of ${ATTACK.rounds}</button>`} <button data-act="attackOrgans">Another organ</button></div>`;
}
