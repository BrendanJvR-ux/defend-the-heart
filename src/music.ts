// Background music, made on the fly with the Web Audio API like the sound effects (no files): a slow pad in A minor,
// with sparse bell notes between waves, a running arpeggio during a wave and darker chords under a boss; it follows
// the pressure on the defence, thickening and brightening as pathogens close in and the organ weakens. It plays
// through the sound's master volume, so the Sound button (and M) mutes it too; Settings sets how loud it is.

/** What the music is doing: calm (building, the menu), a wave, a boss on the map, or nothing. */
export type Mood = 'calm' | 'wave' | 'boss' | 'off';
/** How loud the music was, as Settings chose it before the volume sliders (still read from older settings). */
export type MusicLevel = 'on' | 'quiet' | 'off';
export const MUSIC_GAIN: Record<MusicLevel, number> = { on: 1, quiet: 0.45, off: 0 };

/** A note to play: its MIDI number, when (in eighths from the step's start), how long (seconds), what voice, how loud. */
export interface Note { midi: number; at: number; dur: number; voice: 'pad' | 'bass' | 'arp' | 'bell' | 'pulse'; vol: number }

/** Beats a minute for each mood (an eighth is half a beat). */
export const TEMPO: Record<Exclude<Mood, 'off'>, number> = { calm: 66, wave: 92, boss: 92 };

// four bars a phrase, a chord a bar: i – VI – III – VII in A minor; under a boss, i – iv – V – i
const CHORDS = {
  calm: [[57, 60, 64], [53, 57, 60], [55, 60, 64], [55, 59, 62]],
  boss: [[57, 60, 64], [57, 62, 65], [56, 59, 64], [57, 60, 64]],
};
const ROOTS = { calm: [45, 41, 48, 43], boss: [45, 50, 40, 45] };
/** The A minor scale, for the bells. */
const SCALE = [69, 71, 72, 74, 76, 79, 81];

/** A small seeded random source, so a given step always sounds the same. */
const hash = (n: number) => { const x = Math.sin(n * 12.9898) * 43758.5453; return x - Math.floor(x); };

/** How much pressure the defence is under (0 to 1), for the music to follow: pathogens close to the organ (in the last
 *  stretch of their vessel), how many are on the map, how much health is gone, and a boss. Pure, so it is tested. */
export function pressureOf(x: { near: number; count: number; health: number; boss: boolean }): number {
  const v = 0.45 * Math.min(1, x.near / 4) + 0.2 * Math.min(1, x.count / 25) + 0.35 * Math.max(0, Math.min(1, 1 - x.health)) + (x.boss ? 0.2 : 0);
  return Math.max(0, Math.min(1, v));
}

/** The notes for eighth number `step` (counted from the music's start) in this mood, at a pressure (0 to 1): as it
 *  rises the music thickens (a low pulse on the beat from 0.35, the arpeggio doubled an octave up from 0.55, a tense
 *  pulse on every eighth from 0.8); between waves, low health thins the bells. Pure, so it is tested. */
export function notesAt(mood: Mood, step: number, pressure = 0): Note[] {
  if (mood === 'off') return [];
  const bar = Math.floor(step / 8), inBar = step % 8, k = bar % 4;
  const chords = mood === 'boss' ? CHORDS.boss : CHORDS.calm, roots = mood === 'boss' ? ROOTS.boss : ROOTS.calm;
  const chord = chords[k], beat = 60 / TEMPO[mood] / 2;
  const out: Note[] = [];
  // the pad: the bar's chord, held for the whole bar
  if (inBar === 0) for (const m of chord) out.push({ midi: m, at: 0, dur: beat * 8.4, voice: 'pad', vol: mood === 'calm' ? 0.16 : 0.13 });
  // the bass: the chord's root on the first beat (and the third, in a wave)
  if (inBar === 0 || (mood !== 'calm' && inBar === 4)) out.push({ midi: roots[k], at: 0, dur: beat * 3.5, voice: 'bass', vol: 0.22 });
  if (mood === 'calm') {
    // now and then a bell from the scale, on a beat (fewer as the organ weakens)
    if (inBar % 2 === 0 && hash(step + 7) < 0.35 * (1 - 0.6 * pressure)) out.push({ midi: SCALE[Math.floor(hash(step * 3 + 1) * SCALE.length)], at: 0, dur: beat * 6, voice: 'bell', vol: 0.14 });
  } else {
    // a wave: the chord's notes an octave up, running in eighths
    const order = [0, 1, 2, 1, 2, 0, 2, 1];
    out.push({ midi: chord[order[inBar]] + 12, at: 0, dur: beat * 0.9, voice: 'arp', vol: 0.1 });
    // a boss, or the pressure building: a low pulse on every beat, louder as it grows
    if ((mood === 'boss' || pressure >= 0.35) && inBar % 2 === 0) out.push({ midi: roots[k] - 12, at: 0, dur: beat * 0.7, voice: 'pulse', vol: mood === 'boss' ? 0.12 : 0.06 + 0.08 * pressure });
    // under real pressure the arpeggio is doubled an octave up, on the off-beats
    if (pressure >= 0.55 && inBar % 2 === 1) out.push({ midi: chord[order[inBar]] + 24, at: 0, dur: beat * 0.6, voice: 'arp', vol: 0.05 + 0.05 * pressure });
    // and close to breaking, a tense pulse on every eighth
    if (pressure >= 0.8) out.push({ midi: roots[k] - 12 + (inBar % 2 ? 1 : 0), at: 0, dur: beat * 0.45, voice: 'pulse', vol: 0.05 });
  }
  return out;
}

const hz = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12);

/** Plays the music on an audio context, through `out`: schedules a little ahead, eighth by eighth. */
export class Music {
  private mood: Mood = 'off';
  /** The mood being played: it takes up a new one only at the start of a bar, so the harmony never jumps mid-chord. */
  private playing: Mood = 'off';
  private step = 0;
  private next = 0;
  private bus: GainNode;
  private soft: BiquadFilterNode;
  /** The pressure the music follows (eased, so it swells and settles over a few seconds rather than jumping). */
  private pressure = 0;
  private target = 0;
  private timer: ReturnType<typeof setInterval> | null = null;
  constructor(private ac: AudioContext, out: AudioNode, gain: number) {
    this.bus = ac.createGain(); this.bus.gain.value = gain;
    // a gentle low-pass takes the edge off every voice
    const soft = ac.createBiquadFilter(); soft.type = 'lowpass'; soft.frequency.value = 3200;
    this.bus.connect(soft); soft.connect(out); this.soft = soft;
  }
  /** How loud (0 to 1, Settings' music volume). */
  setLevel(gain: number) { this.bus.gain.setTargetAtTime(gain, this.ac.currentTime, 0.3); }
  /** The pressure on the defence now (0 to 1, see pressureOf): the music opens up and thickens as it rises. */
  setPressure(p: number) { this.target = Math.max(0, Math.min(1, p)); }
  /** Change the mood: the new one starts at the next bar. */
  setMood(mood: Mood) {
    if (mood === this.mood) return;
    this.mood = mood;
    if (mood === 'off') { if (this.timer) clearInterval(this.timer); this.timer = null; return; }
    if (!this.timer) { this.next = this.ac.currentTime + 0.1; this.step = 0; this.playing = mood; this.timer = setInterval(() => this.schedule(), 100); }
  }
  private schedule() {
    if (this.mood === 'off') return;
    const ahead = this.ac.currentTime + 0.35;
    while (this.next < ahead) {
      if (this.step % 8 === 0) this.playing = this.mood;
      if (this.playing === 'off') return;
      // the pressure eases towards where it is now, an eighth at a time (about four seconds to swell fully)
      this.pressure += (this.target - this.pressure) * 0.08;
      if (this.step % 8 === 0) this.soft.frequency.setTargetAtTime(2600 + 2600 * this.pressure, this.next, 0.8);
      for (const n of notesAt(this.playing, this.step, this.pressure)) this.play(n, this.next);
      this.next += 60 / TEMPO[this.playing] / 2;
      this.step++;
    }
  }
  private play(n: Note, t: number) {
    const ac = this.ac, o = ac.createOscillator(), g = ac.createGain(), f = hz(n.midi);
    o.type = n.voice === 'pad' ? 'triangle' : n.voice === 'arp' ? 'triangle' : n.voice === 'pulse' ? 'sawtooth' : 'sine';
    o.frequency.value = f;
    const attack = n.voice === 'pad' ? 1.2 : n.voice === 'bell' ? 0.01 : 0.02;
    const end = t + n.dur;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(n.vol, t + Math.min(attack, n.dur * 0.5));
    g.gain.exponentialRampToValueAtTime(0.0001, end);
    o.connect(g); g.connect(this.bus);
    o.start(t); o.stop(end + 0.05);
    // the pad is doubled a few cents sharp, for warmth
    if (n.voice === 'pad') {
      const o2 = ac.createOscillator(); o2.type = 'sine'; o2.frequency.value = f * 1.004;
      o2.connect(g); o2.start(t); o2.stop(end + 0.05);
    }
  }
}
