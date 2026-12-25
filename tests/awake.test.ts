// A phone's screen goes dark after half a minute without a touch. A wave runs for half a minute to two minutes and may
// need none, and a dark screen pauses it: so the screen is asked to stay on while something runs, and only then.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { stayAwake } from '../src/orientation';

class Lock extends EventTarget { held = true; release() { this.held = false; this.dispatchEvent(new Event('release')); return Promise.resolve(); } }
const phone = (allows = true) => { const locks: Lock[] = [], n = { asked: 0 }; return { locks, n, nav: { wakeLock: { request: () => { n.asked++; if (!allows) return Promise.reject(new Error('NotAllowedError')); const l = new Lock(); locks.push(l); return Promise.resolve(l); } } } as unknown as Navigator }; };
const soon = () => new Promise((r) => setTimeout(r, 0));

describe('The screen of a phone', () => {
  it('stays on while a wave runs, asked for once, and may go dark again after it', async () => {
    const p = phone(), awake = stayAwake(p.nav);
    awake(false); await soon(); expect(p.n.asked, 'while building').toBe(0);
    for (let i = 0; i < 5; i++) awake(true); await soon(); for (let i = 0; i < 5; i++) awake(true); await soon();
    expect(p.n.asked).toBe(1); expect(p.locks[0].held).toBe(true);
    awake(false); await soon(); expect(p.locks[0].held).toBe(false);
    awake(true); await soon(); expect(p.n.asked, 'the next wave').toBe(2);
  });
  it('is asked for again when the phone let go of it, as it does whenever the page is out of sight', async () => {
    const p = phone(), awake = stayAwake(p.nav); awake(true); await soon(); void p.locks[0].release();
    awake(true); await soon(); expect(p.locks).toHaveLength(2); expect(p.locks[1].held).toBe(true);
  });
  it('is let go at once if the wave ended before the phone answered', async () => {
    const p = phone(), awake = stayAwake(p.nav); awake(true); awake(false); await soon(); expect(p.locks[0].held).toBe(false);
  });
  it('is not asked for sixty times a second where the phone refuses, nor at all where it cannot', async () => {
    const p = phone(false), awake = stayAwake(p.nav); for (let i = 0; i < 9; i++) { awake(true); await soon(); } expect(p.n.asked).toBe(1);
    awake(false); awake(true); await soon(); expect(p.n.asked, 'the next wave asks again').toBe(2);
    expect(() => stayAwake({} as Navigator)(true)).not.toThrow();
  });
  it('is asked for in a wave or a replay that runs, not on a page, while paused or while building', () => {
    const main = readFileSync('src/main.ts', 'utf8'); expect(main).toMatch(/\n  awake\(gameShown && !menuPage && \(watching \? !watching\.paused : s\.phase === 'combat' && !s\.paused\)\);/);
  });
});
