// Duels' pages: the Duels page, the organ pickers, the attack planner (mutation cards, infection held back), the panel
// while an attack plays out (pressure, infection, reinforcements, abilities), a defender's duel card, shared codes and
// the results. HTML only; main.ts wires the buttons (data-menu in the menu, data-act on the panel and result screens).
import { CONFIG, LEVELS, BACTERIA, describeBug, type PathogenType } from './config';
import { organBacteria } from './career';
import { ABILITIES, ABILITY_IDS, DUEL_KINDS, LIVE_ROOM, MUTATIONS, PASSIVE_MUTATIONS, abilityCheck, abilityStats, nextMove, matchOffer, pressureOf, reinforceCheck, liveTypesFor, squadCost, squadOf, reserveCap, type DuelRecord, type DuelCode, type Outbreak, ATTACK, attackTypesFor, attackBudget, attackVessels, checkPlan, groupCost, isBoss, pathogenCost, perVessel, room, matchScore, matchWinner, matchRound, learntKinds, swarmOf, arrivalOf, nextCards, type AttackGroup, type AttackMatch } from './attack';
import { aliveCells, type State } from './sim';
import { VESSELS, entryOf } from './level';
import { esc, destroyed } from './text';
import { timeline } from './attackPreview';
import { presetPlans } from './attackPresets';
import { ATTACK_COMBOS, ATTACK_COMBO_IDS } from './attackCombos';
import { icon } from './icons';
/** A pathogen's picture (none outside a page, as in the tests). */
const pic = (t: PathogenType, size = 26) => (typeof document === 'undefined' ? '' : icon(t, size));

export interface AttackDraft { level: number; groups: AttackGroup[] }
const organName = (i: number) => LEVELS[i].title.replace(/^The /, '');

/** A first plan for an organ: S. aureus up its first vessel, using about half the budget (the rest to spend). */
export const freshDraft = (level: number): AttackDraft => ({ level, groups: [{ type: 'saureus', vessel: attackVessels(level)[0].id, count: Math.max(1, Math.min(10, Math.floor((attackBudget(level) * 0.5) / pathogenCost('saureus')))), delay: 0 }] });

/** The most of this group's kind the budget still allows, the rest of the plan as it is. */
export function maxCount(d: AttackDraft, i: number): number {
  const g = d.groups[i], others = d.groups.reduce((a, x, k) => a + (k === i ? 0 : groupCost(x)), 0);
  const cap = isBoss(g.type) ? 1 : ATTACK.maxCount;
  // the vessel's room left once the other groups up it are counted
  const space = Math.floor((ATTACK.maxPerVessel - perVessel(d.groups.filter((_, k) => k !== i), g.vessel)) / room(g.type));
  return Math.max(1, Math.min(cap, space, Math.floor((attackBudget(d.level) - others) / pathogenCost(g.type))));
}

export type PickFor = 'attack' | 'defend' | 'buildDefence' | 'buildOutbreak';
const PICK: Record<PickFor, { title: string; kicker: string; text: string; points?: string[] }> = {
  attack: { title: 'Attack an organ', kicker: 'You are the infection', text: `Choose an organ. A match is the best of ${ATTACK.rounds} attacks against the AI's defence, which learns from each.`,
    points: ['Plan which pathogens go up which vessels, and when: the map plays your plan back before you launch.', 'Groups arriving up two vessels at once stretch the defender: it is slow to decide where its white cell goes.', 'Hold some infection back to send squads and use abilities during the attack.'] },
  defend: { title: 'Hold an organ', kicker: 'Against the AI\'s outbreak', text: 'Build a defence with the organ\'s standard energy, then hold it through one wave of the AI\'s outbreak. The AI sees your defence when the wave starts and strikes where it is thinnest, with a mutation, infection held back for squads during the wave, and abilities.' },
  buildDefence: { title: 'Break my defence', kicker: 'Build a defence to share', text: 'Build a defence on an organ with its standard energy (no upgrades), then share its code or link: whoever opens it plays the infection against exactly that defence, with the map in front of them while they plan. You can test it against the AI\'s outbreak first.' },
  buildOutbreak: { title: 'Survive my outbreak', kicker: 'Draw up an outbreak to share', text: 'Draw up an outbreak within an organ\'s budget (the pathogens, the vessels they come up, how many and when) and a mutation, then share its code or link: whoever opens it builds a defence with the organ\'s standard energy and tries to save the patient.' },
};
export function organPickerHtml(kind: PickFor = 'attack'): string {
  const k = PICK[kind];
  return `<h2>${k.title}</h2><p class="kicker">${k.kicker}</p>
    <p class="sub">${k.text}</p>${k.points ? `<ul class="pickPoints">${k.points.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
    <p class="sub small">Standard conditions: no career upgrades on either side. Nothing here touches your career.</p>
    <div class="menuButtons attackOrgans">${LEVELS.map((l, i) => `<button data-menu="duelPick" data-for="${kind}" data-level="${i}">${i + 1}. ${esc(organName(i))}<small>${l.hp} health · ${l.map.vessels.length} vessels · ${kind === 'attack' || kind === 'buildOutbreak' ? `budget ${attackBudget(i)}` : `${l.startEnergy} energy`}</small></button>`).join('')}</div>
    <p><button data-menu="duels">Back</button></p>`;
}

/** The Duels page: the four ways to play, a code to open, and the duels played. */
export function duelsHtml(records: DuelRecord[], codeError = ''): string {
  const rows = [...records].reverse().slice(0, 12).map((r) => `<tr><td>${esc(r.date.slice(0, 10))}</td><td>${esc(DUEL_KINDS[r.kind])}</td><td>${esc(organName(r.level))}</td><td>${r.won ? '<b>won</b>' : 'lost'} · ${esc(r.score)}</td><td>${r.code ? `<button data-menu="duelAgain" data-code="${esc(r.code)}">Rematch</button>` : ''}</td></tr>`).join('');
  return `<h2>Duels</h2><p class="kicker">Infection against immunity</p>
    <p class="sub">Play either side of the fight under standard conditions (no career upgrades, the same for everyone), against the AI or against a defence or outbreak a friend shared. Nothing here touches your career.</p>
    <div class="menuButtons">
      <button data-menu="duelFor" data-for="attack" class="primary">Attack an organ<small>you are the infection: a best of ${ATTACK.rounds} against the AI's defence</small></button>
      <button data-menu="duelFor" data-for="defend">Hold an organ<small>against the AI's outbreak, which sees your defence before it strikes</small></button>
      <button data-menu="duelFor" data-for="buildDefence">Break my defence<small>build a defence, and send it for a friend to attack</small></button>
      <button data-menu="duelFor" data-for="buildOutbreak">Survive my outbreak<small>draw up an outbreak, and send it for a friend to defend against</small></button>
    </div>
    <h3>Open a challenge code</h3>
    <p class="codeIn"><input id="duelCodeIn" type="text" placeholder="D1.… or O1.…" autocomplete="off" spellcheck="false" aria-label="Challenge code"><button data-menu="duelOpen">Open</button></p>
    ${codeError ? `<p class="needs small">${esc(codeError)}</p>` : ''}
    <h3>Your duels</h3>
    ${rows ? `<table class="board"><tr><th>Date</th><th>Duel</th><th>Organ</th><th>Result</th><th></th></tr>${rows}</table>` : '<p class="hint">None yet.</p>'}
    <p class="hint small">Live matches against other players online need a game server, which this version does not have: duels here are against the AI, or by code and link.</p>
    <p><button data-menu="back">Back</button></p>`;
}

/** A shared code, opened: what it is, before taking it on. */
export function duelCodeHtml(c: DuelCode, vs: string): string {
  if (c.kind === 'defence') {
    const d = c.defence, by: Record<string, number> = {};
    for (const n of d.nodes) by[n.type] = (by[n.type] ?? 0) + 1;
    return `<h2>Break this defence</h2><p class="kicker">A shared defence · ${esc(LEVELS[d.level].title)}</p>
      <p class="sub">Someone built this defence with the ${esc(organName(d.level).toLowerCase())}'s standard energy and dares you to break it: a best of ${ATTACK.rounds} attacks, with their nodes on the map while you plan. Its white cell is played by the AI.</p>
      <p><b>${d.nodes.length} lymph nodes</b>: ${Object.entries(by).map(([t, n]) => `${n} ${esc(CONFIG.nodes[t as keyof typeof CONFIG.nodes].short)}`).join(', ')}</p>
      ${vs ? `<p class="vs">Their result to beat: <b>${esc(vs)}</b></p>` : ''}
      <div class="menuButtons"><button data-menu="duelCodeYes" class="primary">Plan the attack</button><button data-menu="duels">Not now</button></div>`;
  }
  const o = c.outbreak, sent = o.plan.reduce((a, g) => a + g.count, 0);
  return `<h2>Survive this outbreak</h2><p class="kicker">A shared outbreak · ${esc(LEVELS[o.level].title)}</p>
    <p class="sub">Someone drew up this outbreak within the ${esc(organName(o.level).toLowerCase())}'s budget. Build a defence with its standard energy (it is shown on the map as you build), then hold the organ through the wave.</p>
    <p><b>${sent} pathogens</b> up ${new Set(o.plan.map((g) => g.vessel)).size} vessel${new Set(o.plan.map((g) => g.vessel)).size === 1 ? '' : 's'}${o.cards.length ? ` · mutation: ${esc(MUTATIONS[o.cards[0]].name)}` : ''}</p>
    ${outbreakList(o)}
    ${vs ? `<p class="vs">Their result to beat: <b>${esc(vs)}</b></p>` : ''}
    <div class="menuButtons"><button data-menu="duelCodeYes" class="primary">Defend</button><button data-menu="duels">Not now</button></div>`;
}
/** An outbreak's groups, for its preview and for the defender's build phase. */
export function outbreakList(o: Outbreak): string {
  const vs = attackVessels(o.level), name = (id: string) => vs.find((v) => v.id === id)?.name ?? id;
  return `<ul class="outbreakList">${o.plan.map((g) => `<li><b>${g.count} × ${esc(CONFIG.pathogens[g.type].taxon ? CONFIG.pathogens[g.type].plural : CONFIG.pathogens[g.type].name)}</b> up the ${esc(name(g.vessel).toLowerCase())} · from ${g.delay} s · arrives ≈ ${Math.round(arrivalOf(o.level, g))} s</li>`).join('')}</ul>`;
}

/** The mutation cards to choose from before an attack, and those already in force. */
function mutationHtml(m: AttackMatch): string {
  const offer = matchOffer(m), card = (id: string, on: boolean, act = true) => `<button ${act ? `data-menu="mutPick" data-id="${id}"` : 'disabled'} class="mutCard${on ? ' on' : ''}"><b>${esc(MUTATIONS[id].name)}</b><small>${esc(MUTATIONS[id].text)}</small></button>`;
  return `${m.cards.length ? `<p class="hint small"><b>In force:</b> ${m.cards.map((c) => esc(MUTATIONS[c].name)).join(', ')}</p>` : ''}
    ${offer.length ? `<p class="hint small"><b>Choose a mutation for this attack</b> (it stays for the match):</p><div class="mutCards">${offer.map((id) => card(id, m.pick === id)).join('')}</div>` : ''}`;
}
/** A shared outbreak's one mutation (optional). */
export function outbreakMutationHtml(pick: string | undefined): string {
  return `<p class="hint small"><b>A mutation</b> (optional):</p><div class="mutCards">${PASSIVE_MUTATIONS.map((id) => `<button data-menu="mutPick" data-id="${id}" class="mutCard${pick === id ? ' on' : ''}"><b>${esc(MUTATIONS[id].name)}</b><small>${esc(MUTATIONS[id].text)}</small></button>`).join('')}</div>`;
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

/** A word on timing: which groups up different vessels arrive together, the defender being slow to switch. */
function timingNote(d: AttackDraft): string {
  const lead = new Map<string, number>();
  for (const g of d.groups) lead.set(g.vessel, Math.min(lead.get(g.vessel) ?? Infinity, arrivalOf(d.level, g)));
  const ts = [...lead.values()].sort((a, b) => a - b);
  if (ts.length < 2) return `<p class="hint small">Arrival times leave out IgA and the organ's own flow. The defender has one white cell a wave, and takes ${ATTACK.switchDelay} s to decide where to send it: groups reaching the organ together up different vessels stretch it.</p>`;
  const close = ts.some((t, i) => i > 0 && t - ts[i - 1] <= ATTACK.switchDelay);
  return `<p class="hint small">${close ? `<b>Timed:</b> two or more vessels' leaders arrive within ${ATTACK.switchDelay} s of each other, faster than the defender can answer.` : `Your vessels' leaders arrive more than ${ATTACK.switchDelay} s apart: the defender has time to answer each. Change the delays to bring them together.`}</p>`;
}

/** A pathogen's short name in the planner (bacteria by their plural, as players know them). */
const kindName = (t: PathogenType) => (CONFIG.pathogens[t].taxon ? CONFIG.pathogens[t].plural : CONFIG.pathogens[t].name);

/** A group's kind as a picture that opens a grid of every kind that can be sent (too dear ones greyed out). */
function kindPicker(d: AttackDraft, i: number): string {
  const g = d.groups[i], bossTaken = d.groups.some((x, k) => k !== i && isBoss(x.type));
  const others = d.groups.reduce((a, x, k) => a + (k === i ? 0 : groupCost(x)), 0), left = attackBudget(d.level) - others;
  const can = attackTypesFor(d.level);
  const tile = (t: PathogenType) => {
    const why = isBoss(t) && bossTaken ? 'Only one boss an attack' : pathogenCost(t) > left ? 'Over the budget' : '';
    return `<button data-menu="agType" data-i="${i}" data-type="${t}" class="kindTile${t === g.type ? ' on' : ''}" ${why ? `disabled title="${why}"` : `title="${esc(statLine(t))}"`}>${pic(t, 30)}<b>${esc(kindName(t))}</b><small>${pathogenCost(t)}</small></button>`;
  };
  const sect = (label: string, ts: PathogenType[]) => (ts.length ? `<p class="kindHead">${label}</p><div class="kindGrid">${ts.map(tile).join('')}</div>` : '');
  return `<details class="agKind"><summary aria-label="Change the pathogen of group ${i + 1}">${pic(g.type, 44)}<span><b>${esc(kindName(g.type))}</b><small>${pathogenCost(g.type)} each · tap to change</small></span></summary>
    ${sect('Bacteria', BACTERIA.filter((b) => can.includes(b)))}${sect('Viruses', can.filter((t) => !isBoss(t) && !CONFIG.pathogens[t].taxon))}${sect('Bosses (one an attack, alone)', can.filter(isBoss))}</details>`;
}

/** The group's pathogens as pictures, one each. */
const countPics = (g: AttackGroup) => (typeof document === 'undefined' ? '' : Array.from({ length: Math.min(g.count, ATTACK.maxCount) }, () => pic(g.type, 18)).join(''));

/** What a kind is like, as chips: health, speed, harm on arrival, and its tricks. */
function statChips(t: PathogenType): string {
  const st = CONFIG.pathogens[t], share = st.boss ? CONFIG.bossEveryVessel.hpShare : 1;
  const tricks = [st.infects ? 'infects white cells' : '', st.jumps ? 'jumps vessel' : '', st.lodges ? 'lodges' : '', st.slowImmune ? 'IgA can\'t slow it' : ''].filter(Boolean);
  return `<div class="agChips"><span class="chip" title="Health">♥ ${Math.round(st.hp * share)}</span><span class="chip" title="Speed">» ${st.speed}</span><span class="chip" title="Harm to the organ when it arrives">✶ ${Math.round(st.heartDamage * share)}</span>${tricks.map((x) => `<span class="chip trick">${esc(x)}</span>`).join('')}</div>${describeBug(t) ? `<small class="agInfo">${esc(describeBug(t))}</small>` : ''}`;
}

/** A virus group's progress to a swarm, as a bar. */
function swarmMeter(g: AttackGroup): string {
  if (CONFIG.pathogens[g.type].taxon || isBoss(g.type)) return '';
  const sw = swarmOf(g), pct = Math.min(100, (g.count / ATTACK.swarm.from) * 100);
  return `<div class="swarmMeter${sw ? ' on' : ''}"><i style="width:${pct}%"></i><span>${sw ? `Swarm: ${Math.round((sw.speed - 1) * 100)}% faster, shrugs off ${Math.round(sw.guard * 100)}% of each hit` : `${ATTACK.swarm.from - g.count} more make a swarm (faster and tougher)`}</span></div>`;
}

/** One group as a card: its picture (tap to change kind), how many as pictures, when it sets off (a slider) and
 *  arrives, what it costs, what it is like, and where else it could go. */
function groupRow(d: AttackDraft, i: number): string {
  const g = d.groups[i], vs = attackVessels(d.level), max = maxCount(d, i), boss = isBoss(g.type);
  return `<li class="agroup">
      <div class="agHead">${kindPicker(d, i)}<span class="agCost" title="What this group costs">${groupCost(g)}</span>
        <button data-menu="agRemove" data-i="${i}" class="x" aria-label="Remove group ${i + 1}">×</button></div>
      ${boss ? '' : `<div class="agCount"><div class="agPics" aria-hidden="true">${countPics(g)}</div>
        <span class="stepper" aria-label="How many"><button data-menu="agStep" data-i="${i}" data-f="count" data-d="-1" ${g.count > 1 ? '' : 'disabled'} aria-label="One fewer">−</button><b>${g.count}</b><button data-menu="agStep" data-i="${i}" data-f="count" data-d="1" ${g.count < max ? '' : 'disabled'} aria-label="One more">+</button><button data-menu="agMax" data-i="${i}" class="small" ${g.count < max ? '' : 'disabled'} title="As many as the budget and the vessel allow">Max</button></span></div>`}
      <label class="agWhen"><span class="agWhenTop"><span>Sets off at <b class="agSet">${g.delay} s</b></span><span class="agArrive" title="When the first of them reaches the organ, if nothing slows it">reaches the organ ≈ <b class="agArr">${Math.round(arrivalOf(d.level, g))} s</b></span></span>
        <input type="range" data-ag="delay" data-i="${i}" min="0" max="${ATTACK.maxDelay}" step="2" value="${g.delay}" aria-label="When group ${i + 1} sets off, in seconds"></label>
      ${swarmMeter(g)}
      ${statChips(g.type)}
      ${vs.length > 1 ? `<label class="agMove"><small>Send up another vessel:</small><select data-ag="vessel" data-i="${i}" aria-label="Vessel for group ${i + 1}">${vs.map((v) => `<option value="${v.id}" ${v.id === g.vessel ? 'selected' : ''}>${esc(v.name)}</option>`).join('')}</select></label>` : ''}</li>`;
}

const budgetBar = (d: AttackDraft) => {
  const chk = checkPlan(d.level, d.groups), pct = Math.min(100, (chk.cost / chk.budget) * 100);
  return `<p class="budget ${chk.cost > chk.budget ? 'over' : ''}"><span><b>${chk.cost}</b> of ${chk.budget} spent</span><span class="bar"><i style="width:${pct}%"></i></span></p>`;
};

/** The pop-up beside a vessel tapped while planning: what is going up it, and what more can be sent. */
export function vesselPopHtml(d: AttackDraft, entry: string): string {
  const v = attackVessels(d.level).find((x) => x.id === entry)!, chk = checkPlan(d.level, d.groups);
  const mine = d.groups.map((g, i) => [g, i] as const).filter(([g]) => g.vessel === entry);
  const roomUsed = perVessel(d.groups, entry), full = roomUsed >= ATTACK.maxPerVessel, left = chk.budget - chk.cost;
  const canAdd = d.groups.length < ATTACK.maxGroups && chk.cost < chk.budget && !full;
  // the vessel's places as pips (a virus fills half of one), the budget as a bar
  const pips = Array.from({ length: ATTACK.maxPerVessel }, (_, k) => `<i class="${roomUsed >= k + 1 ? 'full' : roomUsed > k ? 'half' : ''}"></i>`).join('');
  const can = attackTypesFor(d.level), cheapest = (ts: PathogenType[]) => Math.min(...ts.map(pathogenCost));
  const bact = BACTERIA.filter((b) => can.includes(b)), vir = can.filter((t) => !isBoss(t) && !CONFIG.pathogens[t].taxon), bosses = can.filter(isBoss).sort((x, y) => pathogenCost(y) - pathogenCost(x));
  const boss = bosses.find((t) => pathogenCost(t) <= left) ?? bosses[bosses.length - 1];
  const add = (type: string, t: PathogenType | undefined, label: string, from: number) => (t ? `<button data-menu="agAdd" data-vessel="${esc(entry)}" data-type="${type}" class="addTile" ${from > left ? 'disabled' : ''}>${pic(t, 32)}<b>+ ${label}</b><small>from ${from}</small></button>` : '');
  return `<button class="x" data-act="close" aria-label="Close">×</button><h3>Up the ${esc(v.name.toLowerCase())}</h3>
    <div class="vpMeters"><div class="vpMeter"><small>Room on this vessel</small><span class="pips" title="${roomUsed} of ${ATTACK.maxPerVessel} places: a small virus takes half a place">${pips}</span></div>
      <div class="vpMeter"><small>Budget left</small><span class="vpBudget"><span class="bar"><i style="width:${Math.max(0, Math.min(100, (left / chk.budget) * 100))}%"></i></span><b>${left}</b></span></div></div>
    ${mine.length ? `<ol class="attackGroups">${mine.map(([, i]) => groupRow(d, i)).join('')}</ol>` : '<p class="hint small">Nothing is coming up this vessel yet: add a group below.</p>'}
    ${canAdd ? `<div class="agAdds">${add('saureus', 'saureus', 'Bacteria', cheapest(bact))}${add('virus', 'virus', 'Viruses', cheapest(vir))}${d.groups.some((g) => isBoss(g.type)) ? '' : add('boss', boss, 'A boss', cheapest(bosses))}</div>` : `<p class="hint small">${full ? 'This vessel is full.' : d.groups.length >= ATTACK.maxGroups ? `At most ${ATTACK.maxGroups} groups.` : 'The budget is spent.'}</p>`}`;
}

/** The side panel while planning on the map: the match, the budget, the groups (tap one to open its vessel), timing
 *  and the launch. */
/** The plan as it will play out: a lane for each vessel, each group a bar from when it sets off (pale, while it walks
 *  up) to when its last one arrives (strong, from the first one's arrival), and a playhead that moves with the ghosts
 *  on the map. Play, pause and drag to any second. `at` is the preview's time now, `playing` whether it runs. */
export function planTimelineHtml(level: number, plan: AttackGroup[], cards: string[], at: number, playing: boolean): string {
  const tl = timeline(level, plan, cards);
  if (!tl.length) return '';
  const pc = (x: number) => `${Math.max(0, Math.min(100, (x / tl.length) * 100)).toFixed(2)}%`;
  const nameOf = (t: PathogenType) => (CONFIG.pathogens[t].taxon ? CONFIG.pathogens[t].plural : CONFIG.pathogens[t].name);
  const lanes = tl.lanes.map((ln) => `<div class="lane"><span class="ln">${esc(ln.name)}</span><span class="track">${ln.bars.map((b) => {
    const walk = b.last > b.from ? ((b.first - b.from) / (b.last - b.from)) * 100 : 100;
    return `<i class="bar${b.boss ? ' boss' : b.swarm ? ' swarm' : ''}" style="left:${pc(b.from)};width:${pc(b.last - b.from)};--walk:${walk.toFixed(1)}%" title="${esc(`${b.boss ? '' : `${b.n} × `}${nameOf(b.type)}: set off at ${b.from} s, first arrives ≈ ${Math.round(b.first)} s, last ≈ ${Math.round(b.last)} s`)}"><b>${b.boss ? 'Boss' : b.n}</b></i>`;
  }).join('')}</span></div>`).join('');
  const ticks = Array.from({ length: Math.floor(tl.length / 10) + 1 }, (_, i) => `<u style="left:${pc(i * 10)}">${i * 10}</u>`).join('');
  return `<section class="card planTime"><h3>How it plays out <span class="count">${tl.length} s</span></h3>
    <p class="hint small">Watch it on the map: each group sets off at its delay and walks up its vessel (the pale part of its bar) until it reaches the organ (the strong part). Timing leaves out IgA, the organ's flow and the defence.</p>
    <div class="tl" id="planTl" style="--p:${(at / tl.length).toFixed(4)}">${lanes}<div class="ticks">${ticks}</div><span class="head" aria-hidden="true"></span></div>
    <div class="tlCtl"><button data-menu="planPlay" aria-pressed="${playing}">${playing ? 'Pause' : 'Play'}</button><input type="range" id="planScrub" min="0" max="${tl.length}" step="0.1" value="${at.toFixed(1)}" aria-label="Seconds into the attack"><span id="planClock">${Math.floor(at)} s</span></div></section>`;
}

export function planPanelHtml(d: AttackDraft, m: AttackMatch, build?: { pick?: string; infect?: { to: string } }, preview: { at: number; playing: boolean } = { at: 0, playing: true }, presetsOpen = false): string {
  const cards = build ? (build.pick ? [build.pick] : []) : nextCards(m), time = planTimelineHtml(d.level, d.groups, cards, preview.at, preview.playing);
  const L = LEVELS[d.level], chk = checkPlan(d.level, d.groups), vs = attackVessels(d.level);
  const name = (id: string) => vs.find((v) => v.id === id)?.name.toLowerCase() ?? id;
  const list = d.groups.map((g, i) => {
    const sw = swarmOf(g);
    return `<li><button data-menu="planOpen" data-vessel="${esc(g.vessel)}" class="planGroup"><b>${g.count} × ${esc(CONFIG.pathogens[g.type].taxon ? CONFIG.pathogens[g.type].plural : CONFIG.pathogens[g.type].name)}</b>${sw ? ' <i class="swarmTag">swarm</i>' : ''}<small>${esc(name(g.vessel))} · after ${g.delay} s · arrives ≈ ${Math.round(arrivalOf(d.level, g))} s · ${groupCost(g)}</small></button><button data-menu="agRemove" data-i="${i}" class="x" aria-label="Remove group ${i + 1}">×</button></li>`;
  }).join('');
  const held = Math.min(Math.max(0, chk.budget - chk.cost), reserveCap(d.level)), offer = matchOffer(m), needPick = !build && offer.length > 0 && !m.pick;
  const inf = build?.infect;
  if (build) return `<h2><small>${inf ? `Infect ${inf.to ? esc(inf.to) : 'a friend'}` : 'Survive my outbreak'}</small>An outbreak for the ${esc(organName(d.level).toLowerCase())}</h2>
    ${time}
    <section class="card"><p class="hint small"><b>Tap a vessel on the map</b> to send pathogens up it. Whoever takes this on builds with the organ's ${L.startEnergy} energy, seeing what you send, and has ${L.cells} white cell${L.cells === 1 ? '' : 's'} and ${L.hp} health.</p>
    ${budgetBar(d)}
    ${d.groups.length ? `<ol class="planList">${list}</ol>` : '<p class="hint small">No groups yet.</p>'}
    ${d.groups.length ? timingNote(d) : ''}
    ${outbreakMutationHtml(build.pick)}
    ${chk.ok ? '' : `<p class="needs small">${esc(chk.reason)}</p>`}</section>
    ${inf ? `<div class="flist"><button data-menu="infectSend" class="primary" ${chk.ok ? '' : 'disabled'}>Make the link<small>to send ${inf.to ? esc(inf.to) : 'your friend'}</small></button><button data-menu="infectOrgans">Another organ</button></div>`
    : `<div class="flist"><button data-menu="outbreakShare" class="primary" ${chk.ok ? '' : 'disabled'}>Share this outbreak<small>a code and a link</small></button><button data-menu="duelFor" data-for="buildOutbreak">Another organ</button><button data-menu="duels">Duels</button></div>`}`;
  // what to do first, at the top: the mutation to choose (if one is owed), the budget and Launch; then how it will
  // play out and the plan itself; the rules folded away below
  const launchLabel = matchWinner(m) ? 'Launch a new match' : `Launch attack ${matchRound(m)} of ${ATTACK.rounds}`;
  const why = !chk.ok ? chk.reason : needPick ? 'Choose a mutation first (above).' : '';
  return `<h2><small>${m.defence ? 'Break this defence' : 'Attack mode'}</small>Attack the ${esc(organName(d.level).toLowerCase())}</h2>
    ${matchLine(m)}
    ${needPick || m.cards.length ? `<section class="card mutStep">${mutationHtml(m)}</section>` : ''}
    <section class="card launchCard">${budgetBar(d)}
      <p class="hint small">${held} infection held back for live squads (spend less on the plan to hold more).</p>
      <div class="flist"><button data-menu="attackLaunch" class="primary" ${chk.ok && !needPick ? '' : 'disabled'}>${launchLabel}${why ? `<small>${esc(why)}</small>` : ''}</button></div></section>
    ${time}
    <section class="card"><h3>Your plan <span class="count">${d.groups.length} group${d.groups.length === 1 ? '' : 's'}</span></h3>
      <p class="hint small"><b>Tap a vessel</b> (or its tag on the map) to add pathogens up it, or a group below to change it.</p>
      ${d.groups.length ? `<ol class="planList">${list}</ol>` : '<p class="hint small">No groups yet.</p>'}
      ${presetsOpen ? presetsHtml(d.level) : '<div class="flist"><button data-menu="planPresets">Ready-made plans<small>a start to adjust</small></button></div>'}</section>
    <details class="card rules"><summary>How attacks work</summary>
      <p class="hint small">${m.defence ? `The defence on the map is the one you were sent: it stays as it is for every attack; the AI sends its white cell${L.cells === 1 ? '' : 's'}.` : `The defender has ${L.startEnergy} energy for lymph nodes, ${L.cells} white cell${L.cells === 1 ? '' : 's'} and ${L.hp} health; it builds when you launch, without seeing your plan.`}</p>
      <p class="hint small">Infection you don't spend on the plan is held back (up to ${reserveCap(d.level)}), and grows during the wave: spend it on squads sent live up any vessel, and on abilities.</p>
      ${d.groups.length ? timingNote(d) : ''}
      <p class="hint small">Bring the organ's health to 0 to win an attack; win ${Math.ceil(ATTACK.rounds / 2)} to take the organ. After each attack the defender reinforces the vessels you came up.</p></details>
    ${atkCombosCard(null)}
    <div class="flist"><button data-menu="attack">Another organ</button></div>`;
}

/** The ready-made plans for this organ, each replacing the plan when chosen (src/attackPresets.ts). */
function presetsHtml(level: number): string {
  const ps = presetPlans(level);
  return `<div class="presets"><p class="hint small"><b>Ready-made plans</b>: one replaces your plan, for you to adjust.</p>${ps.map((p) => `<button data-menu="planPreset" data-id="${p.id}" class="preset"><b>${esc(p.name)}</b><small>${esc(p.text)} · ${p.cost} of the budget</small></button>`).join('') || '<p class="hint small">None fit this organ.</p>'}<button data-menu="planPresets" class="small">Close</button></div>`;
}

/** The attack combinations set off this attack, for its result ('' if none). */
function atkCombosLine(s: State): string {
  const got = ATTACK_COMBO_IDS.filter((id) => (s.stats.atkCombos?.[id] ?? 0) > 0);
  return got.length ? `<p class="atkCombos"><b>Combinations:</b> ${got.map((id) => `<span style="color:${ATTACK_COMBOS[id].color}">${esc(ATTACK_COMBOS[id].name)}</span> ×${s.stats.atkCombos![id]}`).join(' · ')}</p>` : '';
}
/** A phone on its side (or any short window): the live panel's reference cards start folded, so the squads are in reach. */
const shortScreen = () => typeof matchMedia === 'function' && matchMedia('(max-height: 540px)').matches;
/** The infection's combinations: how to set each off, and (in an attack) how often each has gone off. */
export function atkCombosCard(s: State | null, open = false): string {
  return `<details class="card atkComboCard"${open ? ' open' : ''}><summary>Attack combinations</summary><ul class="combos">${ATTACK_COMBO_IDS.map((id) => {
    const C = ATTACK_COMBOS[id], n = s?.stats.atkCombos?.[id] ?? 0;
    return `<li class="${n ? 'ready' : ''}"><i style="background:${C.color}"></i><div><b>${esc(C.name)}</b> <span class="pair">${esc(C.pair)}</span>${n ? ` <b class="count">×${n}</b>` : ''}<small>${esc(C.text)}</small></div></li>`;
  }).join('')}</ul></details>`;
}

/** The panel while an attack plays out: how much is still to come, what the defender is doing. */
export function attackPanelHtml(s: State, d: AttackDraft, m: AttackMatch, aim: string | null): string {
  const L = LEVELS[s.level], waiting = s.spawns.length, live = s.pathogens.filter((p) => p.hp > 0).length, du = s.duel;
  const sent = d.groups.reduce((a, g) => a + g.count, 0) + (du?.sent ?? 0);
  const out = aliveCells(s).map((c) => esc((VESSELS[c.vessel]?.name ?? c.vessel).toLowerCase()));
  const byEntry = attackVessels(s.level).map((v) => [v.name, s.pathogens.filter((p) => p.hp > 0 && entryOf(p.vessel) === v.id).length] as const).filter(([, n]) => n);
  const vs = attackVessels(s.level), target = aim ?? vs[0].id, combat = s.phase === 'combat';
  const pressure = Math.round(pressureOf(s) * 100), st = du ? abilityStats(du.cards) : null;
  // squads with their pictures, bacteria and viruses apart; each ability says what it does on its button
  const squadBtn = (t: PathogenType) => { const c = reinforceCheck(s, t, target); return `<button data-act="reinforce" data-type="${t}" class="squad" ${c.ok ? '' : 'disabled'} title="${esc(c.reason || describeBug(t))}">${pic(t)}<span>${squadOf(t)} × ${esc(CONFIG.pathogens[t].taxon ? CONFIG.pathogens[t].plural : CONFIG.pathogens[t].name)}<small>${squadCost(t)} infection</small></span></button>`; };
  const types = du && combat ? liveTypesFor(s.level) : [];
  const bact = types.filter((t) => CONFIG.pathogens[t].taxon), vir = types.filter((t) => !CONFIG.pathogens[t].taxon);
  const squads = types.length ? `${vir.length ? `<p class="squadHead">Viruses: fast, small, cheap</p><div class="flist squads">${vir.map(squadBtn).join('')}</div>` : ''}${bact.length ? `<p class="squadHead">Bacteria: tougher, slower</p><div class="flist squads">${bact.map(squadBtn).join('')}</div>` : ''}` : '';
  const abilities = du && combat ? ABILITY_IDS.map((a, i) => { const c = abilityCheck(s, a), cd = Math.ceil(du.cd[a] ?? 0); return `<button data-act="ability" data-ability="${a}" ${c.ok ? '' : 'disabled'} title="${esc(c.ok ? ABILITIES[a].text : c.reason)}"><b>${i + 1}. ${ABILITIES[a].name}</b><span class="abTxt">${esc(ABILITIES[a].text)}</span><small>${cd ? `ready in ${cd} s` : c.ok ? `ready · every ${st![a].cooldown} s` : esc(c.reason)}</small></button>`; }).join('') : '';
  const nx = nextMove(s);
  const nudge = nx ? `<section class="card nextMove"><h3>Next move</h3><p class="hint small">${esc(nx.text)}</p>
      ${'ability' in nx ? `<button data-act="ability" data-ability="${nx.ability}" class="primary">${esc(ABILITIES[nx.ability].name)}</button>`
        : `<button data-act="reinforce" data-type="${nx.squad}" data-vessel="${nx.vessel}" class="primary squad">${pic(nx.squad)}<span>Send ${squadOf(nx.squad)}<small>${squadCost(nx.squad)} infection</small></span></button>`}</section>` : '';
  return `<h2><small>${m.defence ? 'Break this defence' : 'Attack mode'}</small>Attacking the ${esc(organName(s.level).toLowerCase())}</h2>
    ${matchLine(m)}${nudge}
    <section class="card pressureCard"><h3>Infection pressure <span class="count">${pressure}%</span></h3><p class="pressure"><i style="width:${pressure}%"></i></p>
      <p class="hint small">Bring the organ's ${L.hp} health to 0 to win this attack; if your pathogens are all destroyed first, it holds.</p></section>
    ${du && combat ? atkCombosCard(s, !shortScreen()) : ''}
    ${du ? `<section class="card"><h3>Abilities</h3><div class="flist abilities">${abilities || '<small>Ready when the wave is on.</small>'}</div>
      ${du.cards.length ? `<p class="hint small">Mutations: ${du.cards.map((c) => esc(MUTATIONS[c].name)).join(', ')}</p>` : ''}</section>
    <section class="card"><h3>Infection <span class="count">${Math.floor(du.infection)} of ${reserveCap(s.level)}</span></h3>
      <p class="hint small">Send a squad up the <select data-act="aim" aria-label="Vessel for squads">${vs.map((v) => `<option value="${v.id}" ${v.id === target ? 'selected' : ''}>${esc(v.name.toLowerCase())}</option>`).join('')}</select> (or tap a vessel) · ${Math.max(0, LIVE_ROOM - (du.sentBy[target] ?? 0))} of ${LIVE_ROOM} places left</p>
      ${squads || '<p class="hint small">Squads go during the wave.</p>'}</section>` : ''}
    <section class="card"><h3>Your attack <span class="count">${sent} sent</span></h3>
      <p class="hint small">${waiting ? `${waiting} still to enter · ` : ''}${live} in the vessels · ${s.killed} destroyed</p>
      ${byEntry.length ? `<p class="hint small">${byEntry.map(([n, k]) => `${esc(n)}: ${k}`).join(' · ')}</p>` : ''}</section>
    <section class="card"><h3>The defender <span class="count">${s.heartHp}/${L.hp} health</span></h3>
      <p class="hint small">${s.nodes.length} lymph nodes · ${s.stock.white} white cell${s.stock.white === 1 ? '' : 's'} waiting</p>
      <p class="hint small">${out.length ? `A white cell is out on the ${out.join(' and the ')}.` : 'No white cell out yet.'}</p></section>
    <div class="flist"><button data-act="attackReplan">${s.phase === 'combat' ? 'Give up this attack<small>it counts as held</small>' : 'Re-plan'}</button><button data-act="duelsPage">Duels</button></div>`;
}

/** A defending duel's card in the panel: what is coming (a shared outbreak's groups, or the AI's hidden plan), and
 *  during the wave the attacker's pressure. */
export function defendCardHtml(s: State, o: Outbreak | null, building: boolean): string {
  const du = s.duel!, L = LEVELS[s.level];
  const pressure = s.phase === 'combat' ? `<p class="pressure"><i style="width:${Math.round(pressureOf(s) * 100)}%"></i></p><p class="hint small">Infection pressure ${Math.round(pressureOf(s) * 100)}%${du.ai && du.cards.length ? ` · the AI took ${esc(MUTATIONS[du.cards[0]].name)}` : ''}</p>` : '';
  return `<section class="card duelCard"><h3>${building ? 'Break my defence' : o ? 'Survive this outbreak' : 'Hold against the AI'}</h3>
    ${s.phase === 'prep' ? o ? `<p class="hint small">One wave, the outbreak you were sent${o.cards.length ? `, with ${esc(MUTATIONS[o.cards[0]].name)}: ${esc(MUTATIONS[o.cards[0]].text.toLowerCase())}` : ''}. Hold the ${esc(L.organ.toLowerCase())} through it to win.</p>${outbreakList(o)}`
      : `<p class="hint small">One wave. The AI's outbreak is hidden: it sees your defence when the wave starts and strikes where it is thinnest, with a mutation, squads sent during the wave and abilities. Hold the ${esc(L.organ.toLowerCase())} through it to win.</p>` : ''}
    ${pressure}
    ${building && s.phase === 'prep' ? `<p><button data-act="defenceShare" class="primary" ${s.nodes.length ? '' : 'disabled'}>Share this defence<small>a code and a link, for a friend to attack</small></button></p><p class="hint small">Or start the wave to test it against the AI.</p>` : ''}
    <p><button data-act="duelsPage">Duels</button></p></section>`;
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
  if (d.groups.some((g) => aimed.has(g.type))) return 'send bacteria it is not aiming at: an IgG aimed at a kind hits it twice as hard, and other bacteria only half as hard.';
  return 'come up the vessels it has not learnt to watch, and mass your toughest there.';
}

/** The result: the organ fell, or held, and a word on why. */
export function attackResultHtml(s: State, d: AttackDraft, won: boolean, m: AttackMatch, extra = ''): string {
  const L = LEVELS[s.level], org = organName(s.level).toLowerCase(), cost = d.groups.reduce((a, g) => a + groupCost(g), 0);
  const leaks = Object.entries(s.leaks.byVessel).sort((a, b) => b[1] - a[1]);
  const top = leaks[0] ? `Most damage came up the ${esc(attackVessels(s.level).find((v) => v.id === leaks[0][0])?.name.toLowerCase() ?? leaks[0][0])}.` : 'Nothing reached it.';
  const tip = (won ? '' : `<p class="tip"><b>Try:</b> ${esc(nextTry(s, d, m))}</p>`) + atkCombosLine(s);
  return `<div class="plate"><p class="kicker">${m.defence ? 'Break this defence' : 'Attack mode'} · ${cost} of ${attackBudget(s.level)} spent${s.duel?.sent ? ` · ${s.duel.sent} sent during the wave` : ''}</p>
    <h2>${won ? `The ${esc(org)} has fallen` : `The ${esc(org)} held`}</h2>${matchLine(m)}
    <p>${won ? `Your attack brought its ${L.hp} health to 0 in ${Math.round(s.waveTime)} s.` : `It kept ${s.heartHp} of ${L.hp} health; ${s.killed} of your pathogens were destroyed.`} ${top}${s.infections ? ` ${s.infections} white cell${s.infections === 1 ? ' was' : 's were'} infected.` : ''}</p>${tip}
    ${matchWinner(m) ? '<button data-act="attackNewMatch" class="primary">Rematch</button> <button data-act="duelShare">Share the result</button>' : `<button data-act="attackReplan" class="primary">Plan attack ${matchRound(m)} of ${ATTACK.rounds}</button>`} <button data-act="attackOrgans">Another organ</button> <button data-act="duelsPage">Duels</button>${extra}</div>`;
}

/** A defending duel's result. */
export function defendResultHtml(s: State, o: Outbreak | null, won: boolean, vs: string, extra = ''): string {
  const L = LEVELS[s.level];
  return `<div class="plate"><p class="kicker">${o ? 'Survive this outbreak' : 'Hold against the AI'}</p><div class="flourish${won ? '' : ' lost'}"></div>
    <h2>${won ? `The ${esc(organName(s.level).toLowerCase())} held` : `The ${esc(L.organ.toLowerCase())} has fallen`}</h2>
    <p>${won ? `${s.heartHp} of ${L.hp} health kept` : `It fell after ${Math.round(s.waveTime)} s`} · ${destroyed(s.killed)}${s.duel?.cards.length ? ` · the outbreak's mutation: ${esc(MUTATIONS[s.duel.cards[0]].name)}` : ''}</p>
    ${vs ? `<p class="vs">Your challenger: <b>${esc(vs)}</b></p>` : ''}
    <button data-act="duelRematch" class="primary">Rematch</button> <button data-act="duelShare">Share the result</button> <button data-act="duelsPage">Duels</button>${extra}</div>`;
}
