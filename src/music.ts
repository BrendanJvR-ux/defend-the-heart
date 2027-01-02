// Background music, made on the fly with the Web Audio API like the sound effects (no files). Every organ has music
// of its own (themes.ts: a key, a metre, a pace, four chords, a tune, drums and instruments); the heart's is the music
// the game always had, a slow pad in A minor. Between waves it is chords and now and then a bell; in a wave a running
// figure, the organ's drums and, every other phrase, its tune; under a boss darker chords, the boss's own drums and
// its call. It follows the pressure on the defence, thickening and brightening as pathogens close in and the organ
// weakens. It plays through the sound's master volume, so the Sound button (and M) mutes it too; Settings sets how
// loud it is.

import { HOME, SCALES, chordOf, handDrum, hzOf, rootOf, stepMidi, toneOf, tonicAbove, type BossVoice, type DrumLines, type Theme } from './themes';

/** What the music is doing: calm (building, the menu), a wave, a boss on the map, or nothing. */
export type Mood = 'calm' | 'wave' | 'boss' | 'off';
type Playing = Exclude<Mood, 'off'>;

/** The parts: the chords, the bass, the running figure, a bell between waves, the low pulse of pressure, the tune (or
 *  a boss's call), and the drums. */
export type Voice = 'pad' | 'bass' | 'arp' | 'bell' | 'pulse' | 'lead' | 'kick' | 'tom' | 'tick' | 'shake' | 'brush';
type DrumVoice = keyof DrumLines;

/** A note to play: its MIDI number, when (in eighths after its step begins), how long (seconds), which part it is,
 *  how loud, and what it is played on (themes.ts names the instruments; a drum's is 'drum', the pulse's 'saw'). */
export interface Note { midi: number; at: number; dur: number; voice: Voice; vol: number; tone: string }

/** Beats a minute for each mood in the heart's music (an eighth is half a beat); each organ has its own (eighthOf). */
export const TEMPO: Record<Playing, number> = { calm: HOME.tempo.calm, wave: HOME.tempo.wave, boss: HOME.tempo.wave };

/** How long an eighth lasts, in seconds: half a beat of the organ's pace for the mood; under a boss, at the boss's
 *  pace of the organ's wave. */
export const eighthOf = (mood: Playing, theme: Theme = HOME, boss: BossVoice | null = null): number =>
  60 / (mood === 'calm' ? theme.tempo.calm : theme.tempo.wave * (mood === 'boss' && boss ? boss.pace : 1)) / 2;

/** A small seeded random source, so a given step always sounds the same. */
const hash = (n: number) => { const x = Math.sin(n * 12.9898) * 43758.5453; return x - Math.floor(x); };

/** How much pressure the defence is under (0 to 1), for the music to follow: pathogens close to the organ (in the last
 *  stretch of their vessel), how many are on the map, how much health is gone, and a boss. Pure, so it is tested. */
export function pressureOf(x: { near: number; count: number; health: number; boss: boolean }): number {
  const v = 0.45 * Math.min(1, x.near / 4) + 0.2 * Math.min(1, x.count / 25) + 0.35 * Math.max(0, Math.min(1, 1 - x.health)) + (x.boss ? 0.2 : 0);
  return Math.max(0, Math.min(1, v));
}

/** How hard each drum is struck at most (a line's own numbers scale it), and where each is tuned: the low drum on
 *  the organ's tonic, the hand drum on its fifth, the woodblock on its tonic high up. */
const DRUM_VOL: Record<DrumVoice, number> = { kick: 0.16, tom: 0.13, tick: 0.09, shake: 0.05, brush: 0.06 };
const DRUMS = Object.keys(DRUM_VOL) as DrumVoice[];
const drumMidi = (t: Theme, v: DrumVoice) => (v === 'kick' ? tonicAbove(t, 28) : v === 'tom' ? handDrum(t) : tonicAbove(t, 79));
const struck = (lines: DrumLines | undefined) => !!lines && DRUMS.some((v) => lines[v]?.some((x) => x > 0));

/** The notes for eighth number `step` (counted from where this music began) in this mood, on an organ's theme (the
 *  heart's if none is named), at a pressure (0 to 1), and under a boss with a voice of its own. As the pressure rises
 *  the music thickens: a low pulse on the beat and more drums from 0.35, the running figure doubled an octave up from
 *  0.55, a tense pulse on every eighth from 0.8; between waves, low health thins the bells. `played` is the eighth's
 *  number in all the music played so far (the step, where none is said): the bells, which are left to chance, go by
 *  it. Pure, so it is tested. */
export function notesAt(mood: Mood, step: number, pressure = 0, theme: Theme = HOME, boss: BossVoice | null = null, played = step): Note[] {
  if (mood === 'off') return [];
  const t = theme, under = mood === 'boss', bar = Math.floor(step / t.bar), inBar = step % t.bar, k = bar % 4, onBeat = t.beats.includes(inBar);
  const chord = chordOf(t, under, bar), root = rootOf(t, under, bar), e = eighthOf(mood, t, boss);
  const out: Note[] = [];
  // the pad: the bar's chord, held for the whole bar
  if (inBar === 0) for (const m of chord) out.push({ midi: m, at: 0, dur: e * (t.bar + 0.4), voice: 'pad', vol: (mood === 'calm' ? 0.16 : 0.13) * (t.hush ?? 1), tone: t.kit.pad });
  // the bass: where the organ puts it, on the chord's root or walking its notes; under a boss it stamps on the root
  const hits = mood === 'calm' ? t.bass.calm : t.bass.wave;
  hits.forEach(([at, tone], i) => {
    if (at !== inBar) return;
    const gap = (i + 1 < hits.length ? hits[i + 1][0] : t.bar) - at;
    out.push({ midi: root + (under ? 0 : toneOf(t, bar, tone)), at: 0, dur: e * Math.min(3.5, gap * 0.95), voice: 'bass', vol: 0.22, tone: t.kit.bass });
  });
  if (mood === 'calm') {
    // now and then a bell from the notes the organ sings, on a beat (fewer as the organ weakens)
    // (which beats, and which notes, go by how much has been played in all: coming back to them, they are other bells)
    if (onBeat && hash(played + 7) < t.bells * (1 - 0.6 * pressure)) out.push({ midi: t.tonic + 12 + t.sings[Math.floor(hash(played * 3 + 1) * t.sings.length)], at: 0, dur: e * 6, voice: 'bell', vol: 0.14, tone: t.kit.bell });
  } else {
    // a wave: the chord's notes an octave up, running as the organ runs them (water and glass echo)
    const i = t.arp[inBar];
    if (i !== null) {
      const m = (i < 3 ? chord[i] : chord[0] + 12) + 12;
      out.push({ midi: m, at: 0, dur: e * 0.9, voice: 'arp', vol: 0.1, tone: t.kit.arp });
      if (t.echo) out.push({ midi: m, at: 1.5, dur: e * 0.9, voice: 'arp', vol: 0.04, tone: t.kit.arp });
      // under real pressure the figure is doubled an octave up, on the off-beats
      if (pressure >= 0.55 && inBar % 2 === 1) out.push({ midi: m + 12, at: 0, dur: e * 0.6, voice: 'arp', vol: 0.05 + 0.05 * pressure, tone: t.kit.arp });
    }
    // a boss, or the pressure building: a low pulse on every beat, louder as it grows
    if ((under || pressure >= 0.35) && onBeat) out.push({ midi: root - 12, at: 0, dur: e * 0.7, voice: 'pulse', vol: under ? 0.12 : 0.06 + 0.08 * pressure, tone: 'saw' });
    // and close to breaking, a tense pulse on every eighth
    if (pressure >= 0.8) out.push({ midi: root - 12 + (inBar % 2 ? 1 : 0), at: 0, dur: e * 0.45, voice: 'pulse', vol: 0.05, tone: 'saw' });
    if (!under) {
      // the organ's tune: sixteen bars make the form; the second phrase sings it, the fourth answers on the bells, and
      // the first and third are left to the drums and the running figure. Each bar's shape stands on that bar's chord.
      const phrase = Math.floor(bar / 4) % 4;
      if (phrase === 1 || phrase === 3) {
        const low = t.chords[k] > 3 ? t.chords[k] - 7 : t.chords[k];
        for (const [at, rel, len] of k === 3 ? t.tune.b : t.tune.a) if (at === inBar) out.push({ midi: stepMidi(t, low + rel) + (t.tune.low ? 0 : 12), at: 0, dur: e * len * 0.92, voice: 'lead', vol: phrase === 1 ? 0.1 : 0.085, tone: phrase === 1 ? t.kit.lead : t.kit.bell });
      }
    } else if (boss && inBar === 0 && bar >= 4 && (k === 0 || (k === 3 && !!boss.again))) {
      // a boss's call opens every phrase under it but the first, which its arrival's own call (a sound effect) has;
      // one that comes back answers itself in the phrase's last bar, lower and softer
      let at = 0;
      for (const [s, len, bend] of boss.motif) {
        out.push({ midi: stepMidi(t, s, SCALES.harmonic) + (bend ?? 0) + 12 + 12 * boss.octave - (k === 3 ? 12 : 0), at, dur: e * len * 0.92, voice: 'lead', vol: (k === 3 ? 0.07 : 0.11) * boss.loud, tone: boss.horn === 'brass' ? 'horn' : boss.horn });
        at += len;
      }
    }
  }
  // the drums: the organ's own in a wave (more of them once it is pressed), what it leaves of them between waves, and
  // under a boss with a voice, the boss's
  const own = !(under && boss);
  const drum = (lines: DrumLines | undefined) => { if (lines) for (const v of DRUMS) { const x = lines[v]?.[inBar]; if (x) out.push({ midi: drumMidi(t, v), at: 0, dur: e * 0.5, voice: v, vol: DRUM_VOL[v] * x, tone: 'drum' }); } };
  drum(mood === 'calm' ? t.rest : own ? t.drums : boss!.drums);
  if (mood !== 'calm' && own && pressure >= 0.35) drum(t.push);
  // the sixteenth bar of a wave ends on three strokes more, rising, that lead back to the top
  if (mood === 'wave' && bar % 16 === 15 && inBar >= t.bar - 3 && struck(t.drums)) out.push({ midi: drumMidi(t, 'tom'), at: 0, dur: e * 0.5, voice: 'tom', vol: 0.07 + 0.02 * (inBar - (t.bar - 3)), tone: 'drum' });
  // each organ's band at its own level, so that none is much quieter or louder than the heart's (themes.ts)
  const lv = t.level ? (mood === 'calm' ? t.level.calm : t.level.wave) : 1;
  if (lv !== 1) for (const n of out) n.vol *= lv;
  return out;
}

/** A second and a half of noise for an audio context, made once: the breath in a flute, a shaker, a brush. Its own
 *  small generator, so it takes nothing from the game's. */
const NOISE = new WeakMap<BaseAudioContext, AudioBuffer>();
function noiseOf(ac: BaseAudioContext): AudioBuffer {
  let b = NOISE.get(ac);
  if (!b) {
    const n = Math.floor(ac.sampleRate * 1.5);
    b = ac.createBuffer(1, n, ac.sampleRate);
    const d = b.getChannelData(0);
    let x = 22222;
    for (let i = 0; i < n; i++) { x = (x * 16807) % 2147483647; d[i] = (x / 2147483647) * 2 - 1; }
    NOISE.set(ac, b);
  }
  return b;
}

/** Plays one note on an audio context, into `out`, starting at time `t`: each instrument is a few oscillators (and,
 *  for breath and drums, a little noise) shaped by a gain and sometimes a filter. The heart's own four (a warm pad, a
 *  sine bass, a harp's triangle, a sine bell) are made as the music always made them. */
export function playNote(ac: BaseAudioContext, out: AudioNode, n: Note, t: number): void {
  const f = hzOf(n.midi), v = n.vol, end = t + n.dur;
  const osc = (type: OscillatorType, freq: number, to: AudioNode, until = end) => { const o = ac.createOscillator(); o.type = type; o.frequency.value = freq; o.connect(to); o.start(t); o.stop(until + 0.05); return o; };
  /** Rises to `peak` in `attack` and then dies away to nothing by `until`: what is struck, plucked, or swells and fades. */
  const fade = (peak: number, attack: number, until = end, to: AudioNode = out) => {
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + Math.min(attack, (until - t) * 0.5)); g.gain.exponentialRampToValueAtTime(0.0001, until);
    g.connect(to); return g;
  };
  /** Rises in `attack`, holds, and lets go over `release` at the end: what is bowed, blown or sung. */
  const hold = (peak: number, attack: number, release: number, to: AudioNode = out) => {
    const g = ac.createGain(), r = Math.min(release, n.dur * 0.5);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + Math.min(attack, n.dur * 0.4)); g.gain.setTargetAtTime(0.0001, end - r, r / 3);
    g.connect(to); return g;
  };
  const filter = (type: BiquadFilterType, freq: number, q: number, to: AudioNode) => { const fl = ac.createBiquadFilter(); fl.type = type; fl.frequency.value = freq; fl.Q.value = q; fl.connect(to); return fl; };
  const hiss = (to: AudioNode, until = end) => { const s = ac.createBufferSource(); s.buffer = noiseOf(ac); s.loop = true; s.connect(to); s.start(t, (t * 0.731) % 1); s.stop(until + 0.05); };
  /** A slow waver of pitch, from a moment into the note: what makes a bowed or a sung note live. (It is stopped while
   *  what it wavers still sounds, which every such tone below lets ring a tenth of a second and more past the note's
   *  end: in Apple's engine one stopped later was never ended, tried on 2027-01-01, it seems because that engine asks
   *  nothing of an oscillator once all it feeds has ended; and what never ends is presumably kept while the page is
   *  open.) */
  const waver = (o: OscillatorNode, rate: number, depth: number, after = 0.12) => {
    const l = ac.createOscillator(), d = ac.createGain();
    l.frequency.value = rate; d.gain.value = f * depth; l.connect(d); d.connect(o.frequency); l.start(t + Math.min(after, n.dur * 0.3)); l.stop(end + 0.1);
  };
  /** A pitch that slides into the note from `from` times its pitch, in `time` seconds. */
  const slide = (o: OscillatorNode, from: number, time: number, to = f) => { o.frequency.setValueAtTime(to * from, t); o.frequency.exponentialRampToValueAtTime(to, t + time); };

  /** What is struck or plucked: the running figure, the bells, and a tune answered on them. */
  const pluck = () => {
    switch (n.tone) {
      case 'bell': osc('sine', f, fade(v, 0.01)); return;
      case 'xylo': { const u = Math.min(end, t + 0.8); osc('sine', f, fade(v, 0.004, u), u); osc('sine', f * 4, fade(v * 0.35, 0.003, t + 0.07), t + 0.07); return; }
      case 'tine': osc('sine', f, fade(v, 0.005)); osc('sine', f * 5.4, fade(v * 0.2, 0.003, t + 0.09), t + 0.09); return;
      case 'drop': { const u = Math.min(end, t + 0.3); slide(osc('sine', f, fade(v * 1.3, 0.006, u), u), 0.62, 0.05); return; }
      case 'glass': { const u = Math.min(end, t + 0.25); osc('sine', f, fade(v, 0.006)); osc('sine', f * 2.76, fade(v * 0.18, 0.004, u), u); return; }
      case 'pizz': { const u = Math.min(end, t + 0.32), lp = filter('lowpass', 2600, 1, fade(v * 0.95, 0.004, u)); lp.frequency.setValueAtTime(2600, t); lp.frequency.exponentialRampToValueAtTime(500, t + 0.14); osc('sawtooth', f, lp, u); return; }
      case 'chime': { const u = Math.max(end, t + 1.1); osc('sine', f, fade(v * 0.85, 0.006, u), u); osc('sine', f * 0.5, fade(v * 0.3, 0.02, u), u); osc('sine', f * 2.76, fade(v * 0.22, 0.004, t + 0.5), t + 0.5); return; }
      default: osc('triangle', f, fade(v, 0.02)); return;   // a harp
    }
  };

  switch (n.voice) {
    case 'pad':
      switch (n.tone) {
        case 'air': osc('sine', f, fade(v * 0.8, 1.4)); hiss(filter('bandpass', f * 2, 16, fade(v * 14, 1.6))); return;
        case 'reed': osc('sawtooth', f, filter('lowpass', 1700, 0.8, fade(v * 1.1, 0.35))); return;
        case 'glass': osc('sine', f, fade(v * 1.1, 0.8)); osc('sine', f * 2.005, fade(v * 0.27, 0.5)); return;
        case 'strings': { const lp = filter('lowpass', 1100, 0.7, fade(v * 0.85, 0.9)); osc('sawtooth', f * 0.997, lp); osc('sawtooth', f * 1.004, lp); return; }
        case 'woozy': { const g = fade(v, 1); for (const o of [osc('triangle', f, g), osc('sine', f * 1.012, g), osc('sine', f * 2, fade(v * 0.22, 1))]) { const at = o.frequency.value; o.frequency.setValueAtTime(at, t); o.frequency.linearRampToValueAtTime(at * 0.986, t + n.dur * 0.5); o.frequency.linearRampToValueAtTime(at, end); } return; }
        case 'choir': { const g = fade(v * 1.9, 1), o = osc('sawtooth', f, filter('bandpass', 620, 2.2, g)); o.connect(filter('bandpass', 1050, 3, g)); osc('sine', f, fade(v * 0.44, 1)); return; }
        case 'shimmer': osc('sine', f, fade(v, 1.5)); osc('sine', f * 2.003, fade(v * 0.38, 1.2)); osc('sine', f * 4.01, fade(v * 0.1, 0.9)); return;
        default: { const g = fade(v, 1.2); osc('triangle', f, g); osc('sine', f * 1.004, g); return; }   // warm: doubled a few cents sharp
      }
    case 'bass':
      switch (n.tone) {
        case 'round': osc('sine', f, fade(v * 0.9, 0.02)); osc('triangle', f * 2, fade(v * 0.22, 0.02)); return;
        case 'pluck': { const u = Math.min(end, t + 0.7); osc('triangle', f, fade(v, 0.008, u), u); osc('sawtooth', f * 2, filter('lowpass', 900, 0.7, fade(v * 0.3, 0.004, t + 0.09)), t + 0.09); return; }
        case 'bloop': slide(osc('sine', f, fade(v, 0.02)), 0.5, 0.1); slide(osc('triangle', f * 2, fade(v * 0.2, 0.02, t + 0.2), t + 0.2), 0.5, 0.1, f * 2); return;
        case 'drone': osc('sawtooth', f, filter('lowpass', 300, 0.7, fade(v * 0.6, 0.18))); osc('sine', f, fade(v * 0.6, 0.18)); return;
        default: osc('sine', f, fade(v, 0.02)); return;
      }
    case 'pulse': osc('sawtooth', f, fade(v, 0.02)); return;
    case 'arp': case 'bell': pluck(); return;
    case 'lead':
      switch (n.tone) {
        case 'bowed': waver(osc('sawtooth', f, filter('lowpass', Math.min(3200, f * 4), 0.9, hold(v * 0.55, 0.09, 0.12)), end + 0.1), 5.6, 0.004); return;
        case 'flute': { const u = Math.min(end, t + 0.16); waver(osc('sine', f, hold(v * 0.6, 0.07, 0.1), end + 0.1), 4.6, 0.003, 0.2); osc('sine', f * 2, hold(v * 0.065, 0.07, 0.1), end + 0.1); hiss(filter('bandpass', f * 2, 3, fade(v * 0.8, 0.03, u)), u); return; }
        case 'horn': { const lp = filter('lowpass', f * 3, 1, hold(v * 0.6, 0.06, 0.12)); lp.frequency.setValueAtTime(f * 1.5, t); lp.frequency.linearRampToValueAtTime(f * 4.5, t + Math.min(0.09, n.dur * 0.4)); lp.frequency.linearRampToValueAtTime(f * 3, t + Math.min(0.3, n.dur * 0.9)); osc('sawtooth', f, lp, end + 0.1); return; }
        case 'reed': waver(osc('square', f, filter('lowpass', Math.min(3000, f * 6), 1.2, hold(v * 0.38, 0.04, 0.08)), end + 0.1), 5.2, 0.003, 0.15); return;
        case 'voice': { const g = hold(v * 1.25, 0.1, 0.15), o = osc('sawtooth', f, filter('bandpass', 800, 4, g), end + 0.15); o.connect(filter('bandpass', 1150, 5, g)); waver(o, 5, 0.006, 0.18); return; }
        case 'whistle': { const o = osc('sine', f, hold(v * 0.58, 0.06, 0.1), end + 0.1); slide(o, 0.96, 0.06); waver(o, 5.5, 0.005, 0.2); hiss(filter('bandpass', f, 12, hold(v * 1.6, 0.05, 0.1)), end + 0.1); return; }
        case 'ooze': { const lp = filter('lowpass', f * 2.2, 5, hold(v * 0.6, 0.12, 0.15)); lp.frequency.setValueAtTime(f * 1.4, t); lp.frequency.linearRampToValueAtTime(f * 3.5, t + n.dur * 0.6); slide(osc('sawtooth', f, lp, end + 0.15), 0.84, Math.min(0.28, n.dur * 0.5)); return; }
        case 'whine': { const hp = filter('highpass', f * 1.5, 0.7, hold(v * 0.35, 0.15, 0.12)); waver(osc('sawtooth', f, hp, end + 0.12), 11, 0.012, 0); waver(osc('sawtooth', f * 1.013, hp, end + 0.12), 11, 0.012, 0); return; }
        default: pluck(); return;   // a tune answered on the organ's bells, or a boss's call on glass or a chime
      }
    // the drums: a low one that drops in pitch as it sounds, a hand drum, a woodblock, a shaker and a brush. (The low
    // one's body lies under what a phone's speaker plays: it has its octave over it, which dies sooner, and each of
    // the two a short knock, the beater's or the hand's, in the middle of what is heard.)
    case 'kick': slide(osc('sine', f, fade(v, 0.004, t + 0.24), t + 0.24), 4.5, 0.12); slide(osc('sine', f * 2, fade(v * 0.4, 0.004, t + 0.16), t + 0.16), 4.5, 0.12, f * 2); hiss(filter('lowpass', 2200, 0.7, fade(v * 1.6, 0.002, t + 0.03)), t + 0.03); return;
    case 'tom': slide(osc('triangle', f, fade(v, 0.004, t + 0.3), t + 0.3), 1.6, 0.07); hiss(filter('bandpass', 900, 1.2, fade(v * 3.2, 0.003, t + 0.05)), t + 0.05); return;
    case 'tick': osc('triangle', f, fade(v, 0.002, t + 0.06), t + 0.06); osc('sine', f * 2.4, fade(v * 0.4, 0.002, t + 0.025), t + 0.025); return;
    case 'shake': hiss(filter('highpass', 3800, 0.7, fade(v * 3, 0.006, t + 0.07)), t + 0.07); return;
    case 'brush': hiss(filter('bandpass', 1900, 0.8, fade(v * 3, 0.012, t + 0.14)), t + 0.14); return;
  }
}

/** How far behind the audio's clock the next eighth may fall before what was missed is let go (seconds). */
const LATE = 0.1;
/** Plays the music on an audio context, through `out`: schedules a little ahead, eighth by eighth. */
export class Music {
  /** What is wanted: the mood, the organ's theme and, under a boss, its voice. */
  private mood: Mood = 'off';
  private theme: Theme = HOME;
  private boss: BossVoice | null = null;
  /** What is being played. A change is taken up on the next beat of this, from the top, and what was playing dies
   *  away under it: so a wave's music starts with the wave, and the harmony never jumps in the middle of a beat. */
  private playing: { mood: Playing; theme: Theme; boss: BossVoice | null } | null = null;
  private step = 0;
  private next = 0;
  private bus: GainNode;
  private soft: BiquadFilterNode;
  /** What is being played sounds through a gain of its own, so that it can be let go when the music turns. */
  private part: GainNode;
  /** The pressure the music follows (eased, so it swells and settles over a few seconds rather than jumping). */
  private pressure = 0;
  private target = 0;
  /** The eighths played in all, whatever was playing: what the music leaves to chance goes by it. */
  private played = 0;
  private timer: ReturnType<typeof setInterval> | null = null;
  constructor(private ac: AudioContext, out: AudioNode, gain: number) {
    this.bus = ac.createGain(); this.bus.gain.value = gain;
    // a gentle low-pass takes the edge off every voice
    const soft = ac.createBiquadFilter(); soft.type = 'lowpass'; soft.frequency.value = 3200;
    this.bus.connect(soft); soft.connect(out); this.soft = soft;
    this.part = ac.createGain(); this.part.connect(this.bus);
  }
  /** How loud (0 to 1, Settings' music volume). */
  setLevel(gain: number) { this.bus.gain.setTargetAtTime(gain, this.ac.currentTime, 0.3); }
  /** The pressure on the defence now (0 to 1, see pressureOf): the music opens up and thickens as it rises. */
  setPressure(p: number) { this.target = Math.max(0, Math.min(1, p)); }
  /** The organ whose music this is: taken up on the next beat. */
  setTheme(theme: Theme) { this.theme = theme; }
  /** The boss on the map, if it has a voice: its drums and its call, under the boss's mood. */
  setBoss(boss: BossVoice | null) { this.boss = boss; }
  /** Change the mood: the new one starts on the next beat. */
  setMood(mood: Mood) {
    if (mood === this.mood) return;
    this.mood = mood;
    if (mood === 'off') { if (this.timer) clearInterval(this.timer); this.timer = null; this.turn(this.ac.currentTime); this.playing = null; return; }
    if (!this.timer) { this.next = this.ac.currentTime + 0.1; this.timer = setInterval(() => this.schedule(), 100); }
  }
  /** When a change asked for now will be taken up, on the audio's clock: the next beat of what is playing that is not
   *  yet scheduled (its first note, when it is only starting). Null while nothing plays. A sound that belongs with the
   *  new music, a boss's call, starts there. */
  turnAt(): number | null {
    if (!this.timer || this.mood === 'off') return null;
    const p = this.playing;
    if (!p) return this.next;
    const e = eighthOf(p.mood, p.theme, p.boss);
    let step = this.step, at = this.next;
    while (!p.theme.beats.includes(step % p.theme.bar)) { step++; at += e; }
    return at;
  }
  /** Whether what is being played is no longer what is wanted. */
  private stale(): boolean {
    const p = this.playing;
    return !p || p.mood !== this.mood || p.theme !== this.theme || (p.mood === 'boss' && p.boss !== this.boss);
  }
  /** Lets go of what was playing, from time `at`, and gives what comes next a gain of its own. */
  private turn(at: number) {
    this.part.gain.setTargetAtTime(0, at, 0.12);
    this.part = this.ac.createGain(); this.part.connect(this.bus);
    this.step = 0;
  }
  private schedule() {
    if (this.mood === 'off') return;
    const now = this.ac.currentTime, ahead = now + 0.35;
    // held up while the audio ran on (a long frame, a replay wound on): what was missed is not played late, all of it
    // at once. The music goes on from here
    if (this.next < now - LATE) this.next = now + 0.05;
    while (this.next < ahead) {
      const was = this.playing;
      if (this.stale() && (!was || was.theme.beats.includes(this.step % was.theme.bar))) { this.turn(this.next); this.playing = { mood: this.mood, theme: this.theme, boss: this.boss }; }
      const p = this.playing!, e = eighthOf(p.mood, p.theme, p.boss);
      // the pressure eases towards where it is now, an eighth at a time (about four seconds to swell fully)
      this.pressure += (this.target - this.pressure) * 0.08;
      if (this.step % p.theme.bar === 0) this.soft.frequency.setTargetAtTime(2600 + 2600 * this.pressure, this.next, 0.8);
      for (const n of notesAt(p.mood, this.step, this.pressure, p.theme, p.boss, this.played)) playNote(this.ac, this.part, n, this.next + n.at * e);
      this.next += e;
      this.step++; this.played++;
    }
  }
}
