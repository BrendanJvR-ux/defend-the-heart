import { describe, it, expect } from 'vitest';
import { CONFIG, LEVELS } from '../src/config';
import * as M from '../src/level';
import { newGame, startWave, nodeAt, repairNode, repairCheck, repairPrice, nodeHp, broken, resumeGame, hurtsNodes, drainsNodes, scrapesNodes, nodeShielded, isVirus, type State, type LymphNode } from '../src/sim';
import { snapshot } from '../src/career';
import { mk, tick, quiet, finishWave } from './players';

const SKIN = LEVELS.findIndex((l) => l.id === 'skin');
/** A wave on the skin with nothing else on the map, one IgM on the first vessel and a tough, still pathogen beside it. */
function beside(type: 'saureus' | 'paeruginosa' | 'necrotizer' | 'virus' | 'jumper' | 'hijacker', before = 0): { s: State; n: LymphNode; at: number } {
  const s = newGame(SKIN); startWave(s); quiet(s);
  const n = s.nodes[0], site = M.siteById(n.site), at = M.nearestOnVessel(M.VESSELS[n.vessel], site.anchor).s;
  const keep = mk(s, 'saureus', M.VESSEL_IDS[M.VESSEL_IDS.length - 1], 0); keep.hp = keep.maxHp = 1e9; keep.slow = 1e-6; keep.slowT = 1e9;
  const p = mk(s, type, n.vessel, at - before); p.hp = p.maxHp = 1e9; p.slow = 1e-6; p.slowT = 1e9;
  return { s, n, at };
}

describe('Pathogens that damage lymph nodes', () => {
  it('only Pseudomonas, HIV and the flesh-eating strep do', () => {
    expect((Object.keys(CONFIG.pathogens) as (keyof typeof CONFIG.pathogens)[]).filter(hurtsNodes).sort()).toEqual(['hiv', 'necrotizer', 'paeruginosa']);
  });
  it('Pseudomonas wears down a node near it, for good: broken at none left, silent until repaired between waves', () => {
    const { s, n } = beside('paeruginosa');
    tick(s, 2); expect(n.wear).toBeGreaterThan(0); expect(n.off).toBeFalsy();
    const worn = n.wear!;
    expect(worn).toBeCloseTo(CONFIG.pathogens.paeruginosa.toxin!.dps * 2, 0);
    tick(s, CONFIG.nodeHealth.max / CONFIG.pathogens.paeruginosa.toxin!.dps); expect(broken(n)).toBe(true); expect(n.off).toBe(true); expect(nodeHp(n)).toBe(0);
    // a broken node fires at nothing
    const ps = s.pathogens.find((p) => p.type === 'paeruginosa')!, hp = ps.hp; tick(s, 1); expect(ps.hp).toBe(hp);
    // it stays broken into the next wave, and a save keeps it
    s.pathogens = []; finishWave(s); expect(s.phase).toBe('prep');
    expect(broken(n)).toBe(true);
    const r = resumeGame(snapshot(s)); const rn = nodeAt(r, n.site)!; expect(rn.wear).toBe(CONFIG.nodeHealth.max); expect(rn.off).toBe(true);
    startWave(s); expect(n.off).toBe(true); s.phase = 'prep';
    // repaired between waves, for energy
    const price = repairPrice(s, n); expect(price).toBe(Math.ceil(CONFIG.nodeHealth.repair * CONFIG.nodes[n.type].cost));
    s.energy = 0; expect(repairCheck(s, n.site).reason).toMatch(/Needs/);
    s.energy = 500; expect(repairNode(s, n.site)).toBe(price); expect(s.energy).toBe(500 - price); expect(n.wear).toBeUndefined(); expect(n.off).toBe(false);
    expect(repairCheck(s, n.site).reason).toMatch(/unharmed/);
  });
  it('a node far from Pseudomonas is untouched; repairs are only between waves', () => {
    const { s, n } = beside('paeruginosa', 400);
    tick(s, 2); expect(n.wear ?? 0).toBe(0);
    n.wear = 10; expect(repairCheck(s, n.site).reason).toMatch(/between waves/);
  });
  it('the flesh-eating strep tramples each node it passes: damage for good, and out for a few seconds', () => {
    const { s, n } = beside('necrotizer', 3);
    s.pathogens.find((p) => p.type === 'necrotizer')!.slow = 1; tick(s, 1);
    expect(n.wear).toBe(CONFIG.pathogens.necrotizer.tramples!.hit); expect(n.off).toBe(true);
    tick(s, CONFIG.pathogens.necrotizer.tramples!.stun - 1.5); expect(n.off).toBe(true);
    tick(s, 1); expect(n.off).toBe(false); expect(n.wear).toBe(CONFIG.pathogens.necrotizer.tramples!.hit);
  });
  it('a node set to Threats fires at what damages nodes first', () => {
    const s = newGame(SKIN); startWave(s); quiet(s);
    const n = s.nodes[0], site = M.siteById(n.site), at = M.nearestOnVessel(M.VESSELS[n.vessel], site.anchor).s;
    n.priority = 'threat';
    const staph = mk(s, 'saureus', n.vessel, at + 20), ps = mk(s, 'paeruginosa', n.vessel, at - 30);
    for (const p of [staph, ps]) { p.hp = p.maxHp = 1e6; p.slow = 1e-6; p.slowT = 1e9; }
    tick(s, 2); expect(ps.maxHp - ps.hp).toBeGreaterThan(0); expect(staph.hp).toBe(staph.maxHp);
  });
});

describe('Every other pathogen scrapes the nodes it passes', () => {
  it('no kind passes a node without harm: it scrapes, drains, or has a worse trick of its own', () => {
    const kinds = Object.keys(CONFIG.pathogens) as (keyof typeof CONFIG.pathogens)[];
    for (const k of kinds) expect(scrapesNodes(k), k).toBe(!drainsNodes(k) && !hurtsNodes(k));
    expect(scrapesNodes('saureus') && scrapesNodes('ecoli') && scrapesNodes('colony')).toBe(true);
  });
  it('a bacterium beside a node takes a little of its health, for good, less than a virus does; one far away none', () => {
    const { s, n } = beside('saureus'); tick(s, 10);
    expect(n.wear).toBeCloseTo(CONFIG.nodeScrape.dps * 10, 1); expect(n.off).toBeFalsy(); expect(CONFIG.nodeScrape.dps).toBeLessThan(CONFIG.virusDrain.dps);
    const far = beside('saureus', 400); tick(far.s, 2); expect(far.n.wear ?? 0).toBe(0);
  });
  it('one walking past at its own pace takes a little over 1 of the node\'s 100 (a fifth more since 2026-12-28)', () => {
    const { s, n } = beside('saureus', 160), p = s.pathogens[s.pathogens.length - 1]; p.slow = 1; p.slowT = 0; tick(s, 14); expect(n.wear).toBeGreaterThan(0.75); expect(n.wear).toBeLessThan(1.6);
  });
  it('a copy a mimic makes does none', () => {
    const { s, n } = beside('saureus'); s.pathogens[s.pathogens.length - 1].decoy = true; s.nodes = [n]; n.off = true; n.knocked = true; tick(s, 2); expect(n.wear ?? 0).toBe(0);
  });
});

describe('Passing pathogens wear nodes a fifth more (2026-12-28)', () => {
  it('a virus drains 1.2 of a node\'s health a second and every other pathogen scrapes 0.204: 1 and 0.17 before', () => {
    expect(CONFIG.virusDrain.dps).toBeCloseTo(1.2, 10); expect(CONFIG.nodeScrape.dps).toBeCloseTo(0.204, 10);
  });
  it('in play: ten seconds beside a node cost it 12 from a virus and 2.04 from a bacterium', () => {
    const v = beside('virus'); tick(v.s, 10); expect(v.n.wear).toBeCloseTo(12, 0);
    const b = beside('saureus'); tick(b.s, 10); expect(b.n.wear).toBeCloseTo(2.04, 1);
  });
  it('how near they must pass is as it was, and the kinds with a worse trick of their own keep their own figures', () => {
    expect(CONFIG.virusDrain.reach).toBe(130); expect(CONFIG.nodeScrape.reach).toBe(130);
    expect(CONFIG.pathogens.paeruginosa.toxin!.dps).toBe(1.5); expect(CONFIG.pathogens.necrotizer.tramples!.hit).toBe(30);
  });
});

describe('Every virus drains the nodes it passes', () => {
  it('every virus, and only viruses, drain nodes', () => {
    const kinds = Object.keys(CONFIG.pathogens) as (keyof typeof CONFIG.pathogens)[];
    expect(kinds.filter(drainsNodes)).toEqual(kinds.filter(isVirus));
    expect(kinds.filter(drainsNodes)).toEqual(expect.arrayContaining(['virus', 'jumper', 'hijacker', 'hiv']));
    expect(drainsNodes('saureus')).toBe(false);
  });
  it('a virus beside a node drains a little of its health, for good; one far away does not', () => {
    const { s, n } = beside('virus');
    tick(s, 2); expect(n.wear).toBeCloseTo(CONFIG.virusDrain.dps * 2, 0); expect(n.off).toBeFalsy();
    const far = beside('virus', 400); tick(far.s, 2); expect(far.n.wear ?? 0).toBe(0);
  });
  it("a node inside an interferon's field is shielded from it", () => {
    const { s, n } = beside('virus');
    const site = M.siteById(n.site);
    const near = M.SITES.find((x) => x.id !== n.site && !nodeAt(s, x.id) && Math.hypot(x.x - site.x, x.y - site.y) <= CONFIG.nodes.ifn.range * 0.9)!;
    s.nodes.push({ id: s.nextId++, site: near.id, vessel: near.vessel, type: 'ifn', cd: 0, flash: 0, targets: [], wavesFought: 0 });
    expect(nodeShielded(s, n)).toBe(true);
    tick(s, 2); expect(n.wear ?? 0).toBe(0);
  });
  it('Threats takes what damages nodes badly first, then viruses, before anything else', () => {
    const s = newGame(SKIN); startWave(s); quiet(s);
    const n = s.nodes[0], site = M.siteById(n.site), at = M.nearestOnVessel(M.VESSELS[n.vessel], site.anchor).s;
    n.priority = 'threat';
    const staph = mk(s, 'saureus', n.vessel, at + 20), v = mk(s, 'virus', n.vessel, at - 30);
    for (const p of [staph, v]) { p.hp = p.maxHp = 1e6; p.slow = 1e-6; p.slowT = 1e9; }
    tick(s, 2); expect(v.maxHp - v.hp).toBeGreaterThan(0); expect(staph.hp).toBe(staph.maxHp);
  });
});
