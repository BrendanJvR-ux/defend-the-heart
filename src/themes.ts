// The organs' and the bosses' own voices. Every organ has a key, a metre, a pace, four chords, a tune and a set of
// instruments of its own, and every boss a call of its own; the music (music.ts) and the sound effects (sound.ts,
// figures.ts) read them from here. Nothing in this file makes a sound or touches the game: it is notes and numbers,
// so it is tested note by note. The heart's is the music the game always had (A minor, i – VI – III – VII).
//
// Why each organ sounds as it does:
//   heart      A minor, bowed strings and no drum: its own lub-dub is its drum.
//   lungs      D dorian in six, a breath in and a breath out: an airy pad, a flute, a soft shaker.
//   liver      G mixolydian, warm and hard at work: a reed organ, a horn, a walking plucked bass, brushes.
//   kidney     B minor in 3 + 3 + 2, the filter: drops of water that echo, a kalimba, chords that climb to a last stand.
//   spleen     E phrygian over a bass that never leaves E, dark and full of blood: low strings, a low reed, a slow drum.
//   marrow     F major, where cells are born: a xylophone (bone), a music box, woodblocks, the quickest of all.
//   stomach    F sharp in the sour "Spanish" scale, in a lurching six: a queasy pad, a bass that blubs, a nasal reed.
//   lymph node B flat major, the defenders' own house: a choir and chimes at rest, a march when a wave comes.
//   skin       C minor in bare fifths, a drum's skin: hand drums first, a plucked string, a rough fiddle.
//   knee       C sharp harmonic minor, a waltz on little blood: a thin pad, plucked strings, a woodblock's tock.
//   eye        E flat lydian, alone behind its barrier: glass, a whistle, and no drum at all.

import type { BossType, OrganKind } from './config';

/** The scales, as seven steps in semitones above the tonic. ("Spanish" is the phrygian with a major third.) */
export const SCALES = {
  aeolian: [0, 2, 3, 5, 7, 8, 10], dorian: [0, 2, 3, 5, 7, 9, 10], phrygian: [0, 1, 3, 5, 7, 8, 10], lydian: [0, 2, 4, 6, 7, 9, 11],
  mixolydian: [0, 2, 4, 5, 7, 9, 10], ionian: [0, 2, 4, 5, 7, 9, 11], harmonic: [0, 2, 3, 5, 7, 8, 11], spanish: [0, 1, 4, 5, 7, 8, 10],
} as const;
export type ScaleName = keyof typeof SCALES;

/** What plays each part. */
export type PadTone = 'warm' | 'air' | 'reed' | 'glass' | 'strings' | 'woozy' | 'choir' | 'shimmer';
export type PluckTone = 'harp' | 'bell' | 'xylo' | 'tine' | 'drop' | 'glass' | 'pizz' | 'chime';
export type LeadTone = 'bowed' | 'flute' | 'horn' | 'reed' | 'tine' | 'voice' | 'whistle' | 'glass' | 'chime' | 'ooze' | 'whine';
export type BassTone = 'sine' | 'round' | 'pluck' | 'bloop' | 'drone';
export interface Kit { pad: PadTone; arp: PluckTone; bell: PluckTone; lead: LeadTone; bass: BassTone }

/** Drums, a line each, an eighth a number: how hard it is struck there (0 not at all, 1 full). */
export interface DrumLines { kick?: number[]; tom?: number[]; tick?: number[]; shake?: number[]; brush?: number[] }
/** A bar of a tune: each note when it starts (eighths into the bar), how many steps of the scale above the bar's
 *  chord's root it is, and how many eighths it lasts. Written against the chord, a bar's shape moves with the chords. */
export type Shape = [at: number, rel: number, len: number][];

export interface Theme {
  id: OrganKind;
  /** Its key: the tonic (a MIDI note, 48 to 63: its chords sit round it) and its scale. */
  tonic: number; scale: ScaleName;
  /** Eighths in a bar (8: four beats; 6: two beats of three, or three of two), and the eighths that are beats. */
  bar: 6 | 8; beats: number[];
  /** Beats a minute (two eighths a beat) between waves and in one. */
  tempo: { calm: number; wave: number };
  /** Four bars a phrase, a chord a bar: the step of the scale each bar's chord stands on. */
  chords: [number, number, number, number];
  /** A chord's three notes: a triad, or the root, its fifth and its octave. */
  chord: 'triad' | 'fifths';
  /** The running figure of a wave, an eighth each: which note of the chord (0 the lowest; 3 the lowest an octave up), or a rest. */
  arp: (number | null)[];
  /** Its notes echo (an eighth and a half later, softer): water, glass. */
  echo?: boolean;
  /** The bass: when it sounds in a bar, and on which note of the chord (0 the root, 1 the third, 2 the fifth); `pedal`:
   *  it stays on the tonic whatever the chord. */
  bass: { calm: [at: number, tone: 0 | 1 | 2][]; wave: [at: number, tone: 0 | 1 | 2][]; pedal?: boolean };
  kit: Kit;
  /** Its tune: the shape of a phrase's first three bars, and of its last. `low`: sung an octave down. */
  tune: { a: Shape; b: Shape; low?: boolean };
  /** Its drums in a wave; those added once the defence is pressed; and what is left of them between waves. */
  drums: DrumLines; push?: DrumLines; rest?: DrumLines;
  /** The notes its bells, its tunes and its kills sing: seven, in semitones above the tonic. */
  sings: number[];
  /** How often a bell rings between waves (the chance on each beat), and how loud its pad is against the rest of its
   *  band (the heart's: 1; a knee's is thin, a skin's, low and bare, is given more). */
  bells: number; hush?: number;
  /** Its fanfares stand on the major chord this many semitones above the tonic. */
  bright: number;
  /** Its blood under everything: how dark the rush is (the low-pass, Hz) and how much of it there is. */
  bed: { cutoff: number; level: number };
  /** How loud its whole band plays, between waves and in one (and under a boss), beside the heart's, which has none:
   *  measured, so that no organ's music is much quieter or louder than another's. (Each was rendered as the game
   *  plays it and set beside the heart's in the same mood, half by what a good pair of headphones gives and half by
   *  what the ear and a small speaker make of it; the levels bring each within a decibel and a half.) */
  level?: { calm: number; wave: number };
}

export const THEMES: Record<OrganKind, Theme> = {
  heart: {
    id: 'heart', tonic: 57, scale: 'aeolian', bar: 8, beats: [0, 2, 4, 6], tempo: { calm: 66, wave: 92 }, chords: [0, 5, 2, 6], chord: 'triad',
    arp: [0, 1, 2, 1, 2, 0, 2, 1], bass: { calm: [[0, 0]], wave: [[0, 0], [4, 0]] },
    kit: { pad: 'warm', arp: 'harp', bell: 'bell', lead: 'bowed', bass: 'sine' },
    tune: { a: [[0, 2, 2], [2, 4, 2], [4, 3, 1], [5, 2, 3]], b: [[0, 2, 2], [2, 1, 2], [4, 0, 4]] },
    drums: {}, push: { shake: [0, 0.5, 0, 0.5, 0, 0.5, 0, 0.5] },
    sings: [0, 2, 3, 5, 7, 10, 12], bells: 0.35, bright: 3, bed: { cutoff: 170, level: 1 },
  },
  lungs: {
    id: 'lungs', tonic: 62, scale: 'dorian', bar: 6, beats: [0, 3], tempo: { calm: 58, wave: 84 }, chords: [0, 3, 0, 6], chord: 'triad',
    arp: [0, 1, 2, 3, 2, 1], bass: { calm: [[0, 0]], wave: [[0, 0], [3, 2]] },
    kit: { pad: 'air', arp: 'bell', bell: 'glass', lead: 'flute', bass: 'round' },
    tune: { a: [[0, 4, 3], [3, 2, 2], [5, 1, 1]], b: [[0, 2, 3], [3, 0, 3]] },
    drums: { shake: [0.5, 0.2, 0.3, 0.5, 0.2, 0.3] }, push: { tom: [0.6, 0, 0, 0.4, 0, 0] },
    sings: [0, 2, 3, 5, 7, 9, 12], bells: 0.3, bright: 3, bed: { cutoff: 240, level: 1 },
  },
  liver: {
    id: 'liver', tonic: 55, scale: 'mixolydian', bar: 8, beats: [0, 2, 4, 6], tempo: { calm: 72, wave: 96 }, chords: [0, 6, 3, 0], chord: 'triad',
    arp: [null, 0, null, 1, null, 2, null, 1], bass: { calm: [[0, 0], [4, 2]], wave: [[0, 0], [2, 1], [4, 2], [6, 1]] },
    kit: { pad: 'reed', arp: 'pizz', bell: 'harp', lead: 'horn', bass: 'pluck' },
    tune: { a: [[0, 0, 3], [3, 2, 1], [4, 4, 4]], b: [[0, 4, 2], [2, 2, 2], [4, 0, 4]] },
    drums: { kick: [0.8, 0, 0, 0, 0.6, 0, 0, 0], brush: [0.25, 0.15, 0.6, 0.15, 0.25, 0.15, 0.6, 0.15] }, push: { tick: [0, 0, 0, 0.4, 0, 0, 0, 0.4] },
    sings: [0, 2, 4, 7, 9, 10, 12], bells: 0.25, bright: 0, bed: { cutoff: 150, level: 1.1 }, level: { calm: 1.35, wave: 1.25 },
  },
  kidney: {
    id: 'kidney', tonic: 59, scale: 'aeolian', bar: 8, beats: [0, 3, 6], tempo: { calm: 70, wave: 104 }, chords: [0, 3, 5, 6], chord: 'triad',
    arp: [0, null, 2, 1, null, 2, 3, null], echo: true, bass: { calm: [[0, 0]], wave: [[0, 0], [3, 0], [6, 2]] },
    kit: { pad: 'glass', arp: 'drop', bell: 'drop', lead: 'tine', bass: 'round' },
    tune: { a: [[0, 4, 1], [1, 2, 2], [3, 4, 1], [4, 2, 2], [6, 1, 2]], b: [[0, 2, 3], [3, 1, 3], [6, 0, 2]] },
    drums: { kick: [0.7, 0, 0, 0.5, 0, 0, 0.5, 0] }, push: { shake: [0.3, 0.3, 0.3, 0.3, 0.3, 0.3, 0.3, 0.3] },
    sings: [0, 3, 5, 7, 10, 12, 15], bells: 0.5, bright: 3, bed: { cutoff: 300, level: 1.15 }, level: { calm: 1.2, wave: 1 },
  },
  spleen: {
    id: 'spleen', tonic: 52, scale: 'phrygian', bar: 8, beats: [0, 2, 4, 6], tempo: { calm: 60, wave: 88 }, chords: [0, 6, 1, 0], chord: 'triad',
    arp: [0, null, 1, null, 2, null, 1, null], bass: { calm: [[0, 0]], wave: [[0, 0], [4, 0]], pedal: true },
    kit: { pad: 'strings', arp: 'harp', bell: 'chime', lead: 'reed', bass: 'drone' },
    tune: { a: [[0, 0, 4], [4, 1, 2], [6, 0, 2]], b: [[0, 0, 2], [2, -1, 2], [4, 0, 4]], low: true },
    drums: { kick: [0.9, 0, 0, 0, 0, 0, 0.4, 0], tom: [0, 0, 0, 0, 0.5, 0, 0, 0] }, push: { shake: [0, 0.25, 0, 0.25, 0, 0.25, 0, 0.25] }, rest: { kick: [0.5, 0, 0, 0, 0, 0, 0, 0] },
    sings: [0, 1, 5, 7, 8, 12, 13], bells: 0.2, bright: 8, bed: { cutoff: 130, level: 1.2 }, level: { calm: 1.3, wave: 1.2 },
  },
  marrow: {
    id: 'marrow', tonic: 53, scale: 'ionian', bar: 8, beats: [0, 2, 4, 6], tempo: { calm: 80, wave: 112 }, chords: [0, 5, 3, 4], chord: 'triad',
    arp: [0, 2, 1, 2, 0, 2, 1, 3], bass: { calm: [[0, 0], [4, 2]], wave: [[0, 0], [4, 2], [6, 0]] },
    kit: { pad: 'warm', arp: 'xylo', bell: 'xylo', lead: 'tine', bass: 'pluck' },
    tune: { a: [[0, 2, 1], [1, 4, 1], [2, 7, 2], [4, 4, 1], [5, 2, 1], [6, 4, 2]], b: [[0, 4, 1], [1, 3, 1], [2, 2, 1], [3, 1, 1], [4, 0, 4]] },
    drums: { kick: [0.7, 0, 0, 0, 0.7, 0, 0, 0], tick: [0, 0.5, 0, 0.5, 0, 0.5, 0, 0.7] }, push: { shake: [0.3, 0, 0.3, 0, 0.3, 0, 0.3, 0] }, rest: { tick: [0, 0, 0, 0, 0, 0, 0, 0.3] },
    sings: [0, 2, 4, 7, 9, 12, 14], bells: 0.55, bright: 0, bed: { cutoff: 200, level: 0.9 }, level: { calm: 1.05, wave: 1 },
  },
  stomach: {
    id: 'stomach', tonic: 54, scale: 'spanish', bar: 6, beats: [0, 3], tempo: { calm: 56, wave: 80 }, chords: [0, 1, 0, 6], chord: 'triad',
    arp: [0, null, 2, 1, null, 2], bass: { calm: [[0, 0]], wave: [[0, 0], [3, 0], [5, 2]] },
    kit: { pad: 'woozy', arp: 'drop', bell: 'drop', lead: 'reed', bass: 'bloop' },
    tune: { a: [[0, 0, 2], [2, 1, 1], [3, 2, 2], [5, 1, 1]], b: [[0, 2, 3], [3, 1, 2], [5, 0, 1]] },
    drums: { tom: [0.8, 0, 0, 0.5, 0, 0.3] }, push: { shake: [0, 0.3, 0.3, 0, 0.3, 0.3] },
    sings: [0, 1, 4, 5, 7, 8, 12], bells: 0.35, bright: 0, bed: { cutoff: 140, level: 1 }, level: { calm: 1.1, wave: 1.05 },
  },
  lymphnode: {
    id: 'lymphnode', tonic: 58, scale: 'ionian', bar: 8, beats: [0, 2, 4, 6], tempo: { calm: 63, wave: 90 }, chords: [0, 3, 0, 4], chord: 'triad',
    arp: [0, null, 1, null, 2, null, 1, null], bass: { calm: [[0, 0]], wave: [[0, 0], [4, 2]] },
    kit: { pad: 'choir', arp: 'harp', bell: 'chime', lead: 'voice', bass: 'round' },
    tune: { a: [[0, 2, 4], [4, 3, 2], [6, 2, 2]], b: [[0, 4, 2], [2, 3, 2], [4, 2, 4]] },
    drums: { kick: [0.8, 0, 0, 0, 0.8, 0, 0, 0], tick: [0, 0, 0.6, 0, 0, 0, 0.6, 0.3] }, push: { shake: [0, 0.25, 0, 0.25, 0, 0.25, 0, 0.25] },
    sings: [0, 2, 4, 5, 7, 9, 12], bells: 0.35, bright: 0, bed: { cutoff: 180, level: 0.8 },
  },
  skin: {
    id: 'skin', tonic: 48, scale: 'aeolian', bar: 8, beats: [0, 3, 6], tempo: { calm: 76, wave: 108 }, chords: [0, 6, 5, 6], chord: 'fifths',
    arp: [0, null, 1, 2, null, 1, 0, null], bass: { calm: [[0, 0]], wave: [[0, 0], [3, 0], [6, 0]] },
    kit: { pad: 'reed', arp: 'pizz', bell: 'pizz', lead: 'bowed', bass: 'pluck' },
    tune: { a: [[0, 0, 2], [2, 2, 1], [3, 3, 1], [4, 4, 2], [6, 2, 2]], b: [[0, 4, 2], [2, 3, 1], [3, 2, 1], [4, 0, 4]] },
    drums: { tom: [0.9, 0, 0, 0.5, 0, 0, 0.7, 0], tick: [0, 0, 0.5, 0, 0.5, 0.3, 0, 0.5], shake: [0.3, 0.2, 0.2, 0.3, 0.2, 0.2, 0.3, 0.2] }, push: { kick: [0.6, 0, 0, 0, 0.6, 0, 0, 0] },
    rest: { tom: [0.7, 0, 0, 0.35, 0, 0, 0.5, 0] },
    sings: [0, 3, 5, 7, 10, 12, 15], bells: 0.35, hush: 1.3, bright: 3, bed: { cutoff: 220, level: 0.7 }, level: { calm: 1.35, wave: 1.2 },
  },
  knee: {
    id: 'knee', tonic: 61, scale: 'harmonic', bar: 6, beats: [0, 2, 4], tempo: { calm: 69, wave: 100 }, chords: [0, 5, 3, 4], chord: 'triad',
    arp: [null, null, 1, 2, 3, 2], bass: { calm: [[0, 0]], wave: [[0, 0]] },
    kit: { pad: 'warm', arp: 'pizz', bell: 'tine', lead: 'bowed', bass: 'round' },
    tune: { a: [[0, 4, 2], [2, 2, 2], [4, 1, 2]], b: [[0, 2, 2], [2, 4, 2], [4, 6, 2]] },
    drums: { tick: [0.8, 0, 0.4, 0, 0.4, 0] }, push: { shake: [0, 0.3, 0, 0.3, 0, 0.3] }, rest: { tick: [0.4, 0, 0, 0, 0.2, 0] },
    sings: [0, 2, 3, 7, 8, 11, 12], bells: 0.2, hush: 0.55, bright: 8, bed: { cutoff: 160, level: 0.55 }, level: { calm: 1.35, wave: 1.3 },
  },
  eye: {
    id: 'eye', tonic: 63, scale: 'lydian', bar: 8, beats: [0, 2, 4, 6], tempo: { calm: 52, wave: 84 }, chords: [0, 1, 5, 1], chord: 'triad',
    arp: [0, null, null, 2, null, 1, null, null], echo: true, bass: { calm: [[0, 0]], wave: [[0, 0]] },
    kit: { pad: 'shimmer', arp: 'glass', bell: 'glass', lead: 'whistle', bass: 'sine' },
    tune: { a: [[0, 4, 4], [4, 3, 2], [6, 2, 2]], b: [[0, 2, 4], [4, 0, 4]] },
    drums: {}, push: { tick: [0, 0, 0.3, 0, 0, 0, 0.3, 0] },
    sings: [0, 2, 4, 6, 7, 12, 14], bells: 0.6, bright: 0, bed: { cutoff: 190, level: 0.5 }, level: { calm: 0.85, wave: 1 },
  },
};
/** The heart's: the game's own theme, played in the menus and wherever no organ is named. */
export const HOME: Theme = THEMES.heart;
export const themeOf = (id?: string): Theme => (id && Object.prototype.hasOwnProperty.call(THEMES, id) ? THEMES[id as OrganKind] : HOME);
export const scaleOf = (t: Theme): readonly number[] => SCALES[t.scale];

const pc = (m: number) => ((m % 12) + 12) % 12;
/** The lowest note at or above `low` that is the same note as `m` in some octave. */
const above = (m: number, low: number) => low + pc(m - low);
/** The note on step `n` of the organ's scale (0 the tonic, 7 its octave, below 0 under it); of another scale on its
 *  tonic if one is given. */
export const stepMidi = (t: Theme, n: number, scale: readonly number[] = scaleOf(t)): number => t.tonic + 12 * Math.floor(n / 7) + scale[((n % 7) + 7) % 7];

/** Under a boss every organ turns to the same dark chords on its own tonic: i – iv – V – i, in its minor with the
 *  seventh raised. */
const BOSS_CHORDS = [0, 3, 4, 0];
/** The chord of bar `bar` (four bars a phrase): three notes, lowest first, set close round the tonic so one chord
 *  moves to the next by the smallest steps. */
export function chordOf(t: Theme, boss: boolean, bar: number): number[] {
  const k = ((bar % 4) + 4) % 4, scale = boss ? SCALES.harmonic : scaleOf(t), deg = boss ? BOSS_CHORDS[k] : t.chords[k], low = t.tonic + (boss ? -1 : -4);
  if (!boss && t.chord === 'fifths') { const r = above(stepMidi(t, deg, scale), low); return [r, r + 7, r + 12]; }
  return [0, 2, 4].map((i) => above(stepMidi(t, deg + i, scale), low)).sort((a, b) => a - b);
}
/** The bass note of bar `bar`: the chord's root, more than an octave under the chords (the tonic throughout, where
 *  the organ holds a pedal). */
export function rootOf(t: Theme, boss: boolean, bar: number): number {
  const k = ((bar % 4) + 4) % 4;
  if (boss) return above(stepMidi(t, BOSS_CHORDS[k], SCALES.harmonic), t.tonic - 17);
  return above(t.bass.pedal ? t.tonic : stepMidi(t, t.chords[k]), t.tonic - 16);
}

/** How far above the bar's bass note a walking bass steps: onto the chord's root (0), its third (1) or its fifth (2),
 *  in semitones. A bass that holds a pedal stays where it is; bare fifths have no third, so both are the fifth. */
export function toneOf(t: Theme, bar: number, i: 0 | 1 | 2): number {
  if (!i || t.bass.pedal) return 0;
  if (t.chord === 'fifths') return 7;
  const deg = t.chords[((bar % 4) + 4) % 4];
  return pc(stepMidi(t, deg + 2 * i) - stepMidi(t, deg));
}

/** The organ's tonic in a register: the lowest of its octaves at or above the MIDI note `low`. */
export const tonicAbove = (t: Theme, low: number): number => low + pc(t.tonic - low);
/** Where the organ's hand drum is tuned: on its fifth, and no lower than a phone's speaker plays (165 Hz and up). */
export const handDrum = (t: Theme): number => tonicAbove(t, 45) + 7;
/** A MIDI note's pitch in hertz (A above middle C, 69, is 440). */
export const hzOf = (midi: number): number => 440 * Math.pow(2, (midi - 69) / 12);

const nearest = (semis: number) => ((pc(semis) + 6) % 12) - 6;
/** How many semitones a fanfare written in C major for the heart is moved to stand on this organ's bright chord
 *  (never more than a tritone either way), and one written on A for its tonic. */
export const brightShift = (t: Theme): number => nearest(t.tonic + t.bright - 60);
export const tonicShift = (t: Theme): number => nearest(t.tonic - 57);

// ── The bosses ──
/** What a boss is, for the sound of its blows and its fall: a mass of bacteria, a virus, a parasite, a walled thing,
 *  or the body's own storm. */
export type BossFamily = 'mass' | 'virus' | 'parasite' | 'wall' | 'storm';
/** What its call is played on. */
export type Horn = 'brass' | 'reed' | 'glass' | 'chime' | 'ooze' | 'whine' | 'voice';
export interface BossVoice {
  family: BossFamily;
  /** Its call: steps of the minor scale on the organ's tonic (the seventh raised; 0 the tonic, 7 its octave, below 0
   *  under it), each with its length in eighths and, where it leaves the scale, a semitone down or up. */
  motif: [step: number, len: number, bend?: -1 | 1][];
  horn: Horn;
  /** An octave under the organ's tune, with it, or over it. */
  octave: -1 | 0 | 1;
  /** How fast the music goes under it, against the organ's wave. */
  pace: number;
  /** How hard its call is played: measured, so that every boss arrives about as loud as another (a low horn needs
   *  more than a high voice to be heard as well). */
  loud: number;
  /** Its drums (eight eighths; an organ that counts six takes the first six). */
  drums: DrumLines;
  /** It comes back: its call answers itself, lower and softer (the herpes virus, dormant and returning). */
  again?: boolean;
}
export const BOSS_VOICES: Record<BossType, BossVoice> = {
  // the mob: a stamping bunch of staph, and down to the fifth below
  colony: { family: 'mass', horn: 'brass', octave: -1, pace: 0.96, loud: 1.45, motif: [[0, 1], [0, 1], [2, 1], [0, 1], [-3, 2]], drums: { kick: [1, 0, 0.6, 0, 1, 0, 0.6, 0] } },
  // the mother virus, shedding: a shrill fall from the octave, over a swarm's hiss
  flu: { family: 'virus', horn: 'glass', octave: 0, pace: 1.04, loud: 0.7, motif: [[7, 1], [6, 1], [5, 1], [4, 3]], drums: { kick: [0.8, 0, 0, 0, 0, 0, 0, 0], shake: [0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5] } },
  // the meningococcus in its capsule: bare fifths, marching, with a clank
  meningo: { family: 'wall', horn: 'brass', octave: -1, pace: 1, loud: 1.2, motif: [[0, 2], [4, 2], [0, 2]], drums: { kick: [1, 0, 0, 0, 1, 0, 0, 0], tick: [0, 0, 0.7, 0, 0, 0, 0.7, 0] } },
  // the hepatitis giant: two slow notes a semitone apart, and the slowest of them all
  hepatitis: { family: 'mass', horn: 'brass', octave: -1, pace: 0.88, loud: 1.45, motif: [[0, 3], [1, 3, -1]], drums: { kick: [1, 0, 0, 0, 0, 0, 0, 0], tom: [0, 0, 0, 0, 0.6, 0, 0, 0] } },
  // the blood hijacker: a sly climb through the scale's widest step
  sepsis: { family: 'virus', horn: 'reed', octave: 0, pace: 1.02, loud: 0.75, motif: [[4, 1], [5, 1], [6, 1], [7, 3]], drums: { kick: [0.7, 0, 0, 0, 0, 0, 0, 0], tick: [0, 0, 0.5, 0, 0, 0.5, 0, 0.5] } },
  // the malaria parasite: a mosquito's whine, and a fever's shake in threes
  plasmodium: { family: 'parasite', horn: 'whine', octave: 0, pace: 1, loud: 1.15, motif: [[4, 4], [5, 2]], drums: { tom: [0.6, 0, 0, 0, 0, 0, 0, 0], shake: [0.5, 0.3, 0.3, 0.5, 0.3, 0.3, 0.5, 0.3] } },
  // the TB nodule behind its wall: a bell tolling, a fourth apart
  granuloma: { family: 'wall', horn: 'chime', octave: 0, pace: 0.9, loud: 0.85, motif: [[0, 4], [3, 2]], drums: { tom: [0.8, 0, 0, 0, 0, 0, 0, 0], tick: [0, 0, 0, 0, 0.6, 0, 0, 0] } },
  // the H. pylori swarm: a drill, then gone into the lining
  burrower: { family: 'mass', horn: 'reed', octave: -1, pace: 1.06, loud: 1.6, motif: [[0, 0.5], [1, 0.5, -1], [0, 0.5], [1, 0.5, -1], [0, 0.5], [1, 0.5, -1], [0, 1]], drums: { tom: [0.7, 0.4, 0.4, 0.4, 0.7, 0.4, 0.4, 0.4] } },
  // HIV in the defenders' own house: a hollow voice falling through the tritone
  hiv: { family: 'virus', horn: 'voice', octave: 0, pace: 0.94, loud: 0.65, motif: [[7, 2], [3, 2, 1], [2, 2]], drums: { kick: [0.6, 0, 0, 0, 0, 0, 0, 0] } },
  // the flesh-eater in its frenzy: stabs climbing off one note, the drums on every beat
  necrotizer: { family: 'mass', horn: 'brass', octave: 0, pace: 1.1, loud: 1, motif: [[0, 1], [2, 1], [0, 1], [3, 1], [0, 1], [4, 1]], drums: { kick: [1, 0, 1, 0, 1, 0, 1, 0], tom: [0, 0.5, 0, 0.5, 0, 0.5, 0, 0.5] } },
  // the herpes virus: a small turn that goes quiet and comes back
  herpes: { family: 'virus', horn: 'glass', octave: 0, pace: 0.96, loud: 0.85, motif: [[4, 1], [5, 1], [4, 2]], drums: { tick: [0, 0, 0, 0.4, 0, 0, 0, 0.4] }, again: true },
  // the MRSA superbug: the colony's stamp in armour, and it has learnt a new last note
  superbug: { family: 'wall', horn: 'brass', octave: -1, pace: 1, loud: 1.25, motif: [[0, 1], [0, 1], [2, 1], [0, 1], [3, 2]], drums: { kick: [1, 0, 0.6, 0, 1, 0, 0.6, 0], tick: [0, 0.5, 0, 0.5, 0, 0.5, 0, 0.5] } },
  // the trojan: a friendly major chord going up, the minor coming down as the mask slips
  trojan: { family: 'virus', horn: 'glass', octave: 0, pace: 1, loud: 1.15, motif: [[0, 1], [2, 1, 1], [4, 1], [2, 1], [0, 2]], drums: { kick: [0.7, 0, 0, 0, 0.5, 0, 0, 0] } },
  // the biofilm: two notes oozing up a third, under slime
  biofilm: { family: 'mass', horn: 'ooze', octave: -1, pace: 0.9, loud: 1.1, motif: [[0, 3], [2, 3]], drums: { tom: [0.7, 0, 0, 0, 0, 0, 0.4, 0] } },
  // the blood fluke: a worm's crawl, up and back and up
  fluke: { family: 'parasite', horn: 'ooze', octave: 0, pace: 0.98, loud: 0.8, motif: [[0, 1.5], [2, 1.5], [1, 1.5], [3, 1.5]], drums: { kick: [0.7, 0, 0, 0, 0, 0, 0, 0], shake: [0.4, 0, 0.4, 0, 0.4, 0, 0.4, 0] } },
  // the mimic: a fanfare, and its copy at twice the speed
  mimic: { family: 'mass', horn: 'reed', octave: 0, pace: 1, loud: 0.75, motif: [[0, 1], [2, 1], [4, 1], [7, 1], [0, 0.5], [2, 0.5], [4, 0.5], [7, 0.5]], drums: { kick: [0.7, 0, 0, 0, 0.7, 0, 0, 0], tick: [0, 0, 0.5, 0, 0, 0, 0.5, 0] } },
  // the plague: the old chant for the dead (Dies irae), on a tolling bell
  plague: { family: 'mass', horn: 'chime', octave: -1, pace: 0.92, loud: 1.1, motif: [[2, 1], [1, 1], [2, 1], [0, 1], [1, 1], [6, 1, -1], [0, 2]], drums: { tom: [0.9, 0, 0, 0, 0, 0, 0, 0] } },
  // the cytokine storm: the ward's alarm gone wild, over a roll of thunder, and the quickest
  storm: { family: 'storm', horn: 'glass', octave: 0, pace: 1.12, loud: 1.1, motif: [[4, 0.5], [5, 0.5], [4, 0.5], [5, 0.5], [6, 0.5], [7, 0.5], [6, 0.5], [7, 0.5]], drums: { kick: [1, 0, 0, 0, 1, 0, 0, 0], tom: [0.6, 0.6, 0.6, 0.6, 0.6, 0.6, 0.6, 0.6] } },
  // the Pandemic: the lament's four notes coming down from the octave, on everything
  pandemic: { family: 'virus', horn: 'brass', octave: -1, pace: 0.92, loud: 0.9, motif: [[7, 1.5], [6, 1.5, -1], [5, 1.5], [4, 1.5]], drums: { kick: [1, 0, 0, 0.6, 1, 0, 0, 0.6], tom: [0, 0, 0.6, 0, 0, 0, 0.6, 0], tick: [0, 0.4, 0, 0.4, 0, 0.4, 0, 0.4] } },
};
export const bossVoiceOf = (type?: string): BossVoice | null => (type && Object.prototype.hasOwnProperty.call(BOSS_VOICES, type) ? BOSS_VOICES[type as BossType] : null);
