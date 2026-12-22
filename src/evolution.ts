// The lymph nodes' evolution: what each kind is called at each of its three levels (its title, kept beside its
// scientific class: "IgM — The Citadel"), what each form looks like in words, and the marks a node earns for what it
// has really done on this organ. Names and words only: nothing here changes how a game plays, and none of it is in
// CONFIG, so the rules stamp of a replay is untouched.
import { CONFIG, NODE_TYPES, type NodeType } from './config';

export type NodeLevel = 1 | 2 | 3;
export const MAX_LEVEL = 3;

export interface Evolution {
  /** The title at levels 1, 2 and 3. */
  titles: [string, string, string];
  /** The line the top form carries. */
  motto: string;
  /** Each form, as a field note. */
  forms: [string, string, string];
}

/** The brief's five titles a family, spread over the three levels the game has; interferon, complement and IgD have
 *  sequences of their own, by what they really do (a field against viruses, marks that open walls, a boost to the
 *  nodes around it). */
export const EVOLUTION: Record<NodeType, Evolution> = {
  igm: {
    titles: ['Guardian', 'Bastion', 'The Citadel'],
    motto: 'Where the bloodstream narrows, the Citadel stands.',
    forms: [
      'A plain rosette: five follicles round a hub, as the pentamer it secretes.',
      'The follicles swell into walled chambers, each tied to the hub by its own spoke.',
      'A pentamer fortress: five chambers behind buttressed walls, joined by a gilded ring.',
    ],
  },
  igg: {
    titles: ['Hunter', 'Marksman', 'The Last Word'],
    motto: 'Some infections require a final answer.',
    forms: [
      'A lean node in the colours of the bacterium it hunts.',
      'It grows a forked arm, the antibody\'s two tips, which turns to whatever it is aimed at.',
      'Two long arms held level like a drawn bow, tipped in gold: it does not look away.',
    ],
  },
  iga: {
    titles: ['Binder', 'Entangler', 'The Widow'],
    motto: 'Every escape route becomes another thread in her web.',
    forms: [
      'Two lobes under a thin secretory coat, with a single drip.',
      'Sticky strands reach out of the coat, a bead of mucus on each.',
      'The strands join into a turquoise web, the node at its hub.',
    ],
  },
  ige: {
    titles: ['Spark', 'Eruption', 'The Calamity'],
    motto: 'An immune response best observed from a distance.',
    forms: [
      'A granular node with a few ember cracks in its capsule.',
      'Blisters push through the capsule, and the cracks have joined.',
      'Swollen, packed with granules and splitting at the seams: it will not last, and does not mean to.',
    ],
  },
  ifn: {
    titles: ['Watchfire', 'Beacon', 'The Quarantine'],
    motto: 'Nothing that copies itself passes unannounced.',
    forms: [
      'A cell sending its warning out in dashed rings.',
      'Signal stalks rise from it, a bright bulb on each.',
      'A cordon closes round it: posts and a dashed line that never stops turning.',
    ],
  },
  cmp: {
    titles: ['Marker', 'Breaker', 'The Unmaker'],
    motto: 'Every wall is a door, given enough holes.',
    forms: [
      'A ring of proteins round a hole: the pore it punches.',
      'The ring grows claws that close on the pore.',
      'Two rings, one inside the other, with shards of membrane still caught in the teeth.',
    ],
  },
  igd: {
    titles: ['Messenger', 'Coordinator', 'The Conductor of War'],
    motto: 'A thousand cells acting with a single purpose.',
    forms: [
      'A pale node with an antibody\'s Y across it, lifting the nodes beside it.',
      'Branching arms carry its signal out, a knot at every fork.',
      'A crown of fine rays, each ending in a bead, beating time for everything in reach.',
    ],
  },
};

const lv = (n: number): NodeLevel => (n >= 3 ? 3 : n >= 2 ? 2 : 1);
/** A node kind's scientific class, as it is written everywhere ("IgM", "Interferon"). */
export const nodeClass = (t: NodeType) => CONFIG.nodes[t].short;
/** Its title at a level ("Bastion"). */
export const nodeTitle = (t: NodeType, level = 1) => EVOLUTION[t].titles[lv(level) - 1];
/** Class and title together ("IgM — Bastion"). */
export const nodeFullName = (t: NodeType, level = 1) => `${nodeClass(t)} — ${nodeTitle(t, level)}`;
/** The title of a node as it stands. */
export const titleOf = (n: { type: NodeType; level?: number }) => nodeTitle(n.type, n.level ?? 1);
export const fullNameOf = (n: { type: NodeType; level?: number }) => nodeFullName(n.type, n.level ?? 1);

/** What reaching `to` (2 or 3) adds, from the game's own numbers: the one line shown as a node evolves. */
export function levelGain(t: NodeType, to: 2 | 3): string {
  const NL = CONFIG.nodeLevels, st = CONFIG.nodes[t], reach = to === 3 ? `, +${Math.round((NL.range[2] - 1) * 100)}% reach` : '';
  if (t === 'igd') return `+${[25, 30][to - 2]}% for the nodes it boosts${reach}`;
  if (t === 'iga') return `slows to ${Math.round((st.slow ?? 1) * NL.igaSlow[to - 1] * 100)}% speed for ${Math.round((st.slowSeconds ?? 2) * NL.igaSlowTime[to - 1] * 10) / 10}s${reach}`;
  return `+${Math.round((NL.damage[to - 1] - 1) * 100)}% damage${reach}`;
}
/** The shortest true gain, for the banner over an evolving node ("+10% damage"). */
export const levelGainShort = (t: NodeType, to: 2 | 3) => levelGain(t, to).split(',')[0];

// ── Forms found: a form is discovered the first time one of the player's nodes reaches it ──
/** A form's key in the save ("igm:3"). */
export const formKey = (t: NodeType, level: number) => `${t}:${lv(level)}`;
export const ALL_FORMS: string[] = NODE_TYPES.flatMap((t) => [1, 2, 3].map((l) => formKey(t, l)));
/** Is a form known? Level 1 always is (it is on the build menu); the rest once found. */
export const formKnown = (found: readonly string[] | undefined, t: NodeType, level: number) => lv(level) === 1 || !!found?.includes(formKey(t, level));

// ── Veteran markings: small marks a node wears for what it has done on this organ. For show only. ──
export type Marking = 'firstBlood' | 'veteran' | 'centurion' | 'giantSlayer' | 'lastStand' | 'mvp';
export const MARKINGS: Record<Marking, { name: string; text: string; glyph: string }> = {
  firstBlood: { name: 'First Blood', text: 'Its first pathogen destroyed.', glyph: '•' },
  veteran: { name: 'Veteran', text: '25 pathogens destroyed on this organ.', glyph: '∧' },
  centurion: { name: 'Centurion', text: '100 pathogens destroyed on this organ.', glyph: 'C' },
  giantSlayer: { name: 'Giant Slayer', text: 'Struck the blow that felled a boss.', glyph: '♛' },
  lastStand: { name: 'Last Stand', text: 'Destroyed a pathogen while the organ was at critical health.', glyph: '♥' },
  mvp: { name: 'Most Valuable Node', text: 'Destroyed more than any other node in a wave.', glyph: '★' },
};
export const MARKING_IDS = Object.keys(MARKINGS) as Marking[];
export const MARK_KILLS = { veteran: 25, centurion: 100 };
/** What a node has earned, the grandest kill mark only (Centurion replaces Veteran, which replaces First Blood). */
export function markingsOf(n: { kills?: number; bossKills?: number; lastStand?: number; mvp?: number }): Marking[] {
  const out: Marking[] = [], k = n.kills ?? 0;
  if (k >= MARK_KILLS.centurion) out.push('centurion'); else if (k >= MARK_KILLS.veteran) out.push('veteran'); else if (k >= 1) out.push('firstBlood');
  if (n.bossKills) out.push('giantSlayer');
  if (n.lastStand) out.push('lastStand');
  if (n.mvp) out.push('mvp');
  return out;
}
