// Helpers for tests that shop in the Immune Research Laboratory: its departments open as organs are cleared, so a
// career that is to buy from all of them must have cleared a few.
import type { Career } from '../src/career';

/** The career with its first `organs` organs cleared (four opens every department; four stars unlock no star reward,
 *  so the perks are otherwise those of a fresh career). */
export function opened<C extends Career>(c: C, organs = 4): C {
  for (let i = 0; i < organs; i++) c.cleared[i] = true;
  return c;
}
