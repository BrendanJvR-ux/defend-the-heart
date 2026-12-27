// The Pathogen Field Guide's entries: what each kind is, how to tell it, what it does, and a tactical note drawn from
// its actual behaviour (and a second, unlocked by defeating it two different ways).
import { CONFIG, LEVELS, describeBug, type PathogenType } from './config';
import { CMP, IFN_BACTERIA_SLOW, isVirus, scrapesNodes } from './sim';

export interface GuideEntry { name: string; kind: string; looks: string; traits: string[]; note: string; second: string }

const LOOKS: Partial<Record<PathogenType, string>> = {
  saureus: 'Round bacteria in grape-like clusters.', spneumo: 'Violet, lancet-shaped pairs in a pale blue capsule.', listeria: 'Short rods tumbling end over end.',
  nmening: 'Bean-shaped bacteria face to face in pairs, in a heavy capsule.', ecoli: 'Plump pink rods with flagella all round.', kpneumo: 'Fat rods in a thick, glistening capsule.',
  virus: 'A small violet capsid, faceted, with a knob on every spike.', jumper: 'A pink capsid on two golden legs bent like springs, hopping along.', hijacker: 'A red, thorny capsid with two clawed arms to seize a cell with.',
  infected: 'One of your own white cells, red thorns breaking out through its membrane.', mtb: 'A slender red rod in a golden, waxy coat.', hpylori: 'A teal corkscrew with a tuft of flagella behind it.',
  salmonella: 'Orange rods ringed with many flagella.', spyogenes: 'Cocci in long chains.', paeruginosa: 'A slim blue-green rod with one long blue whip behind it.', chlamydia: 'A cell packed with tiny blue round bodies.',
  colony: 'A great golden clump of staph, crowned, with a red heart.', flu: 'A swollen violet capsid with small viruses budding from it.', meningo: 'A giant meningococcus pair in a thorny orange capsule.', hepatitis: 'A huge golden capsid round a red core, slowly mending.',
  sepsis: 'A great red hijacker with a red blood cell in its grip.', plasmodium: 'A ring-shaped parasite inside a red blood cell.', granuloma: 'A walled ball of bacteria and cells.',
  burrower: 'Three teal corkscrews wound into one another.', necrotizer: 'A dark chain of strep bristling with teeth.', herpes: 'A large amber capsid in a lumpy violet envelope.', hiv: 'A round blue virus studded with knobs, a cone inside it.',
  superbug: 'A clump of staph sheathed in riveted grey plates.', trojan: 'A red blood cell, until its shell splits open on a dark capsid.', biofilm: 'A mound of blue-green slime full of rods.',
  fluke: 'A coiled red worm with a sucker for a mouth.', mimic: 'Chains of strep grown into the shape of a heart.', plague: 'A bristling rod, stained dark at both ends.',
  storm: 'A fiery swirl of signalling proteins.', pandemic: 'A vast crowned virion, thorned all round, with a red gem at its core.',
};

/** The extra damage one complement mark adds on a pathogen with this share, in per cent. */
const pctMark = (share: number) => Math.round(CMP.perMark * share * 1000) / 10;
/** Which of the newer nodes suits it: complement's marks by its wall, interferon's field for viruses. */
export function nodeFit(t: PathogenType): string {
  const tx = CONFIG.pathogens[t].taxon, slows = `interferon only slows it a little (to ${Math.round(IFN_BACTERIA_SLOW * 100)}%)`;
  if (tx?.gram === '-') return `Complement suits it: thin-walled, so each mark makes everything hit it ${pctMark(CMP.thin)}% harder; put it beside your strongest nodes on its vessel. ${slows[0].toUpperCase() + slows.slice(1)}.`;
  if (tx) return `Complement's marks add only ${pctMark(CMP.thick)}% each (thick-walled), and ${slows}.`;
  if (isVirus(t) || t === 'infected') return `Interferon suits it: its field slows them all and burns two at a time. Complement's marks add only ${pctMark(CMP.virus)}% each.`;
  return `Complement's marks add only ${pctMark(CMP.virus)}% each, and ${slows}.`;
}

/** What your cells can do to a boss: the one that eats its kind takes a share of its health at once, and a basophil clings to it. */
export function cellsAgainst(t: PathogenType): string {
  const st = CONFIG.pathogens[t], C = CONFIG.cells;
  if (st.ignoresCells) return 'None of your cells can touch it.';
  const eats = (who: string, share: number) => `A ${who} takes ${share === 0.25 ? 'a quarter' : share === 0.125 ? 'an eighth' : `${Math.round(share * 100)}%`} of its health at once. `;
  return `${st.taxon ? eats('neutrophil', C.neutrophil.bossShare * (st.taxon.species === 'mtb' ? C.neutrophil.tbFactor : 1)) : isVirus(t) ? eats('lymphocyte', C.lymphocyte.bossShare) : ''}A basophil clings to it, and then everything does it ${C.basophil.factor === 2 ? 'twice' : `${C.basophil.factor} times`} the damage.`;
}

/** Where it comes, in campaign order. */
function comesIn(t: PathogenType): string {
  if (t === 'infected') return 'One of your own white cells, once a hijacker has got into it.';
  const where = LEVELS.filter((L) => L.waves.some((w) => w.groups.some((g) => g.type === t))).map((L) => L.title.replace(/^The /, '').toLowerCase());
  return where.length ? `Comes in: ${where.join(', ')}.` : CONFIG.pathogens[t].boss ? 'Comes in endless runs, and in outbreaks.' : 'Comes only in outbreaks: a duel\'s, or one a friend sends.';
}

export function guideEntry(t: PathogenType): GuideEntry {
  const st = CONFIG.pathogens[t], tx = st.taxon;
  const kind = st.boss ? 'Boss' : tx ? describeBug(t) : t === 'infected' ? 'Infected white cell' : t === 'plasmodium' ? 'Parasite' : 'Virus';
  const traits = [`${st.hp} health · speed ${st.speed} · ${st.heartDamage} organ damage.`, comesIn(t), nodeFit(t)];
  if (st.infects && !st.ability) traits.push(st.infectsMany ? 'Infects every white cell it touches.' : 'Infects the first white cell it touches.');
  if (st.slowImmune && !st.ability) traits.push('IgA cannot slow it.');
  // its own trick, and the lasting harm it does to nodes; then (for a boss, whose tricks are its whole fight) each in a line
  if (st.ability) traits.push(st.ability);
  if (st.toxin) traits.push('Its toxin wears down the lymph nodes it passes close by, for good (repair them between waves).');
  if (isVirus(t) && CONFIG.virusDrain.dps > 0) traits.push('Drains a little health from the lymph nodes it passes close by, for good; nodes in an interferon\'s field are shielded.');
  if (scrapesNodes(t)) traits.push('Scrapes a little health off the lymph nodes it passes close by, for good.');
  if (st.boss || !st.ability) {
    if (st.acidProof) traits.push('Acid-proof: stomach acid heals it.');
    if (st.regen) traits.push(`Heals ${st.regen} a second.`);
    if (st.sheds) traits.push(`Releases a ${CONFIG.pathogens[st.sheds.type].name.toLowerCase()} every ${st.sheds.every} s.`);
    if (st.splitInto) traits.push(`Bursts into ${st.splitInto.count} ${CONFIG.pathogens[st.splitInto.type].plural}.`);
    if (st.walled) traits.push('Walled: takes a quarter damage until enough antibodies have struck.');
    if (st.phase2) traits.push(`Second phase at half health: ${st.phase2.text}.`);
    if (st.hides || st.burrows) traits.push(st.burrows ? 'Burrows out of reach every few seconds.' : 'Hides in a red blood cell every few seconds.');
    if (st.frenzy) traits.push('Every antibody strike makes it faster.');
    if (st.blebs) traits.push('Sheds decoy blebs: each soaks up one antibody strike whole, and it grows another a few seconds later.');
    if (st.partners) traits.push('Comes in pairs: when one dies, its partner surges on, faster, for a few seconds.');
    if (st.dormant) traits.push('Goes dormant at half health, then wakes partly healed.');
    if (st.ignoresCells) traits.push('White cells can\'t touch it.');
    if (st.latches) traits.push(`Every ${st.latches.every} s it seizes the nearest lymph node: damaged for good, and silent until it seizes the next or dies.`);
    if (st.tramples) traits.push(`Tramples each lymph node it passes: ${st.tramples.hit} damage for good, and out for ${st.tramples.stun} s.`);
    if (st.jumps) traits.push('Leaps once to another vessel.');
    if (st.lodges) traits.push(`Lodges in the ${st.lodges.only ?? 'organ'} if it gets through: health lost every wave after.`);
    if (st.adapts) traits.push('Adapts: whatever kind of node hurts it most does less and less to it.');
    if (st.disguise) traits.push('Comes disguised as a red blood cell, unseen by nodes until something unmasks it; then it bursts out viruses.');
    if (st.shield) traits.push('A biofilm shield takes every hit first, and regrows once nothing has hit it for a few seconds.');
    if (st.steals) traits.push(`Feeds on your energy while it lives; killed, it gives back ${st.steals.refund} times what it took.`);
    if (st.rallies) traits.push('Rallies the pathogens round it: in its halo they take less damage and move faster.');
    if (st.inflames) traits.push('While it lives, immune activation climbs towards a cytokine storm.');
    if (st.final) traits.push('The final boss: it changes its attack each third of its health.');
    const atk = CONFIG.bossAttacks[t as keyof typeof CONFIG.bossAttacks]; const first = Array.isArray(atk) ? atk[0] : atk;
    if (first) traits.push(`Signature attack${Array.isArray(atk) ? 's' : ''}: ${Array.isArray(atk) ? atk.map((a) => a.name.toLowerCase()).join(', then ') : first.name.toLowerCase()}, after a wind-up that enough damage interrupts.`);
  }
  const species = tx ? CONFIG.pathogens[tx.species].plural : '';
  const note = st.adapts ? 'Mix your nodes: whichever kind does it most harm soon does less, so spread the work across kinds.'
    : st.disguise ? 'Your nodes cannot see it in disguise: send a cell up its vessel early to unmask it, with IgM ready for the viruses it lets out.'
    : st.shield ? 'Keep the pressure on: steady fire from several nodes keeps its shield from regrowing.'
    : st.steals ? 'Kill it fast: every few seconds it lives costs energy, though you win it back twice over.'
    : st.rallies ? 'Kill it first: the pathogens in its halo are tougher and faster while it lives.'
    : st.inflames ? 'Kill it before activation reaches the storm, and hold back a fever while it lives.'
    : st.ignoresCells ? 'White cells and neutrophils can\'t reach it: only lymph nodes stop it, so stack IgM and IgE far out on its vessel.'
    : st.infects ? 'It turns white cells against you: kill it with nodes, or send a lymphocyte, which it cannot take over.'
    : st.walled && st.walled.hits < 5 ? `Its clot halves only the first ${st.walled.hits} hits: let quick, light ones (IgA, IgG) strip it before the heavy ones land.`
    : st.walled ? 'Its wall soaks up most of every hit until enough antibodies land: many fast-firing nodes, or a neutrophil, break it.'
    : st.frenzy ? 'Each hit speeds it up: slow it with IgA where it enters and finish it fast with IgE.'
    : st.jumps ? 'It leaps to another vessel partway in: guard the inner stretch of more than one vessel.'
    : st.dormant ? 'It comes back healed: keep enough on its vessel to finish it after it wakes.'
    : tx ? `IgG aimed at ${species} hits it twice as hard; IgG aimed at anything else hits it half as hard.`
    : 'Fast and fragile: IgM and IgE finish it in a hit or two, and IgA slows the group so they land.';
  const second = st.boss ? `One comes up every vessel in its wave, each with a share of its health. ${cellsAgainst(t)} ${tx ? `${tx.gram === '+' ? 'Vancomycin' : 'Gentamicin'} works on it too, but less.` : 'Antibiotics do nothing to it.'}`
    : tx ? `It is ${tx?.gram === '+' ? 'thick-walled (Gram-positive), so vancomycin' : 'thin-walled (Gram-negative), so gentamicin'} is the antibiotic for it; a dose works on every ${species === '' ? 'bacterium' : species} in its vessel for its whole course, so it is best spent where a group is about to arrive.`
    : t === 'infected' ? 'An infected cell heads for the nearest lymph node on its vessel and knocks it out for the wave; nodes and white cells stop it.'
    : 'Antibiotics do nothing to it. Count on nodes, on white cells and lymphocytes, and on a basophil to make it easier to kill.';
  return { name: st.common ? `${st.common} (${st.name})` : st.name, kind, looks: LOOKS[t] ?? (st.short ?? ''), traits, note, second };
}
