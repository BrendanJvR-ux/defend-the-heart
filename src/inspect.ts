// What the player is told about a pathogen they click: its details card. Pure functions of the game state.
import { attackOf } from './bossAi';
import { CONFIG, NODE_TYPES, describeBug, type NodeType } from './config';
import { dist, siteById, VESSELS } from './level';
import { shownPos, drawnSize } from './stage';
import { soakOf, type State, type Pathogen, wallLeft, hidden, levelDef, income, hc, resistanceOf, drainsNodes, scrapesNodes, bleeding, hindered } from './sim';
import { esc } from './text';
import { cellsAgainst } from './guide';
import { weakness } from './wavePanel';

/** The pathogen under a point (bosses are bigger targets), if any. `extra`: added reach in map units (a finger on a
 *  touch screen); `figure`: how much larger the figures are drawn on this window (stage.ts figureScale). */
export function pathogenAt(s: State, p: { x: number; y: number }, extra = 0, figure = 1): Pathogen | null {
  let best: Pathogen | null = null, bd = Infinity;
  for (const q of s.pathogens) {
    if (q.hp <= 0 || q.s <= 0) continue;
    // small enough that the rest of a busy vessel still opens it when clicked
    // (measured where and as large as it is drawn: stage.ts)
    const st = CONFIG.pathogens[q.type], d = dist(p, shownPos(q)), reach = (st.boss ? 44 : q.type === 'infected' ? 20 : 16) * drawnSize(q) * figure + extra;
    if (d <= reach && d < bd) { bd = d; best = q; }
  }
  return best;
}

/** What it is, what to meet it with, and what it is up to now: short, since the wave goes on behind it (the Field Guide
 *  has the rest). `nodes`: the kinds of node the player has met; `pic`: a node's picture (markup). */
export function inspectHtml(s: State, q: Pathogen, nodes: readonly NodeType[] = NODE_TYPES, pic: (n: NodeType) => string = () => ''): string {
  const st = CONFIG.pathogens[q.type], tx = st.taxon;
  const rows: string[] = [];
  if (tx) rows.push(`<p class="sub">${esc(describeBug(q.type))}</p>`);
  rows.push(`<p><b>Health</b> ${Math.ceil(q.hp)} / ${q.maxHp}</p><p class="nogauge"><i style="width:${Math.max(0, (q.hp / q.maxHp) * 100)}%"></i></p>`);
  // what it falls to, in the words and pictures of the coming wave's card; of a boss, what the cells do to it too
  const good = weakness(q.type, [...nodes], true), aimed = !!tx && s.nodes.some((n) => n.type === 'igg' && n.targets.some((b) => CONFIG.pathogens[b].taxon?.species === tx.species));
  if (good.length) rows.push(`<p class="weakRow"><b>Weak to</b> ${good.map((n) => `<span>${pic(n)}${n === 'igg' ? `IgG aimed at it${aimed ? '' : ' (none here is)'}` : CONFIG.nodes[n].short}</span>`).join(' ')}</p>`);
  if (st.boss) rows.push(`<p class="sub">${esc(cellsAgainst(q.type))}</p>`);
  // what it does here: this organ's own speed-up and harder hitters count
  const L = levelDef(s), mul = L.damageMul?.[q.type] ?? 1, speed = Math.round(st.speed * (hc(s).speed ?? 1) * (q.frenzy ?? 1) * (q.swarm?.speed ?? 1) * (s.duel?.mut.speed ?? 1) * 10) / 10;
  // a boss-wave boss does its share of the boss's harm; a duel's lone boss does its full harm (q.harm)
  const harm = Math.round(st.heartDamage * (st.boss ? CONFIG.bossEveryVessel.hpShare : 1) * (q.harm ?? 1) * (s.duel?.mut.harm ?? 1) * mul);
  const fig = (value: string | number, label: string) => `<li><b>${value}</b><small>${esc(label)}</small></li>`;
  rows.push(`<ul class="ncFigs">${fig(speed, `speed${q.slowT > 0 ? `, slowed to ${Math.round(q.slow * 100)}%` : ''}`)}${fig(harm, `organ damage${mul > 1 ? `, ×${mul} here` : ''}`)}${st.contactDps ? fig(`${Math.round(st.contactDps * mul * 10) / 10}/s`, 'to a white cell') : ''}${fig(`+${Math.round(st.bounty * (st.boss ? 1 : CONFIG.waveLength.bounty) * income(s))}`, 'energy a kill')}</ul>`);
  const traits: string[] = [];
  // its own trick first, in a sentence
  if (st.ability) traits.push(`<b>${esc(st.ability.split(':')[0])}</b>:${esc(st.ability.slice(st.ability.indexOf(':') + 1))}`);
  if (q.capsule) traits.push(`<b>In a capsule</b>: nodes and cells do it ${Math.round(soakOf(s) * 100)}% of their damage. Any combination that catches it opens the capsule.`);
  if (q.swarm) traits.push(`<b>Swarm</b>: ${Math.round((q.swarm.speed - 1) * 100)}% faster, and shrugs off ${Math.round(q.swarm.guard * 100)}% of every hit.`);
  if (q.harm && q.harm > 1) traits.push('Sent alone, it does its full harm when it arrives.');
  if ((q.sprintT ?? 0) > 0) traits.push('<b>Sprinting now.</b>');
  if ((q.surgeT ?? 0) > 0) traits.push('<b>Surging now</b>: its partner fell.');
  if (st.blebs && !q.bleb) traits.push(`Its bleb is spent for ${Math.max(0, q.blebT ?? 0).toFixed(1)} s more.`);
  else if (st.blebs && !st.ability) traits.push(`Carries a decoy bleb: the next antibody strike only pops it (another grows ${st.blebs.every} s later).`);
  if (st.partners && !st.ability) traits.push(`When it dies, the nearest of its kind surges ${Math.round((st.partners.factor - 1) * 100)}% faster for ${st.partners.for} s.`);
  if ((q.holdT ?? 0) > 0) traits.push('<b>Held still</b> for a moment.');
  if (bleeding(q)) traits.push(`<b>Bleeding</b> through an open pore: ${Math.round((st.boss ? CONFIG.evolve.cmp.bossBleed : CONFIG.evolve.cmp.bleed) * 100)}% of its full health a second.`);
  // (what is slowed splits later: the time as it goes now)
  const splitsIn = (t: number) => Math.ceil(t / Math.max(0.1, hindered(q)));
  if (q.divideT != null) traits.push(`Divides in ${splitsIn(q.divideT)} s.`);
  if (q.breeds && q.breedT != null) traits.push(`Splits in ${splitsIn(q.breedT)} s (the kidney: ${q.breeds} more time${q.breeds === 1 ? "" : "s"}).`);
  if (st.infects && !st.ability) traits.push(st.infectsMany ? 'Infects every white cell it touches.' : 'Infects the first white cell it touches.');
  if (st.acidProof && !st.ability) traits.push('Acid-proof: stomach acid heals it.');
  if (st.slowImmune && st.boss) traits.push('IgA cannot slow it.');
  if (st.regen && st.boss) traits.push(`Heals ${st.regen} a second.`);
  if (st.sheds) traits.push(`Releases a ${CONFIG.pathogens[st.sheds.type].name.toLowerCase()} every ${st.sheds.every} s.`);
  if (st.splitInto) traits.push(`Bursts into ${st.splitInto.count} ${CONFIG.pathogens[st.splitInto.type].plural}.`);
  if (st.walled && st.boss) traits.push(wallLeft(q) > 0 ? `Walled: a quarter damage until ${wallLeft(q)} more antibody strikes break the wall.` : 'Its wall is broken.');
  if ((st.hides || st.burrows) && st.boss) traits.push(hidden(s, q) ? `<b>${st.burrows ? 'Burrowed' : 'Hiding'} now</b>: nothing can touch it.` : st.burrows ? 'Burrows into the lining every few seconds.' : 'Hides in a red blood cell every few seconds.');
  if (st.frenzy) traits.push(`Every antibody strike makes it faster: now ×${(q.frenzy ?? 1).toFixed(2)}, up to ×${st.frenzy.max}.`);
  if (st.dormant) traits.push((q.dormantT ?? 0) > 0 ? '<b>Dormant now</b>: nothing can touch it, and it wakes a quarter healed.' : `Goes dormant at half health (${st.dormant.times - (q.dormantUsed ?? 0)} more time${st.dormant.times - (q.dormantUsed ?? 0) === 1 ? '' : 's'}).`);
  { const a = attackOf(q), stop = a ? Math.round(a.break * 100) : 0; if (a) traits.push(q.tele ? `<b>Winding up ${esc(a.name.toLowerCase())}</b>: take ${stop}% of its health now to stop it.` : `<b>${esc(a.name)}</b> every ${a.every} s: take ${stop}% of its health as it winds up (${a.windup} s) to stop it.`); }
  if (q.decoy) traits.push('<b>A copy</b>: it pops at the first touch and does no harm.');
  if (st.adapts) { const got = Object.entries(q.adapted ?? {}).filter(([, v]) => (v ?? 0) >= st.adapts!.step * q.maxHp).map(([k]) => (k === 'cell' ? 'cells' : CONFIG.nodes[k as NodeType].short)); traits.push(`Adapts to whatever hurts it most${got.length ? `: now resists ${got.join(', ')}` : ''}.`); }
  if (st.shield) traits.push(`Biofilm shield: ${Math.ceil(q.shield ?? st.shield.share * q.maxHp)} left, taking hits first; it regrows after ${st.shield.delay} s untouched.`);
  if (st.steals) traits.push(`Feeds on your energy (${st.steals.amount} every ${st.steals.every} s${q.stolen ? `, ${q.stolen} so far` : ''}); kill it to take back ×${st.steals.refund}.`);
  if (st.rallies) traits.push(`Rallies the pathogens within its halo: ${Math.round((1 - st.rallies.guard) * 100)}% less damage, ${Math.round((st.rallies.speed - 1) * 100)}% faster.`);
  if (st.inflames) traits.push(`While it lives, immune activation climbs ${st.inflames.rate} a second.`);
  if (st.phase2) traits.push(q.phased ? `<b>In its second phase</b>: ${esc(st.phase2.text)}.` : `At half health, a second phase: ${esc(st.phase2.text)}.`);
  if (st.toxin) traits.push(`Its toxin wears down the lymph nodes near it (${st.toxin.dps} a second, for good).`);
  if (st.latches) traits.push(`Every ${st.latches.every} s it seizes the nearest lymph node (−${st.latches.hit} health, for good): silent until it seizes the next, or dies.`);
  if (drainsNodes(q.type)) traits.push(`Drains the lymph nodes it passes (${CONFIG.virusDrain.dps} a second, for good), but none in an interferon's field.`);
  if (!q.decoy && scrapesNodes(q.type)) traits.push('Scrapes nodes it passes.');
  if (st.tramples) traits.push(`Tramples each lymph node it passes: −${st.tramples.hit} health for good, and out for ${st.tramples.stun} s.`);
  if (st.jumps && !st.ability) traits.push(q.jumped ? 'Has made its one jump.' : `Leaps once to another vessel, ${Math.round(st.jumps.at * 100)}% of the way in (now ${Math.round((q.s / VESSELS[q.vessel].length) * 100)}%).`);
  const rs = resistanceOf(s, q.type);
  if (rs > 0) traits.push(`<b>Resistant to antibiotics:</b> they do ${Math.round(rs * 100)}% less to it, bred by doses on earlier organs. It fades while you leave it untreated.`);
  if (L.septic && st.taxon && !st.boss && !st.lodges) traits.push(`<b>Settles in the joint</b> if it reaches the knee: −${L.septic.perWave} at the end of every wave until the organ ends.`);
  if (st.lodges && !/lodges/i.test(st.ability ?? '') && (!st.lodges.only || st.lodges.only === L.id)) traits.push(`<b>Lodges</b> if it reaches the ${esc(L.organ.toLowerCase())}: −${st.lodges.perWave} at the end of every wave until the organ ends.`);
  if (q.goalSite) { const site = siteById(q.goalSite); traits.push(`<b>Going for the lymph node</b> beside the ${esc((VESSELS[site.vessel]?.name ?? 'vessel').toLowerCase())}: it knocks it out for the wave if it gets there.`); }
  if (traits.filter(Boolean).length) rows.push(`<p class="sub">${traits.filter(Boolean).join(' ')}</p>`);
  return `<button class="x" data-act="closeInspect" aria-label="Close">×</button><h3>${st.boss ? '<span class="bossTag">BOSS</span> ' : ''}${st.common && st.common !== st.name ? `${esc(st.common)} <small><i>${esc(st.name)}</i></small>` : `<i>${esc(st.name)}</i>`}</h3>${rows.join('')}`;
}
