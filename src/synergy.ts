// Immune chain reactions (Phase 2 of the brief): five named combinations between kinds of node and cell, an immune
// activation meter that the combinations (and fever) raise, a cytokine storm when it runs too high, and the kill
// combo with its rare announcements. Every number is in CONFIG.synergy. Each combination is bounded: a pathogen is
// caught once per reaction, chains have a fixed depth, and the costly ones have cooldowns, so nothing loops or wins
// a wave on its own. Nothing here uses the game's random source, so a game still plays out the same every time.

import { CONFIG, LEVELS, type NodeType } from './config';
import { type State, type Pathogen, type WhiteCell, type KillMethod, hurt, pathogenPos, hidden, isVirus, isBacterium, nodeRange, unitPrice, holdStill, clearMarks } from './sim';
import { entryOf, dist, siteById, alongOwn } from './level';

export type ComboId = 'cascade' | 'net' | 'antiviral' | 'degran' | 'agglut';
export const COMBO_IDS: ComboId[] = ['cascade', 'net', 'antiviral', 'degran', 'agglut'];
/** Each combination: its name, the two it needs, and what it does (for the guide, How to play and the summary). */
export const COMBOS: Record<ComboId, { name: string; pair: string; text: string; color: string }> = {
  cascade: { name: 'Complement Cascade', pair: 'IgG + Complement', color: '#6a3a9a',
    text: 'An IgG strike on a pathogen carrying three or more complement marks bursts it open: a heavy hit for each mark, spreading to marked pathogens near it, and on from any it kills.' },
  net: { name: 'Immune Net', pair: 'IgA + Neutrophil', color: '#1e6a78',
    text: 'An IgA hit coats a bacterium for a few seconds. A neutrophil that engulfs a coated bacterium, or one with coated bacteria round it, casts one net that takes two more bacteria close by with it, those in capsules first, and is spent.' },
  antiviral: { name: 'Antiviral Cascade', pair: 'Interferon + Lymphocyte', color: '#2a7a4a',
    text: 'A lymphocyte that has passed through an interferon field is primed: it kills twice as many, and each virus it kills sends a ripple on to the nearest virus close by, and on again.' },
  degran: { name: 'Mass Degranulation', pair: 'IgE + Mast cell', color: '#a8341e',
    text: 'A mast cell bursting by a pathogen an IgE has just struck, or in the reach of an IgE node that has just struck, bursts harder and wider, stuns what it catches, and pays back half its energy.' },
  agglut: { name: 'Agglutination', pair: 'IgM + Complement', color: '#8a6a1a',
    text: 'An IgM strike on a pathogen with two or more complement marks binds the pathogens round it together: they stop for a moment and share the blow.' },
};

/** The immune system's state in a game: activation (0 to 100), the kill combo, and the reactions so far. */
export interface Immune {
  act: number;
  /** Seconds to the storm's next harm to the organ. */ stormT: number;
  /** Kills in the current combo, and seconds left before it lapses. */ combo: number; comboT: number;
  /** The game's best combo. */ best: number;
  /** The mast-cell degranulation's cooldown. */ degranCd: number;
  /** Whether the high-activation warning has been given (until activation falls again). */ warned: boolean;
  /** Game time of the last announcement (they are kept rare), and the once-an-organ words already said. */ lastAnnounce: number; said?: string[];
}
export const freshImmune = (): Immune => ({ act: 0, stormT: 0, combo: 0, comboT: 0, best: 0, degranCd: 0, warned: false, lastAnnounce: -999 });
export const immuneOf = (s: State): Immune => (s.immune ??= freshImmune());

/** Immune activation's numbers in this game: CONFIG's, as the shop's upgrades and the research and run cards change
 *  them (a later storm, more damage while heightened, faster settling, more or less from each rise, a start above
 *  calm, a storm that harms less often). */
export function activationOf(s: State) {
  const A = CONFIG.synergy.activation, p = s.perks, later = p.stormLater ?? 0, more = p.actDamage ?? 0;
  return {
    decay: A.decay * (p.actDecay ?? 1), heightened: A.heightened, storm: Math.min(100, A.storm + later), warn: Math.min(99, A.warn + later),
    heightenedDamage: A.heightenedDamage + more, stormDamage: A.stormDamage + more, stormEvery: A.stormEvery * (p.stormEvery ?? 1),
    gain: p.actGain ?? 1, start: Math.max(0, Math.min(A.storm - 1, p.actStart ?? 0)),
  };
}

/** The storm's cost and gain in words, from the numbers it runs on (the upgrades and cards included). */
export function stormLine(s: State): string {
  const A = activationOf(s), every = Math.round(A.stormEvery * 10) / 10;
  return `Every defence +${Math.round((A.stormDamage - 1) * 100)}% damage · the ${LEVELS[s.level].organ.toLowerCase()} loses 1 health every ${every} s`;
}
/** What the activation does now: 'calm', 'heightened' (more damage) or 'storm' (more still, and the organ is hurt). */
export function activationLevel(s: State): 'calm' | 'heightened' | 'storm' {
  const a = s.immune?.act ?? 0, A = activationOf(s);
  return a >= A.storm ? 'storm' : a >= A.heightened ? 'heightened' : 'calm';
}
/** How much harder nodes and cells hit for the activation (1: no change). */
export function activationBoost(s: State): number {
  const l = activationLevel(s), A = activationOf(s);
  return l === 'storm' ? A.stormDamage : l === 'heightened' ? A.heightenedDamage : 1;
}
/** Raise the activation (fever, a combination), to 100 at most. */
export function activate(s: State, by: number) {
  const im = immuneOf(s);
  im.act = Math.min(100, im.act + by * activationOf(s).gain);
}

/** A combination has caught a pathogen in a capsule: the capsule bursts, for good (CONFIG.capsules). */
export function openCapsule(s: State, p: Pathogen) {
  if (!p.capsule) return;
  delete p.capsule;
  s.stats.capsules = (s.stats.capsules ?? 0) + 1;
  const q = pathogenPos(p), pay = CONFIG.capsules.pays;
  s.energy += pay;
  s.floaters.push({ x: q.x, y: q.y + 26, text: `+${pay} energy`, t: 0, color: '#2a5a8a', size: 14, life: 1 });
  s.rings.push({ x: q.x, y: q.y, r: 30, t: 0, dur: 0.55, kind: 'bleb' });
}
/** A combination went off: counted for the organ's summary, the activation raised, its ring and name shown. */
function fired(s: State, id: ComboId, x: number, y: number, r: number, caught = 1, by: (number | undefined)[] = []) {
  const st = (s.stats.combos ??= {});
  st[id] = (st[id] ?? 0) + 1;
  if (caught > (s.stats.comboBest?.[id] ?? 0)) (s.stats.comboBest ??= {})[id] = caught;
  activate(s, CONFIG.synergy.gain[id]);
  if (s.wt) s.wt.combos = (s.wt.combos ?? 0) + 1;
  // (the nodes that set it off, where they are known: noted on the ring for the lines the drawing runs to them)
  const nodes = by.filter((n): n is number => n !== undefined);
  s.rings.push({ x, y, r, t: 0, dur: 0.9, kind: id, caught, ...(nodes.length ? { nodes } : {}) });
  s.floaters.push({ x, y: y - r * 0.6 - 18, text: caught > 1 ? `${COMBOS[id].name} ×${caught}` : COMBOS[id].name, t: 0, color: COMBOS[id].color, size: 21, life: 1.6, combo: id, caught });
  s.fx.combos = (s.fx.combos ?? 0) + 1;
  if (caught >= CONFIG.synergy.bigCatch) announce(s, caught >= CONFIG.synergy.bigCatch * 2 ? 'Total Eradication' : COMBOS[id].name, true);
}

/** A rare word across the map: kept to one every `announceGap` seconds, so each one counts. `big`: the page slows
 *  time for a moment too. */
export function announce(s: State, text: string, big = false, once = false, sub?: string) {
  const im = immuneOf(s), now = s.time;
  if (now - im.lastAnnounce < CONFIG.synergy.announceGap) return;
  if (once && im.said?.includes(text)) return;
  im.lastAnnounce = now;
  if (once) (im.said ??= []).push(text);
  s.fx.announce = { text, t: 0, dur: sub ? 2.8 : 2.2, ...(sub ? { sub } : {}) };
  if (big) s.fx.bigMoments = (s.fx.bigMoments ?? 0) + 1;
}

const near = (s: State, at: { x: number; y: number }, r: number, ok: (p: Pathogen) => boolean) =>
  s.pathogens.filter((p) => p.hp > 0 && p.s > 0 && !hidden(s, p) && dist(pathogenPos(p), at) <= r && ok(p));

// ── A. Complement Cascade: IgG on a pathogen with enough complement marks ──
export function onIggHit(s: State, p: Pathogen, nodeId?: number) {
  const C = CONFIG.synergy.cascade;
  if ((p.cmp ?? 0) < C.marks || !((p.cmpT ?? 0) > 0)) return;
  const origin = pathogenPos(p), seen = new Set<number>([p.id]), marker = p.cmpNode;
  let frontier: Pathogen[] = [p], caught = 0;
  const burst = (q: Pathogen, per: number) => {
    openCapsule(s, q);
    const marks = q.cmp ?? 0, node = s.nodes.find((n) => n.id === q.cmpNode), h0 = q.hp;
    clearMarks(q); // the marks are spent in the burst
    hurt(s, q, per * marks * (s.perks.dmg.cmp ?? 1), false, 'node', 'cmp');
    if (node) node.dealt = (node.dealt ?? 0) + Math.max(0, h0 - Math.max(0, q.hp));
    caught++;
  };
  burst(p, C.burst);
  for (let depth = 0; depth < C.depth && frontier.length; depth++) {
    const next: Pathogen[] = [];
    for (const f of frontier) {
      const at = pathogenPos(f);
      for (const q of near(s, at, C.radius, (o) => !seen.has(o.id) && (o.cmp ?? 0) > 0)) {
        seen.add(q.id); burst(q, C.spread);
        if (q.hp <= 0) next.push(q); // one it kills carries the cascade on
      }
    }
    frontier = next;
  }
  fired(s, 'cascade', origin.x, origin.y, C.radius, caught, [nodeId, marker]);
}

// ── E. Agglutination: IgM on a pathogen with complement marks binds the pathogens round it ──
export function onIgmHit(s: State, p: Pathogen, dmg: number, nodeId: number) {
  const A = CONFIG.synergy.agglut, n = s.nodes.find((x) => x.id === nodeId);
  if (!n || (p.cmp ?? 0) < A.marks || !((p.cmpT ?? 0) > 0) || (n.aggCd ?? 0) > s.time) return;
  const at = pathogenPos(p), e = entryOf(p.vessel);
  const bound = near(s, at, A.radius, (o) => entryOf(o.vessel) === e && !CONFIG.pathogens[o.type].boss);
  if (bound.length < 2 && !p.capsule) return; // it takes a clump, or a capsule to pull open
  n.aggCd = s.time + A.cooldown;
  for (const q of bound) {
    openCapsule(s, q);
    holdStill(q, A.hold, A.for);
    if (q !== p) hurt(s, q, dmg * A.share, true, 'node', 'igm');
  }
  fired(s, 'agglut', at.x, at.y, A.radius, bound.length, [nodeId, p.cmpNode]);
}

// ── B. Immune Net: a neutrophil engulfing where IgA has coated bacteria nets the bacteria close by ──
/** The bacteria round one a neutrophil reaches that a net would take in (not bosses). */
const netRound = (s: State, p: Pathogen) => { const e = entryOf(p.vessel); return near(s, pathogenPos(p), CONFIG.synergy.net.radius, (o) => o !== p && entryOf(o.vessel) === e && isBacterium(o.type) && !CONFIG.pathogens[o.type].boss); };
/** Would engulfing `p` cast a net: is it, or a bacterium round it, coated by an IgA? */
export const netSprung = (s: State, p: Pathogen) => (p.netT ?? 0) > 0 || netRound(s, p).some((o) => (o.netT ?? 0) > 0);
/** Called after a neutrophil engulfs `p`: the netted bacteria near it it also takes (not bosses), free. (`wrapped`: the one engulfed was in a capsule, or the neutrophil is on its later nets: that one alone is then a net's work.) */
export function netAfterEngulf(s: State, c: WhiteCell, p: Pathogen, engulfOne: (q: Pathogen) => void, wrapped = false): boolean {
  const N = CONFIG.synergy.net;
  // it takes IgA's coating to spring the net: on the one engulfed, or on bacteria round it. The net then catches the
  // bacteria close by, coated ones first
  const at = pathogenPos(p), round = netRound(s, p);
  // (one that has cast a net carries its antibodies on, to where no IgA reaches)
  if (!c.nets && !((p.netT ?? 0) > 0) && !round.some((o) => (o.netT ?? 0) > 0)) return false;
  const more = round.sort((a, b) => +!!b.capsule - +!!a.capsule || +((b.netT ?? 0) > 0) - +((a.netT ?? 0) > 0) || b.s - a.s).slice(0, N.extra);
  if (!more.length && !wrapped) return false;
  for (const q of more) engulfOne(q);
  c.netted = (c.netted ?? 0) + more.length;
  fired(s, 'net', at.x, at.y, N.radius, more.length + 1);
  return true;
}

// ── C. Antiviral Cascade: a lymphocyte's kill inside an interferon field ripples on to viruses in fields ──
/** Is this point inside a working interferon's field? */
export const fieldAt = (s: State, q: { x: number; y: number }) => s.nodes.some((n) => n.type === 'ifn' && !n.off && dist(siteById(n.site), q) <= nodeRange(s, n));
const inField = (s: State, p: Pathogen) => fieldAt(s, pathogenPos(p));
/** (`primed`: the lymphocyte came through an interferon's field on its way, which arms it wherever it then kills.) */
export function onLymphoKill(s: State, p: Pathogen, primed = false) {
  const V = CONFIG.synergy.antiviral;
  if (!primed && !inField(s, p)) return;
  const origin = pathogenPos(p), seen = new Set<number>([p.id]);
  let from = origin, caught = 1;
  for (let hop = 0; hop < V.hops; hop++) {
    let best: Pathogen | null = null, bd = V.radius;
    // (the kill must be inside a field; the ripple then carries on to any virus close by)
    for (const q of near(s, from, V.radius, (o) => !seen.has(o.id) && (isVirus(o.type) || o.type === 'infected'))) { const d = dist(pathogenPos(q), from); if (d <= bd) { bd = d; best = q; } }
    if (!best) break;
    seen.add(best.id);
    const boss = !!CONFIG.pathogens[best.type].boss;
    hurt(s, best, boss ? best.maxHp * V.bossShare : best.hp, false, 'cell');
    if (best.hp > 0 && !boss) best.hp = 0;
    caught++;
    from = pathogenPos(best);
    s.rings.push({ x: from.x, y: from.y, r: 26, t: 0, dur: 0.6, kind: 'antiviral' });
  }
  if (caught > 1) fired(s, 'antiviral', origin.x, origin.y, V.radius * 0.6, caught);
}

// ── D. Mass Degranulation: a mast cell bursting by an IgE-struck pathogen, or in a striking IgE node's reach ──
/** How the mast cell's burst is changed (`k` its damage and reach, `stun` seconds to hold what it catches). */
export function degranulation(s: State, at: { x: number; y: number }, radius: number): { k: number; reach: number; stun: number } {
  const D = CONFIG.synergy.degran, im = immuneOf(s);
  if (im.degranCd > s.time) return { k: 1, reach: 1, stun: 0 };
  // primed by a pathogen near it that an IgE has just struck, or armed by bursting in the reach of an IgE node that has
  // just struck (the pathogen it marked is so often dead by the time a mast cell gets there)
  const primed = near(s, at, radius, (p) => (p.igeT ?? 0) > 0).length > 0;
  const armed = s.nodes.some((n) => n.type === 'ige' && n.struckAt !== undefined && s.time - n.struckAt <= D.armed && dist(siteById(n.site), at) <= nodeRange(s, n));
  if (!primed && !armed) return { k: 1, reach: 1, stun: 0 };
  im.degranCd = s.time + D.cooldown;
  // the burst pays back part of the mast cell's price, so a player who builds for it is not out of pocket
  const back = D.refund ? Math.round(unitPrice(s, 'mast') * D.refund) : 0;
  if (back) { s.energy += back; s.floaters.push({ x: at.x, y: at.y + 26, text: `+${back} energy`, t: 0, color: '#2a5a8a', size: 15, life: 1.3 }); }
  const hit = near(s, at, radius * D.reach, () => true), caught = hit.length;
  for (const p of hit) openCapsule(s, p);
  fired(s, 'degran', at.x, at.y, radius * D.reach, Math.max(1, caught));
  return { k: D.damage, reach: D.reach, stun: D.stun };
}

// ── The activation over time, the storm, and the kill combo ──
export function tickImmune(s: State, dt: number) {
  const im = immuneOf(s), A = activationOf(s);
  im.act = Math.max(0, im.act - A.decay * dt);
  if (im.comboT > 0) { im.comboT -= dt; if (im.comboT <= 0) im.combo = 0; }
  // the warning, once each time it climbs past it
  if (im.act >= A.warn && !im.warned) { im.warned = true; s.notices.push('Immune activation is high: past the red line a cytokine storm strikes the organ'); }
  if (im.act < A.warn - 10) im.warned = false;
  if (activationLevel(s) === 'storm') {
    im.stormT -= dt;
    if (im.stormT <= 0) {
      im.stormT = A.stormEvery;
      // the storm harms the organ, but never takes its last health: the risk is real, the loss is not automatic
      if (s.heartHp > 1) {
        s.heartHp -= 1;
        s.stats.waveLoss[s.wave] = (s.stats.waveLoss[s.wave] ?? 0) + 1;
        s.stats.stormLoss = (s.stats.stormLoss ?? 0) + 1;
        s.heartKick = Math.max(s.heartKick, 0.6);
        const L = LEVELS[s.level], c = L.map.center;
        s.floaters.push({ x: c.x, y: c.y, organ: true, text: '−1 cytokine storm', t: 0, color: '#a3202a' });
      }
      announce(s, 'Cytokine Storm', false, false, stormLine(s));
    }
  } else im.stormT = Math.min(im.stormT, A.stormEvery * 0.5);
}

/** A pathogen destroyed: the combo grows (kills within `window` seconds of each other), with rare words at its
 *  milestones. */
export function noteKill(s: State, p: Pathogen, by: KillMethod) {
  const im = immuneOf(s), K = CONFIG.synergy.combo;
  im.combo = im.comboT > 0 ? im.combo + 1 : 1; im.comboT = K.window;
  if (im.combo > im.best) im.best = im.combo;
  if (im.combo > (s.stats.bestCombo ?? 0)) s.stats.bestCombo = im.combo;
  const words = K.words as Record<string, string>;
  if (words[im.combo]) announce(s, words[im.combo], im.combo >= K.slowFrom);
  // the last line of defence: one stopped right at the organ while it is critical
  const L = LEVELS[s.level];
  if (by !== 'organ' && s.heartHp > 0 && s.heartHp / L.hp < CONFIG.vitals.bands[3] && p.s >= alongOwn(p.vessel, CONFIG.synergy.lastLine)) announce(s, 'Last Line of Defence', true, true);
}

/** Mark a pathogen as struck by IgE (primes a mast cell's degranulation) or slowed by IgA (caught for the net). */
export function primeHit(p: Pathogen, type: NodeType, slowFor = 0) {
  if (type === 'ige') p.igeT = CONFIG.synergy.degran.primed;
  if (type === 'iga' && slowFor > 0) p.netT = Math.max(slowFor, CONFIG.synergy.net.coat);
}
/** The primes wear off. */
export function fadePrimes(p: Pathogen, dt: number) {
  if (p.igeT) p.igeT = Math.max(0, p.igeT - dt);
  if (p.netT) p.netT = Math.max(0, p.netT - dt);
}
