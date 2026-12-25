// The pages for permanent rewards: the Pathogen Field Guide, the Anatomy Atlas (organ mastery's home) and the laboratory's
// honours. HTML only; main.ts shows them in the menu and acts on their buttons (data-menu).
import { CONFIG, LEVELS, organTitle, organWord, type BacteriumType, type PathogenType } from './config';
import { MASTERY_PERKS, STAR_REWARDS, contractText, masteredOrgan, starsOf, type Career } from './career';
import { type Progress, methodsFor, METHOD_NAMES, secondDiscovery, discoveriesFor } from './progress';
import { SEALS, STEWARDSHIP } from './mastery';
import { guideEntry } from './guide';
import { organArt } from './draw';
import { icon, nodeIcon } from './icons';
import { IGG_SKIN_OF, iggLookName } from './nodeArt';
import { backRow, esc } from './text';
import { bossLore, personaOf, PERSONA_NAMES, PERSONA_NOTES } from './personality';

/** Each seal's own mark, so progress reads without colour: earned filled, missing hollow. */
const MARKS = [['◆', '◇'], ['●', '○'], ['▲', '△']];
export const sealMark = (i: number, earned: boolean) => `<span class="seal ${earned ? 'on' : ''}" aria-hidden="true">${MARKS[i][earned ? 0 : 1]}</span>`;
const sealsOf = (p: Progress, id: string) => p.seals[id] ?? [];

// organ pictures for the Atlas, made once from the organs' own drawings
const pics = new Map<string, string>();
export function organPic(i: number): string {
  const L = LEVELS[i];
  if (!pics.has(L.id)) pics.set(L.id, organArt(L, 0.3).img.toDataURL());
  return pics.get(L.id)!;
}

/** The Atlas: every organ in campaign order; a silhouette until unlocked, inked once cleared, in colour with all three seals. */
export function atlasHtml(p: Progress, unlocked: number): string {
  const cards = LEVELS.map((L, i) => {
    const got = sealsOf(p, L.id), n = SEALS[L.id].filter((x) => got.includes(x.id)).length;
    const state = i >= unlocked && !got.length ? 'unknown' : n === 3 ? 'colour' : got.includes('clear') ? 'ink' : 'faint';
    const marks = SEALS[L.id].map((x, k) => sealMark(k, got.includes(x.id))).join('');
    return `<button data-menu="atlasOrgan" data-level="${i}" class="atlasCard ${state}" aria-label="${esc(organTitle(i))}: ${state === 'unknown' ? 'not yet discovered' : `${n} of 3 seals`}">
      <img alt="" src="${organPic(i)}"><b>${i + 1}. ${state === 'unknown' ? '?' : esc(organTitle(i))}</b><span class="marks">${marks}</span><small>${n} of 3 seals</small></button>`;
  }).join('');
  return `<h2>Anatomy Atlas</h2><p class="sub">Every organ, in the order the campaign meets them. An organ is a faint silhouette until you reach it, inked once cleared, and in full colour once all three of its seals are earned. Open one for its seals and goals.</p>
    <div class="atlas">${cards}</div>${backRow()}`;
}

/** An organ's page: what makes it different, its seals (earned, and the exact goals still open), the lasting perk they
 *  bring together, and a button to play it. `now`: this organ is the one on the screen, and how that game stands on each
 *  seal still open (then the page offers no other game of it). */
export function atlasOrganHtml(p: Progress, career: Career, i: number, unlocked: number, now: { seals: Record<string, string> } | null = null): string {
  const L = LEVELS[i], got = sealsOf(p, L.id), known = i < unlocked || got.length > 0, n = SEALS[L.id].filter((x) => got.includes(x.id)).length;
  const row = (mark: string, id: string, title: string, goal: string, done: boolean, won = 'earned') => `<li class="${done ? 'done' : ''}">${mark}<span><b>${esc(title)}</b>${done ? ` <small>${won}</small>` : ''}<small>${esc(goal)}</small>${now?.seals[id] ? `<small class="prog">Now: ${esc(now.seals[id])}</small>` : ''}</span></li>`;
  const seals = SEALS[L.id].map((x, k) => row(sealMark(k, got.includes(x.id)), x.id, x.title, x.goal, got.includes(x.id))).join('');
  const stew = L.id === STEWARDSHIP.organ && (!!career.bought.antibiotic || p.stewardship)
    ? `<h3>Antibiotic mastery</h3><ul class="sealList">${row(`<span class="seal ${p.stewardship ? 'on' : ''}" aria-hidden="true">${p.stewardship ? '✚' : '✛'}</span>`, 'stewardship', STEWARDSHIP.title, STEWARDSHIP.goal, p.stewardship, 'earned: Burst treatment unlocked')}</ul>` : '';
  return `<div class="atlasPage"><img class="atlasPic ${!known ? 'unknown' : n === 3 ? 'colour' : got.includes('clear') ? 'ink' : 'faint'}" alt="" src="${organPic(i)}">
    <div><h2>${i + 1}. ${known ? esc(L.title) : 'Not yet discovered'}</h2>
    ${known ? `<p class="sub"><b>${esc(L.feature)}</b>. ${esc(L.twist)}</p><p class="sub needs">${esc(L.handicap.text)}</p>${i ? `<p class="sub">Pathogens here have ${Math.round(CONFIG.levelHpGrowth * i * 100)}% more health than on the heart.</p>` : ''}` : '<p class="sub">Clear the organs before it to reach it.</p>'}
    <h3>Seals · ${n} of 3</h3><ul class="sealList">${seals}</ul>
    <p class="sub perk${n === 3 ? ' got' : ''}"><b>${n === 3 ? 'Mastered' : 'All three together'}:</b> ${esc(MASTERY_PERKS[L.id])}</p>${stew}</div></div>
    ${backRow(!now && i < unlocked ? `<button data-menu="level" data-level="${i}" class="primary">${career.cleared[i] ? `Replay the ${esc(organWord(i))}<small>any clear can earn seals; a quarter of the gold</small>` : `Defend the ${esc(organWord(i))}`}</button>` : '')}`;
}

/** The laboratory's honours: what the stars unlock, the contracts on offer, and the perk each organ's seals bring (its
 *  seals are on its own page of the Atlas, which its row opens). */
export function honoursHtml(career: Career, seals: Record<string, string[]>): string {
  const stars = starsOf(career), offers = career.contracts?.list ?? [], mastered = LEVELS.filter((L) => masteredOrgan(seals, L.id)).length;
  return `<div class="honours"><section><h3>Stars <small>${stars} of ${LEVELS.length * 3}</small></h3><p class="sub">One for clearing an organ, two with 60% of its health left, three at full health (which also pays a flawless bonus, every time). What they unlock is yours for good.</p>
    <ul>${STAR_REWARDS.map((r) => `<li${stars >= r.stars ? ' class="got"' : ''}><b>${r.stars} ★</b><span>${esc(r.text)}</span><em>${stars >= r.stars ? 'Unlocked' : `${r.stars - stars} to go`}</em></li>`).join('')}</ul>
    <h3>Contracts</h3><p class="sub">${offers.length ? 'Win a cleared organ again in this way for extra gold; then a new contract takes its place.' : 'Clear an organ to be offered contracts.'}</p>
    ${offers.length ? `<ul>${offers.map((x) => `<li><span>${esc(contractText(x))}</span><em>+${x.gold} gold</em></li>`).join('')}</ul>` : ''}</section>
    <section><h3>Organ mastery <small>${mastered} of ${LEVELS.length}</small></h3><p class="sub">All three of an organ's seals bring a perk that works on every organ, for good.</p>
    <ul>${LEVELS.map((L, i) => { const done = masteredOrgan(seals, L.id); return `<li${done ? ' class="got"' : ''}><button data-menu="atlasOrgan" data-level="${i}"><b>${esc(L.organ)}</b><span>${esc(MASTERY_PERKS[L.id])}</span><em>${done ? 'Mastered' : `${Math.min((seals[L.id] ?? []).length, 3)} of 3 seals`}</em></button></li>`; }).join('')}</ul></section></div>`;
}

/** How many of an organ's three seals have been earned. */
export const sealCount = (p: Progress, level: number) => SEALS[LEVELS[level].id].filter((x) => sealsOf(p, LEVELS[level].id).includes(x.id)).length;

/** The Field Guide's index: every kind, a question mark until it has been met. */
export function guideHtml(p: Progress, extra = ''): string {
  const kinds = Object.keys(CONFIG.pathogens) as PathogenType[];
  const seen = kinds.filter((t) => p.seen.includes(t)).length, full = kinds.filter((t) => secondDiscovery(p, t)).length;
  // the kinds met so far as cards; the rest as small question marks after them, so the page isn't a wall of "not yet met"
  const cards = kinds.filter((t) => p.seen.includes(t)).map((t) => {
    const two = secondDiscovery(p, t);
    const lore = bossLore(t);
    return `<button data-menu="guideEntry" data-type="${t}" class="guideCard">${icon(t, 44)}<span><b>${esc(CONFIG.pathogens[t].name)}</b>${lore ? `<small class="bossTitle">${esc(lore.title)}</small>` : ''}<small>${two ? '★ both notes' : `${p.methods[t]?.length ?? 0} of ${discoveriesFor(t)} ways found`}</small></span></button>`;
  }).join('');
  const unmet = kinds.length - seen;
  const tiles = unmet ? `<h3 class="unmetHead">Not yet met <small>${unmet} more · each appears here when you meet it in battle</small></h3>
    <div class="guide unmet">${'<span class="guideCard unknown" aria-hidden="true">?</span>'.repeat(unmet)}</div>` : '';
  return `<h2>Pathogen Field Guide</h2><p class="sub">${seen} of ${kinds.length} kinds met · ${full} with both notes. An entry opens when its kind first appears in battle, and gives its second note once you have defeated it in two different ways (the final blow counts).</p>
    ${cards ? `<div class="guide">${cards}</div>` : ''}${tiles}${extra}${backRow()}`;
}

/** One kind's page: its picture, what it is, how to tell it, what it does, a tactical note; and, once defeated by two
 *  methods, an annotated note. */
export function guideEntryHtml(p: Progress, t: PathogenType): string {
  const e = guideEntry(t), have = p.methods[t] ?? [], can = methodsFor(t), two = secondDiscovery(p, t), need = discoveriesFor(t);
  const methods = can.map((m) => `<li class="${have.includes(m) ? 'done' : ''}">${have.includes(m) ? '✓' : '·'} ${esc(METHOD_NAMES[m])}</li>`).join('');
  // a boss's title and its line; an ordinary kind's family, and how that family carries itself on the map
  const lore = bossLore(t), persona = personaOf(t), look = iggLookName(t);
  const character = lore ? `<p class="bossLine">“${esc(lore.line)}”</p><p><b>As it weakens:</b> cracks spread over it at three quarters, half and a quarter of its health.</p>`
    : PERSONA_NOTES[persona] ? `<p><b>How it carries itself</b> (${esc(PERSONA_NAMES[persona])}): ${esc(PERSONA_NOTES[persona])}</p>` : '';
  return `<div class="guideEntry">${icon(t, 120)}<h2>${esc(e.name)}</h2><p class="kicker">${esc(e.kind)}${lore ? ` · <b class="bossTitle">${esc(lore.title)}</b>` : ''}</p>
    <p><b>How to tell it:</b> ${esc(e.looks)}</p>${character}<ul class="traits">${e.traits.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
    <p class="tip"><b>Tactics:</b> ${esc(e.note)}</p>
    ${look ? `<p class="lookRow"><img alt="" src="${nodeIcon('igg', IGG_SKIN_OF[t as BacteriumType])}" width="58" height="45"><span><b>Its IgG:</b> a node aimed at it takes the <i>${esc(look)}</i> look on the map.</span></p>` : ''}
    <h3>Defeated by · ${Math.min(have.length, need)} of ${need} for its second note</h3><ul class="methods">${methods}</ul>
    ${two ? `<p class="tip second"><b>Second note:</b> ${esc(e.second)}</p>` : ''}
    </div>${backRow()}`;
}
