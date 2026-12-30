# Defend the Heart

An anatomy tower defence drawn like a pen-and-ink plate. Pathogens come up the blood vessels towards an organ. You build lymph nodes beside the vessels between waves. During a wave you send immune cells up the vessels to meet the pathogens. Hold eleven organs, from the heart to the eye.

**Play it:** https://brendanjvr-ux.github.io/defend-the-heart/

It runs in the browser on desktop, tablet and phone (played sideways). It can be installed to a home screen and plays offline once visited.

## How it plays

- **Build between waves.** Choose a lymph node and stand it anywhere along a vessel's wall, on either side; the preview shows its reach, the vessels it covers and what it would cost you before you confirm. A node fires at every pathogen in its reach, on any vessel. Nodes cost **energy**, and kills and cleared waves earn more. A node placed since the last wave can be cancelled for a full refund; an older one can be sold for half. Before most waves, a tag on each vessel shows what is coming up it.
- **Send cells during a wave.** Click a vessel (or press its key) to send a white cell up it. Every cell costs energy. Pick another kind first, from the squares beside the map, to send that instead.
- **Spread them out.** Five nodes or more on one vessel bring 10% more pathogens up it, nine or more 20% (vascular overload). Four or more close together each work less well: 95%, 85%, then 75% (immune congestion). Later organs have special places by the walls that help the one node standing there, and narrow, wide and inflamed stretches. A node can be moved between waves for 20% of its price.
- **Grow your best nodes.** Evolve a node with energy into its second and third form (an IgM for 55, then 125: dear, so choose which), each with an ability of its own; aim IgG at the right bacterium; and set which pathogen each node fires at first.
- **Fever**, once an organ: for 6 s every pathogen slows and burns, at the cost of a tenth of the organ's health.
- **Repair what is damaged.** Some pathogens damage nodes for good: *Pseudomonas*' toxin wears down nodes near it, HIV seizes them one at a time, the flesh-eating strep tramples them, and every virus drains a little from the nodes it passes. A damaged node shows a health bar below it, and can be repaired between waves for energy.

### Lymph nodes

| Node | Role | Energy | What it does |
|---|---|---|---|
| **IgM** | all-rounder | 70 | Hits every pathogen the same. |
| **IgG** | sniper | 45 | Aimed at one bacterium: hits it twice as hard, every other bacterium half as hard, and barely touches viruses. |
| **IgA** | slower | 40 | Slows what it hits. |
| **IgE** | heavy hitter | 80 | Hits hard and far, but burns out after a few waves. |
| **Interferon** | antiviral | 55 | A field that slows every virus and burns two at a time, keeps white cells from being hijacked, and shields the nodes in it from viruses draining them. Opens on the liver. |
| **Complement** | amplifier | 50 | Marks what it hits so everything else hits it harder, most of all thin-walled bacteria. Opens on the lungs. |
| **IgD** | booster | 45 | Makes the nodes near it hit harder. Opens on the kidney. |

### Cells

| Cell | Energy | What it does |
|---|---|---|
| **White cell** | 25 | Walks out from the organ and fights everything it touches. |
| **Neutrophil** | 30 | Engulfs the first bacterium it meets, and dies doing it. |
| **Basophil** | 30 | Clings to a pathogen; everything then does it extra damage. Best on a boss. |
| **Lymphocyte** | 30 | Kills the first few viruses it meets. |
| **Mast cell** | 30 | Bursts at the first pathogen it meets, hurting everything close by. |

Keep white cells away from hijacker viruses: an infected cell turns on your nodes.

**Boss attacks.** Every boss has a signature attack, telegraphed by a wind-up (it nearly stops and a red ring fills round it). Enough damage during the wind-up interrupts it, staggers it and pays a little energy.

**Capsules.** From the heart's sixth wave, and from the second wave of every later organ, some bacteria come in a capsule that lets only 15% of the damage through (40% on Easy). Only an immune combination opens it, and opening one pays 12 energy. The map and the wave's card show which vessel they will come up, so a pair can be built there in time.

**Immune combinations.** Some nodes and cells work together, and set off a named effect when you pair them: Complement Cascade (IgG on complement-marked pathogens), Immune Net (a neutrophil on IgA-slowed bacteria), Antiviral Cascade (a lymphocyte's kill in an interferon field), Mass Degranulation (a mast cell by an IgE-struck pathogen) and Agglutination (IgM on complement-marked clumps). Combinations and fever raise **immune activation**: past its first line everything hits harder; past the red line a cytokine storm hits harder still but costs the organ health. Kills close together build a combo.

## The organs

Every organ has its own twist and a slight disadvantage, and ends with a boss. Each is tougher than the last, and which vessels the pathogens take changes every game.

| # | Organ | Health | Waves | Twist | Disadvantage |
|---|---|---|---|---|---|
| 1 | Heart | 20 | 9 + boss | The first organ: a guided tutorial, and one new idea each wave. | Racing pulse: pathogens move 5% faster. |
| 2 | Lungs | 20 | 5 + boss | Breathing: every few seconds everything in the vessels surges forward. | Mucus: nodes reach 5% less. |
| 3 | Liver | 24 | 5 + boss | Gut bacteria from the portal vein, and *E. coli* breaking out of the gut behind the map. It regrows after each wave, but at half health the gallbladder bursts and destroys two nodes. | Fatty liver: every node costs 5 more. |
| 4 | Kidney | 20 | 5 + boss | Filtration slows pathogens near the kidney; each wave comes tougher. | Stagnant blood: a pathogen left alive for 20 s splits off another. |
| 5 | Spleen | 22 | 5 + boss | It strikes back: each pathogen that gets through sends a free white cell back out up its vessel. | Enlarged: white cells move 15% slower. |
| 6 | Bone marrow | 24 | 5 + boss | Your white cell comes out stronger every wave. | Brittle bone: IgE burns out a wave sooner. |
| 7 | Stomach | 28 | 5 + boss | Acid burns pathogens near the stomach, but *H. pylori* feeds on it. | Churning: cells cost 15% more. |
| 8 | Lymph node | 29 | 5 + boss | Every leak weakens the nodes on its vessel; the boss, HIV, seizes nodes for good. | Fever: white cells have 20% less health. |
| 9 | Skin | 20 | 5 + boss | Pathogens enter through wounds partway along the vessels, and the wounds move every wave. | Inflamed: pathogens have 10% more health. |
| 10 | Knee | 20 | 5 + boss | A septic joint: each bacterium that gets in costs health every wave after. | Poor blood supply: white cells move 30% slower. |
| 11 | Eye | 22 | 5 + boss | Immune privilege: no white cells, only your nodes; antibiotic eye drops cost half. | Blurred: nodes fire 10% slower. |

## Modes and progression

- **Career.** Play the organs in order at Easy, Normal, Hard or Brutal, inside a **patient** you choose (an athlete, a child, a smoker and others, each changing the fight). The next organ to clear gives you three tries; fail all three and you go back to your last checkpoint (the heart, kidney, stomach, knee and eye). Losing an organ spreads infection to its neighbours on the body map.
- **Gold and the shop.** Every cleared wave pays gold, won or lost, and a win pays more. The shop sells lasting upgrades: node training, a stronger start, better cells, node variants, antibiotics and cosmetics.
- **Antibiotics.** Vancomycin for Gram-positive bacteria and gentamicin for Gram-negative, once a wave on one vessel. Bacteria grow resistant to what you use on them.
- **Stars, seals and contracts.** Up to three stars an organ, with rewards as they add up. Three mastery seals per organ in the Anatomy Atlas, each set giving a lasting perk. Contracts and Hard or Brutal replays of cleared organs pay extra gold.
- **Daily Outbreak** (once the heart's third wave is cleared): one named outbreak a day, the same organ, vessels and special rule for every player, changing at midnight UTC. Played with the same standard research by everyone, as often as you like; a win pays gold once a day, more for a streak, and every attempt has a score. A red wax seal on the menu marks a day not yet played, a gold one a day contained.
- **Sharing**: every end screen shares its result as text or a picture. All made on the device: nothing is sent anywhere.
- **Replays**: every organ played is recorded (where it began and each action, by simulation step); the last five can be watched again, with highlights, or saved as a file.
- **Endless** (once the career is complete): organ after organ, each bigger, with bosses at random and an infection that adapts to whatever kills it most. Seven bosses are met only here (the MRSA superbug, the trojan virus, the biofilm colony, the blood fluke, the mimic strep, the plague bacillus and the cytokine storm), and every fifth stage ends with the final boss, The Pandemic. Your best runs go on a leaderboard kept on your device.
- **Infect a Friend** (held back from the released game for now: the site and the itch.io ZIP are built without it, the dev server has it once the heart's second wave is cleared; `src/flags.ts`): build an outbreak and send it as a link; your friend defends an organ against it, and can answer with one of their own.
- **Duels**: either side of the fight under standard conditions (no upgrades or bonuses), never touching the career. **Attack an organ** against the AI's defence in a best of three, with a budget, mutation cards, infection spent live on squads and four abilities (surge, cloak, divide, provoke) and a pressure meter; **Hold an organ** against the AI's hidden outbreak; **Break my defence** shares a defence as a code and a link, checked when opened; a history of duels with rematches. Live play against other people needs a server: the interfaces and plan are in `docs/MULTIPLAYER.md`.
- **Pathogen Field Guide, Anatomy Atlas and Stats** record what you have met and done.

## Settings and accessibility

- Text size, reduced motion, music, sound effects, heartbeat and alarm volumes, damage numbers, screen shake, screen effects (the red edge and greying at low health), and graphics quality (Automatic unless you choose: it starts at High and draws less where that is slow; or Ultra, High, Medium, Low; the game plays the same at every level).
- Every key can be rebound.
- Colour is never the only clue: every node carries its letter and every pathogen its own shape.
- Speeds of ×1 to ×3, pause, and retrying a wave from its build phase.
- **Optional rules** (Settings; off unless you turn them on): research cards after cleared waves, events during waves, and optional challenges.

### Keys

| Key | Action |
|---|---|
| 1–5 | Pick a white cell, neutrophil, basophil, lymphocyte or mast cell |
| 1–4 (attacking in a duel) | Surge, cloak, divide, provoke; a vessel's letter aims squads up it |
| Q to ] | Send it up a vessel, in their order |
| F | Fever |
| Enter | Start the wave |
| Space | Pause |
| S | Speed |
| Z | Pathogen details |
| M | Sound and music |
| Escape | Close |

## Your data

- Your career, settings and progress are kept in this browser only. **Settings → Back up or restore** gives a code to move them to another device.
- **Play data** (organs played and lost, research and run cards chosen, upgrades bought, the tutorial, waves cleared, restarts, how long to the first kill and the first combination, boss attempts, shares, time played and days played, how smoothly the game draws) is also kept on this device only and is never sent anywhere. You can see, copy or clear it, or turn it off, in Settings.
- The game makes no network requests of its own beyond loading itself.

## Developing

Requires Node.js.

```bash
npm install
npm run dev        # http://localhost:5173/
npm test           # the test suite (Vitest)
npm run build      # type-check and build into dist/
```

- **Balance lab:** `npm run balance` plays 200 simulated careers of mixed skill and reports first-try wins per organ (about 8–10 minutes). `npm run endless` probes endless mode.
- **Deploy:** `npm run deploy` runs the tests, builds, and publishes `dist/` to the `gh-pages` branch (served by GitHub Pages).
- **3D prototype:** `play3d.html` plays one organ in 3D on the same simulation (`src/three/`).

### Where things are

| Path | What it is |
|---|---|
| `src/config.ts` | All tuning: nodes, cells, pathogens, difficulties, and every organ's map and waves. |
| `src/sim.ts` | The game rules and simulation, with no DOM. It runs in fixed steps of 1/60 s, so speed and frame rate never change an outcome. |
| `src/level.ts`, `src/geometry.ts` | An organ's routes, and the places along their walls. |
| `src/placement.ts`, `src/placeInfo.ts`, `src/placeArt.ts` | Free placement: where a node may stand, overload, congestion, special places and stretches; their words; their drawing. Its numbers are `CONFIG.placement`. |
| `src/draw.ts`, `src/ink.ts`, `src/organs.ts`, `src/bacteria.ts`, `src/bosses.ts` | Drawing, and the pen-and-ink look. |
| `src/career.ts`, `src/progress.ts` | The career, its save and permanent progress. |
| `src/store.ts` | The one place that reads and writes the browser's storage. |
| `src/main.ts` | The page: HUD, panel, menus, input. |
| `src/morph.ts` | Redraws a part of the page in place, so that a button being pressed is still there when it is let go. |
| `src/write.ts` | Writes to the page only where what it says has changed. |
| `src/callout.ts`, `src/phoneNotes.ts` | Where a card or a note stands over the map, clear of what the player needs to see; on a phone as one line where there is no room for more. |
| `src/watchPanel.ts` | The panel beside a replay: where it is, how it ended, the highlights to jump to. |
| `src/attack.ts`, `src/attackUi.ts` | Duels: budgets and plans, mutations, abilities, the AI on both sides, codes and links; and their panels. |
| `src/net.ts` | Interfaces for live multiplayer (lockstep commands, an authority that checks them), for a future server. |
| `src/replay.ts` | Replays: a starting state and every action by simulation step. |
| `src/howto.ts`, `src/guide.ts`, `src/inspect.ts` | How to play, the Field Guide and the pathogen card. |
| `src/experiments.ts` | The optional rules (research cards, events, challenges) behind their switches. |
| `src/telemetry.ts` | The local-only play data. |
| `src/sound.ts` | Sound and music, made on the fly with Web Audio. |
| `public/` | The web app manifest, icons and the offline service worker. |
| `tests/` | Rule tests, scripted players (`players.ts`), a page without a screen to test the drawing on (`fakePage.ts`), the phone windows the layout is held to (`phones.ts`) and the balance lab (`tests/balance/`: also the duel lab, `comboProbe.ts` for the immune combinations, `perf.ts` timing the simulation under a swarm and `leakProbe.ts` for state that keeps growing). `tests/fixtures/saves/` holds saves made by earlier versions, which must still load. |

`IMPLEMENTATION_PLAN.md` tracks the current polish work. `docs/README-history.md` is the old README: the design and balance history.

It began as a conversion of [The Last Ward: Siege of Goosebridge](https://github.com/BrendanJvR-ux/the-last-ward), a storybook tower defence.
