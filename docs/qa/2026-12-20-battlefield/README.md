# QA: the battlefield and full-window overhaul (2026-12-20)

What was measured and checked for the battlefield and interface overhaul, and what was not. Nothing here was
published: the work is committed locally only.

## How it was checked

- **Two builds side by side.** The build before the work (commit 41436a8, in a throwaway worktree) and the working
  tree ran as two dev servers. The same scenes were set up in both through the dev build's hooks (organ, wave, nodes,
  cells, seconds played, and the same shuffle of vessels), so the pictures and the timings compare like for like.
- **A real browser with real input.** Google Chrome 159 run without a window on this Mac (Apple M2, 8 GB, macOS;
  Chrome reported the Apple M2's own graphics through Metal, not software drawing), driven over the DevTools
  protocol: real mouse presses and releases at screen coordinates and real key presses, at a set window size and
  pixel ratio 2. Earlier checks in the app's browser pane used scripted `.click()` calls, which missed a real fault
  (see "Found and fixed" below); the pane also draws about once a second while the app is in the background, so no
  timing from it is quoted here.
- **Its own storage.** That browser had its own profile, so no saved game of the player's was touched by it.

## Screenshots

`before/` and `after/` hold the same eight scenes from the two builds, 1440×900 (drawn at pixel ratio 2, saved at
half size):

| File | Scene |
|---|---|
| p1-heart-planning.jpg | The heart between waves, the side panel open |
| p2-heart-wave7.jpg | The heart, wave 7, 14 s in |
| p3-lungs-wave5.jpg | The lungs, wave 5, 16 s in |
| p4-liver-planning.jpg | The liver between waves |
| p5-kidney-last-wave.jpg | The kidney's last wave, 20 s in |
| p6-stomach-last-wave.jpg | The stomach's last wave, 29 s in (about fifty pathogens) |
| p7-skin-last-wave.jpg | The skin's last wave, 28 s in |
| p8-lungs-boss-wave.jpg | The lungs' boss wave, 22 s in |

`before/00` to `06` are the first pictures taken, before any change, in the app's browser pane.

`after/` also holds:

| File | What it shows |
|---|---|
| organ-01-heart.jpg … organ-11-eye.jpg | Each organ's own tissue, between waves |
| heart-health-20-of-20.jpg … heart-health-01-of-20.jpg | The heart at 20, 13, 8, 4 and 1 of 20 health |
| title.jpg | The title |
| settings.jpg | Settings: interface size, graphics, particles, living tissue |
| tip-on-panel.jpg | A first-time tip lying on the side panel's foot, off the map |
| duel-attack.jpg | Duels: attacking the liver, the panel kept open |
| infect-a-friend-plan.jpg | Infect a Friend: drawing up an outbreak |
| infect-a-friend-result.jpg | Infect a Friend: the defender's result card |
| replay.jpg | A replay playing, its controls in the panel |

## Screen use

The stomach (58 build sites, the most of any organ) at the twelve window sizes, planning and then 14 s into its last
wave. "Map uncovered" is the share of the whole window showing the map with nothing over it. "Audit clean" means:
the game fills the window, the page cannot scroll, no card lies off the window or over another, every button can be
reached and is at least 28 px, no build site or vessel point is under a card that takes clicks, the organ can be
clicked, and the whole map is inside the window at its true proportions. "Site clicks" are real mouse clicks on three
empty sites, each of which had to open that site's own build menu.

| Window | Interface scale | Top bar (height) | Ability tray (height) | Side panel (width) | Map width beside the panel | Map uncovered, planning | Map uncovered, combat | Main numbers | Audit | Site clicks |
|---|---|---|---|---|---|---|---|---|---|---|
| 2560×1440 | 1.456 | 6.3% | 6.8% | 18.8% | 80.9% | 75.9% | 91.9% | 30.6–32 px | clean | 3/3 |
| 1920×1080 | 1.157 | 6.8% | 7.5% | 19.9% | 79.7% | 74.2% | 91.1% | 24.3–25.5 px | clean | 3/3 |
| 1728×1117 | 1.157 | 6.5% | 7.2% | 22% | 77.6% | 72.3% | 91.2% | 24.3–25.5 px | clean | 3/3 |
| 1440×900 | 1 | 7.1% | 8% | 19% | 80.4% | 74.8% | 90.3% | 21–22 px | clean | 3/3 |
| 1366×768 | 1 | 8.3% | 9.4% | 19% | 80.4% | 73.6% | 88.4% | 21–22 px | clean | 3/3 |
| 1363×936 | 1 | 6.8% | 7.7% | 19% | 80.4% | 74.9% | 90.5% | 21–22 px | clean | 3/3 |
| 1280×800 | 1 | 8% | 9% | 19.4% | 80% | 73.4% | 88.9% | 21–22 px | clean | 3/3 |
| 1280×720 | 1 | 8.9% | 10% | 19.4% | 80% | 72.6% | 87.6% | 21–22 px | clean | 3/3 |
| 1024×768 | 1 | 8.3% | 9.4% | 24.2% | 75% | 69.1% | 88.2% | 21–22 px | clean | 3/3 |
| 960×600 | 1 | 10.7% | 12% | 25.8% | 73.3% | 64.9% | 84.6% | 21–22 px | clean | 3/3 |
| 960×540 | 1 | 11.9% | 13.3% | 25.8% | 73.3% | 64.8% | 84.4% | 21–22 px | clean | 3/3 |
| 800×600 | 1 | 10.7% | 12% | 31% | 68% | 59.6% | 83.2% | 21–22 px | clean | 3/3 |

The same sweep on the heart and on the lymph node: clean at all twelve sizes, planning and combat, with all 36 site
clicks opening the right menu on each. No console error or warning in any of the three sweeps.

Against the brief's targets:

- **Planning** (top bar 6–8% of the height, map 78–85% of the width, panel 15–22%, tray 7–10%): met from 1280×800
  up to 2560×1440, except that the top bar is 8.3% at 1366×768 and 8.9% at 1280×720, and the tray 9.4–10% there.
  Below that the bars keep their readable size and so take more: at 800×600 the top bar is 10.7%, the tray 12% and
  the panel 31%. The interface is not shrunk below its normal size on a small window: the Compact setting does that
  for a player who wants it (top bar 6.3%, panel 16.7% at 1440×900).
- **Combat** (map 90–100% of the width, at least 80% of the window's area): the panel folds away as a wave starts,
  so the map has the full width at every size; 83.2% of the window is uncovered map at 800×600 and 87.6–91.9% from
  1280×720 up. Nothing is left empty beneath the map: the tissue is painted to every edge of the window.
- **Before**, at 1440×900, the map's frame was 1070×669 CSS pixels, 55% of the window; the rest was page background,
  the top bar and the panel's column.

With the interface size set to Larger and to Compact (the skin, seven sizes): no card off the window, no overlap,
nothing cut, the page does not scroll.

## Speed

Real frames over six seconds, after a warm-up, at 1440×900 and pixel ratio 2, with 14 level-2 nodes and the same
shuffle of vessels in both builds. The canvas the new build draws is 2880×1800, 81% more pixels than the old
2140×1338.

| Scene | Frames a second, before | after | Script a frame, before | after | All main-thread work a frame, before | after |
|---|---|---|---|---|---|---|
| Heart, wave 10 | 60 | 60 | 1.90 ms | 2.64 ms | 3.84 ms | 4.63 ms |
| Liver, wave 6 | 56.2 | 56.3 | 2.62 ms | 3.38 ms | 5.00 ms | 5.79 ms |
| Stomach, wave 6 (48 pathogens) | 60 | 60 | 2.21 ms | 3.22 ms | 4.02 ms | 5.19 ms |
| Skin, wave 6 (44 pathogens) | 60 | 60 | 2.52 ms | 3.40 ms | 5.00 ms | 5.29 ms |

A frame at 60 a second has 16.7 ms; the new build uses about a third of it.

The new build at other sizes and settings (stomach and skin scenes): 1728×1117 59.8 and 59.7; 1920×1080 60 and 60
(canvas 3840×2160); 2560×1440 60 and 60 (canvas held to 4110×2312 by the High setting's pixel budget); Ultra at
2560×1440 60 and 58.5 (one 100 ms frame; canvas 5120×2880); Ultra, Medium, Low and Automatic at 1440×900 all 60.

The busiest moment of each organ's last wave ran without an error: the skin 53 pathogens, the stomach 52, the knee
42, the liver 32, the eye 26, the marrow 22, the kidney, spleen and lymph node 20, the heart 16, the lungs 8.

**One long frame, in both builds.** The liver scene drops one frame of 0.2–0.4 s just after its first combination
fires (wave time 29.0 s). The old build does the same at the same moment (350 and 267 ms from a cold start), it did
not happen with the profiler attached, and the longest stretch of script in a profile was 26 ms (a picture inked on
first use). It was there before this work and its cause was not found.

## Checked by hand, with real mouse and keyboard

- **A game**: a placed node (its menu), the organ (its card), an empty site (the build ring inside the window), a
  node built from the ring, the Panel tab folding and opening the panel, Start wave, a pathogen clicked where it is
  drawn (its own card), a node looked at during a wave, a white cell sent up a vessel, Speed by button and by key,
  Pause by button and by Space, Sound, the Menu (Restart this organ, Main menu, Back to the game), Escape.
- **The title and its pages**: Defend, Infect, Atlas, Shop, Field Guide, Make a challenge, Infect a Friend, Stats,
  Settings, How to play: each opens inside the window with every control on top.
- **Defend → Organs → the liver**: the question about leaving the organ in play, three nodes built, a wave started,
  Menu → Main menu, Continue: the wave carried on where it was.
- **Infect a Friend**, the whole way round: an outbreak drawn up for the lungs, the link made and copied (the
  clipboard was caught, nothing left the machine), the link opened, the outbreak defended, the result card.
- **Duels**, as the attacker: a mutation, a ready-made plan, Launch, an ability and a reinforcement sent from the
  live panel, Pause, Space, Resume.
- **The daily challenge, One Body One Life and Endless**: each started from the title and a wave run. The Daily
  Outbreak was started and its build phase checked; its wave was not run.
- **A replay**: watched, paused, resumed, rewound, its speed changed, left. Replays recorded by the new build also
  played in the old build, which reads the rules they were recorded under: the game's rules are unchanged.
- **An older save**: a game saved by the old build (the lungs, wave 2, 4459 energy, eleven nodes) was continued in
  the new build with every figure and node the same.
- **Settings**: every graphics choice changes the canvas (Low 1440×900, Medium 2160×1350, High and Ultra 2880×1800
  at this size) and is saved; particles, living tissue, damage numbers, screen movement and motion are saved and
  applied; the four interface sizes lay out without a fault.
- **Resizing during a paused wave** through 1024×768, 800×600, 700×900, 844×390, 600×400, 1920×1080 and 2560×1440
  and back: the game's state was the same at every step, the layout changed over to the phone and tablet layouts and
  back, the page never scrolled sideways, and the wave carried on afterwards.
- **Phone and tablet layouts** (844×390, 768×1024, 390×844), old build against new: the same places for the map,
  the bars and the panel (the tablet's top bar is 6 px taller).
- **The 3D page** loads and shows the same as before, without an error.
- **The production build**: none of the dev hooks used for these checks is in it.

## Found and fixed while checking

- The Pause and Sound buttons ignored real mouse clicks: their new pictures were rebuilt on every frame, so the
  button pressed was gone before the release. (Scripted clicks had passed.)
- The title's menu was drawn underneath the title's picture in the full-window layout.
- The in-game menu's lower buttons lay under the cell tray and the side panel.
- The organ's name broke into three lines above 1560 px wide and spilled out of its plate.
- The interface was too small on large windows (the top bar 4.4% of the height at 2560×1440): its size now follows
  the window.
- A first-time tip could cover build sites: with the panel open it now lies on the panel's foot; with the panel
  folded it takes the spot that covers least.
- The boss's bar, the wave's hint, a toast and the organ's label could cover build sites: clicks now pass through
  them, and they fade under the pointer.

## Not verified, and known limits

- **Full screen** could not be entered in the automated browser (it refuses the request). The button was seen to ask
  for it on a real click, and the layout was checked at full-screen sizes, but going in and out of full screen on a
  real display was not watched.
- **The machine** is an Apple M2 with 8 GB, not the 16 GB named in the brief; no other machine, no Safari and no
  Firefox was tried. Phones and tablets keep their earlier layouts and were compared by position only.
- **Kill flourishes**: the drawing for a kill by IgM was looked at; those for IgG, IgE, IgA, complement, a white
  cell and a burst are drawn by the same code from the game's own effects and were not each looked at in play. The
  callouts for runs of ten and twenty kills, and "Perfect synergy", have unit tests for when they fire but were not
  seen in play.
- **A tip during a wave** (the panel folded) still lies over the map, as it always did: it takes the spot that
  covers least, which at the Larger interface size on a small window can still cover several build sites until it is
  dismissed.
- **Bosses** are drawn larger, breathe and have their bar along the top of the map, but no separate entrance or
  death sequence was added for them: the card that introduces a boss not met before, its countdown tag and its
  second-phase ring are as they were.
- **Health states** follow the game's own bands (80, 60, 40 and 20% of health), which are part of the rules the
  replays are stamped with, not the brief's 76, 51, 26 and 11%.
- **The long frame on the liver** described above.
- **In Duels' attack mode** the abilities sit below the fold of the side panel at 1440×900, as they did before
  (they are also on keys 1 to 4).
