# Development progress: the commercial brief (from 2026-12-15)

The brief asks for seven large systems, in ten sections, built in seven phases. It is several weeks of work, so it is
done phase by phase, each tested and committed before the next. This file records what is done, what is not, the
decisions taken, and the exact next step. IMPLEMENTATION_PLAN.md keeps the history of the earlier polish phases.

Rules kept throughout: nothing that works is removed; saves stay compatible; the pen-and-ink, watercolour look stays;
nothing is shipped to the live site without the owner's say-so; analytics stay in the browser; no feature is called
done unless it works and is tested.

## Where the game already stood (audited 2026-12-15)

| Brief section | Already in the game | Missing |
|---|---|---|
| 1. A living body | the heart beats (systole/diastole shape, base fixed, apex lifts), its rate rises 66→116 a minute as health falls, with a lub-dub in time; the lungs breathe and swell on Inhale; other organs swell slowly; a hit jolts the organ, flashes it red and sends a red ripple down the vessel; blood flows along every vessel | health states shown on the organ itself, irregular beats, an ECG, a red edge at low health, a failure animation, a recovery animation, an alarm with its own volume, a setting for screen effects |
| 2. Chain reactions | complement cascade and pore burst, IgM net, IgA tether and slow, IgE bolt and shock ring, interferon field, mast burst, basophil marking, neutrophil engulf; distinctions include a chain reaction | named combinations between kinds, a combo counter and streaks, an immune activation meter, a cytokine storm, combination statistics |
| 3. Roguelike run | research cards (34, five rare) and six random events, behind Settings → Experimental | the One Body, One Life mode itself: patients, seeds, routes, rarities, run death, end-of-run screen |
| 4. Attacker mode | none in the code (an earlier attacker-mode session left no branch) | everything |
| 5. Presentation | much: wear by health, node recoil, IgE charge, status marks, stack counts, approach warnings, damage numbers, shake, graphics quality, SFX and heartbeat volumes | vessel pulse with the beat, infected-vessel look, node evolution by level, a vitals panel |
| 6. Sharing | a daily challenge (after the heart), streaks, a local leaderboard for endless | Daily Outbreak from the menu at once, result cards, challenge links, highlights, creator mode |
| 7. Bosses | eleven, one per organ, an intro card, second phases on five, a defeat animation | the seven new archetypes and a final boss |
| 8. Balance and analytics | the balance lab; local play data (never sent) | hooks for the brief's new events |
| 9. Technical | fixed 1/60 s steps (speed and frame rate never change a game), seeded randomness, versioned saves with migrations, graphics levels | object pooling where it matters, more profiling under swarms |

## Decisions

- **The organ is not made 30–50% larger.** Every organ's build sites, vessels and the bead ring are laid out around
  its present size, and the balance lab's numbers depend on those distances. Enlarging it means relaying eleven maps
  and rebalancing all of them; the living-organ work makes it the focal point instead. Revisit only with new maps.
- **There is no brain organ** (it was removed from the career long ago; saves that mention it are migrated). The
  brief's brain examples are not built.
- **Real-time multiplayer needs a server.** Phase 6 builds the asynchronous challenges (codes and links, no
  accounts), the AI attacker, and the interfaces a server would plug into, with a deployment plan; no fabricated
  players or rankings are shown.

## Phase 1: visual foundation (first part done, 2026-12-15)

The organ's condition is read from its health in `src/vitals.ts` (pure, tested), with every threshold and strength
in `CONFIG.vitals`. It is drawn and heard only: the simulation is untouched, so the balance lab's numbers cannot move.

| Item | Status | Notes |
|---|---|---|
| Health bands (80/60/40/20/0) | ✅ | `bandOf`: Stable, Stressed, Damaged, Severe, Critical, Failed. `conditionOf` gives each sign's strength, growing smoothly (nothing jumps when a bead is lost) |
| Condition on the organ itself | ✅ | three layers made once per organ and cached, each the organ's own shape: an inflamed red flush (from 85%), seeded plum bruises of damaged tissue (from 60%), the colour draining out (from 20%). Every organ gets them; the eye also clouds (a milky lens and haze) |
| Irregular, urgent beats; breathing effort | ✅ | the heart's rate already rose with damage; now from 40% its beats come weak and some are dropped (seeded by beat, so each frame agrees), and a dropped beat is silent. The lungs breathe deeper and faster as they weaken and catch when irregular; the other organs' pulse swells more and less evenly |
| ECG in the top bar | ✅ | `src/ecg.ts`: a strip on graph paper with P, QRS and T waves, running with the beat (pausing stills it, speed quickens it), irregular and ragged as it weakens, red when critical, flat once failed; beats a minute beside it, and the condition in a word that flashes when critical (underlined with reduced motion). Hidden on phones, where the top bar keeps its four figures |
| Red edge at low health; Screen effects setting | ✅ | from 40%: a red wash at the map's edges pulsing with the beat; when critical, the tissue greys. Settings → Screen effects On/Off |
| Critical warning and alarm | ✅ | entering the critical band in a wave, a toast says so once; a soft two-note bell every 2.6 s while critical. Settings → Alarm On/Quiet/Off (its own sound bus) |
| Organ failure animation | ✅ | at 0: the organ greys, sinks, cracks in ink, its last beats slow and fade, the blood stops flowing, the ECG runs flat with a long monitor tone; the defeat screen waits for it (2.2 s; 0.7 s with reduced motion, without the sinking or beats) |
| Recovery animation | ✅ | when the organ regains health (tissue repair, regeneration): a pale green wash over it that fades, "+N recovered", and a rising shimmer |
| Vessels pulse with the beat | ✅ | the blood in every vessel surges with each beat and eases between (steady with reduced motion) |
| Organ 30–50% larger | ✗ decided against | see Decisions |
| Slow motion at failure | ➖ | the game already stops at defeat; the failure plays over the stopped map. A slowed last second before defeat would need the sim to know the next leak is fatal, which it doesn't |

Full suite: 375 passed, 8 skipped (one older test listed the display flags exactly and was updated for the new one). Tested: `tests/vitals.test.ts` (bands, every sign 0 at full and only growing, the edge and grey thresholds, seeded
irregular beats, the ECG's spike and flat line, the two new settings). In the browser: the lungs and heart at every
band, the critical toast, the failure (the defeat screen hidden while it plays, shown after), the settings saved, the
phone top bar. No console errors.

Phase 1's remaining visuals were finished after Phase 7 (below), so nothing is left from it.

## Phase 2: combat depth (done, 2026-12-15)

All in `src/synergy.ts`, every number in `CONFIG.synergy`. Nothing uses the game's random source, so a game still
plays out the same every time (tested).

| Item | Status | Notes |
|---|---|---|
| Complement Cascade (IgG + Complement) | ✅ | an IgG strike on a pathogen with 3+ marks bursts it (9 a mark) and spreads to marked pathogens within 80 (6 a mark), on from any it kills, 3 deep at most; the marks are spent, each pathogen caught once. Drawn as rings of protein pores and torn membrane |
| Immune Net (IgA + Neutrophil) | ✅ | a neutrophil engulfing an IgA-slowed bacterium takes one more slowed bacterium within 70, free (no bosses). A mesh drawn tight |
| Antiviral Cascade (Interferon + Lymphocyte) | ✅ | a lymphocyte's kill inside an interferon field ripples 3 hops to the nearest virus in a field within 120 (a boss loses 8%). Green ripples |
| Mass Degranulation (IgE + Mast cell) | ✅ | a mast cell bursting by a pathogen an IgE struck in the last 3 s, or in the reach of an IgE node that struck in the last 3 s (2026-12-20), does ×1.5 over ×1.25 the reach, stuns for 1 s and pays back half the mast cell's energy (2026-12-20); once every 5 s. A watercolour bloom and an ink shockwave |
| Agglutination (IgM + Complement) | ✅ | an IgM strike on a pathogen with 2+ marks binds the clump round it (2 or more, no bosses): held for 0.9 s, each takes half the hit; once a node every 3 s. A web of Y-shaped links |
| Immune activation and cytokine storm | ✅ | combinations add 7–14, a fever 25; it settles at 3 a second and starts calm each wave. From 40: +10% damage from nodes and cells; from 80, a storm: +25%, and the organ loses 1 health every 4 s, never its last; a warning at 65. A meter beside the energy in a wave, with its two lines |
| Combo counter and streaks | ✅ | kills within 1 s of each other; "×N combo" on the map from 5; each kill's pluck climbs in pitch with the combo; the best kept |
| Announcements | ✅ | Immune Surge (40), Unstoppable Immunity (80), Total Eradication (120, or a combination catching 10), a combination catching 5+, Cytokine Storm, Perfect Immune Response (a wave with no loss and 3+ combinations), Against All Odds (a wave cleared at critical health), Last Line of Defence (a kill at the organ's door at critical health). One every 8 s at most; the situational ones once an organ; the great ones slow time briefly (not with reduced motion) |
| Sounds | ✅ | a figure for each combination, the climbing combo pluck, a bell for announcements, a thud when the storm strikes |
| End-of-organ statistics | ✅ | "How it went" lists each combination's count, the biggest catch, the best combo and what the storm cost |
| How to play | ✅ | a section on the combinations and the activation meter |

**Balance.** The lab (80 careers): 83% of careers finished (81% before), every organ's mid-skill first-try wins within
the noise of before. But a probe showed the lab's simulated players **never** set off a combination: they don't pair
nodes and cells on purpose. So the lab confirms nothing else moved; it cannot say how much easier the game is for a
player who builds for combinations. The effects are bounded (no loops, cooldowns on the costly ones, the storm's
price), but measuring them needs a combination-aware lab player: the first job of Phase 7's balancing, or sooner if
playtesting finds them too strong. The probe also showed kill combos past 70 in ordinary play, so the milestone words
were moved up from 15/30/60 to 40/80/120 and the window from 1.5 s to 1 s.

Tested: `tests/synergy.test.ts` (17): each combination, its threshold and its limits (marks spent, depth, each caught
once, cooldowns, no clump of one, nothing outside a field); activation, the storm never taking the last health, decay,
fever, calm each wave; the combo; rare words; a whole wave the same twice. In the browser: the cascade and
agglutination drawn, the meter in each state, the combo counter and an announcement; no console errors.

Nothing left from Phase 2: the "controlled camera emphasis" and the upgrades that interact with activation were both
added on 2026-12-16 (below).

## Phase 3: bosses (done, 2026-12-15)

Boss behaviour lives in `src/bossAi.ts` (simulation; deterministic, no randomness), the art in `src/bosses.ts`, every
number in `CONFIG.bossAttacks`, `CONFIG.bossAi`, `CONFIG.finalBoss` and the bosses' own entries in `CONFIG.pathogens`.

| Item | Status | Notes |
|---|---|---|
| Telegraphed signature attacks, all eleven career bosses | ✅ | every 11–14 s: a wind-up of 1.6–2 s (the boss slows to a fifth, a red ring fills round it, a growl rises, a shock shows its reach), then the move lands: spawn (colony, mother virus, herpes), shock that stuns nodes in reach (meningococcus, blood hijacker, HIV), heal (hepatitis, TB nodule), rush (malaria, H. pylori swarm, flesh-eating strep) |
| Interrupts | ✅ | 10% of its health in damage during the wind-up (a green gauge under its health bar) breaks it off: no attack, a 1.5 s stagger at half speed, +4 energy, a crack and a bright sound. Counted in "How it went" |
| Superbug (MRSA) | ✅ | adapts: each seventh of its health one kind of node (or cells) does to it, that kind does a quarter less (to two-fifths); badges show what it has adapted to. Antibiotics barely touch it |
| Trojan | ✅ | drawn as a red blood cell, unseen by nodes and with no health bar, until a cell or anything else hurts it or it is a third of the way in; unmasked, it bursts out four viruses |
| Colony (biofilm) | ✅ | a slime shield of 30% of its health takes hits first and regrows once untouched for 3 s; drawn as a slime ring as thick as the shield |
| Parasite (blood fluke) | ✅ | feeds on your energy, 3 every 4 s; killed, it gives back twice what it took |
| Mimic (strep) | ✅ | throws off copies of itself, spread along its vessel, looking just as hurt; a copy pops at the first touch, does no harm and is not a boss |
| Plague (Yersinia) | ✅ | a dark halo: pathogens in it take 30% less damage and move a fifth faster (not itself) |
| Cytokine storm | ✅ | while it lives, immune activation (Phase 2) climbs 6 a second towards a storm that costs the organ health |
| Final boss: The Pandemic | ✅ | adapts and rallies, and changes its attack each third of its health (outbreak, mimicry, collapse), announced; endless sends it as the organ's boss every 5th stage |
| Where the new bosses come | ✅ | endless only: the seven join its random bosses, the final boss never does. A career organ was not given one, since every career boss is tuned to its organ |
| Pathogen inspector, How to play, README, summary | ✅ | the signature attack (and the interrupt while winding up), each archetype's trait; the boss bar names each kind when kinds are mixed |

**Balance.** The attacks made the career harder: the lab (80 careers) went from 83% of careers finished to 78%, the
heart's first-try wins from 94% to 86%, the lymph node's from 89% to 80%. Easing those two bosses' health changed
nothing (their losses came from the attacks, not from how long they lived), so the toughness was left as it was and
the two attacks softened instead: the colony buds one staph every 14 s (was two every 11), HIV's collapse stuns
within 130 for 2 s (was 170 for 3 s). Now: careers finished 79% (81% before Phase 2), heart 91% first try, lymph
node 83%. The rest are within the lab's noise of before, except its weakest players (33% of careers finished, 48%
before): the lab's players never aim to interrupt, so they take every attack. A real player who interrupts does
better; worth checking in playtesting, and in Phase 7's balancing.

Full suite: 408 passed, 8 skipped. Tested: `tests/bossAi.test.ts` (16): every boss has an attack; wind-up, landing and the interval; an interrupt
(no attack, stagger, energy) and a near miss; a shock stuns only nodes in reach; heal and rush; no wind-up while
hidden; a boss wave the same twice; and each archetype (adapting by kind and its floor, disguise and unmasking,
shield soak and regrowth, energy feeding and refund, copies that pop and do no harm, the rally halo, inflaming, the
final boss's forms, the endless pool and the final boss's stage). In the browser: all eight new bosses drawn (the
trojan both ways, the shield, the halo, the adaptation badges, a wind-up), a mimic throwing off its copies in play, the
boss bar with two kinds; no console errors from this build.

Not done from Phase 3: a boss intro "cinematic" beyond the existing intro card and warning; per-boss rewards beyond
the interrupt pay and the fluke's refund (rewards belong with Phase 4's run rewards).

## Phase 4: One Body, One Life (done, 2026-12-15)

The run's logic lives in `src/rogue.ts` (pure, seeded, no `Math.random`), its numbers in `CONFIG.rogue`; the screens
in `src/main.ts`. Opens once the heart is cleared, from the main menu.

| Item | Status | Notes |
|---|---|---|
| Patient | ✅ | three patients offered per run (seeded); each changes play as in the career (the athlete's energy, the smoker's reach, …) and scales the run's gold |
| Difficulty | ✅ | chosen per run (the career's own preselected); unlike a career's replays, a harder run pays more (gold ×0.8 easy to ×1.8 brutal) |
| Route | ✅ | 7 organs: at each step a choice of two not yet played, from a band that moves deeper into the body (`CONFIG.rogue.tiers`); the 7th is always the heart |
| One body | ✅ | the body's health (100%) carries between organs: each organ starts with that share of its own health (never under 35%); 60% of the share an organ lost comes off the body, then 10 is recovered |
| Death ends the run | ✅ | no retries or restarts (the buttons are hidden); leaving an organ mid-fight loses it, after a warning |
| Reward cards | ✅ | three after every organ won, weighted common 6 : rare 3 : legendary 1: the research cards' perks, plus mending, energy, white cells and three legendaries (all node damage ×1.2; faster, longer-reaching nodes; energy and cheap cells). A card can be skipped. A reward left waiting (the game closed) is offered again from the run's page |
| Finale | ✅ | the heart, with its boss replaced by The Pandemic (Phase 3's final boss) at 70% health |
| End-of-run screen | ✅ | result, patient and difficulty, organs cleared, the path with each organ's health left and the card it gave, the body, pathogens destroyed and leaks, gold paid, place on the record |
| Record | ✅ | the best 10 runs (wins first, then organs, then body) on the mode's page |
| Saving | ✅ | the run and its organ in play survive a reload (`career.rogue`, the run's `rogue`/`finale` flags in the saved game); malformed saves are dropped |

**Balance** (a probe with the lab's player, 16–24 runs each, cards taken first-offered): with a mid-career's upgrades
(after 4 organs) half the runs won, 5.9 organs on average; with every upgrade, normal runs are all won (body ~95%),
hard 14 of 16 (body 85%), brutal 8 of 16 (5.5 organs). Without any upgrades the lab's simple player rarely passes the
first organ; a player who has cleared the heart once is expected to have some. To check in playtesting.

Full suite: 419 passed, 8 skipped (the lab's shards). Tested: `tests/rogue.test.ts` (11): determinism by seed; two choices a step, no repeats, the heart last (30 seeds);
only offered organs can be chosen; the body's carry and floor; a loss ends the run; cards, perks (patients included),
mending and rarity spread; the record and gold; patients; save and load; a run's organ is not a career organ (no
clear, no tries) and resumes as one; the finale's boss. In the browser: patient choice, the route, an organ won
(reward cards, the body falling 100 → 98), a reward picked up after a reload, an organ lost (the end-of-run screen and
gold), the athlete's energy in play, a brutal run chosen and carried into its organ, the pause screen without a restart; no console errors from this build.

Not done from Phase 4: run-specific events between organs (the brief's optional "events" node type); a run's seed
shared between players (local only, as analytics are).

## Phase 5: social and viral features (done, 2026-12-15)

No server: everything is made on the device and shared by the player (text, a picture, a link or a file). The logic
is in `src/social.ts` and `src/replay.ts` (both pure), the screens in `src/main.ts`.

| Item | Status | Notes |
|---|---|---|
| Daily Outbreak | ✅ | a One Body, One Life run of 4 organs (the route's windows compressed, so it still goes deeper), its seed and patient from the date, so the same for everyone; one attempt a day; gold ×1.5; a history of 30 days and a streak on its page |
| Shareable results | ✅ | every end screen (organ, daily, endless, run, outbreak, custom) shares a text result through the device's share sheet, else the clipboard, else a box to copy; runs share a grid of squares (green, yellow, red, not reached). A picture (1200×630: the organ as it ended beside the result) is shared as a file where the device can, else saved |
| Challenge links | ✅ | `?run=seed.patient.difficulty&vs=…` starts the same run (the same route offers and reward cards) with the sender's result shown along the way and compared at the end; `?custom=…&vs=…` a custom challenge. Read once on opening, then taken off the address; malformed links are ignored |
| Replay system | ✅ | each organ is recorded from the moment it is on screen: a copy of the whole state plus every player action stamped with its simulation step (`act` in replay.ts; all of the screen's actions go through it). Played back step for step it is the same game. The last 5 are kept (about 3 KB each); a viewer with pause, speed ×1–×4, a timeline of highlights to jump to, and save/open as a file. Watching never saves, pays or counts discoveries; the game left waits as it was |
| Automatic highlights | ✅ | found by playing a replay through once: each wave, bosses destroyed, boss attacks interrupted, combinations announced, a close call (health at a quarter), the ending |
| Creator mode | ✅ | Make a challenge: an organ (of those unlocked), a difficulty, a twist (the daily's, bar Hard day), a patient, and a shuffle of the vessels; play it or share its link. Pays nothing, changes nothing in the career (no clears, tries or stars), saves and resumes like any game |

Found on the way: the development hook `__advance` stepped by 1/30 s, unlike the game's 1/60 s, so games driven by it
could not be replayed; it now steps as the game does. A shop purchase during a run's organ rebuilt the perks from the
career and dropped the run's cards and patient (Phase 4); it now keeps them, as it does for a custom challenge.

Full suite: 438 passed, 8 skipped. Tested: `tests/replay.test.ts` (7): a recorded game played back exactly (three organs: phase, health, kills, steps,
energy), jumping ahead equals stepping, only the recorded game is recorded, highlights (each wave, the ending, in
order), malformed replays refused. `tests/social.test.ts` (12): the outbreak by date, its shorter deeper route and
the heart last, its gold and save, the grid, results and streak, the career's history; custom codes, their perks and
game, not a career organ, bare vessels surviving a save; run and custom links read back; bad links ignored; organ
text. In the browser: an organ recorded and watched (highlights, a jump to wave 7's boss, the same ending as played,
no gold paid again on leaving), a replay file opened and a bad one refused; the outbreak started, won and lost, its
grid, share text and picture, its page with history and streak and one attempt a day; the creator, its link, its
challenge played (half energy on a lean start) without touching the career; a custom and a run link opened.

Not done from Phase 5: a shared online leaderboard or friends list (no server); video export of replays (a replay
file plays in the game instead).

## Phase 6: competitive gameplay (done, 2026-12-15)

Attack mode was removed on 12 December at the user's request (commit c002aec). The brief asks to preserve and expand
attacker play, and Phase 6 was started on that brief, so it is restored (planner, AI-defended best of three, swarms,
the lone boss, its tests) and built out into **Duels**, a menu entry of its own. Every duel is played under standard
conditions (the organ's own energy, health and white cells; no shop, patient, research or career bonuses on either
side) and never touches the career. Logic in `src/attack.ts` (pure, seeded), panels in `src/attackUi.ts`, the screens
in `src/main.ts`, the live-multiplayer pieces in `src/net.ts`.

| Item | Status | Notes |
|---|---|---|
| Infection resource | ✅ | what the attacker leaves unspent from the plan's budget (up to a cap) carries into the wave as infection and grows as the wave goes (`CONFIG.duel`) |
| Pathogen selection panel | ✅ | during the wave: a squad of each kind (3 bacteria, 4 viruses), priced, greyed when unaffordable or the vessel is full; aimed with a vessel select or the vessel's key |
| Wave composition tools | ✅ | the planner restored: tap a vessel for groups of a kind, count and delay, within the budget and the vessel limit |
| Route previews | ✅ | each group's arrival time, a warning when vessels arrive too far apart, the plan drawn on the map with badges |
| Timing controls | ✅ | delays per group; squads and abilities live during the wave |
| Mutation cards | ✅ | seven (capsule, whip tails, potent toxin, quorum sensing, antigen drift, spore bank, rapid division); three offered before each attack, one taken, kept for the match |
| Abilities with cooldowns | ✅ | surge, cloak, divide, provoke (keys 1–4), each with a cooldown shown on its button |
| Pressure meter | ✅ | how near the organ is to falling: its health lost and what is still coming |
| Victory and defeat | ✅ | an attack wins by bringing the organ to 0; a best of three; the defence wins a duel by holding its one wave |
| AI opponents | ✅ | the AI defender (restored; it learns vessels and kinds over a match) and a new AI outbreak: hidden until the wave, it sees the defence at the wave's start, strikes the thinnest vessel, takes a mutation and plays its infection and abilities live |
| Break my defence / Survive my outbreak | ✅ | a defence or an outbreak as a versioned code (`D1.`, `O1.`) and link, with a preview on opening, the sender's result to beat, rematch and a shared result |
| Validation of imported data | ✅ | a defence is rebuilt by the game's own rules (energy, sites, levels, IgG targets, borrowing); an outbreak is checked against the budget, the vessel limit and the cards a shared outbreak may carry; anything else is refused with a message |
| History | ✅ | the last 30 duels on the Duels page, with rematches |
| Replay | ✅ | duels are recorded and replayed like any organ (squads and abilities are replay actions) |
| Real-time architecture | ✅ (interfaces) | `src/net.ts`: the protocol, `MatchService` and `Transport`, a server authority that checks and stamps commands and lockstep clients, tested in memory; `docs/MULTIPLAYER.md` the deployment plan (WebSocket servers running the same simulation, rooms, matchmaking, Glicko-2 ranked play on the server, seasons, spectators, reconnection, co-op later). No server exists, so the game offers no online play and shows no players or rankings |

Balance (`tests/balance/attackReport.ts`, simulated attackers of three skills and several styles against the AI
defender): the restored mode gave the attacker 75% of matches, 86% with the live layer, so every budget is now scaled
by `ATTACK.overall` 0.55 and per organ. Final lab (110 matches, 10 an organ): the attacker takes 48% of matches
(single attacks 46%); by organ 30–70% (heart 30, lungs 70, liver 50, kidney 40, spleen 40, marrow 40, stomach 70,
lymph node 50, skin 30, knee 50, eye 60), each from only 10 matches, so ±15 points. By the simulated attacker's skill
weak 32%, mid 74%, strong 42%: the lab's "strong" player spends more of its budget live, which the AI defender
answers well, so skill there is not a clean ladder; by style swarm 28%, bacteria 78%, mixed 17%, boss 57% (bacteria
plans are the strongest and worth watching). The AI's outbreak, against the lab's blind build (the AI defender's
build, made without seeing the outbreak), brings the organ down 28% of the time (heart 20%, lungs 30, liver 60,
kidney 60, spleen 30, marrow 20, stomach 0, lymph node 30, skin 20, knee 0, eye 40), tuned per organ
(`ATTACK.aiShare`) down from 100%: a player who builds for what is shown should hold most of the time. The career is
untouched by duels, so its lab was not rerun.

Found on the way: the duel result screens' buttons were dead (the result overlay never passed duel actions on); the
starting plan was over the reduced budget; a defence code lost its IgG targets and borrowed energy, so a defence with
IgG could not be rebuilt; the heart's first-time reveal hid nodes in duels; an attack's replay ended on "The organ is
safe" when the attacker had lost.

Full suite: 476 passed, 8 skipped. Tested: `tests/duel.test.ts` (18): mutation offers and their effect in the game,
infection carried and growing, squads and the vessel limit, each ability and its cooldown, the pressure meter, the AI
outbreak (thinnest vessel, within budget, the same every time) and a defending duel, defence and outbreak codes round
trip and refusals, links and records, a duel replayed exactly, and `net.ts`: two players and a spectator in step, moves
off a player's side refused, a refused command changing nothing, a dropped player brought back. `tests/attack.test.ts`
(19) restored, its rule tests run at the full budget. In the browser: an attack planned (map pop-up, a virus swarm, a
mutation), launched, a squad and surge used live, the result and its replay; a defence built with every node type,
shared as a code and opened from its link as a friend would, the same nodes on the map; holding against the AI (its
mutation and squads), the result shared, rematch; an outbreak built with a mutation, shared, opened from its code,
previewed, defended and won; a tampered code refused; the history and a rematch from it.

Not done from Phase 6: live online play and ranked ladders (they need the server planned in `docs/MULTIPLAYER.md`).

## Phase 7: polish and validation (done, 2026-12-15)

| Item | Status | Notes |
|---|---|---|
| Performance | ✅ measured, no change needed | `tests/balance/perf.ts`: every site of the lungs filled (29 nodes) against a swarm: 1.3 ms a simulation step with 400 pathogens fought, 2 ms with 600 that cannot die, rising in step with the swarm; no one function dominates and garbage collection is 2–3% of the time, so object pooling would buy nothing. In the browser, the game's whole frame (simulation and drawing) took 3.9 ms with 300 pathogens on screen, 5.4 ms with 600, and 9.8 ms on average (15.7 at worst) at ×3 speed with 400 being fought: inside a 60 fps frame on this Mac, with room to spare at ordinary wave sizes. Static art (organs, vessels, sprites) was already drawn once and reused |
| Memory | ✅ | `tests/balance/leakProbe.ts`: after whole organs and a stage-15 endless game, nothing in a game's state grows with its length (the kill list grows only in the probe: the page empties it each frame) |
| Gameplay balancing | ✅ | the combination-aware lab player Phase 2 asked for (`combos` in tests/balance/population.ts, `tests/balance/comboProbe.ts`); the career lab rerun (below) |
| Analytics hooks | ✅ | every event in the brief's list, kept with the play data on the device and never sent: the tutorial (started, finished, skipped), waves cleared and lost, time to the first kill and the first combination, organ failure (already there), restarts (organ, wave), organs started by mode (career, daily, custom, run, outbreak, endless, duels), upgrades bought, run cards chosen, shares (share sheet, copied, shown to copy, picture), boss attempts and bosses defeated, time played, days played and returns within a week. Shown on Settings → Play data and in its text; older play data loads with them empty |
| Save compatibility | ✅ | saves made by the old code itself (the live site's version, the end of Phase 4 and of Phase 5: a career with two organs cleared, gold, upgrades, a game mid-wave, progress, a run between organs) load with nothing lost and their game plays on; replays recorded by Phase 5 play back to the same end (`tests/fixtures/saves`, `tests/phase7.test.ts`) |
| Missing browser features | ✅ | no storage at all (checked on a page where storage throws: the game starts and plays, nothing is kept); no 2D canvas (a plain message instead of a blank page); no JavaScript (a message); older Safari's prefixed audio; a picture the browser cannot make (a message) |
| Cross-device testing | ✅ | phone portrait (the turn-sideways card), phone landscape (812×375: the menu, a duel's planner and live attack), tablet (768×1024: the play data page), desktop: every menu page and every mode started and played with no error |
| Bug fixing | ✅ | below |

**Balance.** The combination probe (12 players a organ, from middling to strong, every upgrade bought, each game played
twice: once building and playing for combinations, once not) answers Phase 2's open question. The lab's players
already set off about 12 combinations a game (cascade and agglutination, from the complement they build beside IgG and
IgM), so the earlier "never" was out of date; and a player who builds and plays for them wins no more often (84% of
organs → 80%), better on some (liver, marrow, eye) and worse on others (the skin, where its IgE costs too much). The
combinations are not a dominant strategy, so nothing was retuned. The antiviral cascade and the immune net rarely fire
even for this player (they need a lymphocyte or neutrophil sent at the right moment), which playtesting should look
at.

The career lab (80 careers), its first run since Phase 3 and so after Phases 4–7: careers finished 79% (weak 33%,
mid 90%, strong 100%), the heart 91% first try: the same as after Phase 3 (79%, 91%), so nothing since has moved the
career. First-try wins: heart 91%, lungs 100, liver 90, kidney 65, spleen 88, marrow 79, stomach 63, lymph node 83,
skin 75, knee 86, eye 73. Most careers that stall do so at the skin (7 of 80), where nearly every loss is in wave 6.

**Bugs found and fixed.** The browser logged an error for every vibration asked for before the player had touched the
page (hundreds in a scripted game): none is asked for until then. In a duel's live attack the four abilities sat below
fourteen squad buttons, off screen on a phone: they now come first. A game without a 2D canvas showed a blank page.

Full suite: 483 passed, 8 skipped. Tested: `tests/phase7.test.ts` (7): the events counted, timed and saved; days played kept once each, the last 120, and
returns within a week; play data from before the events; saves from three earlier versions; Phase 5's replays. In the
browser as above, with the save backed up and restored.

Not done from Phase 7: testing on real phones and tablets (only their sizes, in a desktop browser); real players'
results to balance by (the lab's simulated players stand in until then).

## Phase 1, finished (2026-12-16)

The four items left from Phase 1. Every one is drawn or heard only: nothing in the simulation changed, so games,
replays and the balance lab are unaffected.

| Item | Status | Notes |
|---|---|---|
| Idle animations for the other organs | ✅ | `src/organIdle.ts`: the liver rides the diaphragm and, recovering, its lobules regrow in green; a red flush spreads out through the kidney from its hilum with each beat, paler as it loses colour; red cells wander the spleen's pulp; new red cells, white cells and platelets leave the marrow, fewer as it weakens; a peristaltic wave runs down the stomach about three times a minute; lymph seeps into the node and its germinal centres swell; sweat beads on the skin; the knee's joint fluid shimmers; the light on the eye's lens shifts with each small glance. All weaken as the organ does and stop as it fails; none with reduced motion |
| Infected vessels look worse | ✅ | `src/vesselWear.ts`: a vessel being invaded glows red along both walls (rising fast, easing off once clear); one that pathogens linger in, or that health has leaked up, deteriorates for the rest of the organ: its lumen stained, then dark patches, pus and finally cracks in the wall. Healthy and compromised vessels are told apart at a glance |
| A vitals panel with the wave preview and the combinations | ✅ | `src/vitalsPanel.ts`: a card at the head of the side panel: the condition, with a dot that beats at the organ's rate; health; immune activation; the kill combo in a wave; who is coming (the next wave between waves, what is still to arrive in one; only how many when the wave is hidden), folded; and which immune combinations the build can set off and on which vessels, with how often each has gone off, folded. The folds stay as the player leaves them |
| Music that follows the pressure | ✅ | `pressureOf` in `src/music.ts`: pathogens in the last stretch of their vessel, how many there are, the health gone and a boss. As it rises the music opens up (a brighter filter) and thickens: a low pulse on the beat, the arpeggio doubled an octave up, a tense pulse on every eighth; between waves, low health thins the bells. It eases over a few seconds rather than jumping. With no pressure it plays exactly as before |

Full suite: 503 passed, 8 skipped. Tests: `tests/livingVisuals.test.ts` (20): each organ's motion weakening with its health and stopping when it fails,
drawn for every organ without error; the kidney's pulse, the stomach's three waves a minute, the marrow's cells; the
vessels' invasion, scarring and soiling; the pressure, the music unchanged without it and thickening with it; the card's
roster, the combinations it finds ready (only on the same vessel; a cell pair only where that cell can be sent), its
folds, the critical band and a stopped pulse. In the browser: every organ looked at close up, a vessel deteriorating
as health leaked up it beside clean ones, and the card in a wave and between waves; the save backed up and restored.

## The two rare combinations, and interferon (2026-12-16)

Phase 7's probe found the Immune Net and the Antiviral Cascade almost never fired, even for a player building for
them. Counting where each fell short:

- **Immune Net (IgA + Neutrophil).** Neutrophils met an IgA-coated bacterium on 60% of engulfs, but the net needed a
  second coated bacterium within 70 of it, and IgA coats one at a time, so it sprang on about 1 engulf in 14. Lengthening
  the coating or the reach changed almost nothing. Now: an IgA hit coats a bacterium for 6 s (or as long as it slows it);
  a neutrophil engulfing a coated bacterium, or one with coated bacteria round it, casts a net that catches up to two
  bacteria within 110, coated ones first. With IgA nodes on half the sites and neutrophils sent to their vessels, nets
  went from 184 to 812.
- **Antiviral Cascade (Interferon + Lymphocyte).** It worked once built (44% of lymphocyte kills inside a field set it
  off); the lab never built interferon. Its misses were the next virus lying just outside a field, so the ripple, once
  started by a kill inside a field, now carries on to any virus within reach: 132 cascades to 178 in the same test. The
  lab's combination player now builds an interferon on organs where viruses are 40% or more of what comes.
- **Interferon** burns viruses in its field for 6 a second, not 8 (asked for: 25% less), its levels scaling from that.

Measured: the career lab is unchanged to the digit (careers finished 79%, the heart 91% first try: its players rarely
build interferon or send neutrophils by IgA). The combination probe (12 players, every upgrade): nets 7 → 48 and
antiviral cascades 0 → 93 for the player building for combinations, who still wins less than the one who doesn't (76%
against 84%; 80% in Phase 7), so neither is overpowered. Tests: the net catching two close by, coated first; coating
round the engulfed one springing it, none without; the coating outlasting a short slow; the ripple carrying past the
field's edge. Full suite 507 passed, 8 skipped.

## Camera emphasis on combinations (2026-12-16)

Phase 2's "controlled camera emphasis", in `src/camera.ts`: when a combination catches three or more pathogens, the view
leans in towards it (7% closer, its centre moved a third of the way there) over a quarter of a second, holds half a
second and eases back over most of a second. Kept in check: at most once every 5 s, only in a wave, never showing past
the map's edge, none with reduced motion, and none with Settings' screen movement (renamed from Screen shake) off.
It lets go at once if a wave ends. Clicks are mapped back through it, so a click while it leans in lands where the
player points. Drawn only; a combination's ring now records how many it caught, which nothing in the game reads.

Tests: `tests/camera.test.ts` (5): the ease in, hold and out; when it pushes (the catch, the gap); the zoom and that
no edge shows from any point; a click mapping back to the point under it; the ring's count. In the browser: measured
through the click mapping, the view went to 7% closer and back to still in about 1.5 s; with movement off or reduced
motion it stayed still.

## Upgrades that interact with immune activation (2026-12-16)

The last of Phase 2 ("include upgrades that interact with immune activation"). Activation's numbers now come from
`activationOf(s)` in src/synergy.ts, CONFIG's as the game's perks change them; the meter, its lines and its word
follow.

| Where | Upgrade | What it does |
|---|---|---|
| Shop, permanent (2 levels) | Immune tolerance | the cytokine storm, and its warning, start 5 points later a level |
| Shop, permanent (2 levels) | Inflammatory drive | +5% damage a level while heightened or storming |
| Research and run cards | Anti-inflammatory | activation settles 50% faster |
| Research and run cards | Pro-inflammatory | combinations and fevers raise it 30% more |
| Research and run cards (rare) | Primed immunity | every wave starts heightened |
| Run card (legendary) | Controlled inflammation | a storm harms the organ half as often, and +10% damage while heightened or storming |

They pull both ways, as the brief asks: a player can play safe (tolerance, anti-inflammatory) or lean into the risk
(pro-inflammatory, primed, drive, controlled inflammation). Duels' standard conditions have none.

Tests: `tests/activationUpgrades.test.ts` (7): unchanged without any; each upgrade and card doing what it says, the
storm's harm halved, Primed immunity offered once. Career lab unchanged (79% of careers finished, the heart 91% first try; its players buy none of these). Full suite 519 passed, 8 skipped. In the browser: the shop's new section, no console errors.

## Tougher viruses, replays stamped with their rules, and seeing an attack before launching it (2026-12-17)

**Viruses 10% tougher.** Asked for +50%; the career lab showed how steep that is (careers finished 79% → 40%, the heart
first try 91% → 31%), so a smaller rise was chosen, measured step by step: +25% 59%, +20% 60%, +15% 66%, +10% 71% (the
heart 95% first try). Virus 11 health (was 10), jumping virus 15 (14), hijacker 18 (16); viral bosses unchanged.

**Replays stamped with the rules they were recorded under** (`RULES` in src/replay.ts: a fingerprint of every number,
id and short name in CONFIG and the organs, long descriptions left out). A balance change makes an older replay play
out differently (Phase 5's recorded replays no longer end as they did once viruses changed); the viewer now says so
for one recorded under other rules, and replays from before the stamp count as such.

**Attack planner (Duels):** it was hard to see how a planned attack would look.
- Beside every vessel, a small tag of what is planned up it: each group's pathogen and how many (violet for a swarm,
  red for a boss), or a dashed + where nothing is yet. Tapping a tag, or the vessel, opens its full options.
- The planned pathogens march up their vessels on the map as ghosts (dashed red rings), at their own speed, spacing and
  delays, looping, with a red flash where one reaches the organ.
- "How it plays out" at the head of the planner: a lane per vessel, each group a bar from setting off (pale, walking)
  to its last arrival (strong), ticks every 10 s and a playhead that moves with the ghosts; play, pause and drag to
  any second (src/attackPreview.ts).

Tests: `tests/attackPreview.test.ts` (3): lanes and bars, the ghosts' places, a mutation's swarm; `tests/phase7.test.ts`:
old replays still load and play to an end, marked; one recorded today stamped and playing back exactly. Full suite
523 passed, 8 skipped. In the browser: the tags, a tap on a + opening its vessel, the ghosts, two lanes on the timeline.

## A new player's first hour (2026-12-17)

The game had grown deep but front-loaded: 14 menu buttons on a first launch (four of them locked), a tutorial that
covers one wave of the heart, the combinations and activation left to discover, and three tries at the next organ
before the career goes back to a checkpoint (the lab's weakest players finish a quarter of careers). Now:

| Item | What changed |
|---|---|
| A menu that opens up | `src/firstHour.ts` `menuModes`: a new player sees what they can play (Start, Organs, Tutorial, Shop, How to play, Settings) and one line saying what opens next. The Atlas, Field Guide, Stats and Replays appear once anything is played; clearing the heart opens the daily challenge, One Body, One Life, the Daily Outbreak, Duels and Make a challenge, each marked NEW until visited; Endless appears with the career. Locked modes are no longer shown greyed out. A duel already played keeps Duels shown |
| Hints as each system arrives | new one-time tips: interferon, complement and IgD when first available; when the build can first set off a combination (pointing at the Vitals card); the first combination (the activation meter and the storm); fever, the first time a wave is getting busy; the cells beyond the white cell. At most one new tip a build phase or wave, the newest systems first |
| Help after a loss | on the next organ to clear, after a loss the defeat card offers "Restart with help": each try starts with a quarter more energy and an extra white cell until that organ is cleared ("with help" shows by the tries). Taken help is counted in the play data |
| Feedback | after the third organ cleared, the victory card asks how the game is going once; Settings has "Give feedback" any time. Five quick answers (Loving it, Good, It's OK, Confusing, Too hard) and a comment, kept with the play data in this browser (even with recording off: the player chose to give it) and in its text, to copy and send. Nothing is sent anywhere |
| Bug fixed | a tip on screen when the menu opened stayed hidden after it closed, and blocked every later tip for the rest of the visit |

Tests: `tests/firstHour.test.ts` (9): the menu's modes for a new, started, heart-cleared and finished career, new
until visited, Duels kept after a duel; help offered only on the next organ after a loss, its amounts, saved by organ;
feedback asked once after three organs, kept to ten and cut to length, saved in the play data and its text. In the
browser: the new player's six-button menu, the modes appearing marked NEW after the heart, a loss on the lungs
offering help, restarting with it (225 energy, from 180, and a white cell; "with help" shown), feedback saved and
shown in Play data, one tip a phase.

Not done: testing with real new players, which is what this is for: the feedback card and the play data (where
players stop, help taken) are how to learn what still trips them up.

## Attack mode refined (2026-12-17)

Played through as a player, attack mode worked end to end but got in its own way. Four refinements:

| Item | What changed |
|---|---|
| The attacker's own top bar | in an attack the defender's energy, gold, cells bar and immune meter go; planning, the top bar shows the plan's budget and its size; attacking, your infection to spend and your pathogens in and the harm done (main.ts `attackerHud`) |
| A tidier planner | the mutation to choose, then the budget and Launch (saying why it can't launch yet) at the top; then how it plays out and the plan; the rules folded into "How attacks work". The organ-pick page is a line and three points instead of a paragraph |
| Clearer live controls | squads with each pathogen's picture, viruses and bacteria apart, costs in infection; each ability says what it does on its button (and why it can't be used yet), not only on hover |
| Ready-made plans | a timed pincer, a virus swarm, a boss with an escort and a little up every vessel, worked out for the organ chosen, checked by the plan's own rules and within three quarters of the budget (src/attackPresets.ts); one replaces the plan, for the player to adjust |

Tests: `tests/attackPresets.test.ts` (2): every organ has at least two, each legal and within its share of the budget;
the pincer's and the escort's groups arrive within a second of each other; the swarm is a swarm. Full suite 534
passed, 8 skipped. In the browser: the planner's new order, a pincer chosen and launched, the attacker's top bar, the
abilities' text, the squads with pictures.

## Attack combinations (2026-12-18)

The infection's answer to the defender's immune combinations, in duels (src/attackCombos.ts): five pairings, each
announced with a spiked ring in its colour and its name, counted on the result screen, and listed with how to set
them off in the planner and (with this attack's counts) in the live panel.

| Combo | Pairing | Effect |
|---|---|---|
| Superinfection | Virus + Bacterium on a vessel | a bacterium with a virus close by shrugs off 15% of each hit |
| Biofilm | 3 bacteria of one kind together | the clump regrows 0.8% of its health a second, never past full |
| Pincer | breaches up two vessels within 3 s | the organ loses 1 more health; once every 12 s |
| Stealth Rush | Cloak + Surge together | both last 1 s longer |
| Outbreak | Divide while a swarm is out | Divide's copies join the swarm (its speed and guard); nothing more is made |

Balanced in the duel lab (110 matches): the attacker took 46% of matches before, 52% with them; the AI's outbreak
breaks a blind defence 36% before, 37% with (defending duels unchanged). The first version was far too strong (64% and
84%): measured one at a time, Outbreak alone was the cause (it made more pathogens), so it now makes none; the others
were also toned down. They apply to whichever side is the infection, the AI's outbreak included. Each is named on the
map at most once every 2 s (counted every time), and a biofilm once a clump.

Tests: `tests/attackCombos.test.ts` (6): each combination doing what it says within its bounds, counted once where it
should be. Full suite 540 passed, 8 skipped. In the browser: each one set off in a live duel, screenshots shared.

## Attack styles balanced; the vessel editor made visual (2026-12-18)

**Styles.** Measured alone (`tests/balance/styleProbe.ts`, 264 matches, each style forced), bacteria-heavy plans
took 79% of matches and virus swarms 29% (mixed 41%, a boss with escort 70%). Prices now carry a factor by kind
(`ATTACK.kindPrice`): bacteria 1.35×, the small viruses 0.8×, and bosses' premium 1.1 → 1.4. With it: swarm 47%,
bacteria 59%, mixed 58%, boss 53% (attacker 54% overall). The duel lab (110 matches): attacker 54% (was 52%), the
AI's outbreak against a blind defence 36% (was 37%). A closer mix (bacteria 1.4×, bosses 1.5) evened the styles a
little more (47–56%) but dropped the AI's outbreak to 29%, making defending easier, so it was not taken. The rules
tests price from stats alone (the factors are tuning).

**Vessel editor.** The pop-up beside a vessel while planning: the vessel's room as twelve pips (a virus half of one)
and the budget left as a bar; each group a card with its picture, tapped to open a grid of every kind that can be
sent (with its price; too dear ones, or a second boss, greyed out and saying why), one picture per pathogen beside
−/+/Max, a slider for when it sets off (the plan's timeline and the map's ghosts follow while dragging) with when it
reaches the organ, its health, speed and harm as chips with its tricks, a swarm bar for viruses, and a "send up
another vessel" choice. The add buttons are tiles with a picture and the cheapest price.

Tests: `tests/attackEditor.test.ts` (2). Full suite 542 passed, 8 skipped. In the browser: kinds changed from the
grid, groups added, the slider dragged, on desktop and phone landscape; the save restored.

## IgG: double on its target, half on every other bacterium (2026-12-18)

At the owner's request, IgG hits the bacterium it is aimed at (its boss too) ×2 and every other bacterium ×0.5; the
look-alike bonuses (×2.5 same shape, ×2 same wall) are gone and its target was ×3. Viruses and the rest stay ×0.25
(`CONFIG.iggMatch: { target, other, nonBacterium }`). Every text giving IgG's numbers now says so.

The career lab (80 careers) measured it before it was kept: finished careers 71% → 9%, 67 of 80 stuck at the bone
marrow (1% first try, 13% ever). The owner chose to keep it, and to allow a third IgG aimed at TB on the bone marrow
(`iggPerTarget` on a level; `iggLimit(s, b)`): careers finished 19%, the marrow cleared in 30% of careers (stuck there
54 of 80). The other organs reached: heart to spleen as before, skin 77% cleared, eye 88%. Endless runs clear 8, 4
and 4 stages (were 13, 13 and 4); the endless test's guard is now four stages.

Tests: the IgG match tests rewritten; `tests/iggLimit.test.ts` (2).

## The bone marrow eased slightly (2026-12-19)

After the IgG rework the bone marrow was the wall (cleared in 30% of careers). At the owner's request, a slight ease:
its pathogens lose their 5% extra toughness, and it starts with 200 energy (was 180). Career lab (80 careers):
the marrow cleared 30% → 53% (first try 3% → 9%, careers stuck there 54 → 36), careers finished 19% → 25%. The skin
is now the next hardest (63% cleared, 14 careers stuck). The sweep tool's fixed player lost the marrow at every
setting tried, so the career lab was used to judge it.

## AI attacker tuned per organ; help for weaker attackers; tutorial callouts placed clear (2026-12-19)

**The AI's outbreak, organ by organ.** Against the scripted defender's blind build it took the lungs, stomach and
knee 0% of the time and the liver 90%. Its budget share (`ATTACK.aiShare`) is now tuned per organ with
`tests/balance/aiShareProbe.ts`: lungs 0.55, liver 0.53, kidney 0.9, marrow 0.7, stomach 0.705, lymph node 0.83,
knee 0.61 (the rest unchanged). On 60 seeds each organ now falls 43–63% of the time. The outcome jumps between
neighbouring shares (a whole pathogen more or less fits), so each is the share nearest half.

**Help for weaker attackers.** The ready-made plans won no first attack when left alone, and played live as the AI
plays they won 43–100%. Two changes (measured with `tests/balance/presetProbe.ts`, every mutation, every organ):
- The ready-made plans send bacteria the defender's IgG is least likely aimed at (not S. aureus, not the organ's
  own), and the virus swarm fills the vessel's room.
- A **Next move** card leads the live attack panel: the one thing most worth doing now, with a button that does it.
  An ability when it pays (`abilityPays`, the same rule the AI uses: Provoke with a boss out, Surge with 4 past
  halfway, Cloak with 6 a third in, Divide with 4 in good health), else a squad as soon as infection pays for one,
  of a kind the IgG is not aimed at, up the least guarded vessel with room. A player who only does what it says
  wins with the ready-made plans: pincer 69%, swarm 84%, spread 67%, boss 57% (left alone, all 0%). The AI
  attacker's play is unchanged (it now calls the same `abilityPays`); the replay tests still match.
Duel lab: attacker 58% of matches (weak 25%, mid 89%, strong 71%: the lab's weak attackers don't play live).

**Tutorial callouts away from the action** (open since Phase 2). Seen in the browser: "Reading the screen" covered
half the heart's health beads it describes, "Place a lymph node" and "Watch them come" covered the heart, and the
panel steps sat bottom-left over the left vessel. Now `placeCallout` (src/callout.ts) tries each side of what the
callout is about and the corners and edges of the map, and takes the spot covering least of what the tutorial keeps
clear (`tutorialKeepClear`: the heart and its bead ring, the left vessel and its lymph nodes, every pathogen),
nearest its target; a callout about a panel control sits on the side of the map nearest it. It keeps its spot unless
another is clearly better, so it doesn't hop as pathogens pass. The callout is 280 px wide (was 300) so it fits
beside the heart on a laptop screen, and the compact callout now applies to short screens too (a phone on its
side). Checked in the browser at 1211×908 through every step, and at 812×375.

Also: tests/phase7.test.ts passes its timeouts as Vitest 4 expects (no deprecation warning).

Tests: `tests/nextMove.test.ts` (3), `tests/callout.test.ts` (5).

## The main menu tidied: every way to play under Play (2026-12-19)

The main menu had grown to as many as sixteen buttons. Now it shows **Play** (highlighted, with a line saying where
it leads: the game to continue, the next organ, or the career to start), Shop, the Anatomy Atlas, Field Guide,
Stats and Replays (once anything has been played), How to play, Settings, and Back to the game in a game. **Play**
opens a list of every way to play: Continue (or Start playing), Organs, Endless, the daily challenge, One Body, One
Life, the Daily Outbreak, Duels, Make a challenge and the Tutorial, then Back to the main menu, and under it the line
saying what clearing the heart (or every organ) opens.

- Unlocking is unchanged: modes appear only once open, each marked new until visited, and the Play button carries the
  new tag while any mode under it is new (`playHasNew`, src/firstHour.ts).
- Back, Escape and a tap on the shade step back one level: from a mode's page (Organs, Endless, the daily challenge,
  One Body, One Life and its route, the Daily Outbreak, Duels, Make a challenge, the difficulty choice) to the Play
  list, from the Play list and every other page to the main menu (`PLAY_PAGES`, `menuParent`). The focus returns to
  the button that opened the page left.
- On a phone held sideways (two buttons to a row) a mode's new tag sits on its button's top edge instead of over its
  name (it covered "One Body, One Life", "Daily Outbreak" and "Make a challenge" at 812×375).
- How to play and the last-try page now say the Tutorial, Make a challenge and Continue are under Play.

Checked in the browser at 1211×908 (a fresh career, and one with the heart cleared, with Enter, Tab, Back and Escape)
and at 812×375 (both lists fit without scrolling). Tests: 5 in `tests/firstHour.test.ts` (the buttons on each list,
each one handled, where Back goes, the Play button's new tag).

## The skin eased; live panel clicks; phone fine-tuning (2026-12-19)

**The skin** starts with 200 energy (was 180; toughness, boss toughness and handicap unchanged). Career lab, 80
careers: the skin cleared in 82% of careers that reach it (was 63%), 37% at the first try; careers stuck there 7 (was
14); careers finished 31% (was 25%). The bone marrow is still the hardest (53% cleared, 36 careers stuck there).

**Live panel clicks.** The live attack panel was rebuilt with `innerHTML` several times a second (infection,
cooldowns, pressure), so a button could be replaced between the press and the release of a click and the click was
lost. It is now patched in place (`morph`, src/morph.ts): only changed text and attributes are written, and a button
stays the same element while its action is the same. A fold-out (`<details>`) keeps the open or closed state the
player left it in. Checked in the browser: 21 of 21 panel buttons stayed the same elements over 4 s of updates; a real
click on a squad sent it (20 → 24 sent, infection 82 → 70); an element held for 700 ms was still the one under the
finger at release.

**Phone fine-tuning** (a phone held sideways, 667×375 and 812×375; held upright the game asks to be turned):
- The folded top bar: its gap and the figures' icons (set for wider screens) pushed Gold off the edge; during a wave
  "1/7 · 10 left" pushed Energy off too. The gap is 4 px, the icons 11 px, and "· N left" is hidden there (the panel
  says how many are still to come).
- The top bar's buttons size to their words (28 px at least) instead of equal shares, so "Resume" fits.
- The cell bar's hint stopped under the map's Zoom button on narrow screens; it now stops short of it.
- Key hints on buttons (the fever's F) are hidden on touch screens; the key list in How to play keeps them.
- The attack's combinations card (527 px open) starts folded on short screens: the first squad button moved from
  1309 px down the column to about 750, and Next move's one-tap squad is in the first screen. Before, the card could
  not be closed at all during an attack (each rebuild reopened it).
- Checked with no element past the screen's edge and no button's text spilling, in a defence (building, a wave,
  paused) and an attack, and on the Play list, Organs, Shop, How to play and Settings.

Tests: the full suite (557 passed, 8 skipped). The morph is not unit-tested (the tests run without a DOM); it was
checked in the browser as above.

## The battlefield's bigger moments, and a room for the sound (2026-12-19)

Played the heart in the dev server (waves 1 and 2, and wave 7 with the staph colony), stepping 1/60 s at a time and
stopping on each moment to look. The weakest, in order:

1. **The organ struck.** A leak drew a faint dashed ring round the whole organ (plus the recoil and red flash); at a
   glance the blow had no place on the organ.
2. **A boss arriving.** It slid in from beyond the map's edge; only the horn and the BOSS tags on the other vessels
   marked it.
3. **A wave's start and end.** Nothing on the map itself: the DOM banner and summary only.
4. **The sound.** Every voice a bare oscillator, dry, each in its own space; the boss horn and wave start thin.

Kills, node shots, combinations, a boss's second phase and death were already rich and were left alone.

What changed (src/battleFx.ts, a new module, and four calls in src/draw.ts; src/sound.ts):
- **A leak's bruise:** where the vessel meets the organ (on its rim, facing in), a three-layer watercolour bruise
  blooms and soaks out, a short crack is scored inward, ink is spattered in a fan along the way the pathogen came in,
  and a pale flash marks the instant. It starts as the leak's red ripple reaches the organ and lasts 1.8 s; several
  leaks on one route bruise wider. Graphics quality thins the drops (high all, medium 70%, low 45%).
- **A boss's arrival:** a dark violet-red wash spreads at the vessel's mouth with two ink rings ringing out, and a dark
  band rolls down the vessel ahead of it to the organ (2.2 s of game time).
- **A wave beginning:** a dark ink tide runs in along every vessel from its mouth to the organ, each mouth ringed
  (1.8 s of wave time).
- **A wave cleared:** a gold halo and two soft gold rings breathe out from the organ (1.9 s; it keeps the screen's
  clock, since the build phase may stand still).
- **Reduced motion:** nothing travels or grows: the bruise shows at full size and fades, the boss's wash and one ring
  fade where they are, the tide is only the rings at the mouths, the wave cleared one still ring.
- **The simulation is untouched:** these read the state and never write it; their clocks are the game's own (the
  breach's ripple, the wave's time, the game's time), so they pause and speed up with the game.
- **Sound:** a short room reverb made on the fly (two channels of softened noise dying away, 1.6 s) that the effects
  (22%) and the music (30%) send into, the heartbeat and alarm kept dry; a gentle limiter last, so busy moments swell
  instead of clipping. A boss: two timpani-like drum strokes and a brass horn (detuned sawtooths through an opening
  low-pass). A wave's start: two drum strokes and a rising horn. The organ's hit: a sub and a wet bruise under the
  thud. Each kill: a short ink splat with the pluck. A wave cleared: a bell left ringing over the phrase. All through
  the existing effects bus, so the Sound button, M, and Settings' effects and music levels govern them as before.

Checked in the browser at desktop (1211×908) and on a phone held sideways (812×375): the bruise on the heart, the
boss's wash and shadow on the right vessel, the tide on all four vessels, the gold rings; with reduced motion, the
still versions. The new sounds were built and played in the browser with no errors, but not listened to.

Tests: tests/battleFx.test.ts (7): when each moment shows; a blow lands inside the organ's outline facing in; drawing
all four every frame through a whole wave, moving and still, leaves the game's state byte-for-byte the same; the boss's
arrival and the wave-cleared bloom draw once and end.

## The in-game interface and a new player's onboarding (2026-12-19)

Played as a brand-new player in the dev server (cleared save, Normal, the tutorial, the heart's first waves) at
1211×908 and on a phone held sideways (667×375, 812×375). Where a newcomer got lost or overloaded, and what changed:

| Found | Changed |
|---|---|
| A wave's first second pushed the top bar past the right edge at laptop widths ("1 waiting · 1 out" and "10 left": Sound and Restart off screen, the page 1286 px wide at 1211) | Between 981 and 1320 px wide, "· N left" and "· N out" go in a wave (the panel's "Still to come" and the map say both): the bar fits at 1211 |
| Start playing asked for a difficulty and then a patient ("every run is fought inside one patient… Endless and the daily have no patient") before the player had placed a node | A brand-new career (tutorial never seen) starts on the healthy adult without the patient page; patients are offered as before when a run ends, and for any later new career |
| The tutorial's callouts were paragraphs: the screen-reading step named five things, the first-node step four node kinds the player did not have, the cells step four cells, mid-wave while time ran; the last step sent the player to "the wave hint at the top", which is not there between waves | Each step is a sentence or two about what is on the screen now; the last points at the vessel-mouth tags, which do show what comes up each vessel. The second-wave note ("the hint at the top says which") and the pathogen tip (IgG, which the player does not have yet) corrected the same way |
| The first wave sends staph up the lower vessel too (3 of 10 on Normal); the tutorial only ever spoke of the left vessel, its hint (which says so) is not shown in the tutorial, and every new player lost 3 health without being told why (17/20) | A new step, "A second front", after the first white cell: it points at the lower vessel, says what a white cell costs there, and holds time when those staph are a third of the way in, like the first. "Not now" passes it; it is skipped when nothing else comes or no cell can be afforded. Played through: the wave ends 20/20 |
| Callouts often sat far from what they were about (Start wave: the callout on the map, the button in the panel), joined only by a ring | A dashed leader runs from the callout's nearest edge to the ring on its target (or to the map's edge nearest the panel control) |
| On a phone the build pop-up opened over the tutorial callout | The callout steps aside while a build or node pop-up is open, and comes back when it closes (Escape included) |
| The side panel between waves: health, the heart rate and energy each said twice or three times; an empty "Immune · calm" meter; "Mastery · 0 of 3" before anything is cleared; the build card did not say how to build | The empty immune meter is left out between waves (shown in a wave, or while activation is left over); Mastery shows on the heart once it is cleared (on every other organ as before); the lymph node card says "Click a + beside a vessel, then a kind" on a first heart |
| In the tutorial's wave the biggest thing in the panel was "Raise a fever" (hatched like Start wave), which costs health and is explained only on later organs | No fever card during the tutorial's wave; the fever button is plain, not hatched like the panel's main action |

Kept as they were: the order of the panel (Start wave, the vitals card with what is coming, warnings, nodes, last
wave), every menu page, the Play list, the keys (Escape closes a pop-up, the menu and its pages as before).

Checked in the browser at 1211×908, 667×375 and 812×375: nothing past the screen's edge in building, a wave and the
tutorial's steps; callouts inside the map and clear of the build pop-up; Escape and the menu. Tests: the tutorial's
new step, the "Not now" and skip cases, and the immune row (tutorial.test.ts, livingVisuals.test.ts); the full suite
558 passed, 8 skipped.

**The panel no longer jumps when a message comes or goes.** The message strip above the side panel (boss bar, wave
hint, notes, the organ's label) took only the room its messages needed, so every note that came or faded moved the
whole panel, Start wave included, by a line or more (34 px at 1211×908 when a two-second note faded under the organ's
label). The strip now has a slot of its own, the same height empty or full: 96 px beside the map, 72 px on a tablet's
one column, 14% of the height on a phone held sideways (53 px at 375). More than fits scrolls inside it with its foot
faded; the boss bar and then the newest note come first. Checked at 1211×908, 667×375, 812×375 and 800×1000: the
panel's top stayed put through notes, the organ's label and the wave hint coming and going.

Left for later: the callout on a phone covers part of the heart on some steps, the map being small.

## Combinations and adaptations audited: the dominant cards toned down (2026-12-19)

Every combination, card and adaptation was measured with a new probe, `tests/balance/auditProbe.ts`. It plays the
same simulated players, organs and seeds, and changes one thing at a time. Its modes: `combos` switches each immune
combination off in turn; `research` takes each research card at the organ's start; `runcards` tries One Body, One
Life's cards; `patients` plays each patient; `mutations` and `duelcombos` cover the infection's side. The defender
side uses mid-career players (every upgrade three times), 6 players a kind × 11 organs. The infection side uses the
simulated attackers' first attacks, 10 an organ, played live.

**What was overpowered, what changed, and the effect** (points: wins with the card minus wins without it):

| | Before | After | Change |
|---|---|---|---|
| Antigen drift (mutation) | +15 | +9 | Cloak +1 s and 4 s sooner (was +1.5 s, 8 s sooner) |
| Rapid division (mutation) | +16 | +6 | Divide splits 2 more, 2 s sooner (was 3 more, 10 s sooner) |
| Spore bank (mutation) | +4 | +7 | infection grows 75% faster (was 50%) |
| Quorum sensing (mutation) | +1 | +5 | a swarm from 4 viruses (was 6), and a swarm's viruses have 25% more health (new, `swarmHp`; a bigger swarm guard did nothing, since swarm viruses die to one hit either way) |
| Thick capsule, Whip tails, Potent toxin | +9, +5, +5 | unchanged | |
| Rapid response (research) | +14 (Class switching +8) | +9 | fire 5% more often (was 8%) |
| Cytokine storm (rare research) | +20 (other rares +15, +17) | +15 | fire 10% more often (was 15%) |
| Thymic education (legendary run card) | +23, every organ won (Memory B cells +15) | +15 | fire 10% more often and levelling costs 10% less (was 20% more often and 10% further reach; reach is the strongest perk there is: 3% more reach alone added 6 points) |
| Smoker (patient) | 37% wins × gold 1.15 = 0.43 (adult 0.72) | 61% → 0.71 | nodes reach 5% less far (was 10%) |
| Child (patient) | 80% wins × gold 1 = 0.80, best of all | 0.72 | gold ×0.9 (was 1), as the athlete |

Patients after the change, wins × gold: adult 0.72, athlete 0.65, child 0.72, smoker 0.71, diabetic 0.76, elderly 0.84,
immunocompromised 0.66 (was 0.43–0.89). 132 games each.

**Left as they are (measured, none dominant):**
- *The immune combinations* (the combination player, 132 games a variant: 67% with all of them). Switching one off
  costs 2 points at most: cascade −2, agglutination −2, net +1, antiviral +2, degranulation +5; all off −2. None
  carries a game. Mass Degranulation is a net loss for the player who builds for it (its 14 activation tips waves
  into the cytokine storm), which is a weakness to look at, not a dominance.
- *The infection's combinations* (110 attacks): switching off Superinfection +1, Biofilm 0, Pincer −1, Stealth Rush −1.
  Superinfection goes off most (1.15 an attack) but none decides an attack.
- *The other research cards*: from −3 to +12. IgM's own card (+12) is above the other node cards because IgM is
  what the lab's players build most, not because the card is stronger. Controlled inflammation (legendary) does
  nothing for a player who never raises activation (−2).
- *Endless adaptation*: it falls on IgM (55–66% of kills), taking up to 36% of its damage from stage 4, so it works
  as the counter to an IgM-only defence. Runs fall on stages 5–10, as before. The superbug's and final boss's own
  adaptation, and antibiotic resistance, were left alone: the antibiotic cards measured −3 and +3.

**Labs, before → after:**
- *Career lab* (80 careers): identical in every figure, which is expected because none of the changed cards or
  patients is in a career's organs without a patient. Careers finished 31%; every organ's clear rate the same
  (marrow 53%, skin 82%).
- *Duel lab* (110 matches): attacker 57% → 57%. The AI's outbreak falls 51% → 52%. A stronger Quorum sensing (1.5×
  swarm health) had taken the AI's outbreak to 62% on 330 games, because the AI carries a passive card. At 1.25× it
  falls 55% (was 54.5%).
- *Styles alone* (264 matches): swarm 44% → 44%, bacteria 64% → 62%, mixed 58% → 58%, boss 55% → 52%; attacker 55% → 54%.

**Replays.** The replay rules stamp (`RULES`, src/replay.ts) fingerprinted only CONFIG and the organs. A duel
replay with one of the changed mutation cards would have played out differently without being flagged. The stamp now
takes in `ATTACK` and the mutation cards too, so every earlier replay is shown as recorded under earlier rules, which
is true. Research and run cards still aren't fingerprinted: their perks are functions, which the stamp can't hash.

Tests: `tests/cardBalance.test.ts` (6 tests) pins every new value, including a swarm's 25% more health in a wave. The
smoker's reach in `body`, `rogue` and `social` tests is now 0.95. Full suite: 563 passed, 8 skipped.
`tests/balance/attackers.ts` takes `MUT_SET` to try other mutation values.

## Infect a Friend (2026-12-19)

A sharing loop built on Duels' outbreak codes, without a server. **The loop:**
1. Play → **Infect a Friend**: sign a name (optional, kept on the device), choose an organ, draw up an outbreak in
   the attack planner (budget, vessels, timing, one optional mutation, the ready-made plans), then **Make the link**.
   The link-ready page shows the message and link (the name can be changed there and the link follows it) and
   shares it through the device's share sheet, or copies it.
2. The friend opens the link: "Sam infected your heart", the outbreak's groups, **Defend the heart**. They build with
   the organ's standard energy (no career upgrades) and play the one wave; the outbreak is in the panel and the top
   bar says "Infected by Sam".
3. At the end: **Revenge: infect Sam back** (first, highlighted) or **Send Sam your result**. Revenge opens the organ
   list ("Revenge on Sam", the score so far) and the planner; its link carries both the result and the new outbreak.
4. Sam opens it: "Ana infected your lungs · their revenge", how Ana did against Sam's outbreak, the round and the
   score, and the outbreak to defend. A link with a result alone offers **Revenge: infect Ana back**. It goes on as
   long as they like.

**The link** is `?infect=I1.<base64url JSON>`: the sender's name (letters, digits, spaces and . ' _ -, at most 16),
the exchange's id (6 base-36 characters), the round, the score in the sender's eyes, the outbreak (organ, mutation,
groups) and the result (organ, held, health kept of the organ's health, pathogens destroyed). About 190 characters
for a two-group outbreak. Every field is checked when read (`readInfection`): the outbreak against the current
rules (`checkOutbreak`: budget, vessels, room, mutation), the result against what the organ could have had (held
with 1 to all of its health, fallen with none), the round and score as small whole numbers, and a link with no
result must be the first. Refused with a reason: a link cut short or altered ("damaged … ask your friend to send it
again"), an older version ("cannot be played any more"), a newer version ("reload the game"), an outbreak the rules
no longer allow ("the rules may have changed"), and pasted text that is no infection link. A link opened on the
device that sent it is shown as such (to try the outbreak) and not counted as received.

**Kept on the device only** (`dth-infect-v1`): the name and the last 30 links sent and opened; the Infect a Friend
page lists each exchange with its friend, round and score. The defence also goes into the duel record
(`dth-duels-v1`, "Survived a shared outbreak", with a rematch), and its replay is kept. Play data counts links made
and opened under shares (local only). Nothing is sent anywhere: the player sends the link themselves.

**Where it is:** the Play list (it opens with Duels, after the heart, and stays shown once a link has been sent or
opened, so a new player who opened a friend's link finds it); every organ's result screen and an attack's result
("Infect a friend"); the defence's result (Revenge, Send your result). How to play describes it under Duels.

**Checked in the browser** (two separate saves: localhost and 127.0.0.1 on one dev server): Sam made a heart link;
a fresh tab opened it, defended (12 of 20 kept), took revenge on Sam's lungs; Sam's tab opened that (score 0–1),
defended (14 of 20), sent the result alone (1–1); Ana's tab opened it and was offered revenge (1–1 shown, the
exchange listed). Bad links: an I0 link, a cut link, an I2 code, plain text and an over-budget outbreak each gave
their message. At 812×375 (a phone held sideways): the opened link, the result screen (Revenge and Send in the
first screen), the revenge organ list (scrolls) and the link-ready page fit. The "Infect a friend" button on an
organ's defeat screen opens the page. No console errors; both test saves restored afterwards.

Tests: `tests/infect.test.ts` (13: every organ's outbreak round-trips and plays; mutation, result and score travel;
codes read from a bare code, a link or a message; each refusal and its reason; every field checked; a full
three-link exchange with the score in each player's eyes; the device record read back, noted once, own links
known), `tests/firstHour.test.ts` (Infect a Friend on the Play list and when it shows).
Full suite: 571 passed, 8 skipped; `tsc --noEmit` clean.

**Defending duels' panel ending fixed.** At the end of any defending duel the side panel showed the career's block
("Level complete · Next: <organ>", Play again, Restart), whose buttons left the duel for the career. It now shows the
duel's own: what it was (Hold against the AI, Survive this outbreak, Testing a defence, or Sam's infection), whether
the organ held or fell, and Rematch and Duels, or, against a friend's infection, Revenge and Send your result.
Checked in the browser (a friend's infection held, the AI's outbreak lost, Rematch from the panel); suite 571 passed,
8 skipped.

## The four side branches merged and tested together (2026-12-20)

Merged into main: the battlefield's bigger moments, the interface and onboarding, the combinations audit and Infect a
Friend. Conflicts: only the two doc files (every branch added its section; all kept) and one line of src/main.ts (the
side panel's foot: the interface branch's Mastery condition, hidden before the heart is cleared, kept together with
Infect a Friend's line above a defending duel's card). A result of one pathogen now says "1 pathogen destroyed", not
"1 pathogens" (`destroyed()` in src/text.ts, used by every result line and share text).

Checks: `tsc --noEmit` clean; `vitest run` (the side sessions' worktree copies under .claude/worktrees left out) 585
passed, 8 skipped. In the browser on a fresh save: a new career skips the patient choice, the tutorial's skip, wave 1
with a leak (the bruise where the left vessel meets the heart), the wave-cleared rings and panel (no Mastery before the
heart is cleared, the build line), no console errors; at 667x375 nothing past the screen's edge. Infect a Friend's
round trip was not replayed in the browser after the merge (its tests pass).

Found: at 1024 px wide the top bar was 86 px wider than the screen during a wave (the page scrolled sideways). Fixed
below.

## The top bar on narrow laptops (2026-12-20)

In a wave the top bar's last button (Restart) ran past the screen's edge at the bottom of each width band: 86 px at
1024, 16 at 981, 14 at 1101, 2 at 1181 (where the figures' icons come back). Now (src/style.css, the end): up to
1120 px the buttons take the phone's short labels ("×1", "🔊 on"; Speed got a title, "Game speed", for its short form);
up to 1200 px the bar's gaps and the buttons' padding close up; under 1024 px the title is 19 px. Also: a replay's
Speed button showed the game's own speed, not the replay's (the line that set it was overwritten a few lines later):
one line now sets it from whichever is playing.

Checked in a wave (paused) at 981, 1000, 1024, 1101, 1121, 1140, 1181, 1201, 1250, 1280, 1321 and 1441 px: nothing
past the screen's edge, the page never scrolls sideways. `tsc --noEmit` clean; 585 tests passed, 8 skipped.

## Mass Degranulation fixed: building for it no longer loses (2026-12-20)

The audit found that a player who builds for Mass Degranulation wins less than one who doesn't (switching it off: +5
points), and put it down to its 14 activation tipping waves into the cytokine storm. Measured
(`tests/balance/degranProbe.ts`, the combination player, 88 games), that is not it: the storm cost 0.02 health a game.
What happens:

- The player sends about 7 mast cells a game (about 210 energy), and only 2.4 bursts degranulate.
- Of 599 bursts, 134 came while the combination was cooling down, and 256 found no IgE-marked pathogen near them.
  In 246 of those 256, no pathogen anywhere on the map was marked, though the IgE stood and 12.6 pathogens were
  alive: IgE is the heavy hitter, so what it marks is mostly dead by the time a mast cell gets there.
- So making the marks last longer (3 to 9 s), cutting its activation (14 to 5), a bigger burst, or a shorter
  cooldown changed nothing at all. Even with every burst degranulating, the plan won 57–59%. What it costs is the
  energy put into mast cells instead of nodes.
- The probe's "off" switch (marks at 0 s) also stops the simulated player sending mast cells at all, so the +5 was the
  whole plan's cost, not the combination's.

The change (src/synergy.ts, CONFIG.synergy.degran):
- **Armed by a striking IgE**: a mast cell bursting in the reach of an IgE node that has struck in the last 3 s
  (`armed`; the node records `struckAt`) degranulates too, kill or not. Bursts that degranulate: 2.4 → 3.4 a game.
- **Pays back half the mast cell's energy** (`refund` 0.5, shown as "+15 energy" at the burst).
- The combination's text (the guide and How to play) says both.

| Combination player | Before | After | Without the combination |
|---|---|---|---|
| as the audit plays it (sends a mast cell whenever an IgE has marked something) | 58% | 64% | 67% |
| sending only when the combination is ready and none is on its way (`SMART_MAST=1`) | 67% | 68% | 67% |

The audit's sweep (every combination, 132 games): wins 67% → 70%, the gap to switching it off +5 → +2. The rest of
the gap is the audit player sending mast cells while the combination cools down; a player who waits for it gains a
point. Its 14 activation was left as it is (it made no difference).

Tests: tests/synergy.test.ts (4 new): a burst in a striking IgE's reach degranulates with no marked pathogen; only
for 3 s and only in its reach; the payback, and none on a plain burst; IgE strikes in a wave record `struckAt`. Full
suite: 589 passed, 8 skipped. Older replays are shown as made under earlier rules (CONFIG changed).

## The bone marrow eased by 10% (2026-12-20)

The marrow was the hardest organ in the career lab: 53% of the careers that reached it cleared it, and 36 of 80 were
stuck there. Asked to ease it by no more than 10%. Each 10% ease tried on the marrow alone
(`tests/balance/sweep.ts marrow`, 120 games of the sweep's plainer players; `L_SET` now sets other organ fields):

| Marrow | Won |
|---|---|
| as it was (200 energy, income 1.36, toughness 1) | 1% |
| 220 starting energy | 0% |
| income 1.50 | 1% |
| pathogens 5% weaker (toughness 0.95) | 3% |
| pathogens 10% weaker (toughness 0.9) | 28% |

More energy does nothing there: the marrow is lost to how much its tuberculosis and staph soak up, not to what can be
built. Taken: `toughness: 0.9` (src/config.ts).

Career lab (80 careers), before → after:
- The marrow cleared by 53% → 99% of careers that reach it; first try 82% (the liver beside it 73%, the spleen 83%);
  stuck there 36 → 1. Its losses still fall on waves 4–6.
- Careers finished 31% → 57% (weak players 19%, middling 59%, strong 83%).
- The skin is now where careers stop: 18 stuck there, cleared by 76% (first try 43%). Then the knee and eye (6 each).

Tests: 589 passed, 8 skipped. Older replays of the marrow are shown as made under earlier rules (CONFIG changed).

## Overhaul phase 1: the title screen (2026-12-20)

The first of six phases of the visual, interface and onboarding overhaul (the brief's sections 1 and 2).

- **A living title page** (new `src/titleScene.ts`): the game's own inked heart (`organArt`, the same picture as the map), drawn large on the page of an anatomy book, beating (lub and dub, with the heartbeat sound when it is on). Arteries run from it past the page's edges with red cells carried along them; now and then a pathogen drifts in along one and a white cell goes out to meet it (rings of ink where they meet). An ECG is traced across the foot of the page in time with the beat. Faint Latin labels with leader lines, a ruled frame and a figure caption. The heart leans a little towards the pointer and its shadow tightens on each beat. With the Infect choice under the pointer (or focused) it races (64 to 98 beats a minute) and the ECG trembles. With reduced motion it is drawn once, still; on Low quality there are fewer red cells and no pathogens. It runs only while the title is up, and reads nothing of the game.
- **The title's choices**: an engraved burgundy title with a small beating heart; a **Continue** card (the organ's picture, its wave, its health bar, the difficulty and the career's progress; or the next organ to play); two great choices, **Defend** (gold and ivory) and **Infect** (crimson and purple); and a shelf of eight inked icons: Atlas, Research lab, Field Guide, Challenges, Infect a Friend, Stats & Replays, Settings, How to play. A locked one says what opens it.
- **Defend** opens the list of defending modes (it was "Play"). **Infect** opens a new page with Duels and Infect a Friend, shown locked with their requirement until the heart is cleared. Back from Duels or Infect a Friend returns to Infect. The in-game menu (with a game on screen) keeps its compact list, now Defend then Infect.
- On the title, Escape now steps back through the pages (never off a question that needs an answer).
- Layouts: wide screens put the heart on the left and the choices on the right; tall ones the heart above; a phone held sideways gets a smaller heart, short shelf names and 44 px buttons.
- The old title plate (`titleArtSvg`) is replaced by the living page.

Checked in the browser at 1211×908, 768×1024 and 667×375: no overflow, every button 44 px or taller, the Infect page and Back, Continue into the game (the scene stops), the in-game menu, no console errors. Tests: the menu's structure tests rewritten for the title, the Defend list and the Infect page; 591 passed, 8 skipped.

## Overhaul phase 2: the top bar, the folding panel, the ability bar, the build ring (2026-12-20)

- **Top bar**: the organ's picture beside its name; the wave count now has a track filling towards a ☠ for the boss's wave (not in Endless or duels), and the next wave's commonest pathogens (the boss first) as small icons with their counts (in a wave, those still to come). Tightened so a wave's longer readouts fit on one line: checked with no overlap at 1000, 1024, 1110, 1190, 1280, 1366, 1440, 1520, 1641, 1760 and 1920 px wide, during a wave. Up to 1640 px the White cells readout gives way, since the ability bar shows the free cells waiting; up to 1200 px the pathogen icons do.
- **The side panel folds away** (desktop): a Panel button at the map's top-right corner hides the column; the map grows into its room (at 1440×900 from 1075 to 1245 px wide), the toasts float over the map's right side, and a **Start wave** button stands at the map's foot. The choice is kept (`dth-panel`). On phones nothing changes.
- **The ability bar moved under the map**, and **Fever** joined it during a wave: a golden square with its key and price in health, glowing while it burns, with its time running out round it. (The panel's Fever card stays.)
- **The build ring** (with a pointer): pressing + beside a vessel opens a ring of the kinds of node round the site, each with its price. Pointing at one (or focusing it with the keyboard) previews it on the site with its reach, and describes it under the ring: its role, price, what it does, why it can't be built if it can't, and the **combinations** it would join there ("Ready here" when the partner node is already in reach; the ring's button gets a gold rim). On touch screens the descriptive list stays, as there is no pointing there to read a description first.
- The node card already showed the next level's numbers in green, with targeting, level up, repair and sell/cancel: unchanged.
- Map size: the field's height budget now counts the ability bar under it (the page no longer runs past the window's foot on wide screens).

Checked in the browser at 1440×900 (panel open and folded, building from the ring, starting a wave from the map's button, Fever in the bar), the widths above, and 667×375 (no overflow; the panel button and the map's Start wave stay hidden). A new test checks that both sides of every combination name a real node kind or cell (the ring's preview depends on it). 592 passed, 8 skipped.

## Overhaul phase 3: the combinations collected, the storm's moment, the meter's tones (2026-12-20)

Audited first: much of the brief's phase 3 was already in the game. The organ's six health states (stable, stressed, damaged, severe, critical, failed) drive its flush, bruising, greying, irregular beat, the red edge of the map and the alarm; on defeat it fails on screen (greying, sinking) with a flat ECG and the flatline tone before the defeat screen. Each combination already shows its name in ink and its ring where it fires, with the engraved banner kept for exceptional catches; fever already has its golden heat over the map; shots have trails, nodes recoil, shields flash. What was missing, now added:

- **A combination's first discovery**: the first time in the career a combination goes off, a card drops in over the map (its name in its colour, its pair, what it does, "Added to your collection · n of 5") and the game slows for a moment (not with reduced motion). Click to close; it goes by itself after 6 s. Not in replays or duels. The "A combination!" tip waits until the card has gone.
- **The collection**: the Field Guide page ends with the five combinations: the ones found in full, the rest as "Not yet discovered" with the pair that sets them off. Kept in the save (`combosFound`, checked on load: no repeats, nothing malformed; an older save simply has none, so each combination's card shows once more when it is next set off).
- **The cytokine storm's moment**: its banner now carries a second line with what it means, read from the numbers it runs on (the shop's and cards' changes included): "Every defence +25% damage · the heart loses 1 health every 4 s". Entering a storm slows the game for a moment and pulses the map's edge crimson (not with reduced motion).
- **The activation meter's five tones**: blue, turquoise from half way to heightened, gold once heightened, orange past the warning, crimson in a storm.
- The fever tip now points to the golden square in the bar under the map.

Checked in the browser (on the test career, through the dev hooks): the discovery card at 1440×900 and 667×375, the collection on the Field Guide page (1 of 5), the meter going orange then crimson, the storm's banner with its line and the crimson pulse. New tests: the collection's save and load, and the storm's line following its numbers and the upgrades. 594 passed, 8 skipped.

## Overhaul phase 4: the heart as ten teaching waves, the modes opening as it is learned, the tutorial apart (2026-12-20)

**The heart's ten waves**, each bringing one thing, its note saying what (the first wave, the tutorial's, unchanged):
1 First infection (IgM, the white cell, with the tutorial) · 2 Two vessels (one node cannot guard both: send the white cell) · 3 Fast viruses (IgA, the binder) · 4 Two fronts (levelling up, a second side) · 5 Staph clusters (IgG, the sniper) · 6 The net (the neutrophil, and the Immune Net) · 7 Swarm · 8 Fever · 9 Immune activation · 10 Boss: the staph colony. Hijackers left the heart: the lungs' "Coughing fit" now introduces them ("New: hijacker viruses…").

**Progressive disclosure on a first heart**: IgM and the white cell from wave 1, IgA from 3, IgG from 5, the neutrophil from 6; Fever (its square and key) from wave 8; the activation meter from wave 9, or sooner if it climbs. IgE, lymphocytes, mast cells and basophils wait until the heart is cleared. The combination collection shows on the Field Guide page once one is found. Returning players, replays and other organs see everything, as before.

**Modes open as the heart is learned**: Infect a Friend after the heart's wave 2, the daily challenge and Duels after wave 3, One Body One Life, the Daily Outbreak and challenges with the heart cleared, Endless with every organ. The career keeps the most of the heart's waves cleared (`heartWaves`, checked on load); a toast says what has opened; the title's and menus' lock lines say which wave opens what. Older saves: a cleared heart opens everything as before.

**The tutorial apart from the campaign**: the menu's Tutorial, once the career has begun, is a practice wave on a copy of the career: no try used, no run replaced, nothing saved. It ends (skipped, its wave over, or any menu action beyond looking around) back in the game it left, paused. A brand-new player's first heart still begins with it, as before.

**Friendly names** beside the real ones (the role word shown with each kind): IgM the guardian, IgG the sniper, IgA the binder, the neutrophil the devourer, the basophil the amplifier. Every description is unchanged.

**Balance** (career lab, 80 careers): the heart cleared first time 98% (weak players 95%, was 93% / 76%), 85% health left (was 73%), its only losses at the boss; the lungs unchanged (99%). Careers finished 66%. No tuning needed.

**Saves**: runs, careers and replays load as before. A heart replay recorded before this change plays to its recorded end, which may now fall between two waves (it is marked as recorded under earlier rules).

Checked in the browser on the test career (backed up and restored): the cell bar and Fever by wave (white only at 2; neutrophil at 7; Fever at 8; meter at 9), "Neutrophil, the devourer", the practice tutorial (starts at wave 1 while the saved run stays at wave 2; Skip and a lost practice both return to the run, paused; 50 gold earned in it not kept), the heart's waves saved. Tests: the ten waves and what they teach, the reveal schedule, the unlock schedule, `heartWaves` load checks, the names. 598 passed, 8 skipped.

## Overhaul phase 5: the end screens say more, three volumes and an ambience (2026-12-20)

Audited first: the wave-cleared card, the victory screen (stars, bests, seals, gold, the organ's summary) and the defeat screen (where the damage came in and what did it, help on offer) were in place, and so was the sound (effects for every event, music that follows the pressure, the heartbeat and the alarm). Added:

- **Defeat: "Try next time"**, up to three recommendations read from the game just lost (src/advice.ts, tested): the advice for what did the most harm; a vessel barely guarded against the best-guarded one ("The right vessel had no nodes to the upper vessel's 2"); IgG nodes aimed at another bacterium; energy left unspent ("299 energy unspent: 7 more nodes"); cells still waiting; a fever never raised (only where Fever is offered); health a cytokine storm cost. Shown on every defeat screen that gave advice before.
- **The wave-cleared card** ends with the next wave: its number, its name and its pathogens as icons (a boss first); it stays a second longer to be read.
- **Victory on the heart's first clear** says what is now open: the kinds it held back (IgE, lymphocytes, mast cells, basophils), the nodes later organs bring (Interferon from the lungs, Complement from the liver, IgD from the kidney, read from the config), and the modes on the title page.
- **Three volume sliders** in Settings: Music, Sound effects (the alarm with them) and Ambience (the heartbeat and the blood flow), 0 to 100%, heard while dragged and kept when let go; the effects play a sound to judge by. Older settings carry over (On 100%, Quiet 45%, Off 0%). The heartbeat and the alarm keep their own On/Quiet/Off.
- **The ambience**: a low bed of blood flow (looped brown noise, low-passed) that swells with each beat of the organ at its real rate, fuller in a wave, faint in menus, fading as the organ fails. Muted with everything by the Sound button.
- **The heart's between-wave notes** rewritten for its ten waves (IgA at 3, levelling up at 4, IgG at 5, the neutrophil and the Immune Net at 6, activation at 9, the boss at 10, no basophil before it opens); the hijackers' note moved to the lungs, where they now first come. (Found in the browser: the IgG note still came at wave 3.)
- Complement's role word is now "weakener", leaving "amplifier" to the basophil.

Checked in the browser on the test career (backed up and restored): the sliders (Music to 40%, saved), the wave-cleared card with "Next · wave 3 of 10 · Fast viruses" and its icons, a defeat with its three tips (the vessel, the unguarded vessel, energy unspent), the heart's victory with "Now open", Infect open and Challenges locked on the title at heart wave 2. Not checked by ear: how the ambience and the sliders sound. Tests: the recommendations (tests/advice.test.ts), the volumes' migration. 603 passed, 8 skipped.

## Overhaul phase 6: quality, performance, accessibility, QA (2026-12-20)

The last phase of the overhaul. The full report and eleven screenshots (desktop, tablet, phone sideways and upright) are in docs/qa/2026-12-20/.

- **Graphics quality**: High/Medium/Low already limited the battlefield's effects and resolution; the new title scene now follows it too (its resolution, and 30 frames a second on Low).
- **A slow device** is offered a lower Graphics setting, once a visit, after 600 frames of play with a quarter over 50 ms (`slowerQuality` in settings.ts, tested).
- **Performance** measured: the heart's swarm at 60 frames a second on all three qualities (none over 50 ms, about 2 ms of script a frame); the simulation with 300 pathogens at 1.3–1.9 ms a step.
- **Accessibility**: a scripted audit of the title, a game and Settings found no unnamed control, no image without alt text, no button under 24 px; the title's heading now has its name read as "Defend the Heart". Reduced motion covers the new effects.
- **Found and fixed**: a tip at the foot of the map covered the cell bar (it now sits above it, at the bar's measured height); the combination tip and the "Mark the boss" tip named kinds a first heart has not yet opened (the first now names the Immune Net only there; the second waits for a later organ's boss).
- Not checked: real devices, Safari and Firefox, the sound by ear, a screen reader end to end.

604 tests pass, 8 skipped.

## The stomach redrawn (2026-12-20)

- Drawn from the front like the heart (the patient's left on the viewer's right): the fundus on the right under the heart's apex, the pylorus and duodenum on the left. It had been a mirror image. The stomach level's vessel ends are mirror-symmetric, so the map and the play are unchanged.
- A clearer J (the angular incisure, the cardiac notch), the lesser omentum rising towards the liver with its free edge, the greater omentum as an apron, the gastroepiploic arcade outside the greater curvature, the short gastric arteries from the spleen's side, the duodenal bulb, the pylorus with its groove. The peristalsis wave follows the mirrored J.
- A lodged H. pylori growth now sits in the antrum (it had landed outside the stomach after the flip).

604 tests pass, 8 skipped.

## Main menu button, a dearer neutrophil, the IgG's target shown (2026-12-20)

- The in-game Menu has a Main menu button: back to the title, the game held as it is (mid-wave too), so Continue picks it up at that moment rather than from the last save.
- The neutrophil costs 30 energy (was 23), as the basophil and lymphocyte do.
- A placed IgG node's panel opens with a card for its target: the pathogen's picture, name, shape and wall. During a wave a placed node can now be clicked too: a read-only view (its name, the IgG's target card, level and kills) that closes when the wave ends; before, it only said nodes are placed between waves.

604 tests pass, 8 skipped.

## Duels: the panel never folded in an attack (2026-12-20)

- With the side panel folded away in a normal game, attack mode (Duels) hid the panel and its Panel button too, so the mutation choice and Launch could not be reached. The panel now always shows while an attack is planned or played, and folds again on returning to a normal game.

604 tests pass, 8 skipped.

## The battlefield and the full window (2026-12-21)

A visual and layout overhaul of the game screen (the second brief: battlefield impact and screen use). The game itself
is as it was: `src/sim.ts` and `src/config.ts` are untouched, so the balance, the saves, the replays' rules stamp and
every mode play exactly as before. Everything below is drawing, layout and input. Published on 2026-12-21, on the
owner's say-so: main pushed and the game deployed to the live site (the build of 19f470b).

**The full window**

- On a landscape window (at least 700×480 and wider than 11:10) the game is one scene filling the window: the map's
  canvas is the whole window, the organ's tissue is painted to every edge, and the top bar, the ability tray and the
  side panel float over it. Portrait windows, phones and narrow windows keep their earlier layouts.
- `src/viewport.ts` is the one mapping between the map's own coordinates and the screen, with its inverse for the
  pointer. The 2000×1250 world is never stretched: it is fitted whole into the part of the canvas nothing covers, and
  the canvas left over shows more tissue. When the panel folds as a wave starts, the view eases to its new place
  (0.22 s). The canvas is drawn at the device's pixel ratio up to a pixel budget set by the Graphics setting.
- Three states: planning (the panel docked, 19% of the width at 1440×900), combat (the panel folds away by itself
  and the map takes the full width) and inspection (a card beside whatever was clicked). A pin keeps the panel open
  in combat; its tab folds and opens it. In Duels' attack mode it is always open.
- The top bar: the organ's picture, name, level and difficulty on the left; health with its numbers, the ECG, the
  wave and what is left of it in the middle; energy, gold, speed, pause, sound, full screen and the menu on the
  right. Restart moved into the menu ("Restart this organ", with its question).
- The ability tray sits at the bottom centre. The wave's notes, a toast, the organ's label and a boss's bar are put
  where they cover least; clicks pass through them and they fade under the pointer. A first-time tip lies on the
  panel's foot while the panel is open.
- The interface's size follows the window (as designed at 1440×900, 1.16 times at 1920×1080, 1.46 times at
  2560×1440), on top of the Compact, Normal, Large and Larger choice in Settings.

**The battlefield**

- `src/tissueWorld.ts` paints each organ's own ground as a plate from an old atlas: the heart's muscle bundles, the
  lungs' air sacs, the liver's six-sided lobules, the kidney's tubules and glomeruli, the spleen's pulp and nodules,
  the marrow's lattice of bone, the stomach's folds, the lymph node's follicles, the skin's furrows, the knee's
  cartilage, the retina's vessels. It is anchored to the world, so the same tissue is there whatever the window's
  shape, and its randomness is its own (never the game's).
- Vessels are drawn 16% wider with a heavy outline and a hatched, banded wall, the blood's cells flowing in them, a
  mouth where each comes onto the map (it carries on outward into the tissue beyond), and an inflamed edge and
  lasting wear on those being invaded.
- The organ is drawn larger than its footprint (the heart by a third, the others by up to a quarter: as far as their
  build sites and vessels' ends leave room; `src/stage.ts`). Its footprint, the vessels' ends and the sites are where
  they were, and a click on the drawn organ is a click on the organ. The heart's beat is drawn as a beat (the atria,
  then the ventricles). The organ's condition shows on the organ itself, one state after another as its health goes
  through the game's bands (inflamed patches, bruises, lesions, greying), and clears again as it mends.
- Pathogens are drawn 24–30% larger (small kinds 1.28, bacteria 1.26, cells 1.24, bosses 1.30 times) and spread a
  little across their vessel so a crowd reads as a crowd, each with a shadow under it; the dangerous are drawn on
  top. A pathogen new to the map swells up out of its vessel's mouth, which stirs (the game's spawning and timing are
  its own). Where the game has them is unchanged; the pointer finds them where they are drawn. White cells move as
  living cells do, stretching along their way and gathering again.

**Combat**

- A kill is drawn by what caused it (IgM's arms springing apart, IgG's clean pierce, IgE's granules flung out, IgA's
  strands unravelling, complement's pore leaking, a white cell engulfing it, a burst), in that cause's ink, and
  leaves a stain that soaks away (`src/spectacle.ts`, read from the game's own passing effects and kept beside the
  game, not in it).
- A rapid run of kills is named once, with cooldowns: Immune cascade (3), Mass clearance (5), Total eradication
  (10), Overwhelming response (20), and Perfect synergy for a run shared between antibodies and white cells. It
  changes no damage.
- A wave cleared says how it went (Perfect defence, Infection contained, Still beating) with its figures counting
  up, and goes by itself; a won organ is "Organ saved". The window's edges darken a little through an organ's waves,
  most in its last.
- Bosses are drawn 30% larger and breathe, and a boss's bar lies along the top of the map. The card that introduces
  a boss not met before, its countdown tag and its second-phase ring are as they were: no separate entrance or
  death sequence was added for bosses.

**Settings**

- Graphics: Automatic (lowers itself when drawing is slow, and comes back up), Ultra, High, Medium, Low. Particles:
  Full, Some, Few. Living tissue on or off. With screen movement, screen effects, damage numbers, motion and the
  interface size already there. Older saved settings load unchanged.

**Found and fixed while checking with real mouse input**

- Pause and Sound ignored real clicks (their pictures were rebuilt every frame); the title's menu was drawn under
  the title's picture; the in-game menu's lower buttons lay under the tray and the panel; the organ's name broke
  into three lines on wide windows; the interface was too small on large windows; tips and notes could cover build
  sites.

**Measured** (the full record, with before and after pictures: `docs/qa/2026-12-20-battlefield/README.md`)

- Screen use at twelve window sizes from 2560×1440 to 800×600, on the stomach, the heart and the lymph node: the
  layout audit is clean at every size, and all 108 real clicks on build sites opened the right menu. In combat the
  map with nothing over it is 83–93% of the window (before: the map's frame was 55% of a 1440×900 window).
- Speed on this Apple M2, 1440×900 at pixel ratio 2, same scenes in the old build and the new: 60 frames a second
  in both (the liver 56 in both, from one long frame that the old build has too), with 2.6–3.4 ms of script a frame
  against 1.9–2.6 ms before, drawing 81% more pixels.
- A save from the old build continues unchanged; replays recorded by the new build play in the old one.
- Not verified: full screen on a real display (the automated browser refuses it); any machine but this one.

**Released** (2026-12-21)

- Before publishing, the production bundle was run once locally (a new game on the heart, a wave started, no console
  errors, none of the dev hooks present). The deploy's own test run passed (641 tests, 8 skipped).
- After publishing, all 13 files the live site serves are byte for byte the local build's. In Chrome, as a first-time
  visitor, a new game was started on the live site with real clicks and its first wave run: the full-window layout,
  no console errors or warnings, and the offline service worker registers and takes the page.

New: `src/viewport.ts`, `src/tissueWorld.ts`, `src/stage.ts`, `src/spectacle.ts`, `tests/viewport.test.ts`,
`tests/stage.test.ts`. Changed: `src/draw.ts`, `src/main.ts`, `src/style.css`, `src/settings.ts`, `src/inspect.ts`,
`src/callout.ts`, `index.html` and four test files.

641 tests pass, 8 skipped (50 files; 37 of them new with this work: the view, the staging, the kill runs, the settings).
The type check passes, and the production build has none of the dev hooks in it.

## The Immune Evolution Update, phases 1 and 2: audit, baselines and tower evolution (2026-12-22)

The third brief (tower evolution and naming, enemy personality, combat effects, one Immune Research Laboratory,
long-term progression). Its plan and what the audit found are in `IMPLEMENTATION_PLAN.md`. A checkpoint to go back
to: the local tag `checkpoint/pre-immune-evolution` (the released game).

**Phase 1: audit and baselines**

- Three audits of the code (towers and their art; economy, shop, saves, replays and the modes' fairness; enemies,
  bosses, cells and effects). What they changed in the plan: there are three node levels and seven kinds, not five
  and four; a permanent shop with one currency already exists and becomes the laboratory; there are no fungi, no
  armour stat and no critical hits, so nothing is invented for them.
- "Before" pictures: every node at its three levels (the old levels differed by gold rims, veins and stars only),
  every pathogen, the old Shop page top to bottom.
- Economy, from simulated careers (`tests/balance/economyProbe.ts`, 18 careers a policy, retrying an organ up to 8
  times): **buying nothing**, every player clears the heart and the lungs, 8 of 18 the liver, 2 the kidney, none the
  spleen, and none finishes; **buying as the balance lab's players do**, 11 of 18 finish (weak 2 of 5, middling 3 of
  7, strong 6 of 6), earning 9,544 gold on average (7,742 to 14,767) and spending 7,690 of it over 21 games. A first
  clear pays about 250 gold on the heart rising to about 1,200 on the eye; a failed try pays 16 to 119. So the
  campaign is already built round some research: the base difficulty is left as it is, and the new research has to
  be modest and priced against roughly 10,000 gold a career.

**Phase 2: tower evolution**

- **Names.** Each kind of node has three titles, one a level, shown beside its scientific class ("IgM — The
  Citadel"): Guardian, Bastion, The Citadel (IgM); Hunter, Marksman, The Last Word (IgG); Binder, Entangler, The
  Widow (IgA); Spark, Eruption, The Calamity (IgE); Watchfire, Beacon, The Quarantine (interferon); Marker, Breaker,
  The Unmaker (complement); Messenger, Coordinator, The Conductor of War (IgD). The brief's five titles a family
  were spread over the three levels the game has; no level was added. They live in `src/evolution.ts`, outside
  `CONFIG`, so the rules stamp on replays is unchanged.
- **Forms.** Levels 2 and 3 are different structures, not the first with more gold: IgM grows walled chambers and
  then a five-bastioned fort with merlons; IgG a forked arm and then two long gold-tipped arms that turn to what it
  last fired at; IgA sticky strands and then a turquoise web with a red hourglass; IgE blisters and then a swollen,
  split form letting granules go; interferon three and then five bulbed stalks inside a turning cordon; complement
  claws round a pore and then a double ring of teeth; IgD forking arms and then a crown of rays. Footprints and
  click targets are unchanged. What moves is still with reduced motion and at Low quality.
- **The evolution moment.** Evolving shows the node's new title on a slip of parchment with the one thing the form
  really adds, read from the rules ("Bastion · +10% damage"), for 1.9 s, over the 0.8 s ring; the top form has a
  larger gold-edged slip ("THE CITADEL · IgM · Maximum Evolution"), a crown of rays and its own sound, for about a
  second. Nothing pauses.
- **The evolution preview.** A node's panel is headed by its title, shows its three forms in a row with the one it
  has ringed in gold, the numbers now and in the next form (as before), the price, "Form 2 of 3", the pathogens it
  has destroyed and the damage it has dealt, and a button "Evolve into Bastion". The top form is a silhouette named
  "Final form" until one of the player's own nodes has reached it; a node at its top form shows its line.
- **Forms found.** The first time a node reaches a form it is recorded with the Field Guide's progress
  (`dth-progress-v1`, a new optional `forms` list; older saves read exactly as before, and it rides in a backup). The
  Field Guide has a new section, "The defenders": each kind met so far, its three forms, a note on each, what each
  adds, and the top form's line once found.
- **Marks.** A node wears small seals for what it has done on the organ: First Blood, Veteran (25), Centurion (100),
  Giant Slayer (the blow that felled a boss), Last Stand (a kill with the organ at critical health), Most Valuable
  Node (it led a wave). For show only; counted where kills are already credited, and kept through a reload.
- **Where the titles appear.** The build ring and list, the node's panel and its mid-wave card, the panel's node
  lists, the wave summary's "Most valuable", the organ summary's "Best node", the Stats page, the toasts, the How to
  play page and the tips (which now speak of evolving). The laboratory's rows come with phase 5.

**Checked.** Type check clean. 652 tests pass, 8 skipped (51 files; 11 new tests in `tests/evolution.test.ts`:
titles, gains read from the rules, the evolution's ring and slip, the marks through a reload, forms found and their
save, the strip and the Field Guide's section). In a windowless Chrome with real clicks on the dev build: a node's
panel opened, evolved to its second and its top form, the slip, the strip, the silhouette becoming the form, the
Field Guide's section, the marks beside a node, the IgG's arm turning; no console errors. Not yet looked at: the
new forms on a phone-sized window; the top form's sound (heard by no one yet).

New: `src/evolution.ts`, `src/evolutionUi.ts`, `tests/evolution.test.ts`, `tests/balance/economy.ts`,
`tests/balance/economyProbe.ts`. Changed: `src/nodeArt.ts`, `src/draw.ts`, `src/main.ts`, `src/sim.ts` (a node's
three counters, the level-up ring's kind and level, the slip; no rule changed), `src/career.ts` (the counters in a
saved run), `src/progress.ts`, `src/icons.ts`, `src/summary.ts`, `src/howto.ts`, `src/sound.ts`,
`src/soundEvents.ts`, `src/style.css`.

## The Immune Evolution Update, phase 3: the pathogens' characters (2026-12-22)

For the drawing only. Nothing here moves a pathogen, changes its speed, or is read by targeting, collisions or
damage: `src/sim.ts` and `src/config.ts` are not touched in this phase, so the rules stamp, replays and saves are as
they were.

**Families, from what each kind really is** (`src/personality.ts`, pure and tested). Staphylococcus, which the game
sends in clusters, is the mob; viruses, the jumper and the hijacker are the mischievous swarm; the two streptococci
are the conga line; the five rod-shaped bacteria (E. coli, Listeria, Salmonella, H. pylori, Pseudomonas) are the
chargers; the three with real protection in the rules are the tanks (TB: 220 health and a waxy wall; Klebsiella: a
mucus coat that heals; the meningococcus: a capsule shedding decoy blebs); an infected white cell lurches;
Chlamydia keeps its plain drift. There are no fungi in the game, so there is no "garden", and none was invented.

**How each carries itself** (`poseOf`: an offset along and across its way, a turn, a stretch; never more than 6.5
map units from its place, inside its own body). The mob jostles, presses up behind the one in front and now and
then shoves sideways. The swarm darts ahead and falls back, jitters, and every few seconds loops for the fun of it.
A file of strep sways in step, the sway running down the line by each one's distance along the vessel, with a hop
on a shared beat; and each chain itself bends in the same wave, head first (`src/bacteria.ts`: the cached picture
cut into 26 slices, so it costs 26 small blits and no new drawing). A charger draws back, lunges past its place
and recovers; while it really is bolting (Salmonella's sprint, a pneumococcus's surge: the game's own state) it
holds the stretch. A tank lumbers, with a heavy settle on each step.

**Reactions.** Struck, each is knocked back along its way and squashed (a tank barely: 0.5 units against a
virus's 3.4). Bound by IgA, it strains against the threads. A death within 64 map units makes it start away and
settle back over 0.6 s (read from the game's own kill rings; a tank does not start at all; a file breaks step).
The falter below a quarter of health is as before. With reduced motion nothing moves; only the stretch of a real
sprint shows.

**Formations** (`formationSide`, applied in `src/stage.ts`'s `shownPos`, still inside the ±7.7 units the staging
tests pin): a file of strep walks nearly in line, chargers come on in two staggered ranks, tanks keep near the
middle, the mob and the swarm keep the loose spread the game gave them, a boss the middle.

**A tank's coat.** Six plates round each tank, in its own colours; a third comes away at three quarters, half and
a quarter of its real health, the pieces flung out and falling (at most 24 groups at once). The memory of what each
had is the drawing's own. The Field Guide says so in the entry.

**Crowds.** Five or more within 70 units on a vessel already wore a ×N tag; now the tag carries one bar for the
health of the whole crowd, and its members' own bars are hidden (kept for the one being inspected, one a basophil
has marked, and tanks). Bosses are never counted.

**Deaths by family.** The mob's bunch comes apart into whole cocci that roll off; a strep chain unlinks along its
line, bead after bead; a tank's plates drop and fall as what was inside shrinks. Rods still snap, viruses still
shatter, an infected cell still swirls away.

**Bosses.** All nineteen have a title and a line true to what they do in the rules (the Staph colony, which
bursts into three, is The Golden Horde: "A bunch that travels as one, and arrives as three."; the TB nodule, walled
for forty strikes, is The Walled City; the mother virus is The Brood Mother; HIV The Saboteur; the final boss The
Last Chapter). The title is on the introduction card, the boss bar, the Field Guide's list and its entry. Each
comes in its own way over its first stretch (rolling, spiralling, slithering or looming up) and goes its own way
(a colony's bodies roll off whole; a walled one comes down in blocks; a soft one sags and drips away; one that was
never a body gutters out; the rest shatter as before). Portraits, descriptions, idle breathing, wind-ups before
attacks and cracks at three quarters, half and a quarter of health were already there and are unchanged. No boss
mechanic was added.

**A tool for looking** (development build only): `__swarm({ level, groups: [{ type, n, gap, vessel, at, hp }] })`
puts crowds of any kind straight onto the map.

**Checked.** Type check clean. The full suite: 52 files passed and 8 skipped, 666 tests passed and 8 skipped (652
before, 14 new in `tests/personality.test.ts`: every kind has a family; a tank has real protection and nothing
else is one; no pose leaves its 6.5 units or stretches past 30%, over 2,800 sampled states; reduced motion stills
everything; a file shares one sway; the charger's cycle has no jump; flinch and start by family; formations stay
inside the game's spread and a pathogen is drawn no further from the game's place than before; the coat's
thresholds; nineteen bosses, nineteen different titles and nothing else has one; an entrance is over once the boss
is in; a crowd is five or more, with the right health, and never counts a boss). In a windowless Chrome on the dev
build (1440×900 ×2), no console errors in any run: crowds of each family placed on the heart (the swarm's crowd tag
with its one bar; the strep file bending round a corner; chargers; TB at full, 70%, 45% and 20% health with fewer
plates each and pieces falling); every family's death and five bosses' downfalls laid out at fixed moments; the
heart's last wave with "Staph colony ×4 The Golden Horde" on the boss bar; the mother virus's introduction card,
reached by playing the lungs' fifth wave out, with its title and line (and, beside it, the wave-cleared card and
the "Field Guide: a new form" note, neither of which had been looked at since the last overhaul); the Field
Guide's list and the entries of a boss and a tank, opened with real clicks.

**Not checked.** The motion itself was judged from still frames and the numbers under test, not from watching it
run. Entrances were not caught on screen (a boss's first stretch is about a second). Reduced motion and Low
graphics were not looked at on screen (tests cover the pose being still). Speed with many posed pathogens was not
measured in this phase (it is in phase 9's list). Phone-sized windows were not looked at.

New: `src/personality.ts`, `tests/personality.test.ts`. Changed: `src/draw.ts` (the pathogen loop, crowds, coats,
deaths, downfalls), `src/stage.ts` (formations), `src/bacteria.ts` (a chain that bends), `src/main.ts` (the boss
card; the development-only `__swarm`), `src/notices.ts`, `src/rewards.ts`, `src/style.css`.

## The Immune Evolution Update, phase 4: combat feedback (2026-12-22)

Read from what the game really did, and never written back to it. No rule changed: `src/config.ts` is untouched and
`src/sim.ts` gained only notes for the drawing (how a kill happened, how much of its target a blow took, an IgA
thread's level).

**What was already there, and is kept.** Each kind of node already struck in its own way (IgM's net, IgG's sight,
IgE's bolt, complement's chain and pore, IgA's thread, interferon's ripple, IgD's spark), larger at higher levels;
nodes already kicked back as they fired and IgE already showed its charge; kills were already drawn by their real
cause; white cells already crawled on pseudopods and paled when worn down; runs of kills were already named, with
cooldowns; "Last Line of Defence" and "Perfect Immune Response" already existed. None of this was duplicated.

**How heavy a blow is** (`src/combatFeel.ts`). The game now notes on each strike the share of its target's whole
health that blow really took. The mark where it lands is drawn by that: light (under 12%), medium, heavy (34% or
more: longer ticks, flecks of ink, a ring). There are no random critical hits in the rules and none is pretended
(a test checks nothing in `CONFIG` speaks of one): the heaviest blow drawn is the one the rules make strongest, an
IgG's strike on what it is aimed at, which already carried the large blue number.

**Anticipation.** Every attacking node swells slightly in the last 0.28 s of its real cooldown (a third of the
cooldown at most), so a strike is gathered, released, travels, lands and is recovered from.

**A top form's own mark on its strike.** The Citadel's net lands as two rings, one inside the other; The Last Word
ends its strike with a full stop, a blot of ink; The Calamity's bolt forks; The Unmaker's chain runs double; The
Widow's thread splits into a web as it catches.

**White cells.** A cell now reaches a long foot towards a pathogen within 150 map units, gathers itself as it
arrives (within 46), and after something is engulfed or destroyed by a cell beside it swells and settles over
1.3 s with a dark vacuole shrinking inside it.

**Feats: words for what really happened.** The game notes on each kill's ring who did it (and which kind of node),
whether IgA had the pathogen bound at that moment, the share of its health the last blow took, and whether it was
an IgG's on what it is aimed at. From those alone:
- **Bound & broken**: five kills of pathogens IgA had bound, finished by another kind of node, inside 4 seconds.
- **Perfect strike**: an IgG destroys what it is aimed at with one strike taking half its whole health or more.
- **Team response**: four different kinds of defender each destroy something inside 3 seconds.
- **Total clearance**: the map emptied with nothing more to come, and eight or more destroyed in the 5 seconds
  before.
Each has its own cooldown (14 to 20 game seconds), waits behind a great run's words, and is drawn in gold between
double rules. The first time one is seen it is recorded with the Field Guide, which lists all four with what each
takes. "Immune cascade" and "Last Line of Defence" are the existing ones.

**Set from measured play, not guessed** (`tests/balance/densityProbe.ts`: three simulated careers, 98 games, 526
waves, 26,908 kills, every kill's ring read):
- a wave's best 1.6 seconds held 5 kills or more in 71% of waves, 8 in 28%, 10 in 8%, and 12 at the very most.
  The run tiers were 3, 5, 10 and 20; twenty never happened, so the top tier could not show. They are now 5, 8, 10
  and 12 (the brief's 5, 10, 20 and 40 would leave two tiers unreachable at the game's real density).
- five bound kills in 4 seconds: 27% of waves. Four kinds of killer in 3 seconds: 12%. Eight kills in a wave's
  last 5 seconds: 10%.
- an aimed IgG took something from full health in one strike once in 526 waves, so "Perfect strike" is set at
  half its health or more (7% of waves), not at full health, where it would have been a word nobody ever saw.

**The heaviest blow is the rules' own.** The mark where an IgG's strike lands on what it is aimed at is drawn as the
heaviest of the four (a wide ring, the most flecks), whatever share of health it took: that match is the one hit the
rules themselves make stronger, and it already carried the large blue number.

**The Field Guide.** A new list, Feats, shows all four with what each takes and a tick on those seen in the player's
own games. Each kind of node's entry gains one line once its top form has been found ("Its mark: The Calamity's bolt
forks."), so the difference on the map is told once and never before it has been earned.

**Checked.** The type check is clean. The full suite: 53 files and 684 tests pass, 8 skipped (666 before; 18 new in
`tests/combatFeel.test.ts`, and `tests/stage.test.ts` moved to the measured tiers). Among the new tests: a kill's
ring carries who did it, whether it was bound, and the share taken; an IgG's hit leaves the heaviest mark only on
what it is aimed at; each feat fires only from the kills it needs and not again inside its cooldown; a feat waits
behind a great run's words; feats seen are saved and an older save reads as before; the same game played twice ends
the same; nothing in `CONFIG` speaks of a critical hit. Seen in the windowless Chrome on the development build
(1440 by 900, no console errors in any run): a heart wave with top-form nodes in which "Bound & broken ×5" came up
from real kills, was recorded, and showed ticked in the Field Guide (opened with a real click); every strike at its
three levels, the two threads and the four hit weights laid out with the game held still; a white cell reaching,
braced and feeding in real waves on the liver and the heart.

**Not checked.** The motion itself was judged from still frames and tests, not watched running. "Perfect strike",
"Team response" and "Total clearance" were not seen in play (their rules are tested, and their frequencies come from
the simulated careers above). Reduced motion and Low graphics were not looked at on screen for this phase. Speed was
not measured here (it is in phase 9's list). Phone-sized windows were not looked at.

**Smaller things.** A node waiting with nothing in its reach is drawn at rest (its cooldown runs on below zero; the
wind-up settles again). The development hooks gained `__streak()` (the drawing's memory of kills) and `__cells()`
(where each white cell is), both inside `import.meta.env.DEV`. A caution for picture scripts: importing
`/src/sim.ts` afresh in the page gives a second copy of the module with its own map; use the hooks.

New: `src/combatFeel.ts`, `tests/combatFeel.test.ts`, `tests/balance/densityProbe.ts`. Changed: `src/sim.ts` (notes
for the drawing on rings, strikes and threads; no rule), `src/spectacle.ts` (the measured tiers, the feats),
`src/draw.ts` (hit weights, the wind-up, the top forms' marks, the feats' lettering, the cells' manner),
`src/progress.ts` (feats seen), `src/evolutionUi.ts` and `src/main.ts` (the Field Guide), `src/style.css`,
`tests/stage.test.ts`, `tests/balance/population.ts` (a hook to watch every step of a simulated game).

## The Immune Evolution Update, phases 5 to 8: the Immune Research Laboratory (2026-12-22)

The shop and the research lab are now one place. It is the same catalogue, the same gold and the same save as
before, grown and given rooms: nothing was rebuilt, no second shop or second currency was added, and nothing is sold
for money.

**One laboratory, ten pages** (`src/lab.ts` holds every fact, `src/labUi.ts` builds the page from them, `src/labArt.ts`
its small inked pictures). The hall shows the seven departments at a glance, each with its progress and how much of
it is within the visitor's gold. Five are research departments (Antibody Engineering, Cellular Immunity, Organ
Resilience, Metabolic Research, Advanced Immunology), each an inked tree: a join is drawn only where one research
really needs another. Then the Doctrines, the Specimen Collection (the sixteen looks, with previews in the map's own
colours), the Honours (stars, contracts and mastery, as the shop showed them) and a list of every permanent bonus in
force. A research stands in one of five ways, told apart by drawing and by words: locked, available, affordable,
purchased, at its maximum. A panel inspects whatever is picked at every rank before anything is bought: what it does
now, at the next rank and at its most, each rank's price, and whether it works at once or from the next organ.
Progress is counted by department and over all research, and earns one of six titles (Laboratory Assistant to
Director of the Laboratory).

**Departments open with the campaign.** Antibodies, metabolism and the collection from the start; cells after one
organ cleared; the organ's own department after two; doctrines after three; advanced immunology after four. A closed
department can be read and sells nothing. A save that already owns something in a department finds it open, and it
stays open if that is handed back.

**The research.** 40 kinds, 191 ranks, 196,090 gold in all. The 23 the shop sold keep their ids, names, prices and
every rank bought (181,530 gold). 17 are new (57 ranks, 14,560 gold): antibody affinity, rapid synthesis, extended
recognition, efficient germinal centres, memory response; chemotaxis and the bone marrow reserve; cardiovascular
reserve, tissue repair, second chance and emergency response; efficient metabolism, research funding and the perfect
defence bonus; homeostasis, cytokine signalling and affinity maturation. Their numbers are in `LAB` and `LAB_PRICES`
(`src/career.ts`), outside `CONFIG`, so the rules stamp of old replays is unchanged (`beg31k`); a career with none of
them plays exactly the game it played before. Research the shop already sold under another name is not sold twice
(the brief's Cellular Endurance, Efficient Recruitment, Energy Reserves, Immune Coordination, Clonal Expansion and
Adaptive Memory are White cell training, Cheaper cells, Starting energy, IgD boost, Extra starting node and Memory
response), and nothing was invented for rules the game does not have (no opsonisation, no barrier, no reclaiming).
The whole catalogue is printed from the game's own tables by `tests/balance/catalogue.ts`.

**The organ's aid.** Four of the new researches give the organ something of its own: a reserve that absorbs the first
health breaches would take, a wave with nothing lost giving 1 health back, a second chance that leaves the organ at 1
health once, and 30 energy the first time it falls to a third. All four are set when an organ starts and never
refilled in the middle of one; they are shown by the organ's health in the top bar and saved with the game.

**Buying.** One checked transaction (`buyCheck`, `buy`): gold never goes below zero, no rank twice or past its last,
what grows from other research needs that research first. The moment is shown: the purse counts down, coins cross to
the research, a stamp, the join to what it opens is lit, a sound, and the number that changed; with Reduced motion
the page simply shows the result. A purchase of 500 gold or more is asked about first. A breakthrough (a research
finished with a dear last step, a whole department finished, a doctrine learnt) gets a page from the laboratory's
journal, put away with one press. A department can be handed back for 75% of today's prices; doctrines and looks
never are.

**Doctrines** (`src/doctrine.ts`): the brief's specialisations. Ten ways of fighting, each a real gain with a real
price, both stated with the numbers they run on: The Citadel Doctrine, The Widow's Web, The Executioner, Controlled
Calamity, The Cellular Army, Fortress Body, Glass Cannon, Rapid Response, The Efficient System, The Last Stand (250
to 1,000 gold). Learnt once; one is worn; changing is free between organs; it is fixed when an organ's game begins
and a game is always fought under the one it began with, through reloads and waves tried again. The organs page and
the endless page carry a small loadout where the doctrine for the next run is chosen with one click.

**Fair play.** The daily challenge, the Daily Outbreak and custom challenges are now played with one standard
research kit, the same for everyone, and no doctrine (`STANDARD_KIT`: 66 ranks, 5,180 gold at today's prices); their
cards, the bonuses list and the doctrines' room say so. Duels and Infect a Friend are played with no research, as
before. One Body, One Life and its challenge links are played with the player's own research and say so. Research
bought in the middle of an organ is part of that game's recording.

**The end screens** (`src/debrief.ts`). After a run: the gold earned and the gold in all; what is newly open or
newly within reach in the laboratory; the node that did the most; the pathogen that cost the most health; and one
research recommended from what really went wrong in that game (fast viruses arriving, a bacterium or a boss getting
through, a storm that cost health, white cells lost, no energy for the empty sites, breaches), with whether its next
rank is within the player's gold, or what must be researched first. When the records show no weakness it says what
worked. Three actions come first (what to play next, Research Laboratory, Infect a Friend) and the rest are under
More; the laboratory opened from an end screen returns to it.

**Prices, from measured play.** The new research's prices are the brief's ladders (15, 35, 70, 120, 200; 50, 100,
200, 350, 550; 150, 350, 750), kept after two dearer ladders were played by 18 simulated careers each and fewer
finished the campaign under both (15 of 18 down to 7 and 9). A campaign played once earns about 8,500 to 10,000
gold: the first research is within reach after one organ, the top ranks are for long play. The tables are in the QA
record.

New: `src/lab.ts`, `src/labUi.ts`, `src/labArt.ts`, `src/doctrine.ts`, `src/debrief.ts`, `src/looks.ts` (the looks'
colours, shared by the map and the collection's previews), `tests/lab.test.ts`, `tests/labUi.test.ts`,
`tests/debrief.test.ts`, `tests/labHelp.ts`, `tests/balance/researchProbe.ts`, `tests/balance/catalogue.ts`.
Changed: `src/career.ts` (the new research, departments, the kit, doctrines in the perks, handing back, the save's
new fields), `src/sim.ts` (the aid, the new perks read by the rules, a resumed game's aid, doctrine and breach
tally), `src/main.ts` (the laboratory's page and its actions, the loadout, the end screens, the development hooks),
`src/style.css`, `src/draw.ts` (the looks moved out), `src/howto.ts`, `src/daily.ts`, `src/social.ts`,
`src/mastery.ts` (words), `src/sound.ts` (the stamp), `index.html` (the aid by the organ's health), the older tests
that shop (`tests/shop.test.ts`, `tests/career.test.ts`, `tests/features.test.ts`,
`tests/activationUpgrades.test.ts`) and the balance probes (departments open before their simulated players buy).

## The Immune Evolution Update, phase 9: speed, saves, fair play, the review and the record (2026-12-22)

The record, with pictures and the simulations' own tables: `docs/qa/2026-12-22-immune-evolution/README.md`.

**An independent review.** A second reviewer read the laboratory's code and reported eight findings. All eight were
acted on, each with a test, and each fix was taken out again to see that test fail:
1. An endless stage carried on from its save started with no reserve and no doctrine, and with less energy and
   fewer cells than its own Stage button gives. Such a save is now known as a stage not yet begun and starts as the
   button starts it.
2. A smoker or a child patient wrote over the reach or the pathogen health that research or a doctrine had set. The
   patient's body is now laid over them.
3. Research handed back in the middle of an organ was said to leave the organ its aid, but a reload dropped it. A
   resumed game keeps what its save holds, bounded by the most the laboratory can ever give (`AID_MAX`, tied to the
   catalogue by a test).
4. The emergency response came late, or not at all, when the breach that took the organ to a third ended the wave.
   It is also looked at when a wave ends.
5. A hand-back returns 75% of today's prices, which for ranks bought before the price rise of 9 December 2026 is up
   to 112.5% of what was paid. Kept, and now said plainly in the code and on the page; nothing can be made by going
   round, since buying again costs today's price. The owner's call whether to lower the share.
6. The end screen's findings forgot what got through before a reload or a wave tried again. The tally is saved with
   the game.
7. Fortress Body said "2 more breaches"; it is 2 health. The words now say what it does.
8. Handing back a department that was open only because the save owned something in it closed it. It stays open.

**Checked.** The type check is clean. The full suite on the final code: 56 files and 774 tests pass, 8 skipped (684
after phase 4; the 90 new ones are `tests/lab.test.ts` 46, `tests/labUi.test.ts` 28 and `tests/debrief.test.ts` 16).
The old-save check was run again on the final code and passed every line (a save made by the released build's own code: gold, every
rank, organs, bests, looks, the game in progress and every perk the same; 18 whole organs end the same under the old
rules and the new; rules stamp `beg31k`). In the windowless Chrome on this Mac (Apple M2, 8 GB), development build,
real clicks and keys, no console error in any run:
- **Speed.** 60 frames a second in the four standard scenes at 1363×936, 1440×900, 1920×1080, 1280×720 and 960×540
  (script 1.8 to 3.9 ms of a 16.7 ms frame; the longest frame 16.8 ms, but for one of 66.6 ms seen once on the skin
  and not again); at game speeds 1, 1.5, 2 and 3; with all 191 ranks,
  a doctrine worn and 19 to 22 top-form nodes; and with 134 pathogens on the stomach (3.5 ms of script a frame).
  Against the released game's own record, script a frame is 2.58 ms for 2.64 on the heart and 3.6 to 3.9 ms for 3.2
  to 3.4 on the liver, stomach and skin.
- **Layout.** The laboratory's ten pages at seven window sizes for a new player, a mid career and everything
  researched: 210 checks, clean after one fix (at 844×390 the open tab's bold name stuck out of its tab by 3 px). The
  end screens, after the correction below: nine of them at the brief's five sizes, 45 checks, all clean. In the app's
  own browser pane: the hall, a research inspected and a closed department, on a new career.
- **Seen happening.** An endless stage's save carried on with Continue (full energy, cells, reserve and the doctrine
  worn). "Perfect strike", the one feat not seen before, in a real wave (an aimed IgG taking 65% of a Staph's whole
  health in one blow), its Field Guide note with it. A purchase under Full motion (coins crossing, the purse counting
  down) and under Reduced motion (nothing moving, the result at once). A doctrine put on with Tab and Enter; one
  learnt with a real click in the middle of an organ.
- **The production bundle** of the final code was built and searched: none of the 19 development hooks' names is in
  any built file, and its page has no `__` name on its window. Served and used with real clicks: a first game on the
  heart (an IgM placed, wave 1 played at speed 3 to its end), and the laboratory on a save holding 3,000 gold (a rank
  bought and still there after a reload, a doctrine learnt and worn, a department handed back for 75% of today's
  prices). No console error. It was built, searched and used again after the correction below: a saved game carried
  on and won, the end plate measured at the five sizes, the laboratory opened from the plate and left back to it,
  and the same purchase, doctrine and hand-back.

**What the simulated players say** (tables in the record). Research held against organs won, every organ once: none
17%, a quarter of every rank 38%, half 100%, all 100%, the shared kit 98%. The daily with the kit: 73% to 95% by
twist, except Bare vessels (11%; 30% even with everything researched). Doctrines, on mid-campaign research where no
doctrine wins 84%: Rapid Response 92, Glass Cannon 92, the Citadel 90, the Last Stand 84, Controlled Calamity 84,
the Cellular Army 79, Fortress Body 79, the Efficient System 79, the Widow's Web 75, the Executioner 72. These
players do not change how they play when they wear a doctrine, so a price that falls on what they lean on reads as a
loss whatever the gain is worth to the play it is meant for: the table shows every doctrine has a real price, not
what each is worth.

**Not checked.** The update's animation was judged from still frames, tests and measured pixels, not watched running
by a person; the top form's sound was not heard. Full screen on a real display, Safari, Firefox, another machine and
an upright phone were not tried (the laboratory is not laid out for an upright phone). The production bundle was not
timed. The machine was not quiet during the speed runs and has 8 GB, not the brief's 16 GB. The Widow's Web, the
Executioner and Controlled Calamity were not measured with players of the styles they are for.

**Smaller things.** Found while checking and fixed: the development hook `__swarm` threw on organs whose entries
fork (it now places its crowds on vessels); the purse could read one more than it held for a single frame at the
start of a purchase (a frame's own time can precede the click's; the count is now held at its start); a speed
script's research setting had silently failed, and its rows were measured again. With no research the simulated
players still do not get past the liver, as before the update. A resumed game's aid is bounded by the most the
laboratory sells, not by what the career holds today, so a save edited by hand can hold aid it did not buy, as it
can already hold energy.

**A late correction: the end plate.** Found after the record's first commit, when its pictures were set beside a
later one. The debrief makes the end plate some 230 to 300 px taller than the released game's, and a plate taller
than the room below the top bar had its top behind the bar (at 1440×900 it ran from 6 px to 894 px; the bar ends at
64). The first audit had tested only that the plate was inside the window. Three changes: the plate keeps below the
bar, as the menu's pages already did (`body.shell #app #overlay`, a padding of the bar's height); the three actions
and "More" share one foot kept in sight at the bottom of a plate that scrolls (`.endFoot`; before, "More" lay below
the fold); and the strip of paper under the foot, which added 8 to 14 px to scroll on plates that fit, is a shadow.
Each has a line in `tests/labUi.test.ts` and was taken out again to see that test fail. Then, with real clicks:
nine end screens at the five sizes, 45 checks, all clean (a first clear, a defeat with tries left, the run over, the
daily challenge, the Daily Outbreak, a custom challenge, endless, One Body and its challenge link compared), with
"More" opened and closed and the Paused plate looked at; the thirteen end pictures taken again; the full suite
again (56 files and 774 tests pass, 8 skipped) and the type check; the production bundle built, searched and used
again. Left as it is: along the plate's bottom the foot's paper covers the plate's inner hairline.

New: `docs/qa/2026-12-22-immune-evolution/` (the record, 81 pictures, the generated catalogue, the simulations'
tables, the old-save check). Changed since phases 5 to 8: `src/sim.ts`, `src/career.ts`, `src/doctrine.ts`,
`src/lab.ts`, `src/labUi.ts`, `src/main.ts`, `src/style.css` and the three test files (the review's fixes and their
tests). Changed for the late correction: `src/main.ts`, `src/style.css`, `tests/labUi.test.ts`, the record and its
thirteen end pictures.

**Released** (2026-12-22)

- On the owner's say-so, main was pushed (ef28ce6) and the game deployed to the live site (gh-pages c861da7, built
  from ef28ce6). The deploy's own test run passed (56 files, 774 tests, 8 skipped).
- The connection was slow: the push of all six commits at once (12.8 MB, most of it the record's pictures) was
  refused twice with HTTP 408, so the commits were pushed one at a time over HTTP/1.1. The deploy script's own upload
  was refused the same way; the deploy commit it had made (14 files, the same as the build) was then pushed by hand,
  and the script's temporary worktree and branch were removed.
- After publishing, all 13 files the live site serves are byte for byte the local build's.
- The live site was played the next morning (2026-12-23) in the windowless Chrome with real clicks, on a new, empty
  profile. As a first-time visitor: no development hook on the page; Defend, Start playing, Normal, the tutorial
  skipped, an IgM placed (200 energy to 130), wave 1 played at speed 3 to its end (17 of 20 health, on to wave 2);
  the laboratory opened from the game's menu (the hall, Antibodies with its 14 researches, the closed Doctrines room
  and its note); the offline service worker registered, active and in charge of the page. Then with a test save
  holding 3,000 gold: a rank bought (2,980, kept after a reload), The Citadel Doctrine learnt with its journal page
  and worn (2,730), Antibody Engineering handed back (2,756, the doctrine kept, the same after a reload). Then an end
  screen: the spleen left to fail, its plate (try 1 of 3, the debrief, Retry wave 1, Research Laboratory, Infect a
  Friend, "More") clean at the brief's five window sizes, "More" opened and closed. No console error or warning.

**After the release: two corrections** (2026-12-23; released the same day)

- **The deploy script** (scripts/deploy.sh). On 2026-12-22 its upload was refused and it stopped before its own
  tidying up, leaving a temporary worktree and the branch gh-pages-tmp behind; run again with that branch there, it
  stops after its tests and build without a word (seen in a sandbox). It also published whatever dist/ held, a build
  with no index.html included (seen in a sandbox). Now the commit is made straight from dist/ with an index of its
  own, with no temporary worktree and no temporary branch, so there is nothing to leave behind; the upload goes over
  HTTP/1.1 with a 20 MB post buffer and is tried 3 times, 20 s apart (DEPLOY_PUSH_TRIES, DEPLOY_PUSH_PAUSE); when
  every try fails it says NOT DEPLOYED, fails, and prints the command that sends the same build again; and a build
  with no index.html is not published. tests/deployScript.test.ts runs the script in a sandbox (a throwaway
  repository whose only remote is a folder beside it; 7 tests, 6 of which failed against the old script). Given the
  real build, the old script and the new one publish the same tree, which was also the tree then live. Its first
  real upload, the same day, went through at the first try (below). Not checked: a real HTTP 408 (the sandbox's
  remote refuses uploads with a hook).
- **The health an end screen says was lost** (src/sim.ts). Seen on the live site: a spleen with 22 health, and "12
  of the 23 health lost to breaches". The game's records of health lost (by vessel, by kind of pathogen, by wave, and
  the last wave's log) took a breach's whole cost even when the organ had less left, and the cost of every breach
  landing in the same moment after the last of it was gone; what is lodged in an organ did the same at a wave's end.
  The end screens print those records as health: "X of the Y health lost to breaches", "Breaches took Y of the
  organ's H health" (which could say 23 of 22), "cost N health", and the leaks by vessel under "How it went". The
  records now keep what the organ lost. Only the last moment of an organ that falls is recorded differently, and the
  game ends there: nothing that happens on the map changes, nor a won organ's records, nor the rules stamp (beg31k).
  tests/breachTally.test.ts (6 tests, 4 of which failed before). Checked in the windowless Chrome on the development
  build: a spleen staged with 5 health and left to fall reads "4 of the 5 health lost to breaches", "cost 4 health",
  and leaks of −4 and −1; no console error. Left as they were: the two other costs taken with a record (the spleen
  remaking a white cell, and a duel's pincer), which no screen prints as health.
- The type check passes, and the whole suite was run with both corrections in place: 58 files and 787 tests passed,
  8 skipped.
- **Released** on the owner's say-so the same day: main pushed (8418dd7) and the game deployed by the new script
  (gh-pages 3ab0f54, built from 8418dd7). Its own test run passed (58 files, 787 tests, 8 skipped); the upload went
  through at the first try, the whole deploy in 3 minutes 4 seconds; it left no worktree, branch or staged file
  behind. All 13 files the live site serves are byte for byte the local build's (the live page was the new one
  about half a minute after the upload).
- The live site was then played in the windowless Chrome with real clicks, on a new, empty profile. As a first-time
  visitor: no development hook; a new game on the heart, an IgM placed, wave 1 at speed 3 to its end with the same
  figures as on the build before it (17 of 20 health, 252 energy); the laboratory's hall, Antibodies and the closed
  Doctrines room; the offline service worker registered, active and in charge of the page. With a test save holding
  3,000 gold: a rank bought (2,980, kept after a reload), The Citadel Doctrine learnt and worn (2,730), Antibody
  Engineering handed back (2,756, kept after a reload). And the spleen left to fall, as on the morning it showed the
  fault: "Staph kept getting through: 11 of the 22 health lost to breaches", "cost 11 health", and leaks of −11, −9
  and −2, 22 in all, the health it had; the plate clean at the brief's five window sizes, "More" opened and closed.
  No console error or warning.

## Version 1.0 release candidate, phase 1: one Daily Outbreak, two modes retired (2026-12-23)

The final polish before publication is tracked in RELEASE_CHECKLIST.md (what is done, what is left, decisions, bugs,
test results). Phase 1:

- Removed: One Body, One Life (src/rogue.ts, its pages, cards, finale and `CONFIG.rogue`) and Make a Challenge
  (custom challenges and their links; src/social.ts keeps only an organ's share text). Infect a Friend and Duels are
  untouched.
- The daily challenge and the old Daily Outbreak are one feature, the Daily Outbreak (src/daily.ts): 8 named
  outbreaks, UTC days, a checked draw with a safe fallback, a score, gold once a day, a streak, the last 30 days
  kept. Its page, the wax seal on the title's shelf and its end screen are in src/main.ts and src/style.css.
- Saves: `retireOldModes` (src/career.ts) closes a run under way and pays it once, drops a saved game of a retired
  mode, keeps the old best runs unread, folds the old outbreak days into the days played; the save as it was is
  copied to `dth-career-before-1.0` first. The player is told once.
- The rules stamp is now `1f7a2cr` (it was `beg31k`): `CONFIG.rogue` was part of it.
- Tests: the type check passes; the whole suite ran with 776 passing and 2 failing, both the pin of the old rules
  stamp; with the pin updated those two files pass (the suite was not run whole again after that). Balance lab and
  browser checks are listed in RELEASE_CHECKLIST.md.

## Version 1.0 release candidate, phases 2 to 16 (2026-12-23)

The whole record, phase by phase, with what was tested and what was not, is RELEASE_CHECKLIST.md. In short:

- Phases 2 and 3 (f5ead64): the menu's order, icon, states and arrow keys; every wave hint free of directions, and
  what comes up which vessel written from the wave's own spawns (src/routes.ts), on the wave's card, in Info and on
  the map (chevrons, NEW flags, quiet vessels washed).
- Phases 4, 5, 10, 11, 14, 16 (5b2de14): larger evolved forms and the evolve swell (src/evolveAnim.ts); the ECG's
  jolt; a Master volume, silence when hidden, more varied sounds; Highest damage, Largest combo and new Field Guide
  entries on end screens; the player told when saves cannot be kept, written or read; the version
  (src/version.ts, "Defend the Heart — v1.0.0-rc.1"), the page's loading screen, the service worker's corrections,
  `VITE_SITE_URL`, and `npm run itch` (scripts/itch.sh → release/defend-the-heart-v1.0.0-rc.1-itch.zip).
- Phases 7, 9, 12, 13, 15 (this commit): a gilt ring on the selected node; "weak to …" under each pathogen of the
  next wave (src/vitalsPanel.ts `weakTo`); the ten window sizes checked; the itch.io ZIP played inside a frame from
  a nested folder; and the test run's false failure found and corrected (tests/setup.ts: a turn of the event loop
  after every test; several long tests back to back had kept a worker silent for over a minute).
- Decided and left: pacing (measured, unchanged, so the rules stamp stays 1f7a2cr), enemy personality and combat
  effects (nothing added), separate end-screen music, infection-based dailies.

The type check passes; 802 tests pass with a clean exit; both builds build. Released to the game's own site on
2026-12-23; nothing uploaded to itch.io.

## Next step

The Immune Evolution Update is released (2026-12-22), and the two corrections of 2026-12-23 after it. Next, in
order of worth:

1. The owner's decision: the hand-back's share (75% of today's prices, which can exceed what was paid for ranks
   bought before 9 December 2026).
2. A playtest by people: the first hour with no research (the simulated players stall at the liver without it, as
   before the update); the Widow's Web, the Executioner and Controlled Calamity in the styles they are for; the
   update's motion watched running, and its sounds heard.
3. Ease the daily's Bare vessels twist, or pay more for it (11% of organs won with the shared kit).
4. Time the production bundle on a quiet 16 GB machine; try Safari, Firefox and full screen on a real display.
5. Older, still open: after leaving a replay the game comes back paused; one long frame on the liver's first
   combination; abilities below the panel's fold in Duels' attack mode; "Make the link" below the fold in the Infect
   a Friend planner; video export of replays.
6. Outside this repository: playtesting on real phones; live online play (the server in docs/MULTIPLAYER.md).

## The harder game (2026-12-23)

After rc.1 went live the owner asked for a harder game in eleven points. All are built, and released to the game's own
site that day (gh-pages 1f51e60). RELEASE_CHECKLIST.md, "The harder game", has each point, the measurements and what
was not checked. In short: about a quarter fewer node sites (the heart 19, 26 before), IgD reaches 420, every bacterium and virus splits
once after 12 s sharing its health, no free white cell (a white cell is 25 energy), repairs at 85% of the price,
standard speed is the old double (`PACE`), the boss's bar is docked under the top bar and the map fitted clear of
both bars, Pseudomonas is a slim blue rod, and a node knocked out in a wave is no longer greyed through the build.
The skin and the eye were eased to keep Normal passable. Rules stamp `vfmp7o`. 816 tests pass.

Open: a playtest by a person at the new pace. (The route line's "the vessel and the vessel" on forked organs
is fixed in the commit after.)

## The ranking (2026-12-24)

A rating kept on the device (`src/rating.ts`, `dth-rating-v1`): 1000 to start, moved by duels, Infect a Friend (the
friend's ranking travels in the link), the Daily Outbreak's first result of the day and endless runs. A win earns, a
loss costs, more against a stronger opponent and by the health taken or kept. Eight ranks, Student to Chief of
Immunology. Shown on rated end screens, the Infect page and Stats. 829 tests pass. Details, what was seen in the
browser and what was not, in RELEASE_CHECKLIST.md under "The ranking". Released that day (gh-pages 0cbb9e4).

## The final refinement (2026-12-24)

The owner's seven-phase brief: refine, simplify, make ready for release; no new modes, currencies or engine. Record,
figures and what was not checked: RELEASE_CHECKLIST.md, "The final refinement". Phase 1 (battlefield and screen use)
is done: a full-window field in every wide window, a panel that folds itself in a wave, three layouts
(`src/panelState.ts`), a quieter ground, figures up to 21% larger in a wave, controls first in an attack. Phase 2 (combat readability) is
done: nodes and pathogens told apart by rim, shape and measured colour, five kinds of shot, one mark for our cells and
one for bosses, signs before a split, a leap, a seizure and a trampling, fewer words and numbers on the map. Phase 3
(tower evolution) is done: an ability of its own for each kind at its second and third form (`CONFIG.evolve`), each
drawn; one compact card for a placed node (`src/nodeCard.ts`); evolving measured as a real second way to play beside
building wide, the game as hard as it was; rules stamp `11p98km`. Phase 4 (interface) is done: the practice is kept
apart from the campaign (`src/practice.ts`), Back and Escape go the way one came with the focus where it was
(`src/pageTrail.ts`), and every page, plate and card was gone through at three sizes; no rule changed. Phase 5
(redundancy, 2026-12-25) is done: each thing on the screen said once, one page for each subject, every node, cell,
pathogen and reward measured and none found to do another's work (so no number changed, fifteen texts did; rules stamp
`110g2cz`), storage reached in one place (`src/store.ts`), dead code and about a tenth of the style sheet gone, upright
windows in one column, and what changes in a wave patched in place so that no press is lost; `tests/redundancy.test.ts`
keeps it so. Phase 6 (speed and testing, 2026-12-25) is done: 60 frames a second in the last wave of all eleven organs
at double density with about a fifth less work a frame than the released game (`src/write.ts`, pictures inked
while the player builds), and every way through the game walked in a browser: eleven organs lost and won, every mode,
window size, setting and kind of input, the released game's saves, replays and links, the production build with the
network cut. About twenty faults were mended on the way, half of them in the released game. No rule changed. Phase 7
(visual review, 2026-12-25) is done: sixteen scenes at two sizes photographed in the released build and this one, every
pair looked at. Cards over the map stand beside what they are about, by one function (`src/callout.ts`); the map's labels
and words share one pattern and keep off nodes, vessels and each other (`src/stage.ts`); a wave is interrupted by fewer
notes; the panel and the ring offer what the organ allows; the title, the end cards and the Daily page fit every window,
a phone's of 340 px too. No rule changed; 1144 tests pass. All seven phases were pushed and deployed to the game's
own site on 2026-12-25 (gh-pages bd79b24), and played there with a save of the old version.

## Smartphones, and the five known faults (2026-12-25)

On the owner's word ("fix all 5 and made sure it fits and runs well in smartphone screens"). Figures, sizes and what was
not checked: RELEASE_CHECKLIST.md, "Smartphones". No rule changed.

The five: the free node of the research "Starting node" stands by this game's own first wave (`newGame` knows its shuffle
from the start: src/sim.ts); a placed node's card and the list of kinds are a column at the side of a phone's map, away
from the site (`sideSpot`, src/callout.ts); every note over a phone's map has a place of its own clear of sites, entrances
and tags, or is one line (`clearSpot`, `entrances`, and src/phoneNotes.ts, new); what a node fires at is one line with two
arrows on a phone (`prioStep`, src/nodeCard.ts); the heart's tips look at what stands on the map (`heartTip`,
src/advice.ts).

Phones: thirteen window sizes (tests/phones.ts), a column at the right laid out anew, pages with controls for a finger (in
src/style.css between "Phones held sideways: the pages" and "end of the pages on a phone"), sound and full screen in the
game's menu, larger text only as far as a page has room. Speed: many things of a kind drawn as one shape, outlines kept
(`keptPath`, src/ink.ts), a boss wave's picture of the map made beforehand (`viewInsets(true)`), Automatic graphics by
default and judged by stretches of five seconds (`autoStep`, src/settings.ts). A phone's own ways: sound as the finger
lifts (`soundOnTouch`, src/sound.ts), the screen kept on in a wave (`stayAwake`), a wave that waits when the phone is turned
upright (`whenUpright`), the page kept in place but not under a keyboard (`keepInPlace`, all in src/orientation.ts), a
stand-in for the drawing call iOS 15 lacks (`roundBoxes`, src/ink.ts), every other picture on a screen of 120 (`tooSoon`,
src/draw.ts), the page's colours left alone by a browser that darkens pages (`color-scheme` in index.html).

Pushed and deployed to the game's own site on 2026-12-25 (gh-pages c75e415, built from 7cca096), and played there by touch and
by mouse with saves and a replay of the old version; 1246 tests pass. A browser that had the old page got the new one by
itself after GitHub's ten minutes. The owner then tried it on a real phone: it runs well.

After that, on the owner's "Fix it" (released that night, gh-pages d300d27): the Atlas, the Field Guide and Stats & Replays
no longer stay closed to a new player who loses the heart in its very first wave (`hasPlayed`, src/firstHour.ts;
RELEASE_CHECKLIST.md, "After the first game, whatever its end").

Lessons: in Apple's engine a container's own units (`cqi`) are not divided by `zoom`, so the style sheet uses none (a test
keeps it so); a finger's landing is no consent for sound there; speed measured with other game tabs left open is worthless.

On 2026-12-26 Settings, About gained a copyright line, a privacy note and a health note, and the itch.io package was made anew
with everything since rc.1's (RELEASE_CHECKLIST.md, "The legal notes, and a new itch.io package"). Not pushed, not uploaded.

## The painted pictures (2026-12-26)

The owner's sprite atlas (Defend-the-Heart-Sprite-Atlas-2.pdf and its expansion pack) is in the game: 21 node forms,
16 pathogens, 19 bosses, the white cell and the neutrophil, and the eleven organs cut out of its battlefield pictures.
The maps, vessels, building places, sizes on the map and rules are as they were (rules stamp unchanged).

- `src/art/` holds them: three sheets and eleven organs, WebP, 1.5 MB in all. `src/pictures.ts` says where each lies,
  how large it is drawn, loads them, and draws them. They do not go through `inkify`: they are ink and watercolour already.
- If a picture cannot be had, the drawing made in code stands in for it; the lymphocyte, the basophil and the mast cell
  have no picture in the atlas and keep theirs.
- An IgG now wears a small picture of the bacterium it is aimed at, in place of twelve different bodies. From its
  second form the whole Y turns to its aim, its letter upright.
- Fitted to the pictures: the gallbladder's place (drawing, note and bile only), the kidney's flush, the stomach's wave,
  the lymph node's follicles, the eye's glint and clouding, the title's labels, and every text that described a drawing.
- The liver's green gallbladder is painted out at the owner's wish (the hollow under the lobe carried on across it), and out
  of the stand-in drawing too. It still bursts at half health, and the note on the liver still says when.
- The skin is lengthened with its own art to fill its footprint, and its hairs are combed down off the building places.

## The harder early game: scarce energy, capsules, combinations (2026-12-26)

The owner's wish before the itch.io page: harder early organs and waves, energy that must be managed, combinations that
are essential. Rules stamp `110g2cz` → `1pdisxj`: older replays still play, marked as recorded under other rules.

- **Energy.** The heart and the lungs pay about a third less a wave, a wave's pay grows more slowly, and evolving costs
  more (an IgM 55 then 125, was 35 and 85). Duels keep their old income (`CONFIG.duelIncome`).
- **Capsules** (`CONFIG.capsules`). From the heart's wave 6 and wave 2 of every later organ some bacteria come in a capsule:
  nodes and cells do 15% (Easy 40%) until a combination opens it, which pays 6 energy. They come up one vessel at first, one
  more every three waves. Never viruses or bosses; none in duels and Attack. Endless, daily and practice games have them.
- **Told to the player:** a capsule on the map's label of that vessel, a line on the wave's card with what is ready there,
  the heart's sixth tip (it names that vessel), How to play. A pair counts as ready only where both reach the same stretch
  on every branch (`src/pairs.ts`).
- **Order:** complement opens on the lungs and interferon on the liver (they changed places), so a pair that needs no cell comes early.
- The neutrophil casts up to three nets; a lymphocyte that met interferon carries it on. The waves before the first capsules are tougher
  (`earlyToughness`); the later organs' toughness is set anew for the curve.

Balance lab, 48 simulated careers each (players in code, not people):

| | Before | Now, with combinations | Now, without |
|---|---|---|---|
| Heart, first try | 92% | 83% | 0% |
| Lungs, first try | 94% | 71% | 7% |
| Careers finished | 2% | 67% | 0% |

The ordinary player filled 77% of the heart's sites by wave 5 before, 61% now. Known weak side: the lab's weakest players, who build
without looking at the wave, never win the lungs or the liver on the first try, and 12 of 48 careers end there on Normal; Easy is meant for them.

## An IgG looks made for its bacterium (2026-12-26)

The owner's wish: "give each igg a unique look". With the painted pictures every IgG had become the same blue Y, told apart only by the small round picture beside it. Now each is washed in a dye of its own for each of the twelve bacteria, and each arm (the part of an antibody that is made to fit) ends in that bacterium, from the owner's own painting of it; the letter and the top form's gold points stay as painted. (First only the arms were dyed, commit c29a0c1; the owner asked for it bolder: the whole antibody dyed, light dyes light and deep ones deep, the bacteria larger, Klebsiella straw instead of blue-green, and the arrow of a node that can evolve moved down beside an IgG's letter, off its arm.) In all three forms, on the map, on its card, in the aiming list and in the bacterium's guide page (`layIgg`, `IGG_DYE`, `IGG_TIPS` in src/nodeArt.ts). It is laid once and kept, like every other picture. Drawing only: no rule changed.

Tests: tests/pictures.test.ts (twelve dyes, none close to another; the arms' ends clear of the letter and inside the picture). Looked at in Chrome (computer window and one phone size) and in Apple's engine: all twelve in three forms, the lungs with ten of them; the aiming list and a node's card in Chrome.

Released on 2026-12-26 together with the harder early game: main f1f58dc, gh-pages 8952d0b, and in the itch.io ZIP (details in RELEASE_CHECKLIST.md).

## The IgA slows less (2026-12-27)

The owner's wish: "weaken the slow of the iga". What it hits keeps 55% of its speed instead of 40% (its second form 44% instead of 32%, its third 34% instead of 25%); how long the slow lasts, its damage, price and reach are as they were. One number, `slow` in CONFIG.nodes.iga; the node's card and the evolution's text read it. It holds everywhere the IgA stands, duels too. Rules stamp `1pdisxj` → `izkkq5`: older replays still play, marked as recorded under other rules; saves go on.

The weaker slow alone made the heart a little easier: what is slowed hard bunches up and arrives together, so with less of it fewer slipped past in wave 9. A scripted player who knows every wave and uses no combination kept 12 of 20 health instead of 8 (sixteen seeds). So the heart's `toughness` went from 0.56 to 0.575 with `earlyToughness` 1.4 → 1.365 (waves 1 to 5 as they were, the capsules' waves about 3% tougher): with it that player no longer wins the heart at all (none of 16, probed with `earlyToughness` still 1.4), and 96 players of mixed skill who use combinations win it at the first try 85% of the time (80% with the old slow).

Measured with the finished rules, 48 simulated careers on Normal, before and after. With combinations: finished 67% and 67%, plays per finished career 17.3 and 17.9; first try heart 83% and 94%, lungs 71% and 71%, liver 79% and 83%, marrow 67% and 52%, skin 91% and 78%, eye 72% and 81%, the rest within 6 points. Without: none finished before or after; the heart ever cleared 31% and 25%, at the first try never. With 48 careers a difference of 10 to 15 points can be chance. Not played by a person.

## Nodes anywhere along the vessels (2026-12-27)

The owner's brief: free placement in place of fixed sites, with overload and congestion so that spreading out matters. Built on the existing engine; no new dependency, no picture file.

**The rules** (every number in `CONFIG.placement`; the rules in src/placement.ts, their words in src/placeInfo.ts, their drawing in src/placeArt.ts)
- A node stands anywhere along a vessel's wall, on either side, 52 to 70 px from its middle, and never in a lumen, in the organ, at an entry or an end, off the map or within 1.3 node diameters (78 px) of another. It fires at everything in reach, on any vessel. The "+" marks and their rings are gone.
- Vascular overload: 5 to 8 nodes on a vessel bring 10% more pathogens up it, 9 or more 20%. A fork is one vessel. What is left over by rounding is carried to the next wave. Bosses and what divides or is summoned are never added to; the extra pay no energy. Settled at the start of a wave.
- Immune congestion: 4, 5, 6 or more nodes within 3 diameters work at 95, 85, 75%: damage, or a support node's main effect, never reach or speed too.
- Special places from the liver on (two to four an organ), narrow, wide and inflamed stretches, a last stand beside an organ below a quarter of its health. Hijackers stun a crowded node, biofilm colonies lay slime, a cytokine storm gathers over the thickest crowd, jumping viruses may leap on past a crowd: each is told first, passes, and leaves a node at least 50% of its strength.
- Moving a node between waves costs 20% of its price (nothing if it was placed since the last wave) and keeps all it is.
- **Germinal centre:** the game has no evolution experience, so "+25% evolution progress" became: each wave fought there pays a quarter of the node's next evolution, up to half.

**Placing:** pick a kind, see it on the wall with its reach, the stretches it covers, what it costs and what it changes (green, amber, red, blue), confirm. Mouse, keyboard (arrows, Enter, Escape) and touch (Place and Cancel buttons; dragging carries it above the finger).

**Saves and replays:** old place names still resolve, to the wall beside the same vessel. A save made by the released version with twelve nodes opened with all of them, their forms, energy, gold and cleared organs, and played on. Rules stamp `izkkq5` → `16ngwqb`: older replays still play, marked as recorded under other rules.

**Balance.** Free nodes reach more than the old sites did, so the untouched waves had become easier (marrow won at the first try 100% instead of 52%, stomach 81% instead of 31%). Changed openly in src/config.ts, by organ toughness: heart 0.575 → 0.65 (early 1.365 → 1.21) and two more staph in its first wave, kidney 0.88 → 0.92 (early 1.3 → 1.28), marrow 0.63 → 0.93, stomach 1.02 → 1.14 (boss 0.88 → 0.96), skin 0.7 → 0.67 (boss 0.88 → 0.84), knee boss 0.92 → 0.8, eye 0.65 → 0.76.

48 simulated careers on Normal that use combinations, released rules and finished rules: finished 67% and 54% (two near-identical settings gave 60% and 63%, so much of that is chance), plays per finished career 17.9 and 17.3; first try heart 94 and 90, lungs 71 and 75, liver 83 and 94, kidney 75 and 97, spleen 86 and 89, marrow 52 and 50, stomach 31 and 57, lymph node 91 and 97, skin 78 and 73, knee 78 and 53, eye 81 and 92. 24 careers without combinations (heart as finished, kidney one step earlier): none finished, none won the heart at the first try.

**Eight ways of placing** (tests/balance/placeStyles.ts: the same hand, 4 games on each of the 11 organs, every research from the liver on). Organs won: few nodes, evolved 81%; synergy-heavy 54%; upstream 45%; spread evenly 40%; round the organ 27%; concentrated 18% (overloaded in 87% of its waves, nodes at 92%); a mixed reactive builder 11%; many cheap nodes 0%. Concentrating pays less than spreading, as intended. Few, evolved nodes are clearly the strongest: see the balance concerns in RELEASE_CHECKLIST.md.

Tests: tests/placement.test.ts, tests/placeInfo.test.ts, tests/anatomy.test.ts (new); the tests that asked for "+" marks, empty sites or old wording were rewritten for the new rules. Last whole run: 1333 passed, 1 timed out while other programs loaded the Mac (the 40 simulated duels, limit 60 s); alone it passed in 12 s, attackers taking 43%. Rules cost about 15% more time than before (a scripted career 9.2 s against 8.1 s), a drawn frame 0.6 to 1.3 ms, within about 0.2 ms of the released version.

Not done: played by a person; a real phone; Firefox. The development-only 3D prototype (src/three) still draws the old sites.

Released on 2026-12-27: main f904fe0, gh-pages 5ba247a, and in the itch.io ZIP (details in RELEASE_CHECKLIST.md). All 1334 tests passed in the release's run.

## Plainer placing, and what crowding costs shown on the map (2026-12-27)

Asked for: placing more obvious (darker lines), the cursor allowed further away, the penalties of nodes too close together shown.

- With a node in hand, every wall it can stand along carries a bold dark line; amber where it would cost strength (its own or a neighbour's), broken red where another node is too close (`roomAlong` in src/placement.ts, `drawWalls` in src/placeArt.ts). The spot, its reach and its tether are drawn heavier.
- A node snaps from 140 px (was 90), by finger 190 (was 130); with nothing in hand a press builds from 64 px (was 40). From further off, a taken place gives the free one beside it.
- Each node that has lost strength wears a slip with the loss (−5%, −15%, −25%), between waves and in them; with a node in hand the slips show what it would cost each, itself included, and "too close" where it is refused. The preview names the loss, and warns one node ahead.
- The hint of the heart's fourth wave no longer says that sites are few.
- No rule of the fight changed; the snapping distances are in CONFIG, so the rules stamp did (16ngwqb -> 1lol6tf) and a replay made before today's change is labelled as from earlier rules.

1339 tests passed. Looked at in Chrome at 1440 x 900 (heart, skin) and at 844 x 390 by touch; placing by touch in Chrome and in Apple's engine at one phone size. Not on a real phone.

Released on 2026-12-27: main e435e66, gh-pages a3f2f4e, and in the itch.io ZIP (details in RELEASE_CHECKLIST.md).

## A weaker Immune Net, dearer crowding, and every pathogen harming nodes (2026-12-27)

Asked for: the Immune Net much weaker; nodes losing more attack damage when concentrated; every pathogen doing a little damage to a node it passes.

- Immune Net: one net a neutrophil, three bacteria (was three nets, nine). `CONFIG.synergy.net.casts` 3 -> 1.
- Crowding: 4, 5, 6 or more nodes close together work at 85%, 70%, 55% (were 95%, 85%, 75%); everything passing together leaves at least 40% (was 50%), so that troubles still count in a crowd.
- `CONFIG.nodeScrape`: every pathogen that neither drains nodes (viruses, 1 a second as before) nor has a worse trick for them (Pseudomonas, HIV, flesh-eating strep) takes 0.1 of a node's 100 health a second within 130 px: about 1 for a staph walking past. Not stopped by interferon. Said on its card, in the Field Guide and in How to play.
- Not asked for, and needed: with the net alone weakened, the simulated player who plays for combinations lost the heart at wave 7 on all six seeds (capsules outnumbered the nets it could pay for). An opened capsule now pays 12 energy (was 6), for any combination. Tried and dropped: fewer capsules (players without combinations then won the heart), a net that tears capsules open.
- Two test limits changed: on Easy a career that never plays for combinations is asked to win up to the skin (it falls at the knee; it won all eleven before); a 5% step of starting energy may cost up to 60% of an organ's health (half before; the stomach swings by 16 of 28, won each time).
- Rules stamp 1lol6tf -> 1k5ocbh: replays made before are labelled as from earlier rules.

Balance lab, 48 careers: finished 60% (54% before; near-identical settings gave 60 to 63%). First try: heart 92, lungs 71, liver 92, kidney 97, spleen 94, marrow 53, stomach 65, lymph node 100, skin 84, knee 66, eye 86. 1343 tests passed (1342 in one run; the 40-match attack balance test ran out of time beside the others on a busy machine, and passed alone).

Looked at in Chrome: one net on a file of eight staph took three; a crowd's slips and the preview at computer and phone size; a node worn by staph going by. Not on a real phone, nor by a person.

Released on 2026-12-27: main 258687e, gh-pages d0b12a5, and in the itch.io ZIP (details in RELEASE_CHECKLIST.md).

## Nodes further apart, new hits, the gallbladder back, and a fall in Endless (2026-12-27)

Asked for: pathogens do more damage to the nodes they pass; less overlap between nodes and sprites, so no two nodes too
close; better impact animation; the gallbladder's picture back; a fall in an endless run restarts that organ.

- **Damage in passing.** `nodeScrape.dps` 0.1 → 0.17 (seven tenths more, every pathogen but the viruses). The viruses'
  drain stays at 1: at 1.2 and over, the test players lose organs they should win. 0.18 and over makes the Easy career
  without combinations fall early.
- **Spacing.** Nodes stand at least 102 apart (78 before) and further back from the vessels (`placement.offsets` 66, 74,
  60, 52), so evolved nodes no longer run into one another or the vessel. To make up for standing further back, nodes
  reach about 5 further (175 → 180, IgE 230 → 234, interferon 150 → 155): this is a change to the player's numbers, told
  to the owner. Nodes in a saved game stay where they are, closer ones too.
- **Hits** (`src/impactArt.ts`): a flash, a shock line and a spray in the antibody's own colour and shape, drawn on the
  body hit; claw marks and crumbs on a node being worn. A still version with reduced motion. Drawn in code; no ChatGPT.
- **Gallbladder**: the liver's earlier painting, byte for byte, and its note.
- **Endless.** A fall saves the start of that stage, with what the infection had learnt; the end screen offers "Try the
  … again" first and "New run" under More. One run keeps one leaderboard place (its furthest) with its falls counted;
  the ranking counts the first fall only.
- **Balance, 48 simulated careers** at a slightly harsher 0.2: 60% finish, as before (stomach 35% at the first try, was
  65%; eye 52%, was 86%; heart 65%, was 92%; marrow 66%, was 53%). Not run again at 0.17.
- **Tests**: 1353 passed. Changed expectations: the strong mixed attack is now 14 hijackers and 8 staph (ten of each is
  held with 4 health left). Rules stamp 1ncmxk1, so older replays say they are from earlier rules.
- **Seen on screen** (headless Chrome): an endless fall, reload, second try and new run; a played wave with hits and worn
  nodes at 1440×900 and 844×390; placing by touch at one phone size. Not tested: a real phone, a person playing.
- **Released on 2026-12-27** (main 3997f14, gh-pages 8c57754): 1353 tests passed in the release's run, all 27 live files the same as the build; a first game started on the live site by touch at one phone size in Chrome and in Apple's engine, no errors. The itch.io ZIP made anew and played the same way in Chrome (nothing uploaded).

## Tougher viruses, harder early waves, easy feedback and the itch.io page kit (2026-12-27)

Asked for: of the launch advice, points 3 (feedback) and 4 (the itch.io page); the early waves are still too easy; viruses
stronger, since one interferon stopped 25 alone.

- **Interferon.** Its field burned every virus in it at once, each at full strength, so 25 viruses took 25 times its
  damage. It still slows them all; it now burns the two furthest along (`CONFIG.evolve.ifn.burns`). One of the first form
  alone against 25: 17 get past on the liver, 13 on the kidney (0 before); the third form still stops nearly all.
- **Viruses**: virus 11 → 14 health, jumping virus 15 → 19, hijacker 18 → 23. Their price in a duel rises with it.
- **Early waves**: the heart's waves 1 to 5 are 26% tougher (`toughness` 0.52, `earlyToughness` 1.9), its later ones
  start from a lower figure since its viruses are tougher; the first wave of the lungs, liver and kidney 20% tougher.
- **Stomach**: its last wave's one group of 25 viruses is 17: with the weaker interferon it had become a wall (92 losses).
- **Feedback**: "Give feedback" stands under More on every organ's end screen, lost or won (it was asked only after three
  organs). One press keeps it and copies a message to paste; with VITE_SITE_URL a button opens the game's page.
- **Page kit** in `release/itch-page/` (not in git): PAGE.md, cover, banner, five screenshots, a combo GIF. Made by
  .claude/qa-harness/itchpage from the game itself. Nothing uploaded.
- **Balance, 48 simulated careers**: 54% finish (60% before); first try: heart 48% (65%), kidney 78% (92%), stomach 36%
  (35%), knee 67% (66%). Weak players still never pass the lungs. Duels: attackers take 48%.
- **Tests**: 1357 passed (two heavy ones timed out in the full run and passed alone). Rules stamp 11hjva8.
- **Not tested**: a real phone, a person playing, the page on itch.io itself.
- **Released.** Released on 2026-12-27 (main 2ab1ac5, gh-pages c4d4a69): 1357 tests passed in the release's run, all 27 live files the same as the build; a first game started on the live site by touch at one phone size in Chrome and in Apple's engine, no errors. The itch.io ZIP made anew and played the same way in Chrome (nothing uploaded; no page address in it yet).

## The polish pass: combat feel, a living battlefield, vessel inflammation (2026-12-27)

Asked for: a three-phase polish brief. 1: combat satisfaction and pathogen readability. 2: battlefield depth. 3: vessel
overcrowding and inflammation feedback. No rule or balance to change, nothing to publish.

- **No rule changed.** src/config.ts is untouched and the rules stamp stays 11hjva8. The same scripted games (all eleven
  organs, 18 nodes with crowded vessels, fixed seeds) played in the release (2ab1ac5) and in this tree give the same
  health, energy, kills, ticks, generator state and node wear, byte for byte. src/sim.ts gained only notes for the
  drawing: the share of itself a blow kept, what a kill paid, the nodes behind a combination, the share of health a
  leak took.
- **Much was already there** and was kept, not built twice: places across a vessel and family ways of moving
  (src/personality.ts), the "×N" tag on a crowd, each kind's death, each antibody's hit by weight, the organs' own
  idle life, the five condition bands, the vessels' wear. The pass added what was missing and joined it up.
- **Vessel inflammation (phase 3).** The rules were audited and already stood as asked: up to 4 nodes on a vessel
  nothing, 5 to 8 bring 10% more pathogens up it, 9 or more 20% in place of the 10%, that vessel alone. One sum
  (src/placement.ts) makes the wave, the forecast, the preview, the cards and the map. Fractions are not rounded up:
  the remainder is carried to that vessel's next wave (7 pathogens at +10% bring none, and 0.7 is carried). Bosses and
  the liver's gut break-outs are never added to; the extra pay no energy. Every node on the vessel counts, broken or
  switched off too: the rule as it was, now written down and tested.
  New: three named states, each with a sign so none is told by colour alone (Stable; Inflamed, amber inked edges and a
  seal with +10% at the vessel's mouth; Severely inflamed, crimson hatched edges, a slow pulse, +20%). The slip beside a
  node in hand says its vessel before and after (load, state, more pathogens, the next wave's count) and, in a box of
  its own, LOCAL CROWDING with each node's efficiency before and after. A click on a vessel between waves opens its
  card. While a vessel is inflamed the panel shows the next wave vessel by vessel ("20 + 2 = 22") and the total. A
  vessel passing from one state to another is said once on the map for 2.3 s, with a quiet cue and a line for screen
  readers; never twice for one state, never for a game just loaded. Two one-time tips (before the fifth and the ninth
  node), a line in How to play, a table in the Field Guide. No confirmation, no new permanent panel.
- **Combat (phase 1).** A hit flash is shown for 80 ms and not begun again within 240 ms, so rapid fire and burns no
  longer strobe. Health bars (pathogens, bosses, the organ's in the top bar) keep a pale band a moment where a blow
  took it. A kill's energy rises from where it fell; kills close together are one sum, six figures at most. A blow a
  capsule, wall or coat turned glances off with a grey guard. A hijacker pulses before it stuns the node it has marked.
  A combination runs fine dotted lines to the nodes that made it; its name is written only when it is news (the first
  in a while, or a catch of three). The organ struck: a bruise as large as the harm, a shock over the organ, and the
  map moves only for a major leak (12% of its health, or a boss) and not again within 1.4 s. Sound: a death is heard
  for what died, a heavy blow thumps, energy ticks, the organ's blow is as loud as the harm, and a voice budget
  (32, 22 for ordinary, 12 for slight sounds) lets the slight give way first. Ordinary blows show no number, as
  before: only an IgG's blow on what it is aimed at does, and Settings can turn that off.
- **Battlefield (phase 2).** The walls breathe with the beat (1.2% of a vessel's width at most, weaker as the organ
  fails, drawn only: no vessel is wider). The blood eases back where a vessel is crowded. The tissue warms to a soft
  rose where several have just died and cools in seconds; a combination sends one faint band across it. A worn
  node's ground bruises dusky violet and clears once it is repaired. Lines beside a vessel now cut the corner inside a
  sharp bend instead of folding through it (src/geometry.ts `offsetLine`).
- **Quality and motion.** No new setting: Settings' Graphics and reduced motion govern it all. Given up in the order
  asked (src/scenery.ts): cells adrift, red cells, the tissue's stir, trails, a death's fragments; what a fight is read
  by is drawn whole at every quality. With reduced motion: no tremor, no breath, no rising figures, standing lines.
  Nothing cosmetic draws on the game's seeded generator.
- **Decisions.** The five condition bands stay at 80/60/40/20 (the brief said 75/50/25): they are in CONFIG, which
  stamps replays and the Daily Outbreak, and they drive the ECG the brief said to leave. The game has no elite class:
  armoured kinds die as the others do, their plates shed while they live. Antibody colours stay as established (IgG
  blue). A kill's picture lasts 275 ms at the standard speed (138 ms at ×2), a boss's 750 ms. Vessel-mouth tags keep the
  scheduled counts with a "+n" badge beside them; a hidden wave tells percentages only. The trouble once called an
  "inflamed stretch" is now a "Flare-up". The older soft red glow along a vessel under invasion remains: it is near
  the new inflammation in kind, though that is amber or crimson, inked, sealed and lasting.
- **Speed** (headless Chrome, 1440×900 ×2, this tree against 2ab1ac5, back to back): every organ's last wave 60 fps in
  both, p99 16.8 ms, script 2.36 ms a frame before and 2.40 after. A crowd of 133 pathogens: 60 fps in both, no frame
  over 20 ms, script 3.6 before and 3.7 after. The same crowd at 844×390 ×3 with the processor slowed four times:
  50 fps before and after (script 13.7 and 14.3 ms).
- **Tests**: 1469 passed, types clean (1357 before; new files tests/inflammation, feedback2, scenery, soundEvents).
- **Seen in the browser** (headless Chrome with real clicks; no page errors in any run): 20 scheduled up one vessel and
  12 up another with 0, 1, 4, 5, 8, 9 and 12 nodes gave 20, 20, 20, 22, 22, 24, 24 and always 12 on the other; a fifth
  node placed and cancelled went 32, 34, 32. An inflamed vessel came back the same after a save and a reload, and a
  wave taken again started with the same carry. A Daily Outbreak to its end, an attack and its replay, and a replay
  recorded by the released game played here. The clock at ×1, ×1.5, ×2, paused and in a hidden tab. Nothing of one
  map's fight left on the next. Clicks reach pathogens, nodes and vessels at 1024×768, 1440×900 and 1920×1080. Phones:
  every walk and 30 menu pages by touch at four sizes, and one size in Apple's engine; the two findings (a "new" badge
  taller than its button, 10.1 px letters on the smallest Android's title) are in the released game too.
  A production build (made into a scratch folder: dist/ was left alone) holds none of the development hooks and
  played a first game by touch in Chrome and in Apple's engine.
- **Not tested**: a real phone, Safari or Firefox themselves (Apple's engine only through a WKWebView), a person
  playing. Whether the tones read well to an ear was not judged: sounds were tested as events, not listened to.
- **Pictures** kept in `release/polish-pass/` (not in git): a boss wave and a fight before and after, inflamed
  vessels on a computer and a phone, the slip, the Field Guide's table, the warmth, a worn node's ground.
- **Released.** Committed, then released on 2026-12-27 (main eb4e96a, gh-pages bdfe570): 1469 tests passed in the
  release's run, all 27 live files the same as the build; a first game started on the live site by touch at one phone
  size in Chrome and in Apple's engine, and How to play's line and the Field Guide's table read there in Chrome at
  1440×900 (a career begun by real clicks), no errors. The itch.io ZIP made anew and tried the same ways (nothing
  uploaded; no page address in it yet).

## A weaker IgA and interferon, heavier wear from passing pathogens, two phone fixes (2026-12-28)

Asked for: "fix the two phone findings, reduce iga and interferon damage by 20%, increase damage pathogens do when
passing nodes by 20%".

- **The numbers, as asked** (src/config.ts): an IgA's hit 5.25 → 4.2; an interferon's burn 6 → 4.8 a second on each of
  the two leading viruses (its blurb says so); what a virus drains from a node it passes 1 → 1.2 a second, and what
  every other pathogen scrapes from one 0.17 → 0.204. "The damage pathogens do when passing nodes" was read as those
  two general rules. Their reach (130) and the kinds' own tricks (the Pseudomonas toxin, HIV's latch, the flesh-eating
  strep's trample) are as they were. The cards and the inspector take their figures from the same numbers (IgA
  "Damage: 4.2", interferon "4.8 a second, to two viruses", a virus "1.2 a second, for good"): read from the modules,
  not looked at in a browser. The rules stamp goes from 11hjva8 to x1hcr8, so replays and Daily Outbreak results
  recorded under the released rules read as made under other rules, as after every change of numbers.
- **The "new" tag on a phone held sideways** (the Defend and Infect pages; the audit's "“new” higher than its button"
  at all four sizes). Two buttons to a row left the tag no place at a corner: on the top edge it lay over the row
  above. A first fix, inside the corner, silenced the audit while the tag lay over its button's name by 1 to 2 px on
  six of the thirteen sizes: seen in a picture, not by the audit, which now also counts words of one button that lie
  over each other (`.claude/qa-harness/phone/page.js`, not in git). As built: the tag stands in the line of its
  button's name and takes a line of its own where the line has no room (src/style.css, with `:has()`, which the
  stylesheet used 29 times already; a browser without it keeps the tag in its corner). Wide windows and upright phones
  are as they were.
- **The title's small "the"** was 0.42 of the title: 10.1 px where the title is 24 px, on the smallest Android. It is
  now never under 10.5 px.
- **Seen in the browser** (headless Chrome, and Apple's engine through a WKWebView; by touch; no finding left): the
  seven pages concerned at all thirteen phone sizes in Chrome and at four in Apple's engine, both again with the
  largest text; all 30 menu pages at four sizes in Chrome; the nine played walks at four sizes in Chrome. Of three
  runs of the walks the first failed 12 presses, made while the loading screen was still up ("covered by #loading");
  the four walks concerned alone, and the whole run again, were clean. Pictures looked at: the Defend and Infect pages
  on the smallest Android; the Defend page on the iPhone SE in Apple's engine, and on the smallest Android with larger
  text; the title on the smallest Android in both engines.
- **What the numbers cost, one scripted player** (tests/players.ts; on Normal unless said). Fresh, at the heart: the
  player who builds for combinations won its first run with 14 of 20 in the release; now it loses at wave 7, and at
  waves 6 to 8 with every starting energy tried from 15% less to 25% more. Each change alone: the IgA, lost at wave 8;
  the virus drain, lost at wave 8; the interferon or the scrape, still 14. With what the lost run pays for (two
  purchases) it wins the second try without a leak; the player who only builds nodes loses again. Careers within the
  three tries the game gives an organ (organs cleared and health kept, release → now): Easy 11 and 227 → 11 and 204,
  the skin at its third try; Normal 10 and 117 → 10 and 101, the heart at its second try, the eye lost three times in
  both; Hard 5 and 19 → 2 and 18; Brutal none in both. On Easy, a player who never plays for combinations won all
  eleven organs at first tries; now the kidney stops it, its three tries lost with the game's help taken. That is the
  IgA alone: with the other three changes and the IgA as it was, it wins all eleven. Endless is not changed by the
  numbers for the same research.
- **What the numbers cost, 48 simulated careers** (on Normal, players who build for combinations; the lab gives an
  organ eight tries and lets a career replay the organ before, where the game ends a run after three). The released
  numbers measured again the same day gave the release's report to the last digit. Release → now: finished 54% → 38%,
  plays per finished career 21.7 → 30.2. Won at the first try: heart 48 → 10, lungs 73 → 75, liver 92 → 89, kidney 78
  → 44, spleen 80 → 63, marrow 59 → 50, stomach 36 → 32, lymph node 100 → 100, skin 66 → 48, knee 67 → 48, eye 62 →
  32. Tries at the heart 1.5 → 3.2, at the kidney 1.6 → 3.3, at the knee 1.9 → 3.3. All as asked but one change taken
  back (finished; plays per finished career; the heart won at the first try and its tries; the kidney at the first
  try): the IgA as it was, 42%; 22.9; 40% and 2.4; 64%. The interferon as it was, 38%; 29.8; 10% and 3.2; 44%: as with
  its cut. The wear as it was, 35%; 21.0; 52% and 1.5; 83%. So about four careers in ten finish whichever change is
  taken back (the differences among them, 35 to 42% of 48 careers, are within chance; all are under the release's
  54%). The wall at the heart and the kidney comes of the weaker IgA and the heavier wear together: either without the
  other leaves the start about as it was. The interferon's cut costs these players nothing that can be measured. Half
  steps, the rest as asked: the IgA a tenth weaker in place of a fifth (4.725), 38%; 28.8; 15% and 3.1; 42%: hardly
  better than the full cut. The wear a tenth heavier in place of a fifth (1.1 and 0.187), 35%; 23.1; 38% and 2.0; 75%,
  with the eye, the last organ, won at the first try by 17% and cleared by 74% (62% and 100% in the release, 32% and
  95% as asked). The scripted players, measured with the IgA as it was, with the wear as it was and with the wear a
  tenth heavier: the one who builds for combinations loses its first run at the heart on Normal in each (at wave 7 or
  8), and the Easy player without combinations wins all eleven organs only with the IgA as it was. A first lab run of
  the day left out `BALANCE_COMBOS=1`, the setting every population figure in these records was made with: its players
  never use a combination and none finishes, with the released numbers too. Those figures are not used here; the
  harness notes now say how the lab is run.
- **Seven guarantees re-stated** in tests/game.test.ts to what is now measured, each with what it was. The first try
  at the heart on Normal is lost by both scripted players, and the second is won by the one who plays for combinations
  (two tests; that player won the first). It keeps half the heart through its first five waves at the first try and
  until the boss at the second (until the boss at the first). The Easy career without combinations wins three organs
  and is stopped at the kidney (the test asked for every organ up to the skin; it won all eleven). The difficulties
  are in order within the three tries an organ has (were: at first tries). No organ is on a cliff, but for the skin at
  10% less energy, and a 5% step between two wins costs at most three quarters of an organ's health (was three
  fifths). Endless is measured with the research a three-try career has at the stomach (a first-tries career now ends
  at the heart). For these, `careerRun` in tests/players.ts gained `tries` and `help` (the game's help after a loss: a
  quarter more energy and one more white cell).
- **Tests**: 1475 passed, types clean (1469 at the release; six new).
- **Not tested**: a real phone, Safari or Firefox themselves (Apple's engine only through a WKWebView), a person
  playing; the cards in a browser before the release (at the release an IgA's card and How to play's line on the
  interferon were read on the live site, below; a virus's line in the inspector, 1.2 a second, was not).
- **Balance concerns and a recommendation**: RELEASE_CHECKLIST.md, under the same heading. Put to the owner, who
  answered "Keep 4.2" the same day: the IgA stays at 4.2, all four numbers stand as asked, and nothing was changed
  after the answer.
- **Released.** Committed, then released on 2026-12-28 (main 0c3047e, gh-pages 0ac1f61): 1475 tests passed in the
  release's run, all 27 live files the same as the build. On the live site by touch, in Chrome and in Apple's engine,
  no errors: a first game started at one phone size; and at two (the smallest Android, the iPhone SE) the title's
  "the" drawn at 10.5 and 11.7 px, How to play saying of the interferon "the leading two lose 4.8 health a second",
  and an IgA's card reading 4.2 damage. A first visit shows no "new" tag and offers no IgA before the heart's third
  wave, so the check wrote tags into the Defend page's buttons as the game writes them (they stand in the line of
  their names, inside their buttons, no finding; pictures looked at in both engines), and reached the IgA by marking
  the heart cleared in its own browser's save. How to play's line on inflammation and the Field Guide's table read
  there in Chrome at 1440×900 (a career begun by real clicks). The itch.io ZIP made anew and tried the same ways
  (nothing uploaded; no page address in it yet). Before the commit, a run of the suite with its parts at once lost
  four tests to time, none to an assertion, on a Mac at 6% battery with other work beside it; one part after another
  all 1475 passed, and again in the release's run.

## Less energy from kills, tougher bosses, harder first three organs, a pen over the painted sprites (2026-12-28)

Asked for: "make stage 1,2,3 harder. reduce the amount of energy gained from killing pathogen. make all bosses
tougher", and while that was being built: "also, brush over the new sprites, it needs to blend in better with the old
visuals". Asked which stages were meant, the owner answered "Both" (the career's first three organs and endless stages
1 to 3); asked how big a step each of the three changes should be, "About 35%" (about 20% was recommended). Built and
tested, committed on 2026-12-28 and released on 2026-12-29 (the last point below).

- **Less energy from kills** (`CONFIG.killEnergy` 0.65; src/sim.ts `killPay`). A kill pays 65% of what it paid: every
  pathogen's and every boss's, in every mode (the career, Endless, the Daily Outbreak, a duel's defence). The energy
  on screen stays a whole number: a kill's pay is counted in hundredths, and what does not make a whole energy waits
  for the next kill (`State.energyCents`). Each kill rounded by itself would have cost the heart 57% of its kill
  energy, where most kills paid 1; as built, a kill that paid 1 pays 2 in every three, and every organ's pathogens,
  all killed, pay 35% less to the energy: heart 633 → 411, lungs 813 → 528, liver 1183 → 768, kidney 1494 → 971,
  spleen 1284 → 834, marrow 1725 → 1121, stomach 2280 → 1482, lymph node 1927 → 1252, skin 1681 → 1092, knee 1579 →
  1026, eye 1475 → 958 (Normal, no research). The energy for clearing a wave, the starting energy and a capsule's pay
  are as they were, so all the energy of a game falls by 20% on the heart (1088 → 866), 23% on the lungs (1238 → 953)
  and 24% on the liver (1710 → 1295). A pathogen's card says what its kill pays to a tenth ("+0.7"). A saved game does
  not keep the part put by: a game continued, or a wave taken again, begins with none (less than one energy; a save of
  the released game opens as it did). A replay keeps the whole state it began from, so it plays true.
- **Tougher bosses** (src/config.ts). All nineteen have 35% more health, each to the nearest whole number: staph
  colony 435 → 587, mother virus 485 → 655, meningococcus 460 → 621, hepatitis giant 600 → 810, blood hijacker 390 →
  527, TB nodule 575 → 776, H. pylori swarm 715 → 965, flesh-eating strep 600 → 810, herpes virus 550 → 743, HIV 400 →
  540, MRSA superbug 560 → 756, Trojan virus 470 → 635, biofilm colony 520 → 702, blood fluke 540 → 729, mimic strep
  500 → 675, plague bacillus 520 → 702, cytokine storm 480 → 648, the Pandemic 900 → 1215, malaria parasite 645 → 871.
  In every mode, a boss sent in a duel too. Speed, harm, attacks and what a boss's kill is worth before the cut are as
  they were.
- **Harder first three organs** (src/config.ts `FIRST_THREE` 1.35). "Harder" was read as more health: the pathogens of
  the heart, the lungs and the liver have 35% more (`toughness` 0.52, 0.53 and 0.763, each × 1.35), on every wave and
  difficulty. That is the career's first three levels and endless stages 1 to 3, as answered, and any other game on
  those organs (a Daily Outbreak, a later endless stage that comes round to them). Counts, speeds, the waves
  themselves, the starting energy and what each wave teaches are as they were; duels never used an organ's toughness
  and do not now. Their bosses are 35% tougher once, as every boss is, not twice: `bossToughness` takes the organ's
  step off again. Measured both ways, no scripted result differs; it can be made to stack with one number.
- **The rules stamp** goes from x1hcr8 to ui8uy6: replays and Daily Outbreak results recorded under the released rules
  read as made under other rules, as after every change of numbers.
- **The painted sprites gone over in pen** (src/ink.ts `inkPixels` and `contour`, src/pictures.ts `BRUSH`, and the
  three places a piece is cut out of a picture: src/draw.ts, src/nodeArt.ts). "The new sprites" was read as the
  painted atlas of 2026-12-26 (the nodes, the pathogens, the bosses, the white cell and the neutrophil), "the old
  visuals" as the plate's pen and ink: the map, the vessels, the three cells still drawn in code. Until now a painted
  picture was laid on the plate as painted, with a pale edge round it, and stood out from the drawing like a sticker.
  Now each goes through the game's own pen when it is first drawn, as every drawing made in code always has, held more
  lightly (it keeps 88% of its colour where the drawings keep 60 to 78%, and is hatched only in its darkest places),
  with one thing new: a pen line round the picture just inside its outline, where the pale edge was (0.8 of a unit,
  never under a pixel). A piece cut out of a picture (a virus's core, the disc of a turning IgG's letter, the
  bacterium an aimed IgG wears) gets no line at the cut. A node keeps its ivory rim and its shadow outside the line; a
  struck picture washes pale and keeps its lines; the IgG's looks stay apart. The atlas files (src/art/) and the
  eleven organ paintings are untouched, and the organs are drawn as painted. The line is found from the outline's own
  pixels: a first version searched round every pixel and more than doubled a boss's pen pass (a test now counts the
  looks); as built, the line adds about a tenth to a boss's pass at 364 px (12.5 → 13.6 ms) and a third to a node's at
  296 px (5.6 → 7.5 ms), measured on a busy Mac.
- **Seen in the browser** (headless Chrome on the dev server; pictures looked at, no errors in any): before and after
  of the whole cast (the nodes in their three forms and the IgG's looks, the small pathogens, the nineteen bosses, the
  two painted cells beside the three drawn in code); a fight on the heart at 1440×900 and at a phone's size by touch
  (844×340 at 3×); the build panel between waves, the Field Guide and the title. Then in Apple's engine (a WKWebView)
  and in Chrome at two phone sizes (iPhone 14, iPhone SE): a fight on the heart, and one on the liver with nodes at
  their third form and its boss; the painted pictures were there and the two engines drew the same. A wave played on
  the heart at 1440×900 for the kill's pay: the energy in the bar was whole at each of 59 looks (380 to 402 through 18
  kills) while between 0 and 95 hundredths were put by, rewards of 1 and of 2 went up over the map, and a virus's card
  read "+0.7 energy a kill". The neutrophil's line is greyer than the others' (it was painted with a soft edge); left
  as it is. Five sheets of before and after were sent to the owner (.claude/previews/sprite-brush/, not in git); the
  owner has not yet said how they look.
- **Speed** (headless Chrome; the tree as it stands against the same tree with the released sprite code, so the two
  play the same game, checked frame for frame, and differ only in the pen; each timed in turn by one clock, at an
  iPhone 14's size with the processor slowed four times). What a frame costs the page, without → with the pen: the
  heart's fifth wave 5.0 → 5.2 ms; the kidney's wave before its boss 15.4 → 13.8; the liver's 13.2 → 13.1 and 13.8 →
  13.4; the stomach's 14.5 → 14.2 and 15.5 → 14.5; the heart's ninth 8.7 → 8.6 and 9.8 → 8.5; at 1440×900 unslowed,
  the kidney's 7.6 → 6.6 and the stomach's 6.5 → 6.1. So nothing that can be measured: a picture is kept once it is
  made. They are made while the player builds, one in each idle moment, as before (82 to 90 pictures on these organs,
  the same in both builds), and the slow frames at the start of a wave are of the same order in both (the worst of a
  run between 49 and 280 ms in either; the heart's fifth and tenth waves, the kidney's sixth and the liver's sixth,
  twice each). One timing run stopped when the Mac fell asleep under it and was made again. Not measured: a wave
  started before its pictures are made, where each is now inked as it is first needed (the released build laid it down
  without a pen pass).
- **What the numbers cost, scripted players** (tests/players.ts; on Normal unless said; "the release" is the
  morning's). Fresh, at the heart: the player who builds for combinations lost its first run at wave 7 in the release
  and won its second; now it falls in wave 5 at its first try and in wave 6 at its second and its third, each after
  spending what the last earned, and at all eight tries with the game's help. The player who only builds nodes falls
  in wave 4 each time. The capsules (from wave 6) no longer decide it: the teaching waves before them do. On Easy both
  win the heart at the first try without a leak; a clumsy player (IgM only, opens late, never pulses), who won it on
  Easy in the release, loses it in its fourth or fifth wave at each of three tries, and with the game's help. Careers
  within the three tries an organ has (organs cleared and health kept, release → now): Easy 11 and 204 → 8 and 149,
  each of the eight at its first try, the skin lost three times; Normal 10 and 101 → none, the heart lost three times;
  Hard 2 and 18 → none; Brutal none in both. On Easy without combinations: three organs and stopped at the kidney, as
  in the release. With eight tries and the game's help, as the lab plays: Normal three organs → none; Easy all eleven
  in 13 plays → all eleven in 12. With every upgrade of the shop, first tries: on Normal the heart kept 15 of 20 → 8,
  the lungs 20 of 20 → 9, the liver 7 of 24 → lost at wave 6; on Hard 19, 3 and 9 → all three lost (at waves 8, 5 and
  6). Endless: with the research the released Normal career had at the stomach it cleared 4, 4 and 4 stages; now none,
  falling on stage 1 at wave 5. With an Easy career's research at the stomach it clears 4, 6 and 8 stages on Easy and
  one on Normal, falling on the lungs; with every upgrade of the shop, 8 and 2 stages on two seeds → none. Duels:
  simulated attackers take 50% of 40 matches (48% with the released numbers).
- **Each change alone** (the other two as released). The bosses: the heart as in the release (lost at the first try,
  won at the second); careers Easy 8 organs and 150 health, the skin lost three times (all eleven with eight tries),
  Normal 10 and 85, Hard 2 and 15; Endless 4, 3 and 4 stages. The kill cut: the heart lost at every try on Normal,
  Hard and Brutal (and at all eight with help); Easy 8 and 152; Endless falls on stage 1. The first three organs: the
  heart lost at every try on Normal, Hard and Brutal; Easy all eleven and 203; Endless one stage.
- **What the numbers cost, 48 simulated careers** (on Normal, players who build for combinations; the lab gives an
  organ eight tries, where the game ends a run after three). The released numbers, measured again first, gave the
  morning's report: 38% finish, 30.2 plays to a finished career, the heart won at the first try by 10% and cleared by
  all in 3.2 tries. As asked: none finishes, and none clears the heart in eight tries (377 of the 384 losses in waves
  4 to 6). The bosses alone: 33% finish, 27.9 plays, the heart as in the release (10% and 3.2 tries): within chance of
  the release. The kill cut alone: none finishes; 48% clear the heart, in 6.7 tries, and stick at the lungs (5), the
  kidney (12) and later organs. The first three organs alone: none finishes; 13% clear the heart, in 7.8 tries, and
  none of them the lungs.
- **Gentler steps, measured for the owner's choice** (not built). All three at 20%: none of the 48 finishes; 21% clear
  the heart, in 7.8 tries. Kills 10% less and the first three organs 10% harder, the bosses at 35%: 19% finish, 31.3
  plays; the heart is won at the first try by none and cleared by 92% in 5.7 tries; the lungs won at the first try by
  68%, the kidney by 44%; the stomach cleared by 57% in 5.2 tries. The scripted player on Normal loses the heart at
  each of its three tries, and at all eight with help, with kills and the first three organs at 10% or at 15% and the
  bosses at 35%, and with all three at 20% (it falls at waves 7, 7 and 6 at its first), and wins all eleven organs on
  Easy at each (209, 211 and 215 health kept). With every upgrade of the shop, on Normal, at 10%: heart 20 of 20,
  lungs 5, liver 24 of 24, and on Hard 20, lost at wave 6, 8; at 15%: 20, 7 and 24, on Hard 20, 7 and lost; at 20%:
  20, 6 and 10, on Hard 20 and both others lost. Endless with the stomach's research: 4, 1 and 4 stages at 10%; 3, 2
  and 2 at 15%; one each at 20%.
- **Eight guarantees re-stated** in tests/game.test.ts to what is now measured, each with what it was. The heart on
  Normal is not won within its three tries by either scripted player; both hold its first two waves and fall in the
  fourth to the sixth; on Easy both win it at the first try without a leak (was: the first try lost by both, the
  second won by the one who plays for combinations). On Easy such a player wins the heart at once and the lungs within
  their three tries (the test was of Normal, where the heart took two). A clumsy player loses the heart on Easy at
  each of three tries and with the game's help (won it). The player who builds for combinations keeps the whole heart
  through three waves and loses it in the fifth; on Easy it keeps all of it to the end (kept half through five waves,
  and until the boss at its second try). The difficulties are in order: Easy every organ up to the skin, no harder one
  past the heart (Easy eleven, Normal at least nine, Hard at least one). Two organs are on a cliff: the Easy career's
  lungs and kidney are lost with a tenth more starting energy, where this player builds another node first and is
  overrun, and a 5% step between two wins costs up to nine tenths of an organ's health (none was on a cliff but the
  skin with a tenth less; three quarters). Endless is measured with an Easy career's research at the stomach, on Easy
  (at least four stages on the middle of three seeds) and on Normal (the first stage, and no more than on Easy), since
  no career on Normal reaches the stomach (was: a Normal career's research, on Normal, four stages). The
  meningococcus's pinned health, 460 → 621. The rules stamp pinned in tests/lab.test.ts and tests/labUi.test.ts was
  re-stated with them. Still true as written: the Easy career without combinations (three organs, stopped at the
  kidney) and the rest of the file.
- **Tests**: Every test passed (1503: 1475 at the release, 28 new), types clean. New: tests/tougher.test.ts (16: the
  kill's pay, the bosses, the first three organs) and tests/brush.test.ts (12: the pen on bare pixels, and that every
  painted picture goes through it), written before the code and seen to fail, but for the few that pin what must stay
  as it was (the health of what is not a boss, the other organs' toughness, the organs' paintings, a game continued
  from a save). Two tests ended by time, not by an assertion, in a run made beside the lab (tests/speed.test.ts "A
  place for a label on the map", tests/attack.test.ts the 40-match balance); alone on a quiet Mac both passed.
- **Not tested**: a person playing these numbers (the owner had not when they decided); a real phone, Safari or
  Firefox themselves (Apple's engine only through a WKWebView); a wave started before its pictures are made; how a
  kill that pays nothing by itself reads to a player (it shows no "+1": one kill in three on the heart). On the
  production build, in a browser: a boss's health and a pathogen's own (a card needs a moving pathogen touched, which
  the release's check cannot do without a development hook; the built files hold the numbers and the live site serves
  those files byte for byte, below).
- **Balance concerns and a recommendation**: RELEASE_CHECKLIST.md, under the same heading. In short: with all three at
  35%, no player that can be simulated wins the heart on Normal, the organ and the difficulty a new career begins
  with. Nothing was softened: the tree holds the numbers as asked. Put to the owner the same day with the gentler
  steps measured (asked how strong the kill-energy cut and the harder first three organs should be, with "Soften to
  10%" and "Keep 35%" to choose from), who answered "Keep 35%": all three changes stand as asked, and nothing was
  changed after the answer.
- **Released.** Committed on 2026-12-28 (main c69ff82), released on 2026-12-29 (gh-pages dbb70a3), on the owner's
  "Ship it". Before the commit the suite, one part after another, passed 1502 and lost one test to time
  (tests/attack.test.ts, the 40-match balance, at its 60 s) while another program held a whole processor; alone it
  passed in 17 s. The first deploy, started at 15:41, published nothing: the Mac's lid was closed a minute into its
  test run, the run went on in the Mac's short maintenance wakes for two and a half hours, 13 tests ran out of time
  (none failed an assertion), and the script stopped before the build, leaving the site and the repository as they
  were. The second, after midnight with the Mac awake and on its charger: all 1503 passed in the release's run (94 s,
  four workers), and all 27 live files are the same as the build. The built files hold the numbers (killEnergy .65;
  the staph colony 587, the Pandemic 1215). On the live site by touch, at two phone sizes (the iPhone 14, the iPhone
  SE), in Chrome and in Apple's engine, no errors: a first career's heart on Normal, two IgM placed, wave 1 fought.
  The energy in the top bar rose 1, 2, 2, 2 and so on (16 kills, 31 energy: 1.95 a kill); the same game on the release
  before, built from 0c3047e and played the same way, rose 3, 3, 3 (17 kills, 51 energy). The painted staph and nodes
  stand there with the pen over them (a picture of each engine looked at). That game is the check's, not a player's:
  two nodes at whatever sites its touches found, no cell sent; it loses the heart in wave 1 in both releases. First
  visits (a node placed, a wave started) at two phone sizes (the iPhone 14, the smallest Android) in both engines; How
  to play's line on inflammation and the Field Guide's table in Chrome at 1440×900. The itch.io ZIP made anew and
  tried the same ways (this release's check at one phone size; nothing uploaded; no page address in it yet).

## A pen over the organ paintings, the vessels drawn anew, and a restart in Endless assessed (2026-12-29)

Asked for: "when tryng to restart the knee in endless, it took me back to level one please assess", and while that was
being looked into: "also brush over the organ art to make it blend better with the rest of the game, improve the look
of the vessels". The first is an assessment: nothing in the game was changed for it. The second is built and tested,
and was committed to main the same day on the owner's word, in one commit with the fix of the next section, and
released with it that evening (the next section's last point).

- **The restart in Endless, assessed (no change made).** Reproduced on the dev server with real clicks, from a save
  holding an endless run at stage 10, the knee (.claude/qa-harness/live/endless-restart.mjs). Two of the three ways to
  begin an organ again do what was asked on 2026-12-27 ("when player fails on endless run, have him restart that organ
  and not from the beginning"): after a fall, "Try the knee again" gives stage 10, the knee, wave 1, full health; and
  a fall, the page loaded anew and Continue gives the same. The third does not: Menu, "Restart this organ" (its small
  print: "the endless run ends: it asks first"), then "End it and start again" on the page that asks, ends the run and
  begins a new one at stage 1, the heart ("A new endless run, from the heart."). That is the button a player reaches
  for to restart the knee, and what the owner met. Cause: the change of 2026-12-27 gave the new behaviour to the
  fall's own screen (`stageAgain`, src/main.ts) and left the menu's button with the rule from before it (`askRestart`,
  the 'abandon' page, then `closeEndlessRun(); restart()`). No test covers either way. Proposed, not built: in an
  endless run the menu's "Restart this organ" begins the stage again (its first wave, full health) and counts as a
  fall where the run stands, so the leaderboard still takes a run once, where it first falls, and a restart cannot be
  used to dodge that; ending the run and beginning at the heart stays, under its own name. (Built later the same day,
  on the owner's "Fix the restart": the next section.)
- **A pen over the organ paintings** (src/pictures.ts `ORGAN_BRUSH`, `brushedOrgan`, `drawOrganPicture`). The eleven
  paintings are gone over with the game's pen when they are drawn, as the painted sprites were on 2026-12-28: a pen
  line in place of the pale edge, hatching where a painting is dark and on its side away from the light, a little less
  colour (`gap` 3, `lw` 0.36, `wash` 0.84, `tone` -0.2, `contour` 1.3, `form` 22: set wider apart and heavier than the
  sprites' 1.8 and 0.3, an organ being many times a pathogen's size). The files in src/art are untouched, the
  gallbladder with them. One gone-over picture for an organ and a sharpness, the size of the painting and not of the
  plate, made once and kept (three at most). Everything made from an organ's picture has it: the organ on the map with
  its bruises, its beat and its shadow, the small pictures of the atlas, the organ picker, the Continue card and the
  top bar, and the title's heart. The pen is run at the sharpness the organ is drawn at, from half a pixel to two
  pixels to the map unit (`ORGAN_PEN`; the paintings themselves hold between one and two). First built never under one
  and up to three: see what it costs, below.
- **The vessels drawn anew** (src/vesselArt.ts, new; src/draw.ts). The picture only: a vessel is as wide as it was and
  runs where it ran (the outline 18 and the wall 13 beyond the lumen, pinned in a test). Until now its wall was
  hatched with one small tile of slanting lines, the same way up whichever way the vessel ran; its outline was a line
  of one weight; its shades were the same reds under every colouring; its lumen was two flat bands and a hard white
  stripe, nearly white under the colouring worn by default; and a pale halo with a plain edge lay round it. Now:
  - the outline is a pen line of two weights, thin toward the light (the upper left) and heavy away from it;
  - the wall is washed and made round, deeper away from the light, and its muscle is drawn fibre by fibre across it: a
    stroke every 4.8 units on each wall, placed by a fixed hash of its number (no chance: the same on every visit, and
    the same along a stem two routes share), darker away from the light, with the fine line where the muscle ends;
  - the lumen is shaded round: the lit wall's narrow shadow in it, a deeper tone where it turns from the light, a pale
    core toward the light, a broken shine, the lining's own line and its cells' nuclei;
  - every shade is made from the colouring worn (`vesselTones`), so the six colourings of the shop are shaded in their
    own colour, where they were shaded in red;
  - the colouring worn by default is a rose (`VESSEL_LOOKS.plain` '#cf8e80', '#edc6ba', '#f6ddd2'; was '#d59a8b',
    '#f0d3c8', '#f7e6dc'), still the palest of the reds: it read as a white pipe on the plate;
  - under all the vessels of a map at once, the tissue is left pale either side of them, fading out in four steps, and
    their shadow falls down and to the right: each step one stroke of every vessel, so nothing is doubled where two
    share a stem and no vessel's clearing lies over another;
  - a fork's knot wears the colouring, with the wall's fibres round it (it was rose under every colouring);
  - between waves, a vessel nothing comes up in the coming wave is left drawn but not coloured in: its lumen goes to
    the paper's colour, its wall and its line stand back a little (`paintQuietVessel`). It was one flat cream band
    over wall and line, each vessel by itself and twice as strong on a shared stem. (Tried first in the tissue's own
    colour: the knee's vessels then read as blue ones.)
  What never changes about a vessel's body (its fibres, the two fine lines, the nuclei) is traced once and kept, since
  a vessel that is looked at is drawn again on every frame (19 draws; a test holds it under 23). No rule changed:
  `CONFIG` and the rules stamp (ui8uy6) are as released, and the drawing takes nothing from chance or from the game's
  run of numbers.
- **What it costs** (this Mac; the windowless Chrome, and Apple's engine through a WKWebView: for comparing the tree
  with the release, not for what a player's browser does). A wave's frames are as they were. At 2880×1800 in Chrome,
  the middle frame of 300 on the heart, the liver and the knee: 15.5, 17.9, 16.7 ms on the release, 14.1, 17.5, 14.9
  ms now; with the mouse on a vessel 156, 93, 99 ms and 163, 92, 100 ms (the looked-at vessel's whole body is drawn on
  every frame, before as now; what it costs in a player's own browser was not measured). At an iPhone 14's size, the
  mean of 120 frames on the heart, the liver, the skin and the knee: in Chrome 6.5, 22.0, 29.6, 32.1 → 6.4, 20.9,
  28.9, 30.3 ms; in Apple's engine 7.5, 11.5, 20.6, 22.4 → 7.1, 11.2, 18.0, 21.6 ms. A level's first frame, in which
  the kept picture of the map and the organ's picture are made: at 2880×1800 in Chrome 93, 235, 117 → 102, 247, 134
  ms; at the iPhone's size in Chrome 68, 210, 64, 49 → 72, 212, 66, 48 ms, in Apple's engine 64, 270, 91, 81 → 63,
  274, 126, 108 ms. An organ's whole picture, made anew (timed on the heart, the liver and the skin): 9 to 28 ms on
  the release in either engine at any sharpness; now up to 61 ms in Chrome (the liver at two pixels to the unit,
  815,000 pixels to go over; the pen alone 46 ms there, and 195 ms with the processor slowed four times), and in
  Apple's engine 38 ms for the heart, 85 ms for the liver and about 250 ms for the skin at two pixels, 148 ms for the
  skin at one and a half. The stomach's painting is the largest (869,000 pixels at two) and was not timed. Apple's
  engine is uneven at this: the pen run twice in one page at two pixels took 31 and 119 ms over the heart, 241 and 53
  ms over the skin, 135 and 30 ms over the knee, 73 and 73 ms over the liver (my reading: its compiler gives the pen's
  loop up and takes it back; Chrome's two runs were 46 and 49 ms over the liver). An organ is gone over once when its
  level opens (usually in an idle moment before: `prepareOrgan`) and again when the view leans in past a half step of
  sharpness, up to two pixels to the unit; at a phone's size it is drawn at half a pixel to the unit, a quarter of the
  pixels of one to the unit, where the liver's pen took 21 ms in Chrome and 23 ms in Apple's engine. As first built
  (never under one pixel to the unit, up to three) the pen over the liver at three took 88 to 101 ms in Chrome and,
  five times in one page, 141, 151, 313, 665 and 668 ms in Apple's engine, and the eleven small pictures of the atlas
  115 ms together (427 ms slowed four times); with the limits as they are the eleven take 64 ms (169 ms slowed; 71 ms
  in Apple's engine, 122 ms there before). The same piece of the liver and of the heart, shown at three pixels to the
  unit from a picture gone over at two, was looked at beside one gone over at three: a little softer, nothing else.
  The small pictures gone over at half a pixel were looked at beside those gone over at one: a slightly firmer line,
  nothing else.
- **Looked at** (dev server, real pages, no errors on any): all eleven maps between waves at 1440×900, the heart and
  the liver also at twice that sharpness, and the resting vessels on the heart, the spleen, the lymph node and the
  knee; a wave on the heart, the liver and the lymph node, and on the kidney and the marrow wearing the blue and the
  gold colouring; the liver at 5 of 24 health (its bruises over the gone-over painting) with a vessel looked at; the
  title page (its heart, the Continue card), the atlas's eleven pictures and the Defend page, reached by real clicks;
  at phone sizes by the harness, between waves and in a wave, in Chrome (iPhone 14, iPhone SE, the smallest Android)
  and in Apple's engine (iPhone 14, iPhone SE), on the heart, the liver and the knee or the spleen: the same picture
  in both engines. Before-and-after pictures are in .claude/previews/organ-vessels/ (local).
- **Tests**: every test passed (1525: 1503 at the release, 22 new), types clean. The production build was made in a
  scratch folder (dist/ then held the release before) and holds no development hook. New: tests/vessels.test.ts (15:
  the fibres, the widths, the two-weight line, every shade from the colouring for all seven, the lumen, a looked-at
  vessel's draws, the ground, the fork's knot, the resting vessel, the default colouring) and eight in
  tests/brush.test.ts (the pen's settings beside the sprites', what it does to bare pixels, its sharpness, one kept
  picture of the painting's size, the organ on the map made from it); the test that said the organs' paintings are not
  gone over is removed. Written before the code and seen to fail, but for two: that the fibres are the same twice over
  passed on a stand-in that drew none, and the veil where a vessel runs off the map pins what was there.
- **Not tested**: a real phone, Safari or Firefox themselves (Apple's engine only through a WKWebView); the production
  build in a browser; an organ whose painting does not come (the drawing in code that stands in for it) beside the new
  vessels; the Infect modes, a duel and the Daily Outbreak (their maps are drawn by the same code); how the view
  leaning in past two pixels to the unit looks on a real screen; the title page's own vessels, which are another,
  simpler drawing and were left as they are; the owner's verdict on the look.
- **Released.** Committed to main on 2026-12-29 on the owner's word ("Commit the working tree changes with a sensible
  message."), after the before-and-after pictures were shown, in one commit with the restart fix of the next section:
  src/draw.ts, src/looks.ts, src/pictures.ts, src/vesselArt.ts, tests/brush.test.ts, tests/vessels.test.ts and the
  three records. Released that evening on their "Ship it" (main 306ef55, gh-pages 3c8828e): the next section's last
  point. Pictures taken from the live site were looked at: the knee and its vessels in Chrome at 1440×900 and, at an
  iPhone 14's size, in Chrome and in Apple's engine; the heart in a first game's wave at an iPhone 14's size (one
  picture). The pen is over both organs and the vessels are the new drawing.

## The menu's Restart in an endless run begins the organ again (2026-12-29)

Asked for: "Fix the restart": the owner's answer to the assessment in the section above ("when tryng to restart the
knee in endless, it took me back to level one please assess"). Built and tested beside the organ pen and the vessels,
committed to main with them the same day on the owner's word, and released that evening (the last point below).

- **What it does now.** In an endless run, Menu and then "Restart this organ" begins the stage in play again: the same
  organ at the same stage, from its first wave, at full health, and the run goes on. (It ended the run and began a new
  one at stage 1, the heart.) Its small print says so: "from its first wave: the run goes on" (was "the endless run
  ends: it asks first"). With a run worth asking about (past stage 1, or with something built or fought) it asks
  first, on the page that used to ask "End this endless run?" (src/gameMenu.ts `stageRestartHtml`): "Restart the
  knee?", what happens, what it costs, and three buttons: "Restart the knee" (stage 10 again, from its first wave),
  "End the run" (a new run, from the heart: what the page's one choice did, now under its own name) and "Carry on",
  where the keyboard's focus starts. At stage 1 with nothing done there is nothing to ask, and the stage begins again
  at once.
- **What it costs: a fall, once a wave of the stage is cleared** (src/career.ts `restartFalls`, `restartStage`). A
  restart gives back the health the cleared waves cost, so it is settled as the fall it stands in for, by the code
  that settles an organ that fails (`onOrganEnd`): the waves survived are paid, the run takes its place on its board
  where it stands with one more fall (one place for a run, its furthest, as before), it is counted among the career's
  losses, and what the stage dosed breeds resistance. The run is ranked there if it had not fallen before (once a run,
  where it first falls: src/main.ts `restartStageNow`). So a restart cannot be used to keep a fall off the board or to
  put the ranking off. On the stage's first wave it costs nothing and nothing is recorded: none of its waves is
  cleared, and a restart gives back nothing that "Retry this wave" (free in an endless run, as before) does not give.
- **The page gives the figures before the choice**: the gold the waves survived will pay (`wavesGold`: the sum
  `onOrganEnd` pays, now one function for both) and what being ranked here will do to the ranking, worked out as it
  will be applied (`endlessDelta`, through `applyRated`, which holds a ranking inside its bounds). For a run that has
  fallen before, the page says the board keeps the run's furthest point and counts one more fall, and says nothing of
  ranking. The note on the map afterwards is short ("Stage 10 again: the knee is at full health. Counted as a fall."),
  since a note stays 2.6 seconds: as first built it carried the gold and the ranking too, 21 words. It adds only what
  no page said: resistance bred by the stage's doses.
- **What is as it was.** After a fall, "Try the knee again", and Continue after the page is loaded anew (both begin
  the knee again; they and the menu's restart now put the stage on the screen by one function, `stageFromItsStart`).
  "New run" on the fall's screen. "Retry this wave". The menu's Restart in an organ of the career, a Daily Outbreak
  and a duel. Leaving a run from the title for another game (it asks, and the run goes on its board). Ending a run
  from the page still puts it on its board and ranks it if it never fell (`closeEndlessRun`); the page's words for
  that button are now only "a new run, from the heart", where the old page said the run goes on the leaderboard. No
  rule or number of the fight changed: `CONFIG` and the rules stamp (ui8uy6) are as released. Nothing new is stored:
  the stage's start is the bare marker a fall leaves (now made by one function, `stageStart`), so saves are read and
  written as they were.
- **Tests**, written before the code and seen to fail, but for the three named. tests/career.test.ts, seven: the knee
  as stage 10 and not the heart as stage 1, after a save and a load too; a fall where the run stands, in a wave and
  between waves (paid, on the board, the run's falls, a loss, settled once); a second restart is the run's second fall
  and an organ that then fails its third, one place on the board; the first wave costs nothing and leaves the stage as
  it began, and a run that fell before is still known to have; the gold is one sum for the page and for the fall, with
  the funding research; a counted restart breeds resistance and a free one none; a game that is no endless stage in
  play is left as it is. tests/redundancy.test.ts, four: the menu's small print, one row as in a career and no line of
  40 letters on a phone; the page's three buttons and what the run keeps; what it costs with its figures, for a first
  fall, a later one and none; and src/main.ts read as text (the menu's Restart leads to the stage's restart, the page
  is given the figures as they will be applied, the note is short, and only "End the run" ends the run). The three:
  the game left as it is passed on the empty stand-in, and the resistance test and the line that reads the note's
  resistance clause were written after the code. Each was then seen to fail with its behaviour taken out, and the
  files were put back as they were (checked by their checksums). Every test passed (1536: 1525 before this, 11 new;
  the eight files of the balance lab are skipped unless asked for, as always), types clean.
- **Checked by real clicks** on the dev server, in a windowless Chrome with storage of its own (no saved progress of
  the owner's was touched), from a save with a run waiting at stage 10, the knee
  (.claude/qa-harness/live/menu-restart.mjs; no page errors). (1) First wave, nothing cleared: the page says it costs
  nothing; "Carry on" leaves the game as it was; "Restart the knee" gives stage 10, the knee, wave 1, full health, and
  the gold, the board, the losses and the ranking are as they were. (2) Wave 4 being fought at 5 of 20 health, three
  waves' gold earned: the page says a fall, 18 gold, ranking +25; then stage 10, the knee, wave 1, 20 of 20, fell
  once; gold up by 18, a new entry on the board (9 stages, 3 waves into the next, fell once), one more loss, the
  ranking up by 25 as the page said. (3) Between waves 1 and 2, one wave's gold earned: the page says the board keeps
  the run's furthest point and counts one more fall, 6 gold, nothing of ranking; then fell twice, gold up by 6, the
  run's one entry now with two falls, the ranking as it was. (4) The page loaded anew, Continue: stage 10, the knee,
  wave 1, fell twice. (5) The organ fails, "Try the knee again": stage 10, fell three times, as before the change. (6)
  Wave 3 being fought, Restart, "End the run": stage 1, the heart, "A new endless run, from the heart."; the run keeps
  its one entry on the board. (7) Stage 1 with nothing done: no page, "Stage 1 again: the heart is at full health."
  (8) An organ of the career (the kidney, wave 3 being fought): no page, wave 1, "A fresh start: the kidney is at full
  health.", as before. (9) Wave 4 being fought in a stage where two antibiotics had been used (set by the development
  hook): the note reads "Stage 10 again: the knee is at full health. Counted as a fall. Resistance grew: Staph 10%, E.
  coli 10%.", the save holds both, and the knee begun again is fought under them. By the keyboard: Escape opens the
  menu, the arrows reach "Restart this organ", Enter opens the page with the focus on "Carry on"; Enter there and
  Escape both go back to the menu with the focus on "Restart this organ"; the up arrow twice and Enter restarts the
  knee.
- **The production build**, made in a scratch folder (dist/ then held the release before) and served from this Mac:
  none of the development hooks is in it. By real clicks in the windowless Chrome
  (.claude/qa-harness/live/menu-restart-prod.mjs: a save made on the dev server, the knee at stage 10 in the build
  phase of wave 3 with two waves' gold earned, copied into the built page's own storage): the page says a fall, 12
  gold, ranking +25; "Restart the knee" gives stage 10, the knee, wave 1, 20 of 20, and clears away the boss's
  introduction card that was open; the save then holds 12 gold, the run on its board at 9 stages and 2 waves with one
  fall, and the ranking at 1025; asked again on the first wave it costs nothing, and "End the run" there begins a new
  run at the heart. No errors. The same clicks on the build of the release before (dist/ as it then was, served the
  same way) show what the owner met: "End this endless run?", with "End it and start again" its one choice.
- **Phones, by touch** (.claude/qa-harness/phone/menurestart.mjs; wave 4 being fought): in Chrome at the sizes of an
  iPhone SE (667×331), an iPhone 13 mini, an iPhone 14, the small Android (640×280), a Galaxy S (780×280) and a Pixel
  8, and in Apple's engine at the three iPhones' sizes: the page stands wholly in sight, each of its three buttons can
  be touched (201×36 at the smallest), the harness's audit finds nothing cut, covered, overlapping or too small, and
  "Restart the knee" gives stage 10, wave 1, full health, no errors. With the longest names and figures in Chrome (the
  bone marrow at stage 17 in a run that fell before, at the iPhone SE's size and the small Android's; the lymph node
  at stage 19 with a first fall, at the small Android's): still wholly in sight. Found in passing and not from this
  change, both left as they are: on the two Androids 280 px high, the menu's own first page scrolls by 3 px in a wave
  (it shows 252 of 255), and the release before (c69ff82) does the same at the smaller of them, measured with the
  changes stashed; and on a wide screen a boss's introduction card ("A new boss") that is open when the menu is opened
  stays where it is, the menu's plate lying over its words with its picture in view beside it, the same on the build
  of the release before (looked at on both). A phone held upright shows only "Play full screen": there is no menu to
  check.
- **Not tested**: a real phone, Safari or Firefox themselves (Apple's engine only through a WKWebView). A whole
  endless stage played by hand to a restart (the waves were set by the development hook, and the gold earned put in by
  hand).
- **Left as they are.** The Endless page ("fall, and you try that organ again. A run is ranked once, where it first
  falls.") and "How to play" ("Fall, and you retry that organ.") say nothing of a restart from the menu: the page that
  asks says what it costs, when it matters. The replay of a stage given up this way is not kept, as with a restart in
  the career.
- **Released.** Committed to main on 2026-12-29 on the owner's word ("Commit the working tree changes with a sensible
  message."), in one commit with the art of the section above; every test passed in the run just before it (1536). The
  run before that one lost a single test to time and none to an assertion: the Mac slept under its closed lid from
  18:09 to 18:19 (the power log's 'Clamshell Sleep'), and that test's clock ran through the sleep (497 s on it, a
  sleep of 498 s). The fix's files: src/career.ts, src/gameMenu.ts, src/main.ts, tests/career.test.ts,
  tests/redundancy.test.ts and the three records. Released that evening on the owner's "Ship it" (main 306ef55,
  gh-pages 3c8828e), the Mac awake throughout: main went up in 3 s, and the deploy took 131 s with four workers, all
  1536 tests passing in the release's run; all 27 live files are the same as the build. On the live site, no errors on
  any page. By real clicks in Chrome at 1440×900, from a save made on the dev server and put into the test browser's
  own storage for the site (the knee at stage 10, the build phase of wave 3, two waves' gold earned): the menu's
  button reads "Restart this organ", with "from its first wave: the run goes on" under it; the page says a fall, 12
  gold, ranking +25; "Restart the knee" gives stage 10, the knee, wave 1, 20 of 20, with the note "Stage 10 again: the
  knee is at full health. Counted as a fall."; the save then holds 12 gold, the run on its board at 9 stages and 2
  waves with one fall, one loss and the ranking at 1025; asked again on the first wave it costs nothing, and "End the
  run" there begins a new run at the heart. By touch (.claude/qa-harness/phone/menurestart-prod.mjs, new: the same
  save, no development hook) at three phone sizes in Chrome (the iPhone SE, the iPhone 14, the small Android) and two
  in Apple's engine (the iPhone SE, the iPhone 14): the page wholly in sight, its three buttons touchable, the same
  restart, the same note and the same save (at the small Android's size the menu's first page scrolls by the 3 px
  noted above, here between waves too). First visits (a new career, the tutorial skipped, a node placed, a wave
  started) at the iPhone 14's size in both engines; How to play's line on inflammation and the Field Guide's table in
  Chrome. The itch.io ZIP made anew (2,054,873 bytes, 23 files) and tried the same ways: the restart by clicks in
  Chrome and by touch at the iPhone 14's size in both engines, first visits in both engines, the two pages; nothing
  uploaded, no page address in it yet. Not tried: a page of the release before left open in a browser, or kept by one,
  carried into this release (GitHub Pages lets a browser keep the page for ten minutes, and the service worker asks
  for it afresh whenever there is a connection; a page left open runs the release before until it is loaded again). No
  rule changed and nothing new is stored.

## The vessels spread over the battlefield, Infect a Friend held back, the skin's wounds move farther (2026-12-29)

Asked for by the owner on 2026-12-29, in two messages: "make better use of the distrubution on the vessels on the
battlefield, avoiding large open areas and clumped areas, hide infect a friend from the live version until later
stage." and, while that was being built, "move the skins wounds over a longer distance between waves". Built and
tested that evening and into the first hour of 2026-12-30, committed to main on 2026-12-30 and released that morning,
each on the owner's word.

- **The vessels, organ by organ.** Nine organs had their vessels laid out anew; the liver and the stomach (6% and 10%
  of their maps open ground, and no bunched stretch) are as released. Measured on the game's own geometry
  (tests/spread.ts): the share of the map farther than 260 px from every vessel and from the organ (open ground), and
  how far the emptiest place lies from the nearest of them. Heart 28.8% to 20.2%, and 596 px to 494; lungs 25.2% to
  22.4%, 719 to 662; kidney 25.2% to 24.2%, 668 to 560; spleen 20.6% to 15.8%, 508 to 451; marrow 15.0% to 11.5%, 416
  to 396; lymph node 8.9% to 7.3%, 400 to 388; skin 21.7% to 15.3%, 527 to 506; knee 17.4% to 14.2%, 595 to 528; eye
  20.8% to 17.0%, 455 to 464 (its emptiest place 9 px emptier, for a fifth less open ground). Over the nine, 20.4% of
  a map was open ground and 16.4% is. Bunched stretches (a vessel within 120 px of another, outside the last stretch
  before the organ): the marrow's (1.6% of its vessels), the lymph node's (0.3%) and the skin's (6.5%) are gone, and
  the spleen keeps 2.4% of its 5.9%. No vessel crosses another. Before-and-after pictures of the nine at 1440 x 900,
  and the skin before each of its six waves in one game, are in .claude/previews/vessels-spread-2026-12-29/ (local,
  not in the repository).
- **How a vessel was moved.** Each vessel was turned as a whole about its end on the organ (a forked one about its
  fork), so its own course, its length, its fork, its order round the organ and the edge it comes in by are what they
  were, and the nodes a game begins with stand on the same named places and reach as much vessel as they did (within
  1.5%: tests/vesselSpread.test.ts). Its outer stretch is written as long as it was (`ext` in src/config.ts: 200 px
  from the left or the right, 125 from the top or the bottom), so pathogens have as far to come; as drawn, a vessel's
  own course is within 21 px of its released length (the most: 20 px of 839, a branch on the eye). A search for each
  organ (.claude/qa-harness/vessels/link.ts, local) tried turnings and kept the one with the least open ground and
  bunching that kept the starting nodes' reach, and on the heart the set of named places.
- **Where a vessel begins.** To keep those lengths a turned vessel begins where its length leaves it: 24 of the nine
  organs' 49 vessels now begin on the map itself, up to 40 px inside its edge, and the others up to 62 px beyond it
  (all began 40 px beyond). One that begins on the map is drawn surfacing under a fold of tissue, and its faint course
  beyond the fold now leaves the map by the nearest edge (src/draw.ts `leadIn`): it could have run along the edge.
- **Named places.** A mouth on the map leaves room for an outer named place that some vessels from the top or the
  bottom could not have within 50 px of the edge: the spleen has 34 for 32, the marrow 34 for 32, the lymph node 35
  for 34, the skin 33 for 29, the knee 29 for 28 and the eye 28 for 27; the heart (19), the lungs (29) and the kidney
  (29) have what they had. No organ has fewer.
- **A game saved on the old map** (src/sim.ts `resumeGame`). A node on a named place keeps it. A node on a place along
  a wall, which is named by its vessel, how far along it and its side, stands at that place on the new course; if the
  place has no room now it moves along its vessel to the nearest that has, with its form, its level and its kills, and
  the game says so ("This organ's places to build have changed: 1 node moved to the nearest free place."); one with no
  room anywhere, or on a vessel the organ does not have, is paid back in full. Nodes whose places still stand are kept
  however near each other the new course brings them. Tried with a store written by the released code itself (a
  scratch copy of the release: the heart won on Easy, the lungs before their fifth wave of six, 16 nodes, 11 of them
  on wall places): opened by the new code 15 stand where they stood and one moved 8 px along its vessel, energy and
  health are as saved, and the same four nodes are crowded, by as much, as on the old map. In a browser (dev server,
  real clicks, the test browser's own storage): the Continue card, Continue, the 16 nodes, the save written again with
  the moved node, the next wave begun, no page errors.
- **How hard the organs are now, by the simulated players.** The balance lab's 48 simulated careers on Easy
  (BALANCE_COMBOS=1, the careers kept from the released game), first tries won at an organ, as a mean over the map as
  it lies and copies in which every vessel begins up to 12 px nearer or farther. Released to new: heart 79% to 78%
  (302 and 301 of 384 games), lungs 73% to 73% (210 of 288 both), kidney 93% to 98%, spleen 100% to 99%, marrow 97% to
  99%, lymph node 100% to 100%, skin 95% to 95% (227 and 228 of 240, both with the new wounds: see below), knee 90% to
  92%, eye 100% to 98% (217 of 222). One copy of a map moves a count by ten points and more on the heart, the lungs
  and the kidney (the released kidney's six: 100, 60, 100, 95, 100, 100), so these are level within the noise. They
  bound a risk; they do not say how a person will find the new maps.
- **The scripted reference players, and what was chosen on them** (tests/game.test.ts; each is one deterministic game,
  and several stand on a knife's edge). Heart: a first layout, with a little less open ground (19.6%), gave the upper
  vessel an outer named place, and the clumsy player, who builds IgM on the named places in list order, built
  otherwise and won the heart on Easy, which it has lost at every try since 2026-12-28; the heart kept was searched
  with the set of named places held, and that player loses in the fourth or the fifth wave at each try, as released.
  Kidney: on a first layout (23.4%) the Easy career that plays for combinations lost the kidney at each of its three
  tries, though the 48 won it 98% of the time; of three more, searched from other starts, the one kept is won by that
  career (7 of 20 kept) and by 98% of the 48 (a second was won by 91%, one copy at 73%; on a third the career that
  never plays for combinations, which is stopped at the kidney, went on to win all eleven organs). Eye: a first layout
  (15.6%) brought the right and the upper right vessel within 37 px of each other, under the 40 px the game's own test
  asks; in the one kept they run 46 px apart.
- **What the reference players do differently on the maps kept.** On Normal the player who builds for combinations
  loses the heart in the fourth wave at each of a run's three tries, where it lost it in the fifth, the sixth and the
  sixth. Traced at the first try: the node it builds on the right vessel for the third wave stands where that wave's
  twenty viruses drain 61 of its 100 health (19 on the old map); it mends it for 37 energy on top of the 32 for the
  node beside it, has 10 left where it had 20 after an IgA on the upper vessel, and the fourth wave takes all 20 where
  it left 4. The plain player loses in the fourth wave as it did (19 of 20 kept after the third for 15 and 16).
  Neither wins the heart on Normal on either map, as since 2026-12-28; on Easy without upgrades the heart is won with
  all 20 kept, as before. The Easy career keeps 11 of 20 at the lungs (12) and now loses them with a tenth less
  starting energy as well as with a tenth more; the kidney, lost with a tenth more on its old map, is won from a tenth
  less to a tenth more, narrowly (7, 7, 7, 7 and 2 of 20). Buying white cells in a wave against only building, which
  was the worse (352 against 362 over the career), is level: 363 against 360, and over the lungs as they lie and seven
  nudged copies a mean of 359.4 against 359.0 (353.8 against 360.9 on the released lungs); both win the same three
  organs, and what decides it is the order in which the game's own defender builds before the lungs' fifth wave. The
  mixed attack that wins on the heart sends its staph up the upper vessel (the plan the test used before is now held,
  with 1 of 20 left).
- **The skin's wounds move farther between waves.** On the skin each group of pathogens comes in through a wound part
  of the way along its vessel (between 0.2 and 0.5 of the vessel's own stretch). A wound used to open anywhere on that
  stretch each wave: on average a tenth of the stretch from where the vessel's wound was the wave before, and often
  beside it. Now a vessel's wounds change ends each time they open (src/config.ts `wounds.band` 0.08, src/sim.ts
  `wound`): within 0.08 of the outer end one time and within 0.08 of the inner end the next, each vessel in its own
  turn, so that every wave has wounds of both kinds. Every wound opens at least a seventh of the stretch from the
  vessel's last (0.14: over 100 px on the long vessels, over 55 on the shortest) and over a fifth on average (0.22;
  0.10 before), and pathogens come in as deep on average as they did. A wave is still the same wave every time, an
  endless stage keeps the rule, no wound opens past a fork, and no other organ has wounds. The stretch itself was left
  as it is: widening it would move the wounds farther still and change how far pathogens have to go, which is the
  owner's to ask for.
- **A rested vessel, found in the running game and corrected.** As first built, a wound's end came from the wave's
  number alone, and the tests compared a wave only with the wave before. Played wave after wave in a browser, the one
  vessel the campaign leaves alone in its third wave was wounded in the fourth within 35 px of its wound of the
  second: once in every game, in every variation of the waves, 4% of all wounds on a vessel wounded before. A vessel's
  turn is now counted back from the last wave that wounds it, so a wave that leaves it alone does not count: no wound
  opens within a seventh of the stretch of the vessel's last, however many waves lie between (5000 such wounds over
  200 variations, none). The test was written first and seen to fail (wave 2 to 4: 0.07 of the stretch apart). Counted
  back, not forward, on purpose: the one wound that moved is that vessel's of the second wave (1 of a game's 36), and
  the fourth to the sixth wave, where the simulated players' games are decided, open exactly where they did when they
  were measured; a test holds that too.
- **What the farther-moving wounds do to the skin's difficulty.** They ease it, for the simulated players: on the
  released vessels the 48 careers win the skin at the first try 95% of the time with the new wounds and 90% with the
  old (227 and 215 of 240 games; the map as it lies and five nudged copies each: 93 98 95 93 95 95 against 90 90 85 93
  88 93), every loss in the sixth wave, and 95% on the new vessels (228 of 240). The scripted Easy career that plays
  for combinations, which lost the skin at each of its three tries, now wins it at the first, and the knee and the eye
  after it: all eleven organs, 205 health kept (202 with the new wounds on the released vessels; 8 organs and 149 with
  the old). Other orders were measured and none brings the old figure back: every vessel in the opposite turn 93%, all
  of a wave's wounds at one end with the last wave's deep 95%, and the order as first built, which differs from the
  one kept by a single wound of the second wave, 95% (229 of 240). Why it eases is not established: under the old rule
  the sixth wave happened to come in deep (5900 of its health by wounds past 0.35 of the stretch and 910 before it, on
  Easy; 3998 and 2812 now), but the order that brings all of that wave in deep eases it as much. The rule built is the
  one asked for, and the stretch (0.2 to 0.5) and every number of the skin are as they were: bringing the old
  difficulty back with wounds that move this far would be a change to the skin's numbers, which is the owner's to ask
  for.
- **Infect a Friend is held back from the released game.** One switch (src/flags.ts, `INFECT_LIVE`): off in a
  production build, which is what the site and the itch.io ZIP are; on on the dev server; and on in a build made with
  `VITE_INFECT=1`, for the day it comes back. Held back, the game does not show the mode and nothing says it will
  open: the title's shelf has no "Infect a Friend" (its other buttons close up: seven on an iPad's shelf, four and
  three), the Infect page offers Duels alone, the Duels page no longer points to it (its code box stays), "How to
  play" has no line for it under "Other ways to play", the first hour's word on what opens next skips it and the
  Infect choice opens with Duels (src/firstHour.ts `hubOpensAt`), the ranking's rules name Duels, the Daily Outbreak
  and endless runs, and the laboratory's note reads "Duels use a fixed defender, with no research at all." No button
  leads nowhere.
- **An old link from a friend is answered, and nothing stored is touched.** A link of Infect a Friend opened in a
  build without the mode shows a page of its own (src/infectUi.ts `infectHeldHtml`): "This link cannot be played yet",
  "This is a link from Infect a Friend, and Infect a Friend is not open in this version of the game yet. Nothing on
  this device was changed.", with Play and Back. A damaged link gets the same page. The exchanges already played
  (`dth-infect-v1`), the ranking and its history (which still lists the matches played against friends) and the career
  are to the letter what they were before the link was opened. The mode's code is still in the build, switched off
  (the built script holds its words): nothing was taken out of the game, and README.md says where the switch is.
- **What the fuller maps cost on a small phone.** Notes that keep clear of the vessels have less open ground to stand
  on. "What a cell in hand does" keeps all its words on 90 of the 132 phone-and-organ pairs measured (99 before: one
  more phone takes the short form in the lungs and in the spleen, two in the lymph node and in the eye, three in the
  skin); it is placed, and clear of every vessel, on all 132 as before. A tip card on a phone 390 px high lies over
  16% of the knee's frame and 15% of the eye's (12% and 9%), and over none of any organ's on the two larger windows. A
  place's side card on a phone lies over 0.3501 of the organ's width on average on an iPhone 14 opened from the home
  screen, the most of any phone (0.3497, against a bound of 0.35).
- **Tests.** New: tests/vesselSpread.test.ts (24: the figures above, each vessel still the vessel it was, the outer
  stretches, the starting nodes, the named places, the faint course, the saved games), tests/woundsMove.test.ts (9),
  tests/infectHeld.test.ts (23). Changed to what the new maps and wounds measure, each with a dated note in the test
  that says what was measured and why: the rules stamp, gaev5s for ui8uy6 (tests/lab.test.ts, tests/labUi.test.ts: a
  replay recorded before is known as one of the older rules, as at every change of rules); tests/game.test.ts (the
  heart on Normal, the first try with combinations, the difficulties in order, the cliff, buying against building: all
  as told above); tests/attack.test.ts (the mixed attack's vessel); tests/viewport.test.ts (a tip on a phone: a sixth
  of the organ's frame for an eighth); tests/callout.test.ts (the note's words: 0.65 for 0.7; the side card: 0.36 for
  0.35); tests/inflammation.test.ts and tests/placeInfo.test.ts (their crowd of nodes is found on the vessel as it
  lies, where it was written as the stretch from 260 to 460 px). With no note of its own: tests/pageTrail.test.ts (one
  name more in its list: the notice for an old link is a page never gone back to). The whole suite on the tree as it
  is, after the last change: the type check is clean and 1592 tests pass in 103 files (1536 before this work, 56 new);
  8 are skipped as always (the balance lab's); none fails. The run before it, made before the wound order was
  corrected, had one failure: the side card's bound, told above.
- **Checked in a browser.** All eleven maps at rest at 1440 x 900 on the dev server: no page errors, every organ's
  painting in place. The skin's wounds in the running game (dev server, headless Chrome; one game played wave after
  wave, each wave begun by a real click; a development hook gave the scene a ready-made defence and the health to last
  all six waves): in two games with different variations of the waves every wound lay at least 0.18 of its vessel's
  own stretch from that vessel's last (75 and 87 px on the shortest vessel), 0.22 and 0.23 on average over 25 pairs
  each, with no page errors. Before the correction the same check had the rested vessel's wound 0.04 of the stretch
  (34 px) from its last. The production build of the final tree (built to a scratch folder, never over dist/; it holds
  no development hook), by touch in Chrome and in Apple's engine (a WKWebView). Infect a Friend held back, on
  an iPhone SE, an iPhone 14 and an iPad, each on its side: the title's shelf, the Infect page, Duels, How to play,
  the ranking's rules and its history, a friend's link and a damaged one with the notice's two buttons, and the
  career, the exchanges and the ranking compared to the letter before and after the link: all as it should be on all
  three in both engines, and the laboratory's note reads "Duels use a fixed defender, with no research at all." in
  both. A first visit on thirteen phone sizes (the title, a new career, the tutorial skipped, a place found by touch,
  a node built, a wave begun): every step on every size in both engines, no page errors. On the dev server the mode is
  where it was (an iPhone 14 on its side: the shelf, the Infect page, Duels' pointer, How to play, the ranking's
  rules, a friend's link opened).
- **Not tested**: a real phone, and Safari and Firefox themselves (Apple's engine was driven through a
  WKWebView); Infect a Friend held back on a phone held upright (the walk's script is written for a phone on its side,
  and stops at the same steps on the released build); the new maps played by a person, which is what the pictures and
  the simulated counts cannot stand in for; a whole-career run of the balance lab on the final tree (the counts are
  organ by organ, with the careers kept from the released game); the simulated players on Normal, Hard and Brutal
  (none clears the heart there since 2026-12-28, so only Easy shows the other organs); endless stages, duels and the
  Daily Outbreak on the new maps beyond the suite's own tests, which pass. Two things that stood here before the
  release were tried at it and are told below: the word about a moved node on the page, and a browser that had the
  release before coming back to this one.
- **Layouts set aside.** Longer outer stretches filled more of the map and made the organs harder for the 48: the
  heart with 80 px more on every route was won 20% of the time for 79%, and with its vessels bent 14%; an earlier
  search that did not hold the outer stretches to their released length gave the lungs 60% for 73% and the kidney 77%
  for 93%. Hence the lengths held to the pixel, and the mouths allowed up to 40 px onto the map, where a turned vessel
  of unchanged length may begin.
- **Left as they are.** The liver and the stomach; every painted organ and the pen over it; every number of the fight
  (the rules stamp changes because the maps and the skin's wound rule are part of the rules); what a save holds.
  .claude/qa-harness/README.md lists the harness of this work (local).
- **Released.** Committed to main on 2026-12-30 on the owner's word ("Commit the working tree changes with a sensible
  message."), in one commit (a650c91). The whole suite was run once more just before it: the type check clean, 1592
  tests passed, 8 skipped, none failed (only these records were touched after that run, and no test reads them). The
  commit holds: src/config.ts, src/sim.ts, src/draw.ts, src/flags.ts (new), src/firstHour.ts, src/howto.ts,
  src/attackUi.ts, src/labUi.ts, src/rating.ts, src/infectUi.ts, src/pageTrail.ts, src/main.ts, README.md,
  tests/balance/population.ts (the lab can play its careers on Easy: BALANCE_MODE), the tests named above,
  tests/spread.ts and the three records. Released that morning on the owner's "Ship it" (main a650c91, gh-pages
  9764b84), the Mac awake throughout: main went up in 4 s, and the deploy took 120 s with four workers, all 1592 tests
  passing in the release's run (8 skipped, as always). All 27 live files are the same as the build, compared a minute
  after the deploy and again before this was written. What follows was tried after the release, on the live site and
  on the itch.io ZIP made anew, by real clicks and touches in a windowless Chrome and in Apple's engine (a
  WKWebView); the game logged no error in any of it.
- **The live site: Infect a Friend held back, first visits, offline.** Infect a Friend held back, by touch on an
  iPhone SE, an iPhone 14 and an iPad, each on its side, in both engines: the title's shelf, the Infect page, Duels,
  How to play, the ranking's rules and its history, a friend's link and a damaged one with the notice's two buttons,
  and the career, the exchanges and the ranking to the letter before and after the link: all as it should be on all
  three in both; the laboratory's note reads "Duels use a fixed defender, with no research at all." in both (an iPhone
  14 on its side). A first visit by touch on thirteen phone sizes in both engines (a new career, the tutorial skipped,
  a place found by touch, a node built, a wave begun): every step on every size, and no development hook in the build.
  How to play's line on inflammation and the Field Guide's table, by real clicks at 1440 x 900 in Chrome. With the
  network cut (a Chrome of its own at a Galaxy S's size, the site's address made unreachable after two visits): the
  game opens from the offline worker, a career begins and a first wave runs; the one error logged there is the check's
  own question to the unreachable site. Pictures looked at: the heart in a first wave at an iPhone 14's size in
  Apple's engine and at a Galaxy S's size with the network cut, the lungs in a wave at 1440 x 900 and after Continue
  at an iPhone 14's size, the skin before two waves: the new layouts, with the paintings, the nodes and (in the waves)
  the pathogens in place.
- **A game saved on the old maps, on the live site.** The store written by the released code (the heart won on Easy,
  the lungs before their fifth wave of six, 16 nodes, 11 of them on wall places) put into a fresh test browser's own
  storage, at 1440 x 900 and at an iPhone 14's size, in both engines: the Continue card (the lungs, wave 5 of 6, 10 of
  20), Continue, the game as it was saved (10 of 20, 2 energy), the save written again with 15 nodes where they stood
  and one 8 px along its vessel with its 19 kills, and the next wave begun. And the returning player: two test
  browsers in Chrome (the window and the phone's size) visited the release before, with that save in their storage,
  half a minute before the deploy began. Four and a half minutes after their visit, with the new build live, they were
  still given the release before; eleven minutes after it they were given the new build by itself, nothing cleared,
  the offline worker in charge (GitHub Pages lets a browser keep a page for ten minutes). The save was played on
  there: in the window the list of places and a place chosen from it; at the phone's size, by touch, a node's card
  with its "Fires at" arrows and a free place's list (every kind too dear at 2 energy); then the wave begun. Fought
  with no hand lifted that wave was lost from 10 of 20 in both browsers. The simulation loses the same wave of the
  same save on the released map and on the new alike (10 to 0 in 44 s on both:
  .claude/qa-harness/vessels/_nextwave.ts), so the loss says nothing of the maps.
- **Found on the live site and left as it is: on a phone the word about a moved node is out of sight.** The game's
  word on a save carried over ("This organ's places to build have changed: 1 node moved to the nearest free place.")
  is a line in the panel (src/main.ts, `s.message`), and only there: the game's passing words otherwise come as a
  toast over the map. At 1440 x 900 the panel is open after Continue and the line is in sight, in both engines. At an
  iPhone 14's size the panel is closed after Continue, in both engines; opened with its button ("The wave") it shows
  the wave's card first, and the line begins 513 px down a panel that shows 328 px of 952 at a time (measured in
  Chrome), so it is read only by scrolling there. The line goes when the wave begins. The moved node itself stands on
  the map with its kills, so nothing is lost by missing the line; what a phone's player misses is being told. Showing
  it over the map as well would be a change to the game after its release, which is the owner's to ask for: told to
  the owner with this release. (Asked for the same day: see the next heading.)
- **The skin's wounds on the live site.** A production build has no development hook, so the skin was reached as a
  player reaches it: a test browser's own career with the eight organs before the skin marked cleared (Easy), the
  Continue card pressed, and a picture before the first and before the second wave of that one game at 1440 x 900 in
  Chrome (the first wave fought with no hand lifted, 20 of 20 to 14). For that game's variation of the waves the
  game's own code puts three wounds in the first wave and five in the second, and the three vessels wounded in both
  have their wound at the other end each: 0.20, 0.25 and 0.23 of the vessel's own stretch from its last. The pictures
  show the same: three marks and five, and one view (a scale and a shift) lays all eight of the code's points each on
  a mark of its own, the farthest 8 px from its mark's middle, a mark being a bar 33 px long
  (.claude/qa-harness/vessels/_woundsat.ts and woundsfit.py). Past the second wave the wounds were not looked at on
  the live site; the dev server's check and the tests have all six.
- **The itch.io ZIP.** Made anew after the deploy (`npm run itch`: 2,057,025 bytes; 23 entries as before, which are 22
  files and their folder; no development hook, no page address in it yet; nothing uploaded) and tried the same ways,
  served from a folder on this Mac: Infect a Friend held back on the three devices in both engines, and the
  laboratory's note in Chrome; a first visit at four phone sizes in both engines; the saved game at 1440 x 900 and at
  an iPhone 14's size in Chrome (the same node moved, the same line in the panel, in sight in the window and out of
  sight at the phone's size); How to play and the Field Guide by clicks.
- **Not tried on the release**: a real phone, and Safari and Firefox themselves; the new maps played by a person; a
  page left open in a tab and never loaded again (it runs the release before until it is loaded again); the skin's
  wounds past the second wave on the live site; a saved game with a node that is paid back, in a browser (the tests
  have it); the word about a moved node in a window narrower than 1440 px (looked at since: see the next heading);
  Infect a Friend held back on a phone held upright.

## The word about a moved node, over the map as well (2026-12-30)

Asked for by the owner on 2026-12-30 with "Fix it", their answer to the question the morning's release had left with
them: "Show the moved-node note over the map on phones too?" Built and tested that afternoon and evening, committed to
main that evening and released in the small hours of 2026-12-31, each on the owner's word.

- **Where the panel's line was out of sight, measured again on the release.** The game's word on a save carried over
  ("This organ's places to build have changed: 1 node moved to the nearest free place.") was a line in the side panel
  alone, under the next wave's card, the combinations and the vessels' inflammation. With the release's test save (the
  lungs before their fifth wave of six, one node moved) on the live site (main-D5fLFtkH.js), in the windowless Chrome,
  after Continue: in a 1440 x 900 window the panel shows 778 px of its 995 and the line begins 564 px down, in sight.
  In windows 768 px high (1366 and 1024 wide) and on an iPad on its side (1180 x 746) the panel shows 646 px (624 on
  the iPad) of 966 and the line begins 546 px down: in sight only while no first-time tip is up, for a tip's card lies
  over the panel's foot there and covers the line until it is closed (pictures at all three). At 1280 x 720 the panel
  shows 598 px and the line spans 546 to 603: its last 5 px are cut, and a tip's card covers it besides (a picture).
  On an iPad mini on its side (1133 x 670: 548 px of the panel show, the line begins 546 px down) and on an Android
  tablet (1280 x 720 by touch: 598 of 1051, the line 629 px down) it is out of sight, and on an iPad held upright (820
  x 1106, the panel under the map) it lies below the window's foot (pictures of the iPad mini and the upright iPad).
  In a small window (860 x 700) and at a phone's size the panel is closed: opened with its button the line is in sight
  in the small window (507 px down a panel that shows 688 of 937), and at an iPhone 14's size only by scrolling the
  open panel (513 px down one that shows 328 of 952). So the line was sure to be seen in a large window alone, and the
  answer could not stop at phones. (The check that called the line "in sight" under a tip's card, at four of these
  sizes, asks the page for all that lies at the line's middle, what a card covers included: the figures and the
  pictures decided.)
- **What changed: the word is a note over the map as well.** src/notices.ts: the strip of notes now takes the game's
  word too. It is shown as the game's other passing notes are (the same element and look; the page marks that element
  for a screen reader as a polite status), once for each game that brings one, and for as long as a wave's advice of
  as many words: 4.5 s and 0.28 s a word, 12 s at most, which is 8.7 s for the 15 words of one moved node and 11.5 s
  for the 25 words of a node moved and energy paid back (a passing note stays 2.6 s). It is told once the game is in
  sight between waves with no menu, tutorial, replay or boss's card over it, whatever the panel shows, and it waits
  for those. It goes when the wave starts, when a menu comes over the game or another game comes on the screen; a
  passing note that takes its place keeps its own time, and the word is not told a second time. The line in the panel
  stays as it was. Where the note lies is left to what already places notes: in a wide window the place along the
  map's edges that covers least of the play; on a phone a place of its own that hides no place to build, no vessel's
  mouth and no tag, clear of the other notes (src/phoneNotes.ts, where a short note is one that must be shown: where
  nothing is clear it hides as little as it can); in the stacked layout the foot of the map. src/main.ts: the frame
  tells the notes when the game is so in sight (the wave's advice keeps its own rule, term for term). No rule, map,
  number, save or stored key is touched, and the rules stamp stays gaev5s.
- **Wider than the question, and said twice in a large window.** The question was about phones. The note shows in
  every layout, because the line was out of sight on tablets and in small windows as well. In a window where the
  panel's line is in sight the game therefore says it twice for some nine seconds, over the map and in the panel.
  Keeping the note off wherever the panel is open would bring back the cases above (a tip's card over the line, the
  cut foot at 720 px, the tablets), so it was not done; it is the owner's to weigh.
- **In the stacked layout a tip waits for the word.** Found on the dev server, on an upright tablet. The stacked
  layout (a window less than 1.1 times as wide as it is tall; an upright one up to 600 px wide gets the notice to turn
  the phone, and no game) lays a note on the foot of the map by its style sheet alone, and a first-time tip's card
  stands at the foot of the map too: the word hid the lower 18 px of the tip's 32-px "Got it" for as long as it
  stayed. A touch on the hidden part still closed the tip (the strip takes no touches), and a passing note has always
  lain there for its 2.6 s; the word's 8.7 s and more made it a fault of this change. In a wide window and on a phone
  every note is given a place clear of the tip, and nothing needed doing there: both are up at once, apart. So in the
  stacked layout alone the tip waits while the word is up or still to be told (`tips` in src/main.ts, `wordStands` in
  src/notices.ts): the note stands by itself, and the tip comes whole once it has gone. Weighed and not done: lifting
  the tip (a button would move under the finger), moving the note up over the map (it would cover the play), leaving
  it.
- **Tests.** tests/notices.test.ts, new, 17: the notes had no test of their own (they need no page: stand-in elements,
  a game really carried over by `resumeGame`, frames of a sixtieth of a second). Written before the code. Of the first
  thirteen, ten failed before it and three passed, which describe what already held (a passing note's 2.6 s, a wave's
  advice staying its time, no note for a game with nothing to say); two of the ten had passed at first for the wrong
  reason and were tightened until they failed, before any code. The four for the tip's wait all failed before it. They
  hold that the word shows over the map once the game is in sight; stays its reading time, far longer than a passing
  note; is told once; waits where it would not be seen and then has its whole time; goes at the wave's start, under a
  menu and when another game comes on; that a passing note in its place keeps its own time; that each game with a word
  tells it; when the word stands (still to be told, up, read; a game with nothing to say; behind a passing note; after
  the wave's start, a menu, a passing note); and, read from src/main.ts as text, what the frame hands the notes and
  that the tip waits in the stacked layout alone. Seven breakages of the new code made on purpose were each caught, by
  one to three tests, and the code put back to the letter each time. The whole suite on the final code: 1609 passed
  (the 1592 of the release and these 17), 8 skipped (the balance lab's), none failed, the type check clean; no source
  file changed after it.
- **In the browser: a production build of the final code.** Built into a scratch folder (never over dist/;
  main-DvZfJliO.js, 27 files, no development hook in it) and served from this Mac. The windowless Chrome with real
  touches at the phone and tablet sizes and a mouse in the windows, and Apple's engine (a WKWebView, where a touch is
  told to the page by script); the test save put into the test browser's own storage each time; no error from the game
  in any of it. On thirteen phone sizes on their side, in both engines: the word is in sight over the map after
  Continue, whole in the window, not cut, over no other note, button, bar or panel, in two to four lines; it stays 8.2
  to 8.4 s by the script's clock, which starts 0.45 s after the press and looks every 0.2 s (8.7 s by the rule); its
  line is still in the panel; it is gone just after the wave's start. The same, in one or two lines, at eleven window
  and tablet sizes in Chrome (1440 x 900, 1920 x 1080, 1366 x 768, 1280 x 720, 1024 x 768, 860 x 700, a 700 x 900
  window, an iPad and an iPad mini on their sides, an Android tablet, an iPad upright) and at five in Apple's engine
  (1440 x 900, 1280 x 720, the iPad mini, the Android tablet, the iPad upright). (The check for a note cut by its
  strip was new and gave a false alarm at first wherever the strip has no box of its own, on the phones and at 860 x
  700; put right and run again there, at the thirteen phone sizes and at 860 x 700 in both engines: not cut.) The 25
  words (a save with a node on a place no vessel has: one moved and 40 energy paid back), a first look: seven lines on
  the smallest phone (160 x 123 px) and five on an iPhone SE in Chrome, six and five in Apple's engine, three at 1440
  x 900, one on the upright iPad in both engines, two at 620 x 900: whole and over no other note, button, bar or panel
  each time (its time, on the dev server: 11.1 to 11.2 s by the same clock at four sizes in Chrome and three in
  Apple's engine, 11.5 s by the rule).
- **In the browser: a boss's card, the menu, a tip.** On the same build. A save before the lungs' last wave: the
  boss's card is up and the word is not, and three seconds on the same; "Ready" closes the card and the word comes for
  its whole time (8.4 to 8.5 s); with the menu opened over the game the word goes, and back in the game it does not
  come again. At 1440 x 900 and at an iPhone 14's size in both engines, on the upright iPad in Chrome, and at 1440 x
  900 and 1280 x 720 with the panel folded away in Chrome. After the card three notes are up at once, the wave's
  advice, the tip and the word: on the phone each in a place of its own (pictures in both engines, from the dev
  server), at 1280 x 720 with the panel folded away the word over the advice at the map's upper left and the tip at
  its foot (a picture). The word and a first-time tip: on the upright iPad in both engines, and at 700 x 900 with the
  25 words, the tip is never up while the word is (40 looks in 8.4 s, 54 in 11.3 s), comes at once when it has gone,
  and its button closes it (whole in the pictures: Chrome on the dev server, Apple's engine on the build). At an
  iPhone 14's size in both engines, at 1440 x 900 with the panel open and at 1024 x 768 with it folded away (the tip
  floating over the map), the two are up together and apart in every look, and the tip's button closes it where it has
  one (on a phone a tip is a chip).
- **On the dev server before that.** The code as it stood before the tip's wait: the thirteen phone sizes in both
  engines and ten window and tablet sizes in Chrome, with the same findings as above but for the upright iPad, where
  the note lay over the tip's button; then that fault, measured, and the fix looked at in both engines. Pictures
  looked at, from the dev server and the build: an iPhone 14's size in both engines, the smallest phone with 15 and
  with 25 words, a Galaxy S, an iPhone SE, an iPhone 14 from the home screen (both engines), a Pixel 8 in full screen;
  1440 x 900, 1280 x 720, 1024 x 768 with the panel folded away, 860 x 700, the iPad mini on its side; the upright
  iPad before the fix (the note over the button), with the note alone (Chrome) and with the tip after it (both
  engines); 620 x 900 with the 25 words.
- **Noticed, and left as it is** (none but the last new with this change; each lasts as long as the note). At four of
  the thirteen phone sizes in Chrome the word's place is partly over the organ's painting, clear of every node: over
  the upper part of the right lung at an iPhone 14's home-screen size, over the lower part of the left lung at an
  iPhone 14's and an iPhone 16 Pro's size in Safari, and over the right lung's edge, by a sliver, at an iPhone 16 Pro
  Max's. These are four of the five sizes at which the test Chrome keeps a notch's room free at the window's ends, as
  an iPhone on its side does; in Apple's engine, whose test window has no notch, the word lies clear of the organ at
  all thirteen. It is the phone's rule for every note: a note hides no place to build, no vessel's mouth and no tag,
  and covers as little as it can of the vessels, the wall beside them and, counted three times over, the organ. (Until
  the release this record named the first of the four alone; the other three were seen in the release's pictures, at
  the places the build had given before the commit.) In the stacked layout a note lies on the foot of the map whatever
  stands there: on the upright iPad the word covers most of the place to build at the lower vessel's mouth, and at 620
  x 900 the lower half of the lowest node, for its nine seconds or so (a touch passes through the note); a tip's card
  there stands over whatever is at the map's lower left, on the lungs a node; and by the same style sheet a passing
  note still lies over a tip's foot for its 2.6 s (not looked at with a passing note). At 1024 x 768 with the panel
  folded away the word's place touches the left vessel's lower strand. One limit that is the new note's own, by the
  code and not tried: like every timed note, the word does not wait for the notice to turn a phone, so a phone turned
  upright within the word's nine seconds, and held so until they are over, finds the word in the panel alone.
- **A correction to the section before.** It said in three places, and the release checklist in two, that Apple's
  engine was driven through "Playwright's WebKit". This project has no Playwright: those checks ran, as all before
  them, in a WKWebView, the Mac's own WebKit started off screen by the harness's small program. The words are put
  right there; the checks themselves are as recorded.
- **Not tested**: a real phone or tablet, and Safari and Firefox themselves; the tutorial and a replay holding the
  word back, in a browser (the tests have the rule, and the frame's line is read by a test); a screen reader reading
  the note out. (The live site stood here until the release: it was tried at it, and is told below.)
- **Released.** Committed to main on 2026-12-30 on the owner's word ("Commit the working tree changes with a sensible
  message."), in one commit (ba8a10c). The whole suite was run once more just before it, on the tree as committed: the
  type check clean, 1609 tests passed, 8 skipped, none failed. The commit holds: src/notices.ts, src/main.ts,
  tests/notices.test.ts (new) and the three records. Released on 2026-12-31 on the owner's "Ship it" (main ba8a10c,
  gh-pages 235684e). The word came at 19:11 on 2026-12-30; at 19:13 the Mac's lid was closed and it slept, with
  nothing yet pushed, until it was opened at 01:44 (the power log has both, and the remote was unchanged at the wake:
  main 4c4818b, gh-pages 9764b84). The release was made then, the Mac awake from there to the end of the checks below:
  main went up in 4 s, and the deploy took 133 s, all 1609 tests passing in the release's run (8 skipped, as always).
  The build released is the build tried before the commit: each of the 27 files the site serves is the same, byte for
  byte, as in the scratch build told of above. On the site one of the 27, the new main script, was not yet the same as
  the build 23 s after the deploy; 70 s after it all 27 were, and again before this was written. What follows was
  tried after the release, on the live site and on the itch.io ZIP made anew, by touch and mouse in the windowless
  Chrome and in Apple's engine (a WKWebView, where a touch is told to the page by script); the game logged no error in
  any of it.
- **The live site: the word over the map.** The test save (the lungs before their fifth wave of six, one node moved)
  put into a fresh test browser's own storage each time; every page was given the new build (main-DvZfJliO.js). On the
  thirteen phone sizes on their side, in both engines: after Continue the word is in sight over the map, whole in the
  window, not cut, over no other note, button, bar or panel, in two to four lines; it stays 8.2 to 8.4 s by the
  script's clock (8.7 s by the rule); its line is still in the panel; it is gone just after the wave's start: thirteen
  of thirteen on each count in both engines, and at each of the twenty-six the word lies, to the pixel, where the
  build put it before the commit. The same, in one or two lines, at eleven window and tablet sizes in Chrome (1440 x
  900, 1920 x 1080, 1366 x 768, 1280 x 720, 1024 x 768, 860 x 700, a 700 x 900 window, an iPad and an iPad mini on
  their sides, an Android tablet, an iPad upright) and at five in Apple's engine (1440 x 900, 1280 x 720, the iPad
  mini, the Android tablet, the iPad upright). The 25 words (the save with a node paid back), a first look: seven
  lines on the smallest phone (160 x 123 px) and five on an iPhone SE in Chrome, six and five in Apple's engine, three
  at 1440 x 900, one on the upright iPad in both engines, two at 620 x 900: in sight, whole and over no other note,
  button, bar or panel each time. Pictures looked at: the thirteen phone sizes in both engines (what they showed of
  the organ's painting is told above, under what was noticed), the upright iPad with the note and then with the tip,
  and the smallest phone with the 25 words, both in Apple's engine.
- **The live site: a boss's card, the menu, a tip.** The save before the lungs' last wave, at 1440 x 900 and at an
  iPhone 14's size in both engines and on the upright iPad in Chrome: the boss's card is up and the word is not, and
  three seconds on the same; with the card closed the word comes for its whole time (8.3 to 8.4 s); with the menu
  opened over the game it goes, and back in the game it does not come again. The word and a first-time tip: on the
  upright iPad in both engines, and at 700 x 900 with the 25 words in Chrome, the tip is never up while the word is
  (40 looks in 8.4 s, 54 in 11.2 s), comes at once when it has gone, and a touch on its button closes it; at an iPhone
  14's size in both engines, at 1440 x 900 and at 1024 x 768 with the panel folded away in Chrome, the two are up
  together and apart in every look.
- **A browser that had the release before, and the network cut.** Two test browsers in Chrome (an iPhone 14's size and
  a 1440 x 900 window) visited the release before, with the test save in their storage, half a minute before the
  deploy began, and were given its build (main-D5fLFtkH.js), the offline worker in charge. Twenty-three minutes later,
  nothing cleared, each was given the new build by itself, the offline worker in charge: the Continue card (the lungs,
  wave 5 of 6, 10 of 20), Continue, the word over the map (pictures of both) and its line in the panel, the word gone
  ten seconds on, and the save written again with 15 nodes where they stood and one 8 px along its vessel with its 19
  kills. How soon after a deploy such a browser is given the new build was not timed this time (on 2026-12-30: still
  the old one four and a half minutes after the visit, the new one eleven minutes after it). With the network cut (a
  Chrome of its own at a Galaxy S's size, the site's address made unreachable after two visits): the game opens from
  the offline worker with the new build, a career begins and a first wave runs (a picture); the one error logged there
  is the check's own question to the unreachable site.
- **The itch.io ZIP.** Made anew after the deploy (`npm run itch`: 2,057,201 bytes; 23 entries as before, which are 22
  files and their folder; no development hook, no page address in it yet; nothing uploaded), unpacked and served from
  a folder on this Mac (main-D-y1BBcS.js). The word after Continue at an iPhone 14's and the smallest Android's size,
  at 1440 x 900 and on the upright iPad in Chrome, and at the iPhone 14's size, at 1440 x 900 and on the upright iPad
  in Apple's engine: in sight, whole, not cut, over no other note, button, bar or panel, up 8.3 to 8.4 s, its line in
  the panel, gone at the wave's start, seven of seven on each count. On the upright iPad in Chrome the tip waits for
  the word (none of 40 looks has both) and its button closes it; at an iPhone 14's size in Chrome the word waits for
  the boss's card, has its whole time after it (8.4 s) and goes under the menu. A picture looked at: the smallest
  Android's size.
- **Not tried on the release**: a real phone or tablet, and Safari and Firefox themselves (on an iPhone with a notch
  the word's place is likelier the test Chrome's, which keeps the notch's room, than Apple's engine's); a screen
  reader reading the note out; the tutorial and a replay holding the word back, in a browser; the walk past a first
  look with the 25 words (their time was taken at one size: 11.2 s by the script's clock, 11.5 s by the rule); a
  boss's card with the panel folded away (looked at on the build before the commit, not on the site); a phone turned
  upright while the word is up; a page left open in a tab and never loaded again (it runs the release before until it
  is loaded again).

## The tutorial apart from the campaign: twelve lessons, and a place of its own on the menu (2026-12-31)

Asked for by the owner on 2026-12-31 at 18:28: "make the tutorial separate from the actual game, give it a spot on the
menu and highlight it until a player has completed it once, keep it very easy with waves of no more than 1-3 pathogens
at a time explaining each node and each combo once". Built and tested that evening and on 2027-01-01, and committed to
main and released on 2027-01-01, each on the owner's word.

- **What there was.** The tutorial was part of the campaign. A first career opened on the heart's own first wave,
  twelve staph up two vessels, with the coach's cards over it (the map, a node to place, the wave to start, white
  cells to send); once a career had begun the menu's Tutorial played that wave again as a practice. It showed one of
  the seven kinds of lymph node and none of the five combinations. Its place on the menu was a button on the Defend
  page ("a guided first wave on the heart") and one in How to play; the title had none.
- **What it is now: twelve lessons.** src/lessons.ts, new: one lesson for each kind of lymph node and one for each
  combination, each once, a combination only after the nodes it is made of. Each is a little game of its own on the
  heart's map: one wave of two or three pathogens (staph or viruses, their health eased to between 15% and 100% of
  what the heart's first wave gives them on Normal), nothing on the map but what the lesson gives, the energy for the
  one node it asks for and no more, and the one cell it asks for waiting, free. The player does the one thing the
  lesson teaches: places its node on a ringed place, or sends its cell when time stops for it. In order: 1 IgM, the
  guardian (the basics with it: reading the screen, placing a node, starting the wave; two staph up the left vessel
  and a third up the lower one, where time stops for a white cell); 2 IgA, the binder (three viruses; an IgM stands
  behind it); 3 Immune Net (the IgA stands; three staph; the neutrophil goes when the first is coated); 4 IgG, the
  sniper (placed, then aimed at Staph; two staph); 5 IgE, the heavy hitter (two staph); 6 Mass Degranulation (the IgE
  stands; three staph; the mast cell goes when the IgE has struck); 7 Complement, the weakener (an IgM stands behind
  it; two staph well apart); 8 Agglutination (the complement stands; the IgM is placed behind it; three staph close
  together); 9 Complement Cascade (the complement stands; the IgG is placed behind it and aimed; three staph); 10
  Interferon, the antiviral (three viruses); 11 Antiviral Cascade (the interferon stands; three viruses; the
  lymphocyte goes out through the field); 12 IgD, the booster (an IgM stands; two staph). Every lesson has its cards:
  what the node or the combination is, what to do, what to watch, and what was learned with when the campaign opens
  it; a last card says the tutorial is complete. The figures in the cards are read from the game's own numbers, and a
  last card names what was learned as the game names it.
- **Apart from the campaign, to the letter.** A lesson is played as a practice (src/practice.ts, which now takes the
  game to play): what the player keeps and the game on the screen are put aside whole and come back as they were;
  nothing of a lesson is saved, recorded as a replay, counted in the statistics, the ranking, the collection or the
  achievements, and no gold is earned. One thing alone is written, at once, to the career the player keeps: which
  lesson they have come to, so that a page closed in the tutorial opens where it had come to. The campaign no longer
  opens on a guided wave: a first career begins on the heart's first wave as every later one does, with that wave's
  own advice card, its ten waves, its order of opening nodes and its first-time notes as they were (src/main.ts).
  src/sim.ts: a game can be a lesson (one wave under the lesson's own title, which brings what it lists and no more,
  nothing dividing in it, and every kind of node to be built whatever the organ); a game that is no lesson runs as
  before, and the rules stamp stays gaev5s. No rule, number, map or stored key of the campaign is touched.
- **In a lesson only what it asks for can be done.** src/tutorial.ts, the coach, written anew. The node goes on the
  ringed place alone (a press within 90 map units of the ring means it; another place answers "In this lesson, build
  at the ringed place."); an IgG is aimed at Staph alone; Start waits for the node ("First place the IgM."); the cell
  goes once, at its moment, up its own vessel ("In this lesson the white cell goes up the lower vessel."); the node
  just placed can be taken back, and anything else about the nodes (moving, growing, aiming anew) answers "Nothing
  else is changed in a lesson: its nodes stay as they are." Time stops only while a cell is to be sent, and never for
  a cell that cannot go. A lesson whose wave ends without what it teaches (its node never placed, its combination not
  gone off) says so and offers Try again, Go on and Leave. The panel beside the map shows only what the lesson is
  about: no warning for an unguarded vessel, no organ's page, the ringed place alone in the keyboard's list of places,
  the lesson's vessel alone for a cell in hand, no boss's mark on the wave's track, no "new combination" card and
  nothing added to the collection, and an IgG's list without the bacteria of other organs. The top bar says "Tutorial
  · lesson N of 12", and the game's own menu in a lesson (src/gameMenu.ts) is headed "The tutorial" and offers Back to
  the lesson, Start this lesson again, Leave the tutorial (under it where the tutorial waits: "it waits at lesson 4",
  or "it is complete" once the last lesson is learned), the Field Guide, How to play and Settings, and on a phone
  Sound and Full screen as in any game; of these Leave alone ends the tutorial. By the keyboard: a card's first button
  takes the keyboard, Space works it once a lesson's wave is over, a kind picked by key stands on the ringed place at
  once, and once it is set down the keyboard goes to Start.
- **Its place on the menu, and the highlight.** The title's shelf of small buttons begins with Tutorial, under a
  mortarboard: eight buttons on the live shelf where there were seven, four to a row as before. Until the tutorial has
  been played to its end once it is the one thing the title points at: a small card in Defend's own gold, in the brass
  ring that pulses (still, where motion is reduced), which until now marked Defend for a new player; Defend takes the
  ring back once the tutorial is done and there is no game to continue. A new player's keyboard begins on it (with a
  game to continue it stays on Continue), and a screen reader hears "Tutorial: start here". The Defend page's Tutorial
  button keeps its place, in the same gold until done, with a line under it: "every lymph node and every combination,
  one short lesson each", then "lesson 4 of 12 is next" or "completed". How to play keeps "Play the tutorial". On the
  dev server, where Infect a Friend is still shown, the shelf has nine, five to a row (src/style.css `.shelf.nine`):
  on a phone held sideways they stand picture over name, and in a wide window under 1100 px across, where the title's
  column is 46% of the window, they show their short names as a phone does (the 24-size walk had found "Daily
  Outbreak", "Infect a Friend" and "Stats & Replays" cut by 9 to 14 px in an 860-wide window).
- **Saves.** src/career.ts: two fields more, `tutorialDone` (true once the twelfth lesson is behind the player) and
  `tutorialAt` (the lesson to carry on from). A save without them loads as not done, at the first lesson, whatever it
  has cleared, so a returning player sees the highlight too until they have played it through once; the backup code
  carries both. Nothing else of the save's shape is touched. `tutorialSeen` stays, and now means only that a first
  career has begun (it still decides that a first career starts on the healthy adult without the choice of a patient).
- **On a phone, the note on a cell in hand gives way to the coach's card.** Found on 2027-01-01 by laying one moment
  of the walk (lesson 3, time stopped, the neutrophil picked) side by side at the thirteen phone sizes. At 640 x 360
  the phone's note on the cell in hand ("Neutrophil, the devourer · free (1 waiting). Engulfs the first bacterium…")
  lay over most of the coach's card ("Send a neutrophil. Pick the neutrophil by the map, then tap the left vessel.
  (Time waits for you.)"), and at 780 x 360 over the right end of each of its lines. The walk's own checks had passed
  both: they ask that the ring and the heart are in view, not what a note covers. The cause: the phone's notes
  (src/phoneNotes.ts) try their fullest wording first, and this note kept off the vessels but counted the coach's card
  only as ground to cover little of. It now keeps off such a card as it keeps off the vessels (`cards` in the ground
  the notes are given; src/main.ts hands them the coach's card): where the full wording has no room beside the card
  the short one is shown, and opened by a touch it is the full one, as before. Nothing changes where no coach's card
  is up, and the campaign has none. Seen on the final code: three sheets of the thirteen sizes (lessons 3, 6 and 11
  with the cell picked, 39 pictures) show the note and the card apart at every size, the note in full where it has
  room beside the card and as its short line where it has not (in lesson 3 the short line at eight of the thirteen
  sizes, the full note at five).
- **A second reading by an independent reviewer, and the three faults it found.** On 2027-01-01 a reviewer that was
  given the change and not this account of it read it for ways out of a lesson into the player's own game or save, for
  harm to the campaign, for a player left stranded and for saves. It found no way out of a lesson, no harm to the
  campaign (what the rules do for a lesson they do not do in a game that is none) and nothing wrong in how saves load,
  and three faults. Each was confirmed by reading the code before anything was touched, and put right with a test
  written first; none was seen in a browser before its fix. (1) On a phone the game's menu has Sound and Full screen,
  in a lesson too, and neither was among what a practice keeps: "Sound: on" pressed in a lesson put the tutorial away
  without a word, counted as skipped, before it turned the sound off. Both are kept now (`PRACTICE_KEEPS`,
  src/main.ts). The tests had built a lesson's menu as a wide window shows it, so the two rows were never asked about;
  they are now. (2) Leave on the twelfth lesson's own last card, or the menu's Leave there, counted the tutorial as
  skipped and never as done, and its note said "The tutorial waits at lesson 1." though the save already had it as
  done. A tutorial is now over once its last lesson has shown what it teaches, Finish pressed or not (`tutorialOver`,
  src/tutorial.ts): leaving then counts as done and the note says "Tutorial complete." And the line under the menu's
  Leave said "it waits at this lesson" on every card, which was untrue on a lesson's last card (the next one waits)
  and on the tutorial's last (nothing does): it now names the lesson that waits, or says "it is complete". (3) The
  coach's card steps aside while a card of the game's is open over the map, and in a lesson a press beside such a card
  does not close it: the heart's card, opened in a lesson and left open, kept the card that ends the lesson, or the
  one that stops time for a cell, out of sight until it was closed by its x or Escape. The coach now puts such a card
  away whenever it has something new to say (`renderCoach`, src/main.ts). The first form of this fix closed the card
  at a new step of the coach's; read again before the long walk had met it, it fell short in the first lesson, where
  the card that stops time for the white cell comes in the step of the card before it and points at the map as that
  one did, so that only its words are new. The rule now goes by the words, and the walk tries it in lessons 1 and 2. A
  card the player opens while a card of the coach's is up still covers it until it is closed, as before. One doubt of
  the reviewer's, that an IgG's list might not offer staph in a lesson, the walks had answered already: they aim an
  IgG at staph in lessons 4 and 9 at every size.
- **Calls made without asking, for the owner to weigh.** Twelve lessons: the seven kinds of node and the five defence
  combinations, each once, as asked; not lessons: the basophil, fever and antibiotics, the forms a node grows into,
  and the Infect side's attack combinations. "No more than 1-3 pathogens at a time" was read as a ceiling on the whole
  wave: every lesson's wave is two or three pathogens in all, so never more than three are on the map. A lesson lets
  the player do only what it teaches. There is no skipping to the end, only leaving, which keeps the place; after a
  lesson that did not show what it teaches, Go on counts it as behind the player, so the end can be reached without
  every lesson passed. An older save has not done the tutorial, so every returning player sees the highlight until
  they play it through once, and nothing else takes it away. On the title the Tutorial goes first on the shelf and
  takes the brass ring that marked Defend for a new player. The campaign's first wave is no longer guided. The local
  play counts keep their three figures for the tutorial: started (each time it is opened), done (its last card's
  Finish, or leaving once the twelfth lesson has shown what it teaches) and skipped, which now counts leaving it
  before that. On a phone the note on a cell in hand gives way to the coach's card, and a card of the game's left open
  is put away when the coach has something new to say (both told below).
- **Tests, each written before its code and watched failing.** tests/lessons.test.ts, new, 21. A lesson's game in the
  rules (4, all four failing before `lesson` was in src/sim.ts): one wave under the lesson's own title; every kind of
  node can be built whatever the organ (without it the heart refuses complement, interferon and IgD); it brings what
  it lists and nothing divides; it is over when its wave is. The lessons (10): they are twelve, one for each kind of
  node and each combination, each once; they begin with the IgM and teach a combination only once every node in it has
  had its lesson; each brings one to three pathogens, staph or viruses, up the vessel it is taught on; each is a game
  of its own with what the lesson gives and no more; each offers only what it teaches; played by the simulation as the
  coach asks, no lesson ever has more than three pathogens on the map and none costs any health; each combination goes
  off in its own lesson and in no other; every lesson still does with every pathogen a tenth tougher or weaker; the
  node a lesson asks for is what its wave turns on (left out, the wave lasts longer or costs health, and the lesson is
  not passed); no lesson is passed before its wave is over. Their words (7): a title of 30 letters at most and a body
  of 215; the cards each step needs; the node at its own price and a combination's pair; when the campaign opens a
  node; the last card naming what was learned as the game names it; the IgE's reach called the longest of the nodes
  that fire; the numbers the game's own. tests/tutorial.test.ts: the seven tests of the old guided wave gave way to 26
  of the coach (21 of the first 22 failed before the coach was written anew): its steps for a lesson with a node and
  for one with a cell, the first lesson's two cards and its white cell, time held only while a cell is to go and never
  for ever, no player stranded (a wave started early, a node cancelled, a combination that did not go off), every
  lesson walked from its first card to its last by doing what each card asks, what a lesson refuses and why, the last
  lesson and the end, what the callout must leave in view, and the career's memory of it (new careers, each lesson
  learned, the save and the backup code, older saves). tests/tutorialMenu.test.ts, new, 30 (the first 17 all failed
  before the menu was changed): the Tutorial's place on the title and the Defend page, the highlight and when it ends,
  where the keyboard begins, the nine on a shelf; that the campaign starts no guided wave, that the menu's Tutorial
  opens the lessons where the player had come to, that a lesson learned is written at once and nothing else of a
  lesson is saved, paid or counted; what the panel, the build menu, the cells and the IgG's list show in a lesson; the
  keyboard; the callout's place; and the game's menu in a lesson. tests/redundancy.test.ts, 93 as before: its first
  run against the new code failed three, one of which had found a helper written out in two files (put right in the
  source), and two of which held the old practice menu and the old lines for what the panel and the Field Guide show;
  those three expectations, in two tests, were set anew with dated comments. Later refinements were each watched
  failing first, by one to four tests (the session's log has every run): the place a press near the ring means, the
  IgG's target, the boss's mark and the panel, the keyboard's steps, Space on a card, the vessel list, the callout's
  place, the last cards' names and the short names in a narrow window. On 2027-01-01, five more, each watched failing
  first. tests/phoneNotes.test.ts, 14 where there were 13: the note on a cell in hand beside a coach's card (1 failed
  and 13 passed, then 14 passed). tests/tutorial.test.ts, 27: when a tutorial is over. tests/tutorialMenu.test.ts, 33:
  the phone's two rows in a lesson's menu, and that no button of that menu ends the tutorial unasked; leaving with the
  last lesson learned; a card left open and the coach's next card; and its older test of the menu's words was set to
  the new wording first. Those four new tests and the re-set one failed (5 failed, 55 passed in the two files), and
  passed with the three fixes in; an older test that held one changed line to the letter then failed and was set anew.
  When the third fix was made again by the card's words its test was rewritten first and failed with that older one,
  now set back (2 failed, 31 passed), and both passed with the code. The whole suite on the final code (2027-01-01,
  15:40): 1684 passed (the 1609 of the release before and these 75: 21, 20 more in tests/tutorial.test.ts, 33 and 1),
  8 skipped (the balance lab's), none failed, in 106 files; the type check clean. No source file changed after it.
- **In the browser: how it was walked.** The windowless Chrome with real touches at the phone and tablet sizes and a
  mouse in the windows, on the dev server and on production builds made into a scratch folder (never over dist/) and
  served from this Mac. Every walk begins from an empty save in the test browser's own storage unless a save is named,
  and the game logged no error in any walk counted here. The walk plays the tutorial from the title as a player would.
  It reads every card's words and buttons, what the card rings and the top bar; asks the page's own fit check at every
  card; and holds that the coach's card lies inside the map and over no pathogen, node, ring or the heart's middle,
  that each lesson is passed with the heart at 20 of 20, and that each combination is counted in its own lesson. The
  24 sizes are the thirteen phone sizes on their side, four tablets (an iPad and an iPad mini on their sides, an iPad
  upright, an Android tablet at 1280 x 720), four windows (1440, 1024, 860 and 1920 px wide) and three upright phones,
  which get the notice to turn the phone and no game, as before. Walks made while it was built, on 2026-12-31, found
  what was then put right test-first; the last such find was three names cut by 9 to 14 px in an 860-wide window with
  nine on the shelf (see the menu, above).
- **In the browser: the final code, on the dev server (2027-01-01).** All 24 sizes were walked awake, from 17:51 to
  18:13 (the thirteen phones first, then the rest): at the 21 sizes that have a game all twelve lessons were walked
  and the tutorial was done at the end, with no error logged. At the thirteen phone sizes and in the windows 1440,
  1024 and 1920 px wide nothing at all was flagged; what was flagged at the four tablets and in the 860-wide window is
  the game's own and older (told below, under what was noticed); the three upright phones stopped at the notice to
  turn the phone. By the keyboard alone in a 1440 x 900 window: all twelve lessons, the tutorial done at the end and
  the keyboard on Defend; once a node is set down the keyboard is on Start, except after an IgG's target (see what was
  noticed). The odd paths, by touch at an iPhone SE's size and the smallest Android's in full screen and by mouse at
  1440 x 900: a first career begun from a fresh save has no coach, is no lesson and shows its first wave's own advice
  (over the map on a phone, in the side panel in the window); the tutorial is entered from the title with that game
  under way, and the game after it is as it was left (level, wave, health and nodes, and the save's copy of it to the
  letter); Start pressed at a lesson's first card answers "First place the IgM." (on the phones, whose Start is on the
  map), a press on a place away from the ring answers "In this lesson, build at the ringed place." and opens nothing,
  and the left vessel pressed while time is held for the white cell answers "In this lesson the white cell goes up the
  lower vessel." with time still held; a lesson made to miss says "Once more" with Try again, Go on and Leave, Try
  again begins it afresh, and Go on after a second miss opens lesson 2 and writes it to the save; after Leave and
  Continue the note reads "The tutorial waits at lesson 3. Your career is as you left it." The three fixes, at the
  same sizes: "Sound: on" pressed in a lesson's menu on the two phones leaves the menu headed "The tutorial" and the
  lesson on, and the button then reads "Sound: off" (a window's menu has no such row); the heart's card opened and
  left open in lesson 1 before time stops is gone when it stops, with "Send a white cell" in sight, and the same at
  the end of lesson 2's wave with "IgA learned"; and, at 1440 x 900 and the smallest Android's size in full screen
  with the test browser's save put at the last lesson, the twelfth lesson's own last card has "it is complete, and the
  title is as you left it" under the menu's Leave, and Leave on that card gives the title with nothing pointed at,
  Defend ringed, the save done, and the local counts started 2, skipped 1 (the first lesson, left to set this up) and
  done 1. Leave and come back, at 1440 x 900 and an iPhone SE's size: the first lesson played and the tutorial left;
  the page loaded again, where the Defend page's button says "lesson 2 of 12 is next"; the Tutorial opens lesson 2;
  with its node placed the page is loaded again inside the lesson, and the title comes up with the Tutorial still
  pointed at, no Continue card and no coach, the save at lesson 2 with no game in it and no key stored but the four
  the game always keeps; the Tutorial opens lesson 2 again with only what the lesson gives on the map; then the
  lesson's own menu, and Leave from it.
- **In the browser: a production build of the final code** (main-0OTA0h7G.js, 27 files, no development hook in it; a
  build has eight on the shelf, as the live site will). In Chrome, by touch at the smallest Android's size in full
  screen and by mouse at 1440 x 900: the title has eight on the shelf, the Tutorial pointed at, Defend not ringed, the
  keyboard on the Tutorial and no name cut; all twelve lessons are walked; at the end the title is up with nothing
  pointed at and Defend ringed, the save has the tutorial done, the local counts are started 1 and done 1, and no key
  is stored but the four the game always keeps. The title of that build at all 24 sizes, in Chrome and in Apple's
  engine alike: at the 21 sizes that have a game, eight on the shelf (their short names on the thirteen phones), the
  Tutorial pointed at and named "Tutorial: start here", Defend not ringed, the keyboard on the Tutorial and no name
  cut; at the three upright phones the notice to turn the phone. What the fit check flags there is the title's own and
  is on the live site the same (its title was looked at beside it at four sizes: seven on the shelf, Defend ringed):
  on an upright iPad the page is 1136 px high in a 1106-px window with its "source" link below the fold, its smallest
  line is 10 px there and in an 860-wide window, and at three tablet sizes the check reads the 15-px "Choose a place
  from a list" row of the game's panel, which lies under the title. In Apple's engine (a WKWebView driven by the same
  touches; not Safari itself), on that build at an iPhone SE's size: the same title, all twelve lessons walked, and
  the same end. And on the dev server in Apple's engine: all twelve lessons at an iPhone 14's size, in an 860-wide
  window and on an upright iPad, with nothing flagged that Chrome does not flag at the same size; the odd paths at an
  iPhone SE's size, and in them two of the three fixes, each as in Chrome (what a lesson refuses, a lesson missed,
  Sound in a lesson's menu, the heart's card put away in lessons 1 and 2, the campaign's game as left); and the third
  fix there too, Leave on the twelfth lesson's last card (complete, nothing pointed at, done counted). The first run
  of the odd paths in it said that the campaign's game in the save had changed while the tutorial was played. It had
  not: the walk compared two copies of the save as the engine handed them over, and Apple's engine hands an object
  back with its keys in any order. The walk now compares the page's own text of it, and run again it says as left,
  both times it asks.
- **In the browser: older saves, and the title a returning player meets** (2027-01-01, on the dev server, on the code
  as it stood before that afternoon's last changes, none of which touches the title or how a save loads). The three
  kept saves of earlier versions (tests/fixtures/saves: each with two organs cleared and a Liver game under way at
  wave 2 of 6), each put into the test browser's own storage, at 1440 x 900: the title has its Continue card
  ("Continue Liver · wave 2 of 6 18/24 Normal") with the keyboard on it, and the Tutorial pointed at; all twelve
  lessons were played from each; at the end the game under way and the progress file are to the letter what they were,
  and the career differs from the save as it came only by what today's loader does to any older save (gold 855 to 886
  for two of the three, by the 1.0 loader's own doing; two empty fields and an old one dropped; a totals field) and by
  the tutorial's two fields. The title with one of them at all 24 sizes: the Continue card, nine on the shelf, the
  Tutorial pointed at, the keyboard on Continue, no name cut, and the Tutorial's ring over no neighbour. On the final
  code one of the three (008c2e5) was walked again, in Chrome at 1440 x 900 on the dev server: twelve lessons, and its
  game under way and its progress file as they came. The title with it on the final build at all 24 sizes: the
  Continue card with the keyboard on it at the 21 sizes that have a game, eight on the shelf, the Tutorial pointed at,
  no name cut and the ring over no neighbour; what the fit check flags there is told under what was noticed, and the
  live site's title with the same save was read beside it at seven sizes.
- **The Mac slept through a night of it.** On 2026-12-31 at 21:03 the lid was closed, on battery, with a chain of
  walks running, and the Mac slept until 14:57 on 2027-01-01 (the power log has both). One older-save walk had ended
  with nothing said (exit 13, an await never settled), another had "finished" at 01:06 across the night's short wakes,
  and a 24-size walk had crawled to 18 sizes. Nothing that ran across the sleep is counted here: the chain was
  stopped, the test browser's leftover tabs were closed, and the three older-save walks and the 24-size walk were run
  again awake. And again on 2027-01-01: the lid was closed at 15:50, three sizes into the final code's 24-size walk,
  which died with it, and opened at 17:50; that walk and the build's, which had begun as the Mac went to sleep, were
  stopped and run again from the start. Of the walks counted here for the final code, the odd paths, the last card,
  leave and come back and the keyboard had ended by 15:47, before that sleep; every other ran between 17:51 and 18:35,
  and the power log has no sleep after 17:50.
- **Noticed and left as it is: the game's own, older than this change, not put right here.** The 24-size walk flagged
  these in lessons; each was then looked for in the campaign on the dev server and found there the same or larger, and
  no line of the style sheet or the panel that makes them is changed by this work. On an Android tablet (1280 x 720 by
  touch) the panel's list of lymph nodes lays "Interferon Watchfire" and "Complement Marker" over their cost by 17.7
  and 19.1 px, in the campaign on the skin as in lessons 7 and 10, where that row is the only one. In an 860-wide
  window the build ring's x lies 17 x 20 px over the corner of the kind's button whenever the ring offers one kind, as
  on a first heart's first wave; in a lesson that is every build. At the tablet sizes by touch the panel's "Choose a
  place from a list" row is 15 px high and the build ring's x 30 px (32 x 30 on the Android tablet). On an upright
  iPad the title's page is 1136 px high in a 1106-px window, with its "source" link below the fold and its smallest
  line 10 px (so too in an 860-wide window); and in lesson 11 the page with the lymphocyte in hand is 1109 px, 1110 in
  Apple's engine (the campaign's, whose list has ten vessels where a lesson's has one, is 1377): upright, the panel
  lies under the map and the page is made to scroll. With a save that has a ranking and a game under way, the title's
  ranking line is 14 or 15 px high by touch at the tablet sizes and the upright iPad's page 1459 px, and the check
  also reads rows of the game's panel that lies under the title: on the live site with the same save each is the same
  to the pixel. An upright window up to 600 px wide gets the notice to turn the phone, and no game, as before: the
  walk's three upright phone sizes stopped there. Also as before: a note raised at the title is not seen there, so the
  note about where the tutorial waits is read over the game only if Continue is pressed within its 2.6 s, and
  otherwise on the Defend page's line and in the top bar; with a cell in hand every vessel is tinted, in a lesson too,
  though a lesson takes only its own; Space does not work a focused button on the campaign's own end cards (in a
  lesson it does). And by the keyboard, after an IgG's target is chosen the keyboard is on nothing, in a lesson as in
  the campaign (Enter still starts the wave).
- **Noticed on the sheets of the phone sizes, the tutorial's own, and left for the owner to weigh.** On the smallest
  phones the card that ends a lesson and the tutorial's closing card stand against the heart's right side, over some
  of the beads of its ring: the "learned" card at the four smallest of the thirteen sizes (640 x 280, 640 x 360, 667 x
  331 and 780 x 280; at the other nine it stands clear, lower left), the taller closing card at those and hard by the
  ring at two or three more; at 640 x 280 some 10 px of the painting's edge lie under the card (measured on one
  picture), and the build card's corner stands there too. The callout takes the place that covers least of what it
  must leave in view (src/callout.ts, not changed), and beside a phone's column, in a map some 490 px wide, no place
  for a card 215 px wide is wholly clear; the walk's own check asks only that the heart's middle is not under the
  card. And in one of the 39 pictures with a cell in hand (lesson 6 at 915 x 332) the note on the cell stands on the
  dashed line that runs from the coach's card to the ringed vessel: note and card are both read in full, and the line
  shows above the note and below it.
- **Not tested**: a real phone or tablet, and Safari and Firefox themselves; a screen reader (the title's "Tutorial:
  start here" is held by a test, not heard); Apple's engine beyond what is told above (in it the lessons were walked
  at four sizes and the odd paths and the last card at one; the keyboard alone, leave and come back and the older
  saves were walked in Chrome only); the note "Tutorial complete." as a player reads it after Leave on the twelfth
  lesson's last card (it is raised at the title, where no note shows: its words are held by a test, the counts and the
  save were read in the browser); Full screen pressed in a lesson's menu (its neighbour Sound was). (The itch.io ZIP
  and the offline worker with this build stood here until the release: tried at it, and told below.)
- **Released.** Committed to main on 2027-01-01 on the owner's word ("Commit the working tree changes with a sensible
  message.", at 19:22), in one commit (b3ccc6c). The whole suite was run once more just before it, on the tree as
  committed: the type check clean, 1684 tests passed, 8 skipped, none failed. The commit holds: src/lessons.ts (new),
  src/tutorial.ts, src/main.ts, src/sim.ts, src/career.ts, src/practice.ts, src/replay.ts, src/gameMenu.ts,
  src/phoneNotes.ts and src/style.css; tests/lessons.test.ts and tests/tutorialMenu.test.ts (new),
  tests/tutorial.test.ts, tests/redundancy.test.ts and tests/phoneNotes.test.ts; and the three records. Released the
  same evening on the owner's word ("Ship it", at 19:29): pushed at 19:35 and deployed by `npm run deploy` from 19:35
  to 19:38 (140 s), in whose own run 1684 tests passed and 8 were skipped; main is b3ccc6c and gh-pages 0eb381a
  (235684e before). The build released is the build tried before the commit (main-0OTA0h7G.js): its 27 files are the
  same, byte for byte. All 27 live files were the same as the build 49 s after the deploy, again nine minutes after
  it, and again at 20:37, before this record. The Mac was awake from the owner's word to the last check (the power log
  has no sleep after 17:50). What follows was tried after the release, on the live site and on the itch.io ZIP made
  anew, by touch and mouse in the windowless Chrome and in Apple's engine (a WKWebView driven by the same touches, not
  Safari itself); the game logged no error in any of it.
- **The live site: the title.** A first visit at all 24 sizes, in Chrome and in Apple's engine: every page given the
  new build (main-0OTA0h7G.js), eight on the shelf and the Tutorial pointed at ("Tutorial: start here" to a screen
  reader) at 24 of 24 in both, Defend ringed at none; at the 21 sizes that have a game the keyboard begins on the
  Tutorial and no name is cut; the three upright phones get the notice to turn the phone. With an older save (008c2e5)
  in Chrome at the 24 sizes: the Continue card (the liver, wave 2 of 6, 18 of 24) with the keyboard on it at the 21,
  eight on the shelf and the Tutorial pointed at at all 24, no name cut. Each of the three readings was laid beside
  the build's before the commit: the same line for line, but that the check now also names the lowest thing on a page
  that is too high, and in Apple's engine gives two of an upright iPad's flags in another order. What the fit check
  flags is what it flagged then, the game's own (told above, under what was noticed).
- **The live site: the twelve lessons.** Walked by touch, card by card, to the closing card and back to the title: at
  the thirteen phone sizes in Chrome (13 of 13 walked all twelve, nothing flagged), at 1440 x 900, in an 860-wide
  window, on an upright iPad and on an Android tablet in Chrome (4 of 4; what is flagged at three of them is the
  title's, as above), and in Apple's engine at an iPhone SE's, an iPhone 14's and an iPhone 16 Pro Max's size and on
  the upright iPad (4 of 4). At each of the 21 ends: the title up with nothing pointed at any more, the tutorial
  written as done and its place back at the first lesson, no game saved, the four stored keys and no other, one start
  and one completion in the local counts.
- **The live site: first visits into the campaign, and Infect a Friend held back.** The checks of the release before
  (`live/checks.sh`) in both engines. A first visit at the thirteen phone sizes: Defend, a new career on Normal, a
  place found by touch, an IgM built (130 energy left), the wave started and running with 12 to come; 13 of 13 in
  Chrome and 13 of 13 in Apple's engine, no development hook. Infect a Friend held back at three sizes in each engine:
  not on the title's shelf, not named on the title, the Infect page, Duels, How to play or in the ranking's rules, a
  friend's link answered with "This link cannot be played yet", the three saves as they were to the letter; all as it
  should be, 3 of 3 in both. These start the first wave and do not fight it to its end.
- **A browser that had the release before, and the network cut.** Three test browsers in Chrome visited the release
  before, half a minute before the deploy began, and were given its build (main-DvZfJliO.js), the offline worker in
  charge: an iPhone 14's size and a 1440 x 900 window with the lungs test save in their storage, and a 1440 x 900
  window on a first visit, left in the old guided wave at its second card. Twenty-eight minutes later, nothing
  cleared, each was given the new build by itself, the offline worker in charge. In each: eight on the shelf, the
  Tutorial pointed at, the Continue card as it was; the career as the old version left it (no `tutorialDone`, no
  `tutorialAt`); the Tutorial pressed opens lesson 1 of 12 with the game under way in the save to the letter what it
  was; the menu's way out says it waits at lesson 1, and after it the title and the stored game are again as they were
  (the local counts read one start and one leaving; in the third, which had begun the old guided wave, two starts).
  Continue, in the two with the lungs save: the lungs at wave 5 of 6, 10 of 20, no coach's card, and the word about
  the moved node (the IgG 8 px along its vessel with its 19 kills, as at the two releases before). In the third: the
  heart's first wave with no coach's card and no note, its four nodes and 200 energy as left; what its scripted player
  then did is the next point. Pictures looked at: the phone's title, and the third's game at its end. With the network
  cut (a Chrome of its own at a Galaxy S's size, 780 x 280, the site's address made unreachable after two visits): the
  game opens from the offline worker with the new build; two lessons are walked card by card and the place kept at the
  third; a first career begins and its first wave starts with 12 to come. The one error logged there is the check's
  own question to the unreachable site.
- **Noticed at the release, for the owner to weigh: the campaign's first wave, only watched, is lost.** The third
  returning browser's scripted player built one IgM more, sent nothing, and the heart fell on wave 1 (0 of 20, 157
  energy left). It is the game's own course and no fault of the release: the same play in the simulation
  (.claude/qa-harness/live/wave1-passive.ts, run again for this record) loses the heart's first wave on Normal with
  the four IgM it begins with (after 55 s), with five (64 s, 157 energy left: the walk's own figures) and with six (64
  s); on Easy four lose it and five or six hold it with 5 of 20. And it was so before: the same script on the source
  as it stood at the release before (ece7b30) gives the same six results, to the figure; this release's only change to
  src/sim.ts is the lesson's, src/config.ts is not touched and the rules stamp is gaev5s. What changed is who stands
  beside the wave: until now the coach walked a first career through it and had the player send white cells; now the
  coach is in the Tutorial, which the title points at and no one must play, and the campaign's first wave has its own
  advice card alone. Nothing is changed for it here: the difficulty is the owner's.
- **The itch.io ZIP.** Made anew after the deploy (`npm run itch`: 2,062,499 bytes; 23 entries as before, which are 22
  files and their folder; only the script's and the style sheet's names differ from the ZIP before; no development
  hook, no page address in it yet; nothing uploaded), unpacked and served from a folder on this Mac
  (main-CiDzm0aJ.js). Its title at all 24 sizes in Chrome and in Apple's engine: eight on the shelf and the Tutorial
  pointed at at 24 of 24 in both, Defend ringed at none, the keyboard on the Tutorial and no name cut at the 21 with a
  game, the notice to turn the phone at the three upright phones; the fit check flags there what it flags on the site,
  line for line, in both engines. All twelve lessons in Chrome at an iPhone 14's and the smallest Android's size, at
  1440 x 900 and on the upright iPad (4 of 4), and in Apple's engine at an iPhone SE's size and at 1440 x 900 (2 of
  2), each ending as on the site. A first visit into the campaign at an iPhone 14's and the smallest Android's size
  (the IgM built, the wave running: 2 of 2 in each engine) and Infect a Friend held back at three sizes (3 of 3 in
  each engine). Pictures looked at: the title at the smallest Android's size in Chrome, and lesson 1's white-cell card
  at an iPhone SE's size in Apple's engine.
- **Not tried on the release**: a real phone or tablet, and Safari and Firefox themselves; a screen reader; the
  lessons in Apple's engine beyond the sizes named; the keyboard alone, leave and come back (the page loaded again
  inside a lesson) and the odd paths, on the site (they were walked on the dev server before the commit, told above);
  the older saves, beyond the title with one of them; a first wave fought to its end by a player who sends cells, on
  the site; how soon after a deploy a browser is given the new build (not timed: the three were given it 28 minutes
  after their visit); a page left open in a tab and never loaded again (it runs the release before until it is loaded
  again).

## The sound: a voice for each organ, each combination and each boss (2027-01-01)

Asked for by the owner on 2027-01-01 at 19:56: "improve the sound, make it more lively and give it personality that
attaches to different organs and different combos and bosses". Built, tested and measured that evening: everything
told here was measured or tested, and none of it was heard by ear in the making. Asked "Once you have listened, does
the new sound need changes?", the owner answered on 2027-01-02 at 07:11: "It sounds right". It was committed and
released on 2027-01-02, on the owner's word ("deploy the new sounds"): the release is told at the end of this section.

- **What there was.** One piece of music for every organ and for the menus, the heart's, in A minor (chords, a bass, a
  running figure, bells and the pulse), in three moods: calm between waves, quicker in a wave, darker under a boss.
  The kills, the fanfares and the alarms at fixed pitches. One sound for each of the five immune combinations, all in
  one key, two of them faint: in its loudest fifth of a second Immune Net measured -46.5 dBA and Agglutination -48.8,
  where the Complement Cascade's is -37.7. For all nineteen bosses one arrival (two drum strokes and three brass
  notes), one growl at the turn to the second form and one fall. No sound at all for the infection's five combinations
  in a duel. Every sound from the middle, none from the left or the right. And a fault: which bosses had been
  announced was remembered by their numbers for as long as the page stayed open, so a boss whose number had been heard
  before (a wave tried again, a new game) came in silent.
- **What it is now: every organ its own music.** src/themes.ts is new (data and small helpers, no audio): for each of
  the eleven organs a key and a scale, a metre, a pace, its instruments, its drums, its tune and its level.
  src/music.ts plays them (rewritten: `notesAt` gives the notes of one step, `playNote` makes one note, `Music` keeps
  the time). The paces are beats a minute between waves and in a wave. The heart: A minor, eight to the bar, 66 and
  92; a warm pad, a harp, bells, a bowed tune, no drums. The lungs: D dorian, six to the bar, 58 and 84; an airy pad,
  bells and glass, a flute, a shaker. The liver: G mixolydian, 72 and 96; a reed pad, plucked strings and a harp, a
  horn, a kick and brushes. The kidney: B minor, 70 and 104; a glass pad, drops of water, tines, a kick. The spleen: E
  phrygian, 60 and 88; strings, a harp and chimes, a reed, a kick and a hand drum. The bone marrow: F major, 80 and
  112; a warm pad, a xylophone, tines, a kick and a woodblock. The stomach: F sharp in the Spanish scale (the phrygian
  with a major third), six to the bar, 56 and 80; a woozy pad, drops, a reed, a bass that bloops, a hand drum. The
  lymph node: B flat major, 63 and 90; a choir, a harp and chimes, a voice, a kick and a woodblock. The skin: C minor,
  76 and 108; chords in bare fifths, a reed pad, plucked strings, a bowed tune, a hand drum, a woodblock and a shaker.
  The knee: C sharp harmonic minor, six to the bar, 69 and 100; a warm pad, plucked strings and tines, a bowed tune, a
  woodblock. The eye: E flat lydian, 52 and 84; a shimmering pad, glass, a whistle, no drums. The title and the menus
  play the heart's.
- **The heart's is kept.** Its chords, bass, running figure, pulse and bells are what they were, note for note: a test
  holds them to a copy of the released music. New in a wave are its tune, on bowed strings every other phrase, and a
  shaker once the defence is pressed hard. Rendered beside the released music, 44 seconds each: between waves the two
  are the same to the figure (peak 0.2742, -29.7 dB, -37.2 dBA); under a boss that has no voice the same (0.1814,
  -31.1 dB, -39.7 dBA); in a wave at a pressure of 0.3 the tune adds 0.1 dB, and 1.1 dB as the ear weighs it (-40.5 to
  -39.4 dBA).
- **It follows the game, and turns on a beat.** As before the music is calm between waves and in the menus, quicker in
  a wave and darker under a boss, and it opens up as the defence is pressed. Now a change of organ, of mood or of boss
  is taken up on the next beat of what is playing, from the top, and what was playing dies away under it: it is let go
  from the turn itself, on a gain of its own, and nothing more is played into it (a test holds that, and fails with
  the fade taken out). Under a boss that has a voice the music takes up that boss's drums and repeats its call. The
  bells between waves, which are left to chance, go by how much the music has played in all, so that each time the
  music comes back to them they are other bells, as they were in the released music. And held up while the audio runs
  on (a long frame, a replay wound on), the music does not play what it missed late and all at once: it goes on from
  where it is.
- **Kills and fanfares in the organ's key.** A kill is plucked on one of the organ's own notes, in the register of
  what died (a bacterium where it always was, a virus high above it, an infected cell low), and a streak of kills
  climbs the organ's scale, a step every three, an octave at most. The fanfares are played in the organ's key; on the
  heart they are within a hertz of where they were (its level-up chime is 659.26, 880 and 1174.66 Hz where it was 660,
  880 and 1175).
- **Left and right.** What happens on the map is heard from where it happened: a shot from its node, a kill, a
  combination, a boss turning and falling, at most six tenths of the way to one side, so that nothing is in one ear
  alone. There are sixteen places to either side of the middle, each one node of the audio, made once and kept.
  Placing a sound shares it between the two sides, which takes 3 dB from it; one gain after the placing nodes gives
  that back, so that a sound at the map's edge is as strong as the same sound in its middle. Measured on the level-up
  chime in the middle, a sixteenth, a quarter and a half of the way out and at either edge: the two sides together
  stay within 0.2 dB of the middle (-48.29 to -48.46 dB, the middle's being -48.46); one speaker, which plays the two
  sides as one, gives -48.36 to -48.62 from the middle to half way out and 0.9 dB less than the middle's -48.49 at the
  two edges (-49.35 and -49.43). (On the final code; the measurement before it, on the code as the independent read
  left it, gave the same within a tenth or two.) A browser that cannot place a sound plays everything in the middle
  (tested).
- **Each immune combination its own figure.** src/figures.ts is new (lists of notes, tones and breaths of noise with
  their times, levels and places; no audio). A figure is in the organ's key, larger the more it caught, and heard
  where it happened. Complement Cascade: a run tumbling down the organ's notes to its tonic, a note for each it
  caught, and a burst on the last. Immune Net: cast (a whip of noise across), strummed (a string for each bacterium it
  takes) and drawn tight (a snap). Antiviral Cascade: a glass ping for each ripple, stepping up the scale from side to
  side, the last left ringing. Mass Degranulation: the boom on the organ's tonic with its bursts of noise, grains
  scattered to both sides, a dizzy pair of high notes, and two rising notes for the energy paid back. Agglutination:
  three voices drawn into one, a sticky thud as they bind, and a hollow fifth left standing while they are held.
- **The infection's five combinations are heard for the first time** (in a duel), darker than the defence's, on the
  organ's key in its minor. Superinfection: a glassy tick a semitone above a low growl. Biofilm: three slow bubbles
  rising under a film of slime. Pincer: a horn far to the left, one far to the right a semitone above it, the two
  meeting on the key's note, and the blow. Stealth Rush: a rush sweeping past from the left, and cut off. Outbreak:
  one tick, two, then four, each group higher and wider.
- **Each boss its own voice.** BOSS_VOICES in src/themes.ts has all nineteen: the eleven of the campaign and the eight
  of endless and the daily. Each has a call of a few notes on a horn of its own (brass for six, glass for four, a reed
  for three, chimes for two, an ooze for two, a whine for one, a voice for one), a pace, its drums, and a family that
  dresses what it does (a mass: seven; a virus: six; a wall: three; a parasite: two; the storm). It arrives on the two
  drum strokes every boss has had, and then says its call, in the organ's key, with its family's mark: a drone under a
  mass, glass above a virus, a whine up into a parasite's first note, a drum under a wall's first notes, the storm's
  crackle. While music plays, the call waits for the music's next beat (1.6 seconds at the most), so that the music
  under the boss begins with its call; with no music it comes on the second drum stroke. Turning to its second form it
  growls as every boss does and says its call again, twice as fast and a step higher, from where it stands. Falling,
  its call's first note slides away where it stood, its family breaks up in its own way (a mass wetly, a virus
  shattering, a parasite's whine dying, a wall in rubble, the storm crackling out), and two of the organ's bells are
  left ringing. The herpes virus's call answers itself, lower and softer (dormant, and returning). A boss the sound
  does not know still comes in on the three brass notes.
- **The fault put right.** Which bosses have been announced is remembered for each game by itself
  (src/soundEvents.ts), so a boss in a wave tried again or in a new game is announced whatever its number. A game
  first met with its boss already on the map (a replay wound back into the fight) has nothing arriving, and that boss
  is not called; and two of a wave's bosses turning, or falling, within four tenths of a second of each other are
  heard as one. Tests hold all three.
- **Loudness: set by measurement.** A listening page was made for it (.claude/qa-harness/sound/, local, never built):
  it plays every piece of the sound on its own, and it renders what the game's own modules make without a speaker, so
  that levels can be read. Each organ's music was rendered for 44 seconds as the game's player plays it and set beside
  the heart's in the same mood, by the mean of the flat difference and the A-weighted one (what the ear and a small
  speaker make of it), and the organs' levels (0.85 to 1.35) and the instruments' gains were set until they agreed. On
  the final code: between waves every organ is within -0.8 and +0.3 dB of the heart, in a wave (pressure 0.3) within
  -0.2 and +0.8, under a boss (the colony, pressure 0.6) within -0.5 and +0.9; the peaks before the limiter lie
  between 0.164 and 0.301 (the heart's: 0.274, 0.239 and 0.216); above 250 Hz, which is what a phone plays, the organs
  are within -3.3 and +2.6 dB of the heart. The immune combinations, each catching four in the middle, on the heart,
  the skin and the eye, in their loudest fifth of a second: Complement Cascade -34.3, -36.2 and -35.3 dBA; Immune Net
  -37.6, -38.9, -38.4; Antiviral Cascade -35.4, -36.8, -36.3; Mass Degranulation -35.6, -36.0, -36.2; Agglutination
  -39.4, -38.4, -41.4 (the released five, in their one key: -37.8, -46.7, -41.0, -36.0 and -48.8). They are the same
  wherever on the map they go off: on the heart, six tenths of the way out and at the left edge, each is within half a
  dB of itself in the middle. The infection's, each catching three: Superinfection -36.2, -36.1, -35.6; Biofilm -35.4,
  -35.5, -35.4; Pincer -32.3, -34.9, -33.9; Stealth Rush -37.2, -38.1, -38.0; Outbreak -34.3, -35.8, -35.2. The
  bosses, all nineteen in the heart's key: the arrival between -31.6 and -33.7 dBA (each boss's call has a weight of
  its own, 0.65 to 1.6, set until they agreed, since a low horn needs more than a high voice to be heard as well; the
  released arrival: -37.5), the fall between -32.1 and -35.7 (released: -36.3), and the turn between -33.8 and -38.9
  (the released growl alone: -43.6); six tenths of the way to one side a turn and a fall are within 0.7 dB of
  themselves in the middle. The turns' calls were not levelled one by one. All of these were measured again on the
  final code, after the faults told of below were put right. Before the one in placing, whatever a figure sent to the
  sides was 3 dB down, and the figures were first set by what was measured then: the Complement Cascade and the
  Antiviral Cascade now stand 1.6 and 2.6 dB, and the infection's up to 3.2 dB (Outbreak), above that. (The noise in a
  sound is left to chance, so a figure moves by a few tenths from one rendering to the next, the released ones too.)
- **The busiest moment does not clip.** Twelve seconds rendered through the game's own chain and limiter: a wave under
  pressure, a boss arriving at the third second, sixty shots and thirty kills in six seconds, all five immune
  combinations inside two seconds, the boss turning and falling, the wave cleared and the win. On the final code, the
  released sound: peak 0.4772, -23.4 dB, -32.9 dBA. The new, on seven organs each with a boss (named as the code names
  them): the heart with the colony 0.4029, -23.8 dB, -32.6 dBA; the skin with the granuloma 0.4700, -24.5, -31.2; the
  marrow with the superbug 0.5129, -23.3, -32.3; the kidney with the flu 0.4585, -23.7, -31.1; the stomach with the
  burrower 0.4559, -23.0, -32.7; the eye with HIV 0.4435, -25.3, -30.6; the lungs with the plague 0.4315, -24.2,
  -30.2. No sample reached full scale in any of the eight. As the ear weighs it the new is up to 2.7 dB above the
  released at that moment, on the lungs (the eye: 2.3), whose music is the brightest. (The peaks move from one
  rendering to the next with the noise in the sounds: the rendering before this one gave the released 0.455 and the
  seven 0.404 to 0.546, again with no sample at full scale.)
- **For a phone's speaker.** A phone plays little under 250 Hz, and measured, most of the low drums' energy lay under
  it. The kick was given an overtone an octave up and a knock; the hand drum is tuned an octave higher, on the organ's
  fifth at 165 Hz and above (a test holds it between MIDI 52 and 63), and the drums of the wall bosses are that same
  drum. Measured after it, in a wave: 77% of the energy of the skin's drums lies above 250 Hz, and 22% of the
  marrow's, whose kick stays a low drum.
- **What it asks of the audio.** The same twelve busiest seconds, counted like for like: the released sound made 225
  oscillators and 72 noise sources, and at most 25 sources sounded at once; the new, on the seven pairs, made 289 to
  436 oscillators and 76 to 108 noise sources, and at most 30 to 44 sounded at once. So at its busiest up to three
  quarters more sounds at once than in the released sound, and in the marrow's twelve seconds nearly twice as many
  oscillators are made (436 against 225). The sound effects keep the budget of voices they had (32 at the most, 22 for
  an ordinary sound, 12 for a slight one). Whether the difference is felt on a slow phone was not measured.
- **Found in the real game, and put right.** The first run there showed that every placed sound asked the audio for a
  placing node of its own: up to 1,188 in one boss wave, more than the oscillators, since a node was made even for a
  sound the budget then dropped. Now there are the sixteen places to either side, 32 nodes for the whole session (a
  failing test first: "one place, one node: expected 100 to be 1"); the run after it made 32 in all eleven boss waves
  together.
- **Found by an independent read, and put right.** The finished change was given to a second reader that had not
  written it: an agent that read every changed file, the released versions and the rules that feed the sound, and ran
  nothing. It found two faults, each confirmed here before anything was changed, and smaller matters. One: an
  Antiviral Cascade never got its count. The rules write a mark for each virus the ripple reaches and only then the
  ring that says how many were caught; the sound took the first mark for the combination, played its smallest figure,
  and refused the ring with the count as a second figure inside four tenths of a second. The tutorial's walk showed it
  in the real game (for one cascade that caught three the sound was asked: caught 1, caught 1, caught 3). Now a mark
  that says no count asks for no figure, and a test plays a cascade as the rules themselves write it, where the test
  before it had used rings made by hand and had held the fault in place; in the walks after it the sound was asked
  once, caught 3. Two: a sound placed to either side was 3 dB weaker than the same sound in the middle, and than it
  had been in the released game, because placing shares a sound between the two sides and the middle was not placed at
  all (measured: the level-up chime -48.4 dB in the middle and -51.1 to -51.5 anywhere else); inside a figure, notes
  next to the middle stepped by those 3 dB. Put right by the one gain told of above. Smaller: a replay wound back into
  a boss's fight called the boss again at every wind; two of a wave's bosses turning or falling together stacked their
  calls; every stretch between waves opened on the same bells, where the released music's differed; and music held up
  while the audio ran on was played late all at once (so it was in the released music too, with fewer notes to a
  beat). Each was a failing test first. Left as they are, and listed for the owner below: the budget of voices counts
  who is sounding as a sound starts, and a boss's call can begin before its music on two organs.
- **Found in Apple's engine, and put right.** Every source started is followed to its end in the real-game runs. The
  first such check had followed a few scenes and found none overdue; over all eleven boss waves it found 33 in Apple's
  engine that were never reported ended (of 6,459 started; in Chrome none of 5,911): every one the slow oscillator
  that wavers the pitch of a sung, bowed or blown note, here in the calls of the three bosses whose horn is a reed or
  a whine. Tried alone (.claude/qa-harness/sound/waver.mjs, local): in Apple's engine such an oscillator stopped after
  the one it wavers is never ended (0 of 24, whether laid out at once or a second and a half ahead, whether the page
  holds it or not), stopped together with it mostly (21 of 24), and stopped two hundredths of a second before it
  always (24 of 24); Chrome ends every one. The likely reason is that this engine asks nothing more of an oscillator
  once all it feeds has ended, so that its stop is never reached. What was tried is that it never ends; that a source
  which never ends is also kept, one for every such note for as long as the page is open, is to be presumed and was
  not measured. Every browser on an iPhone or an iPad runs on that engine. The game's own notes, tried the same way:
  none of the slow ones ended for a bowed note, a flute's, a reed's, a whistle's or a whine's (0 of 12 each; the
  whine's two, 0 of 24), and 9 of 12 for a voice's. The tunes of eight organs are played on such tones in every wave
  (the heart's, the skin's and the knee's bowed, the lungs' on a flute, the spleen's and the stomach's on a reed, the
  lymph node's sung, the eye's whistled), and no boss wave reaches a tune, which is how the first check missed it. The
  waver was stopped a twentieth of a second after the oscillator it wavers (three hundredths for the whine, together
  with it for a voice); it is now stopped a twentieth of a second and more before it (src/music.ts; a failing test
  first: the bowed note's waver stopped 0.05 seconds after, where the test asks for 0.02 before). That takes the waver
  only from the last of a note's dying away: by the note's own envelope, 43 dB and more under its peak. After it, in
  Apple's engine: the game's own notes alone, every slow one ended (12 of 12 for each wavering tone, the whine's 24 of
  24); the eleven boss waves again, 5,931 sources started and none overdue; and each organ's music in a wave, its tune
  with it, played for 20 seconds an organ on the listening page so that the tune of its second phrase is reached
  (.claude/qa-harness/sound/tune.mjs, local): 103 wavers started on the eight organs that have them, every one ended,
  and none of 2,851 sources overdue. What the ones that never ended cost before, in memory or otherwise, was not
  measured. The released music has no such notes, so the released game is not touched by this.
- **Tests.** 105 new ones: tests/themes.test.ts (18), tests/figures.test.ts (24) and tests/soundFigures.test.ts (20)
  are new; tests/music.test.ts has 37 where it had 4 and tests/soundEvents.test.ts 16 where it had 6, the ten released
  ones kept under their titles. They hold, among the rest: the heart's released notes; that each organ is played on
  its own instruments and no note of the music is louder than the loudest sound effect; each figure in the organ's
  key, for how many it caught, where it happened; an Antiviral Cascade as the rules write it, heard once for all it
  caught; a boss's arrival on its two drum strokes and its call on the second; the few places a sound is heard from,
  and a placed sound given back what placing takes; nothing lost in a browser that cannot place a sound; a boss
  announced again in a new game, and not in a game first met with it on the map; what was playing let go as the music
  turns; other bells each time; nothing played late in a heap; a waver stopped before the note it wavers.
  tests/sound.test.ts's 14 are untouched and pass. The whole suite on the final code (2027-01-01, 23:09 to 23:11, and
  again from 23:32 to 23:34 after the wording of one comment in src/music.ts was changed, the build coming out byte
  for byte the same): 109 files passed and 8 skipped; 1,789 tests passed, which are the release's 1,684 and the 105,
  and 8 skipped; none failed. The type check is clean.
- **In the real game.** .claude/qa-harness/sound/game.mjs (local) uses the dev server's own hooks: every organ's first
  boss wave is set up and fought in real time at speed 3, the bosses' health set low so that the nodes' own shots
  bring the turn and the fall, and it reads what the music was told (organ, mood, boss), every sound effect called and
  with what, and what the audio was asked to make, every source followed from its start to its end. On the final code
  (2027-01-01, 23:16 to 23:31), in Chrome at an iPhone 14's size, by touch: 11 of 11 as expected (the organ's own
  music, the boss's mood and voice, its arrival called with its kind), the fall heard at all eleven, the turn heard at
  all five whose boss has a second form, the audio running, no error logged by the page; 5,590 sources started, and
  three seconds after the last wave none overdue. In Apple's engine (a WKWebView at 1440 x 900, by the mouse): 11 of
  11 the same, its own audio running, no error logged; 5,931 sources started and none overdue, where the run before
  the waver was put right had 33. Each run made 32 placing nodes in all. Of the five immune combinations these fights
  set off Agglutination alone (7 times in Chrome's run, 27 in Apple's engine's). The tutorial's twelve lessons were
  walked with the new sound in Chrome at the same size, by touch (phone/tutorial-build.mjs, with the sound's calls
  read): all twelve walked and the title up again, no error logged, one audio running, 1,917 sources started and none
  overdue; and all five immune combinations went off in its fights: the Immune Net catching three, Mass Degranulation
  two, Agglutination two twice, the Complement Cascade three times, and the Antiviral Cascade asked for once, with the
  three it caught. And each organ's music in a wave was played in Apple's engine on the listening page, through the
  game's own sound code, 20 seconds an organ, which reaches the tune of its second phrase
  (.claude/qa-harness/sound/tune.mjs, local): the slow oscillators of its wavering notes were counted as they started:
  15 on the heart, 11 on the lungs, 11 on the spleen, 15 on the stomach, 11 on the lymph node, 19 on the skin, 12 on
  the knee and 9 on the eye, and none on the liver, the kidney and the marrow, whose tunes are on a horn and on tines.
  All 103 ended, and of the 2,851 sources started none was overdue four seconds after the music was turned off (two
  were still held: the ambience's own loop and its slow swell, which are never told to stop, as in the released
  sound); no error logged. It was run twice, with the same totals.
- **The build.** Built to a scratch folder (dist/, the released build, is untouched): main-Dn53oF8L.js, 486,779 bytes
  where the released main-0OTA0h7G.js has 462,253 (24,526 more: 5.3%). 27 files, as the released build has (dist/ has
  one more, .nojekyll, which the deploy adds): 22 of them are the released ones byte for byte; the two pages are the
  released ones but for the names of the scripts; and two other scripts, draw and play3d, come out under new names
  with the released code in them, as long as the released ones to the byte and differing from them in 237 and in 17
  places, in the tables of short names by which the scripts share their parts (one name more is shared now). None of
  the harness or of the development hooks is in it. No stored key is new or changed (the sound's one key is dth-sound,
  as before); no rule, number or map is touched, and the sound takes nothing from the game's seeded chance: the rules
  stamp stays gaev5s.
- **Not tried, and not known.** How any of it sounds was not known as it was made: nothing was heard by ear in the
  making. The notes are tested and the levels measured, but whether a tune pleases, an instrument convinces or a
  boss's call suits it is for a listener, and first for the owner (the listening page:
  http://localhost:5180/.claude/qa-harness/sound/audition.html while the dev server runs; headphones for the left and
  right); the owner's answer is told below, under "Heard by the owner". Not tried either: a real phone or tablet, and
  what its speaker makes of it; Safari and Firefox themselves (Apple's engine was driven in a window on this Mac); a
  long session on a phone (the load was counted, not timed), and what the wavers that were never ended cost there
  before they were put right; an ordinary wave of the real game itself in Apple's engine (its eleven boss waves were
  fought there, and each organ's music in a wave was played there on the listening page, through the game's own sound
  code); the eight bosses of endless and the daily in a real fight (their voices were rendered and measured); a duel's
  combinations in a real fight (rendered, measured and held by tests); a replay wound back into a boss's fight, and
  the music held up by a long frame (each held by a test, neither tried in the game).
- **For the owner to weigh** (calls made without asking, as the owner wished for routine decisions; each is easy to
  change). The heart is kept as it was, but for a tune in a wave and a shaker under pressure. Every other organ's key,
  metre, pace, instruments, tune and drums. Kills tuned to the organ's notes, and the fanfares moved into the organ's
  key. Left and right at six tenths. A boss's call waiting up to 1.6 seconds for the music's beat (where a boss comes
  while the calm music of the lungs or the stomach is still playing, that beat can be almost 2 seconds off, and the
  call then begins up to 0.4 seconds before the boss's music). Each boss's call, horn and family. The low drums
  changed for a phone's speaker. The combinations' figures left at the strength they have now that a placed sound is
  as strong as one in the middle: the Complement Cascade and the Antiviral Cascade 1.6 and 2.6 dB, and the infection's
  up to 3.2 dB, above what they were first set by. At its busiest the sound is up to about 3 dB louder to the ear than
  the released on the brightest organs, and up to three quarters more sounds at once. The script is 24 kB larger.
  Noticed and left alone: the budget of voices counts who is sounding as a sound starts, so a figure laid out ahead of
  time (a boss's call) is not counted against a sound that starts before its later notes, and for a moment a few more
  than the 32 can sound (it is a guard for a phone, not a rule of the music); should two kinds of boss ever share the
  map, only the first is called as it arrives (the waves read here send one kind at a time); and, as it was before
  this change, the sound's memory of whether a wave is being fought is kept for the page, not for each game, so the
  wave-cleared chime can sound when a new game is begun after a wave was left in the middle.
- **Heard by the owner.** On 2027-01-01 at 23:37 the work was handed over with the listening page open and the dev
  server running, and with one question: "Once you have listened, does the new sound need changes?" On 2027-01-02 at
  07:11 the owner answered: "It sounds right". What the owner listened to and on what was not said (the listening page
  or the game; speakers or headphones), so the answer is recorded as it was given, for the sound as a whole. Nothing
  but these records was changed after it. The commit and the release came that evening, on the owner's word: told
  next.
- **Released.** Committed to main on 2027-01-02 on the owner's word ("deploy the new sounds", at 18:53), in one commit
  (84a8f90, at 18:59): the sound by itself. Other work in the same checkout, asked for that day and not finished, was
  set aside whole before the commit and put back after the release, checked to the byte; it is no part of this
  release. The whole suite was run once more just before the commit, on the tree as committed: the type check clean,
  1789 tests passed, 8 skipped, none failed. The commit holds: src/themes.ts and src/figures.ts (new), src/music.ts,
  src/sound.ts, src/soundEvents.ts and src/main.ts; tests/themes.test.ts, tests/figures.test.ts and
  tests/soundFigures.test.ts (new), tests/music.test.ts and tests/soundEvents.test.ts; and the three records. Released
  on the same word: pushed at 18:59 and deployed by `npm run deploy` from 18:59 to 19:02 (133 s), in whose own run
  1789 tests passed and 8 were skipped; main is 84a8f90 and gh-pages 72aece1 (0eb381a before). The build released is
  the trial build of 2027-01-01 (main-Dn53oF8L.js): its 27 files are the same, byte for byte. Of the 27 live files one
  still differed from the build 18 s after the deploy (which one was not noted); all 27 were the same 75 s after it,
  and again at 19:24, before this record. The Mac was awake from the owner's word to the last check (the power log has
  no sleep after 18:08). What follows was tried after the release, on the live site and on the itch.io ZIP made anew,
  by touch in the windowless Chrome and by mouse in Apple's engine (a WKWebView, not Safari itself); the game logged
  no error in any of it. None of it was heard by ear (the test Chrome is muted): what is told is what the page asked
  of the audio, counted by a script put into the page before the game runs (the audio contexts, each source started
  and ended, and any source past its time by more than a second, here called overdue). Which sound the game called
  cannot be read on a production build, where no hook attaches: the music's organ and a boss's voice were read on the
  dev server, before the commit.
- **The live site: the twelve lessons.** Until this release the new sound had run in a browser on the dev server only.
  The tutorial was walked to its closing card and back to the title, by touch at an iPhone 14's size in Chrome (19:04
  to 19:06) and by mouse in a 1440 x 900 window in Apple's engine (19:06 to 19:08): each was given the new build
  (main-Dn53oF8L.js), twelve of twelve lessons learned, the tutorial done at the end. In each, one audio context,
  running, and 14 placing nodes. Chrome: 1,924 sources started (1,796 oscillators and 128 of noise), 1,915 of them
  ended as it was read, none overdue. Apple's engine: 1,821 started (1,693 and 128), 1,811 ended, none overdue.
- **A production build: three organs' boss waves.** The dev server sets a boss wave up by a hook, and a production
  build has none, so a stored game was carried over. On the dev server (as it stood that evening, the unfinished work
  in it; the stored game is the career's own save, whose form that work does not touch) a game was stored standing in
  the building phase before the first boss wave of the lungs (the flu), of the bone marrow (the granuloma) and of the
  eye (the herpes virus), twelve nodes built and raised. On the production build each was put into a browser of its
  own, the title's card pressed ("Continue Lungs · wave 6 of 6"), the boss's card answered, the wave started and
  fought at the speed marked ×2 until the page showed it over: the lungs held after 12 or 13 s, the bone marrow fell
  after 33 s and the eye after 26 s, the same in all four settings. On the live site (19:20 to 19:23) 555, 1,239 and
  797 sources were started in the three runs in Chrome, and 553, 1,241 and 784 in Apple's engine; on the itch.io ZIP
  (19:15 to 19:20) 544, 1,243 and 788 in Chrome, and 557, 1,237 and 803 in Apple's engine (each count runs from the
  title to the wave's end). In each of the twelve runs: one audio context, running; at most 47 to 58 sources scheduled
  or sounding at once; three seconds after the end none overdue (8 to 16 still held: loops, and notes within their
  time); no error. This shows that the music and the voices of three more organs are made, and ended in their time, in
  a production build; it does not show which they were.
- **The live site: the returning browsers.** Two test browsers in Chrome, at an iPhone 14's size and in a 1440 x 900
  window, visited the release before at 18:59, half a minute before the deploy began (each served main-0OTA0h7G.js,
  the offline worker in charge). At 19:13, eleven minutes after the deploy ended and fourteen after their visit, each
  was given the new build by itself, nothing cleared, the offline worker in charge, no error.
- **The itch.io ZIP.** Made anew at 19:03 by `npm run itch` from the released source (2,070,532 bytes; 23 entries as
  before: 22 files and their folder; main-80CXG3tP.js; nothing uploaded, no page address in it yet) and tried served
  from a folder, at the same two sizes: the twelve lessons walked in both engines (19:09 to 19:13), twelve of twelve
  in each, the audio running; in Chrome 1,926 sources started and 1,917 ended as it was read, in Apple's engine 1,821
  and 1,811; none overdue. The three boss waves are told above.
- **Not tried on the release**: a real phone or tablet and its speaker, and Safari and Firefox themselves; anything by
  ear; on a production build, which music and which voice played, the other eight organs' boss waves, a boss's second
  form and its fall told apart, endless, the daily and a duel; the title and the layouts at the other sizes (this
  release changes none of them, and the fit check was not run again); a first visit into the campaign, and the game
  with the network cut, on the site; a page left open in a tab and never loaded again (it plays the release before
  until it is loaded again).
