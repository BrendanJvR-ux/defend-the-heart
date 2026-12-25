// When the sound may start. A browser plays nothing until the player has touched the page, and by the web's rules a
// finger consents when it lifts, not when it lands: Safari on an iPhone starts no sound asked for as it lands, nor does
// it start it by itself later, as Chrome does.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

/** An audio that behaves as Safari's: silent until asked while the player's consent counts. */
let consent = false, made: Audio[] = [], asked = 0;
const anything = (): unknown => new Proxy(function () { /* a stand-in for any part of the audio */ }, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : anything()), set: () => true, apply: () => anything() });
class Audio {
  state = 'suspended'; currentTime = 0; sampleRate = 44100; destination = anything();
  constructor() { made.push(this); return new Proxy(this, { get: (o, k) => { const v = o[k as 'state']; return v !== undefined ? (typeof v === 'function' ? (v as () => unknown).bind(o) : v) : anything(); } }); }
  resume() { asked++; if (consent) this.state = 'running'; return Promise.resolve(); }
  suspend() { this.state = 'suspended'; return Promise.resolve(); }
}
/** What a browser tells of one tap of a finger, and whether each counts as consent. */
const TAP: [string, boolean][] = [['pointerdown', false], ['touchstart', false], ['pointerup', true], ['touchend', true], ['click', true]];
const tell = (page: EventTarget, type: string, counts: boolean) => { consent = counts; page.dispatchEvent(new Event(type)); consent = false; };

describe('The sound on a phone', () => {
  let page: EventTarget, sound: typeof import('../src/sound');
  beforeEach(async () => { made = []; asked = 0; consent = false; vi.resetModules(); vi.stubGlobal('AudioContext', Audio); vi.useFakeTimers(); sound = await import('../src/sound'); page = new EventTarget(); sound.soundOnTouch(page); });
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });
  const tap = () => { for (const [type, counts] of TAP) tell(page, type, counts); };
  it('starts with the first tap, as the finger lifts', () => {
    // (it was asked for as the finger landed, and only then: an iPhone stayed silent until the Sound button was pressed, which turned the sound off)
    tap(); expect(made).toHaveLength(1); expect(made[0].state).toBe('running');
  });
  it('starts when the finger has moved, too: a drag ends in no click', () => {
    tell(page, 'pointerdown', false); tell(page, 'touchstart', false); tell(page, 'touchend', true); expect(made[0].state).toBe('running');
  });
  it('starts with a key', () => { tell(page, 'keydown', true); expect(made[0].state).toBe('running'); });
  it('comes back with the next tap after a phone call has stopped it', () => {
    tap(); made[0].state = 'interrupted'; tap(); expect(made).toHaveLength(1); expect(made[0].state).toBe('running');
  });
  it('is not asked for again while it plays', () => { tap(); const n = asked; tap(); tap(); expect(asked).toBe(n); });
});
