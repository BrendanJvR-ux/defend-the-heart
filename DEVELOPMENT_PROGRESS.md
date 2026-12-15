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

Still to do in Phase 1: infected vessels looking worse, node evolution by level, a vitals panel with the wave preview
and active synergies (after Phase 2 adds synergies), per-organ idle animations beyond the heart, lungs and eye
(liver regeneration, kidney perfusion, marrow cell production), adaptive music by pressure.

## Phase 2: combat depth (done, 2026-12-15)

All in `src/synergy.ts`, every number in `CONFIG.synergy`. Nothing uses the game's random source, so a game still
plays out the same every time (tested).

| Item | Status | Notes |
|---|---|---|
| Complement Cascade (IgG + Complement) | ✅ | an IgG strike on a pathogen with 3+ marks bursts it (9 a mark) and spreads to marked pathogens within 80 (6 a mark), on from any it kills, 3 deep at most; the marks are spent, each pathogen caught once. Drawn as rings of protein pores and torn membrane |
| Immune Net (IgA + Neutrophil) | ✅ | a neutrophil engulfing an IgA-slowed bacterium takes one more slowed bacterium within 70, free (no bosses). A mesh drawn tight |
| Antiviral Cascade (Interferon + Lymphocyte) | ✅ | a lymphocyte's kill inside an interferon field ripples 3 hops to the nearest virus in a field within 120 (a boss loses 8%). Green ripples |
| Mass Degranulation (IgE + Mast cell) | ✅ | a mast cell bursting by a pathogen an IgE struck in the last 3 s does ×1.5 over ×1.25 the reach and stuns for 1 s; once every 5 s. A watercolour bloom and an ink shockwave |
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

Not done from Phase 2: "controlled camera emphasis" (the view leaning to a combination; it already leans to bosses),
and upgrades that interact with activation (they belong to Phase 4's upgrade cards).

## Next step

Phase 3, bosses: start with a boss behaviour architecture in `src/bosses.ts`/`src/sim.ts` (phases by health, telegraphed
attacks with a wind-up the player can see, per-boss rewards), then the seven archetypes one at a time (Superbug,
Trojan, Colony, Parasite, Mimic, Plague, Cytokine Storm), each tested and run through the lab, then the final boss.
