import { describe, it, expect } from 'vitest';
import { CONFIG, LEVELS } from '../src/config';
import * as M from '../src/level';
import { newGame, startWave, step, sendUnit, placeNode, levelUpNode, nodeAt, sellCheck, sellNode, sellValue, cancelCheck, resumeGame } from '../src/sim';
import { freshCareer, onOrganEnd, snapshot, favouriteNode, exportCareer, importCareer } from '../src/career';
import { organSummaryHtml, careerStatsHtml, playTime } from '../src/summary';
import { quiet, mk, finishWave } from './players';

const freeSite = (s: ReturnType<typeof newGame>) => M.SITES.find((x) => !nodeAt(s, x.id))!;

describe('Selling a node', () => {
  it('a node placed before this build phase sells for half of what it cost, levels included; a newer one is cancelled instead', () => {
    const s = newGame(0); s.energy = 999;
    const site = freeSite(s);
    placeNode(s, site.id, 'igm');
    expect(cancelCheck(s, site.id).ok).toBe(true); expect(sellCheck(s, site.id).ok).toBe(false);
    const cost = nodeAt(s, site.id)!.cost!;
    // the wave starts: no longer cancellable, and not sellable mid-wave
    startWave(s); quiet(s);
    expect(sellCheck(s, site.id).ok).toBe(false);
    s.phase = 'prep'; for (const n of s.nodes) delete n.paid; // (as the end of the wave leaves it)
    const paid = levelUpNode(s, site.id); for (const n of s.nodes) delete n.paid;
    expect(sellValue(nodeAt(s, site.id)!)).toBe(Math.floor((cost + paid) / 2));
    const e0 = s.energy, back = sellNode(s, site.id);
    expect(back).toBe(Math.floor((cost + paid) / 2)); expect(s.energy).toBe(e0 + back); expect(nodeAt(s, site.id)).toBeUndefined();
  });
  it('a free node sells for nothing, and a sold node\'s cost survives a save', () => {
    const s = newGame(0), free = s.nodes[0];
    expect(sellValue(free)).toBe(0); expect(sellNode(s, free.site)).toBe(0);
    s.energy = 999; const site = freeSite(s); placeNode(s, site.id, 'iga');
    const r = resumeGame(snapshot(s)); expect(nodeAt(r, site.id)!.cost).toBe(CONFIG.nodes.iga.cost);
  });
});

describe('What an organ came to, and the career\'s totals', () => {
  it('counts kills by node type, cells sent, and leaks by vessel, and keeps them through a save', () => {
    const s = newGame(0); startWave(s); quiet(s);
    const v = M.VESSEL_IDS[0];
    s.stock.white = 2; sendUnit(s, 'white', v); s.stock.mast = 1; sendUnit(s, 'mast', v);
    mk(s, 'saureus', v, M.VESSELS[v].length - 1); step(s, 1 / 30);
    expect(s.stats.sent).toEqual({ white: 1, mast: 1 });
    expect(s.stats.leaks).toBe(1); expect(s.stats.leakBy![M.entryOf(v)]).toBe(CONFIG.pathogens.saureus.heartDamage);
    const n = s.nodes[0]; mk(s, 'colony', n.vessel, 10).hp = 0.001;
    for (let k = 0; k < 30 * 20 && !s.stats.nodeKills?.igm; k++) { s.pathogens.forEach((p) => { if (p.vessel === n.vessel) p.s = Math.max(p.s, 1); }); step(s, 1 / 30); }
    const r = resumeGame(snapshot(s));
    expect(r.stats.sent).toEqual({ white: 1, mast: 1 }); expect(r.stats.leaks).toBe(1);
    const html = organSummaryHtml(s, (x) => M.VESSELS[x].name);
    expect(html).toContain('How it went'); expect(html).toContain('1 leak'); expect(html).toContain('Cells sent: 1 white cell, 1 mast cell');
  });

  it('an organ\'s end adds to the totals; a win keeps the fewest leaks; the totals survive a backup', () => {
    const c = freshCareer(), s = newGame(0);
    s.stats.kills = { node: 5, cell: 2 }; s.stats.nodeKills = { igm: 3, igg: 2 }; s.stats.sent = { white: 4 }; s.stats.leaks = 3;
    s.phase = 'victory'; s.goldEarned = 10;
    const paid = onOrganEnd(c, s, '2026-12-08');
    expect(c.totals).toMatchObject({ kills: 7, wins: 1, losses: 0, gold: paid, cells: 4, leaks: 3, nodeKills: { igm: 3, igg: 2 } });
    expect(c.fewest![0]).toBe(3);
    const t = newGame(0); t.stats.leaks = 5; t.phase = 'victory'; onOrganEnd(c, t);
    expect(c.fewest![0]).toBe(3); // a worse game keeps the record
    const u = newGame(0); u.stats.leaks = 1; u.phase = 'defeat'; onOrganEnd(c, u);
    expect(c.fewest![0]).toBe(3); expect(c.totals!.losses).toBe(1); // a loss sets no record
    expect(favouriteNode(c.totals!)).toBe('igm');
    c.totals!.play = 3725;
    const back = importCareer(exportCareer(c))!;
    expect(back.totals).toEqual(c.totals); expect(back.fewest).toEqual(c.fewest);
    const page = careerStatsHtml(back);
    expect(page).toContain('1 h 2 min'); expect(page).toContain(LEVELS[0].organ);
    expect(playTime(30)).toBe('under a minute');
  });
});

describe('A boss destroyed', () => {
  it('is counted, so the page can slow time for a moment', () => {
    const s = newGame(0); startWave(s); quiet(s);
    const b = mk(s, 'meningo', M.VESSEL_IDS[0], 50); b.hp = 0.5;
    s.stock.white = 1; sendUnit(s, 'white', M.VESSEL_IDS[0]);
    for (let k = 0; k < 30 * 30 && b.hp > 0; k++) step(s, 1 / 30);
    expect(s.fx.bossKills).toBe(1);
    finishWave(s);
  });
});
