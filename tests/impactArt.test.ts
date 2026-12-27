// The drawing of a hit and of a node being worn (src/impactArt.ts): what is drawn follows what really happened.
import { describe, it, expect } from 'vitest';
import { CONFIG, NODE_TYPES } from '../src/config';
import * as M from '../src/level';
import { newGame, startWave, step, STEP, placeNode, type Ring } from '../src/sim';
import { hitLook, hitPieces, bitesOn } from '../src/impactArt';
import { mk, quiet } from './players';

describe('A hit', () => {
  it('is noted with what threw it and what it struck, so that it is drawn in its own colour, on the body', () => {
    const s = newGame(0); s.energy = 9999; s.nodes = []; const w = M.wallsOf(M.entryOf(M.VESSEL_IDS[0])).find((x) => x.vessel === M.VESSEL_IDS[0] && x.at > 300)!;
    expect(placeNode(s, w.id, 'igm')).toBe(true); startWave(s); quiet(s); const p = mk(s, 'saureus', M.VESSEL_IDS[0], w.at); p.hp = p.maxHp = 1e6;
    let hit: Ring | undefined; for (let i = 0; i < 300 && !hit; i++) { step(s, STEP); hit = s.rings.find((r) => r.kind === 'nick'); }
    expect(hit?.by).toBe('igm'); expect(hit?.on).toBe(p.id); expect(hit!.dur).toBeGreaterThan(0.3);
  });
  it('flashes first, then throws its spray out and fades; nothing is left at its end', () => {
    expect(hitLook(0, 'medium').flash).toBeGreaterThan(0.9); expect(hitLook(0.5, 'medium').flash).toBe(0);
    let far = -1; for (let k = 0; k <= 1; k += 0.05) { const l = hitLook(k, 'heavy'); expect(l.reach).toBeGreaterThanOrEqual(far); far = l.reach; for (const v of [l.flash, l.fade]) { expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(1); } }
    expect(hitLook(1, 'heavy').fade).toBe(0);
  });
  it('is larger the heavier it is, and every antibody has a spray of its own', () => {
    const w = ['light', 'medium', 'heavy', 'decisive'] as const; for (let i = 1; i < 4; i++) { expect(hitLook(0.5, w[i]).reach).toBeGreaterThan(hitLook(0.5, w[i - 1]).reach); expect(hitPieces('igm', w[i], 1)).toBeGreaterThan(hitPieces('igm', w[i - 1], 1)); }
    for (const t of NODE_TYPES) expect(hitPieces(t, 'light', 1)).toBeGreaterThan(0);
    expect(hitPieces('igm', 'heavy', 0)).toBe(0); expect(hitPieces('igm', 'heavy', 0.3)).toBeLessThan(hitPieces('igm', 'heavy', 1));
  });
});

describe('A node being worn', () => {
  const scene = (type: 'saureus' | 'virus' | 'paeruginosa', off = 0) => { const s = newGame(0); startWave(s); quiet(s); const n = s.nodes[0], at = M.nearestOnVessel(M.VESSELS[n.vessel], M.siteById(n.site)).s; s.nodes = [n]; const p = mk(s, type, n.vessel, at - off); return { s, n, p }; };
  it('shows on the side of what wears it, only while something does', () => {
    const { s, n, p } = scene('saureus'), site = M.siteById(n.site), b = bitesOn(s); expect(b.length).toBe(1); expect(b[0].node).toBe(n);
    expect(Math.cos(b[0].a - Math.atan2(site.anchor.y - site.y, site.anchor.x - site.x))).toBeGreaterThan(0.8);
    p.decoy = true; expect(bitesOn(s)).toEqual([]);
    expect(bitesOn(scene('saureus', 260).s)).toEqual([]); expect(bitesOn(scene('virus').s)[0].fierce).toBe(true); expect(bitesOn(scene('paeruginosa').s)).toEqual([]); // (its poison is drawn already)
  });
  it('not on a node already broken, nor between waves', () => {
    const { s, n } = scene('saureus'); n.wear = CONFIG.nodeHealth.max; expect(bitesOn(s)).toEqual([]); n.wear = 0; s.phase = 'prep'; expect(bitesOn(s)).toEqual([]);
  });
});
