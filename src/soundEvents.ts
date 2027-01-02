// Which sounds to play for what happened in the game since the last frame (the sounds themselves are in sound.ts):
// each for what it was (a combination by its kind and how many it caught, a boss by its kind) and made where it
// happened on the map, a little to the left or the right.
import { CONFIG, type PathogenType } from './config';
import { type State, levelDef, DUB_AT, isVirus, nodeRange, pathogenPos } from './sim';
import { siteById, dist, W } from './level';
import { sfx, heardAt, type Family } from './sound';
import { impactOf } from './combatFeel';
import { buzz, BUZZ } from './haptics';
import { conditionOf, beatStrength } from './vitals';
import { COMBO_IDS } from './synergy';
const heardAnnounce = new WeakSet<object>();
let heardStorm: { s: State | null; n: number } = { s: null, n: 0 }, heardTele: { s: State | null; n: number } = { s: null, n: 0 };

/** Where on the map something happened, for the ear: −1 at its left edge, 1 at its right. */
export const panOf = (x: number): number => Math.max(-1, Math.min(1, (x / W) * 2 - 1));

/** What a pathogen is, for the sound of its death: a bacterium, a virus, the infected cell, or anything else. */
export const familyOf = (type: PathogenType | undefined): Family => (!type ? 'other' : CONFIG.pathogens[type].taxon ? 'bacterium' : type === 'infected' ? 'cell' : isVirus(type) ? 'virus' : 'other');

// ── Sound: played for what happened since the last frame ──
/** (The bosses heard arriving are kept game by game: a wave tried again is a new game whose boss has the number it had
 *  before, and it is heard again. A game first met with a boss already on the map, a replay wound back into the
 *  fight, has nothing arriving: that boss is not called.) */
const heardRings = new WeakSet<object>(), heardBosses = new WeakMap<State, Set<number>>();
const heardUnits: { s: State | null; bought: number } = { s: null, bought: 0 };
let heardPhase = '', beatT = 0, alarmT = 0, heardHp: { s: State | null; hp: number } = { s: null, hp: 0 }, heardBeat: { s: State; beats: number; phase: number } | null = null;
export function playSounds(s: State, dt: number) {
  for (const r of s.rings) {
    if (heardRings.has(r)) continue;
    heardRings.add(r);
    // (the organ struck is heard in the middle, whichever side of the map it lies on: it is the player's own)
    const pan = panOf(r.x);
    heardAt(r.kind === 'heart' ? 0 : pan, () => {
      if (r.kind === 'pop') { sfx.pop(s.immune?.combo ?? 0, familyOf(r.ptype)); if (r.pay) sfx.energy(r.pay); }
      else if (r.kind === 'nick') sfx.impact(impactOf(r.w ?? 0, !!r.good));
      else if (r.kind === 'mast') sfx.mastBoom();
      else if (r.kind === 'build') sfx.place();
      else if (r.kind === 'heart') { sfx.hit(r.w); buzz(BUZZ.leak); }
      else if (r.kind === 'sacrifice' || r.kind === 'engulf') sfx.sacrifice();
      else if (r.kind === 'cellDown' || r.kind === 'infect') sfx.cellLost();
      else if (r.kind === 'jump') sfx.jump();
      else if (r.kind === 'knock') sfx.knock();
      else if (r.kind === 'lodge') sfx.lodge();
      else if (r.kind === 'cancel') sfx.cancel();
      else if (r.kind === 'burst') sfx.burst();
      else if (r.kind === 'levelUp') { if (r.lv === 3) sfx.evolveMax(); else sfx.levelUp(); }
      else if (r.kind === 'phase') { sfx.bossPhase(r.ptype, pan); buzz(BUZZ.boss); }
      else if (r.kind === 'bossDown') sfx.bossDown(r.ptype, pan);
      // (a ring of a combination's kind that says no count is a mark of its drawing, one for each virus an Antiviral
      // Cascade's ripple reached: the rules write those first, and after them the one that says how many it caught)
      else if ((COMBO_IDS as string[]).includes(r.kind)) { if (r.caught != null) sfx.combo(r.kind, r.caught, pan); }
      else if (r.kind === 'atkCombo') { if (r.combo) sfx.atkCombo(r.combo, r.caught ?? 1, pan); }
      else if (r.kind === 'interrupt') sfx.interrupt();
      else if (r.kind === 'bossMove') sfx.bossMove();
    });
  }
  // lymph nodes firing (each kind its own voice, kept sparse, from where the node stands)
  for (const sh of s.shots) if (!heardRings.has(sh)) { heardRings.add(sh); heardAt(panOf(sh.sx), () => sfx.fire(sh.type)); }
  // the two that throw nothing: an interferon as its ripple goes out over a virus it can burn (over nothing, or over
  // bacteria alone, it is silent), an IgD as it lends its strength to a shot
  for (const k of s.fx.strikes) {
    if (heardRings.has(k)) continue;
    heardRings.add(k);
    if (k.kind === 'spark') heardAt(panOf(k.x), () => sfx.fire('igd'));
    else if (k.kind === 'ripple') {
      const n = s.nodes.find((x) => x.id === k.nodeId);
      if (n && s.pathogens.some((p) => p.hp > 0 && p.s > 0 && (isVirus(p.type) || p.type === 'infected') && dist(pathogenPos(p), siteById(n.site)) <= nodeRange(s, n))) heardAt(panOf(k.x), () => sfx.fire('ifn'));
    }
  }
  // cells sent up vessels (each kind its own sound) and cells paid for
  for (const c of s.cells) if (!heardRings.has(c)) { heardRings.add(c); sfx.send(c.kind); }
  for (const m of s.masts) if (!heardRings.has(m)) { heardRings.add(m); sfx.send('mast'); }
  if (heardUnits.s === s) {
    if (s.stats.unitsBought > heardUnits.bought) sfx.buy();
  }
  heardUnits.s = s; heardUnits.bought = s.stats.unitsBought;
  // one call for a boss wave, not one for every vessel's boss: the boss's own, by its kind
  let bosses = heardBosses.get(s);
  if (!bosses) heardBosses.set(s, bosses = new Set(s.pathogens.filter((p) => CONFIG.pathogens[p.type].boss).map((p) => p.id)));
  for (const p of s.pathogens) if (CONFIG.pathogens[p.type].boss && !bosses.has(p.id)) { if (!s.pathogens.some((q) => q !== p && bosses!.has(q.id) && q.hp > 0)) { sfx.boss(p.type); buzz(BUZZ.boss); } bosses.add(p.id); }
  if (s.phase !== heardPhase) {
    if (s.phase === 'combat' && heardPhase === 'prep') sfx.wave();
    else if (s.phase === 'prep' && heardPhase === 'combat') sfx.waveClear();
    else if (s.phase === 'victory') sfx.win();
    else if (s.phase === 'defeat') { sfx.lose(); sfx.flatline(); buzz(BUZZ.lost); }
    heardPhase = s.phase;
  }
  if (heardTele.s === s && (s.fx.teles ?? 0) > heardTele.n) sfx.windup();
  heardTele = { s, n: s.fx.teles ?? 0 };
  if (s.fx.announce && !heardAnnounce.has(s.fx.announce)) { heardAnnounce.add(s.fx.announce); sfx.announce(); }
  if (heardStorm.s === s && (s.stats.stormLoss ?? 0) > heardStorm.n) sfx.hit();
  heardStorm = { s, n: s.stats.stormLoss ?? 0 };
  // the organ's condition: a soft bell while it is critical in a wave (Settings → Alarm), and a shimmer when it regains
  // health
  const cond = conditionOf(s.heartHp / levelDef(s).hp);
  if (s.phase === 'combat' && !s.paused && cond.critical) { alarmT -= dt; if (alarmT <= 0) { alarmT = CONFIG.vitals.alarmEvery; sfx.alarm(); } }
  else alarmT = 0;
  if (heardHp.s === s && s.heartHp > heardHp.hp && s.phase !== 'defeat') sfx.recover();
  heardHp.s = s; heardHp.hp = s.heartHp;
  // the heart's own lub-dub, in time with its drawn beat (which keeps game time, so pause and speed carry through);
  // a dropped beat is silent
  if (levelDef(s).id === 'heart' && (s.phase === 'prep' || s.phase === 'combat')) {
    const F = s.fx, k = 1 - s.heartHp / levelDef(s).hp, vol = (0.6 + 0.8 * k) * beatStrength(F.beats, cond.irregular);
    if (heardBeat && heardBeat.s === s) {
      if (F.beats > heardBeat.beats) sfx.lub(vol);
      if ((F.beats > heardBeat.beats && F.beat >= DUB_AT) || (F.beats === heardBeat.beats && heardBeat.phase < DUB_AT && F.beat >= DUB_AT)) sfx.dub(vol);
    }
    heardBeat = { s, beats: F.beats, phase: F.beat };
    return;
  }
  // elsewhere, a heartbeat under the wave once the organ has lost a fifth of its health, faster and louder as it weakens
  if (s.phase === 'combat' && !s.paused && s.heartHp < levelDef(s).hp * 0.8) {
    const k = 1 - s.heartHp / levelDef(s).hp;
    beatT -= dt;
    if (beatT <= 0) { beatT = 1.1 - 0.55 * k; sfx.beat(0.35 + 0.65 * k); }
  }
}
