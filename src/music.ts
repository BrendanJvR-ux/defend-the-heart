// Background music, made on the fly with the Web Audio API like the sound effects (no files): a slow pad in A minor,
// with sparse bell notes between waves, a running arpeggio during a wave and darker chords under a boss. It plays
// through the sound's master volume, so the Sound button (and M) mutes it too; Settings sets how loud it is.

/** What the music is doing: calm (building, the menu), a wave, a boss on the map, or nothing. */
export type Mood = 'calm' | 'wave' | 'boss' | 'off';
/** How loud the music is, as Settings chooses it. */
export type MusicLevel = 'on' | 'quiet' | 'off';
export const MUSIC_GAIN: Record<MusicLevel, number> = { on: 0.32, quiet: 0.13, off: 0 };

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

/** The notes for eighth number `step` (counted from the music's start) in this mood. Pure, so it is tested. */
export function notesAt(mood: Mood, step: number): Note[] {
  if (mood === 'off') return [];
  const bar = Math.floor(step / 8), inBar = step % 8, k = bar % 4;
  const chords = mood === 'boss' ? CHORDS.boss : CHORDS.calm, roots = mood === 'boss' ? ROOTS.boss : ROOTS.calm;
  const chord = chords[k], beat = 60 / TEMPO[mood] / 2;
  const out: Note[] = [];
  // the pad: the bar's chord, held for the whole bar
  if (inBar === 0) for (const m of chord) out.push({ midi: m, at: 0, dur: beat * 8.4, voice: 'pad', vol: mood === 'calm' ? 0.05 : 0.04 });
  // the bass: the chord's root on the first beat (and the third, in a wave)
  if (inBar === 0 || (mood !== 'calm' && inBar === 4)) out.push({ midi: roots[k], at: 0, dur: beat * 3.5, voice: 'bass', vol: 0.11 });
  if (mood === 'calm') {
    // now and then a bell from the scale, on a beat
    if (inBar % 2 === 0 && hash(step + 7) < 0.35) out.push({ midi: SCALE[Math.floor(hash(step * 3 + 1) * SCALE.length)], at: 0, dur: beat * 6, voice: 'bell', vol: 0.045 });
  } else {
    // a wave: the chord's notes an octave up, running in eighths
    const order = [0, 1, 2, 1, 2, 0, 2, 1];
    out.push({ midi: chord[order[inBar]] + 12, at: 0, dur: beat * 0.9, voice: 'arp', vol: 0.035 });
    // a boss: a low pulse on every beat
    if (mood === 'boss' && inBar % 2 === 0) out.push({ midi: roots[k] - 12, at: 0, dur: beat * 0.7, voice: 'pulse', vol: 0.09 });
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
  private timer: ReturnType<typeof setInterval> | null = null;
  constructor(private ac: AudioContext, out: AudioNode, level: MusicLevel) {
    this.bus = ac.createGain(); this.bus.gain.value = MUSIC_GAIN[level];
    // a gentle low-pass takes the edge off every voice
    const soft = ac.createBiquadFilter(); soft.type = 'lowpass'; soft.frequency.value = 2400;
    this.bus.connect(soft); soft.connect(out);
  }
  setLevel(level: MusicLevel) { this.bus.gain.setTargetAtTime(MUSIC_GAIN[level], this.ac.currentTime, 0.3); }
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
      for (const n of notesAt(this.playing, this.step)) this.play(n, this.next);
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
