// Messages beside the map, never over the play: a strip at the top of the side column holding the boss bar, the
// coming wave's advice while the panel that says it is folded away, short notes (toasts, and what the simulation
// reports in `s.notices`), the organ's label and one-time tips (those two are filled in by main.ts).
import { CONFIG } from './config';
import { type State, activeBosses, wave, totalWaves } from './sim';
import { esc, forTouch } from './text';
import { bossLore } from './personality';
import { fadeWhenMore } from './moreFade';
import { morph } from './morph';

export function createNotices(strip: HTMLElement, toastEl: HTMLElement, bossBarEl: HTMLElement) {
  let toastT = 0, bossSig = '', hintT = 0, hintFor = '', wasOver = false;
  const hintEl = document.createElement('div');
  hintEl.id = 'waveHint'; hintEl.hidden = true; hintEl.setAttribute('role', 'status'); hintEl.setAttribute('aria-live', 'polite');
  strip.prepend(hintEl);
  strip.prepend(bossBarEl);
  const sayEl = document.createElement('div');
  sayEl.className = 'vh'; sayEl.setAttribute('role', 'status'); sayEl.setAttribute('aria-live', 'polite');
  strip.after(sayEl);
  hintEl.addEventListener('click', () => { hintT = 0; hintEl.hidden = true; });
  fadeWhenMore(strip); // a long message scrolls inside the strip: its foot fades while there is more below

  /** A short note for a couple of seconds. */
  function toast(text: string) { toastEl.textContent = forTouch(text); toastEl.hidden = false; toastT = 2.6; }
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
        hintT = Math.min(12, 4.5 + def.hint.split(' ').length * 0.28);
      }
    }
    if (hintT > 0) {
      hintT -= dt;
      hintEl.classList.toggle('fade', hintT < 0.6);
      if (hintT <= 0) hintEl.hidden = true;
    } else if (!hintEl.hidden) hintEl.hidden = true;
  }

  /** Every frame: take the simulation's notes, count the toast down, keep the boss bar and the hint current. */
  function tick(s: State, dt: number, hint: boolean) {
    // (the organ's end has a card of its own: what the wave still had to say goes with the wave)
    const over = s.phase === 'victory' || s.phase === 'defeat';
    if (over && !wasOver) toastT = 0.01;
    wasOver = over;
    if (s.notices.length) { if (!over) toast(s.notices.join(' ')); s.notices = []; }
    if (s.asides?.length) { say(s.asides.join(' ')); s.asides = []; }
    if (toastT > 0) { toastT -= dt; if (toastT <= 0) toastEl.hidden = true; }
    bossBar(s);
    waveHint(s, dt, hint);
  }
  return { toast, say, tick };
}
