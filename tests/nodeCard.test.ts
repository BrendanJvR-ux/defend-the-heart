// The card of a placed lymph node: what it is, what it does now, what evolving it adds and costs, and what it fires at.
// Every number on it must be the rules' own.
import { describe, it, expect } from 'vitest';
import { CONFIG, NODE_TYPES, igaHold, type BacteriumType, type NodeType } from '../src/config';
import * as M from '../src/level';
import { newGame, startWave, step, levelUpPrice, nodeRange, PRIORITIES, type LymphNode, type State } from '../src/sim';
import { EVOLVED, EVOLUTION, nodeTitle } from '../src/evolution';
import { figuresOf, gainsOf, kindLine, nodeCardHtml, type CardView } from '../src/nodeCard';
import { inspectHtml } from '../src/inspect';
import { mk, quiet } from './players';

const V0 = M.VESSEL_IDS[0], SITES0 = M.SITES.filter((x) => x.vessel === V0 && x.index >= 0);
function stand(s: State, type: NodeType, lv: 1 | 2 | 3 = 1, site = SITES0[1], targets: BacteriumType[] = ['ecoli']): LymphNode {
  const n: LymphNode = { id: s.nextId++, site: site.id, vessel: site.vessel, type, cd: 0, flash: 0, targets: type === 'igg' ? targets : [], wavesFought: 0, ...(lv > 1 ? { level: lv as 2 | 3 } : {}) };
  s.nodes.push(n); return n;
}
const game = () => { const s = newGame(0); s.nodes = []; s.energy = 500; return s; };
const view: CardView = { vessel: 'Aorta', pic: (t, l, _s, hidden) => `pic:${t}${l}${hidden ? ':silhouette' : ''}`, bug: (b) => `<img src="bug:${b}">` };
const card = (s: State, n: LymphNode, over: Partial<CardView> = {}) => nodeCardHtml(s, n, { ...view, ...over });
const text = (h: string) => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const fig = (s: State, n: LymphNode, id: string) => figuresOf(s, n).find((f) => f.id === id)?.value;

describe('A node\'s figures', () => {
  it('the damage on the card is what a pathogen loses to its next hit, at every form, with research and an IgD near', () => {
    for (const type of ['igm', 'igg', 'iga', 'ige', 'cmp'] as const) for (const lv of [1, 2, 3] as const) {
      const s = game(); s.perks = { ...s.perks, dmg: { ...s.perks.dmg, [type]: 1.3 } }; const n = stand(s, type, lv), d = stand(s, 'igd', 1, SITES0[2]);
      expect(d.site).not.toBe(n.site);
      startWave(s); quiet(s); const p = mk(s, 'ecoli', V0, M.nearestOnVessel(M.VESSELS[V0], SITES0[1].anchor).s);
      p.hp = p.maxHp = 1e6; p.slow = 1e-9; p.slowT = 1e9; mk(s, 'ecoli', M.VESSEL_IDS[2], 5);
      const said = Number(fig(s, n, 'damage')); let before = p.hp;
      for (let k = 0; k < 120 && p.hp === before; k++) { before = p.hp; step(s, 1 / 60); }
      expect(before - p.hp, `${type} ${lv}`).toBeGreaterThan(0); expect(Math.abs(before - p.hp - said), `${type} ${lv}: ${before - p.hp} said ${said}`).toBeLessThanOrEqual(said >= 10 ? 0.5 : 0.05);
    }
  });
  it('says only what matters for its kind', () => {
    const ids = (t: NodeType) => { const s = game(); return figuresOf(s, stand(s, t)).map((f) => f.id); };
    expect(ids('igm')).toEqual(['damage', 'every', 'reach']); expect(ids('igg')).toEqual(['damage', 'every', 'reach']);
    expect(ids('iga')).toEqual(['damage', 'every', 'slow', 'reach']); expect(ids('ige')).toEqual(['damage', 'every', 'waves', 'reach']);
    expect(ids('cmp')).toEqual(['damage', 'every', 'mark', 'reach']);
    // interferon fires nothing: a second in its field, and how slow its viruses go; an IgD only lifts the others
    expect(ids('ifn')).toEqual(['damage', 'slow', 'reach']); expect(ids('igd')).toEqual(['boost', 'boosts', 'reach']);
  });
  it('an IgA says how slow and for how long, an IgE the waves it has left, an IgD whom it lifts', () => {
    const s = game(), a = stand(s, 'iga', 3), h = igaHold(3); expect(fig(s, a, 'slow')).toBe(`${Math.round(h.to * 100)}%`);
    const e = stand(s, 'ige', 2, SITES0[0]); e.wavesFought = 1; expect(fig(s, e, 'waves')).toBe(String((CONFIG.nodes.ige.burnsOutAfter ?? 2) + 1 - 1));
    const near = M.SITES.filter((x) => [SITES0[0], SITES0[1]].every((o) => x !== o && M.dist(x, o) <= CONFIG.nodes.igd.range))[0];
    const d = stand(s, 'igd', 1, near); expect(fig(s, d, 'boost')).toBe('+20%'); expect(fig(s, d, 'boosts')).toBe('2');
  });
});

describe('What evolving adds', () => {
  it('lists what changes, from what to what, and nothing that stays', () => {
    const s = game(), n = stand(s, 'igm');
    expect(gainsOf(s, n).map((g) => g.id)).toEqual(['damage']); expect(gainsOf(s, n)[0]).toMatchObject({ from: '10', to: '11' });
    n.level = 2; expect(gainsOf(s, n).map((g) => g.id)).toEqual(['damage', 'reach']);
    expect(gainsOf(s, n)[1]).toMatchObject({ from: String(CONFIG.nodes[n.type].range), to: String(Math.round(nodeRange(s, { ...n, level: 3 }))) });
    n.level = 3; expect(gainsOf(s, n)).toEqual([]);
    const d = stand(s, 'igd', 1, SITES0[2]); expect(gainsOf(s, d)).toEqual([]); d.level = 2; expect(gainsOf(s, d).map((g) => g.id)).toEqual(['boost', 'reach']);
  });
});

describe('The card', () => {
  it('names the node, its form and place, its ability, the next form with its exact benefits and price, and what it fires at', () => {
    for (const t of NODE_TYPES) for (const lv of [1, 2] as const) {
      const s = game(), n = stand(s, t, lv), h = card(s, n, { found: [`${t}:3`] }), said = text(h);
      expect(said, t).toContain(`${CONFIG.nodes[t].short} — ${nodeTitle(t, lv)}`); expect(said).toContain(`Form ${lv} of 3`); expect(said.toLowerCase()).toContain('aorta');
      if (lv === 2) expect(said).toContain(EVOLVED[t][0].name);
      expect(said).toContain(`Evolve into ${nodeTitle(t, lv + 1)}`); expect(said).toContain(EVOLVED[t][lv - 1].text); expect(h).toMatch(new RegExp(`data-act="levelUp"[^>]*>`));
      expect(said).toContain(`${levelUpPrice(n, s)} energy`);
      const aims = !CONFIG.nodes[t].kind; expect(said.includes('Fires at'), t).toBe(aims);
      if (aims) for (const p of PRIORITIES) expect(h.includes(`data-prio="${p.id}"`), `${t} ${p.id}`).toBe(p.id !== 'aimed' || t === 'igg');
    }
  });
  it('a kind\'s own trait stands where its abilities will: nothing is empty at the first form', () => {
    for (const t of NODE_TYPES) { const s = game(), h = card(s, stand(s, t)); expect(h.match(/class="ncAbility/g)?.length, t).toBeGreaterThanOrEqual(1); }
  });
  it('the last form is a silhouette with no name until it has been found; at the last form its line stands instead of a price', () => {
    const s = game(), n = stand(s, 'igm', 2);
    const hid = card(s, n); expect(hid).toContain('pic:igm3:silhouette'); expect(text(hid)).toContain('Evolve into its final form'); expect(hid).not.toContain('Citadel');
    const known = card(s, n, { found: ['igm:3'] }); expect(known).toContain('pic:igm3"'); expect(text(known)).toContain('Evolve into The Citadel');
    n.level = 3; const top = card(s, n); expect(top).not.toContain('data-act="levelUp"'); expect(top).toContain(EVOLUTION.igm.motto); expect(text(top)).toContain('Form 3 of 3');
  });
  it('what cannot be paid for is greyed, and says why', () => {
    const s = game(), n = stand(s, 'igm'); s.energy = 3; const h = card(s, n);
    expect(h).toMatch(/data-act="levelUp"[^>]*disabled/); expect(text(h)).toContain(`Needs ${levelUpPrice(n, s)} energy (you have 3)`);
  });
  it('an IgG shows what it is aimed at, by picture and name, and offers to re-aim once there is another target', () => {
    const s = game(), n = stand(s, 'igg', 1, SITES0[1], ['saureus']), h = card(s, n);
    expect(h).toContain('bug:saureus'); expect(text(h)).toContain(CONFIG.pathogens.saureus.plural); expect(h).not.toContain('data-act="toreaim"');
    s.borrowed.push('ecoli'); expect(card(s, n)).toContain('data-act="toreaim"');
  });
  it('health is said only when it is worn, with the repair and its price; a broken node says that it is silent', () => {
    const s = game(), n = stand(s, 'igm'); expect(text(card(s, n))).not.toMatch(/Health|Repair/);
    n.wear = 40; expect(text(card(s, n))).toContain('Health 60 of 100'); expect(card(s, n)).toContain('data-act="repair"');
    n.wear = 100; expect(text(card(s, n))).toContain('silent until repaired');
  });
  it('one placed in this build can be cancelled for all of it, an older one sold for half', () => {
    const s = game(), n = stand(s, 'igm'); n.cost = 70; n.levelPaid = 35;
    expect(text(card(s, n))).toContain('Sell'); expect(text(card(s, n))).toContain('+52'); n.paid = 105; expect(text(card(s, n))).toContain('Cancel'); expect(text(card(s, n))).toContain('+105');
  });
  it('during a wave it can be read but not changed', () => {
    const s = game(), n = stand(s, 'igm', 2); startWave(s); const h = card(s, n);
    expect(h.match(/data-act="[^"]+"/g)).toEqual(['data-act="close"']); expect(text(h)).toContain('Volley'); expect(text(h)).toContain('between waves');
    expect(text(h)).toContain('Fires at: First');
  });
  it('on a phone what it fires at is one line with two large arrows, which go through all there is and round again', () => {
    for (const t of ['igm', 'igg'] as const) {
      const s = game(), n = stand(s, t), list = PRIORITIES.filter((p) => p.id !== 'aimed' || t === 'igg');
      for (const [i, p] of list.entries()) {
        n.priority = p.id; const h = card(s, n, { narrow: true });
        expect([...h.matchAll(/data-act="prio" data-prio="(\w+)"/g)].map((m) => m[1]), `${t} ${p.id}`).toEqual([list[(i + list.length - 1) % list.length].id, list[(i + 1) % list.length].id]);
        expect(text(h)).toContain(`Fires at ${p.label} ${p.brief}`); expect(p.brief.length, p.brief).toBeLessThanOrEqual(24); // (a title is never seen by touch: it is said)
      }
      startWave(s); expect(card(s, n, { narrow: true }), 'in a wave it is only read').not.toContain('data-act="prio"');
    }
    const s = game(); expect(card(s, stand(s, 'ifn'), { narrow: true })).not.toContain('Fires at');
  });
  it('a boosted node says by how much; one that is not says nothing of it', () => {
    const s = game(), n = stand(s, 'igm'); expect(text(card(s, n))).not.toContain('IgD'); stand(s, 'igd', 1, SITES0[2]); expect(text(card(s, n))).toContain('+20% from an IgD');
  });
});

describe('A pathogen\'s figures', () => {
  const figs = (h: string) => [...h.matchAll(/<li[^>]*><b>([^<]+)<\/b><small>([^<]+)<\/small>/g)].map((m) => `${m[1]} ${m[2]}`);
  it('stand in the same small table as a node\'s, each under its number, and nowhere else on the card', () => {
    const s = game(); startWave(s); s.spawns = []; s.pathogens = [];
    const p = mk(s, 'saureus', V0, 200), st = CONFIG.pathogens.saureus, h = inspectHtml(s, p), got = figs(h);
    expect(got.map((x) => x.replace(/^\S+ /, ''))).toEqual(['speed', 'organ damage', 'to a white cell', 'energy a kill']);
    expect(got[1]).toBe(`${st.heartDamage} organ damage`); expect(got[2]).toBe(`${st.contactDps}/s to a white cell`); expect(got[3]).toMatch(/^\+\d+ energy a kill$/);
    expect(h.match(/organ damage/gi)).toHaveLength(1); expect(h).toContain('<ul class="ncFigs">');
  });
  it('one that does nothing to a white cell has three; one that is slowed says to how much', () => {
    const s = game(); startWave(s); s.spawns = []; s.pathogens = [];
    const calm = (Object.keys(CONFIG.pathogens) as (keyof typeof CONFIG.pathogens)[]).find((k) => !CONFIG.pathogens[k].contactDps && !CONFIG.pathogens[k].boss)!;
    expect(figs(inspectHtml(s, mk(s, calm, V0, 200)))).toHaveLength(3);
    const p = mk(s, 'saureus', V0, 200); p.slowT = 1; p.slow = 0.6; expect(figs(inspectHtml(s, p))[0]).toContain('speed, slowed to 60%');
  });
});

describe('A kind in one line, where it is chosen by touch', () => {
  it('fits one line of the narrow list, and says how long an IgE lasts with the research there is', () => {
    const s = game(); for (const t of NODE_TYPES) { const l = kindLine(s, t); expect(l.length, `${t}: ${l}`).toBeLessThanOrEqual(36); expect(l).toMatch(/\.$/); }
    expect(kindLine(s, 'ige')).toContain('2 waves.'); s.perks = { ...s.perks, igeLife: 1 }; expect(kindLine(s, 'ige')).toContain('3 waves.'); s.perks = { ...s.perks, igeLife: -1 }; expect(kindLine(s, 'ige')).toContain('1 wave.');
  });
});
