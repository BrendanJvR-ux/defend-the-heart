# QA: the Immune Evolution Update (2026-12-22)

What was measured and checked for the update's nine phases (named tower evolution, the pathogens' characters, combat
feedback, the Immune Research Laboratory, doctrines, the end screens), and what was not. It was released on 2026-12-22 on
the owner's say-so, after everything below was measured (main pushed; the live site built from ef28ce6, its 13 files
byte for byte the local build's; the live site played with real clicks on 2026-12-23: a first game, the laboratory,
a purchase, a doctrine, a hand-back and an end screen at the five window sizes, no console error). The game released
before it is commit 3c6a726 (local tag `checkpoint/pre-immune-evolution`).

## How it was checked

- **Tests.** The type check is clean and the whole suite (Vitest) passes on the final code: 56 files and 774 tests,
  8 skipped (684 after phase 4). The 90 new ones are the laboratory's, its interface's and the end screens'
  (`tests/lab.test.ts` 46, `tests/labUi.test.ts` 28, `tests/debrief.test.ts` 16). The type check and the whole
  suite were run once more after the end plate's correction (under "The end screens"), with the same result.
- **Simulated players.** Players of three skills (`tests/balance/population.ts`) played whole careers and single
  organs under the game's own rules: `economyProbe.ts` (what a career earns and how far it gets under each way of
  buying), `researchProbe.ts` (organs won at each amount of research, under each doctrine, and in the daily
  challenge), `densityProbe.ts` (how many kills a wave really holds). They play one way, around lymph nodes; what
  that cannot show is said where it matters.
- **A real browser with real input.** Google Chrome 159 run without a window on this Mac (Apple M2, 8 GB, macOS;
  Metal, not software drawing), driven over the DevTools protocol: real mouse presses and key presses at screen
  coordinates, at a set window size, on the development build of the working tree. It has its own profile, so no
  saved game of the player's was touched. Scenes were set up through the development build's hooks.
- **The app's own browser pane**, for one pass over the laboratory on a new career (read as text, the console
  watched).
- **A save made by the released build's own code**, read by this build (`old-save-check.ts`, below).
- **An independent review** of the laboratory's code by a second reviewer given the code and not the author's
  conclusions; its eight findings and what was done about each are listed under "The review".
- **Each fix taken out again.** For every review fix, the fix was removed, the tests were run to see one fail, and the
  source was restored and compared byte for byte. The same was done for the end plate's three corrections.

## Pictures

All are from the development build, drawn at pixel ratio 2 and saved 1,280 px wide.

`before/` is the released game before any change:

| File | What it shows |
|---|---|
| nodes.jpg | Every kind of lymph node at its three levels, as it was |
| pathogens.jpg | Every pathogen, as it was |
| shop-1.jpg … shop-4.jpg | The old shop's four pages |

`towers/` (phase 2):

| File | What it shows |
|---|---|
| forms-all.jpg | The seven kinds of node at their three forms |
| node-panel-three-forms.jpg | A node's panel: its three forms, the top one a silhouette until found |
| evolve-second-form-card.jpg, evolve-top-form-card.jpg | The panel before an evolution, with what it will gain |
| evolve-top-form-moment.jpg | The moment a node takes its top form |
| igg-arm-aimed-a.jpg, igg-arm-aimed-b.jpg | An IgG's arm turned to what it is aimed at |
| veteran-marks.jpg | The marks a node wears for what it has done |
| field-guide-defenders.jpg | The Field Guide's defenders, forms found and not found |

`pathogens/` (phase 3):

| File | What it shows |
|---|---|
| families-heart.jpg, families-lungs.jpg, families-marrow.jpg | The families on three organs |
| swarm-staph-mob.jpg, swarm-virus.jpg, swarm-strep-conga.jpg, swarm-rods-charging.jpg, swarm-tanks-coats.jpg | Each family in a crowd: the mob, the swarm, the conga line, the chargers, the tanks with their coats coming away |
| deaths-by-family.jpg | How each family dies |
| boss-introduction.jpg, boss-downfall.jpg, field-guide-boss.jpg | A boss's card, its end, and its page in the Field Guide |

`combat/` (phase 4):

| File | What it shows |
|---|---|
| strike-gallery.jpg | Every kind of strike at its three levels |
| hit-weights.jpg | The four weights of a hit |
| top-form-clamp.jpg, top-form-last-word.jpg, top-form-calamity-bolt.jpg, top-form-unmaker-chain.jpg | The top forms' own marks on their strikes |
| cell-reach.jpg, cell-brace.jpg, cell-feed.jpg | A white cell reaching, braced and feeding |
| feat-bound-and-broken.jpg | "Bound & broken" from real kills |
| feat-perfect-strike.jpg | "Perfect strike" in a real wave, with the Field Guide's note (the wave's title plate is still up only because the wave was run forward in an instant) |
| field-guide-feats.jpg, field-guide-signs.jpg | The Field Guide's feats and the top forms' marks |

`lab/` (phases 5 to 7):

| File | What it shows |
|---|---|
| room-hall-1440x900.jpg | The hall: seven departments, each with its progress and what is within the visitor's gold |
| room-antibody, room-cellular, room-organ, room-metabolic, room-advanced (‑1440x900.jpg) | The five research departments, a research inspected in each |
| room-doctrine-1440x900.jpg | The ten doctrines with their gains and costs |
| room-collection-1440x900.jpg, room-honours-1440x900.jpg | The looks; the stars, contracts and mastery |
| room-bonuses-1440x900.jpg | Every permanent bonus in force, in one list, and the shared kit |
| hall-1363x936.jpg, hall-1920x1080.jpg, hall-1280x720.jpg, hall-960x540.jpg, hall-844x390.jpg, antibody-960x540.jpg | The laboratory at other window sizes |
| purchase-confirm.jpg, purchase-moment.jpg | A dear purchase asked about; the moment after a purchase |
| journal-breakthrough.jpg, journal-doctrine-learnt.jpg | The journal page for a breakthrough and for a doctrine learnt (with a real click, during an organ) |
| hand-back-ask.jpg | Handing a department back: the gold returned and the share lost |
| doctrine-worn-keyboard-focus.jpg | A doctrine put on with Tab and Enter; the keyboard stays on the card now worn |
| collection-ask.jpg, collection-worn.jpg | A look asked about, and worn |
| loadout-organ-page.jpg | The doctrine chosen on the organs page, before a run |
| hud-organ-aid.jpg | The organ's reserve and repairs shown by its health |

`end/` (phase 8):

| File | What it shows |
|---|---|
| victory-first-clear.jpg, victory-more-menu.jpg, victory-960x540.jpg | A first clear, its "More" menu open, and at 960×540 |
| defeat-retry.jpg, run-over-third-failure.jpg | A defeat with tries left; the run over |
| daily-challenge.jpg, daily-outbreak.jpg, custom-challenge.jpg | The shared challenges (no research is advised: they are played with the shared kit) |
| endless.jpg | Endless |
| one-body.jpg, one-body-1363x936.jpg, one-body-1920x1080.jpg, one-body-challenge-compared.jpg | One Body, One Life, and a challenge link compared |

All thirteen were taken again after the end plate's correction (under "The end screens"), each as its screen first
appears, with nothing scrolled.

`performance/`: `crowd-134-stomach-no-research.jpg` and `crowd-134-stomach-full-research.jpg`, the crowd used for the
speed check.

`simulations/` holds the simulated players' tables as the probes printed them, organ by organ: the careers under each
way of buying and under the two dearer ladders, research held, the daily challenge, the doctrines for both kinds of
player and the two trials without a price, and the speed runs by window size. Two labels in them need a word. The
doctrine tables are headed "with the standard kit's research"; they were run on the kit without its four cheap lines
(58 ranks), which is the mid-campaign research named below. In `research-held.txt` the first table's last row is the
kit as it stood then (58 ranks, 82%); the table after it is the kit as it is now (66 ranks, 98%).

## The catalogue

`research-catalogue.md` is written by the game's own tables (`npx vite-node tests/balance/catalogue.ts`), so it cannot
drift from them: every research with its ranks, prices, what one rank does, its most, what it needs first and when it
begins; the ten doctrines; the sixteen looks; titles; the shared kit.

- 40 kinds of research, 191 ranks, 196,090 gold in all. The 23 the old shop sold keep their ids, names, prices and
  ranks bought (181,530 gold). 17 are new: 57 ranks, 14,560 gold.
- One currency, gold, as before. Nothing is sold for money; there is no second currency.
- Departments open with the campaign: Antibody Engineering, Metabolic Research and the Specimen Collection from the
  start; Cellular Immunity after 1 organ cleared; Organ Resilience after 2; Doctrines after 3; Advanced Immunology
  after 4. A closed department can be read and sells nothing. A save that already owns something in a department
  finds it open.
- Titles by share of all ranks: Laboratory Assistant, Research Student (10%), Research Fellow (25%), Senior
  Immunologist (50%), Professor of Immunology (75%), Director of the Laboratory (100%).
- A purchase of 500 gold or more is asked about first. A department can be handed back for 75% of today's prices.
  Doctrines and looks are never handed back.

**The new research's prices are the brief's ladders, kept after trying dearer ones.** Common research 15, 35, 70,
120, 200; specialised 50, 100, 200, 350, 550; advanced 150, 350, 750; doctrines 250 to 1,000. Two steeper ladders
were played by 18 simulated careers each (below): fewer careers finished the campaign under both, so the first
ladders stayed.

## The economy

18 simulated careers a row (5 weak players, 7 middling, 6 strong), each playing the campaign in order and buying
between organs by one rule. "Finished" is careers that cleared all eleven organs.

| How the career buys | Finished | By skill (weak, middling, strong) | Gold earned by those that finished | Spent | Games played |
|---|---|---|---|---|---|
| Nothing | 0 of 18 | 0/5, 0/7, 0/6 | (none finished; most stall at the liver) | | |
| The old shop's wish-list | 11 of 18 | 2/5, 3/7, 6/6 | 9,544 (7,742 to 14,767) | 7,690 | 21.3 |
| That list and the new research, turn about | 15 of 18 | 2/5, 7/7, 6/6 | 9,813 (8,614 to 12,543) | 8,340 | 15.0 |
| Whatever is cheapest, again and again | 18 of 18 | 5/5, 7/7, 6/6 | 8,571 (7,995 to 9,540) | 7,146 | 15.3 |
| Cheapest, from the old shop's research only | 9 of 18 | 0/5, 4/7, 5/6 | 10,311 | 8,468 | 34.9 |
| Cheapest, from the new research only | 0 of 18 | 0/5, 0/7, 0/6 | (stall at the spleen and stomach) | | |

What a first clear pays rises from about 250 gold on the heart to between 1,200 and 1,450 on the eye; a failed try
pays 16 to 120. A campaign played once earns about 8,500 to 10,000 gold, against 196,090 for everything: the first
research is within reach after one organ (15 and 20 gold a rank), the middle of each ladder takes a few organs, and
the top ranks (1,500 to 6,750 gold each) are for long play.

The dearer ladders that were tried:

| Ladders for the new research | Turn-about buyer finished | Cheapest-first buyer finished |
|---|---|---|
| As kept (15, 35, 70, 120, 200; 50, 100, 200, 350, 550) | 15 of 18 | 18 of 18 |
| 15, 35, 150, 500, 1,200; 50, 100, 400, 1,000, 2,000 | 7 of 18 | 18 of 18 |
| 25, 60, 150, 400, 900; 60, 150, 400, 900, 1,800 | 9 of 18 | 15 of 18 |

**Research held against organs won.** Every organ once, on Normal, 18 players an organ, no buying:

| Research held | Ranks, gold | Organs won | Weak, middling, strong | Health left in the wins |
|---|---|---|---|---|
| None | 0 | 17% (33 of 198) | 11%, 17%, 21% | 74% |
| A quarter of every rank | 50 ranks, 5,960 | 38% | 31%, 42%, 41% | 76% |
| Half of every rank | 112 ranks, 38,800 | 100% | 100%, 100%, 100% | 96% |
| All of it | 191 ranks, 196,090 | 100% | 100%, 100%, 100% | 100% |
| The shared kit | 66 ranks, 5,180 | 98% | 95%, 99%, 100% | 87% |

Two things follow, and neither is new with this update. With no research the simulated players do not get past the
liver: the campaign has leaned on the shop since before the laboratory (the released build's own players stall in the
same place). And what is bought matters more than how much: the shared kit's 5,180 gold wins 98%, a quarter of
everything (5,960 gold) wins 38%.

## Fair play

| Mode | Research in force | Doctrine | How the player is told |
|---|---|---|---|
| Campaign, endless | The player's own | The one worn when the organ began | The laboratory's bonuses page |
| The daily challenge, the Daily Outbreak, custom challenges | The shared kit, the same for everyone | None | On their cards, on the bonuses page and in the doctrines' room |
| Duels, Infect a Friend | None (as before the update) | None | Their own pages |
| One Body, One Life, and its challenge links | The player's own | The one worn | The run's page; a link's comparison says each side played with their own research |

The shared kit (`STANDARD_KIT`, 66 ranks, 5,180 gold at today's prices) is a mid-campaign set: node training at 10,
10, 10, 8, 5, 5 and 3, cheaper cells, one more starting node, the cheaper first node, long-lived IgE, starting energy
2, and the four cheap lines (affinity, synthesis, recognition, germinal centres) at rank 2.

The daily challenge with the kit, every organ, 12 players an organ:

| Twist | Organs won | Weak, middling, strong |
|---|---|---|
| Hard day | 78% | 64%, 86%, 80% |
| Lean start | 73% | 73%, 73%, 73% |
| Fragile organ | 75% | 76%, 77%, 73% |
| Cell rush | 95% | 91%, 98%, 96% |
| Veterans | 95% | 97%, 93%, 95% |
| Bare vessels | 11% | 9%, 11%, 13% |

Bare vessels is very hard whatever is held: 15% with half of every rank and 30% with all of it (6 players an organ).
That is the twist, not the kit; it was so before the update and is left as it was (see "Recommendations").

A replay holds the whole starting state, research and doctrine included, and the ops; the rules stamp is unchanged
(`beg31k`), so replays recorded by the released game play as they did, and one recorded now carries its research
with it. Research bought in the middle of an organ is part of the recording.

## Doctrines

Ten, each a gain with a price (the catalogue has their words and prices). One is worn; it is fixed when an organ
begins. Every organ once on Normal, 12 players an organ (132 games a row; the same players and the same games in
every row), holding mid-campaign research at which the simulated players still lose some organs, so that a
doctrine can show: the shared kit without its four cheap lines (58 ranks, 4,880 gold). "Plain" players build around
lymph nodes; "combination" players also seek the node combinations.

| Doctrine | Organs won, plain players | against none | Combination players | against none |
|---|---|---|---|---|
| None | 84% | | 89% | |
| Rapid Response | 92% | +8 | 93% | +4 |
| Glass Cannon | 92% | +8 | 89% | 0 |
| The Citadel Doctrine | 90% | +6 | 89% | 0 |
| The Last Stand | 84% | 0 | 89% | 0 |
| Controlled Calamity | 84% | 0 | 90% | +1 |
| The Cellular Army | 79% | −5 | 88% | −1 |
| Fortress Body | 79% | −5 | 84% | −5 |
| The Efficient System | 79% | −5 | 80% | −9 |
| The Widow's Web | 75% | −9 | 80% | −9 |
| The Executioner | 72% | −12 | 78% | −11 |

How to read it. The simulated players do not change how they play when they wear a doctrine. So a doctrine whose
price falls on something they do not lean on (white cells, evolving, the free cell each wave) reads as a gain, and
one whose price falls on what they do lean on (IgM's rate, the cost of nodes, damage, energy) reads as a loss,
whatever its gain would be worth to a player who used it. Two trials show this: with their prices taken away, The
Widow's Web won 81% and The Executioner 82%, about the same as no doctrine (84%), so these players get nothing from
a longer IgA slow or a harder aimed IgG strike; the whole of those two rows is the price. The table therefore shows
that every doctrine has a real price and that none is a free upgrade for every kind of play; it does not show what
each is worth to the play it is meant for. The numbers were adjusted twice on such runs before these (the Citadel,
the Executioner, Glass Cannon, Rapid Response, the Efficient System, the Last Stand and the Web were all softened
or sharpened); a first run of Rapid Response at 10% and 15% won 96%, which was too close to free.

## Saves

`old-save-check.ts` builds a rich save with the released build's own code (232,490 gold, 92 ranks of 23 kinds of
research, 3 looks, a game in progress at wave 2 of the kidney), reads it with this build, and plays the same organs
by the same simulated player under both builds' rules. Run again on the final code, every line passed:

- the save is read, not set aside; gold, every research at its rank, cleared organs, best results, looks owned and
  worn, difficulty, the tutorial flag, endless records, totals and the game in progress are all kept; every field of
  the old save reads back unchanged;
- no new research appears from nowhere, and no doctrine is owned or worn;
- saved by the new build and read again, the text is the same; the old build can still read the new build's save;
- every perk the old build gave that career is the same in the new, and the new build adds none;
- the game in progress resumes as the same game, and is still the same 45 seconds into its next wave;
- 18 whole organs played by the same simulated player end the same under the old rules and the new.

Also covered by tests: a tampered save cannot hold more than the laboratory sells (and the review tried 1,805
tampered saves without finding one that could); gold never goes below zero; no rank is bought twice or past its last;
buying and handing back can never make gold (every round trip loses a quarter); a purchase is one checked
transaction.

## The end screens

After a run the plate shows the gold earned and the gold in all, what is newly open or newly within reach in the
laboratory, the node that did the most, the pathogen that cost the most health, and one research recommended from
what actually went wrong in that game (viruses that kept arriving, a bacterium or a boss that got through, a storm,
white cells lost, a lack of energy, breaches), with whether its next rank is within the player's gold. Three actions
come first; the rest are under "More".

| Screen | First action |
|---|---|
| Defeat, the wave can be tried again | Retry wave N |
| Defeat, it cannot | Restart the organ |
| The run over (a third failure) | Back to the checkpoint organ |
| Victory | Next organ (after the last organ: Start endless) |
| The daily challenge, a custom challenge | Retry wave N, or Play it again |
| Daily Outbreak over | Daily Outbreak |
| One Body run over | A new run |
| Endless over | Again |

The second action is always Research Laboratory (it opens at the research recommended, when there is one) and the
third is Infect a Friend, once that mode is open to the player. On a victory the first action is the next organ, not
a retry: there is nothing to try again. The screen between two endless stages is an interval and has no debrief.

The laboratory opened from an end screen returns to that screen. Each research says on its page whether it works at
once (also in the organ being played) or begins with the next organ started; what is set when an organ begins (the
reserve, repairs, the second chance, the emergency response, the doctrine) is never changed in the middle of one.

The plate keeps below the top bar and inside the window. When it is taller than the room it has, it scrolls inside
itself, and the three actions and "More" stay in sight in one foot at its bottom, whatever is written above them.

Checked with real clicks in the windowless Chrome, nine screens at the brief's five sizes, 45 checks, all clean. A
check is clean when the plate's top is below the bar's bottom, the plate is inside the window, its heading is in
sight as it first appears, the three actions and "More" are in sight and inside the plate, the first action is the
one under the pointer, nothing lies over the side panel, and the page itself does not scroll. The actions take one
row, and two at 960×540. In the table, "fits" means the whole plate is in sight and "scrolls" that it scrolls inside
itself with its foot staying put.

| Screen | 1363×936 | 1440×900 | 1920×1080 | 1280×720 | 960×540 |
|---|---|---|---|---|---|
| A first clear of the heart, with the first-time tip and "Now open" | scrolls | scrolls | scrolls | scrolls | scrolls |
| A defeat with tries left (the lungs, try 1 of 3) | scrolls | scrolls | fits | scrolls | scrolls |
| The run over (a third failure) | fits | fits | fits | fits | scrolls |
| The daily challenge, won | fits | fits | fits | fits | scrolls |
| Daily Outbreak over | fits | scrolls | fits | scrolls | scrolls |
| A custom challenge, lost | fits | fits | fits | scrolls | scrolls |
| Endless over | fits | fits | fits | scrolls | scrolls |
| One Body run over | scrolls | scrolls | fits | scrolls | scrolls |
| One Body, a challenge link compared | scrolls | scrolls | scrolls | scrolls | scrolls |

Also measured: a defeat that cannot be tried again ("Restart the organ" first), clean at the five sizes; the first
clear at 1024×768, clean, on two rows; "More" opened by a real click at 1440×900 and 960×540, all its buttons in
sight without the plate moving, and closed again; the Paused plate, below the bar at 1440×900, 1920×1080 and
960×540. At 844×390 the game is laid out for a phone on its side, with the bar beside the map and not over it; the
plate fills the map there with its actions in sight. The first clear was measured again on the production bundle
(under "Development tools and the production bundle").

The run over was staged on a career that had played the heart: the lungs' second wave lost three times, with real
clicks on Start wave and on Retry, the third failure locking the heart again and Infect a Friend still offered. On
the daily challenge, the Daily Outbreak and the custom challenge the plate says that the mode is played with the
standard kit; on the challenge link it says that each player used their own research and doctrine.

## Window sizes

The laboratory's ten pages (the hall, the seven rooms, the honours and the bonuses list) were opened with real clicks
at seven sizes and audited: every tab inside the window and its label inside the tab, nothing off the window, no
card over another, the page not scrolling sideways, every button reachable.

| Career | 1363×936 | 1440×900 | 1920×1080 | 1280×720 | 960×540 | 1024×768 | 844×390 |
|---|---|---|---|---|---|---|---|
| New player (nothing researched, 120 gold, nothing cleared) | clean | clean | clean | clean | clean | clean | clean |
| Mid career (3 ranks, 5,200 gold, 4 organs cleared) | clean | clean | clean | clean | clean | clean | clean |
| Everything researched, every doctrine learnt | clean | clean | clean | clean | clean | clean | clean (after the fix below) |

210 checks in all. The first pass found one fault, at 844×390 only: the open tab's name, in bold, stuck out of its tab
by 3 px ("Metabolism"). The tabs' picture and lettering are now a little smaller in a short, narrow window; that size
was audited again and is clean.

In the app's own browser pane (1024×768), on a new career: the hall, the Antibodies room with a research inspected
("20 more gold needed", no purchase offered), and the closed Doctrines room ("Opens when you have cleared 3 organs.
You can read them now; none can be learnt yet.", eleven cards, no Learn button). The console stayed empty.

## Speed

Real frames over six seconds after a warm-up, in the windowless Chrome, pixel ratio 2, the development build. The four
scenes are the last record's own (14 nodes raised to their top forms, the same shuffle of vessels), so the first table
compares like with like. A frame at 60 a second has 16.7 ms.

At 1440×900, no research:

| Scene | Frames a second, released game | now | Script a frame, released game | now |
|---|---|---|---|---|
| Heart, wave 10 | 60 | 60 | 2.64 ms | 2.58 ms |
| Liver, wave 6 | 56.3 | 60 | 3.38 ms | 3.61 ms |
| Stomach, wave 6 (48 pathogens) | 60 | 60 | 3.22 ms | 3.66 ms |
| Skin, wave 6 (44 pathogens) | 60 | 60 | 3.40 ms | 3.92 ms |

At the other sizes (frames a second; script a frame for heart, liver, stomach, skin):

| Window | Frames a second | Script a frame | Longest frame |
|---|---|---|---|
| 1363×936 | 60 in all four | 2.47, 3.41, 3.34, 3.59 ms | 16.8 ms |
| 1920×1080 | 60 in all four | 2.21, 3.20, 3.33, 3.52 ms | 16.8 ms |
| 1280×720 | 60 in all four | 1.84, 2.74, 2.83, 3.10 ms | 16.8 ms |
| 960×540 | 60 in all four | 1.85, 2.56, 2.67, 2.99 ms | 16.8 ms |

The game's speeds, on the stomach's wave 6 at 1440×900, changed with real clicks on the speed button:

| Speed | Frames a second | Script a frame | Game seconds a real second |
|---|---|---|---|
| ×1 | 60 | 3.71 ms | 0.90 |
| ×1.5 | 60 | 2.91 ms | 1.33 |
| ×2 | 60 | 2.99 ms | 1.74 |
| ×3 | 60 | 3.15 ms | 2.33 |

(The game's clock reads under the speed named because of the game's own short slow motion on big moments, which is
the same in the released game.)

With everything researched (191 ranks), Rapid Response worn and 19 to 22 nodes at their top forms: heart 60 frames a
second, 2.24 ms of script a frame; liver 60, 2.77; stomach 60, 3.05; skin 60, 3.29.

A crowd of 134 pathogens on the stomach (50 viruses, 30 Staph, 24 pneumococci, 20 E. coli, 10 Klebsiella) under 14
top-form nodes: with no research 60 frames a second, 3.54 ms of script and 5.88 ms of all main-thread work a frame;
with everything researched 60, 3.59 and 6.10. No frame was longer than 16.8 ms.

No console error or warning in any run. One long frame (66.6 ms) was seen once, on the skin scene in one run with no
research; it did not come back in the other runs.

**What this does not say.** The machine was not quiet (other programs were busy throughout) and has 8 GB, not the
16 GB the brief names. The numbers are from the development build; the production bundle was built and run (below)
but not timed. No other machine and no other browser was tried.

## Reduced motion

Two readings of the screen 0.8 s apart, with the game held still: with Reduced motion on and Living tissue off, 0 to
1 pixel had clearly changed; with motion on, about 20,000. With Reduced motion alone the blood in the vessels still
flows, as in the released game: it has its own switch (Living tissue). The update's poses, the wind-up and the cells'
manner follow Reduced motion.

The laboratory's purchase moment, one rank bought with a real click: with Full motion, 18 animations were running
120 ms later, five coins were crossing to the research and the purse counted down from 900 to 880; with Reduced
motion, no animation, no coin, and the purse read 880 at once.

## Development tools and the production bundle

The inspection hooks (`__lab`, `__labCheck`, `__labMigrate`, `__scene`, `__swarm`, `__bench`, `__streak`, `__cells`
and the older ones) live inside `import.meta.env.DEV` and are taken out of a production build. A production bundle of
the final code was built and searched for each of their names: none is there (0 occurrences of each of 19 names in
every built file), and the built page has no `__` name on its window at all.

The bundle was then served (`vite preview`) and used with real clicks in the windowless Chrome:
- a first game on the heart: Defend, Start playing, Normal, the tutorial skipped, an IgM placed on a site (200 energy
  to 130), wave 1 started and played at speed 3 to its end (17 of 20 health, on to wave 2);
- the laboratory, on a save holding 3,000 gold: one rank bought (2,980, still there after a reload); The Citadel
  Doctrine learnt, with its journal page, and worn (2,730); Antibody Engineering handed back for 26 gold, 75% of the
  35 its two ranks cost today, the doctrine kept (2,756, and the same after a reload).

No console error or warning. The bundle also loaded in the app's own browser pane.

The bundle was built again after the end plate's correction and searched again: none of the 19 names. On it, with
real clicks: a saved game on the heart carried on with Continue and its last wave played at speed 3 to the victory;
the end plate measured at the five sizes (clean; it fits at 1920×1080 and scrolls inside itself at the other four);
"More" opened, its six buttons in sight, and closed; the laboratory opened from the plate with a research already
inspected (IgG precision, in Antibodies) and left by "Back to the hall" and "Back to the result", which returned to
the plate with its first action under the pointer; then the purchase, the doctrine and the hand-back above once
more, with the same sums (2,980, 2,730, 2,756, each kept after a reload). No console error or warning from the game
(the preview server has no favicon, and the browser's own request for one is refused). The rebuilt bundle loaded in
the app's own browser pane with an empty console.

Through `__lab` any gold, the organs cleared, every research at any rank (or any share of all research), every
doctrine learnt and the one worn can be set; `__swarm` places crowds of any pathogen; `__scene` builds a wave with
any nodes at any level; `__labMigrate` reads a save's text as the loader would and reports what was kept;
`__labCheck` tries the laboratory's sums on a copy of the career (it buys all the career can afford, then hands
every department back) and reports that gold never went below zero and that the round trip made none.

## The review

A second reviewer read the laboratory's code and reported eight findings. All eight were acted on; each fix has a
test, and each was taken out again to see that test fail.

| # | Finding | What was done |
|---|---|---|
| 1 | An endless stage carried on from its save (a reload, or Continue after a stage was won) started with no reserve and no doctrine, and with less energy and fewer cells than its own Stage button gives | The save written when a stage is won is recognised as a stage not yet begun; carrying it on starts it exactly as the button does, under the doctrine worn then. Seen in the browser: Continue on such a save started stage 2 of the lungs with full energy, cells, reserve and the doctrine worn |
| 2 | A smoker or a child patient wrote over the reach or the pathogen health that research or a doctrine had set | The patient's body is now laid over them, never in their place |
| 3 | Research handed back in the middle of an organ was said to leave the organ its reserve, but a reload or a wave tried again dropped it | A resumed game keeps what its save holds, bounded by the most the laboratory can ever give (a test ties that bound to the catalogue) |
| 4 | The emergency response came late, or not at all, when the breach that took the organ to a third was the one that ended the wave | It is also looked at when a wave ends (not after the last wave, when nothing is left to spend it on) |
| 5 | A hand-back returns 75% of today's prices, which for ranks bought before the price rise of 9 December 2026 is more than was paid | Kept, and said plainly in the code and on the page ("of what they cost today"). See "Known limits" |
| 6 | The end screen's findings forgot what got through before a reload or a wave tried again | The tally of breaches is saved with the game and read back with care |
| 7 | Fortress Body said it shrugs off "2 more breaches"; it is 2 health | The wording now says what it does |
| 8 | Handing back a department that was open only because the save owned something in it closed it | It stays open |

The review also tried, and found sound: 1,805 tampered saves; 120,000 random purchases, hand-backs, doctrines and
looks (gold never below zero, nothing made from nothing); that a purchase is paid once; that the old research gives
the same perks in the old code and the new; that every text matches the number it runs on; eight scripted games
identical when played twice; every action the pages offer answered; 2,472 states of the pages drawn without an
error.

## Found and fixed while checking

- The tab that stuck out of its place at 844×390 (above).
- The development hook `__swarm` threw on organs whose entries fork (it placed pathogens on an entry that is not a
  vessel), and every frame after it failed to draw. It now places them on vessels. Development only; the scenes
  were measured again after the fix.
- A speed script's research setting silently failed, so its "everything researched" rows had run with none; the rows
  above are from the run made after that was put right.
- At the start of a purchase the purse could read one more than it held for a single frame (a frame's own time can
  be a moment before the click's). The count is now held at its start; three purchases afterwards counted 900 to 880
  with no such frame.
- The end plate ran under the top bar. The debrief makes the plate some 230 to 300 px taller than the released
  game's, and a plate taller than the room below the bar had its top (the first-time tip, or the "Level 1 complete"
  line) behind the bar: at 1440×900 the plate ran from 6 px to 894 px, and the bar ends at 64. The first audit of
  the end screens tested only that the plate was inside the window, so it passed; the fault showed when this
  record's pictures were set beside a later one. The plate now keeps below the bar, as the menu's pages already
  did, and the audit tests for the bar.
- "More" lay below the fold of a plate that scrolls: only the three actions were kept in sight. The actions and
  "More" now share one foot kept at the plate's bottom.
- The strip of paper under that foot added 8 to 14 px to scroll on plates that would otherwise fit. It is a shadow
  now, which adds none.

The last three were found after the record's first commit. Each has a line in `tests/labUi.test.ts` and was taken
out again to see that test fail; the end pictures were then taken again and the bundle built again.

## Not verified, and known limits

- **Not watched as motion.** The update's animation (poses, wind-up, deaths, the purchase flourish, boss entrances)
  was judged from still frames, tests and measured pixels, not watched running by a person. The top form's sound was
  not heard.
- **Not tried:** full screen on a real display; Safari, Firefox; another machine; a phone held upright (the
  laboratory is not laid out for a portrait phone).
- **Perfect strike** was seen once, in a real wave run forward in the browser, with the IgG put on its site by the
  rules' own function and not by a click on the build menu. It needs an aimed IgG whose one strike takes half of its
  target's whole health: with no IgG research a strike on Staph takes about a third, so a new player will not see
  this feat until IgG is trained or boosted.
- **The simulated players play one way.** They build around IgM and do not play the IgA or IgG styles that The
  Widow's Web and The Executioner are for, so those two read as losses for them, and Controlled Calamity shows only
  with players who use combinations. Those three doctrines' worth to the players they are meant for was not
  measured; a person's playtest is the way to settle it.
- **The hand-back's refund.** 75% of today's prices. For ranks bought before the 9 December 2026 price rise that is
  up to 112.5% of what was paid, once: buying again costs today's price, so nothing can be made by going round. It is
  the owner's call whether to keep it or to lower the share.
- **A resumed game's reserve** is bounded by the most the laboratory sells, not by what the career holds today (so
  that a hand-back in the middle of an organ keeps its promise). A save edited by hand can therefore hold a reserve
  it did not buy, as it can already hold energy.
- **The end plate's foot.** Along the plate's bottom the foot's paper covers the plate's inner hairline (it has to
  cover what scrolls beneath it). At 960×540 the foot holds two rows of actions and "More", 125 px of the plate's
  458, which leaves about 330 px for what is above it.
- **With no research the simulated players do not finish the campaign**, as before the update.
- **Bare vessels**, the daily twist, is very hard at any research.
- **Left out on purpose** because the game already sells the same thing under another name, or has no rule for it to
  stand on: Cellular Endurance and Enhanced Phagocytosis (White cell training), Efficient Recruitment (Cheaper
  cells), Energy Reserves (Starting energy), Immune Coordination (IgD boost), Clonal Expansion (Extra starting node),
  Adaptive Memory (Memory response); and High-Affinity Binding, Resource Reclamation, Opsonisation and Complement
  Activation, Protective Barrier and Local Immunity, Inflammation Control, Rapid Mobilisation, Scientific
  Breakthrough, Veteran Leukocytes and Cellular Recovery. No new kind of look was added to the sixteen; titles are
  earned from research, not sold.
- **Older, still there:** the game comes back paused after leaving a replay; one long frame on the liver's first
  combination; abilities below the panel's fold in Duels' attack mode; "Make the link" below the fold in the Infect a
  Friend planner; the wave figure slightly cut at 1024×768; the Panel and pin buttons over the end plate's corner at
  960×540; the One Body run-over heading names the organ, not the run.

## Found after the release

- **An end screen could say that more health was lost than the organ had.** Seen on the live site on 2026-12-23: a
  spleen with 22 health, and "12 of the 23 health lost to breaches". The game's records of health lost took a
  breach's whole cost even when the organ had less left. The build released on 2026-12-22 has this. It is corrected
  in a commit after this record's (the records keep what the organ lost; tests/breachTally.test.ts), released on
  2026-12-23: the live site then read "11 of the 22 health lost to breaches" for the same organ left to fall, with
  leaks of −11, −9 and −2.

## Recommendations

1. A playtest by people of the three doctrines above, and of the first hour with no research.
2. Ease Bare vessels, or pay more for it.
3. Decide the hand-back's share.
4. Time the production bundle on a quiet 16 GB machine, and try Safari and Firefox.
