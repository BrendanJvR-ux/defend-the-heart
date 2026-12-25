import { describe, it, expect, vi } from 'vitest';
import { bindKey, assignable, keyName, keyLabel, DEFAULT_KEYS, loadSettings, autoStep, freshAuto, PARTICLE_SHARE, QUALITY_NAME, settingsHtml } from '../src/settings';

describe('Assignable keys', () => {
  it('the defaults are all different, and none is a vessel key', () => {
    const v = Object.values(DEFAULT_KEYS);
    expect(new Set(v).size).toBe(v.length);
    expect(v.every(assignable)).toBe(true);
  });
  it('assigning a key another action has swaps the two, so no key does two things', () => {
    const k = bindKey(DEFAULT_KEYS, 'pause', '1');
    expect(k.pause).toBe('1'); expect(k.white).toBe(DEFAULT_KEYS.pause);
    expect(new Set(Object.values(k)).size).toBe(Object.values(k).length);
  });
  it('the vessels\' keys, Escape and modifiers cannot be assigned; keys are stored and shown plainly', () => {
    for (const k of ['q', 'p', '[', ']', 'escape', 'shift']) expect(assignable(k)).toBe(false);
    expect(DEFAULT_KEYS.white).toBe('1'); expect(DEFAULT_KEYS.mast).toBe('5'); expect(DEFAULT_KEYS.pause).toBe('space');
    expect(keyName({ key: ' ' })).toBe('space'); expect(keyName({ key: 'Q' })).toBe('q');
    expect(keyLabel('q')).toBe('Q'); expect(keyLabel('enter')).toBe('Enter');
  });
});

describe('Graphics, particles and the tissue\'s life', () => {
  const store = new Map<string, string>();
  const saved = (v: object) => {
    vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v), removeItem: (k: string) => store.delete(k) });
    localStorage.setItem('dth-settings', JSON.stringify(v));
    const out = loadSettings();
    vi.unstubAllGlobals();
    return out;
  };
  it('a saved choice of each is kept; anything else falls back to Automatic, every piece, the tissue alive, normal text', () => {
    for (const g of ['auto', 'ultra', 'high', 'medium', 'low'] as const) expect(saved({ graphics: g }).graphics).toBe(g);
    for (const p of ['full', 'some', 'few'] as const) expect(saved({ particles: p }).particles).toBe(p);
    expect(saved({ ambient: 'off' }).ambient).toBe('off');
    expect(saved({ text: 'compact' }).text).toBe('compact');
    const junk = saved({ graphics: 'cinematic', particles: 9, ambient: true, text: 'huge' });
    expect([junk.graphics, junk.particles, junk.ambient, junk.text]).toEqual(['auto', 'full', 'on', 'normal']);
  });
  it('a player who has chosen nothing is on Automatic, which begins at High: a slow phone helps itself, and nobody else sees a difference', () => {
    // (it was High: a slow phone got a line of text pointing to this page, once)
    expect(saved({}).graphics).toBe('auto'); expect(freshAuto().now).toBe('high'); expect(saved({ graphics: 'high' }).graphics, 'chosen by hand: it stays').toBe('high');
  });
  it('a save from before some of these settings keeps what it has, with nothing turned down', () => {
    const old = saved({ graphics: 'medium', numbers: 'off', shake: 'off', musicVol: 40 });
    expect([old.graphics, old.particles, old.ambient, old.numbers, old.shake, old.musicVol]).toEqual(['medium', 'full', 'on', 'off', 'off', 40]);
  });
  it('fewer particles is always a smaller share of each burst, never none', () => {
    expect(PARTICLE_SHARE.full).toBe(1);
    expect(PARTICLE_SHARE.some).toBeLessThan(PARTICLE_SHARE.full); expect(PARTICLE_SHARE.few).toBeLessThan(PARTICLE_SHARE.some); expect(PARTICLE_SHARE.few).toBeGreaterThan(0);
    expect(Object.keys(QUALITY_NAME).sort()).toEqual(['high', 'low', 'medium', 'ultra']);
  });
  /** Automatic graphics over a stretch of play: `n` seconds of frames that take `ms` each (`odd`: one frame in four takes that long instead), in a wave or while building. */
  const play = (a: ReturnType<typeof freshAuto>, n: number, ms: number, fighting = true, odd = ms) => { for (let t = 0, i = 0; t < n * 1000; i++) { const d = i % 4 ? ms : odd; t += d; autoStep(a, d, fighting); } return a.now; };
  it('Automatic steps down a quality after a few seconds in which a quarter of the frames were slow, and never below Low', () => {
    const a = freshAuto(); expect(a.now).toBe('high');
    expect(play(a, 4, 50), 'too short a stretch to judge').toBe('high'); expect(play(a, 3, 50)).toBe('medium'); expect(play(a, 6, 50)).toBe('low'); expect(play(a, 30, 50)).toBe('low');
    expect(a.downs).toBe(2);
    expect(play(freshAuto(), 6, 16.7, true, 50), 'one frame in four').toBe('medium');
    expect(play(freshAuto(), 60, 33.3), 'a phone that saves its battery draws thirty frames a second, evenly: that is not slow').toBe('high');
    expect(play(freshAuto(), 60, 16.7, true, 33.4)).toBe('high');
  });
  it('Automatic judges a stretch of play by itself: a minute of smooth building hides no slow wave', () => {
    // (it judged all the frames since the last step together, so a slow wave after a long build phase counted for little)
    const a = freshAuto(); play(a, 60, 16.7, false); expect(play(a, 6, 50)).toBe('medium');
    // nor do a few slow frames at the start of a wave count with the build phase before it
    const b = freshAuto(); play(b, 4.9, 50, false); expect(play(b, 5, 16.7)).toBe('high');
  });
  it('Automatic steps back up only after a minute of smooth fighting, while the player builds; never past High, and not once it has stepped down twice', () => {
    const a = freshAuto(); play(a, 6, 50); expect(a.now).toBe('medium');
    expect(play(a, 90, 16.7, false), 'building says nothing about a fight').toBe('medium');
    expect(play(a, 40, 16.7)).toBe('medium'); expect(play(a, 6, 16.7, false), 'not a minute yet').toBe('medium');
    expect(play(a, 35, 16.7), 'not in the middle of a wave').toBe('medium'); expect(play(a, 6, 16.7, false)).toBe('high');
    expect(play(a, 90, 16.7)).toBe('high'); expect(play(a, 6, 16.7, false), 'never past High').toBe('high');
    play(a, 6, 50); expect(a.now).toBe('medium'); play(a, 90, 16.7); expect(play(a, 6, 16.7, false), 'down twice: it stays').toBe('medium');
    const b = freshAuto(); play(b, 6, 50); play(b, 40, 16.7); play(b, 6, 16.7, true, 41); play(b, 30, 16.7); expect(play(b, 6, 16.7, false), 'a slow stretch between: the minute starts again').not.toBe('high');
  });
  it('a master volume, with the three others: saved, read back, and 100 for a save from before it', () => {
    expect(saved({ musicVol: 40 }).masterVol).toBe(100);
    expect(saved({ masterVol: 35 }).masterVol).toBe(35);
    expect([saved({ masterVol: 250 }).masterVol, saved({ masterVol: -5 }).masterVol, saved({ masterVol: 'loud' }).masterVol]).toEqual([100, 0, 100]);
    const html = settingsHtml(saved({ masterVol: 35 }));
    for (const k of ['masterVol', 'musicVol', 'sfxVol', 'ambientVol']) expect(html).toContain(`data-vol="${k}"`);
    expect(html.indexOf('data-vol="masterVol"')).toBeLessThan(html.indexOf('data-vol="musicVol"'));
    expect(html).toContain('value="35"');
  });
});
