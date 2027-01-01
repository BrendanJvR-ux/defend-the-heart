// Nothing is said twice: one place for each thing on the screen, one page for each subject, one way to do each thing.
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { gameMenuHtml, pausedCardHtml, stageRestartHtml, type GameMenuIn } from '../src/gameMenu';
import { comingOnBar } from '../src/panelState';
import { lastWaveHtml, kindsHtml, placeKindsHtml, waveCardHtml, waveEndHtml, weakTo, type KindRow } from '../src/wavePanel';
import { howToPlayHtml } from '../src/howto';
import { atlasRunNotes } from '../src/mastery';
import { freshProgress, guideNewsText, type GuideNews } from '../src/progress';
import { CONFIG, LEVELS, NODE_TYPES, type PathogenType } from '../src/config';
import * as M from '../src/level';
import { inspectHtml } from '../src/inspect';
import { nodeFit, cellsAgainst } from '../src/guide';
import { mk, tick } from './players';
import { defendersHtml } from '../src/evolutionUi';
import { SEALS } from '../src/mastery';
import { pressesControl } from '../src/settings';
import { COMBOS, COMBO_IDS } from '../src/synergy';
import { newGame, startWave, advance, STEP, sendUnitCheck, unitPrice, feverCheck, abxCheck, type State } from '../src/sim';
import { act } from '../src/replay';
import { honoursHtml } from '../src/rewards';
import { freshCareer } from '../src/career';
import { IGG_SKIN_OF } from '../src/nodeArt';
import { duelsHtml, attackPanelHtml, planPanelHtml, vesselPopHtml, freshDraft } from '../src/attackUi';
import { attackBudget, freshMatch, launchAttack, planCost } from '../src/attack';
import { forTouch } from '../src/text';

const files = readdirSync('src').filter((f) => f.endsWith('.ts')), read = (f: string) => readFileSync(`src/${f}`, 'utf8');
const all = files.map(read).join('\n'), main = read('main.ts'), page = readFileSync('index.html', 'utf8');
/** One of main.ts's functions, as it is written. */
const part = (name: string) => main.match(new RegExp(`\\nfunction ${name}\\([^]*?\\n\\}`))![0];
/** The wave just started, over: nothing left to come, nothing left alive. */
const endWave = (s: State) => { startWave(s); s.spawns = []; s.pathogens = []; for (let i = 0; i < 600 && s.phase === 'combat'; i++) advance(s, STEP); };
const acts = (html: string, kind = 'menu') => [...html.matchAll(new RegExp(`data-${kind}="(\\w+)"`, 'g'))].map((m) => m[1]);

describe('The top bar', () => {
  it('has what the fight turns on, and nothing that is spent elsewhere or done elsewhere', () => {
    expect(page).toContain('id="energy"'); expect(page).toContain('id="hp"'); expect(page).toContain('id="wave"');
    for (const gone of ['id="gold"', 'id="btnRestart"']) expect(page.includes(gone), gone).toBe(false);
  });
  it('shows what the next wave brings only while building, and only when the panel that says it is folded away', () => {
    expect(comingOnBar({ phase: 'prep', layout: 'shell', panel: false })).toBe(true); expect(comingOnBar({ phase: 'prep', layout: 'compact', panel: false })).toBe(true);
    expect(comingOnBar({ phase: 'prep', layout: 'shell', panel: true })).toBe(false); expect(comingOnBar({ phase: 'prep', layout: 'stacked', panel: true })).toBe(false);
    expect(comingOnBar({ phase: 'combat', layout: 'shell', panel: false })).toBe(false); expect(comingOnBar({ phase: 'victory', layout: 'shell', panel: false })).toBe(false);
  });
  it('the energy in hand is said there and nowhere else while building', () => {
    expect(all).not.toMatch(/You have <b>\$\{s\.energy\}/); expect(all).not.toMatch(/Lymph nodes <span class="count">/);
  });
});

describe('The list of nodes in the panel', () => {
  const row = (x: Partial<KindRow>): KindRow => ({ type: 'igm', name: 'IgM', title: 'Guardian', cost: 30, blurb: 'Fires at anything.', fresh: false, why: '', ...x });
  const pic = () => '';
  it('is what you build from, not a price list beside the ring that says the same: each row picks its kind up', () => {
    const h = kindsHtml([row({}), row({ type: 'iga', name: 'IgA', title: 'Binder' })], null, pic);
    expect([...h.matchAll(/<button data-act="pickKind" data-type="(\w+)"/g)].map((m) => m[1])).toEqual(['igm', 'iga']);
    expect(h).toMatch(/<b>IgM<\/b> <i>Guardian<\/i>/); expect(h).toContain('30'); expect(h).toContain('aria-pressed="false"');
  });
  it('the kind in hand is marked, and the list\'s own heading says what to do with it, so no row moves under the pointer', () => {
    const h = kindsHtml([row({}), row({ type: 'iga', name: 'IgA', title: 'Binder' })], 'iga', pic);
    expect([...h.matchAll(/data-type="(\w+)"[^>]*aria-pressed="true"/g)].map((m) => m[1])).toEqual(['iga']);
    expect(h).toMatch(/^<h3>Lymph nodes <span class="count">now place it<\/span><\/h3><ul/); expect(kindsHtml([row({})], null, pic)).toMatch(/^<h3>Lymph nodes<\/h3><ul/);
  });
  it('one that cannot be paid for says why, and can still be pressed to hear it', () => {
    const h = kindsHtml([row({ why: 'Costs 30 energy: you have 10.' })], null, pic);
    expect(h).toContain('aria-disabled="true"'); expect(h).toContain('Costs 30 energy: you have 10.'); expect(h).not.toMatch(/<button[^>]* disabled/);
  });
  it('and its price is the ring\'s own: one place works it out', () => expect(main).not.toMatch(/CONFIG\.nodes\[t\]\.cost \+ \(L\.handicap/));
  it('by touch, where nothing can be pointed at first, a kind is written the same way, with its line under it', () => {
    const h = placeKindsHtml([row({ blurb: 'Hits all.' }), row({ type: 'iga', name: 'IgA', title: 'Binder', cost: 39, blurb: 'Slows.', why: 'Costs 39 energy: you have 30.' }), row({ type: 'igg', name: 'IgG', title: 'Hunter', blurb: 'Aimed.', why: 'Every target is taken.' })], 30, pic);
    expect([...h.matchAll(/<button data-act="build" data-type="(\w+)"( disabled)?/g)].map((m) => m[1] + (m[2] ?? ''))).toEqual(['igm', 'iga disabled', 'igg disabled']);
    expect(h).toMatch(/<b>IgM<\/b> <i>Guardian<\/i>/); expect(h).toContain('<small>Hits all.</small>');
    expect(h, 'the price says it is too dear: the line still says what it is').toContain('<small>Slows.</small>'); expect(h).toMatch(/class="cost dear">39/);
    expect(h, 'anything else in the way is said').toContain('<small>Every target is taken.</small>');
  });
});

describe('Keys and buttons', () => {
  it('Enter and Space work whatever button, link or folded heading has the focus, and are not taken for the game\'s own', () => {
    for (const tag of ['BUTTON', 'SUMMARY', 'A', 'SELECT']) { expect(pressesControl('enter', tag), tag).toBe(true); expect(pressesControl('space', tag), tag).toBe(true); expect(pressesControl('g', tag)).toBe(false); }
    expect(pressesControl('enter', 'BODY')).toBe(false); expect(pressesControl('space', 'CANVAS')).toBe(false);
    expect(main.match(/pressesControl\(k, tag\)/g)!.length).toBeGreaterThanOrEqual(2); expect(main).not.toMatch(/K\.start && tag !== 'BUTTON'/);
  });
});

describe('Sending a cell', () => {
  it('is one order that pays as it goes: the page neither checks nor buys a second time', () => {
    expect(main).not.toMatch(/deployCheck|act\(s, 'buy'/);
    const s = newGame(0); startWave(s); s.energy = 100; s.stock.white = 0;
    expect(sendUnitCheck(s, 'white').ok).toBe(true); expect(act(s, 'send', 'white', 'left')).toBe(true); expect(s.energy).toBe(100 - unitPrice(s, 'white')); expect(s.stock.white).toBe(0);
  });
  it('an organ no white cells come to says so in the same words wherever it is asked', () => {
    const s = newGame(LEVELS.findIndex((l) => l.id === 'eye')); startWave(s); s.energy = 100;
    expect(sendUnitCheck(s, 'white').reason).toBe('No white cells come to the eye.');
  });
  it('while the game is paused it says how to go on, and so do the fever and the antibiotics', () => {
    const s = newGame(0); startWave(s); s.energy = 100; s.perks = { ...s.perks, antibiotic: true }; s.paused = true;
    for (const r of [sendUnitCheck(s, 'white').reason, feverCheck(s).reason, abxCheck(s).reason]) expect(r).toBe('The game is paused: resume it first.');
  });
});

describe('The card of a pathogen pressed in a wave', () => {
  const kinds = Object.keys(CONFIG.pathogens) as PathogenType[], NODES = [...NODE_TYPES], text = (h: string) => h.replace(/<button[\s\S]*?<\/button>/g, '').replace(/<\/(p|h3)>/g, '. ').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
  const card = (t: PathogenType) => { const s = newGame(CONFIG.pathogens[t].onlyIn === 'stomach' ? 6 : 3); startWave(s); s.spawns = []; s.pathogens = []; return inspectHtml(s, mk(s, t, M.VESSEL_IDS[0], 200), NODES, (n) => `<img data-n="${n}">`); };
  it('names what it is weak to as the coming wave\'s card does, with the same pictures, and leaves the guide\'s sentences to the guide', () => {
    for (const t of kinds) {
      const c = card(t); expect(c, t).toContain('Weak to'); expect(c, t).not.toContain(nodeFit(t).slice(0, 40)); expect(c, t).not.toMatch(/not a bacterium/);
      if (!CONFIG.pathogens[t].boss) for (const n of ['igm', 'igg', 'ige', 'ifn', 'cmp'] as const) expect(c.includes(`data-n="${n}"`), `${t} ${n}`).toBe(weakTo(t, NODES).replace(/ \(.*/, '').includes(CONFIG.nodes[n].short));
    }
  });
  it('of a boss, says what the cells do to it', () => { for (const t of kinds.filter((k) => CONFIG.pathogens[k].boss)) expect(card(t), t).toContain(cellsAgainst(t)); });
  it('says nothing twice', () => {
    expect(text(card('spneumo')).match(/surges/g)).toHaveLength(1); expect(text(card('mtb')).match(/lodges|stays/gi)!.length).toBeLessThanOrEqual(2); expect(text(card('nmening')).match(/bleb/g)!.length).toBeLessThanOrEqual(2); expect(text(card('hpylori')).match(/lodges/gi)).toHaveLength(1);
    for (const t of ['virus', 'jumper', 'hijacker'] as const) expect(text(card(t)), t).not.toMatch(/virus\. Virus\b/i);
  });
  it('can be read while the wave goes on', () => { for (const t of kinds) { const x = text(card(t)); expect(x.length, `${t}: ${x}`).toBeLessThanOrEqual(CONFIG.pathogens[t].boss ? 615 : 400); } });
});

describe('Tips', () => {
  const tips = main.slice(main.indexOf('const TIPS'), main.indexOf('function tips(')), flow = main.slice(main.indexOf('function tips('), main.indexOf('function placeTip()'));
  it('one that asks for something to be done goes once it is done, and never comes if it was done before', () => {
    for (const id of ['heart3', 'heart4', 'heart5', 'heart6', 'inspect', 'levelsEnergy', 'fever', 'antibiotics', 'comboReady']) expect(tips, id).toMatch(new RegExp(`id: '${id}',[^\\n]*done: \\(\\) =>`));
    expect(flow).toMatch(/x\.done\(\)/);
  });
  it('one leaves with the build phase or the wave it came in', () => { expect(flow).toMatch(/tipMoment\(\) !== tipCame/); });
  it('none is written that can never show', () => { expect(tips).not.toMatch(/when: \(\) => s\.phase === '(victory|defeat)'/); });
  it('HIV is told by the rule it keeps: it seizes the nearest node, one after another', () => {
    expect(tips).not.toMatch(/every lymph node it passes is switched off/); expect(tips).toMatch(/id: 'hiv'[\s\S]{0,400}seizes the nearest lymph node/);
  });
  it('a pathogen\'s card is opened in one place', () => { expect(main.match(/view\.inspectId = (?!null)/g)).toHaveLength(1); });
});

describe('The card as a wave ends', () => {
  const D = (id: string, name: string) => ({ id, name, why: 'so' }), w = { wave: 2, kills: 46, loss: 0, mvp: 'IgM — Guardian by the portal vein (15)', energy: 68, bonus: 10, distinctions: [D('flawless', 'Flawless defence'), D('chain', 'Chain reaction')] };
  const how = { share: 1, beating: false, still: true };
  it('a wave that let nothing through says so once', () => {
    const html = waveEndHtml(w, how);
    expect(html).toContain('Perfect defence'); expect(html).not.toMatch(/Flawless|Organ damage/); expect(html.match(/Chain reaction/g)).toHaveLength(1); expect(html).toContain('for distinctions');
  });
  it('one that let something through says what it cost, and each distinction once', () => {
    const html = waveEndHtml({ ...w, loss: 3, distinctions: [D('rescue', 'Last-second rescue'), D('chain', 'Chain reaction')], regrown: 2 }, how);
    expect(html).toContain('Infection contained'); expect(html).toMatch(/Organ damage<\/li><li><b[^>]*>3</); expect(html.match(/Last-second rescue/g)).toHaveLength(1); expect(html).toContain('Health regrown');
    expect(waveEndHtml({ ...w, loss: 3 }, { ...how, share: 0.1, beating: true })).toContain('Still beating');
  });
});

describe('What a wave adds to the Field Guide', () => {
  const N = (kind: GuideNews['kind'], name: string, wave = 2): GuideNews => ({ kind, name, wave });
  it('is told in one sentence: what was met and done by name, then whose second notes', () => {
    expect(guideNewsText([])).toBe('');
    expect(guideNewsText([N('entry', 'Staph')])).toBe('Staph');
    expect(guideNewsText([N('entry', 'Staph'), N('feat', 'Bound & broken')])).toBe('Staph and Bound & broken');
    expect(guideNewsText([N('note', 'E. coli'), N('entry', 'Staph'), N('feat', 'Total clearance')])).toBe('Staph, Total clearance and a second note on E. coli');
    expect(guideNewsText([N('note', 'E. coli'), N('note', 'Virus')])).toBe('a second note on E. coli and Virus');
  });
  it('a kind met and noted twice in one wave is told once, and a long list is cut short', () => {
    expect(guideNewsText([N('entry', 'Staph'), N('note', 'Staph')])).toBe('Staph');
    expect(guideNewsText(['A', 'B', 'C', 'D', 'E', 'F', 'G'].map((x) => N('entry', x)))).toBe('A, B, C, D, E and 2 more');
  });
  it('waits for the wave\'s end: no note about it lies over the fight', () => {
    expect(main).not.toMatch(/toast\(`Field Guide/);
    expect(part('recordDiscoveries')).not.toMatch(/toast\(/);
  });
  it('and then stands on the wave\'s card, or on the organ\'s after the last', () => {
    const w = { wave: 2, kills: 5, loss: 0, mvp: null, energy: 10, bonus: 0, distinctions: [] }, how = { share: 1, beating: false, still: true };
    expect(waveEndHtml(w, { ...how, news: 'Staph' })).toMatch(/New in the Field Guide:<\/b> Staph\./); expect(waveEndHtml(w, how)).not.toMatch(/Field Guide/);
    expect(part('debriefHtml')).toMatch(/guideNewsText\(/);
  });
  it('what the very last blow brought is added to the card that is open by then: the wave\'s, or the organ\'s', () => {
    // (a feat is found as the frame is drawn, after the card was written)
    expect(part('debriefHtml')).toMatch(/<p class="labNews news"/);
    expect(part('tellGuide')).toMatch(/s\.phase === 'prep' \? \$\('waveSummary'\) : overlay/);
  });
  it('a form reached is said by the slip over its node, not a second time by a note', () => { expect(main).not.toMatch(/a new form/); });
  it('the advice on the next wave waits until that card is gone, not laid over it', () => {
    expect(main).toMatch(/notices\.tick\([^\n]*\$\('waveSummary'\)\.hidden/);
  });
});

describe('A boss about to come', () => {
  it('is told on the map, at the vessel it comes by: the same in a note over the fight is for a screen reader only', () => {
    const s = newGame(2); M.loadLevel(2); s.wave = LEVELS[2].waves.length; startWave(s);
    const at = s.spawns.find((x) => CONFIG.pathogens[x.type].boss)!.at; tick(s, Math.max(0, at - CONFIG.bossWarning) + 0.2);
    expect(s.warnings.length).toBeGreaterThan(0); expect(s.notices.some((n) => /Boss incoming/.test(n))).toBe(false); expect(s.asides?.some((n) => /^Boss incoming: the .+, up the .+ in \d+ s!$/.test(n))).toBe(true);
    expect(read('notices.ts')).toMatch(/s\.asides\?\.length\) \{ [^\n]*say\(s\.asides\.join/);
  });
});

describe('The pause plate', () => {
  it('stands below a boss\'s bar, not under it', () => {
    expect(readFileSync('src/style.css', 'utf8')).toMatch(/#overlay\.paused \{[^}]*var\(--boss-room/); expect(main).toContain("'--boss-room'");
  });
});

describe('What stands under the map in an upright window', () => {
  it('is the cells while a wave is fought, and nothing between waves: the panel already has their prices', () => {
    expect(main).toMatch(/setHidden\(cellBar, !bar \|\| !railShows\(s\.phase\)/);
    expect(main).not.toContain('Cells are sent during a wave');
  });
  it('lifts the energy figure beside the others there only: in a wide window it stands in the middle of its own plate', () => {
    const css = readFileSync('src/style.css', 'utf8');
    expect(css).toContain('body:not(.shell) .stats-own { align-self: flex-start; }'); expect(css).not.toMatch(/(^|\n)\.stats-own \{/);
  });
  it('does not tell the energy a second time: the top bar always has it', () => {
    for (const text of [main, page, readFileSync('src/style.css', 'utf8')]) expect(text).not.toContain('cellEnergy');
  });
});

// (A button rebuilt between the press and the release loses the click: with the panel open during a wave its list of
//  vessels was rebuilt four times a second, a pathogen's card seven times. In the browser: .claude/qa-harness, steady.sh.)
describe('What changes while a wave runs is patched in place, never rebuilt', () => {
  const body = (name: string) => { const i = main.indexOf(`function ${name}(`); return main.slice(i, main.indexOf('\n}', i)); };
  it('has one way to do it, which keeps the elements that are there', () => {
    expect(read('write.ts')).toMatch(/const setHtml = [^\n]*morph\(el, html\)/); expect(main).not.toMatch(/const setHtml/);
  });
  it('the panel in a wave and in a replay, a pathogen\'s card, a node\'s card, the tutorial\'s slip', () => {
    for (const f of ['renderPanel', 'renderWatchPanel', 'updateInspect', 'showPeek', 'renderCoach']) {
      const b = body(f).replace(/if \(planning\(\)\)[^\n]*/, ''); // (a plan is drawn again only when the player changes it)
      expect(b.length, f).toBeGreaterThan(80);
      expect(b, f).not.toMatch(/\.innerHTML = /);
    }
    expect(read('notices.ts')).not.toMatch(/bossBarEl\.innerHTML = /);
  });
  it('and nothing reads the page back as text to see whether it has changed', () => {
    expect(main).not.toMatch(/innerHTML\.length|innerHTML !==/);
  });
});

describe('Choosing a vessel for a cell in the panel', () => {
  it('is a list of its own, not the title\'s two great buttons under another name, and speaks of a click', () => {
    const card = main.slice(main.indexOf('function targetHtml'), main.indexOf('/** The two antibiotics during a wave'));
    expect(card).toContain('<div class="targets">'); expect(card).not.toMatch(/class="choice/);
    expect(card).not.toMatch(/\btap\b/i);
  });
});

describe('The screens of an attack', () => {
  const m = freshMatch(0), d = freshDraft(0), launch = () => launchAttack(0, d.groups)!;
  it('what there is to spend is told once, in the top bar; the panel says what to do with it', () => {
    const s = launch(), html = attackPanelHtml(s, m, null), plan = planPanelHtml(d, m);
    expect(html).not.toContain(`${Math.floor(s.duel!.infection)} of `); expect(html).toMatch(/<h3>Squads <span class="count">\d+ of \d+ places left<\/span><\/h3>/);
    expect(html).not.toContain('Attack mode'); expect(plan).not.toContain('Attack mode'); // (the title and the top bar say so)
    expect(page).not.toContain('id="cells"'); expect(main).not.toMatch(/'Your (?:plan|pathogens)'/); // (the wave says how many are left, the organ's health what they did)
  });
  it('while planning, the top bar has what is spent and of how much, and the panel what is left to spend', () => {
    const plan = planPanelHtml(d, m), left = attackBudget(0) - planCost(d.groups);
    expect(main).toMatch(/setText\(\$\('energy'\), `\$\{c\.cost\} of \$\{c\.budget\}`\)/);
    expect(plan).toContain(`<b>${left}</b> left to spend`); expect(plan).not.toMatch(/ of \d+ spent/);
    const dear = { ...d, groups: d.groups.map((g) => ({ ...g, count: 99 })) };
    expect(planPanelHtml(dear, m)).toContain(`<b>${planCost(dear.groups) - attackBudget(0)}</b> over budget`);
  });
  it('a squad\'s button gives the name a line of its own, then how many for how much', () => {
    const html = attackPanelHtml(launch(), m, null);
    expect(html).toMatch(/<b>Pneumococci<\/b><small>\d+ for \d+/); expect(html).not.toMatch(/\d+ × Pneumococci/);
  });
  it('a mouse clicks: the words say tap only on a touch screen', () => {
    const s = launch();
    for (const h of [attackPanelHtml(s, m, null), planPanelHtml(d, m), planPanelHtml(d, m, { to: 'Ann' }), vesselPopHtml({ ...d, groups: [{ type: 'virus', vessel: 'left', count: 4, delay: 0 }] }, 'left')]) {
      expect(h).not.toMatch(/\b[Tt]ap\b/); expect(forTouch(h, true)).not.toMatch(/\b[Cc]lick\b/);
    }
    for (const f of files) for (const l of read(f).split('\n')) if (!/^\s*(?:\/\/|\*|\/\*)/.test(l)) expect(l.replace(/\/\/.*$|\/\*.*?\*\//g, '').replace(/view\.touch \? '[^']*'/g, ''), f).not.toMatch(/['"`>( ](?:Click or tap|Tap) (?:a|the|any)\b/);
  });
});

describe('Each thing written once in the sources', () => {
  it('an organ inside a sentence is named in one way', () => {
    for (const f of files) if (!f.endsWith('config.ts')) expect(read(f).match(/organTitle\([^\n]*?\)\.toLowerCase\(\)|\btitle\.toLowerCase\(\)/)?.[0], f).toBeUndefined();
  });
  it('the browser\'s storage is reached in one place', () => {
    for (const f of files.filter((x) => x !== 'store.ts')) expect(read(f).split('\n').filter((l) => /localStorage\./.test(l) && !/raw \?\? localStorage/.test(l)), f).toEqual([]); // (the one left: a development hook)
  });
  it('no helper is written out in two files', () => {
    const seen = new Map<string, string>();
    for (const f of files) for (const m of read(f).matchAll(/^(?:export )?const (\w+) = (\([^\n]*\) => [^\n]{40,});(?: \/\/.*)?$/gm)) {
      expect(seen.get(m[2]) ?? f, `${m[1]} in ${f}`).toBe(f); seen.set(m[2], f);
    }
  });
  it('no module is there for the tests alone, but the pieces of a live match (docs/MULTIPLAYER.md)', () => {
    const bare = files.filter((f) => f !== 'main.ts' && !new RegExp(`from '\\./${f.replace('.ts', '')}'`).test(all));
    expect(bare.sort()).toEqual(['net.ts', 'vite-env.d.ts'].filter((f) => files.includes(f)));
  });
});

describe('Names in the page and its styles', () => {
  it('the laboratory\'s card and a pathogen\'s share no name: a style meant for one laid the other below the window', () => {
    const card = page.match(/<div id="inspect" class="([^"]*)"/)![1].split(' '), css = readFileSync('src/style.css', 'utf8'), lab = read('labUi.ts');
    expect(card).toContain('popover');
    for (const c of card) expect(new RegExp(`class="${c}[" ]`).test(lab), c).toBe(false);
    for (const m of css.matchAll(/([^{}]*)\{[^{}]*position: sticky[^{}]*\}/g)) for (const sel of m[1].split(',')) expect(card.some((c) => new RegExp(`(^|\\s)\\.${c}\\s*$`).test(sel.replace(/\/\*[\s\S]*?\*\//g, ''))), sel.trim()).toBe(false);
  });
});

describe('Words', () => {
  it('point at nothing that is no longer there', () => {
    for (const gone of ['Vitals card', 'vitals card', 'on the main menu instead', 'Info drawer', 'levels nodes']) expect((all + page).includes(gone), gone).toBe(false);
  });
  it('the guide shows the IgG made for a bacterium with that bacterium\'s own mark, no two alike, and none for a virus', () => {
    const looks = Object.values(IGG_SKIN_OF); expect(new Set(looks).size).toBe(looks.length); expect(looks).not.toContain('classic');
    expect((IGG_SKIN_OF as Record<string, string>).virus).toBeUndefined(); expect(read('rewards.ts')).toContain('IGG_SKIN_OF[t as BacteriumType]');
  });
});

describe('The honours room', () => {
  const c = freshCareer(); c.cleared[0] = true; c.best[0] = 20; c.contracts = { list: [{ kind: 'noMast', organ: 0, gold: 60 }] } as never;
  const h = honoursHtml(c, { heart: ['clear', 'lean'], lungs: ['clear', 'secondWind', 'clearAirways'] });
  it('lists the perks an organ\'s seals bring, and leads each to that organ\'s own page, which has the seals', () => {
    expect([...h.matchAll(/data-menu="atlasOrgan" data-level="(\d+)"/g)].map((m) => +m[1])).toEqual(LEVELS.map((_, i) => i));
    expect(h).toContain('2 of 3 seals'); expect(h).toContain('Mastered'); expect(h).toContain('1 of 11');
    for (const x of Object.values(SEALS).flat()) expect(h.includes(x.goal), x.goal).toBe(false);
  });
  it('and says what the stars unlock and which contracts are open', () => {
    expect(h).toMatch(/<h3>Stars <small>3 of 33<\/small><\/h3>/); expect(h).toContain('+5% gold from every organ.'); expect(h).toContain('2 to go');
    expect(h).toContain('Win the heart without buying a mast cell.'); expect(h).toContain('+60 gold');
    expect(honoursHtml(freshCareer(), {})).toContain('Clear an organ to be offered contracts.');
  });
});

describe('A game held still, and the menu over it', () => {
  const base: GameMenuIn = { kind: 'run', organ: 'The Kidney', kicker: '', retry: false, restart: true, triesLeft: null, endless: false, gold: 120, canResearch: false, met: '7 of 33 kinds met', keeps: true };
  it('Pause stops the game to look at it: a small card with Resume and the way to the menu, nothing more', () => {
    expect(acts(pausedCardHtml(), 'act')).toEqual(['resume', 'menu']); expect(pausedCardHtml()).toMatch(/data-act="resume" class="primary"/);
  });
  it('the menu has what can be done with this game, going back to it first', () => {
    expect(acts(gameMenuHtml(base))).toEqual(['close', 'restartOrgan', 'shop', 'guide', 'howto', 'settings', 'mainMenu']);
    expect(gameMenuHtml(base)).toMatch(/data-menu="close" class="primary"/);
    expect(acts(gameMenuHtml({ ...base, retry: true }))).toEqual(['close', 'retryWave', 'restartOrgan', 'shop', 'guide', 'howto', 'settings', 'mainMenu']);
  });
  it('on a phone, whose column has room for the speed, Pause and the menu alone, the sound and full screen are here, each saying how it stands', () => {
    const on = gameMenuHtml({ ...base, phone: { sound: true, full: false } }), off = gameMenuHtml({ ...base, phone: { sound: false, full: true } });
    expect(acts(on)).toEqual(['close', 'restartOrgan', 'shop', 'guide', 'howto', 'settings', 'mainMenu', 'sound', 'fullScreen']);
    expect(on).toMatch(/data-menu="sound" aria-pressed="true">Sound: on</); expect(on).toMatch(/data-menu="fullScreen" aria-pressed="false">Full screen</);
    expect(off).toMatch(/data-menu="sound" aria-pressed="false">Sound: off</); expect(off).toMatch(/data-menu="fullScreen" aria-pressed="true">Leave full screen</);
    expect(acts(gameMenuHtml({ ...base, phone: { sound: true, full: null } })), 'an iPhone has no full screen to offer').not.toContain('fullScreen');
    // (one line under each: with two under one of them the last row fell off the foot of a small phone)
    expect(gameMenuHtml({ ...base, keeps: true })).toMatch(/your other games and collections; Continue comes back here/); for (const m of on.match(/<small>[^<]*/g)!) expect(m.length - 7, m).toBeLessThan(40);
    const css = readFileSync('src/style.css', 'utf8'); expect(css).toContain('body.shell.compact #hud :is(#btnSound, #btnFull) { display: none; }');
    // (the squares of the cells share what height the figures leave: never under them)
    expect(css).toMatch(/body\.shell\.compact #app #cellBar \{[^}]*max-height: calc\(100% - var\(--col-h, 110px\) - \d+px/);
  });
  it('other games, the collections and the ranking are on the title, one press away, and not said again here', () => {
    for (const other of ['play', 'infectHub', 'atlas', 'stats', 'organs', 'daily']) expect(acts(gameMenuHtml(base)), other).not.toContain(other);
  });
  it('a retry or a restart says what it costs, and cannot be pressed with no try left', () => {
    expect(gameMenuHtml({ ...base, retry: true, triesLeft: 2 })).toMatch(/uses one of 2 tries left/); expect(gameMenuHtml({ ...base, retry: true, triesLeft: 1 })).toMatch(/uses your last try/);
    const none = gameMenuHtml({ ...base, retry: true, triesLeft: 0 });
    expect(none).toMatch(/data-menu="retryWave" disabled/); expect(none).toMatch(/data-menu="restartOrgan"[^>]*disabled/);
    expect(gameMenuHtml(base)).not.toMatch(/tries? left/);
  });
  // (reported on 2026-12-29: "when tryng to restart the knee in endless, it took me back to level one": the menu's
  // Restart led to a page whose one choice ended the run and began a new one from the heart)
  it('in Endless, Restart this organ says what it does: the organ from its first wave, and the run goes on', () => {
    const e = gameMenuHtml({ ...base, endless: true });
    expect(e).toMatch(/data-menu="restartOrgan" class="danger">Restart this organ<small>from its first wave: the run goes on<\/small>/); expect(e).not.toMatch(/run ends/);
    expect(acts(e), 'one row, as in a career: ending the run is asked on the page behind it').toEqual(acts(gameMenuHtml(base)));
    for (const m of gameMenuHtml({ ...base, endless: true, phone: { sound: true, full: false } }).match(/<small>[^<]*/g)!) expect(m.length - 7, m).toBeLessThan(40);
  });
  it('it asks first: the organ again is the first choice, and ending the run a choice of its own, named as that', () => {
    const h = stageRestartHtml({ organ: 'knee', stage: 10, wave: 4, fall: { gold: 18, ranked: '+25' } });
    expect(h).toMatch(/<h2>Restart the knee\?<\/h2>/); expect(acts(h)).toEqual(['stageRestart', 'abandonYes', 'back']);
    expect(h).toMatch(/data-menu="stageRestart" class="primary">Restart the knee<small>stage 10 again, from its first wave<\/small>/);
    expect(h).toMatch(/data-menu="abandonYes" class="danger">End the run<small>a new run, from the heart<\/small>/); expect(h).toMatch(/data-menu="back" data-first>Carry on</);
    expect(h, 'the run is not ended: it keeps what it has cleared').toMatch(/at full health\. Your run continues: its 9 stages cleared are kept\./);
    expect(stageRestartHtml({ organ: 'lungs', stage: 2, wave: 4, fall: null })).toMatch(/Your run continues: its 1 stage cleared is kept\./);
    expect(stageRestartHtml({ organ: 'heart', stage: 1, wave: 4, fall: null })).toMatch(/at full health\. Your run continues\.</);
  });
  it('and says what it costs, with its figures: a fall once a wave of the stage is cleared (ranked there if the run\'s first), nothing before', () => {
    const fall = stageRestartHtml({ organ: 'knee', stage: 10, wave: 4, fall: { gold: 18, ranked: '+25' } });
    expect(fall).toMatch(/<b>It counts as a fall<\/b>, as if the knee had failed at wave 4: the run is put on your leaderboard where it stands, and the waves it survived are paid \(18 gold\)\./);
    expect(fall).toMatch(/It is ranked here, where it first falls \(ranking \+25\)\./);
    expect(stageRestartHtml({ organ: 'knee', stage: 10, wave: 4, fall: { gold: 0, ranked: '−12' } })).toMatch(/the waves it survived are paid\. It is ranked here, where it first falls \(ranking −12\)\./);
    // (a run that fell before is on its board and was ranked then: the board keeps its furthest point, with one more fall)
    const again = stageRestartHtml({ organ: 'knee', stage: 10, wave: 2, fall: { gold: 6, ranked: null } });
    expect(again).toMatch(/<b>It counts as a fall<\/b>, as if the knee had failed at wave 2: your leaderboard keeps the run's furthest point and counts one more fall, and the waves it survived are paid \(6 gold\)\.</);
    expect(again).not.toMatch(/ranked here|where it stands/);
    const free = stageRestartHtml({ organ: 'knee', stage: 10, wave: 1, fall: null });
    expect(free).not.toMatch(/counts as a fall|ranked here|leaderboard/); expect(free).toMatch(/None of its waves is cleared yet, so it costs nothing\./);
    expect(stageRestartHtml({ organ: '<i>x</i>', stage: 3, wave: 2, fall: { gold: 1, ranked: '<b>' } })).not.toMatch(/<i>|\(ranking <b>/);
  });
  it('the menu\'s restart in Endless begins the stage again; only the button that says so ends the run (src/main.ts, read as text)', () => {
    const ask = part('askRestart');
    expect(ask).toMatch(/if \(!s\.endless \|\| !playing\(s\)\) \{ closeMenu\(\); restart\(\); return; \}/); // (an organ of the career, a daily, a duel: as before)
    expect(ask, 'a run worth asking about: the page; else the stage again at once').toMatch(/if \(s\.stage > 1 \|\| runInProgress\(\)\) openMenu\(\{ page: 'abandon' \}\); else \{ closeMenu\(\); restartStageNow\(\); \}/);
    // the page is told what a fall here would pay and do to the ranking, worked out as they will be applied
    expect(main).toMatch(/menuPage\.page === 'abandon'\) \{\n\s*h = stageRestartHtml\(\{ organ: organWord\(s\.level\), stage: s\.stage, wave: s\.wave, fall: restartFalls\(s\) \? \{ gold: wavesGold\(career, s\), ranked: s\.fell \? null : signed\(endlessDelta\(s\.stage - 1\)\) \} : null \}\);/);
    expect(main).toMatch(/const endlessDelta = \(stages: number\) => applyRated\(ratingSave, null, \{ date: '', kind: 'endless', delta: endlessChange\(ratingSave\.rating, career\.difficulty, stages\) \}\)\.delta;/);
    expect(main).toMatch(/else if \(a === 'stageRestart'\) \{ closeMenu\(\); restartStageNow\(\); \}/);
    const now = part('restartStageNow');
    expect(now).toContain('restartStage(career, s)'); expect(now, 'the run is not ended, and no new one begun').not.toMatch(/closeEndlessRun|newGame\(|restart\(\)/);
    expect(now, 'ranked once, where it first falls: a restart counted as a fall is that').toMatch(/if \(r\.fall && !s\.fell\) rateEndless\(s\.stage - 1\);/);
    // (a note on the map stays 2.6 seconds: it says what happened in a few words, and the figures are on the page that asked)
    expect(now).toMatch(/is at full health\.\$\{r\.fall \? ' Counted as a fall\.' : ''\}/); expect(now).not.toMatch(/gold for the waves survived/);
    expect(now, 'and what no page said: the resistance the stage\'s doses bred').toMatch(/\$\{grew \? ` Resistance grew: \$\{grew\}\.` : ''\}/);
    expect(main, 'ending the run is its own button').toMatch(/else if \(a === 'abandonYes'\) \{\n[^\n]*\n\s*closeEndlessRun\(\); closeMenu\(\); restart\(\);/);
  });
  it('a practice, an attack and a duel each have their own way out, and no research', () => {
    // (re-set 2026-12-31: the practice is one of the tutorial's lessons, which can be begun again from its menu)
    expect(acts(gameMenuHtml({ ...base, kind: 'practice' }))).toEqual(['close', 'lessonAgain', 'endPractice', 'guide', 'howto', 'settings']);
    expect(acts(gameMenuHtml({ ...base, kind: 'attack' }))).toEqual(['close', 'giveUp', 'guide', 'howto', 'settings', 'mainMenu']);
    expect(acts(gameMenuHtml({ ...base, kind: 'attack', restart: false }))).toEqual(['close', 'guide', 'howto', 'settings', 'mainMenu']);
    expect(acts(gameMenuHtml({ ...base, kind: 'duel' }))).toEqual(['close', 'restartOrgan', 'guide', 'howto', 'settings', 'mainMenu']);
  });
});

describe('After a wave', () => {
  const names = { entries: ['left', 'right'], vessel: (v: string) => `${v} vessel`, kind: (_t: string, n: number) => (n === 1 ? 'Virus' : 'Viruses') };
  const log = (cost: Record<string, number>) => ({ came: [{ entry: 'left', type: 'virus' as const, n: 4 }, { entry: 'right', type: 'virus' as const, n: 1 }], cost });
  it('the panel reports only what got through, by vessel', () => {
    expect(lastWaveHtml(log({}), { ...names, hidden: false })).toBe('');
    const h = lastWaveHtml(log({ right: 3 }), { ...names, hidden: false });
    expect(h).toContain('right vessel'); expect(h).toContain('3 health'); expect(h).not.toContain('left vessel');
  });
  it('after a hidden wave it says what each vessel brought, which nobody was told', () => {
    const h = lastWaveHtml(log({ right: 3 }), { ...names, hidden: true });
    expect(h).toContain('left vessel'); expect(h).toContain('4 Viruses'); expect(h).toContain('1 Virus'); expect(h).toContain('3 health');
  });
  it('the energy a wave pays is on its card alone: the game leaves no note of it in the panel', () => {
    const s = newGame(2); s.heartHp -= 6; endWave(s);
    expect(s.phase).toBe('prep'); expect(s.message).toBe(''); expect(s.lastSummary?.energy).toBeGreaterThan(0); expect(s.lastSummary?.regrown).toBe(2);
  });
  it('the card is about the wave that ended: the next one is in the panel', () => expect(main).not.toMatch(/nextWaveHtml/));
});

describe('One place for each subject', () => {
  it('there is no drawer that says the rules, the organ and the cells a second time', () => {
    for (const gone of ['id="info"', 'infoBody']) expect((page + main).includes(gone), gone).toBe(false);
  });
  it('the wave\'s card says for each pathogen which vessels it takes, to whoever cannot see the map\'s tags', () => {
    const h = waveCardHtml({ title: 'W', inWave: false, coming: [{ type: 'virus', n: 3, boss: false, up: 'the left vessel and the lower vessel' }], comingCount: 3, combos: [], combosOpen: false, vesselName: String, pic: () => '' });
    expect(h).toContain('<span class="vh"> up the left vessel and the lower vessel</span>');
  });
  it('an organ has one page: its seals with this run\'s progress are on it, not on a page of their own', () => {
    expect(all).not.toMatch(/masteryCardHtml|page: 'mastery'/); expect(main).toMatch(/atlasOrganHtml\(progress, career, menuPage\.level, unlocked, /);
  });
  it('that page knows how the game on the screen stands on each seal still to earn', () => {
    const s = newGame(2), p = freshProgress(), notes = atlasRunNotes(s, p);
    expect(Object.keys(notes).length).toBeGreaterThan(0); for (const x of Object.values(notes)) expect(x.length).toBeGreaterThan(3);
    p.seals[LEVELS[2].id] = SEALS[LEVELS[2].id].map((x) => x.id); expect(Object.keys(atlasRunNotes(s, p)).filter((k) => k !== 'stewardship')).toEqual([]);
    s.endless = true; expect(atlasRunNotes(s, freshProgress())).toEqual({}); // (no seals are earned there)
  });
  it('an outbreak is sent to a friend from Infect a Friend, and the Duels page has no second way to do it', () => {
    expect(acts(duelsHtml([]))).toEqual(['duelFor', 'duelFor', 'duelFor', 'duelOpen', 'back']);
    expect(duelsHtml([])).not.toContain('buildOutbreak');
  });
});

describe('How to play', () => {
  const page = howToPlayHtml(), text = page.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '), words = text.split(' ').length;
  it('is a page to read, not a book: the goal in sight, the rest folded by subject', () => {
    expect(words).toBeLessThan(1150); // (1130 until nodes could stand anywhere, 2026-12-27: moving, and spreading them out; 1100 until capsules came, 2026-12-26: a rule every player needs)
    expect([...page.matchAll(/<details/g)].length).toBeGreaterThanOrEqual(5);
    expect(page.slice(0, page.indexOf('<details'))).toMatch(/health/);
  });
  it('leaves to the tutorial, the Field Guide, the Atlas and Settings what is theirs', () => {
    expect(text).not.toMatch(/Wave 1:|Wave 7:/); expect(text).not.toMatch(/Sharing|Nothing is sent anywhere/); expect(text).not.toMatch(/five-cornered net|small numbers/);
  });
  it('takes its figures from the game', () => {
    for (const t of ['igm', 'igg', 'iga'] as const) expect(text).toContain(String(CONFIG.nodes[t].cost));
    expect(text).toContain(String(CONFIG.cells.neutrophil.energy)); expect(text).toContain(`${CONFIG.borrowTargetEnergy} energy`);
  });
  it('shows all its subjects at once: only the first is open, and it is short', () => {
    const h = howToPlayHtml(), open = h.match(/<details open>.*?<\/details>/s)![0];
    expect((h.match(/<details open>/g) ?? []).length).toBe(1); expect(open.replace(/<[^>]+>/g, ' ').split(/\s+/).length).toBeLessThan(200);
  });
  it('its one thing to do is the tutorial', () => expect(page).toMatch(/class="backRow"><button data-menu="tutorial" class="primary"/));
});

describe('What the screen shows is not said again over it', () => {
  it('placing, evolving, repairing, selling and starting an organ are told to a screen reader, not in a note over the map', () => {
    for (const x of ['Evolved: ', 'Lymph node repaired', 'energy back.', ' placed[.,]', 'It now fires at', 'Welcome back', 'Back to the start of wave']) expect(new RegExp(`toast\\([^\\n]*${x}`).test(main), x).toBe(false);
  });
  it('the Field Guide says once how a form still to be found is found', () => {
    const h = defendersHtml([], NODE_TYPES, () => ''), times = (re: RegExp) => [...h.matchAll(re)].length;
    for (const re of [/to see it/g, /between waves/g, /silhouette/gi, /Not yet evolved/g]) expect(times(re), String(re)).toBeLessThanOrEqual(1);
    expect(times(/<li/g)).toBe(NODE_TYPES.length * 3); // (each kind's three places are there all the same)
  });
});

describe('A set of effects to discover', () => {
  it('How to play gives each combination\'s pair, and leaves what it does to be found (the Field Guide keeps it then)', () => {
    const text = howToPlayHtml();
    for (const id of COMBO_IDS) { expect(text).toContain(COMBOS[id].pair); expect(text).not.toContain(COMBOS[id].text); }
  });
});

describe('What is empty or in the way is not drawn', () => {
  const css = readFileSync('src/style.css', 'utf8'), html = readFileSync('index.html', 'utf8');
  it('the panel, the ring and what a pathogen is weak to go by the kinds this organ allows; the Field Guide by all the player has', () => {
    // (re-set 2026-12-31: in one of the tutorial's lessons they go by what the lesson is about, and the Field Guide by every kind)
    expect(main).toMatch(/const shown = \(\) => \(tut \? \{ \.\.\.lessonOffers\(lessonOf\(tut\)\), fresh: new Set<NodeType \| Unit>\(\) \} : revealed\(firstHeart\(\), s\.wave, s\.endless \? undefined : s\.level\)\);/);
    expect(main).toMatch(/guideHtml\(progress, defendersHtml\(progress\.forms, tut \? \[\.\.\.NODE_TYPES\] : revealed\(firstHeart\(\), s\.wave\)\.nodes\)/);
    expect(main).not.toMatch(/shown\(\)\.nodes\.length < NODE_TYPES\.length/); // (“more kinds open” is said of the first heart only)
  });
  it('a kind that cannot be placed looks it in the ring round a site, as in the panel: its picture pale, its price red', () => {
    // (the ring marks it data-off, so that it can still be pointed at and say why; the style was written for `disabled`)
    expect(main).toMatch(/class="rbtn[^\n]*data-off="1"/);
    expect(css).toMatch(/#popover\.radial \.rbtn\[data-off\] img \{[^}]*opacity: 0\.\d+/); expect(css).toMatch(/#popover\.radial \.rbtn\[data-off\] \.rc \{ color: #/);
    expect(css).not.toMatch(/\.rbtn(:[\w-]+)*(:not\()?\[disabled\]/);
  });
  it('a card over the map stands in the middle of the map the player sees, clear of the panel and of a phone\'s column', () => {
    const rule = css.match(/body\.shell #app :is\(#waveSummary, #discovery, #bossIntro\) \{([^}]*)\}/)?.[1] ?? '';
    expect(rule).toMatch(/left: calc\(\(100% - var\(--dock-r, 0px\)\) \/ 2\)/); expect(rule).toMatch(/max-width: calc\(100% - var\(--dock-r, 0px\) - 16px\)/);
  });
  it('a note keeps off the wave\'s title while that shows (from where it comes to rest, not from where it slides in)', () => {
    const place = main.slice(main.indexOf('function placeNotices()'), main.indexOf('function applyLayout()'));
    expect(place).toMatch(/const title = \$\('waveBanner'\);\s*if \(!title\.hidden && title\.offsetWidth\) others\.push\(\{ x: title\.offsetLeft,/);
    expect(place).toMatch(/\$\('waveSummary'\), \$\('discovery'\)/); // (nor over a wave's card, or a combination's)
  });
  it('while a new boss\'s card stands, tips wait and the notes on the map step back', () => {
    const tips = main.slice(main.indexOf('function tips(dt: number)'), main.indexOf('let tipPad'));
    expect(tips.slice(0, tips.indexOf('setHidden(tipEl, true)'))).toMatch(/!bossCard\.hidden/); expect(main).toMatch(/toggle\('card-open', [^)]*!bossCard\.hidden\)/);
    expect(css).toMatch(/body\.shell\.card-open #app #notices > :is\(#waveHint, #toast, #organTag\) \{ opacity: 0; \}/); // (gone, not a ghost over the card)
  });
  it('what a cell\'s square says lies over a standing tip, not under it', () => {
    const z = (sel: RegExp) => +(css.match(sel)?.[1] ?? NaN);
    expect(z(/body\.shell #app #cellBar \{[^}]*z-index: (\d+)/)).toBeGreaterThan(z(/\n#tip \{[^}]*z-index: (\d+)/));
  });
  it('the panel of a finished organ, which holds nothing, has no frame either', () => {
    expect(css).toMatch(/#panel:empty \{ display: none !important; \}/); // (over the full window's own rule for it too)
  });
  it('on a phone a page lies over the top bar\'s column, which would cover its edge', () => {
    const over = css.indexOf('body.shell:not(.title).menu-open #app #hud { z-index: 12; }'), under = css.indexOf('body.shell.compact.menu-open #app #hud { z-index: 10; }');
    expect(over).toBeGreaterThan(0); expect(under).toBeGreaterThan(over); // (as weighty as the wide window's rule, so the later one holds)
    expect(+css.match(/body\.shell:not\(\.title\) #app #menu \{ z-index: (\d+)/)![1]).toBeGreaterThan(10);
  });
  it('a wave\'s title stands aside for the plate over the map: paused, or the organ won or lost', () => {
    expect(css).toMatch(/#overlay:not\(\[hidden\]\) ~ #waveBanner \{ visibility: hidden; \}/);
    expect(html).toMatch(/<div id="overlay" hidden><\/div>\s*<div id="waveBanner"/); // (side by side, the plate first)
  });
  it('no rule is thrown away by the browser: a part drawn before or after an element does not stand inside :is() or :where()', () => {
    expect(css.match(/:(?:is|where)\([^)]*::[a-z-]+[^)]*\)/g) ?? []).toEqual([]);
  });
  it('a new boss\'s card stays within the lowest phone, with Ready always in view', () => {
    const card = css.match(/body\.shell\.compact #app #bossIntro \{([^}]*)\}/)?.[1] ?? '', ready = css.match(/body\.shell\.compact #app #bossIntro button \{([^}]*)\}/)?.[1] ?? '';
    expect(card).toMatch(/max-height: calc\(100% - \d+px\)/); expect(card).toMatch(/overflow-y: auto/); expect(ready).toMatch(/position: absolute/); expect(ready).toMatch(/bottom: \d+px/);
  });
  it('on a phone the map\'s free part begins after the window\'s own margin on the left (a camera hole may be on one side alone), and notes keep off the home bar', () => {
    expect(css).toMatch(/--safe-left: env\(safe-area-inset-left, 0px\); --safe-bottom: env\(safe-area-inset-bottom, 0px\);/);
    expect(main.match(/function viewInsets[^]*?\n\}/)![0]).toMatch(/layout === 'compact'\) return \{[^}]*left: up\(Math\.max\(4, windowEdge\('left'\)\)\)/);
    expect(main.match(/function placeOnPhone[^]*?\n\}/)![0]).toMatch(/windowEdge\('bottom'\)/);
  });
  it('a tip that is one line for now has no button nobody sees', () => {
    expect(css).toMatch(/body\.shell\.compact #app #tip:is\(\.brief, \.tiny\) button \{ display: none; \}/);
  });
  it('on a phone a tip waits while a cell is in the hand or a card is open: a card stood half over it', () => {
    expect(main.match(/\nfunction tips\([^]*?\n\}/)![0]).toContain("(layout === 'compact' && (panelOpen() || !!view.target || !inspectEl.hidden || !popover.hidden))");
  });
});
