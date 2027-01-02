// The short figures the sound effects play (src/figures.ts), as lists of cues: a kill's note, the five immune
// combinations, the infection's five in a duel, and each boss's arrival, second form and fall. Every pitched sound is
// of the organ's own key, and every gesture is its own in every organ.
import { describe, it, expect } from 'vitest';
import { killNote, comboFigure, attackFigure, bossCall, bossTurn, bossFall, isCombo, isAttackCombo, type Cue } from '../src/figures';
import { THEMES, SCALES, BOSS_VOICES, scaleOf, stepMidi, hzOf, type Theme } from '../src/themes';
import { eighthOf, notesAt } from '../src/music';
import { COMBO_IDS } from '../src/synergy';
import { ATTACK_COMBO_IDS } from '../src/attackCombos';
import type { BossType, OrganKind } from '../src/config';

const ids = Object.keys(THEMES) as OrganKind[], bosses = Object.keys(BOSS_VOICES) as BossType[];
const pc = (m: number) => ((m % 12) + 12) % 12;
const inScale = (t: Theme, m: number, scale: readonly number[] = scaleOf(t)) => scale.includes(pc(m - t.tonic));
const midiOf = (hz: number) => Math.round(69 + 12 * Math.log2(hz / 440));
const notes = (f: Cue[]) => f.filter((c) => c.kind === 'note'), tones = (f: Cue[]) => f.filter((c) => c.kind === 'tone'), hisses = (f: Cue[]) => f.filter((c) => c.kind === 'noise');
const ends = (f: Cue[]) => Math.max(...f.map((c) => c.at + c.dur));
/** A figure's gesture, whatever the key: what kinds of sound, on what, and when. */
const gesture = (f: Cue[]) => f.map((c) => `${c.kind} ${c.voice ?? ''} ${c.tone ?? c.wave ?? ''} ${c.at.toFixed(3)}`).join(' | ');
/** Every cue is something a phone can play: finite, not in the past, not too loud, placed between the two sides, and
 *  neither a rumble nor a squeal. */
const sound = (f: Cue[], what: string) => {
  for (const c of f) {
    for (const x of [c.at, c.dur, c.vol, c.pan]) expect(Number.isFinite(x), what).toBe(true);
    expect(c.at, what).toBeGreaterThanOrEqual(0); expect(c.dur, what).toBeGreaterThan(0); expect(c.vol, what).toBeGreaterThan(0); expect(c.vol, what).toBeLessThanOrEqual(0.36); expect(Math.abs(c.pan), what).toBeLessThanOrEqual(1);
    if (c.kind === 'note') { expect(Number.isInteger(c.midi), what).toBe(true); expect(c.midi!, what).toBeGreaterThanOrEqual(28); expect(c.midi!, what).toBeLessThanOrEqual(96); expect(typeof c.voice, what).toBe('string'); expect(typeof c.tone, what).toBe('string'); }
    else { expect(c.freq!, what).toBeGreaterThanOrEqual(30); expect(c.freq!, what).toBeLessThanOrEqual(8000); }
  }
};

describe('a kill is a note of the organ', () => {
  const RANGE = { bacterium: [500, 660], virus: [1200, 1600], cell: [290, 370] } as const;
  it('whatever dies is plucked on one of the organ\'s own notes, in the register of what it was: a bacterium\'s where the pluck always was, a virus\'s high above it, an infected cell\'s low', () => {
    for (const id of ids) for (const fam of ['bacterium', 'virus', 'cell'] as const) {
      const seen = new Set<number>();
      for (let r = 0; r < 1; r += 0.05) {
        const m = killNote(THEMES[id], fam, 0, r); seen.add(m);
        expect(inScale(THEMES[id], m), `${id} ${fam} ${m}`).toBe(true); expect(hzOf(m), `${id} ${fam}`).toBeGreaterThanOrEqual(RANGE[fam][0]); expect(hzOf(m), `${id} ${fam}`).toBeLessThanOrEqual(RANGE[fam][1]);
      }
      expect(seen.size, `${id} ${fam}: more than one note to choose from`).toBeGreaterThanOrEqual(2);
    }
    expect(killNote(THEMES.heart, 'other', 0, 0.3), 'anything else dies as a bacterium does').toBe(killNote(THEMES.heart, 'bacterium', 0, 0.3));
    expect(killNote(THEMES.heart, 'bacterium', 0, 1), 'a chance of exactly 1 is still a note').toBe(killNote(THEMES.heart, 'bacterium', 0, 0.999));
  });
  it('a streak climbs the organ\'s scale: a step every three kills, an octave at most', () => {
    for (const id of ids) for (const fam of ['bacterium', 'virus', 'cell'] as const) {
      const t = THEMES[id], base = killNote(t, fam, 0, 0.4);
      expect(killNote(t, fam, 2, 0.4)).toBe(base);
      let last = base;
      for (let k = 3; k <= 21; k += 3) { const m = killNote(t, fam, k, 0.4); expect(m, `${id} ${fam} ${k}`).toBeGreaterThan(last); expect(m - last).toBeLessThanOrEqual(3); expect(inScale(t, m)).toBe(true); last = m; }
      expect(last).toBe(base + 12); expect(killNote(t, fam, 500, 0.4)).toBe(base + 12);
    }
  });
});

describe('each immune combination has a figure of its own', () => {
  it('the combinations the sound knows are the game\'s own: the defence\'s five and the infection\'s five, and nothing else', () => {
    for (const k of COMBO_IDS) { expect(isCombo(k), k).toBe(true); expect(isAttackCombo(k), k).toBe(false); }
    for (const k of ATTACK_COMBO_IDS) { expect(isAttackCombo(k), k).toBe(true); expect(isCombo(k), k).toBe(false); }
    for (const k of ['', 'pop', 'atkCombo', 'toString', 'constructor']) { expect(isCombo(k), k).toBe(false); expect(isAttackCombo(k), k).toBe(false); }
    expect(COMBO_IDS.length + ATTACK_COMBO_IDS.length).toBe(10);
  });
  it('five figures, each a handful of sounds that a phone can play at once, over in well under two seconds', () => {
    for (const id of ids) for (const k of COMBO_IDS) for (const caught of [1, 3, 9]) {
      const f = comboFigure(k, THEMES[id], caught, 0.2), what = `${id} ${k} ×${caught}`;
      expect(f.length, what).toBeGreaterThanOrEqual(3); expect(f.length, what).toBeLessThanOrEqual(11); expect(ends(f), what).toBeLessThanOrEqual(1.6); sound(f, what);
    }
  });
  it('every note in them is of the organ\'s own scale, so a fight plays along with the organ\'s music', () => {
    for (const id of ids) for (const k of COMBO_IDS) for (const c of notes(comboFigure(k, THEMES[id], 4, 0))) expect(inScale(THEMES[id], c.midi!), `${id} ${k} ${c.midi}`).toBe(true);
  });
  it('no two make the same gesture, and each keeps its gesture in every organ while its notes move to the organ\'s key', () => {
    expect(new Set(COMBO_IDS.map((k) => gesture(comboFigure(k, THEMES.heart, 3, 0)))).size).toBe(5);
    for (const k of COMBO_IDS) {
      for (const id of ids) expect(gesture(comboFigure(k, THEMES[id], 3, 0)), `${id} ${k}`).toBe(gesture(comboFigure(k, THEMES.heart, 3, 0)));
      const keys = ids.map((id) => JSON.stringify(comboFigure(k, THEMES[id], 3, 0).filter((c) => c.kind !== 'noise').map((c) => (c.kind === 'note' ? pc(c.midi!) : Math.round(c.freq!)))));
      expect(new Set(keys).size, k).toBe(11);
    }
  });
  it('it is heard where it happened: to the left, in the middle, to the right', () => {
    const mean = (f: Cue[]) => f.reduce((a, c) => a + c.pan, 0) / f.length;
    for (const k of COMBO_IDS) {
      const l = mean(comboFigure(k, THEMES.heart, 3, -0.8)), m = mean(comboFigure(k, THEMES.heart, 3, 0)), r = mean(comboFigure(k, THEMES.heart, 3, 0.8));
      expect(l, k).toBeLessThan(m - 0.3); expect(r, k).toBeGreaterThan(m + 0.3); expect(Math.abs(m), k).toBeLessThan(0.2);
    }
  });
  it('the Complement Cascade tumbles down the organ\'s notes, one for each it caught (three at least, seven at most), quickening, fanning out, and bursts on its last, the tonic', () => {
    for (const id of ids) for (const [caught, n] of [[1, 3], [2, 4], [4, 6], [5, 7], [30, 7]]) {
      const f = comboFigure('cascade', THEMES[id], caught, 0), run = notes(f);
      expect(run.length, `${id} ×${caught}`).toBe(n);
      for (let i = 1; i < n; i++) {
        expect(run[i].midi!).toBeLessThan(run[i - 1].midi!); expect(run[i].at).toBeGreaterThan(run[i - 1].at);
        if (i > 1) expect(run[i].at - run[i - 1].at).toBeLessThan(run[i - 1].at - run[i - 2].at);
        expect(Math.abs(run[i].pan)).toBeGreaterThan(Math.abs(run[i - 1].pan));
      }
      expect(pc(run[n - 1].midi!), 'it lands on the tonic').toBe(pc(THEMES[id].tonic));
      expect(hisses(f).length).toBe(1); expect(hisses(f)[0].at).toBeGreaterThanOrEqual(run[n - 1].at);
    }
  });
  it('the Immune Net is cast, strummed and drawn tight: a whip of noise, then a string for each bacterium it takes (three to five) plucked upward, then a snap', () => {
    for (const [caught, strings] of [[1, 3], [2, 4], [3, 5], [8, 5]]) {
      const f = comboFigure('net', THEMES.liver, caught, 0), s = notes(f).filter((c) => c.tone === 'pizz');
      expect(f[0].kind).toBe('noise'); expect(s.length).toBe(strings);
      for (let i = 1; i < strings; i++) { expect(s[i].midi!).toBeGreaterThan(s[i - 1].midi!); expect(s[i].at - s[i - 1].at).toBeLessThan(0.06); }
      expect(s[0].at).toBeGreaterThan(f[0].at);
      const snap = f.filter((c) => c.at > s[strings - 1].at); expect(snap.length).toBeGreaterThanOrEqual(1); expect(Math.max(...snap.map((c) => c.dur))).toBeLessThan(0.15);
    }
  });
  it('the Antiviral Cascade is a ping for each ripple (two to six), stepping up the organ\'s scale and bouncing from side to side', () => {
    for (const [caught, n] of [[1, 2], [2, 2], [3, 3], [6, 6], [12, 6]]) {
      const p = notes(comboFigure('antiviral', THEMES.eye, caught, 0));
      expect(p.length).toBe(n);
      for (let i = 1; i < n; i++) { expect(p[i].midi!).toBeGreaterThan(p[i - 1].midi!); expect(p[i].at).toBeGreaterThan(p[i - 1].at); expect(Math.sign(p[i].pan)).toBe(-Math.sign(p[i - 1].pan)); }
      for (const c of p) expect(c.tone).toBe('glass');
    }
  });
  it('Mass Degranulation is the deepest and the loudest: a boom on the organ\'s tonic under 80 Hz with its bursts of noise, a scatter of grains to both sides, a dizzy shimmer, and two rising notes for the energy it pays back', () => {
    for (const id of ids) {
      const f = comboFigure('degran', THEMES[id], 3, 0), boom = tones(f)[0];
      expect(boom.at).toBe(0); expect(boom.freq!).toBeLessThan(80); expect(boom.freq!).toBeGreaterThan(40); expect(pc(midiOf(boom.freq!))).toBe(pc(THEMES[id].tonic));
      for (const k of COMBO_IDS) if (k !== 'degran') expect(Math.max(...comboFigure(k, THEMES[id], 3, 0).map((c) => c.vol)), k).toBeLessThan(boom.vol);
      const grains = notes(f).filter((c) => c.voice === 'tick'); expect(grains.length).toBe(4); expect(grains.some((c) => c.pan < -0.2) && grains.some((c) => c.pan > 0.2)).toBe(true);
      const paid = notes(f).filter((c) => c.tone === 'tine'); expect(paid.length).toBe(2); expect(paid[1].midi!).toBeGreaterThan(paid[0].midi!); expect(paid[0].at).toBeGreaterThan(grains[3].at);
      const shimmer = tones(f).filter((c) => c.freq! > 600); expect(shimmer.length).toBe(2); expect(shimmer[1].freq! / shimmer[0].freq!).toBeGreaterThan(1.005); expect(shimmer[1].freq! / shimmer[0].freq!).toBeLessThan(1.02);
    }
  });
  it('the heart\'s degranulation keeps the boom it always had: 55 Hz, and its two bursts of noise', () => {
    const f = comboFigure('degran', THEMES.heart, 1, 0);
    expect(tones(f)[0]).toMatchObject({ freq: 55, dur: 0.6, vol: 0.3, slide: 0.5 });
    expect(hisses(f).slice(0, 2).map((c) => [c.dur, c.freq, c.q, c.vol])).toEqual([[0.45, 300, 0.6, 0.35], [0.25, 2200, 1.5, 0.12]]);
  });
  it('Agglutination draws three voices into one (one from above, one from below, one already there), then a sticky thud, and a hollow fifth is left standing', () => {
    for (const id of ids) {
      const f = comboFigure('agglut', THEMES[id], 2, 0), three = tones(f).filter((c) => c.at === 0);
      expect(three.length).toBe(3);
      const end = three.map((c) => c.freq! * (c.slide ?? 1)); for (const e of end) expect(e).toBeCloseTo(end[0], 6);
      expect(three.some((c) => (c.slide ?? 1) < 1) && three.some((c) => (c.slide ?? 1) > 1)).toBe(true);
      expect(pc(midiOf(end[0]))).toBe(pc(THEMES[id].tonic));
      // (they bind where a phone's speaker can play it, and under the pings of the cascades)
      expect(end[0], id).toBeGreaterThan(290); expect(end[0], id).toBeLessThan(560);
      const left = tones(f).filter((c) => c.at >= 0.29 && c.dur >= 0.5).map((c) => c.freq!).sort((a, b) => a - b);
      expect(left.length).toBe(2); expect(left[1] / left[0]).toBeCloseTo(Math.pow(2, 7 / 12), 6);
      expect(hisses(f).length).toBe(1);
    }
  });
});

describe('each of the infection\'s combinations in a duel has a figure of its own', () => {
  it('five figures, bounded, each its own gesture (and none the defence\'s), each in the organ\'s key', () => {
    for (const id of ids) for (const k of ATTACK_COMBO_IDS) for (const caught of [1, 4]) {
      const f = attackFigure(k, THEMES[id], caught, -0.3), what = `${id} ${k}`;
      expect(f.length, what).toBeGreaterThanOrEqual(4); expect(f.length, what).toBeLessThanOrEqual(8); expect(ends(f), what).toBeLessThanOrEqual(1.3); sound(f, what);
    }
    const all = [...ATTACK_COMBO_IDS.map((k) => gesture(attackFigure(k, THEMES.heart, 1, 0))), ...COMBO_IDS.map((k) => gesture(comboFigure(k, THEMES.heart, 1, 0)))];
    expect(new Set(all).size).toBe(10);
    for (const k of ATTACK_COMBO_IDS) {
      for (const id of ids) expect(gesture(attackFigure(k, THEMES[id], 1, 0)), `${id} ${k}`).toBe(gesture(attackFigure(k, THEMES.heart, 1, 0)));
      expect(new Set(ids.map((id) => JSON.stringify(notes(attackFigure(k, THEMES[id], 1, 0)).map((c) => pc(c.midi!))))).size, k).toBe(11);
    }
  });
  it('Superinfection is a pair that grates: a glassy tick a semitone above the key, over a low growl on it', () => {
    for (const id of ids) {
      const f = attackFigure('superinfection', THEMES[id], 1, 0), tick = notes(f)[0], growl = tones(f)[0];
      expect(tick.tone).toBe('glass'); expect(pc(tick.midi! - THEMES[id].tonic)).toBe(1); expect(tick.midi!).toBeGreaterThanOrEqual(84);
      // (low, and yet where a small speaker gives something of it)
      expect(growl.wave).toBe('sawtooth'); expect(growl.freq!, id).toBeLessThan(210); expect(growl.freq!, id).toBeGreaterThanOrEqual(109); expect(pc(midiOf(growl.freq!))).toBe(pc(THEMES[id].tonic));
    }
  });
  it('Biofilm is three slow bubbles rising under a film of slime', () => {
    const f = attackFigure('biofilm', THEMES.stomach, 3, 0), b = notes(f).filter((c) => c.tone === 'drop');
    expect(b.length).toBe(3);
    for (let i = 1; i < 3; i++) { expect(b[i].midi!).toBeGreaterThan(b[i - 1].midi!); expect(b[i].at - b[i - 1].at).toBeGreaterThanOrEqual(0.15); }
    expect(hisses(f).some((c) => c.at === 0 && c.dur >= 0.5 && c.freq! < 400)).toBe(true);
  });
  it('the Pincer closes from both sides: a horn far to the left, one far to the right a semitone from it, the two meeting on one note, and a blow where the organ is', () => {
    const f = attackFigure('pincer', THEMES.skin, 1, 0.1), h = notes(f);
    expect(h.length).toBe(4); for (const c of h) expect(c.tone).toBe('horn');
    expect(h[0].pan).toBeLessThanOrEqual(-0.8); expect(h[1].pan).toBeGreaterThanOrEqual(0.8); expect(h[1].at).toBeGreaterThan(h[0].at); expect(Math.abs(h[1].midi! - h[0].midi!)).toBe(1);
    expect(h[2].midi).toBe(h[3].midi); expect(h[2].at).toBe(h[3].at); expect(h[2].at).toBeGreaterThan(h[1].at); expect(Math.abs(h[2].pan)).toBeLessThan(0.5); expect(h[2].pan).toBe(-h[3].pan);
    expect(pc(h[2].midi!)).toBe(pc(THEMES.skin.tonic));
    const blow = tones(f)[0]; expect(blow.at).toBeGreaterThan(h[2].at); expect(blow.freq!).toBeLessThan(90); expect(blow.pan).toBe(0.1);
  });
  it('a Stealth Rush sweeps past and stops dead: three breaths of noise, each higher and further across, a rising note under them, a click, and nothing after 0.45 s', () => {
    const f = attackFigure('stealth', THEMES.lungs, 1, 0), n = hisses(f);
    expect(n.length).toBe(3);
    for (let i = 1; i < 3; i++) { expect(n[i].freq!).toBeGreaterThan(n[i - 1].freq!); expect(n[i].pan).toBeGreaterThan(n[i - 1].pan); expect(n[i].at).toBeGreaterThan(n[i - 1].at); }
    expect(tones(f)[0].slide!).toBeGreaterThan(2); expect(ends(f)).toBeLessThanOrEqual(0.45);
  });
  it('an Outbreak doubles: one tick, two, then four, each group higher and wider', () => {
    const t = notes(attackFigure('outbreak', THEMES.kidney, 6, 0));
    expect(t.length).toBe(7);
    const groups = [t.slice(0, 1), t.slice(1, 3), t.slice(3, 7)];
    groups.forEach((g, i) => {
      expect(new Set(g.map((c) => c.midi)).size).toBe(1);
      if (!i) return;
      const before = groups[i - 1];
      expect(g[0].midi!).toBeGreaterThan(before[0].midi!); expect(g[0].at).toBeGreaterThan(before[before.length - 1].at);
      expect(Math.max(...g.map((c) => Math.abs(c.pan)))).toBeGreaterThan(Math.max(...before.map((c) => Math.abs(c.pan))));
    });
  });
});

describe('each boss is heard arriving, turning to its second form and falling, in its own voice', () => {
  const horn = (b: BossType) => (BOSS_VOICES[b].horn === 'brass' ? 'horn' : BOSS_VOICES[b].horn);
  const lead = (f: Cue[]) => f.filter((c) => c.kind === 'note' && c.voice === 'lead');
  it('its arrival is its call as the music will play it under it: the same notes on the same horn at the boss\'s own pace, so that the two are one', () => {
    for (const id of ['heart', 'lungs', 'skin', 'eye', 'stomach'] as const) for (const b of bosses) {
      const t = THEMES[id], v = BOSS_VOICES[b], e = eighthOf('boss', t, v), call = lead(bossCall(b, t));
      expect(call.length, `${id} ${b}`).toBe(v.motif.length);
      let at = 0;
      call.forEach((c, i) => {
        const [step, len, bend] = v.motif[i];
        expect(c.midi, `${id} ${b} ${i}`).toBe(stepMidi(t, step, SCALES.harmonic) + (bend ?? 0) + 12 + 12 * v.octave);
        expect(c.at).toBeCloseTo(at * e, 9); expect(c.dur).toBeCloseTo(len * e * 0.92, 9); expect(c.tone).toBe(horn(b)); expect(c.pan).toBe(0); at += len;
        // (as hard as its voice says: each boss's call was measured, so that a low horn arrives as loud as a high voice)
        expect(c.vol, `${id} ${b}`).toBeCloseTo(0.13 * v.loud, 12);
      });
      const inMusic = notesAt('boss', t.bar * 4, 0, t, v).filter((n) => n.voice === 'lead');
      expect(call.map((c) => [c.midi, c.tone, +(c.at / e).toFixed(6), +c.dur.toFixed(6)]), `${id} ${b}: as the music has it`).toEqual(inMusic.map((n) => [n.midi, n.tone, +n.at.toFixed(6), +n.dur.toFixed(6)]));
    }
  });
  it('a call with what its family adds is a dozen sounds at most, over in under four seconds; no two bosses arrive alike', () => {
    for (const id of ids) for (const b of bosses) { const f = bossCall(b, THEMES[id]), what = `${id} ${b}`; expect(f.length, what).toBeLessThanOrEqual(12); expect(ends(f), what).toBeLessThanOrEqual(4); sound(f, what); }
    expect(new Set(bosses.map((b) => JSON.stringify(bossCall(b, THEMES.heart)))).size).toBe(19);
  });
  it('its family is heard with it: a mass has a drone under it, a virus glass above it, a parasite whines up into it, a wall strikes a drum under each of its first notes, the storm crackles', () => {
    for (const b of bosses) {
      const all = bossCall(b, THEMES.heart), x = all.filter((c) => !(c.kind === 'note' && c.voice === 'lead')), fam = BOSS_VOICES[b].family, total = ends(lead(all));
      if (fam === 'mass') { expect(x.length, b).toBe(1); expect(x[0]).toMatchObject({ kind: 'note', voice: 'bass', tone: 'drone', at: 0 }); expect(x[0].dur).toBeGreaterThanOrEqual(total * 0.9); expect(pc(x[0].midi!)).toBe(pc(THEMES.heart.tonic)); expect(x[0].midi!).toBeLessThan(48); }
      else if (fam === 'virus') { expect(x.length, b).toBe(2); for (const c of x) { expect(c.tone).toBe('glass'); expect(c.midi!).toBeGreaterThanOrEqual(76); expect(c.at).toBeGreaterThanOrEqual(lead(all)[lead(all).length - 1].at); } expect(x[0].pan).toBeLessThan(0); expect(x[1].pan).toBeGreaterThan(0); }
      else if (fam === 'parasite') { expect(x.length, b).toBe(1); expect(x[0].kind).toBe('tone'); expect(x[0].slide!).toBeGreaterThan(1); expect(x[0].at).toBe(0); expect(x[0].freq! * x[0].slide!).toBeCloseTo(hzOf(lead(all)[0].midi!), 6); }
      // (the drum is the music's own hand drum, on the organ's fifth where a phone's speaker can play it)
      else if (fam === 'wall') { const n = Math.min(4, BOSS_VOICES[b].motif.length); expect(x.length, b).toBe(n); x.forEach((c, i) => { expect(c.voice).toBe('tom'); expect(c.at).toBeCloseTo(lead(all)[i].at, 9); expect(pc(c.midi!), b).toBe(pc(THEMES.heart.tonic + 7)); expect(c.midi!, b).toBeGreaterThanOrEqual(52); expect(c.midi!, b).toBeLessThan(64); }); }
      else { expect(x.length, b).toBe(4); for (const c of x) { expect(c.kind).toBe('noise'); expect(c.freq!).toBeGreaterThan(4000); expect(c.dur).toBeLessThan(0.06); } expect(x.some((c) => c.pan < 0) && x.some((c) => c.pan > 0)).toBe(true); }
    }
    expect(new Set(bosses.map((b) => BOSS_VOICES[b].family)).size, 'all five families are among the bosses').toBe(5);
  });
  it('turning to its second form, a boss says its call again twice as fast and a step higher, from where it stands', () => {
    for (const id of ['heart', 'liver', 'eye'] as const) for (const b of bosses) {
      const t = THEMES[id], v = BOSS_VOICES[b], e = eighthOf('boss', t, v), f = bossTurn(b, t, 0.5);
      expect(f.length, b).toBe(v.motif.length); sound(f, `${id} ${b}`);
      let at = 0;
      f.forEach((c, i) => {
        const [step, len, bend] = v.motif[i];
        expect(c.midi, `${id} ${b} ${i}`).toBe(stepMidi(t, step + 1, SCALES.harmonic) + (bend ?? 0) + 12 + 12 * v.octave);
        expect(c.at).toBeCloseTo((at * e) / 2, 9); expect(c.tone).toBe(horn(b)); expect(c.pan).toBe(0.5); at += len;
        expect(c.vol, `${id} ${b}`).toBeCloseTo(0.1 * v.loud, 12);
      });
      expect(ends(f)).toBeLessThanOrEqual(ends(lead(bossCall(b, t))) * 0.55);
    }
    expect(new Set(bosses.map((b) => JSON.stringify(bossTurn(b, THEMES.heart, 0)))).size).toBe(19);
  });
  it('falling, its first note slides away where it stood, its family breaks up in its own way, and two of the organ\'s bells are left ringing: its tonic and the fifth above', () => {
    for (const id of ids) for (const b of bosses) {
      const t = THEMES[id], v = BOSS_VOICES[b], f = bossFall(b, t, -0.4), what = `${id} ${b}`;
      sound(f, what); expect(f.length, what).toBeLessThanOrEqual(8); expect(ends(f), what).toBeLessThanOrEqual(2.6);
      const first = stepMidi(t, v.motif[0][0], SCALES.harmonic) + (v.motif[0][2] ?? 0) + 12 + 12 * v.octave, dying = f[0];
      expect(dying.kind, what).toBe('tone'); expect(dying.freq!).toBeCloseTo(hzOf(first), 6); expect(dying.slide!).toBeLessThan(0.5); expect(dying.pan).toBe(-0.4);
      const bells = notes(f).filter((c) => c.voice === 'bell');
      expect(bells.map((c) => [c.midi, c.tone]), what).toEqual([[t.tonic + 12, t.kit.bell], [t.tonic + 19, t.kit.bell]]);
      expect(bells[0].at).toBeGreaterThanOrEqual(0.7); expect(bells[1].at).toBeGreaterThan(bells[0].at);
      // a wall comes down in three strokes of the music's hand drum, each lower than the last, none under what a phone plays
      if (v.family === 'wall') {
        const stones = notes(f).filter((c) => c.voice === 'tom');
        expect(stones.length, what).toBe(3); expect(pc(stones[0].midi!), what).toBe(pc(t.tonic + 7));
        expect(stones[0].midi!, what).toBeGreaterThanOrEqual(57); expect(stones[0].midi!, what).toBeLessThan(69);
        for (let i = 1; i < 3; i++) { expect(stones[i].midi!).toBeLessThan(stones[i - 1].midi!); expect(stones[i].at).toBeGreaterThan(stones[i - 1].at); }
        expect(stones[2].midi!, what).toBeGreaterThanOrEqual(52);
      }
    }
    const rattle = (b: BossType) => gesture(bossFall(b, THEMES.heart, 0).slice(1).filter((c) => c.voice !== 'bell'));
    const ways = new Map<string, Set<string>>();
    for (const b of bosses) { const fam = BOSS_VOICES[b].family; if (!ways.has(fam)) ways.set(fam, new Set()); ways.get(fam)!.add(rattle(b)); }
    for (const [fam, set] of ways) expect(set.size, `${fam}: one way to break up`).toBe(1);
    expect(new Set([...ways.values()].map((s) => [...s][0])).size, 'five families, five ways').toBe(5);
  });
});
