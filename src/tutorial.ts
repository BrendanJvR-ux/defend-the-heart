// The guided first wave on the heart: ten steps, each waiting for the player. No DOM here: the screen
// asks what to show (tutorialText, tutorialTarget) and whether time should stop (tutorialHolds).
import { VESSELS, SITES, HEART, pointAt, siteById, type Vec } from './level';
import { roomCheck, unitPrice, type State } from './sim';
import { CONFIG, type VesselId } from './config';

export type TutStep = 'welcome' | 'map' | 'build' | 'nodes' | 'start' | 'send' | 'more' | 'cells' | 'done';
/** `other`/`fromId`: in the 'more' step, the second vessel the wave comes up, and the first id a cell sent now gets. */
export interface Tutorial { step: TutStep | null; baseNodes: number; other?: VesselId; fromId?: number }

/** The vessel the tutorial teaches on (the heart's wave 1 comes up it). */
const VESSEL: VesselId = 'left';

export function startTutorial(s: State): Tutorial { return { step: 'welcome', baseNodes: s.nodes.length }; }

/** Steps the player finishes with a button rather than by playing. */
export const manualStep = (t: Tutorial) => t.step === 'welcome' || t.step === 'map' || t.step === 'nodes' || t.step === 'more' || t.step === 'cells' || t.step === 'done';

/** Next / Got it / Not now / Close. */
export function tutorialNext(t: Tutorial) {
  if (t.step === 'welcome') t.step = 'map';
  else if (t.step === 'map') t.step = 'build';
  else if (t.step === 'nodes') t.step = 'start';
  else if (t.step === 'more') t.step = 'cells';
  else if (t.step === 'cells') t.step = 'done';
  else if (t.step === 'done') t.step = null;
}

/** A pathogen well on its way in (the heart's wave-1 nodes kill most before halfway, so a third of the way). */
const OPEN_AT = 0.3;
const halfwayIn = (s: State, v?: VesselId) => s.pathogens.some((p) => p.hp > 0 && (!v || p.vessel === v) && p.s >= VESSELS[p.vessel].length * OPEN_AT);

/** A vessel other than the one the tutorial teaches on that the wave still has pathogens coming up (on the map or
 *  still to come), if any: the first wave sends a few staph up the lower vessel too. */
export function otherFront(s: State): VesselId | null {
  const live = [...s.pathogens.filter((p) => p.hp > 0).map((p) => p.vessel), ...s.spawns.map((x) => x.vessel)];
  return live.find((v) => v !== VESSEL && VESSELS[v]) ?? null;
}
/** Can a white cell go now (one waiting, or the energy for one)? */
const canSendWhite = (s: State) => s.stock.white > 0 || s.energy >= unitPrice(s, 'white');
/** A cell has been sent up the second vessel since the 'more' step began. */
const sentOther = (t: Tutorial, s: State) => !!t.other && [...s.cells, ...s.masts].some((c) => c.vessel === t.other && c.id >= (t.fromId ?? 0));

/** Move on when the player has done what the current step asks. Call every frame. */
export function tutorialTick(t: Tutorial, s: State) {
  switch (t.step) {
    case 'build': if (s.nodes.length > t.baseNodes) t.step = 'nodes'; else if (s.phase !== 'prep') t.step = 'send'; break; // (the wave was started first: building is locked now, so go on to sending)
    case 'start': if (s.phase !== 'prep') t.step = 'send'; break;
    case 'send':
      if (sent(s)) {
        const other = otherFront(s);
        if (other && canSendWhite(s)) { t.step = 'more'; t.other = other; t.fromId = s.nextId; } else t.step = 'cells';
      } else if (s.phase !== 'combat') t.step = 'done';
      break;
    case 'more':
      if (sentOther(t, s)) t.step = 'cells';
      else if (s.phase !== 'combat') t.step = 'done';
      else if (!t.other || !otherFront(s) || (!canSendWhite(s) && !s.stock.white)) t.step = 'cells';
      break;
  }
}

/** A white cell has been sent this wave. */
const sent = (s: State) => s.cells.length > 0 || !canSendWhite(s); // (or it cannot be: no energy left for one)

/** Should time stand still? Only at the moments that can't wait: sending the white cell, and the second one up the
 *  other vessel once its pathogens are on their way in. */
export function tutorialHolds(t: Tutorial, s: State): boolean {
  if (s.phase !== 'combat') return false;
  if (t.step === 'more') return !!t.other && !sentOther(t, s) && halfwayIn(s, t.other);
  return t.step === 'send' && !sent(s) && halfwayIn(s);
}

/** A point on vessel v, a share `k` of the way in. */
function along(v: VesselId, k: number): Vec {
  const ves = VESSELS[v], d = ves.length * k;
  let i = 1; while (i < ves.cum.length - 1 && ves.cum[i] < d) i++;
  const a = ves.pts[i - 1], b = ves.pts[i], f = (d - ves.cum[i - 1]) / (ves.cum[i] - ves.cum[i - 1] || 1);
  return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f };
}
/** The vessel the wave's leading pathogen is on (the taught one before any is out). */
const leadVessel = (s: State): VesselId => s.pathogens.filter((p) => p.hp > 0).sort((a, b) => b.s / VESSELS[b.vessel].length - a.s / VESSELS[a.vessel].length)[0]?.vessel ?? VESSEL;
const vesselWord = (v: VesselId) => (VESSELS[v]?.name ?? 'the vessel').toLowerCase();

export type TutTarget = { site?: string; at?: Vec; panel?: 'start' | 'cells' | 'energy' };

/** What the callout points at. */
export function tutorialTarget(t: Tutorial, s: State): TutTarget | null {
  switch (t.step) {
    case 'build': {
      const open = SITES.filter((x) => roomCheck(s, x.id).ok), site = open.filter((x) => x.vessel === VESSEL).sort((a, b) => Math.abs(a.frac - 0.4) - Math.abs(b.frac - 0.4))[0] ?? open[0];
      return site ? { site: site.id, at: { x: site.x, y: site.y } } : null;
    }
    case 'map': return { at: { x: HEART.x - 90, y: HEART.y } }; // (the callout keeps clear of the heart and its beads)
    case 'nodes': return { panel: 'energy' };
    case 'start': return { panel: 'start' };
    case 'send': return { at: along(leadVessel(s), 0.6) }; // a point on the vessel, a little ahead of the leading pathogen
    case 'more': return t.other && VESSELS[t.other] ? { at: along(t.other, 0.6) } : null;
    case 'cells': return { panel: 'cells' };
    default: return null;
  }
}

/** What the callout should leave in view, in map units: the heart and its ring of health beads (with a little air
 *  round it), the vessel the tutorial teaches on (every stretch of it) and the lymph nodes guarding it, and the
 *  pathogens on the map. */
export function tutorialKeepClear(s: State, t?: Tutorial | null): { x: number; y: number; r: number }[] {
  const out = [{ x: HEART.x, y: HEART.y + 4, r: 185 }];
  const taught = t?.step === 'more' && t.other ? t.other : VESSEL; // (the second vessel, once the tutorial turns to it)
  for (const x of s.nodes.map((n) => siteById(n.site))) if (x.vessel === taught) out.push({ x: x.x, y: x.y, r: 30 });
  const v = VESSELS[taught];
  if (v) for (let d = 0; d <= v.length; d += 45) { const q = pointAt(v, d); out.push({ x: q.x, y: q.y, r: 26 }); }
  for (const p of s.pathogens) if (p.hp > 0 && VESSELS[p.vessel]) { const q = pointAt(VESSELS[p.vessel], p.s); out.push({ x: q.x, y: q.y, r: 30 }); }
  return out;
}

/** The callout's words for each step: a sentence or two each, about what is on the screen now. */
/** `opening`: a first time on the heart, where the node kinds and cells open wave by wave (reveal.ts). */
export function tutorialText(t: Tutorial, s: State, opening = false): { title: string; body: string; button?: string } | null {
  switch (t.step) {
    case 'welcome': return { title: 'Defend the heart', body: 'Pathogens travel up the vessels towards the heart. Each one that gets there costs it health. Your job: stop them.', button: 'Next' };
    case 'map': return { title: 'Reading the screen', body: 'The red dots round the heart are its health. Energy, at the top, pays for everything you build and send; every kill earns more.', button: 'Next' };
    case 'build': return { title: 'Place a lymph node', body: `Click beside the ${vesselWord(VESSEL)}, inside the ring, and choose IgM. A node can stand anywhere along a vessel's wall, with a little room between two; it fires at every pathogen in the ring round it.` };
    case 'nodes': if (opening) return { title: 'Your first lymph node', body: `IgM (${CONFIG.nodes.igm.cost} energy) hits anything in its reach. New kinds open as the waves go on, each marked new. A node placed since the last wave can be cancelled for a full refund: click it.`, button: 'Next' };
      return { title: 'Choosing lymph nodes', body: `IgM (${CONFIG.nodes.igm.cost}) hits anything. IgA (${CONFIG.nodes.iga.cost}) slows fast viruses. IgG (${CONFIG.nodes.igg.cost}) is aimed at one bacterium and hits it twice as hard. IgE (${CONFIG.nodes.ige.cost}) hits hardest, but burns out after ${CONFIG.nodes.ige.burnsOutAfter} waves. Click any node to see its numbers.`, button: 'Next' };
    case 'start': return { title: 'Start the wave', body: 'Press Start wave when you are ready. Between waves you can always build more.' };
    case 'send': return tutorialHolds(t, s)
      ? { title: 'Send a white cell', body: `Click the ${vesselWord(leadVessel(s))} to send a white cell up it (${s.stock.white > 0 ? 'one is waiting' : `${unitPrice(s, 'white')} energy`}). It fights everything it touches. (Time waits for you.)` }
      : { title: 'Watch them come', body: `Staph are coming up the ${vesselWord(leadVessel(s))}. When they are a third of the way in, time stops so you can send a white cell.` };
    case 'more': {
      const v = vesselWord(t.other ?? VESSEL), price = s.stock.white > 0 ? 'one is waiting' : `it costs ${unitPrice(s, 'white')} energy`;
      return tutorialHolds(t, s)
        ? { title: 'The second front', body: `Staph are on their way up the ${v}. Click it to send a white cell (${price}). (Time waits for you.)`, button: 'Not now' }
        : { title: 'A second front', body: `More staph will come up the ${v} too. Click it to send a white cell there as well (${price}).`, button: 'Not now' };
    }
    case 'cells': if (opening) return { title: 'Cells to send', body: 'Your cells stand by the map: pick one (or press its number), then click a vessel. Every cell is paid for with energy as it goes, and new kinds join you as the waves go on.', button: 'Got it' };
      return { title: 'Cells to send', body: `Pick a cell from those beside the map (or press its number), then click a vessel. A neutrophil (${CONFIG.cells.neutrophil.energy}) eats a bacterium; a basophil (${CONFIG.cells.basophil.energy}) makes a boss take double damage; a lymphocyte (${CONFIG.cells.lymphocyte.energy}) kills viruses; a mast cell (${CONFIG.mastCell.energy}) bursts in a crowd.`, button: 'Got it' };
    case 'done': return { title: 'You have the basics', body: 'Clear the wave. Before each new wave a short note explains what is new, and the tags where the vessels enter the map show what is coming up each one. Click any pathogen to see what it is.', button: 'Close' };
    default: return null;
  }
}
