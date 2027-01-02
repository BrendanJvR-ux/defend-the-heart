// Sound, made on the fly with the Web Audio API (no sound files), in a small shared room reverb behind a gentle
// limiter: soft plucks for
// kills, a thud when the organ is hit, a chime when a white cell gives its life, a drum and brass horn for a boss, a heartbeat
// that quickens as the organ weakens, a few notes for winning and losing, and background music (music.ts). Silent until the player
// has touched the page (browsers require it), and mutable with the HUD button or M.
//
// Every organ has a key of its own (themes.ts), and the sounds keep to it: a kill is plucked on one of the organ's
// notes, the fanfares move to its key, each immune combination and each of the infection's plays a figure of its own
// in it (figures.ts), and each boss arrives on its own call, which the music then takes up. What happens on the map
// is heard where it happened, a little to the left or the right.

import { keepText, keptText } from './store';
import { Music, playNote, type Mood } from './music';
import { HOME, themeOf, bossVoiceOf, hzOf, stepMidi, tonicAbove, brightShift, tonicShift, type BossVoice, type Theme } from './themes';
import { killNote, comboFigure, attackFigure, bossCall, bossTurn, bossFall, isCombo, isAttackCombo, type Cue } from './figures';
import type { BossType } from './config';

let ac: AudioContext | null = null;
let master: GainNode | null = null;
let muted = keptText('dth-sound') === 'off';
/** The master volume (Settings, 0 to 1), over everything; the Sound button's mute is apart from it. */
let masterGain = 1;
const MASTER = 0.4;
let music: Music | null = null, musicMood: Mood = 'off', musicGain = 1;
/** The organ whose key the sounds and the music keep (the heart's until the game says otherwise), and the boss on the
 *  map, if it has a voice. */
let theme: Theme = HOME, musicBoss: BossVoice | null = null;
/** The organ being played (its id; anything else: the heart): its music, its key for the sounds, its rush of blood. */
export function setSoundTheme(id?: string) {
  const t = themeOf(id);
  if (t === theme) return;
  theme = t;
  music?.setTheme(t);
  setAmbience(bedWant.level, bedWant.bpm);
}
/** The boss on the map (its kind; none, or one with no voice: null): the music plays its drums and its call. */
export function setMusicBoss(type?: string | null) {
  musicBoss = bossVoiceOf(type ?? undefined);
  music?.setBoss(musicBoss);
}
/** How far the fanfares written in C (a win, a wave cleared) move for the organ, and those that stand on A, as a
 *  ratio of pitch: 1 for the heart, whose sounds are as they always were. */
const bright = () => Math.pow(2, brightShift(theme) / 12), home = () => Math.pow(2, tonicShift(theme) / 12);
/** Three volumes under the master (Settings' sliders, 0 to 1): the music, the sound effects (the alarm with them), and
 *  the ambience: the heartbeat and the bed of blood flow under everything. The heartbeat and the alarm also keep
 *  their own On, Quiet or Off. */
export type FxLevel = 'on' | 'quiet' | 'off';
export const FX_GAIN: Record<FxLevel, number> = { on: 1, quiet: 0.45, off: 0 };
let sfxBus: GainNode | null = null, beatBus: GainNode | null = null, alarmBus: GainNode | null = null, ambientBus: GainNode | null = null;
let sfxGain = 1, ambientGain = 1, beatLevel: FxLevel = 'on', alarmLevel: FxLevel = 'on';
const clamp01 = (x: number) => (Number.isFinite(x) ? Math.max(0, Math.min(1, x)) : 1);
/** How loud the sound effects are (0 to 1), and the heartbeat and the alarm each On, Quiet or Off. */
export function setFxLevels(fx: number | FxLevel, beat: FxLevel, alarm: FxLevel = alarmLevel) {
  sfxGain = typeof fx === 'number' ? clamp01(fx) : FX_GAIN[fx]; beatLevel = beat; alarmLevel = alarm;
  if (ac && sfxBus && beatBus && alarmBus) { sfxBus.gain.setTargetAtTime(sfxGain, ac.currentTime, 0.05); beatBus.gain.setTargetAtTime(FX_GAIN[beat], ac.currentTime, 0.05); alarmBus.gain.setTargetAtTime(FX_GAIN[alarm] * sfxGain, ac.currentTime, 0.05); }
}
/** How loud the ambience is (0 to 1): the heartbeat and the blood-flow bed. */
export function setAmbientVolume(v: number) {
  ambientGain = clamp01(v);
  if (ac && ambientBus) ambientBus.gain.setTargetAtTime(ambientGain, ac.currentTime, 0.1);
}

// ── The ambience: a low bed of blood flow, swelling with each beat of the organ ──
let bed: { gain: GainNode; depth: GainNode; lfo: OscillatorNode; lp: BiquadFilterNode } | null = null, bedWant = { level: 0, bpm: 66 };
/** How much of it is wanted (0 silent, 1 a wave), and the organ's beats a minute it pulses with. Each organ has its
 *  own: how bright the rush is and how much of it there is (a kidney's full and bright, an eye's thin). */
export function setAmbience(level: number, bpm: number) {
  bedWant = { level: clamp01(level), bpm: bpm > 0 ? bpm : 0 };
  if (!ac || !bed) return;
  const t = ac.currentTime, lv = (muted ? 0 : bedWant.level) * theme.bed.level;
  bed.gain.gain.setTargetAtTime(AMBIENCE.base * lv, t, 0.8);
  bed.depth.gain.setTargetAtTime(bedWant.bpm ? AMBIENCE.swell * lv : 0, t, 0.8);
  bed.lp.frequency.setTargetAtTime(theme.bed.cutoff, t, 0.8);
  if (bedWant.bpm) bed.lfo.frequency.setTargetAtTime(Math.max(0.4, Math.min(3.5, bedWant.bpm / 60)), t, 0.6);
}
/** The bed's loudness, and how far each beat swells it (both at full ambience volume). */
export const AMBIENCE = { base: 0.16, swell: 0.1, cutoff: 170 };
function makeBed(a: AudioContext, to: AudioNode) {
  // four seconds of brown noise, looped: a low rush, like blood heard through a stethoscope
  const len = Math.floor(a.sampleRate * 4), buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.5; }
  // (cross-fade the loop's ends so it does not click)
  const fade = Math.floor(a.sampleRate * 0.05);
  for (let i = 0; i < fade; i++) { const k = i / fade; d[i] = d[i] * k + d[len - fade + i] * (1 - k); }
  const src = a.createBufferSource(); src.buffer = buf; src.loop = true; src.loopEnd = (len - fade) / a.sampleRate;
  const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = AMBIENCE.cutoff; lp.Q.value = 0.7;
  const gain = a.createGain(); gain.gain.value = 0;
  const lfo = a.createOscillator(); lfo.frequency.value = 1.1;
  const depth = a.createGain(); depth.gain.value = 0;
  lfo.connect(depth); depth.connect(gain.gain);
  src.connect(lp); lp.connect(gain); gain.connect(to);
  src.start(); lfo.start();
  return { gain, depth, lfo, lp };
}

/** How much of the effects and the music is sent into the room, and how long the room rings (seconds). */
export const ROOM = { sfx: 0.22, music: 0.3, length: 1.6, decay: 3.2 };
let room: AudioNode | null = null;
/** A short room reverb made on the fly: a convolver whose impulse is two channels of noise dying away, softened (each
 *  sample half the last's), so the tail is warm rather than hissy. Null where the browser can't make one. */
function makeRoom(a: AudioContext, to: AudioNode): AudioNode | null {
  try {
    const n = Math.floor(a.sampleRate * ROOM.length), buf = a.createBuffer(2, n, a.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c); let prev = 0;
      for (let i = 0; i < n; i++) { const white = Math.random() * 2 - 1; prev = prev * 0.55 + white * 0.45; d[i] = prev * Math.pow(1 - i / n, ROOM.decay); }
    }
    const conv = a.createConvolver(); conv.buffer = buf;
    const back = a.createGain(); back.gain.value = 0.8; conv.connect(back); back.connect(to);
    return conv;
  } catch { return null; }
}

/** Start the audio, or bring it back after a phone call or the like (call from a user gesture). */
export function unlockAudio() {
  if (!ac) makeAudio();
  if (ac && ac.state !== 'running') Promise.resolve(ac.resume()).catch(() => undefined); // (refused: the next touch asks again)
}
function makeAudio() {
  // (older Safari has only the prefixed constructor; a browser with neither plays silently)
  const Ctx = typeof AudioContext !== 'undefined' ? AudioContext : (globalThis as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return;
  try { ac = new Ctx(); } catch { return; /* audio not allowed here: the game plays silently */ }
  master = ac.createGain(); master.gain.value = muted ? 0 : MASTER * masterGain;
  // a gentle limiter last, so a busy moment (a boss falling amid a combination) swells rather than clips
  let out: AudioNode = ac.destination;
  try {
    const lim = ac.createDynamicsCompressor();
    lim.threshold.value = -16; lim.knee.value = 10; lim.ratio.value = 4; lim.attack.value = 0.004; lim.release.value = 0.25;
    lim.connect(ac.destination); out = lim;
  } catch { /* no compressor here: straight out */ }
  master.connect(out);
  // a small room: the effects and the music each send a little into a short, soft reverb, so they sit in one space
  // instead of sounding dry and apart (the heartbeat and the alarm stay dry and close)
  room = makeRoom(ac, master);
  sfxBus = ac.createGain(); sfxBus.gain.value = sfxGain; sfxBus.connect(master);
  if (room) { const send = ac.createGain(); send.gain.value = ROOM.sfx; sfxBus.connect(send); send.connect(room); }
  ambientBus = ac.createGain(); ambientBus.gain.value = ambientGain; ambientBus.connect(master);
  beatBus = ac.createGain(); beatBus.gain.value = FX_GAIN[beatLevel]; beatBus.connect(ambientBus);
  alarmBus = ac.createGain(); alarmBus.gain.value = FX_GAIN[alarmLevel] * sfxGain; alarmBus.connect(master);
  try { bed = makeBed(ac, ambientBus); setAmbience(bedWant.level, bedWant.bpm); } catch { bed = null; /* no ambience here */ }
  let musicOut: AudioNode = master;
  if (room) { musicOut = ac.createGain(); musicOut.connect(master); const send = ac.createGain(); send.gain.value = ROOM.music; musicOut.connect(send); send.connect(room); }
  music = new Music(ac, musicOut, musicGain);
  music.setTheme(theme); music.setBoss(musicBoss);
  music.setMood(musicGain === 0 ? 'off' : musicMood);
}

/** Start the sound with the player's first touch, click or key anywhere on the page, and bring it back with the next one.
 *  (A mouse consents as its button goes down, a finger only as it lifts: Safari on an iPhone starts nothing before.) */
export function soundOnTouch(page: EventTarget) {
  for (const e of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) page.addEventListener(e, unlockAudio, { capture: true });
}

/** The music's mood, as the game stands (it starts once the audio is unlocked). */
export function setMusicMood(mood: Mood) {
  musicMood = mood;
  music?.setMood(musicGain === 0 || muted ? 'off' : mood);
}
/** The pressure on the defence (0 to 1), for the music to follow. */
export function setMusicPressure(p: number) { music?.setPressure(p); }
/** How loud the music is (Settings' volume, 0 to 1; 0 stops it). */
export function setMusicLevel(gain: number) {
  musicGain = clamp01(gain);
  music?.setLevel(musicGain);
  music?.setMood(musicGain === 0 || muted ? 'off' : musicMood);
}

/** How loud everything is (Settings' master volume, 0 to 1). */
export function setMasterLevel(gain: number) {
  masterGain = clamp01(gain);
  if (master && ac && !muted) master.gain.setTargetAtTime(MASTER * masterGain, ac.currentTime, 0.05);
}
/** The page was hidden or shown again (another tab, a minimised window): no sound while nobody can see the game,
 *  and it comes back as it was. */
export function setAudioHidden(hidden: boolean) {
  if (!ac) return;
  try { void (hidden ? ac.suspend() : ac.resume()); } catch { /* this browser will not: the game is paused anyway */ }
}
/** A little chance in a sound's pitch, so the same event never sounds stamped out (a semitone or so either way). */
const vary = (f: number, by = 0.06) => f * (1 - by + Math.random() * by * 2);
export const isMuted = () => muted;
export function setMuted(m: boolean) {
  muted = m;
  keepText('dth-sound', m ? 'off' : 'on');
  if (master && ac) master.gain.setTargetAtTime(m ? 0 : MASTER * masterGain, ac.currentTime, 0.05);
  music?.setMood(musicGain === 0 || m ? 'off' : musicMood); // muted, the music stops scheduling notes too
  setAmbience(bedWant.level, bedWant.bpm);
}

// ── How many sounds at once ──
/** Voices sounding at once: the most in all, and how many there may already be for an ordinary sound (a kill, a cell
 *  sent) or a slight one (a shot, a blow landing, energy gathered) still to start. In the thick of a wave the slight
 *  sounds give way first, then the ordinary, and the ones that matter (the organ struck, a boss, a combination, a
 *  vessel inflamed, the heartbeat and the alarm) are always heard. Behind them all the limiter keeps a loud moment
 *  from clipping. */
export const VOICES = { most: 32, ordinary: 22, slight: 12 };
export type Rank = 'slight' | 'ordinary' | 'grave';
/** May a sound of this rank start while `sounding` voices are already going? */
export const voiceFree = (sounding: number, r: Rank): boolean => sounding < (r === 'grave' ? VOICES.most : r === 'ordinary' ? VOICES.ordinary : VOICES.slight);
/** Each voice sounding or still to sound: from when to when (the audio's own clock); and the rank of the sound
 *  being made. */
const voices: { from: number; until: number }[] = [];
let rank: Rank = 'ordinary';
/** A voice about to start, within this many seconds, counts as sounding already. */
const VOICE_LEAD = 0.1;
/** Take a voice from `from` (now, if nothing is said) until `until`, if one of the present rank may start then: what
 *  counts is how many are sounding as it starts, so the later notes of a long figure (a boss's call) hold no voice
 *  before their time, and a shot fired meanwhile is still heard. */
function voice(until: number, from = ac!.currentTime): boolean {
  const now = ac!.currentTime;
  for (let i = voices.length - 1; i >= 0; i--) if (voices[i].until <= now) voices.splice(i, 1);
  let sounding = 0;
  for (const v of voices) if (v.from - VOICE_LEAD <= from && from < v.until) sounding++;
  if (!voiceFree(sounding, rank)) return false;
  voices.push({ from, until }); return true;
}

// ── Where a sound is heard ──
/** How far to either side the sounds of the map are placed (1 would be one speaker alone). */
export const PAN = 0.6;
/** How many places to either side of the middle a sound can be heard from: few enough that each is one node of the
 *  audio, made once and kept (a node for every sound is more than a phone should be asked for in a long fight), and
 *  close enough together that no ear tells a sound from its neighbour's place. */
const PLACES = 16;
/** The nearest of those places to where something happened: −1 the map's left edge, 1 its right, and the middle where
 *  nowhere is said. */
export function placeOf(pan: number) {
  const p = Math.max(-1, Math.min(1, pan));
  return (Number.isNaN(p) ? 0 : Math.round(p * PLACES) / PLACES) || 0;
}
/** Placing a sound shares it between the two sides so that the two together carry half of what it was: 3 dB less
 *  than the same sound left in the middle, which both sides carry whole. One gain after the placing nodes gives that
 *  back, so that a kill at the map's edge is as strong as one in its middle (and as it was before sounds had places). */
const PLACED = Math.SQRT2;
let placed: GainNode | null = null;
/** Where the sounds being made now are placed (null: in the middle). */
let place: AudioNode | null = null;
/** The placing nodes made so far, by place (null where the browser cannot place a sound). */
const placing = new Map<number, AudioNode | null>();
/** The node that places what is sent into it `pan` of the way to one side (−1 the left, 1 the right). Null for the
 *  middle, and where the browser cannot place a sound. */
function placeAt(pan: number): AudioNode | null {
  const at = placeOf(pan);
  if (!ac || !sfxBus || !at) return null;
  let node = placing.get(at);
  if (node === undefined) {
    node = null;
    if (typeof ac.createStereoPanner === 'function') try {
      if (!placed) { placed = ac.createGain(); placed.gain.value = PLACED; placed.connect(sfxBus); }
      const p = ac.createStereoPanner(); p.pan.value = at * PAN; p.connect(placed); node = p;
    } catch { node = null; }
    placing.set(at, node);
  }
  return node;
}
/** Make sounds where something happened on the map: −1 at its left edge, 1 at its right. */
export function heardAt(pan: number, make: () => void) {
  const was = place;
  place = muted ? null : placeAt(pan);
  try { make(); } finally { place = was; }
}

function tone(freq: number, dur: number, opts: { type?: OscillatorType; vol?: number; slide?: number; delay?: number; attack?: number; beat?: boolean; alarm?: boolean } = {}) {
  if (!ac || !master || muted) return;
  if (!voice(ac.currentTime + (opts.delay ?? 0) + dur, ac.currentTime + (opts.delay ?? 0))) return;
  const bus = (opts.alarm ? alarmBus : opts.beat ? beatBus : place ?? sfxBus) ?? master;
  const t0 = ac.currentTime + (opts.delay ?? 0), o = ac.createOscillator(), g = ac.createGain();
  o.type = opts.type ?? 'sine'; o.frequency.setValueAtTime(freq, t0);
  if (opts.slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq * opts.slide), t0 + dur);
  const v = opts.vol ?? 0.2, a = opts.attack ?? 0.005;
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(v, t0 + a); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(bus); o.start(t0); o.stop(t0 + dur + 0.02);
}

function noise(dur: number, freq: number, q: number, vol: number, delay = 0) {
  if (!ac || !master || muted) return;
  if (!voice(ac.currentTime + delay + dur, ac.currentTime + delay)) return;
  const n = Math.floor(ac.sampleRate * dur), buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  src.buffer = buf; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q; g.gain.value = vol;
  src.connect(f); f.connect(g); g.connect(place ?? sfxBus ?? master); src.start(ac.currentTime + delay);
}

/** A horn: two slightly detuned sawtooths through a low-pass that opens as the note swells and closes as it dies, so
 *  it blooms like brass rather than buzzing. */
function brass(freq: number, dur: number, vol: number, delay = 0) {
  if (!ac || !master || muted) return;
  if (!voice(ac.currentTime + delay + dur, ac.currentTime + delay)) return;
  const t0 = ac.currentTime + delay, f = ac.createBiquadFilter(), g = ac.createGain();
  f.type = 'lowpass'; f.Q.value = 2; f.frequency.setValueAtTime(freq * 1.5, t0);
  f.frequency.exponentialRampToValueAtTime(freq * 7, t0 + Math.min(0.25, dur * 0.4)); f.frequency.exponentialRampToValueAtTime(freq * 1.2, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.09); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  f.connect(g); g.connect(place ?? sfxBus ?? master);
  for (const d of [1, 1.006]) { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = freq * d; o.connect(f); o.start(t0); o.stop(t0 + dur + 0.05); }
}
/** A drum: a low sine falling in pitch with a burst of muffled noise, like a timpani struck once. */
function drum(freq: number, vol: number, delay = 0) {
  tone(freq, 0.55, { vol, slide: 0.55, delay, attack: 0.003 });
  noise(0.18, freq * 3, 0.8, vol * 0.7, delay);
}

/** Play a figure (figures.ts) from `delay` seconds on: each of its cues a voice of the budget, each placed where it
 *  says, a note on the music's own instruments. */
function play(cues: Cue[], delay = 0) {
  if (!ac || !master || muted) return;
  const t0 = ac.currentTime + delay, was = place;
  try {
    for (const c of cues) {
      place = placeAt(c.pan);
      if (c.kind === 'noise') noise(c.dur, c.freq ?? 1000, c.q ?? 1, c.vol, delay + c.at);
      else if (c.kind === 'tone') tone(c.freq ?? 440, c.dur, { type: c.wave, vol: c.vol, slide: c.slide, attack: c.attack, delay: delay + c.at });
      else if (c.midi !== undefined && c.voice && c.tone && voice(t0 + c.at + c.dur + 0.1, t0 + c.at)) playNote(ac, place ?? sfxBus ?? master, { midi: c.midi, at: 0, dur: c.dur, voice: c.voice, vol: c.vol, tone: c.tone }, t0 + c.at);
    }
  } finally { place = was; }
}
/** How long after a boss's first drum its call begins when no music plays for it to wait for (on its second drum),
 *  and how long after its growl a boss turning to its second form says its call. */
export const BOSS_CALL_AFTER = 0.32, BOSS_TURN_AFTER = 0.2;
/** A boss with a voice of its own, by its kind. */
const bossOf = (type?: string): BossType | null => (type && bossVoiceOf(type) ? (type as BossType) : null);
/** The same combination's figure is not begun again within this many seconds (the first is still sounding); nor is
 *  one kind of boss's turn, or its fall: two of a wave's bosses going together are heard as one. */
const FIGURE_GAP = 0.4, figureAt: Record<string, number> = {};
function figureFree(key: string): boolean {
  if (!ac) return false;
  const now = ac.currentTime, last = figureAt[key];
  if (last !== undefined && now >= last && now - last < FIGURE_GAP) return false;
  figureAt[key] = now; return true;
}

let lastPop = 0, lastAnyFire = 0, lastImpact = 0;
const lastFire: Record<string, number> = {}, energyAt: number[] = [];
/** The least time between two voices of one kind of node. The two that throw nothing are heard seldom: an interferon
 *  as its ripple goes out, an IgD as it lends its strength. */
const FIRE_GAP: Record<string, number> = { ifn: 1, igd: 0.45 };
/** What died, for its sound (src/soundEvents.ts reads it from the kill). */
export type Family = 'bacterium' | 'virus' | 'cell' | 'other';
/** A little chance in a sound's loudness, as in its pitch. */
const loud = (v: number, by = 0.15) => v * (1 - by + Math.random() * by * 2);
/** How loud the organ's blow is for the share of its whole health the leak took: a virus's leak quieter, a bacterium's
 *  as it always was, a boss's fuller, within limits. With nothing said, as it always was. Pure. */
export const hitLoud = (share?: number) => share === undefined ? 1 : Math.min(1.3, 0.75 + 1.7 * Math.max(0, share));
export const sfx = {
  /** A pathogen destroyed, heard for what it was (no more than ten a second): a bacterium's soft pluck and the ink's
   *  splat; a virus's small glassy tick as its coat shatters; an infected cell's low sigh as it collapses. */
  pop(combo = 0, family: Family = 'bacterium') {
    if (!ac) return;
    const now = ac.currentTime; if (now - lastPop < 0.1) return; lastPop = now;
    // on one of the organ's own notes, so a fight plays along with the organ's music; in a combo the kills climb its
    // scale (up to an octave), so a streak is heard rising
    const f = hzOf(killNote(theme, family, combo, Math.random()));
    if (family === 'virus') { tone(f, 0.06, { type: 'sine', vol: loud(0.05), slide: 1.25 }); noise(0.03, 4200 + Math.random() * 600, 3, loud(0.035)); }
    else if (family === 'cell') { tone(f, 0.16, { type: 'triangle', vol: loud(0.07), slide: 0.6 }); noise(0.1, 900 + Math.random() * 200, 1, loud(0.055)); }
    else { tone(f, 0.09, { type: 'triangle', vol: loud(0.08) }); noise(0.045, 2600 + Math.random() * 600, 1.4, loud(0.06)); } // (the ink's splat)
  },
  /** A blow landing: only a heavy one (or an IgG's on what it is aimed at) is heard, a soft wet thump, the aimed one
   *  with a bright edge; a light one is left to the shot's own voice. Never two within an eighth of a second. */
  impact(weight: 'light' | 'medium' | 'heavy' | 'decisive') {
    if (!ac || (weight !== 'heavy' && weight !== 'decisive')) return;
    const now = ac.currentTime; if (now - lastImpact < 0.125) return; lastImpact = now;
    tone(vary(170), 0.07, { type: 'sine', vol: loud(0.045), slide: 0.6 }); noise(0.04, vary(900, 0.15), 1.2, loud(0.032));
    if (weight === 'decisive') tone(vary(1480), 0.05, { type: 'triangle', vol: 0.02, slide: 0.8 });
  },
  /** Energy gathered from a kill: one small bright tick just after it, on the organ's tonic high up and a shade
   *  higher the more it paid; no more than three a second, so a dense fight glitters and does not rattle. */
  energy(n = 1) {
    if (!ac) return;
    const now = ac.currentTime;
    while (energyAt.length && (now - energyAt[0] >= 1 || energyAt[0] > now)) energyAt.shift();
    if (energyAt.length >= 3) return;
    energyAt.push(now);
    tone(vary(hzOf(tonicAbove(theme, 91)) + Math.min(30, Math.max(0, n)) * 14, 0.03), 0.06, { type: 'sine', vol: loud(0.022), delay: 0.05 });
  },
  /** An immune combination: each a figure of its own, in the organ's key, for how many it caught, heard where it
   *  happened (−1 the map's left edge, 1 its right): a cascade tumbling down, a net cast and drawn tight, antiviral
   *  pings bouncing from side to side, a degranulation's boom and scatter, three voices bound into one. */
  combo(kind: string, caught = 1, pan = 0) { if (isCombo(kind) && figureFree(kind)) play(comboFigure(kind, theme, caught, pan)); },
  /** One of the infection's combinations in a duel: a figure of its own too, and darker. */
  atkCombo(id: string, caught = 1, pan = 0) { if (isAttackCombo(id) && figureFree(id)) play(attackFigure(id, theme, caught, pan)); },
  /** A boss winding up: a low growl rising. */
  windup() { tone(70, 1.4, { type: 'sawtooth', vol: 0.06, slide: 2.2, attack: 0.3 }); },
  /** A boss's attack broken off: a bright crack and a falling note. */
  interrupt() { noise(0.12, 3000, 2, 0.12); tone(880, 0.3, { type: 'triangle', vol: 0.08, slide: 0.5 }); },
  /** A boss's attack landing. */
  bossMove() { tone(60, 0.5, { vol: 0.22, slide: 0.6 }); noise(0.35, 500, 0.8, 0.2); },
  /** A rare announcement: a low bell under a bright chord. */
  announce() { const k = bright(); tone(131 * k, 1.2, { type: 'sine', vol: 0.12, attack: 0.02 }); [523, 659, 784].forEach((f) => tone(f * k, 1, { type: 'triangle', vol: 0.05, attack: 0.03 })); },
  /** The organ is hit: a low thud, as loud as the harm done (`share` of its whole health). */
  hit(share?: number) { const k = hitLoud(share); tone(vary(80), 0.28, { vol: 0.35 * k, slide: 0.6 }); noise(0.08, vary(200, 0.15), 1, 0.25 * k); tone(46, 0.4, { vol: 0.22 * k, slide: 0.7, delay: 0.02 }); noise(0.3, 700, 0.7, 0.12 * k, 0.05); }, // a blow, its sub, and a wet bruise
  /** A neutrophil engulfs a bacterium: a bright chime, on the organ's tonic and its fifth. */
  sacrifice() { const k = home(); tone(880 * k, 0.9, { vol: 0.12 }); tone(1320 * k, 0.7, { vol: 0.07, delay: 0.03 }); tone(1760 * k, 0.5, { vol: 0.04, delay: 0.06 }); },
  /** A white cell lost or infected: a falling note. */
  cellLost() { tone(vary(420), 0.35, { type: 'triangle', vol: 0.12, slide: 0.5 }); },
  /** A boss arrives: the two drum strokes every boss comes in on, a low horn swelling on the organ's tonic, and its
   *  own call in the organ's key (figures.ts). The call waits for the music's next beat, where the boss's own music
   *  begins under it, so the two are one; with no music, it comes on the second stroke. A boss the sound does not
   *  know has the horn every boss had. */
  boss(type?: string) {
    drum(62, 0.3); drum(58, 0.22, 0.32);
    const known = bossOf(type);
    if (!known) { brass(98, 1.4, 0.09, 0.05); brass(147, 1.3, 0.06, 0.1); brass(92.5, 0.9, 0.05, 0.75); return; }
    const turn = ac ? music?.turnAt() ?? null : null, wait = turn === null || !ac ? BOSS_CALL_AFTER : Math.max(0.05, Math.min(1.6, turn - ac.currentTime));
    brass(hzOf(tonicAbove(theme, 40)), wait + 0.5, 0.07, 0.05);
    play(bossCall(known, theme), wait);
  },
  /** The heart's two sounds, timed to its drawn beat: a low 'lub' as it contracts, a shorter, higher 'dub' as the
   *  valves shut. Quiet. */
  lub(vol: number) { tone(58, 0.13, { vol: 0.16 * vol, slide: 0.72, beat: true }); },
  dub(vol: number) { tone(74, 0.09, { vol: 0.11 * vol, slide: 0.75, beat: true }); },
  /** A cell bought: a small bright coin-like tick. */
  buy() { tone(980, 0.07, { type: 'triangle', vol: 0.07 }); tone(1310, 0.09, { type: 'triangle', vol: 0.05, delay: 0.05 }); },
  /** A node or the lymphocytes levelled up: a rising three-note chime up the organ's scale (its fifth, its tonic,
   *  the fourth above that). */
  levelUp() { const at = (n: number) => hzOf(stepMidi(theme, n) + 12); tone(at(4), 0.16, { vol: 0.08 }); tone(at(7), 0.16, { vol: 0.08, delay: 0.08 }); tone(at(10), 0.3, { vol: 0.07, delay: 0.16 }); },
  /** A node reaches its top form: three rising notes, then a held fifth above them. */
  evolveMax() { const k = bright(); tone(523 * k, 0.18, { vol: 0.08 }); tone(784 * k, 0.18, { vol: 0.08, delay: 0.09 }); tone(1047 * k, 0.22, { vol: 0.08, delay: 0.18 }); tone(1568 * k, 0.7, { vol: 0.07, delay: 0.3 }); tone(1047 * k, 0.7, { vol: 0.05, delay: 0.3 }); },
  /** A cell sent up a vessel: each kind its own short sound, so you hear what went. */
  send(kind: string) {
    if (kind === 'white') tone(330, 0.18, { type: 'triangle', vol: 0.09, slide: 1.4 });
    else if (kind === 'neutrophil') tone(520, 0.12, { type: 'triangle', vol: 0.08, slide: 1.6 });
    else if (kind === 'basophil') { tone(440, 0.1, { vol: 0.07 }); tone(392, 0.12, { vol: 0.06, delay: 0.06 }); }
    else if (kind === 'lymphocyte') tone(740, 0.14, { type: 'sine', vol: 0.07, slide: 1.25 });
    else noise(0.12, 900, 2, 0.12); // a mast cell: a soft whoosh
  },
  /** One heartbeat: lub-dub. */
  beat(vol: number) { tone(60, 0.14, { vol: 0.22 * vol, slide: 0.7, beat: true }); tone(52, 0.12, { vol: 0.16 * vol, slide: 0.7, delay: 0.16, beat: true }); },
  /** The organ is critical: a soft two-note bell, like a ward monitor heard from the next room (its own volume). */
  alarm() { tone(988, 0.32, { type: 'sine', vol: 0.06, alarm: true }); tone(784, 0.42, { type: 'sine', vol: 0.05, alarm: true, delay: 0.26 }); },
  /** The organ has failed: the monitor's long, flat tone, fading into silence. */
  flatline() { tone(988, 2.2, { type: 'sine', vol: 0.05, alarm: true, attack: 0.02 }); },
  /** The organ regains health: a soft rising shimmer. */
  recover() { const k = bright(); tone(523 * k, 0.3, { type: 'sine', vol: 0.05 }); tone(784 * k, 0.4, { type: 'sine', vol: 0.045, delay: 0.1 }); tone(1047 * k, 0.5, { type: 'sine', vol: 0.035, delay: 0.2 }); },
  /** The organ won: four rising notes, in the organ's bright key. */
  win() { const k = bright(); [523, 659, 784, 1047].forEach((f, i) => tone(f * k, 0.5, { type: 'triangle', vol: 0.12, delay: i * 0.12 })); },
  /** The organ lost: four falling, in that key's minor. */
  lose() { const k = bright(); [392, 349, 311, 262].forEach((f, i) => tone(f * k, 0.6, { type: 'triangle', vol: 0.12, delay: i * 0.18 })); },
  /** A jumping virus leaps: a quick rising spring. */
  jump() { tone(vary(260), 0.16, { type: 'triangle', vol: 0.09, slide: 2.6 }); },
  /** An infected cell knocks out a lymph node: a dull clank. */
  knock() { tone(vary(150), 0.22, { type: 'square', vol: 0.06, slide: 0.7 }); noise(0.07, vary(900, 0.12), 3, 0.25); },
  /** An infection lodges in the organ: a low, uneasy pair of notes. */
  lodge() { tone(110, 0.7, { type: 'sawtooth', vol: 0.05, attack: 0.05, slide: 0.85 }); tone(117, 0.7, { type: 'sawtooth', vol: 0.04, attack: 0.05, slide: 0.85 }); },
  /** A node cancelled: the pen scratch, backwards and lower. */
  cancel() { noise(0.07, 1400, 1.5, 0.35); tone(600, 0.12, { type: 'triangle', vol: 0.06, slide: 0.6 }); },
  /** The gallbladder bursts: a wet pop, then a sloshing splash. */
  burst() { tone(vary(70), 0.4, { vol: 0.3, slide: 0.5 }); noise(0.5, vary(500, 0.12), 0.8, 0.4); noise(0.35, 1400, 1.2, 0.2); tone(220, 0.5, { type: 'triangle', vol: 0.08, slide: 0.4, delay: 0.08 }); },
  /** The laboratory's stamp on a finished rank: a soft press of rubber on paper. */
  stamp() { noise(0.05, 900, 1.2, 0.22, 0.16); tone(150, 0.12, { type: 'triangle', vol: 0.09, slide: 0.6, delay: 0.16 }); },
  /** Gold spent: two bright coin notes. */
  coin() { tone(1568, 0.12, { type: 'square', vol: 0.04 }); tone(2093, 0.25, { type: 'square', vol: 0.04, delay: 0.07 }); },
  /** A lymph node fires: each kind its own soft voice, a little different each time, and kept sparse (one a kind
   *  every 0.15 s, no more than eight a second in all) so a busy wave doesn't rattle. */
  fire(type: string) {
    if (!ac) return;
    const now = ac.currentTime, last = lastFire[type] ?? -1e9;
    if (now - last < (FIRE_GAP[type] ?? 0.15) || now - lastAnyFire < 0.125) return;
    lastFire[type] = now; lastAnyFire = now;
    const v = 0.92 + Math.random() * 0.16;
    if (type === 'igm') tone(392 * v, 0.07, { type: 'sine', vol: loud(0.035) }); // a warm, round tock
    else if (type === 'igg') { tone(1240 * v, 0.05, { type: 'triangle', vol: loud(0.03), slide: 0.7 }); } // a quick, precise tick
    else if (type === 'iga') noise(0.09, 700 * v, 1.2, loud(0.05)); // a soft, wet puff
    else if (type === 'ige') { tone(150 * v, 0.2, { type: 'triangle', vol: loud(0.07), slide: 0.55 }); noise(0.06, 300, 1, 0.08); } // a heavy thump
    else if (type === 'cmp') tone(880 * v, 0.06, { type: 'sine', vol: loud(0.025), slide: 1.3 }); // a small rising bead
    else if (type === 'ifn') { noise(0.32, 2400 * v, 0.9, 0.016); tone(988 * v, 0.3, { type: 'sine', vol: 0.014, slide: 1.12, attack: 0.08 }); } // a signal going out: a breath, and a note rising under it
    else if (type === 'igd') { tone(1568 * v, 0.07, { type: 'sine', vol: 0.016 }); tone(2093 * v, 0.09, { type: 'sine', vol: 0.011, delay: 0.035 }); } // strength lent: two small bright notes
  },
  /** A mast cell bursts: a deep, muffled boom with a spray. */
  mastBoom() { tone(vary(64), 0.45, { vol: 0.28, slide: 0.5 }); noise(0.3, vary(400, 0.12), 0.7, 0.3); noise(0.18, 1600, 1.4, 0.1); },
  /** A boss turns to its second phase: a low growl rising, with a rasp, and then its own call again, twice as fast
   *  and a step higher, from where it stands. */
  bossPhase(type?: string, pan = 0) {
    if (!figureFree(`turn ${type ?? ''}`)) return;
    tone(70, 0.6, { type: 'sawtooth', vol: 0.09, slide: 1.6 }); noise(0.4, 500, 0.6, 0.12);
    const known = bossOf(type); if (known) play(bossTurn(known, theme, pan), BOSS_TURN_AFTER);
  },
  /** A boss destroyed: a deep crack, then a falling rumble and a scatter of pieces (a bright hiss); its own first note
   *  sliding away, its family breaking up in its own way, and two of the organ's bells left ringing. */
  bossDown(type?: string, pan = 0) {
    if (!figureFree(`fall ${type ?? ''}`)) return;
    noise(0.08, 3000, 1, 0.22); tone(90, 0.9, { vol: 0.3, slide: 0.4, delay: 0.04 }); noise(0.7, 350, 0.5, 0.25); noise(0.12, 1800, 2, 0.1);
    const known = bossOf(type); if (known) play(bossFall(known, theme, pan));
  },
  /** A vessel passes into another state for the nodes on it: two low notes a tone apart for inflamed, a darker, slower
   *  pair with a breath of noise for severe, a soft rising pair where it eases. Quiet: it marks, it does not alarm. */
  inflame(kind: 'inflamed' | 'severe' | 'eased') {
    const k = bright();
    if (kind === 'eased') { tone(392 * k, 0.22, { type: 'sine', vol: 0.045 }); tone(523 * k, 0.34, { type: 'sine', vol: 0.04, delay: 0.11 }); }
    else if (kind === 'severe') { tone(196 * k, 0.34, { type: 'triangle', vol: 0.075, slide: 0.94 }); tone(185 * k, 0.5, { type: 'triangle', vol: 0.065, delay: 0.17, slide: 0.9 }); noise(0.22, 420, 0.8, 0.05, 0.02); }
    else { tone(294 * k, 0.2, { type: 'triangle', vol: 0.06 }); tone(262 * k, 0.34, { type: 'triangle', vol: 0.052, delay: 0.12 }); }
  },
  /** A lymph node placed: a pen set down on paper, and a soft knock. */
  place() { noise(0.05, vary(2200, 0.1), 2, 0.18); tone(vary(300), 0.1, { type: 'triangle', vol: 0.07, slide: 0.8, delay: 0.02 }); },
  /** A wave cleared: a short rising phrase, gentler than the win. */
  waveClear() { const k = bright(); [523, 659, 784].forEach((f, i) => tone(f * k, 0.35, { type: 'triangle', vol: 0.07, delay: i * 0.09 })); tone(1047 * k, 1.3, { vol: 0.05, delay: 0.27, attack: 0.01 }); tone(1568 * k, 0.9, { vol: 0.025, delay: 0.3 }); }, // and a bell left ringing
  /** A wave begins: two drum strokes and a horn rising a fifth, from the organ's tonic. */
  wave() { const k = home(); drum(82 * k, 0.24); drum(82 * k, 0.16, 0.18); brass(220 * k, 0.45, 0.06, 0.02); brass(330 * k, 0.7, 0.06, 0.2); },
};

/** Which sounds are ranked above or below the ordinary (see VOICES): the grave are always heard, the slight give way
 *  first. Every other sound is ordinary. */
export const SOUND_RANK: Partial<Record<keyof typeof sfx, Rank>> = {
  hit: 'grave', boss: 'grave', bossDown: 'grave', bossPhase: 'grave', bossMove: 'grave', windup: 'grave', combo: 'grave', atkCombo: 'grave', announce: 'grave', inflame: 'grave',
  alarm: 'grave', flatline: 'grave', lub: 'grave', dub: 'grave', beat: 'grave', win: 'grave', lose: 'grave', wave: 'grave', waveClear: 'grave', mastBoom: 'grave', burst: 'grave',
  fire: 'slight', impact: 'slight', energy: 'slight',
};
for (const name of Object.keys(SOUND_RANK) as (keyof typeof sfx)[]) {
  const make = sfx[name] as (...args: never[]) => void, r = SOUND_RANK[name]!;
  (sfx as Record<string, unknown>)[name] = (...args: never[]) => { const was = rank; rank = r; try { make(...args); } finally { rank = was; } };
}
