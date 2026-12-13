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

## Phase 2: player experience (✅, branch polish-phase2)
| Item | Status | Notes |
|---|---|---|
| Wave-cleared summary card | ✅ | `s.lastSummary`, built in `endWave`: destroyed, organ damage, most valuable node, energy, distinctions; shown over the map in the build phase, closed by a click or the next wave |
| Distinctions | ✅ | `distinctionsOf`: flawless defence, last-second save, precise targeting (≥8 IgG hits, all on their target), chain reaction (5 kills inside 1 s), no cells required, overwhelming force (nothing past half way), comeback, against the odds, boss defeated. Each is met, never handed out; +5 energy each, at most +10 a wave, none on the last wave (nothing to spend it on). A restart replays the wave, so it can't be farmed |
| Node card numbers | ✅ | damage, interval, damage a second and reach, with a "→ next level" column; damage dealt on this organ (`node.dealt`, saved with the run) |
| Targeting priorities | ✅ | First (default, the old loop, unchanged), Last, Strongest, Weakest, Fastest, and Its target for IgG. Field and support nodes take none. Saved with the run; an old save resumes as First |
| Pathogens left | ✅ | the HUD's wave reads "N/6 · K left" in a wave |
| Progressive reveal on the heart | ✅ | `src/reveal.ts`: a first time on the heart (nothing cleared, not endless or daily), the build menu and cell list open wave by wave as the waves teach them: IgM and the white cell; IgA (wave 2); IgG and the neutrophil (3); IgE, lymphocyte and mast cell (4); basophil (6). Each is tagged NEW on its wave. Display only: the sim, and the balance lab, are untouched. The tutorial's two steps that listed every kind are reworded for it |
| Early wave call | ➖ not applicable | the build phase has no timer: a wave starts when the player presses Start, so there is nothing to call early |
| Tutorial positioning away from the action | ⬜ not done | not yet reviewed: the callouts sit by the panel or site they point at |

## Phase 3: campaign quality (✅, branch polish-phase3)
| Item | Status | Notes |
|---|---|---|
| Boss intro card | ✅ | before the wave of a boss never met (not yet in the Field Guide): a card over the map with the boss's own inked picture, what it does, its second phase if it has one, and when it comes; Ready (focused) or Escape closes it, and starting the wave does too. Once met, it isn't shown again |
| Second phases for later bosses | ✅ | `phase2` in the boss's stats, once, when its health first falls to half (`CONFIG.bossPhase.at`): TB nodule (marrow) spills 2 TB (at half their health); H. pylori swarm (stomach) a quarter faster; HIV (lymph node) buds 2 viruses; flesh-eating strep (skin) tears loose 2 strep chains (at 60% of their health); meningococcus (knee) a fifth faster. Told by a toast (once a wave, though a boss comes up every vessel), "Second phase!" on the map, red shock rings and a crown of spikes, a growl, and a ring of red spikes round it while it lasts. Shown in the boss warning, the Field Guide and the boss's card. The heart to the spleen keep one phase; herpes (the eye) already has its own (dormant twice) |
| Boss defeat animation | ✅ | the boss's body swells and pales as cracks run across it, then breaks into inked shards with a pale ring; a deep crack and rumble, and a larger screen shake (Settings: Screen shake; never with reduced motion, which also keeps the shards still). The ink splat, the slow-motion beat and "destroyed!" it already had stay |
| Pacing audit | ✅ | see Tests run: the phases cost the lymph node 30 points of mid first-try wins at first; the four organs' boss toughness was lowered to pay for them (stomach 0.88, lymph node 0.8, skin 0.88, knee 0.92) and HIV buds 2, not 3 |
| Boss names in sentences | ✅ (found in testing) | "the tb nodule", "the hiv", "the h. pylori swarm" in the boss notices and endless hints; abbreviations now keep their capitals |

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

- 2026-12-13, Phase 2:
  - `tsc --noUnusedLocals` clean; `vitest run` 308 passed, 8 skipped (new: tests/phase2.test.ts, 6 tests: the default target unchanged, Strongest and Last turn it, priorities per kind, the priority saved and resumed, damage dealt counted, each distinction only when met, the summary and its capped energy, the reveal order).
  - In the browser (dev server, a fresh career on Normal, heart, 1600×1000), seen:
    - wave 1: only IgM in the build menu and panel, only the white cell, with "More kinds open as the heart's waves go on"
    - the node card's table (10 → 11 damage, 11 → 12 a second, reach 175, 0 dealt) and its Fires at row; Weakest set, highlighted, toasted and stored
    - "1/6 · 7 left" in the wave
    - after the wave: the summary (7 destroyed, 0 damage, IgM by the left vessel (4), +71 and +10 for Flawless defence and No cells required), and IgA tagged NEW
  - The balance lab (200 careers): mid first-try wins heart 99, lungs 90, liver 93, kidney 80, spleen 80, marrow 74, stomach 61, lymph node 58, skin 59, knee 68, eye 31. Before: 97, 90, 86, 81, 74, 72, 61, 61, 63, 67, 37. Every organ moved 7 points or less, both ways, which I read as mostly noise (roughly ±6 points for a third of 200 careers, an estimate); the eye's fall to 31 is worth watching.
  - The save was restored to its baseline after.

- 2026-12-13, Phase 3:
  - `tsc --noUnusedLocals` clean; `vitest run` 314 passed, 8 skipped (new: tests/phase3.test.ts, 6 tests: which bosses have a phase, once only at half with the spill behind it and one notice across vessels, the phased speed, no phase for the others, the defeat animation's ring, boss names in sentences; tests/game.test.ts's endless hint test now expects the corrected name).
  - In the browser (dev server, a fresh career on Normal, heart, 1600×1000), seen:
    - the intro card before wave 6 (the staph colony's picture, blurb, "It comes in wave 6, up every vessel, one after another"), Ready focused, closed by it
    - a TB nodule brought to half: two TB behind it, the toast, the ring of red spikes round it
    - its defeat at 0.3, 0.8 and 1.3 s: the cracked, fading body over the ink splat; shards and the pale ring; the last shards
  - The sounds and the shake were not judged by ear or eye.
  - The balance lab, mid first-try wins (Phase 2 → phases as first written → after the toughness change):
    - stomach 61 → 55 → 58; lymph node 58 → 28 → 63; skin 59 → 49 → 59; knee 68 → 62 → 71; eye 31 → 17 → 37; marrow 74 → 72 → 72
    - the heart to the spleen are unchanged, as expected (no phase, and the same runs up to them)
  - The save was restored to its baseline after.

## Outstanding issues
- The difficulty ladder (shipped earlier, a75bde8): mid first-try wins are knee 67% (target 50) and eye 37% (target 45). Both organs are cliffs for the scripted players. After Phase 2's run the eye read 31%.
