// How infected each vessel looks (Phase 1 of the brief: "make infected vessels visibly deteriorate; differentiate
// healthy and compromised vessels; highlight active invasion routes"). Read from the game, never written to it: how
// many pathogens are in a vessel now (its load, which rises fast and eases off once they are gone), how long they
// have been there (soiling it, slowly cleared between waves), and how much has leaked up it into the organ (scarring
// it for the rest of the organ). Pure, so the drawing in draw.ts and the tests share it.

export interface VesselLook {
  /** How heavily it is being invaded now (0 to 1): an inflamed glow along its walls. */ load: number;
  /** Wear from pathogens lingering in it, cleared slowly (0 to 0.7). */ soil: number;
  /** How deteriorated it is (0 to 1): the soiling, or the scarring from leaks, whichever is worse. */ wear: number;
}

export const freshLook = (): VesselLook => ({ load: 0, soil: 0, wear: 0 });

/** How heavily a vessel is invaded by `count` pathogens in it, a boss among them or not (0 to 1). */
export function invasion(count: number, boss: boolean): number {
  return Math.min(1, (count + (boss ? 6 : 0)) / 8);
}

/** Lasting damage from what has leaked up a vessel into the organ this organ (health lost through it). */
export function scar(leaked: number): number {
  return leaked > 0 ? 1 - Math.exp(-leaked / 4) : 0;
}

/** A vessel's look, `dt` seconds on. */
export function stepLook(v: VesselLook, count: number, boss: boolean, leaked: number, dt: number): VesselLook {
  const target = invasion(count, boss);
  const load = v.load + (target - v.load) * Math.min(1, dt * (target > v.load ? 3 : 0.7));
  const soil = Math.max(0, Math.min(0.7, v.soil + dt * (0.02 * target - 0.004)));
  return { load, soil, wear: Math.max(scar(leaked), soil) };
}
