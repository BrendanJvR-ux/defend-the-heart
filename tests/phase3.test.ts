import { describe, it, expect } from 'vitest';
import { CONFIG, type PathogenType } from '../src/config';
import * as M from '../src/level';
import { newGame, startWave, step, hurt, BOSSES } from '../src/sim';
import { quiet, mk } from './players';

function fight() { const s = newGame(0); s.nodes = []; startWave(s); quiet(s); s.cells = []; return s; }
const v = M.VESSEL_IDS[0];

describe('Later bosses turn at half health', () => {
  it('the later bosses have a second phase; the first organs\' bosses do not', () => {
    const phased = BOSSES.filter((b) => CONFIG.pathogens[b].phase2);
    expect(phased.sort()).toEqual(['burrower', 'granuloma', 'hiv', 'meningo', 'necrotizer']);
    for (const b of phased) { const sp = CONFIG.pathogens[b].phase2!.spill; if (sp) expect(CONFIG.pathogens[sp.type].boss).toBeFalsy(); }
  });
  it('once only, at half: the TB nodule spills two TB, told once even with one up every vessel', () => {
    const s = fight(), a = mk(s, 'granuloma', v, 300), b = mk(s, 'granuloma', M.VESSEL_IDS[1], 300);
    for (const p of [a, b]) p.wallHits = CONFIG.pathogens.granuloma.walled!.hits; // its wall already broken
    hurt(s, a, a.maxHp * 0.4);
    expect(a.phased).toBeFalsy(); expect(s.pathogens.length).toBe(2);
    hurt(s, a, a.maxHp * 0.15);
    expect(a.phased).toBe(true);
    const tb = s.pathogens.filter((p) => p.type === 'mtb');
    expect(tb.length).toBe(2); expect(tb.every((p) => p.vessel === v && p.s < a.s)).toBe(true);
    expect(s.rings.some((r) => r.kind === 'phase')).toBe(true);
    expect(s.notices.filter((n) => n.includes('half health')).length).toBe(1);
    hurt(s, a, 1); expect(s.pathogens.filter((p) => p.type === 'mtb').length).toBe(2);
    s.notices = []; hurt(s, b, b.maxHp * 0.6);
    expect(b.phased).toBe(true); expect(s.notices.filter((n) => n.includes('half health')).length).toBe(0);
  });
  it('a phased meningococcus moves a fifth faster', () => {
    const s = fight(), a = mk(s, 'meningo', v, 100), b = mk(s, 'meningo', M.VESSEL_IDS[1], 100);
    b.hp = b.maxHp * 0.6; hurt(s, b, b.maxHp * 0.2); expect(b.phased).toBe(true);
    const a0 = a.s, b0 = b.s; for (let i = 0; i < 30; i++) step(s, 1 / 30);
    expect((b.s - b0) / (a.s - a0)).toBeCloseTo(CONFIG.pathogens.meningo.phase2!.speed!, 1);
  });
  it('a boss without a second phase never turns', () => {
    const s = fight(), p = mk(s, 'colony' as PathogenType, v, 300);
    hurt(s, p, p.maxHp * 0.7);
    expect(p.phased).toBeFalsy(); expect(s.rings.some((r) => r.kind === 'phase')).toBe(false);
  });
});

describe('A boss destroyed', () => {
  it('leaves its breaking-apart animation, drawn as its kind', () => {
    const s = fight(), p = mk(s, 'hiv', v, 300);
    hurt(s, p, p.maxHp * 2);
    const r = s.rings.find((x) => x.kind === 'bossDown');
    expect(r?.ptype).toBe('hiv');
    expect(s.rings.some((x) => x.kind === 'pop')).toBe(true); // the ink splat it always had stays
  });
});

describe('Boss names in a sentence', () => {
  it('lower case, but abbreviations keep their capitals', async () => {
    const { bossName } = await import('../src/sim');
    expect(bossName('granuloma')).toBe('TB nodule'); expect(bossName('hiv')).toBe('HIV'); expect(bossName('burrower')).toBe('H. pylori swarm');
    expect(bossName('meningo')).toBe('meningococcus'); expect(bossName('necrotizer')).toBe('flesh-eating strep');
  });
});
