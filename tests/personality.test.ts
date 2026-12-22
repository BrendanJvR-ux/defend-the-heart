// The Immune Evolution Update, part 3: the pathogens' characters. Which family each kind belongs to (from its real
// traits), how each holds itself (always inside its own body, never touching the game), formations, a tank's coat by
// its real health, the bosses' titles, and one bar for a crowd.
import { describe, it, expect } from 'vitest';
import { CONFIG, type PathogenType } from '../src/config';
import * as M from '../src/level';
import { newGame, startWave, step, pathogenPos } from '../src/sim';
import { personaOf, poseOf, poseOffset, chargeCycle, formationSide, platesLeft, entrancePose, bossLore, bossFullName, BOSS_LORE, ARMOUR, ARMOUR_AT, POSE_MAX, SCARE, FLINCH, PERSONA_NOTES, type Persona, type PoseIn } from '../src/personality';
import { shownPos, SPREAD_MAX } from '../src/stage';
import { findCrowds, CROWD_MIN, CROWD_SPAN } from '../src/draw';
import { mk, quiet } from './players';

const KINDS = Object.keys(CONFIG.pathogens) as PathogenType[];
const base = (o: Partial<PoseIn>): PoseIn => ({ persona: 'mob', id: 7, t: 1.3, along: 120, hit: 0, slowed: false, rush: false, crowd: 0, ...o });

describe('Families', () => {
  it('every kind has a character, read from what it really is', () => {
    for (const t of KINDS) expect(personaOf(t), t).toBeTruthy();
    expect(personaOf('saureus')).toBe('mob'); expect(CONFIG.pathogens.saureus.short).toMatch(/clusters/);
    for (const t of ['spneumo', 'spyogenes'] as const) { expect(personaOf(t)).toBe('conga'); expect(CONFIG.pathogens[t].name).toMatch(/^Streptococcus/); }
    for (const t of KINDS.filter((k) => personaOf(k) === 'charger')) expect(CONFIG.pathogens[t].taxon?.shape, t).toBe('rod');
    for (const t of ['virus', 'jumper', 'hijacker'] as const) expect(personaOf(t)).toBe('swarm');
    expect(personaOf('infected')).toBe('cell');
    for (const t of KINDS.filter((k) => CONFIG.pathogens[k].boss)) expect(personaOf(t), t).toBe('boss');
  });
  it('a tank has real protection in the rules, and a coat in the drawing; there are no fungi to give a garden to', () => {
    const tanks = KINDS.filter((k) => personaOf(k) === 'tank');
    expect(tanks.sort()).toEqual(['kpneumo', 'mtb', 'nmening']);
    for (const t of tanks) { const st = CONFIG.pathogens[t]; expect(st.hp >= 150 || !!st.regen || !!st.blebs, t).toBe(true); expect(ARMOUR[t], t).toBeTruthy(); }
    expect(KINDS.some((k) => /fung|candida|aspergill|yeast|mould/i.test(CONFIG.pathogens[k].name))).toBe(false);
    for (const p of ['mob', 'swarm', 'conga', 'charger', 'tank', 'cell', 'plain'] as Persona[]) expect(PERSONA_NOTES[p].length, p).toBeGreaterThan(30);
  });
});

describe('How each holds itself', () => {
  it('never further than POSE_MAX from its place, whatever its state', () => {
    for (const persona of ['mob', 'swarm', 'conga', 'charger', 'tank', 'cell', 'plain'] as Persona[]) {
      for (let i = 0; i < 400; i++) {
        const o = poseOf(base({ persona, id: i * 13 + 1, t: i * 0.137, along: i * 9.1, hit: i % 3 ? 0 : 0.3, slowed: i % 5 === 0, rush: i % 7 === 0, crowd: i % 3, scare: i % 4 ? undefined : { ux: Math.cos(i), uy: Math.sin(i), k: 1 } }));
        const off = poseOffset(o, i * 0.7);
        expect(Math.hypot(off.x, off.y), `${persona} ${i}`).toBeLessThanOrEqual(POSE_MAX + 1e-9);
        expect(o.sx).toBeGreaterThan(0.75); expect(o.sx).toBeLessThan(1.3); expect(o.sy).toBeGreaterThan(0.75); expect(o.sy).toBeLessThan(1.3);
      }
    }
  });
  it('with reduced motion nothing moves; a boss is never posed', () => {
    for (const persona of ['mob', 'swarm', 'conga', 'charger', 'tank', 'cell', 'plain', 'boss'] as Persona[]) {
      const o = poseOf(base({ persona, hit: 0.3, slowed: true, scare: { ux: 1, uy: 0, k: 1 } }), true);
      expect([o.fwd, o.side, o.dx, o.dy, o.turn, o.sx, o.sy]).toEqual([0, 0, 0, 0, 0, 1, 1]);
    }
    const b = poseOf(base({ persona: 'boss', hit: 0.3, rush: true, scare: { ux: 1, uy: 0, k: 1 } }));
    expect([b.fwd, b.side, b.dx, b.dy, b.turn, b.sx, b.sy]).toEqual([0, 0, 0, 0, 0, 1, 1]);
    // really rushing is shown even when nothing else moves: it is the game's own state
    expect(poseOf(base({ persona: 'charger', rush: true }), true).sx).toBeGreaterThan(1);
  });
  it('a file of strep shares one sway and one beat: the same place in line moves the same, whoever it is', () => {
    const a = poseOf(base({ persona: 'conga', id: 3, along: 200 })), b = poseOf(base({ persona: 'conga', id: 99, along: 200 })), c = poseOf(base({ persona: 'conga', id: 3, along: 218 }));
    expect(a.side).toBeCloseTo(b.side, 9); expect(a.fwd).toBeCloseTo(b.fwd, 9);
    expect(Math.abs(a.side - c.side)).toBeGreaterThan(0.3); // 18 units down the line, the sway has moved on
    // the mob is each its own
    expect(poseOf(base({ persona: 'mob', id: 3 })).side).not.toBeCloseTo(poseOf(base({ persona: 'mob', id: 99 })).side, 3);
  });
  it('a charger draws back, lunges past its place and comes back to it', () => {
    expect(chargeCycle(0).fwd).toBeCloseTo(0, 9); expect(chargeCycle(0.34).fwd).toBeCloseTo(-2.6, 6);
    expect(chargeCycle(0.48).fwd).toBeCloseTo(4.2, 6); expect(chargeCycle(0.48).stretch).toBeCloseTo(1.14, 6);
    expect(chargeCycle(0.9999).fwd).toBeCloseTo(0, 2); expect(chargeCycle(0.9999).stretch).toBeCloseTo(1, 2);
    // (no jump anywhere in the cycle)
    for (let u = 0.001; u < 1; u += 0.001) expect(Math.abs(chargeCycle(u).fwd - chargeCycle(u - 0.001).fwd)).toBeLessThan(0.2);
  });
  it('a blow knocks it back along its way; a death beside it makes it start, but not a tank', () => {
    for (const persona of ['mob', 'swarm', 'conga', 'charger', 'cell', 'plain'] as Persona[]) {
      const calm = poseOf(base({ persona })), struck = poseOf(base({ persona, hit: 0.3 }));
      expect(struck.fwd, persona).toBeCloseTo(calm.fwd - FLINCH[persona], 6);
      const scared = poseOf(base({ persona, scare: { ux: 0, uy: 1, k: 1 } }));
      expect(scared.dy, persona).toBeCloseTo(SCARE[persona], 6); expect(scared.dx).toBeCloseTo(0, 9);
    }
    const tank = poseOf(base({ persona: 'tank', scare: { ux: 0, uy: 1, k: 1 } }));
    expect([tank.dx, tank.dy]).toEqual([0, 0]); expect(FLINCH.tank).toBeLessThan(1);
    // forgotten, a death moves no one
    expect(poseOf(base({ persona: 'mob', scare: { ux: 0, uy: 1, k: 0 } })).dy).toBeCloseTo(0, 9);
  });
});

describe('Formations', () => {
  it('each family keeps its place across the vessel, inside the game\'s own spread', () => {
    for (const t of KINDS) for (let id = 1; id < 40; id++) for (const side of [-7, -3.3, 0, 2.1, 7, 12, -12]) expect(Math.abs(formationSide(t, id, side)), t).toBeLessThanOrEqual(7);
    expect(Math.abs(formationSide('spyogenes', 5, 7))).toBeLessThan(2); // a file, nearly in line
    expect(formationSide('ecoli', 4, 0)).toBeCloseTo(-formationSide('ecoli', 5, 0), 9); // two ranks, by turns
    expect(formationSide('colony', 3, 5)).toBe(0);
    expect(formationSide('virus', 3, 5)).toBe(5); expect(formationSide('saureus', 3, -6)).toBe(-6); // a swarm and a mob keep their loose spread
  });
  it('nothing of the game moves: a pathogen is where the game has it, drawn no further off than before', () => {
    const s = newGame(2); startWave(s); for (let i = 0; i < 600; i++) step(s, 1 / 30);
    expect(s.pathogens.length).toBeGreaterThan(0);
    for (const p of s.pathogens) { const a = pathogenPos(p), b = shownPos(p); expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeLessThanOrEqual(SPREAD_MAX + 1e-6); }
  });
});

describe('A tank\'s coat', () => {
  it('comes away a third at a time, at three quarters, half and a quarter of its health', () => {
    expect(ARMOUR_AT).toEqual([0.75, 0.5, 0.25]);
    expect([1, 0.76, 0.75, 0.51, 0.5, 0.26, 0.25, 0.01].map((f) => platesLeft(6, f))).toEqual([6, 6, 4, 4, 2, 2, 0, 0]);
  });
});

describe('Bosses', () => {
  it('every boss in the game has a title and a line of its own, and nothing that is not a boss has one', () => {
    const bosses = KINDS.filter((k) => CONFIG.pathogens[k].boss);
    expect(bosses.length).toBe(19);
    for (const b of bosses) { const l = bossLore(b)!; expect(l, b).toBeTruthy(); expect(l.title).toMatch(/^The /); expect(l.line.length).toBeGreaterThan(20); }
    expect(Object.keys(BOSS_LORE).sort()).toEqual([...bosses].sort());
    expect(new Set(bosses.map((b) => bossLore(b)!.title)).size).toBe(bosses.length);
    expect(bossFullName('colony')).toBe('Staph colony, The Golden Horde'); expect(bossFullName('virus')).toBe('Virus');
  });
  it('a title fits what its boss really does', () => {
    expect(CONFIG.pathogens.colony.splitInto?.count).toBe(3); expect(BOSS_LORE.colony.line).toMatch(/three/);
    expect(CONFIG.pathogens.granuloma.walled?.hits).toBe(40); expect(BOSS_LORE.granuloma.line).toMatch(/Forty/);
    expect(CONFIG.pathogens.flu.sheds).toBeTruthy(); expect(CONFIG.pathogens.hepatitis.regen).toBeGreaterThan(0);
    expect(CONFIG.pathogens.sepsis.infectsMany).toBe(true); expect(CONFIG.pathogens.hiv.latches).toBeTruthy(); expect(CONFIG.pathogens.meningo.blebs).toBeTruthy();
  });
  it('an entrance is over once the boss is in', () => {
    for (const e of ['roll', 'spiral', 'slither', 'loom'] as const) {
      const done = entrancePose(e, 1, 4); expect(done.turn).toBeCloseTo(0, 9); expect(done.side).toBeCloseTo(0, 9); expect(done.scale).toBeCloseTo(1, 9);
      for (let b = 0; b <= 1; b += 0.05) { const p = entrancePose(e, b, 4); expect(Math.abs(p.side)).toBeLessThanOrEqual(12.01); expect(p.scale).toBeLessThanOrEqual(1.29); }
    }
  });
});

describe('Crowds', () => {
  it('five or more close together on a vessel are one crowd with one bar; fewer are not, and a boss is never counted', () => {
    const s = newGame(0); startWave(s); quiet(s);
    const v = M.VESSEL_IDS[0];
    for (let i = 0; i < CROWD_MIN - 1; i++) mk(s, 'virus', v, 100 + i * 10);
    expect(findCrowds(s).groups.length).toBe(0);
    const last = mk(s, 'virus', v, 100 + (CROWD_MIN - 1) * 10); last.hp = 1;
    const c = findCrowds(s);
    expect(c.groups.length).toBe(1); expect(c.groups[0].n).toBe(CROWD_MIN); expect(c.ids.size).toBe(CROWD_MIN);
    expect(c.groups[0].max).toBe(CONFIG.pathogens.virus.hp * CROWD_MIN); expect(c.groups[0].hp).toBe(CONFIG.pathogens.virus.hp * (CROWD_MIN - 1) + 1);
    mk(s, 'colony', v, 120); mk(s, 'virus', v, 100 + CROWD_SPAN + 200);
    const d = findCrowds(s); expect(d.groups[0].n).toBe(CROWD_MIN); expect(d.ids.size).toBe(CROWD_MIN);
    // pressed up: each of the five has a neighbour of its own family within reach
    expect([...c.near.values()].every((n) => n >= 1)).toBe(true);
  });
});
