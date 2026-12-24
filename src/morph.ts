// Redraw a part of the page in place: the new HTML is compared with what is on screen and only the text and attributes
// that changed are updated, so buttons stay the same elements. What changes many times a second while a wave runs (the
// panel's counts, a pathogen's card, an attack's infection and cooldowns) would otherwise replace a button between the
// press and the release of a click, and the click would be lost.

/** Make `el`'s contents match `html`, keeping every element whose tag (and button action) is unchanged. */
export function morph(el: Element, html: string) {
  const t = document.createElement('template');
  t.innerHTML = html;
  patchChildren(el, t.content);
}

/** The same element, to be patched rather than replaced: same tag, and for buttons the same action. */
function same(a: Node, b: Node): boolean {
  if (a.nodeType !== b.nodeType) return false;
  if (a.nodeType !== Node.ELEMENT_NODE) return true;
  const x = a as Element, y = b as Element;
  return x.tagName === y.tagName && x.getAttribute('data-act') === y.getAttribute('data-act') && x.getAttribute('data-menu') === y.getAttribute('data-menu');
}

function patchChildren(a: Node, b: Node) {
  const now = [...a.childNodes], want = [...b.childNodes];
  want.forEach((y, i) => {
    const x = now[i];
    if (!x) a.appendChild(y);
    else if (same(x, y)) patch(x, y);
    else a.replaceChild(y, x);
  });
  for (let i = want.length; i < now.length; i++) a.removeChild(now[i]);
}

function patch(x: Node, y: Node) {
  if (x.nodeType !== Node.ELEMENT_NODE) { if (x.nodeValue !== y.nodeValue) x.nodeValue = y.nodeValue; return; }
  const ex = x as Element, ey = y as Element;
  // (a fold-out keeps the open or closed state the player left it in: only a new one takes it from the HTML)
  const keep = (name: string) => name === 'open' && ex instanceof HTMLDetailsElement;
  for (const { name } of [...ex.attributes]) if (!ey.hasAttribute(name) && !keep(name)) ex.removeAttribute(name);
  for (const { name, value } of [...ey.attributes]) if (ex.getAttribute(name) !== value && !keep(name)) ex.setAttribute(name, value);
  // live state the attributes alone don't move
  if (ex instanceof HTMLOptionElement) ex.selected = ey.hasAttribute('selected');
  if (ex instanceof HTMLButtonElement) ex.disabled = ey.hasAttribute('disabled');
  patchChildren(ex, ey);
}
