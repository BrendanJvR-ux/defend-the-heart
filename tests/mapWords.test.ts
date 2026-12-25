// The words on the map: a boss about to come, the words for a run of kills, the combo's count, a wave's event and what a
// node wears. None of them hides who is fighting, and none lies over a node or, where the map has the room, a vessel.
import { describe, it, expect } from 'vitest';
import { CONFIG, LEVELS, type PathogenType } from '../src/config';
import * as M from '../src/level';
import { newGame, FX, type State } from '../src/sim';
import { bossTags, draw, vp, type View } from '../src/draw';
import { mapBox } from '../src/callout';
import { readFileSync } from 'node:fs';
import { streakOf } from '../src/spectacle';
import { shownPos } from '../src/stage';
import { immuneOf } from '../src/synergy';
import { mk } from './players';
import { fakePage, canvas, type Mark } from './fakePage';

fakePage();
const organ = (id: string) => LEVELS.findIndex((l) => l.id === id), BOSS = (Object.keys(CONFIG.pathogens) as PathogenType[]).find((t) => CONFIG.pathogens[t].boss)!;
const fight = (level: number): State => { const s = newGame(level); s.phase = 'combat'; s.spawns = []; s.pathogens = []; s.time = 10; return s; };
/** A node on every place there is. */
const fill = (s: State) => { s.nodes = M.SITES.map((x, i) => ({ id: 1000 + i, site: x.id, vessel: x.vessel, type: i % 5 === 2 ? 'igd' : 'igm', cd: 1, flash: 0, targets: [], wavesFought: 0 })); };
const view = { hoverVessel: null, hoverSite: null, selectedSite: null, popMode: 'main', coachAt: null, touch: false } as View;
const paint = (s: State): Mark[] => { const c = canvas(1440, 900); draw(c.getContext(), s, view, 1); return c.marks; };
interface Box { x: number; y: number; w: number; h: number }
const off = (b: Box, q: { x: number; y: number }) => Math.hypot(Math.max(b.x - q.x, 0, q.x - b.x - b.w), Math.max(b.y - q.y, 0, q.y - b.y - b.h));
const overNodes = (b: Box) => M.SITES.filter((x) => off(b, x) < 34).length;
const course = () => M.VESSEL_IDS.flatMap((v) => Array.from({ length: Math.floor(M.VESSELS[v].length / 24) }, (_, i) => M.pointAt(M.VESSELS[v], i * 24)));
const overVessels = (b: Box, pts: { x: number; y: number }[]) => pts.filter((q) => off(b, q) < 12).length;

describe('What is written on the map', () => {
  it('a boss about to come is told under whoever is already there, never over them', () => {
    const s = fight(organ('liver')), v = M.VESSEL_IDS[0], p = mk(s, BOSS, v, 90);
    s.warnings = [{ vessel: v, at: s.waveTime + 4.5 }];
    const marks = paint(s), at = shownPos(p), told = marks.findIndex((m) => /^BOSS/.test(m.text));
    expect(told).toBeGreaterThan(-1);
    expect(marks.findIndex((m) => m.op === 'image' && Math.hypot(m.x - at.x, m.y - at.y) < 40)).toBeGreaterThan(told);
  });
  it('the notes over the map know where the tag of a boss about to come is', () => {
    // (on a phone the note about the gut lay across the tag that says where the boss comes in)
    const s = fight(organ('liver')), was = { ...vp };
    vp.layout(844, 390, { top: 40, right: 148, bottom: 4, left: 4 }, true);
    for (const v of M.VESSEL_IDS) {
      s.waveTime++; s.warnings = [{ vessel: v, at: s.waveTime + 4.5 }];
      // (the drawing first, as in the game: it knows how large words are in this window)
      const told = paint(s).find((m) => /^BOSS/.test(m.text))!, [box] = bossTags(s), tag = mapBox(vp.to, box), at = vp.toScreen(box.x, box.y);
      expect(off(box, told), v).toBe(0); expect(tag.x - tag.r).toBeCloseTo(at.x, 6); expect(tag.y - tag.ry).toBeCloseTo(at.y, 6);
    }
    Object.assign(vp, was); s.warnings = []; expect(bossTags(s)).toEqual([]);
    const src = readFileSync('src/main.ts', 'utf8'), placing = src.slice(src.indexOf('function placeNotices'), src.indexOf('function applyLayout'));
    expect(placing).toMatch(/tags = bossTags\(s\)[^\n]*mapBox\(vp\.to, b\)/); expect(placing).toMatch(/keep = \[\.\.\.play, \.\.\.tags/);
  });
  it('what a node wears lies over its neighbours, never under them', () => {
    const s = fight(organ('kidney')); fill(s); s.nodes[0].wear = CONFIG.nodeHealth.max; s.nodes[0].off = true;
    const marks = paint(s), last = marks.map((m) => m.op === 'text' && /^[MGAEICD]$/.test(m.text)).lastIndexOf(true);
    expect(last).toBeGreaterThan(-1);
    for (const word of [/^\+\d+%$/, /^broken$/]) expect(marks.findIndex((m) => word.test(m.text)), String(word)).toBeGreaterThan(last);
  });
  it('the words for a run of kills stand beside it, off every node and nearly always off the vessels', () => {
    const far: number[] = [];
    let n = 0, crossed = 0;
    for (const [level, L] of LEVELS.entries()) {
      const s = fight(level); fill(s);
      const pts = course(), st = streakOf(s);
      for (const v of M.VESSEL_IDS) for (const share of [0.2, 0.5, 0.8]) {
        const q = M.pointAt(M.VESSELS[v], M.VESSELS[v].length * share);
        st.now = { text: 'Bound & broken', n: 5, tier: 1, x: q.x, y: q.y, t0: s.time - 0.5 - n * 1e-6, feat: 'bound', tag: '×5' };
        const m = paint(s).find((x) => x.text === 'BOUND & BROKEN')!, b = { x: m.x - m.width / 2, y: m.y - m.size, w: m.width, h: m.size * 2.2 };
        expect(overNodes(b), `${L.id} ${v} ${share}`).toBe(0);
        far.push(off(b, q)); expect(b.w, 'never half the map wide').toBeLessThan(700);
        n++; if (overVessels(b, pts)) crossed++;
      }
    }
    expect(crossed / n).toBeLessThan(0.1); expect(far.reduce((a, x) => a + x, 0) / n, 'near what it speaks of').toBeLessThan(170);
  });
  it('they stay where they came up while they last, but for a slight rise', () => {
    const s = fight(0), v = M.VESSEL_IDS[0], q = M.pointAt(M.VESSELS[v], 300), st = streakOf(s), at: { x: number; y: number }[] = [];
    st.now = { text: 'Immune cascade', n: 5, tier: 0, x: q.x, y: q.y, t0: s.time };
    for (let i = 0; i < 12; i++) { s.time += 0.1; const m = paint(s).find((x) => x.text === 'IMMUNE CASCADE')!; at.push({ x: m.x, y: m.y }); }
    expect(new Set(at.map((a) => a.x.toFixed(3))).size).toBe(1);
    expect(Math.max(...at.map((a) => a.y)) - Math.min(...at.map((a) => a.y))).toBeLessThan(20);
  });
  it('the combo\'s count keeps one place through a wave, near the top of the map, off the nodes and the vessels', () => {
    for (const [level, L] of LEVELS.entries()) {
      const s = fight(level), pts = course(), places = new Set<string>(); fill(s);
      for (const n of [5, 9, 24, 40]) {
        Object.assign(immuneOf(s), { combo: n, comboT: 1 });
        const marks = paint(s), m = marks.find((x) => x.text === `×${n}`)!, w = marks.find((x) => x.text === 'combo')!;
        places.add(`${m.x.toFixed(1)}`);
        const b = { x: m.x - m.width / 2, y: m.y - m.size * 0.8, w: m.width, h: w.y - m.y + m.size * 0.8 + 4 };
        expect(overNodes(b), L.id).toBe(0); expect(overVessels(b, pts), L.id).toBe(0); expect(b.y, L.id).toBeLessThan(330);
      }
      expect(places.size, L.id).toBe(1);
    }
  });
  it('how many got through up a vessel goes as the trace of them goes, not after it', () => {
    const s = fight(organ('heart')), vessel = M.VESSEL_IDS[0];
    const strength = (t: number) => { s.fx.breaches = [{ vessel, t, dur: FX.breachTrace, ripple: 1, n: 13 }]; return paint(s).find((m) => m.text === '×13')!.alpha; };
    expect(strength(0)).toBeCloseTo(1, 2); expect(strength(FX.breachTrace / 2)).toBeLessThan(0.8); expect(strength(FX.breachTrace - 0.2)).toBeLessThan(0.25);
  });
  it('a wave\'s event is told beside its vessel, not over it', () => {
    for (const [level, L] of LEVELS.entries()) {
      const s = fight(level), pts = course(); fill(s);
      for (const e of M.ENTRY_IDS) {
        s.event = { kind: 'clot', vessel: e, at: 2, told: true, begun: true } as unknown as State['event']; s.waveTime = 2.5;
        const m = paint(s).find((x) => / · \d+ s$/.test(x.text))!, b = { x: m.x - m.width / 2, y: m.y - m.size, w: m.width, h: m.size * 1.4 };
        expect(overNodes(b), `${L.id} ${e}`).toBe(0); expect(overVessels(b, pts), `${L.id} ${e}`).toBeLessThan(3);
      }
    }
  });
});
