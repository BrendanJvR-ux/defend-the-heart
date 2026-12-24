// Organ mastery: three permanent seals per organ (clearing it, and two tactics suited to its vessels, waves and
// mechanic), plus the late-game Stewardship challenge. Each seal's words and its check live together, so what the
// player is told is what the game measures. Pure functions of the game state; awarded only when an organ is won.
import { CONFIG, LEVELS } from './config';
import { type State, totalWaves, levelDef, lodgeCost } from './sim';

export interface Seal {
  id: string;
  title: string;
  /** What the player must do, as shown before and during a run. */
  goal: string;
  /** At the end of a won run: was it met? */
  met: (s: State) => boolean;
  /** Progress so far in this run, for the panel ('' when there is nothing to count yet). */
  progress?: (s: State) => string;
}

const lostIn = (s: State, ...waves: number[]) => waves.reduce((a, w) => a + (s.stats.waveLoss[w] ?? 0), 0);
const last = (s: State) => totalWaves(s);
const IN_WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
const clearSeal = (title: string, organ: string): Seal => {
  const L = LEVELS.find((x) => x.id === organ)!;
  return { id: 'clear', title, goal: `Clear all ${IN_WORDS[L.waves.length] ?? L.waves.length} waves of ${L.title.replace(/^The /, 'the ')}.`, met: () => true };
};
const count = (n: number, of: number, what: string) => `${Math.min(n, of)} of ${of} ${what}`;

/** Each organ's three seals: clearing it first, then its two tactics. */
export const SEALS: Record<string, Seal[]> = {
  heart: [
    clearSeal('First Defence', 'heart'),
    { id: 'pulseEvery', title: 'Rapid Response', goal: 'In one run, send a neutrophil in every wave of the heart.',
      met: (s) => s.stats.pulses >= LEVELS[s.level].waves.length, progress: (s) => count(s.stats.pulses, LEVELS[s.level].waves.length, 'waves with a neutrophil sent') },
    { id: 'lean', title: 'Lean Defence', goal: 'Clear the heart without buying a mast cell in that run.',
      met: (s) => s.stats.mastsBought === 0, progress: (s) => (s.stats.mastsBought ? 'A mast cell was bought this run: not this time.' : 'No mast cell bought so far.') },
  ],
  lungs: [
    clearSeal('Clear Breathing', 'lungs'),
    { id: 'secondWind', title: 'Second Wind', goal: 'Clear the lungs buying three cells at most: let the nodes do the work.',
      met: (s) => s.stats.unitsBought <= 3, progress: (s) => `${s.stats.unitsBought} cell${s.stats.unitsBought === 1 ? '' : 's'} bought (three at most)` },
    { id: 'clearAirways', title: 'Clear Airways', goal: 'Lose no health in the last wave, the mother virus.',
      met: (s) => lostIn(s, last(s)) === 0, progress: (s) => (s.wave < last(s) ? 'The last wave is still to come.' : `${lostIn(s, last(s))} health lost in the last wave.`) },
  ],
  liver: [
    clearSeal('Portal Guard', 'liver'),
    { id: 'gallbladder', title: 'Gallbladder Intact', goal: 'Clear the liver without its gallbladder bursting.',
      met: (s) => s.bile.length === 0, progress: (s) => (s.bile.length ? 'The gallbladder has burst: not this time.' : 'The gallbladder is intact.') },
    { id: 'fullRecovery', title: 'Full Recovery', goal: 'Finish with the liver at full health (it regrows 2 after each wave).',
      met: (s) => s.heartHp >= levelDef(s).hp, progress: (s) => `${s.heartHp} of ${levelDef(s).hp} health now.` },
  ],
  kidney: [
    clearSeal('Filtered', 'kidney'),
    { id: 'cleanFilter', title: 'Clean Filter', goal: 'Clear the kidney with no white cell infected by a hijacker.',
      met: (s) => s.stats.infections === 0, progress: (s) => (s.stats.infections ? `${s.stats.infections} cell${s.stats.infections === 1 ? '' : 's'} infected: not this time.` : 'No cell infected so far.') },
    { id: 'strongFinish', title: 'Strong Finish', goal: 'Lose no health in the last two waves, when the pathogens are toughest.',
      met: (s) => lostIn(s, last(s) - 1, last(s)) === 0, progress: (s) => (s.wave < last(s) - 1 ? 'The last two waves are still to come.' : `${lostIn(s, last(s) - 1, last(s))} health lost in the last two waves.`) },
  ],
  spleen: [
    clearSeal('Capsules Cleared', 'spleen'),
    // (kept under its old id, so a seal earned for the old rule stays earned)
    { id: 'noReplacements', title: 'Counterattack', goal: 'Have the white cells the spleen sends back finish off 6 pathogens.',
      met: (s) => (s.stats.backKills ?? 0) >= 6, progress: (s) => count(s.stats.backKills ?? 0, 6, 'finished by cells the spleen sent back') },
    { id: 'capsuleBreaker', title: 'Capsule Breaker', goal: 'Defeat 12 bacteria with the final blow from an IgG node.',
      met: (s) => s.stats.iggKills >= 12, progress: (s) => count(s.stats.iggKills, 12, 'bacteria finished by IgG') },
  ],
  marrow: [
    clearSeal('Marrow Held', 'marrow'),
    { id: 'noLodging', title: 'No Lodging', goal: 'Clear the marrow with no TB lodged in it.',
      met: (s) => !s.lodged.mtb, progress: (s) => (s.lodged.mtb ? `${s.lodged.mtb} lodged: not this time.` : 'None lodged so far.') },
    { id: 'fullMuster', title: 'Full Muster', goal: 'Have five white cells out on vessels at once.',
      met: (s) => s.stats.maxOut >= 5, progress: (s) => count(s.stats.maxOut, 5, 'cells out at once, at most') },
  ],
  stomach: [
    clearSeal('Acid Bath', 'stomach'),
    { id: 'noUlcers', title: 'No Ulcers', goal: 'Clear the stomach with no H. pylori lodged in it.',
      met: (s) => !s.lodged.hpylori, progress: (s) => (s.lodged.hpylori ? `${s.lodged.hpylori} lodged: not this time.` : 'None lodged so far.') },
    { id: 'acidTest', title: 'Acid Test', goal: 'Let the acid deal the final blow to 10 pathogens.',
      met: (s) => (s.stats.kills.organ ?? 0) >= 10, progress: (s) => count(s.stats.kills.organ ?? 0, 10, 'finished by the acid') },
  ],
  lymphnode: [
    clearSeal('Defences Held', 'lymphnode'),
    { id: 'fullStrength', title: 'Full Strength', goal: 'Never let a lymph node weaken below 80% (each pathogen reaching the node weakens its vessel\'s nodes by 10%).',
      met: (s) => s.stats.minPower >= 0.8 - 1e-9, progress: (s) => `Weakest node so far: ${Math.round(s.stats.minPower * 100)}%.` },
    { id: 'pulseDiscipline', title: 'Hands Off', goal: 'Clear the lymph node without sending a neutrophil.',
      met: (s) => s.stats.pulses === 0, progress: (s) => (s.stats.pulses ? 'A neutrophil was sent this run: not this time.' : 'No neutrophil sent so far.') },
  ],
  skin: [
    clearSeal('Wounds Closed', 'skin'),
    { id: 'closeQuarters', title: 'Close Quarters', goal: 'Let white cells (white cells and neutrophils) deal the final blow to 25 pathogens.',
      met: (s) => (s.stats.kills.cell ?? 0) + (s.stats.kills.pulse ?? 0) >= 25, progress: (s) => count((s.stats.kills.cell ?? 0) + (s.stats.kills.pulse ?? 0), 25, 'finished by white cells') },
    { id: 'fieldRations', title: 'Field Rations', goal: 'Clear the skin without buying any cells.',
      met: (s) => s.stats.unitsBought === 0, progress: (s) => (s.stats.unitsBought ? 'A cell was bought this run: not this time.' : 'No cell bought so far.') },
  ],
  knee: [
    clearSeal('Sound Joint', 'knee'),
    { id: 'dryJoint', title: 'Dry Joint', goal: 'Clear the knee with no bacterium settled in the joint.',
      met: (s) => lodgeCost(s) === 0, progress: (s) => (lodgeCost(s) ? `Settled in the joint: −${lodgeCost(s)} a wave. Not this time.` : 'Nothing settled in the joint so far.') },
    { id: 'noFever', title: 'Cool Knee', goal: 'Clear the knee without raising a fever.',
      met: (s) => !s.feverUsed, progress: (s) => (s.feverUsed ? 'A fever was raised this run: not this time.' : 'No fever so far.') },
  ],
  eye: [
    clearSeal('Clear Sight', 'eye'),
    { id: 'readTheSigns', title: 'Eye Drops', goal: 'Use an antibiotic dose in every wave of the eye (the antibiotics are researched in the laboratory).',
      met: (s) => s.stats.doseWaves.length >= totalWaves(s), progress: (s) => count(s.stats.doseWaves.length, totalWaves(s), 'waves treated') },
    { id: 'sharpEyed', title: 'Sharp-Eyed', goal: 'Finish with at most 3 health lost.',
      met: (s) => s.heartHp >= levelDef(s).hp - 3, progress: (s) => `${levelDef(s).hp - s.heartHp} health lost so far.` },
  ],
};

/** The Stewardship challenge, set by one late organ once the local antibiotic is unlocked. */
export const STEWARDSHIP = {
  organ: CONFIG.antibiotic.stewardship.organ,
  wave: CONFIG.antibiotic.stewardship.wave,
  title: 'Careful use',
  goal: `Clear the organ. During the marked wave (wave ${CONFIG.antibiotic.stewardship.wave}), use exactly one antibiotic dose and defeat at least ${CONFIG.antibiotic.stewardship.kills} bacteria with that dose.`,
  met: (s: State) => s.stats.stewardDoses === 1 && s.stats.stewardKills >= CONFIG.antibiotic.stewardship.kills,
  progress: (s: State) => (s.wave < CONFIG.antibiotic.stewardship.wave ? 'The marked wave is still to come.'
    : `${s.stats.stewardDoses} dose${s.stats.stewardDoses === 1 ? '' : 's'} in the marked wave · ${s.stats.stewardKills} bacteri${s.stats.stewardKills === 1 ? 'um' : 'a'} defeated by ${s.stats.stewardDoses > 1 ? 'them' : 'it'} (${CONFIG.antibiotic.stewardship.kills} needed, with exactly one dose).`),
};
export const stewardshipOpen = (s: State) => !!s.perks.antibiotic && !s.endless && LEVELS[s.level].id === STEWARDSHIP.organ;

/** The seals a won campaign run earns (endless stages earn none). */
export function sealsEarned(s: State): string[] {
  if (s.phase !== 'victory' || s.endless) return [];
  return (SEALS[LEVELS[s.level].id] ?? []).filter((x) => x.met(s)).map((x) => x.id);
}
/** How this game stands on each seal of its organ still to earn (and the antibiotic one), for the organ's Atlas page. */
export function atlasRunNotes(s: State, p: { seals: Record<string, string[]>; stewardship: boolean }): Record<string, string> {
  const out: Record<string, string> = {}, L = LEVELS[s.level], got = p.seals[L.id] ?? [];
  if (s.endless) return out;
  for (const x of SEALS[L.id]) if (!got.includes(x.id) && x.progress) out[x.id] = x.progress(s);
  if (stewardshipOpen(s) && !p.stewardship) out.stewardship = STEWARDSHIP.progress(s);
  return out;
}
