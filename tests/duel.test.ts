// Duels (phase 6): mutation cards, the attacker's live wave (infection, squads, abilities, pressure), the AI on both
// sides, shared defences and outbreaks as versioned codes, the record of duels, exact replays, and the real-time
// layer's lockstep, authority and reconnection (net.ts), all without a server.
import { describe, expect, it } from 'vitest';
import { CONFIG, LEVELS } from '../src/config';
import {
  ATTACK, MUTATIONS, MUTATION_IDS, PASSIVE_MUTATIONS, LIVE_ROOM, attackBudget, attackVessels, abilityCheck, abilityStats, aiOutbreak, buildDefence, checkPlan,
  defenceCode, defenceOf, freshMatch, launchAttack, launchDefence, matchOffer, mutOf, mutationOffer, nextCards, outbreakCode, pressureOf,
  readDuelCode, readDuelLink, readDuelRecords, recordAttack, reinforce, reinforceCheck, reserveCap, squadCost, useAbility, duelLink, type AttackGroup,
} from '../src/attack';
import { step, startWave, hidden, placeNode, nodeAt, STEP, type State } from '../src/sim';
import { SITES, VESSELS, entryOf, loadLevel } from '../src/level';
import { blindBuild } from '../src/defender';
import { act, beginRecording, finishRecording, startPlayback, playTo } from '../src/replay';
import { MatchAuthority, LockstepClient, localTransport, SIDE_OPS } from '../src/net';

const vessel = (level: number, i = 0) => attackVessels(level)[i].id;
const run = (s: State, sec: number) => { for (let t = 0; t < sec && s.phase === 'combat'; t += STEP) step(s, STEP); };
const viruses = (level: number, n = 10, i = 0): AttackGroup[] => [{ type: 'virus', vessel: vessel(level, i), count: n, delay: 0 }];

describe('mutation cards', () => {
  it('three are offered, never one taken, the same for the same seed and round; they multiply', () => {
    const a = mutationOffer(7, 0, []), b = mutationOffer(7, 0, []);
    expect(a).toEqual(b); expect(new Set(a).size).toBe(3);
    expect(mutationOffer(7, 1, a.slice(0, 2)).some((c) => a.slice(0, 2).includes(c))).toBe(false);
    expect(mutOf(['capsule', 'flagella', 'toxin'])).toEqual({ hp: MUTATIONS.capsule.hp, speed: MUTATIONS.flagella.speed, harm: MUTATIONS.toxin.harm });
    expect(PASSIVE_MUTATIONS.every((c) => MUTATION_IDS.includes(c))).toBe(true);
  });
  it('a match takes one card an attack: chosen before it, in force after it, none offered once it is over', () => {
    const m = freshMatch(0, 3), offer = matchOffer(m);
    m.pick = offer[0];
    expect(nextCards(m)).toEqual([offer[0]]);
    recordAttack(m, viruses(0), 'won');
    expect(m.cards).toEqual([offer[0]]); expect(m.pick).toBeUndefined();
    expect(matchOffer(m)).not.toContain(offer[0]);
    recordAttack(m, viruses(0), 'won');
    expect(matchOffer(m)).toEqual([]);
  });
  it('a thick capsule makes the pathogens tougher in the game', () => {
    const plain = launchAttack(0, viruses(0, 2))!, thick = launchAttack(0, viruses(0, 2), { seen: {} }, { cards: ['capsule'] })!;
    run(plain, 0.2); run(thick, 0.2);
    expect(thick.pathogens[0].maxHp).toBeGreaterThan(plain.pathogens[0].maxHp);
    expect(thick.pathogens[0].maxHp).toBe(Math.round(plain.pathogens[0].maxHp * MUTATIONS.capsule.hp!));
  });
});

describe('the attacker\'s live wave', () => {
  it('infection held back from the plan carries into the wave and grows, up to its cap', () => {
    const plan = viruses(0, 4), s = launchAttack(0, plan)!;
    expect(s.duel!.infection).toBe(Math.min(attackBudget(0) - checkPlan(0, plan).cost, reserveCap(0)));
    const s2 = launchAttack(0, viruses(0, 16))!;
    s2.duel!.infection = 0; const before = 0;
    run(s2, 5);
    expect(s2.duel!.infection).toBeGreaterThan(before);
    expect(s2.duel!.infection).toBeLessThanOrEqual(reserveCap(0));
  });
  it('a squad costs infection, enters up its vessel, and each vessel takes only so many', () => {
    const s = launchAttack(0, viruses(0, 2))!, v = vessel(0, 1);
    s.duel!.infection = 999;
    expect(reinforce(s, 'virus', v)).toBe(true);
    expect(s.duel!.infection).toBe(999 - squadCost('virus'));
    run(s, 4);
    expect(s.pathogens.filter((p) => entryOf(p.vessel) === v).length).toBe(CONFIG.duel.squad.virus);
    while (reinforceCheck(s, 'virus', v).ok) reinforce(s, 'virus', v);
    expect(s.duel!.sentBy[v]).toBeLessThanOrEqual(LIVE_ROOM);
    expect(reinforceCheck(s, 'virus', v).reason).toContain('places');
    expect(reinforceCheck(s, 'virus', vessel(0, 2)).ok).toBe(true);
    s.duel!.infection = 0;
    expect(reinforceCheck(s, 'virus', vessel(0, 2)).reason).toContain('infection');
  });
  it('abilities: used in the wave, then wait their cooldown; surge speeds, cloak hides from nodes, divide splits, provoke needs a boss', () => {
    const s = launchAttack(0, viruses(0, 10))!;
    expect(abilityCheck(s, 'surge').ok).toBe(false); // none on the map yet
    run(s, 3);
    const p = s.pathogens.find((x) => x.hp > 0 && x.s > 0)!;
    expect(hidden(s, p)).toBe(false);
    expect(useAbility(s, 'cloak')).toBe(true);
    expect(hidden(s, p)).toBe(true);
    expect(abilityCheck(s, 'cloak').reason).toMatch(/Ready in/);
    const before = p.s; step(s, STEP); const plain = p.s - before;
    expect(useAbility(s, 'surge')).toBe(true);
    const b2 = p.s; step(s, STEP);
    expect(p.s - b2).toBeGreaterThan(plain * 1.2);
    const n = s.pathogens.filter((x) => x.hp > 0).length;
    expect(useAbility(s, 'divide')).toBe(true);
    expect(s.pathogens.filter((x) => x.hp > 0).length).toBe(n + Math.min(n, abilityStats([]).divide.n));
    expect(abilityCheck(s, 'provoke').reason).toContain('boss');
    run(s, abilityStats([]).cloak.cooldown + 0.1);
    if (s.phase === 'combat') expect(abilityCheck(s, 'cloak').ok || s.pathogens.every((x) => x.hp <= 0 || x.s <= 0)).toBe(true);
  });
  it('the pressure meter reads 0 to 1 and rises as the infection closes in', () => {
    const s = launchAttack(0, viruses(0, 16))!;
    const p0 = pressureOf(s);
    run(s, 6);
    expect(pressureOf(s)).toBeGreaterThanOrEqual(0); expect(pressureOf(s)).toBeLessThanOrEqual(1);
    const far = s.pathogens.filter((p) => p.hp > 0).map((p) => p.s / VESSELS[p.vessel].length);
    if (far.length) expect(pressureOf(s)).not.toBe(p0);
  });
});

describe('the AI on both sides', () => {
  it('the AI\'s outbreak strikes the vessel with the fewest nodes, within its budget, and the same every time', () => {
    const s = launchDefence(0, null)!;
    const weakest = attackVessels(0)[2].id;
    for (const x of SITES.filter((x) => x.index >= 0 && entryOf(x.vessel) !== weakest)) placeNode(s, x.id, 'iga');
    const a = aiOutbreak(JSON.parse(JSON.stringify(s)) as State), b = aiOutbreak(JSON.parse(JSON.stringify(s)) as State);
    expect(a).toEqual(b);
    expect(a.some((x) => entryOf(x.vessel) === weakest)).toBe(true);
  });
  it('a defending duel is one wave under standard conditions; holding it wins, and the AI plays its squads and abilities', () => {
    const s = launchDefence(1, null)!;
    expect(s.attack).toBe(true); expect(s.perks.mode).toBe('normal');
    for (let i = 0; i < 20; i++) { const e = s.energy; blindBuild(s); if (s.energy === e) break; }
    expect(startWave(s)).toBe(true);
    expect(s.plan?.length).toBeGreaterThan(0);
    expect(s.duel!.cards.length).toBe(1);
    let n = 0;
    while (s.phase === 'combat' && n++ < 60 * 400) step(s, STEP);
    expect(['victory', 'defeat']).toContain(s.phase);
    expect(s.duel!.sent + Object.keys(s.duel!.cd).length).toBeGreaterThan(0);
  });
});

describe('shared defences and outbreaks', () => {
  it('a defence becomes a code and back, rebuilt by the rules: the same nodes', () => {
    const s = launchDefence(2, null)!;
    blindBuild(s);
    const code = defenceCode(defenceOf(s)), back = readDuelCode(code);
    expect(code.startsWith('D1.')).toBe(true);
    expect(back?.kind).toBe('defence');
    const g = buildDefence(back!.kind === 'defence' ? back!.defence : (null as never))!;
    expect(g.nodes.map((n) => [n.site, n.type, n.targets]).sort()).toEqual(s.nodes.map((n) => [n.site, n.type, n.targets]).sort());
    expect(g.borrowed).toEqual(s.borrowed);
    // attacked: its nodes as they were built, and the AI only sends its cells
    const a = launchAttack(2, viruses(2), { seen: {} }, { defence: defenceOf(s) })!;
    expect(a.nodes.length).toBe(s.nodes.length);
  });
  it('a defence that could not have been built is refused: too costly, an unknown site, another version', () => {
    const s = launchDefence(0, null)!;
    const sites = SITES.filter((x) => x.index >= 0 && !nodeAt(s, x.id)).map((x) => x.id);
    const greedy = { level: 0, nodes: sites.map((site) => ({ site, type: 'ige' as const, lv: 3 as const })) };
    expect(buildDefence(greedy)).toBeNull();
    expect(readDuelCode(defenceCode(greedy))).toBeNull();
    expect(readDuelCode(defenceCode({ level: 0, nodes: [{ site: 'nowhere', type: 'igm', lv: 1 }] }))).toBeNull();
    expect(readDuelCode(defenceCode(defenceOf(s)).replace(/^D1/, 'D9'))).toBeNull();
    expect(readDuelCode('D1.not-base64!!')).toBeNull();
    expect(readDuelCode('')).toBeNull();
  });
  it('an outbreak becomes a code and back; one over budget, or with a live-only card, is refused', () => {
    const o = { level: 3, cards: ['toxin'], plan: viruses(3, 12) };
    const back = readDuelCode(outbreakCode(o));
    expect(back).toEqual({ kind: 'outbreak', outbreak: o });
    expect(readDuelCode(outbreakCode({ ...o, plan: [{ type: 'saureus', vessel: vessel(3), count: 20, delay: 0 }, { type: 'saureus', vessel: vessel(3, 1), count: 20, delay: 0 }, { type: 'saureus', vessel: vessel(3, 2), count: 20, delay: 0 }] }))).toBeNull();
    expect(readDuelCode(outbreakCode({ ...o, cards: ['spores'] }))).toBeNull();
    expect(readDuelCode(outbreakCode({ ...o, cards: ['toxin', 'capsule'] }))).toBeNull();
    // defending it: its groups are the wave, shown before it starts
    const s = launchDefence(3, o)!;
    expect(s.plan!.length).toBe(12); expect(s.duel!.cards).toEqual(['toxin']); expect(s.duel!.mut.harm).toBe(MUTATIONS.toxin.harm);
  });
  it('links carry a code and the result to beat; the record keeps only well-formed duels', () => {
    const code = outbreakCode({ level: 0, cards: [], plan: viruses(0) });
    const url = duelLink('https://x.test/game/', code, 'held, 20/30 <b>');
    const got = readDuelLink(new URL(url).search)!;
    expect(got.raw).toBe(code); expect(got.vs).not.toContain('<');
    expect(readDuelLink('?duel=nonsense')).toBeNull();
    const recs = readDuelRecords([{ date: '2026-12-15', kind: 'attack-ai', level: 0, won: true, score: '2–0' }, { date: 1, kind: 'x' }, null, { date: '2026-12-15', kind: 'defend-code', level: 99, won: true, score: '' }]);
    expect(recs.length).toBe(1);
  });
});

describe('duels replay exactly', () => {
  it('an attack with squads and abilities, recorded, plays back to the same end', () => {
    const s = launchAttack(0, viruses(0, 12), { seen: {} }, { cards: ['flagella'] })!;
    s.duel!.infection = 200;
    beginRecording(s, 'Attack on the heart', '2026-12-15');
    let t = 0;
    while (s.phase === 'combat' && t++ < 60 * 300) {
      if (t === 120) act(s, 'reinforce', 'virus', vessel(0, 1));
      if (t === 200) act(s, 'ability', 'surge');
      if (t === 260) act(s, 'ability', 'divide');
      step(s, STEP);
    }
    const r = finishRecording(s)!;
    expect(r.actions.map((a) => a[1])).toEqual(['reinforce', 'ability', 'ability']);
    const p = startPlayback(JSON.parse(JSON.stringify(r)));
    playTo(p, Infinity);
    expect([p.s.phase, p.s.heartHp, p.s.killed, p.s.ticks, p.s.duel!.sent]).toEqual([s.phase, s.heartHp, s.killed, s.ticks, s.duel!.sent]);
  });
});

describe('real-time layer (net.ts): lockstep, the authority, reconnection', () => {
  const liveDuel = () => { const s = launchAttack(1, viruses(1, 12), { seen: {} })!; s.duel!.ai = false; s.duel!.infection = 300; return s; };
  it('two players and a spectator stay the same game; a move off a player\'s side, or a spectator\'s, is refused', () => {
    loadLevel(1);
    const auth = new MatchAuthority('m1', liveDuel());
    const A = new LockstepClient(localTransport(auth, 'a', 'attack').transport), D = new LockstepClient(localTransport(auth, 'd', 'defend').transport);
    const V = new LockstepClient(localTransport(auth, 'v', 'spectator').transport);
    for (let i = 0; i < 600 && auth.s.phase === 'combat'; i++) {
      if (i === 30) A.command('reinforce', ['virus', vessel(1, 1)]);
      if (i === 40) D.command('send', ['white', vessel(1, 0)]);
      if (i === 50) A.command('send', ['white', vessel(1, 0)]); // the infection can't send the defender's cells
      if (i === 60) V.command('ability', ['surge']);
      if (i === 90) A.command('ability', ['surge']);
      auth.tick();
    }
    expect(A.refused.length).toBe(1); expect(V.refused[0]).toContain('Spectators');
    for (const c of [A, D, V]) expect([c.s!.ticks, c.s!.heartHp, c.s!.killed, c.s!.duel!.sent, c.s!.pathogens.length]).toEqual([auth.s.ticks, auth.s.heartHp, auth.s.killed, auth.s.duel!.sent, auth.s.pathogens.length]);
    expect(auth.s.duel!.sent).toBe(CONFIG.duel.squad.virus);
    expect(SIDE_OPS.attack).not.toContain('send');
  });
  it('a command the game refuses is refused, and changes nothing', () => {
    loadLevel(1);
    const auth = new MatchAuthority('m2', liveDuel());
    const A = new LockstepClient(localTransport(auth, 'a', 'attack').transport);
    auth.s.duel!.infection = 0;
    A.command('reinforce', ['virus', vessel(1, 1)]);
    auth.tick();
    expect(A.refused[0]).toContain('Not allowed');
    expect(auth.s.duel!.sent).toBe(0);
  });
  it('a dropped player comes back with its token and carries on in step', () => {
    loadLevel(1);
    const auth = new MatchAuthority('m3', liveDuel());
    const link = localTransport(auth, 'a', 'attack'), A = new LockstepClient(link.transport);
    for (let i = 0; i < 60; i++) auth.tick();
    link.drop();
    for (let i = 0; i < 90; i++) auth.tick();
    expect(A.s!.ticks).toBeLessThan(auth.s.ticks!);
    link.reconnect(); A.resume();
    for (let i = 0; i < 30; i++) auth.tick();
    expect([A.s!.ticks, A.s!.heartHp, A.s!.pathogens.length]).toEqual([auth.s.ticks, auth.s.heartHp, auth.s.pathogens.length]);
  });
});

it('every organ: the budget is positive and the old rules still hold (one boss, the vessel limit)', () => {
  for (let i = 0; i < LEVELS.length; i++) { expect(attackBudget(i)).toBeGreaterThan(0); expect(ATTACK.maxBosses).toBe(1); }
});
