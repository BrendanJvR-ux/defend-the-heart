# Defend the Heart: v1.0.0-rc.1 release checklist

The working record of the final pre-publication pass (begun 2026-12-23). Local checkpoint before it: tag
`checkpoint/pre-rc1` (commit 58d11ff). Nothing here is pushed or deployed without the owner's say-so.

Marks: [x] done and checked as stated · [~] partly done (what is missing is said) · [ ] not done · [n/a] not applicable.

## Decisions

- **The unified Daily Outbreak is one organ a day**, built on the daily challenge's game (its twists, its once-a-day
  gold and streak), with the outbreak's name, page, score and UTC date. The old Daily Outbreak was a short One Body,
  One Life run, so it could not outlive that mode's removal.
- **Dates are UTC** (`today()` in src/daily.ts). A win is paid only for a date later than the last paid one, so the
  change from local dates cannot pay a day twice.
- **Removed modes in a save**: a One Body run under way is closed and paid for the organs it had cleared (the old
  formula); its saved organ and any custom challenge's saved game are dropped; the run records and old outbreak
  history stay in the save, unread (nothing a player earned is erased). Old `?run=` and `?custom=` links open the
  menu with a line saying the mode has been retired.
- **Infection-based daily scenarios**: not in rc.1 (see Outstanding). The infection game (Infect, Infect a Friend)
  is kept apart from the career and pays no gold; a paid daily on it would need a new reward path.
- **No fungi and no random critical hits exist in the game**; the brief's fungus and crit items are applied to what
  does exist (an aimed IgG hit is the game's decisive hit).

## Audit of 2026-12-23 (what already existed, and the gaps this pass works on)

| Phase | Already there | Gaps found |
|---|---|---|
| 1 Challenges | daily challenge; Daily Outbreak (a run); creator; One Body | remove creator and One Body; unify |
| 2 Menu | beating heart, cells in vessels, ECG, beat glow | daily seal; arrow-key navigation; spacing after removals |
| 3 Tutorial | per-vessel arrival tags, unguarded warning, skip | **wave hints name wrong vessels when vessels are shuffled** (`mixText` only swaps full names; heart wave 2 wrong in about 50% of games, wave 4 about 83%); no highlight of active vessels, no arrows, no "new vessel" mark; tips heart3/5/6 ignore what is built and affordable; build step can stall if Start is pressed first; howto.ts wave numbers stale; `extraNode` perk ignores the shuffle |
| 4 Evolution | 3 forms a family, distinct silhouettes, bloom and slip, sound | body does not grow by form; no contract-pulse-expand; level 3 slip names no improvement |
| 5 Combat | Y shots, trails, impacts, cell crawl and engulf, deaths by kind, combos, organ hit, critical state | ECG has no spike on a hit; decisive hit has no sound of its own |
| 6 Enemies | 8 movement personas, boss entrances, telegraphs, damage states | (cosmetic only: confirmed) |
| 7 Battlefield | outlines, shadows, vessel beat band, blood flow | selected node only darkens its range ring; quiet vessels not set back |
| 8 Pacing | first spawn 1.4 s after Start; waves 34 to 61 s | first evolution affordable before wave 1 but taught at wave 4 |
| 9 HUD | full top bar, prep roster, node popover with now and next | roster has no weaknesses |
| 10 Sound | all procedural; limiter; heartbeat and flow bed; music, effects, ambience sliders | no master volume; variation on 2 sounds only; no end-screen music; nothing suspends when hidden |
| 11 End screens | stars, bests, MVP by kills, combos, gold, advice | highest-damage node; new Field Guide entries |
| 12 Performance | fixed 1/60 step, frame clamp, caches, DPR caps, quality Auto to Low | hidden tab pauses only in combat |
| 13 Access | focus rings, rebindable keys, shapes and letters | "Full" motion cannot restore some CSS animation on a reduced-motion device |
| 14 Saves | versioned, unreadable saves kept aside, export and import, validation | no backup before a migration; player not told when storage fails or a save was unreadable |
| 16 Release | relative base, dev hooks guarded, no console output, no external requests | no loading screen; no version shown; service worker caches play3d as the start page; no zip |

- The rules stamp changed from `beg31k` to `1f7a2cr` when One Body, One Life's numbers left `CONFIG`. Replays
  recorded before version 1.0 still load and play, marked as recorded under earlier rules (as tests/phase7 checks).
  Nothing an ordinary game plays by changed in Phase 1.

## Phase 1: challenge system

- [x] Make a Challenge removed: the menu button, the title shelf's "Challenges", the creator page, custom challenge
  links, their code (src/social.ts is now only an organ's share text), tests and help text.
- [x] One Body, One Life removed: menu entries, the three run pages, src/rogue.ts (the run engine and its reward
  cards), `CONFIG.rogue`, the simulation's `rogue`/`finale`/`custom` flags, the end screens, help, styles, tests.
  No achievement, seal or honour depended on it (checked: none in progress.ts, mastery.ts, lab.ts).
- [x] Daily Outbreak unified (src/daily.ts): 8 named outbreaks (The Golden Invasion, The Silent Spread, The
  Resistant Strain, The Last Heartbeat, The Cytokine Storm, The Open Vessels, The Marrow Surge, The Old Guard);
  UTC days; a draw checked by `validDaily`, giving way to the next outbreak and at last to a safe one; a score
  (a win 1,000 plus up to 1,000 for health kept; a loss up to 900 for waves cleared); gold once a day; a streak.
  Two are new mechanics: the Golden Invasion's strain (every bacterium of the organ comes as Staph: `s.strain`)
  and the Cytokine Storm (activation hits harder, storms harm more often).
- [x] Daily Outbreak page: name, illustrated pathogen, organ, rating, special rule, reward, best score, time to the
  next, status with a wax seal (red while it waits, gold once contained), streak, the last 7 days.
- [x] The title's shelf has Daily Outbreak with the seal in place of Challenges; the Defend list has one daily entry.
- [x] Save migration (`retireOldModes` in src/career.ts), with a copy of the save kept first under
  `dth-career-before-1.0`: tests/daily.test.ts "Saves from before version 1.0" and the fixtures of tests/phase7.
- [x] Every outbreak measured with the standard kit (balance lab, `researchProbe.ts daily 3`: 3 simulated players
  on each of the 11 organs, 2026-12-23). Wins over all organs: Golden Invasion 82%, Silent Spread 79%, Resistant
  Strain 76%, Last Heartbeat 82%, Cytokine Storm 91%, Open Vessels 64% (it was 11% as "Bare vessels" and 18% with
  +180 energy; it now gives the price of the removed nodes), Marrow Surge 94%, Old Guard 97%. The three pairings no
  simulated player won are never drawn (`DAILY_BARRED`): Open Vessels on the liver and the knee, Resistant Strain
  on the skin. Simulated players are not people: no person has played these yet.
- [x] Checked in a browser (Browser pane, dev build, 2026-12-23): the title's red seal and its label; the page;
  today's outbreak (The Resistant Strain, the knee) started by a real click, resumed after a reload from Continue,
  its last wave won with the pathogens' health forced low by the dev hook; the end screen (gold seal, score 2000,
  +507 gold with a 4-day streak); the save (paid once, streak 4, best 2000, run closed); the gold seal and "Paid
  today" afterwards; a fixture save holding a One Body run opened with an old `?run=` link: gold 855 to 886, the
  notice shown once, `dth-career-before-1.0` written, the address cleaned, its liver game still there. No console
  error. Not checked: a second win the same day in the browser (covered by tests), midnight UTC rolling over live.

## Phase 2: main menu

- [x] The shelf in the brief's order: Daily Outbreak, Infect a Friend, Research lab, Atlas, Field Guide, Stats &
  Replays, Settings, How to play; Daily Outbreak has its own inked icon and the wax seal (red, gold once contained).
- [x] Arrow keys walk every menu (src/menuNav.ts, by geometry; tests/menuNav.test.ts). Tab, Enter and Escape as before.
- [x] Hover, keyboard focus and press states on the shelf and the Continue card (off with reduced motion).
- [x] Checked in the Browser pane with real key presses: focus walked down the title to the shelf and along it.
- Kept as it was: the heart and vessel composition, the living plate (beat, cells, ECG), the page transitions.

## Phase 3: tutorial and routes

- [x] Root cause of the observed bug: wave hints were hand-written with directions ("the left and the lower
  vessel", "from above") while each game shuffles its vessels; only whole vessel names were swapped. All 71 hints
  are now advice with no direction in them (37 rewritten), and the routes are written from the wave's own spawns
  (src/routes.ts): on the wave's card as it starts and in Info during the wave.
- [x] tests/waveRoutes.test.ts: no hint names a side or a vessel; for every organ, wave and 6 shuffles the route
  line names exactly the vessels the wave uses with the true counts; the heart's wave 2 over 40 shuffles.
- [x] On the map before a wave: red chevrons flow towards the organ along every active vessel (still with reduced
  motion), quiet vessels are washed back, and a vessel that was quiet the wave before carries a red NEW flag.
  The tags with kinds and counts were already there.
- [x] Tutorial: the build step no longer stalls when the wave is started first (it goes on to sending), and its
  text names the vessel from the map. The how-to's list of the heart's waves matches the real ten waves.
- [x] The stale "You won't see what is coming" tip and Info line are corrected (they contradicted the map's tags);
  the tip now shows only before a wave that really is hidden. A tip no longer sits over an organ's end screen.
- [x] Checked in the Browser pane: wave 2's card read "Staph ×10 up the left vessel and the lower vessel" with
  staph entering at those two mouths; wave 4's build phase showed chevrons on the two active vessels and NEW.
- [ ] Left: the free extra node of one research perk is placed by the unshuffled first wave (sim.ts, `extraNode`);
  tips for heart waves 3, 5 and 6 do not look at what is already built.

## Phase 4: tower evolution

- [x] Three sizes: the second form is drawn 15% larger than the first, the third 30% (src/evolveAnim.ts). Drawing
  only: site, reach, hit area and everything the simulation knows are unchanged.
- [x] Evolving: the node draws in, swells past its new size and settles (0.6 s of the 0.8 s moment; none with reduced
  motion), over the bloom, rings and stars that were already there; its new name rises with the one thing the form
  adds (the last form now says its gain too, then "Maximum Evolution"); the evolve sounds were already there.
- [x] Tests: tests/evolution.test.ts (sizes; contract before swell; settles; no jump between frames; the slip).
- [x] Seen in the Browser pane: forms 1, 2 and 3 side by side on the heart. Not watched frame by frame: the animation.

## Phase 5: combat impact

- [x] The ECG in the top bar jolts where the organ was hit and runs red while the hit is fresh (src/vitals.ts
  `ecgJolt`, src/ecg.ts; tests/vitals.test.ts).
- Already in the game before this pass, kept: projectiles by kind and form, impact weights (light to decisive),
  multi-kill tiers, death animations by kind, the critical-health state, screen shake behind a setting, all still
  with reduced motion. There are no random critical hits by design (an aimed IgG's hit is the "decisive" one).

## Phase 6: enemy personality

- Not changed in this pass. The cosmetic personality layer (src/personality.ts: idle motion, boss lore, tells) was
  already in; nothing was added. No fungi exist in the game.

## Phase 10: sound

- [x] Four volumes, each saved: Master (new), Music, Sound effects, Ambient (src/settings.ts, src/sound.ts).
- [x] A tab that is hidden makes no sound (the audio is suspended and comes back with the page).
- [x] More variation: organ hits, cell losses, jumps, knocks, placing, bursts and mast-cell blasts vary a little in
  pitch each time (kills and node fire already did). The limiter and the per-sound rate limits were already there.
- [ ] Not done: separate music for victory and defeat (they keep their stingers, then the calm theme).
- Not listened to by a person in this pass: only checked that the sliders exist, save and apply without error.

## Phase 11: victory and defeat

- [x] Added to the end screen: Highest damage (node, vessel, damage dealt), Largest combo, and New in the Field
  Guide (the entries first met in that game). Most effective, Most dangerous, the finding, the recommended research
  and "How it went" were already there (src/debrief.ts; tests/debrief.test.ts).
- [x] A daily's end has its own side-panel buttons; no One Body restriction remains anywhere.

## Phase 14: saves

- [x] A save about to be brought up to date for 1.0 is copied first (`dth-career-before-1.0`, once, never overwritten).
- [x] The player is told, once: when the browser is not keeping saves at all; when a save could not be written
  part-way through a visit; when the saved game could not be read (it is kept aside, never erased); when a retired
  mode's run was closed and paid; when a link to a retired mode was opened.
- Already there, kept: unreadable or newer saves copied to `dth-career-unreadable[-n]`; export and import as a code
  with validation (Settings → Back up or restore); every field of a save checked on reading.
- Tests: tests/daily.test.ts ("Saves from before version 1.0", "Saves: the player is told…"), tests/phase7 (saves
  of three earlier versions load and play on), tests/career.

## Phase 16: itch.io

- [x] `npm run itch` (scripts/itch.sh) builds the game alone and packs `release/defend-the-heart-v1.0.0-rc.1-itch.zip`:
  index.html at the root, relative paths, no 3D prototype page, no service worker, no development hook; it stops
  with a reason if any of those fails. `release/` is not part of the source (.gitignore). Trial build: 8 files,
  384 kB zipped, 1,096 kB unpacked.
- [x] A loading screen of the page's own (a beating heart and an ECG trace, inline, still with reduced motion), taken
  away when the game is up; it says so if the game does not arrive.
- [x] "Defend the Heart — v1.0.0-rc.1" in Settings → About; package.json carries the same version (tested).
- [x] The service worker keeps each page under its own address (the 3D page could become the offline start page
  before), clears only its own caches, and is not registered inside another site's frame or in the itch.io build.
- [x] Shared links can be given the page's public address at build time (`VITE_SITE_URL`): on itch.io the game runs
  in a frame at another address. A friend can always paste a link into Infect a Friend or Duels.

## Phase 7: battlefield

- [x] The node whose card is open wears a gilt dashed ring (it turns slowly; still with reduced motion), sized to
  its form. Seen in the Browser pane.
- [x] From phase 3: quiet vessels washed back, active ones carrying red chevrons, NEW flags.
- Not changed: unit sizes, outlines, shadows, vessel walls (the audit found them already distinct; nothing was
  enlarged in this pass).

## Phase 8: early game pacing

- Measured before changing anything (heart, Normal, speed ×1, one scripted run): the first pathogen appears 1.4 s
  after Start; waves 1 to 5 lasted 44, 43, 34, 46 and 61 s. Decision: no change. Each wave is under about a minute,
  speed ×2 and ×3 are one click away, and any change to the waves would change the rules stamp and every recorded
  replay. Not measured: a person's real time including building.

## Phase 9: HUD and sidebar

- [x] The side panel's "Next wave" list says what each coming pathogen is weak to, naming only nodes the player has
  met ("weak to IgG aimed at it", "weak to IgM, IgE, Interferon (IgG does little)"); nothing for a boss, nothing in
  a wave (src/vitalsPanel.ts `weakTo`; tests/livingVisuals.test.ts). Seen in the Browser pane.
- Already there, kept: which vessels a wave uses (phase 3), the selected node's card with now → next figures and a
  prominent Evolve button, and a disabled button saying why when clicked or tapped (its reason is its title).

## Phase 12: performance

- Already there, kept: Graphics Auto / Ultra / High / Medium / Low (drawing only: the simulation is a fixed 1/60 step
  and never reads them); a frame's time is capped at 0.1 s, so a tab switched back to does not jump; a wave pauses
  when the page is hidden (seen in this pass: the framed build paused itself in a background tab).
- New in this pass: no sound from a hidden page (phase 10).
- Measured in this pass (development build, Browser pane, Apple M2, 2048×1536 canvas, the eye's wave 9 with 13 nodes
  and 8 to 20 pathogens): 1.9 ms of script a frame on average, 3.1 ms at the 95th percentile, 300 frames. That is
  the game's own work only, not the browser's painting.
- NOT measured in this pass: the real frame rate. The pane draws a background page slowly and gave 2.8 frames a
  second for the same scene, which says nothing about the game. The last real measurements are those of 2026-12-20
  (docs/qa/2026-12-20-battlefield/README.md: 60 a second on this machine), made before this pass.

## Phase 13: sizes

- Checked by script in the Browser pane (development build), at each size: the title, the Daily Outbreak page,
  Settings, and the heart's wave 3 in its build phase. Looked for: any button, input or top-bar figure outside the
  window (unless inside a scrolling page), and page scroll bars. None found at 1280×720, 1366×768, 1440×900,
  1920×1080, 2560×1440, 3440×1440 (ultrawide), 960×540 (an itch.io frame), 1024×768 (tablet), 844×390 and 667×375
  (phones on their side). Looked at by eye: 1280×720, 3440×1440, 960×540, 844×390.
- Known: on screens 540 px high or less the panel's Mastery and Info buttons are 23 px high, and on phones the top
  bar's figures are 21 px high: small for a finger. Not changed then; mended on 2026-12-25 (see "Smartphones").
- Not checked: a real phone or tablet, portrait, Safari, Firefox.

## Phase 15: QA of 2026-12-23

Done in a real browser (the app's Browser pane, real clicks and key presses unless said):

1. Title: the shelf in its new order, the Daily's seal, arrow keys walking the buttons (development build).
2. Daily Outbreak: the page; today's outbreak started by a click, resumed after a reload, won (its last wave forced
   by the development hook), its end screen, the save paid once.
3. An old save with a One Body run, opened from an old link: paid once, told once, copy kept, address cleaned.
4. Heart wave 2: the card's route line and the mouths the staph came in by agree.
5. Wave 4's build phase: chevrons on the active vessels, a NEW flag, quiet vessels washed.
6. Evolve, by a real click: 35 energy taken, "Bastion · +10% damage" slip, the larger form, the gilt ring.
7. Next wave list with its "weak to" lines.
8. A lost heart (staged by the development hook, then left to play): the end screen with Most effective, Most
   dangerous, Highest damage, Largest combo, "New in the Field Guide: Staph colony", the advice, the buttons.
9. Settings: four volume sliders, the version line.
10. The ten window sizes of phase 13.
11. The itch.io ZIP, unpacked under /html/4821/dth/ and shown in a 960×540 frame of another page: loads, no file
    refused, no development hook, no service worker, no console output; the loading screen goes; the version line;
    a new game started by clicks (Defend → Start playing → Normal), the tutorial skipped, wave 1 started; the save
    written; the wave paused itself while the tab was in the background.

Covered by automated tests only, not seen in a browser: a second win on the same day paying nothing; the day's
roll-over at midnight UTC; the messages for storage that is unavailable, a save that failed and a save that could
not be read; the ECG's jolt; the evolve animation's frames; saves of three earlier versions loading.

Not tested at all: Safari, Firefox, Edge; a real phone or tablet; itch.io itself (nothing was uploaded); full
screen inside a frame (the button is there and the browser reports it allowed, but it was not pressed); the
sounds, by ear; a whole campaign played by a person on this build; the installed (offline) app after the service
worker change.

## Later phases

## Bugs found and fixed

- Daily game's heading read "Level 10 of 11 · Hard replay": it now reads "Daily Outbreak · <name> · standard research".
- The side panel at a daily's end offered "Next: The Eye" (the career's next organ): it now offers only the daily again.
- A day of the daily lost and never won was dropped from the save on loading (found by a new test): kept now.
- A tip card open when an organ ends stayed over the end plate: tips are no longer shown on an end screen.
- The heart's wave 2 (and 36 other hints) named vessels by hand while the game shuffles them: see phase 3.
- The tutorial's build step stalled if the wave was started first.
- The service worker stored every page it was asked for as the start page, so the 3D prototype page could become
  the offline game; and it deleted every cache on its origin, its own or not.
- The test run could end as failed with every test passed ("Timeout calling onTaskUpdate"): several long tests that
  never give way ran back to back in one worker for over a minute. It failed 4 runs of 4 on 2026-12-23; with a turn
  of the event loop after every test (tests/setup.ts) the next run was clean. One clean run: watch it. The deploy
  script runs the tests first, so this would have stopped a deploy.
- Known, left: `dth-storage-check`, a five-character key, is left in the browser's storage by the save check. (Known
  then and mended on 2026-12-25: the Continue card's difficulty pill for a daily played on Hard; the free node of the
  `extraNode` research, placed by the unshuffled first wave; the tips for the heart's waves 3, 5 and 6, which did not
  look at what is built. See "Phase 7" and "Smartphones".)


## Test results

- 2026-12-23, after phase 3: type check clean; 790 tests pass (59 files).
- 2026-12-23, after phases 4, 5, 10, 11, 14, 16: type check clean; 801 tests pass (60 files, 8 skipped: the balance
  lab's long runs). That run ended with a non-zero exit: one "Timeout calling onTaskUpdate" from a test worker while
  the machine was busy (a dev server and a browser open, 8 GB of memory); no test failed. To be run again quiet.
- 2026-12-23, three more runs, one of them quiet: 802 pass, the same time-out each time. Cause found and corrected
  (see Bugs).
- 2026-12-23, final: type check clean; 802 tests pass (60 files, 8 skipped); exit 0. `npm run build` and
  `npm run itch` both build.


## Outstanding and unverified

Not done from the brief:
- Phase 1: infection-based daily scenarios (the daily is defensive only in rc.1; Infect a Friend and Duels are as
  they were).
- Phase 5 and 6: no new projectile, death or enemy animation was added; what was there was judged enough.
- Phase 7: no unit was enlarged, no outline or shadow changed.
- Phase 8: no pacing change (measured, left).
- Phase 10: no separate victory or defeat music.
- Phase 12: no new performance setting (five existed); the frame rate was not measured again.
- Phase 13: small touch targets on short screens (mended on 2026-12-25, see "Smartphones").

For the owner before publishing on itch.io: see "Phase 15" for what was never tested.

## Released to the game's own site (2026-12-23)

On the owner's "Ship it": main pushed (37cbcb2, four commits, one at a time) and deployed by `npm run deploy`
(gh-pages 74e4ff9, built from 37cbcb2; its own test run passed, 802 tests, clean exit). All 13 files the live site
serves are byte for byte the local build's. Opened live: the title with the new shelf, "Defend the Heart —
v1.0.0-rc.1" and four volume sliders in Settings, no development hook, the loading screen gone. In a windowless
Chrome on an empty profile: the new service worker registered and in charge of the page, cache `dth-v2`, the start
page kept under its own address, no console error or warning. Not done: loading the live site with the network off;
playing a wave on the live site (the same code was played from the itch.io ZIP). Nothing was uploaded to itch.io.

## The harder game (2026-12-23, after rc.1 went live; released that day, see the next section)

The owner's eleven points, each as built. Rules stamp `vfmp7o` (`1f7a2cr` at rc.1): replays recorded before play
on, marked as recorded under earlier rules.

| Asked | Built |
|---|---|
| Fewer places for nodes | About a quarter fewer: one outer site a vessel (at 0.7 of the outer stretch; two before) and no spare site (`OUTER_SITES`, `makeSites`). Heart 19 sites (26 before), lungs 29 (40), liver 34 (48), kidney 29 (42), spleen 32 (48), marrow 32 (46), stomach 42 (58), lymph node 34 (51), skin 29 (42), knee 28 (41), eye 27 (39). A saved game with a node on a site that is gone: the node moves to the nearest free site on its vessel with its form and kills, or is paid back in full, and the player is told (`resumeGame`). Old replays drop such nodes and play on. |
| IgD's wider reach | 420 (300). |
| Every bacterium and virus splits | `CONFIG.splitting`: 12 s after entering, a bacterium or a virus not yet killed splits in two, once, sharing the health it has left half and half (two to stop, nothing made from nothing). E. coli keeps its own older rule (6 s, a whole daughter at half the mother's full health). Bosses and a hijacked white cell do not. The inspector shows "Divides in N s"; the how-to explains it. |
| No free white cells | `CONFIG.freeCells = 0`: none at a wave's start on any organ. Every cell is paid for as it goes. With none free and fewer nodes, a white cell is 25 energy (38). The immunocompromised patient's cost becomes "a white cell costs half as much again"; Glass Cannon's text loses the line; the tutorial, the how-to, the hints, the panel and the kidney's research text say what is true now. Duels keep their own rules (the scripted defender's one cell a wave, and only E. coli divides there): an attacker plans and pays against those. |
| Boss's bar out of the fight | In the full-window layout it is one slim line docked under the top bar, and the map is fitted below it for the whole of a boss's wave (`bossRoom`), so the map does not move when the boss comes or dies. |
| Dearer repairs | 85% of the node's price for a full repair (60%): still less than a new node (tested for every kind). |
| Bottom bar not over the fight | Vessels start 40 units below the map on every organ: the view now keeps that stretch, and a boss's radius, above the bar (`spillInset`, `mapSpill`). |
| Standard speed = the old double | `PACE = 2`: ×1 plays what ×2 played. Speeds are ×1, ×1.5, ×2 (the old ×2, ×3, ×4); the old ×3 step is gone. Replays play at the same pace. |
| Pseudomonas and E. coli | Pseudomonas is a slim cobalt-blue rod (36 by 9.5) in a blue-green pigment haze with one long whip; E. coli stays the plump green rod with flagella all round. They were teal and green, 68° of hue apart; now 116°. |
| Greyed nodes | Found: a node knocked out, trampled or seized in a wave was reset only as the next wave began, so it stood at 40% through the whole build though nothing was wrong with it (a reloaded save showed it normal). Now reset as the wave ends; a broken node stays out until repaired. If another case was meant, it has not been found. |
| Harder | See the measurements. |

### Balance, measured (scripted players, `tests/players.ts`; probes in `.claude/qa-harness/rc1/`)

- First values (five sites, no free cell, splits at 9 s and 4 s with a whole daughter each): Normal lost the heart
  at wave 4 with both scripted players. A daughter made from nothing doubles a wave: replaced by a shared split.
- A wall found on the way and removed: with a white cell at 38 the round-building career on Normal stuck at the
  liver after six tries. With it at 25 and viruses splitting at 12 s it wins on.
- Two organs eased so the career passes: the skin's pathogen health 0.78 → 0.66 (0.70 loses, 0.702 wins with 3
  health: a knife edge, so 0.62 to 0.66 was checked, all won with 20), the eye's 0.98 → 0.78 (no white cells come
  there, and its bacteria divide now).
- As it stands, the round-building player with the gold it earns: Easy 11 of 11 first try, 247 health kept.
  Normal 11 of 11 first try, 175 health kept (rc.1: 11 of 11; less kept on the liver 14 of 24, kidney 8 of 20,
  spleen 16 of 22, eye 4 of 22). Hard 3 organs, then stuck at the kidney (rc.1: 6, stuck at the stomach). Brutal 1
  organ (the heart, 10 health).
- The player who builds only for the wave it sees no longer wins the heart on Normal (falls at the boss, wave
  10); its tests now say so. The two "sensible player wins the heart" tests use the round-building player.
- Not measured: a person. The scripted players do not feel the doubled pace, which is the largest change for a
  hand on the mouse. Endless (three seeds): fell on stage 8 with 7 cleared.

### Checked

- Type check clean; 816 tests pass, exit 0 (one full run after the last change); `npm run build` builds.
- New: `tests/harder.test.ts` (14 tests; the site, greyed-node, fitting and tell-apart tests were watched failing
  first). Old-rule pins updated with the reason beside each.
- In the Browser pane, development build: the boss's bar docked and the map below it at 1024×768, 1280×720,
  1920×1080, 960×540 and 3440×1440; by script, the lowest point where a pathogen appears is above the bottom bar on
  all 11 organs at 1280×720 (619 against 640) and on three organs at the other sizes; Pseudomonas beside E. coli,
  drawn large and on the skin's map; no new console error.
- Not checked: the tutorial played through by hand with a paid white cell; a saved game from the live site opened
  on this build (the move of nodes is tested, not seen); phones; the sounds; frame rate.

### Found on the way, fixed after (the owner's word: "Fix the names")

- The wave card's route line says "up the vessel and the vessel" on every organ with forks (all but the heart):
  `vesselWords` in `src/routes.ts` looked a branch's name up among the trunks, and a started wave's pathogens are
  on their branches. A branch is now named by the vessel it belongs to, once ("up the left vessel and the lower
  vessel"). The earlier test read the wave before it started, so it never saw a branch; the new one reads a
  started wave on every organ and wave, and was watched failing. 817 tests pass, exit 0. Not looked at in the
  browser. Still live in rc.1 until this is shipped.

## The harder game released to the game's own site (2026-12-23)

- On the owner's "Ship it": main pushed (bca7e68 the harder game, f4d1ec5 the vessel names), then `npm run deploy`.
  Its own test run passed (817 tests, exit 0); gh-pages is 1f51e60, built from f4d1ec5.
- All 13 files the live site serves are byte for byte the local build's (checked by script after the deploy).
- Not done: the live site opened and played in a browser after this deploy (the service worker taking the new
  files over, a wave played); nothing uploaded to itch.io, whose ZIP is still rc.1's.

## The ranking (2026-12-24; released that day, see the next section)

The owner asked for a player ranking like a team game's matchmaking rating: wins earn, more effective attacks earn
more, losses cost. Their choices: kept on the device (no server), counting Duels, Infect a Friend, the Daily Outbreak
and endless runs, with effectiveness measured by damage done.

- **The rule** (`src/rating.ts`, pure): everyone starts at 1000. A match is against a rating; the expected result
  is the usual curve (400 points apart is ten to one). The match's score is 0.7 for a win plus 0.3 of how well it
  went (an attack: the share of the organ's health taken; a defence: the share kept), and the rating moves by 50
  times the score less the expectation. Between equals a clear win is +25 and a rout lost is -25; the worst win
  (+11) is still above the best loss (-11). A win is never under +1, a loss never under -1. Range 0 to 5000.
- **Opponents:** a friend's ranking travels in their infection link (an eighth field, written only when there is
  one; a link without it reads as before and counts as 1000). The computer in a duel is 900 + 40 an organ; a Daily
  Outbreak 900 to 1300 by its difficulty. An endless run is rated by the stages it cleared against the stage the
  ranking expects on that difficulty (at most 25 either way).
- **Counted once:** a friend's outbreak (by exchange and round), the result of an outbreak of the player's own when
  the reply link is opened, a duel code (by its text), the day's first Daily result. Duels against the computer
  and endless runs count every time. Not rated: the player's own link tried out, an endless run left before its
  first wave.
- **Ranks:** Student, Intern (900), Resident (1100), Registrar (1300), Fellow (1500), Consultant (1700), Professor
  (1900), Chief of Immunology (2100).
- **Where it shows:** a line on the end screen of every rated match ("Ranking 1039 +39 · Intern"), a card on the
  Infect page, and the card with the last eight matches at the top of Stats. Saved as `dth-rating-v1`.
- **Tests:** `tests/rating.test.ts` (12; written first and watched failing): win and loss signs for every pairing,
  the 25s, effectiveness, opponent strength, endless, ranks, once-only, the range, the save read back, the link.
  The type check passes; 829 tests pass with exit 0.
- **Seen in the Browser pane** (development build): a link from "Sam" rated 1400 opened, the heart held with 11 of
  20: "Ranking 1039 +39 · Intern" on the end screen and in the save; a rematch of it not rated again ("rated the
  first time you met it"); the reply link carrying 1039; the card on Stats; no console error.
- **Not checked:** the lines on a duel attack's, a Daily's and an endless run's end screens (wired the same way,
  not played); the result of one's own outbreak coming back; the card on the Infect page and at the top of Stats
  after it was moved there; phones. No balance pass on the numbers: they are first values.
- **Played to their end screens afterwards (2026-12-24, Browser pane, development build):** a Daily Outbreak lost
  ("Ranking 982 −18 · Intern"; started again and lost again: "The ranking took today's first result.", the
  rating unchanged); a duel attack on the heart that was held ("Ranking 951 −31 · Intern", attack 1 of 3); an
  endless run that fell on stage 1 ("Ranking 935 −16 · Intern"); the card on the Infect page. Found there and
  fixed: the Infect page's card listed every rated match (it was meant to show none; the list is on Stats).
  Still not played: a won duel, a won Daily, a duel defence against the computer, one's own outbreak's result.
- **A duel match is rated once (2026-12-24, the owner's word):** each attack of a best of three was rated on its
  own, so a match lost to the computer could cost about 90. Now the match is rated when it is decided: won or
  lost, with the mean of its attacks' effectiveness (`matchEff`). A match left before it is decided (another
  organ, a new match, another mode) counts as lost, with a notice; one against a defence that came as a code is
  rated once. Seen in the Browser pane: attack 1 held, no change ("The ranking moves when the match is
  decided…"); attack 2 held, the match lost 0–2: "Ranking 968 −32 · Intern", one rated match; a rematch left
  after one attack for another organ: 938 (−30), once. Not seen: the notice (added after), a match won, a code's
  match. Closing the game in the middle of a match costs nothing.
- **On the title screen (2026-12-24, the owner's word):** the foot line reads "2 of 11 organs defended · Normal ·
  Ranking 1000 · Intern"; the ranking is a link that opens Stats. Shown once Duels, Infect a Friend or the Daily
  is open, or a match has been rated. Seen in the Browser pane at the pane's size and at 1024×768: one line, no
  page scroll, the click opens Stats with the card. On a phone held sideways the foot line is hidden, as before,
  and the ranking with it.
- **Known limits:** with no server the number is the player's own (a save can be edited, and a link says what its
  sender's game says). A player on a copy of the game cached before this update cannot open a link that carries a
  ranking until their game updates ("damaged"). The backup code does not carry the ranking (nor the duel record).

## The ranking released to the game's own site (2026-12-24)

- On the owner's "Ship it": main pushed (225022d), then `npm run deploy`. Its own test run passed (829 tests,
  exit 0); gh-pages is 0cbb9e4, built from 225022d.
- All 13 files the live site serves are byte for byte the local build's (checked by script after the deploy).
- Not done: the live site opened and played in a browser after this deploy; nothing uploaded to itch.io.

## The ranking card's fix released (2026-12-24)

- On the owner's "Ship it": main pushed (a5897e4), then `npm run deploy`. Its own test run passed (829 tests,
  exit 0); gh-pages is 6d42c69, built from a5897e4. All 13 live files are byte for byte the local build's.
- Not done: the live site opened in a browser after this deploy; the fixed card looked at in a browser.

## The once-a-match duel rating released (2026-12-24)

- On the owner's "Ship it": main pushed (c51285c), then `npm run deploy`. Its own test run passed (830 tests,
  exit 0); gh-pages is ce81ce9, built from c51285c. All 13 live files are byte for byte the local build's.
- Not done: the live site opened and a duel played in a browser after this deploy.

## The title screen's ranking released (2026-12-24)

- On the owner's "Ship it": main pushed (e86b1ed), then `npm run deploy`. Its own test run passed (830 tests,
  exit 0); gh-pages is ba8c403, built from e86b1ed. All 13 live files are byte for byte the local build's.
- Not done: the live site opened in a browser after this deploy.

## The final refinement (2026-12-24 and 25; released on 2026-12-25, see its end)

The owner's brief in seven phases: battlefield and screen, combat readability, tower evolution, faults (the tutorial's
state, navigation, polish), redundancy, testing, a visual review. Each phase is committed locally as it is done.
Before anything was changed: 830 tests passed (150.7 s); pictures and measurements of the untouched build (420fbcc)
were taken in a headless Chrome at each size, to compare with.

### Phase 1: battlefield and screen use

- The canvas fills the window in every wide window. The panel is a card as tall as what it holds: open while
  building, folded by itself when a wave starts (a slim rail of cells and the immune meter stays), pinned open with
  the pin if wanted, or kept slim. Which of the three is remembered. `src/panelState.ts` decides; the page follows.
- Three layouts instead of a page of media queries (`layoutFor`): `shell` (laptops, desktops), `compact` (phones held
  sideways and every small wide window, such as itch.io's 640×480 and 960×540 frames) and `stacked` (upright and
  square windows). Below 900 wide or 560 high the figures are drawn up to 15% larger as well (`figureScale`).
- The panel says each thing once: Start wave, the wave with its make-up and what each pathogen is weak to (small
  pictures of the nodes, struck through where IgG does little), the node prices, the cells. The vitals card, the
  fever card, the boss card and the end-of-organ copy in the panel are gone; so are "Your attack" and "The defender"
  in an attack, whose controls (the next move, abilities, squads) now come first.
- Quieter ground: a wash of its own colour over the tissue's fine drawing, a paler clearing round the organ, deeper
  vessel walls with a paler lumen, the small bowel faded at the map's edge, the retina's vessels paler. The quiet
  vessels' wash before a wave now lies under the sites and the organ.
- White cells and mast cells are drawn 12% larger. No rule of the game changed: reach, speed, sizes for hits and the
  rules stamp (`vfmp7o`) are as they were.
- The view a wave will take is painted beforehand, so a wave's start no longer hitches: 67 ms for the longest frame
  on the heart at double density (97 ms before this phase, 173 ms at its worst during it).
- The lungs' breath is written by the lungs ("breath in 2", then INHALE), not in a panel that is folded in a wave.
- Words that still spoke of "the bar under the map" say where things are now.

Share of the canvas left uncovered in a wave, and the size the map is drawn at (before → after):

| Window | Uncovered in a wave | Map scale in a wave |
| --- | --- | --- |
| 1920×1080 | 91.1% → 91.8% | 0.685 → 0.794 (+16%) |
| 1440×900 | 90.3% → 91.5% | 0.560 → 0.656 (+17%) |
| 1366×768 | 88.4% → 89.7% | 0.460 → 0.550 (+20%) |
| 1280×720 | 87.4% → 89.4% | 0.424 → 0.512 (+21%) |
| 1024×768 | 87.7% → 90.1% | 0.460 → 0.464 (figures +12%) |
| 844×390 | 72.1% → 87.3% | 0.273 → 0.306 (+12%, figures +15%) |

Checked in the headless Chrome with real mouse events: the layout at those six sizes and at 800×600, 640×480,
960×540, 768×1024, 1000×1000 and 390×844 (the notice to turn the phone), building and in a wave, no control cut off
or covered and no console errors; the whole tutorial at 1366×768 and 844×390, its callout never over what it points
at; a boss's wave on both layouts; the largest text; clicks on sites and pathogens at 1920×1080, 1366×768, 1024×768
and 844×390 opening what is under the pointer (a click under an open notice goes to the notice); the attack planner
and an attack at two sizes; the end card on a phone. Tests: 848 pass, 8 skipped, exit 0; type check clean.
Not checked: a real phone or tablet, Safari, Firefox.

### Phase 2: combat readability and impact

- Friend from foe at a glance. Every node has an ivory rim (and its top form a gold halo), a clean outline and its
  letter; pathogens are deeper in colour with no rim. Staphylococcus is a burnt-orange bunch of nine cocci, IgM a gold
  node with its pentamer; H. pylori is moss green, Salmonella brown, the hijacker wine red, clots and decoy blebs have
  colours of their own. `tests/friendFoe.test.ts` measures the distances between them as they appear on the paper.
- Our cells wear one quiet mark, a pale blue wash with a fine edge, drawn under all of them.
- Bosses: one ring of thorns, which bristles as a move winds up. The auras round them are gone.
- Shots fly over the pathogens and each kind is its own: IgM a turning five-armed star, IgG a straight Y on a long
  line, IgA a tumbling pair with drops of mucus, IgE a harpoon on a jagged trail, complement three protein beads.
  They are drawn 35% larger, and larger again at the second and third forms.
- What is dangerous is announced: a pathogen draws out and buds before it splits; a jumping virus crouches inside a
  closing ring before it leaps; HIV's brackets close on the node it will seize, and the flesh-eating strep's on the one
  it will trample (`src/personality.ts` `omenOf`, `drawNodeThreats` in `src/draw.ts`). The two halves of a split are
  drawn apart and smaller, so two are seen where there are two.
- Fewer words and numbers on the map: a number only for a strong IgG match, no ticking number on bosses (they have a
  bar), "Seized" and "Trampled" instead of sentences, one word for a group of hidden pathogens, a node's health bar
  only below 95%. What the organ loses is written just above it as it is drawn (it used to land on the great vessels).
- The struck flash is a paler version of the pathogen's own ink for an instant, not a white shape.
- With reduced motion every sign stays and stands still; trails, turning and trembling are off.

No rule of the game changed (stamp `vfmp7o`); replays recorded before still play back exactly.

Speed, old and new build in turn, headless Chrome, 1440×900 at double density, last waves of the two most crowded
organs (two runs each): stomach 37 and 32 fps before, 36 and 44 after; liver 33 and 45 before, 37 and 42 after. No
slower, and still short of 60 at that density: see phase 6.

Checked in the headless Chrome: strips of every kind of shot, hit, death, split, leap, seizure, trampling, poisoning,
boss's wind-up, breach and wave's end; all forms and pathogens side by side, in colour and in grey; reduced motion; no
console errors. Tests: 864 pass, 8 skipped, exit 0; type check clean.
Not checked: how it reads to a person with colour blindness, beyond the grey pictures.

### Phase 3: tower evolution

Three forms a kind, as before; no new currency, branch or menu. What was missing was a reason to evolve: on the old
rules a third form was worth about half as much per unit of energy as a new node (now about four fifths), and a player
who evolved on purpose lost the heart on every difficulty. Now each form learns something of its own (`CONFIG.evolve`; words made from the same
numbers in `src/evolution.ts`):

| Kind | Second form | Third form |
| --- | --- | --- |
| IgM | Volley: every 3rd shot strikes 2 | Full volley: every 3rd shot strikes up to 4 |
| IgG | Zeroing in: +12% a hit in a row on one pathogen, up to 60% | Finishing shot: finishes what it is aimed at under a third of its health (a boss, a tenth) |
| IgA | Second strand: slows the nearest one too | Web: slows all close to its target |
| IgE | Burst: 30% of each hit on all close by; a wave longer | Blaze: twice as fast in its last wave; another wave longer |
| Interferon | Alarm: a virus it has touched never splits again | Cordon: holds each virus still 1.2 s as it enters (a boss 0.5 s) |
| Complement | Double bite: two marks a hit | Open pore: a full set of marks bleeds 3% of its full health a second (a boss 1%) |
| IgD | Held fire: no node in its reach wastes a shot | The beat: every 8 s all in its reach fire at once |

- The plain growth stays as it was (damage +10% and +20%, reach +10% at the third form), but for three: interferon slows
  viruses to 50% and 45% speed at its later forms (60% before), IgE lasts a wave longer with each, and an IgD's boost
  is 20, 20 and 25% (it was 20, 25 and 30%). An evolution costs by the node's own price: half of it, then a little more
  than its price again (IgM and IgE 35 and 85 as before, IgA 20 and 50), never above the old 35 and 85, so shared
  defences still build. Against that, each wave's pathogens are 5% tougher than the last instead of 4.5%.
- A slowed or held pathogen now splits later by as much as it is slowed. Its clock used to run on at full speed, so
  slowing one only gave it time to split, and one IgA more could make an overloaded defence worse.
- Every ability is drawn: chambers that light towards a volley whose stars fan out, a sight that closes and two strokes
  of the pen, strands and a web of silk, a ring of embers and tongues of flame in the last wave, posts shut round a held
  virus, a dark pore that bleeds, a gold ring that rolls out with the beat. All stand still with reduced motion.
- One card for a placed node (`src/nodeCard.ts`): name and form, damage, time between shots and reach, its trait and
  abilities, whom it fires at, then the next form with exactly what changes, from and to, and its price. It replaces the
  strip of forms, the four statistics and the aiming cards. In a wave it is a card to read, and stays true as the wave
  goes on. It no longer puts the keyboard on its first button, so Space cannot buy anything by accident.
- The Field Guide tells each ability once its form has been found; its older line on the look of a third form's strike
  is gone, the ability says it.

Balance, scripted players, old rules against new (probes in `.claude/qa-harness/rc1/`):

| | Old | New |
| --- | --- | --- |
| Damage over all eleven organs, % of their health, building wide: Normal, Hard | 1118, 1764 | 1063, 1765 |
| The same, evolving on purpose: Normal, Hard | 4207, 5504 | 1566, 2373 |
| Share of an overloaded wave destroyed per 100 energy, forms I / II / III: IgM | 3.2 / 2.2 / 1.4 | 2.9 / 2.8 / 2.4 |
| IgG on its target | 5.0 / 2.8 / 1.7 | 8.9 / 6.3 / 4.8 |
| IgA | 5.2 / 4.6 / 2.3 | 5.1 / 5.4 / 4.4 |
| IgE | 5.2 / 3.8 / 2.4 | 6.3 / 5.6 / 3.6 |
| Interferon | 2.8 / 2.7 / 2.0 | 2.2 / 2.6 / 2.0 |
| Complement | 4.7 / 3.8 / 1.9 | 4.2 / 4.5 / 4.3 |
| IgD | 4.6 / 3.7 / 2.7 | 3.7 / 3.4 / 3.6 |
| The 34 ready-made attacks on the computer's defence: won when played live, mean damage | 15, 79.9% | 15, 79.9% |

So building wide is as hard as it was, evolving is now a real second way to play and still the harder one, no kind
wins everywhere (IgG only on the one bacterium it is aimed at), and attacks on the computer are untouched (it never
evolves). A whole career, scripted: Easy 11 of 11 for both players; Normal 11 of 11 for the wide one; Hard stops at the
liver in one go and at the skin after retries, Brutal at the lungs.

Rules changed, so the stamp is `11p98km` (was `vfmp7o`): older replays still play and are marked as recorded under
earlier rules, as before. Older saves load; a node already at its second or third form has the new abilities at once.

Checked in the headless Chrome with real mouse events, no console errors: strips of every ability, with and without
reduced motion; four kinds evolving by their own button; the card of every kind at 1440×900 or 1024×768 and in two
columns at 844×390; in a wave, a press on a node opens its card and spends nothing.
Tests: 901 pass, 8 skipped, exit 0; type check clean (`tests/evolve.test.ts` and `tests/nodeCard.test.ts` are new).
Not checked: a person judging the new abilities by eye over whole campaigns.

### Phase 4: the practice, the way back, every screen

**The practice (“try 2 of 3” in the tutorial).** Cause: the tutorial started its heart with the campaign's own career,
so it showed that career's tries, gold and research, wrote its Field Guide and its play data, and left the heart's map
behind for a campaign on another organ. Now (`src/practice.ts`) the whole campaign (career, progress, game, map, the
wave to retry) is put aside when a practice begins and given back when it ends, however it ends: finished, skipped, left
by the menu, by Escape or by closing the page, since nothing is saved while it runs. It runs on an untouched career: no
tries, gold, research, achievements, statistics, daily reward or ranking, and the top bar and the pause plate leave out
what does not apply. The question “Leave the heart?” is asked only when there is something to lose (`somethingToLose`).

**The way back.** Back, Escape and a press on the shade round a page all go where the page was opened from
(`src/pageTrail.ts`), whatever page that was, with its scroll and with the focus on the button that led on. The Daily
Outbreak opened from the title goes back to the title, from Defend to Defend; the same for Infect a Friend, the Field
Guide, the Atlas, the laboratory, replays, Mastery, and whatever is opened from a plate over the game (the pause, an
organ's end) or from the panel. A question or a page about one link is never gone back to.

Faults of the released game found and mended on the way. Reproduced on the old build: after a duel on the campaign's
organ, Continue opened the duel instead of the campaign; the attack planner's “Another organ” did nothing; a campaign
went on with the heart's map after a practice; “Leave the heart?” was asked with nothing built once any research added
starting energy. Seen: “Stats & Replays” on the title led to the statistics only; the Infect page's NEW tags stood in
the plate's corner. Read in the code and not reproduced there: Menu, Defend, Continue in a wave went back to that wave's
build (a free retry); a wave in progress was lost to a duel; “Stay” after choosing a harder replay left that difficulty
on for the next organ started; a replay watched from the title left the game believing a game was on the screen.

**Every screen.**
- One foot to every page, always in view: Back, and beside it the one thing the page is for (on a phone the Daily's
  “Defend the bone marrow” was below the fold).
- Organs in two columns, the body beside the list, each organ one row with its harder replays, opening on the next organ
  to clear: one screen instead of about three.
- Settings: one line a setting, its explanation under its name. Organ choices the same two short lines wherever one is
  asked for. The Atlas's and the Field Guide's figure beside its text. One size of heading, one look of text field.
- Lists with nothing in them are left out instead of saying “None yet”. The title's last line says only what its Continue
  card has not.
- An organ's end fits its window: what the win paid on top stands beside the gold in words (it read “contract: +60 ·
  contract: +60”), the invitation to say a word is one line below the result instead of a box above it, and on a phone
  the four ways on take one row, so what the organ paid is in sight.
- The pause plate has Resume on a row of its own. A one-time tip waits while it stands (it used to climb onto it), and a
  wave's notes no longer stay over the card of an organ that has ended.
- The wave card: under “weak to” only the nodes a pathogen is weak to (a struck-through IgG stood in most rows, and long
  names broke over three lines). A bacterium no IgG can aim at yet is told once, with its button, instead of in a
  notice, a fold and a tip.
- The ring of kinds no longer puts the keyboard on its first kind when it is opened with the mouse, so Space cannot buy
  one by accident; opened by a key it still does. Whoever stands on a button of the panel stays on it when the panel is
  drawn again.
- The text size chosen in Settings holds on the title too.

No rule of the game changed: the stamp is `11p98km` as before.

Checked in the headless Chrome with real mouse and key events, no console errors: the practice begun over a campaign on
other organs, over a duel and after a defeat, finished, skipped, left and refreshed, the campaign the same to the last
value after each; every route in and out of the shared pages, from the title, from Defend and Infect, from the pause and
from both kinds of end; a friend's link opened, left, defended, lost and answered; eighteen pages at 1440×900, 1024×768 and
844×390; the largest text size in the menus, building and in a wave; the end cards at 1440×900 and 844×390.
Tests: 934 pass, 8 skipped, exit 0; type check clean (`tests/practice.test.ts`, `tests/pageTrail.test.ts`, `tests/navigation.test.ts` and
`tests/pages.test.ts` are new).
Not checked: a screen reader; a real phone.

### Phase 5: one place for each thing

**Screens and menus.** Defend and Infect stay the two ways to play, with one Daily Outbreak, one Infect a Friend and one
page for each subject; every shortcut opens the same page (`src/firstHour.ts` lists the modes once, for the title, the
mode pages and the game's own menu).
- The game's menu holds what belongs to the game in hand (back to it, retry the wave, restart the organ, the
  laboratory, the Field Guide, How to play, Settings, the way out); its copies of Defend, Infect, Atlas and Stats are
  gone, and three pause plates are one (`src/gameMenu.ts`).
- What each reference page is for: **the tutorial** is played; **How to play** has the rules in short sections that fold
  (half its former length; its copies of the Field Guide, the Atlas and the combinations are gone); **the Field Guide**
  has the pathogens and the defences, filled in as they are met; **the Atlas** has the organs: the anatomy, the seals
  and best runs (the Mastery page is part of it now, since it showed the same organ a second time).
- “Survive my outbreak” is gone: it was Infect a Friend under another name, by the same code.
- Statistics and replays stay one page with two parts; the laboratory is the only place that takes gold.
- Settings' “Experimental” is “Optional rules”: they are finished, off unless chosen, and say so.

**On the screen in a game.** The top bar keeps health, wave, energy, speed and pause. Gone from it, because the same
stood elsewhere or could not be used just then: gold, Restart, the cells waiting, the word “Stable”; the pictures of the
coming pathogens show there only where no panel lists them. The information drawer is gone (its three parts are on the
wave card, on the node's card and in the pause menu), and so are the panel's price list (building is by the site's ring or by picking
a kind up in the panel, each with its true price), “You have X energy” in the pop-ups, notes that repeated what the map had just
shown, the next wave on the card of the wave that ended, and the wave-end card's four ways of saying that nothing got
through. Three ways to start a wave, three to open a pathogen's card and two to pay for a cell are one each.
- A pathogen's card is half as long: what it is, its health, what it is weak to with the wave card's pictures, one line of
  figures, each of its tricks once.
- A tip goes as soon as it has been followed, and does not come if it already was.
- An attack's screens say infection, budget and squads once each; a squad's name stands on a line of its own and is no
  longer cut off, and on a phone the top bar with its Menu button is on the screen again.
- An upright window is one column at every width: the top bar, the map as wide as the window, the cells under it in a
  wave, then the panel. Above 980 px it used to be a third-sized map beside a mostly empty panel (map scale at
  1000 × 1000 0.333, now 0.486; at 1024 × 1366 0.345, now 0.498). Energy is told once there too, in the top bar, and the
  tray of cells comes with the wave, as in the full window.
- How many pathogens are left stands beside the wave's number at every width (it was hidden from 981 to 1320 px, where
  nothing else says it once the panel is folded).

**Buttons that answer.** What changes while a wave runs is patched in place instead of rebuilt (`src/morph.ts`, which the
attack's panel already used). A rebuilt button loses the click of whoever is pressing it: with a cell picked and the
panel open its list of vessels was rebuilt 13 times in 3 seconds, a pathogen's card 20 times. Of ten slow presses on the
card's × one was answered, on a node's card six; now ten of ten on both. In the released build the squares of the cells
were rebuilt 11 times in 3 seconds with a cell picked. The pathogen's card also stands still while the pointer is on it.
By the keyboard, the focus comes back to the Menu button, and to the list of places when the ring opened from it closes.

**Rules, kinds and rewards.** Every node, form, cell, pathogen, ability, currency, research item, mode and reward was gone
through and, where it could be, measured (scripted players and probes in `.claude/qa-harness/p5`). None is inferior to
another everywhere, and none does another's work, so **no number of the rules changed in this phase**; what was wrong
was words.

| | What it is for | Measured |
|---|---|---|
| IgM, Guardian | most damage a place can hold | share of a wave destroyed alone on a site, forms I/II/III: 69/87/100%, IgA 48/61/85, complement 48/55/86 |
| IgG, Hunter | one bacterium, chosen beforehand | twice the damage to it, half to the rest |
| IgA, Binder | most damage for its energy, and slows | leaving it out of an equal-cost defence: −5.7 points |
| IgE, Spark | a burst for a wave or two | alone 76% of a wave, spent after two; leaving it out −9.8 |
| Interferon, Watchfire | viruses: no copies, no splitting | leaving it out on the lungs −5 |
| Complement, Marker | makes the others' hits count for more | leaving it out −2.3 |
| IgD, Messenger | the nodes round it fire faster | leaving it out on the kidney −4 |
| White cell | all round, not where hijackers or HIV come | 11.3% of a wave's health per 100 energy on average |
| Neutrophil | tough bacteria, hijackers' waves | 6.0 on average, 16 on the kidney |
| Lymphocyte | viral bosses | 5.5; 10.2 to 13.6 on the lungs, liver and marrow |
| Basophil | bosses of the liver and the stomach | 3.3; 10 and 7.6 there |
| Mast cell | crowds | 6.6; 25.6 on the kidney |

Energy is for the organ being defended, gold for research between organs, stars and seals for the collections and the
helps they open, infection for one's own attacks, rating for playing against others: none buys what another buys.
All 35 pathogens have a trait of their own.

Words that were wrong and are right now: advice on two waves and three seals, HIV's tip, research that described earlier
rules, prices that left out the half-price first node, which pathogens come where, who can fight what.

**Code.**
- One way to keep and read what is stored on the device (`src/store.ts`): there were eleven, in five files.
- Written once instead of two or three times: the codes of shared links, counting words, lists in words, an organ's
  name, the dice of the drawings, the escaping of names, the IgG's look and its name, what cells do to a boss, the way
  back at the foot of a page, the list of modes.
- Out of the game: `src/labels.ts` (laid out vessel names the map no longer writes), about twenty functions nobody
  called, five scripted players that only the tests use (now in `tests/players.ts`), and the drawing of a 4000 × 2500
  paper for every organ that only the 3D prototype shows (now `src/three/paper.ts`; the game used to make and keep two).
- One listener for the page being hidden instead of three.
- `src/style.css`: 192 to 174 kB, 249 lines fewer: every rule that nothing on any page or in any state of the game can
  match (found by recording which rules matched while every screen was walked through in a browser, then reading the
  source for each that never did), the page for wide upright windows and its own folding of the panel, comments about
  layouts that are gone.
- The page is no longer read back as text on every frame to see whether the panel had changed (for a tutorial that was
  not running).
- `tests/redundancy.test.ts` (new) keeps it so: one place for each thing on the screen, one page for each subject, no helper written
  out twice, no module that only the tests use, storage reached in one place.

Kept on purpose: `src/net.ts` with `docs/MULTIPLAYER.md` (the pieces for live matches, used by tests only and not in the
build) and the 3D prototype (`play3d.html`, not linked from the game and left out of the itch.io build). Both are the
owner's to keep or drop. Rules that old saves and replays need stay: buying by the old operation, the *Glass Cannon* card's
missing white cell.

**Faults of the released game found on the way and mended.** Reproduced on the released build: a pathogen's card in a
wave was laid out below the window, so a press on a pathogen showed nothing; a press on a cell's square could be lost
(above). Reproduced on the working tree and the same
in the released code: Enter on a folded heading of the panel started the wave; the pause plate stood under a boss's
bar. Read in the code: Space on a focused button of the panel paused instead of pressing it; the aiming list offered
nine bacteria that never come; the discovery for HIV's second method could not be earned; one tip could never show.

Fifteen texts of the rules' tables changed and one unused field left them, no number (every value compared with phase
4's), so the stamp is `110g2cz` (was `11p98km`); replays recorded before still play, marked as recorded under earlier rules.

Checked in the headless Chrome with real mouse and key events, no console errors: every page and plate at 1440×900,
844×390 and upright; every room of the laboratory at two sizes; the whole tutorial at 1440×900 and 844×390; a practice
over a saved campaign, ended five ways, the campaign the same to the last value; every way in and out of the shared
pages with the focus where it was; the ring, a node's card and a pathogen's card at three sizes; an attack planned and
played at two sizes; the heart and the stomach won and lost at two sizes; three text sizes; fourteen window sizes from
640×480 to 1920×1080 and four upright ones; a build and a wave by the keyboard alone; the 3D prototype's page.
Tests: 1015 pass, 8 skipped, exit 0; type check clean (`tests/redundancy.test.ts`, `tests/aim.test.ts`, `tests/words.test.ts` and
`tests/store.test.ts` are new).
Not checked: a person new to the game reading its texts; a screen reader; a real phone.

### Phase 6: speed, and every way through the game

**Speed.** Measured in a windowless Chrome on an Apple M2 with its power connected and nothing else running, the released
build (420fbcc) and this one in turn. Every organ's last wave in full swing, 1440×900 at double density, 4 s each: **60
frames a second in all eleven, in both builds** (95% of the frames within 16.8 ms). What changed is the work behind each
frame, and with it what a slower machine has left:

| Work of the main thread a frame, ms | Released | Now |
|---|---|---|
| Eleven organs' last waves, 1440×900 ×2 | 4.0 to 5.4 | 3.2 to 4.3 |
| of that, styles and layout | 0.60 to 0.76 | 0.10 to 0.21 |
| Stomach, 1920×1080 ×2 | 4.98 | 3.90 |
| Knee, 1920×1080 ×2 | 5.29 | 4.36 |
| Stomach, 1920×1080 ×1 | 4.51 | 4.21 |
| Stomach, 1366×768 ×1 | 5.34 | 4.01 |
| Stomach, 844×390 ×3 | 4.29 | 4.04 |
| Title page, 1440×900 ×2 | 2.78 and 2.74 | 2.38 and 2.39 |

With the processor slowed four times, about a third more frames than the released build in the same crowded waves
(stomach at double density 3.3 and 4.0 against 4.2 and 5.4 a second; at single density 5.3 against 7.0; liver 8.6
against 11.3). The lower figures in phase 2 above were read with the Mac busy or on battery.

- The page is written to only where what it says has changed (`src/write.ts`, new). The released game wrote 18 things to
  it on every frame, this pass 16 until now; it is none while building or held still and about one every fourth frame
  in a wave.
- A wave's pathogens are inked in idle moments while the player builds, not in the wave's first seconds: on the liver
  158 pictures (334 ms) used to be made during the wave, now none. One store for all inked pictures instead of two, and
  a bacterium is kept in two sizes instead of about ten; close up they are as sharp as before.
- A dashed line that nobody saw was animated for ever in every game; style rules that made the browser look through the
  whole page at every change are plain classes on the body.
- Memory: five rounds of four waves, six pages and the title each: script memory 19 to 22 MB and level from the second
  round, the page's elements and listeners the same (5,700 and 570). Pictures 113 to 177 MB over seven organs in turn.
  One sound output, one drawing loop in the game, two timers, however often one goes in and out.

**Replays** say in the panel what they show: how far it is, how it ended, the highlights to jump to, and, for older
rules, that it may not play out the same (`src/watchPanel.ts`, new). Pause, speed and sound work with the player's own
keys. **Defending an outbreak** (a duel, a friend's): Start wave first, then one card with whose outbreak it is, what
comes up which vessel and when. **An organ's end**: the result and what comes next stand first, the numbers after, “How
it went” folded; the ways on are always in view. **A choice made on a page** (Settings, the Organs page, a code that
cannot be read) changes that page where it stands: scroll, typed text and the keyboard's focus stay.

**Faults of the released game found by these walks and mended.**
- After leaving the replay of a duel's attack or defence, the duel's own end card was replaced by the campaign's.
- After its own replay a lost organ failed a second time, and its card was missing for 2.2 s.
- In Settings every choice threw the page back to its top and the focus to its first button (816 px in the case seen).
- A code or link that could not be read was wiped from its box.
- With the title or a page open, Tab walked on into the game behind it, and Enter there could start a wave unseen; what a
  page covers is now closed to the keyboard and to a screen reader as it was to the pointer.
- In a replay the speed and sound keys did nothing and a pause key of the player's own was ignored; its list of
  highlights had lost its style.
- The laboratory's question before handing research back opened below the fold of its room; for one rank it read “all
  1 rank … they”.
- The campaign's last sentence, “Every organ is safe”, stood below the fold of the last card; the end plates' inner
  rule was broken along the foot.
- Wording: “The lung has failed”, “Calmed: … the node”, “Infected by A friend”, “1 white cell was still waiting: send
  them”, “Three organs cleared” whatever the number, “their pathogens” of one organ, “100% of the damage”; good news in
  the colour of harm; the Daily Outbreak's gold told twice on its card. (An organ inside a sentence is named by one
  function now, instead of in three ways.)

Faults of this pass's own phases found and mended here: a new boss's card under a small window's column; notes over the
wave's title; a tip half hidden under a boss's card; the wave's title over the pause plate; an empty strip under the map
at an organ's end in upright windows; on a phone, pages opened during a game covered by the column, a replay without its
Back, the reason a code was refused hidden under the page's foot.

**Checked in the running game** (the windowless Chrome, real mouse, key and touch events, no console errors):

| | How |
|---|---|
| Eleven organs | a campaign through all eleven at 1366×768: each lost once, tried again from its card, won, and gone on from by the card's own button; gold, tries, health and progress right each time; five of them again at 1366×768, 844×390 and 768×1024 after the cards changed |
| One organ by hand (build, evolve, sell, refund, aim, send cells, pause, speeds, keys) | 34 steps, all right, at 1920×1080, 1440×900, 1366×768, 1280×720, 1024×768, 844×390, 768×1024 and 1000×1000 |
| Touch alone | 23 steps, all right, at 844×390 and 1024×768; ten of ten moving pathogens answered a tap |
| 390×844 | the notice to turn the phone; nothing wider than the screen; turned, the game is there |
| Tutorial, new game, continue, refresh, save and load | the whole tutorial at 1366×768; the campaign the same after every excursion and refresh |
| Daily Outbreak | won at 1366×768 and 844×390, lost at 1440×900; gold once a day, ranking once, the campaign's tries untouched |
| Infect a Friend | the round trip between two players' storages at two sizes: plan, link, defence, revenge, the result home, counted once |
| Duels | an attack from planner to end card and its replay; a defence lost and gone back to from its replay |
| Endless | a stage won, the next begun, the run lost, the ranking |
| Third try lost | the run ends at the checkpoint, the gold goes, the research stays |
| Laboratory | research bought and kept over a refresh, felt in the next organ, a doctrine learnt, a department handed back |
| Settings | sixteen, every choice pressed; kept, shown and applied; four volumes; a key changed and reset |
| Replays | a game built by hand and lost plays back the same to the last value, from its card, from the list and after a refresh |
| The released game's own data | its save (nodes, forms, gold, research, settings, ranking) opens unchanged and plays on; its replay plays, marked as recorded under earlier rules; 343 of its links and codes on all eleven organs read the same |
| The production build | no development hooks in it; a new game by real clicks, a node, a wave, a refresh; with the network cut it opens and goes on |
| Every menu page | eighteen at 1366×768 and 844×390: nothing cut, overlapping or off the screen |

Not checked: full screen on a display (the windowless browser refuses it; only the button's logic was seen), sound by
ear, Safari, Firefox, Edge, a real phone, itch.io itself, a person playing at the new pace, a screen reader. A replay
with cells sent and the fever raised is covered by the tests only. No rule changed: stamp `110g2cz` as before.
Tests: 1088 pass, 8 skipped, exit 0; type check clean (`tests/write.test.ts`, `tests/inkAhead.test.ts`,
`tests/watchPanel.test.ts`, `tests/duelPanel.test.ts` and `tests/endCard.test.ts` are new).

### Phase 7: the pictures, before and after

The released build (420fbcc) and this one were photographed in the same sixteen scenes at 1440×900 and at 844×390, the
phone by touch: title, building, choosing a kind, a placed node, a node's three forms, a wave, a crowded late wave, a
boss, an organ won, an organ lost, the Daily Outbreak, Infect, planning an attack, attacking. Every pair was looked at,
and what was still weak was mended, each with a test first.

**Cards over the map stand beside what they are about.** A node's card, the list of kinds, the planner's pop-up, the
organ's card and the tutorial's callout were placed by four pieces of code of their own; they go by one now
(`placeCallout`, `layBeside`), measured over every site of all eleven organs:

| Hidden by the card | Before | Now |
|---|---|---|
| The organ, by a node's card (average), 1440×900 | 34% | 2% |
| The organ, by a node's card (average), 1024×768 | 64% | 7% |
| The node itself, by its own card, on a phone (all 335 sites) | at 255 | at 49 |
| The vessel being planned, by the planner's pop-up | 38 to 53% | 0 to 16% |
| The organ, by the planner's pop-up | 20 to 96% | none on a desktop |

By touch the list of kinds is one narrow column beside its site, with the reach it would have in sight; all seven kinds
show at once on tablets and on phones 340 px high or more.

**What is written on the map.** What a wave sends, an attack's plan and the bosses' tags are drawn in one pattern, their
figures at least 12 px high (11 on a phone), never over a site, a node or each other, and off the vessels (of 62 labels
at each of nine window sizes 3 to 26 lay on one, now none, 5 at the largest size on a phone). The words for a run of
kills stand beside it and never on a node (with every site filled 56% lay on a vessel, now 9%); the combo's count keeps
one free place through a wave; a boss's countdown goes under the pathogens, and the notes know where it is; an event's
tag stands beside its vessel; the count of those who got through fades with the trace of them. Nodes are drawn from the
top of the map down, what a node wears over all of them.

**Quieter waves.** What is new in the Field Guide is one line on the wave's card and on the organ's, the very last
blow's too, instead of four kinds of notes over the fight; the next wave's advice waits until the wave's card has gone;
a boss's coming is shown by its tag and its bar, and said in words only to a screen reader; “Burrowed across!” is said
once instead of five times. A tip on a phone hides an eighth of the organ at most (41% of the liver and 44% of the bone
marrow before).

**Panel and ring** offer only the kinds the organ allows (all seven were listed on the heart, where three can never be
built), and what cannot be paid is pale with its price in red; a planner's panel says what is left, the top bar what is
spent; a pathogen's card has a node's three figures.

**Ends and pages.** An end card's facts and boxes have its full width, no “was 0”, what the gold includes in plain words
and numbers kept with their words; the Daily Outbreak says once how today stands and fits a phone, 340 px of height
too; the gallbladder's count is one note on the liver.

**The title.** No artery runs behind the game's name in any window (it did in upright ones); the labels and the caption
stand clear of arteries, shadow, trace, buttons and each other at every size (on the smallest phones the caption is left
out: there is no clean paper for it); the NEW tag can be read on the Infect card.

Faults of the released game mended here: the title's last row was cut in upright windows (by 53 px at 768×1024, 66 at
1000×1000, 105 at 900×900); the Daily page's last paragraph and its buttons lay below the fold on a phone; the title's
Continue card named the career's difficulty for a game under way on another (a Daily Outbreak or an organ played again
on Hard said "Normal"). Of this pass's own earlier phases: on a phone a touch on a site could go on as a click into the
list that had just opened under the finger (8 of 29), and that list covered the site it was for on four of five; now
every one of 29 opens and stays.

**Speed**, measured as in phase 6, both builds in turn, twice, before this phase's last corrections: 60 frames a second
in both, 95% of the frames within 16.8 ms. The main thread's work a frame in the last waves of the liver, the stomach
and the knee: released 4.9 to 5.7 ms, now 3.9 to 4.7; building on the liver 4.4 to 4.7, now 3.8 to 3.9; on the title
2.9 to 3.1, now 2.4. The finished source was measured at the end of the night, when macOS held every program back (the
display asleep, Spotlight at work; a plain counting loop took several times as long as it should): in the same waves 41
to 47 frames a second released, 45 to 56 now. That run compares the two builds; it says nothing of a player's own.

Checked in the running game (no console errors): the scenes above; the tutorial start to finish by mouse at 1440×900 and
768×1024 and by touch at 844×390; every site of an organ touched; the cards at 1440×900, 1024×768 and 844×390; the title
at a dozen sizes; all eighteen menu pages at 1440×900, 844×390 and 844×340; the production build (a new game by real
clicks, a node, a wave, a refresh, then with the network cut); the itch.io build made and checked outside the project
(every path relative, no development hooks, no prototype page).
Not checked: as after phase 6 (full screen on a display, sound by ear, Safari, Firefox, Edge, a real phone, itch.io
itself, a person playing at the new pace, a screen reader, a person with colour blindness).
Known and left: on a phone a placed node's card still hides most of the organ and, at one site in seven (in the map's
middle), the node itself (mended later the same day, see "Smartphones").
No rule changed: stamp `110g2cz` as before. Tests: 1144 pass, 8 skipped, exit 0; type check clean (`tests/mapWords.test.ts`
is new, and `tests/fakePage.ts`, one page without a screen for every test that draws).

### Released to the game's own site (2026-12-25)

- On the owner's "Ship it": the seven commits pushed to main one at a time (53f877f to af1ae0c), then `npm run deploy`.
  Its own test run passed (1144 tests, 8 skipped, exit 0); gh-pages is bd79b24, built from af1ae0c. All 13 live files are
  byte for byte the local build's.
- Played on the live site in a headless Chrome with a profile of its own, by real mouse and touch events (one build site
  was opened from the panel's list by script), no console errors. A returning player: GitHub Pages lets a browser keep
  the page for ten minutes, so for that long after the deploy it still had the old version, which played on as before: a
  heart started, two nodes built, wave 1 won. With the browser's cache cleared by hand the new version came and opened
  that save as it was (wave 2, health 20 of 20, energy 220, six nodes with their kills); a node was built and wave 2 won.
  A replay of the old version plays, marked as recorded under earlier rules, and leaves the campaign alone. With the
  network cut the game opens and continues. The same save goes on by touch at 844×390, into wave 3. A first visit on
  empty storage: title, tutorial, skip. No test hook is on the page.
- Not seen: the new version coming by itself once the ten minutes are over (the cache was cleared instead of waiting).
- Not done: nothing uploaded to itch.io; the old package of 2026-12-23 is still in `release/`. Not checked: what the phases
  above list as not checked.

## Smartphones, and the five known faults (2026-12-25; released that day, see its end)

On the owner's word: "fix all 5 and made sure it fits and runs well in smartphone screens". No rule of the game changed
(stamp `110g2cz` as before), no picture was replaced, nothing was taken out.

### The five faults

| Fault of the live version | Now |
|---|---|
| The free IgM of the research "Starting node" went by the first wave as it is listed, not by this game's own, whose vessels are shuffled: in 440 games it stood beside a vessel nothing comes up in 45%, on the busiest entrance in 23% | On the busiest entrance in all 440; a saved game and a Daily Outbreak place it by their own shuffle. On the organs as they are listed, which the balance was measured on, it stands where it did |
| On a phone a placed node's card hid most of the organ and, at 49 of 335 sites, the node itself | A column at the side of the map away from the node: the node in sight at every site on every phone size, 1 to 26% of the organ hidden on average |
| On a phone a note could lie over a vessel's entrance or a build site for seconds | Every note has a place of its own clear of the entrances, the tags and the sites beside the vessels in play; where there is no room for all its words it is one line, which a touch opens |
| The "Fires at" buttons on a node's card were 25 px high | One line with two arrows of 42 by 38 px on a phone; 36 px on a tablet |
| The heart's tips before waves 3, 5 and 6 asked for what was already built | They look at what stands on the map, name the vessels of the wave to come, and stay away once it is done |

### It fits

Sizes: iPhone SE, 13 mini, 14, 16 Pro and 16 Pro Max, a small Android, a Galaxy S and a Pixel 8, held sideways, in the
browser with its bars and in full screen or from the home screen: thirteen windows from 640 by 280 to 956 by 390. Held
upright the game asks to be turned, as before; now what runs waits meanwhile.

- The column at the right: health, energy and wave known by their pictures, buttons 40 px high, the cells' squares
  sharing the height that is left, all clear of a notch or a camera hole. Sound and full screen are in the game's menu there.
- A card about one site stands at the side of the map away from it. Seven kinds of node that do not fit one above the
  other become tiles, two to a row; no name breaks or leaves its tile. A boss's card fits the lowest window. An end card
  stands beside the column, its ways on in one row at its foot.
- The pages: 40 px for the way back and the one thing a page is for, 36 for the rest; two columns for the organs; the
  laboratory's tree as rows where seven columns are too narrow for the longest name; larger text on a page only as far as
  there is room for it.
- Faults of the released game found on the way and mended: larger text put cards in the wrong place in every window; end
  cards ran under the column; an attack's figures lay over each other, and a launched attack's panel opened in its middle;
  the laboratory's panel hid the research on narrow phones and its names broke inside words; with the largest text the
  settings' own buttons hung out of the screen; a cell's description lay over the vessels it is about to be sent up; on a
  phone with a notch the panel lay over the column; the organ's card hid half the organ; a wave went on unseen under the
  notice to turn the phone.

### It runs

Released and new in turn, in the last waves, on this Mac (M2) with its processor slowed; work is per frame:

| Six times slower (Chrome, an iPhone 14's 844 by 340) | Frames a second | The page's work | The graphics' work |
|---|---|---|---|
| Bone marrow | 49, now 55 | -14% | -34% |
| Liver | 57, now 58 | -15% | -31% |
| Skin | 57, now 59 | -12% | -27% |
| Knee | 58, now 59 | -20% | -32% |
| Heart | 59, now 60 | -17% | -31% |
| Kidney | 59, now 60 | -16% | -32% |

- The jerk as a wave begins (four times slower): liver 342 ms, now 55; knee 124, now 56; heart 110, now 45. A boss's wave
  began with a repaint of the whole map; its picture is made beforehand.
- In Apple's own engine at full speed: 58 to 60 frames a second, now 60; the slowest frame as a wave begins 222 ms, now 47
  at most (liver).
- How: cells in the blood, health beads, stone walls, webs, stars and thorns are drawn as one shape a kind instead of one by
  one (in the marrow's last wave 1,055 fills and 1,032 strokes a frame, now 356 and 449); outlines that never change are
  kept; a label's place on the map is found at least four times quicker, and is the same place (tested). The pictures were
  laid beside the released ones: no difference to the eye.
- Graphics stands on Automatic for new players and for all who never changed a setting: it begins at High and steps down
  where drawing is slow. In the released game it was off by default, could not see a slow wave after smooth building, and
  repainted the map in the middle of the fight as it stepped down. It stays at High down to twelve times slower; at twenty
  it goes to Medium after 5 s and Low after 10. The living tissue is drawn at every quality. (The released game kept all
  settings together: whoever changed any of them there has High kept with it, chosen or not, and stays on High until they
  choose another in Settings.)
- Also mended: vessel outlines kept without end (about 250 for each second of a fight); the hidden pulse strip drawn sixty
  times a second on phones. Memory for pictures 28 MB on the title, 47 at most, level over many waves.

### An iPhone's and an Android's own ways

Guarded against by what the browsers document, not seen on a real phone:
- Sound was asked for only as a finger lands, which an iPhone does not count as consent: now also as it lifts, and again
  after a phone call.
- The screen goes dark after half a minute without a touch, a wave runs for up to two minutes: it is kept on while a wave or
  a replay runs, and only then (seen in Chrome: on, off when paused, on again, off at the end).
- Safari makes a sideways page's words larger by itself, magnifies the page at a small text field, gives a list to choose
  from 18 to 24 px of height (seen); a swipe down loads the page anew: all four are off or mended. The page is no longer
  pulled back under the keyboard while a name or a code is typed.
- iOS 15, where an iPhone 7 stays, lacks one drawing call the game uses (`roundRect`); with that call taken away the
  released game does not start (seen in Chrome). There is a stand-in for it now.
- Many newer Android phones show 90 or 120 pictures a second. At 120 the released game drew every one, twice the work of
  60: a phone now draws every other one, 60 and evenly (counted against a clock of that rate: 119 a second, now 60; the
  game's own pace is the same). At 60 and 90, and on computers, nothing changes. The title's heartbeat trace took a sample
  a picture, so there it ran twice as fast: it keeps its pace now.
- An Android browser set to darken light pages made the game's name pink on parchment and the cards black over a light map
  (seen in Chrome): the page now says it has its own colours, and stays as it is drawn (seen).
- The notice to turn the phone also says what to do if nothing turns: the phone's rotation lock. No page can undo that.

### Checked

- Type check clean; 1246 tests pass, 8 skipped, exit 0 (1144 before; tests/phonePages, phoneNotes, speed, sound, awake and
  freeNode are new, tests/phones.ts holds the sizes). Each of the five faults has tests of its own, written first.
- By real touch events in a headless Chrome, all thirteen sizes: a first visit with the tutorial; building; every cell and
  its description; a wave; organs won and lost; an attack planned, launched and watched again; an outbreak held; Infect a
  Friend; endless; the Daily Outbreak; all thirty pages of the menu; every boss's card; a node's card at each of the 335
  sites. Building, a wave, an attack and the end cards with the largest text too; the pages with it on eight sizes. On
  five sizes 248 touches on notes: each did what the note is for, none went through to the map. No console errors.
- In Apple's own engine (the WebKit of macOS 26, a window of each of the seven sideways iPhone sizes): the pages, building,
  the cells, the end cards and an attack on all seven, the other ways to play on two, the largest text on two.
- The production build: no development hooks; a first visit played by touch in both engines; opened again with its server
  gone. In computer windows (1024, 1440 and 1920 wide) every card in place at every text size, the planner as it was.

**Not checked: a real phone, of either kind.** Chrome's phone sizes and Apple's engine on a Mac are not a phone: its heat,
its battery saver, its fingers, its silent switch and its real speed remain to be tried. Nor Firefox or Samsung's browser,
nor sound by ear. (The owner tried it on a real phone after the release: see below.)

Known and left: the heart's own lessons are shown whole while the player builds, and before wave 3 one lies over a site
in play on four of the thirteen sizes until "Got it"; on the lowest window (640 by 280) three boss cards scroll by 2 px;
a cell's description is one line with its name where no clear place is found for all its words (33 of 132 cases).

### Released to the game's own site (2026-12-25, late in the evening)

- On the owner's "Ship it": the two commits pushed to main one at a time (2bfe8d3 to 7cca096), then `npm run deploy`. Its
  own test run passed (1246 tests, 8 skipped, exit 0); gh-pages is c75e415, built from 7cca096. All 13 live files are byte
  for byte the local build's, and hold no development hooks.
- Before that the suite was run twice. The first run, on a Mac with 5% battery and other work beside it, had seven failures,
  every one a test out of time; the second, by itself, passed whole (1246, 102 s).
- Players coming back, seen on the live site in a headless Chrome: one with a phone's window (844×340) by touch, one with a
  computer's (1440×900) by mouse; each had begun a heart on the old version and played wave 1 there. For the ten minutes
  GitHub Pages lets a browser keep the page they were given the old version; after that the new one came by itself, nothing
  cleared (not seen at the last release). Both saves opened as they were (wave 2, health 14 of 20, energy 245, six nodes
  with their kills). By touch: a node's card beside the node, the two arrows of "Fires at", an IgM placed, wave 2 won. By
  mouse: wave 2 lost, its new node set on a vessel that did not need it.
- That loss was looked into: both saves fought on in the old and the new version's own code, once for every free site and
  once without a new node: 28 fights, each with the same end, health, energy, kills and number of steps in both versions,
  and the two seen on the live site among them.
- A replay recorded on the old version plays to the same end in the new one (health 0, energy 242).
- First visits by touch: an iPhone 14's and a Galaxy S's window in Chrome, an iPhone 14's and an iPhone SE's in Apple's own
  engine: a node placed, wave 1 running, no console errors.
- With the network cut (Chrome closed and started again on the same profile with the site's address unreachable) the game
  opens and a wave runs.
- On a real phone: tried by the owner on the live site that evening, "It runs well". Which phone it was, and whether the
  sound at the first tap, the screen staying on through a wave and the phone's warmth were looked at, was not said.
- Found on the way (it was so before this release, and is in it): a new player who loses the heart in the very first wave,
  with nothing cleared and no gold, finds the Atlas, the Field Guide and Stats & Replays still closed ("Play your first organ
  to open it"), though that game was recorded. Mended since: next section.
- Not done: nothing uploaded to itch.io; the old package of 2026-12-23 is still in `release/`. Not checked: Firefox,
  Samsung's browser, sound by ear.

## After the first game, whatever its end (2026-12-25; released that night, see its end)

The Atlas, the Field Guide and Stats & Replays are open from the first game on, also for a new player who loses the heart in
its very first wave. The title asked whether there was a career to keep (an organ cleared, a game under way, gold), and such a
loss leaves none; it now asks whether anything has been played (`hasPlayed`, src/firstHour.ts): any of those, or a game that
has ended, won or lost, or a replay kept. "Start playing" still goes by the career: it is offered after such a loss as before.
No rule of the game, no save and no figure changes. One thing follows from it: a player whose only game so far was a friend's
outbreak sees Infect a Friend marked "new" until its page is opened, as everyone else does.

Tested: a heart really played and lost in its first wave, before, during, after and read back from the save; a replay with
nothing else; that the title goes by it. Each was seen to fail with the old rule in place. 1249 tests pass, 8 skipped; type
check clean.

Seen in a headless Chrome on the production build, by touch in an iPhone 14's window and by mouse at 1440×900, beside the
released build, with real input and no node placed: after the loss the released build has the three pages closed, this one has
them open; each opens and comes back to the title, the lost game is in the replays, and they are open when the page is loaded
again; no console errors.

Released to the game's own site on 2026-12-25 on the owner's "Ship it": main pushed (2269292), then `npm run deploy`, whose own test
run passed (1249 tests, 8 skipped, exit 0); gh-pages is d300d27, built from 2269292. All 13 live files are byte for byte the
local build's. Seen on the live site, without console errors:

- New players who lose the first wave, by touch in an iPhone 14's window and by mouse at 1440×900, in Chrome and in Apple's
  own engine: the three pages are open, also after a reload.
- Two players (the same two windows, Chrome) who had lost it on the old version just before the deploy, the pages closed: for
  the ten minutes GitHub Pages lets a browser keep the page they were given the old version, after that the new one by
  itself, nothing cleared, with the pages open and that game's figures in them.
- Two saves of the version before the smartphone work (wave 2, health 14 of 20, energy 245, six nodes) open as they were, and
  their wave 2 runs.
- With the network cut (Chrome started again on the same profile with the site's address unreachable) the game opens and a
  wave runs; the one request that failed was the check's own, made to prove that nothing gets through.

Not checked for this change: a real phone, Firefox.

## The legal notes, and a new itch.io package (2026-12-26; not pushed, not deployed, not uploaded)

- [x] Settings, About says whose the game is (© 2026 BrendanJvR-ux, all rights reserved; the owner may want another name), that
  it collects no personal data and keeps progress in the browser, and that it is no medical advice and some effects flash.
- [x] A test keeps the privacy note true: no source file but the unused src/net.ts may send anything over the network.
- [x] `release/defend-the-heart-v1.0.0-rc.1-itch.zip` made anew: 8 files, 400 kB zipped, 1,128 kB unpacked.
- Checked: 1251 tests pass, 8 skipped; type check clean. The ZIP unpacked under /html/4821/dth/: the notes read on an iPhone 14's
  window and at 1440×900, a wave started by touch, the title shown in a 960×540 frame, no worker, no error of the game's.
- Not checked: itch.io itself; the flashes against the photosensitivity guidelines; the name against trademark registers.
- The owner's on itch.io: the AI disclosure (yes: the commits name Claude as co-author), and the visibility (Restricted for a
  closed beta). Once the page's address is known, `VITE_SITE_URL=<address> npm run itch` makes shared links lead to it.

## Files modified

(since 58d11ff; `git diff --stat 58d11ff` has the whole list)
New: src/daily.ts (rewritten), src/routes.ts, src/menuNav.ts, src/evolveAnim.ts, src/version.ts, scripts/itch.sh,
tests/release.test.ts, tests/waveRoutes.test.ts, tests/menuNav.test.ts, tests/setup.ts, RELEASE_CHECKLIST.md.
Removed: src/rogue.ts, tests/rogue.test.ts.
Changed most: src/main.ts, src/career.ts, src/sim.ts, src/config.ts (hints, `rogue` removed), src/draw.ts,
src/style.css, src/settings.ts, src/sound.ts, src/debrief.ts, src/vitalsPanel.ts, src/ecg.ts, src/vitals.ts,
src/notices.ts, src/tutorial.ts, src/howto.ts, src/social.ts, public/sw.js, index.html, vite.config.ts,
package.json, .gitignore.

## The painted pictures (2026-12-26; released the same day)

- [x] Type check and the whole suite: 1259 passed, 8 skipped (`tests/pictures.test.ts` is new; one more test since, passed with its file).
- [x] All eleven organs at rest and in a wave, 1440x900, beside the old game; title, Atlas, Field Guide with all 35 kinds,
  laboratory, a node's card, a boss wave, damaged organs, the clouded eye, reduced motion.
- [x] With the picture files refused: the old drawings stand in, and a wave runs.
- [x] Production build: a first visit played by touch at iPhone 14 size in Chrome and in Apple's engine, no errors; opens
  with the network cut after two visits. Thirty menu pages at two phone sizes: only the three small remarks of the old build.
- [x] Speed (Pixel 8 size, processor slowed four times, on battery): liver 59 against 57 frames a second, eye 60 against
  60; work a frame 12.3 against 13.6 ms and 7.3 against 7.8 ms. Canvas memory after four organs 43 MB against 77 MB
  (the loaded picture files themselves are not in that figure).
- [x] The itch.io ZIP rebuilt with the pictures (22 files, 1972 kB), unpacked and played by touch at iPhone 14 size in
  Chrome, no errors; opened in a 1280x720 frame on a page of another address.
- [x] Released to the game's own site (gh-pages 6c75e8c, built from aa1a326; 1260 tests passed in the deploy). All 27 live
  files are the build's; a first visit played there by touch at iPhone 14 size in Chrome and in Apple's engine, no errors.
- [x] The liver's green gallbladder painted out, released the same day (gh-pages 174e221, built from 6aca2fe; 1260 tests
  passed in the deploy). All 27 live files are the build's; a first visit played there in Apple's engine at iPhone 14 size,
  and in the itch.io ZIP, rebuilt with the new liver, in Chrome.
- [ ] Not tried: a real phone, Firefox, the other phone sizes, the ZIP on itch.io itself.

## The harder early game (2026-12-26)

- [x] Rules, balance and texts: DEVELOPMENT_PROGRESS.md, "The harder early game". Whole test suite and type check pass.
- [x] Looked at in Chrome (one computer window, three phone sizes): the capsule, the map's label, the wave's card, the heart's tip; no errors. The same walk in Apple's engine on one phone size ran without errors (pictures not looked at).
- [ ] Played by a person; the speed on a phone with many capsules on the map.
- [x] Committed on 2026-12-26.
- [x] Released on 2026-12-26 (main f1f58dc, gh-pages 8952d0b): all 27 live files the same as the build; a first game played on the live site by touch at one phone size in Chrome and in Apple's engine, no errors. The itch.io ZIP made anew, unpacked and played the same way in Chrome (nothing uploaded).

## An IgG looks made for its bacterium (2026-12-26)

- [x] Built, tested and looked at in Chrome and Apple's engine: DEVELOPMENT_PROGRESS.md, same heading.
- [x] Committed: the first, quieter look, then the bolder one the owner asked for.
- [x] Released on 2026-12-26, together with the harder early game.

## The IgA slows less (2026-12-27)

- [x] Rule, tests and the balance lab: DEVELOPMENT_PROGRESS.md, same heading.
- [x] Committed.
- [x] Released on 2026-12-27 (main 8f18b10, gh-pages 491535b): all 27 live files the same as the build; a first game started on the live site by touch at one phone size in Chrome and in Apple's engine, no errors. The itch.io ZIP made anew, unpacked and played the same way in Chrome (nothing uploaded).
- [ ] Played by a person.

## Nodes anywhere along the vessels (2026-12-27)

- [x] Rules, tests, balance lab, eight placing styles: DEVELOPMENT_PROGRESS.md, same heading.
- [x] Looked at in Chrome at computer size (preview in four colours, card, move, vessel card, tutorial, Field Guide, wave troubles) and by touch at five phone sizes; placing by touch in Apple's engine at one phone size.
- [x] On one phone size in Chrome: first game, duels both ways and their replay, Infect's planner, Daily Outbreak, endless, endings.
- [x] A save made by the released version opens whole and plays on. The production build plays by touch in both engines.
- [x] Whole suite: 1334 passed in the release's own run (before it, one had timed out under load and passed alone).
- [ ] Balance concerns to decide: few evolved nodes win most (81% of organs); the knee is harder than before (first try 53%, was 78%) and the stomach easier (57%, was 31%); the weakest simulated players still never pass the lungs on Normal.
- [x] Committed on 2026-12-27.
- [x] Released on 2026-12-27 (main f904fe0, gh-pages 5ba247a): all 27 live files the same as the build; a first game started on the live site by touch at one phone size in Chrome and in Apple's engine, no errors. The itch.io ZIP made anew, unpacked and played the same way in Chrome (nothing uploaded).
- [ ] Played by a person, on a real phone.

## Plainer placing, and what crowding costs shown on the map (2026-12-27)

- [x] Tests (1339 passed), looked at in Chrome at computer and phone size, placed by touch in two engines.
- [x] Committed and released on 2026-12-27 (main e435e66, gh-pages a3f2f4e): 1339 tests passed in the release's run, all 27 live files the same as the build; a first game started on the live site by touch at one phone size in Chrome and in Apple's engine, no errors. The itch.io ZIP made anew and played the same way in Chrome (nothing uploaded).
- [ ] Played by a person, on a real phone.

## A weaker Immune Net, dearer crowding, and every pathogen harming nodes (2026-12-27)

- [x] Tests (see DEVELOPMENT_PROGRESS.md), balance lab, looked at in Chrome.
- [x] Committed and released on 2026-12-27 (main 258687e, gh-pages d0b12a5): 1343 tests passed in the release's run, all 27 live files the same as the build; a first game started on the live site by touch at one phone size in Chrome and in Apple's engine, no errors. The itch.io ZIP made anew and played the same way in Chrome (nothing uploaded).
- [ ] Played by a person, on a real phone.

## Nodes further apart, new hits, the gallbladder back, and a fall in Endless (2026-12-27)

- [x] Every test passed (1353), types clean; an endless fall, hits in a played wave and placing by touch seen in headless Chrome, no errors.
- [x] Released on 2026-12-27 (main 3997f14, gh-pages 8c57754): 1353 tests passed in the release's run, all 27 live files the same as the build; a first game started on the live site by touch at one phone size in Chrome and in Apple's engine, no errors. The itch.io ZIP made anew and played the same way in Chrome (nothing uploaded).
- [ ] Not tested: a real phone, a person playing.

## Tougher viruses, harder early waves, easy feedback and the itch.io page kit (2026-12-27)

- [x] Every test passed (1357); the feedback step seen at desktop and phone size, no errors.
- [x] Committed and released on 2026-12-27 (main 2ab1ac5, gh-pages c4d4a69): 1357 tests passed in the release's run, all 27 live files the same as the build; a first game started on the live site by touch at one phone size in Chrome and in Apple's engine, no errors. The itch.io ZIP made anew and played the same way in Chrome (nothing uploaded; no page address in it yet).
- [ ] The itch.io page made and tried as a draft (owner).
- [ ] Played by a person, on a real phone.

## The polish pass: combat feel, a living battlefield, vessel inflammation (2026-12-27; released)

- [x] No rule changed: src/config.ts untouched, rules stamp 11hjva8; the same scripted games in 2ab1ac5 and in this tree come out the same, byte for byte.
- [x] Every test passed (1469), types clean.
- [x] The overcrowding sums in the running game: 20 scheduled with 0, 1, 4, 5, 8, 9, 12 nodes gave 20, 20, 20, 22, 22, 24, 24; the other vessel kept its 12; a fifth node placed and cancelled went 32, 34, 32.
- [x] An inflamed vessel through a save and a reload, and through a wave taken again: the same state, forecast and carry.
- [x] A Daily Outbreak, an attack and its replay, and a replay recorded by the released game: played, no errors.
- [x] The clock at each speed, paused and in a hidden tab; nothing of one map's fight left on the next; clicks reach pathogens, nodes and vessels at three window sizes.
- [x] Speed against the release, back to back: 60 fps on every organ's last wave and in a crowd of 133 in both; script 2.36 → 2.40 ms a frame (3.6 → 3.7 in the crowd); 50 fps in both at phone size with the processor slowed four times.
- [x] Phones by touch: every walk and 30 menu pages at four sizes in Chrome, one size in Apple's engine. Two findings, both in the released game too (a "new" badge taller than its button; 10.1 px letters on the smallest Android's title).
- [x] A production build (into a scratch folder; dist/ left alone): no development hook in it; a first game played by touch in Chrome and in Apple's engine, no errors.
- [ ] Not tested: a real phone, Safari and Firefox themselves, a person playing, the sounds by ear.
- [x] Committed on 2026-12-27 (1469 tests passed in the run just before it).
- [x] Released on 2026-12-27 (main eb4e96a, gh-pages bdfe570): 1469 tests passed in the release's run, all 27 live files the same as the build; a first game started on the live site by touch at one phone size in Chrome and in Apple's engine, and How to play's line and the Field Guide's table read there in Chrome, no errors. The itch.io ZIP made anew and tried the same ways (nothing uploaded; no page address in it yet).

## A weaker IgA and interferon, heavier wear from passing pathogens, two phone fixes (2026-12-28; released)

- [x] The numbers as asked: an IgA's hit 5.25 → 4.2, an interferon's burn 6 → 4.8 a second, a virus's drain on the nodes it passes 1 → 1.2 a second, every other pathogen's scrape 0.17 → 0.204. The kinds' own tricks and the reach are as they were. Rules stamp x1hcr8 (was 11hjva8).
- [x] The polish pass's two phone findings: the "new" tag stands in the line of its button's name, and the title's "the" is never under 10.5 px. No finding left at thirteen phone sizes in Chrome and four in Apple's engine, with ordinary and with the largest text; all 30 menu pages and the nine played walks at four sizes in Chrome.
- [x] Every test passed (1475), types clean. Seven balance guarantees re-stated to what is now measured, each with what it was (DEVELOPMENT_PROGRESS.md).
- [x] **Balance concerns, decided by the owner on 2026-12-28: the IgA stays at 4.2, so all four numbers stand as asked.** What was put to them: the game is harder throughout, as asked: about four simulated careers in ten finish on Normal (54% in the release), and a finished one takes 30 plays (22). Two things may be more than was meant. (1) A new player's first organ: on Normal the heart is won at the first try by 10% of the simulated careers (48%) and takes 3.2 tries on average, where the game ends a run after three; the scripted player loses its first run at every starting energy tried and wins the second. That comes of the weaker IgA and the heavier wear together: with either as it was, the heart is won at the first try by 40% or 52%. (2) On Easy, a player who never builds a combination is stopped at the kidney, even with the game's help; in the release that player won every organ. That is the IgA alone. The interferon's cut costs the simulated players nothing that can be measured. The recommendation was to keep the interferon's cut and the heavier wear as asked and to leave the IgA as it was (5.25), the one tested change that answers both: the heart is then won at the first try by 40% (2.4 tries) and the Easy player without combinations wins all eleven organs. The alternative offered, should the IgA's cut matter more than the wear's full fifth: wear a tenth heavier (1.1 and 0.187) brings the heart back as well (38%, 2.0 tries), but leaves Easy's kidney shut to that player and makes the eye the hardest organ (won at the first try by 17%, cleared by 74%). A tenth off the IgA in place of a fifth does not help (15%). All of this is simulated play (48 careers, eight tries an organ; one scripted player): a person on a fresh career's heart on Normal will tell more. Shown this, the owner answered "Keep 4.2": nothing was changed after the answer, and the seven guarantees stay as re-stated.
- [ ] Not tested: a real phone, Safari and Firefox themselves, a person playing, a virus's line in the inspector (1.2 a second) in a browser.
- [x] Released on 2026-12-28 (main 0c3047e, gh-pages 0ac1f61): 1475 tests passed in the release's run, all 27 live files the same as the build. On the live site by touch, in Chrome and in Apple's engine, no errors: a first game started at one phone size; at two (the smallest Android, the iPhone SE) the title's "the" drawn at 10.5 and 11.7 px, How to play saying of the interferon "the leading two lose 4.8 health a second", an IgA's card reading 4.2 damage, and "new" tags in the line of their buttons' names (a first visit shows no tag and offers no IgA before the heart's third wave: the check wrote the tags in as the game writes them, and marked the heart cleared in its own browser's save). How to play's line on inflammation and the Field Guide's table read there in Chrome. The itch.io ZIP made anew and tried the same ways (nothing uploaded; no page address in it yet).

## Less energy from kills, tougher bosses, harder first three organs, a pen over the painted sprites (2026-12-28; released 2026-12-29)

- [x] The numbers as asked, about 35% each: a kill pays 65% of its energy (every pathogen and boss, every mode; the energy stays whole, the rest waits for the next kill; every organ's kills pay 35% less in all, the heart's 633 → 411); every boss has 35% more health (staph colony 435 → 587, the Pandemic 900 → 1215); the pathogens of the heart, the lungs and the liver have 35% more health, in the career and in endless stages 1 to 3 (their bosses 35% once, not twice). Rules stamp ui8uy6 (was x1hcr8).
- [x] The painted sprites gone over in the game's pen when first drawn: a pen line in place of the pale edge, light hatching, a little less colour; nodes keep their ivory rim. The atlas files and the organ paintings untouched. Seen before and after in Chrome (cast, a fight at 1440×900 and at a phone's size, panel, Field Guide, title) and in Apple's engine at two phone sizes (a fight on the heart and on the liver): the same in both, no errors. In a wave played on the heart the energy stayed whole at every look, kills' rewards of 1 and 2 went up, and a virus's card read "+0.7 energy a kill". No cost to a frame that can be measured (the same game in turn with and without the pen, phone size, processor slowed four times: 5.0 → 5.2, 13.8 → 13.4, 15.5 → 14.5 ms).
- [x] Every test passed (1503: 1475 at the release, 28 new), types clean. Eight balance guarantees re-stated to what is now measured, each with what it was (DEVELOPMENT_PROGRESS.md).
- [x] **Balance concerns, decided by the owner on 2026-12-28: all three changes stay at 35%, as asked.** What was put to them: with all three changes at 35% no player that can be simulated wins the heart on Normal, which is the organ and the difficulty a new career begins with. Both scripted players lose it at each of the three tries a run has, in its fourth to sixth wave (teaching waves, before the first capsule), and at all eight tries with the game's help; none of 48 simulated careers clears it in eight tries. In the release 10% of them won it at the first try and all cleared it, in 3.2 tries. With every upgrade of the shop a scripted player still wins the heart and the lungs on Normal (8 and 9 of 20 kept, from 15 and 20) and loses the liver; on Hard it loses all three; Endless falls on stage 1 at wave 5 (with a mid-career's research it clears stage 1 and falls on the lungs; four stages in the release). Easy still plays: the scripted career wins its first eight organs at first tries and loses the skin three times (all eleven in the release, and all eleven now with eight tries), but a clumsy player, who won the heart on Easy, loses it at every try. Where it comes from: the kill cut alone stops every scripted career at the heart on Normal and lets no simulated career finish (48% clear the heart, in 6.7 tries); the tougher first three organs alone do the same (13% clear the heart, none the lungs); the tougher bosses alone cost little (33% of careers finish against 38%, within chance). The heart had no room left: since the morning's release one simulated career in ten won it at the first try. Gentler steps, measured: all three at 20%, none of 48 finishes (21% clear the heart); kills 10% less and the first three organs 10% harder with the bosses at 35%, 19% finish (38% in the release), the heart won at the first try by none and cleared by 92% in 5.7 tries, and the scripted player on Normal still loses it at every try (so too at 15%, and with all three at 20%). The recommendation was to keep the bosses at 35% as asked and, for the kill energy and the first three organs, to play the heart on Normal on a fresh career before deciding (in a private window, so the saved career is not touched): the simulated players may well be weaker than the owner, who has asked for a harder game on each of the last three days and kept the IgA's cut when shown what they made of it (a reading, not a measurement). Deciding unplayed, the advice was 10% for those two, the heaviest step measured at which simulated careers still finish; the simulated careers still need about six tries at the heart with it, where the game ends a run after three. All of this is simulated play (48 careers, eight tries an organ; scripted single players). Shown this, and asked how strong the kill-energy cut and the harder first three organs should be, the owner answered "Keep 35%": nothing was changed after the answer, and the eight guarantees stay as re-stated.
- [ ] Not tested: a person playing these numbers; a real phone, Safari and Firefox themselves; a boss's health and a pathogen's own on the production build in a browser (the built files hold the numbers, and the live site serves those files byte for byte); a wave started before its pictures are made; how a kill that pays nothing by itself reads to a player (no "+1" for one kill in three on the heart); the owner's verdict on the sprites' look.
- [x] Released on 2026-12-29 (main c69ff82, committed 2026-12-28; gh-pages dbb70a3): 1503 tests passed in the release's run, all 27 live files the same as the build. The first deploy, on 2026-12-28, published nothing: the Mac's lid was closed under its test run, 13 tests ran out of time (none failed an assertion) and the script stopped before the build. On the live site by touch, in Chrome and in Apple's engine, no errors: at two phone sizes (the iPhone 14, the iPhone SE) a first career's heart on Normal, two IgM placed and wave 1 fought, the energy in the top bar rising 1, 2, 2, 2 (1.95 a kill; 3 a kill in the same game on the release before, built and played beside it), and the painted staph and nodes with the pen over them (pictures of both engines looked at); first visits at two phone sizes; How to play's line on inflammation and the Field Guide's table in Chrome. The itch.io ZIP made anew and tried the same ways (nothing uploaded; no page address in it yet).

## A pen over the organ paintings, the vessels drawn anew; a restart in Endless assessed (2026-12-29; released)

- [x] The eleven organ paintings gone over with the game's pen when they are drawn: a pen line in place of the pale edge, hatching where a painting is dark and on its side away from the light, a little less colour. The files are untouched, the gallbladder with them. The small pictures of the atlas, the organ picker, the Continue card and the top bar, and the title's heart, are made from the same picture and have it too.
- [x] The vessels drawn anew, as wide as they were and where they ran: an outline of two weights, the wall's muscle drawn fibre by fibre across it, the lumen shaded round, every shade made from the colouring worn (the six colourings of the shop are shaded in their own colour, not in red), a rose default in place of the near-white one, a soft clearing and a shadow under all the vessels of a map at once, a fork's knot in the colouring, and a vessel that rests in the coming wave left drawn but not coloured in (it was a flat cream band). No rule changed: the rules stamp is ui8uy6, as released; the drawing takes nothing from chance or from the game's run of numbers.
- [x] Every test passed (1525: 1503 at the release, 22 new), types clean. The production build, made in a scratch folder, holds no development hook.
- [x] Looked at on real pages, no errors: all eleven maps between waves; a wave on the heart, the liver and the lymph node, and on the kidney and the marrow in the blue and the gold colouring; a hurt liver with a vessel looked at; the title, the Continue card and the atlas; at phone sizes in Chrome (iPhone 14, iPhone SE, the smallest Android) and in Apple's engine (iPhone 14, iPhone SE), the same picture in both.
- [x] What it costs, against the release on this Mac: a wave's frames are as they were (iPhone 14's size, mean of 120 frames on the heart, liver, skin and knee: Chrome 6.5, 22.0, 29.6, 32.1 → 6.4, 20.9, 28.9, 30.3 ms; Apple's engine 7.5, 11.5, 20.6, 22.4 → 7.1, 11.2, 18.0, 21.6 ms). A level's first frame at that size: Chrome 68, 210, 64, 49 → 72, 212, 66, 48 ms; Apple's engine 64, 270, 91, 81 → 63, 274, 126, 108 ms. On a large sharp screen the organ's picture takes longer to make than it did, once as a level opens (9 to 28 ms on the release; now up to 61 ms in Chrome, and in Apple's engine 85 ms for the liver and about 250 ms for the skin). The pen is held to two pixels to the map unit and to half a pixel for small pictures because of what was measured without those limits (0.7 s over the liver in Apple's engine; 115 ms for the atlas's eleven, now 64 ms).
- [ ] Not tested: a real phone, Safari and Firefox themselves; the production build in a browser; an organ whose painting does not come; the Infect modes, a duel and the Daily Outbreak (the same drawing code); the view leaning in past two pixels to the unit on a real screen. The title page's own vessels are another, simpler drawing and were left as they are.
- [x] Committed on 2026-12-29 on the owner's word, after the before-and-after pictures were shown (1536 tests passed in the run just before it), in one commit with the restart fix of the next section.
- [x] Released on 2026-12-29 (main 306ef55, gh-pages 3c8828e), on the owner's word, with the restart fix of the next section, where the release's checks are. Pictures taken from the live site were looked at: the knee and its vessels in Chrome at 1440×900 and, at an iPhone 14's size, in Chrome and in Apple's engine; the heart in a first game's wave at an iPhone 14's size (one picture). The pen is over both organs and the vessels are the new drawing.
- [x] In an endless run the menu's "Restart this organ" ended the run and started a new one at the heart: assessed and reproduced on 2026-12-29 after the owner met it on the knee (stage 10). After a fall, "Try the knee again" restarted the knee at full health, and so did Continue after the page was loaded anew, as asked on 2026-12-27; the menu's button had kept the rule from before that change. The owner answered "Fix the restart" the same day: built, in the next section.

## The menu's Restart in an endless run begins the organ again (2026-12-29; released)

- [x] In an endless run, Menu and then "Restart this organ" begins the stage in play again: the same organ at the same stage, from its first wave, at full health, and the run goes on. It used to end the run and begin a new one at the heart, which is what the owner met on the knee ("Fix the restart"). Its small print says "from its first wave: the run goes on".
- [x] It asks first when there is a run worth asking about (past stage 1, or with something built or fought): "Restart the knee?", with "Restart the knee", "End the run" (a new run, from the heart: the old behaviour, under its own name) and "Carry on", where the keyboard's focus starts. At stage 1 with nothing done it begins again at once.
- [x] Once a wave of the stage is cleared it counts as a fall where the run stands, settled by the code that settles an organ that fails: the waves survived are paid, the run is on its leaderboard with one more fall (one place for a run, its furthest), it is counted among the losses, the stage's doses breed resistance, and the run is ranked there if it had not fallen before. The page gives the gold and the change to the ranking before the choice. On the stage's first wave it costs nothing, as "Retry this wave" costs nothing.
- [x] As they were: the fall screen's "Try the knee again" and "New run", "Retry this wave", Continue, and the menu's Restart in an organ of the career, a Daily Outbreak and a duel. No rule or number of the fight changed (the rules stamp is ui8uy6, as released), and nothing new is stored in a save.
- [x] Every test passed (1536: 1525 before, 11 new; the eight files of the balance lab are skipped unless asked for), types clean. The production build, made in a scratch folder, holds no development hook.
- [x] Checked by real clicks, no page errors: nine cases on the dev server (the first wave; a first fall with 18 gold and ranking +25, as the page said; a second fall; the page loaded anew; an organ that fails; "End the run"; stage 1 with nothing done; an organ of the career; a stage where antibiotics were used), the production build in Chrome, the keyboard, and by touch at six phone sizes in Chrome and three in Apple's engine, where the page stands wholly in sight with its three buttons touchable.
- [ ] Not tested: a real phone, Safari and Firefox themselves; a whole endless stage played by hand to a restart (the waves were set by the development hook); a page of the release before left open in a browser, or kept by one, carried into this release (no rule changed and nothing new is stored).
- [ ] Found in passing, the same on the release before, left as they are: the menu's first page scrolls by 3 px in a wave on a phone 280 px high; the menu's plate lies over a boss's introduction card that is open when the menu is opened.
- [x] Committed on 2026-12-29 on the owner's word (1536 tests passed in the run just before it), in one commit with the art of the section above.
- [x] Released on 2026-12-29 (main 306ef55, gh-pages 3c8828e), on the owner's word: 1536 tests passed in the release's run, all 27 live files the same as the build, the Mac awake throughout. On the live site, no errors: by real clicks in Chrome, a run at stage 10 (the knee, the build phase of wave 3, two waves' gold earned; a save made on the dev server and put into the test browser's own storage) is asked "Restart the knee?" with a fall, 12 gold and ranking +25, and "Restart the knee" gives stage 10, wave 1, 20 of 20, 12 gold, the run on its board with one fall and the ranking at 1025; on the first wave it costs nothing, and "End the run" begins a new run at the heart. By touch, the same at three phone sizes in Chrome (the iPhone SE, the iPhone 14, the small Android) and two in Apple's engine (the iPhone SE, the iPhone 14), the page wholly in sight and its three buttons touchable. First visits at the iPhone 14's size in both engines; How to play's line on inflammation and the Field Guide's table in Chrome. The itch.io ZIP made anew and tried the same ways (the restart by touch at one phone size in both engines; nothing uploaded; no page address in it yet).

## The vessels spread over the battlefield, Infect a Friend held back, the skin's wounds move farther (2026-12-29; released 2026-12-30)

- [x] Asked for on 2026-12-29: "make better use of the distrubution on the vessels on the battlefield, avoiding large open areas and clumped areas, hide infect a friend from the live version until later stage." and "move the skins wounds over a longer distance between waves".
- [x] Nine organs' vessels laid out anew (the liver and the stomach as released). Open ground, the share of a map farther than 260 px from every vessel and the organ: heart 28.8% to 20.2%, lungs 25.2% to 22.4%, kidney 25.2% to 24.2%, spleen 20.6% to 15.8%, marrow 15.0% to 11.5%, lymph node 8.9% to 7.3%, skin 21.7% to 15.3%, knee 17.4% to 14.2%, eye 20.8% to 17.0%; the emptiest place is nearer a vessel on eight of them (heart 596 px to 494, lungs 719 to 662, kidney 668 to 560) and 9 px farther on the eye. The bunched stretches of the marrow, the lymph node and the skin are gone; the spleen keeps 2.4% of 5.9%. No vessel crosses another.
- [x] Each vessel is the vessel it was: turned as a whole, with its own course, its length, its fork, its edge and its outer stretch (200 px from the left or the right, 125 from the top or the bottom), so pathogens have as far to come; the nodes a game begins with stand on the same named places and reach as much vessel (within 1.5%). 24 of the nine organs' 49 vessels begin on the map itself, up to 40 px inside its edge, drawn surfacing under their fold with the faint course leaving by the nearest edge. No organ has fewer named places (six have one to four more).
- [x] A game saved on the old maps is carried over: named places kept; a node on a wall place with no room on the new course moves along its vessel to the nearest that has, and the game says so; one with no room anywhere is paid back. Tried with a store written by the released code (the lungs before their fifth wave of six, 16 nodes): 15 where they stood, one moved 8 px, energy and health as saved, the same crowding; in a browser Continue by a real click, the nodes, the save written again and the next wave begun.
- [x] The balance lab's 48 simulated careers on Easy win first tries as often as on the released maps, within the noise (means over the map and nudged copies, released to new): heart 79% to 78%, lungs 73% to 73%, kidney 93% to 98%, spleen 100% to 99%, marrow 97% to 99%, lymph node 100% to 100%, skin 95% to 95%, knee 90% to 92%, eye 100% to 98%.
- [x] The heart, the kidney and the eye are the layouts the scripted reference players accept: on a first heart the clumsy player won on Easy (a new named place by the upper vessel), on a first kidney the Easy career lost three times, and a first eye's right and upper right vessels ran 37 px apart. What those players do differently on the maps kept is told in DEVELOPMENT_PROGRESS.md and in the tests: the heart on Normal is lost in the fourth wave at each try by the player who builds for combinations (the fifth, the sixth and the sixth before; lost at every try on both maps), the lungs are lost by the Easy career with a tenth less starting energy as well as with a tenth more, the kidney is won from a tenth less to a tenth more, and buying white cells in a wave is level with building (it was the worse).
- [x] The skin's wounds move farther between waves: a vessel's wounds change ends of their stretch each time they open (within 0.08 of the outer end, then of the inner), every wound at least a seventh of the vessel's own stretch from the vessel's last and over a fifth on average (a tenth before), as deep on average as they were, a wave still the same wave every time, endless stages too. The stretch (0.2 to 0.5) is as it was.
- [x] Found in the running game and corrected: by the wave's number alone, the vessel the campaign leaves alone in its third wave was wounded in the fourth within 35 px of its wound of the second, once in every game. A vessel's turn is now counted back from the last wave that wounds it; the one wound that moved is that vessel's of the second wave, and the fourth to the sixth wave open where they did when they were measured.
- [ ] A consequence for the owner to weigh: the farther-moving wounds ease the skin for the simulated players (95% of first tries won for 90% on the released vessels, 227 and 215 of 240 games; every loss in the sixth wave), and the scripted Easy career, which lost the skin at each of its three tries, now wins it and all eleven organs. Three other orders of the wounds measured 93%, 95% and 95%. Bringing the old difficulty back with wounds that move this far would be a change to the skin's numbers: not made, the owner's to ask for.
- [x] Infect a Friend is held back from production builds (the site and the itch.io ZIP) by one switch, src/flags.ts `INFECT_LIVE`: on on the dev server and in a build made with VITE_INFECT=1. Held back, no button or line of text leads to it or promises it (the title's shelf, the Infect page, the Duels page, How to play, the first hour's word on what opens next, the ranking's rules, the laboratory's note); an old link from a friend is answered on a page of its own ("This link cannot be played yet"), and the exchanges already played, the ranking and the career are to the letter what they were. Nothing was taken out of the game.
- [x] The rules stamp is gaev5s (ui8uy6 as released): the maps and the skin's wound rule are part of the rules, and a replay recorded before is known as one of the older rules.
- [x] The whole suite on the final tree: type check clean, 1592 tests passed (1536 before this work, 56 new), 8 skipped as always (the balance lab's), none failed.
- [x] All eleven maps at rest at 1440 x 900 on the dev server: no page errors, every organ's painting in place. The skin's wounds in the running game (dev server, headless Chrome; one game played wave after wave, each wave begun by a real click; a development hook gave the scene a ready-made defence and the health to last all six waves): in two games with different variations of the waves every wound lay at least 0.18 of its vessel's own stretch from that vessel's last (75 and 87 px on the shortest vessel), 0.22 and 0.23 on average over 25 pairs each, with no page errors. Before the correction the same check had the rested vessel's wound 0.04 of the stretch (34 px) from its last.
- [x] The production build of the final tree (built to a scratch folder, never over dist/; it holds no development hook), by touch in Chrome and in Apple's engine (a WKWebView). Infect a Friend held back, on an iPhone SE, an iPhone 14 and an iPad, each on its side: the title's shelf, the Infect page, Duels, How to play, the ranking's rules and its history, a friend's link and a damaged one with the notice's two buttons, and the career, the exchanges and the ranking compared to the letter before and after the link: all as it should be on all three in both engines, and the laboratory's note reads "Duels use a fixed defender, with no research at all." in both. A first visit on thirteen phone sizes (the title, a new career, the tutorial skipped, a place found by touch, a node built, a wave begun): every step on every size in both engines, no page errors. On the dev server the mode is where it was (an iPhone 14 on its side: the shelf, the Infect page, Duels' pointer, How to play, the ranking's rules, a friend's link opened).
- [ ] What the fuller maps cost on a small phone, left as it is: "what a cell in hand does" keeps all its words on 90 of 132 phone-and-organ pairs (99 before), still placed and clear of every vessel on all 132; a tip card on a phone 390 px high lies over 16% of the knee's frame and 15% of the eye's (12% and 9%).
- [ ] Not tested: a real phone, Safari and Firefox themselves; Infect a Friend held back on a phone held upright; the new maps played by a person; a whole-career run of the balance lab on the final tree; the simulated players on Normal, Hard and Brutal; endless stages, duels and the Daily Outbreak on the new maps beyond the suite's tests. (The word about a moved node on the page and a browser coming back from the release before, which stood here, were tried at the release: below.)
- [x] Committed on 2026-12-30 on the owner's word (1592 tests passed in the run just before it), in one commit (a650c91).
- [x] Released on 2026-12-30 (main a650c91, gh-pages 9764b84), on the owner's word: 1592 tests passed in the release's run, all 27 live files the same as the build (compared after the deploy and again before this record), the Mac awake throughout.
- [x] On the live site, by touch in Chrome and in Apple's engine (a WKWebView), no error from the game: Infect a Friend held back on an iPhone SE, an iPhone 14 and an iPad on its side (the shelf, the Infect page, Duels, How to play, the ranking, a friend's link and a damaged one, the saves to the letter; the laboratory's note); a first visit on thirteen phone sizes (a place found, a node built, a wave begun; no development hook); How to play and the Field Guide by clicks at 1440 x 900 in Chrome; with the network cut the game opens from the offline worker and a first wave runs.
- [x] On the live site, a game saved by the released code (the lungs before their fifth wave of six, 16 nodes, 11 on wall places) at 1440 x 900 and at an iPhone 14's size in both engines: the Continue card, Continue, the game as saved, 15 nodes where they stood and one 8 px along its vessel with its kills, the next wave begun. Two test browsers that visited the release before with that save, half a minute before the deploy, were still given it four and a half minutes after their visit and the new build by itself eleven minutes after it, nothing cleared, and played the save on. With no hand lifted that wave is lost from 10 of 20; the simulation loses it on the released map and the new alike (10 to 0 in 44 s on both).
- [x] On the live site, the skin's wounds before the first and the second wave of one game (the skin reached through a test browser's own career; pictures at 1440 x 900 in Chrome): three wounds and five, each where the game's code puts it for that game (all eight of the code's points on a mark of their own under one view, the farthest 8 px from its mark's middle, a mark being 33 px long); the three vessels wounded in both waves have their wound at the other end each (0.20, 0.25 and 0.23 of the vessel's own stretch from its last).
- [x] The itch.io ZIP made anew (2,057,025 bytes; 23 entries as before: 22 files and their folder; nothing uploaded, no page address in it yet) and tried the same ways, served from a folder: Infect a Friend held back on the three devices in both engines, a first visit at four phone sizes in both engines, the saved game at both sizes in Chrome, How to play and the Field Guide.
- [ ] Found on the live site, left as it is, for the owner to weigh: at a phone's size the word about a moved node ("This organ's places to build have changed: 1 node moved to the nearest free place.") is out of sight after Continue. It is a line in the panel, which a phone keeps closed; with the panel opened it begins 513 px down a panel that shows 328 px of 952 at a time. At 1440 x 900 it is in sight. Showing it over the map as well would be a change to the game. (The owner asked for it the same day: see the next heading.)
- [ ] Not tried on the release: a real phone, Safari and Firefox themselves; the new maps played by a person; a page left open in a tab and never loaded again; the skin's wounds past the second wave on the live site; a saved game whose node is paid back, in a browser; the word about a moved node in a window narrower than 1440 px. (The last two looked at since, the paid-back game on builds of the next heading's code and the narrower windows on the release: see the next heading.)

## The word about a moved node, over the map as well (2026-12-30; released 2026-12-31)

- [x] Asked for on 2026-12-30: "Fix it", the owner's answer to the question the morning's release left with them, "Show the moved-node note over the map on phones too?".
- [x] Measured first on the live site (main-D5fLFtkH.js; the release's test save, the lungs before their fifth wave of six, one node moved; Chrome): the panel's line is in sight at 1440 x 900 (564 px down a panel that shows 778 of 995). At 1366 x 768, 1024 x 768 and on an iPad on its side it begins 546 px down a panel that shows 646 px (624 on the iPad) of 966: in sight only once a first-time tip's card, which lies over the panel's foot, is closed. At 1280 x 720 its last 5 px are cut (598 px show) and a tip's card covers it. Out of sight on an iPad mini on its side (548 px show), an Android tablet (598 of 1051, the line 629 px down) and an upright iPad (the panel under the map); with the panel closed in a small window and on a phone (opened: in sight at 860 x 700, only by scrolling at an iPhone 14's size).
- [x] The word is a note over the map as well (src/notices.ts; two places in src/main.ts): shown as the game's other passing notes are, once for each game that brings one, for as long as a wave's advice of as many words (4.5 s and 0.28 s a word, 12 s at most: 8.7 s for the 15 words of one moved node, 11.5 s for the 25 of a node moved and energy paid back; a passing note stays 2.6 s), whatever the panel shows. It waits for a menu, the tutorial, a replay and a boss's card; it goes at the wave's start, under a menu and when another game comes on; it is not told twice. The line in the panel stays. Where it lies is left to what already places notes (a wide window's edges, a phone's clear places, the stacked layout's foot of the map).
- [x] No rule, map, number, save or stored key is touched; the rules stamp stays gaev5s.
- [x] In the stacked layout (an upright tablet, a tall window) a first-time tip waits for the word: found on the dev server, where the note, laid on the foot of the map by the style sheet, hid the lower 18 px of the tip's 32-px "Got it" for as long as it stayed (a touch there still closed the tip). In a wide window and on a phone both are up at once, apart, as before.
- [x] Tests written first: tests/notices.test.ts, new, 17 (ten of the first thirteen failed before the code and three passed, which describe what already held; the four for the tip's wait all failed before it). Seven breakages of the new code made on purpose were each caught, by one to three tests, and the code put back to the letter.
- [x] The whole suite on the final code: type check clean, 1609 tests passed (the release's 1592 and these 17), 8 skipped as always (the balance lab's), none failed; no source file changed after it.
- [x] A production build of the final code (built to a scratch folder, never over dist/; main-DvZfJliO.js, 27 files, no development hook), by touch and mouse in Chrome and in Apple's engine (a WKWebView, where a touch is told to the page by script), no error from the game. Thirteen phone sizes on their side in both engines: the word in sight over the map after Continue, whole in the window, not cut, over no other note, button, bar or panel, in two to four lines; up 8.2 to 8.4 s by the script's clock, which starts 0.45 s after the press (8.7 s by the rule); its line still in the panel; gone just after the wave's start. The same in one or two lines at eleven window and tablet sizes in Chrome (1440 x 900, 1920 x 1080, 1366 x 768, 1280 x 720, 1024 x 768, 860 x 700, 700 x 900, an iPad and an iPad mini on their sides, an Android tablet, an iPad upright) and five in Apple's engine (1440 x 900, 1280 x 720, the iPad mini, the Android tablet, the iPad upright).
- [x] The longest wording on that build (25 words: one node moved and 40 energy paid back), a first look: seven lines on the smallest phone (160 x 123 px) and five on an iPhone SE in Chrome, six and five in Apple's engine, three at 1440 x 900, one on the upright iPad in both engines, two at 620 x 900, whole each time. Its time, on the dev server: 11.1 to 11.2 s by the same clock at four sizes in Chrome and three in Apple's engine (11.5 s by the rule).
- [x] A boss's card and the menu, on that build: with a save before the lungs' last wave the card is up and the word is not; "Ready" closes the card and the word comes for its whole time (8.4 to 8.5 s); under the opened menu it goes, and back in the game it does not come again. At 1440 x 900 and an iPhone 14's size in both engines, on the upright iPad in Chrome, and at 1440 x 900 and 1280 x 720 with the panel folded away in Chrome.
- [x] The word and a first-time tip, on that build: on the upright iPad in both engines, and at 700 x 900 with the 25 words, the tip is never up while the word is (40 looks in 8.4 s, 54 in 11.3 s), comes at once when it has gone, and its button closes it. At an iPhone 14's size in both engines, at 1440 x 900 with the panel open and at 1024 x 768 with it folded away, both are up together and apart in every look.
- [ ] For the owner to weigh: the note shows in every layout, not on phones alone (the line was out of sight on tablets and in small windows too), so in a large window the game says it twice for some nine seconds, over the map and in the panel.
- [ ] Noticed and left as it is (none but the last new with this change), for the owner to weigh: at four of the thirteen phone sizes in Chrome the word's place is partly over the organ's painting, clear of every node (the upper part of the right lung at an iPhone 14's home-screen size, the lower part of the left lung at an iPhone 14's and an iPhone 16 Pro's size in Safari, the right lung's edge by a sliver at an iPhone 16 Pro Max's): four of the five sizes at which the test Chrome keeps a notch's room free, as an iPhone on its side does; in Apple's engine, whose test window has no notch, it lies clear of the organ at all thirteen. It is the phone's rule for every note (no place to build, vessel's mouth or tag hidden; as little as can be of the vessels, the wall beside them and the organ). Until the release this record named the first of the four alone; the others were seen in the release's pictures, at the places the build had given before the commit. In the stacked layout a note lies on the foot of the map whatever stands there (on the upright iPad the word covers most of the place to build at the lower vessel's mouth, at 620 x 900 the lower half of the lowest node, for its nine seconds or so; a touch passes through it), a tip's card there stands over a node at the map's lower left, and a passing note still lies over a tip's foot for its 2.6 s; at 1024 x 768 with the panel folded away the word's place touches the left vessel's lower strand. One limit that is the new note's own, by the code and not tried: like every timed note, the word does not wait for the notice to turn a phone, so a phone turned upright within the word's nine seconds, and held so until they are over, finds the word in the panel alone.
- [x] Corrected in the section before, in two places here and three in DEVELOPMENT_PROGRESS.md: Apple's engine was driven through a WKWebView (the Mac's own WebKit, started off screen by the harness), not through "Playwright's WebKit", which this project does not have. The checks are as recorded.
- [ ] Not tested: a real phone or tablet; Safari and Firefox themselves; the tutorial and a replay holding the word back, in a browser (the tests have the rule); a screen reader reading the note out. (The live site stood here until the release: tried at it, below.)
- [x] Committed on 2026-12-30 on the owner's word (1609 tests passed in the run just before it, on the tree as committed), in one commit (ba8a10c).
- [x] Released on 2026-12-31 (main ba8a10c, gh-pages 235684e), on the owner's word ("Ship it", given at 19:11 on 2026-12-30; the Mac's lid was closed two minutes later with nothing pushed, and the release was made when it was opened at 01:44): 1609 tests passed in the release's run, all 27 live files the same as the build (one, the new main script, not yet 23 s after the deploy; all 27 from 70 s after it, and again before this record), each the same byte for byte as in the build tried before the commit, the Mac awake throughout the release and its checks.
- [x] On the live site, by touch and mouse in Chrome and in Apple's engine (a WKWebView), every page given the new build (main-DvZfJliO.js), no error from the game: the word over the map after Continue on thirteen phone sizes on their side in both engines (in sight, whole in the window, not cut, over no other note, button, bar or panel, in two to four lines, up 8.2 to 8.4 s by the script's clock, its line still in the panel, gone just after the wave's start: thirteen of thirteen on each count in both), each where the build put it before the commit, to the pixel; the same in one or two lines at eleven window and tablet sizes in Chrome and five in Apple's engine (the sizes of the build's check above); the 25 words at a first look (seven lines on the smallest phone and five on an iPhone SE in Chrome, six and five in Apple's engine, three at 1440 x 900, one on the upright iPad in both engines, two at 620 x 900, whole each time).
- [x] On the live site, a boss's card and the menu (1440 x 900 and an iPhone 14's size in both engines, the upright iPad in Chrome): the card up and the word not, three seconds on the same; the card closed and the word up for its whole time (8.3 to 8.4 s); under the opened menu it goes and does not come again. The word and a first-time tip: on the upright iPad in both engines, and at 700 x 900 with the 25 words in Chrome, the tip is never up while the word is (40 looks in 8.4 s, 54 in 11.2 s), comes at once when it has gone, and its button closes it; at an iPhone 14's size in both engines, at 1440 x 900 and at 1024 x 768 with the panel folded away in Chrome, both are up together and apart in every look.
- [x] On the live site, two test browsers in Chrome (an iPhone 14's size, a 1440 x 900 window) that visited the release before with the test save, half a minute before the deploy: twenty-three minutes later each was given the new build by itself, nothing cleared, the offline worker in charge, and after Continue the word over the map, its line in the panel, and the save written again with 15 nodes where they stood and one 8 px along its vessel with its 19 kills. With the network cut (a Chrome of its own at a Galaxy S's size) the game opens from the offline worker with the new build and a first wave runs; the one error logged is the check's own question to the unreachable site.
- [x] The itch.io ZIP made anew (2,057,201 bytes; 23 entries as before: 22 files and their folder; nothing uploaded, no page address in it yet) and tried served from a folder: the word after Continue at four sizes in Chrome (an iPhone 14's, the smallest Android's, 1440 x 900, the upright iPad) and three in Apple's engine (the iPhone 14's, 1440 x 900, the upright iPad), seven of seven on each count, up 8.3 to 8.4 s; the tip's wait on the upright iPad and the boss's card and the menu at an iPhone 14's size, in Chrome.
- [ ] Not tried on the release: a real phone or tablet, Safari and Firefox themselves (on an iPhone with a notch the word's place is likelier the test Chrome's than Apple's engine's); a screen reader; the tutorial and a replay holding the word back, in a browser; the walk past a first look with the 25 words (their time taken at one size: 11.2 s by the script's clock, 11.5 s by the rule); a boss's card with the panel folded away (on the build before the commit, not on the site); a phone turned upright while the word is up; a page left open in a tab and never loaded again.

## The tutorial apart from the campaign: twelve lessons, and a place of its own on the menu (2026-12-31; released 2027-01-01)

- [x] Asked for on 2026-12-31 at 18:28: "make the tutorial separate from the actual game, give it a spot on the menu and highlight it until a player has completed it once, keep it very easy with waves of no more than 1-3 pathogens at a time explaining each node and each combo once".
- [x] The tutorial is twelve lessons of its own (src/lessons.ts, new): one for each of the seven kinds of lymph node and one for each of the five combinations, each once, a combination only after the nodes it is made of. In order: IgM (with the basics: reading the screen, placing a node, starting the wave, a white cell), IgA, Immune Net, IgG, IgE, Mass Degranulation, Complement, Agglutination, Complement Cascade, Interferon, Antiviral Cascade, IgD.
- [x] Very easy: each lesson is one wave of two or three pathogens, staph or viruses, at 15% to 100% of their health on Normal, so never more than three are on the map; a test plays every lesson through the simulation and holds that none costs any health, and that each still works with every pathogen a tenth tougher or weaker.
- [x] Apart from the campaign: a lesson is played as a practice (nothing of it is saved, recorded as a replay, paid or counted; the player's own game and save come back as they were); the campaign no longer opens on a guided wave; no rule, number, map or stored key of the campaign is touched, and the rules stamp stays gaev5s.
- [x] A place on the menu, and the highlight: Tutorial is first on the title's shelf (eight buttons on a build where there were seven) and, until it has been played to its end once, the one thing the title points at, in the brass ring that marked Defend for a new player ("Tutorial: start here" to a screen reader; a new player's keyboard begins on it). The Defend page's button is gold until then, with "lesson N of 12 is next" under it, then "completed".
- [x] Saves: two fields more in the career (`tutorialDone`, `tutorialAt`); a save without them loads as not done, at the first lesson; the backup code carries both; nothing else of a save's shape is touched. A lesson learned is written at once, so a page closed in the tutorial opens where it had come to.
- [x] In a lesson only what it teaches can be done (the node on the ringed place, the cell up its own vessel at its moment, an IgG aimed at Staph); anything else is refused with its reason. A lesson that did not show what it teaches offers Try again, Go on and Leave. There is no skipping, only leaving, which keeps the place.
- [x] Found on a sheet of the thirteen phone sizes side by side (2027-01-01) and put right test-first: the note on a cell in hand lay over the coach's card at 640 x 360 and 780 x 360; it now keeps off that card as it keeps off the vessels (src/phoneNotes.ts) and shows its short form beside it. Seen on the final code on three sheets of the thirteen sizes (lessons 3, 6 and 11 with the cell picked): apart at every size.
- [x] An independent reading of the change (2027-01-01) found three faults, each confirmed in the code and put right test-first: on a phone Sound and Full screen in a lesson's menu ended the tutorial unasked (both are kept now); Leave after the twelfth lesson was learned counted the tutorial as skipped and said it waits at lesson 1 (it now counts as done, and the menu names the lesson that waits or says "it is complete"); a card of the game's left open over the map hid the coach's next card (the coach now puts it away whenever it has something new to say; a first form of that fix, by the coach's step, missed the first lesson's white-cell card and was made again by the card's words).
- [x] Tests written first and watched failing: tests/lessons.test.ts (new, 21), tests/tutorial.test.ts (27 where the old guided wave had 7), tests/tutorialMenu.test.ts (new, 33), one more in tests/phoneNotes.test.ts (14); three expectations in two tests of tests/redundancy.test.ts set anew with dated comments (93 as before).
- [x] The whole suite on the final code (2027-01-01, 15:40): type check clean, 1684 tests passed (the 1609 of the release before and these 75), 8 skipped as always (the balance lab's), none failed; no source file changed after it.
- [x] In Chrome on the dev server, on the final code (2027-01-01, awake, 17:51 to 18:13): all 24 sizes walked by touch and by mouse. At the 21 that have a game all twelve lessons are walked and the tutorial is done at the end, with no error logged; nothing is flagged at the thirteen phone sizes or in the windows 1440, 1024 and 1920 px wide, and what is flagged at the four tablets and in the 860-wide window is the game's own (below); the three upright phones get the notice to turn the phone.
- [x] In Chrome on the dev server, on the final code: the odd paths at three sizes (what a lesson refuses, a lesson missed, a first career with no coach in it, the campaign's game as left), the keyboard alone through all twelve lessons, leave and come back (the page loaded again inside a lesson), and the three fixes (Sound in a lesson's menu on two phones; the heart's card left open in lessons 1 and 2; Leave on the twelfth lesson's last card: done counted, nothing pointed at).
- [x] A production build of the final code (main-0OTA0h7G.js, no development hook in it): all twelve lessons in Chrome at the smallest Android's size in full screen and at 1440 x 900; its title at all 24 sizes in Chrome and in Apple's engine (eight on the shelf, the Tutorial pointed at, Defend not ringed, no name cut).
- [x] Older saves: the three kept saves of earlier versions, twelve lessons each, with the game under way and the progress file as they came (on the code before the afternoon's last changes); one of them again on the final code, and the title with it on the final build at all 24 sizes (the Continue card with the keyboard on it, the Tutorial pointed at, no name cut).
- [x] Apple's engine (a WKWebView driven by the same touches; not Safari itself): all twelve lessons on the final build at an iPhone SE's size, and on the dev server at an iPhone 14's size, in an 860-wide window and on an upright iPad; the odd paths and the three fixes at an iPhone SE's size. Each as in Chrome.
- [ ] For the owner to weigh, calls made without asking: twelve lessons, and what is no lesson (the basophil, fever and antibiotics, the forms a node grows into, the Infect side's combinations); "no more than 1-3 pathogens at a time" read as two or three in the whole wave; no skipping, only leaving; Go on after a missed lesson counts it as behind the player, so the end can be reached without every lesson passed; an older save has not done the tutorial, so every returning player sees the highlight until they play it through once; the Tutorial takes the brass ring that marked Defend for a new player; the campaign's first wave is no longer guided.
- [ ] Noticed and left as it is, for the owner to weigh: on the four smallest phone sizes (640 x 280, 640 x 360, 667 x 331, 780 x 280) the card that ends a lesson stands against the heart's right side, over some of the beads of its ring, and so does the closing card; at the larger sizes they stand clear. At one size (915 x 332, lesson 6) the note on a cell in hand stands on the dashed line from the coach's card to the ringed vessel; both are read in full. The game's own, older than this change and the same or larger in the campaign: on a 1280 x 720 touch tablet "Interferon Watchfire" and "Complement Marker" lie over their cost in the panel's list (by 16 to 19 px); in an 860-wide window the build ring's x lies 17 x 20 px over the corner of the one kind offered; after an IgG's target is chosen by keyboard the keyboard is on nothing; a note raised at the title is not seen there.
- [ ] Not tested: a real phone or tablet; Safari and Firefox themselves; a screen reader; Apple's engine beyond the sizes named above (the keyboard alone, leave and come back and the older saves were walked in Chrome only). (The itch.io ZIP and the offline worker with this build stood here until the release: tried at it, below.)
- [x] Committed on 2027-01-01 on the owner's word (1684 tests passed in the run just before it, on the tree as committed), in one commit (b3ccc6c).
- [x] Released on 2027-01-01 (main b3ccc6c, gh-pages 0eb381a), on the owner's word ("Ship it", given at 19:29): 1684 tests passed in the release's run, all 27 live files the same as the build (49 s after the deploy, nine minutes after it, and again before this record), each the same byte for byte as in the build tried before the commit, the Mac awake throughout the release and its checks.
- [x] On the live site, by touch and mouse in Chrome and in Apple's engine (a WKWebView), every page given the new build (main-0OTA0h7G.js), no error from the game: the title on a first visit at all 24 sizes in both engines (eight on the shelf and the Tutorial pointed at at 24 of 24, Defend ringed at none; the keyboard on the Tutorial and no name cut at the 21 with a game; the notice to turn the phone at the three upright phones) and with an older save at the 24 in Chrome (the Continue card with the keyboard on it), each reading line for line what the build gave before the commit; all twelve lessons to the closing card at the thirteen phone sizes, at 1440 x 900, in an 860-wide window, on an upright iPad and on an Android tablet in Chrome (17 of 17) and at an iPhone SE's, an iPhone 14's and an iPhone 16 Pro Max's size and on the upright iPad in Apple's engine (4 of 4), the tutorial done at each end and nothing of a lesson saved.
- [x] On the live site, a first visit into the campaign at the thirteen phone sizes in both engines (an IgM built, the first wave started and running: 13 of 13 in each, no development hook), and Infect a Friend held back at three sizes in each (3 of 3 in each).
- [x] On the live site, three test browsers in Chrome that visited the release before, half a minute before the deploy (an iPhone 14's size and a 1440 x 900 window with the lungs test save; a 1440 x 900 window left in the old guided wave): twenty-eight minutes later each was given the new build by itself, nothing cleared, the offline worker in charge; the Tutorial pointed at and the Continue card as it was; lesson 1 entered and left with the stored game to the letter what it was; after Continue no coach's card in the campaign (in the first two the word about the moved node, as at the releases before). With the network cut (a Chrome of its own at a Galaxy S's size) the game opens from the offline worker with the new build, two lessons are walked and a first career's first wave starts; the one error logged is the check's own question to the unreachable site.
- [x] The itch.io ZIP made anew (2,062,499 bytes; 23 entries as before: 22 files and their folder; nothing uploaded, no page address in it yet) and tried served from a folder (main-CiDzm0aJ.js): its title at all 24 sizes in both engines (as on the site, the fit check flagging the same); all twelve lessons at four sizes in Chrome (an iPhone 14's, the smallest Android's, 1440 x 900, the upright iPad) and two in Apple's engine (an iPhone SE's, 1440 x 900), six of six; a first visit into the campaign at two phone sizes and Infect a Friend held back at three, in both engines.
- [ ] Noticed at the release, for the owner to weigh: the heart's first wave on Normal is lost by a player who builds IgM and sends no cell (the third returning browser's scripted player, with five IgM: 0 of 20, 157 energy left; the simulation gives the same with four, five and six IgM, and on Easy five or six hold it with 5 of 20; on the source of the release before it gives the same, to the figure). The wave is as it was before this change: until now the coach walked a first career through it, and now the Tutorial is apart and only pointed at. Nothing is changed for it.
- [ ] Not tried on the release: a real phone or tablet; Safari and Firefox themselves; a screen reader; the lessons in Apple's engine beyond the sizes named; the keyboard alone, leave and come back and the odd paths, on the site (on the dev server before the commit); a first wave fought to its end with cells sent, on the site; how soon after a deploy a browser is given the new build (not timed); a page left open in a tab and never loaded again.

## The sound: a voice for each organ, each combination and each boss (2027-01-01; released 2027-01-02)

- [x] Asked for on 2027-01-01 at 19:56: "improve the sound, make it more lively and give it personality that attaches to different organs and different combos and bosses".
- [x] Each of the eleven organs has its own music (src/themes.ts, new; src/music.ts rewritten): a key and scale, a metre, a pace, instruments, drums and a tune of its own; the title and the menus play the heart's. The heart's chords, bass, running figure, pulse and bells are kept note for note (a test holds them to a copy of the released music; rendered, it is the same to the figure between waves and under a boss with no voice); new on the heart in a wave: a tune on bowed strings and a shaker under pressure.
- [x] The music follows the game as before (calm, a wave, under a boss, opening with the pressure) and now takes up a change of organ, mood or boss on a beat, what was playing dying away under it; under a boss it takes up the boss's drums and call. The bells between waves are other bells each time, as in the released music; music held up while the audio runs on is not played late all at once (tests).
- [x] Kills are plucked on the organ's own notes (a streak climbs its scale) and the fanfares are in the organ's key (on the heart within a hertz of where they were).
- [x] What happens on the map is heard from where it happened, left to right, at most six tenths of the way to a side; sixteen places either side of the middle, 32 placing nodes made once and kept; a placed sound is as strong as the same sound in the middle (measured: the two sides together within 0.2 dB, one speaker 0.9 dB softer at the map's two edges); a browser that cannot place a sound plays all of it in the middle (tested).
- [x] Each of the five immune combinations has a figure of its own (src/figures.ts, new), in the organ's key, larger the more it caught, heard where it happened; measured on three organs, all five lie between -34.3 and -41.4 dBA where the released five lay between -36.0 and -48.8 (Immune Net and Agglutination were faint).
- [x] The infection's five combinations (a duel) are heard for the first time, each with a figure of its own; measured between -32.3 and -38.1 dBA.
- [x] Each of the nineteen bosses has a voice (BOSS_VOICES in src/themes.ts): a call on its own horn, a pace, drums and a family; it arrives on the two drum strokes every boss has had and says its call (on the music's beat while music plays), says it again twice as fast and a step higher at the turn to its second form, and breaks up in its family's way as it falls. All nineteen arrivals measured between -31.6 and -33.7 dBA (the released arrival: -37.5). Two of a wave's bosses turning or falling together are heard as one (tested).
- [x] A fault put right: a boss whose number had been heard before (a wave tried again, a new game) came in silent; the bosses announced are now remembered for each game by itself, and a game first met with its boss already on the map (a replay wound back into the fight) does not call it (tests).
- [x] Levels set by measurement (the local listening page, .claude/qa-harness/sound/, rendering the game's own modules): every organ's music within -0.8 and +0.9 dB of the heart's in the three moods, peaks before the limiter 0.164 to 0.301; the busiest twelve seconds through the game's own chain and limiter on seven organs each with a boss: peaks 0.403 to 0.513 (the released: 0.477), no sample at full scale. Every level in this list was measured again on the final code.
- [x] For a phone's speaker: the kick has an overtone an octave up and a knock, the hand drum is tuned an octave higher (165 Hz and above); 77% of the skin's drums' energy now lies above 250 Hz.
- [x] Nothing else is touched: no rule, number, map or stored key (the sound's one key is dth-sound, as before), no sound file and no dependency added to the game, nothing taken from the seeded chance; the rules stamp stays gaev5s.
- [x] Tests: 105 new (tests/themes.test.ts 18, tests/figures.test.ts 24, tests/soundFigures.test.ts 20, all new; tests/music.test.ts 37 where there were 4; tests/soundEvents.test.ts 16 where there were 6, the released ones kept). The whole suite on the final code: 109 files passed, 8 skipped; 1,789 tests passed, 8 skipped, none failed; the type check clean.
- [x] In the real game on the dev server (.claude/qa-harness/sound/game.mjs), every organ's first boss wave fought in real time: the organ's own music, the boss's mood and voice, its arrival called with its kind, its fall heard at all eleven and its turn at all five that have a second form; 11 of 11 in Chrome at an iPhone 14's size by touch and 11 of 11 in Apple's engine at 1440 x 900, the audio running and no error logged in either; every source started followed to its end over all eleven in both (5,590 and 5,931), none overdue. The tutorial's twelve lessons walked with the new sound in Chrome by touch: all five immune combinations went off in its fights, the Antiviral Cascade asked for once with the three it caught; 1,917 sources, none overdue, no error.
- [x] Found by that check and put right (test first): every placed sound made a placing node of its own, up to 1,188 in one boss wave; now 32 for the whole session.
- [x] Found by an independent read of the finished change (a second agent, which ran nothing), confirmed and put right, each a failing test first: an Antiviral Cascade never got its count (the rules write its marks before the ring that says how many; the tutorial's walk showed the sound asked caught 1, caught 1, caught 3 for one cascade of three, and after it once, caught 3); a sound placed to either side was 3 dB weaker than the same sound in the middle (measured -48.4 against -51.1 to -51.5 dB); a replay wound back into a boss's fight called the boss again; two of a wave's bosses turning or falling together stacked their calls; every stretch between waves opened on the same bells; music held up while the audio ran on was played late all at once.
- [x] Found by following every source to its end over all eleven boss waves in Apple's engine (every browser of an iPhone or an iPad runs on it), and put right (a failing test first): the slow oscillator that wavers a sung, bowed or blown note was stopped after the note it wavers, and that engine never ends such a one (33 never ended in that run; tried alone, 0 of 24, and 24 of 24 when stopped before), so that one for every such note is presumably kept as long as the page is open (that it is kept was not measured); the tunes of eight organs have such notes in every wave. Now it is stopped before its note. In Apple's engine after it: the eleven boss waves again, none overdue of 5,931 sources; and each organ's music in a wave played for 20 seconds on the listening page, its tune with it: 103 wavers on the eight organs that have them, every one ended, none of 2,851 sources overdue.
- [x] Built to a scratch folder (dist/ untouched): main-Dn53oF8L.js 486,779 bytes where the released script has 462,253 (5.3% more); 27 files as in the released build: 22 byte for byte the released ones, the two pages the same but for the scripts' names, and two other scripts (draw, play3d) under new names with the released code in them (237 and 17 places differ, in the tables of names the scripts share their parts by); none of the harness or the development hooks in it.
- [x] Heard by the owner: asked "Once you have listened, does the new sound need changes?", the owner answered on 2027-01-02 at 07:11: "It sounds right" (what was listened to, and on what, was not said). In the making nothing of it was heard by ear: the notes are tested and the levels measured. The listening page: http://localhost:5180/.claude/qa-harness/sound/audition.html while the dev server runs (headphones for the left and right); or the game itself on http://localhost:5180.
- [ ] For the owner to weigh: the heart kept as it was but for its tune in a wave; every other organ's key, metre, pace, instruments, tune and drums; kills and fanfares in the organ's key; left and right at six tenths; a boss's call waiting up to 1.6 seconds for the music's beat (on the lungs and the stomach, from their calm music, it can begin up to 0.4 seconds before the boss's music); each boss's call, horn and family; the low drums changed for a phone; the combinations' figures left at the strength they have now that a placed sound is as strong as one in the middle (the Complement Cascade and the Antiviral Cascade 1.6 and 2.6 dB, the infection's up to 3.2 dB, above what they were first set by); at its busiest up to about 3 dB louder to the ear than the released on the brightest organs, and up to three quarters more asked of the audio (at most 30 to 44 sources at once where the released had 25); the script 24 kB larger. Noticed and left alone: the budget of voices counts who is sounding as a sound starts, so for a moment a few more than the 32 can sound under a figure laid out ahead of time; should two kinds of boss ever share the map, only the first is called; and, as it was before, the wave-cleared chime can sound when a new game is begun after a wave was left in the middle.
- [x] Committed on 2027-01-02 on the owner's word ("deploy the new sounds", given at 18:53) (1789 tests passed in the run just before it, on the tree as committed), in one commit (84a8f90): the sound by itself. Other work in the same checkout, asked for that day and not finished, was set aside whole before the commit and put back after the release, checked to the byte; it is no part of this release.
- [x] Released on 2027-01-02 (main 84a8f90, gh-pages 72aece1), on the owner's word ("deploy the new sounds", given at 18:53): 1789 tests passed in the release's run, all 27 live files the same as the build (75 s after the deploy, and at 19:24 before this record; 18 s after the deploy one of them still differed, which one was not noted), each the same byte for byte as in the trial build of 2027-01-01, the Mac awake throughout the release and its checks.
- [x] On the live site, the new sound in a production build (in a browser for the first time: until the release it had run on the dev server only), by touch at an iPhone 14's size in Chrome and by mouse in a 1440 x 900 window in Apple's engine (a WKWebView), each page given the new build (main-Dn53oF8L.js), no error from the game: all twelve lessons of the tutorial to the closing card (2 of 2), one audio context and it running, 1,924 sources started in Chrome and 1,821 in Apple's engine, all but nine and ten of them ended as it was read, none overdue (past its time by more than a second).
- [x] On the live site, the first boss wave of the lungs (the flu), the bone marrow (the granuloma) and the eye (the herpes virus) fought to its end in both engines (3 of 3 in each; by touch in Chrome, by mouse in Apple's engine): a game stored on the dev server as it stands before the wave, twelve nodes built, put into a browser of its own on the site and continued from the title's card (a production build has no hook to set a wave up). The lungs held, the other two fell; in each of the six runs one audio context, running, 553 to 1,241 sources started, at most 48 to 57 scheduled or sounding at once, none overdue three seconds after the end, no error. Which music and which voice it was cannot be read on a production build: that was read on the dev server before the commit.
- [x] On the live site, two test browsers in Chrome that visited the release before at 18:59, half a minute before the deploy began (an iPhone 14's size and a 1440 x 900 window; main-0OTA0h7G.js): at 19:13, eleven minutes after the deploy, each was given the new build by itself, nothing cleared, the offline worker in charge, no error.
- [x] The itch.io ZIP made anew (2,070,532 bytes; 23 entries as before: 22 files and their folder; nothing uploaded, no page address in it yet) and tried served from a folder (main-80CXG3tP.js) in both engines at the same two sizes, no error: all twelve lessons (2 of 2; 1,926 sources started in Chrome and 1,821 in Apple's engine, all but nine and ten ended as it was read, none overdue) and the same three boss waves (3 of 3 in each; 544 to 1,243 sources started, at most 47 to 58 at once, none overdue).
- [ ] Not tried: a real phone or tablet and its speaker; Safari and Firefox themselves; a long session on a phone (the load was counted, not timed), and what the wavers that were never ended cost there before they were put right; an ordinary wave of the real game itself in Apple's engine (its boss waves were fought there, and each organ's music in a wave was played there on the listening page); the eight bosses of endless and the daily and a duel's combinations in a real fight (rendered, measured and held by tests); a replay wound back into a boss's fight and the music held up by a long frame (each held by a test, neither tried in the game).
- [ ] Not tried on the release: a real phone or tablet and its speaker; Safari and Firefox themselves; anything by ear (the test Chrome is muted: what is recorded is what the page asked of the audio); on a production build, which music and which voice played (read on the dev server only), the other eight organs' boss waves, endless, the daily and a duel; the layouts (this release changes none, and they were not looked at again); a first visit into the campaign and the game with the network cut, on the site; a page left open in a tab and never loaded again.
