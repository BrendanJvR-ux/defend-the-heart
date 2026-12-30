// Vessel inflammation: the names of a vessel's states for the nodes on it, and what a place's preview, a vessel's card,
// the next wave's forecast and a crossing say of them (src/placement.ts, src/placeInfo.ts). The numbers are the rules' own:
// one calculation (P.overloadPct, P.project, P.overloaded) serves the wave that starts, its forecast and every preview.
import { describe, it, expect, beforeEach } from 'vitest';
import * as M from '../src/level';
import * as P from '../src/placement';
import { CONFIG } from '../src/config';
import { newGame, placeNode, cancelNode, moveNode, levelUpNode, startWave, waveSpawns, waveHidden, resumeGame, broken, step, STEP, type State, type Spawn } from '../src/sim';
import { snapshot } from '../src/career';
import { preview, previewHtml, vesselFacts, vesselCardHtml, forecast, forecastHtml, crossing, INFLAMMATION, inflameLine } from '../src/placeInfo';

const bare = (level = 0): State => { const s = newGame(level); s.nodes = []; s.energy = 1e5; s.endless = true; return s; };
/** Fill a vessel up to `n` nodes, `gap` apart (far enough apart that none is crowded). */
function fill(s: State, entry: string, n: number, gap = n > 6 ? P.minSpacing() : 185) { for (const w of M.wallsOf(entry)) { if (P.nodesOn(s, entry) >= n) break; if (s.nodes.every((o) => M.dist(M.siteById(o.site), w) >= gap)) placeNode(s, w.id, 'igm'); } expect(P.nodesOn(s, entry)).toBe(n); }
const next = (s: State, entry: string, gap = 185) => M.wallsOf(entry).find((w) => s.nodes.every((o) => M.dist(M.siteById(o.site), w) >= gap))!;
const twenty = (vessel: string, n = 20): Spawn[] => Array.from({ length: n }, (_, i) => ({ type: 'saureus', vessel, at: i * 2 }));
/** A game whose next wave is a set outbreak (as a duel's is): `n` ordinary pathogens up one vessel, `m` up another. */
const planned = (n = 20, m = 12): State => { const s = bare(); s.plan = [...twenty('left', n), ...twenty('right', m)]; return s; };
beforeEach(() => M.loadLevel(0));

describe('a vessel\'s state', () => {
  it('0, 1 and 4 nodes stable; 5 and 8 inflamed; 9 and 12 severely inflamed; each with its own percentage and never both', () => {
    const at = [0, 1, 4, 5, 8, 9, 12];
    expect(at.map(P.inflammationOf)).toEqual(['stable', 'stable', 'stable', 'inflamed', 'inflamed', 'severe', 'severe']);
    expect(at.map(P.overloadPct)).toEqual([0, 0, 0, 10, 10, 20, 20]);
    for (let n = 0; n < 40; n++) expect(P.inflammationOf(n) === 'stable', `${n}`).toBe(P.overloadPct(n) === 0);
  });
  it('twenty ordinary pathogens: 20 at 4 nodes, 22 at 5 and at 8, 24 at 9; the vessel beside it keeps its own', () => {
    for (const [nodes, want] of [[4, 20], [5, 22], [8, 22], [9, 24], [12, 24]]) {
      const r = P.overloaded([...twenty('left'), ...twenty('right', 12)], { left: nodes, right: 2 }).spawns, on = (v: string) => r.filter((x) => M.entryOf(x.vessel) === v).length;
      expect([on('left'), on('right')], `${nodes} nodes`).toEqual([want, 12]);
    }
  });
  it('is named in words as well as shown in colour', () => {
    expect([INFLAMMATION.stable.name, INFLAMMATION.inflamed.name, INFLAMMATION.severe.name]).toEqual(['Stable', 'Inflamed', 'Severely inflamed']);
    expect([inflameLine(0), inflameLine(10), inflameLine(20)]).toEqual(['', 'Inflamed: +10% pathogens on this vessel.', 'Severely inflamed: +20% pathogens on this vessel.']);
  });
  it('goes both ways as nodes are placed and cancelled, and evolving a node adds none', () => {
    const s = bare(); fill(s, 'left', 4); const fifth = next(s, 'left');
    expect(placeNode(s, fifth.id, 'igm')).toBe(true); expect(P.inflammationOf(P.nodesOn(s, 'left'))).toBe('inflamed');
    levelUpNode(s, s.nodes[0].site); expect(P.nodesOn(s, 'left')).toBe(5);
    cancelNode(s, fifth.id); expect(P.inflammationOf(P.nodesOn(s, 'left'))).toBe('stable');
    fill(s, 'left', 9); expect(P.inflammationOf(P.nodesOn(s, 'left'))).toBe('severe');
    cancelNode(s, s.nodes[s.nodes.length - 1].site); expect(P.inflammationOf(P.nodesOn(s, 'left'))).toBe('inflamed');
  });
  it('a node moved to another vessel leaves the one and loads the other', () => {
    const s = bare(); fill(s, 'left', 5); const n = s.nodes[0]; delete n.paid; expect(moveNode(s, n.site, next(s, 'right').id)).toBe(true);
    expect([P.nodesOn(s, 'left'), P.nodesOn(s, 'right')]).toEqual([4, 1]); expect(P.inflammationOf(P.nodesOn(s, 'left'))).toBe('stable');
  });
  it('a broken node still stands on its vessel and still counts', () => {
    const s = bare(); fill(s, 'left', 5); s.nodes[0].wear = CONFIG.nodeHealth.max; s.nodes[1].off = true; expect(broken(s.nodes[0])).toBe(true); expect(P.nodesOn(s, 'left')).toBe(5); expect(P.inflammationOf(P.nodesOn(s, 'left'))).toBe('inflamed');
  });
});

describe('a crossing', () => {
  it('says what was crossed, upwards', () => {
    expect(crossing('stable', 'inflamed')).toMatchObject({ title: 'Vessel inflamed', body: '+10% pathogens on this vessel.', tone: 'warn' });
    expect(crossing('inflamed', 'severe')).toMatchObject({ title: 'Severe inflammation', body: '+20% pathogens on this vessel.', tone: 'bad' });
    expect(crossing('stable', 'severe')).toMatchObject({ title: 'Severe inflammation' });
  });
  it('and downwards', () => {
    expect(crossing('severe', 'inflamed')).toMatchObject({ title: 'Inflammation reduced', body: 'Pathogen load reduced to +10%.', tone: 'good' });
    expect(crossing('inflamed', 'stable')).toMatchObject({ title: 'Vessel stabilised', body: 'Normal pathogen load restored.', tone: 'good' });
    expect(crossing('severe', 'stable')).toMatchObject({ title: 'Vessel stabilised' });
  });
  it('and nothing where the state is the same', () => { for (const x of P.INFLAMMATIONS) expect(crossing(x, x)).toBeNull(); });
});

describe('the preview of a place, on its vessel', () => {
  it('the fifth node: 4 → 5, stable → inflamed, +10%, and the next wave in numbers', () => {
    const s = planned(); fill(s, 'left', 4); const p = preview(s, next(s, 'left'), 'igm');
    expect(p.vessel).toMatchObject({ name: M.entryDef('left').name, nodes: [4, 5], state: ['stable', 'inflamed'], pct: [0, 10], next: [20, 22] });
    expect(p.tone).toBe('warn'); expect(p.vessel.note).toBe('Crowding attracts more pathogens.');
  });
  it('the ninth: 8 → 9, inflamed → severely inflamed, +20% in place of +10%', () => {
    const s = planned(); fill(s, 'left', 8); const p = preview(s, next(s, 'left'), 'igm');
    expect(p.vessel).toMatchObject({ nodes: [8, 9], state: ['inflamed', 'severe'], pct: [10, 20], next: [22, 24] });
    expect(p.vessel.note).toBe('Severe inflammation increases the incoming pathogen load.');
  });
  it('within a state nothing changes but the count', () => {
    const s = planned(); fill(s, 'left', 5); const p = preview(s, next(s, 'left'), 'igm');
    expect(p.vessel).toMatchObject({ nodes: [5, 6], state: ['inflamed', 'inflamed'], pct: [10, 10], next: [22, 22] });
  });
  it('the vessel beside it is not touched', () => {
    const s = planned(); fill(s, 'left', 4); const was = P.projected(s).right; placeNode(s, next(s, 'left').id, 'igm'); expect(P.projected(s).right).toEqual(was);
  });
  it('a vessel nothing comes up says so, and promises nothing', () => {
    const s = bare(); s.plan = twenty('left'); fill(s, 'right', 4); const p = preview(s, next(s, 'right'), 'igm');
    expect(p.vessel).toMatchObject({ pct: [0, 10], next: [0, 0] }); expect(p.vessel.note).toMatch(/None come up it in the next wave/);
  });
  it('a hidden wave gives the percentage alone: no count is made up', () => {
    const s = bare(2); s.endless = false; s.perks.mode = 'brutal'; while (!waveHidden(s) && s.wave < 6) s.wave++; expect(waveHidden(s)).toBe(true);
    const e = M.ENTRY_IDS[0]; fill(s, e, 4, P.minSpacing()); const p = preview(s, next(s, e, P.minSpacing()), 'igm');
    expect(p.vessel.next).toBeNull(); expect(p.vessel.pct).toEqual([0, 10]); expect(previewHtml(p, { name: 'IgM' })).not.toMatch(/Next wave/);
  });
  it('a preview changes nothing: put down and cancelled, the forecast is as it was', () => {
    const s = planned(); fill(s, 'left', 4); const was = JSON.stringify(P.projected(s)), w = next(s, 'left');
    preview(s, w, 'igm'); expect(JSON.stringify(P.projected(s))).toBe(was);
    placeNode(s, w.id, 'igm'); expect(P.projected(s).left.more).toBe(2); cancelNode(s, w.id); expect(JSON.stringify(P.projected(s))).toBe(was);
  });
  it('a node moved along its own vessel adds nothing to it', () => {
    const s = planned(); fill(s, 'left', 5); const n = s.nodes[0]; delete n.paid; const p = preview(s, next(s, 'left'), 'igm', n);
    expect(p.vessel).toMatchObject({ nodes: [5, 5], state: ['inflamed', 'inflamed'], next: [22, 22] });
  });
});

describe('the preview of a place, among its neighbours', () => {
  /** Three nodes close together on the left vessel, and a free place in their midst: on the first 200 px of the vessel
   *  that have room for all four. (Which stretch that is depends on how the vessel lies. Until 2026-12-29, when the
   *  vessels were laid out anew, this was written as the stretch from 260 to 460 px along it.) */
  const crowd = () => {
    for (let lo = 200; lo < 900; lo += 20) {
      const s = planned();
      for (const x of M.wallsOf('left').filter((q) => q.at > lo && q.at < lo + 200)) if (s.nodes.length < 3 && !P.tooNear(s, x)) placeNode(s, x.id, 'igm');
      const w = M.wallsOf('left').find((q) => !P.tooNear(s, q) && P.crowdAt(s, q) >= 4);
      if (s.nodes.length === 3 && w) return { s, w };
    }
    throw new Error('no stretch of the left vessel has room for three nodes and a fourth in their midst');
  };
  it('local crowding is told apart from the vessel\'s load: how many stand there, and each one\'s efficiency before and after', () => {
    const { s, w } = crowd(), p = preview(s, w, 'igm'), c = P.crowdAt(s, w);
    expect(p.local).not.toBeNull(); expect(p.local!.crowd).toBe(c); expect(p.local!.share).toEqual([1, P.crowdShare(c)]);
    expect(p.local!.others.length).toBe(P.weakened(s, w).length);
    for (const o of p.local!.others) { const n = s.nodes.find((x) => x.id === o.id)!; expect(o.was).toBe(P.crowdShare(P.crowdOf(s, n))); expect(o.will).toBeLessThan(o.was); }
    expect(p.vessel.state).toEqual(['stable', 'stable']); // (four nodes on the vessel: crowded, not inflamed)
    placeNode(s, w.id, 'igm'); for (const o of p.local!.others) expect(P.crowdShare(P.crowdOf(s, s.nodes.find((x) => x.id === o.id)!))).toBe(o.will);
  });
  it('alone, it has none', () => { const s = planned(); expect(preview(s, next(s, 'left'), 'igm').local).toBeNull(); });
  it('both at once are both told, each under its own name', () => {
    const { s } = crowd(); fill(s, 'left', 4); const w = M.wallsOf('left').find((q) => !P.tooNear(s, q) && P.crowdAt(s, q) >= 4)!, p = preview(s, w, 'igm'), h = previewHtml(p, { name: 'IgM' });
    expect(p.vessel.state).toEqual(['stable', 'inflamed']); expect(p.local).not.toBeNull();
    expect(h).toMatch(/Stable → Inflamed/); expect(h).toMatch(/Local crowding/); expect(h.indexOf('Local crowding')).toBeGreaterThan(h.indexOf('Inflamed'));
  });
});

describe('the preview, written out', () => {
  it('the node, its price, the load, the state, the percentage, the next wave and a line on what it means', () => {
    const s = planned(); fill(s, 'left', 4); const h = previewHtml(preview(s, next(s, 'left'), 'igm'), { name: 'IgM' });
    for (const x of ['Place IgM', `${CONFIG.nodes.igm.cost} energy`, 'Vessel load', '4 → 5', 'Stable → Inflamed', 'Additional pathogens', '+10%', 'Next wave', '20 → 22', 'Crowding attracts more pathogens.']) expect(h).toContain(x);
  });
  it('a place with nothing against it is short: no percentage, the wave as it stands', () => {
    const s = planned(); const h = previewHtml(preview(s, next(s, 'left'), 'igm'), { name: 'IgM' });
    expect(h).toContain('0 → 1'); expect(h).toContain('Stable'); expect(h).not.toContain('→ Inflamed'); expect(h).toMatch(/Additional pathogens<\/dt><dd>none/);
  });
  it('on a small screen only what changes or costs is listed', () => {
    const s = planned(), a = previewHtml(preview(s, next(s, 'left'), 'igm'), { name: 'IgM', brief: true }); expect(a).not.toContain('Additional pathogens');
    fill(s, 'left', 4); const b = previewHtml(preview(s, next(s, 'left'), 'igm'), { name: 'IgM', brief: true }); expect(b).toContain('Stable → Inflamed'); expect(b).toContain('20 → 22');
  });
  it('a place refused says why, and nothing else', () => {
    const s = planned(); fill(s, 'left', 1, P.minSpacing()); const at = M.siteById(s.nodes[0].site), near = M.wallsOf('left').find((w) => w.id !== at.id && M.dist(w, at) < 50)!, h = previewHtml(preview(s, near, 'igm'), { name: 'IgM' });
    expect(h).toMatch(/too near/i); expect(h).not.toContain('Vessel load');
  });
  it('a finger gets its two buttons', () => { const s = planned(); expect(previewHtml(preview(s, next(s, 'left'), 'igm'), { name: 'IgM', touch: true })).toMatch(/data-slip="yes"[^>]*>Place<.*data-slip="no"/s); });
});

describe('a vessel looked at', () => {
  it('its state, its nodes, the percentage, what was due and what comes, and how many of its nodes are crowded', () => {
    const s = planned(); fill(s, 'left', 6); const f = vesselFacts(s, 'left');
    expect(f).toMatchObject({ name: M.entryDef('left').name, state: 'inflamed', nodes: 6, pct: 10, base: 20, incoming: 22, more: 2, crowded: 0 });
    const h = vesselCardHtml(f);
    for (const x of ['Inflamed', 'Lymph nodes', 'Pathogen increase', '+10%', 'Base incoming', '20', 'Actual incoming', '22', 'Crowded nodes']) expect(h).toContain(x);
  });
  it('counts the nodes on it that a crowd weakens', () => {
    const s = planned(); for (const x of M.wallsOf('left').filter((q) => q.at > 260 && q.at < 520)) if (s.nodes.length < 4 && !P.tooNear(s, x)) placeNode(s, x.id, 'igm');
    const want = s.nodes.filter((n) => P.crowdShare(P.crowdOf(s, n)) < 1).length; expect(want).toBeGreaterThan(0); expect(vesselFacts(s, 'left').crowded).toBe(want); expect(P.crowdedOn(s, 'left')).toBe(want);
  });
  it('advises for what is there: nothing, room, the edge of a state, inflamed, severe, crowded', () => {
    const s = planned(); expect(vesselFacts(s, 'left').advice).toMatch(/Nothing guards it/);
    fill(s, 'left', 2); expect(vesselFacts(s, 'left').advice).toMatch(/Room for 2 more/);
    fill(s, 'left', 4); expect(vesselFacts(s, 'left').advice).toMatch(/One more node here inflames it/);
    fill(s, 'left', 6); expect(vesselFacts(s, 'left').advice).toMatch(/strengthening another vessel or evolving/);
    fill(s, 'left', 9); expect(vesselFacts(s, 'left').advice).toMatch(/Severe/);
  });
  it('a hidden wave keeps its counts to itself', () => {
    const s = bare(2); s.endless = false; s.perks.mode = 'brutal'; while (!waveHidden(s) && s.wave < 6) s.wave++; const e = M.ENTRY_IDS[0]; fill(s, e, 5, P.minSpacing());
    const h = vesselCardHtml(vesselFacts(s, e)); expect(h).toContain('+10%'); expect(h).not.toContain('Base incoming'); expect(h).not.toContain('Actual incoming');
  });
});

describe('the next wave\'s forecast', () => {
  it('each vessel: what was due, what inflammation adds, and what comes; the total is what the wave starts with', () => {
    const s = planned(); fill(s, 'left', 5); const f = forecast(s);
    expect(f.rows.map((r) => [r.entry, r.base, r.more, r.state])).toEqual([['left', 20, 2, 'inflamed'], ['right', 12, 0, 'stable']]);
    expect([f.total, f.more]).toEqual([34, 2]);
    startWave(s); expect(s.spawns.length).toBe(f.total); expect(s.spawns.filter((x) => x.extra).length).toBe(f.more);
  });
  it('is written with the extra apart, never counted twice', () => {
    const s = planned(); fill(s, 'left', 9); fill(s, 'right', 5); const f = forecast(s), h = forecastHtml(f);
    expect(f.rows.map((r) => r.base + r.more)).toEqual([24, 13]); expect([f.total, f.more]).toEqual([37, 5]);
    expect(h).toContain('20 + 4 = 24'); expect(h).toContain('12 + 1 = 13'); expect(h).toContain('Total incoming: 37 pathogens'); expect(h).toContain('5 additional due to inflammation');
  });
  it('lists the inflamed vessels alone, each sum with the percentage that made it', () => {
    const s = planned(); fill(s, 'left', 5); const h = forecastHtml(forecast(s));
    expect(h).toContain('Left vessel'); expect(h).not.toContain('Right vessel'); expect(h).toContain('20 + 2 = 22'); expect(h).toContain('Total incoming: 34 pathogens'); expect(h).toContain('2 additional due to inflammation');
    expect(h).toContain('+10% inflammation');
  });
  it('an inflamed vessel nothing comes up says so, and that nothing is added', () => {
    const s = bare(); s.plan = twenty('right', 12); fill(s, 'left', 5); const h = forecastHtml(forecast(s));
    expect(h).toContain('none due'); expect(h).toContain('Total incoming: 12 pathogens'); expect(h).toContain('None added this wave');
  });
  it('says nothing where no vessel is inflamed', () => { const s = planned(); fill(s, 'left', 4); expect(forecast(s).more).toBe(0); expect(forecastHtml(forecast(s))).toBe(''); });
  it('a boss is never added to, and is counted once', () => {
    const s = bare(); s.plan = [{ type: 'colony', vessel: 'left', at: 1 }, ...twenty('left')]; fill(s, 'left', 9); const f = forecast(s);
    expect(f.rows[0]).toMatchObject({ base: 20, more: 4 }); expect(f.total).toBe(25); startWave(s); expect(s.spawns.filter((x) => x.type === 'colony').length).toBe(1); expect(s.spawns.length).toBe(25);
  });
  it('small waves round as the rules do, with what earlier waves left over', () => {
    const s = bare(); s.plan = twenty('left', 7); fill(s, 'left', 5); expect(forecast(s).more).toBe(0); s.overCarry = { left: 40 }; expect(forecast(s).more).toBe(1);
    startWave(s); expect(s.spawns.length).toBe(8); expect(s.overCarry!.left).toBe(10);
  });
  it('the organ\'s own wave agrees too: what is forecast is what comes', () => {
    const s = bare(), e = M.entryOf(waveSpawns(1)[0].vessel); fill(s, e, 9, P.minSpacing()); const f = forecast(s); startWave(s);
    expect(s.spawns.length).toBe(f.total); expect(f.more).toBe(Math.floor((f.rows.find((r) => r.entry === e)!.base * 20) / 100));
  });
});

describe('fair play', () => {
  it('a wave taken again starts from what it started from: nothing is added up', () => {
    const s = planned(7, 7); fill(s, 'left', 5); s.overCarry = { left: 40 }; const kept = JSON.parse(JSON.stringify(snapshot(s)));
    const was = JSON.stringify(P.projected(s)); startWave(s); for (let i = 0; i < 120; i++) step(s, STEP);
    const again = resumeGame(kept); again.plan = planned(7, 7).plan; expect(again.overCarry).toEqual({ left: 40 }); expect(JSON.stringify(P.projected(again))).toBe(was);
  });
  it('a saved game comes back with its vessels as they were', () => {
    const s = bare(); fill(s, 'left', 9, P.minSpacing()); fill(s, 'right', 5, P.minSpacing()); s.wave = 2;
    const r = resumeGame(JSON.parse(JSON.stringify(snapshot(s)))); expect(P.countsOf(r)).toEqual(P.countsOf(s));
    expect([P.inflammationOf(P.nodesOn(r, 'left')), P.inflammationOf(P.nodesOn(r, 'right'))]).toEqual(['severe', 'inflamed']);
  });
  it('the speed of play does not come into it: the extra are settled once, as the wave starts', () => {
    const run = (speed: number) => { const s = planned(); fill(s, 'left', 5); s.speed = speed; startWave(s); const n = s.spawns.length; for (let i = 0; i < 600; i++) step(s, STEP); return [n, s.spawns.filter((x) => x.extra).length + s.pathogens.filter((x) => x.extra).length]; };
    expect(run(1)[0]).toBe(22 + 12); expect(run(3)[0]).toBe(22 + 12); expect(run(3)[1]).toBeLessThanOrEqual(2);
  });
});

describe('How to play tells the rule in a line', () => {
  it('five nodes inflame a vessel, nine severely, the larger share instead of the smaller, with the game\'s own figures', async () => {
    const { howToPlayHtml } = await import('../src/howto');
    const text = howToPlayHtml().replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '), O = CONFIG.placement.overload;
    expect([O[0].from, O[1].from]).toEqual([5, 9]);
    expect(text).toContain(`Five nodes on one vessel inflame it: ${O[0].pct}% more pathogens up it. Nine, severely: ${O[1].pct}% instead.`);
    expect(text).toMatch(/close together each work less well\./);
  });
});
