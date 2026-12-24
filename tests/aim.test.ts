// Aiming an IgG: only the bacteria that come to this organ are in sight, and one press does it, with a target that has to
// be borrowed paid for in that same press (src/aim.ts).
import { describe, expect, it } from 'vitest';
import { BACTERIA, CONFIG, LEVELS, type BacteriumType, type PathogenType } from '../src/config';
import { aimChoices, aimRow, aimListHtml } from '../src/aim';
import { defenderPerks, launchDefence } from '../src/attack';
import { organBacteria } from '../src/career';
import { newGame, nodeCost, placeNode, waveSpawns, type State } from '../src/sim';
import { SITES } from '../src/level';

const LIVER = 2, pics = { bug: (t: PathogenType) => `[${t}]`, look: (b: BacteriumType) => `{${b}}` };
const free = (s: State) => SITES.find((x) => !s.nodes.some((n) => n.site === x.id))!.id;
const list = (s: State, mode: 'aim' | 'reaim' = 'aim', site = free(s), coming: { type: PathogenType }[] = []) => {
  const c = aimChoices(s, coming), row = (b: BacteriumType) => aimRow(s, b, mode, site);
  return aimListHtml(mode, c.here.map(row), c.rest.map(row), pics);
};
const button = (h: string, b: BacteriumType) => h.match(new RegExp(`<button[^>]*data-target="${b}".*?</button>`, 's'))![0];

describe('What an IgG is worth aiming at', () => {
  it('on every organ: the bacteria its waves bring, and all the others apart from them', () => {
    LEVELS.forEach((_, i) => {
      const { here, rest } = aimChoices(newGame(i), []);
      expect([...here].sort(), LEVELS[i].id).toEqual([...organBacteria(i)].sort());
      expect([...here, ...rest].sort()).toEqual([...BACTERIA].sort()); expect(rest.length).toBeGreaterThan(0);
    });
  });
  it('a bacterium a placed IgG is aimed at is there too, and so is what a wave brings from elsewhere', () => {
    const s = newGame(LIVER); s.energy = 999; s.borrowed.push('mtb'); expect(placeNode(s, free(s), 'igg', ['mtb'])).toBe(true);
    expect(aimChoices(s, []).here).toContain('mtb');
    // (an endless stage's boss is drawn from every organ's: its species counts)
    const boss = (Object.keys(CONFIG.pathogens) as PathogenType[]).find((t) => CONFIG.pathogens[t].boss && CONFIG.pathogens[t].taxon && !organBacteria(LIVER).includes(CONFIG.pathogens[t].taxon!.species))!;
    expect(aimChoices(newGame(LIVER), [{ type: boss }]).here).toContain(CONFIG.pathogens[boss].taxon!.species);
  });
  it('against a shared outbreak, what is in it; against the AI, everything it could send', () => {
    const g = launchDefence(LIVER, null)!; const { here } = aimChoices(g, []);
    expect(here.length).toBeGreaterThan(organBacteria(LIVER).length);
    expect(defenderPerks(LIVER).targets.every((b) => here.includes(b))).toBe(true);
    const plan = launchDefence(LIVER, null)!; plan.plan = waveSpawns(1, 0); expect(aimChoices(plan, plan.plan).here.length).toBeLessThan(here.length);
  });
});

describe('The list', () => {
  it('shows what comes here, and folds the rest away under one line', () => {
    const h = list(newGame(LIVER)), [seen, folded] = h.split('<details');
    for (const b of organBacteria(LIVER)) expect(seen).toContain(`data-target="${b}"`);
    expect(folded).toMatch(/<summary>Not in this organ \(\d+\)<\/summary>/); for (const b of BACTERIA.filter((x) => !organBacteria(LIVER).includes(x))) { expect(seen).not.toContain(`data-target="${b}"`); expect(folded).toContain(`data-target="${b}"`); }
  });
  it('says of each what its wall and shape are, and how many IgG are aimed at it', () => {
    const s = newGame(LIVER); s.energy = 999; placeNode(s, free(s), 'igg', ['saureus']);
    const b = button(list(s), 'saureus'); expect(b).toMatch(/thick-walled/i); expect(b).toContain('1 of 2 aimed at it'); expect(b).toContain('[saureus]{saureus}');
  });
  it('a target to be borrowed is borrowed and aimed at in one press, its price in sight', () => {
    const s = newGame(LIVER); s.energy = 999; const b = button(list(s), 'ecoli');
    expect(b).toContain('data-act="aim"'); expect(b).toContain(`+${CONFIG.borrowTargetEnergy} energy to borrow its target`); expect(b).not.toMatch(/<button[^>]* disabled/);
    expect(list(s)).not.toContain('data-act="borrow"');
  });
  it('one that cannot be paid for says so where it stands, both prices together', () => {
    const s = newGame(LIVER), need = nodeCost(s, 'igg') + CONFIG.borrowTargetEnergy; s.energy = need - 1;
    const b = button(list(s), 'ecoli'); expect(b).toMatch(/<button[^>]* disabled/); expect(b).toContain(`Needs ${need} energy (you have ${need - 1}).</small>`);
    expect(button(list(s), 'saureus')).not.toMatch(/<button[^>]* disabled/);
  });
  it('one with its full number of IgG says that', () => {
    const s = newGame(LIVER); s.energy = 999; for (let i = 0; i < CONFIG.iggPerTarget; i++) placeNode(s, free(s), 'igg', ['saureus']);
    const b = button(list(s), 'saureus'); expect(b).toMatch(/<button[^>]* disabled/); expect(b.replace(/<[^>]+>/g, '')).toMatch(/2 IgG|two IgG|At most/i);
  });
  it('re-aiming: the target it has is marked, not refused in words, and the fee is the re-aiming\'s', () => {
    const s = newGame(LIVER); s.energy = 999; const at = free(s); placeNode(s, at, 'igg', ['saureus']);
    const h = list(s, 'reaim', at); expect(button(h, 'saureus')).toContain('aimed here now'); expect(button(h, 'ecoli')).toContain('data-act="reaim"');
    s.energy = CONFIG.borrowTargetEnergy + CONFIG.iggRetarget - 1; expect(button(list(s, 'reaim', at), 'ecoli')).toContain(`Needs ${CONFIG.borrowTargetEnergy + CONFIG.iggRetarget} energy`);
  });
});
