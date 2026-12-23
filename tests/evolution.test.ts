// The Immune Evolution Update, part 2: the lymph nodes' named forms. Their titles and what each form really adds, the
// forms found (saved with the Field Guide), the marks a node earns, and where the names are shown.
import { describe, it, expect } from 'vitest';
import { CONFIG, LEVELS, NODE_TYPES, type NodeType } from '../src/config';
import * as M from '../src/level';
import { newGame, startWave, step, resumeGame, placeNode, levelUpNode, nodeAt, nodeLevel, IGD, type State } from '../src/sim';
import { snapshot } from '../src/career';
import { EVOLUTION, MAX_LEVEL, ALL_FORMS, MARKINGS, MARKING_IDS, MARK_KILLS, nodeTitle, nodeFullName, fullNameOf, levelGain, levelGainShort, formKey, formKnown, markingsOf } from '../src/evolution';
import { evolutionStrip, defendersHtml, markingsHtml, roleBeside } from '../src/evolutionUi';
import { freshProgress, parseProgress, recordForm, exportBackup, importBackup } from '../src/progress';
import { freshCareer } from '../src/career';
import { organSummaryHtml } from '../src/summary';
import { mk, quiet, finishWave } from './players';

const pic = (t: NodeType, l: number, _skin: string, sil: boolean) => `pic:${t}${l}${sil ? ':silhouette' : ''}`;
const site = (s: State, vessel?: string) => M.SITES.find((x) => !nodeAt(s, x.id) && (!vessel || x.vessel === vessel))!;

describe('Named forms', () => {
  it('every kind of node has three titles, a line for its top form and a note on each form', () => {
    expect(MAX_LEVEL).toBe(CONFIG.nodeLevels.energy.length);
    for (const t of NODE_TYPES) {
      const e = EVOLUTION[t];
      expect(e.titles.length, t).toBe(3); expect(e.forms.length, t).toBe(3); expect(e.motto.length, t).toBeGreaterThan(20);
      expect(e.titles[2], t).toMatch(/^The /);
    }
    const all = NODE_TYPES.flatMap((t) => [...EVOLUTION[t].titles]);
    expect(new Set(all).size).toBe(all.length); // no title used twice
  });
  it('the titles asked for are where they belong, beside the scientific class', () => {
    expect(NODE_TYPES.map((t) => nodeFullName(t, 1))).toEqual(['IgM — Guardian', 'IgG — Hunter', 'IgA — Binder', 'IgE — Spark', 'Interferon — Watchfire', 'Complement — Marker', 'IgD — Messenger']);
    expect(NODE_TYPES.map((t) => nodeTitle(t, 2))).toEqual(['Bastion', 'Marksman', 'Entangler', 'Eruption', 'Beacon', 'Breaker', 'Coordinator']);
    expect(NODE_TYPES.map((t) => nodeTitle(t, 3))).toEqual(['The Citadel', 'The Last Word', 'The Widow', 'The Calamity', 'The Quarantine', 'The Unmaker', 'The Conductor of War']);
    expect(fullNameOf({ type: 'igm', level: 3 })).toBe('IgM — The Citadel'); expect(fullNameOf({ type: 'iga' })).toBe('IgA — Binder');
    expect(EVOLUTION.igm.motto).toBe('Where the bloodstream narrows, the Citadel stands.');
    // the role is said beside a title only where it adds something
    expect(roleBeside('igm')).toBe(''); expect(roleBeside('igg')).toBe('sniper'); expect(roleBeside('igm', 2)).toBe('guardian');
  });
  it('what a form adds is read from the rules, never made up', () => {
    const NL = CONFIG.nodeLevels, pct = (x: number) => Math.round((x - 1) * 100);
    expect(levelGain('igm', 2)).toBe(`+${pct(NL.damage[1])}% damage`);
    expect(levelGain('igm', 3)).toBe(`+${pct(NL.damage[2])}% damage, +${pct(NL.range[2])}% reach`);
    expect(levelGainShort('ige', 3)).toBe(`+${pct(NL.damage[2])}% damage`);
    expect(levelGain('iga', 2)).toBe(`slows to ${Math.round(CONFIG.nodes.iga.slow! * NL.igaSlow[1] * 100)}% speed for ${Math.round(CONFIG.nodes.iga.slowSeconds! * NL.igaSlowTime[1] * 10) / 10}s`);
    expect(levelGain('igd', 2)).toBe(`+${Math.round(IGD.boost[1] * 100)}% for the nodes it boosts`);
    expect(levelGain('igd', 3)).toBe(`+${Math.round(IGD.boost[2] * 100)}% for the nodes it boosts, +${pct(NL.range[2])}% reach`);
  });
});

describe('Evolving a node', () => {
  it('shows its new title and its real gain, and no new rule: price, damage and reach are as before', () => {
    const s = newGame(0); s.energy = 500; const at = site(s); placeNode(s, at.id, 'igm');
    expect(levelUpNode(s, at.id)).toBe(CONFIG.nodeLevels.energy[1]);
    const ring = s.rings.find((r) => r.kind === 'levelUp')!, slip = s.floaters.find((f) => f.slip)!;
    expect([ring.ntype, ring.lv, ring.dur]).toEqual(['igm', 2, 0.8]);
    expect([slip.text, slip.sub, slip.slip]).toEqual(['Bastion', levelGainShort('igm', 2), 'form']);
    s.rings = []; s.floaters = [];
    expect(levelUpNode(s, at.id)).toBe(CONFIG.nodeLevels.energy[2]);
    const top = s.floaters.find((f) => f.slip)!;
    // (the last form too says the one thing it adds, then that it is the last)
    expect([top.text, top.sub, top.slip]).toEqual(['THE CITADEL', `${levelGainShort('igm', 3)} · Maximum Evolution`, 'max']);
    expect(s.rings.find((r) => r.kind === 'levelUp')!.lv).toBe(3);
    expect(s.rings.find((r) => r.kind === 'levelUp')!.dur).toBeGreaterThan(0.8); // the top form's moment is a little longer
    expect(s.rings.find((r) => r.kind === 'levelUp')!.dur).toBeLessThanOrEqual(1.1);
  });
  it('a node remembers the boss it felled, the kill it made at critical health and the wave it led, through a reload', () => {
    const s = newGame(0); s.nodes = []; s.energy = 999;
    const at = site(s, 'left'); placeNode(s, at.id, 'igm');
    startWave(s); quiet(s);
    // (something far off and all but still, so the wave does not end between the kills)
    const far = mk(s, 'virus', M.VESSEL_IDS[M.VESSEL_IDS.length - 1], 0); far.hp = far.maxHp = 1e9; far.slow = 1e-6; far.slowT = 1e9;
    const n = nodeAt(s, at.id)!;
    const a = mk(s, 'virus', 'left', at.at - 30); a.hp = a.maxHp = 1;
    for (let i = 0; i < 200 && (n.kills ?? 0) < 1; i++) step(s, 1 / 30);
    expect(n.kills).toBe(1); expect(n.lastStand ?? 0).toBe(0); expect(markingsOf(n)).toEqual(['firstBlood']);
    // the organ at critical health: the next kill is a last stand
    s.heartHp = Math.max(1, Math.floor(LEVELS[0].hp * CONFIG.vitals.bands[3]) - 1);
    const b = mk(s, 'virus', 'left', at.at - 30); b.hp = b.maxHp = 1;
    for (let i = 0; i < 200 && (n.kills ?? 0) < 2; i++) step(s, 1 / 30);
    expect(n.lastStand).toBe(1);
    // a boss felled (with the organ back in good health, so it is not another last stand)
    s.heartHp = LEVELS[0].hp;
    const boss = mk(s, 'colony', 'left', at.at - 30); boss.hp = 1;
    for (let i = 0; i < 300 && !(n.bossKills ?? 0); i++) step(s, 1 / 30);
    expect(n.bossKills).toBe(1);
    expect(markingsOf(n)).toEqual(['firstBlood', 'giantSlayer', 'lastStand']);
    // the wave ends: it killed the most, so it led the wave, and the summary names it by its title
    s.heartHp = LEVELS[0].hp; s.pathogens = []; s.spawns = []; finishWave(s);
    expect(s.phase).toBe('prep');
    expect(n.mvp).toBe(1);
    expect(s.lastSummary?.mvp).toMatch(/^IgM — Guardian by the /);
    expect(s.lastSummary?.mvpNode).toMatchObject({ type: 'igm', level: 1, site: at.id });
    const back = nodeAt(resumeGame(snapshot(s)), at.id)!;
    expect([back.kills, back.bossKills, back.lastStand, back.mvp]).toEqual([3, 1, 1, 1]);
    expect(markingsOf(back)).toEqual(['firstBlood', 'giantSlayer', 'lastStand', 'mvp']);
  });
  it('the marks: the grandest kill mark only, and each has a name and a reason', () => {
    expect(markingsOf({})).toEqual([]);
    expect(markingsOf({ kills: MARK_KILLS.veteran - 1 })).toEqual(['firstBlood']);
    expect(markingsOf({ kills: MARK_KILLS.veteran })).toEqual(['veteran']);
    expect(markingsOf({ kills: MARK_KILLS.centurion, mvp: 2 })).toEqual(['centurion', 'mvp']);
    for (const m of MARKING_IDS) { expect(MARKINGS[m].name.length).toBeGreaterThan(3); expect(MARKINGS[m].text).toMatch(/\.$/); }
    expect(markingsHtml({})).toBe('');
    expect(markingsHtml({ kills: 30, bossKills: 1 })).toContain('Veteran'); expect(markingsHtml({ kills: 30, bossKills: 1 })).toContain('Giant Slayer');
  });
  it('the organ summary names the best node by its title', () => {
    const s = newGame(0); s.energy = 500; const at = site(s); placeNode(s, at.id, 'iga'); levelUpNode(s, at.id); levelUpNode(s, at.id);
    nodeAt(s, at.id)!.kills = 7; expect(nodeLevel(nodeAt(s, at.id)!)).toBe(3);
    expect(organSummaryHtml(s, (v) => `the ${v} vessel`)).toContain('Best node: <b>IgA — The Widow</b>');
  });
});

describe('Forms found', () => {
  it('a form is found the first time a node reaches it; the first form is always known', () => {
    expect(ALL_FORMS.length).toBe(NODE_TYPES.length * 3); expect(formKey('igm', 3)).toBe('igm:3');
    const p = freshProgress();
    expect(formKnown(p.forms, 'igm', 1)).toBe(true); expect(formKnown(p.forms, 'igm', 2)).toBe(false);
    expect(recordForm(p, 'igm', 1)).toBe(false); expect(p.forms).toBeUndefined();
    expect(recordForm(p, 'igm', 2)).toBe(true); expect(recordForm(p, 'igm', 2)).toBe(false);
    expect(recordForm(p, 'iga', 3)).toBe(true);
    expect(p.forms).toEqual(['igm:2', 'iga:3']);
    expect(formKnown(p.forms, 'igm', 2)).toBe(true); expect(formKnown(p.forms, 'igm', 3)).toBe(false); expect(formKnown(p.forms, 'iga', 3)).toBe(true);
  });
  it('they are saved with the Field Guide, checked on the way back in, and ride in a backup; an older save reads as before', () => {
    const p = freshProgress(); recordForm(p, 'igm', 2); recordForm(p, 'ige', 3);
    expect(parseProgress(JSON.stringify(p))!.forms).toEqual(['igm:2', 'ige:3']);
    expect(parseProgress(JSON.stringify({ ...p, forms: ['igm:2', 'igm:2', 'nope:9', 7, 'igm:4'] }))!.forms).toEqual(['igm:2']);
    const old = { version: 1, seals: { heart: ['clear'] }, seen: ['virus'], methods: {}, stewardship: false, abxProfile: 'standard' };
    expect(parseProgress(JSON.stringify(old))).toEqual({ ...freshProgress(), seals: { heart: ['clear'] }, seen: ['virus'] });
    const back = importBackup(exportBackup(freshCareer(), p))!;
    expect(back.progress!.forms).toEqual(['igm:2', 'ige:3']);
  });
  it('the strip in a node\'s panel marks the form it has, and keeps the top form a silhouette with no name until it is found', () => {
    const one = evolutionStrip('igm', 1, undefined, 'classic', pic);
    expect(one).toContain('pic:igm1'); expect(one).toContain('pic:igm2'); expect(one).toContain('pic:igm3:silhouette');
    expect(one).toContain('Guardian'); expect(one).toContain('Bastion'); expect(one).not.toContain('Citadel'); expect(one).toContain('Final form');
    expect(one).toMatch(/<li class="now"[^>]*><img alt="" src="pic:igm1"/);
    const found = evolutionStrip('igm', 2, ['igm:3'], 'classic', pic);
    expect(found).toContain('The Citadel'); expect(found).not.toContain('silhouette'); expect(found).toMatch(/<li class="now"[^>]*><img alt="" src="pic:igm2"/);
    // a node at its top form shows it, found or not (it is on the map in front of the player)
    expect(evolutionStrip('iga', 3, undefined, 'classic', pic)).toContain('The Widow');
  });
  it('the Field Guide lists every kind shown so far, its forms found and the top form\'s line once it is found', () => {
    const none = defendersHtml(undefined, ['igm', 'igg'], pic);
    expect(none).toContain('2 of 6 forms found'); expect(none).not.toContain('Citadel'); expect(none).not.toContain(EVOLUTION.igm.motto);
    expect(none).toContain('pic:igm2:silhouette'); expect(none).toContain('pic:igg3:silhouette');
    const some = defendersHtml(['igm:2', 'igm:3'], ['igm', 'igg'], pic);
    expect(some).toContain('4 of 6 forms found'); expect(some).toContain('The Citadel'); expect(some).toContain(EVOLUTION.igm.motto);
    expect(some).toContain(levelGain('igm', 3)); expect(some).not.toContain('The Last Word');
    expect(defendersHtml(ALL_FORMS, NODE_TYPES, pic).match(/class="defender"/g)!.length).toBe(NODE_TYPES.length);
  });
});

import { formScale, evolveScale } from '../src/evolveAnim';
describe('an evolved node is larger, and grows into its form', () => {
  it('the second form is about 15% larger than the first, the third 25 to 35% larger', () => {
    expect(formScale(1)).toBe(1);
    expect(formScale(2)).toBeCloseTo(1.15, 2);
    expect(formScale(3)).toBeGreaterThanOrEqual(1.25); expect(formScale(3)).toBeLessThanOrEqual(1.35);
  });
  it('evolving: it draws in below its old size, swells past its new one, and settles on it', () => {
    const from = formScale(1), to = formScale(2), at = (k: number) => evolveScale(k, from, to);
    expect(at(0)).toBeCloseTo(from, 5);
    const xs = Array.from({ length: 101 }, (_, i) => at(i / 100));
    expect(Math.min(...xs.slice(0, 30))).toBeLessThan(from * 0.92); // contracts first
    expect(Math.max(...xs)).toBeGreaterThan(to * 1.05); // then swells past its new size
    expect(xs.indexOf(Math.min(...xs))).toBeLessThan(xs.indexOf(Math.max(...xs)));
    for (let k = 0.8; k <= 1.0001; k += 0.05) expect(at(k)).toBeCloseTo(to, 3); // and rests there
    // no jump from one frame to the next (a 60th of a second of a 0.8 s moment)
    for (let i = 1; i < xs.length; i++) expect(Math.abs(xs[i] - xs[i - 1])).toBeLessThan(0.06);
    expect(evolveScale(2, from, to)).toBe(to); expect(evolveScale(-1, from, to)).toBe(from);
  });
});
