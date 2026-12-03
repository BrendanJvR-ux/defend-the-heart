import { describe, it, expect } from 'vitest';
import { notesAt, TEMPO } from '../src/music';

const A_MINOR = new Set([9, 11, 0, 2, 4, 5, 7]); // A B C D E F G
const BOSS_EXTRA = new Set([8]); // G sharp, the leading note in the boss's E major chord

describe('Music', () => {
  it('off plays nothing; each mood has a tempo, quicker in a wave', () => {
    for (let i = 0; i < 64; i++) expect(notesAt('off', i)).toEqual([]);
    expect(TEMPO.wave).toBeGreaterThan(TEMPO.calm);
  });
  it('a bar starts with its chord and root; the four-bar phrase repeats exactly', () => {
    for (const mood of ['calm', 'wave', 'boss'] as const) {
      for (let bar = 0; bar < 4; bar++) {
        const n = notesAt(mood, bar * 8);
        expect(n.filter((x) => x.voice === 'pad').length).toBe(3);
        expect(n.some((x) => x.voice === 'bass')).toBe(true);
      }
      const harmony = (i: number) => notesAt(mood, i).filter((x) => x.voice !== 'bell').map((x) => [x.midi, x.voice]);
      for (let i = 0; i < 32; i++) expect(harmony(i + 32)).toEqual(harmony(i));
    }
  });
  it('every note is in A minor (a boss adds the G sharp of its E chord); never louder than the sound effects', () => {
    for (const mood of ['calm', 'wave', 'boss'] as const) for (let i = 0; i < 64; i++) for (const n of notesAt(mood, i)) {
      expect(A_MINOR.has(n.midi % 12) || (mood === 'boss' && BOSS_EXTRA.has(n.midi % 12)), `${mood} ${n.midi}`).toBe(true);
      expect(n.vol).toBeLessThanOrEqual(0.25); // under the sound effects' loudest (0.35) expect(n.dur).toBeGreaterThan(0);
    }
  });
  it('a wave runs an arpeggio every eighth; calm only rings a bell now and then', () => {
    for (let i = 0; i < 32; i++) expect(notesAt('wave', i).filter((x) => x.voice === 'arp').length).toBe(1);
    const bells = Array.from({ length: 64 }, (_, i) => notesAt('calm', i).filter((x) => x.voice === 'bell').length).reduce((a, b) => a + b, 0);
    expect(bells).toBeGreaterThan(2); expect(bells).toBeLessThan(24);
    expect(notesAt('boss', 0).some((x) => x.voice === 'pulse')).toBe(true);
  });
});
