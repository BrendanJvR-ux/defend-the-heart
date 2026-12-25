import { describe, it, expect } from 'vitest';
import { CONFIG, LEVELS, foundIn, type PathogenType } from '../src/config';
import { endlessWave } from '../src/sim';
import { attackTypesFor, checkPlan, attackVessels } from '../src/attack';

const pylori = (t: PathogenType) => CONFIG.pathogens[t].taxon?.species === 'hpylori';

describe('H. pylori stays in the stomach', () => {
  it('no organ but the stomach sends it, in its own waves or in endless (the burrowing swarm included)', () => {
    for (const L of LEVELS) {
      const own = L.waves.flatMap((w) => w.groups.map((g) => g.type)).filter(pylori);
      if (L.id !== 'stomach') expect(own, L.id).toEqual([]);
      for (let stage = 1; stage <= 40; stage++) for (let n = 1; n <= L.waves.length; n++) {
        const got = endlessWave(LEVELS.indexOf(L), n, stage).groups.map((g) => g.type).filter(pylori);
        if (L.id !== 'stomach') expect(got, `${L.id} stage ${stage} wave ${n}`).toEqual([]);
      }
    }
    expect(foundIn('hpylori', 'stomach')).toBe(true); expect(foundIn('burrower', 'heart')).toBe(false); expect(foundIn('saureus', 'heart')).toBe(true);
  });
  it('attack mode can send it only against the stomach', () => {
    for (let i = 0; i < LEVELS.length; i++) {
      const stomach = LEVELS[i].id === 'stomach', can = attackTypesFor(i);
      expect(can.includes('hpylori'), LEVELS[i].id).toBe(stomach); expect(can.includes('burrower')).toBe(stomach);
      const v = attackVessels(i)[0].id, chk = checkPlan(i, [{ type: 'hpylori', vessel: v, count: 1, delay: 0 }]);
      if (!stomach) { expect(chk.ok).toBe(false); expect(chk.reason).toContain('only in the stomach'); }
    }
  });
});

import { goldFor } from '../src/career';
describe('The stomach\'s gold', () => {
  it('pays three quarters of what its place in the career would (it is easier than the organs round it); the others as before', () => {
    const st = LEVELS.findIndex((l) => l.id === 'stomach');
    expect(goldFor(st, 28, true)).toBe(Math.round((88 * (st + 1) + 4 * 28) * 0.75));
    expect(goldFor(st, 28, false)).toBe(Math.floor(goldFor(st, 28, true) / 4));
    expect(goldFor(st - 1, 20, true)).toBe(88 * st + 80);
    expect(goldFor(st + 1, 20, true)).toBe(88 * (st + 2) + 80);
  });
});

import { newGame, step, STEP, pathogenPos } from '../src/sim';
import { loadLevel, SITES } from '../src/level';
import { act } from '../src/replay';
describe('The burrowing swarm', () => {
  it('surfaces up several vessels at once, and says so once, above the boss and clear of its ring', () => {
    const at = LEVELS.findIndex((l) => l.id === 'stomach'); loadLevel(at);
    const s = newGame(at); s.vary = 7; s.wave = LEVELS[at].waves.length; s.energy = 5000;
    for (const x of SITES.slice(0, 6)) act(s, 'place', x.id, 'iga');
    act(s, 'start');
    let most = 0, words = 0, together = 0;
    for (let t = 0; t < 45 && s.phase === 'combat'; t += STEP) {
      s.heartHp = 28; step(s, STEP);
      const said = s.floaters.filter((f) => f.text === 'Burrowed across!'), up = s.rings.filter((r) => r.kind === 'jump' && r.t < 0.5);
      most = Math.max(most, said.filter((f) => f.t < 0.9).length); together = Math.max(together, up.length);
      for (const f of said.filter((x) => x.t <= STEP * 1.5)) { words++; expect(Math.min(...s.pathogens.filter((p) => p.type === 'burrower').map((p) => { const q = pathogenPos(p); return Math.hypot(q.x - f.x, q.y - 78 - f.y); }))).toBeLessThan(12); }
    }
    expect(together, 'several come up together').toBeGreaterThan(1);
    expect(words, 'and it is said').toBeGreaterThan(0);
    expect(most, 'once').toBe(1);
  });
});
