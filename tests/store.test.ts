import { describe, it, expect, vi, afterEach } from 'vitest';
import { kept, keep, keptText, keepText, dropKept } from '../src/store';

const box = (over: Partial<Storage> = {}) => {
  const m = new Map<string, string>();
  vi.stubGlobal('localStorage', { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); }, removeItem: (k: string) => { m.delete(k); }, ...over });
  return m;
};
afterEach(() => { vi.unstubAllGlobals(); });
const list = (x: unknown) => (Array.isArray(x) ? x.map(Number) : []);

describe('What is kept in the browser', () => {
  it('a value written is read back through its reader; text stays text', () => {
    const m = box(); expect(keep('k', [1, 2])).toBe(true); expect(kept('k', list)).toEqual([1, 2]);
    expect(keepText('t', 'slim')).toBe(true); expect(m.get('t')).toBe('slim'); expect(keptText('t')).toBe('slim');
    dropKept('k'); expect(kept('k', list)).toEqual([]);
  });
  it('nothing kept, a broken value, or one its reader cannot take is read as nothing', () => {
    const m = box(); expect(kept('k', list)).toEqual([]); m.set('k', '[1,'); expect(kept('k', list)).toEqual([]);
    m.set('k', '[1]'); expect(kept('k', (x) => { if (x) throw new Error('odd'); return 'nothing'; })).toBe('nothing');
  });
  it('a browser that keeps nothing, or has no room left, stops nothing: it says it was not kept', () => {
    vi.stubGlobal('localStorage', undefined); expect(kept('k', list)).toEqual([]); expect(keep('k', 1)).toBe(false); expect(() => dropKept('k')).not.toThrow();
    box({ setItem: () => { throw new Error('full'); } }); expect(keep('k', 1)).toBe(false);
  });
});
