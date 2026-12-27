// The organ's condition, read from its health: which band it is in, and how strongly each sign of it shows (on the
// organ, in its beat or breath, on the ECG, at the edge of the screen, in the alarm). Pure: nothing here draws or
// plays, so it can be tested and tuned on its own. Every threshold and strength is in CONFIG.vitals.

import { CONFIG } from './config';

export type Band = 'healthy' | 'stressed' | 'damaged' | 'severe' | 'critical' | 'failed';
export const BAND_NAMES: Record<Band, string> = { healthy: 'Stable', stressed: 'Stressed', damaged: 'Damaged', severe: 'Severe', critical: 'Critical', failed: 'Failed' };

/** Which band a share of health (0 to 1) is in. */
export function bandOf(frac: number): Band {
  const [a, b, c, d] = CONFIG.vitals.bands;
  return frac <= 0 ? 'failed' : frac >= a ? 'healthy' : frac >= b ? 'stressed' : frac >= c ? 'damaged' : frac >= d ? 'severe' : 'critical';
}

export interface Condition {
  band: Band;
  /** How inflamed it looks: a red flush (0 to 1). */ inflame: number;
  /** How much damaged tissue shows: bruising, darkening (0 to 1). */ damage: number;
  /** How grey and drained it is (0 to 1). */ grey: number;
  /** How irregular the beat or breath is (0 to 1). */ irregular: number;
  /** How strong the red edge of the screen is (0 to 1). */ edge: number;
  /** Whether the critical warning and alarm are on. */ critical: boolean;
}

const ramp = (x: number, from: number, to: number) => Math.max(0, Math.min(1, (from - x) / (from - to)));

/** Every sign of the organ's condition, at a share of health. Each grows smoothly through its bands, so nothing
 *  jumps when a bead of health is lost, and every one is 0 at full health. */
export function conditionOf(frac: number): Condition {
  const [a, b, c, d] = CONFIG.vitals.bands, f = Math.max(0, Math.min(1, frac));
  return {
    band: bandOf(f),
    inflame: ramp(f, a + 0.05, b) * 0.6 + ramp(f, b, d) * 0.4,
    damage: ramp(f, b, 0),
    grey: ramp(f, d, 0),
    irregular: ramp(f, c, 0),
    edge: ramp(f, c, 0),
    critical: f > 0 && f < d,
  };
}

/** A repeatable number from 0 to 1 for beat `n` (and a salt), so the same beat is irregular the same way each frame. */
export function beatNoise(n: number, salt = 0): number {
  let h = (Math.imul(n | 0, 0x9e3779b1) ^ Math.imul(salt | 0, 0x85ebca6b)) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) >>> 0; h = Math.imul(h ^ (h >>> 12), 0x297a2d39) >>> 0;
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}

/** How strongly beat `n` contracts (1 normal): irregular beats come weak, and now and then one is dropped. */
export function beatStrength(n: number, irregular: number): number {
  if (irregular <= 0) return 1;
  const V = CONFIG.vitals;
  if (beatNoise(n, 7) < irregular * V.dropped) return 0.12;
  return 1 - irregular * V.weakBeat * beatNoise(n, 3);
}

/** How far the vessel walls swell at the height of a sound beat, as a share of a vessel's drawn width: about one part
 *  in a hundred, to be seen by one who looks for it and by no one else. */
export const WALL_BREATH = { most: 0.012 };
/** The walls' swell at a point in the beat: `shape` is the beat's own (0 relaxed to 1 contracted: sim.ts), `strength`
 *  that beat's strength (`beatStrength`: an irregular organ's beats come weak). Drawing only: no vessel is any wider. */
export function wallBreath(shape: number, strength = 1): number {
  return WALL_BREATH.most * Math.max(0, Math.min(1, shape)) * Math.max(0, Math.min(1, strength));
}

/** The ECG's height at a point in the beat (phase 0 to 1 of beat `n`), from -1 to 1: a P wave, the QRS spike and a
 *  T wave, which flattens, wanders and turns ragged as the beat grows irregular; flat when the organ has failed. */
export function ecgAt(phase: number, n: number, irregular: number, failed = false): number {
  if (failed) return 0;
  const g = (x: number, m: number, w: number) => Math.exp(-((x - m) * (x - m)) / (2 * w * w));
  const k = beatStrength(n, irregular), shift = irregular * (beatNoise(n, 11) - 0.5) * 0.08;
  const p = phase + shift;
  const wave = 0.12 * g(p, 0.08, 0.025) + k * (-0.18 * g(p, 0.16, 0.008) + 1 * g(p, 0.18, 0.009) - 0.3 * g(p, 0.2, 0.01)) + (0.22 - irregular * 0.12) * g(p, 0.38, 0.05);
  const ragged = irregular > 0.5 ? (irregular - 0.5) * 0.16 * Math.sin(phase * 97 + n * 3.1) : 0;
  return wave + ragged;
}

/** How long a hit on the organ shows on the ECG, in seconds. */
export const JOLT_LAST = 1.4;
/** A hit on the organ, on the ECG: a sharp jolt in the trace where the hit happened (`hitBack` beats back from now,
 *  `back` the point being drawn), fading as the hit ages (`age` seconds). From -1 to 1; 0 away from the hit. */
export function ecgJolt(back: number, hitBack: number, age: number): number {
  const d = back - hitBack, half = 0.13;
  if (age >= JOLT_LAST || age < 0 || Math.abs(d) >= half) return 0;
  const x = d / half;
  return Math.sin(x * Math.PI * 2.5) * (1 - Math.abs(x)) * 0.95 * (1 - age / JOLT_LAST);
}
