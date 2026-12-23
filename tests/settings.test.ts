import { describe, it, expect, vi } from 'vitest';
import { bindKey, assignable, keyName, keyLabel, DEFAULT_KEYS, loadSettings, autoStep, PARTICLE_SHARE, QUALITY_NAME, settingsHtml } from '../src/settings';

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
  it('a saved choice of each is kept; anything else falls back to High, every piece, the tissue alive, normal text', () => {
    for (const g of ['auto', 'ultra', 'high', 'medium', 'low'] as const) expect(saved({ graphics: g }).graphics).toBe(g);
    for (const p of ['full', 'some', 'few'] as const) expect(saved({ particles: p }).particles).toBe(p);
    expect(saved({ ambient: 'off' }).ambient).toBe('off');
    expect(saved({ text: 'compact' }).text).toBe('compact');
    const junk = saved({ graphics: 'cinematic', particles: 9, ambient: true, text: 'huge' });
    expect([junk.graphics, junk.particles, junk.ambient, junk.text]).toEqual(['high', 'full', 'on', 'normal']);
  });
  it('a save from before these settings loads as it was: High, with nothing turned down', () => {
    const old = saved({ graphics: 'medium', numbers: 'off', shake: 'off', musicVol: 40 });
    expect([old.graphics, old.particles, old.ambient, old.numbers, old.shake, old.musicVol]).toEqual(['medium', 'full', 'on', 'off', 'off', 40]);
  });
  it('fewer particles is always a smaller share of each burst, never none', () => {
    expect(PARTICLE_SHARE.full).toBe(1);
    expect(PARTICLE_SHARE.some).toBeLessThan(PARTICLE_SHARE.full); expect(PARTICLE_SHARE.few).toBeLessThan(PARTICLE_SHARE.some); expect(PARTICLE_SHARE.few).toBeGreaterThan(0);
    expect(Object.keys(QUALITY_NAME).sort()).toEqual(['high', 'low', 'medium', 'ultra']);
  });
  it('Automatic steps down a quality once a quarter of at least 600 frames were slow, and never below Low', () => {
    expect(autoStep('high', 600, 150, 0)).toBe('medium');
    expect(autoStep('ultra', 900, 400, 0)).toBe('high');
    expect(autoStep('medium', 600, 300, 1)).toBe('low');
    expect(autoStep('low', 600, 600, 2)).toBeNull();
    expect(autoStep('high', 599, 599, 0)).toBeNull(); // (too short a stretch to judge)
    expect(autoStep('high', 600, 149, 0)).toBeNull(); // (under a quarter slow)
  });
  it('Automatic steps back up only after a long smooth stretch, never past High, and not once it has stepped down twice', () => {
    expect(autoStep('low', 3600, 10, 1)).toBe('medium');
    expect(autoStep('medium', 3600, 0, 1)).toBe('high');
    expect(autoStep('high', 3600, 0, 0)).toBeNull();
    expect(autoStep('low', 3600, 0, 2)).toBeNull();
    expect(autoStep('low', 3599, 0, 0)).toBeNull();
    expect(autoStep('low', 3600, 72, 0)).toBeNull(); // (2% slow is not smooth enough)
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
