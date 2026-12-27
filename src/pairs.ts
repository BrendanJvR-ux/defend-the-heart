// Whether two defences can really work together on a vessel. Standing on the same one is neither needed (a node hits
// whatever is in its reach, on any vessel) nor enough: an
// immune combination needs a stretch of it that both reach, on every branch the vessel divides into. The coming wave's
// card (src/wavePanel.ts) says so, and the simulated players of the balance lab build by it.
import { CONFIG, type NodeType, type VesselId } from './config';
import { type State, type LymphNode, nodeRange, CMP } from './sim';
import * as M from './level';
import type { ComboId } from './synergy';

/** What each combination needs: two kinds of node on the same vessel, or a node and a cell to send. */
export const NEEDS: Record<ComboId, { node: NodeType; with: NodeType | 'mast' | 'neutrophil' | 'lymphocyte' }> = {
  cascade: { node: 'igg', with: 'cmp' },
  agglut: { node: 'igm', with: 'cmp' },
  degran: { node: 'ige', with: 'mast' },
  net: { node: 'iga', with: 'neutrophil' },
  antiviral: { node: 'ifn', with: 'lymphocyte' },
};
/** The stretch (map px) both must reach, how finely a vessel is looked at, and how far a pathogen walks before
 *  complement's marks fade (px a second, a slow bacterium's pace). */
const STRETCH = 60, STEP = 12, PACE = 30;

/** How much of vessel `entry` a pair covers with these nodes: every branch ('all'), some ('part') or nothing ('none'). */
export function pairCover(s: State, id: ComboId, entry: VesselId, nodes: readonly LymphNode[] = s.nodes): 'all' | 'part' | 'none' {
  const need = NEEDS[id], mine = nodes, a = mine.filter((n) => n.type === need.node), pair = need.with in CONFIG.nodes, b = pair ? mine.filter((n) => n.type === need.with) : [];
  if (!a.length || (pair && !b.length)) return 'none';
  const last = pair ? CMP.last * PACE : 0;
  const reach = (ns: LymphNode[], q: { x: number; y: number }) => ns.some((n) => M.dist(M.siteById(n.site), q) <= nodeRange(s, n));
  const routes = M.routesOf(entry), good = routes.filter((v) => {
    let run = 0, marked = -Infinity;
    for (let d = 0; d < M.VESSELS[v].length; d += STEP) {
      const q = M.pointAt(M.VESSELS[v], d);
      if (pair && reach(b, q)) marked = d; // (the marks are carried on for a while past complement's reach)
      if (reach(a, q) && (!pair || d - marked <= last)) run += STEP;
      if (run >= STRETCH) return true;
    }
    return false;
  }).length;
  return good === routes.length ? 'all' : good ? 'part' : 'none';
}
