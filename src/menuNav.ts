// The arrow keys on the menus: from the button in focus to the nearest one in that direction. Pure geometry, so
// it works on the title's grid, a plain list and the lab alike, and can be tested without a page.

export type Box = { x: number; y: number; w: number; h: number };
export type Dir = 'up' | 'down' | 'left' | 'right';

/** The index of the box to focus next from `from` (-1: none in focus), or `from` itself at an edge. */
export function nextInDirection(boxes: Box[], from: number, dir: Dir): number {
  if (!boxes.length) return -1;
  if (from < 0 || from >= boxes.length) return dir === 'up' || dir === 'left' ? boxes.length - 1 : 0;
  const a = boxes[from], vertical = dir === 'up' || dir === 'down', sign = dir === 'down' || dir === 'right' ? 1 : -1;
  const cx = (b: Box) => b.x + b.w / 2, cy = (b: Box) => b.y + b.h / 2;
  let best = from, bestCost = Infinity;
  boxes.forEach((b, i) => {
    if (i === from) return;
    // how far along the direction (from edge to edge), and how far off to the side
    const along = vertical ? (sign > 0 ? b.y - (a.y + a.h) : a.y - (b.y + b.h)) : sign > 0 ? b.x - (a.x + a.w) : a.x - (b.x + b.w);
    if (along < -1) return; // not that way (a pixel of overlap is allowed for)
    // the sideways distance between the two spans: none when one lies under the other
    const off = vertical ? Math.max(0, Math.max(a.x, b.x) - Math.min(a.x + a.w, b.x + b.w)) : Math.max(0, Math.max(a.y, b.y) - Math.min(a.y + a.h, b.y + b.h));
    // along a row only buttons of that row count; up and down may step sideways, at a price
    if (!vertical && off > 0) return;
    // (among those straight ahead, the one whose middle is nearest wins)
    const side = vertical ? Math.abs(cx(a) - cx(b)) : Math.abs(cy(a) - cy(b));
    const cost = Math.max(0, along) + off * 4 + side * 0.01;
    if (cost < bestCost) { bestCost = cost; best = i; }
  });
  return best;
}
