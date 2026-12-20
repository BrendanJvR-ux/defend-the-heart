import { describe, it, expect, vi } from 'vitest';
import * as M from '../src/level';
import { newGame, startWave, step, placeNode, nodeAt, type State } from '../src/sim';
import { loadSettings } from '../src/settings';
import { display } from '../src/draw';
import { setFxLevels, setAmbientVolume, setAmbience, setMusicLevel, sfx } from '../src/sound';
import { quiet, mk } from './players';

const run = (s: State, sec: number) => { for (let k = 0; k < sec * 30; k++) step(s, 1 / 30); };
/** How far along vessel v the point nearest this site lies. */
function beside(v: string, x: { x: number; y: number }) {
  const ves = M.VESSELS[v as keyof typeof M.VESSELS]; let at = 0, best = Infinity;
  for (let d = 0; d < ves.length; d += 4) { const q = M.pointAt(ves, d), e = Math.hypot(q.x - x.x, q.y - x.y); if (e < best) { best = e; at = d; } }
  return at;
}

describe('Phase 1 feedback', () => {
  it('a firing node records the way it fired (it kicks back from it), and only that: the fight plays out the same', () => {
    const play = () => {
      const s = newGame(0); s.nodes = []; s.energy = 999;
      const site = M.SITES.find((x) => x.vessel === M.VESSEL_IDS[0] && x.index >= 0 && !nodeAt(s, x.id))!;
      placeNode(s, site.id, 'igm'); startWave(s); quiet(s);
      const p = mk(s, 'saureus', M.VESSEL_IDS[0], beside(M.VESSEL_IDS[0], site)); p.hp = p.maxHp = 1e4; p.slow = 0.0001; p.slowT = 99;
      run(s, 3);
      return { s, site, p };
    };
    const a = play(), b = play(), n = a.s.nodes[0];
    const tq = M.pointAt(M.VESSELS[a.p.vessel], a.p.s);
    expect(n.aim).toBeTypeOf('number');
    // it points towards the pathogen it was firing at
    const want = Math.atan2(tq.y - a.site.y, tq.x - a.site.x);
    expect(Math.abs(Math.atan2(Math.sin(n.aim! - want), Math.cos(n.aim! - want)))).toBeLessThan(0.5);
    expect(a.p.hp).toBe(b.p.hp);
  });
  it('damage numbers are marked, so turning them off hides them and nothing else', () => {
    const s = newGame(0); s.nodes = []; s.energy = 999; s.borrowed = ['saureus'];
    const site = M.SITES.find((x) => x.vessel === M.VESSEL_IDS[0] && x.index >= 0 && !nodeAt(s, x.id))!;
    placeNode(s, site.id, 'igg', ['saureus']); startWave(s); quiet(s);
    const p = mk(s, 'saureus', M.VESSEL_IDS[0], beside(M.VESSEL_IDS[0], site)); p.hp = p.maxHp = 1e4; p.slow = 0.0001; p.slowT = 99;
    run(s, 2);
    const nums = s.floaters.filter((f) => f.dmg);
    expect(nums.length).toBeGreaterThan(0);
    expect(nums.every((f) => /^\d+!?$/.test(f.text))).toBe(true); // a strong match ends in "!": the critical hit
  });
  it('the volumes: older On, Quiet or Off choices carry over, and nonsense falls back', () => {
    const store = new Map<string, string>();
    vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v), removeItem: (k: string) => store.delete(k) });
    const old = (v: object) => { localStorage.setItem('dth-settings', JSON.stringify(v)); return loadSettings(); };
    expect([old({ music: 'quiet', sfx: 'off' }).musicVol, old({ music: 'quiet', sfx: 'off' }).sfxVol]).toEqual([45, 0]);
    expect([old({ musicVol: 37, sfxVol: 250, ambientVol: 'loud' }).musicVol, old({ sfxVol: 250 }).sfxVol, old({ ambientVol: 'loud' }).ambientVol]).toEqual([37, 100, 100]);
    expect(old({ musicVol: 60, music: 'off' }).musicVol).toBe(60); // (the slider wins over the old choice)
    vi.unstubAllGlobals();
  });
  it('the new settings start on, and are put into effect', () => {
    const x = loadSettings();
    expect([x.musicVol, x.sfxVol, x.ambientVol]).toEqual([100, 100, 100]);
    expect([x.heartbeat, x.numbers, x.shake]).toEqual(['on', 'on', 'on']);
    // (and the two added with the full-window battlefield: every piece of a burst drawn, the tissue's own life drawn)
    expect([x.graphics, x.particles, x.ambient]).toEqual(['high', 'full', 'on']);
    expect(display).toEqual({ damageNumbers: true, shake: true, quality: 'high', screenEffects: true, particles: 1, ambient: true });
    // with no audio started (as here) the sound calls do nothing, and don't throw
    expect(() => { setFxLevels('quiet', 'off'); setFxLevels(0.3, 'on'); setAmbientVolume(0.5); setAmbience(1, 90); setMusicLevel(0); sfx.fire('igm'); sfx.mastBoom(); sfx.place(); sfx.waveClear(); }).not.toThrow();
  });
});
