import { describe, it, expect, beforeEach } from 'vitest';
import { bandOf, conditionOf, beatStrength, ecgAt, BANDS } from '../src/vitals';
import { CONFIG } from '../src/config';
import { loadSettings } from '../src/settings';

describe('The organ shows its condition', () => {
  it('names the brief\'s bands: 80-100, 60-79, 40-59, 20-39, 1-19 and 0% health', () => {
    expect(bandOf(1)).toBe('healthy'); expect(bandOf(0.8)).toBe('healthy');
    expect(bandOf(0.79)).toBe('stressed'); expect(bandOf(0.6)).toBe('stressed');
    expect(bandOf(0.59)).toBe('damaged'); expect(bandOf(0.4)).toBe('damaged');
    expect(bandOf(0.39)).toBe('severe'); expect(bandOf(0.2)).toBe('severe');
    expect(bandOf(0.19)).toBe('critical'); expect(bandOf(0.01)).toBe('critical');
    expect(bandOf(0)).toBe('failed');
    expect(BANDS).toHaveLength(6);
  });

  it('shows nothing at full health, and every sign only grows as health falls', () => {
    const full = conditionOf(1);
    for (const k of ['inflame', 'damage', 'grey', 'irregular', 'edge'] as const) expect(full[k]).toBe(0);
    expect(full.critical).toBe(false);
    let prev = conditionOf(1);
    for (let f = 0.99; f >= 0; f -= 0.01) {
      const c = conditionOf(f);
      for (const k of ['inflame', 'damage', 'grey', 'irregular', 'edge'] as const) {
        expect(c[k]).toBeGreaterThanOrEqual(prev[k] - 1e-9);
        expect(c[k]).toBeLessThanOrEqual(1);
      }
      prev = c;
    }
  });

  it('turns the red edge on from 40% and the grey only when severe, and is critical below 20% but not at 0', () => {
    expect(conditionOf(0.45).edge).toBe(0);
    expect(conditionOf(0.3).edge).toBeGreaterThan(0);
    expect(conditionOf(0.25).grey).toBe(0);
    expect(conditionOf(0.1).grey).toBeGreaterThan(0);
    expect(conditionOf(0.1).critical).toBe(true);
    expect(conditionOf(0.25).critical).toBe(false);
    expect(conditionOf(0).critical).toBe(false);
  });

  it('beats regularly when healthy, and the same irregular way every time for a given beat', () => {
    for (let n = 0; n < 50; n++) expect(beatStrength(n, 0)).toBe(1);
    const a = Array.from({ length: 200 }, (_, n) => beatStrength(n, 0.9)), b = Array.from({ length: 200 }, (_, n) => beatStrength(n, 0.9));
    expect(a).toEqual(b);
    // weak beats and some dropped ones, but never all of them
    expect(a.some((x) => x < 0.2)).toBe(true);
    expect(a.filter((x) => x < 0.2).length).toBeLessThan(200 * CONFIG.vitals.dropped * 1.6);
    expect(Math.min(...a)).toBeGreaterThan(0);
  });

  it('draws an ECG with a clear spike each beat, and a flat line once failed', () => {
    const trace = Array.from({ length: 100 }, (_, i) => ecgAt(i / 100, 3, 0));
    expect(Math.max(...trace)).toBeGreaterThan(0.8); // the QRS spike
    expect(Math.abs(trace[80])).toBeLessThan(0.05); // rest between beats
    for (let i = 0; i < 100; i++) expect(ecgAt(i / 100, 3, 0.9, true)).toBe(0);
  });
});

describe('Settings for the alarm and screen effects', () => {
  const store: Record<string, string> = {};
  beforeEach(() => {
    for (const k of Object.keys(store)) delete store[k];
    (globalThis as unknown as { localStorage: Storage }).localStorage = { getItem: (k: string) => store[k] ?? null, setItem: (k: string, v: string) => { store[k] = v; }, removeItem: (k: string) => { delete store[k]; }, clear: () => undefined, key: () => null, length: 0 };
  });
  it('are on at first, keep a saved choice, and drop a bad one', () => {
    expect(loadSettings().alarm).toBe('on');
    expect(loadSettings().screenFx).toBe('on');
    store['dth-settings'] = JSON.stringify({ alarm: 'quiet', screenFx: 'off' });
    expect(loadSettings().alarm).toBe('quiet');
    expect(loadSettings().screenFx).toBe('off');
    store['dth-settings'] = JSON.stringify({ alarm: 'loud', screenFx: 'sometimes' });
    expect(loadSettings().alarm).toBe('on');
    expect(loadSettings().screenFx).toBe('on');
  });
});
