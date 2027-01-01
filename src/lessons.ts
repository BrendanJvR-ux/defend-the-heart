// The tutorial's lessons (2026-12-31): apart from the campaign, twelve little games on the heart's map, one for each
// kind of lymph node and one for each combination, a combination straight after the nodes it is made of. Each brings
// one to three pathogens up the left vessel, has the player do the one thing it teaches (place the node at a ringed
// place, or send the cell when time stops for it), and is won without losing any health by a player who does. Nothing
// in a lesson counts: it is played as a practice (src/practice.ts) with what every new player has, and every kind of
// node can be tried in it though the campaign opens them organ by organ. No DOM here, so all of it is tested
// (tests/lessons.test.ts): the coach that walks a player through a lesson is src/tutorial.ts.
import { CONFIG, LEVELS, organWord, type NodeType, type VesselId, type WaveGroup } from './config';
import { VESSELS, siteById } from './level';
import { practicePerks } from './practice';
import { HEART_REVEAL } from './reveal';
import { CMP, UNITS, newGame, nodeCost, type State, type Unit } from './sim';
import { COMBOS, type ComboId } from './synergy';

/** A node of a lesson, and the place it stands (a place of the heart's left vessel). */
export interface Placed { type: NodeType; site: string }
/** The moment a lesson's cell is to go, when time stops for it: a pathogen is well on its way in up the cell's vessel;
 *  an IgA has coated a bacterium; an IgE has struck; or the first pathogen is on the map. */
export type SendWhen = 'onItsWay' | 'coated' | 'struck' | 'seen';
export interface Lesson {
  /** The kind of node or the combination it teaches, by its own id (no two are alike). */
  id: string;
  node?: NodeType; combo?: ComboId;
  /** The nodes that stand already, free. */
  given: Placed[];
  /** The node the player places, at the ringed place. */
  build?: Placed;
  /** The cell the player sends, one waiting free. */
  send?: { unit: Unit; vessel: VesselId; when: SendWhen };
  /** Its one to three pathogens. */
  wave: WaveGroup[];
  /** Their health, as a share of what a new player's first wave on the heart would give them. */
  hp: number;
}

const staph = (count: number, interval: number, vessel: VesselId = 'left', start = 1): WaveGroup => ({ type: 'saureus', vessel, count, start, interval });
const viruses = (count: number): WaveGroup => ({ type: 'virus', vessel: 'left', count, start: 1, interval: 0.5 });
/** The left vessel's places, from the one nearest where the pathogens come in. */
const AHEAD = 'left-0', BEHIND = 'left-1';

/** In order. A node's own lesson spaces its pathogens so that no combination goes off by the way (two staph well apart
 *  for the complement, which an IgM behind it would otherwise bind together). */
export const LESSONS: Lesson[] = [
  // the basics with the first node: place it, start the wave, and send a white cell up a vessel no node guards
  { id: 'igm', node: 'igm', given: [], build: { type: 'igm', site: AHEAD }, send: { unit: 'white', vessel: 'lower', when: 'onItsWay' }, wave: [staph(2, 4), staph(1, 1, 'lower', 7)], hp: 0.15 },
  { id: 'iga', node: 'iga', given: [{ type: 'igm', site: BEHIND }], build: { type: 'iga', site: AHEAD }, wave: [viruses(3)], hp: 1 },
  { id: 'net', combo: 'net', given: [{ type: 'iga', site: AHEAD }], send: { unit: 'neutrophil', vessel: 'left', when: 'coated' }, wave: [staph(3, 1.5)], hp: 0.5 },
  { id: 'igg', node: 'igg', given: [], build: { type: 'igg', site: AHEAD }, wave: [staph(2, 3)], hp: 0.75 },
  { id: 'ige', node: 'ige', given: [], build: { type: 'ige', site: AHEAD }, wave: [staph(2, 3)], hp: 1 },
  { id: 'degran', combo: 'degran', given: [{ type: 'ige', site: AHEAD }], send: { unit: 'mast', vessel: 'left', when: 'struck' }, wave: [staph(3, 1)], hp: 1 },
  { id: 'cmp', node: 'cmp', given: [{ type: 'igm', site: BEHIND }], build: { type: 'cmp', site: AHEAD }, wave: [staph(2, 5)], hp: 0.5 },
  { id: 'agglut', combo: 'agglut', given: [{ type: 'cmp', site: AHEAD }], build: { type: 'igm', site: BEHIND }, wave: [staph(3, 1)], hp: 0.75 },
  { id: 'cascade', combo: 'cascade', given: [{ type: 'cmp', site: AHEAD }], build: { type: 'igg', site: BEHIND }, wave: [staph(3, 1.5)], hp: 1 },
  { id: 'ifn', node: 'ifn', given: [], build: { type: 'ifn', site: AHEAD }, wave: [viruses(3)], hp: 0.5 },
  { id: 'antiviral', combo: 'antiviral', given: [{ type: 'ifn', site: BEHIND }], send: { unit: 'lymphocyte', vessel: 'left', when: 'seen' }, wave: [viruses(3)], hp: 1 },
  { id: 'igd', node: 'igd', given: [{ type: 'igm', site: AHEAD }], build: { type: 'igd', site: BEHIND }, wave: [staph(2, 4)], hp: 0.75 },
];

/** A lesson's game: the heart with nothing on it but what the lesson gives, the energy for the node it asks for and no
 *  more, the cell it asks for waiting, and its own pathogens to come (src/sim.ts: `lesson`). */
export function lessonGame(i: number): State {
  const l = LESSONS[i];
  const s = newGame(0, { ...practicePerks(), pathogenHp: l.hp }, undefined, 0, 0);
  s.nodes = [];
  for (const g of l.given) s.nodes.push({ id: s.nextId++, site: g.site, vessel: siteById(g.site).vessel, type: g.type, cd: 0, flash: 0, targets: g.type === 'igg' ? ['saureus'] : [], wavesFought: 0 });
  s.energy = l.build ? nodeCost(s, l.build.type) : 0;
  for (const u of UNITS) s.stock[u] = l.send?.unit === u ? 1 : 0;
  s.lesson = { title: lessonWords(l).name, hint: '', groups: l.wave };
  s.plan = l.wave.flatMap((g) => Array.from({ length: g.count }, (_, k) => ({ type: g.type, vessel: g.vessel, at: g.start + k * g.interval })));
  return s;
}

/** What a lesson's build menu and cell bar show: the one node to build, the one cell to send. */
export const lessonOffers = (l: Lesson): { nodes: NodeType[]; units: Unit[] } => ({ nodes: l.build ? [l.build.type] : [], units: l.send ? [l.send.unit] : [] });

/** How far in a pathogen is "well on its way" (as the guided first wave always had it: a third of the way). */
const ON_ITS_WAY = 0.3;
/** Is this the moment the lesson's cell is to go? (Time stops on it until the cell has gone: src/tutorial.ts.) */
export function sendNow(l: Lesson, s: State): boolean {
  const w = l.send;
  if (!w || s.phase !== 'combat') return false;
  const live = s.pathogens.filter((p) => p.hp > 0);
  switch (w.when) {
    case 'onItsWay': return live.some((p) => p.vessel === w.vessel && p.s >= VESSELS[p.vessel].length * ON_ITS_WAY);
    case 'coated': return live.some((p) => (p.netT ?? 0) > 0);
    case 'struck': return live.some((p) => (p.igeT ?? 0) > 0);
    case 'seen': return live.some((p) => p.vessel === w.vessel);
  }
}
/** Has the lesson's cell gone this wave? */
export const cellSent = (l: Lesson, s: State) => !!l.send && (s.stats.sent?.[l.send.unit] ?? 0) > 0;

/** Its wave over, has the lesson shown what it teaches: the node placed (and the cell sent), or the combination gone off? */
export function lessonPassed(l: Lesson, s: State): boolean {
  if (s.phase !== 'victory') return false;
  if (l.combo) return (s.stats.combos?.[l.combo] ?? 0) > 0;
  return (!l.build || s.nodes.some((n) => n.type === l.build!.type)) && (!l.send || cellSent(l, s));
}

// ── The words ───────────────────────────────────────────────────────────────
export interface Card { title: string; body: string }
/** A lesson's cards: what it is (`intro`, read before anything is done), the node to place, the wave to start, what to
 *  watch, the cell to send when time stops and what it does once sent, and what was seen (`after`), or why the lesson
 *  did not show it (`missed`). `name`: the lesson's, and its wave's title. */
export interface Words { name: string; intro: Card[]; build?: Card; start: Card; watch: Card; send?: Card; sent?: Card; after: Card; missed: Card }

const N = CONFIG.nodes, S = CONFIG.synergy;
const pct = (x: number) => `${Math.round(x * 100)}%`;
/** A vessel of the heart's map and a cell, as a sentence has them ("left vessel", "mast cell"). */
export const vesselWord = (v: VesselId) => (LEVELS[0].map.vessels.find((x) => x.id === v)?.name ?? `${v} vessel`).toLowerCase();
/** When the campaign opens a kind of node: its organ, or on a first heart the wave that brings it. */
function opens(t: NodeType): string {
  const from = N[t].from;
  if (from != null) return `In the campaign it opens on the ${organWord(from)} (organ ${from + 1}).`;
  const w = HEART_REVEAL.find((r) => r.nodes.includes(t))?.wave;
  return w === 1 ? 'In the campaign it is yours from the first wave.' : w ? `In the campaign it opens on the heart's wave ${w}.` : 'In the campaign it opens once the heart is cleared.';
}
export const unitWord = (u: Unit) => (u === 'mast' ? 'mast cell' : CONFIG.cells[u].name.toLowerCase());
const build = (l: Lesson, title: string, where: string, more = ''): Card => ({ title, body: `Click the ringed place${where} and choose ${N[l.build!.type].short} (${N[l.build!.type].cost} energy).${more ? ` ${more}` : ''}` });
const start = (what: string): Card => ({ title: 'Start the wave', body: `Press Start wave. ${what}` });
const pick = (l: Lesson): Card => ({ title: `Send a ${unitWord(l.send!.unit)}`, body: `Pick the ${unitWord(l.send!.unit)} by the map (or press its number), then click the ${vesselWord(l.send!.vessel)}. (Time waits for you.)` });
const notPlaced = (t: NodeType): Card => ({ title: 'Once more', body: `The wave is over, but the ${N[t].short} was never placed. Try the lesson again: it is a short one.` });
const nodeName = (t: NodeType) => `${N[t].short}, the ${N[t].role}`;

const WORDS: Record<string, (l: Lesson) => Words> = {
  igm: (l) => ({
    name: nodeName('igm'),
    intro: [
      { title: 'Defend the heart', body: 'Pathogens travel up the vessels towards the heart. Each one that gets there costs it health. Your job: stop them.' },
      { title: 'Reading the screen', body: 'The red dots round the heart are its health. Energy, at the top, pays for everything you build and send; every kill earns more.' },
    ],
    build: build(l, 'Place a lymph node', ` beside the ${vesselWord('left')}`, 'The all-rounder: it strikes every pathogen that comes inside its ring.'),
    start: start(`Nothing moves until you do. Two staph will come up the ${vesselWord('left')}, past your IgM.`),
    watch: { title: 'Watch the IgM', body: `It strikes each staph inside its ring. A third is coming up the ${vesselWord(l.send!.vessel)}, where no node stands: time will stop there, so you can send a white cell.` },
    send: { title: 'Send a white cell', body: `Click the ${vesselWord(l.send!.vessel)} to send a white cell up it (one is waiting). It fights everything it touches. (Time waits for you.)` },
    sent: { title: 'Cells answer a vessel', body: 'The white cell walks out from the heart and fights what it meets. Nodes guard a place; cells go wherever you send them.' },
    after: { title: 'IgM learned', body: `The all-rounder: steady hits on bacteria and viruses alike. ${opens('igm')}` },
    missed: notPlaced('igm'),
  }),
  iga: (l) => ({
    name: nodeName('iga'),
    intro: [{ title: nodeName('iga'), body: `The cheapest node. Its quick, light hits (${N.iga.damage} each) slow whatever they strike to ${pct(N.iga.slow!)} for ${N.iga.slowSeconds} s, buying your other nodes time. Good against fast viruses.` }],
    build: build(l, 'Place the IgA', ', ahead of the IgM,'),
    start: start(`Three viruses come up the ${vesselWord('left')}: small, fast, and quickly past a node that works alone.`),
    watch: { title: 'Slowed', body: 'Each virus the IgA strikes turns sluggish, so the IgM behind it gets more shots at it before it is past.' },
    after: { title: 'IgA learned', body: `It does little harm itself, but whatever it slows stays longer in every ring. ${opens('iga')}` },
    missed: notPlaced('iga'),
  }),
  net: (l) => ({
    name: COMBOS.net.name,
    intro: [{ title: COMBOS.net.name, body: `${COMBOS.net.pair}. An IgA hit coats a bacterium for ${S.net.coat} s. A neutrophil eats the first bacterium it meets; if that one is coated, it casts a net that takes ${S.net.extra} more close by with it.` }],
    start: start(`Three staph come up the ${vesselWord('left')}, into the reach of the IgA that stands there.`),
    watch: { title: 'Wait for the coat', body: 'The IgA coats each staph it strikes. When the first is coated, time will stop so you can send a neutrophil.' },
    send: pick(l),
    sent: { title: 'On its way', body: 'The neutrophil runs out to meet the first staph. That one is coated, so its net will take the two beside it as well.' },
    after: { title: 'Immune Net learned', body: `One neutrophil, three staph: alone it would have eaten one. In the campaign the neutrophil joins you on the heart's wave ${HEART_REVEAL.find((r) => r.units.includes('neutrophil'))!.wave}.` },
    missed: { title: 'No net this time', body: 'The neutrophil must meet a staph the IgA has just coated, with other bacteria close by. Try the lesson again.' },
  }),
  igg: (l) => ({
    name: nodeName('igg'),
    intro: [{ title: nodeName('igg'), body: `Cheap, and aimed at one bacterium you pick: ×${CONFIG.iggMatch.target} damage on it, but ×${CONFIG.iggMatch.other} on every other bacterium and ×${CONFIG.iggMatch.nonBacterium} on viruses. Aim it at what a wave brings most of.` }],
    build: build(l, 'Place the IgG', '', 'Then aim it: pick Staph, the bacterium this wave brings.'),
    start: start(`Two staph come up the ${vesselWord('left')}: the IgG's chosen target.`),
    watch: { title: 'On target', body: 'Every hit on its target counts double. Click an IgG node at any time to see what it is aimed at.' },
    after: { title: 'IgG learned', body: `Re-aiming a placed IgG costs ${CONFIG.iggRetarget} energy, between waves. ${opens('igg')}` },
    missed: notPlaced('igg'),
  }),
  ige: (l) => ({
    name: nodeName('ige'),
    intro: [{ title: nodeName('ige'), body: `Twice an IgM's damage (${N.ige.damage} a hit) and the longest reach of any node that fires. But it burns out after ${N.ige.burnsOutAfter} waves, so build it for the waves that need it.` }],
    build: build(l, 'Place the IgE', '', 'See how wide its ring is.'),
    start: start(`Two staph come up the ${vesselWord('left')}, tougher than the last.`),
    watch: { title: 'Heavy hits', body: 'It reaches the staph early, and each hit takes a large bite out of them.' },
    after: { title: 'IgE learned', body: `The hardest hitter, from the farthest off, for a short life. ${opens('ige')}` },
    missed: notPlaced('ige'),
  }),
  degran: (l) => ({
    name: COMBOS.degran.name,
    intro: [{ title: COMBOS.degran.name, body: `${COMBOS.degran.pair}. A mast cell bursts at the first pathogen it meets: ${CONFIG.mastCell.damage} damage to all close by. Beside one an IgE has just struck it bursts harder and wider, stuns, and pays back ${pct(S.degran.refund)} of its energy.` }],
    start: start(`Three staph come up the ${vesselWord('left')}, into the IgE's long reach.`),
    watch: { title: 'Wait for the strike', body: 'When the IgE has struck a staph, time will stop so you can send a mast cell.' },
    send: pick(l),
    sent: { title: 'On its way', body: 'The mast cell bursts at the first staph it meets. The IgE has just struck there, so the burst is a bigger one.' },
    after: { title: `${COMBOS.degran.name} learned`, body: `That burst did ${Math.round(CONFIG.mastCell.damage * S.degran.damage)} damage, not ${CONFIG.mastCell.damage}, over a wider ring. In the campaign mast cells join you once the heart is cleared.` },
    missed: { title: 'No burst this time', body: `The mast cell must burst beside a pathogen the IgE has struck in the last ${S.degran.primed} s. Try the lesson again.` },
  }),
  cmp: (l) => ({
    name: nodeName('cmp'),
    intro: [{ title: nodeName('cmp'), body: `It barely hurts (${N.cmp.damage} a hit), but each hit leaves a mark, up to ${CMP.max}. Every mark makes everything else hurt its target more: ${pct(CMP.perMark * CMP.thick)} a mark on thick-walled staph, ${pct(CMP.perMark * CMP.thin)} on thin-walled bacteria.` }],
    build: build(l, 'Place the Complement', ', ahead of the IgM,'),
    start: start(`Two staph come up the ${vesselWord('left')}, one well behind the other.`),
    watch: { title: 'Marked', body: 'The small marks gathering on a staph are complement. The more it carries, the harder the IgM behind strikes it.' },
    after: { title: 'Complement learned', body: `A partner, not a fighter: build it ahead of your heavy hitters. ${opens('cmp')}` },
    missed: notPlaced('cmp'),
  }),
  agglut: (l) => ({
    name: COMBOS.agglut.name,
    intro: [{ title: COMBOS.agglut.name, body: `${COMBOS.agglut.pair}. An IgM strike on a pathogen carrying ${S.agglut.marks} or more complement marks binds the pathogens round it together: they stop for a moment and share the blow.` }],
    build: build(l, 'Place the IgM', ', behind the Complement node,'),
    start: start(`Three staph come up the ${vesselWord('left')} close together.`),
    watch: { title: 'Watch the clump', body: 'Marked by the complement, then struck by the IgM: the staph stop together, and all of them take the blow.' },
    after: { title: 'Agglutination learned', body: 'It needs a crowd: pathogens close together, complement first, then an IgM. Alone on its vessel, a marked pathogen is only struck.' },
    missed: { title: 'No clump this time', body: `The IgM must strike a staph carrying ${S.agglut.marks} complement marks while others are close by. Try the lesson again.` },
  }),
  cascade: (l) => ({
    name: COMBOS.cascade.name,
    intro: [{ title: COMBOS.cascade.name, body: `${COMBOS.cascade.pair}. An IgG strike on a pathogen carrying ${S.cascade.marks} or more complement marks bursts it open: a heavy hit for each mark, spreading to marked pathogens near it.` }],
    build: build(l, 'Place the IgG', ', behind the Complement node,', 'Aim it at Staph.'),
    start: start(`Three staph come up the ${vesselWord('left')}, marked by the complement on their way in.`),
    watch: { title: 'Watch for the burst', body: `When the IgG strikes a staph that carries ${S.cascade.marks} marks, every mark becomes a heavy hit of its own.` },
    after: { title: `${COMBOS.cascade.name} learned`, body: 'Marks first, then the aimed strike. A staph that dies of it passes the burst on to the marked ones near it.' },
    missed: { title: 'No cascade this time', body: `The IgG must strike a staph that carries ${S.cascade.marks} complement marks. Try the lesson again.` },
  }),
  ifn: (l) => ({
    name: nodeName('ifn'),
    intro: [{ title: nodeName('ifn'), body: `It fires nothing: it is a field. Viruses in it slow to ${pct(CONFIG.evolve.ifn.slow[0])}, and the leading ${CONFIG.evolve.ifn.burns} lose ${N.ifn.damage} health a second. Bacteria in it only slow a little.` }],
    build: build(l, 'Place the Interferon', '', 'Its ring is the field.'),
    start: start(`Three viruses come up the ${vesselWord('left')}.`),
    watch: { title: 'In the field', body: 'Inside the ring the viruses crawl, and the two in front wither. A field takes them two at a time: a swarm needs more.' },
    after: { title: 'Interferon learned', body: `White cells in a field cannot be hijacked, and nodes in it are shielded from viruses. ${opens('ifn')}` },
    missed: notPlaced('ifn'),
  }),
  antiviral: (l) => ({
    name: COMBOS.antiviral.name,
    intro: [{ title: COMBOS.antiviral.name, body: `${COMBOS.antiviral.pair}. A lymphocyte kills the first ${CONFIG.cells.lymphocyte.kills} viruses it meets. One that has passed through an interferon field is primed: it kills twice as many, and each kill ripples on to a virus close by.` }],
    start: start(`Three viruses come up the ${vesselWord('left')}, towards the interferon field.`),
    watch: { title: 'Wait for the viruses', body: 'When the first virus is on the map, time will stop so you can send a lymphocyte out through the field.' },
    send: pick(l),
    sent: { title: 'On its way', body: 'On its way out the lymphocyte passes through the field, and is primed for what it meets.' },
    after: { title: 'Antiviral Cascade learned', body: 'One primed lymphocyte, three viruses: alone it would have stopped at two. In the campaign lymphocytes join you once the heart is cleared.' },
    missed: { title: 'No cascade this time', body: 'The lymphocyte must pass through the interferon field before it meets the viruses. Try the lesson again.' },
  }),
  igd: (l) => ({
    name: nodeName('igd'),
    intro: [{ title: nodeName('igd'), body: `It fires nothing: every other node in its wide reach, on any vessel, does ${pct(CONFIG.evolve.igd.boost[0])} more damage. Several IgDs add up, to +${pct(CONFIG.evolve.igd.cap)} at most.` }],
    build: build(l, 'Place the IgD', '', 'Its ring reaches far: the IgM is well inside it.'),
    start: start(`Two staph come up the ${vesselWord('left')}, past the IgM.`),
    watch: { title: 'Boosted', body: 'The IgM strikes a fifth harder for as long as the IgD stands in reach of it.' },
    after: { title: 'IgD learned', body: `Stand an IgD where its reach covers your best nodes. ${opens('igd')}` },
    missed: notPlaced('igd'),
  }),
};

/** A lesson's cards. */
export const lessonWords = (l: Lesson): Words => WORDS[l.id](l);
