import { describe, it, expect, vi } from 'vitest';
import { notesAt, eighthOf, playNote, Music, TEMPO, type Note } from '../src/music';
import { LEVELS } from '../src/config';
import { THEMES, HOME, SCALES, BOSS_VOICES, chordOf, rootOf, scaleOf, stepMidi, type Theme } from '../src/themes';

const A_MINOR = new Set([9, 11, 0, 2, 4, 5, 7]); // A B C D E F G
const BOSS_EXTRA = new Set([8]); // G sharp, the leading note in the boss's E major chord

describe('Music', () => {
  it('off plays nothing; each mood has a tempo, quicker in a wave', () => {
    for (let i = 0; i < 64; i++) expect(notesAt('off', i)).toEqual([]);
    expect(TEMPO.wave).toBeGreaterThan(TEMPO.calm);
  });
  it('a bar starts with its chord and root; the four-bar phrase repeats exactly', () => {
    for (const mood of ['calm', 'wave', 'boss'] as const) {
      for (let bar = 0; bar < 4; bar++) {
        const n = notesAt(mood, bar * 8);
        expect(n.filter((x) => x.voice === 'pad').length).toBe(3);
        expect(n.some((x) => x.voice === 'bass')).toBe(true);
      }
      // (the harmony: the chords, the bass, the running figure and the pulse; the tune and the drums keep a longer form, sixteen bars)
      const harmony = (i: number) => notesAt(mood, i).filter((x) => ['pad', 'bass', 'arp', 'pulse'].includes(x.voice)).map((x) => [x.midi, x.voice]);
      for (let i = 0; i < 32; i++) expect(harmony(i + 32)).toEqual(harmony(i));
    }
  });
  it('every note is in A minor (a boss adds the G sharp of its E chord); never louder than the sound effects', () => {
    for (const mood of ['calm', 'wave', 'boss'] as const) for (let i = 0; i < 64; i++) for (const n of notesAt(mood, i)) {
      expect(A_MINOR.has(n.midi % 12) || (mood === 'boss' && BOSS_EXTRA.has(n.midi % 12)), `${mood} ${n.midi}`).toBe(true);
      expect(n.vol).toBeLessThanOrEqual(0.25); // under the sound effects' loudest (0.35) expect(n.dur).toBeGreaterThan(0);
    }
  });
  it('a wave runs an arpeggio every eighth; calm only rings a bell now and then', () => {
    for (let i = 0; i < 32; i++) expect(notesAt('wave', i).filter((x) => x.voice === 'arp').length).toBe(1);
    const bells = Array.from({ length: 64 }, (_, i) => notesAt('calm', i).filter((x) => x.voice === 'bell').length).reduce((a, b) => a + b, 0);
    expect(bells).toBeGreaterThan(2); expect(bells).toBeLessThan(24);
    expect(notesAt('boss', 0).some((x) => x.voice === 'pulse')).toBe(true);
  });
});

// ── Every organ its own music, every boss its own call (src/themes.ts holds the notes; here what is played of them) ──
const pc = (m: number) => ((m % 12) + 12) % 12;
const ids = LEVELS.map((l) => l.id);
const DRUMS = ['kick', 'tom', 'tick', 'shake', 'brush'];
const pitched = (n: Note) => !DRUMS.includes(n.voice);
const MOODS = ['calm', 'wave', 'boss'] as const;
/** The notes of `bars` bars from the start, each with the step it belongs to. */
const play = (mood: 'calm' | 'wave' | 'boss', t: Theme, bars: number, p = 0, boss: Parameters<typeof notesAt>[4] = null) => Array.from({ length: bars * t.bar }, (_, st) => notesAt(mood, st, p, t, boss).map((n) => ({ ...n, st }))).flat();

/** The music as it was before the organs had themes: the one piece in A minor, copied here as it stood, to hold the heart to it. */
function before(mood: 'calm' | 'wave' | 'boss', step: number, pressure = 0) {
  const CHORDS = { calm: [[57, 60, 64], [53, 57, 60], [55, 60, 64], [55, 59, 62]], boss: [[57, 60, 64], [57, 62, 65], [56, 59, 64], [57, 60, 64]] }, ROOTS = { calm: [45, 41, 48, 43], boss: [45, 50, 40, 45] }, SCALE = [69, 71, 72, 74, 76, 79, 81];
  const hash = (n: number) => { const x = Math.sin(n * 12.9898) * 43758.5453; return x - Math.floor(x); }, T = { calm: 66, wave: 92, boss: 92 };
  const bar = Math.floor(step / 8), inBar = step % 8, k = bar % 4, chord = (mood === 'boss' ? CHORDS.boss : CHORDS.calm)[k], roots = mood === 'boss' ? ROOTS.boss : ROOTS.calm, beat = 60 / T[mood] / 2;
  const out: { midi: number; dur: number; voice: string; vol: number }[] = [];
  if (inBar === 0) for (const m of chord) out.push({ midi: m, dur: beat * 8.4, voice: 'pad', vol: mood === 'calm' ? 0.16 : 0.13 });
  if (inBar === 0 || (mood !== 'calm' && inBar === 4)) out.push({ midi: roots[k], dur: beat * 3.5, voice: 'bass', vol: 0.22 });
  if (mood === 'calm') { if (inBar % 2 === 0 && hash(step + 7) < 0.35 * (1 - 0.6 * pressure)) out.push({ midi: SCALE[Math.floor(hash(step * 3 + 1) * SCALE.length)], dur: beat * 6, voice: 'bell', vol: 0.14 }); }
  else {
    const order = [0, 1, 2, 1, 2, 0, 2, 1];
    out.push({ midi: chord[order[inBar]] + 12, dur: beat * 0.9, voice: 'arp', vol: 0.1 });
    if ((mood === 'boss' || pressure >= 0.35) && inBar % 2 === 0) out.push({ midi: roots[k] - 12, dur: beat * 0.7, voice: 'pulse', vol: mood === 'boss' ? 0.12 : 0.06 + 0.08 * pressure });
    if (pressure >= 0.55 && inBar % 2 === 1) out.push({ midi: chord[order[inBar]] + 24, dur: beat * 0.6, voice: 'arp', vol: 0.05 + 0.05 * pressure });
    if (pressure >= 0.8) out.push({ midi: roots[k] - 12 + (inBar % 2 ? 1 : 0), dur: beat * 0.45, voice: 'pulse', vol: 0.05 });
  }
  return out;
}

describe('every organ its own music', () => {
  it('with no organ named it is the heart\'s', () => {
    for (const mood of MOODS) for (let st = 0; st < 64; st++) for (const p of [0, 0.6]) expect(notesAt(mood, st, p)).toEqual(notesAt(mood, st, p, HOME));
  });
  it('the heart keeps every note it always played: its chords, bass, running figure, pulse and bells, as long and as loud, whatever the pressure', () => {
    const old = ['pad', 'bass', 'arp', 'pulse', 'bell'], row = (n: { voice: string; midi: number; dur: number; vol: number }) => `${n.voice} ${n.midi} ${n.dur.toFixed(9)} ${n.vol.toFixed(9)}`;
    for (const mood of MOODS) for (const p of [0, 0.2, 0.4, 0.6, 0.9, 1]) for (let st = 0; st < 160; st++) {
      expect(notesAt(mood, st, p, THEMES.heart).filter((n) => old.includes(n.voice) && n.at === 0).map(row).sort(), `${mood} step ${st} at ${p}`).toEqual(before(mood, st, p).map(row).sort());
    }
  });
  it('every note an organ plays is of its scale: in a wave and between waves its own, under a boss its minor with the seventh raised', () => {
    for (const id of ids) {
      const t = THEMES[id], own = new Set(scaleOf(t).map((x) => pc(t.tonic + x))), dark = new Set(SCALES.harmonic.map((x) => pc(t.tonic + x)));
      for (const mood of MOODS) for (const p of [0, 0.5]) for (const n of play(mood, t, 32, p)) if (pitched(n)) expect((mood === 'boss' ? dark : own).has(pc(n.midi)), `${id} ${mood} ${n.voice} ${n.midi}`).toBe(true);
    }
  });
  it('each organ plays at its own level, measured beside the heart\'s so that no organ\'s music is much quieter or louder than another\'s: every note of it that much louder or softer, between waves and in one (under a boss, as in a wave); the heart is as it was', () => {
    expect(THEMES.heart.level, 'the heart is what the others are measured against').toBeUndefined();
    for (const id of ids) {
      const t = THEMES[id], plain: Theme = { ...t, level: undefined };
      for (const mood of MOODS) {
        const lv = t.level ? (mood === 'calm' ? t.level.calm : t.level.wave) : 1;
        expect(lv, `${id} ${mood}`).toBeGreaterThanOrEqual(0.7); expect(lv, `${id} ${mood}: the bass stays under the sound effects`).toBeLessThanOrEqual(1.35);
        for (let st = 0; st < 64; st++) {
          const a = notesAt(mood, st, 0.6, t, BOSS_VOICES.colony), b = notesAt(mood, st, 0.6, plain, BOSS_VOICES.colony);
          expect(a.length, `${id} ${mood} ${st}`).toBe(b.length); expect(a.length + st).toBeGreaterThan(0);
          a.forEach((n, i) => { expect(n.vol, `${id} ${mood} ${n.voice}`).toBeCloseTo(b[i].vol * lv, 12); expect({ ...n, vol: 0 }).toEqual({ ...b[i], vol: 0 }); });
        }
      }
    }
    expect(ids.filter((id) => THEMES[id].level).length, 'and the levelling is there').toBeGreaterThan(3);
  });
  it('each is played on its own instruments, and no note is louder than the sound effects\' loudest (the heart\'s no louder than its music ever was) or lasts no time', () => {
    for (const id of ids) {
      const t = THEMES[id];
      for (const mood of MOODS) for (const n of play(mood, t, 32, 1, BOSS_VOICES.pandemic)) {
        expect(n.vol, `${id} ${mood} ${n.voice}`).toBeLessThanOrEqual(id === 'heart' ? 0.25 : 0.3); expect(n.vol).toBeGreaterThan(0); expect(n.dur).toBeGreaterThan(0); expect(n.at).toBeGreaterThanOrEqual(0);
        if (n.voice === 'pad') expect(n.tone).toBe(t.kit.pad);
        if (n.voice === 'bass') expect(n.tone).toBe(t.kit.bass);
        if (n.voice === 'arp') expect(n.tone).toBe(t.kit.arp);
        if (n.voice === 'bell') expect(n.tone).toBe(t.kit.bell);
        expect(typeof n.tone).toBe('string');
      }
    }
  });
  it('a bar is as long as the organ counts it: its chord and its bass come in on the first eighth of six or of eight, and four bars make the phrase', () => {
    for (const id of ids) {
      const t = THEMES[id];
      for (const mood of MOODS) {
        for (let st = 0; st < t.bar * 8; st++) {
          const n = notesAt(mood, st, 0, t), pads = n.filter((x) => x.voice === 'pad');
          expect(pads.length, `${id} ${mood} step ${st}`).toBe(st % t.bar === 0 ? 3 : 0);
          if (st % t.bar === 0) { const k = st / t.bar; expect(pads.map((x) => x.midi)).toEqual(chordOf(t, mood === 'boss', k)); expect(n.find((x) => x.voice === 'bass')?.midi).toBe(rootOf(t, mood === 'boss', k)); }
        }
        const harmony = (st: number) => notesAt(mood, st, 0.6, t).filter((x) => ['pad', 'bass', 'arp', 'pulse'].includes(x.voice)).map((x) => [x.voice, x.midi, x.at]);
        for (let st = 0; st < t.bar * 4; st++) expect(harmony(st + t.bar * 4)).toEqual(harmony(st));
      }
    }
  });
  it('each goes at its own pace: an eighth is half a beat of its tempo, between waves and in one; under a boss, the boss\'s pace of it', () => {
    expect(eighthOf('calm')).toBeCloseTo(60 / 66 / 2, 9); expect(eighthOf('wave')).toBeCloseTo(60 / 92 / 2, 9); expect(eighthOf('boss')).toBeCloseTo(60 / 92 / 2, 9);
    expect(TEMPO).toEqual({ calm: 66, wave: 92, boss: 92 });
    for (const id of ids) { const t = THEMES[id]; expect(eighthOf('calm', t)).toBeCloseTo(30 / t.tempo.calm, 9); expect(eighthOf('wave', t)).toBeCloseTo(30 / t.tempo.wave, 9); expect(eighthOf('boss', t, BOSS_VOICES.hepatitis)).toBeCloseTo(30 / (t.tempo.wave * 0.88), 9); expect(eighthOf('wave', t, BOSS_VOICES.hepatitis), 'only under the boss').toBeCloseTo(30 / t.tempo.wave, 9); }
    const bar = (id: typeof ids[number]) => THEMES[id].bar * eighthOf('wave', THEMES[id]);
    expect(bar('marrow')).toBeLessThan(bar('heart')); expect(bar('spleen')).toBeGreaterThan(bar('heart'));
  });
  it('the bass does what the organ does: the liver\'s walks (root, third, fifth, third), the spleen\'s never leaves its tonic, the heart\'s is as it was', () => {
    const bass = (id: typeof ids[number], k: number) => play('wave', THEMES[id], 4).filter((n) => n.voice === 'bass' && Math.floor(n.st / THEMES[id].bar) === k);
    for (let k = 0; k < 4; k++) {
      const ch = chordOf(THEMES.liver, false, k), walk = bass('liver', k);
      expect(walk.map((n) => n.st % 8)).toEqual([0, 2, 4, 6]);
      expect(pc(walk[0].midi)).toBe(pc(rootOf(THEMES.liver, false, k))); expect(walk[1].midi).toBe(walk[3].midi);
      for (const n of walk) { expect(ch.map(pc)).toContain(pc(n.midi)); expect(n.midi).toBeGreaterThanOrEqual(walk[0].midi); expect(n.midi - walk[0].midi).toBeLessThan(12); }
      expect(new Set(walk.map((n) => pc(n.midi))).size, 'three notes of the chord').toBe(3);
      for (const n of bass('spleen', k)) expect(pc(n.midi)).toBe(pc(THEMES.spleen.tonic));
      expect(bass('heart', k).map((n) => n.st % 8)).toEqual([0, 4]);
    }
    // a walking note lasts until the next; a lone one rings no longer than it ever did
    expect(bass('liver', 0)[0].dur).toBeLessThan(2 * eighthOf('wave', THEMES.liver)); expect(bass('heart', 0)[0].dur).toBeCloseTo(3.5 * eighthOf('wave'), 9);
  });
});

describe('each organ\'s tune', () => {
  const leads = (t: Theme, mood: 'calm' | 'wave' | 'boss', bars: number, p = 0) => play(mood, t, bars, p).filter((n) => n.voice === 'lead');
  it('is not played between waves, nor under a boss that has no voice', () => {
    for (const id of ids) { expect(leads(THEMES[id], 'calm', 64), id).toHaveLength(0); expect(leads(THEMES[id], 'boss', 64), id).toHaveLength(0); }
  });
  it('comes in with a wave\'s second phrase and again with its fourth, and leaves the first and third to the drums and the running figure: a form of sixteen bars', () => {
    for (const id of ids) {
      const t = THEMES[id], per = t.bar * 4, L = leads(t, 'wave', 32), inPhrase = (i: number) => L.filter((n) => Math.floor(n.st / per) === i);
      expect(inPhrase(0), `${id} first`).toHaveLength(0); expect(inPhrase(2), `${id} third`).toHaveLength(0);
      const want = t.tune.a.length * 3 + t.tune.b.length;
      expect(inPhrase(1), `${id} second`).toHaveLength(want); expect(inPhrase(3), `${id} fourth`).toHaveLength(want);
      const shape = (i: number) => inPhrase(i).map((n) => [n.st % per, n.midi, n.dur]);
      expect(shape(5)).toEqual(shape(1)); expect(shape(7)).toEqual(shape(3));
      // the second phrase sings it on the organ's own lead; the fourth answers on its bells
      for (const n of inPhrase(1)) expect(n.tone, id).toBe(t.kit.lead);
      for (const n of inPhrase(3)) expect(n.tone, id).toBe(t.kit.bell);
    }
  });
  it('is the shape the organ gives it, moved onto each bar\'s chord: its first note in a bar is a note of that chord, and each note lasts as written', () => {
    for (const id of ids) {
      const t = THEMES[id], per = t.bar * 4, e = eighthOf('wave', t), L = leads(t, 'wave', 8).filter((n) => Math.floor(n.st / per) === 1);
      for (let k = 0; k < 4; k++) {
        const bar = L.filter((n) => Math.floor((n.st % per) / t.bar) === k), shape = k === 3 ? t.tune.b : t.tune.a, ch = chordOf(t, false, k).map(pc);
        expect(bar.map((n) => n.st % t.bar), `${id} bar ${k}`).toEqual(shape.map((x) => x[0]));
        expect(ch, `${id} bar ${k} starts on its chord`).toContain(pc(bar[0].midi));
        bar.forEach((n, i) => { expect(n.dur).toBeLessThanOrEqual(shape[i][2] * e); expect(n.dur).toBeGreaterThan(shape[i][2] * e * 0.8); });
        // the steps between its notes are the shape's own, counted along the organ's scale
        const root = t.chords[k] > 3 ? t.chords[k] - 7 : t.chords[k];
        expect(bar.map((n) => n.midi)).toEqual(shape.map((x) => stepMidi(t, root + x[1]) + (t.tune.low ? 0 : 12)));
      }
      // it is sung where a phone can play it and an ear can bear it (as loud as the heart's, at the organ's own level)
      for (const n of L) { expect(n.midi, id).toBeGreaterThanOrEqual(45); expect(n.midi, id).toBeLessThanOrEqual(90); expect(n.vol, id).toBeLessThanOrEqual(0.11 * (t.level?.wave ?? 1) + 1e-12); }
    }
    expect(Math.max(...leads(THEMES.spleen, 'wave', 8).map((n) => n.midi)), 'the spleen\'s is low').toBeLessThan(Math.min(...leads(THEMES.eye, 'wave', 8).map((n) => n.midi)));
  });
  it('no two organs sing the same tune', () => {
    const sung = ids.map((id) => JSON.stringify(leads(THEMES[id], 'wave', 8).map((n) => [n.st, pc(n.midi - THEMES[id].tonic)])));
    expect(new Set(sung).size).toBe(11);
  });
  it('between waves its bells ring the organ\'s own notes, an octave over its tonic: more in the eye, fewer in the knee, fewer still as it weakens', () => {
    const bells = (t: Theme, p = 0) => play('calm', t, 50, p).filter((n) => n.voice === 'bell');
    for (const id of ids) { const t = THEMES[id], b = bells(t); expect(b.length, id).toBeGreaterThan(2); for (const n of b) { expect(t.sings.map((x) => t.tonic + 12 + x)).toContain(n.midi); expect(t.beats).toContain(n.st % t.bar); } expect(bells(t, 0.9).length, id).toBeLessThan(b.length); }
    const rate = (id: typeof ids[number]) => bells(THEMES[id]).length / (50 * THEMES[id].beats.length);
    expect(rate('eye')).toBeGreaterThan(rate('heart')); expect(rate('knee')).toBeLessThan(rate('heart'));
  });
  it('water and glass echo: each note of the kidney\'s and the eye\'s running figure comes again an eighth and a half later, softer; no other organ\'s does', () => {
    for (const id of ids) {
      const arps = play('wave', THEMES[id], 4).filter((n) => n.voice === 'arp'), first = arps.filter((n) => n.at === 0), again = arps.filter((n) => n.at > 0);
      if (id === 'kidney' || id === 'eye') { expect(again.length, id).toBe(first.length); again.forEach((n, i) => { expect(n.at).toBe(1.5); expect(n.midi).toBe(first[i].midi); expect(n.vol).toBeLessThan(first[i].vol * 0.5); }); }
      else expect(again, id).toHaveLength(0);
    }
  });
});

describe('each organ\'s drums', () => {
  const drums = (t: Theme, mood: 'calm' | 'wave' | 'boss', bars: number, p = 0, boss: Parameters<typeof notesAt>[4] = null) => play(mood, t, bars, p, boss).filter((n) => DRUMS.includes(n.voice));
  const count = (lines: object | undefined) => (Object.values(lines ?? {}) as number[][]).flat().filter((v) => v > 0).length;
  it('play in a wave what the organ gives them, stroke for stroke, as hard as written; between waves only what it leaves of them', () => {
    for (const id of ids) {
      const t = THEMES[id], bar = drums(t, 'wave', 1);
      expect(bar.length, `${id} wave`).toBe(count(t.drums));
      for (const n of bar) { const v = (t.drums as Record<string, number[]>)[n.voice][n.st]; expect(v, `${id} ${n.voice} at ${n.st}`).toBeGreaterThan(0); expect(n.vol / v).toBeCloseTo(drums(t, 'wave', 1).find((x) => x.voice === n.voice)!.vol / (t.drums as Record<string, number[]>)[n.voice][drums(t, 'wave', 1).find((x) => x.voice === n.voice)!.st], 9); }
      expect(drums(t, 'calm', 1).length, `${id} calm`).toBe(count(t.rest));
    }
    expect(drums(THEMES.heart, 'wave', 15), 'the heart: none, it has its own').toHaveLength(0);
    expect(drums(THEMES.eye, 'calm', 16)).toHaveLength(0);
  });
  it('more join in once the defence is pressed (from 0.35), as the pulse does', () => {
    for (const id of ids) { const t = THEMES[id]; expect(drums(t, 'wave', 1, 0.34).length, id).toBe(count(t.drums)); expect(drums(t, 'wave', 1, 0.35).length, id).toBe(count(t.drums) + count(t.push)); }
    expect(drums(THEMES.heart, 'wave', 1, 0.5).every((n) => n.voice === 'shake')).toBe(true); expect(drums(THEMES.heart, 'wave', 1, 0.5).length).toBe(4);
  });
  it('are tuned to the organ: the low drum on its tonic, the hand drum on its fifth where a phone\'s speaker can play it (from 165 Hz), the woodblock on its tonic high up; a kick is the loudest stroke, a shaker the softest', () => {
    for (const id of ids) {
      const t = THEMES[id];
      for (const n of drums(t, 'wave', 4, 1)) {
        if (n.voice === 'kick') { expect(pc(n.midi)).toBe(pc(t.tonic)); expect(n.midi).toBeLessThan(40); }
        if (n.voice === 'tom') { expect(pc(n.midi)).toBe(pc(t.tonic + 7)); expect(n.midi, id).toBeGreaterThanOrEqual(52); expect(n.midi, id).toBeLessThan(64); }
        if (n.voice === 'tick') { expect(pc(n.midi)).toBe(pc(t.tonic)); expect(n.midi).toBeGreaterThanOrEqual(79); }
        expect(n.tone).toBe('drum');
      }
    }
    // (each stroke as written, before the organ's own level)
    const loudest = (voice: string) => Math.max(0, ...ids.flatMap((id) => drums(THEMES[id], 'wave', 1, 1).filter((n) => n.voice === voice).map((n) => n.vol / (THEMES[id].level?.wave ?? 1))));
    expect(loudest('kick')).toBeGreaterThan(loudest('tom')); expect(loudest('tom')).toBeGreaterThan(loudest('tick')); expect(loudest('tick')).toBeGreaterThan(loudest('shake')); expect(loudest('kick')).toBeLessThanOrEqual(0.16 + 1e-12);
  });
  it('the sixteenth bar ends on three strokes more, leading back to the start: only where the organ has drums', () => {
    for (const id of ids) {
      const t = THEMES[id], all = drums(t, 'wave', 16), inBar = (b: number) => all.filter((n) => Math.floor(n.st / t.bar) === b), extra = inBar(15).length - inBar(14).length;
      expect(extra, id).toBe(count(t.drums) ? 3 : 0);
      if (extra) { const fill = inBar(15).filter((n) => n.st % t.bar >= t.bar - 3); expect(fill.length).toBeGreaterThanOrEqual(3); }
      expect(inBar(14).length).toBe(inBar(2).length);
    }
  });
});

describe('a boss in the music', () => {
  const bosses = Object.keys(BOSS_VOICES) as (keyof typeof BOSS_VOICES)[];
  const call = (t: Theme, b: keyof typeof BOSS_VOICES, bars = 4) => play('boss', t, bars, 0, BOSS_VOICES[b]).filter((n) => n.voice === 'lead');
  it('its call opens every phrase under it but the first (its arrival has a call of its own, a sound effect, over that one), on its own horn, in the organ\'s key: each note the step written, as long as written', () => {
    for (const id of ['heart', 'lungs', 'skin', 'eye'] as const) for (const b of bosses) {
      const t = THEMES[id], v = BOSS_VOICES[b], e = eighthOf('boss', t, v), L = call(t, b, 12), per = t.bar * 4;
      const first = L.filter((n) => n.st === per), second = L.filter((n) => n.st === 2 * per);
      expect(L.filter((n) => n.st < per), `${id} ${b}: the first phrase`).toHaveLength(0);
      expect(first.length, `${id} ${b}`).toBe(v.motif.length); expect(second.map((n) => [n.midi, n.at])).toEqual(first.map((n) => [n.midi, n.at]));
      let at = 0;
      first.forEach((n, i) => {
        const [step, len, bend] = v.motif[i];
        expect(n.midi, `${id} ${b} note ${i}`).toBe(stepMidi(t, step, SCALES.harmonic) + (bend ?? 0) + 12 + 12 * v.octave);
        expect(n.at).toBeCloseTo(at, 9); at += len; expect(n.dur).toBeLessThanOrEqual(len * e); expect(n.dur).toBeGreaterThan(len * e * 0.8);
        expect(n.tone).toBe(v.horn === 'brass' ? 'horn' : v.horn);
        expect(n.vol, `${id} ${b}: as hard as its voice says, at the organ's level`).toBeCloseTo(0.11 * v.loud * (t.level?.wave ?? 1), 12);
        expect(n.midi, `${id} ${b}: where it can be heard and borne`).toBeGreaterThanOrEqual(40); expect(n.midi).toBeLessThanOrEqual(93);
      });
      // nothing else of it is heard in the phrase, but for the one that comes back
      const rest = L.filter((n) => n.st > per && n.st < 2 * per);
      if (v.again) { expect(rest.length, b).toBe(v.motif.length); for (const n of rest) { expect(n.st).toBe(per + t.bar * 3); expect(n.vol).toBeLessThan(first[0].vol); } expect(rest[0].midi).toBe(first[0].midi - 12); }
      else expect(rest, b).toHaveLength(0);
    }
  });
  it('no two bosses are heard alike in one organ, and one boss is heard in each organ\'s own key', () => {
    expect(new Set(bosses.map((b) => JSON.stringify(call(THEMES.heart, b, 8).map((n) => [n.midi, n.at, n.tone])))).size).toBe(19);
    expect(new Set(ids.map((id) => JSON.stringify(call(THEMES[id], 'colony', 8).map((n) => n.midi)))).size).toBe(11);
    for (const b of bosses) expect(call(THEMES.heart, b, 8).length, b).toBeGreaterThan(0);
  });
  it('the drums under it are its own, not the organ\'s, in the organ\'s count of six or eight; the music goes at its pace', () => {
    for (const id of ['heart', 'lungs', 'skin'] as const) for (const b of bosses) {
      const t = THEMES[id], v = BOSS_VOICES[b], bar = play('boss', t, 1, 0, v).filter((n) => DRUMS.includes(n.voice));
      const want = (Object.entries(v.drums) as [string, number[]][]).flatMap(([voice, line]) => line.slice(0, t.bar).map((x, st) => [voice, st, x] as const).filter((x) => x[2] > 0));
      expect(bar.map((n) => `${n.voice} ${n.st}`).sort(), `${id} ${b}`).toEqual(want.map((x) => `${x[0]} ${x[1]}`).sort());
    }
    expect(eighthOf('boss', HOME, BOSS_VOICES.necrotizer)).toBeLessThan(eighthOf('boss', HOME, BOSS_VOICES.hepatitis));
  });
  it('the harmony under any boss is the organ\'s dark turn, as it always was for the heart', () => {
    for (const b of ['colony', 'pandemic', 'storm'] as const) for (let st = 0; st < 64; st++) {
      const harmony = (boss: Parameters<typeof notesAt>[4]) => notesAt('boss', st, 0.5, HOME, boss).filter((n) => ['pad', 'bass', 'arp', 'pulse'].includes(n.voice)).map((n) => [n.voice, n.midi, n.vol]);
      expect(harmony(BOSS_VOICES[b])).toEqual(harmony(null));
    }
  });
});

describe('what the music asks of a phone', () => {
  it('never more than a score of notes on one eighth, nor more than ninety in a bar, whatever the organ, the boss and the pressure', () => {
    let most = 0, mostBar = 0;
    for (const id of ids) for (const mood of MOODS) for (const b of [null, BOSS_VOICES.pandemic, BOSS_VOICES.storm, BOSS_VOICES.mimic]) {
      const t = THEMES[id], all = play(mood, t, 16, 1, b);
      for (let st = 0; st < 16 * t.bar; st++) most = Math.max(most, all.filter((n) => n.st === st).length);
      for (let k = 0; k < 16; k++) mostBar = Math.max(mostBar, all.filter((n) => Math.floor(n.st / t.bar) === k).length);
    }
    expect(most).toBeLessThanOrEqual(20); expect(mostBar).toBeLessThanOrEqual(90);
  });
});

// ── Playing them: an audio that notes what is asked of it ──
/** A stand-in for the browser's audio: it counts what is made, notes each oscillator's pitch and wave, and fails on a
 *  number no audio would take (not finite, or a time in the past). */
function fakeAudio(now = 10) {
  const made = { osc: [] as { f: number; type: string; wave: boolean; start: number; stop: number; into: unknown[]; pitch: unknown }[], noise: 0, gains: 0, filters: [] as string[], cut: [] as { type: string; frequency: { value: number } }[], bad: [] as string[], letGo: [] as { gain: { fed: number[] }; at: number; over: number }[] };
  const ok = (what: string, ...xs: number[]) => { for (const x of xs) if (!Number.isFinite(x)) made.bad.push(`${what}: ${x}`); };
  const param = (what: string, v = 0) => ({ value: v, setValueAtTime(x: number, t: number) { ok(what, x, t); if (t < now - 1e-6) made.bad.push(`${what} set in the past`); }, exponentialRampToValueAtTime(x: number, t: number) { ok(what, x, t); if (!(x > 0)) made.bad.push(`${what} ramps to ${x}`); }, linearRampToValueAtTime(x: number, t: number) { ok(what, x, t); }, setTargetAtTime(x: number, t: number, k: number) { ok(what, x, t, k); } });
  // (each node notes when something was wired into it, on the audio's clock, and what it was itself wired into)
  const node = () => { const into: unknown[] = []; return { fed: [] as number[], into, connect(to?: { fed?: number[] }) { into.push(to); to?.fed?.push(now); } }; };
  const ac = {
    sampleRate: 8000, get currentTime() { return now; }, destination: node(),
    createOscillator() { const nd = node(), frequency = param('frequency'), o = { f: 0, type: 'sine', wave: false, start: -1, stop: -1, into: nd.into, pitch: frequency as unknown }; made.osc.push(o); Object.defineProperty(frequency, 'value', { set(x: number) { ok('frequency', x); o.f = x; }, get() { return o.f; } }); return { ...nd, frequency, set type(x: string) { o.type = x; }, get type() { return o.type; }, setPeriodicWave() { o.wave = true; }, start(t: number) { ok('start', t); o.start = t; }, stop(t: number) { ok('stop', t); o.stop = t; } }; },
    createGain() { made.gains++; const g = { ...node(), gain: param('gain', 1) }, said = g.gain.setTargetAtTime; g.gain.setTargetAtTime = (x: number, t: number, k: number) => { said(x, t, k); if (x === 0) made.letGo.push({ gain: g, at: t, over: k }); }; return g; },
    createBiquadFilter() { const f = { ...node(), type: 'lowpass', frequency: param('cutoff', 350), Q: param('Q', 1) }; made.filters.push('filter'); made.cut.push(f); return f; },
    createBufferSource() { made.noise++; return { ...node(), buffer: null as unknown, loop: false, start(t: number, off = 0) { ok('noise start', t, off); }, stop(t: number) { ok('noise stop', t); } }; },
    createBuffer(_c: number, n: number) { return { getChannelData: () => new Float32Array(n) }; },
    createPeriodicWave() { return {}; },
  };
  return { ac: ac as unknown as AudioContext, made, tick(dt: number) { now += dt; } };
}

describe('playing the notes', () => {
  it('every note any organ or boss asks for can be played: something sounds for each, at its pitch, and no number is one an audio would refuse', () => {
    const seen = new Set<string>();
    for (const id of ids) for (const mood of MOODS) for (const b of [null, ...Object.values(BOSS_VOICES)]) {
      if (b && mood !== 'boss') continue;
      for (const n of play(mood, THEMES[id], 16, 1, b)) {
        const key = `${n.voice} ${n.tone}`; if (seen.has(key) && n.voice !== 'lead') continue; seen.add(key);
        const { ac, made } = fakeAudio(), out = ac.createGain();
        playNote(ac, out, n, 12);
        expect(made.bad, key).toEqual([]);
        expect(made.osc.length + made.noise, key).toBeGreaterThan(0);
        for (const o of made.osc) { expect(o.start, key).toBeGreaterThanOrEqual(12); expect(o.stop).toBeGreaterThan(o.start); expect(o.f).toBeGreaterThan(0); }
        // a pitched note sounds at its pitch: one of its oscillators (or its breath's band) is on the note
        if (pitched(n) && n.tone !== 'air') expect(made.osc.some((o) => Math.abs(o.f / (440 * Math.pow(2, (n.midi - 69) / 12)) - 1) < 0.03), `${key} on pitch`).toBe(true);
      }
    }
    // every kind of instrument the organs and the bosses name was asked for
    for (const id of ids) for (const tone of Object.values(THEMES[id].kit)) expect([...seen].some((k) => k.endsWith(` ${tone}`)), tone).toBe(true);
    for (const v of Object.values(BOSS_VOICES)) expect([...seen].some((k) => k === `lead ${v.horn === 'brass' ? 'horn' : v.horn}`), v.horn).toBe(true);
    for (const d of DRUMS) expect([...seen].some((k) => k.startsWith(`${d} `)), d).toBe(true);
  });
  it('the low drums are heard on a small speaker too, which cannot play their body: each has a short knock of noise with it, in the middle of what is heard; the woodblock needs none', () => {
    const one = (voice: Note['voice'], midi: number) => { const { ac, made } = fakeAudio(), out = ac.createGain(); playNote(ac, out, { midi, at: 0, dur: 0.2, voice, vol: 0.13, tone: 'drum' }, 12); return made; };
    for (const [v, midi, body] of [['kick', 33, ['sine', 'sine']], ['tom', 57, ['triangle']]] as const) {
      const m = one(v, midi);
      expect(m.bad, v).toEqual([]);
      // (the kick's body with its octave over it, which a small speaker gives where it cannot give the note itself)
      expect(m.osc.map((o) => o.type), `${v}: its body`).toEqual(body);
      if (v === 'kick') expect(m.osc[1].f / m.osc[0].f).toBeCloseTo(2, 6);
      expect(m.noise, `${v}: its knock`).toBe(1);
      expect(m.cut.length, v).toBe(1);
      expect(m.cut[0].frequency.value, `${v}: where a phone's speaker plays`).toBeGreaterThanOrEqual(600); expect(m.cut[0].frequency.value).toBeLessThanOrEqual(3000);
    }
    expect(one('tick', 81).noise).toBe(0);
  });
  it('the heart\'s old voices are made as they were: a pad of a triangle and a sine a shade sharp, a sine bass and bell, a triangle running figure, a sawtooth pulse', () => {
    const one = (n: Note) => { const { ac, made } = fakeAudio(), out = ac.createGain(); playNote(ac, out, n, 12); return made.osc; };
    const pad = one({ midi: 57, at: 0, dur: 3, voice: 'pad', vol: 0.13, tone: 'warm' });
    expect(pad.map((o) => o.type)).toEqual(['triangle', 'sine']); expect(pad[0].f).toBeCloseTo(220, 6); expect(pad[1].f).toBeCloseTo(220 * 1.004, 6);
    expect(one({ midi: 45, at: 0, dur: 1, voice: 'bass', vol: 0.22, tone: 'sine' }).map((o) => [o.type, Math.round(o.f)])).toEqual([['sine', 110]]);
    expect(one({ midi: 69, at: 0, dur: 0.3, voice: 'arp', vol: 0.1, tone: 'harp' }).map((o) => [o.type, Math.round(o.f)])).toEqual([['triangle', 440]]);
    expect(one({ midi: 81, at: 0, dur: 2, voice: 'bell', vol: 0.14, tone: 'bell' }).map((o) => [o.type, Math.round(o.f)])).toEqual([['sine', 880]]);
    expect(one({ midi: 33, at: 0, dur: 0.2, voice: 'pulse', vol: 0.12, tone: 'saw' }).map((o) => [o.type, Math.round(o.f)])).toEqual([['sawtooth', 55]]);
  });
  it('an oscillator that only wavers another\'s pitch is stopped while the one it wavers still sounds: Apple\'s engine asks nothing more of it once that one has ended, never ends it, and would keep one for every such note as long as the page is open', () => {
    const found: Record<string, number> = {};
    for (const tone of ['bowed', 'flute', 'horn', 'reed', 'voice', 'whistle', 'ooze', 'whine']) for (const dur of [0.06, 0.257, 0.78, 2.4]) {
      const { ac, made } = fakeAudio(), out = ac.createGain();
      playNote(ac, out, { midi: 64, at: 0, dur, voice: 'lead', vol: 0.1, tone }, 12);
      expect(made.bad, `${tone} ${dur}`).toEqual([]);
      // (the oscillator whose pitch something is wired into, straight or through a gain or two)
      const wavered = (x: unknown, deep = 0): (typeof made.osc)[number] | undefined => made.osc.find((c) => c.pitch === x) ?? (deep < 3 ? ((x as { into?: unknown[] } | undefined)?.into ?? []).map((y) => wavered(y, deep + 1)).find(Boolean) : undefined);
      for (const l of made.osc) for (const to of l.into) {
        const c = wavered(to); if (!c) continue;
        found[tone] = (found[tone] ?? 0) + 1;
        expect(l.start, `${tone} ${dur}: it starts no sooner than what it wavers`).toBeGreaterThanOrEqual(c.start);
        expect(l.stop, `${tone} ${dur}: it sounds for some time`).toBeGreaterThan(l.start);
        // (the audio works 128 samples at a time: 16 thousandths of a second at the slowest rate a browser may run it)
        expect(c.stop - l.stop, `${tone} ${dur}: stopped before what it wavers, by more than the audio works in at a time`).toBeGreaterThanOrEqual(0.02);
      }
    }
    expect(found, 'every wavering tone was looked at (four lengths of note each; a whine is two oscillators, each wavered)').toEqual({ bowed: 4, flute: 4, reed: 4, voice: 4, whistle: 4, whine: 8 });
  });
  it('the music follows the game: it takes up a new organ, a new mood or a new boss on the next beat, from the top, and lets what was playing die away; it stops when turned off', () => {
    vi.useFakeTimers();
    try {
      const { ac, made, tick } = fakeAudio(), out = ac.createGain(), m = new Music(ac, out, 1);
      const run = (seconds: number) => { for (let i = 0; i < seconds * 10; i++) { tick(0.1); vi.advanceTimersByTime(100); } };
      /** The notes sounded: every oscillator that is on a note (not a waver of pitch, nor a bell's untuned overtone). */
      const notes = () => made.osc.filter((o) => o.f >= 20).map((o) => 69 + 12 * Math.log2(o.f / 440)).filter((x) => Math.abs(x - Math.round(x)) < 0.08).map((x) => Math.round(x));
      m.setMood('calm'); run(4);
      expect(notes().slice(0, 6), 'the heart\'s first chord, each note of its pad doubled').toEqual([57, 57, 60, 60, 64, 64]);
      // the lungs: taken up within a beat; four seconds on, everything asked for is D dorian's
      m.setTheme(THEMES.lungs); run(4); made.osc.length = 0; run(12);
      const own = new Set(scaleOf(THEMES.lungs).map((x) => pc(THEMES.lungs.tonic + x)));
      expect(notes().length).toBeGreaterThan(6);
      for (const p of notes()) expect(own.has(pc(p)), `lungs ${p}`).toBe(true);
      expect(notes().slice(0, 50).some((p) => chordOf(THEMES.lungs, false, 0).includes(p)), 'its own first chord').toBe(true);
      // a wave: its running figure starts within two seconds
      m.setMood('wave'); made.osc.length = 0; run(2.5);
      const arp = chordOf(THEMES.lungs, false, 0).map((x) => x + 12);
      expect(notes().some((p) => arp.includes(p)), 'the running figure').toBe(true);
      // a boss: the dark chords at once, and from the second phrase its call on its horn (a sawtooth at the organ's tonic, where no other voice of the lungs is a sawtooth that high)
      m.setBoss(BOSS_VOICES.colony); m.setMood('boss'); run(3); made.osc.length = 0; run(16);
      const dark = new Set(SCALES.harmonic.map((x) => pc(THEMES.lungs.tonic + x)));
      for (const p of notes()) expect(dark.has(pc(p)), `boss ${p}`).toBe(true);
      expect(made.osc.some((o) => o.type === 'sawtooth' && Math.abs(o.f - 440 * Math.pow(2, (62 - 69) / 12)) < 1), 'the colony\'s call').toBe(true);
      // another boss is another call, taken up as the first was
      m.setBoss(BOSS_VOICES.granuloma); run(3); made.osc.length = 0; run(16);
      expect(made.osc.some((o) => o.type === 'sawtooth' && Math.abs(o.f - 440 * Math.pow(2, (62 - 69) / 12)) < 1), 'the colony\'s call is gone').toBe(false);
      m.setMood('off'); made.osc.length = 0; made.noise = 0; run(5);
      expect(made.osc.length + made.noise, 'off: nothing more is asked for').toBe(0);
      expect(made.bad).toEqual([]);
    } finally { vi.useRealTimers(); }
  });
  it('the music can say when it will take up a change (the next beat it has not yet played), so that a sound which belongs with the new music can start on it', () => {
    vi.useFakeTimers();
    try {
      const { ac, made, tick } = fakeAudio(), out = ac.createGain(), m = new Music(ac, out, 1);
      const run = (seconds: number) => { for (let i = 0; i < Math.round(seconds * 10); i++) { tick(0.1); vi.advanceTimersByTime(100); } };
      expect(m.turnAt(), 'nothing plays yet').toBeNull();
      m.setMood('calm'); expect(m.turnAt(), 'starting: its first note').toBeCloseTo(ac.currentTime + 0.1, 6);
      for (const wait of [1, 0.3, 0.7, 2.2]) {
        run(wait);
        const at = m.turnAt()!, beat = eighthOf('calm') * 2;
        expect(at).toBeGreaterThan(ac.currentTime - 1e-9); expect(at, 'within a beat of what is already scheduled').toBeLessThanOrEqual(ac.currentTime + 0.35 + beat + 0.11);
        // the wave's first running note (A above the chord's A) starts there, to the sample
        m.setMood('wave'); made.osc.length = 0; run(beat + 0.6);
        const first = made.osc.filter((o) => o.type === 'triangle' && Math.abs(o.f - 440) < 0.5).map((o) => o.start).sort((a, b) => a - b)[0];
        expect(first, `after ${wait} s`).toBeCloseTo(at, 6);
        m.setMood('calm'); run(1.5);
      }
      m.setMood('off'); expect(m.turnAt()).toBeNull();
    } finally { vi.useRealTimers(); }
  });
  it('what was playing dies away as the music turns: it is let go from the turn itself, over a fraction of a second, and nothing more is played into it; what comes next has a gain of its own', () => {
    vi.useFakeTimers();
    try {
      const { ac, made, tick } = fakeAudio(), out = ac.createGain(), m = new Music(ac, out, 1);
      const run = (seconds: number) => { for (let i = 0; i < Math.round(seconds * 10); i++) { tick(0.1); vi.advanceTimersByTime(100); } };
      m.setMood('calm'); run(4);
      for (const change of [() => m.setMood('wave'), () => m.setTheme(THEMES.kidney), () => { m.setBoss(BOSS_VOICES.flu); m.setMood('boss'); }, () => m.setBoss(BOSS_VOICES.hiv)]) {
        const before = made.letGo.length;
        change(); const at = m.turnAt()!; run(4);
        const gone = made.letGo.slice(before);
        expect(gone.length, 'one turn').toBe(1);
        expect(gone[0].at, 'from the turn').toBeCloseTo(at, 6);
        expect(gone[0].over).toBeGreaterThanOrEqual(0.05); expect(gone[0].over, 'gone within about a third of a second').toBeLessThanOrEqual(0.15);
        expect(Math.max(...gone[0].gain.fed), 'nothing is played into it after the turn').toBeLessThan(at);
        expect(made.osc.some((o) => o.start >= at - 1e-6), 'and the music goes on').toBe(true);
      }
      expect(made.bad).toEqual([]);
    } finally { vi.useRealTimers(); }
  });
  it('coming back between waves, the music does not open on the bells it opened on the time before: what is left to chance goes by how much the music has played in all', () => {
    // (the pure part: the bells go by a number of their own; where none is said it is the step, as it always was; and
    // everything else comes back as it was)
    const bellsOf = (theme: Theme, from?: number) => Array.from({ length: 96 }, (_, i) => (from === undefined ? notesAt('calm', i, 0, theme) : notesAt('calm', i, 0, theme, null, from + i)).filter((n) => n.voice === 'bell').map((n) => n.midi).join(','));
    const restOf = (theme: Theme, from: number) => Array.from({ length: 96 }, (_, i) => notesAt('calm', i, 0, theme, null, from + i).filter((n) => n.voice !== 'bell'));
    for (const id of Object.keys(THEMES) as (keyof typeof THEMES)[]) {
      const t = THEMES[id];
      expect(bellsOf(t, 0), id).toEqual(bellsOf(t));
      expect(bellsOf(t).some((b) => b !== ''), `${id}: it has bells`).toBe(true);
      expect(bellsOf(t, 500), `${id}: other bells`).not.toEqual(bellsOf(t));
      expect(restOf(t, 500), `${id}: the rest as it was`).toEqual(restOf(t, 0));
    }
    vi.useFakeTimers();
    try {
      const { ac, made, tick } = fakeAudio(), out = ac.createGain(), m = new Music(ac, out, 1);
      const run = (seconds: number) => { for (let i = 0; i < Math.round(seconds * 10); i++) { tick(0.1); vi.advanceTimersByTime(100); } };
      /** The heart's bells from a moment on: each a lone sine from the A above middle C up (its pad's sines are a
       *  shade sharp, its bass far below), as how long after that moment it rang and which note. */
      const bells = (from: number) => made.osc.filter((o) => { const x = 69 + 12 * Math.log2(o.f / 440); return o.type === 'sine' && o.f >= 430 && Math.abs(x - Math.round(x)) < 0.01 && o.start >= from - 1e-6 && o.start < from + 24; }).map((o) => `${(o.start - from).toFixed(2)} ${Math.round(69 + 12 * Math.log2(o.f / 440))}`);
      m.setMood('calm'); const first = m.turnAt()!; run(26);
      m.setMood('wave'); run(7);
      m.setMood('calm'); const second = m.turnAt()!; run(26);
      expect(bells(first).length, 'bells rang').toBeGreaterThan(3); expect(bells(second).length).toBeGreaterThan(3);
      expect(bells(second), 'not the same bells again').not.toEqual(bells(first));
    } finally { vi.useRealTimers(); }
  });
  it('held up while the audio runs on (a long frame, a replay wound on), the music does not play what it missed in a heap: it goes on from where it is', () => {
    vi.useFakeTimers();
    try {
      const { ac, made, tick } = fakeAudio(), out = ac.createGain(), m = new Music(ac, out, 1);
      const run = (seconds: number) => { for (let i = 0; i < Math.round(seconds * 10); i++) { tick(0.1); vi.advanceTimersByTime(100); } };
      m.setTheme(THEMES.marrow); m.setPressure(1); m.setMood('wave'); run(8);
      const usual = made.osc.length / 80;   // oscillators asked for in one turn of the timer, on average
      made.osc.length = 0; made.bad.length = 0;
      tick(3);                               // three seconds of audio with no turn of the timer
      tick(0.1); vi.advanceTimersByTime(100);
      const late = made.osc.filter((o) => o.start < ac.currentTime - 1e-6).length;
      expect(late, 'nothing is started in the past').toBe(0);
      expect(made.osc.length, 'no more than a few turns\' worth at once').toBeLessThanOrEqual(usual * 6 + 12);
      expect(made.bad).toEqual([]);
      made.osc.length = 0; run(2);
      expect(made.osc.length, 'and the music goes on').toBeGreaterThan(8);
      expect(made.osc.every((o) => o.start >= ac.currentTime - 2.2), 'in time').toBe(true);
    } finally { vi.useRealTimers(); }
  });
  it('a change does not wait for the bar: the slowest organ between waves is in its wave within a second and a half', () => {
    vi.useFakeTimers();
    try {
      const { ac, made, tick } = fakeAudio(), out = ac.createGain(), m = new Music(ac, out, 1);
      const run = (seconds: number) => { for (let i = 0; i < seconds * 10; i++) { tick(0.1); vi.advanceTimersByTime(100); } };
      m.setTheme(THEMES.eye); m.setMood('calm'); run(1.3);   // early in a bar of four and a half seconds
      m.setMood('wave'); made.osc.length = 0; run(1.5);
      const arp = chordOf(THEMES.eye, false, 0)[0] + 12;
      expect(made.osc.some((o) => Math.abs(o.f - 440 * Math.pow(2, (arp - 69) / 12)) < 1), 'the wave\'s first running note').toBe(true);
    } finally { vi.useRealTimers(); }
  });
});
