// The Immune Research Laboratory's page (src/labUi.ts) and the places that lead to it (src/main.ts): the markup for
// every room and every standing a career can have, and the page's wiring read from the source. What the page looks
// like on a screen, and real clicks on it, are in the QA record (docs/qa), not here.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { CONFIG, LEVELS } from '../src/config';
import { newGame, startWave, step, STEP, buildCheck, levelUpCheck, sendUnitCheck, type State } from '../src/sim';
import { SITES, VESSELS } from '../src/level';
import { UPGRADES, DEPTS, COSMETIC_IDS, COSMETICS, freshCareer, perksOf, buy, buyDoctrine, wearDoctrine, type Career, type UpgradeId } from '../src/career';
import { DOCTRINE_IDS, DOCTRINES } from '../src/doctrine';
import { RESEARCH_DEPTS, deptIds, breakthrough, CONFIRM_FROM } from '../src/lab';
import { labHtml, pickOf, asksFirst, isResearchDept, journalFor, journalForDoctrine, TREE_ROW, TREE_MEDAL_Y, type LabCtx, type LabRoom } from '../src/labUi';
import { RESEARCH_ART, DOCTRINE_ART, DEPT_ART } from '../src/labArt';
import { act, beginRecording, finishRecording, startPlayback, playTo, RULES } from '../src/replay';
import type { VesselId } from '../src/config';
import { opened } from './labHelp';

const ROOMS: LabRoom[] = ['hall', ...DEPTS, 'honours', 'bonuses'];
const ctx = (career: Career, o: Partial<LabCtx> = {}): LabCtx => ({
  career, seals: {}, nodeIcon: (n) => `icon:${n}`, honours: '<h3>Stars</h3><p>HONOURS-HERE</p>',
  found: [{ label: 'pathogens met', have: 3, of: 35 }], ...o,
});
const rich = (organs = 4) => { const c = opened(freshCareer(), organs); c.gold = 1e7; return c; };
const all = () => { const c = rich(LEVELS.length); for (const id of Object.keys(UPGRADES) as UpgradeId[]) while (buy(c, id).ok); for (const d of DOCTRINE_IDS) buyDoctrine(c, d); return c; };
const count = (h: string, needle: string) => h.split(needle).length - 1;

describe('The laboratory\'s page: every room, for every career', () => {
  const careers: [string, () => Career][] = [['a new career', freshCareer], ['a career with four organs cleared and gold', rich], ['a career with everything', all]];
  for (const [name, make] of careers) it(`draws every room for ${name}, with nothing missing or broken`, () => {
    const c = make();
    for (const room of ROOMS) {
      const h = labHtml(ctx(c), { room });
      expect(h, room).toContain(`class="labPage" data-room="${room}"`);
      expect(h, room).not.toMatch(/undefined|NaN|\[object/);
      expect(h, room).toContain('Immune Research Laboratory');
      expect(h, room).toContain('id="labGold"');
      expect((h.match(/class="labTab[ "]/g) ?? []).length, room).toBe(9); // tabs: the hall, seven departments, honours
      expect(h, room).toContain('data-menu="labBack"');
    }
  });
  it('shows each research once, in its own department\'s tree, with a picture', () => {
    const c = rich(), seen: string[] = [];
    for (const d of RESEARCH_DEPTS) {
      const h = labHtml(ctx(c), { room: d });
      for (const id of deptIds(d)) { expect(count(h, `data-menu="labPick" data-up="${id}"`), id).toBe(1); seen.push(id); }
      expect(count(h, 'data-menu="labPick"')).toBe(deptIds(d).length);
    }
    expect(seen.sort()).toEqual(Object.keys(UPGRADES).sort());
    // a training wears its node's own picture; everything else has a drawn glyph
    for (const id of Object.keys(UPGRADES) as UpgradeId[]) expect(id.startsWith('dmg-') || !!RESEARCH_ART[id], id).toBe(true);
    for (const d of DOCTRINE_IDS) expect(DOCTRINE_ART[d], d).toBeTruthy();
    for (const d of [...DEPTS, 'hall', 'honours'] as const) expect(DEPT_ART[d], d).toBeTruthy();
    expect(labHtml(ctx(c), { room: 'antibody' })).toContain('src="icon:igm"');
  });
  it('a department not yet open can be looked over, says what opens it, and offers nothing to buy', () => {
    const c = freshCareer(); c.gold = 1e6;
    const h = labHtml(ctx(c), { room: 'organ' });
    expect(h).toContain('labShut'); expect(h).toMatch(/Opens when you have cleared 2 organs/);
    expect(h).not.toContain('data-menu="buy"'); expect(h).not.toContain('data-menu="labReset"');
    expect(count(h, 'is-locked')).toBe(deptIds('organ').length);
    const hall = labHtml(ctx(c), { room: 'hall' });
    expect(count(hall, 'deptCard shut')).toBe(4); // cells, organ, doctrines, advanced
    expect(labHtml(ctx(c), { room: 'doctrine' })).not.toContain('data-menu="docBuy"');
  });
  it('the five standings are told apart, and the panel offers exactly what can be done', () => {
    const c = rich(); c.gold = 40;
    let h = labHtml(ctx(c), { room: 'antibody', pick: 'affinity' });
    expect(h).toMatch(/class="rnode is-affordable[^"]* picked/); expect(h).toContain('data-menu="buy" data-up="affinity"');
    expect(h).toMatch(/rnode is-locked[^>]*data-up="synthesis"/);
    expect(h).toMatch(/rnode is-available[^>]*data-up="igeLong"/); // 750 gold: open, not within 40 gold
    h = labHtml(ctx(c), { room: 'antibody', pick: 'igeLong' });
    expect(h).not.toContain('data-menu="buy"'); expect(h).toContain('710 more gold needed (750 in all).');
    h = labHtml(ctx(c), { room: 'antibody', pick: 'synthesis' });
    expect(h).toContain('Needs Antibody affinity at rank 2 first.');
    c.gold = 1e6; expect(buy(c, 'affinity').ok).toBe(true);
    h = labHtml(ctx(c), { room: 'antibody', pick: 'affinity' });
    expect(h).toMatch(/rnode is-affordable has[^>]*data-up="affinity"/);
    while (buy(c, 'affinity').ok);
    h = labHtml(ctx(c), { room: 'antibody', pick: 'affinity' });
    expect(h).toMatch(/rnode is-max has[^>]*data-up="affinity"/); expect(h).toContain('Complete: there is nothing more to research here.');
    expect(h).not.toContain('data-menu="buy" data-up="affinity"');
  });
  it('the panel shows the picked research, or the first within the visitor\'s gold', () => {
    const c = rich();
    expect(pickOf(ctx(c), { room: 'organ', pick: 'repair' }, 'organ')).toBe('repair');
    expect(pickOf(ctx(c), { room: 'organ', pick: 'affinity' }, 'organ')).toBe(deptIds('organ').find((id) => buy({ ...c, bought: { ...c.bought } }, id).ok));
    const poor = opened(freshCareer()); expect(pickOf(ctx(poor), { room: 'organ' }, 'organ')).toBe(deptIds('organ')[0]);
  });
  it('a dear purchase is asked about first; a cheap one is not', () => {
    expect(asksFirst(CONFIRM_FROM)).toBe(true); expect(asksFirst(CONFIRM_FROM - 1)).toBe(false);
    const c = rich();
    const h = labHtml(ctx(c), { room: 'antibody', pick: 'igeLong', ask: { kind: 'buy', id: 'igeLong' } });
    expect(h).toContain('data-menu="buyYes" data-up="igeLong"'); expect(h).toContain('data-menu="labBack">Not now');
    expect(h).toMatch(/Spend <b>750<\/b> of your [\d,]+ gold on Long-lived IgE\?/);
    expect(h).not.toContain('data-menu="buy" data-up="igeLong"');
  });
  it('the purchase just made shows what changed, and a new join is marked to be lit', () => {
    const c = rich(); buy(c, 'affinity'); buy(c, 'affinity');
    const h = labHtml(ctx(c), { room: 'antibody', pick: 'affinity', just: { id: 'affinity', before: 'Every lymph node hits 2% harder.', after: 'Every lymph node hits 4% harder.', lit: ['synthesis'] } });
    expect(h).toContain('<s>Every lymph node hits 2% harder.</s> <b>Every lymph node hits 4% harder.</b>');
    expect(h).toMatch(/rnode is-[a-z]+ has picked just/); expect(h).toContain('--from:20%'); expect(h).toContain('--fill:40%');
    expect(count(h, 'class="lit newlit"')).toBe(1);
  });
  it('handing a department back is asked about, with the gold it returns and the share that is lost', () => {
    const c = rich(); buy(c, 'affinity'); buy(c, 'affinity'); // 15 + 35 = 50 → 37 back
    let h = labHtml(ctx(c), { room: 'antibody' });
    expect(h).toContain('data-menu="labReset" data-dept="antibody"'); expect(h).toContain('Returns 37 gold: 75% of what its 2 ranks cost today.');
    h = labHtml(ctx(c), { room: 'antibody', ask: { kind: 'reset', dept: 'antibody' } });
    expect(h).toContain('data-menu="labResetYes" data-dept="antibody"'); expect(h).toMatch(/Hand back all 2 ranks of Antibody Engineering for <b>37<\/b> gold\?/); expect(h).toContain('Hand them back');
    const lone = labHtml(ctx({ ...rich(), bought: { startEnergy: 1 } } as Career), { room: 'metabolic', ask: { kind: 'reset', dept: 'metabolic' } });
    expect(lone).toMatch(/Hand back the one rank of Metabolic Research for <b>75<\/b> gold\? That is 75% of what it costs today/); expect(lone).toContain('Hand it back');
    expect(labHtml(ctx(rich()), { room: 'antibody' })).toMatch(/data-menu="labReset" data-dept="antibody" disabled/);
  });
  it('doctrines: every one with its gain and its cost, learnt and worn told apart, and the rule about when they begin', () => {
    const c = rich();
    let h = labHtml(ctx(c), { room: 'doctrine' });
    for (const d of DOCTRINE_IDS) { expect(h).toContain(DOCTRINES[d].name); expect(h).toContain(`data-menu="docBuy" data-doc="${d}"`); }
    expect(count(h, 'class="docCard')).toBe(DOCTRINE_IDS.length + 1); // and "No doctrine"
    expect(h).toContain('A doctrine is fixed when an organ begins.');
    buyDoctrine(c, 'citadel'); buyDoctrine(c, 'web'); wearDoctrine(c, 'web');
    h = labHtml(ctx(c, { playing: { organ: 'Liver', doctrine: 'citadel', midWave: true } }), { room: 'doctrine' });
    expect(h).toContain('data-menu="docWear" data-doc="citadel"'); expect(h).toMatch(/docCard has on[^>]*>[\s\S]*?Widow/);
    expect(h).toContain('data-menu="docWear" data-doc=""'); // back to none
    expect(h).toContain('The organ you are playing (the liver) was begun under The Citadel Doctrine.');
    // exactly one card is worn, and its mark can take the focus (so wearing by keyboard keeps its place) without being a tab stop
    expect(count(h, '<em class="worn" tabindex="-1">Worn</em>')).toBe(1);
    expect(labHtml(ctx(rich()), { room: 'doctrine' })).toMatch(/docCard none on[\s\S]*?<em class="worn" tabindex="-1">Worn<\/em>/); // (nothing worn: "No doctrine" is)
    // a dear doctrine is asked about
    h = labHtml(ctx(c), { room: 'doctrine', ask: { kind: 'doctrine', id: 'laststand' } });
    expect(h).toContain('data-menu="docBuyYes" data-doc="laststand"');
  });
  it('the collection: every look with a preview, what is owned and worn, and nothing that changes a fight', () => {
    const c = rich();
    const h = labHtml(ctx(c), { room: 'collection' });
    expect(count(h, 'class="lookPlate"')).toBe(COSMETIC_IDS.length + 3); // and the plain look of each slot
    expect(h).toContain('Nothing here changes a fight');
    expect(h).toContain('<b>3</b><small>of 35</small><span>pathogens met</span>');
    expect(count(h, 'data-menu="askCos"')).toBe(COSMETIC_IDS.filter((id) => !COSMETICS[id].stars).length); // (a star reward is earned, not sold)
    const ask = labHtml(ctx(c), { room: 'collection', ask: { kind: 'cosmetic', id: COSMETIC_IDS[0] } });
    expect(ask).toContain(`data-menu="buyCos" data-cos="${COSMETIC_IDS[0]}"`);
    // one look is worn in each of the three slots (the plain one at first), and each mark names its slot for the focus
    for (const slot of ['vessel', 'aura', 'paper']) expect(count(h, `<em class="worn" tabindex="-1" data-slot="${slot}">Worn</em>`), slot).toBe(1);
  });
  it('the honours are the stars, contracts and mastery as they were given; the bonuses list names the standard kit', () => {
    const c = rich();
    expect(labHtml(ctx(c), { room: 'honours' })).toContain('HONOURS-HERE');
    const b = labHtml(ctx(c), { room: 'bonuses' });
    expect(b).toContain('Nothing yet'); expect(b).toMatch(/standard research kit and no doctrine/); expect(b).toContain('IgM rapid fire X');
    buy(c, 'affinity');
    expect(labHtml(ctx(c), { room: 'bonuses' })).toContain('Every lymph node hits 2% harder.');
  });
  it('a journal page lies on top for a breakthrough or a doctrine learnt, and is put away with one press', () => {
    const c = rich(); buy(c, 'igeLong');
    const b = breakthrough(c, 'igeLong')!; expect(b).toBeTruthy();
    const h = labHtml(ctx(c), { room: 'antibody', journal: journalFor(b, 'igeLong') });
    expect(h).toContain('class="journal" data-menu="labBack" role="dialog"'); expect(h).toContain('Long-lived IgE');
    expect(labHtml(ctx(c), { room: 'doctrine', journal: journalForDoctrine('glass') })).toContain('A doctrine learnt');
  });
  it('words from outside the page are escaped, and Back says where it leads', () => {
    const c = rich();
    const odd = labHtml(ctx(c, { found: [{ label: '<b>"met" & more</b>', have: 1, of: 2 }] }), { room: 'collection' });
    expect(odd).toContain('&lt;b&gt;&quot;met&quot; &amp; more&lt;/b&gt;'); expect(odd).not.toContain('<b>"met"');
    expect(labHtml(ctx(c), { room: 'hall' })).toContain('>Back<'); expect(labHtml(ctx(c), { room: 'organ' })).toContain('>Back to the hall<');
    expect(labHtml(ctx(c, { fromEnd: true }), { room: 'hall' })).toContain('>Back to the result<');
    // (opened straight into a department, at the research recommended: Back leaves from there too, not by way of the hall)
    expect(labHtml(ctx(c, { fromEnd: true, entry: 'antibody' }), { room: 'antibody' })).toContain('>Back to the result<');
    expect(labHtml(ctx(c, { fromEnd: true, entry: 'antibody' }), { room: 'cellular' })).toContain('>Back to the hall<');
    expect(isResearchDept('organ')).toBe(true); expect(isResearchDept('doctrine')).toBe(false); expect(isResearchDept('hall')).toBe(false);
  });
  it('the joins are drawn where the stylesheet puts the medals', () => {
    const css = readFileSync('src/style.css', 'utf8');
    expect(css).toContain(`grid-auto-rows: ${TREE_ROW}px`);
    // a medal is 56 px, under an 18 px margin and 4 px of padding: its centre is the joins' height
    expect(css).toMatch(/\.rnode \{[^}]*padding: 4px 2px 3px; margin: 18px 2px 2px;/); expect(css).toMatch(/\.medal \{[^}]*width: 56px; height: 56px;/);
    expect(18 + 4 + 56 / 2).toBe(TREE_MEDAL_Y);
    // the smaller medal of narrow windows is set lower by as much as it is shorter
    expect(css).toMatch(/\.medal \{ width: 46px; height: 46px; \}[^}]*\}[^}]*\}[^}]*\.rnode \{ font-size: 11px; padding-top: 9px; \}/);
    expect(18 + 9 + 46 / 2).toBe(TREE_MEDAL_Y);
  });
});

describe('The laboratory and the game around it (src/main.ts, read as text)', () => {
  const src = readFileSync('src/main.ts', 'utf8'), html = readFileSync('index.html', 'utf8');
  it('the shop page is the laboratory, and every action the page offers is answered', () => {
    expect(src).toContain("h = labHtml(labCtx(), lab);");
    const ui = readFileSync('src/labUi.ts', 'utf8');
    const offered = new Set([...ui.matchAll(/data-menu="([a-zA-Z]+)"/g)].map((m) => m[1]));
    for (const a of offered) expect(src, a).toMatch(new RegExp(`a === '${a}'`));
    expect([...offered].sort()).toEqual(['askCos', 'buy', 'buyCos', 'buyYes', 'docBuy', 'docBuyYes', 'docWear', 'labBack', 'labPick', 'labReset', 'labResetYes', 'labRoom', 'wearCos'].sort());
  });
  it('Escape puts away a journal page or a question, then returns to the hall, then leaves', () => {
    expect(src).toMatch(/const stepBack = \(\) => \{ if \(menuPage\?\.page === 'shop'\) labBack\(\); else menuBack\(\); \};/);
    const back = src.slice(src.indexOf('function labBack()'), src.indexOf('function closeMenu()'));
    expect(back.indexOf('if (lab.journal)')).toBeLessThan(back.indexOf('else if (lab.ask)')); expect(back.indexOf('else if (lab.ask)')).toBeLessThan(back.indexOf("lab.room !== 'hall'"));
    expect(back).toContain('menuBack()');
  });
  it('a purchase is one checked transaction, re-reads the game\'s perks, and its motion respects reduced motion', () => {
    const buyFn = src.slice(src.indexOf('function labBuy('), src.indexOf('function labLearn('));
    expect(buyFn).toContain('buyCheck(career, id)'); expect(buyFn).toContain('asksFirst(chk.price)'); expect(buyFn).toContain("act(s, 'perks', perksAfterResearch())"); expect(buyFn).toContain('saveNow()');
    const moment = src.slice(src.indexOf('function purchaseMoment('), src.indexOf('/** Is there an upgrade the career can afford now?'));
    expect(moment).toContain('motion.reduced'); expect(moment).toContain('.onfinish = () => coin.remove()');
  });
  it('a saved game is resumed under the doctrine its save calls for, wherever it is resumed from', () => {
    const perks = src.slice(src.indexOf('const runPerks = (r: RunSave)'), src.indexOf('function perksAfterResearch()'));
    expect(perks).toContain('doctrine: runDoctrine(r)'); expect(perks).not.toContain('r.doctrine ??');
    // the page's five ways back into a saved game (the page loading, Retry wave, Continue, a One Body organ, a save imported) all take those perks
    expect(count(src, 'resumeGame(')).toBe(5); expect([...src.matchAll(/resumeGame\(([\w.]+), runPerks\(\1\)\)/g)]).toHaveLength(5); // (the fifth: an endless organ begun again after a fall, 2026-12-27) (five before One Body, One Life's own resume went with the mode)
  });
  it('what is asked before gold is spent or handed back is brought into view: it opened below the fold of its room', () => {
    const draw = src.match(/\nfunction renderLab\([^]*?\n\}/)![0];
    expect(draw).toMatch(/if \(lab\.ask\) room\?\.querySelector\('\.asking, \.insRow:has\(\[data-menu="buyYes"\]\), \.docAsk'\)\?\.scrollIntoView\(\{ block: 'nearest' \}\)/);
    // (one of the three is what each kind of question is written in)
    const c = rich(); buy(c, 'affinity');
    expect(labHtml(ctx(c), { room: 'antibody', ask: { kind: 'reset', dept: 'antibody' } })).toContain('class="labReset asking"');
    expect(labHtml(ctx(c), { room: 'antibody', pick: 'affinity', ask: { kind: 'buy', id: 'affinity' } })).toMatch(/class="insRow"><button type="button" class="primary" data-menu="buyYes"/);
    expect(labHtml(ctx(c), { room: 'doctrine', ask: { kind: 'doctrine', id: 'citadel' } })).toContain('class="docAsk"');
  });
  it('the end screens have the debrief, three actions first and the rest under More; none says Shop', () => {
    expect(src).not.toMatch(/data-act="shop">Shop</);
    expect(count(src, 'endActions(')).toBeGreaterThanOrEqual(8);
    const fn = src.slice(src.indexOf('function endActions('), src.indexOf('function debriefHtml('));
    expect(fn).toContain('Research Laboratory'); expect(fn).toContain('Infect a Friend'); expect(fn).toContain('<details class="more">');
    // the actions and "More" share one foot, kept in sight at the bottom of a long plate; the plate keeps clear of the top bar
    expect(fn).toMatch(/<div class="endFoot"><div class="endActions">[^]*<details class="more">[^]*<\/details><\/div>`/);
    const css = readFileSync('src/style.css', 'utf8');
    expect(css).toMatch(/\.endFoot \{ position: sticky; bottom: calc\(-1 \* var\(--py\)\);/); // (down to the plate's edge, over its padding)
    expect(css).toMatch(/body\.shell #app #overlay \{ padding-top: calc\(var\(--hud-h, 58px\) \+ 8px\); \}/);
    const deb = src.slice(src.indexOf('function debriefHtml('), src.indexOf('function renderOverlay()'));
    for (const word of ['Gold earned', 'Gold in all', 'Most effective', 'Most dangerous', 'New in the laboratory', 'Recommended research']) expect(deb, word).toContain(word);
    expect(deb).toContain('in a retry of this wave too'); expect(deb).toContain('counts from the next organ you start');
    expect(deb).toMatch(/won \|\| lastRunEnded \|\| !canRetry\(\) \? 'Research bought now counts from the next organ you start\.'/); // (a run that has ended offers no retry)
    expect(deb).toContain('standard research kit');
    // the laboratory opened from an end screen returns to it
    expect(src).toMatch(/openLab\(ok \? DEPT_OF\[at!\] : 'hall', ok \? at : undefined\)/); expect(src).toContain("fromEnd: !trail.length && gameShown && (s.phase === 'victory' || s.phase === 'defeat')");
  });
  it('wearing a doctrine or a look keeps the keyboard on the card now worn', () => {
    expect(src).toContain("renderLab('.docCard.on .worn')");
    expect(count(src, 'renderLab(`.lookCard .worn[data-slot="${slot}"]`)')).toBe(1);
    expect(src).toContain('renderLab(r.ok ? `.lookCard .worn[data-slot="${COSMETICS[id].slot}"]` : `[data-menu="askCos"][data-cos="${id}"]`)');
    expect(readFileSync('src/style.css', 'utf8')).toMatch(/em\.worn:focus-visible \{ outline: 3px solid/);
  });
  it('the organ\'s aid is shown beside its health, and the loadout before a run offers the doctrines owned', () => {
    expect(html).toContain('<span id="aid" hidden></span>');
    expect(src).toContain("$('aid')"); expect(src).toContain('function loadoutHtml()');
    expect(count(src, 'loadoutHtml()')).toBe(3); // its definition, and the organ and endless pages
  });
  it('the inspection tools exist only in development', () => {
    const dev = src.indexOf('if (import.meta.env.DEV) Object.assign(window, {');
    expect(dev).toBeGreaterThan(0);
    for (const tool of ['__lab:', '__labCheck:', '__labMigrate:']) { expect(src.indexOf(tool), tool).toBeGreaterThan(dev); expect(count(src, tool), tool).toBe(1); }
  });
});

describe('Replays of games played with research and a doctrine', () => {
  /** A player that does everything through `act`. */
  function play(level: number, perks: ReturnType<typeof perksOf>, seed = 11): State {
    const s = newGame(level, perks, seed);
    beginRecording(s, 'test', '2026-12-22');
    let n = 0;
    while ((s.phase === 'prep' || s.phase === 'combat') && n++ < 400_000) {
      if (s.phase === 'prep') {
        for (let i = 0; i < 60; i++) step(s, STEP);
        for (const site of SITES.filter((_, k) => k % 2 === 0)) if (buildCheck(s, site.id, 'igm').ok) act(s, 'place', site.id, 'igm');
        for (const nd of s.nodes) if (levelUpCheck(s, nd.site).ok) act(s, 'level', nd.site);
        act(s, 'start');
      } else {
        step(s, STEP);
        if ((s.ticks ?? 0) % 131 === 0) for (const v of Object.keys(VESSELS) as VesselId[]) if (sendUnitCheck(s, 'white', v).ok) { act(s, 'send', 'white', v); break; }
      }
    }
    return s;
  }
  const researched = () => { const c = all(); wearDoctrine(c, 'fortress'); return c; };
  it('the rules stamp is that of nine organs with their vessels laid out anew and of skin wounds that move farther from wave to wave, 2026-12-29 (ui8uy6 with kills that pay 35% less energy, tougher bosses and tougher first three organs, 2026-12-28; x1hcr8 with the weaker IgA and interferon and the heavier wear on nodes of earlier that day; 11hjva8 with tougher viruses, an interferon that burns two at a time and harder early waves, 2026-12-27; 1ncmxk1 with nodes further apart the same day; 1k5ocbh with the weaker Immune Net the same day; 1lol6tf with free placement the same day; izkkq5 with the weaker IgA of the same day; 1pdisxj with the harder early game of 2026-12-26; 110g2cz with the evolved forms\' abilities and fifteen texts put right, 2026-12-25; 11p98km before those texts; vfmp7o with the harder rules of 2026-12-23; 1f7a2cr at the release candidate; beg31k before One Body, One Life\'s numbers left CONFIG)', () => { expect(RULES).toBe('gaev5s'); });
  for (const level of [0, 4]) it(`a game with every research and a doctrine plays back exactly (organ ${level + 1})`, () => {
    const perks = perksOf(researched(), {}, true, { level });
    expect(perks.doctrine).toBe('fortress'); expect(perks.reserve).toBeGreaterThan(0);
    const s = play(level, perks), r = finishRecording(s)!;
    expect(JSON.parse(r.start).aid).toBeTruthy(); // the organ's aid is part of the recorded start
    const p = startPlayback(JSON.parse(JSON.stringify(r)));
    playTo(p, Infinity);
    expect([p.s.phase, p.s.heartHp, p.s.killed, p.s.ticks, p.s.energy, p.s.aid, p.s.stats.absorbed ?? 0]).toEqual([s.phase, s.heartHp, s.killed, s.ticks, s.energy, s.aid, s.stats.absorbed ?? 0]);
  }, 90000);
  it('research bought in the middle of an organ is part of the recording, and the aid is not refilled by it', () => {
    const c = opened(freshCareer()); c.gold = 1e6; buy(c, 'reserve');
    const s = newGame(0, perksOf(c, {}, true, { level: 0 }), 5);
    beginRecording(s, 'test', '2026-12-22');
    for (const site of SITES.slice(0, 3)) act(s, 'place', site.id, 'igm');
    act(s, 'start');
    for (let i = 0; i < 600; i++) step(s, STEP);
    buy(c, 'reserve'); buy(c, 'affinity'); buy(c, 'affinity');
    act(s, 'perks', perksOf(c, {}, true, { level: 0 }));
    expect(s.aid?.reserve ?? 0).toBeLessThanOrEqual(1); // (what the organ began with, less what it has used)
    let n = 0; while ((s.phase === 'prep' || s.phase === 'combat') && n++ < 200_000) { if (s.phase === 'prep') act(s, 'start'); else step(s, STEP); }
    const r = finishRecording(s)!, p = startPlayback(JSON.parse(JSON.stringify(r)));
    playTo(p, Infinity);
    expect([p.s.phase, p.s.heartHp, p.s.killed, p.s.ticks, p.s.perks.dmg]).toEqual([s.phase, s.heartHp, s.killed, s.ticks, s.perks.dmg]);
    void CONFIG; void startWave;
  }, 90000);
});
