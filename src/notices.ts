// Messages beside the map, never over the play: a strip at the top of the side column holding the boss bar, the
// coming wave's advice while the panel that says it is folded away, short notes (toasts, what the simulation reports
// in `s.notices`, and the game's own word in `s.message`), the organ's label and one-time tips (those two are filled
// in by main.ts).
import { CONFIG } from './config';
import { type State, activeBosses, wave, totalWaves } from './sim';
import { esc, forTouch } from './text';
import { bossLore } from './personality';
import { fadeWhenMore } from './moreFade';
import { morph } from './morph';

/** How long words stay up to be read: a little longer for more of them. */
const toRead = (text: string) => Math.min(12, 4.5 + text.split(' ').length * 0.28);

export function createNotices(strip: HTMLElement, toastEl: HTMLElement, bossBarEl: HTMLElement) {
  let toastT = 0, bossSig = '', hintT = 0, hintFor = '', wasOver = false, wordUp = false;
  const told = new WeakSet<State>();
  const hintEl = document.createElement('div');
  hintEl.id = 'waveHint'; hintEl.hidden = true; hintEl.setAttribute('role', 'status'); hintEl.setAttribute('aria-live', 'polite');
  strip.prepend(hintEl);
  strip.prepend(bossBarEl);
  const sayEl = document.createElement('div');
  sayEl.className = 'vh'; sayEl.setAttribute('role', 'status'); sayEl.setAttribute('aria-live', 'polite');
  strip.after(sayEl);
  hintEl.addEventListener('click', () => { hintT = 0; hintEl.hidden = true; });
  fadeWhenMore(strip); // a long message scrolls inside the strip: its foot fades while there is more below

  /** A short note for a couple of seconds (`secs`: for longer). */
  function toast(text: string, secs = 2.6) { toastEl.textContent = forTouch(text); toastEl.hidden = false; toastT = secs; wordUp = false; }
  /** What the screen already shows (a node placed, sold, evolved), told to a screen reader only. */
  function say(text: string) { sayEl.textContent = text; }

  /** While a boss is in play: its name, how many, and their health together (those still to come counted in). */
  function bossBar(s: State) {
    const bs = activeBosses(s), b = bs[0];
    let html = '';
    if (b && s.phase === 'combat') {
      // the boss in front, with the others of its kind (those still to come counted in); any other kinds named after it
      const mine = bs.filter((p) => p.type === b.type), st = CONFIG.pathogens[b.type], coming = s.spawns.filter((x) => x.type === b.type).length, n = mine.length + coming;
      const hp = Math.ceil(mine.reduce((a, p) => a + p.hp, 0) + coming * b.maxHp), max = mine.reduce((a, p) => a + p.maxHp, 0) + coming * b.maxHp;
      const others = [...new Set(bs.filter((p) => p.type !== b.type).map((p) => CONFIG.pathogens[p.type].name))];
      const lore = bossLore(b.type);
      html = `<b>Boss</b> <i>${esc(st.name)}${n > 1 ? ` ×${n}` : ''}${lore ? ` <em class="bossTitle">${esc(lore.title)}</em>` : ''}</i>${others.length ? ` <small>and ${esc(others.join(', '))}</small>` : ''} <span>${hp} / ${max}</span><span class="bar"><i style="--at:${Math.max(0, Math.min(1, hp / max)).toFixed(4)}"></i></span>`;
    }
    if (html !== bossSig) { bossSig = html; morph(bossBarEl, html); bossBarEl.hidden = !html; }
  }

  /** The coming wave's advice, between waves while there is time to build on it, long enough to read (a little longer
   *  for a longer one). `on`: false where it is not wanted (the side panel says it, a duel, the tutorial, a hidden wave). */
  function waveHint(s: State, dt: number, on: boolean) {
    const key = `${s.level}:${s.stage}:${s.wave}`;
    if (!on || s.phase !== 'prep') hintT = 0;
    else if (hintFor !== key) {
      hintFor = key;
      const def = wave(s);
      if (def.hint) {
        hintEl.innerHTML = `<small>Wave ${s.wave} of ${totalWaves(s)}</small><b>${esc(def.title.replace(/^Stage \d+: /, ''))}</b><span>${esc(forTouch(def.hint))}</span>`;
        hintEl.hidden = false; hintEl.classList.remove('fade');
        hintT = toRead(def.hint);
      }
    }
    if (hintT > 0) {
      hintT -= dt;
      hintEl.classList.toggle('fade', hintT < 0.6);
      if (hintT <= 0) hintEl.hidden = true;
    } else if (!hintEl.hidden) hintEl.hidden = true;
  }

  /** The game's own word (`s.message`: a saved game's nodes moved to new places, or were paid back). The side panel
   *  holds it until the wave starts, but some way down, under what a phone, a tablet and a small window show of the
   *  panel: so it is told here as well, once for each game that brings one, for long enough to read. `on`: false where
   *  it would not be seen (the title, a menu, the tutorial, a replay, a boss's card): there it waits. It goes when the
   *  wave starts or the game leaves the screen; a note that has taken its place stays its own time. */
  function word(s: State, on: boolean) {
    if (on && s.message && !told.has(s)) { told.add(s); toast(s.message, toRead(s.message)); wordUp = true; }
    else if (wordUp && !(on && s.message)) { wordUp = false; toastT = 0; toastEl.hidden = true; }
  }
  /** Does that word stand: still to be told, or up? (Where a note lies on the foot of the map, in the stacked layout,
   *  a tip stands there too: it waits for the word, which stays some ten seconds.) */
  const wordStands = (s: State) => wordUp || (!!s.message && !told.has(s));

  /** Every frame: take the simulation's notes and the game's word, count the toast down, keep the boss bar and the
   *  hint current. */
  function tick(s: State, dt: number, hint: boolean, wordOn: boolean) {
    // (the organ's end has a card of its own: what the wave still had to say goes with the wave)
    const over = s.phase === 'victory' || s.phase === 'defeat';
    if (over && !wasOver) toastT = 0.01;
    wasOver = over;
    if (s.notices.length) { if (!over) toast(s.notices.join(' ')); s.notices = []; }
    if (s.asides?.length) { say(s.asides.join(' ')); s.asides = []; }
    word(s, wordOn);
    if (toastT > 0) { toastT -= dt; if (toastT <= 0) { toastEl.hidden = true; wordUp = false; } }
    bossBar(s);
    waveHint(s, dt, hint);
  }
  return { toast, say, tick, wordStands };
}
