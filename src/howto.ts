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
      <section><h3>Your first organ: the heart</h3>
        <p>The heart teaches one thing a wave. A guided tutorial plays the first wave with you, and a short note before each wave after it explains what is new.</p>
        <ol class="sub">
          <li><b>Wave 1:</b> place a lymph node, start the wave, open a vessel for your white cell (a few come up a second vessel), use phagocytosis.</li>
          <li><b>Wave 2:</b> two vessels at once; IgA slows fast viruses.</li>
          <li><b>Wave 3:</b> aim an IgG at staph; it hits three times as hard.</li>
          <li><b>Wave 4:</b> a virus swarm; level up your best nodes.</li>
          <li><b>Wave 5:</b> hijacker viruses; keep your white cells away from them.</li>
          <li><b>Wave 6:</b> the boss; save phagocytosis for it.</li>
        </ol>
        <p class="sub">Losing is part of it: every wave you clear pays gold for the shop, so a second try is stronger. The menu's Tutorial button replays the guided wave and the notes.</p></section>
      <section><h3>Build between waves</h3>
        <p>Tap a <b>+</b> site beside a vessel and choose a lymph node. It fires at pathogens on its own vessel. Nodes cost <b>energy</b>; kills earn more. A node placed since the last wave can be cancelled for a full refund.</p>
        <ul class="key">${nodes}</ul>
        <p class="sub">There are only a few sites on each vessel, so choose them well and grow your best nodes. An IgG aimed at the right bacterium hits it three times as hard. IgG can always aim at <i>S. aureus</i>; any other target is borrowed for one organ with ${CONFIG.borrowTargetEnergy} energy (targets are never kept for good); an IgG takes on the look of the bacteria it is aimed at.</p>
        <p class="sub">Nodes <b>level up with energy</b>: between waves, open a node and level it up, to level 2 for ${CONFIG.nodeLevels.energy[1]} energy and then level 3 for ${CONFIG.nodeLevels.energy[2]} more. IgM, IgG and IgE hit harder (+${Math.round((CONFIG.nodeLevels.damage[1] - 1) * 100)}%, then +${Math.round((CONFIG.nodeLevels.damage[2] - 1) * 100)}%); IgA slows harder and for longer instead. Level 3 also reaches ${Math.round((CONFIG.nodeLevels.range[2] - 1) * 100)}% further. A level lasts for the rest of the organ; stars show it.</p></section>
      <section><h3>${icon('cell', 30)} Open vessels during a wave</h3>
        <p>Tap a vessel (or its button) to <b>dilate</b> it and send your <b>white cell</b> up it; it fights everything it touches. You have <b>one white cell a wave</b> (none in the eye), and it comes back at the start of every wave; more can't be bought. Tap the vessel again to close it and call the cell home. It costs <b>NO</b>: ${N.openCost} to open, then ${N.drainPerCell} a second while the cell is out; with every vessel closed, NO refills, and it is full again at the start of every wave. When it runs out, every vessel closes. The small map in the bottom-right corner, under the controls, sends your cell too: it is the map in blocks, each vessel a line of blocks where it runs, numbered like its key, with red marks where pathogens are; tap any block of a vessel.</p>
        <p class="sub">Keep white cells away from hijacker viruses: an infected cell turns on your nodes.</p>
        <p class="sub"><b>Mast cells</b> are bought with energy (${CONFIG.mastCell.energy} energy each, up to ${CONFIG.mastCell.max} waiting, between waves or during one). During a wave, send one up a vessel: it runs out along it, bursting at the first pathogen it meets: ${CONFIG.mastCell.damage} damage to every pathogen close by. It is used up in the burst.</p></section>
      <section><h3>Phagocytosis</h3>
        <p>Once a wave, <b>phagocytosis</b> makes your white cell engulf and destroy the pathogen it is touching (a boss loses ${Math.round(CONFIG.immunePulse.bossShare * 100)}% of its full health), giving its life to do it. It comes back next wave.</p></section>
      <section><h3>Organs, gold and the shop</h3>
        <p>Every organ has its own twist (the lungs breathe, the liver regrows, the stomach has acid) and a slight disadvantage: tap the organ to see them. Each organ is tougher than the last, and every pathogen has a trick of its own: tap one to see it. The vessels the pathogens take change every game.</p>
        <p class="sub">Every run pays <b>gold</b> for each wave it clears, won or lost, and a win adds a bonus. Between runs, spend it in the <b>shop</b> on upgrades that last: damage, more NO, an extra starting node, and the antibiotics. During an organ, its <b>energy</b> buys nodes, levels, IgG targets for the organ, NO and mast cells.</p></section>
      <section><h3>Antibiotics</h3>
        <p class="sub">Bought once in the shop. Once a wave, treat one vessel: <b>${CONFIG.antibiotic.drugs.vanco.name}</b> for Gram-positive bacteria, <b>${CONFIG.antibiotic.drugs.genta.name}</b> for Gram-negative. The wrong one barely works.</p></section>
      <section><h3>Endless</h3>
        <p>Clear the eye to open Endless: organ after organ, each one bigger, with bosses at random. Every wave survived pays a little gold; your best runs go on a leaderboard.</p></section>
      <section><h3>Attack mode</h3>
        <p>Play the infection. Choose an organ and win a <b>best of ${ATTACK.rounds}</b> match: each attack is planned on the organ's map: tap a vessel to choose what to send up it (pathogen, how many, when), within a budget, and you win an attack by bringing the organ's health to 0. At most <b>${ATTACK.maxPerVessel} pathogens up one vessel</b> (a virus counts as half).</p>
        <p class="sub"><b>${ATTACK.swarm.from} or more viruses</b> in a group are a swarm: faster, and they shrug off part of every hit. A boss comes alone and does its full harm. The defender builds without seeing your plan, dilates one vessel at a time and is <b>slow to switch</b>: time groups to reach the organ together (the planner shows when each arrives). After each attack it builds more on the vessels you used and aims IgG at the bacteria you sent, so change both. Nothing in attack mode touches your career.</p></section>
      <section><h3>Keys</h3>
        <p class="sub">Space: phagocytosis · 1–9, 0, -, =: open or close a vessel · P: pause · I: pathogen details · M: sound · Escape: close.</p></section>
    </div>
    <p><button data-menu="back" class="primary">Back</button></p>`;
}
