import { describe, it, expect } from 'vitest';
import { bindKey, assignable, keyName, keyLabel, DEFAULT_KEYS } from '../src/settings';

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
