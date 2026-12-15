// What bosses do beyond moving: each has a signature attack (CONFIG.bossAttacks), telegraphed by a wind-up the player
// can see (it slows almost to a stop and a ring fills round it) and then landed. Enough damage during the wind-up
// interrupts it: the boss staggers, the attack is lost, and the player is paid a little energy. Deterministic: no
// randomness, so a game still plays out the same every time.
import { CONFIG, type NodeType, type PathogenType } from './config';
import type { State, Pathogen } from './sim';
import { pathogenPos, hidden, spill, type KillMethod } from './sim';
import { activate, announce } from './synergy';
import { dist, siteById, VESSELS } from './level';

export type BossMove =
  | { kind: 'spawn'; type: PathogenType; count: number; hpFactor: number }
  | { kind: 'shock'; radius: number; for: number }
  | { kind: 'heal'; share: number }
  | { kind: 'rush'; factor: number; for: number }
  | { kind: 'decoys'; count: number };

export interface BossAttack {
  /** What it is called on the map ("Endotoxin shock"). */ name: string;
  /** Seconds between attacks (the first comes at `first` of this). */ every: number;
  /** Seconds of wind-up. */ windup: number;
  /** Damage in the wind-up, as a share of its full health, that interrupts it. */ break: number;
  move: BossMove;
}

/** The pathogen's attack now, if it has one: a boss with several changes it each equal share of its health (the first
 *  at full health); a decoy, or a boss still in disguise, has none. */
export function attackOf(p: Pathogen): BossAttack | undefined {
  const a = (CONFIG.bossAttacks as Partial<Record<PathogenType, BossAttack | BossAttack[]>>)[p.type];
  if (!a || p.decoy || p.disguised) return undefined;
  return Array.isArray(a) ? a[formOf(p, a.length)] : a;
}
/** Which of n forms a boss is in, by its health (0 at full). */
const formOf = (p: Pathogen, n: number) => (p.maxHp > 0 ? Math.max(0, Math.min(n - 1, Math.floor((1 - p.hp / p.maxHp) * n))) : 0);

/** Its speed, as a factor: nearly still while winding up, staggered after an interruption, faster in a rush. */
export function bossPace(p: Pathogen): number {
  if (p.tele) return CONFIG.bossAi.windupPace;
  return ((p.staggerT ?? 0) > 0 ? CONFIG.bossAi.staggerPace : 1) * ((p.rushT ?? 0) > 0 ? p.rushK ?? 1 : 1);
}

/** One step of a boss's attack: count down to it, wind it up, then land it, or lose it to an interruption. */
export function tickBoss(s: State, p: Pathogen, dt: number) {
  if ((p.staggerT ?? 0) > 0) p.staggerT! -= dt;
  if ((p.rushT ?? 0) > 0) p.rushT! -= dt;
  if (p.decoy) return;
  tickTraits(s, p, dt);
  const a = attackOf(p);
  if (!a || p.hp <= 0 || p.s <= 0) return;
  // out of reach it cannot be interrupted, so it does not attack: a wind-up is called off and tried again soon after
  if (hidden(s, p)) { if (p.tele) { p.tele = undefined; p.atkT = CONFIG.bossAi.retry; } return; }
  if (p.tele) {
    p.tele.t += dt;
    if (p.tele.hp0 - p.hp >= a.break * p.maxHp) return interrupt(s, p, a);
    if (p.tele.t >= p.tele.dur) land(s, p, a);
    return;
  }
  p.atkT = (p.atkT ?? a.every * CONFIG.bossAi.first) - dt;
  if (p.atkT <= 0) {
    p.atkT = a.every;
    p.tele = { t: 0, dur: a.windup, hp0: p.hp };
    const q = pathogenPos(p);
    s.floaters.push({ x: q.x, y: q.y - 74, text: `${a.name}…`, t: 0, color: '#7a2a1a', size: 20, life: a.windup });
    s.fx.teles = (s.fx.teles ?? 0) + 1;
  }
}

function interrupt(s: State, p: Pathogen, a: BossAttack) {
  p.tele = undefined; p.staggerT = CONFIG.bossAi.stagger;
  const q = pathogenPos(p), pay = CONFIG.bossAi.interruptPay;
  s.energy += pay;
  s.stats.interrupts = (s.stats.interrupts ?? 0) + 1;
  s.rings.push({ x: q.x, y: q.y, r: 70, t: 0, dur: 0.7, kind: 'interrupt' });
  s.floaters.push({ x: q.x, y: q.y - 74, text: `Interrupted! +${pay}`, t: 0, color: '#1e6a3a', size: 22 });
  void a;
}

function land(s: State, p: Pathogen, a: BossAttack) {
  p.tele = undefined;
  const q = pathogenPos(p), m = a.move;
  s.stats.bossAttacks = (s.stats.bossAttacks ?? 0) + 1;
  if (m.kind === 'spawn') spill(s, p, m.type, m.count, m.hpFactor);
  else if (m.kind === 'decoys') {
    // copies of itself, spread along its vessel either side, each looking just as hurt as it is
    const n0 = s.pathogens.length;
    spill(s, p, p.type, m.count, 1);
    s.pathogens.slice(n0).forEach((d, i) => { d.decoy = true; d.maxHp = p.maxHp; d.hp = p.hp; d.s = Math.max(4, p.s + (i % 2 ? 1 : -1) * 46 * (Math.floor(i / 2) + 1)); d.side = (i % 2 ? 1 : -1) * 6; d.committed = p.committed; });
  }
  else if (m.kind === 'heal') {
    const before = p.hp; p.hp = Math.min(p.maxHp, p.hp + m.share * p.maxHp);
    s.floaters.push({ x: q.x, y: q.y - 50, text: `+${Math.round(p.hp - before)}`, t: 0, color: '#2a6a2a', size: 18 });
  } else if (m.kind === 'rush') { p.rushT = m.for; p.rushK = m.factor; }
  else if (m.kind === 'shock') {
    let k = 0;
    for (const n of s.nodes) {
      const site = siteById(n.site);
      if (dist(site, q) <= m.radius) { n.stunT = Math.max(n.stunT ?? 0, m.for); k++; s.rings.push({ x: site.x, y: site.y, r: 40, t: 0, dur: 0.8, kind: 'knock' }); }
    }
    if (k) s.floaters.push({ x: q.x, y: q.y - 74, text: `${k} node${k === 1 ? '' : 's'} stunned for ${m.for} s`, t: 0, color: '#7a2a1a', size: 18 });
  }
  s.rings.push({ x: q.x, y: q.y, r: m.kind === 'shock' ? m.radius : 80, t: 0, dur: 0.9, kind: 'bossMove' });
}

// ── The archetypes' traits (CONFIG.pathogens: adapts, disguise, shield, steals, rallies, inflames) ──

/** Every step, before it moves: a disguise worn till it is far enough in, a shield regrowing, energy fed on, the immune
 *  system inflamed, and the final boss told changing form. */
function tickTraits(s: State, p: Pathogen, dt: number) {
  const st = CONFIG.pathogens[p.type];
  if (st.disguise) {
    if (p.disguised === undefined) p.disguised = true;
    if (p.disguised && p.s >= st.disguise.at * routeLength(p)) unmask(s, p);
  }
  if (st.shield) {
    const max = st.shield.share * p.maxHp;
    if (p.shield === undefined) p.shield = max;
    p.calmT = (p.calmT ?? 0) + dt;
    if (p.calmT >= st.shield.delay && p.shield < max) p.shield = Math.min(max, p.shield + st.shield.regrow * p.maxHp * dt);
  }
  if (st.steals && s.phase === 'combat') {
    p.stealT = (p.stealT ?? st.steals.every) - dt;
    if (p.stealT <= 0) {
      p.stealT = st.steals.every;
      const take = Math.min(s.energy, st.steals.amount);
      if (take > 0) { s.energy -= take; p.stolen = (p.stolen ?? 0) + take; const q = pathogenPos(p); s.floaters.push({ x: q.x, y: q.y - 60, text: `−${take} energy`, t: 0, color: '#7a2a1a', size: 17 }); }
    }
  }
  if (st.inflames && s.phase === 'combat') activate(s, st.inflames.rate * dt);
  const a = (CONFIG.bossAttacks as Partial<Record<PathogenType, BossAttack | BossAttack[]>>)[p.type];
  if (Array.isArray(a)) {
    const f = formOf(p, a.length);
    if (f > (p.form ?? 0)) { p.form = f; const q = pathogenPos(p); s.rings.push({ x: q.x, y: q.y, r: 90, t: 0, dur: 1.2, kind: 'phase', ptype: p.type }); announce(s, `${st.name}: ${f === a.length - 1 ? 'final form' : 'second form'}`, true); }
  }
}

const routeLength = (p: Pathogen) => VESSELS[p.vessel].length;

/** A disguised boss shown for what it is: it bursts out what it carried. */
function unmask(s: State, p: Pathogen) {
  const d = CONFIG.pathogens[p.type].disguise!;
  p.disguised = false;
  spill(s, p, d.spill.type, d.spill.count, d.spill.hpFactor);
  const q = pathogenPos(p);
  s.rings.push({ x: q.x, y: q.y, r: 80, t: 0, dur: 1, kind: 'phase', ptype: p.type });
  s.floaters.push({ x: q.x, y: q.y - 70, text: 'Unmasked!', t: 0, color: '#9a2a1e', size: 24 });
}

/** What a boss's traits make of a blow before it lands: a disguise dropped, an adaptation counted and applied, a
 *  shield soaking it up; and a rallying boss's halo guarding those near it. */
export function traitDamage(s: State, p: Pathogen, dmg: number, by: KillMethod, nodeType?: NodeType): number {
  if (dmg <= 0) return dmg;
  const st = CONFIG.pathogens[p.type];
  if (p.disguised) unmask(s, p);
  if (st.adapts) {
    const key = by === 'node' && nodeType ? nodeType : by === 'cell' ? 'cell' : null;
    if (key) {
      const A = st.adapts, ad = (p.adapted ??= {}), before = Math.floor((ad[key] ?? 0) / (A.step * p.maxHp));
      dmg *= Math.max(A.min, 1 - A.per * before);
      ad[key] = (ad[key] ?? 0) + dmg;
      const after = Math.floor(ad[key]! / (A.step * p.maxHp));
      if (after > before && 1 - A.per * before > A.min) {
        const q = pathogenPos(p), name = key === 'cell' ? 'your cells' : CONFIG.nodes[key].short;
        s.floaters.push({ x: q.x, y: q.y - 80, text: `Adapted to ${name}`, t: 0, color: '#6a3a1a', size: 19 });
      }
    }
  }
  if (st.shield && p.shield !== undefined) {
    p.calmT = 0;
    const soak = Math.min(p.shield, dmg); p.shield -= soak; dmg -= soak;
  }
  if (s.rally?.length) for (const r of s.rally) if (r.id !== p.id && dist(r, pathogenPos(p)) <= r.radius) { dmg *= r.guard; break; }
  return dmg;
}

/** How much faster a rallying boss's halo makes this pathogen move (1 outside one). */
export function rallyPace(s: State, p: Pathogen): number {
  if (!s.rally?.length) return 1;
  for (const r of s.rally) if (r.id !== p.id && dist(r, pathogenPos(p)) <= r.radius) return r.speed;
  return 1;
}

/** Where the rallying bosses are this step (worked out once a step, not for every blow). */
export function findRallies(s: State) {
  s.rally = [];
  for (const p of s.pathogens) {
    const r = CONFIG.pathogens[p.type].rallies;
    if (r && p.hp > 0 && !p.decoy && p.s > 0) { const q = pathogenPos(p); s.rally.push({ id: p.id, x: q.x, y: q.y, radius: r.radius, guard: r.guard, speed: r.speed }); }
  }
}

/** A boss killed: a parasite gives back what it fed on, and more. */
export function onBossDeath(s: State, p: Pathogen) {
  const st = CONFIG.pathogens[p.type];
  if (st.steals && p.stolen) {
    const back = Math.round(p.stolen * st.steals.refund); s.energy += back;
    const q = pathogenPos(p); s.floaters.push({ x: q.x, y: q.y - 90, text: `+${back} energy taken back`, t: 0, color: '#1e6a3a', size: 20 });
  }
}
