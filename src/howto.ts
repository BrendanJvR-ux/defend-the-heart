// The menu's "How to play" page: the whole game on one page, with the pictures from the map.
import { ATTACK } from './attack';
import { CONFIG, NODE_TYPES } from './config';
import { icon, nodeIcon } from './icons';
import { esc } from './text';

export function howToPlayHtml(): string {
  const N = CONFIG.no;
  const nodes = NODE_TYPES.map((t) => `<li><img alt="" src="${nodeIcon(t)}" width="40" height="31"><span><b>${CONFIG.nodes[t].short}</b> · ${CONFIG.nodes[t].cost} energy<small>${esc(CONFIG.nodes[t].blurb)}</small></span></li>`).join('');
  return `<h2>How to play</h2>
    <div class="howto">
      <section><h3>${icon('saureus', 30)} The goal</h3>
        <p>Pathogens come up the vessels towards the organ in the middle. Each one that reaches it costs health. Survive every wave and the organ is safe; lose all its health and it fails.</p></section>
      <section><h3>Build between waves</h3>
        <p>Tap a <b>+</b> site beside a vessel and choose a lymph node. It fires at pathogens on its own vessel. Nodes cost <b>energy</b>; kills earn more. A node placed since the last wave can be cancelled for a full refund.</p>
        <ul class="key">${nodes}</ul>
        <p class="sub">An IgG aimed at the right bacterium hits it three times as hard. Unlock targets in Upgrades, or borrow one for a single organ; an IgG takes on the look of the bacteria it is aimed at.</p>
        <p class="sub">Nodes <b>level up with gold</b>: between waves, open a node and level it up, to level 2 for ${CONFIG.nodeLevels.gold[1]} gold (+${Math.round((CONFIG.nodeLevels.damage[1] - 1) * 100)}% damage) and then level 3 for ${CONFIG.nodeLevels.gold[2]} more (+${Math.round((CONFIG.nodeLevels.damage[2] - 1) * 100)}% damage, +${Math.round((CONFIG.nodeLevels.range[2] - 1) * 100)}% reach). A level lasts for the rest of the organ; stars show it. Every node starts a new organ at level 1.</p></section>
      <section><h3>${icon('cell', 30)} Open vessels during a wave</h3>
        <p>Tap a vessel (or its button) to <b>dilate</b> it: your white cells set out along it and fight everything they touch. It costs <b>NO</b>: ${N.openCost} to open and ${N.drainPerSec} a second while open; with every vessel closed, NO refills. When it runs out, every vessel closes. Open as many vessels as you have white cells; they split between them.</p>
        <p class="sub">Keep white cells away from hijacker viruses: an infected cell turns on your nodes.</p></section>
      <section><h3>The immune pulse</h3>
        <p>Once a wave, the <b>pulse</b> makes every white cell touching a pathogen destroy it (a boss loses ${Math.round(CONFIG.immunePulse.bossShare * 100)}% of its full health), giving its life to do it. Lost cells come back next wave.</p></section>
      <section><h3>Organs, gold and upgrades</h3>
        <p>Every organ has its own twist (the lungs breathe, the liver regrows, the stomach has acid) and a slight disadvantage, shown as it starts and under <b>Info</b>. Clearing an organ pays <b>gold</b> for upgrades that last the whole career: damage, IgG targets, more NO, an extra starting node. During an organ, its <b>energy</b> can also buy NO or an extra white cell.</p></section>
      <section><h3>Endless</h3>
        <p>Clear the eye to open Endless: organ after organ, each one bigger, with bosses at random. Your best runs go on a leaderboard.</p></section>
      <section><h3>Attack mode</h3>
        <p>Play the infection. Choose an organ and win a <b>best of ${ATTACK.rounds}</b> match: each attack is planned on the organ's map: tap a vessel to choose what to send up it (pathogen, how many, when), within a budget, and you win an attack by bringing the organ's health to 0. At most <b>${ATTACK.maxPerVessel} pathogens up one vessel</b> (a virus counts as half).</p>
        <p class="sub"><b>${ATTACK.swarm.from} or more viruses</b> in a group are a swarm: faster, and they shrug off part of every hit. A boss comes alone and does its full harm. The defender builds without seeing your plan, dilates one vessel at a time and is <b>slow to switch</b>: time groups to reach the organ together (the planner shows when each arrives). After each attack it builds more on the vessels you used and aims IgG at the bacteria you sent, so change both. Nothing in attack mode touches your career.</p></section>
      <section><h3>Keys</h3>
        <p class="sub">Space: pulse · 1–9, 0, -, =: open or close a vessel · P: pause · I: pathogen details · M: sound · Escape: close.</p></section>
    </div>
    <p><button data-menu="back" class="primary">Back</button></p>`;
}
