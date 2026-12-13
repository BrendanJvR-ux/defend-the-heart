# Implementation plan: the commercial polish brief

The working record for the "premium indie" polish brief, so the work can carry on across sessions and context
resets. Update it as work lands: the status, the tests actually run, and what is left.

Rules kept throughout:
- Preserve the watercolour/ink look, every organ, node, cell, mode, save and setting.
- Improve existing systems rather than duplicate them.
- No push or deploy without the owner's word.
- Experimental systems go behind flags.
- Tests are reported only as actually run.

Status key: ✅ done · 🟡 partial (what is missing is noted) · ⬜ not started · ➖ already in the game before this brief.

## 0. Inventory (what the game already had, 2026-12-13)

Audited against the brief. The code is the source of truth; parts of README.md describe older systems.

**Already in the game**
- **Settings:** reduced motion (system / reduced / full); speeds 1×, 1.5×, 2×, 3×; pause with retry and restart; rebindable keys; text size; music On / Quiet / Off; vibration.
- **Combat looks:** a look per node.
  - IgM: pentamer shot, then a net that clamps.
  - IgG: Y shot, then a crosshair, blue for a strong match and grey for a poor one.
  - IgA: dimer shot, a tether and a slow coil.
  - IgE: harpoon shot, then a bolt and a shock ring.
  - Interferon: a field with ripples.
  - Complement: an 8-segment mark ring, a cascade and a pore burst.
  - IgD: gold threads, sparks and a +N% tag.
- **Combat events:** shot trails; node swell on firing; death animations by organism (rods snap, cocci shatter, capsids break); neutrophil wrap and engulf; mast burst; basophil mark ring with ×2.
- **Organ hit:** jolt and flash, a red ripple down the vessel, a ×N trace, "−N organ health", a heartbeat that quickens with low health, the boss lean and horn.
- **Readability:**
  - Status marks for slowed, marked, antibiotic-resistant (R shield), hijacking (dashed line), hidden, burrowed and dormant, and the granuloma's wall.
  - A pre-wave tag on each vessel (icons, ×counts, boss "!"); undefended vessels ringed with "!"; hidden waves shown as "?".
  - Boss countdown and boss bar.
- **Building:** ghost preview and reach circle; node card with level, damage, interval, kills, level price and gain, IgG aim and re-aim, IgE waves left, sell or cancel value; level-up rings, arrows and chime.
- **Learning:** an interactive tutorial (skip and replay), a How to play page, a Field Guide and an Atlas.
- **Summaries:** a last-wave card; a win screen (stars, NEW BEST, kills by node, best node, leaks by vessel, seals, gold, next organ); a defeat screen (worst vessel and pathogen with advice, tries and checkpoints, gold).
- **Progression:** permanent shop, mastery seals and perks, patients, antibiotics and resistance, daily challenge, endless and leaderboard, stars, contracts and cosmetics.
- **Bosses:** eleven, one per organ, each with a special ability; organ-specific mechanics on every organ.
- **Engine:** procedural Web Audio sound effects and music; the balance lab (`npm run balance`, `npm run endless`).

**Missing or partial at the start**
- Settings and controls:
  - Damage numbers are only shown for IgG and bosses, with no setting.
  - No true screen shake, and no setting for it.
  - No separate SFX or heartbeat volume.
  - No graphics quality setting.
  - No early wave call.
  - No general count of pathogens left.
- Combat feedback:
  - Pathogens show no wear by health.
  - No directional recoil on nodes.
  - No IgE burnout warning on the map.
  - No regenerating icon.
  - No approach warning for ordinary pathogens.
- Readability: no stack counts for packed enemies, and no numeric threat.
- Node card and targeting:
  - The node card lacks DPS, range and total damage, and has no before→after comparison.
  - No targeting priorities.
- Rewards: no wave-cleared summary with distinctions, and no achievements.
- New systems: no roguelite run upgrades, no random event system, no boss phases or intros.
- Audio: no node firing sounds, mast boom, wave-clear or place sounds; little variation.
- Tooling: no local telemetry.

## Phase 1: existing gameplay polish

| Item | Status | Notes |
|---|---|---|
| Pathogen wear by health (75/50/25%) | ✅ | `wear()` in draw.ts: an overlay on the cached sprite (pale wash, seeded cracks; under 25% a gash, weeping ink and a small unsteady shake). Bosses wear too |
| Directional node recoil when firing | ✅ | `LymphNode.aim` (drawn only) set on firing; the node kicks back up to 6 px and settles; none with reduced motion |
| IgE charge-up, wear and last-wave warning | ✅ | `igeCharge` amber glow over the last part of its reload; `igeWear` a crack a wave fought; a "last wave" tag (flickers in combat) |
| Regenerating status mark | ✅ | `regenMark`: a pulsing green cross on any hurt pathogen with `regen` (Klebsiella, hepatitis) |
| Approach warning for ordinary pathogens | ✅ | `approachWarning`: a dashed red pulse where a vessel meets the organ, from 80% of the way in, faster as it closes |
| Stack counts for packed enemies | ✅ | `stackCounts`: "×N" over five or more within 70 units of one vessel |
| Clot shield sized to the bacterium | ✅ | (found in testing) S. aureus's 2-hit clot shield was drawn with the granuloma's 55-unit stone ring; now 23 units, smaller blocks, no label |
| Damage numbers setting (On / Off) | ✅ | `Floater.dmg` marks IgG hits, complement bursts and boss tallies; `display.damageNumbers`; a strong IgG match reads "N!" (the critical hit) |
| Screen shake setting, restrained shake | ✅ | `SHAKE` in draw.ts (mast 4, organ hit 3, decay 0.28 s); the map scales a touch so no edge shows; off with reduced motion, shake Off, or paused |
| Audio: SFX and heartbeat volume | ✅ | `setFxLevels`: two gain buses under the master; Settings On / Quiet / Off for each |
| Audio: firing, mast boom, place, wave clear | ✅ | `sfx.fire` per node kind (pitch varied ±8%, one a kind per 0.15 s, eight a second in all), `mastBoom`, `place`, `waveClear` |
| Pathogen size +20–30% | ➖ deferred | the maps are already busy at the zoomed-out scale; revisit with the stack counts in play |

## Phase 2: player experience (⬜)
- Wave-cleared summary card with genuine distinctions. Restarting can't farm it: nothing is paid out at first.
- Node card: DPS, range, total damage, and a before → after comparison for level-ups.
- Targeting priorities (First / Last / Strongest / Weakest / Fastest), defaulting to First, as now.
- Tutorial: brief's progressive reveal over the heart's waves; positioning away from action.
- A count of pathogens left; an early wave call with a small energy reward, if the build phase allows it.

## Phase 3: campaign quality (⬜)
- Boss intros (a card on first meeting), phases for later bosses, and defeat animations.
- A pacing audit with the balance lab.

## Phase 4: strategic expansion (⬜, behind flags)
- Roguelite research cards: a pool of 30 or more, deterministic seeds, saved with the run.
- A dynamic event system, telegraphed, with each event toggleable.
- Optional challenges.

## Phase 5: validation (⬜)
- Graphics quality levels and particle caps.
- A check that game speed doesn't change outcomes.
- Save migration tests and a local-only telemetry panel.

## Tests run
- 2026-12-13, Phase 1:
  - `tsc --noUnusedLocals` clean; `vitest run` 302 passed, 8 skipped (new: tests/feedback.test.ts, 3 tests); `npm run build` ok.
  - In the browser (dev server, heart, 1600×1000), seen:
    - the last-wave tag on an IgE
    - wear on E. coli at 60%, a virus at 35% and S. pyogenes at 10%
    - ×6 over six packed staph, the red approach ring and the resized clot shield
  - A mast cell burst played without console errors (the shake itself was not judged by eye).
  - The new Settings rows render, and Damage numbers Off saves and takes effect after a reload.
  - The save was restored to its baseline after.
  - The balance lab was not rerun: no gameplay change.

## Outstanding issues
- The difficulty ladder (shipped earlier, a75bde8): mid first-try wins are knee 67% (target 50) and eye 37% (target 45). Both organs are cliffs for the scripted players.
