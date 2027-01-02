// The organs' and the bosses' own voices (src/themes.ts): every organ a key, a metre, a pace, four chords, a tune and
// a set of instruments of its own; every boss a call of its own. Nothing here makes a sound: it is what the music
// (src/music.ts) and the sound effects (src/sound.ts) read, so it can be checked note by note.
import { describe, it, expect } from 'vitest';
import { CONFIG, LEVELS, type BossType } from '../src/config';
import { THEMES, HOME, SCALES, themeOf, scaleOf, chordOf, rootOf, toneOf, stepMidi, tonicAbove, handDrum, hzOf, brightShift, tonicShift, BOSS_VOICES, bossVoiceOf, type Theme, type DrumLines } from '../src/themes';

const pc = (m: number) => ((m % 12) + 12) % 12;
const ids = LEVELS.map((l) => l.id);
const inScale = (t: Theme, scale = scaleOf(t)) => new Set(scale.map((x) => pc(t.tonic + x)));
const lines = (d: DrumLines | undefined) => Object.values(d ?? {}) as number[][];

describe('a voice of its own for every organ', () => {
  it('each of the eleven organs has a theme, and nothing else has one', () => {
    expect(Object.keys(THEMES).sort()).toEqual([...ids].sort());
    expect(ids).toHaveLength(11);
    for (const id of ids) expect(THEMES[id].id).toBe(id);
  });
  it('no two organs share a tonic; each keeps to a scale of seven notes inside an octave, its tonic where a phone can play its chords', () => {
    expect(new Set(ids.map((id) => pc(THEMES[id].tonic))).size).toBe(11);
    for (const id of ids) {
      const t = THEMES[id], sc = scaleOf(t);
      expect(sc, id).toHaveLength(7); expect(sc[0]).toBe(0); expect(sc[6]).toBeLessThan(12);
      for (let i = 1; i < 7; i++) expect(sc[i], `${id} step ${i}`).toBeGreaterThan(sc[i - 1]);
      expect(t.tonic, id).toBeGreaterThanOrEqual(48); expect(t.tonic, id).toBeLessThanOrEqual(63);
    }
  });
  it('no two organs move alike (scale, bar, pace and chords together), and no two play on the same instruments', () => {
    expect(new Set(ids.map((id) => { const t = THEMES[id]; return JSON.stringify([t.scale, t.bar, t.tempo, t.chords]); })).size).toBe(11);
    expect(new Set(ids.map((id) => JSON.stringify(THEMES[id].kit))).size).toBe(11);
    expect(new Set(ids.map((id) => JSON.stringify(THEMES[id].tune))).size, 'a tune each').toBe(11);
    expect(new Set(ids.map((id) => JSON.stringify([THEMES[id].tempo.calm, THEMES[id].tempo.wave]))).size, 'a pace each').toBe(11);
  });
  it('the heart keeps the music the game always had: A minor, its four chords and their roots note for note, at 66 and 92', () => {
    expect(HOME).toBe(THEMES.heart);
    expect([0, 1, 2, 3].map((k) => chordOf(HOME, false, k))).toEqual([[57, 60, 64], [53, 57, 60], [55, 60, 64], [55, 59, 62]]);
    expect([0, 1, 2, 3].map((k) => chordOf(HOME, true, k))).toEqual([[57, 60, 64], [57, 62, 65], [56, 59, 64], [57, 60, 64]]);
    expect([0, 1, 2, 3].map((k) => rootOf(HOME, false, k))).toEqual([45, 41, 48, 43]);
    expect([0, 1, 2, 3].map((k) => rootOf(HOME, true, k))).toEqual([45, 50, 40, 45]);
    expect(HOME.tempo).toEqual({ calm: 66, wave: 92 }); expect(HOME.bar).toBe(8);
    expect(HOME.sings.map((x) => HOME.tonic + 12 + x), 'its bells').toEqual([69, 71, 72, 74, 76, 79, 81]);
  });
  it('a game on no organ the music knows plays the heart\'s', () => {
    expect(themeOf(undefined)).toBe(HOME); expect(themeOf('nowhere')).toBe(HOME); expect(themeOf('lungs')).toBe(THEMES.lungs);
  });
  it('every chord is of its organ\'s scale (under a boss, of its minor with the seventh raised): three notes within an octave, its root under it', () => {
    for (const id of ids) {
      const t = THEMES[id], own = inScale(t), dark = inScale(t, SCALES.harmonic);
      expect(t.chords, id).toHaveLength(4);
      for (const boss of [false, true]) for (let k = 0; k < 8; k++) {
        const ch = chordOf(t, boss, k), root = rootOf(t, boss, k), within = boss ? dark : own;
        expect(ch, `${id} bar ${k}`).toHaveLength(3);
        for (const m of ch) { expect(within.has(pc(m)), `${id} ${boss ? 'boss' : ''} bar ${k} note ${m}`).toBe(true); expect(m).toBeGreaterThanOrEqual(43); expect(m).toBeLessThanOrEqual(76); }
        expect([...ch].sort((a, b) => a - b)).toEqual(ch); expect(ch[2] - ch[0]).toBeLessThanOrEqual(12);
        expect(within.has(pc(root))).toBe(true); expect(root).toBeLessThan(ch[0]); expect(root).toBeGreaterThanOrEqual(31);
        expect(chordOf(t, boss, k + 4), 'four bars a phrase').toEqual(chordOf(t, boss, k % 4));
      }
      // under a boss every organ turns to the same dark turn of chords on its own tonic: i, iv, V, i
      expect([0, 1, 2, 3].map((k) => pc(rootOf(t, true, k) - t.tonic)), id).toEqual([0, 5, 7, 0]);
    }
    // a spleen's bass stays on its tonic under every chord (a pedal); the skin's chords are bare fifths
    expect(new Set([0, 1, 2, 3].map((k) => pc(rootOf(THEMES.spleen, false, k)))).size).toBe(1);
    for (let k = 0; k < 4; k++) { const ch = chordOf(THEMES.skin, false, k); expect([ch[1] - ch[0], ch[2] - ch[0]]).toEqual([7, 12]); }
  });
  it('a bass that walks steps onto the bar\'s chord: its third and its fifth lie above its root, within the octave; a pedal stays where it is, bare fifths have no third', () => {
    for (const id of ids) for (let k = 0; k < 4; k++) {
      const t = THEMES[id], root = rootOf(t, false, k), ch = chordOf(t, false, k).map(pc);
      expect(toneOf(t, k, 0)).toBe(0);
      for (const i of [1, 2] as const) { const up = toneOf(t, k, i); expect(up, `${id} bar ${k} tone ${i}`).toBeGreaterThanOrEqual(0); expect(up).toBeLessThan(12); if (!t.bass.pedal) expect(ch, `${id} bar ${k} tone ${i}`).toContain(pc(root + up)); }
      if (t.bass.pedal) expect([toneOf(t, k, 1), toneOf(t, k, 2)]).toEqual([0, 0]);
      else if (t.chord === 'fifths') expect([toneOf(t, k, 1), toneOf(t, k, 2)]).toEqual([7, 7]);
      else { expect([3, 4]).toContain(toneOf(t, k, 1)); expect([6, 7, 8]).toContain(toneOf(t, k, 2)); }
    }
    expect([toneOf(HOME, 0, 1), toneOf(HOME, 0, 2)], 'A minor: C and E').toEqual([3, 7]); expect([toneOf(HOME, 1, 1), toneOf(HOME, 1, 2)], 'F major: A and C').toEqual([4, 7]);
  });
  it('its tonic can be found in any register, and a note\'s pitch in hertz: A above middle C is 440', () => {
    for (const id of ids) for (const low of [28, 33, 40, 57, 72, 84]) { const m = tonicAbove(THEMES[id], low); expect(m, `${id} from ${low}`).toBeGreaterThanOrEqual(low); expect(m).toBeLessThan(low + 12); expect(pc(m)).toBe(pc(THEMES[id].tonic)); }
    expect(tonicAbove(HOME, 57)).toBe(57); expect(tonicAbove(HOME, 58)).toBe(69); expect(tonicAbove(HOME, 28)).toBe(33);
    // the hand drum: on the organ's fifth, within one octave, and never under 165 Hz (what a phone's speaker plays)
    for (const id of ids) { const m = handDrum(THEMES[id]); expect(pc(m), id).toBe(pc(THEMES[id].tonic + 7)); expect(m, id).toBeGreaterThanOrEqual(52); expect(m, id).toBeLessThan(64); expect(hzOf(m), id).toBeGreaterThanOrEqual(164.8); }
    expect(handDrum(HOME)).toBe(52);
    expect(hzOf(69)).toBe(440); expect(hzOf(57)).toBe(220); expect(hzOf(33)).toBe(55); expect(hzOf(60)).toBeCloseTo(261.626, 2);
  });
  it('a step of its scale is a note: the tonic at 0, the octave at 7, below it under 0', () => {
    expect(stepMidi(HOME, 0)).toBe(57); expect(stepMidi(HOME, 2)).toBe(60); expect(stepMidi(HOME, 7)).toBe(69); expect(stepMidi(HOME, -1)).toBe(55); expect(stepMidi(HOME, -7)).toBe(45);
    expect(stepMidi(THEMES.eye, 3), 'the eye\'s raised fourth').toBe(THEMES.eye.tonic + 6);
    expect(stepMidi(HOME, 6, SCALES.harmonic), 'the leading note').toBe(68);
  });
  it('its bar is counted in eighths, six or eight, with its beats in it; everything that plays in a bar fits it', () => {
    for (const id of ids) {
      const t = THEMES[id];
      expect([6, 8], id).toContain(t.bar);
      expect(t.beats[0]).toBe(0); for (const b of t.beats) { expect(b).toBeLessThan(t.bar); expect(Number.isInteger(b)).toBe(true); }
      expect(t.arp, `${id} arp`).toHaveLength(t.bar); for (const a of t.arp) if (a !== null) { expect(a).toBeGreaterThanOrEqual(0); expect(a).toBeLessThanOrEqual(3); }
      expect(t.arp.filter((a) => a !== null).length).toBeGreaterThanOrEqual(2);
      for (const d of [t.drums, t.push, t.rest]) for (const line of lines(d)) { expect(line, `${id} drums`).toHaveLength(t.bar); for (const v of line) { expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(1); } }
      for (const shape of [t.tune.a, t.tune.b]) {
        expect(shape.length, `${id} tune`).toBeGreaterThanOrEqual(2); let end = 0;
        for (const [at, rel, len] of shape) { expect(at, `${id} tune in order`).toBeGreaterThanOrEqual(end); end = at + len; expect(end).toBeLessThanOrEqual(t.bar); expect(rel).toBeGreaterThanOrEqual(-3); expect(rel).toBeLessThanOrEqual(8); }
        // a bar's tune starts on a note of the bar's chord (its root, third or fifth), so it sits on whatever chord it is moved to
        expect([0, 2, 4, 7], `${id} tune's first note`).toContain(shape[0][1]);
      }
      for (const hits of [t.bass.calm, t.bass.wave]) { expect(hits.length).toBeGreaterThanOrEqual(1); expect(hits[0][0]).toBe(0); for (const [at, tone] of hits) { expect(at).toBeLessThan(t.bar); expect([0, 1, 2]).toContain(tone); } }
      expect(t.tempo.wave).toBeGreaterThan(t.tempo.calm); expect(t.tempo.calm).toBeGreaterThanOrEqual(50); expect(t.tempo.wave).toBeLessThanOrEqual(116);
    }
    expect(ids.filter((id) => THEMES[id].bar === 6).sort(), 'the three that go in threes').toEqual(['knee', 'lungs', 'stomach']);
  });
  it('the heart has no drum but its own beat; the skin, a drum\'s skin, has the most; the eye, alone, has none until it is pressed', () => {
    const hits = (id: typeof ids[number]) => lines(THEMES[id].drums).flat().filter((v) => v > 0).length;
    expect(hits('heart')).toBe(0); expect(hits('eye')).toBe(0);
    expect(THEMES.heart.drums.kick ?? THEMES.heart.push?.kick, 'no kick to fight its lub-dub').toBeUndefined();
    for (const id of ids) if (id !== 'skin') expect(hits('skin'), id).toBeGreaterThan(hits(id));
    expect(ids.filter((id) => hits(id) > 0).length).toBeGreaterThanOrEqual(8);
  });
  it('what its bells, tunes and kills sing is of its scale: seven notes, from the tonic up', () => {
    for (const id of ids) {
      const t = THEMES[id], own = inScale(t);
      expect(t.sings, id).toHaveLength(7); expect(t.sings[0]).toBe(0);
      for (const x of t.sings) { expect(own.has(pc(t.tonic + x)), `${id} sings ${x}`).toBe(true); expect(x).toBeLessThanOrEqual(16); }
      for (let i = 1; i < 7; i++) expect(t.sings[i]).toBeGreaterThan(t.sings[i - 1]);
    }
  });
  it('its fanfares stand on a major chord of its own scale: what is written in C (and in A minor) for the heart is moved there, by no more than a tritone', () => {
    expect(brightShift(HOME)).toBe(0); expect(tonicShift(HOME)).toBe(0);
    for (const id of ids) {
      const t = THEMES[id], own = inScale(t), b = brightShift(t), m = tonicShift(t);
      for (const third of [0, 4, 7]) expect(own.has(pc(t.tonic + t.bright + third)), `${id} bright chord`).toBe(true);
      expect(pc(60 + b)).toBe(pc(t.tonic + t.bright)); expect(pc(57 + m)).toBe(pc(t.tonic));
      for (const s of [b, m]) { expect(s).toBeGreaterThanOrEqual(-6); expect(s).toBeLessThanOrEqual(5); }
    }
  });
  it('its blood has a sound of its own under everything: darker or airier, fuller or thin (the knee and the eye have little to spare)', () => {
    for (const id of ids) { const b = THEMES[id].bed; expect(b.cutoff).toBeGreaterThanOrEqual(120); expect(b.cutoff).toBeLessThanOrEqual(320); expect(b.level).toBeGreaterThanOrEqual(0.5); expect(b.level).toBeLessThanOrEqual(1.25); }
    expect(THEMES.heart.bed).toEqual({ cutoff: 170, level: 1 });
    expect(THEMES.knee.bed.level).toBeLessThan(0.7); expect(THEMES.eye.bed.level).toBeLessThan(0.7);
  });
});

describe('a call of its own for every boss', () => {
  const bosses = (Object.keys(CONFIG.pathogens) as BossType[]).filter((k) => CONFIG.pathogens[k].boss);
  it('every boss in the game has a voice, and nothing else has one', () => {
    expect(bosses).toHaveLength(19);
    expect(Object.keys(BOSS_VOICES).sort()).toEqual([...bosses].sort());
    for (const b of bosses) expect(bossVoiceOf(b)).toBe(BOSS_VOICES[b]);
    expect(bossVoiceOf('saureus')).toBeNull(); expect(bossVoiceOf(undefined)).toBeNull();
  });
  it('no two bosses have the same call, and no two the same call, horn and drums', () => {
    expect(new Set(bosses.map((b) => JSON.stringify(BOSS_VOICES[b].motif))).size).toBe(19);
    expect(new Set(bosses.map((b) => JSON.stringify([BOSS_VOICES[b].horn, BOSS_VOICES[b].octave, BOSS_VOICES[b].drums, BOSS_VOICES[b].pace]))).size).toBe(19);
  });
  it('a call is a few notes, no longer than a bar of eight; it begins within an octave of the tonic; its pace stays near the organ\'s', () => {
    for (const b of bosses) {
      const v = BOSS_VOICES[b]; let len = 0;
      expect(v.motif.length, b).toBeGreaterThanOrEqual(2); expect(v.motif.length).toBeLessThanOrEqual(8);
      for (const [step, l, bend] of v.motif) { expect(step, b).toBeGreaterThanOrEqual(-7); expect(step).toBeLessThanOrEqual(8); expect(l).toBeGreaterThanOrEqual(0.5); len += l; if (bend !== undefined) expect([-1, 1]).toContain(bend); }
      expect(len, `${b} length`).toBeLessThanOrEqual(8);
      expect(v.pace).toBeGreaterThanOrEqual(0.85); expect(v.pace).toBeLessThanOrEqual(1.15);
      expect([-1, 0, 1]).toContain(v.octave);
      // (how hard its call is played: measured, so that every boss arrives about as loud as another)
      expect(v.loud, `${b} loud`).toBeGreaterThanOrEqual(0.6); expect(v.loud, `${b} loud`).toBeLessThanOrEqual(1.6);
      for (const line of lines(v.drums)) { expect(line, `${b} drums`).toHaveLength(8); for (const x of line) { expect(x).toBeGreaterThanOrEqual(0); expect(x).toBeLessThanOrEqual(1); } }
      expect(['mass', 'virus', 'parasite', 'wall', 'storm']).toContain(v.family);
    }
  });
  it('they are what they are: the viruses are viruses, the walled ones walls, the worm and the malaria parasite parasites, the storm a storm', () => {
    for (const b of ['flu', 'herpes', 'hiv', 'trojan', 'pandemic'] as const) expect(BOSS_VOICES[b].family, b).toBe('virus');
    for (const b of ['granuloma', 'meningo', 'superbug'] as const) expect(BOSS_VOICES[b].family, b).toBe('wall');
    for (const b of ['fluke', 'plasmodium'] as const) expect(BOSS_VOICES[b].family, b).toBe('parasite');
    expect(BOSS_VOICES.storm.family).toBe('storm'); expect(BOSS_VOICES.colony.family).toBe('mass');
    // the giant is the slowest, the flesh-eater and the storm the quickest; the superbug's call is the colony's until its last note
    const paces = bosses.map((b) => BOSS_VOICES[b].pace);
    expect(BOSS_VOICES.hepatitis.pace).toBe(Math.min(...paces)); expect(BOSS_VOICES.storm.pace).toBe(Math.max(...paces));
    expect(BOSS_VOICES.superbug.motif.slice(0, 4)).toEqual(BOSS_VOICES.colony.motif.slice(0, 4)); expect(BOSS_VOICES.superbug.motif[4]).not.toEqual(BOSS_VOICES.colony.motif[4]);
  });
});
