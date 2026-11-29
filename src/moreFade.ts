// A box that scrolls inside itself gets the class `more` while some of it is out of sight below, so CSS can fade its
// foot: the cue that there is more to scroll to (a phone shows no scroll bar until it is touched).
export function fadeWhenMore(el: HTMLElement) {
  const check = () => el.classList.toggle('more', el.scrollHeight - el.scrollTop - el.clientHeight > 2);
  el.addEventListener('scroll', check, { passive: true });
  new MutationObserver(check).observe(el, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['hidden', 'style'] });
  addEventListener('resize', check);
  check();
}
