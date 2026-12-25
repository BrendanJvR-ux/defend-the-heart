// Phones play in landscape. Held upright, the page asks the player to turn the phone (CSS); where the browser allows it
// (Android), a button goes full screen and locks the screen sideways.
export function setUpLandscape(button: HTMLButtonElement) {
  const orient = screen.orientation as (ScreenOrientation & { lock?: (o: string) => Promise<void> }) | undefined;
  if (!('requestFullscreen' in document.documentElement) || typeof orient?.lock !== 'function') return;
  button.hidden = false;
  button.addEventListener('click', async () => {
    try { await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); await orient.lock!('landscape'); } catch { /* not allowed here: turning the phone still works */ }
  });
}

/** Tells of a phone turned upright, when the notice to turn it covers the page (the same question as style.css asks for #rotate). */
export function whenUpright(turned: () => void, ask: (q: string) => { matches: boolean; addEventListener(e: 'change', f: () => void): void } = (q) => matchMedia(q)) {
  const upright = ask('(orientation: portrait) and (max-width: 600px)');
  upright.addEventListener('change', () => { if (upright.matches) turned(); });
}

/** Keep the screen on while something runs that may need no touch (call it every frame with whether it does): a phone
 *  goes dark after half a minute, a wave runs for up to two, and a dark screen pauses it. The phone lets go of it by
 *  itself when the page is out of sight; where it refuses (its battery nearly empty) the next wave asks again. */
export function stayAwake(nav: Navigator) {
  let lock: WakeLockSentinel | null = null, asked = false, runs = false;
  const letGo = (l: WakeLockSentinel) => { l.release().catch(() => undefined); };
  return (on: boolean) => {
    runs = on;
    if (!on) { asked = false; if (lock) { letGo(lock); lock = null; } return; }
    if (asked || !nav.wakeLock) return;
    asked = true;
    nav.wakeLock.request('screen').then((l) => {
      if (!runs) { letGo(l); return; }
      lock = l; l.addEventListener('release', () => { if (lock === l) { lock = null; asked = false; } });
    }, () => undefined);
  };
}

/** Keep the page in its place. A phone's browser moves it when its bars come and go, and to keep a field above the
 *  keyboard: while a field is typed in it stays where the browser put it, and goes back when the keyboard has gone. */
export function keepInPlace() {
  const typing = () => !!document.activeElement?.matches('textarea, input[type="text"]');
  const back = () => { if (!typing() && (window.scrollY || window.scrollX)) window.scrollTo(0, 0); }, soon = () => setTimeout(back, 350);
  back();
  window.addEventListener('resize', back);
  window.visualViewport?.addEventListener('resize', back);
  window.visualViewport?.addEventListener('scroll', back);
  window.addEventListener('orientationchange', soon);
  document.addEventListener('focusout', soon);
}
