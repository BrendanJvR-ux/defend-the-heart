// The short figures the sound effects play for what happens in a fight, as lists of cues: what to sound, not the
// sounding of it (that is sound.ts's). A kill's note; each of the five immune combinations; each of the infection's
// five in a duel; each boss's arrival, its turn to its second form and its fall. Every pitched sound is of the organ's
// own key (themes.ts), so a fight plays along with the organ's music, and every gesture is its own in every organ.
// Nothing here makes a sound, touches the game or uses chance, so it is tested cue by cue.

import { eighthOf, type Voice } from './music';
import { BOSS_VOICES, SCALES, handDrum, hzOf, scaleOf, stepMidi, tonicAbove, type Theme } from './themes';
import type { BossType } from './config';
import type { ComboId } from './synergy';
import type { AttackComboId } from './attackCombos';

/** One sound of a figure, `at` seconds after the figure begins, lasting `dur` seconds, placed from the left (`pan` −1)
 *  to the right (1): a note on one of the music's instruments (its pitch, its part and what plays it), a bare tone
 *  (for what glides, growls or booms: where it starts in hertz, its wave, how far it slides over its length, how
 *  quickly it speaks), or a breath of noise (the middle of its band, and how narrow the band is). */
export interface Cue {
  kind: 'note' | 'tone' | 'noise';
  at: number; dur: number; vol: number; pan: number;
  midi?: number; voice?: Voice; tone?: string;
  freq?: number; wave?: OscillatorType; slide?: number; attack?: number;
  q?: number;
}
const side = (x: number) => Math.max(-1, Math.min(1, x));
const note = (at: number, midi: number, dur: number, voice: Voice, tone: string, vol: number, pan = 0): Cue => ({ kind: 'note', at, dur, vol, pan: side(pan), midi, voice, tone });
const tone = (at: number, freq: number, dur: number, vol: number, pan = 0, o: { wave?: OscillatorType; slide?: number; attack?: number } = {}): Cue => ({ kind: 'tone', at, dur, vol, pan: side(pan), freq, ...o });
const hiss = (at: number, dur: number, freq: number, q: number, vol: number, pan = 0): Cue => ({ kind: 'noise', at, dur, vol, pan: side(pan), freq, q });
/** A step of the organ's scale counted from its tonic in a register (the lowest at or above `low`). */
const stepFrom = (t: Theme, low: number, n: number, scale: readonly number[] = scaleOf(t)) => stepMidi(t, n, scale) + tonicAbove(t, low) - t.tonic;

/** The combinations that have a figure: the five of the defence (synergy.ts's own list) and the infection's five in
 *  a duel (attackCombos.ts's), kept here so that the sound need not load the game's rules to know them. */
const DEFENCE: readonly ComboId[] = ['cascade', 'net', 'antiviral', 'degran', 'agglut'], ATTACK: readonly AttackComboId[] = ['superinfection', 'biofilm', 'pincer', 'stealth', 'outbreak'];
export const isCombo = (kind: string): kind is ComboId => (DEFENCE as readonly string[]).includes(kind);
export const isAttackCombo = (id: string): id is AttackComboId => (ATTACK as readonly string[]).includes(id);

/** What died, for the register of its note. */
export type Died = 'bacterium' | 'virus' | 'cell' | 'other';
/** Where each is heard, in hertz: a bacterium's pluck where it always was, a virus's tick high above it, an infected
 *  cell's sigh low. */
const REGISTER: Record<Exclude<Died, 'other'>, [number, number]> = { bacterium: [500, 660], virus: [1200, 1600], cell: [290, 370] };
/** The note a kill is plucked on: one of the organ's own in the register of what died (`r`, 0 to 1, picks which of
 *  them), and a streak of kills climbs the organ's scale from it, a step every three, an octave at most. */
export function killNote(t: Theme, died: Died, streak: number, r: number): number {
  const [lo, hi] = REGISTER[died === 'other' ? 'bacterium' : died], own: number[] = [];
  // (the steps of the scale from four octaves under the tonic to five over it: every note a speaker can play)
  for (let n = -28; n <= 35; n++) { const m = stepMidi(t, n), f = hzOf(m); if (f >= lo && f <= hi) own.push(n); }
  const n = own[Math.min(own.length - 1, Math.floor(Math.max(0, r) * own.length))];
  return stepMidi(t, n + Math.min(7, Math.floor(Math.max(0, streak) / 3)));
}

/** An immune combination's figure, in the organ's key, for how many it caught, heard where it happened. */
export function comboFigure(kind: ComboId, t: Theme, caught = 1, pan = 0): Cue[] {
  const c = Math.max(1, Math.floor(caught)), out: Cue[] = [];
  if (kind === 'cascade') {
    // a run tumbling down the organ's notes to its tonic, a note for each it caught, quickening and fanning out, and a
    // burst on the last
    const n = Math.min(7, 2 + c);
    let at = 0;
    for (let i = 0; i < n; i++) { out.push(note(at, stepFrom(t, 72, n - 1 - i), 0.12, 'arp', 'xylo', 0.07, pan + (i % 2 ? 1 : -1) * 0.03 * (i + 1))); if (i < n - 1) at += 0.07 * Math.pow(0.9, i); }
    out.push(hiss(at + 0.02, 0.16, 2800, 1.3, 0.07, pan), tone(at + 0.02, hzOf(tonicAbove(t, 45)), 0.22, 0.09, pan, { slide: 0.6 }));
  } else if (kind === 'net') {
    // cast (a whip of noise across), strummed (a string for each bacterium it takes), and drawn tight (a snap)
    const strings = Math.min(5, 2 + c), at = 0.13;
    out.push(hiss(0, 0.07, 1000, 1.2, 0.05, pan - 0.3), hiss(0.05, 0.09, 2600, 1.6, 0.07, pan + 0.3));
    [0, 2, 4, 7, 9].slice(0, strings).forEach((step, i) => out.push(note(at + i * 0.035, stepFrom(t, 60, step), 0.3, 'arp', 'pizz', 0.055, pan)));
    const snap = at + strings * 0.035 + 0.06;
    out.push(note(snap, tonicAbove(t, 84), 0.05, 'tick', 'drum', 0.07, pan), tone(snap, 700, 0.1, 0.05, pan, { wave: 'triangle', slide: 0.45 }));
  } else if (kind === 'antiviral') {
    // a glass ping for each ripple, stepping up the scale and bouncing from side to side, the last left ringing
    const n = Math.max(2, Math.min(6, c));
    for (let i = 0; i < n; i++) out.push(note(i * 0.085, stepFrom(t, 72, 2 + i), 0.14, 'arp', 'glass', 0.085, pan + (i % 2 ? 0.5 : -0.5)));
    out.push(tone(n * 0.085, hzOf(stepFrom(t, 72, 1 + n)), 0.45, 0.04, pan, { attack: 0.02 }));
  } else if (kind === 'degran') {
    // the boom (on the organ's tonic, deep) with its bursts of noise; grains scattered to both sides; a dizzy pair of
    // high notes beating against each other (what it catches is stunned); two rising notes for the energy paid back
    const high = hzOf(stepFrom(t, 72, 7));
    out.push(tone(0, hzOf(tonicAbove(t, 28)), 0.6, 0.3, pan, { slide: 0.5 }), hiss(0, 0.45, 300, 0.6, 0.35, pan), hiss(0, 0.25, 2200, 1.5, 0.12, pan));
    ([[0.09, 3, -0.5, 0.05], [0.16, 6, 0.4, 0.045], [0.26, 4, -0.25, 0.04], [0.38, 7, 0.55, 0.03]] as const).forEach(([at, step, to, vol]) => out.push(note(at, stepFrom(t, 72, step), 0.05, 'tick', 'drum', vol, pan + to)));
    out.push(tone(0.12, high, 0.55, 0.016, pan, { attack: 0.12 }), tone(0.12, high * 1.012, 0.55, 0.016, pan, { attack: 0.12 }));
    out.push(note(0.5, stepFrom(t, 72, 4), 0.1, 'arp', 'tine', 0.05, pan), note(0.58, stepFrom(t, 72, 7), 0.16, 'arp', 'tine', 0.05, pan));
  } else {
    // agglutination: three voices drawn into one (one from the fifth above, one from the fourth below, one there
    // already), a sticky thud as they bind, and a hollow fifth left standing while they are held. (They bind on the
    // organ's tonic where a phone's speaker plays it, under the cascades' pings.)
    const home = tonicAbove(t, 62), f = hzOf(home);
    out.push(tone(0, hzOf(home + 7), 0.3, 0.07, pan - 0.4, { wave: 'triangle', slide: f / hzOf(home + 7) }), tone(0, hzOf(home - 5), 0.3, 0.07, pan + 0.4, { wave: 'triangle', slide: f / hzOf(home - 5) }), tone(0, f, 0.3, 0.06, pan, { wave: 'triangle' }));
    out.push(tone(0.27, 150, 0.14, 0.1, pan, { slide: 0.55 }), hiss(0.27, 0.07, 520, 1, 0.08, pan));
    out.push(tone(0.3, f, 0.55, 0.055, pan, { attack: 0.02 }), tone(0.3, hzOf(home + 7), 0.55, 0.03, pan, { attack: 0.02 }));
  }
  return out;
}

/** One of the infection's combinations in a duel: darker than the defence's, on the organ's key in its minor. */
export function attackFigure(id: AttackComboId, t: Theme, _caught = 1, pan = 0): Cue[] {
  const minor = SCALES.harmonic, out: Cue[] = [];
  if (id === 'superinfection') {
    // a pair that grates: a glassy tick a semitone above the key (the virus), a low growl on it (the bacterium)
    const low = hzOf(tonicAbove(t, 45));
    out.push(note(0, tonicAbove(t, 84) + 1, 0.12, 'arp', 'glass', 0.13, pan + 0.3));
    out.push(tone(0.02, low, 0.55, 0.22, pan - 0.2, { wave: 'sawtooth', slide: 0.9, attack: 0.05 }), tone(0.02, low * 1.06, 0.55, 0.16, pan - 0.2, { wave: 'sawtooth', slide: 0.9, attack: 0.05 }), hiss(0.05, 0.2, 800, 2, 0.13, pan));
  } else if (id === 'biofilm') {
    // three slow bubbles rising under a film of slime
    out.push(hiss(0, 0.6, 260, 0.8, 0.08, pan), note(0, tonicAbove(t, 52), 0.55, 'lead', 'ooze', 0.08, pan));
    [0, 2, 4].forEach((step, i) => out.push(note(i * 0.17, stepFrom(t, 60, step, minor), 0.22, 'arp', 'drop', 0.09, pan + (i - 1) * 0.2)));
  } else if (id === 'pincer') {
    // a horn far to the left, one far to the right a semitone above it, the two meeting on the key's note, and the blow
    const fifth = tonicAbove(t, 48) + 7;
    out.push(note(0, fifth, 0.3, 'lead', 'horn', 0.05, -0.9), note(0.14, fifth + 1, 0.3, 'lead', 'horn', 0.05, 0.9));
    out.push(note(0.36, fifth + 5, 0.34, 'lead', 'horn', 0.05, -0.35), note(0.36, fifth + 5, 0.34, 'lead', 'horn', 0.05, 0.35));
    out.push(tone(0.62, 70, 0.4, 0.18, pan, { slide: 0.5 }), hiss(0.62, 0.25, 420, 0.8, 0.12, pan));
  } else if (id === 'stealth') {
    // a rush sweeping past from the left, and cut off
    out.push(hiss(0, 0.16, 600, 1.2, 0.055, pan - 0.6), hiss(0.09, 0.16, 1400, 1.4, 0.07, pan), hiss(0.18, 0.16, 3200, 1.6, 0.085, pan + 0.6));
    out.push(tone(0, hzOf(tonicAbove(t, 60)), 0.34, 0.07, pan, { slide: 3, attack: 0.2 }), note(0.35, tonicAbove(t, 84), 0.05, 'tick', 'drum', 0.08, pan + 0.6));
  } else {
    // an outbreak doubles: one tick, two, then four, each group higher and wider
    [0, 0.15, 0.32].forEach((start, g) => {
      const n = 1 << g, gap = g === 1 ? 0.055 : 0.04, wide = 0.4 * g * (g + 1) * 0.5;
      for (let j = 0; j < n; j++) out.push(note(start + j * gap, stepFrom(t, 72, 2 * g, minor), 0.07, 'arp', 'xylo', 0.1, pan + (n > 1 ? (j / (n - 1)) * 2 - 1 : 0) * wide));
    });
  }
  return out;
}

/** A boss's call as the music plays it (its motif on its horn, over the organ's tonic in its minor), each note's
 *  start and length in eighths of the boss's pace; a turn to its second form says it a step higher. */
function motifOf(type: BossType, t: Theme, up = 0): { midi: number; at: number; len: number }[] {
  const v = BOSS_VOICES[type];
  let at = 0;
  return v.motif.map(([step, len, bend]) => { const n = { midi: stepMidi(t, step + up, SCALES.harmonic) + (bend ?? 0) + 12 + 12 * v.octave, at, len }; at += len; return n; });
}
const hornOf = (type: BossType) => (BOSS_VOICES[type].horn === 'brass' ? 'horn' : BOSS_VOICES[type].horn);

/** A boss arrives: its call, as the music will play it under it from then on, and what its family adds: a drone under
 *  a mass, glass above a virus, a whine up into a parasite's first note, a drum under each of a wall's first notes,
 *  the storm's crackle. (The two drum strokes every boss comes in on are sound.ts's.) */
export function bossCall(type: BossType, t: Theme): Cue[] {
  const v = BOSS_VOICES[type], e = eighthOf('boss', t, v), m = motifOf(type, t), last = m[m.length - 1], total = (last.at + last.len) * e;
  const out = m.map((n) => note(n.at * e, n.midi, n.len * e * 0.92, 'lead', hornOf(type), 0.13 * v.loud));
  if (v.family === 'mass') out.push(note(0, tonicAbove(t, 33), total, 'bass', 'drone', 0.16));
  else if (v.family === 'virus') out.push(note(total, tonicAbove(t, 76), 0.2, 'arp', 'glass', 0.05, -0.4), note(total + 0.09, tonicAbove(t, 76) + 7, 0.25, 'arp', 'glass', 0.045, 0.4));
  else if (v.family === 'parasite') out.push(tone(0, hzOf(m[0].midi) * 0.7, Math.min(0.3, m[0].len * e), 0.04, 0, { wave: 'sawtooth', slide: 1 / 0.7, attack: 0.1 }));
  else if (v.family === 'wall') for (const n of m.slice(0, 4)) out.push(note(n.at * e, handDrum(t), 0.3, 'tom', 'drum', 0.1));
  else [0.1, 0.35, 0.6, 0.85].forEach((k, i) => out.push(hiss(total * k, 0.03, 5200, 2, 0.05, i % 2 ? 0.7 : -0.7)));
  return out;
}

/** A boss turns to its second form: its call again, twice as fast and a step higher, from where it stands. */
export function bossTurn(type: BossType, t: Theme, pan = 0): Cue[] {
  const v = BOSS_VOICES[type], e = eighthOf('boss', t, v) / 2;
  return motifOf(type, t, 1).map((n) => note(n.at * e, n.midi, n.len * e * 0.92, 'lead', hornOf(type), 0.1 * v.loud, pan));
}

/** A boss falls: its call's first note sliding away where it stood; its family breaking up in its own way (a mass
 *  wetly, a virus shattering, a parasite's whine dying, a wall in rubble, the storm crackling out); and two of the
 *  organ's own bells left ringing, its tonic and the fifth above. */
export function bossFall(type: BossType, t: Theme, pan = 0): Cue[] {
  const v = BOSS_VOICES[type], first = motifOf(type, t)[0].midi;
  const out = [tone(0.05, hzOf(first), 0.9, 0.07, pan, { wave: v.horn === 'glass' || v.horn === 'chime' ? 'sine' : 'sawtooth', slide: 0.35, attack: 0.03 })];
  if (v.family === 'mass') out.push(hiss(0.1, 0.25, 240, 0.7, 0.16, pan), hiss(0.28, 0.18, 320, 0.8, 0.09, pan));
  else if (v.family === 'virus') [7, 5, 3].forEach((step, i) => out.push(note(0.05 + i * 0.06, stepFrom(t, 72, step, SCALES.harmonic), 0.12, 'arp', 'glass', 0.05, pan + (i - 1) * 0.3)));
  else if (v.family === 'parasite') out.push(tone(0.1, hzOf(tonicAbove(t, 72)), 0.7, 0.03, pan, { wave: 'sawtooth', slide: 0.25, attack: 0.05 }));
  else if (v.family === 'wall') { const drum = tonicAbove(t, 50) + 7; [[0.1, 0], [0.24, -2], [0.42, -5]].forEach(([at, down]) => out.push(note(at, drum + down, 0.3, 'tom', 'drum', 0.11, pan))); }
  else [[0.05, 0.06], [0.13, 0.05], [0.26, 0.035], [0.45, 0.02]].forEach(([at, vol], i) => out.push(hiss(at, 0.03, 5200, 2, vol, pan + (i % 2 ? 0.4 : -0.4))));
  out.push(note(0.75, t.tonic + 12, 1.2, 'bell', t.kit.bell, 0.07), note(0.92, t.tonic + 19, 1.4, 'bell', t.kit.bell, 0.05));
  return out;
}
