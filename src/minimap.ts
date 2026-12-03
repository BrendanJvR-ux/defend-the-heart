import type { VesselId } from './config';
import * as map from './level';
import { W, H } from './level';

/** One block of the small map: a route into the organ, drawn as a box near where it runs on the big map, `w` × `h`
 *  in map units (the small map shows the whole map, W × H). */
export interface MiniBlock { v: VesselId; x: number; y: number; w: number; h: number }

/** Block sizes, largest first: as big as the organ's number of routes leaves room for. */
const SIZES = [[400, 270], [340, 230], [290, 200], [250, 170], [210, 145]];
/** The organ is drawn at this share of its size on the small map. */
export const ORGAN_SCALE = 0.7;

let cacheKey = '', cache: MiniBlock[] = [];

/** The small map's blocks, one per route: each wants a spot on its route, past any fork (so a forked vessel's two
 *  branches get blocks of their own), and takes the free spot nearest it, clear of the blocks placed before it, the
 *  organ and the edges. */
export function miniBlocks(): MiniBlock[] {
  const key = `${map.LEVEL_INDEX}|${map.VESSEL_IDS.join(',')}|${map.VESSEL_IDS.map((v) => map.VESSELS[v].length.toFixed(0)).join(',')}`;
  if (key === cacheKey) return cache;
  for (const [w, h] of SIZES) {
    const out = place(w, h);
    if (out) { cacheKey = key; cache = out; return out; }
  }
  throw new Error('no room on the small map');
}

function place(BW: number, BH: number): MiniBlock[] | null {
  const hx = map.HEART.x, hy = map.HEART.y, gap = BW * 0.09;
  const keepX = BW / 2 + map.LEVEL.map.rx * ORGAN_SCALE + 16, keepY = BH / 2 + map.LEVEL.map.ry * ORGAN_SCALE + 16;
  const out: MiniBlock[] = [];
  for (const v of map.VESSEL_IDS) {
    const ves = map.VESSELS[v], f = map.forkAt(v);
    const want = map.pointAt(ves, isFinite(f) ? f + (ves.length - f) * 0.4 : ves.length * 0.4);
    let best: { x: number; y: number } | null = null, bd = Infinity;
    for (let x = BW / 2 + 8; x <= W - BW / 2 - 8; x += 10) {
      for (let y = BH / 2 + 8; y <= H - BH / 2 - 8; y += 10) {
        const d = (x - want.x) ** 2 + (y - want.y) ** 2;
        if (d >= bd) continue;
        if (Math.abs(x - hx) < keepX && Math.abs(y - hy) < keepY) continue;
        if (out.some((o) => Math.abs(o.x - x) < BW + gap && Math.abs(o.y - y) < BH + gap)) continue;
        bd = d; best = { x, y };
      }
    }
    if (!best) return null;
    out.push({ v, ...best, w: BW, h: BH });
  }
  return out;
}
/** The block under a point of the small map, or the nearest one within reach of a block's edge. */
export function miniBlockAt(p: { x: number; y: number }): VesselId | null {
  let best: VesselId | null = null, bd = 60;
  for (const b of miniBlocks()) {
    const d = Math.hypot(Math.max(0, Math.abs(p.x - b.x) - b.w / 2), Math.max(0, Math.abs(p.y - b.y) - b.h / 2));
    if (d === 0) return b.v;
    if (d < bd) { bd = d; best = b.v; }
  }
  return best;
}
