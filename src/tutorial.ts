// The guided first wave on the heart: nine steps, each waiting for the player. No DOM here: the screen
// asks what to show (tutorialText, tutorialTarget) and whether time should stop (tutorialHolds).
import { VESSELS, SITES, HEART, pointAt, type Vec } from './level';
import { nodeAt, type State } from './sim';
import { CONFIG, type VesselId } from './config';

export type TutStep = 'welcome' | 'map' | 'build' | 'nodes' | 'start' | 'send' | 'cells' | 'done';
export interface Tutorial { step: TutStep | null; baseNodes: number }

/** The vessel the tutorial teaches on (the heart's wave 1 comes up it). */
const VESSEL: VesselId = 'left';

export function startTutorial(s: State): Tutorial { return { step: 'welcome', baseNodes: s.nodes.length }; }

/** Steps the player finishes with a button rather than by playing. */
export const manualStep = (t: Tutorial) => t.step === 'welcome' || t.step === 'map' || t.step === 'nodes' || t.step === 'cells' || t.step === 'done';

/** Next / Got it / Close. */
export function tutorialNext(t: Tutorial) {
  if (t.step === 'welcome') t.step = 'map';
  else if (t.step === 'map') t.step = 'build';
  else if (t.step === 'nodes') t.step = 'start';
  else if (t.step === 'cells') t.step = 'done';
  else if (t.step === 'done') t.step = null;
}

/** A pathogen well on its way in (the heart's wave-1 nodes kill most before halfway, so a third of the way). */
const OPEN_AT = 0.3;
const halfwayIn = (s: State) => s.pathogens.some((p) => p.hp > 0 && p.s >= VESSELS[p.vessel].length * OPEN_AT);

/** Move on when the player has done what the current step asks. Call every frame. */
export function tutorialTick(t: Tutorial, s: State) {
  switch (t.step) {
    case 'build': if (s.nodes.length > t.baseNodes) t.step = 'nodes'; break;
    case 'start': if (s.phase !== 'prep') t.step = 'send'; break;
    case 'send': if (sent(s)) t.step = 'cells'; else if (s.phase !== 'combat') t.step = 'done'; break;
  }
}

/** The wave's white cell has been sent. */
const sent = (s: State) => s.cells.length > 0 || s.stock.white === 0;

/** Should time stand still? Only at the moment that can't wait: sending the white cell. */
export function tutorialHolds(t: Tutorial, s: State): boolean {
  if (s.phase !== 'combat') return false;
  return t.step === 'send' && !sent(s) && halfwayIn(s);
}

export type TutTarget = { site?: string; at?: Vec; panel?: 'start' | 'cells' | 'energy' };

/** What the callout points at. */
export function tutorialTarget(t: Tutorial, s: State): TutTarget | null {
  switch (t.step) {
    case 'build': {
      const site = SITES.filter((x) => x.vessel === VESSEL && x.index >= 0 && !nodeAt(s, x.id)).sort((a, b) => a.index - b.index)[2]
        ?? SITES.find((x) => !nodeAt(s, x.id));
      return site ? { site: site.id, at: { x: site.x, y: site.y } } : null;
    }
    case 'map': return { at: { x: HEART.x - 90, y: HEART.y } }; // (the callout keeps clear of the heart and its beads)
    case 'nodes': return { panel: 'energy' };
    case 'start': return { panel: 'start' };
    case 'send': {
      const lead = s.pathogens.filter((p) => p.hp > 0).sort((a, b) => b.s / VESSELS[b.vessel].length - a.s / VESSELS[a.vessel].length)[0];
      const v = lead?.vessel ?? VESSEL, ves = VESSELS[v], d = ves.length * 0.6;
      // a point on the vessel, a little ahead of the leading pathogen
      let i = 1; while (i < ves.cum.length - 1 && ves.cum[i] < d) i++;
      const a = ves.pts[i - 1], b = ves.pts[i], k = (d - ves.cum[i - 1]) / (ves.cum[i] - ves.cum[i - 1] || 1);
      return { at: { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k } };
    }
    case 'cells': return { panel: 'cells' };
    default: return null;
  }
}

/** What the callout should leave in view, in map units: the heart and its ring of health beads (with a little air
 *  round it), the vessel the tutorial teaches on (every stretch of it) and the lymph nodes guarding it, and the
 *  pathogens on the map. */
export function tutorialKeepClear(s: State): { x: number; y: number; r: number }[] {
  const out = [{ x: HEART.x, y: HEART.y + 4, r: 185 }];
  for (const x of SITES) if (x.vessel === VESSEL && nodeAt(s, x.id)) out.push({ x: x.x, y: x.y, r: 30 });
  const v = VESSELS[VESSEL];
  if (v) for (let d = 0; d <= v.length; d += 45) { const q = pointAt(v, d); out.push({ x: q.x, y: q.y, r: 26 }); }
  for (const p of s.pathogens) if (p.hp > 0 && VESSELS[p.vessel]) { const q = pointAt(VESSELS[p.vessel], p.s); out.push({ x: q.x, y: q.y, r: 30 }); }
  return out;
}

/** The callout's words for each step. */
/** `opening`: a first time on the heart, where the node kinds and cells open wave by wave (reveal.ts). */
export function tutorialText(t: Tutorial, s: State, opening = false): { title: string; body: string; button?: string } | null {
  switch (t.step) {
    case 'welcome': return { title: 'Defend the heart', body: 'Pathogens travel up the vessels towards the heart. Every one that reaches it costs health. Stop them. You won\'t see what is coming until a wave starts.', button: 'Next' };
    case 'map': return { title: 'Reading the screen', body: 'The dots round the heart are its health: when they are gone, the heart fails. The bar at the top shows its health, the wave and your energy, which pays for lymph nodes; every kill earns more. Click the heart at any time to see its health and its twist: here, a racing pulse makes pathogens a little faster.', button: 'Next' };
    case 'nodes': if (opening) return { title: 'Your first lymph node', body: `IgM (${CONFIG.nodes.igm.cost} energy) hits anything on its own vessel. More kinds open as the heart's waves go on, each marked new when it comes: IgA, which slows the fast viruses, then IgG, the sniper, then IgE, the heavy hitter. A node you placed since the last wave can be cancelled for a full refund. Click any node to see its numbers.`, button: 'Next' };
      return { title: 'Choosing lymph nodes', body: `There are four kinds. IgM (${CONFIG.nodes.igm.cost} energy) hits anything. IgA (${CONFIG.nodes.iga.cost}) hits weakly but slows, which helps against fast viruses. IgG (${CONFIG.nodes.igg.cost}) is aimed at one bacterium and hits it twice as hard, but other bacteria only half as hard. IgE (${CONFIG.nodes.ige.cost}) hits twice as hard from further away, but burns out after ${CONFIG.nodes.ige.burnsOutAfter} waves. A node only fires at its own vessel, and one you placed since the last wave can be cancelled for a full refund. Click any node to see it.`, button: 'Next' };
    case 'build': return { title: 'Place a lymph node', body: 'Every vessel starts with one free IgM lymph node. Add another: click the + marked here, beside the left vessel, and choose IgM. Lymph nodes fire antibodies at pathogens on their vessel.' };
    case 'start': return { title: 'Start the wave', body: 'Press Start wave when you are ready. You can build more between waves.' };
    case 'send': return tutorialHolds(t, s)
      ? { title: 'Send your white cell', body: 'The bacteria are on their way in. Click the left vessel to send your white cell up it: it walks out from the heart and fights everything it touches. (Time waits for you.)' }
      : { title: 'Watch them come', body: 'Bacteria are coming up the left vessel. When they are a third of the way in, you will send your white cell up it.' };
    case 'cells': if (opening) return { title: 'Cells to send', body: 'You get one white cell free every wave, and can send more for energy. Other cells join you over the heart\'s waves, each marked new: the neutrophil, which engulfs bacteria; the lymphocyte, a virus killer; the mast cell, which bursts in a crowd; and the basophil, for the boss. Pick one in the panel (or press its number), then click a vessel.', button: 'Next' };
      return { title: 'Cells to send', body: `You get one white cell free every wave. With energy you can send more, and other cells: a neutrophil (${CONFIG.cells.neutrophil.energy}) engulfs the first bacterium it meets; a basophil (${CONFIG.cells.basophil.energy}) clings to the first pathogen it meets, so everything hurts it twice as much, which is good against bosses; a lymphocyte (${CONFIG.cells.lymphocyte.energy}) kills ${CONFIG.cells.lymphocyte.kills} viruses; a mast cell (${CONFIG.mastCell.energy}) bursts at the first pathogen it meets. Pick one in the panel (or press its number), then click a vessel: it goes at once, paid for with energy (a free one waiting goes first).`, button: 'Got it' };
    case 'done': return { title: 'You have the basics', body: 'Clear the wave. Before each of the heart\'s next waves, a short note explains what is new. The wave hint at the top names what is coming and where, so build for it. Click any pathogen to see what it is.', button: 'Close' };
    default: return null;
  }
}
