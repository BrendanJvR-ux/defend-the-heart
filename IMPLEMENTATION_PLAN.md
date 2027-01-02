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

Audited against the brief. The code is the source of truth. README.md was rewritten for the current game on 2026-12-15; the old one, with its balance history, is docs/README-history.md.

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
| Tutorial positioning away from the action | ✅ | `src/callout.ts`: each callout takes the spot (beside its target, or a corner or edge) covering least of the heart and its beads, the left vessel and its nodes, and the pathogens; one about a panel control sits on the map's side nearest it; steady as pathogens pass. Checked on every step at 1211×908 and 812×375 |

## Phase 3: campaign quality (✅, branch polish-phase3)
| Item | Status | Notes |
|---|---|---|
| Boss intro card | ✅ | before the wave of a boss never met (not yet in the Field Guide): a card over the map with the boss's own inked picture, what it does, its second phase if it has one, and when it comes; Ready (focused) or Escape closes it, and starting the wave does too. Once met, it isn't shown again |
| Second phases for later bosses | ✅ | `phase2` in the boss's stats, once, when its health first falls to half (`CONFIG.bossPhase.at`): TB nodule (marrow) spills 2 TB (at half their health); H. pylori swarm (stomach) a quarter faster; HIV (lymph node) buds 2 viruses; flesh-eating strep (skin) tears loose 2 strep chains (at 60% of their health); meningococcus (knee) a fifth faster. Told by a toast (once a wave, though a boss comes up every vessel), "Second phase!" on the map, red shock rings and a crown of spikes, a growl, and a ring of red spikes round it while it lasts. Shown in the boss warning, the Field Guide and the boss's card. The heart to the spleen keep one phase; herpes (the eye) already has its own (dormant twice) |
| Boss defeat animation | ✅ | the boss's body swells and pales as cracks run across it, then breaks into inked shards with a pale ring; a deep crack and rumble, and a larger screen shake (Settings: Screen shake; never with reduced motion, which also keeps the shards still). The ink splat, the slow-motion beat and "destroyed!" it already had stay |
| Pacing audit | ✅ | see Tests run: the phases cost the lymph node 30 points of mid first-try wins at first; the four organs' boss toughness was lowered to pay for them (stomach 0.88, lymph node 0.8, skin 0.88, knee 0.92) and HIV buds 2, not 3 |
| Boss names in sentences | ✅ (found in testing) | "the tb nodule", "the hiv", "the h. pylori swarm" in the boss notices and endless hints; abbreviations now keep their capitals |

## Phase 4: strategic expansion (✅ behind flags, branch polish-phase4)
All three systems are in `src/experiments.ts` and are **off unless switched on** in Settings → Experimental. With them off, the balance lab's results are identical, line for line, to Phase 3's.
| Item | Status | Notes |
|---|---|---|
| Flags | ✅ | Settings → Experimental: Research cards, Events (and each of the six kinds on its own), Optional challenges; saved with the other settings (`research`, `events`, `challenges`, `eventsOff`) |
| Research cards | ✅ | 34 cards (`CARDS`): damage for each node kind (offered only where it can be built), all nodes, reach, fire rate, income, IgA slow, level-up price, cell speed, white cells, mast bursts, neutrophils, IgM splash, IgE life, cheaper basophils and cells, antibiotics (only with them), and once-off energy, healing and cells (only where those cells come). Five are rare (a third as likely). After each cleared wave but the last, three are offered, seeded by the organ, the wave, the stage, the game's shuffle and the picks so far (never the game's own random source). Choose one, or None this time; an offer not taken is gone when the wave starts. Lasting effects compose onto the run's perks; the choice, and the offer still open, are saved with the run and put back on resume (once-off gifts are not given twice). Research lasts for the organ, not the career. Not in the daily |
| Events | ✅ | One in most waves from the second (60%), seeded like research: Blood surge (one vessel 20% faster for 8 s), Clotting (pathogens on one vessel take 30% more damage for 6 s; a first version that slowed them made them bunch and arrive together, which hurt more than it helped), Cytokine rush (nodes fire 30% more often for 8 s), Mutation (what enters in 10 s has 15% more health), Reinforcements (two white cells), Lymph blockage (one vessel's nodes stop for 3 s). Announced 5 s ahead by a toast, a countdown in the panel, and on the map a tag on the vessel, washed green or red while it lasts. Never a hindrance in the boss wave; never in the daily |
| Optional challenges | ✅ | Six, chosen in the panel before an organ's first wave (career organs only, not endless or the daily): Quickened (pathogens +15% speed, +20% gold), Hardy strains (+15% health, +20%), Scarce antibodies (nodes +15 energy, +15%), Sluggish nodes (+15% between shots, +20%), Lean times (−15% income, +15%), Costly cells (+30% price, +10%). They merge into the organ's handicap (`hc`), so every rule that reads it obeys them; saved with the run; a win pays the sum as a share more of its gold (shown as "challenges: +N") |

## Phase 5: validation (✅ branch polish-phase5)
| Item | Status | Notes |
|---|---|---|
| Game speed can't change outcomes | ✅ | Found: each frame used to step the game by its own length (split in two at ×2, three at ×3), so a game played at ×1.5, or on a 144 Hz screen, or with uneven frames, could end differently. Now `advance` moves the game in fixed steps of 1/60 s, carrying what is left over to the next frame, and cuts a stalled frame to 0.25 s. The game feels the same at 60 frames a second. Tested on three organs at every speed, at 30, 60 and 144 frames a second and with jittery frames: the same end, the same health, energy, kills and leaks, to the step. The same test fails on the old `advance`. The balance lab steps the simulation directly and is unchanged |
| Graphics quality | ✅ | Settings → Graphics: High (as the game always was), Medium, Low. Lower levels draw the canvas at 1.5× or 1× the screen's pixels rather than 2×, and draw fewer passing effects at once (rings, words, node strikes, tethers and engulfing, the newest kept): High 160/48/60/80, Medium 80/24/36/40, Low 40/12/20/20. The simulation is the same at every level. Takes effect at once |
| Save migration | ✅ | Tests: a run saved before targeting priorities and damage dealt loads with neither; bad values in the newer fields (a priority a node can't take, damage dealt of Infinity, unknown research, offers and challenges, a challenge twice) are dropped. Damage dealt of Infinity was let through before: fixed. Research and challenges chosen while switched on stay with the run when switched off. A save from a newer version is kept aside. The earlier migration tests (dth-unlocked, the old organ order with the brain, unreadable saves) still pass |
| Local play data | ✅ | `src/telemetry.ts`, saved under `dth-telemetry-v1` in this browser only. The module has no way to send anything, and a test checks its source for fetch, XMLHttpRequest, sendBeacon, WebSocket or a URL. It records each organ's plays, wins, the wave each loss came in, health left on wins and game time; research cards chosen; and frames drawn and the slow ones (over 50 ms) while a game is on screen and running. Not in the tutorial. Settings → Play data: Record (the default) or Off, and See it, a page with a table, research chosen, how smoothly the game draws (suggesting a lower graphics level if many frames are slow), the whole as text with Copy as text, and Clear, which asks once more |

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

- 2026-12-13, Phase 4:
  - `tsc --noUnusedLocals` clean; `vitest run` 326 passed, 8 skipped (new: tests/phase4.test.ts, 12 tests: everything off by default; the pool's size and unique ids; offers seeded, three different, fit for the organ; a card's lasting and once-off effects, not offered again, kept through a save without paying twice; None this time and the offer lost at the wave's start; events seeded, among the kinds left on, never in wave 1 or the daily, never a hindrance in the boss wave; announced 5 s ahead then begun; surge, clot, reinforcements and mutation each do what they say; challenges only before wave 1 of a career organ, merged into the handicap, saved, and paid on a win); `npm run build` ok.
  - In the browser (dev server, a fresh career on Normal, heart, 1600×1000):
    - Settings → Experimental: the three switches and the six event kinds; Clotting left out was saved
    - the challenges card before wave 1: Quickened taken, the head reading +20% gold, saved with the run
    - after wave 1: three cards (Left shift, Class switching, Cytokine storm marked rare); Cytokine storm chosen, its toast, the fire rate perk at 0.85, saved; the card list became "Research on this heart: Cytokine storm"
    - wave 2's Reinforcements announced in the toast and counted down in the panel; a Blood surge put on the left vessel: its tag counting down, then the vessel washed red with 8 s left
    - one click by coordinates on a card did nothing; the same card clicked by its element worked. Not reproduced, so not known to be a bug: noted here in case it is.
  - The balance lab (200 careers), careers finished / mid first-try wins:
    - all off: identical to Phase 3's run, every line
    - research only (the scripted player takes the first card): 71% finished (50% off); mid first-try up on nearly every organ (lymph node 67, skin 64, eye 89). Research makes the game easier; it is opt-in
    - events only, as first written: 26% finished, the lymph node 6% (clots and a boss-wave surge). After the changes above (gentler numbers, no hindrance in the boss wave, the clot made a damage trap): 51% finished; organs within about 10 points of off, the knee lowest (56 against 71)
    - research and events: 73% finished
  - The scripted players never react to an event's warning; a player can (send cells before a surge, build for a blockage).
  - The save was restored to its baseline after.

- 2026-12-13, Phase 5:
  - `tsc --noUnusedLocals` clean; `vitest run` 340 passed, 8 skipped (new: tests/phase5.test.ts, 14 tests: speed and frame rate on three organs, stalled and short frames, four on old saves, three on graphics quality, three on play data); tests/feedback.test.ts updated for the new graphics field; `npm run build` ok.
  - The speed test was also run against the previous `advance`: all three organs ended differently at some speed or frame rate (the first at ×1 on a 144 Hz screen), and the stalled-frame test failed.
  - In the browser (dev server, a fresh career on Normal, heart, 800×600):
    - Settings shows Graphics and Play data. Low and Medium set the canvas to 690 and 1035 pixels across (1380 at High, on a 2× screen), and the choice is saved
    - wave 1 ran on the fixed step (time left over: under one step)
    - a forced loss in wave 1 was recorded (heart: 1 played, lost in wave 1), and so were frames
    - the Play data page: the table, the drawing line, the text to copy. Clear asked again ("Clear: press again to confirm"), then emptied it. With Off, the page says recording is off and nothing more is saved
    - the preview pane drew at about 16 frames a second, so the slow-frame share there (13%) says nothing about the game on a real screen
  - The save was restored to its baseline after, and the play data written during the check removed.

## Outstanding issues
- The difficulty ladder (shipped earlier, a75bde8): mid first-try wins are knee 67% (target 50) and eye 37% (target 45). Both organs are cliffs for the scripted players. After Phase 2's run the eye read 31%.
- Phase 2's "tutorial positioning away from the action" is done (2026-12-19).
- With events switched on (Phase 4), the knee's mid first-try wins are 56% against 71% with them off; the others are within about 10 points. Events are experimental and off by default.
- Phase 4's browser check had one coordinate click on a research card that did nothing (the same card clicked by its element worked). Not reproduced.

## After the brief (2026-12-13)
- Complement is now an amplifier, not a damage dealer: its own hits are small (3), and each puts a mark on its target (up to 4, lasting 3 s from the latest hit); every mark makes everything (nodes, cells, antibiotics) hurt it more: 30% on thin-walled bacteria, 15% on thick-walled ones, 10% on viruses, scaled by its level and upgrades. With all four marks the ring closes into a pore (drawn only). The extra damage counts as the complement node's on its card, where a Marks row shows the most it adds. The old burst is gone. The first version (10% a mark) left the knee, skin and kidney 11–15 points down in the lab; 20% a mark brought them back.
- The liver has a sixth vessel, the bile duct, winding in from the empty left side (gut bacteria climbing it, as in ascending cholangitis): two E. coli in waves 2, 4 and 5 and two Klebsiella in wave 3. To pay for it the liver starts with 240 energy (was 180) and its pathogens' toughness is 1 (was 1.08). A shorter duct carrying more was far too hard (mid first-try 26%).
- The jumping virus is drawn anew: a lime capsid crowned with knobbed spikes on a coiled spring, hopping as it goes (still with reduced motion).
- Balance lab, mid first-try wins before → after: liver 93 → 91, kidney 80 → 77, spleen 80 → 80, marrow 72 → 81, stomach 58 → 53, lymph node 63 → 64, skin 59 → 61, knee 71 → 66, eye 37 → 42; careers finished 50% → 56%.
- `vitest run` 342 passed, 8 skipped; `npm run build` ok. Seen in the browser: the liver's map with the duct, Complement listed as "amplifier", the new jumper on the heart's vessels.

- Complement's marks are drawn as protein tags, not a ring: each mark pins a cluster of three tags (a stalk into the surface, a bead standing off it) on a quarter of the pathogen's rim, turning with it, under a warm glow that deepens with each mark; in their last second the tags shrink back. The fourth mark still punches a pore. How to play describes it. Seen in the browser with one to four marks; tests 342 passed.

- The liver's gut: the small bowel loops behind the map (a wide, faint tan tube with the folds of its lining, unlike any vessel), along the bottom under the portal vein, the lower vessel and the artery, and down the left past the bile duct. In each wave E. coli breaks out of it where it passes under a vessel (3, 4, 6, 7, 6 a wave, times the difficulty's count): a vessel first, each as likely, then one of its crossings, at a random time from 4 s until the wave's last pathogen is due, seeded by organ, wave and game so a retry brings the same. They are not in the wave's preview. A brown tear opens where each comes out, and the first is announced. tests/gut.test.ts: the crossings, the counts, times and seeding, the tears and the one notice, no gut elsewhere.
  Balanced in the lab: mid-skill players win the liver first try 96% of the time (91% before; each E. coli that breaks out pays its bounty, so it roughly pays for itself; losses in its wave 4 rose from 25 to 30), careers finished 55% (56% before), every other organ within the lab's noise. Seen in the browser: the bowel behind the map, a tear under the lower vessel, the notice.

- The liver's gut, made clearer: an ochre tube with a pale highlight and darker folds, labelled "small intestine" along each long course, more opaque; three courses (along the bottom, down the left, across the top), so it passes under the vessels more often. Its breakouts now come only up vessels the wave attacks (so none land where nothing is built), at crossings from 12% to 55% of the way in; 3, 4, 6, 7, 7, 6 a wave.
- IgE burns out after two waves (was three); Long-lived IgE is one level (500 gold) that makes it three. A save that bought the old second level gets its 3000 gold back.
- Node training: each kind's shop levels train what it does best, not just damage (the ids keep their old names, so saves keep their levels): IgM rapid fire (+5% fire rate a level), IgG precision (+6% on what it is aimed at), IgA grip (slows 2.5% harder and 4% longer a level), IgE charge, interferon burn and complement marks (+5% each), and the new IgD boost (+1 point on every boost a level). Each row says what it does now.
- Cosmetics: three slots (vessels, aura, paper), with new sea-glass, violet and gilded vessels, rose, violet and ember auras, and four papers (old sepia, herbarium, blueprint slate, lamplight) tinting the map.
- The spleen's ability is reworked: instead of remaking lost white cells for health, it strikes back. Each pathogen that gets through makes it send a fresh white cell straight back out along that vessel, free, up to three a wave (two pale rings and a burst of small cells where it sets out). Its seal "No Replacements" became "Counterattack" (cells it sent back finish off 6 pathogens), under the same id. The old remaking rule stays in the code as an organ option no organ uses.
- IgM costs 70 energy (was 60), IgG 45 (was 50).
- TB's waxy wall halves a neutrophil's harm: a TB loses half its full health and pulls free (the grip drawn like a boss's), a TB nodule half a boss's share.
- Every organ has one more wave, before its boss (the heart seven, the rest six), each written for its organ: Second swarm, Short of breath, Cirrhosis, Pyelonephritis, Overwhelming infection, Spreading through bone, Gastritis, Lymphadenitis, Abscess, Joint effusion, Keratitis. The seals say "all six (seven) waves".
- Every vessel has one more node spot: the middle of its widest gap first, else the first place along it with room, numbered after the others so saved runs keep their sites.
- Cells are no longer bought ahead: in a wave, pick a cell and a vessel and it goes at once, paid for with energy (a free one waiting goes first). Cells cost 50% more: white 38, neutrophil 23, basophil and lymphocyte 30, mast cell 30. Every lymphocyte kills two viruses; the level-up, Lymphocyte training (its gold comes back) and the Clonal expansion card are gone.
- The cells moved out of the side panel to a bar of small squares above the map's top-left (outside the battlefield, so it never covers it), each with its hotkey number, its price or "free", and a badge for free ones waiting.
- Balance: the lab's players now buy Long-lived IgE early. Organ toughness retuned (heart 1, liver 1.09, kidney 1.04, spleen 1.07, marrow 0.96, stomach 0.943, lymph node 1.007, skin 1.023, knee 0.8, eye 1.15; heart and kidney start with 200 energy). Mid-skill first-try wins before → after: heart ~99 → 100, lungs → 99, liver 91 → 93, kidney 77 → 77, spleen 80 → 83, marrow 81 → 77, stomach 53 → 37, lymph node 64 → 64, skin 61 → 61, knee 66 → 58, eye 42 → 38; careers finished 56% → 72%. (Toughness here is steep: the stomach went from 86% to 26% between 0.91 and 0.97.)
- `vitest run` 357 passed, 8 skipped; `npm run build` ok. Seen in the browser: the shop's node training and new cosmetics, the spleen striking back, the cells bar (desktop and a phone held sideways) with its hover info, a vessel click sending a paid neutrophil.

### Pathogens that damage lymph nodes (2026-12-14)
- Lymph nodes have health (100). Damage from pathogens is permanent: it never heals between waves, and is saved with the run. A node at 0 is broken and silent; between waves it can be repaired to full for energy (up to 60% of the node's price, in proportion to the damage). A damaged node wears a health ring (green to red); a silent one is struck through and labelled broken, seized or "out N s".
- Pseudomonas: its toxin wears down every node within 130 of it, 1.5 health a second.
- HIV (boss): every 7 s it seizes the nearest node guarding its vessel (−20 health), which is silent until it seizes the next or dies (it holds one at a time). Replaces switching off every node it passed. Its health is 400 (was 530).
- Flesh-eating strep (boss): tramples each node it passes, −30 health and out for 8 s.
- New node priority, Threats: pathogens that damage nodes first, then the one furthest in.
- Field guide, inspect card, wave hints, the lymph node's twist and How to play describe it. The lab and scripted players repair nodes below 60% health between waves.
- Balance: lymph node toughness 1.02, skin 0.995, eye 1.13. Mid-skill first-try wins (before → after): lymph node 64 → 60, skin 61 → 63, knee 58 → 52, eye 38 → 50, the rest unchanged; careers finished 72% → 79%.
- `vitest run` 362 passed, 8 skipped (new tests/nodeDamage.test.ts); `npm run build` ok. Seen in the browser: a node seized by HIV, a broken node, and repairing it from its popover.

### Longer waves; node health bar (2026-12-14)
- A damaged lymph node shows a health bar below it (green, amber, red) in place of the ring. HIV's seize note says the node is silent till it moves on.
- Waves are longer and more staggered: every group but a boss sends 1.5× as many pathogens, 1.3× further apart, starting 1.4× later (`CONFIG.waveLength`). Each has 86% of its old health and pays 70% of its old energy. On average a wave now has 48 pathogens (32 before) and its last arrives about 37 s in (20 s before); the first waves' group cap is 7 (was 5). Nodes alone fall behind the stream more, so cells matter more.
- In the lab, 80% health left careers 95% finished and full health 1%; 86% with toughness retuned: spleen 1.16, marrow 1.05, stomach 0.958, lymph node 1.05, skin 0.98, knee 0.885, eye 1.11. Mid-skill first-try wins (before → after): heart 100 → 100, lungs 99 → 100, liver 93 → 94, kidney 77 → 80, spleen 83 → 86, marrow 77 → 83, stomach 37 → 55, lymph node 60 → 78, skin 63 → 71, knee 52 → 67, eye 50 → 56; careers finished 79% → 77%.
- `vitest run` 362 passed, 8 skipped; `npm run build` ok. Seen in the browser: the health bars on the skin.

## Kidney energy, energy in view, a distinct spleen (2026-12-15)
- The kidney starts with 170 energy (was 200). In the lab its mid-skill first-try wins fell from 80% to 73% (65% of all players first try; 8 careers in 200 stuck there); careers finished 79% (77% before, within the lab's noise).
- Energy is shown at the head of the cells bar above the map: a lightning icon and the figure, larger and washed blue during a wave, flashing green as energy comes in and amber as it is spent (no flash with reduced motion). On a phone the top bar cut the energy figure off; the bar's readout stays whole.
- The spleen is redrawn so it can't be taken for the kidney: a violet wedge, tilted, pointed at both poles, its front border cut by three deep, sharp notches, its outer face lit and its inner face in shadow beyond a pale ridge, with the hollow where the stomach presses on it. The kidney stays a rounded red bean.
- Tests run: `tsc --noEmit` clean; `vitest run` 362 passed, 8 skipped; `npm run balance` as above. In the browser: the kidney opened with 170, the readout showed it washed blue in a wave and flashed as kills paid; at 740×390 it stayed whole; the spleen and kidney seen side by side. The save was restored after (progress back to its 91 characters, no career, no backup left) and the preview stopped.

## Viruses drain nodes; a smaller jumping virus; scarcer energy; visible tricks for passive pathogens (2026-12-15)
- **Every virus drains nodes** (`CONFIG.virusDrain`: 1 health a second to every node within 130, the reach of Pseudomonas' toxin; build sites sit a median 90 from their vessel), for good like the other node damage, viral bosses included. A node inside a working interferon's field is shielded (`nodeShielded`). Threats now takes the badly damaging kinds first, then viruses. Shown in the pathogen card, the Field Guide, How to play, interferon's blurb and the README.
- **The jumping virus** is drawn at 1.4× (was 2.2×), about the size of a plain virus, and hops 4 high (was 5).
- **Energy can't fill every site.** Measured: an organ's starting energy plus everything its waves could pay (every kill and cleared wave) came to 64–174% of what filling every empty site would cost (at the mean node price). Now no organ pays more than 95% of it (the heart 90%): the income ramp is steeper (`taper` 0.35, was 0.2: early waves pay more, later ones less), and the incomes are heart 0.79 (was 1.15), kidney 1.6 (1.8), marrow 1.36 (1.4), stomach 1.35 (2.2), skin 0.87 (1.6), knee 1.05 (1.6), eye 1.08 (1.5); the lungs, liver, spleen and lymph node were already under. Since repairs, levels and cells come out of the same energy, a player fills well under that. Endless keeps its old reach with its own income ×1.3 (`endless.income`): the endless test clears 8 stages again.
- **Visible tricks for the pathogens whose only ability was passive.** Pneumococci come in pairs: when one dies, the nearest within 140 surges 30% faster for 3 s (ochre speed lines, an ochre burst). Meningococci carry a decoy bleb (a pale yellow bubble at their side) that soaks up one antibody strike whole and pops, regrown 4 s later (2.5 s on the meningococcus boss). The virus's visible trick is its drain.
- **Balance.** A first cut to 80% of the fill cost made the skin unwinnable (0%) and the kidney and stomach far harder, so the cap became 95% and toughness was retuned: heart 0.9 (was 1), kidney 1.06 (1.04), stomach 0.91 (0.958), lymph node 1.065 (1.05), skin 0.78 (0.98), knee 0.87 (0.885), eye 0.98 (1.11). Last full lab (200 careers, before the heart, skin and knee were eased): careers finished 72%, the heart 87% first try. After easing them, an 80-career lab: careers finished 81% (77–79% before these changes); mid-skill first-try wins heart 86% (weakest 95%), lungs 100, liver 97, kidney 72, spleen 93, marrow 86, stomach 55, lymph node 83, skin 79, knee 89, eye 67.
- Tests run: `tsc --noEmit` clean; `vitest run` 369 passed, 8 skipped (new: tests/abilities.test.ts, blebs and partners; four virus-drain tests in tests/nodeDamage.test.ts; the HIV test allows for its drain). In the browser on the lungs: a meningococcus with its bleb, a surging pneumococcus with its speed lines, the smaller jumping virus beside a plain virus, and a node worn by viruses beside it with its health bar. The save was restored after and the preview stopped.

## Immune combinations (commercial brief, Phase 2; 2026-12-15)

- Five named combinations, an immune activation meter with a cytokine storm, kill combos and rare announcements, all in `src/synergy.ts` with their numbers in `CONFIG.synergy`. Full details, balance notes and what is left: DEVELOPMENT_PROGRESS.md, Phase 2.
- Tests run: `tsc --noEmit` clean; `vitest run` 392 passed, 8 skipped (new: tests/synergy.test.ts, 17). Balance lab (80 careers): careers finished 83% (81% before); the lab's players never set off a combination, so it does not measure them.

## Bosses (commercial brief, Phase 3; 2026-12-15)

- Signature attacks with a visible wind-up you can interrupt on every boss; seven new boss archetypes and a final boss, The Pandemic, in endless. `src/bossAi.ts`, art in `src/bosses.ts`. Details and balance: DEVELOPMENT_PROGRESS.md, Phase 3.

## One Body, One Life (commercial brief, Phase 4; 2026-12-15)

- A roguelike run through one patient's body: seven organs chosen two at a time, the body's health carried between them, reward cards with rarities, a finale against The Pandemic, the end-of-run screen and a record of the best runs. `src/rogue.ts`; details and balance: DEVELOPMENT_PROGRESS.md, Phase 4.
- Tests run: `tsc --noEmit` clean; `vitest run` 419 passed, 8 skipped (new: tests/rogue.test.ts, 11). The career is unchanged (a run's organ never counts as a career organ), so the career lab was not rerun; runs were probed separately (DEVELOPMENT_PROGRESS.md).

## Social and viral features (commercial brief, Phase 5; 2026-12-15)

- The Daily Outbreak, shareable results (text and picture), challenge links for runs and custom challenges, replays with automatic highlights, and a creator for custom challenges. No server: all made on the device and shared by the player. `src/social.ts`, `src/replay.ts`; details: DEVELOPMENT_PROGRESS.md, Phase 5.
- Tests run: `tsc --noEmit` clean; `vitest run` 438 passed, 8 skipped (new: tests/replay.test.ts 7, tests/social.test.ts 12). Career balance unchanged (custom challenges and outbreaks never touch the career), so the lab was not rerun.

## Competitive gameplay: Duels (commercial brief, Phase 6; 2026-12-15)

- Attack mode restored (removed on 12 December, commit c002aec; the brief asks to keep and expand it) and built out into Duels: an attacker's infection resource, live squads, mutation cards, four abilities with cooldowns and a pressure meter; an AI outbreak to hold against; Break my defence and Survive my outbreak as validated, versioned codes and links; a duel history with rematches; replays. Live-multiplayer interfaces in `src/net.ts` and the server plan in `docs/MULTIPLAYER.md` (no online play without a server). `src/attack.ts`, `src/attackUi.ts`; details and balance: DEVELOPMENT_PROGRESS.md, Phase 6.
- Tests run: `tsc --noEmit` clean; `vitest run` 476 passed, 8 skipped (new: tests/duel.test.ts, 18; tests/attack.test.ts, 19, restored). Duel lab: attacker 48% of matches, the AI outbreak breaks a blind build 28% of the time. The career is unchanged, so its lab was not rerun.

## Polish and validation (commercial brief, Phase 7; 2026-12-15)

- Performance measured (a swarm benchmark and a state-growth probe; frame times in the browser): no change needed. A combination-aware lab player shows the immune combinations are not a dominant strategy. The brief's analytics events added to the local play data (never sent). Saves and replays made by three earlier versions of the code load and play on. Graceful pages for no canvas and no JavaScript, prefixed audio on older Safari, and a message when a picture can't be made. Fixed: vibration errors before the first touch; a duel's abilities moved above its squads. Details: DEVELOPMENT_PROGRESS.md, Phase 7.
- Tests run: `tsc --noEmit` clean; `vitest run` 483 passed, 8 skipped (new: tests/phase7.test.ts, 7). Career lab (80): careers finished 79%, the heart 91% first try, as after Phase 3.

## Phase 1, finished (2026-12-16)

- The last of Phase 1's visuals, all drawn or heard only (the simulation is untouched): each organ's own idle motion (`src/organIdle.ts`), infected vessels glowing and deteriorating (`src/vesselWear.ts`), a vitals card in the side panel with the wave preview and the combinations the build can set off (`src/vitalsPanel.ts`), and music that thickens with the pressure on the defence (`pressureOf` in `src/music.ts`). Details: DEVELOPMENT_PROGRESS.md.

## The rare combinations, and interferon (2026-12-16)

- The Immune Net now springs where IgA has coated bacteria (coating lasts 6 s) and nets two bacteria close by; the Antiviral Cascade, started inside an interferon field, ripples on to any virus close by. Interferon burns 6 a second (was 8). Career lab unchanged; both combinations now fire for players who build for them. Details: DEVELOPMENT_PROGRESS.md.

## Camera emphasis on combinations (2026-12-16)

- A combination catching three or more leans the view in briefly towards it (`src/camera.ts`); at most once every 5 s, off with reduced motion or with screen movement off; clicks are mapped through it. Details: DEVELOPMENT_PROGRESS.md.

## Upgrades that interact with immune activation (2026-12-16)

- Shop: Immune tolerance (the storm later) and Inflammatory drive (more damage while roused). Research and run cards: Anti-inflammatory, Pro-inflammatory, Primed immunity; a legendary run card, Controlled inflammation. Activation's numbers come from `activationOf(s)`. Details: DEVELOPMENT_PROGRESS.md.

## Tougher viruses, replay rules stamp, attack preview (2026-12-17)

- Viruses 10% tougher (11, 15, 18 health); careers finished 71% in the lab. Replays record the rules they were made under and the viewer flags older ones. The attack planner shows a tag of planned pathogens beside every vessel, ghosts of the plan marching on the map, and a timeline with a playhead. Details: DEVELOPMENT_PROGRESS.md.

## A new player's first hour (2026-12-17)

- The main menu shows only what can be played and opens up as the career goes (new modes marked until visited); one-time hints for each new system as it arrives, one a phase; "Restart with help" after a loss on the next organ (a quarter more energy and a white cell until it is cleared); a feedback card after the third organ and in Settings, kept with the play data. Fixed: a tip hidden by the menu blocked later tips. Details: DEVELOPMENT_PROGRESS.md.

## Attack mode refined (2026-12-17)

- The attacker's own top bar; the planner led by the mutation, budget and Launch, with the rules folded away; squads with pictures grouped by kind and abilities that say what they do; ready-made plans for each organ (src/attackPresets.ts). Details: DEVELOPMENT_PROGRESS.md.

## Attack combinations (2026-12-18)

- Five combinations for the infection in duels (Superinfection, Biofilm, Pincer, Stealth Rush, Outbreak; src/attackCombos.ts), shown on the map, in the planner and live panel, and on the result. Duel lab: attacker 46% → 52%, AI outbreak against a blind defence 36% → 37%. Details: DEVELOPMENT_PROGRESS.md.

## Attack styles balanced; vessel editor visual (2026-12-18)

- Bacteria 1.35× and small viruses 0.8× the price, bosses' premium 1.4: styles now 47–59% (were 29–79%), attacker 54%, the AI's outbreak 36%. The vessel pop-up rebuilt as picture cards: room pips, budget bar, a kind grid, pathogen pictures, a send slider, stat chips, a swarm bar. Details: DEVELOPMENT_PROGRESS.md.

## IgG reworked (2026-12-18)

- IgG ×2 on its target, ×0.5 on every other bacterium (was ×3, with ×2–2.5 on look-alikes); the bone marrow allows a third IgG at TB. Career lab: finished careers 71% → 9%, then 19% with the marrow's third TB IgG (the marrow cleared in 30% of careers). Kept at the owner's choice. Details: DEVELOPMENT_PROGRESS.md.

## The bone marrow eased (2026-12-19)

- No extra toughness (was 1.05) and 200 starting energy (was 180): cleared in 53% of careers (was 30%), careers finished 25% (was 19%).

## AI attacker per organ; Next move; tutorial callouts (2026-12-19)

- The AI's outbreak share tuned per organ: each now falls 43–63% against a blind build (was 0–100%). The live attack panel's Next move card (an ability when it pays, else a squad) and ready-made plans that avoid the IgG's targets: the plans win 57–84% for a player who only follows Next move (0% left alone). Tutorial callouts placed clear of the heart, its beads, the left vessel and the pathogens. Details: DEVELOPMENT_PROGRESS.md.

## The main menu tidied under Play (2026-12-19)

- Every way to play (Continue or Start playing, Organs, Endless, the daily challenge, One Body, One Life, the Daily Outbreak, Duels, Make a challenge, the Tutorial) moved into a Play list opened from the main menu, with Back; the main menu keeps Play, the Shop, the collection, How to play and Settings. Unlocks, new tags and the "what opens next" line unchanged (the line now under Play). Back and Escape from a mode return to the Play list. Details: DEVELOPMENT_PROGRESS.md.

## The skin eased; live panel clicks; phone fine-tuning (2026-12-19)

- The skin starts with 200 energy (was 180): cleared in 82% of careers that reach it (was 63%), careers finished 31% (was 25%). The live attack panel is now patched in place, not rebuilt, so a tap on a squad or ability is no longer lost while the numbers update. On a phone held sideways: the top bar's four figures and four buttons fit (Gold was cut off, "Resume" spilled), the cell bar's hint stops short of Zoom, key hints are hidden on touch screens, and the attack's combinations card starts folded and stays as the player leaves it. Details: DEVELOPMENT_PROGRESS.md.

## The battlefield's bigger moments, and a room for the sound (2026-12-19)

- Played the heart (waves 1, 2 and the boss wave) stepping frame by frame and listed the weakest moments: a leak drew only a faint dashed ring round the organ; a boss slid in from the map's edge with nothing on the map to mark it; a wave's start and end showed nothing on the map (only the DOM banner and summary); the sound was dry, each voice a bare oscillator. Added, in the pen-and-ink and watercolour look (src/battleFx.ts, drawn only, never touching the game): a watercolour bruise, crack and ink spatter where a leak strikes the organ; a dark wash, ink rings and a shadow rolling down the vessel when a boss arrives; a tide of ink running in along every vessel as a wave begins; a gold halo and rings breathing out from the organ when a wave is cleared. Sound: a small shared room reverb and a limiter; a drum and brass horn for a boss and for a wave's start; a sub and a wet bruise under the organ's hit; an ink splat in each kill; a bell left ringing at a wave cleared. Details: DEVELOPMENT_PROGRESS.md.

## The interface and a new player's onboarding (2026-12-19)

- Played as a new player and fixed the worst of it: the top bar no longer runs off a laptop screen in a wave; a brand-new career skips the patient choice (the healthy adult; patients come when a run ends); the tutorial's callouts cut to a sentence or two each, with a dashed leader to what they are about; a new "second front" step sends a white cell up the lower vessel, where every new player used to lose 3 health unexplained; no fever card in the tutorial's wave and a plainer fever button; between waves no empty immune meter, no Mastery before the heart is cleared, and a "how to build" line. On a phone the callout steps aside for the build pop-up. Details: DEVELOPMENT_PROGRESS.md. The message strip above the panel now keeps a fixed-height slot, so a note coming or going no longer moves the panel.

## Combinations and adaptations audited (2026-12-19)

- A new probe (`tests/balance/auditProbe.ts`) measured every combination, card, patient and adaptation. Toned down: Antigen drift (+15 → +9 points of attacks won), Rapid division (+16 → +6), Rapid response (+14 → +9), Cytokine storm (+20 → +15), Thymic education (+23 → +15). Raised: Quorum sensing (+1 → +5, swarm viruses get 25% more health), Spore bank (+4 → +7). Patients: smoker 5% less reach (was 10%; wins × gold 0.43 → 0.71), child gold ×0.9 (0.80 → 0.72). Immune and infection combinations, endless adaptation and resistance measured: none dominant, left alone. Career lab identical; duel lab attacker 57% → 57%, AI outbreak 51% → 52%. Details: DEVELOPMENT_PROGRESS.md.

## Infect a Friend (2026-12-19)

- A loop under Play: draw up an outbreak on an organ (the attack planner) and send its link; the friend defends against exactly that outbreak; their result goes back as a link of their own, with a Revenge option that infects the sender back (the next link carries the result and the revenge outbreak). Every link carries the exchange's id, round and score; everything travels in the URL as a versioned, fully checked code (`?infect=I1.…`), and bad, cut, older-version, newer-version and against-the-rules links are refused with a reason. Reachable from the Play list and from every result screen. `src/infect.ts`, `src/infectUi.ts`; details: DEVELOPMENT_PROGRESS.md.
- Tests run: `tsc --noEmit` clean; `vitest run` 571 passed, 8 skipped (new: tests/infect.test.ts, 13; tests/firstHour.test.ts, 1). Round trip checked in the browser with two separate saves, and at 812×375.
- A defending duel's side panel no longer ends on the career's "Level complete · Next organ": it shows the duel's result with Rematch and Duels (Revenge and Send your result against a friend's infection).

## The four side branches merged (2026-12-20)

- Battlefield moments, interface and onboarding, the combinations audit and Infect a Friend merged into main; "1 pathogen destroyed" singular everywhere. 585 tests pass; checked in the browser at desktop width and 667×375. The top bar's overflow at 981-1200 px in a wave fixed (short button labels up to 1120 px, tighter gaps up to 1200); a replay's Speed button shows the replay's speed. Details: DEVELOPMENT_PROGRESS.md.

## Mass Degranulation fixed (2026-12-20)

- Building for it lost because the IgE kills what it marks before a mast cell gets there (not the cytokine storm). A mast cell bursting in a striking IgE node's reach now degranulates too, and a degranulation pays back half the mast cell's energy. The combination player: 58% → 64% (a player who waits for it to be ready: 67% → 68%; without it 67%). Details: DEVELOPMENT_PROGRESS.md.

## The bone marrow eased by 10% (2026-12-20)

- Its pathogens are 10% weaker (toughness 0.9; 10% more energy or income did nothing). Career lab: the marrow cleared 53% → 99%, careers finished 31% → 57%. The skin is now the bottleneck (18 of 80 careers stuck). Details: DEVELOPMENT_PROGRESS.md.

## The battlefield and the full window (2026-12-21)

- The game screen fills the window on a landscape window (one world-to-screen mapping, `src/viewport.ts`; the panel folds away in combat; top bar, bottom tray, contextual panel); each organ has its own painted tissue (`src/tissueWorld.ts`); the organ, vessels and pathogens are drawn larger (`src/stage.ts`, the game's geometry unchanged); kills are drawn by their cause and rapid runs are named (`src/spectacle.ts`); Graphics gains Automatic and Ultra, with Particles and Living tissue. The simulation and config are untouched. Measured at twelve window sizes and against the old build for speed; QA record and before/after pictures in docs/qa/2026-12-20-battlefield. Details: DEVELOPMENT_PROGRESS.md.

## The Immune Evolution Update (2026-12-22)

The brief: named tower evolution, enemy personality, combat feedback, one Immune Research Laboratory in place of the shop, specialisations and long-term progression. A checkpoint before it: the local tag `checkpoint/pre-immune-evolution` (the released game, 3c6a726).

What the audit found, and what follows from it:

- **Three node levels, seven node kinds.** The brief's five titles a family are spread over the three levels there are (no levels added), and interferon, complement and IgD get sequences of their own. Titles live in `src/evolution.ts`, beside the scientific class ("IgM — The Citadel"); `CONFIG` is not touched for them, so old replays keep their rules stamp.
- **A permanent shop already exists** (23 upgrades, 15-level node training, organ mastery, stars, contracts, patients, 16 cosmetics, one currency). The laboratory is that catalogue grown and rearranged into seven departments, not a second shop: every id bought keeps its level, gold is untouched, and research the shop already sells under another name is not sold twice.
- **No fungi, no armour stat, no critical hits.** Nothing is invented for them: "the garden" is left out; "the tanks" are the pathogens with a real wall or shield, drawn wearing away at their real thresholds; the strongest impact is kept for IgG's real double-damage hit on what it is aimed at.
- **Kill runs, combinations and a kill counter already exist** (`src/spectacle.ts`, `src/synergy.ts`). They are extended and re-tuned to measured density, not duplicated.
- **Duels and Infect a Friend already play without the career's upgrades.** The daily challenge and the Daily Outbreak do not: they move to one standard research kit, the same for everyone, stated on their cards.
- **Replays store the whole starting state, perks included.** New research is new perks with neutral defaults, so a replay recorded before the update plays the same and one recorded after carries its research with it.

Phases (the game stays playable after each; each ends with the type check, the full suite, a local commit and these two documents):

1. **Done.** Audit and baselines: pictures of every node form, every pathogen, the shop; economy figures from simulated careers (`tests/balance/economyProbe.ts`: buying nothing, no simulated player finishes and most stall at the liver; buying as the lab's players do, 11 of 18 finish on about 9,500 gold earned); 641 tests passing as the regression baseline.
2. **Done.** Tower evolution: titles, three structurally different forms a family with a living layer, the transformation, the evolution preview, forms discovered into the Field Guide, veteran markings (`src/evolution.ts`, `src/evolutionUi.ts`, `src/nodeArt.ts`; 652 tests).
3. **Done.** Enemy personality: families from each kind's real traits (the mob, the swarm, the conga line, the chargers, the tanks), each with its own way of moving, of taking a blow and of starting at a death beside it; formations; a tank's coat coming away at its real health thresholds; one health bar for a crowd; deaths by family; a title and a line for all nineteen bosses, entrances and downfalls by family (`src/personality.ts`; drawing only, `src/sim.ts` and `src/config.ts` untouched; 666 tests).
4. **Done.** Combat feedback, read from the game's state and never written to it (`src/combatFeel.ts`): a hit drawn by the share of health it really took, the heaviest kept for IgG's real strong match; nodes gathering before they fire; each top form's own mark on its strike; white cells reaching, bracing and feeding; four feats named only for kills that happened (Bound & broken, Perfect strike, Team response, Total clearance), with cooldowns and a list in the Field Guide; kill-run tiers reset from 3/5/10/20 to 5/8/10/12 after measuring 526 simulated waves (the most kills ever seen in the window is 12). No rule changed; 684 tests.
5. **Done.** The laboratory's interface and the save's migration. The shop and the research lab are one place, the Immune Research Laboratory (`src/lab.ts` its facts, `src/labUi.ts` its page, `src/labArt.ts` its pictures): a hall, five research departments each an inked tree with a join drawn only where one research really needs another, five standings told apart (locked, available, affordable, purchased, at its maximum), a panel that inspects any research at every rank before it is bought, progress by department and over all, six titles earned from research. Buying shows itself (gold crossing to the research, a stamp, the join lit, a sound, the number that changed; the movement is switched off by Reduced motion); a journal page for a breakthrough; a question before any purchase of 500 gold or more; every permanent bonus in force in one list; a department handed back for 75% of today's prices. It is the same save and the same catalogue: every id bought keeps its rank and gold is untouched (a save made by the released build's own code reads back whole).
6. **Done.** The research departments and the economy. 17 new researches (57 ranks, 14,560 gold) beside the 23 kept (40 kinds, 191 ranks, 196,090 gold in all), their numbers outside `CONFIG` so the rules stamp is unchanged. Departments open with the campaign (antibodies, metabolism and the collection from the start; cells after 1 organ; the organ after 2; doctrines after 3; advanced after 4). The organ's aid (reserve, tissue repair, second chance, emergency response) is set when an organ starts and never refilled. Prices are the brief's ladders, kept after two dearer ladders made fewer simulated careers finish (15 of 18 down to 7 and 9). Measured at no research (17% of organs won), a quarter (38%), half and all (100%).
7. **Done.** Specialisations, the loadout, cosmetics. Ten doctrines (`src/doctrine.ts`), each a real gain with a real price, learnt with gold, one worn, changed freely between organs and fixed when an organ begins; the doctrine chosen on the organs page before a run; the sixteen looks as a specimen collection with previews (none changes a fight). Fair play: the daily challenge, the Daily Outbreak and custom challenges are played with one standard kit and no doctrine (`STANDARD_KIT`, 66 ranks: 98% of organs won by the simulated players); Duels and Infect a Friend with no research, as before; One Body with the player's own, and says so.
8. **Done.** The end screens (`src/debrief.ts`): gold earned and in all, what is newly open or within reach in the laboratory, the node that did the most, the pathogen that cost the most health, and one research recommended from what really went wrong in that game; three actions first (what to play next, Research Laboratory, Infect a Friend) and the rest under More; the laboratory returns to the screen it was opened from; each research says whether it works at once or from the next organ.
9. **Done.** Performance, migration, fairness and visual regression: 60 frames a second at the brief's five window sizes, at every game speed, with everything researched and with 134 pathogens on the map; the laboratory's ten pages clean in 210 layout checks; the old-save check run again on the final code; an independent review whose eight findings were all acted on, each fix with a test that fails without it; the development tools absent from the production bundle. Record and pictures: `docs/qa/2026-12-22-immune-evolution/`. A late correction keeps the end plate below the top bar and its actions and "More" in sight at its foot (nine end screens at five sizes, 45 checks, clean). 774 tests pass (56 files, 8 skipped).

- 2026-12-20 Overhaul phase 1 done: the living title page (titleScene.ts: beating inked heart, arteries with red cells, pathogens met by white cells, ECG, pointer lean, faster beat over Infect, still with reduced motion), the title's logo, Continue card, Defend and Infect choices, the Infect page and the shelf of icons. Next: phase 2 (HUD, slim collapsible panel, ability bar, radial build menu, tower card).
- 2026-12-20 Overhaul phase 2 done: top bar (organ picture, wave track to the boss, next wave's pathogens), folding side panel with Start wave on the map, ability bar under the map with Fever, build ring with reach and combination previews. Next: phase 3 (living battlefield, organ health states, combat feedback, combination moments, activation and storm).
- 2026-12-20 Overhaul phase 3 done: first-discovery card and the combinations collection (saved), the storm's banner line from its real numbers, slow-mo and crimson pulse entering a storm, the activation meter's five tones. Health states, the failing organ, combat feedback and fever heat already existed. Next: phase 4 (the heart's 10 teaching waves, progressive disclosure, tutorial apart from the campaign, unlock schedule, rebalance).
- 2026-12-20 Overhaul phase 4 done: the heart as ten teaching waves with progressive disclosure (fever at 8, activation at 9, advanced kinds after the heart), modes opening at heart waves 2 and 3, the menu's tutorial as a practice apart from the career, friendly role names. Next: phase 5 (wave, victory and defeat screens; defeat advice from real data; sound; Music/SFX/Ambient volumes).
- 2026-12-20 Overhaul phase 5 done: defeat recommendations from the game's own data, the next wave on the wave-cleared card, the heart's first-clear 'Now open', Music/Sound effects/Ambience sliders and an ambient blood-flow bed, the heart's notes for ten waves. Next: phase 6 (mobile and accessibility, Low/Medium/High quality, performance, full QA with screenshots).
- 2026-12-20 Overhaul phase 6 done (the last): the title scene follows Graphics quality, a slow device is offered a lower one, performance measured, an accessibility audit, a QA pass with screenshots (docs/qa/2026-12-20). The six-phase overhaul is complete; nothing of it is deployed yet.
- 2026-12-20 The stomach redrawn to be more anatomically accurate (drawn from the front, not mirrored; the omenta, arteries and duodenal bulb). Not deployed.
- 2026-12-20 Main menu button in the in-game menu (the game held for Continue), neutrophil 23 → 30 energy, a placed IgG shows its target's picture and name (between waves and during them). Not deployed.
- 2026-12-20 Fix: in Duels' attack mode the side panel (mutation, Launch) is never folded away. Not deployed.
- 2026-12-21 The battlefield and full-window overhaul done (second brief): full-window layout with a folding panel, per-organ tissue, larger organ, vessels and pathogens, kill causes and named kill runs, Graphics Automatic and Ultra. Committed locally; not pushed, not deployed.
- 2026-12-21 Released on the owner's say-so: main pushed and the game deployed to the live site (gh-pages built from 19f470b); the live files match the local build, and a first game was played on the live site with real clicks. Everything above it was already live (the build of 41436a8, deployed 2026-12-20).
- 2026-12-22 Immune Evolution Update, phases 1 and 2 done: the audit, the baseline pictures and economy figures; named tower evolution (three titles and three structurally different forms a kind, the evolution moment, the preview in a node's panel, forms found into the Field Guide, veteran marks). Committed locally; not pushed, not deployed. Next: phase 3 (enemy personality).
- 2026-12-22 Immune Evolution Update, phase 3 done: the pathogens' characters (families, poses, reactions, formations, a tank's coat, crowd bars, deaths by family, nineteen boss titles with entrances and downfalls). Drawing only. Committed locally; not pushed, not deployed. Next: phase 4 (combat feedback).
- 2026-12-22 Immune Evolution Update, phase 4 done: combat feedback (hit weights, wind-up, top forms' strike marks, the cells' manner, four feats from real kills with a Field Guide list, kill-run tiers set from measured density). Drawing only. Committed locally; not pushed, not deployed. Next: phase 5 (the laboratory's interface and the save's migration).
- 2026-12-22 Immune Evolution Update, phases 5 to 8 done: the Immune Research Laboratory in place of the shop (a hall, five research departments as inked trees, 17 new researches beside the 23 kept, one currency, the same save), ten doctrines with a loadout before a run, the looks as a specimen collection, one standard kit for the shared challenges, and end screens that say what was earned, what it can buy and what to research for the weakness the game really showed. Committed locally; not pushed, not deployed. Next: phase 9 (performance, migration, fairness, the record).
- 2026-12-22 Immune Evolution Update, phase 9 done (the last): speed measured at five window sizes, four game speeds, full research and a crowd of 134 (60 frames a second throughout); the laboratory's layout audited in 210 checks; the old-save check run again; an independent review's eight findings all acted on; development tools absent from the production bundle; the QA record with pictures and the simulations' own tables (docs/qa/2026-12-22-immune-evolution). The update's nine phases are complete; nothing of it is pushed or deployed.
- 2026-12-22 Immune Evolution Update, a late correction to the end screens: the end plate ran under the top bar once the debrief made it taller; it now keeps below the bar, and its three actions and "More" share one foot kept in sight. Nine end screens checked at five sizes with real clicks (45 checks, clean), the end pictures taken again, the suite and the production bundle run again. Committed locally; not pushed, not deployed.
- 2026-12-22 Released on the owner's say-so: main pushed (ef28ce6) and the game deployed to the live site (gh-pages built from ef28ce6); the deploy's test run passed (774 tests) and all 13 files the live site serves match the local build. The live site was not played in a browser after the deploy.
- 2026-12-23 The live site played in a browser with real clicks, on an empty profile: a first game on the heart, the laboratory, a purchase, a doctrine and a hand-back on a test save, and an end screen clean at the five window sizes; the offline service worker in charge of the page; no console error.
- 2026-12-23 After the release, the deploy script corrected (committed, not deployed): it makes its commit straight from dist/ with no temporary worktree or branch, uploads over HTTP/1.1 with a large post buffer, tries a failed upload again, says NOT DEPLOYED when every try fails, and does not publish a build with no index.html; tests/deployScript.test.ts runs it in a sandbox.
- 2026-12-23 After the release, the records of health lost corrected (committed, not deployed): they keep what the organ lost, so an end screen no longer says that breaches took more health than the organ had (seen on the live site: "12 of the 23 health lost" on a spleen with 22); tests/breachTally.test.ts. 787 tests pass.
- 2026-12-23 The two corrections released on the owner's say-so: main pushed (8418dd7) and the game deployed by the new script at its first try (gh-pages built from 8418dd7; 787 tests in its own run; nothing left behind); all 13 files the live site serves match the build; the live site played with real clicks, its end screen reading "11 of the 22 health lost to breaches" for the spleen left to fall.

## Version 1.0 release candidate (2026-12-23)

The 16-phase final polish (v1.0.0-rc.1) is planned and tracked in RELEASE_CHECKLIST.md. Phase 1 (one Daily
Outbreak; One Body, One Life and Make a Challenge retired) is done; the rest follows that file's order.

State on 2026-12-23: every phase has been worked through and recorded there, with what was left undone on purpose
(infection-based dailies, new combat and enemy animation, pacing, end-screen music) and what was never tested
(other browsers, real phones, itch.io itself, the sounds by ear). What remains is the owner's: listen and play,
try Safari and Firefox, then say whether to push, deploy and upload. `npm run itch` makes the ZIP again at any time.

The harder game (2026-12-23, the owner's eleven points after rc.1) is built and recorded in RELEASE_CHECKLIST.md
under "The harder game", and was released that day (gh-pages 1f51e60). The route line's vessel names on forked organs are
fixed too. Next, if wanted: a playtest at the new pace.

The ranking (2026-12-24) is built, and released that day (gh-pages 0cbb9e4); see RELEASE_CHECKLIST.md, "The ranking". Next,
if wanted: tune the numbers from real play.

## The final refinement (2026-12-24)

Seven phases, each committed locally when its checks pass; results in RELEASE_CHECKLIST.md, "The final refinement".

1. Battlefield and screen use (done).
2. Combat readability: friend from foe at a glance (IgM against Staphylococcus first), elites and bosses, one mark
   for one thing, hits that land (done).
3. Tower evolution: form II a specialisation and form III a mastery for each of the seven kinds; a compact node card;
   balance measured before and after with the scripted players (done).
4. Faults: the practice kept apart from the campaign, Back and Escape by the way one came, polish on every screen (done).
5. Redundancy in menus, the top bar and panel, rules and code (done).
6. Every mode and window size tested; speed before and after (done).
7. Visual review, before and after (done).

Released to the game's own site on 2026-12-25 on the owner's say-so (gh-pages bd79b24, built from af1ae0c).

## Smartphones, and the five known faults (2026-12-25)

The five known faults of the live version are mended, and the game fits and runs on thirteen phone sizes, in Chrome and in
Apple's own engine on this Mac; see RELEASE_CHECKLIST.md, "Smartphones". Released to the game's own site on 2026-12-25 on
the owner's say-so (gh-pages c75e415, built from 7cca096). The owner tried it on a real phone that evening: it runs
well. The one small fault found on the way (three pages that stayed closed to a new player who loses in the very first wave)
is mended and released since (gh-pages d300d27, built from 2269292; RELEASE_CHECKLIST.md, "After the first game, whatever its
end"). Open, if wanted: the other kind of phone, Firefox and Samsung's browser.

## The legal notes and the itch.io package (2026-12-26)

Done: see RELEASE_CHECKLIST.md, "The legal notes, and a new itch.io package". Open, the owner's: the upload, with the AI
disclosure and the visibility chosen there; the package again with the page's address once it is known.

## The painted pictures (2026-12-26)

The owner's sprite atlas put in place of the drawings made in code (nodes, pathogens, bosses, two cells, organs); see
DEVELOPMENT_PROGRESS.md and RELEASE_CHECKLIST.md, "The painted pictures". The itch.io ZIP is rebuilt with them. Released to the game's own site the same day (gh-pages 6c75e8c).

## The harder early game (2026-12-26)

Built and tested, released to the game's own site on 2026-12-26 (gh-pages 8952d0b) and packed in the itch.io ZIP: see DEVELOPMENT_PROGRESS.md, "The harder early game".

## An IgG looks made for its bacterium (2026-12-26)

Built, tested and committed on 2026-12-26 (the bolder look asked for afterwards too), released the same day with the harder early game: see DEVELOPMENT_PROGRESS.md under the same heading. No picture file was added.

## The IgA slows less (2026-12-27)

Built, tested, committed and released on 2026-12-27: see DEVELOPMENT_PROGRESS.md under the same heading. The itch.io ZIP was made anew with it.

## Nodes anywhere along the vessels (2026-12-27)

Built, tested, committed and released on 2026-12-27: see DEVELOPMENT_PROGRESS.md under the same heading.

## Plainer placing, and what crowding costs shown on the map (2026-12-27)

Built, tested, committed and released on 2026-12-27: see DEVELOPMENT_PROGRESS.md under the same heading.

## A weaker Immune Net, dearer crowding, and every pathogen harming nodes (2026-12-27)

Built, tested, committed and released on 2026-12-27: see DEVELOPMENT_PROGRESS.md under the same heading.

## Nodes further apart, new hits, the gallbladder back, and a fall in Endless (2026-12-27)

Built, tested, committed and released on 2026-12-27: see DEVELOPMENT_PROGRESS.md under the same heading.

## Tougher viruses, harder early waves, easy feedback and the itch.io page kit (2026-12-27)

Built, tested, committed and released on 2026-12-27: see DEVELOPMENT_PROGRESS.md under the same heading.

## The polish pass: combat feel, a living battlefield, vessel inflammation (2026-12-27)

Built, tested, committed and released on 2026-12-27 (main eb4e96a, gh-pages bdfe570): see DEVELOPMENT_PROGRESS.md
under the same heading. Left for later, if wanted: the condition bands at 75/50/25 (it would change the rules stamp), a
check on a real phone and in Safari and Firefox, and the tones judged by ear.

## A weaker IgA and interferon, heavier wear from passing pathogens, two phone fixes (2026-12-28)

Built, tested, committed and released on 2026-12-28 (main 0c3047e, gh-pages 0ac1f61): see DEVELOPMENT_PROGRESS.md
under the same heading. The balance concerns were put to the owner, who decided the same day that the IgA stays at
4.2: all four numbers stand as asked (RELEASE_CHECKLIST.md, same heading). Left for later, if wanted: why the scripted
player loses the first endless stage with the research a career has at the eye and clears four stages with the
research it has at the knee (with the released numbers too; noticed in passing, not looked into); and a check on a
real phone and in Safari and Firefox.

## Less energy from kills, tougher bosses, harder first three organs, a pen over the painted sprites (2026-12-28)

Built, tested and committed on 2026-12-28, released on 2026-12-29 (main c69ff82, gh-pages dbb70a3): see
DEVELOPMENT_PROGRESS.md under the same heading. The numbers are as the owner asked (about 35% each). The balance
concern (RELEASE_CHECKLIST.md, same heading: no simulated player wins the heart on Normal with them; gentler steps
were measured for the choice) was put to the owner, who decided the same day to keep all three at 35%. Left for later,
if wanted: the owner's verdict on how the brushed sprites look; a check on a real phone and in Safari and Firefox.

## A pen over the organ paintings, the vessels drawn anew, and a restart in Endless assessed (2026-12-29)

Built, tested, committed and released on 2026-12-29 (main 306ef55, gh-pages 3c8828e), the commit and the release each
on the owner's word: see DEVELOPMENT_PROGRESS.md under the same heading. No rule changed. The restart in an endless
run was assessed here (the menu's "Restart this organ" ended the run and started at the heart) and, on the owner's
"Fix the restart", built the same day: the next section. Left for later, if wanted: the title page's own vessels in
the new drawing; what a looked-at vessel costs (its whole body is drawn on every frame, as before the change); a check
on a real phone and in Safari and Firefox.

## The menu's Restart in an endless run begins the organ again (2026-12-29)

Built and tested on 2026-12-29 on the owner's "Fix the restart", committed to main that day in one commit with the art
of the section above, and released that evening (main 306ef55, gh-pages 3c8828e), each on their word: see
DEVELOPMENT_PROGRESS.md under the same heading. In an endless run the menu's "Restart this organ" begins the stage in
play again and the run goes on; once a wave of the stage is cleared it counts as a fall where the run stands (paid, on
the board, ranked there if the run's first), and before that it costs nothing; it asks first, with the figures, and
with ending the run as a choice of its own on the same page. No rule or number of the fight changed, and nothing new
is stored. Every test passed (1536), and it was checked by real clicks on the dev server and on a production build, by
keyboard, and by touch at phone sizes in two engines. After the release it was checked again on the live site and on
the itch.io ZIP made anew, by clicks and by touch in both engines. Left for later, if wanted: a sentence on restarts
on the Endless page and in "How to play" (they say only that a fall begins the organ again); two things found in
passing that the release before had too (the menu's first page scrolls by 3 px in a wave on a phone 280 px high; the
menu's plate lies over a boss's introduction card that is open when the menu is opened); a check on a real phone and
in Safari and Firefox.

## The vessels spread over the battlefield, Infect a Friend held back, the skin's wounds move farther (2026-12-29)

Built and tested on 2026-12-29 and in the first hour of 2026-12-30 on the owner's two messages of that day (the
vessels' distribution and Infect a Friend; the skin's wounds); committed to main on 2026-12-30 and released that
morning (main a650c91, gh-pages 9764b84), each on the owner's word: see DEVELOPMENT_PROGRESS.md under the same
heading. Nine organs' vessels are laid out anew, each vessel turned as a whole with its own course, its length and its
outer stretch kept, so that less of each map is open ground (20.4% to 16.4% over the nine) and the bunched stretches
of the marrow, the lymph node and the skin are gone; the liver and the stomach are as released. A game saved on the
old maps is carried over. Infect a Friend is held back from production builds by one switch (src/flags.ts), with no
button left that leads nowhere, an old link answered on a page of its own and nothing stored touched. On the skin a
vessel's wounds change ends each time they open. The rules stamp is gaev5s. The whole suite passes (1592 tests; 8
skipped, the balance lab's). By the lab's 48 simulated careers the nine organs are as hard as they were within the
noise; the farther-moving wounds ease the skin for them (95% of first tries won for 90%), and the scripted Easy career
now wins the skin and all eleven organs. After the release it was checked again on the live site and on the itch.io
ZIP made anew, by touch in both engines: Infect a Friend held back, first visits on thirteen phone sizes, a game saved
on the old maps carried over (also in two browsers that came back from the release before), the skin's wounds before
two waves of one game against the game's own code, and play with the network cut. Found there and left as it is: at a
phone's size the word about a moved node is out of sight after Continue (it is a line in the panel, which a phone
keeps closed). Left for the owner to weigh: that line on a phone (showing it over the map as well would be a change to
the game: asked for the same day, see the next heading); whether the skin's old difficulty is wanted back with the new
wounds (a change to its numbers); a look at the new maps by hand; a check on a real phone and in Safari and Firefox.

## The word about a moved node, over the map as well (2026-12-30)

Asked for by the owner on 2026-12-30 with "Fix it", their answer to the question the morning's release had left with
them ("Show the moved-node note over the map on phones too?"); built and tested the same day: see
DEVELOPMENT_PROGRESS.md under the same heading. Measured first on the release: the game's word on a save carried over
was a line low in the side panel, sure to be seen in a large window alone (under a first-time tip's card in windows
768 and 720 px high and on an iPad on its side, out of sight on smaller tablets, on an upright one and wherever the
panel is closed). The word is now a note over the map as well (src/notices.ts, and two places in src/main.ts): shown
as the game's other passing notes are, once for each game that brings one, for as long as a wave's advice of as many
words (8.7 s for one moved node, 12 s at most), whatever the panel shows; it waits for a menu, the tutorial, a replay
and a boss's card, and goes when the wave starts. That is wider than the question: it shows in every layout, so a
large window says it twice for some nine seconds, over the map and in the panel, which is the owner's to weigh. Where
it lies is left to what already places notes. In the stacked layout, where a note and a first-time tip both stand at
the foot of the map, the tip now waits for the word. No rule, map, number, save or stored key is touched, and the
rules stamp stays gaev5s. Tests written first (17, new, in tests/notices.test.ts); the whole suite passes (1609 tests;
8 skipped, the balance lab's). Looked at on a production build of the final code, by touch and mouse in Chrome and in
Apple's engine (a WKWebView): thirteen phone sizes in both engines, eleven window and tablet sizes in Chrome and five
in Apple's engine, the longest wording, a boss's card, the menu, and a tip beside the word. Committed to main on
2026-12-30 and released on 2026-12-31 (main ba8a10c, gh-pages 235684e), each on the owner's word; the Mac slept
through the night between that word and the release. After the release it was checked again on the live site and on
the itch.io ZIP made anew, by touch and mouse in both engines: the thirteen phone sizes, the window and tablet sizes,
the longest wording, a boss's card, the menu, a tip beside the word, two browsers that came back from the release
before, and play with the network cut. Noticed and left as it is, for the owner to weigh: at four of the thirteen
phone sizes in the test Chrome (four of the five with a notch) the word lies partly over the organ's painting, clear
of every node and place to build, by the phone's rule for every note; before the release the records named one of
them. Not tested: a real phone or tablet, Safari and Firefox themselves, a screen reader.

## The tutorial apart from the campaign: twelve lessons, and a place of its own on the menu (2026-12-31)

Asked for by the owner on 2026-12-31 at 18:28 ("make the tutorial separate from the actual game, give it a spot on the
menu and highlight it until a player has completed it once, keep it very easy with waves of no more than 1-3 pathogens
at a time explaining each node and each combo once"); built and tested that evening and on 2027-01-01: see
DEVELOPMENT_PROGRESS.md under the same heading. Until now the tutorial was the heart's own first wave with the coach's
cards over it: it opened a first career, and showed one of the seven kinds of lymph node and none of the five
combinations. It is now twelve lessons of its own (src/lessons.ts, new; the coach in src/tutorial.ts written anew):
one for each kind of node and one for each combination, each once, a combination only after the nodes it is made of.
Each lesson is a one-wave game on the heart's map with two or three pathogens, staph or viruses, at 15% to 100% of
their health on Normal, and the player does the one thing it teaches. It is played as a practice: nothing of it is
saved, recorded, paid or counted, and the player's own game comes back as it was. One thing is written to the career,
the lesson come to (`tutorialAt`) and, once the twelfth is behind the player, `tutorialDone`; a save without them
loads as not done. On the title the Tutorial is first on the shelf and, until it has been played to its end once, the
one thing the title points at, in the brass ring that marked Defend for a new player; the Defend page's button is gold
until then, with the lesson that is next under it. The campaign no longer opens on a guided wave. No rule, number, map
or stored key of the campaign is touched, and the rules stamp stays gaev5s. Calls made without asking, for the owner
to weigh: twelve lessons, and what is no lesson (the basophil, fever and antibiotics, the forms a node grows into, the
Infect side's combinations); "no more than 1-3 at a time" read as two or three in the whole wave; a lesson allows only
what it teaches; no skipping, only leaving, which keeps the place; an older save has not done the tutorial, so a
returning player sees the highlight too; the Tutorial takes Defend's ring. On 2027-01-01 a sheet of the thirteen phone
sizes side by side showed the note on a cell in hand over the coach's card at two of them (put right in
src/phoneNotes.ts), and an independent reading found three faults, each put right with a test first: on a phone Sound
and Full screen in a lesson's menu ended the tutorial; leaving after the last lesson was learned counted it as
skipped; a card of the game's left open hid the coach's next card. Tests written first, 75 new; the whole suite on the
final code: 1684 passed, 8 skipped, none failed, the type check clean. In the browser, on the final code: in Chrome,
awake, all 24 sizes were walked by touch and by mouse on the dev server (all twelve lessons at the 21 that have a
game, no error logged, and nothing flagged but the game's own); the odd paths, the keyboard alone, leave and come
back, an older save and the three fixes pass; a production build of it (main-0OTA0h7G.js) was walked at two sizes and
its title read at all 24; and in Apple's engine (a WKWebView, not Safari itself) the lessons were walked at four
sizes, the odd paths and the last card at one and the build's title at all 24, each as in Chrome. Noticed and left as
it is, for the owner to weigh: on the four smallest phone sizes a lesson's last card stands against the heart's right
side, over some beads of its ring; and the game's own, older than this change, which a lesson shows too (a name over
its cost in the panel on a 1280 x 720 touch tablet, the build ring's x over the one kind in an 860-wide window). Not
tested: a real phone or tablet, Safari and Firefox themselves, a screen reader, Apple's engine beyond the sizes named.
Committed to main and released on 2027-01-01 (main b3ccc6c, gh-pages 0eb381a), each on the owner's word. After the
release it was checked again on the live site and on the itch.io ZIP made anew, by touch and mouse in Chrome and in
Apple's engine, every page given the new build and no error from the game: the title at all 24 sizes in both (eight on
the shelf, the Tutorial pointed at); all twelve lessons on the site at 17 sizes in Chrome and four in Apple's engine,
and on the ZIP at four and two; first visits into the campaign at the thirteen phone sizes in both engines, and Infect
a Friend held back; three browsers that had the release before, given the new build by themselves with their saves and
games as they were and no coach's card in the campaign; two lessons and a first career's first wave with the network
cut. One thing noticed there, for the owner to weigh: on Normal the heart's first wave is lost by a player who builds
IgM and sends no cell (the simulation gives the same, and gave it before this change); until now the coach walked a
first career through that wave, and now the Tutorial is apart and only pointed at. Not tried on the release: a real
phone or tablet, Safari and Firefox themselves, a screen reader, the keyboard alone and the odd paths on the site, a
first wave fought to its end there.

## The sound: a voice for each organ, each combination and each boss (2027-01-01)

Asked for by the owner on 2027-01-01 at 19:56 ("improve the sound, make it more lively and give it personality that
attaches to different organs and different combos and bosses"); built, tested and measured that evening; committed to
main and released on 2027-01-02 (main 84a8f90, gh-pages 72aece1) on the owner's word ("deploy the new sounds"): see
DEVELOPMENT_PROGRESS.md under the same heading. Until now the game had one piece of music (the heart's, in three
moods), sounds at fixed pitches, one arrival, growl and fall for all nineteen bosses, one sound for each immune
combination (two of them faint), none for the infection's combinations, and everything from the middle. Now each of
the eleven organs has its own music (src/themes.ts, new: key, scale, metre, pace, instruments, drums, tune, level;
src/music.ts rewritten to play them, a change taken up on a beat), the heart's kept note for note with a tune added in
a wave; kills and fanfares are in the organ's key; what happens on the map is heard from its place, left to right, as
strong at the map's edge as in its middle (sixteen places either side, 32 nodes kept); each of the five immune
combinations and, for the first time, each of the infection's five has a figure of its own in the organ's key
(src/figures.ts, new); and each of the nineteen bosses has a call on its own horn and a family that dresses its
arrival, its turn to a second form and its fall, with the music taking up its drums and call. A fault is put right on
the way: a boss whose number had been heard before (a wave tried again, a new game) came in silent. An independent
read of the finished change (a second agent, which ran nothing) found two more, both confirmed and put right test
first: an Antiviral Cascade never got its count, and a sound placed to either side was 3 dB weaker than the same sound
in the middle; and four smaller matters, put right the same way. And following every source to its end in Apple's
engine, on which every browser of an iPhone or an iPad runs, showed that the slow oscillator wavering a sung, bowed or
blown note was never ended there (and so, presumably, kept for every such note as long as the page is open): it is now
stopped before the note it wavers (a test holds it), and every one ends. Nothing of the rules, the numbers, the maps
or the stored keys is touched, no sound file and no dependency is added to the game, and the sound takes nothing from
the seeded chance (rules stamp gaev5s). The levels were set by measurement in a local listening page that renders the
game's own modules: every organ within 0.9 dB of the heart in all three moods, the combinations within 7.1 dB of each
other where the released five spanned 12.8, the bosses' arrivals within 2.1 dB, and the busiest twelve seconds through
the game's limiter without a sample at full scale. It asks more of the audio than the released sound did (at most 30
to 44 sources at once in those twelve seconds where the released had 25). 105 new tests; the whole suite passes (1,789
passed, 8 skipped); in the real game on the dev server every organ's boss wave played its own music and its boss's
voice in Chrome and in Apple's engine (11 of 11 each, no error, every source followed to its end and none overdue),
and the tutorial's twelve lessons were walked with it, all five immune combinations going off in its fights. Nothing
was heard by ear in the making; asked whether the new sound needs changes once listened to, the owner answered on
2027-01-02: "It sounds right". After the release the site's 27 files were the trial build's of 2027-01-01, byte for
byte, and on the live site and on the itch.io ZIP made anew the tutorial's twelve lessons and the first boss wave of
three organs (the lungs, the bone marrow and the eye, from a stored game carried to the production build) were played
in Chrome and in Apple's engine: the audio running, no source past its time, no error from the game (which music and
which voice it was cannot be read on a production build); two browsers that had the release before were given the new
build by themselves eleven minutes after the deploy. Not tried: a real phone, Safari and Firefox themselves, anything
by ear on the release, and a long session on a phone.
