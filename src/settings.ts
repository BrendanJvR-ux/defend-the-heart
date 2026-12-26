// Player settings, kept in this browser apart from the career: text size, motion and music. Applied to the page at once.
import { VERSION_LABEL } from './version';
import { motion, display, type Quality } from './draw';
import { keep, keptText } from './store';
import { setMasterLevel, setMusicLevel, setFxLevels, setAmbientVolume, FX_GAIN, type FxLevel } from './sound';
import { haptics, canVibrate } from './haptics';
import { experiments, EVENTS, type EventKind } from './experiments';
import { backRow, esc } from './text';

export type TextSize = 'compact' | 'normal' | 'large' | 'larger';
/** The Graphics setting: one of the qualities, or Automatic (it settles on one by how the game is drawing). */
export type Graphics = Quality | 'auto';
export type Particles = 'full' | 'some' | 'few';
export type Motion = 'system' | 'reduced' | 'full';
/** The actions a key can be assigned to (the vessels keep their number keys, 1–9, 0, - and =). */
export type KeyAction = 'start' | 'pause' | 'speed' | 'sound' | 'inspect' | 'white' | 'neutrophil' | 'basophil' | 'lymphocyte' | 'mast' | 'fever';
export const KEY_ACTIONS: { id: KeyAction; label: string }[] = [
  { id: 'start', label: 'Start the wave' }, { id: 'pause', label: 'Pause' }, { id: 'speed', label: 'Game speed' }, { id: 'sound', label: 'Sound on or off' },
  { id: 'inspect', label: 'Pathogen details' }, { id: 'white', label: 'Pick a white cell to send' }, { id: 'neutrophil', label: 'Pick a neutrophil' },
  { id: 'basophil', label: 'Pick a basophil' }, { id: 'lymphocyte', label: 'Pick a lymphocyte' }, { id: 'mast', label: 'Pick a mast cell' },
  { id: 'fever', label: 'Raise a fever' },
];
export const DEFAULT_KEYS: Record<KeyAction, string> = { start: 'enter', pause: 'space', speed: 's', sound: 'm', inspect: 'z', white: '1', neutrophil: '2', basophil: '3', lymphocyte: '4', mast: '5', fever: 'f' };
/** Saved keys from before the cells moved to 1–5 and the vessels to Q–] are dropped for these. */
const KEYS_VERSION = 2;
/** The vessels' keys (the letter row, Q to ]): never assignable to anything else. */
const ROUTE_KEYS = 'qwertyuiop[]';
/** A key as the settings store it: a letter in lower case, or the key's name (enter, space, tab, arrowup …). */
export function keyName(e: { key: string }): string { return e.key === ' ' ? 'space' : e.key.toLowerCase(); }
/** A key as it is shown. */
export const keyLabel = (k: string) => (k.length === 1 ? k.toUpperCase() : k[0].toUpperCase() + k.slice(1));
/** Does this key work the control that has the focus (a button, a link, a folded heading) rather than the game? */
export const pressesControl = (k: string, tag: string) => (k === 'enter' || k === 'space') && /^(BUTTON|SUMMARY|A|SELECT)$/.test(tag);
/** Can this key be assigned (not a vessel's key, Escape or a modifier on its own)? */
export const assignable = (k: string) => !ROUTE_KEYS.includes(k) && !['escape', 'shift', 'control', 'alt', 'meta', 'tab', 'capslock'].includes(k) && k.length > 0;
/** Assign a key to an action; an action that had it takes this one's old key, so no key does two things. */
export function bindKey(keys: Record<KeyAction, string>, action: KeyAction, key: string): Record<KeyAction, string> {
  const out = { ...keys }, other = (Object.keys(out) as KeyAction[]).find((a) => a !== action && out[a] === key);
  if (other) out[other] = out[action];
  out[action] = key;
  return out;
}

export type Vibrate = 'on' | 'off';
export type OnOff = 'on' | 'off';
export interface Settings { text: TextSize; motion: Motion; vibrate: Vibrate; keys: Record<KeyAction, string>;
  /** The three volumes, 0 to 100: the music, the sound effects, the ambience (the heartbeat and the blood flow under it). */
  masterVol: number; musicVol: number; sfxVol: number; ambientVol: number;
  /** The heartbeat On, Quiet or Off (within the ambience); damage numbers and the map's movement (its shake, and the view leaning in on a combination), On or Off. */
  heartbeat: FxLevel; numbers: OnOff; shake: OnOff;
  /** The critical-condition alarm, On, Quiet or Off; the red edge and greying at low health, On or Off. */
  alarm: FxLevel; screenFx: OnOff;
  /** The optional rules (experiments.ts), all off at first; and the event kinds left out. */
  research: OnOff; events: OnOff; challenges: OnOff; eventsOff: EventKind[];
  /** Graphics quality: High as the game always was; Medium and Low draw fewer passing effects at a lower resolution;
   *  Ultra more of them, sharper on a large screen; Automatic, until the player chooses, begins at High and settles on
   *  one by how smoothly the game is drawing. */
  graphics: Graphics;
  /** How many pieces each cosmetic burst throws (all, most, few); whether the tissue's own life is drawn. */
  particles: Particles; ambient: OnOff;
  /** Play data (telemetry.ts), kept in this browser only: recorded unless Off. */
  telemetry: OnOff }

const KEY = 'dth-settings';
export const QUALITY_NAME: Record<Quality, string> = { ultra: 'Ultra', high: 'High', medium: 'Medium', low: 'Low' };
const TEXT: TextSize[] = ['compact', 'normal', 'large', 'larger'], GRAPHICS: Graphics[] = ['auto', 'ultra', 'high', 'medium', 'low'], PARTICLES: Particles[] = ['full', 'some', 'few'], MOTION: Motion[] = ['system', 'reduced', 'full'], MUSIC: FxLevel[] = ['on', 'quiet', 'off'];

export function loadSettings(): Settings {
  const out: Settings = { text: 'normal', motion: 'system', vibrate: 'on', keys: { ...DEFAULT_KEYS }, masterVol: 100, musicVol: 100, sfxVol: 100, ambientVol: 100, heartbeat: 'on', alarm: 'on', screenFx: 'on', numbers: 'on', shake: 'on', research: 'off', events: 'off', challenges: 'off', eventsOff: [], graphics: 'auto', particles: 'full', ambient: 'on', telemetry: 'on' };
  try {
    const raw = JSON.parse(keptText(KEY) ?? '{}');
    if (TEXT.includes(raw?.text)) out.text = raw.text;
    if (MOTION.includes(raw?.motion)) out.motion = raw.motion;
    // the volumes; settings from before the sliders kept On, Quiet or Off for the music and the effects
    const vol = (x: unknown) => (typeof x === 'number' && Number.isFinite(x) ? Math.round(Math.max(0, Math.min(100, x))) : null);
    out.masterVol = vol(raw?.masterVol) ?? 100;
    out.musicVol = vol(raw?.musicVol) ?? (MUSIC.includes(raw?.music) ? Math.round(FX_GAIN[raw.music as FxLevel] * 100) : 100);
    out.sfxVol = vol(raw?.sfxVol) ?? (MUSIC.includes(raw?.sfx) ? Math.round(FX_GAIN[raw.sfx as FxLevel] * 100) : 100);
    out.ambientVol = vol(raw?.ambientVol) ?? 100;
    if (raw?.vibrate === 'on' || raw?.vibrate === 'off') out.vibrate = raw.vibrate;
    if (MUSIC.includes(raw?.heartbeat)) out.heartbeat = raw.heartbeat;
    if (MUSIC.includes(raw?.alarm)) out.alarm = raw.alarm;
    if (raw?.screenFx === 'on' || raw?.screenFx === 'off') out.screenFx = raw.screenFx;
    if (raw?.numbers === 'on' || raw?.numbers === 'off') out.numbers = raw.numbers;
    if (raw?.shake === 'on' || raw?.shake === 'off') out.shake = raw.shake;
    if (raw?.telemetry === 'on' || raw?.telemetry === 'off') out.telemetry = raw.telemetry;
    if (GRAPHICS.includes(raw?.graphics)) out.graphics = raw.graphics;
    if (PARTICLES.includes(raw?.particles)) out.particles = raw.particles;
    if (raw?.ambient === 'on' || raw?.ambient === 'off') out.ambient = raw.ambient;
    for (const k of ['research', 'events', 'challenges'] as const) if (raw?.[k] === 'on' || raw?.[k] === 'off') out[k] = raw[k];
    if (Array.isArray(raw?.eventsOff)) out.eventsOff = [...new Set(raw.eventsOff as string[])].filter((k): k is EventKind => k in EVENTS);
    // keys: each a string that can be assigned, and no key twice (a clash keeps the defaults)
    if (raw?.keys && typeof raw.keys === 'object' && raw.keysVersion === KEYS_VERSION) {
      const k = { ...DEFAULT_KEYS };
      for (const a of Object.keys(DEFAULT_KEYS) as KeyAction[]) if (typeof raw.keys[a] === 'string' && assignable(raw.keys[a])) k[a] = raw.keys[a];
      if (new Set(Object.values(k)).size === Object.values(k).length) out.keys = k;
    }
  } catch { /* no storage, or unreadable: the defaults */ }
  return out;
}
export function saveSettings(x: Settings) { keep(KEY, { ...x, keysVersion: KEYS_VERSION }); }

// (outside a browser, as in the tests, there is no system setting to follow)
const systemReduced: Pick<MediaQueryList, 'matches' | 'addEventListener'> = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false, addEventListener: () => undefined };
/** Put the settings into effect: text size and reduced motion as classes on the page, and the map's motion flag. */
export function applySettings(x: Settings) {
  const b = document.body;
  b.classList.toggle('text-large', x.text === 'large');
  b.classList.toggle('text-larger', x.text === 'larger');
  b.classList.toggle('ui-compact', x.text === 'compact');
  motion.reduced = x.motion === 'reduced' || (x.motion === 'system' && systemReduced.matches);
  b.classList.toggle('reduce-motion', motion.reduced);
  setMasterLevel(x.masterVol / 100);
  setMusicLevel(x.musicVol / 100);
  setFxLevels(x.sfxVol / 100, x.heartbeat, x.alarm);
  setAmbientVolume(x.ambientVol / 100);
  display.damageNumbers = x.numbers !== 'off';
  display.shake = x.shake !== 'off';
  display.screenEffects = x.screenFx !== 'off';
  display.quality = x.graphics === 'auto' ? autoGraphics.now : x.graphics;
  display.particles = PARTICLE_SHARE[x.particles] ?? 1;
  display.ambient = x.ambient !== 'off';
  haptics.on = x.vibrate !== 'off';
  experiments.research = x.research === 'on'; experiments.events = x.events === 'on'; experiments.challenges = x.challenges === 'on';
  for (const k of Object.keys(EVENTS) as EventKind[]) experiments.eventKinds[k] = !x.eventsOff.includes(k);
}
/** The share of a cosmetic burst's pieces drawn at each Particles setting. */
export const PARTICLE_SHARE: Record<Particles, number> = { full: 1, some: 0.6, few: 0.3 };
/** Automatic graphics: the quality it has settled on this visit (it starts at High), how often it has stepped down, how
 *  long the fighting has been smooth (ms), and the stretch of play being judged. */
export const freshAuto = () => ({ now: 'high' as Quality, downs: 0, smooth: 0, fighting: false, ms: 0, frames: 0, slow: 0 });
export const autoGraphics = freshAuto();
/** How Automatic judges the drawing: five seconds of play at a time, a frame slow from 40 ms on (under 25 a second: a
 *  phone that saves its battery draws 30, evenly, and is not slow); a minute of smooth fighting before a step back up. */
const AUTO = { stretch: 5000, slow: 40, smooth: 60000 };
/** A frame of play that took `ms`, in a wave or while building: Automatic's next quality, or null for no change. Each
 *  stretch is judged by itself, so a slow wave is not hidden by the building before it: a quarter of its frames slow,
 *  and it is a step down. A step up comes only while the player builds (what is shown changes then), never past High,
 *  and not once it has had to step down twice. */
export function autoStep(a: ReturnType<typeof freshAuto>, ms: number, fighting: boolean): Quality | null {
  if (a.fighting !== fighting) { a.fighting = fighting; a.ms = a.frames = a.slow = 0; }
  a.ms += ms; a.frames++; if (ms >= AUTO.slow) a.slow++;
  if (a.ms < AUTO.stretch) return null;
  const slow = a.slow / a.frames, took = a.ms; a.ms = a.frames = a.slow = 0;
  if (slow >= 0.25) {
    const down = a.now === 'ultra' ? 'high' : a.now === 'high' ? 'medium' : a.now === 'medium' ? 'low' : null;
    a.smooth = 0; if (down) { a.downs++; a.now = down; }
    return down;
  }
  if (fighting) { a.smooth = slow < 0.02 ? a.smooth + took : 0; return null; }
  if (a.smooth < AUTO.smooth || a.downs >= 2 || (a.now !== 'low' && a.now !== 'medium')) return null;
  a.smooth = 0; return a.now = a.now === 'low' ? 'medium' : 'high';
}
/** Follow the system's reduced-motion setting while the player leaves it to the system. */
export function watchSystemMotion(get: () => Settings) { systemReduced.addEventListener('change', () => applySettings(get())); }

const choice = (key: string, value: string, now: string, label: string, sub = '') =>
  `<button data-menu="set" data-key="${key}" data-value="${value}" aria-pressed="${value === now}" class="${value === now ? 'on' : ''}">${label}${sub ? `<small>${sub}</small>` : ''}</button>`;

/** A volume slider, 0 to 100 in fives, with its value beside it. */
const slider = (key: string, label: string, v: number, sub = '') =>
  `<label class="vol"><span>${label}${sub ? `<small>${sub}</small>` : ''}</span><input type="range" min="0" max="100" step="5" value="${v}" data-vol="${key}" aria-label="${label} volume"><output>${v}%</output></label>`;
/** One setting: its name (and what it is), and its choices beside it. */
const row = (name: string, note: string, choices: string, cls = 'choice3', head = 'h3') => `<${head}><span>${name}${note ? `<small>${note}</small>` : ''}</span></${head}><div class="${cls}">${choices}</div>`;
const onOff = (key: string, now: string) => choice(key, 'on', now, 'On') + choice(key, 'off', now, 'Off');
/** The Settings page of the menu. `waiting`: the action whose new key is being pressed. */
export function settingsHtml(x: Settings, waiting: KeyAction | null = null): string {
  return `<h2>Settings</h2>
    <div class="settings">
      ${row('Interface and text size', '', choice('text', 'compact', x.text, 'Compact', 'more map') + choice('text', 'normal', x.text, 'Normal') + choice('text', 'large', x.text, 'Large') + choice('text', 'larger', x.text, 'Larger'))}
      ${row('Volume', '', slider('masterVol', 'Master', x.masterVol, 'everything at once') + slider('musicVol', 'Music', x.musicVol) + slider('sfxVol', 'Sound effects', x.sfxVol, 'the alarm too') + slider('ambientVol', 'Ambient', x.ambientVol, 'heartbeat, blood flow'), 'volumes')}
      ${row('Heartbeat', 'quickens as the organ weakens', choice('heartbeat', 'on', x.heartbeat, 'On') + choice('heartbeat', 'quiet', x.heartbeat, 'Quiet') + choice('heartbeat', 'off', x.heartbeat, 'Off'))}
      ${row('Alarm', 'a soft bell when the organ is critical', choice('alarm', 'on', x.alarm, 'On') + choice('alarm', 'quiet', x.alarm, 'Quiet') + choice('alarm', 'off', x.alarm, 'Off'))}
      <p class="sub">The Sound button (or ${esc(keyLabel(x.keys.sound))}) turns everything off, music included.</p>
      ${row('Motion', 'reduced: no shaking, no flashing', choice('motion', 'system', x.motion, 'As my device', systemReduced.matches ? 'reduced now' : 'full now') + choice('motion', 'reduced', x.motion, 'Reduced') + choice('motion', 'full', x.motion, 'Full'))}
      ${row('Screen movement', 'a small shake for mast cells and organ hits; the view leans in on a big combination', onOff('shake', x.shake))}
      ${row('Screen effects', 'a red edge at low health, greying when critical', onOff('screenFx', x.screenFx))}
      ${row('Damage numbers', 'on a strong IgG match', onOff('numbers', x.numbers))}
      ${row('Graphics', 'only the drawing changes; Automatic lowers itself when it is slow', choice('graphics', 'auto', x.graphics, 'Automatic', x.graphics === 'auto' ? `now ${QUALITY_NAME[autoGraphics.now]}` : '') + choice('graphics', 'ultra', x.graphics, 'Ultra') + choice('graphics', 'high', x.graphics, 'High') + choice('graphics', 'medium', x.graphics, 'Medium') + choice('graphics', 'low', x.graphics, 'Low'))}
      ${row('Particles', 'the pieces of a burst', choice('particles', 'full', x.particles, 'All') + choice('particles', 'some', x.particles, 'Fewer') + choice('particles', 'few', x.particles, 'Fewest'))}
      ${row('Living tissue', 'drifting cells, flowing blood, the tissue moving', onOff('ambient', x.ambient))}
      ${canVibrate() ? row('Vibration', 'on leaks, bosses and a failed organ; never with reduced motion', onOff('vibrate', x.vibrate)) : ''}
      ${row('Play data', 'organs, research and smoothness; kept in this browser', choice('telemetry', 'on', x.telemetry, 'Record') + choice('telemetry', 'off', x.telemetry, 'Off') + '<button data-menu="telemetry">See it</button>')}
      <h3>Feedback</h3><div class="menuButtons"><button data-menu="feedbackPage">Say how the game is going</button></div>
      <h3>Optional rules</h3><p class="sub">Three additions for your own campaign, off at first. Each takes effect from the next build phase or organ; what you have already chosen is kept.</p>
      ${row('Research cards', 'choose one of three after each cleared wave', onOff('research', x.research), 'choice3', 'h4')}
      ${row('Events', 'surges, clots and more, announced 5 s ahead', onOff('events', x.events), 'choice3', 'h4')}
      ${x.events === 'on' ? `<div class="keyList">${(Object.keys(EVENTS) as EventKind[]).map((k) => `<button data-menu="eventKind" data-kind="${k}" aria-pressed="${!x.eventsOff.includes(k)}" class="${x.eventsOff.includes(k) ? '' : 'on'}">${EVENTS[k].name}<small>${EVENTS[k].good ? 'helps' : 'hinders'}: ${EVENTS[k].text}</small></button>`).join('')}</div>` : ''}
      ${row('Optional challenges', 'harder rules before an organ, for more gold', onOff('challenges', x.challenges), 'choice3', 'h4')}
      <h3>Keys</h3><p class="sub">Click an action, then press the key you want for it (Escape to keep the old one). The vessels keep the letter row, Q to ], in their order: picking a cell lists them with their keys.</p>
      <div class="keyList">${KEY_ACTIONS.map((a) => `<button data-menu="bindKey" data-action="${a.id}" class="${waiting === a.id ? 'on' : ''}">${a.label}<kbd>${waiting === a.id ? 'press a key…' : keyLabel(x.keys[a.id])}</kbd></button>`).join('')}</div>
      <div class="menuButtons"><button data-menu="resetKeys">Reset the keys</button></div>
      <h3>Colour</h3><p class="sub">Every lymph node carries its letter (M, G, A, E, I, C, D) as well as its colour, and each pathogen has its own shape, so the game can be played without telling colours apart.</p>
      <h3>About</h3><p class="sub versionLine">${VERSION_LABEL}</p><p class="sub">Defend the Heart, an anatomy tower defence. Its organs, nodes and pathogens are painted in ink and watercolour; the rest of its drawings, its music and its sounds are made by the game itself as it runs. <a href="https://github.com/BrendanJvR-ux/defend-the-heart" target="_blank" rel="noopener">Source code</a>.</p>
      <p class="sub">© 2026 BrendanJvR-ux. All rights reserved.</p>
      <p class="sub">Privacy: the game collects no personal data and sends none anywhere. Your progress and settings are kept in this browser only; a link or code leaves it only when you share one.</p>
      <p class="sub">Health: this is a game for entertainment, not medical advice. Some effects flash; Motion, Reduced (above) calms them.</p>
      <h3>Your career</h3><p class="sub">Kept in this browser only. Back it up as a code to move it to another device or browser.</p>
      <div class="menuButtons"><button data-menu="backup">Back up or restore</button></div>
    </div>
    ${backRow()}`;
}

/** A device drawing slowly: after `frames` frames of play with `slow` of them slow (over SLOW_FRAME ms), the Graphics
 *  setting to suggest instead of `now`, or null (too few frames yet, smooth enough, or already Low). */
export function slowerQuality(now: Quality, frames: number, slow: number): Quality | null {
  if (now === 'low' || frames < 600 || slow / frames < 0.25) return null;
  return now === 'ultra' ? 'high' : now === 'high' ? 'medium' : 'low';
}
