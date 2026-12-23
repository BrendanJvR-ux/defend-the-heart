// How large a lymph node is drawn at each of its three forms, and how it grows into a new one. Drawing only: a
// node's site, reach and everything the simulation knows of it are the same at every size.

/** How much larger than its first form a node is drawn: the second about 15%, the third 30%. */
export const formScale = (level: number) => (level >= 3 ? 1.3 : level === 2 ? 1.15 : 1);

const ease = (x: number) => x * x * (3 - 2 * x);
/** The node's size through its evolution, `k` from 0 (begun) to 1 (over): it draws in below its old size, swells
 *  past its new one and settles on it, all within the first three quarters of the moment. */
export function evolveScale(k: number, from: number, to: number): number {
  if (k <= 0) return from;
  if (k >= 0.75) return to;
  const low = from * 0.84, high = to * 1.12;
  if (k < 0.2) return from + (low - from) * ease(k / 0.2); // contract
  if (k < 0.48) return low + (high - low) * ease((k - 0.2) / 0.28); // expand, past its new size
  return high + (to - high) * ease((k - 0.48) / 0.27); // settle
}
