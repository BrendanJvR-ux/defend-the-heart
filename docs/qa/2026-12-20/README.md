# QA pass, overhaul phase 6 (2026-12-20)

Run on the dev server in the app's browser pane (Chromium, a Mac, device pixel ratio 2), on a test career that was
backed up first and restored after. Some states (a defeat, a victory, a late wave) were reached through the dev
build's hooks rather than by playing up to them.

## Screenshots

| File | Size | What it shows |
|---|---|---|
| 01-desktop-title.jpg | 1440×900 | The title: the beating heart, Continue, Defend and Infect, the shelf (Challenges locked) |
| 02-desktop-wave.jpg | 1440×900 | Wave 1: the top bar, the map, a tip above the cell bar (after the fix below) |
| 03-desktop-defeat.jpg | 1440×900 | A defeat with its three "Try next time" tips. The "Aim an IgG" note at the top came at wave 3 before the fix below |
| 04-desktop-heart-victory.jpg | 1440×900 | The heart's first clear: stars, seals, "Now open" |
| 05-tablet-title.jpg | 768×1024 | The title stacked: the heart above, the choices below |
| 06-tablet-wave.jpg | 768×1024 | A wave: the map full width, the panel below |
| 07-phone-landscape-title.jpg | 844×390 | The title on a sideways phone: short shelf names |
| 08-phone-landscape-wave.jpg | 844×390 | A wave on a sideways phone: the compact top bar in the side column |
| 09-phone-landscape-settings.jpg | 844×390 | Settings: the three volume sliders |
| 10-phone-landscape-defeat.jpg | 844×390 | A defeat on a sideways phone: the plate scrolls |
| 11-phone-portrait.jpg | 375×812 | An upright phone: asked to turn sideways (Play full screen where the browser allows it) |

## Checked

- **No sideways overflow** at 1440×900, 768×1024, 844×390 and 375×812 (page width equals the window's).
- **Accessibility audit** (script over the title, a game and Settings): no button, link or input without a name, no
  image without alt text, no visible button under 24 px. Focus outlines on buttons, the choices and the build ring.
  Live regions for the toast, tips, coach, wave banner and summary, the discovery card. The title's heading now reads
  "Defend the Heart" (it was spoken as one word, "DefendtheHeart"). Keyboard building: "Place by list" in the panel.
- **Reduced motion**: the title is drawn still, the storm's pulse and slow motion and the discovery's animation are off.
- **Graphics quality**: the title scene now follows the setting (its resolution: 2048×1536 on High, 1536×1152 on
  Medium, 1024×768 on Low at 1024×768 CSS px; and 30 frames a second on Low, counted at 60.5 / 60 / 30 draws a second).
- **Performance**: the heart's swarm (wave 7, 18–35 pathogens on the map) at 60 frames a second on all three
  qualities, none over 50 ms, 95th percentile about 18 ms; about 2 ms of script a frame. The simulation with 300
  pathogens: 1.3 ms a step on the heart, 1.8–1.9 on the marrow and the eye (tests/balance/perf.ts). The pane's
  numbers are only valid while it is on screen: hidden, it runs as a background page at a few frames a second.
- **A slow device**: after 600 frames of play with a quarter of them over 50 ms, the game suggests a lower Graphics
  setting, once a visit (`slowerQuality`, tested).

## Found and fixed in this pass

- A tip at the foot of the map covered the cell bar under it (since the bar moved under the map in phase 2): tips now
  sit above it, at its measured height.
- "Your build can set off a combination" named IgE, mast cells, complement, interferon and lymphocytes on a first
  heart, where none is open yet: there it now names the Immune Net only.
- "Mark the boss" told a first heart to send a basophil, not yet open there: it waits for a later organ's boss (the
  heart's own boss note covers its colony).

## Not checked

- Real phones and tablets (only the pane's emulated sizes), Safari and Firefox.
- The sound by ear (the ambience, the sliders' levels).
- A screen reader end to end (only the names and roles a reader would announce).
