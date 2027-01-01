// The tutorial, apart from the campaign (2026-12-31): twelve lessons on the heart's map, one for each kind of lymph
// node and one for each combination, each a little game of its own with one to three pathogens.
import { describe, it, expect } from 'vitest';
import { CONFIG, NODE_TYPES, type NodeType, type WaveDef } from '../src/config';
import { newGame, buildCheck, placeNode, nodeAt, nodeCost, sendUnit, startWave, step, totalWaves, wave, UNITS, STEP, type State } from '../src/sim';
import { SITES, VESSELS, siteById } from '../src/level';
import { COMBO_IDS, COMBOS, type ComboId } from '../src/synergy';
import { practicePerks } from '../src/practice';
import { LESSONS, lessonGame, lessonOffers, lessonPassed, lessonWords, sendNow, type Lesson } from '../src/lessons';

const ONE: WaveDef = { title: 'A lesson', hint: 'Its own words.', groups: [{ type: 'saureus', vessel: 'left', count: 1, start: 1, interval: 1 }] };
/** A bare heart with one staph to come up the left vessel and nothing built: as a lesson, or as the organ's own game. */
function bare(lesson: boolean): State {
  const s = newGame(0); s.nodes = []; s.plan = [{ type: 'saureus', vessel: 'left', at: 1 }];
  if (lesson) s.lesson = ONE;
  return s;
}
const run = (s: State, seconds: number) => { for (let t = 0; t < seconds && s.phase === 'combat'; t += STEP) step(s, STEP); };
const freeSite = (s: State) => SITES.find((x) => x.vessel === 'left' && !s.nodes.some((n) => n.site === x.id))!.id;

describe('A lesson\'s game, in the rules', () => {
  it('is one wave, under the lesson\'s own title and words in place of the organ\'s', () => {
    const own = bare(false), s = bare(true);
    expect(totalWaves(own)).toBe(10); expect(wave(own).title).toBe('First infection');
    expect(totalWaves(s)).toBe(1); expect(wave(s)).toEqual(ONE);
    // (a game's shuffle of the vessels swaps their names in the organ's words: never in a lesson's)
    s.vary = 12345; expect(wave(s).hint).toBe('Its own words.');
  });
  it('lets every kind of node be built, whatever the organ: without it the heart refuses complement, interferon and IgD', () => {
    for (const t of ['cmp', 'ifn', 'igd'] as const) {
      const own = bare(false), s = bare(true); own.energy = s.energy = 500;
      expect(buildCheck(own, freeSite(own), t).ok, t).toBe(false); expect(buildCheck(own, freeSite(own), t).reason).toMatch(/^Unlocks on the/);
      expect(buildCheck(s, freeSite(s), t), t).toEqual({ ok: true, reason: '' });
    }
  });
  it('brings what it lists and no more: nothing divides in it', () => {
    const own = bare(false), s = bare(true);
    startWave(own); startWave(s); run(own, 16); run(s, 16);
    expect(own.pathogens.filter((p) => p.hp > 0).length).toBe(2); // (the organ's own game: the staph has divided)
    expect(s.pathogens.filter((p) => p.hp > 0).length).toBe(1);
  });
  it('is over when its wave is: the organ\'s second wave never comes', () => {
    const own = bare(false), s = bare(true);
    startWave(own); startWave(s); own.pathogens = []; own.spawns = []; s.pathogens = []; s.spawns = []; run(own, 2); run(s, 2);
    expect([own.phase, own.wave]).toEqual(['prep', 2]);
    expect([s.phase, s.wave]).toEqual(['victory', 1]);
  });
});

/** A player who does what the coach says: builds the lesson's node at the ringed place, starts the wave, and sends the
 *  lesson's cell at the moment time stops for it. `tough`: every pathogen that much tougher; `noBuild`: the node left out. */
function follow(i: number, o: { tough?: number; noBuild?: boolean } = {}) {
  const l = LESSONS[i], s = lessonGame(i);
  if (o.tough) s.perks = { ...s.perks, pathogenHp: (s.perks.pathogenHp ?? 1) * o.tough };
  if (l.build && !o.noBuild) expect(placeNode(s, l.build.site, l.build.type, l.build.type === 'igg' ? ['saureus'] : undefined), `${l.id}: its node is built`).toBeTruthy();
  expect(startWave(s), `${l.id}: its wave starts`).toBe(true);
  let most = 0, sent = !l.send;
  for (let t = 0; t < 120 && s.phase === 'combat'; t += STEP) {
    if (!sent && sendNow(l, s)) { sent = sendUnit(s, l.send!.unit, l.send!.vessel); expect(sent, `${l.id}: its cell goes`).toBe(true); }
    step(s, STEP);
    most = Math.max(most, s.pathogens.filter((p) => p.hp > 0).length);
  }
  return { l, s, most, sent };
}
const fired = (s: State) => COMBO_IDS.filter((c) => (s.stats.combos?.[c] ?? 0) > 0);
const nodeLessons = () => LESSONS.filter((l) => l.node), comboLessons = () => LESSONS.filter((l) => l.combo);
/** The kinds of node in a lesson: those that stand already and the one the player builds. */
const kindsIn = (l: Lesson): NodeType[] => [...l.given.map((g) => g.type), ...(l.build ? [l.build.type] : [])];

describe('The tutorial\'s lessons', () => {
  it('are twelve: one for each kind of lymph node and one for each combination, each once', () => {
    expect(LESSONS.length).toBe(NODE_TYPES.length + COMBO_IDS.length); expect(LESSONS.length).toBe(12);
    expect(nodeLessons().map((l) => l.node).sort()).toEqual([...NODE_TYPES].sort());
    expect(comboLessons().map((l) => l.combo).sort()).toEqual([...COMBO_IDS].sort());
    expect(new Set(LESSONS.map((l) => l.id)).size).toBe(12);
    for (const l of LESSONS) expect(!!l.node !== !!l.combo, l.id).toBe(true); // (one thing a lesson)
  });
  it('begin with the IgM, and teach a combination only once every node in it has had its own lesson', () => {
    expect(LESSONS[0].node).toBe('igm');
    LESSONS.forEach((l, i) => {
      const taught = new Set(LESSONS.slice(0, i).map((x) => x.node));
      for (const k of kindsIn(l)) if (k !== l.node) expect(taught.has(k), `${l.id}: ${k} taught before it`).toBe(true);
    });
    // a node's lesson has the player build that node; a combination's has them do its second half: build it, or send its cell
    for (const l of nodeLessons()) expect(l.build?.type, l.id).toBe(l.node);
    for (const l of comboLessons()) { expect(!!l.build !== !!l.send, l.id).toBe(true); expect(COMBOS[l.combo!].pair, l.id).toBeTruthy(); }
  });
  it('bring one to three pathogens each, staph or viruses, up the vessel the lesson is taught on', () => {
    for (const [i, l] of LESSONS.entries()) {
      const s = lessonGame(i), n = s.plan!.length;
      expect(n, l.id).toBeGreaterThanOrEqual(1); expect(n, l.id).toBeLessThanOrEqual(3);
      expect(l.wave.reduce((a, g) => a + g.count, 0), l.id).toBe(n);
      for (const sp of s.plan!) { expect(['saureus', 'virus'], l.id).toContain(sp.type); expect(VESSELS[sp.vessel], l.id).toBeTruthy(); }
      expect(s.plan!.some((sp) => sp.vessel === 'left'), l.id).toBe(true);
    }
  });
  it('each is a little game of its own on the heart: one wave, what the lesson gives and no more', () => {
    for (const [i, l] of LESSONS.entries()) {
      const s = lessonGame(i);
      expect([s.level, s.wave, s.phase, totalWaves(s), s.vary, s.heartHp], l.id).toEqual([0, 1, 'prep', 1, 0, 20]);
      expect(s.lesson?.title, l.id).toBe(lessonWords(l).name); expect(wave(s).groups, l.id).toEqual(l.wave);
      // what every new player has, on Normal, whatever the career: only the pathogens' health is the lesson's own
      expect({ ...s.perks, pathogenHp: 1 }, l.id).toEqual({ ...practicePerks(), pathogenHp: 1 }); expect(s.perks.pathogenHp, l.id).toBe(l.hp);
      // the nodes that stand are the lesson's, free ones, each on a place of the taught vessel
      expect(s.nodes.map((n) => [n.type, n.site]), l.id).toEqual(l.given.map((g) => [g.type, g.site]));
      for (const g of [...l.given, ...(l.build ? [l.build] : [])]) expect(siteById(g.site)?.vessel, `${l.id}: ${g.site}`).toBe('left');
      // energy for the node it asks for and no more; one cell waiting where it asks for one, and no other
      expect(s.energy, l.id).toBe(l.build ? nodeCost(s, l.build.type) : 0);
      for (const u of UNITS) expect(s.stock[u], `${l.id}: ${u}`).toBe(l.send?.unit === u ? 1 : 0);
      if (l.build) { expect(nodeAt(s, l.build.site), l.id).toBeUndefined(); expect(buildCheck(s, l.build.site, l.build.type, l.build.type === 'igg' ? ['saureus'] : undefined), l.id).toEqual({ ok: true, reason: '' }); }
    }
  });
  it('offer only what they teach: the one node to build, the one cell to send', () => {
    for (const l of LESSONS) expect(lessonOffers(l), l.id).toEqual({ nodes: l.build ? [l.build.type] : [], units: l.send ? [l.send.unit] : [] });
    expect(lessonOffers(LESSONS[0])).toEqual({ nodes: ['igm'], units: ['white'] });
  });
  it('never have more than three pathogens on the map, and a player who follows the coach loses no health in any', () => {
    for (const i of LESSONS.keys()) {
      const { l, s, most, sent } = follow(i);
      expect(most, l.id).toBeLessThanOrEqual(3); expect(most, l.id).toBeGreaterThanOrEqual(1);
      expect([s.phase, s.heartHp, s.leaked], l.id).toEqual(['victory', 20, 0]);
      expect(sent, `${l.id}: the moment to send came`).toBe(true);
      expect(lessonPassed(l, s), l.id).toBe(true);
    }
  });
  it('each combination goes off in its own lesson, and none in any other', () => {
    for (const i of LESSONS.keys()) { const { l, s } = follow(i); expect(fired(s), l.id).toEqual(l.combo ? [l.combo] : []); }
  });
  it('still do with every pathogen a tenth tougher or weaker: no lesson hangs by a thread', () => {
    for (const tough of [0.9, 1.1]) for (const i of LESSONS.keys()) {
      const { l, s } = follow(i, { tough });
      expect([s.phase, s.heartHp], `${l.id} ×${tough}`).toEqual(['victory', 20]);
      expect(fired(s), `${l.id} ×${tough}`).toEqual(l.combo ? [l.combo] : []);
    }
  });
  it('the node a lesson asks for is what its wave turns on: left out, the wave lasts longer or costs health, and the lesson is not passed', () => {
    for (const [i, l] of LESSONS.entries()) {
      if (!l.build) continue;
      const a = follow(i), b = follow(i, { noBuild: true });
      expect(b.s.heartHp < a.s.heartHp || b.s.waveTime > a.s.waveTime + 0.5, `${l.id}: ${b.s.heartHp}/${a.s.heartHp}, ${b.s.waveTime.toFixed(1)} s against ${a.s.waveTime.toFixed(1)} s`).toBe(true);
      expect(lessonPassed(l, b.s), l.id).toBe(false);
    }
  });
  it('a lesson is not passed before its wave is over', () => {
    for (const [i, l] of LESSONS.entries()) { const s = lessonGame(i); expect(lessonPassed(l, s), l.id).toBe(false); startWave(s); expect(lessonPassed(l, s), l.id).toBe(false); }
  });
});

describe('The lessons\' words', () => {
  const cards = (l: Lesson) => { const w = lessonWords(l); return [...w.intro, w.build, w.start, w.watch, w.send, w.sent, w.after, w.missed].filter((c): c is { title: string; body: string } => !!c); };
  it('every card is a title and a few short sentences: short enough for a phone held sideways', () => {
    for (const l of LESSONS) for (const c of cards(l)) {
      expect(c.title.length, `${l.id}: ${c.title}`).toBeLessThanOrEqual(30); expect(c.title.length).toBeGreaterThan(3);
      expect(c.body.length, `${l.id}: ${c.title}: ${c.body.length}`).toBeLessThanOrEqual(215); expect(c.body.length).toBeGreaterThan(30);
      expect(c.body, l.id).not.toMatch(/undefined|NaN|\$\{|  /);
    }
  });
  it('each lesson has the cards its steps need', () => {
    for (const l of LESSONS) {
      const w = lessonWords(l);
      expect(w.intro.length, l.id).toBeGreaterThanOrEqual(1); expect(w.name.length, l.id).toBeGreaterThan(2);
      expect(!!w.build, l.id).toBe(!!l.build); expect(!!w.send && !!w.sent, l.id).toBe(!!l.send);
      expect(!!w.missed, l.id).toBe(true); expect(w.start.body, l.id).toMatch(/Start wave/);
      // time stops for the cell, and the card says so
      if (l.send) { expect(w.send!.body, l.id).toMatch(/Time waits for you/); expect(w.send!.body.toLowerCase(), l.id).toContain(`${VESSELS[l.send.vessel].name.toLowerCase()}`); }
    }
  });
  it('the card to build says which node, at its own price, and a combination\'s lesson names its pair', () => {
    for (const l of LESSONS) {
      const w = lessonWords(l);
      if (l.build) { expect(w.build!.body, l.id).toContain(`${CONFIG.nodes[l.build.type].short} (${CONFIG.nodes[l.build.type].cost} energy)`); expect(w.build!.body, l.id).toMatch(/ringed place/); }
      if (l.combo) { expect(w.name, l.id).toBe(COMBOS[l.combo as ComboId].name); expect(w.intro[0].body, l.id).toContain(COMBOS[l.combo as ComboId].pair); }
      if (l.node) expect(w.name, l.id).toContain(CONFIG.nodes[l.node].short);
    }
  });
  it('a node\'s lesson ends by saying when the campaign opens that node', () => {
    const says = (t: NodeType) => lessonWords(LESSONS.find((l) => l.node === t)!).after.body;
    expect(says('igm')).toMatch(/from the first wave/);
    expect(says('iga')).toMatch(/heart's wave 3/); expect(says('igg')).toMatch(/heart's wave 5/);
    expect(says('ige')).toMatch(/once the heart is cleared/);
    expect(says('cmp')).toMatch(/lungs \(organ 2\)/); expect(says('ifn')).toMatch(/liver \(organ 3\)/); expect(says('igd')).toMatch(/kidneys? \(organ 4\)/);
  });
  it('a lesson\'s last card names what was learned as the game names it: a node by its short name, a combination by its own', () => {
    for (const l of LESSONS) expect(lessonWords(l).after.title, l.id).toBe(`${l.combo ? COMBOS[l.combo as ComboId].name : CONFIG.nodes[l.node!].short} learned`);
  });
  it('the IgE\'s reach is called the longest of the nodes that fire: an IgD reaches farther, and fires nothing', () => {
    const N = CONFIG.nodes, firing = NODE_TYPES.filter((t) => !('kind' in N[t]) && N[t].damage > 0);
    expect(firing).toContain('ige'); expect(firing).not.toContain('igd'); expect(firing).not.toContain('ifn');
    expect(Math.max(...firing.map((t) => N[t].range))).toBe(N.ige.range); expect(firing.filter((t) => N[t].range === N.ige.range)).toEqual(['ige']);
    expect(N.igd.range).toBeGreaterThan(N.ige.range);
    const ige = lessonWords(LESSONS.find((l) => l.id === 'ige')!);
    expect(ige.intro[0].body).toMatch(/the longest reach of any node that fires\./); expect(ige.intro[0].body).not.toMatch(/of any node\./);
    expect(ige.after.body).toMatch(/^The hardest hitter, from the farthest off, for a short life\. /); expect(ige.after.body).not.toMatch(/the longest reach/);
  });
  it('the numbers in them are the game\'s own', () => {
    const intro = (id: string) => lessonWords(LESSONS.find((l) => l.id === id)!).intro.map((c) => c.body).join(' ');
    expect(intro('iga')).toContain(`${Math.round(CONFIG.nodes.iga.slow! * 100)}%`); expect(intro('iga')).toContain(`${CONFIG.nodes.iga.slowSeconds} s`);
    expect(intro('igg')).toContain(`×${CONFIG.iggMatch.target}`);
    expect(intro('ige')).toContain(`${CONFIG.nodes.ige.burnsOutAfter} waves`);
    expect(intro('ifn')).toContain(`${Math.round(CONFIG.evolve.ifn.slow[0] * 100)}%`); expect(intro('ifn')).toContain(`${CONFIG.nodes.ifn.damage} health a second`);
    expect(intro('igd')).toContain(`${Math.round(CONFIG.evolve.igd.boost[0] * 100)}% more`);
    expect(intro('cascade')).toContain(`${CONFIG.synergy.cascade.marks} or more`); expect(intro('agglut')).toContain(`${CONFIG.synergy.agglut.marks} or more`);
    expect(intro('net')).toContain(`${CONFIG.synergy.net.extra} more`);
    expect(intro('degran')).toContain(`${CONFIG.mastCell.damage} damage`);
    expect(intro('antiviral')).toContain(`${CONFIG.cells.lymphocyte.kills} viruses`);
  });
});
