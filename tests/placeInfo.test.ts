// What the player is told about a place, a node and a vessel (src/placeInfo.ts): the same numbers the rules use.
import { describe, it, expect, beforeEach } from 'vitest';
import * as M from '../src/level';
import * as P from '../src/placement';
import { CONFIG } from '../src/config';
import { newGame, placeNode, hitDamage, waveSpawns, levelUpNode, nodeRange, rangeAt, type State } from '../src/sim';
import { preview, previewHtml, vesselFacts, strengthRows } from '../src/placeInfo';

const bare = (level = 0): State => { const s = newGame(level); s.nodes = []; s.energy = 1e5; s.endless = true; return s; };
function fill(s: State, entry: string, n: number, gap = P.minSpacing()) { for (const w of M.wallsOf(entry)) { if (s.nodes.length >= n) break; if (s.nodes.every((o) => M.dist(M.siteById(o.site), w) >= gap)) placeNode(s, w.id, 'igm'); } }
const next = (s: State, entry: string, gap = P.minSpacing()) => M.wallsOf(entry).find((w) => s.nodes.every((o) => M.dist(M.siteById(o.site), w) >= gap))!;
beforeEach(() => M.loadLevel(0));

describe('the preview of a place', () => {
  it('green where it is simply good, with its price and what the vessel holds', () => {
    const s = bare(), p = preview(s, next(s, 'left'), 'igm');
    expect([p.ok, p.tone, p.cost]).toEqual([true, 'good', CONFIG.nodes.igm.cost]); expect(p.text).toMatch(/1 node/);
  });
  it('red where it cannot stand, saying why', () => {
    const s = bare(); fill(s, 'left', 1); const at = M.siteById(s.nodes[0].site), near = M.wallsOf('left').find((w) => w.id !== at.id && M.dist(w, at) < 50)!;
    const p = preview(s, near, 'igm'); expect([p.ok, p.tone]).toEqual([false, 'bad']); expect(p.text).toMatch(/too near/i);
    s.energy = 0; expect(preview(s, next(s, 'left'), 'igm').tone).toBe('bad');
  });
  it('amber before a threshold is crossed: the pathogens it brings, in numbers', () => {
    const s = bare(), e = M.entryOf(waveSpawns(1)[0].vessel); fill(s, e, 4, 185); const p = preview(s, next(s, e, 185), 'igm'), q = P.projected(s, e)[e];
    expect(p.tone).toBe('warn'); expect(p.text).toContain('Inflamed: +10% pathogens on this vessel.');
    if (q.more) expect(p.text).toContain(`Placing this node will increase incoming pathogens from ${q.base} to ${q.base + q.more}.`);
  });
  it('and warned of one node ahead', () => { const s = bare(); fill(s, 'left', 3, 185); expect(preview(s, next(s, 'left', 185), 'igm').text).toMatch(/one more/i); });
  it('amber in a crowd: the efficiency it would have there', () => {
    // (three nodes on the first 200 px of the left vessel that have room for them and for a fourth in their midst: which
    // stretch that is depends on how the vessel lies; until 2026-12-29 it was written as the one from 260 to 460 px)
    const crowded = () => {
      for (let lo = 200; lo < 900; lo += 20) {
        const g = bare();
        for (const x of M.wallsOf('left').filter((q) => q.at > lo && q.at < lo + 200)) if (g.nodes.length < 3 && !P.tooNear(g, x)) placeNode(g, x.id, 'igm');
        const free = M.wallsOf('left').find((q) => !P.tooNear(g, q) && P.crowdAt(g, q) >= 4);
        if (g.nodes.length === 3 && free) return { s: g, w: free };
      }
      throw new Error('no stretch of the left vessel has room for three nodes and a fourth in their midst');
    };
    const { s, w } = crowded(), p = preview(s, w, 'igm'), c = P.crowdAt(s, w);
    expect(p.tone).toBe('warn'); expect(p.text).toContain(`Local efficiency: ${Math.round(P.crowdShare(c) * 100)}%`); expect(p.text).toContain(`${c} nodes concentrated in this area.`);
  });
  it('and before it is one: the next node this close costs strength; then who loses, and down to what', () => {
    const s = bare(); fill(s, 'left', 2); expect(preview(s, next(s, 'left'), 'igm').text).toContain('One more this close and nodes here lose 15% strength.');
    fill(s, 'left', 3); const w = next(s, 'left'), p = preview(s, w, 'igm'), low = Math.min(...P.weakened(s, w).map((x) => x.share));
    expect(p.crowds).toEqual(P.weakened(s, w)); expect(p.share).toBe(P.crowdShare(P.crowdAt(s, w))); expect(p.text).toMatch(new RegExp(`Too close together: .*lose strength too, down to ${low * 100}%`));
  });
  it('blue beside an IgD, and it names the nodes it helps', () => {
    const s = bare(4), e = M.ENTRY_IDS[0]; expect(placeNode(s, next(s, e).id, 'igd')).toBe(true); const p = preview(s, next(s, e), 'igm');
    expect(p.tone).toBe('synergy'); expect(p.partners).toEqual([s.nodes[0].id]); expect(p.text).toMatch(/IgD/);
  });
  it('a move is priced as one, and its own old place does not count against it', () => {
    const s = bare(); fill(s, 'left', 5, 185); const n = s.nodes[0]; delete n.paid; const p = preview(s, next(s, 'left', 185), 'igm', n);
    expect(p.cost).toBe(Math.round(CONFIG.nodes.igm.cost * 0.2)); expect(p.text).not.toMatch(/increase incoming/);
  });
  it('the reach it shows is the reach the node then has: with research, a patient\'s handicap, a lymphatic network, and for an IgD', () => {
    for (const type of ['igm', 'igd', 'iga'] as const) {
      const s = bare(4); s.perks.range = 1.15; const net = P.specials().find((x) => x.kind === 'network'), sites = [next(s, M.ENTRY_IDS[0]), ...(net ? [net.site] : [])];
      for (const site of sites) { const p = preview(s, site, type); expect(placeNode(s, site.id, type), `${type} ${site.id}`).toBe(true); const n = s.nodes[s.nodes.length - 1]; expect(p.reach, `${type} at ${site.id}`).toBeCloseTo(nodeRange(s, n), 6); expect(rangeAt(s, type, site)).toBeCloseTo(nodeRange(s, n), 6); }
    }
  });
  it('and the slip writes it', () => { const s = bare(), p = preview(s, next(s, 'left'), 'igm'); expect(previewHtml(p, { name: 'IgM Guardian' })).toContain(`<dt>Reach</dt><dd>${Math.round(p.reach)}</dd>`); });
  it('a special place says what it gives', () => { const s = bare(4), sp = P.specials()[0]; expect(preview(s, sp.site, 'igm').text).toContain(P.SPECIAL[sp.kind].name); });
});

describe('a vessel in facts', () => {
  it('its name, nodes, what comes and what its inflammation adds', () => {
    const s = bare(), e = M.entryOf(waveSpawns(1)[0].vessel); fill(s, e, 5); const f = vesselFacts(s, e), q = P.projected(s)[e];
    expect(f).toMatchObject({ nodes: 5, incoming: q.base + q.more, pct: 10, more: q.more }); expect(f.name).toBe(M.entryDef(e).name);
  });
});

describe('a node\'s strength, line by line', () => {
  it('multiplies out to exactly what it does', () => {
    const s = bare(4), e = M.ENTRY_IDS[0]; fill(s, e, 5); placeNode(s, next(s, e).id, 'igd'); levelUpNode(s, s.nodes[0].site);
    for (const n of s.nodes.filter((x) => x.type === 'igm')) {
      const r = strengthRows(s, n); expect(r[0].label).toBe('Base damage'); expect(r[r.length - 1].label).toBe('Effective damage');
      const k = r.slice(1, -1).reduce((a, x) => a * x.k, r[0].k); expect(k).toBeCloseTo(hitDamage(s, n, 'virus'), 6);
      expect(r.some((x) => x.label === 'Local crowding')).toBe(P.crowdShare(P.crowdOf(s, n)) < 1);
    }
  });
  it('is silent about a node nothing changes', () => { const s = bare(); fill(s, 'left', 1); expect(strengthRows(s, s.nodes[0])).toEqual([]); });
});
