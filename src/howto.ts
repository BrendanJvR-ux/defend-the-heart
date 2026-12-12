// The menu's "How to play" page: the whole game on one page, with the pictures from the map.
import { ATTACK } from './attack';
import { CONFIG, NODE_TYPES } from './config';
import { STAR_REWARDS, CHALLENGE_GOLD } from './career';
import { icon, nodeIcon } from './icons';
import { esc } from './text';

export function howToPlayHtml(): string {
  const C = CONFIG.cells;
  const nodes = NODE_TYPES.map((t) => `<li><img alt="" src="${nodeIcon(t)}" width="40" height="31"><span><b>${CONFIG.nodes[t].short}</b> <i>${CONFIG.nodes[t].role}</i> · ${CONFIG.nodes[t].cost} energy<small>${esc(CONFIG.nodes[t].blurb)}</small></span></li>`).join('');
  return `<h2>How to play</h2>
    <div class="howto">
      <section><h3>${icon('saureus', 30)} The goal</h3>
        <p>Pathogens come up the vessels towards the organ in the middle. Each one that reaches it costs health. Survive every wave and the organ is safe; lose all its health and it fails.</p></section>
      <section><h3>Your first organ: the heart</h3>
        <p>The heart teaches one thing a wave. A guided tutorial plays the first wave with you, and a short note before each wave after it explains what is new.</p>
        <ol class="sub">
          <li><b>Wave 1:</b> place a lymph node, start the wave, send your white cell up the vessel they come up (a few come up a second vessel).</li>
          <li><b>Wave 2:</b> two vessels at once; IgA slows fast viruses.</li>
          <li><b>Wave 3:</b> aim an IgG at staph; it hits three times as hard.</li>
          <li><b>Wave 4:</b> a virus swarm; level up your best nodes.</li>
          <li><b>Wave 5:</b> hijacker viruses; keep your white cells away from them.</li>
          <li><b>Wave 6:</b> the boss; a basophil makes it far easier to kill.</li>
        </ol>
        <p class="sub">Losing is part of it: every wave you clear pays gold for the shop, so a second try is stronger, though failing an organ costs ${Math.round(CONFIG.defeatGoldLoss * 100)}% of the gold you hold (${CONFIG.defeatGoldCap} at most). If a wave goes badly, Retry it (from Pause, or when the organ fails) to go back to the start of its build phase; Restart starts the organ again and keeps the gold it has earned. On the next organ to clear, each one uses one of its three tries (see below). The menu's Tutorial button replays the guided wave and the notes.</p></section>
      <section><h3>Build between waves</h3>
        <p>Between waves, a small tag on each vessel's mouth shows what the next wave sends up it, and how many. Some waves keep it hidden and only mark the vessels they come up: a few on Easy, about a third on Normal, half on Hard and most on Brutal (never on the heart, or an organ's first wave). Tap a <b>+</b> site beside a vessel and choose a lymph node; pointing at one in the list shows its reach on the map first. It fires at pathogens on its own vessel. Nodes cost <b>energy</b>; kills earn more. A node placed since the last wave can be cancelled for a full refund; an older one can be sold for half of what it cost (a free node for nothing).</p>
        <ul class="key">${nodes}</ul>
        <p class="sub">The last three unlock one an organ: <b>Interferon</b> on the lungs, <b>Complement</b> on the liver, <b>IgD</b> on the kidney (endless has them all). Interferon and IgD fire nothing: interferon is a field that slows and burns viruses and keeps white cells from being hijacked; IgD makes the nodes near it on its vessel hit harder. Complement's marks burst a moment after it hits: best on thin-walled bacteria.</p>
        <p class="sub">There are only a few sites on each vessel, so choose them well and grow your best nodes. An IgG aimed at the right bacterium hits it three times as hard. IgG can always aim at staph (<i>S. aureus</i>); any other target is borrowed for one organ with ${CONFIG.borrowTargetEnergy} energy (targets are never kept for good); an IgG takes on the look of the bacteria it is aimed at.</p>
        <p class="sub">Nodes <b>level up with energy</b>: between waves, open a node and level it up, to level 2 for ${CONFIG.nodeLevels.energy[1]} energy and then level 3 for ${CONFIG.nodeLevels.energy[2]} more. IgM, IgG and IgE hit harder (+${Math.round((CONFIG.nodeLevels.damage[1] - 1) * 100)}%, then +${Math.round((CONFIG.nodeLevels.damage[2] - 1) * 100)}%); IgA slows harder and for longer instead. Level 3 also reaches ${Math.round((CONFIG.nodeLevels.range[2] - 1) * 100)}% further. A level lasts for the rest of the organ; stars show it.</p></section>
      <section><h3>${icon('cell', 30)} Send cells up the vessels during a wave</h3>
        <p>During a wave, click a vessel (or press its key) to send your <b>white cell</b> up it. It walks out from the organ and stops to fight everything it touches until it dies or reaches the map's edge. One comes <b>free every wave</b> (none to the eye); buy more with energy (${C.white.energy} each).</p>
        <p>Energy buys other cells too, up to ${C.white.max} of each waiting, between waves or during one. In a wave, pick one in the panel (or press its number), then click a vessel: one waiting is sent, or, with none waiting, one is bought for its energy and sent at once. Hold the vessel (or its key) to keep sending. The small +1 beside each buys one to wait:</p>
        <ul class="sub">
          <li><b>Neutrophil</b>, the eater (${C.neutrophil.energy}): engulfs the first bacterium it meets, and dies doing it. It passes viruses by. A boss loses ${Math.round(C.neutrophil.bossShare * 100)}% of its full health.</li>
          <li><b>Basophil</b>, the marker (${C.basophil.energy}): clings to the first pathogen it meets, of any kind; from then on everything does it ×${C.basophil.factor} damage. Best on a boss.</li>
          <li><b>Lymphocyte</b>, the virus killer (${C.lymphocyte.energy}): kills the viruses it meets, as many as its level, then dies; it passes bacteria by. Level it up with energy, to ${CONFIG.lymphocyteLevels.max}, for the rest of the organ.</li>
          <li><b>Mast cell</b>, the bomb (${CONFIG.mastCell.energy}): bursts at the first pathogen it meets: ${CONFIG.mastCell.damage} damage to every pathogen close by.</li>
        </ul>
        <p class="sub">Keep white cells away from hijacker viruses: an infected cell turns on your nodes.</p>
        <p class="sub"><b>Fever</b> (once an organ, during a wave, or F): for ${CONFIG.fever.dur} s every pathogen slows to ${Math.round(CONFIG.fever.slow * 100)}% and burns, at a cost of a tenth of the organ's health. Save it for the moment a wave is about to break through.</p>
        <p class="sub"><b>Reading the fight:</b> every node strikes in its own way: an IgM's five arms clamp shut, an IgG's sight locks on (blue for a strong match, grey for a poor one), an IgE strikes with a jagged bolt, complement sends a chain of proteins down to what it hits, a ring assembles round it a segment a mark and then bursts through, interferon ripples through its field, and IgD glows gold, with a gold glow under every node it boosts and a spark to each as it fires. A coiled ink line from an IgA to a pathogen means it was slowed (a little ink spring stays under it while it is); a neutrophil's outline wraps round what it eats; a basophil's mark is a broken ring that swells each time it makes a hit stronger; a red ripple down a vessel and a fading red trace mean something got through there. Bosses show their damage as small numbers.</p></section>
      <section><h3>Organs, gold and the shop</h3>
        <p>Every organ has its own twist (the lungs breathe, the liver regrows, the stomach has acid) and a slight disadvantage: tap the organ to see them. Each organ is tougher than the last, and every pathogen has a trick of its own: tap one to see it. The vessels the pathogens take change every game.</p>
        <p class="sub">Every run pays <b>gold</b> for each wave it clears, won or lost, and a win adds a bonus (a quarter of it on a replay), plus a flawless bonus for winning at full health. Spend it in the <b>shop</b>, open from the menu at any time, on upgrades that last: node damage, a stronger start, better cells, node variants, antibiotics and cosmetics. A gold dot on the Menu button means you can afford something. Buying everything takes many careers. During an organ, its <b>energy</b> buys nodes, levels, IgG targets for the organ and cells.</p>
        <p class="sub"><b>Stars and replays:</b> each organ earns up to three stars (cleared; ${'60%'} of its health left; full health), and stars add up to rewards (${STAR_REWARDS.map((r) => r.stars).join(', ')} stars). Earning all three of an organ's seals in the Anatomy Atlas gives a lasting perk. The shop offers three <b>contracts</b>: replay a cleared organ a certain way for extra gold. A cleared organ can also be replayed on <b>Hard</b> or <b>Brutal</b> from the Organs page; the first win at each pays the organ's full gold ×${CHALLENGE_GOLD.hard} or ×${CHALLENGE_GOLD.brutal}.</p>
        <p class="sub"><b>Three tries:</b> the next organ to clear gives you three tries. Playing it, restarting it and retrying a wave each start one. If the third fails, your run is over: you go back to your last checkpoint (the heart, the kidney, the stomach and the eye are checkpoints), which locks again with every organ after it, and the gold you hold is lost; organs before it stay cleared. Your upgrades, stars, records and the Atlas are kept, and so is the difficulty you chose. Replays of cleared organs, challenge replays, the daily and endless have no limit.</p></section>
      <section><h3>Antibiotics</h3>
        <p class="sub">Bought once in the shop. Once a wave, treat one vessel: <b>${CONFIG.antibiotic.drugs.vanco.name}</b> for thick-walled bacteria (Gram-positive), <b>${CONFIG.antibiotic.drugs.genta.name}</b> for thin-walled ones (Gram-negative); a pathogen's card says which it is. The wrong one barely works.</p>
        <p class="sub"><b>Resistance:</b> every organ you dose a kind of bacterium in, it grows ${Math.round(CONFIG.resistance.per * 100)}% more resistant for the rest of the career (to ${Math.round(CONFIG.resistance.max * 100)}%), and antibiotics do that much less to it; a small R shield marks it on the map. Win an organ without dosing it and its resistance fades. Use them when they matter.</p></section>
      <section><h3>Patients and the body</h3>
        <p class="sub">Every run is fought inside one <b>patient</b>, chosen from three when the career begins and when a run ends: a healthy adult, an athlete, a child, a smoker, a diabetic, an elderly or an immunocompromised patient. Each changes the fight, and the harder ones pay more gold.</p>
        <p class="sub">The Organs page is a map of the <b>body</b>. Health an organ loses spreads infection to its uncleared neighbours, making their pathogens tougher (up to ${Math.round(CONFIG.sepsis.max * 100)}%); a flawless clear calms them, and clearing an organ cures it.</p></section>
      <section><h3>Daily challenge</h3>
        <p class="sub">Once the heart is cleared, the menu offers a daily challenge: one organ, the same for every player that day, with the same vessels and one twist (a lean start, bare vessels, a cell rush …). Win it for gold once a day, more for days in a row; losing it costs nothing. Before any wave, a vessel's tag turns red if the wave comes up it and no node there can reach it.</p></section>
      <section><h3>Endless</h3>
        <p>Complete the career, every organ cleared, to open Endless: organ after organ, each one bigger, with bosses at random. Every wave survived pays a little gold; your best runs go on a leaderboard.</p>
        <p class="sub">The infection <b>adapts</b> over a run: whatever has been doing most of the killing (one kind of node, or your cells) starts to lose some of its damage from the second stage. Vary your defence and it forgets.</p></section>
      <section><h3>Attack mode</h3>
        <p>Play the infection. Choose an organ and win a <b>best of ${ATTACK.rounds}</b> match: each attack is planned on the organ's map: tap a vessel to choose what to send up it (pathogen, how many, when), within a budget, and you win an attack by bringing the organ's health to 0. At most <b>${ATTACK.maxPerVessel} pathogens up one vessel</b> (a virus counts as half).</p>
        <p class="sub"><b>${ATTACK.swarm.from} or more viruses</b> in a group are a swarm: faster, and they shrug off part of every hit. A boss comes alone and does its full harm. The defender builds without seeing your plan, has one white cell a wave and is <b>slow to decide</b> where to send it: time groups to reach the organ together (the planner shows when each arrives). After each attack it builds more on the vessels you used and aims IgG at the bacteria you sent, so change both. Nothing in attack mode touches your career.</p></section>
      <section><h3>Keys</h3>
        <p class="sub">1, 2, 3, 4, 5: pick a white cell, neutrophil, basophil, lymphocyte or mast cell · Q to ] (the letter row): send it (a white cell if none is picked) up a vessel, in their order (picking a cell lists them with their keys) · F: fever · Enter: start the wave · Space: pause · S: speed · Z: pathogen details · M: sound and music · Escape: close. Change any of them (but the vessels' keys) in Settings.</p></section>
    </div>
    <p><button data-menu="back" class="primary">Back</button></p>`;
}
