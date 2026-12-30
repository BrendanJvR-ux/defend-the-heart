// Parts of the game held back from the released build. One switch each: every page that shows such a part, names it
// or leads to it asks here, so that nothing of it shows while it is held back, and one line brings it back.
// (tests/infectHeld.test.ts)

/** Is Infect a Friend part of a build made with these settings? Not of a production build (the site, the itch.io
 *  ZIP), unless it is made with VITE_INFECT=1 to try the mode as the live game would have it; the dev server and
 *  the tests have it. */
export const infectLive = (env: { PROD?: boolean; VITE_INFECT?: string }): boolean => !env.PROD || env.VITE_INFECT === '1';

/** Infect a Friend is held back from the live game until a later stage (the owner, 2026-12-29). Held back, it has no
 *  button and no line that invites it, and a link a friend sent opens a notice; what the device keeps of it (the
 *  exchanges, the ranking's history) stays as it is. To release it, make this `true`. */
export const INFECT_LIVE: boolean = infectLive(import.meta.env);
