// What the sound asks the browser for when an organ, a combination or a boss has a voice of its own (src/sound.ts
// playing src/figures.ts in the key of src/themes.ts): the right pitches at the right times in the right place between
// the two sides, a boss's call on the music's beat, the fanfares in the organ's key, and all of it within the budget
// of voices.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { comboFigure, attackFigure, bossCall, bossTurn, bossFall, type Cue } from '../src/figures';
import { THEMES, BOSS_VOICES, scaleOf, stepMidi, hzOf, tonicAbove, brightShift, tonicShift } from '../src/themes';
import type { BossType, OrganKind } from '../src/config';

const ids = Object.keys(THEMES) as OrganKind[], bosses = Object.keys(BOSS_VOICES) as BossType[];
const COMBOS = ['cascade', 'net', 'antiviral', 'degran', 'agglut'] as const, ATTACKS = ['superinfection', 'biofilm', 'pincer', 'stealth', 'outbreak'] as const;
const pc = (m: number) => ((m % 12) + 12) % 12;

// ── An audio that notes what is asked of it: every oscillator's first pitch, wave, start and stop; every burst of
// noise; and what each is wired to, so that where a sound is placed can be read off.
interface N { kind: string; out: unknown[]; [k: string]: unknown }
interface Param { value: number; to: number; setValueAtTime(v: number, t: number): void; exponentialRampToValueAtTime(v: number, t: number): void; linearRampToValueAtTime(v: number, t: number): void; setTargetAtTime(v: number, t: number, k: number): void }
let clock = 100, noPanner = false, panners = 0;
let oscs: { f: number; type: string; start: number; stop: number; node: N }[] = [], bursts: { start: number; node: N }[] = [], filters: N[] = [], bad: string[] = [];
const node = (kind: string, more: Record<string, unknown> = {}): N => { const n: N = { kind, out: [], connect(to: unknown) { n.out.push(to); return to; }, ...more }; return n; };
const param = (value = 0, first?: (v: number) => void): Param => {
  let said = false;
  const say = (v: number) => { if (!Number.isFinite(v)) bad.push(`not a number: ${v}`); if (!said) { said = true; first?.(v); } };
  const p = { to: value, setValueAtTime(v: number, t: number) { say(v); p.to = v; if (t < clock - 1e-6) bad.push('set in the past'); }, exponentialRampToValueAtTime(v: number) { if (!(v > 0)) bad.push(`ramps to ${v}`); p.to = v; }, linearRampToValueAtTime(v: number) { p.to = v; }, setTargetAtTime(v: number) { p.to = v; } } as unknown as Param;
  let held = value;
  Object.defineProperty(p, 'value', { get: () => held, set: (v: number) => { held = v; p.to = v; say(v); } });
  return p;
};
class Recording {
  state = 'running'; sampleRate = 8000; destination = node('destination');
  constructor() { if (noPanner) (this as unknown as { createStereoPanner: unknown }).createStereoPanner = undefined; }
  get currentTime() { return clock; }
  createOscillator() { const rec = { f: 0, type: 'sine', start: -1, stop: -1, node: null as unknown as N }; const n = node('osc', { frequency: param(0, (v) => { rec.f = v; }), start(t = clock) { rec.start = t; oscs.push(rec); }, stop(t: number) { rec.stop = t; } }); Object.defineProperty(n, 'type', { get: () => rec.type, set: (v: string) => { rec.type = v; } }); rec.node = n; return n; }
  createGain() { return node('gain', { gain: param(1) }); }
  createBiquadFilter() { const f = node('filter', { type: 'lowpass', frequency: param(350), Q: param(1) }); filters.push(f); return f; }
  createBufferSource() { const n = node('noise', { buffer: null, loop: false, loopEnd: 0, start(t = clock) { bursts.push({ start: t, node: n }); }, stop() { /* ended */ } }); return n; }
  createBuffer(_channels: number, n: number) { return { getChannelData: () => new Float32Array(n) }; }
  createStereoPanner() { panners++; return node('panner', { pan: param(0) }); }
  createDynamicsCompressor() { return node('limiter', { threshold: param(), knee: param(), ratio: param(), attack: param(), release: param() }); }
  createConvolver() { return node('room', { buffer: null }); }
  resume() { return Promise.resolve(); }
  suspend() { return Promise.resolve(); }
}
/** Where a sound is placed: the pan of the first placing node it runs through on its way out (0: none, the middle). */
function panOf(n: N, seen = new Set<unknown>()): number {
  for (const to of n.out) {
    if (!to || typeof to !== 'object' || seen.has(to) || !('out' in to)) continue;
    seen.add(to);
    const next = to as N;
    if (next.kind === 'panner') return (next.pan as Param).value;
    const found = panOf(next, seen); if (found) return found;
  }
  return 0;
}
const near = (a: number, b: number, rel = 0.004) => Math.abs(a / b - 1) < rel;
const made = () => oscs.length + bursts.length;

describe('The sounds an organ, a combination and a boss call their own', () => {
  let sound: typeof import('../src/sound');
  const fresh = (later = 5) => { clock += later; oscs = []; bursts = []; };
  const start = async () => { vi.resetModules(); vi.stubGlobal('AudioContext', Recording); sound = await import('../src/sound'); sound.unlockAudio(); sound.setMuted(false); fresh(); };
  beforeEach(async () => { clock = 100; noPanner = false; panners = 0; filters = []; bad = []; await start(); });
  afterEach(() => { expect(bad, 'nothing asked of the audio that it cannot do').toEqual([]); vi.unstubAllGlobals(); });
  /** Every cue of a figure was asked for: each note and tone as an oscillator of its pitch starting on its time, each
   *  breath of noise as a burst on its time, each placed where the cue says. */
  const plays = (f: Cue[], t0: number, what: string) => {
    expect(f.length, what).toBeGreaterThan(0);
    for (const c of f) {
      // (at the nearest of the places a sound can be heard from)
      const placed = (n: N) => Math.abs(panOf(n) - sound.placeOf(c.pan) * sound.PAN) < 1e-9;
      if (c.kind === 'noise') { expect(bursts.some((b) => Math.abs(b.start - (t0 + c.at)) < 1e-6 && placed(b.node)), `${what}: noise at ${c.at} to ${c.pan}`).toBe(true); continue; }
      const hz = c.kind === 'note' ? hzOf(c.midi!) : c.freq!;
      expect(oscs.some((o) => near(o.f, hz) && Math.abs(o.start - (t0 + c.at)) < 1e-6 && placed(o.node)), `${what}: ${c.kind} of ${hz.toFixed(1)} Hz at ${c.at} to ${c.pan}`).toBe(true);
    }
  };

  it('a kill is plucked on one of the organ\'s own notes, in the register of what died, and a streak climbs the organ\'s scale', () => {
    for (const id of ids) {
      sound.setSoundTheme(id);
      for (const [fam, lo, hi] of [['bacterium', 500, 660], ['virus', 1200, 1600], ['cell', 290, 370]] as const) for (let i = 0; i < 6; i++) {
        fresh(1); sound.sfx.pop(0, fam);
        const f = oscs[0].f, m = 69 + 12 * Math.log2(f / 440);
        expect(f, `${id} ${fam}`).toBeGreaterThanOrEqual(lo - 0.01); expect(f, `${id} ${fam}`).toBeLessThanOrEqual(hi + 0.01);
        expect(Math.abs(m - Math.round(m)), 'a note, not a pitch at random').toBeLessThan(1e-6);
        expect(scaleOf(THEMES[id]).includes(pc(Math.round(m) - THEMES[id].tonic)), `${id} ${fam} ${f}`).toBe(true);
      }
    }
    sound.setSoundTheme('heart');
    for (let i = 0; i < 12; i++) { fresh(1); sound.sfx.pop(21, 'bacterium'); expect(oscs[0].f, 'a long streak: an octave up').toBeGreaterThanOrEqual(1000 - 0.01); expect(oscs[0].f).toBeLessThanOrEqual(1320 + 0.01); }
  });
  it('what happens on the map is heard where it happened: at its left edge from the left, in the middle from the middle, and never further than the side', () => {
    sound.heardAt(-1, () => sound.sfx.pop(0, 'bacterium'));
    expect(panOf(oscs[0].node)).toBeCloseTo(-sound.PAN, 9); expect(panOf(bursts[0].node)).toBeCloseTo(-sound.PAN, 9);
    fresh(1); sound.heardAt(0.5, () => sound.sfx.mastBoom()); for (const o of oscs) expect(panOf(o.node)).toBeCloseTo(0.5 * sound.PAN, 9); for (const b of bursts) expect(panOf(b.node)).toBeCloseTo(0.5 * sound.PAN, 9);
    fresh(1); sound.heardAt(0, () => sound.sfx.pop(0, 'cell')); expect(panOf(oscs[0].node)).toBe(0);
    fresh(1); sound.heardAt(7, () => sound.sfx.pop(0, 'cell')); expect(panOf(oscs[0].node)).toBeCloseTo(sound.PAN, 9);
    fresh(1); sound.heardAt(Number.NaN, () => sound.sfx.pop(0, 'cell')); expect(panOf(oscs[0].node), 'nowhere said: the middle').toBe(0);
    fresh(1); sound.heardAt(-1, () => sound.sfx.interrupt()); sound.sfx.cellLost(); expect(panOf(oscs[0].node)).toBeCloseTo(-sound.PAN, 9); expect(panOf(oscs[oscs.length - 1].node), 'and what is made after it is in the middle again').toBe(0);
    expect(sound.PAN).toBeGreaterThan(0.3); expect(sound.PAN, 'never all in one ear').toBeLessThanOrEqual(0.7);
  });
  it('the places a sound is heard from are few (sixteen on either side of the middle), each one node of the audio made once and kept, so that a long fight does not make a node for every sound', () => {
    // a hundred shots from one place: one placing node
    for (let i = 0; i < 100; i++) { fresh(0.5); sound.heardAt(0.4, () => sound.sfx.fire('igm')); }
    expect(panners, 'one place, one node').toBe(1);
    // two thousand kills all over the map: no more nodes than there are places
    for (let i = 0; i < 2000; i++) { fresh(0.11); sound.heardAt(Math.sin(i), () => sound.sfx.pop(0, 'bacterium')); }
    expect(oscs.length, 'the last of them was played').toBe(1); expect(panners).toBeGreaterThan(8); expect(panners, 'a node a place, not a node a sound').toBeLessThanOrEqual(32);
    // a place is the nearest of them: within a thirty-second of where it happened; the middle is the middle, and the edges the edges
    for (const x of [-1, -0.51, -0.03, 0.02, 0.2, 0.77, 1]) expect(Math.abs(sound.placeOf(x) - x), `${x}`).toBeLessThanOrEqual(1 / 32 + 1e-12);
    expect(sound.placeOf(0.01)).toBe(0); expect(sound.placeOf(-3)).toBe(-1); expect(sound.placeOf(7)).toBe(1); expect(sound.placeOf(Number.NaN)).toBe(0);
    // a figure of many notes in one place asks for no node of its own either
    fresh(5); const before = panners; sound.sfx.combo('cascade', 5, 0.4); sound.sfx.bossDown('colony', -0.7); expect(made()).toBeGreaterThan(8); expect(panners).toBe(before);
    // and a place already made is used again as it is
    fresh(5); const now = panners; sound.heardAt(0.4, () => sound.sfx.pop(0, 'cell')); expect(panners).toBe(now); expect(panOf(oscs[0].node)).toBeCloseTo(0.375 * sound.PAN, 9);
  });
  it('a browser with no way to place a sound plays everything in the middle, and nothing is lost', async () => {
    noPanner = true; await start();
    sound.heardAt(-1, () => sound.sfx.pop(0, 'bacterium')); expect(oscs.length).toBe(1); expect(panOf(oscs[0].node)).toBe(0);
    fresh(); const t0 = clock; sound.sfx.combo('antiviral', 4, 0.5);
    const f = comboFigure('antiviral', THEMES.heart, 4, 0.5); for (const c of f) if (c.kind === 'note') expect(oscs.some((o) => near(o.f, hzOf(c.midi!)) && Math.abs(o.start - (t0 + c.at)) < 1e-6)).toBe(true);
    for (const o of oscs) expect(panOf(o.node)).toBe(0);
  });

  it('each immune combination is heard as its figure: in the organ\'s key, where it happened, for how many it caught', () => {
    for (const id of ['heart', 'kidney', 'eye'] as const) { sound.setSoundTheme(id); for (const k of COMBOS) { fresh(); const t0 = clock; sound.sfx.combo(k, 4, -0.5); plays(comboFigure(k, THEMES[id], 4, -0.5), t0, `${id} ${k}`); } }
  });
  it('a combination said without how many or where still sounds, and one the game does not know makes nothing', () => {
    const t0 = clock; sound.sfx.combo('cascade'); plays(comboFigure('cascade', THEMES.heart, 1, 0), t0, 'cascade');
    fresh(); sound.sfx.combo('nonsense'); sound.sfx.atkCombo('nothing'); expect(made()).toBe(0);
  });
  it('the same combination going off again within four tenths of a second is one figure, not two; another kind is heard, and so is the same one later', () => {
    sound.sfx.combo('cascade', 2, 0); const n = made(); clock += 0.2; sound.sfx.combo('cascade', 5, 0); expect(made()).toBe(n);
    sound.sfx.combo('net', 1, 0); const m = made(); expect(m).toBeGreaterThan(n);
    clock += 0.45; sound.sfx.combo('cascade', 2, 0); expect(made()).toBeGreaterThan(m);
  });
  it('each of the infection\'s combinations is heard in a duel as its figure, and is one of the sounds that matter', () => {
    for (const id of ['heart', 'skin'] as const) { sound.setSoundTheme(id); for (const k of ATTACKS) { fresh(); const t0 = clock; sound.sfx.atkCombo(k, 3, 0.25); plays(attackFigure(k, THEMES[id], 3, 0.25), t0, `${id} ${k}`); } }
    expect(sound.SOUND_RANK.atkCombo).toBe('grave');
  });

  it('a boss comes in on the two drum strokes every boss has, and then its own call, in the organ\'s key, on the second stroke', () => {
    expect(sound.BOSS_CALL_AFTER).toBe(0.32);
    for (const id of ['heart', 'spleen'] as const) for (const b of bosses) {
      sound.setSoundTheme(id); fresh(8); const t0 = clock; sound.sfx.boss(b);
      expect(oscs.filter((o) => o.f === 62 || o.f === 58).map((o) => [o.f, +(o.start - t0).toFixed(3)]), `${id} ${b}`).toEqual([[62, 0], [58, 0.32]]);
      plays(bossCall(b, THEMES[id]), t0 + sound.BOSS_CALL_AFTER, `${id} ${b}`);
      expect(oscs.some((o) => o.type === 'sawtooth' && near(o.f, hzOf(tonicAbove(THEMES[id], 40))) && o.start < t0 + 0.1), 'a low horn swells into it on the organ\'s tonic').toBe(true);
    }
  });
  it('a boss the sound does not know still has the horn every boss had', () => {
    sound.sfx.boss(); expect(oscs.filter((o) => o.type === 'sawtooth').map((o) => Math.round(o.f))).toEqual([98, 99, 147, 148, 93, 93]); expect(oscs.filter((o) => o.f === 62 || o.f === 58).length).toBe(2);
    fresh(); sound.sfx.boss('somebody'); expect(oscs.some((o) => near(o.f, 98))).toBe(true);
  });
  it('with the music playing, the call waits for the music\'s next beat, where the boss\'s own music begins under it; the drum does not wait', () => {
    vi.useFakeTimers();
    try {
      const run = (seconds: number) => { for (let i = 0; i < Math.round(seconds * 10); i++) { clock += 0.1; vi.advanceTimersByTime(100); } };
      for (const wait of [2.3, 0.4, 1.1]) {
        sound.setMusicBoss(null); sound.setMusicMood('wave'); run(wait + 2); oscs = []; bursts = [];
        const t0 = clock; sound.setMusicBoss('colony'); sound.setMusicMood('boss'); sound.sfx.boss('colony'); run(2);
        // the call's first note is the colony's horn, a sawtooth on the A below middle C; the boss's music begins on the colony's own drum, a sine on a low A, which the heart's wave never has
        const call = oscs.filter((o) => o.type === 'sawtooth' && near(o.f, 220)).map((o) => o.start).sort((a, b) => a - b)[0];
        const music = oscs.filter((o) => o.type === 'sine' && near(o.f, 55)).map((o) => o.start).sort((a, b) => a - b)[0];
        expect(call, `after ${wait} s`).toBeGreaterThan(t0); expect(call - t0).toBeLessThanOrEqual(0.35 + 60 / 92 + 0.11); expect(call).toBeCloseTo(music, 6);
        expect(oscs.filter((o) => o.f === 62).map((o) => o.start)[0]).toBeCloseTo(t0, 6);
      }
    } finally { vi.useRealTimers(); }
  });
  it('a boss turning to its second form growls as every boss does and says its call again, quicker and higher; falling, it breaks up in its family\'s way and the organ\'s bells are left', () => {
    expect(sound.BOSS_TURN_AFTER).toBe(0.2);
    for (const b of ['flu', 'granuloma', 'storm', 'plasmodium', 'colony'] as const) {
      sound.setSoundTheme('lungs'); fresh(6); let t0 = clock; sound.sfx.bossPhase(b, 0.4);
      expect(oscs.some((o) => o.f === 70 && o.type === 'sawtooth'), 'the growl').toBe(true); plays(bossTurn(b, THEMES.lungs, 0.4), t0 + sound.BOSS_TURN_AFTER, `${b} turns`);
      fresh(6); t0 = clock; sound.sfx.bossDown(b, -0.4);
      expect(oscs.some((o) => o.f === 90), 'the rumble').toBe(true); plays(bossFall(b, THEMES.lungs, -0.4), t0, `${b} falls`);
    }
    fresh(6); sound.sfx.bossPhase(); expect(oscs.map((o) => o.f), 'a boss unnamed: the growl alone').toEqual([70]);
    fresh(6); sound.sfx.bossDown(); expect(oscs.map((o) => o.f), 'a boss unnamed: the rumble alone').toEqual([90]);
  });

  it('the fanfares move to the organ\'s key, each keeping its shape: what the heart plays in C the liver plays in G', () => {
    const take = (f: () => void) => { fresh(6); f(); return oscs.map((o) => o.f); };
    const S = () => sound.sfx;
    const fan: [string, () => void][] = [['win', () => S().win()], ['lose', () => S().lose()], ['waveClear', () => S().waveClear()], ['recover', () => S().recover()], ['announce', () => S().announce()], ['evolveMax', () => S().evolveMax()], ['inflamed', () => S().inflame('inflamed')], ['severe', () => S().inflame('severe')], ['eased', () => S().inflame('eased')]];
    sound.setSoundTheme('heart'); const heart = fan.map(([, f]) => take(f));
    expect(heart[0], 'the heart\'s are as they always were').toEqual([523, 659, 784, 1047]); expect(heart[1]).toEqual([392, 349, 311, 262]); expect(heart[6]).toEqual([294, 262]);
    for (const id of ids) {
      sound.setSoundTheme(id); const k = Math.pow(2, brightShift(THEMES[id]) / 12);
      fan.forEach(([name, f], i) => { const got = take(f); expect(got.length, `${id} ${name}`).toBe(heart[i].length); got.forEach((x, j) => expect(x, `${id} ${name}`).toBeCloseTo(heart[i][j] * k, 6)); });
    }
    sound.setSoundTheme('liver'); expect(take(() => S().win()).map(Math.round)).toEqual([392, 494, 587, 784]);
    sound.setSoundTheme('nowhere'); expect(take(() => S().win()), 'an organ the sound does not know: the heart\'s').toEqual([523, 659, 784, 1047]);
  });
  it('a cell\'s sacrifice, the energy gathered and a wave\'s drums and rising horn stand on the organ\'s tonic, and a level gained climbs its scale', () => {
    for (const id of ids) {
      sound.setSoundTheme(id); const t = THEMES[id], k = Math.pow(2, tonicShift(t) / 12);
      const close = (got: number[], want: number[], what: string) => { expect(got.length, what).toBe(want.length); got.forEach((x, i) => expect(x, what).toBeCloseTo(want[i], 6)); };
      fresh(6); sound.sfx.sacrifice(); close(oscs.map((o) => o.f), [880 * k, 1320 * k, 1760 * k], `${id} sacrifice`);
      fresh(6); sound.sfx.wave(); close(oscs.filter((o) => o.type === 'sine').map((o) => o.f), [82 * k, 82 * k], `${id} wave drums`); close(oscs.filter((o) => o.type === 'sawtooth').map((o) => o.f), [220 * k, 220 * 1.006 * k, 330 * k, 330 * 1.006 * k], `${id} wave horn`);
      fresh(6); sound.sfx.levelUp(); close(oscs.map((o) => o.f), [4, 7, 10].map((n) => hzOf(stepMidi(t, n) + 12)), `${id} level`);
      fresh(6); sound.sfx.energy(0); expect(Math.abs(oscs[0].f / hzOf(tonicAbove(t, 91)) - 1), `${id} energy`).toBeLessThan(0.031);
    }
  });
  it('the rush of blood under everything is the organ\'s too: brighter and fuller in the kidney, thin in the eye, and the heart\'s as it always was', () => {
    const lp = filters.find((f) => (f.frequency as Param).value === sound.AMBIENCE.cutoff && (f.Q as Param).value === 0.7)!, gain = lp.out[0] as N;
    const bed = () => ({ cutoff: (lp.frequency as Param).to, level: (gain.gain as Param).to });
    sound.setSoundTheme('heart'); sound.setAmbience(1, 70); expect(bed().cutoff).toBe(170); expect(bed().level).toBeCloseTo(sound.AMBIENCE.base, 12);
    sound.setSoundTheme('kidney'); expect(bed().cutoff, 'at once, as the organ changes').toBe(300); expect(bed().level).toBeCloseTo(sound.AMBIENCE.base * 1.15, 12);
    sound.setSoundTheme('eye'); sound.setAmbience(0.5, 60); expect(bed().cutoff).toBe(190); expect(bed().level).toBeCloseTo(sound.AMBIENCE.base * 0.5 * 0.5, 12);
  });

  it('a sound placed to one side is as strong as the same sound in the middle: placing shares a sound between the two sides so that together they carry half of what it was (3 dB less), and one gain after the placing nodes gives that back', () => {
    const after = (n: N) => n.out[0] as N;
    sound.sfx.levelUp(); const bus = after(after(oscs[0].node));   // in the middle: the oscillator, its own gain, the sound effects' bus
    expect(bus.kind).toBe('gain');
    fresh(); sound.heardAt(0.5, () => sound.sfx.levelUp());
    const placer = after(after(oscs[0].node)), lift = after(placer);
    expect(placer.kind).toBe('panner');
    expect(lift.kind, 'one gain after the placing node').toBe('gain'); expect(lift, 'not the bus itself').not.toBe(bus);
    expect((lift.gain as Param).value, 'the 3 dB placing takes').toBeCloseTo(Math.SQRT2, 9);
    expect(after(lift), 'into what the unplaced sounds go into').toBe(bus);
    // one such gain for all the places, and a figure's notes go through it as a single sound does
    fresh(); sound.heardAt(-1, () => sound.sfx.levelUp()); expect(after(after(after(oscs[0].node)))).toBe(lift);
    fresh(); sound.sfx.combo('antiviral', 4, 0.8);
    const placers = new Set<N>(); const walk = (n: N, seen = new Set<N>()) => { for (const to of n.out as N[]) { if (!to || typeof to !== 'object' || !('out' in to) || seen.has(to)) continue; seen.add(to); if (to.kind === 'panner') placers.add(to); else walk(to, seen); } };
    for (const o of oscs) walk(o.node);
    expect(placers.size, 'the figure was placed').toBeGreaterThan(0);
    for (const p of placers) expect(after(p)).toBe(lift);
  });
  it('two of a wave\'s bosses turning, or falling, in the same moment are heard as one, as two of one combination are; a moment later the next is heard, and another kind of boss is not held back', () => {
    for (const [name, go] of [['turn', () => sound.sfx.bossPhase('hiv', 0.3)], ['fall', () => sound.sfx.bossDown('hiv', -0.3)]] as const) {
      fresh(6); go(); const one = made(); expect(one, name).toBeGreaterThan(2);
      go(); expect(made(), `${name}: a second at once`).toBe(one);
      clock += 0.2; go(); expect(made(), `${name}: a third while the first has hardly begun`).toBe(one);
      clock += 0.41; go(); expect(made(), `${name}: one that comes after`).toBeGreaterThan(one);
    }
    fresh(6); sound.sfx.bossDown('hiv', 0); const n = made(); sound.sfx.bossDown('flu', 0); expect(made(), 'another kind').toBeGreaterThan(n);
    fresh(6); sound.sfx.bossPhase('hiv', 0); const m = made(); sound.sfx.bossDown('hiv', 0); expect(made(), 'a fall is not held back by a turn').toBeGreaterThan(m);
  });
  it('a figure\'s later sounds hold no voice before they start: a shot fired as a boss arrives is still heard', () => {
    sound.sfx.boss('plague'); const n = made(); sound.sfx.fire('igm'); expect(made(), 'the shot').toBe(n + 1);
  });
  it('however much happens at once, what sounds together stays within what a phone can play', () => {
    for (let round = 0; round < 3; round++) { for (const b of bosses) { sound.sfx.boss(b); sound.sfx.bossDown(b, 0); sound.sfx.bossPhase(b, 0); } for (const k of COMBOS) sound.sfx.combo(k, 9, 0); for (const k of ATTACKS) sound.sfx.atkCombo(k, 9, 0); clock += 0.41; }
    const times = oscs.map((o) => o.start), most = Math.max(...times.map((at) => oscs.filter((o) => o.start <= at && at < o.stop).length));
    expect(most, 'oscillators sounding at once (a voice is one to three of them; a whine alone is four)').toBeLessThanOrEqual(sound.VOICES.most * 3);
    expect(oscs.length, 'and it did sound').toBeGreaterThan(40);
  });
  it('muted, none of it sounds', () => {
    sound.setMuted(true); sound.sfx.combo('degran', 3, 0); sound.sfx.atkCombo('pincer', 1, 0); sound.sfx.boss('colony'); sound.sfx.bossDown('colony', 0); sound.sfx.bossPhase('colony', 0); sound.heardAt(0.5, () => sound.sfx.pop(0, 'virus'));
    expect(made()).toBe(0);
  });
});
