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

## Next step

Phase 2, combat depth: start with the immune activation meter in `src/sim.ts` (state, gain from each combination, decay, the cytokine storm's organ damage past a threshold, all in `CONFIG`), then the five named combinations one at a time, each with its own test and a balance-lab run.
