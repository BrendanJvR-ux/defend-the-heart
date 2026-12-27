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

// ── The sounds of a fight (the polish pass): every kind of node its own voice, a heavy blow's soft thump, a kill heard
// for what died, energy gathered, a vessel's inflammation; and a budget of voices, so that a busy wave thins its
// slight sounds first and never loses the ones that matter.
/** An audio that notes what is asked of it: each oscillator's first pitch, each burst of noise, on a clock the test turns. */
let pitches: number[] = [], bursts = 0, clockT = 0;
class Counting {
  state = 'running'; sampleRate = 8000; destination = anything();
  constructor() { return new Proxy(this, { get: (o, k) => { const v = (o as unknown as Record<string | symbol, unknown>)[k]; return v !== undefined ? (typeof v === 'function' ? (v as () => unknown).bind(o) : v) : anything(); } }); }
  get currentTime() { return clockT; }
  createOscillator() { let first = true; return { type: 'sine', frequency: { value: 1, setValueAtTime: (f: number) => { if (first) { pitches.push(f); first = false; } }, exponentialRampToValueAtTime() { /* a slide */ }, setTargetAtTime() { /* a drift */ } }, connect() { /* wired */ }, start() { /* begun */ }, stop() { /* ended */ } }; }
  createBufferSource() { bursts++; return anything(); }
  createBuffer(_channels: number, n: number) { return { getChannelData: () => new Float32Array(n) }; }
  resume() { return Promise.resolve(); }
  suspend() { return Promise.resolve(); }
}
describe('The sounds of a fight', () => {
  let sound: typeof import('../src/sound');
  const made = () => pitches.length + bursts, fresh = (later = 5) => { clockT += later; pitches = []; bursts = 0; };
  beforeEach(async () => { clockT = 100; vi.resetModules(); vi.stubGlobal('AudioContext', Counting); sound = await import('../src/sound'); sound.unlockAudio(); sound.setMuted(false); fresh(); });
  afterEach(() => { vi.unstubAllGlobals(); });

  it('the organ\'s blow is louder the more it took: a virus\'s leak under a bacterium\'s, a boss\'s over it, within limits', () => {
    const { hitLoud } = sound;
    expect(hitLoud(0.05)).toBeLessThan(hitLoud(0.15)); expect(hitLoud(0.15)).toBeCloseTo(1, 1); expect(hitLoud(0.25)).toBeGreaterThan(hitLoud(0.15));
    expect(hitLoud(5)).toBeLessThanOrEqual(1.3); expect(hitLoud(0)).toBeGreaterThanOrEqual(0.7); expect(hitLoud(undefined), 'with nothing said, as it always was').toBe(1);
  });
  it('every kind of node has a voice of its own when it fires, interferon and IgD too', () => {
    for (const kind of ['igm', 'igg', 'iga', 'ige', 'cmp', 'ifn', 'igd']) { fresh(); sound.sfx.fire(kind); expect(made(), kind).toBeGreaterThan(0); }
  });
  it('a heavy blow lands with a soft thump; a light one is left to the shot\'s own sound; never two at once', () => {
    sound.sfx.impact('light'); sound.sfx.impact('medium'); expect(made()).toBe(0);
    sound.sfx.impact('heavy'); const one = made(); expect(one).toBeGreaterThan(0);
    clockT += 0.02; sound.sfx.impact('decisive'); expect(made(), 'too soon after the last').toBe(one);
    fresh(1); sound.sfx.impact('decisive'); expect(made()).toBeGreaterThan(0);
  });
  it('what dies is heard for what it was: a bacterium\'s pluck, a virus\'s glassy tick above it, an infected cell\'s low sigh below', () => {
    const first = (family: 'bacterium' | 'virus' | 'cell') => { fresh(1); sound.sfx.pop(0, family); expect(made(), family).toBeGreaterThan(0); return pitches[0]; };
    const b = first('bacterium'), v = first('virus'), c = first('cell');
    expect(b).toBeGreaterThanOrEqual(500); expect(b).toBeLessThanOrEqual(660); expect(v).toBeGreaterThan(1000); expect(c).toBeLessThan(420);
    fresh(1); sound.sfx.pop(); expect(pitches[0], 'with nothing said it is the pluck it always was').toBeLessThanOrEqual(660);
  });
  it('energy gathered is a small bright tick, no more than three a second', () => {
    sound.sfx.energy(7); expect(pitches[0]).toBeGreaterThan(1500);
    fresh(2); for (let i = 0; i < 20; i++) { sound.sfx.energy(7); clockT += 0.05; } expect(pitches.length).toBeLessThanOrEqual(3); expect(pitches.length).toBeGreaterThan(0);
  });
  it('a vessel inflamed, severely inflamed and eased each has its own figure: lower when severe, rising when it eases', () => {
    sound.sfx.inflame('inflamed'); const mild = [...pitches]; fresh(); sound.sfx.inflame('severe'); const severe = [...pitches]; fresh(); sound.sfx.inflame('eased'); const eased = [...pitches];
    expect(mild.length).toBeGreaterThanOrEqual(2); expect(severe[0]).toBeLessThan(mild[0]); expect(eased[1]).toBeGreaterThan(eased[0]); expect(mild[1]).toBeLessThan(mild[0]);
  });
  it('the sounds that matter are ranked above the slight ones', () => {
    for (const k of ['hit', 'boss', 'bossDown', 'bossPhase', 'combo', 'inflame', 'alarm', 'lub', 'dub', 'beat'] as const) expect(sound.SOUND_RANK[k], k).toBe('grave');
    for (const k of ['fire', 'impact', 'energy'] as const) expect(sound.SOUND_RANK[k], k).toBe('slight');
    expect(sound.voiceFree(sound.VOICES.slight, 'slight')).toBe(false); expect(sound.voiceFree(sound.VOICES.slight, 'ordinary')).toBe(true);
    expect(sound.voiceFree(sound.VOICES.ordinary, 'ordinary')).toBe(false); expect(sound.voiceFree(sound.VOICES.ordinary, 'grave')).toBe(true); expect(sound.voiceFree(sound.VOICES.most, 'grave')).toBe(false);
  });
  it('in the thick of a wave the slight sounds give way first, then the ordinary; the organ\'s blow is still heard; and all come back', () => {
    const V = sound.VOICES;
    while (made() < V.slight) sound.sfx.hit();
    let n = made(); sound.sfx.fire('igm'); sound.sfx.energy(5); sound.sfx.impact('heavy'); expect(made(), 'no slight sound starts').toBe(n);
    sound.sfx.send('white'); expect(made(), 'an ordinary one still does').toBeGreaterThan(n);
    while (made() < V.ordinary) sound.sfx.hit();
    n = made(); sound.sfx.send('white'); sound.sfx.cellLost(); expect(made(), 'no ordinary sound starts').toBe(n);
    sound.sfx.hit(); expect(made(), 'a grave one does').toBeGreaterThan(n);
    for (let i = 0; i < 30; i++) sound.sfx.hit(); expect(made(), 'never more than the most').toBeLessThanOrEqual(V.most);
    fresh(4); sound.sfx.fire('igm'); expect(made(), 'once they have died away').toBeGreaterThan(0);
  });
  it('muted, nothing sounds; unmuted, it does again', () => {
    sound.setMuted(true); sound.sfx.fire('igm'); sound.sfx.pop(0, 'virus'); sound.sfx.impact('heavy'); sound.sfx.energy(3); sound.sfx.inflame('severe'); expect(made()).toBe(0);
    sound.setMuted(false); fresh(1); sound.sfx.pop(0, 'virus'); expect(made()).toBeGreaterThan(0);
  });
});
