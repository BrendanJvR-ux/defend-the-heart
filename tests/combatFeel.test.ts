// The Immune Evolution Update, part 4: combat feedback read from what the game really did. A blow's weight, a node
// gathering itself, feats named only for kills that happened, a white cell's manner; and the facts the game notes
// on each kill for them (which change no rule).
import { describe, it, expect } from 'vitest';
import { CONFIG } from '../src/config';
import * as M from '../src/level';
import { newGame, startWave, step, hurt, placeNode, type KillHow, type State } from '../src/sim';
import { impactOf, IMPACT_AT, IMPACT_LOOK, windup, WINDUP, noteFeat, freshFeats, FEATS, FEAT_IDS, FEAT_NEEDS, PERFECT_SHARE, defenderOf, moodOf, moodShape, featsHtml, REACH_AT, BRACE_AT, MEAL_FOR, SPENT_AT, SIGNATURE, type FeatKill } from '../src/combatFeel';
import { freshStreak, noteKill, showFeat, stepStreak, mapEmpty, CALLOUT, FEAT_TIER, TIERS } from '../src/spectacle';
import { freshProgress, parseProgress, recordFeat } from '../src/progress';
import { defendersHtml } from '../src/evolutionUi';
import { mk, quiet } from './players';

const how = (o: Partial<KillHow> = {}): KillHow => ({ by: 'node', node: 'igm', bound: false, share: 0.2, ...o });
const kill = (t: number, o: Partial<KillHow> = {}, x = 100, y = 100): FeatKill => ({ t, x, y, how: how(o) });

describe('How heavy a blow is', () => {
  it('goes by the share of its target\'s health it really took; an IgG on what it is aimed at is the heaviest', () => {
    expect(impactOf(0)).toBe('light'); expect(impactOf(IMPACT_AT.medium - 0.01)).toBe('light');
    expect(impactOf(IMPACT_AT.medium)).toBe('medium'); expect(impactOf(IMPACT_AT.heavy)).toBe('heavy'); expect(impactOf(1)).toBe('heavy');
    expect(impactOf(0.01, true)).toBe('decisive');
    const order = ['light', 'medium', 'heavy', 'decisive'] as const;
    for (let i = 1; i < order.length; i++) { expect(IMPACT_LOOK[order[i]].scale).toBeGreaterThan(IMPACT_LOOK[order[i - 1]].scale); expect(IMPACT_LOOK[order[i]].flecks).toBeGreaterThanOrEqual(IMPACT_LOOK[order[i - 1]].flecks); }
  });
  it('there are no random critical hits in the rules: nothing in CONFIG speaks of one', () => {
    expect(/crit/i.test(JSON.stringify(CONFIG))).toBe(false);
  });
});

describe('A node gathering itself', () => {
  it('swells only in the last moment of its real cooldown, and only with something to fire at', () => {
    expect(windup(0.5, 1, true)).toBe(0); expect(windup(WINDUP, 1, true)).toBe(0);
    expect(windup(WINDUP / 2, 1, true)).toBeCloseTo(0.5, 6); expect(windup(0, 1, true)).toBe(1);
    expect(windup(0.01, 1, false)).toBe(0);
    // ready, with nothing in its reach, its cooldown runs on below zero: it settles again, and stands at rest
    expect(windup(-WINDUP / 2, 1, true)).toBeCloseTo(0.5, 6); expect(windup(-WINDUP, 1, true)).toBe(0); expect(windup(-30, 1, true)).toBe(0);
    // a quick-firing node gathers for a third of its cooldown at most
    expect(windup(0.2, 0.3, true)).toBe(0); expect(windup(0.05, 0.3, true)).toBeGreaterThan(0);
    for (let cd = -1; cd < 1; cd += 0.01) { const w = windup(cd, 1, true); expect(w).toBeGreaterThanOrEqual(0); expect(w).toBeLessThanOrEqual(1); }
  });
});

describe('The facts the game notes on a kill', () => {
  it('who did it, whether IgA had it bound, and how much of it the last blow took', () => {
    const s = newGame(0); startWave(s); quiet(s);
    const v = M.VESSEL_IDS[0];
    const a = mk(s, 'virus', v, 200); a.slowT = 1.5;
    hurt(s, a, 999, true, 'node', 'ige');
    const ra = s.rings.filter((r) => r.kind === 'pop').pop()!;
    expect(ra.how).toEqual({ by: 'node', node: 'ige', bound: true, share: 1 });
    const b = mk(s, 'saureus', v, 220); b.hp = b.maxHp * 0.25;
    hurt(s, b, 999, false, 'cell');
    const rb = s.rings.filter((r) => r.kind === 'pop').pop()!;
    expect(rb.how?.by).toBe('cell'); expect(rb.how?.bound).toBe(false); expect(rb.how?.share).toBeCloseTo(0.25, 6); expect(rb.how?.node).toBeUndefined();
  });
  /** A game with no node on the map but IgGs aimed at Staph (as many as the heart's first wave allows), and one
   *  pathogen walking in along the first one's vessel. */
  const iggGame = (type: 'saureus' | 'ecoli', hp?: number) => {
    const s = newGame(0); s.energy = 99999;
    s.nodes.length = 0;
    for (const site of M.SITES) placeNode(s, site.id, 'igg', ['saureus']);
    expect(s.nodes.length).toBeGreaterThanOrEqual(1); expect(s.nodes.every((n) => n.type === 'igg')).toBe(true);
    startWave(s); quiet(s);
    const p = mk(s, type, s.nodes[0].vessel, 1); if (hp != null) p.hp = hp;
    return { s, p };
  };
  it('an IgG\'s kill of what it is aimed at says so, and a strike carries the share it took', () => {
    const { s, p } = iggGame('saureus', 1);
    const seen: (number | undefined)[] = [];
    for (let n = 0; p.hp > 0 && n < 6000; n++) { step(s, 1 / 60); for (const k of s.fx.strikes) if (k.kind === 'sight' && k.t === 0) seen.push(k.w); }
    expect(p.hp).toBeLessThanOrEqual(0);
    const pop = s.rings.find((r) => r.kind === 'pop' && r.how?.node === 'igg')!;
    expect(pop.how).toMatchObject({ by: 'node', node: 'igg', aimed: true, bound: false });
    expect(pop.how!.share).toBeGreaterThan(0); expect(pop.how!.share).toBeLessThanOrEqual(1);
  });
  it('an IgG\'s hit that does not kill leaves the heaviest mark only on what it is aimed at', () => {
    const marks = (type: 'saureus' | 'ecoli') => {
      const { s, p } = iggGame(type); p.hp = p.maxHp = 1e6; // (it will take every strike and live)
      const nicks: { w?: number; good?: boolean }[] = [], blows: { w?: number; good?: boolean }[] = [];
      for (let n = 0; nicks.length < 3 && n < 6000; n++) {
        step(s, 1 / 60);
        for (const r of s.rings) if (r.kind === 'nick' && r.t === 0) nicks.push(r);
        for (const k of s.fx.strikes) if (k.kind === 'sight' && k.t === 0) blows.push(k);
      }
      return { nicks, blows };
    };
    const aimed = marks('saureus'), other = marks('ecoli');
    expect(aimed.nicks.length).toBe(3); expect(other.nicks.length).toBe(3);
    expect(aimed.nicks.every((r) => r.good === true)).toBe(true);
    expect(other.nicks.every((r) => r.good === undefined)).toBe(true);
    for (const r of [...aimed.nicks, ...other.nicks]) { expect(r.w).toBeGreaterThan(0); expect(r.w).toBeLessThan(0.01); }
    expect(impactOf(aimed.nicks[0].w!, aimed.nicks[0].good)).toBe('decisive');
    expect(impactOf(other.nicks[0].w!, other.nicks[0].good)).toBe('light');
  });
});

describe('Feats', () => {
  it('each has words, a cooldown and a note that states what it takes', () => {
    expect(FEAT_IDS.sort()).toEqual(['bound', 'clear', 'perfect', 'team']);
    expect(FEATS.bound.text).toBe('Bound & broken'); expect(FEATS.perfect.text).toBe('Perfect strike'); expect(FEATS.team.text).toBe('Team response'); expect(FEATS.clear.text).toBe('Total clearance');
    for (const f of FEAT_IDS) { expect(FEATS[f].cool).toBeGreaterThanOrEqual(10); expect(FEATS[f].note.length).toBeGreaterThan(30); }
    expect(FEATS.bound.note).toContain(String(FEAT_NEEDS.bound.n)); expect(FEATS.team.note).toContain(String(FEAT_NEEDS.team.kinds)); expect(FEATS.clear.note).toContain(String(FEAT_NEEDS.clear.n));
  });
  it('Bound & broken: only kills of something IgA had bound, finished by another kind of node, enough of them, close together', () => {
    const N = FEAT_NEEDS.bound.n;
    const st = freshFeats();
    for (let i = 0; i < N - 1; i++) expect(noteFeat(st, kill(1 + i * 0.3, { bound: true, node: 'ige' }), false)).toBeNull();
    const f = noteFeat(st, kill(1 + (N - 1) * 0.3, { bound: true, node: 'igm' }), false);
    expect(f?.feat).toBe('bound'); expect(f?.n).toBe(N);
    // not bound, the IgA's own kills, a cell's kills, or too spread out: nothing
    for (const o of [{ bound: false }, { bound: true, node: 'iga' as const }, { bound: true, by: 'cell' as const, node: undefined }]) {
      const b = freshFeats(); let got = null as ReturnType<typeof noteFeat>;
      for (let i = 0; i < N + 3; i++) got = noteFeat(b, kill(1 + i * 0.2, o), false) ?? got;
      expect(got).toBeNull();
    }
    const slow = freshFeats(); let got = null as ReturnType<typeof noteFeat>;
    for (let i = 0; i < N + 3; i++) got = noteFeat(slow, kill(1 + i * FEAT_NEEDS.bound.within, { bound: true, node: 'ige' }), false) ?? got;
    expect(got).toBeNull();
  });
  it('Perfect strike: an IgG, on what it is aimed at, one strike taking half its health or more', () => {
    expect(noteFeat(freshFeats(), kill(1, { node: 'igg', aimed: true, share: PERFECT_SHARE }), false)?.feat).toBe('perfect');
    expect(noteFeat(freshFeats(), kill(1, { node: 'igg', aimed: true, share: PERFECT_SHARE - 0.05 }), false)).toBeNull();
    expect(noteFeat(freshFeats(), kill(1, { node: 'igg', aimed: false, share: 1 }), false)).toBeNull();
    expect(noteFeat(freshFeats(), kill(1, { node: 'ige', aimed: true, share: 1 }), false)).toBeNull();
  });
  it('Team response: enough different kinds of defender, close together; the organ\'s own is not one', () => {
    const st = freshFeats(), kinds = ['igm', 'igg', 'ige'] as const;
    kinds.forEach((k, i) => expect(noteFeat(st, kill(1 + i * 0.4, { node: k }), false)).toBeNull());
    expect(noteFeat(st, kill(2.4, { by: 'organ', node: undefined }), false)).toBeNull();
    const f = noteFeat(st, kill(2.6, { by: 'cell', node: undefined }), false);
    expect(f?.feat).toBe('team'); expect(f?.n).toBe(4);
    expect(defenderOf(how({ by: 'cell', node: undefined }))).toBe('cell'); expect(defenderOf(how({ node: 'cmp' }))).toBe('cmp');
    // the same kind four times is not a team
    const b = freshFeats(); let got = null as ReturnType<typeof noteFeat>;
    for (let i = 0; i < 6; i++) got = noteFeat(b, kill(1 + i * 0.3, { node: 'igm' }), false) ?? got;
    expect(got).toBeNull();
  });
  it('Total clearance: only when the map is really empty with nothing to come, and enough fell just before', () => {
    const N = FEAT_NEEDS.clear.n;
    const st = freshFeats();
    for (let i = 0; i < N - 1; i++) expect(noteFeat(st, kill(1 + i * 0.4), false)).toBeNull();
    expect(noteFeat(st, kill(1 + (N - 1) * 0.4), true)?.feat).toBe('clear');
    const few = freshFeats(); for (let i = 0; i < N - 2; i++) noteFeat(few, kill(1 + i * 0.4), false);
    expect(noteFeat(few, kill(4.5), true)).toBeNull();
    // (the game's own state decides "empty": something alive, or something still to come, and it is not)
    const s = newGame(0); startWave(s);
    expect(mapEmpty(s)).toBe(false);
    quiet(s); s.pathogens.length = 0; s.spawns.length = 0; expect(mapEmpty(s)).toBe(true);
    mk(s, 'virus', M.VESSEL_IDS[0], 100); expect(mapEmpty(s)).toBe(false);
  });
  it('a feat does not show again inside its cooldown, and the clock going back (a retry) forgets the kills', () => {
    const st = freshFeats(), perfect = () => kill(0, { node: 'igg', aimed: true, share: 1 });
    expect(noteFeat(st, { ...perfect(), t: 10 }, false)?.feat).toBe('perfect');
    expect(noteFeat(st, { ...perfect(), t: 10 + FEATS.perfect.cool - 1 }, false)).toBeNull();
    expect(noteFeat(st, { ...perfect(), t: 10 + FEATS.perfect.cool + 0.1 }, false)?.feat).toBe('perfect');
    expect(st.found).toEqual(['perfect']);
    const b = freshFeats(); for (let i = 0; i < 4; i++) noteFeat(b, kill(50 + i * 0.1), false);
    noteFeat(b, kill(2), false); expect(b.kills.length).toBe(1);
  });
  it('a feat\'s words go up at once, wait behind a great run\'s, and step aside for nothing less', () => {
    const st = freshStreak();
    const c = showFeat(st, { feat: 'team', n: 4, x: 10, y: 20 }, 5);
    expect(st.now).toBe(c); expect(c.tier).toBe(FEAT_TIER); expect(c.tag).toBe('4 kinds'); expect(c.text).toBe('Team response');
    expect(showFeat(freshStreak(), { feat: 'perfect', n: 1, x: 0, y: 0 }, 5).tag).toBe('');
    // a third-tier run is showing: the feat waits and takes its turn after
    const b = freshStreak();
    for (let i = 0; i < TIERS[2].n; i++) noteKill(b, { t: 3 + i * 0.05, x: 0, y: 0, cause: 'igm' });
    expect(b.now?.tier).toBe(2);
    showFeat(b, { feat: 'bound', n: 5, x: 0, y: 0 }, 3.6);
    expect(b.now?.feat).toBeUndefined(); expect(b.pending?.feat).toBe('bound');
    const next = stepStreak(b, 3 + CALLOUT + 1);
    expect(next?.feat).toBe('bound'); expect(b.pending).toBeNull();
  });
  it('feats seen are saved with the Field Guide, and an older save reads as before', () => {
    const p = freshProgress();
    expect(recordFeat(p, 'bound')).toBe(true); expect(recordFeat(p, 'bound')).toBe(false); expect(recordFeat(p, 'nonsense')).toBe(false);
    expect(parseProgress(JSON.stringify(p))?.feats).toEqual(['bound']);
    expect(parseProgress(JSON.stringify({ ...p, feats: ['bound', 'x', 'bound', 7] }))?.feats).toEqual(['bound']);
    expect('feats' in parseProgress(JSON.stringify(freshProgress()))!).toBe(false);
    const html = featsHtml(['bound']);
    expect(html).toContain('1 of 4 seen'); expect(html).toContain('✓ Bound &amp; broken'); expect(html).toContain('Total clearance');
  });
});

describe('A white cell\'s manner', () => {
  it('feeds after a meal, braces for what is about to reach it, reaches for what is coming, tires when worn', () => {
    expect(moodOf({ ahead: Infinity, sinceMeal: Infinity, hp: 1 }).mood).toBe('crawl');
    expect(moodOf({ ahead: REACH_AT - 1, sinceMeal: Infinity, hp: 1 }).mood).toBe('reach');
    expect(moodOf({ ahead: BRACE_AT - 1, sinceMeal: Infinity, hp: 1 }).mood).toBe('brace');
    expect(moodOf({ ahead: 10, sinceMeal: MEAL_FOR / 2, hp: 1 }).mood).toBe('feed');
    expect(moodOf({ ahead: Infinity, sinceMeal: Infinity, hp: SPENT_AT - 0.1 }).mood).toBe('spent');
    // the nearer it comes, the further the cell reaches; braced, it gathers itself (shorter along its way)
    expect(moodShape(moodOf({ ahead: 60, sinceMeal: Infinity, hp: 1 })).reach).toBeGreaterThan(moodShape(moodOf({ ahead: 140, sinceMeal: Infinity, hp: 1 })).reach);
    expect(moodShape(moodOf({ ahead: 5, sinceMeal: Infinity, hp: 1 })).sx).toBeLessThan(1);
    expect(moodShape(moodOf({ ahead: Infinity, sinceMeal: Infinity, hp: 0.05 })).pace).toBeLessThan(0.7);
    for (let a = 0; a < 300; a += 7) for (const m of [0.1, 0.6, Infinity]) { const sh = moodShape(moodOf({ ahead: a, sinceMeal: m, hp: 0.5 })); expect(sh.sx).toBeGreaterThan(0.8); expect(sh.sx).toBeLessThan(1.2); expect(sh.reach).toBeLessThanOrEqual(0.76); }
  });
});

describe('A top form\'s mark on its strike', () => {
  it('every kind of node that strikes has one', () => {
    for (const t of ['igm', 'igg', 'iga', 'ige', 'cmp'] as const) expect(SIGNATURE[t]!.length).toBeGreaterThan(20);
    expect(SIGNATURE.ifn).toBeUndefined(); expect(SIGNATURE.igd).toBeUndefined();
  });
  it('the Field Guide tells of it only once that top form has been found', () => {
    const pic = () => 'x.png';
    expect(defendersHtml([], ['igm'], pic)).not.toContain('Its mark');
    expect(defendersHtml(['igm:2'], ['igm'], pic)).not.toContain('Its mark');
    const found = defendersHtml(['igm:3'], ['igm'], pic);
    expect(found).toContain('Its mark:'); expect(found).toContain('two rings');
    // (interferon strikes nothing: no mark to tell of)
    expect(defendersHtml(['ifn:3'], ['ifn'], pic)).not.toContain('Its mark');
  });
});

/** Nothing the drawing's facts carry changes a game: two games played alike end alike. */
describe('No rule changed', () => {
  const play = (): State => { const s = newGame(0, undefined, 7); startWave(s); for (let i = 0; i < 1500; i++) step(s, 1 / 60); return s; };
  it('the same game twice ends the same', () => {
    const a = play(), b = play();
    expect(a.heartHp).toBe(b.heartHp); expect(a.killed).toBe(b.killed); expect(a.energy).toBe(b.energy); expect(a.pathogens.map((p) => [p.id, p.s, p.hp])).toEqual(b.pathogens.map((p) => [p.id, p.s, p.hp]));
  });
});
