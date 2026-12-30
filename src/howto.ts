// The menu's "How to play": the rules on one page, the goal and the building in sight, the rest folded by subject. What
// has a page of its own is only pointed to: the tutorial teaches, the Field Guide has every pathogen and form, the Atlas
// the organs, the laboratory its research. Every figure is read from the game, and the keys are the player's own.
import { COMBOS, COMBO_IDS } from './synergy';
import { CONFIG, LEVELS, NODE_TYPES, type NodeType, type PathogenType } from './config';
import { CHALLENGE_GOLD, CHECKPOINTS, TRIES } from './career';
import { nodeFullName } from './evolution';
import { keyLabel, type KeyAction } from './settings';
import { backRow, esc, listWords } from './text';
import { INFECT_LIVE } from './flags';

/** What draws the small pictures. */
export interface Pics { bug: (t: PathogenType | 'cell', size: number) => string; node: (t: NodeType) => string }
const pc = (x: number) => `${Math.round(x * 100)}%`;
const NUMBER = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
/** A word with its first letter large (a number that begins a sentence). */
const Cap = (w: string) => w.charAt(0).toUpperCase() + w.slice(1);
/** The two steps of a vessel's inflammation (how many nodes, how many more pathogens). */
const O = CONFIG.placement.overload;

/** `keys`: the player's keys (none on a touch screen). */
export function howToPlayHtml(pics: Pics = { bug: () => '', node: () => '' }, keys: Record<KeyAction, string> | null = null, infect: boolean = INFECT_LIVE): string {
  const C = CONFIG.cells, A = CONFIG.synergy.activation, D = CONFIG.antibiotic.drugs, split = CONFIG.splitting;
  const rule = (name: string, text: string) => `<li><b>${name}</b> ${text}</li>`, rules = (...xs: string[]) => `<ul class="rules">${xs.join('')}</ul>`;
  const fold = (title: string, html: string, open = false) => `<details${open ? ' open' : ''}><summary>${title}</summary>${html}</details>`;
  const nodes = NODE_TYPES.map((t) => `<li><img alt="" src="${pics.node(t)}" width="40" height="31"><span><b>${esc(nodeFullName(t, 1))}</b> · ${CONFIG.nodes[t].cost} energy<small>${esc(CONFIG.nodes[t].blurb)}</small></span></li>`).join('');
  const k = (x: string) => `<kbd>${esc(keyLabel(x))}</kbd>`;
  return `<h2>How to play</h2>
    <div class="howto">
      <p class="goal">${pics.bug('saureus', 34)}<span>Pathogens come up the vessels towards the organ in the middle, and each one that reaches it costs health. <b>Build between waves, send cells during them</b>, and keep the organ alive through its last wave, the boss.</span></p>
      ${fold('Between waves: build', `<p>A tag at each vessel's mouth shows what the next wave sends up it; red means nothing you have reaches it. Some waves are hidden: only their vessels are marked.</p>
        <p>Click beside a vessel, anywhere along its wall, and choose a lymph node. It fires at anything in its reach, on any vessel. Building costs <b>energy</b>, which kills and cleared waves bring in.</p>
        ${rules(
          rule('Evolve', 'a node twice on an organ: each form is stronger and learns something of its own.'),
          rule('Change your mind:', 'a node placed since the last wave is moved free or cancelled for all it cost; an older one sells for half.'),
          rule('Move', `a node between waves for ${pc(CONFIG.placement.moveCost)} of its price: it keeps all it has learnt.`),
          rule('Spread them out:', `${Cap(NUMBER[O[0].from] ?? `${O[0].from}`)} nodes on one vessel inflame it: ${O[0].pct}% more pathogens up it. ${Cap(NUMBER[O[1].from] ?? `${O[1].from}`)}, severely: ${O[1].pct}% instead. ${Cap(NUMBER[CONFIG.placement.congestion.steps[0].from] ?? `${CONFIG.placement.congestion.steps[0].from}`)} close together each work less well.`),
          rule('Repair', `what pathogens have worn down, for up to ${pc(CONFIG.nodeHealth.repair)} of its price. Nothing heals by itself, and a broken node is silent.`))}`, true)}
      ${fold(`The ${NUMBER[NODE_TYPES.length]} lymph nodes`, `<ul class="key">${nodes}</ul>
        ${rules(rule('Aim an IgG', `at one bacterium: ×${CONFIG.iggMatch.target} on it, ×${CONFIG.iggMatch.other} on any other. At most ${NUMBER[CONFIG.iggPerTarget]} may aim at the same one. Staph is always known; any other is borrowed for the organ, ${CONFIG.borrowTargetEnergy} energy.`))}`)}
      ${fold('In a wave: send cells', `<p>${pics.bug('cell', 26)} Click a vessel to send a <b>white cell</b> up it, ${C.white.energy} energy: it fights everything it touches until it dies or leaves the map. For another kind, pick it beside the map first. Hold the vessel to keep sending.</p>
        ${rules(
          rule(`Neutrophil (${C.neutrophil.energy}):`, `devours the first bacterium it meets and dies of it; a boss loses ${pc(C.neutrophil.bossShare)} of its health.`),
          rule(`Basophil (${C.basophil.energy}):`, `clings to the first pathogen it meets, and everything hits that ×${C.basophil.factor}. Best on a boss.`),
          rule(`Lymphocyte (${C.lymphocyte.energy}):`, `kills the first ${C.lymphocyte.kills} viruses it meets.`),
          rule(`Mast cell (${CONFIG.mastCell.energy}):`, `bursts at the first pathogen it meets, ${CONFIG.mastCell.damage} damage to all close by.`),
          rule('Fever,', `once an organ: for ${CONFIG.fever.dur} s every pathogen slows and burns, at the cost of a tenth of the organ's health.`),
          rule('Antibiotics,', `once researched: one vessel a wave, ${D.vanco.name.toLowerCase()} for thick-walled bacteria, ${D.genta.name.toLowerCase()} for thin-walled ones. What you dose often grows resistant.`))}`)}
      ${fold('What pathogens do', `<p>Click one to see its health and its tricks. The Field Guide keeps every kind you have met.</p>
        ${rules(
          rule('They divide.', `Every bacterium and virus splits in two if it lives ${split.bacterium.after === split.virus.after ? `${split.virus.after} s` : `long enough (${split.bacterium.after} s, a virus ${split.virus.after})`}: stop it sooner and there is one to kill, not two. A slowed one divides later.`),
          rule('Some bacteria come in a capsule,', `a jelly coat that lets ${pc(CONFIG.capsules.soak)} of the damage through. Only a combination opens it.`),
          rule('All harm nodes a little', 'as they pass, viruses quickest. Worse: Pseudomonas poisons, HIV seizes one at a time, and the flesh-eating strep tramples.'),
          rule('Hijacker viruses', 'turn a white cell against your nodes.'),
          rule('Bosses', `end every organ, one up every vessel. A red ring filling round one means its attack is coming: hurt it enough before then and the attack is broken, for ${CONFIG.bossAi.interruptPay} energy.`))}`)}
      ${fold('Combinations and immune activation', `<p>Some nodes and cells work together. Bring a pair close together on one vessel, before it divides, and it goes off by itself, named on the map; from then on the Field Guide says what it does.</p>
        <ul class="rules pairs">${COMBO_IDS.map((c) => `<li><b>${COMBOS[c].name}:</b> ${COMBOS[c].pair}</li>`).join('')}</ul>
        <p>Each one, and a fever, raises the <b>immune activation</b> beside the map. Past its first line your defences hit ${pc(A.heightenedDamage - 1)} harder; past the red one, a <b>cytokine storm</b>, ${pc(A.stormDamage - 1)} harder, but the organ loses 1 health every ${A.stormEvery} s (never its last).</p>`)}
      ${fold('The campaign', rules(
          rule('Organs:', `${LEVELS.length} of them, each with a twist of its own. Click the organ to see it.`),
          rule('Gold', `is paid for every wave cleared, won or lost, and a win adds more; losing an organ costs ${pc(CONFIG.defeatGoldLoss)} of what you hold. It buys lasting research in the Research Laboratory.`),
          rule(`${TRIES === 3 ? 'Three' : TRIES} tries`, `at the next organ to clear: starting it, restarting it and retrying a wave each use one. After the last, the run ends: back to a checkpoint (the ${listWords(CHECKPOINTS.map((id) => LEVELS.find((L) => L.id === id)!.title.replace(/^The /, '').toLowerCase()))}), and the gold in hand is lost. Research, stars and records stay.`),
          rule('Stars', 'for the health an organ keeps unlock rewards; its seals, in the Atlas, a lasting perk; contracts, in the laboratory, more gold.'),
          rule('Replay', `a cleared organ on Hard or Brutal: the first win pays its gold ×${CHALLENGE_GOLD.hard} or ×${CHALLENGE_GOLD.brutal}.`),
          rule('The body:', 'an organ lost spreads infection to its neighbours until they are cleared. A run is fought in one patient, and the harder ones pay more.')))}
      ${fold('Other ways to play', rules(
          rule('Daily Outbreak:', 'one organ a day under a special rule, the same for everyone, with the same research. A win pays gold once a day, and losing costs nothing.'),
          rule('Duels:', 'be the infection against the AI\'s defence, or hold an organ against its outbreak, on equal terms. Or send a friend a defence to break.'),
          infect ? rule('Infect a Friend:', 'draw up an outbreak and send it as a link. They defend, and can strike back.') : '',
          rule('Endless,', 'once every organ is cleared: organ after organ, each stage bigger, against an infection that adapts. Fall, and you retry that organ.')))}
      ${keys ? fold('Keys', `<p class="keysLine">${[`${k(keys.white)}${k(keys.neutrophil)}${k(keys.basophil)}${k(keys.lymphocyte)}${k(keys.mast)} pick a cell`, `${k('q')} to ${k(']')} send it up a vessel`, `${k(keys.fever)} fever`, `${k(keys.start)} start the wave`, `${k(keys.pause)} pause`, `${k(keys.speed)} speed`, `${k(keys.inspect)} look at a pathogen`, `${k(keys.sound)} sound`, `${k('escape')} close, or the menu`].map((x) => `<span>${x}</span>`).join('')}</p><p class="sub">Settings can change them, but for the vessels' row.</p>`) : ''}
    </div>
    ${backRow('<button data-menu="tutorial" class="primary">Play the tutorial</button>')}`;
}
