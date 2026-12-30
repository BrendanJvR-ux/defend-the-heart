// The vessels are spread better over the battlefield (the owner, 2026-12-29: "make better use of the distribution of
// the vessels on the battlefield, avoiding large open areas and clumped areas"). Nine organs were laid out anew; the
// liver and the stomach, the two with the least open ground, were left as they were. A vessel was not redrawn: it was
// turned as a whole about the point where it ends on the organ (a forked one about its fork, its branches bending at
// their one corner to reach the same ends), so its course, its length, its fork and its places to build are the ones
// it had. Its outer stretch, from where pathogens appear to where its own course begins, is exactly as long as it
// was: a turned vessel therefore begins where that length leaves it, up to 40 px inside the map's edge (under the fold
// of tissue the game draws where a vessel surfaces) or beyond it. Laying the vessels out more freely, or with longer
// outer stretches, covered more ground and moved the balance with it: both were measured and set aside (see
// DEVELOPMENT_PROGRESS.md). The figures below are measured on the game's own geometry (tests/spread.ts); RELEASED is
// the same measure of the maps as they were released on 2026-12-29 (commit 306ef55).
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { CONFIG, LEVELS, WORLD, zoomMap, type LevelDef } from '../src/config';
import { loadLevel, VESSELS, VESSEL_IDS } from '../src/level';
import { specials } from '../src/placement';
import { stageMap, newGame, resumeGame, placeNode, levelUpNode, nodeAt } from '../src/sim';
import { snapshot as saveGame } from '../src/career';
import { minSpacing } from '../src/placement';
import * as M from '../src/level';
import { routesOf, entryOf, siteById } from '../src/level';
import { spread, NEAR, OPEN, type Spread } from './spread';
import { leadIn } from '../src/draw';

type Edge = 'left' | 'right' | 'top' | 'bottom';
/** [drawn length, fork (0: none), outer stretch, where it ends x, y] */
type Route = [number, number, number, number, number];
const RELEASED: Record<string, { open: number; gap: number; clumped: number; sites: number; show: number; entries: Record<string, [Edge, number]>; routes: Record<string, Route> }> = {
  heart: { open: 0.288, gap: 596, clumped: 0.000, sites: 19, show: 1.340,
    entries: { left: ['left', 625], right: ['right', 725], lower: ['bottom', 400], upper: ['top', 1620] },
    routes: { left: [1158, 0, 247, 875, 608], right: [1156, 0, 249, 1125, 626], lower: [1042, 0, 152, 930, 745], upper: [1076, 0, 155, 1085, 492] } },
  lungs: { open: 0.252, gap: 719, clumped: 0.000, sites: 29, show: 1.180,
    entries: { left: ['left', 425], right: ['right', 845], lower: ['bottom', 760], upperLeft: ['top', 580], upperRight: ['top', 1420] },
    routes: { leftLower: [1213, 758, 247, 858, 645], leftUpper: [1147, 758, 247, 848, 551], rightUpper: [1213, 777, 249, 1152, 551], rightLower: [1169, 777, 249, 1142, 645], lowerRight: [938, 543, 153, 1079, 707], lowerLeft: [840, 543, 153, 921, 707], upperLeftOuter: [755, 533, 145, 859, 492], upperLeftInner: [803, 533, 145, 924, 454], upperRightInner: [823, 546, 143, 1076, 454], upperRightOuter: [762, 546, 143, 1141, 492] } },
  liver: { open: 0.062, gap: 358, clumped: 0.000, sites: 34, show: 1.130,
    entries: { portal: ['left', 1025], artery: ['right', 945], upperRight: ['top', 1700], upper: ['top', 620], lower: ['bottom', 1200], bile: ['left', 375] },
    routes: { portalLeft: [1508, 1229, 236, 839, 581], portalRight: [1683, 1229, 236, 996, 636], arteryLower: [1150, 665, 247, 1205, 610], arteryUpper: [1153, 665, 247, 1377, 562], upperRightInner: [847, 535, 141, 1277, 357], upperRightOuter: [723, 535, 141, 1380, 417], upperLeft: [625, 490, 149, 845, 386], upperRight: [793, 490, 149, 975, 338], lowerRight: [881, 513, 153, 1177, 639], lowerLeft: [853, 513, 153, 1021, 639], bileUpper: [1649, 1379, 240, 793, 445], bileLower: [1590, 1379, 240, 793, 522] } },
  kidney: { open: 0.252, gap: 668, clumped: 0.000, sites: 29, show: 1.210,
    entries: { left: ['left', 545], right: ['right', 705], upper: ['top', 1240], topLeft: ['top', 600], lower: ['bottom', 500] },
    routes: { leftUpper: [1151, 790, 245, 868, 545], leftLower: [1196, 790, 245, 875, 685], rightUpper: [1164, 765, 251, 1133, 586], rightLower: [1211, 765, 251, 1117, 698], upperInner: [660, 450, 155, 1035, 405], upperOuter: [781, 450, 155, 1111, 475], topLeftLower: [756, 564, 147, 887, 483], topLeftUpper: [792, 564, 147, 949, 412], lowerRight: [961, 618, 152, 1005, 789], lowerLeft: [899, 618, 152, 927, 761] } },
  spleen: { open: 0.206, gap: 508, clumped: 0.059, sites: 32, show: 1.160,
    entries: { left: ['left', 425], right: ['right', 425], lowerLeft: ['bottom', 500], lowerRight: ['bottom', 1500], upper: ['top', 800], lower: ['bottom', 1200] },
    routes: { leftUpper: [1133, 779, 246, 858, 512], leftLower: [1189, 779, 246, 843, 604], rightUpper: [1127, 777, 248, 1142, 517], rightLower: [1178, 777, 248, 1157, 604], lowerLeftInner: [904, 590, 158, 915, 790], lowerLeftOuter: [914, 590, 158, 862, 714], lowerRightInner: [850, 572, 140, 1125, 739], lowerRightOuter: [863, 572, 140, 1059, 807], upperLeft: [630, 502, 145, 962, 395], upperRight: [648, 502, 145, 1037, 395], lower: [635, 0, 153, 1003, 821] } },
  marrow: { open: 0.150, gap: 416, clumped: 0.016, sites: 32, show: 1.150,
    entries: { topLeft: ['top', 360], topMid: ['top', 1060], topRight: ['top', 1640], bottomLeft: ['bottom', 360], bottomMid: ['bottom', 940], bottomRight: ['bottom', 1640] },
    routes: { topLeftOuter: [925, 581, 147, 771, 538], topLeftInner: [1012, 581, 147, 885, 491], topMid: [680, 0, 149, 1023, 478], topRightOuter: [961, 610, 155, 1229, 538], topRightInner: [1070, 610, 155, 1115, 491], bottomLeftOuter: [1003, 632, 152, 772, 673], bottomLeftInner: [1115, 632, 152, 886, 719], bottomMid: [708, 0, 148, 977, 732], bottomRightOuter: [993, 620, 151, 1228, 673], bottomRightInner: [1105, 620, 151, 1114, 719] } },
  stomach: { open: 0.097, gap: 455, clumped: 0.000, sites: 42, show: 1.200,
    entries: { topLeft: ['top', 380], top: ['top', 1020], topRight: ['top', 1620], left: ['left', 625], right: ['right', 625], bottomLeft: ['bottom', 380], bottomRight: ['bottom', 1500] },
    routes: { topLeftOuter: [951, 571, 147, 823, 544], topLeftInner: [1015, 571, 147, 902, 487], top: [646, 0, 147, 1001, 468], topRightOuter: [989, 600, 155, 1177, 544], topRightInner: [1077, 600, 155, 1098, 487], leftLower: [1069, 802, 245, 801, 667], leftUpper: [1048, 802, 245, 801, 583], right: [1041, 0, 251, 1207, 625], bottomLeftOuter: [994, 617, 152, 823, 706], bottomLeftInner: [1087, 617, 152, 902, 763], bottomRightOuter: [905, 535, 152, 1177, 706], bottomRightInner: [861, 535, 152, 1098, 763] } },
  lymphnode: { open: 0.089, gap: 400, clumped: 0.003, sites: 34, show: 1.210,
    entries: { topLeft: ['top', 380], top: ['top', 1020], topRight: ['top', 1620], left: ['left', 625], right: ['right', 625], bottomLeft: ['bottom', 380], bottomRight: ['bottom', 1620] },
    routes: { topLeftOuter: [959, 571, 147, 831, 545], topLeftInner: [1021, 571, 147, 907, 487], top: [646, 0, 147, 1001, 468], topRightOuter: [997, 600, 155, 1169, 545], topRightInner: [1081, 600, 155, 1093, 487], leftUpper: [1054, 708, 245, 805, 592], leftLower: [1089, 708, 245, 805, 658], rightUpper: [1052, 726, 247, 1195, 592], rightLower: [1100, 726, 247, 1195, 658], bottomLeftOuter: [1002, 617, 152, 831, 705], bottomLeftInner: [1091, 617, 152, 907, 763], bottomRight: [1008, 0, 151, 1134, 741] } },
  skin: { open: 0.217, gap: 527, clumped: 0.065, sites: 29, show: 1.140,
    entries: { left: ['left', 555], right: ['right', 555], topMid: ['top', 1000], bottomLeft: ['bottom', 500], bottomMid: ['bottom', 1000], bottomRight: ['bottom', 1500] },
    routes: { leftUpper: [1025, 691, 246, 731, 513], leftLower: [1084, 691, 246, 731, 597], rightUpper: [1003, 707, 248, 1269, 513], rightLower: [1101, 707, 248, 1269, 597], topMid: [582, 0, 155, 1002, 438], bottomLeftOuter: [952, 646, 152, 800, 640], bottomLeftInner: [1065, 646, 152, 902, 665], bottomMid: [775, 0, 142, 999, 672], bottomRightOuter: [946, 643, 150, 1200, 640], bottomRightInner: [1058, 643, 150, 1098, 665] } },
  knee: { open: 0.174, gap: 595, clumped: 0.000, sites: 28, show: 1.200,
    entries: { left: ['left', 625], upperLeft: ['top', 630], upperRight: ['right', 245], lowerRight: ['right', 1005], lowerLeft: ['bottom', 760] },
    routes: { leftUpper: [1162, 867, 246, 850, 562], leftLower: [1112, 867, 246, 850, 688], upperLeftOuter: [725, 518, 143, 907, 458], upperLeftInner: [813, 518, 143, 997, 419], upperRightInner: [1231, 954, 250, 1093, 458], upperRightOuter: [1293, 954, 250, 1149, 560], lowerRightUpper: [1228, 979, 248, 1150, 688], lowerRightLower: [1246, 979, 248, 1094, 790], lowerLeftInner: [750, 575, 157, 1003, 832], lowerLeftOuter: [802, 575, 157, 910, 794] } },
  eye: { open: 0.208, gap: 455, clumped: 0.000, sites: 27, show: 1.250,
    entries: { topLeft: ['top', 400], topRight: ['top', 1600], left: ['left', 765], right: ['right', 765], bottom: ['bottom', 1000] },
    routes: { topLeftInner: [973, 642, 145, 888, 516], topLeftOuter: [1070, 642, 145, 852, 572], topRightInner: [995, 701, 156, 1112, 516], topRightOuter: [1066, 701, 156, 1148, 572], leftLower: [1146, 891, 248, 860, 697], leftUpper: [1183, 891, 248, 843, 634], rightUpper: [1180, 897, 251, 1157, 634], rightLower: [1136, 897, 251, 1140, 697], bottomLeft: [809, 487, 145, 923, 762], bottomRight: [708, 487, 145, 1077, 762] } },
};
/** The vessel within reach (180 px) of each node a game begins with, as released: an average over the routes of its
 *  vessel. An organ's first waves are fought by these nodes, so a course that left less of a vessel in their reach
 *  would make the organ harder though no number had changed. */
const FREE: Record<string, Record<string, number>> = {
  heart: { 'left-1': 440, 'right-1': 352, 'lower-1': 368, 'upper-1': 440 },
  lungs: { 'leftLower-1': 428, 'rightUpper-1': 430, 'lowerRight-1': 456, 'upperLeftOuter-1': 506, 'upperRightInner-1': 506 },
  liver: { 'portalLeft-1': 348, 'arteryLower-1': 370, 'upperRightInner-1': 456, 'upperLeft-1': 440, 'lowerRight-1': 456, 'bileUpper-1': 484 },
  kidney: { 'leftUpper-1': 420, 'rightUpper-1': 350, 'upperInner-1': 380, 'topLeftLower-1': 376, 'lowerRight-1': 496 },
  spleen: { 'leftUpper-1': 400, 'rightUpper-1': 412, 'lowerLeftInner-1': 420, 'lowerRightInner-1': 352, 'upperLeft-1': 454, 'lower-0': 412 },
  marrow: { 'topLeftOuter-1': 350, 'topMid-1': 304, 'topRightOuter-1': 442, 'bottomLeftOuter-1': 450, 'bottomMid-1': 404, 'bottomRightOuter-1': 450 },
  stomach: { 'topLeftOuter-1': 510, 'top-1': 424, 'topRightOuter-1': 372, 'leftLower-1': 356, 'right-1': 360, 'bottomLeftOuter-1': 466, 'bottomRightOuter-1': 318 },
  lymphnode: { 'topLeftOuter-1': 338, 'top-1': 420, 'topRightOuter-1': 436, 'leftUpper-1': 410, 'rightUpper-1': 422, 'bottomLeftOuter-1': 444, 'bottomRight-1': 440 },
  skin: { 'leftUpper-1': 358, 'rightUpper-1': 350, 'topMid-1': 332, 'bottomLeftOuter-1': 476, 'bottomMid-1': 412, 'bottomRightOuter-1': 352 },
  knee: { 'leftUpper-1': 376, 'upperLeftOuter-1': 350, 'upperRightInner-1': 280, 'lowerRightUpper-1': 380, 'lowerLeftInner-1': 474 },
  eye: { 'topLeftInner-1': 346, 'topRightInner-1': 412, 'leftLower-1': 268, 'rightUpper-1': 268, 'bottomLeft-1': 418 },
};
/** What the new layouts hold to, organ by organ: the share of the map farther than OPEN (260) from every vessel and
 *  the organ, how far the emptiest place is from the nearest of them, and the share of the vessels that runs within
 *  NEAR (120) of another outside the last stretch before the organ. (What each was at its release is in RELEASED.) */
const WANT: Record<string, { open: number; gap: number; clumped: number }> = {
  heart: { open: 0.203, gap: 496, clumped: 0 }, lungs: { open: 0.226, gap: 664, clumped: 0 }, kidney: { open: 0.243, gap: 562, clumped: 0 },
  spleen: { open: 0.160, gap: 453, clumped: 0.025 }, marrow: { open: 0.117, gap: 398, clumped: 0 }, lymphnode: { open: 0.075, gap: 390, clumped: 0 },
  skin: { open: 0.155, gap: 507, clumped: 0 }, knee: { open: 0.144, gap: 530, clumped: 0 }, eye: { open: 0.171, gap: 466, clumped: 0 },
};
// (The heart's, the kidney's and the eye's are the layouts the scripted reference players of tests/game.test.ts accept.
// A first layout of each had a little less open ground, 0.196, 0.234 and 0.156 of the map: on that heart a new named
// place beside the upper vessel let the clumsy player win on Easy, on that kidney the Easy career lost three times,
// and that eye's right and upper right vessels ran 37 px apart where the game keeps them more than 40.)
const AS_RELEASED = ['liver', 'stomach'];
const LAID_ANEW = LEVELS.map((L) => L.id).filter((id) => !AS_RELEASED.includes(id));
/** How much a turned vessel's own course may differ from the released one as it is drawn (its corner points are
 *  written to a tenth of a pixel, the corner where it leaves its outer stretch is rounded at another angle, and a fork
 *  may have moved a few px for its branches to reach the same ends), in px. */
const OWN = 21, FORK = 13, END = 8; // (the most is the eye's upper right inner branch, 20 px shorter of 839: it keeps 46 px from the right vessel)
/** A turned vessel's outer stretch is written as long as it was, to the pixel (`ext`). As it is drawn it may differ by
 *  this much, px: the corner into its own course is rounded at another angle. */
const OUTER = 16;
/** Where a vessel laid out anew may begin, in px beyond the edge it comes in by (inside: on the map itself). As
 *  released every vessel began 40 px beyond its edge. */
const BEGINS = { inside: 40, beyond: 70 };
/** The vessel within reach of each of an organ's starting nodes now. */
const reachAt = (i: number): Record<string, number> => {
  const s = newGame(i), o: Record<string, number> = {};
  for (const n of s.nodes) {
    const site = siteById(n.site), routes = routesOf(entryOf(site.vessel));
    let a = 0;
    for (const id of routes) { const V = VESSELS[id]; for (let k = 0; k < V.cx.length; k++) if (Math.hypot(V.cx[k] - site.x, V.cy[k] - site.y) <= 180) a += 4; }
    o[n.site] = Math.round(a / routes.length);
  }
  return o;
};

const now = new Map<string, Spread>();
const at = (id: string) => { let s = now.get(id); if (!s) { s = spread(LEVELS.findIndex((L) => L.id === id)); now.set(id, s); } return s; };

describe('the vessels are spread over the battlefield', () => {
  it('every organ is here, with the vessels, forks and outer stretches it was released with', () => {
    expect(LEVELS.map((L) => L.id)).toEqual(Object.keys(RELEASED));
    for (const L of LEVELS) {
      const s = at(L.id), was = RELEASED[L.id];
      expect(Object.keys(s.lengths), L.id).toEqual(Object.keys(was.routes));
      expect(Object.keys(s.entriesAt), L.id).toEqual(Object.keys(was.entries));
      for (const [v, r] of Object.entries(was.routes)) expect(isFinite(s.forks[v]), `${L.id} ${v} forks`).toBe(r[1] > 0);
    }
  });
  it('less of each map lies far from every vessel than at its release, and its emptiest place is no emptier', () => {
    expect(LAID_ANEW.length).toBe(9);
    for (const id of LAID_ANEW) {
      const s = at(id), was = RELEASED[id], want = WANT[id];
      expect(s.open, `${id}: the share farther than ${OPEN} px`).toBeLessThanOrEqual(want.open);
      expect(s.gap, `${id}: its emptiest place, at ${s.gapAt.x},${s.gapAt.y}`).toBeLessThanOrEqual(want.gap);
      // (every one of the nine has less open ground than it had: the kidney by one point of its map, where its
      // emptiest place is 108 px nearer a vessel, the others by 1.5 to 8.7 points; the eye's emptiest place is 9 px
      // emptier for a fifth less open ground)
      expect(want.open, `${id}: against its release`).toBeLessThan(was.open - 0.008); expect(want.gap, id).toBeLessThanOrEqual(was.gap + 12);
    }
    const mean = (f: (id: string) => number) => LAID_ANEW.reduce((a, id) => a + f(id), 0) / LAID_ANEW.length;
    expect(mean((id) => RELEASED[id].open), 'at the release').toBeGreaterThan(0.2);
    expect(mean((id) => at(id).open), 'now, over the nine organs').toBeLessThan(0.165);
    // the three with a quarter of their map open at the release, and the two whose vessels ran most bunched
    for (const id of ['heart', 'lungs', 'kidney']) { expect(RELEASED[id].open, id).toBeGreaterThan(0.25); expect(at(id).open, id).toBeLessThan(0.245); }
    expect(at('heart').open).toBeLessThan(RELEASED.heart.open - 0.08); expect(at('skin').open).toBeLessThan(RELEASED.skin.open - 0.06);
    expect(at('spleen').open).toBeLessThan(RELEASED.spleen.open - 0.045); expect(at('eye').open).toBeLessThan(RELEASED.eye.open - 0.035);
    expect(at('heart').gap).toBeLessThan(RELEASED.heart.gap - 100); expect(at('kidney').gap).toBeLessThan(RELEASED.kidney.gap - 100);
  });
  it('vessels that ran bunched run apart: outside the last stretch before the organ, far less of them lies within reach of another', () => {
    for (const L of LEVELS) expect(at(L.id).clumped, `${L.id}: the share of its vessels within ${NEAR} px of another`).toBeLessThanOrEqual((WANT[L.id]?.clumped ?? RELEASED[L.id].clumped) + 1e-9);
    const had = Object.entries(RELEASED).filter(([, r]) => r.clumped > 0).map(([id]) => id);
    expect(had, 'organs that had such stretches at the release').toEqual(['spleen', 'marrow', 'lymphnode', 'skin']);
    // (the marrow's, the lymph node's and the skin's are gone; the spleen, whose vessels crowd its lower half, keeps
    // two fifths of what it had)
    for (const id of had) expect(at(id).clumped, id).toBeLessThanOrEqual(RELEASED[id].clumped * 0.45);
    expect(at('marrow').clumped).toBe(0); expect(at('lymphnode').clumped).toBe(0); expect(at('skin').clumped).toBe(0);
  });
  it('no vessel crosses another', () => {
    for (const L of LEVELS) expect(at(L.id).crossings, L.id).toEqual([]);
  });
  it('the liver and the stomach are as they were released', () => {
    for (const id of AS_RELEASED) {
      const s = at(id), was = RELEASED[id];
      expect(s.open, id).toBeCloseTo(was.open, 3); expect(Math.round(s.gap), id).toBe(was.gap);
      for (const [v, r] of Object.entries(was.routes)) expect([s.lengths[v], isFinite(s.forks[v]) ? s.forks[v] : 0, s.exts[v], s.ends[v].x, s.ends[v].y], `${id} ${v}`).toEqual(r);
      for (const [v, e] of Object.entries(was.entries)) expect([s.entriesAt[v].edge, s.entriesAt[v].t], `${id} ${v}`).toEqual(e);
    }
  });
});

describe('each vessel is still the vessel it was', () => {
  it('it comes in by the edge its name says, in the same order along that edge, clear of the corners and of its neighbour', () => {
    for (const L of LEVELS) {
      const s = at(L.id), was = RELEASED[L.id];
      for (const [v, e] of Object.entries(was.entries)) expect(s.entriesAt[v].edge, `${L.id} ${v}`).toBe(e[0]);
      for (const edge of ['left', 'right', 'top', 'bottom'] as const) {
        const order = (of: Record<string, { edge: Edge; t: number } | [Edge, number]>) => Object.entries(of).map(([v, e]) => (Array.isArray(e) ? { v, edge: e[0], t: e[1] } : { v, ...e })).filter((e) => e.edge === edge).sort((a, b) => a.t - b.t);
        const on = order(s.entriesAt), span = edge === 'left' || edge === 'right' ? WORLD.h : WORLD.w;
        expect(on.map((e) => e.v), `${L.id}: along the ${edge} edge`).toEqual(order(was.entries).map((e) => e.v));
        for (const e of on) { expect(e.t, `${L.id} ${e.v}: off the corner`).toBeGreaterThanOrEqual(150); expect(e.t).toBeLessThanOrEqual(span - 150); }
        for (let i = 1; i < on.length; i++) expect(on[i].t - on[i - 1].t, `${L.id}: ${on[i - 1].v} and ${on[i].v} on the ${edge} edge`).toBeGreaterThanOrEqual(280);
      }
    }
  });
  it('it keeps its course: its own stretch is as long as it was, forks where it did and ends where it did', () => {
    for (const L of LEVELS) {
      const s = at(L.id), was = RELEASED[L.id];
      for (const [v, r] of Object.entries(was.routes)) {
        const say = `${L.id} ${v}`;
        expect(Math.abs((s.lengths[v] - s.exts[v]) - (r[0] - r[2])), `${say}: its own stretch, ${r[0] - r[2]} then, ${s.lengths[v] - s.exts[v]} now`).toBeLessThanOrEqual(OWN);
        if (r[1]) expect(Math.abs((s.forks[v] - s.exts[v]) - (r[1] - r[2])), `${say}: its fork along its own stretch, ${r[1] - r[2]} then, ${s.forks[v] - s.exts[v]} now`).toBeLessThanOrEqual(FORK);
        expect(Math.hypot(s.ends[v].x - r[3], s.ends[v].y - r[4]), `${say}: where it ends, ${r[3]},${r[4]} then, ${s.ends[v].x},${s.ends[v].y} now`).toBeLessThanOrEqual(END);
      }
    }
  });
  it('its outer stretch is as long as it was, so pathogens have as far to come: it begins where that length leaves it, at most 40 px inside the map', () => {
    let moved = 0, inside = 0;
    for (const L of LEVELS) {
      const s = at(L.id), was = RELEASED[L.id], kept = AS_RELEASED.includes(L.id);
      for (const [v, r] of Object.entries(was.routes)) {
        expect(Math.abs(s.exts[v] - r[2]), `${L.id} ${v}: its outer stretch as drawn, ${r[2]} then, ${s.exts[v]} now`).toBeLessThanOrEqual(kept ? 0 : OUTER);
        // (as drawn a whole route is within 3% of what it was: 25 px at the most, the spleen's lower right)
        expect(s.lengths[v] / r[0], `${L.id} ${v}: ${r[0]} then, ${s.lengths[v]} now`).toBeGreaterThan(0.97); expect(s.lengths[v] / r[0], `${L.id} ${v}: ${r[0]} then, ${s.lengths[v]} now`).toBeLessThan(1.03);
      }
      for (const v of L.map.vessels) {
        // as written: the released length to the pixel (200 from the left or the right, 125 from the top or the bottom)
        const e = was.entries[v.id], p = v.pts[0], beyond = -Math.min(p.x, WORLD.w - p.x, p.y, WORLD.h - p.y);
        expect(v.ext, `${L.id} ${v.id}: its outer stretch as written`).toBe(e[0] === 'left' || e[0] === 'right' ? 200 : 125);
        if (kept) expect(beyond, `${L.id} ${v.id}`).toBe(40);
        expect(beyond, `${L.id} ${v.id}: begins ${-beyond} px inside the map`).toBeGreaterThanOrEqual(-BEGINS.inside - 0.5);
        expect(beyond, `${L.id} ${v.id}: begins ${beyond} px beyond the edge`).toBeLessThanOrEqual(BEGINS.beyond + 0.5);
        if (beyond < 0) inside++;
      }
      for (const [v, e] of Object.entries(was.entries)) if (Math.abs(s.entriesAt[v].t - e[1]) > 20) moved++;
    }
    // (the change is one of where the vessels come in: most of the nine organs' entries moved along their edge, and
    // some of them now surface on the map itself)
    expect(moved).toBeGreaterThan(25); expect(inside).toBeGreaterThan(20);
  });
  it('the nodes a game begins with stand on the same places and reach as much vessel as they did', () => {
    for (const [i, L] of LEVELS.entries()) {
      const now = reachAt(i), was = FREE[L.id];
      expect(Object.keys(now), L.id).toEqual(Object.keys(was));
      for (const [site, r] of Object.entries(was)) expect(Math.abs(now[site] / r - 1), `${L.id} ${site}: ${r} px of vessel in reach then, ${now[site]} now`).toBeLessThanOrEqual(AS_RELEASED.includes(L.id) ? 0 : 0.015);
    }
    loadLevel(0);
  });
  it('the lungs\' vessels still end inside the lungs, where they did', () => {
    // each branch's last corner point, as released (the zoomed-out world's measure)
    const END: Record<string, [number, number]> = { leftLower: [865, 645], leftUpper: [855, 550], rightUpper: [1145, 550], rightLower: [1135, 645], lowerRight: [1080, 700], lowerLeft: [920, 700],
      upperLeftOuter: [865, 495], upperLeftInner: [928, 460], upperRightInner: [1072, 460], upperRightOuter: [1135, 495] };
    const branches = LEVELS.find((L) => L.id === 'lungs')!.map.vessels.flatMap((v) => v.fork!.branches);
    expect(branches.map((b) => b.id)).toEqual(Object.keys(END));
    for (const b of branches) { const p = b.pts[b.pts.length - 1]; expect([p.x, p.y], b.id).toEqual(END[b.id]); }
    // and as drawn: the last sample of each route, within two steps of where it was (a route's length is sampled every 4 px)
    const s = at('lungs');
    for (const [v, r] of Object.entries(RELEASED.lungs.routes)) expect(Math.hypot(s.ends[v].x - r[3], s.ends[v].y - r[4]), v).toBeLessThanOrEqual(8);
    expect(LEVELS.find((L) => L.id === 'lungs')!.intoOrgan).toBe(true);
  });
  it('every organ is drawn as large as it was, and has no fewer named places to build', () => {
    for (const L of LEVELS) {
      const s = at(L.id), was = RELEASED[L.id];
      expect(s.show, `${L.id}: drawn at`).toBeGreaterThanOrEqual(was.show - 0.005);
      expect(s.sites, `${L.id}: named places`).toBeGreaterThanOrEqual(was.sites);
    }
  });
  it('every special place of an organ still has its place by a vessel', () => {
    for (const [i, L] of LEVELS.entries()) {
      loadLevel(i);
      for (const x of specials()) {
        expect(x.site, `${L.id} ${x.kind}`).toBeTruthy();
        expect(x.site.x, `${L.id} ${x.kind}`).toBeGreaterThan(40); expect(x.site.x).toBeLessThan(WORLD.w - 40);
        expect(x.site.y, `${L.id} ${x.kind}`).toBeGreaterThan(40); expect(x.site.y).toBeLessThan(WORLD.h - 40);
      }
    }
  });
});

describe('an endless stage, which winds its vessels more, keeps the spread', () => {
  it('no vessel crosses another vessel, and no organ opens up again', () => {
    for (const stage of [3, 12]) for (const [i, L] of LEVELS.entries()) {
      const s = spread(i, stageMap(stage));
      // (two branches of one vessel may weave past each other just beyond their fork there, as they did at the release)
      expect(s.crossings.filter((c) => !c.kin), `${L.id}, stage ${stage}`).toEqual([]);
      expect(s.open, `${L.id}, stage ${stage}`).toBeLessThanOrEqual((WANT[L.id]?.open ?? RELEASED[L.id].open) + 0.02);
      expect(VESSEL_IDS.every((v) => VESSELS[v].length > 0)).toBe(true);
    }
    loadLevel(0);
  });
});

describe('a map laid out for the zoomed-out world is not stretched again', () => {
  const def = (ext?: number): LevelDef => ({ ...LEVELS[0], map: { center: { x: 800, y: 500 }, rx: 100, ry: 100, siteFractions: [0.5], vessels: [
    { id: 'a', name: 'A', label: 'A', pts: [{ x: -240, y: 300 }, { x: 100, y: 380 }, { x: 700, y: 500 }], ...(ext === undefined ? {} : { ext }) },
    { id: 'b', name: 'B', label: 'B', pts: [{ x: 900, y: -165 }, { x: 860, y: 200 }], ...(ext === undefined ? {} : { ext }), fork: { branches: [{ id: 'b1', name: 'B1', label: 'B1', pts: [{ x: 820, y: 400 }] }, { id: 'b2', name: 'B2', label: 'B2', pts: [{ x: 900, y: 420 }] }] } }] } });
  it('a vessel that gives its own outer stretch is moved to the middle with the rest, and nothing is added to it', () => {
    const L = def(200); zoomMap(L);
    expect(L.map.center).toEqual({ x: 1000, y: 625 });
    expect(L.map.vessels[0].pts).toEqual([{ x: -40, y: 425 }, { x: 300, y: 505 }, { x: 900, y: 625 }]); expect(L.map.vessels[0].ext).toBe(200);
    expect(L.map.vessels[1].pts).toEqual([{ x: 1100, y: -40 }, { x: 1060, y: 325 }]);
    expect(L.map.vessels[1].fork!.branches.map((b) => b.pts)).toEqual([[{ x: 1020, y: 525 }], [{ x: 1100, y: 545 }]]);
  });
  it('one drawn for the old 1600 × 1000 still has its first point carried straight out across the new edge', () => {
    const L = def(); L.map.vessels[0].pts = [{ x: -40, y: 300 }, { x: 100, y: 380 }, { x: 700, y: 500 }]; L.map.vessels[1].pts = [{ x: 900, y: -40 }, { x: 860, y: 200 }];
    zoomMap(L);
    expect(L.map.vessels[0].pts[0]).toEqual({ x: -40, y: 425 }); expect(L.map.vessels[0].pts[1]).toEqual({ x: 160, y: 425 }); expect(L.map.vessels[0].pts.length).toBe(4);
    expect(L.map.vessels[0].ext).toBe(200); expect(L.map.vessels[1].ext).toBe(125);
  });
  it('the nine organs laid out anew give their own outer stretches; the liver and the stomach are still carried out by the game', () => {
    const text = readFileSync('src/config.ts', 'utf8'), of = (id: string) => { const a = text.indexOf(`    id: '${id}',`), b = text.indexOf('\n      ],\n', text.indexOf('      vessels: [\n', a)); return text.slice(text.indexOf('      vessels: [\n', a), b); };
    for (const L of LEVELS) {
      const given = (of(L.id).match(/ ext: \d+,/g) ?? []).length;
      expect(given, `${L.id}: vessels written with their outer stretch`).toBe(AS_RELEASED.includes(L.id) ? 0 : L.map.vessels.length);
      for (const v of L.map.vessels) {
        // (it begins at the edge: beyond it, or a little way onto the map, never deep in it)
        expect(Math.min(v.pts[0].x, WORLD.w - v.pts[0].x, v.pts[0].y, WORLD.h - v.pts[0].y), `${L.id} ${v.id} begins at the edge`).toBeLessThanOrEqual(BEGINS.inside + 0.5);
        expect(v.ext, `${L.id} ${v.id}`).toBeGreaterThan(100);
      }
    }
  });
});

describe('a vessel that surfaces on the map itself still comes from beyond its edge', () => {
  // (beyond the fold of tissue where a vessel surfaces, its course is drawn on under the tissue: decoration, nothing in
  // the game is ever on it. A vessel that begins a little inside the map must not be drawn running along the edge
  // inside it, as if pathogens came that way)
  const beyond = (p: { x: number; y: number }) => -Math.min(p.x, WORLD.w - p.x, p.y, WORLD.h - p.y);
  it('its faint course beyond the fold leaves the map by the edge the vessel comes in by, within 120 px, and stays out', () => {
    let inside = 0;
    for (const [i, L] of LEVELS.entries()) {
      loadLevel(i);
      for (const e of M.ENTRY_IDS) {
        const pts = leadIn(VESSELS[routesOf(e)[0]]), edge = at(L.id).entriesAt[e].edge, last = pts[pts.length - 1];
        if (beyond(pts[0]) < 0) inside++;
        expect(pts.length, `${L.id} ${e}`).toBeGreaterThan(100);
        for (const p of pts.slice(15)) expect(beyond(p), `${L.id} ${e}: ${Math.round(p.x)},${Math.round(p.y)} is on the map`).toBeGreaterThan(0);
        expect(edge === 'left' ? last.x < 0 : edge === 'right' ? last.x > WORLD.w : edge === 'top' ? last.y < 0 : last.y > WORLD.h, `${L.id} ${e}: runs off by the ${edge} edge`).toBe(true);
      }
    }
    expect(inside, 'entries that begin on the map').toBeGreaterThan(20);
    loadLevel(0);
  });
  it('a vessel that begins beyond the edge runs straight on out, as it always did', () => {
    for (const id of AS_RELEASED) {
      loadLevel(LEVELS.findIndex((L) => L.id === id));
      for (const e of M.ENTRY_IDS) {
        const pts = leadIn(VESSELS[routesOf(e)[0]]);
        for (let k = 1; k < pts.length; k++) expect(beyond(pts[k]), `${id} ${e}, ${k * 8} px out`).toBeGreaterThan(beyond(pts[k - 1]));
      }
    }
    loadLevel(0);
  });
});

describe('a game saved on the old map is carried onto the new one', () => {
  // (a place along a wall is named by its vessel, how far along it and its side: on a new course that is another spot
  // of the map, and now and then one with no room, or one too near a node that has moved as well)
  const free = (s: ReturnType<typeof newGame>, v: string, from = 300) => M.wallsOf(M.entryOf(v)).filter((w) => w.vessel === v && w.at >= from && !s.nodes.some((n) => M.dist(M.siteById(n.site), w) < minSpacing() + 4))[0];
  it('a node whose place has no room on the new course moves along its vessel to the nearest place that has, with its form and its kills', () => {
    const s = newGame(0); s.energy = 2000;
    const v = M.VESSEL_IDS[0], w = free(s, v);
    expect(placeNode(s, w.id, 'iga')).toBe(true); levelUpNode(s, w.id); nodeAt(s, w.id)!.kills = 7;
    const run = saveGame(s), was = run.nodes.find((n) => n.site === w.id)!;
    was.site = `${v}@8L`; // (where the vessel comes in: no place for a node)
    expect(M.siteById(was.site)).toBeFalsy();
    const back = resumeGame(JSON.parse(JSON.stringify(run)));
    expect(back.nodes.length).toBe(run.nodes.length);
    const moved = back.nodes.find((n) => n.type === 'iga')!, to = M.siteById(moved.site);
    expect(to.vessel).toBe(v); expect(moved.level).toBe(2); expect(moved.kills).toBe(7);
    // the nearest along the vessel to where it stood: no place with room lies nearer the edge than the one it took
    const nearer = M.wallsOf(M.entryOf(v)).filter((x) => x.vessel === v && x.at! < to.at! && !back.nodes.some((n) => n !== moved && M.dist(M.siteById(n.site), x) < minSpacing()));
    expect(nearer).toEqual([]);
    expect(back.energy).toBe(run.energy);
    expect(back.message).toBe("This organ's places to build have changed: 1 node moved to the nearest free place.");
  });
  it('a node that moves lands clear of every other: never nearer than nodes may stand', () => {
    const s = newGame(0); s.energy = 2000;
    // a node on the first place with room on each wall of the vessel, and a third saved where the vessel comes in: the
    // places nearest to that are those two nodes' own, and the next along either wall is within reach of one of them
    const v = M.VESSEL_IDS[0], firstOn = (side: number) => M.wallsOf(M.entryOf(v)).filter((w) => w.vessel === v && w.side === side && !s.nodes.some((n) => M.dist(M.siteById(n.site), w) < minSpacing() + 4)).sort((p, q) => p.at! - q.at!)[0];
    const a = firstOn(1); expect(placeNode(s, a.id, 'igm')).toBe(true);
    const b = firstOn(-1); expect(placeNode(s, b.id, 'igm')).toBe(true);
    expect(Math.abs(a.at! - b.at!)).toBeLessThan(minSpacing());
    const run = saveGame(s);
    run.nodes.push({ ...run.nodes.find((n) => n.site === a.id)!, site: `${v}@8L`, type: 'ige', kills: 3 });
    const back = resumeGame(JSON.parse(JSON.stringify(run)));
    expect(back.nodes.length).toBe(run.nodes.length);
    expect(back.nodes.filter((n) => n.site === a.id || n.site === b.id).length, 'the two, where they were').toBe(2);
    const third = back.nodes.find((n) => n.type === 'ige')!, to = M.siteById(third.site);
    expect(to.vessel).toBe(v); expect(third.kills).toBe(3);
    for (const n of back.nodes) if (n !== third) expect(M.dist(M.siteById(n.site), to), `${n.site} and ${third.site}`).toBeGreaterThanOrEqual(minSpacing() - 1e-6);
    expect(back.energy).toBe(run.energy); expect(back.message).toMatch(/1 node moved to the nearest free place/);
  });
  it('nodes whose places still stand are kept where they are, however near each other the new course brings them', () => {
    const s = newGame(0); s.energy = 2000;
    const v = M.VESSEL_IDS[0], a = free(s, v);
    expect(placeNode(s, a.id, 'igm')).toBe(true);
    const run = saveGame(s), near = `${v}@${a.at! + 40}${a.side === 1 ? 'L' : 'R'}`;
    expect(M.siteById(near), 'a place by itself').toBeTruthy(); expect(M.dist(M.siteById(near), a)).toBeLessThan(minSpacing());
    run.nodes.push({ ...run.nodes.find((n) => n.site === a.id)!, site: near, type: 'ige' });
    const back = resumeGame(JSON.parse(JSON.stringify(run)));
    expect(back.nodes.map((n) => n.site).sort()).toEqual(run.nodes.map((n) => n.site).sort()); expect(back.message).toBe('');
  });
  it('a node on a vessel the organ does not have is paid back in full, as one with no room anywhere is', () => {
    const s = newGame(0); s.energy = 500;
    const run = saveGame(s), cost = CONFIG.nodes.igg.cost;
    run.nodes.push({ ...run.nodes[0], site: 'ghost@400L', type: 'igg', targets: ['saureus'], cost, level: 2, levelPaid: 35 });
    const back = resumeGame(JSON.parse(JSON.stringify(run)));
    expect(back.nodes.length).toBe(run.nodes.length - 1);
    expect(back.energy).toBe(run.energy + cost + 35);
    expect(back.message).toBe(`This organ's places to build have changed: ${cost + 35} energy paid back for what no longer fits.`);
  });
  it('a game whose nodes all have their places says nothing', () => {
    const s = newGame(0); s.energy = 2000;
    const v = M.VESSEL_IDS[0], w = free(s, v); expect(placeNode(s, w.id, 'iga')).toBe(true);
    const run = saveGame(s), back = resumeGame(JSON.parse(JSON.stringify(run)));
    expect(back.nodes.map((n) => n.site).sort()).toEqual(run.nodes.map((n) => n.site).sort()); expect(back.message).toBe('');
  });
  it('on every organ, the nodes each vessel begins with stand clear of each other', () => {
    for (const [i, L] of LEVELS.entries()) {
      const s = newGame(i);
      for (const x of s.nodes) for (const y of s.nodes) if (x !== y) expect(M.dist(M.siteById(x.site), M.siteById(y.site)), `${L.id}: ${x.site} and ${y.site}`).toBeGreaterThanOrEqual(minSpacing());
    }
  });
});
