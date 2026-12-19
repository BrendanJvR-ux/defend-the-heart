// Sound, made on the fly with the Web Audio API (no sound files), in a small shared room reverb behind a gentle
// limiter: soft plucks for
// kills, a thud when the organ is hit, a chime when a white cell gives its life, a drum and brass horn for a boss, a heartbeat
// that quickens as the organ weakens, a few notes for winning and losing, and background music (music.ts). Silent until the player
// has touched the page (browsers require it), and mutable with the HUD button or M.

import { Music, type Mood, type MusicLevel } from './music';

let ac: AudioContext | null = null;
let master: GainNode | null = null;
let muted = false;
try { muted = localStorage.getItem('dth-sound') === 'off'; } catch { /* no storage */ }
let music: Music | null = null, musicMood: Mood = 'off', musicLevel: MusicLevel = 'on';
/** The sound effects and the heartbeat each have their own level (Settings), under the master. */
export type FxLevel = 'on' | 'quiet' | 'off';
const FX_GAIN: Record<FxLevel, number> = { on: 1, quiet: 0.45, off: 0 };
let sfxBus: GainNode | null = null, beatBus: GainNode | null = null, alarmBus: GainNode | null = null, sfxLevel: FxLevel = 'on', beatLevel: FxLevel = 'on', alarmLevel: FxLevel = 'on';
/** How loud the sound effects are, and the heartbeat. */
export function setFxLevels(fx: FxLevel, beat: FxLevel, alarm: FxLevel = alarmLevel) {
  sfxLevel = fx; beatLevel = beat; alarmLevel = alarm;
  if (ac && sfxBus && beatBus && alarmBus) { sfxBus.gain.setTargetAtTime(FX_GAIN[fx], ac.currentTime, 0.05); beatBus.gain.setTargetAtTime(FX_GAIN[beat], ac.currentTime, 0.05); alarmBus.gain.setTargetAtTime(FX_GAIN[alarm], ac.currentTime, 0.05); }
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

/** Start the audio (call from a user gesture). */
export function unlockAudio() {
  // (older Safari has only the prefixed constructor; a browser with neither plays silently)
  const Ctx = typeof AudioContext !== 'undefined' ? AudioContext : (globalThis as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (ac || !Ctx) { void ac?.resume(); return; }
  try { ac = new Ctx(); } catch { return; /* audio not allowed here: the game plays silently */ }
  master = ac.createGain(); master.gain.value = muted ? 0 : 0.4;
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
  sfxBus = ac.createGain(); sfxBus.gain.value = FX_GAIN[sfxLevel]; sfxBus.connect(master);
  if (room) { const send = ac.createGain(); send.gain.value = ROOM.sfx; sfxBus.connect(send); send.connect(room); }
  beatBus = ac.createGain(); beatBus.gain.value = FX_GAIN[beatLevel]; beatBus.connect(master);
  alarmBus = ac.createGain(); alarmBus.gain.value = FX_GAIN[alarmLevel]; alarmBus.connect(master);
  let musicOut: AudioNode = master;
  if (room) { musicOut = ac.createGain(); musicOut.connect(master); const send = ac.createGain(); send.gain.value = ROOM.music; musicOut.connect(send); send.connect(room); }
  music = new Music(ac, musicOut, musicLevel);
  music.setMood(musicLevel === 'off' ? 'off' : musicMood);
}

/** The music's mood, as the game stands (it starts once the audio is unlocked). */
export function setMusicMood(mood: Mood) {
  musicMood = mood;
  music?.setMood(musicLevel === 'off' || muted ? 'off' : mood);
}
/** The pressure on the defence (0 to 1), for the music to follow. */
export function setMusicPressure(p: number) { music?.setPressure(p); }
/** How loud the music is (Settings). */
export function setMusicLevel(level: MusicLevel) {
  musicLevel = level;
  music?.setLevel(level);
  music?.setMood(level === 'off' || muted ? 'off' : musicMood);
}

export const isMuted = () => muted;
export function setMuted(m: boolean) {
  muted = m;
  try { localStorage.setItem('dth-sound', m ? 'off' : 'on'); } catch { /* no storage */ }
  if (master && ac) master.gain.setTargetAtTime(m ? 0 : 0.4, ac.currentTime, 0.05);
  music?.setMood(musicLevel === 'off' || m ? 'off' : musicMood); // muted, the music stops scheduling notes too
}

function tone(freq: number, dur: number, opts: { type?: OscillatorType; vol?: number; slide?: number; delay?: number; attack?: number; beat?: boolean; alarm?: boolean } = {}) {
  if (!ac || !master || muted) return;
  const bus = (opts.alarm ? alarmBus : opts.beat ? beatBus : sfxBus) ?? master;
  const t0 = ac.currentTime + (opts.delay ?? 0), o = ac.createOscillator(), g = ac.createGain();
  o.type = opts.type ?? 'sine'; o.frequency.setValueAtTime(freq, t0);
  if (opts.slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq * opts.slide), t0 + dur);
  const v = opts.vol ?? 0.2, a = opts.attack ?? 0.005;
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(v, t0 + a); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(bus); o.start(t0); o.stop(t0 + dur + 0.02);
}

function noise(dur: number, freq: number, q: number, vol: number, delay = 0) {
  if (!ac || !master || muted) return;
  const n = Math.floor(ac.sampleRate * dur), buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  src.buffer = buf; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q; g.gain.value = vol;
  src.connect(f); f.connect(g); g.connect(sfxBus ?? master); src.start(ac.currentTime + delay);
}

/** A horn: two slightly detuned sawtooths through a low-pass that opens as the note swells and closes as it dies, so
 *  it blooms like brass rather than buzzing. */
function brass(freq: number, dur: number, vol: number, delay = 0) {
  if (!ac || !master || muted) return;
  const t0 = ac.currentTime + delay, f = ac.createBiquadFilter(), g = ac.createGain();
  f.type = 'lowpass'; f.Q.value = 2; f.frequency.setValueAtTime(freq * 1.5, t0);
  f.frequency.exponentialRampToValueAtTime(freq * 7, t0 + Math.min(0.25, dur * 0.4)); f.frequency.exponentialRampToValueAtTime(freq * 1.2, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.09); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  f.connect(g); g.connect(sfxBus ?? master);
  for (const d of [1, 1.006]) { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = freq * d; o.connect(f); o.start(t0); o.stop(t0 + dur + 0.05); }
}
/** A drum: a low sine falling in pitch with a burst of muffled noise, like a timpani struck once. */
function drum(freq: number, vol: number, delay = 0) {
  tone(freq, 0.55, { vol, slide: 0.55, delay, attack: 0.003 });
  noise(0.18, freq * 3, 0.8, vol * 0.7, delay);
}

let lastPop = 0, lastAnyFire = 0;
const lastFire: Record<string, number> = {};
export const sfx = {
  /** A pathogen destroyed: a soft pluck (no more than ten a second). */
  pop(combo = 0) {
    if (!ac) return;
    const now = ac.currentTime; if (now - lastPop < 0.1) return; lastPop = now;
    // in a combo, each kill a little higher than the last (up to an octave), so a streak is heard climbing
    const up = Math.pow(2, Math.min(combo, 24) / 24);
    tone((520 + Math.random() * 120) * up, 0.09, { type: 'triangle', vol: 0.08 });
    noise(0.045, 2600 + Math.random() * 600, 1.4, 0.06); // the ink's splat
  },
  /** An immune combination: each its own short figure. */
  combo(kind: string) {
    if (kind === 'cascade') [660, 880, 1175, 1568].forEach((f, i) => tone(f, 0.18, { type: 'sine', vol: 0.06, delay: i * 0.05 }));
    else if (kind === 'agglut') { tone(330, 0.3, { type: 'triangle', vol: 0.08, slide: 0.8 }); tone(247, 0.35, { type: 'triangle', vol: 0.06, delay: 0.08 }); }
    else if (kind === 'net') { noise(0.25, 1800, 1.5, 0.08); tone(523, 0.25, { type: 'triangle', vol: 0.06, slide: 1.2 }); }
    else if (kind === 'antiviral') [784, 988, 784, 1175].forEach((f, i) => tone(f, 0.14, { type: 'sine', vol: 0.05, delay: i * 0.07 }));
    else if (kind === 'degran') { tone(55, 0.6, { vol: 0.3, slide: 0.5 }); noise(0.45, 300, 0.6, 0.35); noise(0.25, 2200, 1.5, 0.12); }
  },
  /** A boss winding up: a low growl rising. */
  windup() { tone(70, 1.4, { type: 'sawtooth', vol: 0.06, slide: 2.2, attack: 0.3 }); },
  /** A boss's attack broken off: a bright crack and a falling note. */
  interrupt() { noise(0.12, 3000, 2, 0.12); tone(880, 0.3, { type: 'triangle', vol: 0.08, slide: 0.5 }); },
  /** A boss's attack landing. */
  bossMove() { tone(60, 0.5, { vol: 0.22, slide: 0.6 }); noise(0.35, 500, 0.8, 0.2); },
  /** A rare announcement: a low bell under a bright chord. */
  announce() { tone(131, 1.2, { type: 'sine', vol: 0.12, attack: 0.02 }); [523, 659, 784].forEach((f) => tone(f, 1, { type: 'triangle', vol: 0.05, attack: 0.03 })); },
  /** The organ is hit: a low thud. */
  hit() { tone(80, 0.28, { vol: 0.35, slide: 0.6 }); noise(0.08, 200, 1, 0.25); tone(46, 0.4, { vol: 0.22, slide: 0.7, delay: 0.02 }); noise(0.3, 700, 0.7, 0.12, 0.05); }, // a blow, its sub, and a wet bruise
  /** A neutrophil engulfs a bacterium: a bright chime. */
  sacrifice() { tone(880, 0.9, { vol: 0.12 }); tone(1320, 0.7, { vol: 0.07, delay: 0.03 }); tone(1760, 0.5, { vol: 0.04, delay: 0.06 }); },
  /** A white cell lost or infected: a falling note. */
  cellLost() { tone(420, 0.35, { type: 'triangle', vol: 0.12, slide: 0.5 }); },
  /** A boss arrives: a low horn. */
  boss() { drum(62, 0.3); drum(58, 0.22, 0.32); brass(98, 1.4, 0.09, 0.05); brass(147, 1.3, 0.06, 0.1); brass(92.5, 0.9, 0.05, 0.75); },
  /** The heart's two sounds, timed to its drawn beat: a low 'lub' as it contracts, a shorter, higher 'dub' as the
   *  valves shut. Quiet. */
  lub(vol: number) { tone(58, 0.13, { vol: 0.16 * vol, slide: 0.72, beat: true }); },
  dub(vol: number) { tone(74, 0.09, { vol: 0.11 * vol, slide: 0.75, beat: true }); },
  /** A cell bought: a small bright coin-like tick. */
  buy() { tone(980, 0.07, { type: 'triangle', vol: 0.07 }); tone(1310, 0.09, { type: 'triangle', vol: 0.05, delay: 0.05 }); },
  /** A node or the lymphocytes levelled up: a rising three-note chime. */
  levelUp() { tone(660, 0.16, { vol: 0.08 }); tone(880, 0.16, { vol: 0.08, delay: 0.08 }); tone(1175, 0.3, { vol: 0.07, delay: 0.16 }); },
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
  recover() { tone(523, 0.3, { type: 'sine', vol: 0.05 }); tone(784, 0.4, { type: 'sine', vol: 0.045, delay: 0.1 }); tone(1047, 0.5, { type: 'sine', vol: 0.035, delay: 0.2 }); },
  /** The organ won. */
  win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.5, { type: 'triangle', vol: 0.12, delay: i * 0.12 })); },
  /** The organ lost. */
  lose() { [392, 349, 311, 262].forEach((f, i) => tone(f, 0.6, { type: 'triangle', vol: 0.12, delay: i * 0.18 })); },
  /** A jumping virus leaps: a quick rising spring. */
  jump() { tone(260, 0.16, { type: 'triangle', vol: 0.09, slide: 2.6 }); },
  /** An infected cell knocks out a lymph node: a dull clank. */
  knock() { tone(150, 0.22, { type: 'square', vol: 0.06, slide: 0.7 }); noise(0.07, 900, 3, 0.25); },
  /** An infection lodges in the organ: a low, uneasy pair of notes. */
  lodge() { tone(110, 0.7, { type: 'sawtooth', vol: 0.05, attack: 0.05, slide: 0.85 }); tone(117, 0.7, { type: 'sawtooth', vol: 0.04, attack: 0.05, slide: 0.85 }); },
  /** A node cancelled: the pen scratch, backwards and lower. */
  cancel() { noise(0.07, 1400, 1.5, 0.35); tone(600, 0.12, { type: 'triangle', vol: 0.06, slide: 0.6 }); },
  /** The gallbladder bursts: a wet pop, then a sloshing splash. */
  burst() { tone(70, 0.4, { vol: 0.3, slide: 0.5 }); noise(0.5, 500, 0.8, 0.4); noise(0.35, 1400, 1.2, 0.2); tone(220, 0.5, { type: 'triangle', vol: 0.08, slide: 0.4, delay: 0.08 }); },
  /** Gold spent: two bright coin notes. */
  coin() { tone(1568, 0.12, { type: 'square', vol: 0.04 }); tone(2093, 0.25, { type: 'square', vol: 0.04, delay: 0.07 }); },
  /** A lymph node fires: each kind its own soft voice, a little different each time, and kept sparse (one a kind
   *  every 0.15 s, no more than eight a second in all) so a busy wave doesn't rattle. */
  fire(type: string) {
    if (!ac) return;
    const now = ac.currentTime, last = lastFire[type] ?? 0;
    if (now - last < 0.15 || now - lastAnyFire < 0.125) return;
    lastFire[type] = now; lastAnyFire = now;
    const v = 0.92 + Math.random() * 0.16;
    if (type === 'igm') tone(392 * v, 0.07, { type: 'sine', vol: 0.035 }); // a warm, round tock
    else if (type === 'igg') { tone(1240 * v, 0.05, { type: 'triangle', vol: 0.03, slide: 0.7 }); } // a quick, precise tick
    else if (type === 'iga') noise(0.09, 700 * v, 1.2, 0.05); // a soft, wet puff
    else if (type === 'ige') { tone(150 * v, 0.2, { type: 'triangle', vol: 0.07, slide: 0.55 }); noise(0.06, 300, 1, 0.08); } // a heavy thump
    else if (type === 'cmp') tone(880 * v, 0.06, { type: 'sine', vol: 0.025, slide: 1.3 }); // a small rising bead
  },
  /** A mast cell bursts: a deep, muffled boom with a spray. */
  mastBoom() { tone(64, 0.45, { vol: 0.28, slide: 0.5 }); noise(0.3, 400, 0.7, 0.3); noise(0.18, 1600, 1.4, 0.1); },
  /** A boss turns to its second phase: a low growl rising, with a rasp. */
  bossPhase() { tone(70, 0.6, { type: 'sawtooth', vol: 0.09, slide: 1.6 }); noise(0.4, 500, 0.6, 0.12); },
  /** A boss destroyed: a deep crack, then a falling rumble and a scatter of pieces (a bright hiss). */
  bossDown() { noise(0.08, 3000, 1, 0.22); tone(90, 0.9, { vol: 0.3, slide: 0.4, delay: 0.04 }); noise(0.7, 350, 0.5, 0.25); noise(0.12, 1800, 2, 0.1); },
  /** A lymph node placed: a pen set down on paper, and a soft knock. */
  place() { noise(0.05, 2200, 2, 0.18); tone(300, 0.1, { type: 'triangle', vol: 0.07, slide: 0.8, delay: 0.02 }); },
  /** A wave cleared: a short rising phrase, gentler than the win. */
  waveClear() { [523, 659, 784].forEach((f, i) => tone(f, 0.35, { type: 'triangle', vol: 0.07, delay: i * 0.09 })); tone(1047, 1.3, { vol: 0.05, delay: 0.27, attack: 0.01 }); tone(1568, 0.9, { vol: 0.025, delay: 0.3 }); }, // and a bell left ringing
  /** A wave begins. */
  wave() { drum(82, 0.24); drum(82, 0.16, 0.18); brass(220, 0.45, 0.06, 0.02); brass(330, 0.7, 0.06, 0.2); },
};
