// Small 2D path helpers: distances, points along a polyline, projection onto a segment.
export interface Vec { x: number; y: number }

/** A polyline with cumulative lengths, so positions can be given as distance along it. */
export interface Path { pts: Vec[]; cum: number[]; length: number }

export function dist(a: Vec, b: Vec): number { return Math.hypot(a.x - b.x, a.y - b.y); }

export function pointAt(path: Path, s: number): Vec & { angle: number } {
  const c = Math.max(0, Math.min(path.length, s));
  let i = 1;
  while (i < path.cum.length - 1 && path.cum[i] < c) i++;
  const a = path.pts[i - 1], b = path.pts[i];
  const seg = path.cum[i] - path.cum[i - 1] || 1;
  const t = (c - path.cum[i - 1]) / seg;
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, angle: Math.atan2(b.y - a.y, b.x - a.x) };
}

export function projectOnSegment(p: Vec, a: Vec, b: Vec): { t: number; point: Vec; d: number } {
  const dx = b.x - a.x, dy = b.y - a.y;
  const len2 = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2));
  const point = { x: a.x + dx * t, y: a.y + dy * t };
  return { t, point, d: dist(p, point) };
}

/** A line alongside a course, `off` to one side of it (the sign says which: at a heading of 0 a positive `off` lies
 *  towards +y), from `from` to `to` along it, as points every `step`. `at` gives the course's point and heading at a
 *  distance along it (a plain polyline's `pointAt`, or a vessel's own smooth one). Where the course bends sharply
 *  towards that side, a plain offset folds back through itself and leaves a small loop inside the bend: the points that
 *  would lie nearer the course than `off` are left out, so the line cuts across the corner cleanly. */
export function offsetLine(at: (d: number) => Vec & { angle: number }, off: number, from: number, to: number, step = 7): Vec[] {
  const mid: (Vec & { angle: number })[] = [];
  for (let d = from; d <= to + 0.1; d += step) mid.push(at(Math.min(d, to)));
  // (against every point of the course, not only those close by along it: a course may come back beside itself)
  const far = Math.abs(off), least = (far * 0.97 - 0.5) ** 2, out: Vec[] = [];
  for (let i = 0; i < mid.length; i++) {
    const q = mid[i], x = q.x - Math.sin(q.angle) * off, y = q.y + Math.cos(q.angle) * off;
    let inside = false;
    for (let j = 0; j < mid.length && !inside; j++) if (j !== i) { const dx = mid[j].x - x, dy = mid[j].y - y; if (dx * dx + dy * dy < least) inside = true; }
    if (!inside) out.push({ x, y });
  }
  return out;
}
