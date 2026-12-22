import './style.css';
import { defeatTips } from './advice';
import { revealed, HEART_FEVER_WAVE, HEART_ACTIVATION_WAVE } from './reveal';
import { cardById, withResearch, CHALLENGES, CHALLENGE_IDS, challengeCheck, challengeGold, EVENTS, eventOn, type EventKind, type ChallengeId } from './experiments';
import { CONFIG, LEVELS, NODE_TYPES, BACTERIA, DIFFICULTIES, DRUGS, shapeName, type Drug, type BacteriumType, type Difficulty, type NodeType, type PathogenType, type VesselId } from './config';
import * as map from './level';
import { W, H, siteById, nearestOnVessel, dist, loadLevel } from './level';
import {
  type State, type Unit, UNITS, repairCheck, repairPrice, nodeHp, broken, newGame, step, advance, nextSpeed, canStartWave, sendUnitCheck, buyUnitCheck, unitPrice, unitName, unitAllowed,
  aliveCells, wave, resumeGame, leakSummary, nodeCost, buildCheck, iggBuildCheck, retargetCheck, nodeAt, nodeLevel, levelUpCheck, levelUpPrice, levelDef, totalWaves, surging,
  hasTarget, borrowCheck, selectableTargets, aimedAt, iggLimit, pathogenPos, cellPos, cancelCheck, sellCheck, sellValue, igeLife,
  lodgeCost, waveSpawns, type Spawn, stageLevel, stageMap, unguarded, waveHidden, adaptAfter, CMP, boostOf, boostersOf, IGD, adaptation, type Adapter, feverCheck, feverCost,
  STEP, abxAvailable, abxCheck, abxCost, play, nodeRange, prioritiesFor, PRIORITIES, type Priority,
} from './sim';
// every game this page starts shuffles which vessels the pathogens take
play.vary = true;
import { loadProgress, saveProgress, grant, recordSeen, recordKill, recordForm, recordFeat, exportBackup, importBackup, type Progress } from './progress';
import { FEATS, FEAT_IDS, featsHtml, type Feat } from './combatFeel';
import { streakOf } from './spectacle';
import { EVOLUTION, MAX_LEVEL, ALL_FORMS, formKnown, nodeTitle, nodeFullName, fullNameOf } from './evolution';
import { linksOf, linkLit, effectAt, breakthrough, roman, DEPT_INFO, labProgress, titleOf, bonusLines, withinGold } from './lab';
import { labHtml, journalFor, journalForDoctrine, asksFirst, isResearchDept, type LabState, type LabCtx, type LabRoom } from './labUi';
import { DOCTRINES, DOCTRINE_IDS, type DoctrineId } from './doctrine';
import { debriefOf, trainedKind } from './debrief';
import { RESEARCH_ART, DEPT_ART, art as labArt, COIN } from './labArt';
import { evolutionStrip, markingsHtml, defendersHtml, roleBeside } from './evolutionUi';
import { bossLore } from './personality';
import { sealsEarned, SEALS, STEWARDSHIP, stewardshipOpen } from './mastery';
import { atlasHtml, atlasOrganHtml, masteryCardHtml, sealCount, guideHtml, guideEntryHtml, organPic } from './rewards';
import { startTitle, stopTitle, setTitleMood } from './titleScene';
import { loadCareer, saveCareer, snapshot, runDoctrine, freshTotals, onOrganEnd, lastPlace, lastGoldLost, recordEndless, unlockedCount, freshCareer, perksOf, buy, buyCheck, UPGRADES, organBacteria, missingTargets, endlessOpen, type Career, type KV, type UpgradeId,
  starsOf, organStars, STAR_REWARDS, MASTERY_PERKS, masteredOrgan, refreshContracts, contractText, challengeModes, CHALLENGE_GOLD, goldFor, COSMETICS, ownsCosmetic, buyCosmetic, wearCosmetic, lastExtras, lastStarsGained, lastBests, lastDaily, lastResistance, lastSpread, lastRunEnded, lastCheckpoint, checkpointFor, frontier, PATIENTS, PATIENT_IDS, offerPatients, choosePatient, type PatientId, TRIES, countsTries, triesUsed, useTry, endRun, type RunSave, type Cosmetic, type CosmeticSlot, standardPerks, type PerkOptions, type Perks, DEPTS, DEPT_OF, deptOpen, buyDoctrine, doctrineCheck, wearDoctrine, resetDept, organsEverCleared, type Dept } from './career';
import { startTutorial, tutorialTick, tutorialNext, tutorialHolds, tutorialTarget, tutorialText, tutorialKeepClear, manualStep, type Tutorial } from './tutorial';
import { placeCallout, pickSpot, type Spot, type Circle } from './callout';
import { morph } from './morph';
import { unlockAudio, isMuted, setMuted, sfx, setMusicMood, setMusicPressure, setAmbience } from './sound';
import { pressureOf as musicPressureOf } from './music';
import { timeline, ghostsAt } from './attackPreview';
import { presetPlans } from './attackPresets';
import { playSounds } from './soundEvents';
import { pathogenAt, inspectHtml } from './inspect';
import { esc, forTouch, destroyed } from './text';
import { fadeWhenMore } from './moreFade';
import { ROUTE_KEYS } from './labels';
import { loadTelemetry, saveTelemetry, freshTelemetry, recordOrganEnd, recordCard, recordFrame, telemetryHtml, countEvent, recordFirst, recordDay, recordSeconds, SLOW_FRAME, type Telemetry, type EventGroup } from './telemetry';
import { organScale, draw, setView, vp, screenToMap, planTagAt, vesselWidth, prepareOrgan, setLook, motion, display, QUALITY, failing, failProgress, type View } from './draw';
import { canvasDensity, frameToScreen, autoScale, NO_INSETS, type Insets } from './viewport';
import { intoFootprint, beadRing, shownPos } from './stage';
import { drawEcg, ecgRate } from './ecg';
import { conditionOf, BAND_NAMES } from './vitals';
import { outbreakFor, newOutbreak, outbreakResult, outbreakStreak, runGrid, runShareText, organShareText, runLink, customLink, readChallenge, readCustom, customCode, customPerks, applyCustom, customName, CUSTOM_MODS, type Custom, type Challenge } from './social';
import { act, beginRecording, finishRecording, startPlayback, stepPlayback, playTo, playbackOver, highlightsOf, readReplay, sameRules, type Replay, type Playback, type Highlight } from './replay';
import { newRun, patientChoices, nextChoices, chooseOrgan, organDone, takeCard, startHp, isFinale, stepOf, runPerks as rogueRunPerks, recordRun, runGold, cardOf, type RogueRun } from './rogue';
import { activationLevel, activationOf, COMBOS, COMBO_IDS } from './synergy';
import { vitalsHtml, roster, comboStatus } from './vitalsPanel';
import { menuModes, MODES, UNLOCK_WAVES, menuParent, playHasNew, type Mode, ASSIST, assistOffered, assistEnergy, RATINGS, shouldAskFeedback, addFeedback, FEEDBACK_CHARS, type Rating } from './firstHour';
import { nextMove, launchAttack, launchDefence, checkPlan as checkPlanCost, reserveCap as reserveCapOf, attackOutcome, freshMatch, matchWinner, matchScore, matchOffer, nextCards, recordAttack, defenderPerks, isBoss, pathogenCost, attackBudget, planCost, perVessel, swarmOf, attackVessels, buildDefence, defenceOf, defenceCode, outbreakCode, readDuelCode, readDuelLink, readDuelRecords, checkOutbreak, reinforceCheck, abilityCheck, pressureOf, duelLink, ABILITY_IDS, ATTACK, attackTypesFor, arrivalOf, type AttackMatch, type Ability, type DuelCode, type DuelRecord, type Outbreak } from './attack';
import { readInfection, sentHere, infectLink, nextInfection, newThread, threadOf, threadId, readInfectSave, noteInfection, cleanName, shownName, type Infection, type InfectSave, type Thread, type Strike } from './infect';
import { infectHtml, infectOpenHtml, infectBadHtml, infectReadyHtml, infectResultButtons, infectCardLine, strikeToSender } from './infectUi';
import { freshDraft, maxCount, organPickerHtml, attackPanelHtml, attackResultHtml, vesselPopHtml, planPanelHtml, duelsHtml, duelCodeHtml, defendCardHtml, defendResultHtml, type AttackDraft, type PickFor } from './attackUi';
import { icon, nodeIcon, unitIcon } from './icons';
import { IGG_SKIN_OF, IGG_SKINS, iggSkin } from './nodeArt';
import { setUpLandscape, fitToVisibleScreen } from './orientation';
import { loadSettings, saveSettings, applySettings, watchSystemMotion, settingsHtml, keyName, keyLabel, assignable, bindKey, DEFAULT_KEYS, slowerQuality, autoStep, autoGraphics, QUALITY_NAME, type Settings, type KeyAction } from './settings';
import { howToPlayHtml } from './howto';
import { organSummaryHtml, careerStatsHtml } from './summary';
import { bodyMapSvg } from './bodyMap';
import { dailyFor, dailyPerks, applyDaily, today, DAILY_MODS, dailyGold, dailyStreak } from './daily';
import { createNotices } from './notices';

// ── The career: organs cleared, the game in progress, saved in this browser ──
const store: KV = {
  get(k: string): string | null { try { return localStorage.getItem(k); } catch { return null; } },
  set(k: string, v: string) { try { localStorage.setItem(k, v); } catch { /* private mode: progress lasts this visit */ } },
};
let career: Career = loadCareer(store);
let unlocked = unlockedCount(career);
/** The menu's Tutorial, once the career has begun, is a practice wave apart from it: the career and the game it
 *  stepped out of are kept here and come back when it ends, and nothing done in it is saved (src/main.ts startPractice). */
let practice: { career: Career; s: State; gameShown: boolean } | null = null;
const saveNow = () => { if (!practice) saveCareer(store, career); };
// permanent progress (seals, Field Guide, Stewardship), kept apart from the career; old careers get their first-clear seals
let progress: Progress = loadProgress(store, career);
// play data (telemetry.ts): this browser only, never sent; recorded unless turned off in Settings
let telemetry: Telemetry = loadTelemetry(store);
const recording = () => settings.telemetry !== 'off';
const saveTelemetryNow = () => { if (recording()) saveTelemetry(store, telemetry); };
/** One more of a play-data event (kept on this device only; nothing when recording is off). */
const note = (g: EventGroup, key: string, save = false) => { if (!recording()) return; countEvent(telemetry, g, key); if (save) saveTelemetryNow(); };
const saveProgressNow = () => saveProgress(store, progress);
saveProgressNow();
const vesselName = (v: VesselId) => map.VESSELS[v]?.name ?? map.LEVEL.map.vessels.find((x) => x.id === v)?.name ?? v; // (an entry of a forked vessel by its own name)
const organTitle = (i: number) => LEVELS[i].title.replace(/^The /, '');

/** The career's perks: its upgrades, organ mastery (from the seals earned) and star rewards; `mode`: a challenge
 *  replay's difficulty. */
/** The career's perks for a game (`withPatient`: with the run's patient, false for endless and the daily). */
const myPerks = (mode?: Difficulty, withPatient = true, o: PerkOptions = {}) => { const p = perksOf(career, liveSeals(), withPatient, o); if (mode) p.mode = mode; return p; };
/** A One Body, One Life organ's base: the career's research, or for the Daily Outbreak (one run shared by everyone)
 *  the standard research kit. */
const rogueBase = (r: RogueRun, o: PerkOptions) => (r.outbreak ? standardPerks() : myPerks(undefined, false, o));
/** The perks a saved game is played with: a daily challenge's own, else the career's at the game's difficulty. */
const runPerks = (r: RunSave) => {
  // (the doctrine is the one the organ began under, kept in its save; the shared challenges have the standard kit)
  // (an endless stage saved before it began has none yet: it takes the one worn now, as its "Stage" button does)
  const o: PerkOptions = { level: r.level, doctrine: runDoctrine(r) };
  return r.daily ? dailyPerks(standardPerks(), dailyFor(r.daily)) : r.custom && readCustom(r.custom) ? customPerks(standardPerks(), readCustom(r.custom)!) : r.rogue && career.rogue ? rogueRunPerks(rogueBase(career.rogue, o), career.rogue) : myPerks(r.mode, !r.stage, o);
};
/** The perks the game on screen is owed once the career's research has changed (a purchase, a reset): the shared
 *  challenges keep their standard kit; the rest are worked out again under the doctrine the organ began with, and with
 *  what this organ's own research cards (the experiment) added. */
function perksAfterResearch(): Perks {
  if (s.daily || s.custom || (s.rogue && career.rogue?.outbreak)) return s.perks;
  const o: PerkOptions = { level: s.level, doctrine: s.perks.doctrine ?? null };
  const base = s.rogue && career.rogue ? rogueRunPerks(rogueBase(career.rogue, o), career.rogue) : myPerks(s.perks.mode, !s.endless, o);
  return withResearch({ ...base, targets: s.perks.targets }, s.research ?? []);
}
/** The seals earned, counting only seals the organs still have (older saves may hold retired ones). */
function liveSeals(): Record<string, string[]> {
  return Object.fromEntries(Object.entries(progress.seals).map(([o, ids]) => [o, ids.filter((x) => (SEALS[o] ?? []).some((k) => k.id === x))]));
}
/** A challenge replay chosen on the Organs page, for the next organ started. */
let pendingMode: Difficulty | null = null;
applyLook();
let s: State = career.run ? resumeGame(career.run, runPerks(career.run)) : newGame(0, myPerks(undefined, true, { level: 0 }));
const view: View = { hoverVessel: null, hoverSite: null, selectedSite: null, popMode: 'main', coachAt: null, touch: matchMedia('(pointer: coarse)').matches };


const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
/** What the build menu and the cell list show now (a first time on the heart: a little more each wave). */
const firstHeart = () => !!practice || s.level === 0 && !s.endless && !s.daily && !s.attack && !career.cleared[0];
const shown = () => revealed(firstHeart(), s.wave);
/** Fever is shown (and its key works) from the heart's eighth wave on a first time; always elsewhere. */
const feverShown = () => !firstHeart() || s.wave >= HEART_FEVER_WAVE;
/** The activation meter shows from the heart's ninth wave on a first time, or as soon as it climbs this game. */
let actShownFor: State | null = null;
const meterShown = () => { if ((s.immune?.act ?? 0) >= 20) actShownFor = s; return !firstHeart() || s.wave >= HEART_ACTIVATION_WAVE || actShownFor === s; };
const newTag = (k: NodeType | Unit) => (shown().fresh.has(k) ? ' <em class="newTag">new</em>' : '');
const canvas = $<HTMLCanvasElement>('board');
const ctx = canvas.getContext('2d') ?? unsupported('it cannot draw on a canvas');
/** A browser the game cannot run in: say so plainly in the page, and go no further. */
function unsupported(why: string): never {
  document.body.innerHTML = `<main class="unsupported"><h1>Defend the Heart</h1><p>This browser can't run the game: ${why}. It plays in an up-to-date Chrome, Safari, Firefox or Edge, on a computer, tablet or phone.</p></main>`;
  throw new Error(`Defend the Heart: ${why}`);
}
const panel = $('panel');
const cellBar = $('cellBar'), cellSqs = $('cellSqs'), cellInfo = $('cellInfo');
/** The cells bar's line beside the squares: what the hovered (or focused) square's cell does, else how to send. */
let cellHover: string | null = null;
function showCellInfo() {
  const sq = cellHover ? cellSqs.querySelector<HTMLElement>(`.cellSq[data-u="${cellHover}"]`) : null;
  const u = sq?.dataset.u, text = sq?.dataset.info ?? (s.phase === 'combat' ? `${view.touch ? 'Tap' : 'Pick'} a cell, then a vessel: it goes at once, paid for with energy (a free one waiting goes first).` : 'Cells are sent during a wave. Point at one to see what it does.');
  if (cellInfo.textContent !== text) cellInfo.textContent = text;
  cellInfo.classList.toggle('on', !!u);
}
const hoverCell = (e: Event) => { const sq = (e.target as HTMLElement).closest('.cellSq') as HTMLElement | null; cellHover = sq?.dataset.u ?? null; showCellInfo(); };
const infoEl = $('info'), infoBody = $('infoBody');
const overlay = $('overlay');
const toastEl = $('toast');
const popover = $('popover');
fadeWhenMore(popover); // a long list of nodes or targets scrolls: its foot fades while there is more below
const menuEl = $('menu');
// the cell bar's height, for what sits above it at the foot of the map (the tips)
{ const bar = $('cellBar'), field = $('field'); const fit = () => field.style.setProperty('--bar-h', `${bar.hidden ? 0 : bar.offsetHeight}px`);
  new ResizeObserver(fit).observe(bar); new MutationObserver(fit).observe(bar, { attributes: true, attributeFilter: ['hidden'] }); }
// the top bar's height, for what the full-window layout hangs beneath it (the panel, its tabs, the notes)
{ const hud = $('hud'); const fit = () => document.body.style.setProperty('--hud-h', `${hud.offsetHeight}px`); new ResizeObserver(fit).observe(hud); }
// full screen (the full-window layout's top bar): the whole page, so the menus and cards come with the map. Hidden
// where the browser cannot (an iPhone) or the page may not (a frame without leave)
{ const b = $('btnFull') as HTMLButtonElement, can = typeof document.documentElement.requestFullscreen === 'function' && document.fullscreenEnabled !== false;
  b.hidden = !can;
  b.addEventListener('click', () => { if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined); else void document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => undefined); });
  document.addEventListener('fullscreenchange', () => { const on = !!document.fullscreenElement; b.setAttribute('aria-pressed', String(on)); b.title = on ? 'Leave full screen' : 'Full screen'; }); }
// the volume sliders (Settings): heard at once while dragged, kept when let go; the effects play a sound to judge by
menuEl.addEventListener('input', (e) => {
  const el = e.target as HTMLInputElement, k = el.dataset?.vol as 'musicVol' | 'sfxVol' | 'ambientVol' | undefined;
  if (!k) return;
  settings = { ...settings, [k]: Math.round(Number(el.value)) }; applySettings(settings);
  const out = el.nextElementSibling; if (out) out.textContent = `${settings[k]}%`;
});
menuEl.addEventListener('change', (e) => {
  const el = e.target as HTMLInputElement;
  if (!el.dataset?.vol) return;
  saveSettings(settings);
  if (el.dataset.vol === 'sfxVol') sfx.place();
});

const noticesEl = $('notices');
const notices = createNotices(noticesEl, toastEl, $('bossBar'));
const toast = notices.toast;
// a disabled button says why when it is tapped or clicked (its title holds the reason): a disabled button gets no click
// of its own, so this looks under the pointer for one
let lastWhy = '', lastWhyAt = 0;
document.addEventListener('pointerup', (e) => {
  const b = document.elementsFromPoint(e.clientX, e.clientY).find((el) => el instanceof HTMLButtonElement) as HTMLButtonElement | undefined;
  if (!b || !b.disabled || !b.title) return;
  const now = performance.now();
  if (b.title === lastWhy && now - lastWhyAt < 1500) return;
  lastWhy = b.title; lastWhyAt = now; toast(b.title);
});

// ── Canvas sizing and input ─────────────────────────────────────────────────
/** The most canvas pixels each graphics quality fills (a 4K window at double density would be 33 million). */
const PIXEL_BUDGET: Record<string, number> = { low: 2.6e6, medium: 5.2e6, high: 9.5e6, ultra: 15e6 };
/** What covers the canvas's edges in the full-window layout (the top bar, the ability tray, the side panel while it
 *  is open): the map is fitted into what is left, and the rest of the canvas shows tissue beyond the map's edge.
 *  Rounded up to 4 px, so a pixel's change in a bar's height never sets the view easing. */
function viewInsets(): Insets {
  if (!document.body.classList.contains('shell')) return NO_INSETS;
  const up = (n: number) => Math.ceil(Math.max(0, n) / 4) * 4;
  const c = canvas.getBoundingClientRect(), hud = $('hud').getBoundingClientRect(), bar = cellBar.hidden ? null : cellBar.getBoundingClientRect();
  return {
    top: up(hud.height ? hud.bottom - c.top + 6 : 0), left: 8,
    bottom: up(bar && bar.height ? c.bottom - bar.top + 6 : 8),
    right: up(document.body.classList.contains('panel-open') ? panel.offsetWidth + 14 : 0),
  };
}
let viewLaidOut = false, uiAuto = '';
/** Fit the canvas to its box (as sharp as the screen and the graphics quality allow) and the view to the canvas. */
function resize() {
  const auto = document.body.classList.contains('shell') ? String(autoScale(window.innerWidth, window.innerHeight)) : '1';
  if (auto !== uiAuto) { uiAuto = auto; document.body.style.setProperty('--ui-auto', auto); }
  const bw = canvas.clientWidth, bh = canvas.clientHeight;
  if (!bw || !bh) return;
  const dpr = canvasDensity(bw, bh, window.devicePixelRatio || 1, QUALITY[display.quality].dpr, PIXEL_BUDGET[display.quality] ?? 9.5e6);
  const cw = Math.round(bw * dpr), ch = Math.round(bh * dpr), resized = canvas.width !== cw || canvas.height !== ch;
  if (resized) { canvas.width = cw; canvas.height = ch; }
  // (the view is taken at once the first time, and while a menu covers the map: it eases only where it is watched)
  vp.layout(bw, bh, viewInsets(), !viewLaidOut || !gameShown || !!menuPage);
  viewLaidOut = true;
  return resized;
}
// (a canvas is cleared when its size changes: draw it again at once, so a window being dragged never shows it blank)
new ResizeObserver(() => { if (resize() && booted) refresh(performance.now()); }).observe(canvas);

function toMap(e: PointerEvent) {
  const r = canvas.getBoundingClientRect(), q = vp.toWorld(e.clientX - r.left, e.clientY - r.top);
  // (through the camera: while it leans in on a combination, a click still lands where the player points)
  return screenToMap(q.x, q.y);
}
/** Map units in this many screen pixels: a finger's reach stays the same size however small the map is drawn. */
const px = (n: number) => n / Math.max(0.01, vp.scale);
/** Keep a card of `w` × `h` at (left, top) inside the part of the map nothing covers. */
function inSafe(left: number, top: number, w: number, h: number, pad = 6): { left: number; top: number } {
  const a = vp.safe();
  return { left: Math.max(a.x + pad, Math.min(a.x + a.w - w - pad, left)), top: Math.max(a.y + pad, Math.min(a.y + a.h - h - pad, top)) };
}
function vesselAt(p: { x: number; y: number }): VesselId | null {
  let best: VesselId | null = null, bd = Infinity, onStem = false;
  for (const v of map.VESSEL_IDS) {
    const n = nearestOnVessel(map.VESSELS[v], p);
    const reach = vesselWidth(s, v) / 2 + (view.touch ? Math.max(40, px(18)) : 24);
    if (n.d <= reach && n.d < bd) { bd = n.d; best = v; onStem = n.s < map.forkAt(v); }
  }
  // the shared stem of a fork belongs to both branches: a cell sent up it takes the first
  return best && onStem ? map.routeAtStem(map.entryOf(best), null) : best;
}

// ── Pathogen details: click one to see what it is and how it stands ──
const inspectEl = $('inspect');
function closeInspect() { view.inspectId = null; inspectEl.hidden = true; }
let inspectSig = '';
function updateInspect() {
  if (view.inspectId == null) return;
  const q = s.pathogens.find((x) => x.id === view.inspectId && x.hp > 0);
  if (!q || s.phase !== 'combat') { closeInspect(); return; }
  const html = inspectHtml(s, q);
  if (html !== inspectSig) { inspectEl.innerHTML = html; inspectSig = html; }
  // keep the card beside the pathogen, inside the map (in the map's own coordinates, so it scrolls with a zoomed map)
  const pos = pathogenPos(q), { x, y } = vp.toScreen(pos.x, pos.y), a = vp.safe();
  const w = inspectEl.offsetWidth, h = inspectEl.offsetHeight;
  const at = inSafe(x + (x + w + 40 > a.x + a.w ? -w - 30 : 30), y - h / 2, w, h);
  inspectEl.style.left = `${at.left}px`; inspectEl.style.top = `${at.top}px`;
}
$('waveSummary').addEventListener('click', () => { $('waveSummary').hidden = true; });
$('bossIntro').addEventListener('click', (e) => { if ((e.target as HTMLElement).closest('[data-act="bossIntroClose"]')) $('bossIntro').hidden = true; });
$('bossIntro').addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); $('bossIntro').hidden = true; } });
inspectEl.addEventListener('click', (e) => { if ((e.target as HTMLElement).closest('[data-act=closeInspect]')) closeInspect(); });

/** Is a map point on the organ's picture? */
// (the organ is drawn larger than its footprint: a click anywhere on the drawing is a click on it)
const onOrgan = (p: { x: number; y: number }) => map.organClearance(intoFootprint(map.LEVEL, organScale(), p)) < 0;
/** Tap the organ: a card with its health and what makes it different. */
function openOrgan() {
  const L = levelDef(s), lodged = lodgeCost(s);
  view.selectedSite = null; organCardOpen = true;
  popover.classList.remove('wide', 'planPop'); popover.classList.add('organCard');
  popover.innerHTML = `<button class="x" data-act="close" aria-label="Close">×</button><h3>${esc(L.title)}</h3>
    <div class="hpRow"><b>${s.heartHp}/${L.hp}</b><i><b style="width:${(s.heartHp / L.hp) * 100}%"></b></i><small>health</small></div>
    <p><b>${esc(L.feature)}.</b> ${esc(L.twist)}</p><p class="sub needs">${esc(L.handicap.text)}</p>
    ${lodged ? `<p class="sub">Infection lodged in it costs <b>${lodged}</b> health at the end of every wave.</p>` : ''}
    ${!s.endless ? `<p class="sub">Organ ${s.level + 1} of ${LEVELS.length}: pathogens here have ${Math.round(CONFIG.levelHpGrowth * s.level * 100)}% more health than on the heart.</p>` : ''}`;
  popover.hidden = false;
  const pw = popover.offsetWidth, ph = popover.offsetHeight, a = vp.safe();
  const { x: cx, y: cy } = vp.toScreen(map.HEART.x, map.HEART.y), rx = L.map.rx * vp.scale;
  const at = inSafe(cx + rx + 16 + pw < a.x + a.w ? cx + rx + 16 : cx - rx - 16 - pw, cy - ph / 2, pw, ph);
  popover.style.left = `${at.left}px`; popover.style.top = `${at.top}px`;
}
let organCardOpen = false;

function siteAt(p: { x: number; y: number }): string | null {
  let best: string | null = null, bd = view.touch ? Math.max(64, px(30)) : 40; // (a finger needs a bigger target)
  for (const site of map.SITES) { const d = dist(p, site); if (d < bd) { bd = d; best = site.id; } }
  return best;
}

/** A click on a vessel (on the map or its key) with no cell chosen: send a waiting white cell up it. */
function choose(v: VesselId) { if (sendWith('white', v)) startHold('white', v); }
/** Send a waiting cell of this kind up vessel v. */
/** Can a cell of this kind go up a vessel now: one waiting, or (in a wave, with none waiting) one to be bought for its
 *  energy on the spot? `buys`: it will be bought. */
function deployCheck(u: Unit, v?: VesselId): { ok: boolean; reason: string; buys: boolean } {
  const send = sendUnitCheck(s, u, v);
  if (send.ok) return { ok: true, reason: '', buys: false };
  if (s.phase === 'combat' && !s.paused && s.stock[u] <= 0) { const buy = buyUnitCheck(s, u); return buy.ok ? { ok: true, reason: '', buys: true } : { ok: false, reason: buy.reason, buys: false }; }
  return { ok: false, reason: send.reason, buys: false };
}
function sendWith(u: Unit, v: VesselId): boolean {
  // none waiting: buy one for its energy and send it at once
  let bought = 0;
  if (s.phase === 'combat' && !s.paused && s.stock[u] <= 0 && buyUnitCheck(s, u).ok) { bought = unitPrice(s, u); act(s, 'buy', u); }
  const chk = sendUnitCheck(s, u, v);
  if (!chk.ok) { toast(u === 'white' && s.phase === 'combat' && !s.stock.white && !unitAllowed(s, 'white') ? `No white cells come to the ${levelDef(s).organ.toLowerCase()}.` : chk.reason); return false; }
  act(s, 'send', u, v); sfx.coin();
  const what: Record<Unit, string> = { white: 'fights its way out', neutrophil: 'engulfs the first bacterium it meets', basophil: 'clings to the first pathogen it meets', lymphocyte: `kills the viruses it meets, ${s.lymphoLevel} at most`, mast: 'bursts at the first pathogen it meets' };
  toast(`${unitName(u)} up the ${vesselName(v).toLowerCase()}: it ${what[u]}${bought ? ` (${bought} energy)` : ` (${s.stock[u]} left)`}.`);
  lastSig = '';
  return true;
}

// ── Hold to repeat: holding a vessel (on the map, or its key) keeps sending that cell up it while any are waiting ──
const HOLD = { first: 0.45, every: 0.3 };
let hold: { u: Unit; v: VesselId; next: number } | null = null;
/** After a send by a press on vessel v: holding on keeps sending the same kind. */
function startHold(u: Unit, v: VesselId) { hold = { u, v, next: performance.now() / 1000 + HOLD.first }; }
const endHold = () => { hold = null; };
/** Each frame: send again if the hold has lasted long enough (it ends when none are left, or the wave ends). */
function holdTick(now: number) {
  if (!hold) return;
  if (s.phase !== 'combat' || menuPage || s.paused) { hold = null; return; }
  if (now / 1000 < hold.next) return;
  if (!sendWith(hold.u, hold.v)) { hold = null; return; }
  hold.next = now / 1000 + HOLD.every;
}

// ── Build popover ───────────────────────────────────────────────────────────
/** The target list for an IgG node: every bacterium with its icon, name and Gram/shape; locked or unusable ones greyed with the reason. */
function targetButtons(act: string, disabled: (b: BacteriumType) => string): string {
  const fee = CONFIG.borrowTargetEnergy;
  // bacteria that never come to this organ: greyed (still pickable: a same-shape or same-stain match still helps)
  const here = organBacteria(s.level), away = (b: BacteriumType) => !here.includes(b);
  const awayCls = (b: BacteriumType) => (away(b) ? ' class="away"' : '');
  const awayNote = (b: BacteriumType) => (away(b) ? 'Not in this organ · ' : '');
  // the look the node will take on, aimed at this bacterium
  const look = (b: BacteriumType) => { const sk = IGG_SKIN_OF[b]; return `<img class="look" alt="" width="44" height="34" src="${nodeIcon('igg', sk)}" title="${esc(IGG_SKINS.find((x) => x.skin === sk)!.name)} IgG">`; };
  // grouped by Gram stain, each group headed and each button marked
  const group = (gram: '+' | '-') => `<h4 class="gramHead ${gram === '+' ? 'pos' : 'neg'}">${gram === '+' ? 'Thick-walled <small>(Gram-positive: stains purple)</small>' : 'Thin-walled <small>(Gram-negative: stains pink)</small>'}</h4><div class="types targets">${BACTERIA.filter((b) => CONFIG.pathogens[b].taxon!.gram === gram).map((b) => {
    const st = CONFIG.pathogens[b];
    if (!hasTarget(s, b)) {
      // not yet this organ's: borrow it for this organ for some energy
      const why = borrowCheck(s, b).reason;
      return `<button data-act="borrow" data-target="${b}"${awayCls(b)} ${why ? 'disabled' : ''} title="${esc(why || `${awayNote(b)}Borrow for this organ: ${fee} energy`)}">${icon(b, 34)}${look(b)}<span><b><i>${esc(st.plural)}</i></b> <em class="gram ${gram === '+' ? 'pos' : 'neg'}">${esc([shapeName(st.taxon!.shape), st.short].filter(Boolean).join(', '))}</em><small>${awayNote(b)}Borrow · ${fee} energy</small></span></button>`;
    }
    const why = disabled(b), n = aimedAt(s, b, view.selectedSite ?? undefined);
    const count = `${n} of ${iggLimit(s, b)} aimed`;
    return `<button data-act="${act}" data-target="${b}"${awayCls(b)} ${why ? 'disabled' : ''} title="${esc(awayNote(b) + why)}">${icon(b, 34)}${look(b)}<span><b><i>${esc(st.plural)}</i></b> <em class="gram ${gram === '+' ? 'pos' : 'neg'}">${esc([shapeName(st.taxon!.shape), st.short].filter(Boolean).join(', '))}</em><small>${esc(awayNote(b))}${esc(why && !why.startsWith('Already') ? why : count)}${s.borrowed.includes(b) ? ' · borrowed' : ''}</small></span></button>`;
  }).join('')}</div>`;
  return group('+') + group('-');
}

/** Borrow an IgG target for the rest of this organ, paying the organ's energy. */
function borrow(b: BacteriumType): boolean {
  const why = borrowCheck(s, b).reason;
  if (why || !act(s, 'borrow', b)) { if (why) toast(why); return false; }
  sfx.coin(); career.run = snapshot(s); saveNow();
  toast(`${CONFIG.pathogens[b].plural} borrowed as an IgG target for this organ (−${CONFIG.borrowTargetEnergy} energy).`);
  lastSig = '';
  return true;
}
/** This organ's exceptions to the IgG limit, as a clause (the bone marrow: ", and 3 at TB here"). */
const iggExtra = () => Object.entries(levelDef(s).iggPerTarget ?? {}).map(([b, n]) => `, and ${n} at ${CONFIG.pathogens[b as BacteriumType].plural} here`).join('');
/** Bacteria names in italics, joined. */
const bugNames = (ts: BacteriumType[]) => ts.map((b) => `<i>${esc(CONFIG.pathogens[b].plural)}</i>`).join(', ');
const targetNames = (ts: BacteriumType[]) => ts.map((b) => `<i>${esc(CONFIG.pathogens[b].plural)}</i>`).join(' and ');
const MULT_LINE = `×${CONFIG.iggMatch.target} on its target, ×${CONFIG.iggMatch.other} on every other bacterium, ×${CONFIG.iggMatch.nonBacterium} on viruses.`;

/** What an IgG node is aimed at, as a card for each target: the pathogen's picture, its name, its shape and stain. */
function aimCards(targets: BacteriumType[]): string {
  return `<div class="aimCards">${targets.map((b) => {
    const st = CONFIG.pathogens[b], gram = st.taxon?.gram;
    return `<div class="aimCard"><span class="aimPic">${icon(b, 58)}</span><span><small>Aimed at</small><b><i>${esc(st.plural ?? st.name)}</i></b><span class="sub">${esc([st.taxon ? shapeName(st.taxon.shape) : '', st.short].filter(Boolean).join(' · '))}</span>${gram ? `<em class="gram ${gram === '+' ? 'pos' : 'neg'}">${gram === '+' ? 'thick-walled' : 'thin-walled'}</em>` : ''}</span></div>`;
  }).join('')}</div>`;
}
function openSite(id: string, mode: View['popMode'] = 'main') {
  if (s.phase !== 'prep') {
    // during a wave a placed node can be looked at (what it is, and what an IgG is aimed at), not changed
    const node = nodeAt(s, id);
    if (!node || s.phase !== 'combat') { toast('Lymph nodes can only be placed between waves.'); return; }
    view.selectedSite = id; view.popMode = 'main'; organCardOpen = false; nodePeek = true; popover.classList.remove('organCard', 'radial', 'up', 'wide');
    popover.innerHTML = `<button class="x" data-act="close" aria-label="Close">×</button><h3>${esc(fullNameOf(node))} <i class="role">${esc(roleBeside(node.type, nodeLevel(node)))}</i></h3>${node.type === 'igg' ? aimCards(node.targets) : ''}<p class="sub">Form ${nodeLevel(node)} of ${MAX_LEVEL} · ${node.kills ?? 0} kill${node.kills === 1 ? '' : 's'} on this organ. It can be changed between waves.</p>${markingsHtml(node)}`;
    placePopover(siteById(id));
    return;
  }
  view.selectedSite = id; view.popMode = mode; organCardOpen = false; nodePeek = false; popover.classList.remove('organCard', 'radial', 'up');
  popover.classList.toggle('wide', mode === 'aim' || mode === 'reaim'); // the target list: wide, so all twelve fit without scrolling
  const site = siteById(id);
  const node = nodeAt(s, id);
  const x = `<button class="x" data-act="close" aria-label="Close">×</button>`;
  const back = `<p><button data-act="back">Back</button></p>`;
  if (mode === 'aim') {
    popover.innerHTML = `${x}<h3>Aim the IgG node</h3><p class="sub">${MULT_LINE}</p>
      ${targetButtons('aim', (b) => buildCheck(s, id, 'igg', [b]).reason)}${back}`;
  } else if (mode === 'reaim' && node) {
    popover.innerHTML = `${x}<h3>Re-aim the IgG node</h3><p class="sub">Now aimed at ${targetNames(node.targets)}. Re-aiming costs ${CONFIG.iggRetarget} energy.</p>
      ${targetButtons('reaim', (b) => node.targets.includes(b) ? 'Already aimed here.' : retargetCheck(s, id, [b]).reason)}${back}`;
  } else if (node) {
    const st = CONFIG.nodes[node.type];
    const left = igeLife(s) - node.wavesFought;
    const life = node.type === 'ige' ? `<p class="notice">Burns out after ${left} more wave${left === 1 ? '' : 's'}.</p>` : '';
    const reaim = selectableTargets(s).length > 1 ? `<button data-act="toreaim">Re-aim (${CONFIG.iggRetarget} energy)</button>` : '';
    const aim = node.type === 'igg' ? `${aimCards(node.targets)}${reaim ? `<p>${reaim}</p>` : ''}` : '';
    const lv = nodeLevel(node), NL = CONFIG.nodeLevels, kills = node.kills ?? 0, price = levelUpPrice(node, s);
    // what it does now: its level, the shop's upgrades and any IgD boost all counted
    const dmg = st.damage * s.perks.dmg[node.type] * (node.type === 'iga' ? 1 : NL.damage[lv - 1]) * (1 + (node.off ? 0 : boostOf(s, node)));
    const iga = node.type === 'iga', slowTo = (l: number) => Math.round((st.slow ?? 1) * NL.igaSlow[l - 1] * 100), slowFor = (l: number) => Math.round((st.slowSeconds ?? 2) * NL.igaSlowTime[l - 1] * 10) / 10;
    const gain = node.type === 'igd' ? `+${[25, 30][lv - 1] ?? 30}% for the nodes it boosts${lv === 2 ? `, +${Math.round((NL.range[2] - 1) * 100)}% reach` : ''}`
      : iga ? `slows to ${slowTo(lv + 1)}% speed for ${slowFor(lv + 1)}s${lv === 2 ? `, +${Math.round((NL.range[2] - 1) * 100)}% reach` : ''}`
      : lv === 1 ? `+${Math.round((NL.damage[1] - 1) * 100)}% damage` : `+${Math.round((NL.damage[2] - 1) * 100)}% damage, +${Math.round((NL.range[2] - 1) * 100)}% reach`;
    // which nodes an IgD is strengthening, or what strengthens this one
    const boosted = node.type === 'igd' ? s.nodes.filter((o) => !o.off && boostersOf(s, o).includes(node)) : [];
    const by = node.type === 'igd' || node.off ? [] : boostersOf(s, node), added = Math.round(node.boostDealt ?? 0);
    const boostLine = node.type === 'igd'
      ? (node.off ? '' : `<p class="notice boostNote">${boosted.length ? `Boosting <b>${boosted.length} node${boosted.length === 1 ? '' : 's'}</b> now: each wears a gold tag on the map.` : 'Boosting no nodes yet: build others in its reach.'}</p>`)
      : by.length ? `<p class="notice boostNote">Boosted by ${by.length === 1 ? `a level ${nodeLevel(by[0])} IgD` : `${by.length} IgDs`} nearby (gold threads run here): <b>+${Math.round(boostOf(s, node) * 100)}% damage</b>${by.length > 1 && boostOf(s, node) >= IGD.cap ? ` (the most IgDs can add)` : ''}.</p>` : '';
    const lvChk = levelUpCheck(s, id);
    // its numbers, and (below level 3) what the next level makes them: damage, how often, a second, reach
    const fires = !st.kind, reach = Math.round(nodeRange(s, node)), every = st.cooldown;
    const nextDmg = lv < 3 && !iga ? dmg * NL.damage[lv] / NL.damage[lv - 1] : dmg, nextReach = lv < 3 ? Math.round(reach * NL.range[lv] / NL.range[lv - 1]) : reach;
    const fmt = (v: number) => (v >= 10 ? String(Math.round(v)) : String(Math.round(v * 10) / 10));
    // complement: the most its four marks add on a thin-walled bacterium, at this strength
    const markPct = (d: number) => Math.round(CMP.perMark * CMP.max * CMP.thin * (d / CONFIG.nodes.cmp.damage) * 100);
    const row = (label: string, now: string, next: string) => `<tr><th>${label}</th><td>${now}</td>${lv < 3 ? `<td class="${next !== now ? 'up' : ''}">${next !== now ? `→ ${next}` : ''}</td>` : ''}</tr>`;
    const statTable = fires ? `<table class="nodeStats">${lv < 3 ? `<tr><th></th><td></td><td class="head">next form</td></tr>` : ''}
      ${node.type === 'iga' ? '' : row('Damage', fmt(dmg) + (node.type === 'igg' ? ' × match' : ''), fmt(nextDmg) + (node.type === 'igg' ? ' × match' : ''))}
      ${node.type === 'cmp' ? row('Marks', `up to +${markPct(dmg)}%`, `up to +${markPct(nextDmg)}%`) : ''}
      ${row('Every', `${every}s`, `${every}s`)}${node.type === 'iga' ? '' : row('A second', fmt(dmg / every), fmt(nextDmg / every))}${row('Reach', String(reach), String(nextReach))}
      <tr><th>Dealt</th><td colspan="2">${Math.round(node.dealt ?? 0)} damage on this organ</td></tr></table>` : '';
    // which pathogen in reach it fires at (set between waves)
    const prio = fires && prioritiesFor(node.type).length ? `<div class="prio"><span class="sub">Fires at:</span> ${PRIORITIES.filter((p) => prioritiesFor(node.type).includes(p.id)).map((p) => `<button data-act="prio" data-prio="${p.id}" class="${(node.priority ?? 'first') === p.id ? 'on' : ''}" aria-pressed="${(node.priority ?? 'first') === p.id}" title="${esc(p.blurb)}">${p.label}</button>`).join('')}</div>` : '';
    // (the top form's name is kept back until one has been reached: it is a silhouette in the strip above)
    const nextName = lv < 3 ? (lv + 1 < MAX_LEVEL || progress.forms?.includes(`${node.type}:${lv + 1}`) ? nodeTitle(node.type, lv + 1) : 'its final form') : '';
    const levelBtn = lv < 3 ? `<p><button data-act="levelUp" class="evolve" ${lvChk.ok ? '' : 'disabled'} title="${esc(lvChk.reason)}">Evolve into ${esc(nextName)} · ${price} energy<small>${gain}, for the rest of this organ${lvChk.ok ? '' : ` · ${esc(lvChk.reason)}`}</small></button></p>` : `<p class="motto">“${esc(EVOLUTION[node.type].motto)}”</p>`;
    // damage pathogens have done it, for good: repaired between waves for energy
    const rp = repairPrice(s, node), rpChk = repairCheck(s, id), hpNow = Math.round(nodeHp(node));
    const health = node.wear ? `<p class="sub nodeHealth"><b>Health ${hpNow} of ${CONFIG.nodeHealth.max}</b>${broken(node) ? ': broken, silent until repaired' : ''}. Damage from pathogens stays until it is repaired.</p>${s.phase === 'prep' ? `<p><button data-act="repair" ${rpChk.ok ? '' : 'disabled'} title="${esc(rpChk.reason)}">Repair to full · ${rp} energy${rpChk.ok ? '' : `<small>${esc(rpChk.reason)}</small>`}</button></p>` : ''}` : '';
    const level = `${health}<p class="sub"><b>Form ${lv} of ${MAX_LEVEL}</b>${lv === 3 ? ' (its last evolution)' : ''} · ${node.type === 'igd' ? `its boost has added ${added} damage` : `${kills} pathogen${kills === 1 ? '' : 's'} destroyed`} on this organ.</p>${markingsHtml(node)}${levelBtn}`;
    // a node placed since the last wave can be taken back, for everything paid for it
    const cancel = cancelCheck(s, id).ok ? `<p><button data-act="cancel" class="danger">Cancel this node<small>+${node.paid} energy back</small></button></p>`
      : sellCheck(s, id).ok ? `<p><button data-act="sell" class="danger">Sell this node<small>+${sellValue(node)} energy back${sellValue(node) ? ', half what it cost' : ' (it came free)'}</small></button></p>` : '';
    popover.innerHTML = `${x}<h3>${esc(fullNameOf(node))} <i class="role">${esc(roleBeside(node.type, lv))}</i></h3><p class="sub">Guards the ${esc(vesselName(site.vessel).toLowerCase())}.</p>${evolutionStrip(node.type, lv, progress.forms, iggSkin(node))}${aim}<p>${esc(forTouch(st.blurb))}</p><p class="sub">${node.type === 'igd' ? `Every other node in its reach, on any vessel, does ${[20, 25, 30][lv - 1]}% more damage` : node.type === 'ifn' ? `${Math.round(dmg * 10) / 10} a second to every virus in its field, which it slows to ${[60, 50, 45][lv - 1]}% speed; white cells in it can't be hijacked` : `${Math.round(dmg * 10) / 10} damage${node.type === 'igg' ? ' × match' : node.type === 'cmp' ? `, marking it to burst for ${CMP.perMark} a mark` : ''} every ${st.cooldown}s`}${st.slow ? `, slows to ${Math.round(st.slow * NL.igaSlow[lv - 1] * 100)}% speed for ${Math.round((st.slowSeconds ?? 2) * NL.igaSlowTime[lv - 1] * 10) / 10}s` : ''}.</p>${statTable}${prio}${boostLine}${level}${life}${cancel}`;
  } else if (!view.touch) {
    // with a pointer: the kinds of node in a ring round the site; pointing at one (or focusing it) previews it on the
    // site, reach and all, and describes it under the ring, with the combinations it would join here
    const kinds = shown().nodes, n = kinds.length, R = 75;
    popover.classList.add('radial');
    const btns = kinds.map((t, i) => {
      const st = CONFIG.nodes[t], c = t === 'igg' ? iggBuildCheck(s, id) : buildCheck(s, id, t);
      const a = -Math.PI / 2 + (i / n) * Math.PI * 2, x = 104 + Math.cos(a) * R, y = 104 + Math.sin(a) * R;
      const combos = comboPreview(t, id), ready = combos.some((m) => m.ready);
      const blurb = t === 'ige' ? st.blurb.replace('two waves', `${igeLife(s)} wave${igeLife(s) === 1 ? '' : 's'}`) : st.blurb;
      const info = `<h4>${esc(nodeFullName(t, 1))} <i class="role">${esc(roleBeside(t))}</i> · ${nodeCost(s, t)} energy</h4><p>${esc(blurb)}</p>${combos.map((m) => `<p class="cmb">${m.ready ? '<b>Ready here:</b> ' : ''}${esc(m.text)}</p>`).join('')}${c.ok ? '' : `<p class="why">${esc(c.reason)}</p>`}`;
      return `<button data-act="build" data-type="${t}" class="rbtn${ready ? ' combo' : ''}" style="left:${x}px;top:${y}px" ${c.ok ? '' : 'aria-disabled="true" data-off="1"'} aria-label="${esc(`${nodeFullName(t, 1)}, ${st.role}, ${nodeCost(s, t)} energy${c.ok ? '' : `: ${c.reason}`}`)}" data-info="${esc(info)}"><img alt="" src="${nodeIcon(t)}">${newTag(t)}<span class="rc">${nodeCost(s, t)}</span></button>`;
    }).join('');
    const intro = `<h4>Place a lymph node</h4><p>Beside the ${esc(vesselName(site.vessel).toLowerCase())}. You have <b>${s.energy}</b> energy.${s.perks.cheapFirst && !s.discountUsed ? ' Your first node this build costs half.' : ''} Point at a kind to see its reach.</p>${kinds.length < NODE_TYPES.length ? '<p class="sub">More kinds open as the heart\'s waves go on.</p>' : ''}`;
    popover.innerHTML = `<span class="ring" aria-hidden="true"></span>${btns}<button class="x rx" data-act="close" aria-label="Close">×</button><div class="rcap" role="status" data-intro="${esc(intro)}">${intro}</div>`;
  } else {
    // on a touch screen there is no pointing first: preview the first node that can be placed, so its reach shows
    if (view.touch && !view.ghost) { const first = shown().nodes.find((t) => (t === 'igg' ? iggBuildCheck(s, id) : buildCheck(s, id, t)).ok); if (first) view.ghost = { site: id, type: first }; }
    popover.innerHTML = `${x}<h3>Place a lymph node</h3><p class="sub">Beside the ${esc(vesselName(site.vessel).toLowerCase())}. You have <b>${s.energy}</b> energy.${s.perks.cheapFirst && !s.discountUsed ? ' Your first node this build costs half.' : ''} You can cancel it, for all of it back, until the wave starts.</p>
      <div class="types">${shown().nodes.map((t) => {
        const st = CONFIG.nodes[t];
        // IgG still needs a target, picked (or borrowed) in the next step: open while any target can take it
        const c = t === 'igg' ? iggBuildCheck(s, id) : buildCheck(s, id, t);
        return `<button data-act="build" data-type="${t}" ${c.ok ? '' : 'disabled'} title="${esc(c.reason)}"><img alt="" src="${nodeIcon(t)}" width="44" height="34"><span><b>${esc(nodeFullName(t, 1))}</b>${newTag(t)} <i class="role">${esc(roleBeside(t))}</i> · ${nodeCost(s, t)} energy<small>${esc(t === 'ige' ? st.blurb.replace('two waves', `${igeLife(s)} wave${igeLife(s) === 1 ? '' : 's'}`) : st.blurb)}</small></span></button>`;
      }).join('')}</div>${shown().nodes.length < NODE_TYPES.length ? '<p class="sub">More kinds open as the heart\'s waves go on.</p>' : ''}`;
  }
  placePopover(site);
}
/** Shows the site's popover beside it, on the side with more room, kept wholly inside the map (in the map's own
 *  coordinates: a zoomed map scrolls). */
function placePopover(site: ReturnType<typeof siteById>) {
  popover.hidden = false;
  const a = vp.safe();
  const pw = popover.offsetWidth, ph = popover.offsetHeight;
  const { x: cx, y: cy } = vp.toScreen(site.x, site.y);
  if (popover.classList.contains('radial')) {
    // the ring keeps to the map's uncovered part: near an edge it slides inward rather than run under a bar
    const at = inSafe(cx - pw / 2, cy - ph / 2, pw, ph, 4);
    popover.style.left = `${at.left}px`; popover.style.top = `${at.top}px`;
    popover.classList.toggle('up', cy > a.y + a.h * 0.55); // (its description above the ring when the site is low on the map)
    (popover.querySelector('.rbtn:not([data-off])') as HTMLButtonElement | null)?.focus({ preventScroll: true });
    return;
  }
  const wide = popover.classList.contains('wide'), left = wide ? a.x + (a.w - pw) / 2 : cx > a.x + a.w * 0.6 ? cx - pw - 30 : cx + 30;
  const at = inSafe(left, wide ? a.y + (a.h - ph) / 2 : cy - ph / 2, pw, ph);
  popover.style.left = `${at.left}px`; popover.style.top = `${at.top}px`;
  (popover.querySelector('button:not([disabled]):not(.x)') as HTMLButtonElement | null)?.focus({ preventScroll: true });
}
/** A duel's planner: the vessel whose pop-up is open. */
let planVessel: VesselId | null = null;
/** A placed node looked at during a wave (its popover open, read-only). */
let nodePeek = false;
function closeSite() {
  nodePeek = false;
  if (popover.contains(document.activeElement)) (document.activeElement as HTMLElement).blur();
  popover.hidden = true; view.selectedSite = null; view.ghost = null; view.popMode = 'main'; organCardOpen = false; planVessel = null; popover.classList.remove('wide', 'organCard', 'planPop', 'radial', 'up');
}
// pointing at an organ (or a replay of one) on the Organs page inks it ahead of time, so opening it doesn't pause
let preloadedLast = -1;
menuEl.addEventListener('pointerover', (e) => {
  const b = (e.target as HTMLElement).closest('[data-level]') as HTMLElement | null, i = Number(b?.dataset.level);
  if (b && Number.isInteger(i) && i !== preloadedLast && i !== s.level) { preloadedLast = i; prepareOrgan(i); } // (made once, kept while it is one of the last two)
});
// pointing at a node type in the build list previews it on its site, reach and all
/** The build ring's caption: the kind pointed at (or focused), else what the ring is for. */
function ringCaption(b: HTMLElement | null) {
  const cap = popover.querySelector('.rcap') as HTMLElement | null;
  if (!cap) return;
  const h = b?.dataset.info ?? cap.dataset.intro ?? '';
  if (cap.innerHTML !== h) cap.innerHTML = h;
}
/** The combinations a node of `t` on `site` would take part in, the ones whose partner is already in reach first. */
function comboPreview(t: NodeType, site: string): { text: string; ready: boolean }[] {
  const me = CONFIG.nodes[t].short, at = siteById(site), known = shown();
  const out: { text: string; ready: boolean }[] = [];
  for (const id of COMBO_IDS) {
    const C = COMBOS[id], sides = C.pair.split(' + ');
    if (!sides.includes(me)) continue;
    const other = sides.find((x) => x !== me) ?? me;
    const node = NODE_TYPES.find((k) => CONFIG.nodes[k].short === other), unit = UNITS.find((u) => unitName(u).toLowerCase() === other.toLowerCase());
    if (node ? !known.nodes.includes(node) : !(unit && known.units.includes(unit))) continue;
    const ready = !!node && s.nodes.some((o) => o.type === node && !broken(o) && dist(siteById(o.site), at) <= Math.max(nodeRange(s, o), CONFIG.nodes[t].range * (s.perks.range ?? 1)));
    out.push({ ready, text: `${C.name}: ${node ? `with ${ready ? 'the' : 'a'} ${other} node${ready ? ' in reach' : ' near it'}` : `with a ${other.toLowerCase()} sent past it`}.` });
  }
  return out.sort((a, b) => Number(b.ready) - Number(a.ready));
}
popover.addEventListener('pointerover', (e) => {
  ringCaption((e.target as HTMLElement).closest('[data-act="build"]') as HTMLElement | null);
  const b = (e.target as HTMLElement).closest('[data-act="build"]') as HTMLElement | null;
  if (b && view.selectedSite && !nodeAt(s, view.selectedSite)) view.ghost = { site: view.selectedSite, type: b.dataset.type as NodeType };
});
popover.addEventListener('focusin', (e) => {
  ringCaption((e.target as HTMLElement).closest('[data-act="build"]') as HTMLElement | null);
  const b = (e.target as HTMLElement).closest('[data-act="build"]') as HTMLElement | null;
  if (b && view.selectedSite && !nodeAt(s, view.selectedSite)) view.ghost = { site: view.selectedSite, type: b.dataset.type as NodeType };
});
popover.addEventListener('pointerleave', () => { view.ghost = null; ringCaption(null); });
popover.addEventListener('click', (e) => {
  if (planVessel) {
    const m = (e.target as HTMLElement).closest('[data-menu],[data-act]') as HTMLButtonElement | null;
    if (!m || m.disabled) return;
    if (m.dataset.act === 'close') { closeSite(); return; }
    if (m.dataset.menu) attackMenu(m.dataset.menu, m);
    return;
  }
  const el = (e.target as HTMLElement).closest('[data-act]') as HTMLButtonElement | null;
  const id = view.selectedSite;
  if (!el || el.disabled || !id) { if (el?.dataset.act === 'close') closeSite(); return; }
  popover.classList.remove('organCard');
  const what = el.dataset.act;
  if (what === 'close') closeSite();
  else if (what === 'back') openSite(id, 'main');
  else if (what === 'toreaim') openSite(id, 'reaim');
  else if (what === 'borrow') { if (borrow(el.dataset.target as BacteriumType)) openSite(id, view.popMode); }
  else if (what === 'levelUp') {
    const paid = act(s, 'level', id);
    if (paid) { sfx.coin(); career.run = snapshot(s); saveNow(); toast(`Evolved: ${fullNameOf(nodeAt(s, id)!)} (−${paid} energy).`); lastSig = ''; openSite(id, 'main'); }
  }
  else if (what === 'repair') {
    const paid = act(s, 'repair', id);
    if (paid) { sfx.coin(); career.run = snapshot(s); saveNow(); toast(`Lymph node repaired to full (−${paid} energy).`); lastSig = ''; openSite(id, 'main'); }
  }
  else if (what === 'sell') {
    const was = nodeAt(s, id), name = was ? fullNameOf(was) : 'Node', back = act(s, 'sell', id);
    if (back >= 0) { toast(`${name} sold: +${back} energy back.`); closeSite(); lastSig = ''; }
  }
  else if (what === 'cancel') {
    const was = nodeAt(s, id), name = was ? fullNameOf(was) : 'Node', back = act(s, 'cancel', id);
    if (back) { toast(`${name} cancelled: +${back} energy back.`); closeSite(); lastSig = ''; }
  } else if (what === 'build') {
    const type = el.dataset.type as NodeType;
    if (el.dataset.off) { const c = type === 'igg' ? iggBuildCheck(s, id) : buildCheck(s, id, type); toast(c.reason); return; }
    if (type === 'igg') { openSite(id, 'aim'); return; }
    if (act(s, 'place', id, type)) { toast(`${nodeFullName(type, 1)} placed.`); closeSite(); lastSig = ''; }
  } else if (what === 'aim') {
    const b = el.dataset.target as BacteriumType;
    if (act(s, 'place', id, 'igg', [b])) { toast(`${nodeFullName('igg', 1)} placed, aimed at ${CONFIG.pathogens[b].plural}.`); closeSite(); lastSig = ''; }
  } else if (what === 'prio') {
    if (act(s, 'priority', id, el.dataset.prio as Priority)) { toast(`It now fires at ${PRIORITIES.find((p) => p.id === el.dataset.prio)!.blurb}.`); openSite(id, view.popMode); }
  } else if (what === 'reaim') {
    const b = el.dataset.target as BacteriumType;
    if (act(s, 'retarget', id, [b])) { toast(`IgG re-aimed at ${CONFIG.pathogens[b].plural} (−${CONFIG.iggRetarget} energy).`); closeSite(); lastSig = ''; }
  }
});

// every build (placing, re-aiming) is saved at once, so a reload keeps it
popover.addEventListener('click', () => { if (s.phase === 'prep' && gameShown && !s.attack) { career.run = snapshot(s); saveNow(); } });

// A tap outside an open pop-up (the build menu or a pathogen's card) closes it. On the map, that tap does only that,
// so closing it never also opens the next site or a vessel by accident; elsewhere, the button tapped still works.
let swallowTap = false;
document.addEventListener('pointerdown', (e) => {
  const t = e.target as Node;
  const openPop = !popover.hidden && !popover.contains(t) ? 'site' : !inspectEl.hidden && !inspectEl.contains(t) ? 'inspect' : null;
  if (!openPop || menuPage || tut) return;
  if (openPop === 'site') closeSite(); else closeInspect();
  swallowTap = t === canvas;
}, { capture: true });
/** The cards that lie over the map in the full-window layout (the boss's bar, a wave's hint, a short note, the organ's
 *  label): they never take a click meant for the map, and the one under the pointer fades so what it covers shows. */
const overMap = () => (inShell() ? [$('bossBar'), $('waveHint'), toastEl, organTag].filter((el) => el && !el.hidden && el.offsetWidth > 0) : []);
const cardAt = (x: number, y: number) => overMap().find((el) => { const r = el.getBoundingClientRect(); return x >= r.left - 4 && x <= r.right + 4 && y >= r.top - 4 && y <= r.bottom + 4; }) ?? null;
function peekCards(x: number, y: number) { const at = x < 0 ? null : cardAt(x, y); for (const el of [$('bossBar'), $('waveHint'), toastEl, organTag]) el?.classList.toggle('peek', el === at); }
canvas.addEventListener('pointerdown', (e) => {
  if (swallowTap) { swallowTap = false; return; }
  if (watching) return; // a replay is watched, not played
  const p = toMap(e);
  // a click on a card where the map under it has nothing to click puts the card away, as a click on it always did
  const card = cardAt(e.clientX, e.clientY);
  if (card && (card.id === 'waveHint' || card.id === 'organTag') && !siteAt(p) && !vesselAt(p) && !onOrgan(p) && !(s.phase === 'combat' && pathogenAt(s, p, 0)) && !(planning() && planTagAt(p.x, p.y))) { card.click(); return; }
  if (planning()) {
    // (a vessel's tag of what is planned up it opens it too)
    const tag = planTagAt(p.x, p.y), v = tag ?? (vesselAt(p) ? map.entryOf(vesselAt(p)!) : null);
    if (v) openPlanVessel(v); else closeSite();
    return;
  }
  if (inAttack()) {
    // the defender plays the organ; a pathogen can be looked at, and a vessel tapped takes the squads sent next
    const bug = s.phase === 'combat' ? pathogenAt(s, p, view.touch ? Math.max(8, px(14) - 16) : 0) : null;
    if (bug) { view.inspectId = bug.id; inspectSig = ''; inspectEl.hidden = false; updateInspect(); return; }
    closeInspect();
    const v = vesselAt(p);
    if (v && s.phase === 'combat') { aim = map.entryOf(v); lastSig = ''; toast(`Squads now go up the ${vesselName(aim).toLowerCase()}.`); }
    return;
  }
  if (s.phase === 'prep') {
    const site = siteAt(p);
    if (site) { openSite(site); return; }
    closeSite();
    if (onOrgan(p)) { openOrgan(); return; }
    if (vesselAt(p)) toast('Cells go up the vessels during a wave: start it, then click a vessel.');
  } else if (s.phase === 'combat' && view.target) {
    const v = vesselAt(p);
    if (v) commitTarget(v);
  } else if (s.phase === 'combat') {
    const bug = pathogenAt(s, p, view.touch ? Math.max(8, px(14) - 16) : 0);
    if (bug) { view.inspectId = bug.id; inspectSig = ''; inspectEl.hidden = false; updateInspect(); return; }
    closeInspect();
    if (onOrgan(p)) { openOrgan(); return; }
    const v = vesselAt(p);
    if (v) choose(v);
    else if (siteAt(p)) openSite(siteAt(p)!);
  }
});
canvas.addEventListener('pointermove', (e) => {
  const p = toMap(e);
  peekCards(e.clientX, e.clientY);
  view.hoverSite = siteAt(p);
  view.hoverVessel = s.phase === 'combat' || planning() ? vesselAt(p) : null;
  if (inAttack()) view.hoverSite = null;
  canvas.style.cursor = (s.phase === 'prep' && view.hoverSite) || view.hoverVessel ? 'pointer' : 'default';
});
canvas.addEventListener('pointerleave', () => { view.hoverVessel = null; view.hoverSite = null; endHold(); peekCards(-1, -1); });
for (const ev of ['pointerup', 'pointercancel'] as const) window.addEventListener(ev, endHold);
window.addEventListener('keyup', endHold);
window.addEventListener('blur', endHold);

/** The build phase before the wave being fought (or just lost): Retry this wave goes back there. */
let retryRun: ReturnType<typeof snapshot> | null = null;
/** Retry this wave: back to the start of its build phase, with the health, energy, nodes and cells it had then. After
 *  a loss the gold its cleared waves earned has been paid, so it isn't counted again. */
/** This game's tries, when they count (the next organ to clear): "try 2 of 3"; and whether another may begin. */
const triesCount = () => !s.attack && countsTries(career, s);
const triesText = () => (triesCount() ? `try ${Math.max(1, triesUsed(career, s.level))} of ${TRIES}` : '');
const triesLeft = () => !triesCount() || triesUsed(career, s.level) < TRIES;
const NO_TRIES = 'No tries left: this is your third try at this organ.';
const canRetry = () => !s.rogue && !s.attack && !!retryRun && retryRun.level === s.level && (s.phase === 'combat' || (s.phase === 'defeat' && !s.endless));
function retryWave() {
  if (!canRetry() || !retryRun) return;
  if (triesCount() && !useTry(career, s.level)) { toast(NO_TRIES); return; }
  note('restarts', 'wave');
  const sp = s.speed, lost = s.phase === 'defeat';
  s = resumeGame(retryRun, runPerks(retryRun)); s.speed = sp;
  if (lost) s.goldEarned = 0;
  career.run = snapshot(s); saveNow();
  lastPhase = `${s.level}:${s.wave}:${s.phase}`; spentToasted = 0; closeSite(); closeInspect(); lastSig = ''; overlaySig = '';
  toast(`Back to the start of wave ${s.wave}: build, then try it again.`);
}
/** Help on a struggling organ (src/firstHour.ts): a fresh try at it, the next to clear, starts with more energy and an
 *  extra white cell, once the player has asked for it after a loss. */
const assisted = () => career.assist === s.level && countsTries(career, s) && !s.attack;
function applyAssist() {
  if (!assisted() || s.wave !== 1 || s.phase !== 'prep') return;
  s.energy += assistEnergy(levelDef(s).startEnergy); s.stock.white += ASSIST.white;
}
function restart() {
  if (inAttack()) { replan(); return; }
  if (inDefend()) { rematchDefend(); return; }
  if (s.rogue) { toast('One body, one life: an organ of a run cannot be restarted.'); return; }
  if (s.daily) { startDaily(true, s.daily); return; }
  if (s.custom) { const c = readCustom(s.custom); if (c) { startCustom(c, true, customVs); return; } }
  // an organ locked again (the run ended on it): back to its checkpoint, not a free replay of it
  if (!s.endless && s.level >= unlocked) { playLevel(Math.max(0, unlocked - 1), true); return; }
  if (triesCount() && !useTry(career, s.level)) { toast(NO_TRIES); return; }
  note('restarts', 'organ');
  // the gold this organ's cleared waves have earned is kept, not thrown away with the run
  if (!s.endless && (s.phase === 'prep' || s.phase === 'combat') && s.goldEarned) { career.gold += s.goldEarned; s.goldEarned = 0; saveNow(); }
  const sp = s.speed, borrowed = s.borrowed, endless = s.endless; s = endless ? newGame(stageLevel(1), myPerks(undefined, false, { level: stageLevel(1) }), undefined, 1) : newGame(s.level, myPerks(s.perks.mode, true, { level: s.level })); if (!endless) { s.borrowed = borrowed; applyAssist(); } lastPhase = ''; spentToasted = 0; if (tut) { wantTutorial = true; maybeTutorial(); } s.speed = sp; closeSite(); lastSig = ''; overlaySig = ''; toast(endless ? 'A new endless run, from the heart.' : `A fresh start: the ${levelDef(s).organ.toLowerCase()} is at full health.`); }
/** A run worth asking about before it is thrown away: past the first wave, or with nodes built. */
const runInProgress = () => !s.attack && (s.phase === 'prep' || s.phase === 'combat') && (!!s.rogue || s.wave > 1 || s.stage > 1 || s.phase !== 'prep' || s.energy !== Math.round(levelDef(s).startEnergy * CONFIG.difficulty[s.perks.mode].energy));
// ── The guided first wave on the heart ─────────────────────────────────────
let tut: Tutorial | null = null;
/** Set by the menu's Tutorial button: the next heart started runs the tutorial. */
let wantTutorial = false;
const coachEl = $('coach');
let coachSig = '';
/** Start the tutorial on a fresh heart if it is wanted (asked for, or never seen in this career). */
function maybeTutorial() {
  tut = s.level === 0 && s.wave === 1 && (wantTutorial || !career.tutorialSeen) ? startTutorial(s) : null;
  if (tut) { s.vary = 0; note('tutorial', 'started'); } // the tutorial's wave comes up the vessel it talks about
  if (tut && s.perks.noFreeWhite) s.perks = { ...s.perks, noFreeWhite: undefined }; // (its first lesson is sending the free white cell)
  wantTutorial = false; coachSig = '';
}
/** Menu actions that only look around (pages, settings): the practice carries on under them. */
const PRACTICE_KEEPS = new Set(['close', 'back', 'settings', 'set', 'bindKey', 'resetKeys', 'howto', 'info', 'guide', 'guideEntry', 'atlas', 'atlasOrgan', 'stats', 'feedbackPage', 'fbRate', 'fbSave']);
/** The tutorial again, from the menu: a fresh heart's first wave on a copy of the career, so it costs no try and
 *  leaves the run, the gold and the save as they were. */
function startPractice() {
  if (practice) endPractice(false);
  practice = { career, s, gameShown };
  career = JSON.parse(JSON.stringify(career)) as Career;
  career.tips = career.tips.filter((x) => !x.startsWith('heart')); // the heart's notes come again too
  const sp = s.speed; s = newGame(0, myPerks(undefined, true, { level: 0 })); s.speed = sp;
  closeSite(); closeMenu(); lastSig = ''; overlaySig = ''; lastPhase = ''; spentToasted = 0;
  gameShown = true; wantTutorial = true; maybeTutorial(); s.paused = false; pausedBeforeMenu = false;
  toast('Tutorial: a practice wave on the heart. Nothing in it counts or is saved, and your game is waiting after it.');
}
/** Back from the practice to the career and the game it stepped out of (paused). */
function endPractice(say = true) {
  if (!practice) return;
  if (tut) endTutorial(null);
  ({ career, s, gameShown } = practice); practice = null;
  career.tutorialSeen = true; saveNow();
  closeSite(); lastSig = ''; overlaySig = ''; lastPhase = `${s.level}:${s.wave}:${s.phase}`; spentToasted = 0;
  if (s.phase === 'prep' || s.phase === 'combat') s.paused = true;
  if (!gameShown) openMenu({ page: 'main' });
  if (say) toast('Tutorial over: back to your game, paused. Resume when you are ready.');
}
function endTutorial(how: 'done' | 'skipped' | null = null) {
  if (how) note('tutorial', how, true);
  tut = null; coachSig = ''; career.tutorialSeen = true; saveNow();
  coachEl.hidden = true; document.querySelectorAll('.coach-hl').forEach((el) => el.classList.remove('coach-hl'));
  drawCoachLink(null, null, 0, 0);
}
coachEl.addEventListener('click', (e) => {
  const el = (e.target as HTMLElement).closest('[data-coach]') as HTMLElement | null;
  if (!el || !tut) return;
  if (el.dataset.coach === 'skip') { endTutorial('skipped'); if (practice) endPractice(); else toast('Tutorial skipped. The menu can replay it.'); return; }
  tutorialNext(tut); coachSig = '';
  if (!tut.step) endTutorial('done');
});
/** Draw the coach: the callout box near what it is about but leaving the action in view (src/callout.ts), and a
 *  highlight on panel controls. */
let coachSpot: Spot | null = null, coachStep: string | null = null;
function renderCoach() {
  const text = tut && !menuPage ? tutorialText(tut, s, shown().nodes.length < NODE_TYPES.length) : null;
  const target = tut && text ? tutorialTarget(tut, s) : null;
  view.coachAt = target?.at ?? null;
  // the words and the highlight change only with the step (or when the panel is redrawn); the place, every frame
  const sig = JSON.stringify([tut?.step, text?.title, text?.body, target?.panel, panel.innerHTML.length]);
  if (sig !== coachSig) {
    coachSig = sig;
    document.querySelectorAll('.coach-hl').forEach((el) => el.classList.remove('coach-hl'));
    if (!tut || !text) { coachEl.hidden = true; coachSpot = null; coachStep = null; drawCoachLink(null, null, 0, 0); return; }
    const hl = target?.panel === 'start' ? panel.querySelector('[data-act=start]') : target?.panel === 'cells' ? cellBar : target?.panel === 'energy' ? panel.querySelector('.nodesCard') : null;
    hl?.classList.add('coach-hl');
    coachEl.innerHTML = `<h3>${esc(text.title)}</h3><p>${esc(forTouch(view.touch ? text.body.replace(' (or press its number)', '') : text.body))}</p><div class="coachButtons">${manualStep(tut) && text.button ? `<button data-coach="next"${tut.step === 'more' ? '' : ' class="primary"'}>${esc(text.button)}</button>` : ''}${tut.step !== 'done' ? '<button data-coach="skip">Skip tutorial</button>' : ''}</div>`;
    coachEl.hidden = false;
  }
  if (!tut || !text) return;
  // a build or node pop-up open is what the callout asked for: the callout steps aside until it closes (on a phone
  // the two would overlap)
  coachEl.classList.toggle('under', !popover.hidden);
  if (coachStep !== tut.step) { coachStep = tut.step; coachSpot = null; }
  // (worked out within the part of the map nothing covers, then set in the map's own box)
  const area = vp.safe(), fw = area.w, fh = area.h, rel = (x: number, y: number) => { const q = vp.toScreen(x, y); return { x: q.x - area.x, y: q.y - area.y }; };
  // what it is about: a point on the map, or the side of the map nearest the panel control it highlights
  let at: { x: number; y: number } | null = target?.at ? rel(target.at.x, target.at.y) : null;
  const hl = document.querySelector('.coach-hl');
  if (!at && hl) {
    const r = hl.getBoundingClientRect(), c = canvas.getBoundingClientRect();
    at = { x: Math.max(0, Math.min(fw, r.left + r.width / 2 - c.left - area.x)), y: Math.max(0, Math.min(fh, r.top + r.height / 2 - c.top - area.y)) };
  }
  const keep = tutorialKeepClear(s, tut).map((q) => ({ ...rel(q.x, q.y), r: q.r * vp.scale }));
  coachSpot = placeCallout(coachEl.offsetWidth, coachEl.offsetHeight, fw, fh, at, keep, coachSpot);
  const spot = { left: coachSpot.left + area.x, top: coachSpot.top + area.y };
  coachEl.style.left = `${spot.left}px`; coachEl.style.top = `${spot.top}px`;
  drawCoachLink(at ? { x: at.x + area.x, y: at.y + area.y } : null, spot, coachEl.offsetWidth, coachEl.offsetHeight);
}
/** A dashed leader from the callout's nearest edge to what it is about (a point on the map, or the map's edge
 *  nearest the panel control it highlights), so the eye goes from the words to the place. Hidden when they touch. */
const coachLink = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
coachLink.id = 'coachLink'; coachLink.setAttribute('aria-hidden', 'true');
coachLink.innerHTML = '<line/><circle r="5"/>';
coachEl.after(coachLink);
function drawCoachLink(at: { x: number; y: number } | null, box: Spot | null, w: number, h: number) {
  const show = !!at && !!box && !coachEl.hidden;
  const ex = show ? Math.max(box!.left, Math.min(box!.left + w, at!.x)) : 0, ey = show ? Math.max(box!.top, Math.min(box!.top + h, at!.y)) : 0;
  const len = show ? Math.hypot(at!.x - ex, at!.y - ey) : 0;
  coachLink.style.display = show && len > 14 ? '' : 'none';
  if (!show || len <= 14) return;
  const k = (len - 8) / len; // (stops short of the point, where the ring is drawn)
  const ln = coachLink.querySelector('line')!, c = coachLink.querySelector('circle')!;
  ln.setAttribute('x1', String(ex)); ln.setAttribute('y1', String(ey));
  ln.setAttribute('x2', String(ex + (at!.x - ex) * k)); ln.setAttribute('y2', String(ey + (at!.y - ey) * k));
  c.setAttribute('cx', String(at!.x)); c.setAttribute('cy', String(at!.y));
}

/** Leaving an endless run still in play (for another organ, a new run, or Restart): it goes on the board, as if it
 *  had fallen where it was. */
function closeEndlessRun() {
  closeRogueOrgan();
  if (!s.endless || s.phase === 'defeat') return; // a run that has fallen is on the board already
  // the waves it survived on this stage still pay (a stage-cleared screen has paid them already)
  if (s.phase !== 'victory') { career.gold += s.goldEarned; s.goldEarned = 0; }
  // at a stage-cleared screen the run has cleared this stage too (the next is saved, waiting)
  if (s.phase === 'victory') recordEndless(career, s.stage, 0, new Date().toISOString());
  else recordEndless(career, s.stage - 1, Math.max(0, s.wave - 1), new Date().toISOString());
  career.run = null; saveNow();
}

// ── Sharing (social.ts): the Daily Outbreak, results to share, challenge links and custom challenges ──
const siteLink = () => location.origin + location.pathname;
/** Share text as the device allows: its share sheet, else the clipboard, else a box to copy it from. */
async function shareOut(text: string) {
  try { if (navigator.share) { await navigator.share({ text }); note('shares', 'share sheet', true); return; } } catch (e) { if ((e as Error).name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(text); note('shares', 'copied', true); toast('Copied: paste it anywhere.'); return; } catch { /* no clipboard here */ }
  note('shares', 'shown to copy', true);
  openMenu({ page: 'share', text });
}
/** A result as a picture: the organ as it ended beside the result's lines. Shared as a file where the device can,
 *  else saved. Made here, from the page: nothing is uploaded. */
function shareImage(title: string, lines: string[], name: string) {
  note('shares', 'picture', true);
  const W2 = 1200, H2 = 630, cv = document.createElement('canvas'); cv.width = W2; cv.height = H2;
  const g = cv.getContext('2d')!;
  g.fillStyle = '#f3e9d2'; g.fillRect(0, 0, W2, H2);
  g.strokeStyle = '#231a14'; g.lineWidth = 6; g.strokeRect(14, 14, W2 - 28, H2 - 28);
  // the map as it ended, on the right
  const mw = 560, mh = Math.round(mw * canvas.height / Math.max(1, canvas.width));
  try { g.drawImage(canvas, W2 - mw - 40, (H2 - mh) / 2, mw, mh); g.lineWidth = 3; g.strokeRect(W2 - mw - 40, (H2 - mh) / 2, mw, mh); } catch { /* an empty canvas */ }
  g.fillStyle = '#7a1f22'; g.font = 'italic 700 46px Georgia, serif'; g.fillText('Defend the Heart', 56, 96);
  g.fillStyle = '#231a14'; g.font = 'italic 30px Georgia, serif';
  const wrap = (t: string, y: number, size: number) => { g.font = `${size}px Georgia, serif`; const words = t.split(' '); let line = ''; for (const w of words) { if (g.measureText(line + w).width > 520) { g.fillText(line.trim(), 56, y); y += size * 1.3; line = ''; } line += `${w} `; } g.fillText(line.trim(), 56, y); return y + size * 1.5; };
  let y = wrap(title, 160, 32);
  for (const l of lines) y = wrap(l, y, l.match(/[🟩🟨🟥⬛]/u) ? 44 : 24);
  g.fillStyle = '#6b5a48'; g.font = 'italic 20px Georgia, serif'; g.fillText('An anatomy tower defence', 56, H2 - 50);
  cv.toBlob(async (blob) => {
    if (!blob) { toast('This browser could not make the picture: share the result as text instead.'); return; }
    const file = new File([blob], `${name}.png`, { type: 'image/png' });
    try { if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file] }); return; } } catch (e) { if ((e as Error).name === 'AbortError') return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    toast('The picture is saved.');
  }, 'image/png');
}
/** A run's lines for its picture. */
const runImageLines = (r: RogueRun) => [runGrid(r), `${PATIENTS[r.patient].short} · ${CONFIG.difficulty[r.difficulty].name}`, r.over?.won ? 'The body is saved.' : `${r.log.filter((x) => x.left > 0).length} of ${r.steps} organs · body ${r.body}%`, `${destroyed(r.kills)}`];
function shareRun(r: RogueRun, image = false) {
  if (image) shareImage(r.outbreak ? `Daily Outbreak ${r.outbreak}` : 'One Body, One Life', runImageLines(r), `defend-the-heart-${r.outbreak ? `outbreak-${r.outbreak}` : 'run'}`);
  else shareOut(runShareText(r, r.outbreak ? siteLink() : runLink(siteLink(), r)));
}
/** What the organ just played was, in a few words (for its shared result). */
function organShareTitle(): string {
  const o = organTitle(s.level);
  if (s.custom) { const c = readCustom(s.custom); return c ? `Custom challenge: ${customName(c)}` : `The ${o.toLowerCase()}`; }
  return s.daily ? `Daily challenge ${s.daily}: the ${o.toLowerCase()}` : s.endless ? `Endless, stage ${s.stage}: the ${o.toLowerCase()}` : s.rogue ? `One Body, One Life: the ${o.toLowerCase()}` : `The ${o.toLowerCase()}`;
}
function shareOrgan(image = false) {
  const won = s.phase === 'victory', of = LEVELS[s.level].hp, c = s.custom ? readCustom(s.custom) : null;
  if (image) { shareImage(organShareTitle(), [won ? `Safe, ${s.heartHp}/${of} health left` : 'Lost', `${destroyed(s.killed)}`], `defend-the-heart-${organTitle(s.level).toLowerCase().replace(/\s+/g, '-')}`); return; }
  const link = c ? customLink(siteLink(), c, won ? { hp: s.heartHp, of } : undefined) : siteLink();
  shareOut(organShareText({ title: organShareTitle(), won, hp: s.heartHp, of, killed: s.killed, extra: c ? (won ? (s.heartHp >= of ? 'Can you keep it at full health too?' : `Can you keep more than ${s.heartHp}?`) : 'Can you save it?') : undefined }, link));
}

// the Daily Outbreak
const todaysOutbreak = () => career.outbreaks?.find((x) => x.date === today()) ?? null;
/** A run under way given up: it goes on the record (or the outbreak history) as it stands. */
function abandonRun(old: RogueRun) {
  old.playing = false; old.over = { won: false, step: old.path.length, date: today() }; finishRun(old);
  if (s.rogue) { career.run = null; gameShown = false; } // its organ on screen is over too
}
function startOutbreak(confirmed = false) {
  if (!rogueOpen()) { toast('Clear the heart to open the Daily Outbreak.'); return; }
  const date = today(), live = liveRun();
  if (live?.outbreak === date) { openMenu({ page: live.playing ? 'rogue' : 'rogueRoute' }); return; }
  if (todaysOutbreak()) { toast("Today's outbreak is played: a new one comes tomorrow."); return; }
  if (live && !confirmed) { openMenu({ page: 'outbreak', confirm: true }); return; }
  if (live) abandonRun(live);
  career.rogue = newOutbreak(date); saveNow();
  openMenu({ page: 'rogueRoute' });
}

// custom challenges
/** The challenge being made in the creator: a fresh shuffle of vessels each time it opens. */
let draft: Custom = { level: 0, mode: 'normal', mod: 'none', patient: 'adult', vary: 1 + Math.floor(Math.random() * 999_999_999) };
/** A challenger's result to beat, for the custom challenge being played from their link. */
let customVs: { hp: number; of: number } | null = null;
function startCustom(c: Custom, confirmed = false, vs: { hp: number; of: number } | null = null) {
  if (!confirmed && (runInProgress() || (s.endless && s.stage > 1 && s.phase !== 'defeat'))) { pendingCustom = { c, vs }; openMenu({ page: 'switch', level: 0, custom: true }); return; }
  closeEndlessRun();
  customVs = vs;
  const sp = s.speed;
  s = newGame(c.level, customPerks(standardPerks(), c)); applyCustom(s, c); s.speed = sp;
  prepareOrgan(c.level);
  closeSite(); closeMenu(); lastSig = ''; overlaySig = ''; lastPhase = ''; spentToasted = 0; gameShown = true; s.paused = false; pausedBeforeMenu = false; organTagFor = ''; tut = null;
  toast(`Custom challenge: ${customName(c)}.`);
}
let pendingCustom: { c: Custom; vs: { hp: number; of: number } | null } | null = null;

// challenge links: read once from the address the page was opened at, then taken off it
let challenge: Challenge | null = readChallenge(location.search);
/** A duel's code from the address the page was opened at (read once, then taken off it), or one typed in. */
let duelCodeOpen: { code: DuelCode; raw: string; vs: string } | null = readDuelLink(location.search);
/** An infection link the page was opened at (Infect a Friend), read once the page is ready. */
const infectAtLoad = /[?&]infect=/.test(location.search) ? location.search : null;
if (challenge || duelCodeOpen || infectAtLoad || /[?&]duel=/.test(location.search)) try { history.replaceState(null, '', location.pathname + location.hash); } catch { /* the address stays */ }
function acceptChallenge() {
  const ch = challenge;
  if (!ch) return;
  if (ch.kind === 'custom') { challenge = null; startCustom(ch.custom, false, ch.vs ?? null); return; }
  if (!rogueOpen()) { toast('Clear the heart first: then the challenge waits on the menu.'); return; }
  const live = liveRun(); if (live) abandonRun(live);
  career.rogue = newRun(ch.seed, ch.patient, ch.difficulty, new Date().toISOString()); if (ch.vs) career.rogue.vs = ch.vs;
  challenge = null; saveNow(); openMenu({ page: 'rogueRoute' });
}
const vsLine = (r: RogueRun) => (r.vs ? `Your challenger ${r.vs.won ? 'won their run' : `cleared ${r.vs.cleared} of ${r.steps}`}, body ${r.vs.body}%.` : '');
/** How a finished run compares with its challenger's. */
function vsResult(r: RogueRun): string {
  if (!r.vs || !r.over) return '';
  const mine = [r.over.won ? 1 : 0, r.log.filter((x) => x.left > 0).length, r.body], theirs = [r.vs.won ? 1 : 0, r.vs.cleared, r.vs.body];
  const d = mine[0] - theirs[0] || mine[1] - theirs[1] || mine[2] - theirs[2];
  return `<p class="vs"><b>${d > 0 ? 'You beat your challenger.' : d < 0 ? 'Your challenger did better.' : 'A tie with your challenger.'}</b> ${esc(vsLine(r))} <small>Each of you played with your own research and doctrine.</small></p>`;
}

// ── Replays (replay.ts): every organ played is recorded, and the last few kept to watch again ──
const REPLAYS_KEY = 'dth-replays-v1', KEEP_REPLAYS = 5;
/** The game being recorded (each new game on screen starts a recording). */
let recordedFor: State | null = null;
/** The newest replay, and the game it is of (its end screen offers it). */
let lastReplay: Replay | null = null, lastReplayFor: State | null = null;
/** A replay being watched: it is drawn as the game (`s` is its state) while the game it replaced waits. */
let watching: { p: Playback; hl: Highlight[]; t0: number; speed: number; paused: boolean; acc: number; before: State; beforePhase: string } | null = null;
function loadReplays(): Replay[] {
  try { const a = JSON.parse(localStorage.getItem(REPLAYS_KEY) ?? '[]'); return Array.isArray(a) ? a.map(readReplay).filter((r): r is Replay => !!r) : []; } catch { return []; }
}
let replays: Replay[] = loadReplays();
/** The kept replays, saved: as many as fit (the oldest go first if storage is short). */
function saveReplays() {
  for (let n = replays.length; n >= 0; n--) {
    try { if (n) localStorage.setItem(REPLAYS_KEY, JSON.stringify(replays.slice(0, n))); else localStorage.removeItem(REPLAYS_KEY); return; } catch { /* too big: one fewer */ }
  }
}
function keepReplay(r: Replay) { replays = [r, ...replays].slice(0, KEEP_REPLAYS); lastReplay = r; lastReplayFor = s; saveReplays(); }
const replayBtn = () => (lastReplay && lastReplayFor === s ? '<button data-act="watchLast">Watch the replay</button> ' : '');

// ── Duels (attack.ts, attackUi.ts): infection against immunity, against the AI or a code a friend shared. Kept apart
// from the career: nothing in a duel is saved to it, and it earns and spends no gold. `attack.state` (attacking) or
// `defend.state` (defending) is the game on screen while `s` is it. The duels played are kept on the device. ──
const DUELS_KEY = 'dth-duels-v1';
let duelRecords: DuelRecord[] = (() => { try { return readDuelRecords(JSON.parse(localStorage.getItem(DUELS_KEY) ?? '[]')); } catch { return []; } })();
function recordDuel(r: DuelRecord) { duelRecords = [...duelRecords, r].slice(-30); try { localStorage.setItem(DUELS_KEY, JSON.stringify(duelRecords)); } catch { /* storage full: kept for this visit */ } }
let attack: { draft: AttackDraft; state: State; recorded: boolean; planning?: boolean } | null = null;
/** The best-of-three match on the organ being attacked. */
let match: AttackMatch | null = null;
/** The plan being drawn up (kept for a re-plan after the attack). */
let adraft: AttackDraft | null = null;
/** Drawing up an outbreak to share (the planner without a launch), and its mutation. */
let outbreakBuild: { pick?: string; infect?: { to: string } } | null = null;
/** Attacking: the vessel squads go up. */
let aim: VesselId | null = null;
/** A defending duel: its outbreak (null: the AI's), the code it came from, the challenger's result, building to share. */
let defend: { state: State; outbreak: Outbreak | null; code?: string; vs: string; building: boolean; recorded: boolean } | null = null;
/** The challenger's result shown in an attack on a shared defence. */
let duelVs = '';
const inAttack = () => !!attack && s === attack.state;
/** Planning an attack (or an outbreak to share) on the organ's map. */
const planning = () => inAttack() && !!attack!.planning;
const inDefend = () => !!defend && s === defend.state;
const newSeed = () => 1 + Math.floor(Math.random() * 999_999_999);
const organWord = (level: number) => organTitle(level).toLowerCase();
function stopTutorialForDuel() { if (tut) { tut = null; coachSig = ''; coachEl.hidden = true; drawCoachLink(null, null, 0, 0); document.querySelectorAll('.coach-hl').forEach((el) => el.classList.remove('coach-hl')); } }
function showDuelGame(g: State) {
  stopTutorialForDuel();
  const sp = s.speed; s = g; s.speed = sp;
  closeSite(); closeInspect(); gameShown = true; closeMenu(); pausedBeforeMenu = false; s.paused = false;
  lastSig = ''; overlaySig = ''; organTagFor = ''; lastPhase = '';
}
function launch() {
  if (!adraft) return;
  const keep = match && match.level === adraft.level ? match : null;
  if (!match || match.level !== adraft.level || matchWinner(match)) match = freshMatch(adraft.level, newSeed(), keep?.defence, keep?.code);
  if (matchOffer(match).length && !match.pick) { toast('Choose a mutation card first.'); return; }
  const g = launchAttack(adraft.level, adraft.groups, match, { cards: nextCards(match), defence: match.defence });
  if (!g) { toast('That attack is not allowed: check the budget.'); return; }
  attack = { draft: { level: adraft.level, groups: adraft.groups.map((x) => ({ ...x })) }, state: g, recorded: false };
  aim = null; showDuelGame(g);
  toast(match.defence ? 'The attack is under way, against the defence you were sent.' : `The attack is under way: the defender built ${g.nodes.length} lymph nodes.`);
}
/** Count a finished attack in the match, once; one given up part-way counts as held. A match won or lost goes on the
 *  record of duels. */
function settleAttack() {
  if (!attack || attack.recorded || attack.planning || !match) return;
  const out = attackOutcome(attack.state);
  attack.recorded = true;
  recordAttack(match, attack.draft.groups, out === 'won' ? 'won' : 'held');
  const w = matchWinner(match), sc = matchScore(match);
  if (w) recordDuel({ date: new Date().toISOString(), kind: match.defence ? 'attack-code' : 'attack-ai', level: match.level, won: w === 'attacker', score: `${sc.attacker}–${sc.defender}`, ...(match.code ? { code: match.code } : {}) });
}
function replan(level?: number) {
  if (inAttack()) settleAttack();
  if (level != null && (!adraft || adraft.level !== level || outbreakBuild)) { adraft = freshDraft(level); match = freshMatch(level, newSeed()); }
  if (!match || (adraft && match.level !== adraft.level)) match = freshMatch(adraft?.level ?? level ?? 0, newSeed());
  else if (attack && !attack.planning) adraft = { level: attack.draft.level, groups: attack.draft.groups.map((x) => ({ ...x })) };
  outbreakBuild = null;
  if (!adraft) { openMenu({ page: 'duelPick', for: 'attack' }); return; }
  planOnMap();
}
/** Show the organ's map to plan on: its vessels and empty sites (the AI defender builds only once the attack
 *  launches, without seeing the plan), or the shared defence being attacked. Tapping a vessel opens what can be sent
 *  up it. */
function planOnMap() {
  if (!adraft) return;
  const g = match?.defence && !outbreakBuild ? buildDefence(match.defence)! : newGame(adraft.level, defenderPerks(adraft.level));
  if (!(match?.defence && !outbreakBuild)) g.nodes = [];
  g.attack = true;
  attack = { draft: adraft, state: g, recorded: true, planning: true };
  planVessel = null; showDuelGame(g);
  overlay.hidden = true;
  toast('Tap a vessel to choose what to send up it.');
}
/** Open (or refresh) the pop-up beside a vessel while planning. */
function openPlanVessel(entry: VesselId) {
  if (!adraft) return;
  planVessel = entry; view.selectedSite = null;
  const y = popover.querySelector('.attackGroups')?.scrollTop ?? 0;
  popover.innerHTML = vesselPopHtml(adraft, entry);
  popover.classList.add('planPop');
  popover.hidden = false;
  // beside the vessel's middle, on the side with more room, kept inside the map
  const v = map.VESSELS[map.routesOf(entry)[0]], at = map.pointAt(v, v.length * 0.45);
  const pw = popover.offsetWidth, ph = popover.offsetHeight, area = vp.safe();
  const { x: cx, y: cy } = vp.toScreen(at.x, at.y), spot = inSafe(cx > area.x + area.w * 0.5 ? cx - pw - 24 : cx + 24, cy - ph / 2, pw, ph);
  popover.style.left = `${spot.left}px`; popover.style.top = `${spot.top}px`;
  const list = popover.querySelector('.attackGroups'); if (list) list.scrollTop = y;
}
/** The planned attack played as ghosts on the map, looping, with the panel's timeline (src/attackPreview.ts). */
const preview = { at: 0, playing: true };
/** The planner's list of ready-made plans is open. */
let presetsOpen = false;
const previewCards = () => (outbreakBuild ? (outbreakBuild.pick ? [outbreakBuild.pick] : []) : match ? nextCards(match) : []);
/** A frame of the preview: the clock on (looping), the ghosts for the map, the playhead and clock in the panel. */
function previewTick(dt: number) {
  if (!planning() || !adraft) { view.planGhosts = null; return; }
  const len = timeline(adraft.level, adraft.groups, previewCards()).length;
  if (!len) { view.planGhosts = null; preview.at = 0; return; }
  if (preview.playing && !motion.reduced) preview.at = (preview.at + dt) % len; else preview.at = Math.min(preview.at, len);
  view.planGhosts = ghostsAt(adraft.level, adraft.groups, preview.at, previewCards());
  const tl = document.getElementById('planTl');
  if (tl) {
    tl.style.setProperty('--p', (preview.at / len).toFixed(4));
    const sc = document.getElementById('planScrub') as HTMLInputElement | null, ck = document.getElementById('planClock');
    if (sc && document.activeElement !== sc) sc.value = preview.at.toFixed(1);
    if (ck) { const txt = `${Math.floor(preview.at)} s`; if (ck.textContent !== txt) ck.textContent = txt; }
  }
}
panel.addEventListener('input', (e) => {
  const el = e.target as HTMLInputElement;
  if (el.id === 'planScrub') { preview.at = Number(el.value) || 0; }
});
/** After a change to the plan: the pop-up, the panel and the map's badges. */
function planChanged() {
  lastSig = '';
  if (planVessel && !popover.hidden) openPlanVessel(planVessel);
}
/** The planner's buttons: change groups, choose a mutation, launch, share an outbreak. */
function attackMenu(a: string, el: HTMLElement) {
  const i = Number(el.dataset.i), g = adraft?.groups[i];
  const keep = () => { if (planning()) { planChanged(); return; } const y = menuEl.querySelector('.plate')?.scrollTop ?? 0; renderMenu(); const p = menuEl.querySelector('.plate'); if (p) p.scrollTop = y; };
  if (a === 'attackLaunch') launch();
  else if (!adraft) return;
  else if (a === 'planOpen' && el.dataset.vessel) openPlanVessel(el.dataset.vessel);
  else if (a === 'planPlay') { preview.playing = !preview.playing; planChanged(); }
  else if (a === 'planPresets') { presetsOpen = !presetsOpen; planChanged(); }
  else if (a === 'planPreset') {
    const p = presetPlans(adraft.level).find((x) => x.id === el.dataset.id);
    if (p) { adraft.groups = p.groups.map((g) => ({ ...g })); presetsOpen = false; preview.at = 0; preview.playing = true; keep(); toast(`${p.name}: change any group by tapping its vessel.`); }
  }
  else if (a === 'mutPick') {
    const id = el.dataset.id!;
    if (outbreakBuild) outbreakBuild.pick = outbreakBuild.pick === id ? undefined : id;
    else if (match && matchOffer(match).includes(id)) match.pick = id;
    keep();
  }
  else if (a === 'outbreakShare') shareOutbreak();
  else if (a === 'infectSend') infectSend();
  else if (a === 'infectOrgans') openMenu({ page: 'infect' });
  else if (a === 'agAdd') {
    const vessel = el.dataset.vessel ?? adraft.groups[adraft.groups.length - 1]?.vessel ?? attackVessels(adraft.level)[0].id;
    const left = attackBudget(adraft.level) - planCost(adraft.groups), room = ATTACK.maxPerVessel - perVessel(adraft.groups, vessel);
    // the kind asked for (a boss: the dearest one the budget allows), as many as fit, up to a swarm for viruses
    const want = el.dataset.type === 'boss' ? attackTypesFor(adraft.level).filter(isBoss).filter((t) => pathogenCost(t) <= left).sort((x, y) => pathogenCost(y) - pathogenCost(x))[0]
      : (el.dataset.type as PathogenType | undefined) ?? 'virus';
    if (!want) { toast('No boss fits in what is left of the budget.'); return; }
    const per = isBoss(want) ? 1 : CONFIG.pathogens[want].taxon ? 1 : 0.5;
    const count = isBoss(want) ? 1 : Math.max(1, Math.min(CONFIG.pathogens[want].taxon ? 6 : ATTACK.swarm.from, Math.floor(room / per), Math.floor(left / pathogenCost(want))));
    if (pathogenCost(want) > left || room < per) { toast('That does not fit: check the budget and the vessel\'s room.'); return; }
    adraft.groups.push({ type: want, vessel, count, delay: 0 }); keep();
  }
  else if (a === 'agType' && g && el.dataset.type) { g.type = el.dataset.type as PathogenType; g.count = Math.min(g.count, maxCount(adraft, i)); keep(); }
  else if (a === 'agRemove' && g) { adraft.groups.splice(i, 1); keep(); }
  else if (a === 'agMax' && g) { g.count = maxCount(adraft, i); keep(); }
  else if (a === 'agStep' && g) {
    const d = Number(el.dataset.d);
    if (el.dataset.f === 'count') g.count = Math.max(1, Math.min(maxCount(adraft, i), g.count + d));
    else g.delay = Math.max(0, Math.min(ATTACK.maxDelay, g.delay + d));
    keep();
  }
}
/** Start a defending duel: against a shared outbreak, or the AI's (and, building, a defence to share). */
function startDefend(level: number, outbreak: Outbreak | null, opts: { code?: string; vs?: string; building?: boolean } = {}) {
  const g = launchDefence(level, outbreak);
  if (!g) { toast('That outbreak cannot be played.'); return; }
  defend = { state: g, outbreak, ...(opts.code ? { code: opts.code } : {}), vs: opts.vs ?? '', building: !!opts.building, recorded: false };
  attack = null; outbreakBuild = null;
  showDuelGame(g);
  toast(opts.building ? 'Build your defence: share it from the panel, or start the wave to test it against the AI.' : outbreak ? 'Build your defence: the outbreak is shown in the panel.' : 'Build your defence: the AI strikes when the wave starts.');
}
function duelPick(kind: PickFor, level: number) {
  if (!LEVELS[level]) return;
  if (kind === 'attack') { duelVs = ''; match = null; adraft = null; replan(level); }
  else if (kind === 'defend') startDefend(level, null);
  else if (kind === 'buildDefence') startDefend(level, null, { building: true });
  else { adraft = freshDraft(level); match = freshMatch(level, newSeed()); outbreakBuild = {}; planOnMap(); }
}
let duelCodeError = '';
function openDuelCode(raw: string) {
  const code = readDuelCode(raw.trim());
  if (!code) { duelCodeError = raw.trim() ? 'That is not a challenge code this version can play: check it was copied whole.' : 'Paste a challenge code first.'; openMenu({ page: 'duels' }); return; }
  duelCodeError = ''; duelCodeOpen = { code, raw: raw.trim(), vs: '' }; openMenu({ page: 'duelCode' });
}
function takeDuelCode() {
  const o = duelCodeOpen;
  if (!o) { openMenu({ page: 'duels' }); return; }
  duelCodeOpen = null;
  if (o.code.kind === 'defence') { const d = o.code.defence; duelVs = o.vs; adraft = freshDraft(d.level); match = freshMatch(d.level, newSeed(), d, o.raw); outbreakBuild = null; planOnMap(); }
  else startDefend(o.code.outbreak.level, o.code.outbreak, { code: o.raw, vs: o.vs });
}
function rematchDefend() {
  if (!defend) return;
  const d = defend, inf = infectDefence && infectDefence.state === d.state ? infectDefence : null;
  startDefend(d.state.level, d.outbreak, { code: d.code, vs: d.vs, building: d.building });
  if (inf && defend && defend !== d) inf.state = defend.state;
}
function shareDefence() {
  const code = defenceCode(defenceOf(s));
  if (!buildDefence(defenceOf(s))) { toast('This defence could not be rebuilt from its code.'); return; }
  void shareOut(`Can you break my defence of the ${organWord(s.level)} in Defend the Heart? Code: ${code}\n${duelLink(siteLink(), code)}`);
}
function shareOutbreak() {
  if (!adraft) return;
  const o: Outbreak = { level: adraft.level, cards: outbreakBuild?.pick ? [outbreakBuild.pick] : [], plan: adraft.groups.map((g) => ({ ...g })) };
  const code = outbreakCode(o);
  if (!readDuelCode(code)) { toast('That outbreak is not allowed: check the budget.'); return; }
  void shareOut(`Can you survive my outbreak in the ${organWord(o.level)} in Defend the Heart? Code: ${code}\n${duelLink(siteLink(), code)}`);
}
/** A finished duel, in words (with its code's link, so a friend can take on the same). */
function shareDuel() {
  if (inAttack() && match) {
    const sc = matchScore(match), w = matchWinner(match), what = `${w === 'attacker' ? 'I took' : 'I could not take'} the ${organWord(match.level)} ${sc.attacker}–${sc.defender}`;
    void shareOut(match.code ? `${what}, attacking a shared defence in Defend the Heart. Can you break it?\n${duelLink(siteLink(), match.code, `${sc.attacker}–${sc.defender}`)}` : `${what} as the infection, against the AI's defence, in Defend the Heart.\n${siteLink()}`);
  } else if (inDefend() && defend) {
    const L = levelDef(s), won = s.phase === 'victory', res = won ? `held, ${s.heartHp}/${L.hp} health` : 'fell';
    const what = `The ${organWord(s.level)} ${res} against ${defend.outbreak ? 'a shared outbreak' : 'the AI\'s outbreak'} in Defend the Heart.`;
    void shareOut(defend.code ? `${what} Can you do better?\n${duelLink(siteLink(), defend.code, res)}` : `${what}\n${siteLink()}`);
  }
}
// ── Infect a Friend (infect.ts, infectUi.ts): an outbreak sent as a link, the friend's defence, their result sent
// back as a link (with their revenge in it, if they take it). Played as duels are (standard conditions, nothing
// touches the career); the player's name and the links sent and opened are kept on the device only. ──
const INFECT_KEY = 'dth-infect-v1';
let infectSave: InfectSave = (() => { try { return readInfectSave(JSON.parse(localStorage.getItem(INFECT_KEY) ?? 'null')); } catch { return readInfectSave(null); } })();
function saveInfect() { try { localStorage.setItem(INFECT_KEY, JSON.stringify(infectSave)); } catch { /* storage full: kept for this visit */ } }
/** The link opened, shown before it is taken on. */
let infectOpened: Infection | null = null;
/** The link opened is one this device sent. */
let infectOwn = false;
/** Revenge being drawn up: the exchange, and the result against the friend's outbreak if one was just defended. */
let infectRevenge: { thread: Thread; strike?: Strike } | null = null;
/** The defence under way against a friend's infection, and its exchange. */
let infectDefence: { state: State; thread: Thread } | null = null;
/** The next link, ready to send: the exchange, the outbreak in it (if any) and the result in it (if any). */
let infectReady: { thread: Thread; outbreak?: Outbreak; reply?: Strike } | null = null;
/** Why a pasted link could not be opened (shown on the Infect a Friend page). */
let infectError = '';
const inInfectDefence = () => !!infectDefence && inDefend() && defend!.state === infectDefence.state;
/** A defence's result against a friend's outbreak, as it travels. */
function strikeOf(g: State): Strike {
  const of = LEVELS[g.level].hp, held = g.phase === 'victory';
  return { level: g.level, held, hp: held ? Math.max(1, Math.min(of, g.heartHp)) : 0, of, killed: g.killed };
}
/** Open an infection link (the page's own address, or one pasted): what it holds, or why it cannot be played. */
function openInfection(text: string, pasted = false) {
  const r = readInfection(text);
  if (!r.ok) { if (pasted) { infectError = r.why; openMenu({ page: 'infect' }); } else openMenu({ page: 'infectBad', why: r.why }); return; }
  const x = r.infection;
  infectError = ''; infectOpened = x; infectRevenge = null; infectReady = null;
  // a link this device sent, opened here: shown (to try the outbreak), but not counted as received
  infectOwn = sentHere(infectSave, x);
  if (!infectOwn) infectSave = noteInfection(infectSave, { date: new Date().toISOString(), id: x.id, friend: x.from, dir: 'got', round: x.round, level: x.outbreak?.level ?? x.reply!.level, score: threadOf(x).score, outbreak: !!x.outbreak, ...(x.reply ? { reply: { held: x.reply.held, hp: x.reply.hp, of: x.reply.of } } : {}) });
  saveInfect();
  note('shares', x.outbreak ? 'infect: opened an infection' : 'infect: opened a result', true);
  openMenu({ page: 'infectOpen' });
}
/** Defend against the outbreak in the link opened. */
function infectDefend() {
  const x = infectOpened;
  if (!x?.outbreak) return;
  startDefend(x.outbreak.level, x.outbreak, { code: outbreakCode(x.outbreak) });
  if (inDefend() && !infectOwn) infectDefence = { state: defend!.state, thread: threadOf(x) };
  infectOpened = null;
}
/** The planner, drawing up an outbreak to send (to the friend whose exchange it is, for revenge). */
function infectOrgan(level: number) {
  if (!LEVELS[level]) return;
  adraft = freshDraft(level); match = freshMatch(level, newSeed());
  outbreakBuild = { infect: { to: infectRevenge?.thread.friend ?? '' } };
  planOnMap();
}
/** The outbreak drawn up, made into the next link of the exchange (a new exchange if none). */
function infectSend() {
  if (!adraft || !outbreakBuild?.infect) return;
  const o: Outbreak = { level: adraft.level, cards: outbreakBuild.pick ? [outbreakBuild.pick] : [], plan: adraft.groups.map((g) => ({ ...g })) };
  const chk = checkOutbreak(o);
  if (!chk.ok) { toast(chk.reason); return; }
  infectReady = { thread: infectRevenge?.thread ?? newThread(threadId(Math.random())), outbreak: o, ...(infectRevenge?.strike ? { reply: infectRevenge.strike } : {}) };
  showInfectReady();
}
/** The result alone sent back (no revenge this time). */
function infectReplyOnly() {
  if (!inInfectDefence() || (s.phase !== 'victory' && s.phase !== 'defeat')) return;
  infectReady = { thread: infectDefence!.thread, reply: strikeOf(s) };
  showInfectReady();
}
const infectNext = () => nextInfection(infectReady!.thread, infectSave.name, { outbreak: infectReady!.outbreak, reply: infectReady!.reply });
/** The message to send: what the link holds, in words, and the link. */
function infectText(): string {
  const r = infectReady!, link = infectLink(siteLink(), infectNext()), res = r.reply ? strikeToSender(r.reply) : '';
  return r.outbreak ? `${res ? `${res} ` : ''}Now I've infected your ${organWord(r.outbreak.level)}: can you survive my outbreak in Defend the Heart?\n${link}`
    : `${res} Your move in Defend the Heart: open it to see how, and infect me again.\n${link}`;
}
function showInfectReady() {
  if (!infectReady) return;
  const x = infectNext();
  infectSave = noteInfection(infectSave, { date: new Date().toISOString(), id: x.id, friend: infectReady.thread.friend, dir: 'sent', round: x.round, level: x.outbreak?.level ?? x.reply!.level, score: x.score, outbreak: !!x.outbreak, ...(x.reply ? { reply: { held: x.reply.held, hp: x.reply.hp, of: x.reply.of } } : {}) });
  saveInfect();
  note('shares', x.outbreak ? (x.reply ? 'infect: revenge made' : 'infect: infection made') : 'infect: result made', true);
  openMenu({ page: 'infectReady' });
}
/** The end of a defence against a friend's infection: revenge (the organ list), or the result sent alone. */
function infectEndAct(a: string) {
  if (!inInfectDefence() || (s.phase !== 'victory' && s.phase !== 'defeat')) return;
  if (a === 'infectRevenge') { infectRevenge = { thread: infectDefence!.thread, strike: strikeOf(s) }; openMenu({ page: 'infect' }); }
  else infectReplyOnly();
}
/** Back to the Infect a Friend page, leaving any exchange being carried on. */
function infectHome() { infectOpened = null; infectRevenge = null; infectReady = null; openMenu({ page: 'infect' }); }
const infectShown = () => menuModes({ heartCleared: !!career.cleared[0], heartWaves: career.heartWaves, careerDone: endlessOpen(career), started: careerStarted(), seen: career.seenModes ?? [], usedDuels: duelRecords.length > 0, usedInfect: infectSave.log.length > 0 }).show.infect;
const infectBtn = () => (infectShown() ? '<button data-act="infectPage">Infect a friend</button> ' : '');
function useAbilityUi(a: Ability) {
  if (!inAttack() || planning()) return;
  if (act(s, 'ability', a)) { sfx.burst(); lastSig = ''; } else toast(abilityCheck(s, a).reason);
}
/** A duel's end, once: the match or the duel goes on the record, and its replay is kept. */
function duelAutosave() {
  if (!gameShown || planning() || (s.phase !== 'victory' && s.phase !== 'defeat')) return;
  if (inAttack()) settleAttack();
  if (inDefend() && !defend!.recorded) {
    defend!.recorded = true;
    if (!defend!.building || s.phase === 'defeat' || s.phase === 'victory') recordDuel({ date: new Date().toISOString(), kind: defend!.outbreak ? 'defend-code' : 'defend-ai', level: s.level, won: s.phase === 'victory', score: s.phase === 'victory' ? `${s.heartHp}/${levelDef(s).hp} health` : 'fell', ...(defend!.code ? { code: defend!.code } : {}) });
  }
  const rp = finishRecording(s); if (rp) keepReplay(rp);
}
function replayTitle(): string {
  const o = organTitle(s.level).toLowerCase();
  if (s.attack) return s.duel?.side === 'attack' ? `Attack on the ${o}` : `Duel: holding the ${o}`;
  const what = s.rogue ? `One Body, One Life: the ${o}` : s.daily ? `Daily challenge: the ${o}` : s.endless ? `Endless stage ${s.stage}: the ${o}` : `The ${o}`;
  return `${what}${s.wave > 1 || s.phase === 'combat' ? `, from wave ${s.wave}` : ''}`;
}
const clock = (ticks: number) => { const sec = Math.max(0, Math.floor(ticks * STEP)); return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`; };
const resultOf = (r: Replay) => (!r.end ? 'unfinished' : r.title.startsWith('Attack on') ? (r.end.phase === 'defeat' ? 'the organ fell' : 'the organ held') : r.end.phase === 'victory' ? `won, ${r.end.heartHp} health left` : r.end.phase === 'defeat' ? 'lost' : 'left unfinished');
function startWatching(r: Replay) {
  if (watching) stopWatching();
  const hl = highlightsOf(r), p = startPlayback(r);
  p.s.paused = false;
  watching = { p, hl, t0: p.s.ticks ?? 0, speed: 1, paused: false, acc: 0, before: s, beforePhase: lastPhase };
  s = p.s; prepareOrgan(r.level);
  closeSite(); closeInspect(); closeMenu(); gameShown = true; lastSig = ''; overlaySig = ''; view.target = null;
}
function stopWatching() {
  const w = watching;
  if (!w) return;
  watching = null; s = w.before; lastPhase = w.beforePhase; // the game left waits as it was: nothing saved or paid again
  loadLevel(s.level, s.stage ? stageMap(s.stage) : {}); prepareOrgan(s.level);
  lastSig = ''; overlaySig = '';
}
/** The replay moves on with the clock (build phases go by six times as fast: little happens in them). */
function watchTick(dt: number) {
  const w = watching!;
  if (w.paused || menuPage) return;
  w.acc += Math.min(dt, 0.1) * w.speed * (w.p.s.phase === 'prep' ? 6 : 1);
  while (w.acc >= STEP && !playbackOver(w.p)) { stepPlayback(w.p); w.acc -= STEP; }
  if (playbackOver(w.p)) w.acc = 0;
}
/** Jump to a moment (from the start again if it is behind), two seconds before it. */
function watchJump(tick: number) {
  const w = watching!, to = Math.max(w.t0, tick - 120);
  if (to < (w.p.s.ticks ?? 0)) w.p = startPlayback(w.p.r);
  playTo(w.p, to); w.p.s.paused = false; s = w.p.s; w.acc = 0; w.paused = false; lastSig = ''; overlaySig = '';
}
/** A replay as a file the player keeps or sends (nothing leaves the device unless they send it). */
function downloadReplay(r: Replay) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(r)], { type: 'application/json' }));
  a.download = `defend-the-heart-replay-${r.date}-${organTitle(r.level).toLowerCase().replace(/\s+/g, '-')}.json`;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
const watchSig = () => { const w = watching!; return JSON.stringify(['watch', w.paused, w.speed, Math.floor(((w.p.s.ticks ?? 0) - w.t0) / 60), w.p.s.phase, w.p.s.wave, playbackOver(w.p)]); };
function renderWatchPanel() {
  const w = watching!, t = (w.p.s.ticks ?? 0) - w.t0, len = (w.p.r.end?.ticks ?? 0) - w.t0;
  panel.innerHTML = `<h2><small>Replay</small>${esc(w.p.r.title)}</h2>
    <p class="hint">${esc(w.p.r.date)} · wave ${w.p.s.wave} of ${totalWaves(w.p.s)} · ${clock(t)} of ${clock(len)} · ${resultOf(w.p.r)}</p>
    ${sameRules(w.p.r) ? '' : '<p class="notice small">Recorded under an earlier version of the game\'s rules: the balance has changed since, so it may not play out exactly as it did.</p>'}
    <div class="start"><button data-act="replayPause" ${playbackOver(w.p) ? 'disabled' : ''}>${w.paused ? 'Play' : 'Pause'}</button> <button data-act="replaySpeed">Speed ×${w.speed}</button> <button data-act="replayJump" data-tick="${w.t0}">From the start</button></div>
    <section class="card"><h3>Highlights</h3>${w.hl.length ? `<ul class="replayHl">${w.hl.map((h) => `<li><button data-act="replayJump" data-tick="${h.tick}" class="${h.tick <= w.t0 + t ? 'past' : ''}"><small>${clock(h.tick - w.t0)}</small> ${esc(h.label)}</button></li>`).join('')}</ul>` : '<p class="hint">Nothing stands out yet.</p>'}</section>
    <div class="start"><button data-act="replaySave">Save as a file</button> <button data-act="replayExit" class="primary">Back to your game</button></div>`;
}
function renderWatchOverlay() {
  const w = watching!;
  if (failing(s, performance.now() / 1000)) { overlay.hidden = true; return; }
  const over = playbackOver(w.p), sig = `watch|${over}`;
  if (sig === overlaySig) return;
  overlaySig = sig;
  if (!over) { overlay.hidden = true; overlay.innerHTML = ''; return; }
  overlay.hidden = false; overlay.className = w.p.s.phase === 'victory' ? 'victory' : 'defeat';
  overlay.innerHTML = `<div class="plate"><p class="kicker">Replay · ${esc(w.p.r.date)}</p><div class="flourish${w.p.s.phase === 'victory' ? '' : ' lost'}"></div><h2>${esc(w.p.r.title)}</h2><p>${resultOf(w.p.r)} · ${destroyed(w.p.s.killed)}</p>
    <button data-act="replayJump" data-tick="${w.t0}" class="primary">Watch again</button> <button data-act="replaySave">Save as a file</button> <button data-act="replayExit">Back to your game</button></div>`;
}
/** The replay's own buttons (in the panel and on its end screen). */
function replayAct(e: MouseEvent) {
  const el = (e.target as HTMLElement).closest('[data-act]') as HTMLElement | null, a = el?.dataset.act, w = watching;
  if (!a || !w) return;
  if (a === 'replayPause') togglePause();
  else if (a === 'replaySpeed') { w.speed = nextSpeed(w.speed); lastSig = ''; }
  else if (a === 'replayJump') watchJump(Number(el!.dataset.tick));
  else if (a === 'replaySave') downloadReplay(w.p.r);
  else if (a === 'replayExit') stopWatching();
}

// ── One Body, One Life (rogue.ts): a run through one patient's body ──
/** Where the last finished run placed on the record (1 = best, 0 = off it), and the gold it paid. */
let lastRunPlace = 0;
/** The difficulty chosen for the next run (the career's own, unless changed on the patient page). */
let runMode: Difficulty | null = null;
const rogueOpen = () => !!career.cleared[0];
const liveRun = () => (career.rogue && !career.rogue.over ? career.rogue : null);
/** A run has ended: its gold paid, and it goes on the record. */
function finishRun(r: RogueRun) {
  r.gold = runGold(r); career.gold += r.gold;
  if (r.outbreak) { career.outbreaks = [outbreakResult(r), ...(career.outbreaks ?? []).filter((x) => x.date !== r.outbreak)].slice(0, 30); lastRunPlace = 0; return; }
  const b = recordRun(career.rogueBoard ?? [], r); career.rogueBoard = b.board; lastRunPlace = b.place;
}
/** An organ of the run won or lost (its end screen follows). */
function rogueOrganEnd() {
  const r = career.rogue;
  if (!r || !r.playing) return;
  organDone(r, s.phase === 'victory', s.phase === 'victory' ? s.heartHp : 0, startHp(r, s.level), s.killed, s.stats.leaks ?? 0, 0, new Date().toISOString());
  if (r.over) finishRun(r);
}
/** Leaving a run's organ while it is still being fought loses it, and with it the run. */
function closeRogueOrgan() {
  const r = career.rogue;
  if (!s.rogue || !r?.playing || (s.phase !== 'prep' && s.phase !== 'combat')) return;
  organDone(r, false, 0, startHp(r, s.level), s.killed, s.stats.leaks ?? 0, 0, new Date().toISOString());
  finishRun(r); career.run = null; saveNow();
  toast('Your One Body, One Life run is over: its organ was left.');
}
/** Begin a new run: a fresh seed, and three patients to choose between. */
function newRogueRun() {
  if (!rogueOpen()) { toast('Clear the heart to open One Body, One Life.'); return; }
  career.rogueSeed = (career.rogueSeed ?? Math.floor(Date.now() / 1000) % 100000) + 1; saveNow();
  openMenu({ page: 'roguePatient' });
}
/** Play the run's next organ, chosen from the two on offer. */
function startRogueOrgan(level: number) {
  const r = liveRun();
  if (!r || !chooseOrgan(r, level)) return;
  closeEndlessRun();
  const sp = s.speed;
  s = newGame(level, rogueRunPerks(rogueBase(r, { level }), r)); s.rogue = true; s.finale = isFinale(r); s.heartHp = startHp(r, level); s.speed = sp;
  prepareOrgan(level);
  career.run = snapshot(s); saveNow();
  closeSite(); closeMenu(); lastSig = ''; overlaySig = ''; lastPhase = ''; spentToasted = 0; gameShown = true; s.paused = false; pausedBeforeMenu = false; organTagFor = ''; tut = null;
  toast(s.finale ? `The finale: back to the heart, at ${s.heartHp} health, against ${CONFIG.pathogens[CONFIG.finalBoss.type].name}.` : `Organ ${stepOf(r) + 1} of ${r.steps}: the ${organTitle(level).toLowerCase()}, at ${s.heartHp} of ${LEVELS[level].hp} health.`);
}
/** The body's health as a bar and a number. */
const bodyBar = (r: RogueRun) => `<span class="runBody" title="The body's health: each organ starts with this share of its own"><span class="bar"><i style="width:${r.body}%"></i></span> body ${r.body}%</span>`;
const cardHtml = (id: string, act = '') => { const c = cardOf(id); return c ? `<button ${act} class="runCard ${c.rarity}"><small>${c.rarity}</small><b>${esc(c.name)}</b><span>${esc(c.text)}</span></button>` : ''; };
/** A finished run, in a few lines: how far, the organs, the cards, and what it paid. */
function runSummaryHtml(r: RogueRun): string {
  const cleared = r.log.filter((x) => x.left > 0).length;
  return `<p>${esc(PATIENTS[r.patient].short)} · ${esc(CONFIG.difficulty[r.difficulty].name)} · ${cleared} of ${r.steps} organs · body ${r.body}% · ${destroyed(r.kills)} · ${r.leaks} got through</p>
    <ol class="runPath">${r.log.map((x) => `<li class="${x.left > 0 ? '' : 'lost'}">${esc(organTitle(x.level))} <small>${x.left}/${x.of}${x.card ? ` · ${esc(cardOf(x.card)?.name ?? '')}` : ''}</small></li>`).join('')}</ol>
    <p class="gold">+${r.gold} gold · ${career.gold} in all${lastRunPlace === 1 ? ' · <b>a new best run</b>' : lastRunPlace ? ` · #${lastRunPlace} on your record` : ''}</p>`;
}

/** Endless (once the career is complete, every organ cleared): a run through organ after organ, from the heart, each stage bigger. */
function playEndless(confirmed = false) {
  if (!endlessOpen(career)) { toast('Complete the career, every organ cleared, to open endless.'); return; }
  if (!confirmed && (runInProgress() || (s.endless && s.stage > 1 && s.phase !== 'defeat'))) { openMenu({ page: 'switch', level: 0, endless: true }); return; }
  closeEndlessRun();
  const sp = s.speed; s = newGame(stageLevel(1), myPerks(undefined, false, { level: stageLevel(1) }), undefined, 1); s.speed = sp;
  closeSite(); closeMenu(); lastSig = ''; overlaySig = ''; lastPhase = ''; spentToasted = 0; gameShown = true; s.paused = false; pausedBeforeMenu = false; organTagFor = '';
  const best = career.endless[career.difficulty]?.[0];
  toast(`Endless: organ after organ, each stage with longer vessels, more sites and bosses at random${best ? `; your best is ${best.stages} stage${best.stages === 1 ? '' : 's'}` : ''}.`);
}
/** The daily challenge opens once the heart's third wave is cleared (src/firstHour.ts). */
const dailyOpen = () => !!career.cleared[0] || (career.heartWaves ?? 0) >= UNLOCK_WAVES.daily;
/** Play the daily challenge (today's, or the one a restart repeats). */
function startDaily(confirmed = false, date = today()) {
  if (!dailyOpen()) { toast(`Clear the heart's wave ${UNLOCK_WAVES.daily} to open the daily challenge.`); return; }
  if (!confirmed && (runInProgress() || (s.endless && s.stage > 1 && s.phase !== 'defeat'))) { openMenu({ page: 'switch', level: 0, daily: true }); return; }
  closeEndlessRun();
  const d = dailyFor(date), sp = s.speed;
  s = newGame(d.level, dailyPerks(standardPerks(), d)); applyDaily(s, d); s.speed = sp;
  prepareOrgan(d.level);
  closeSite(); closeMenu(); lastSig = ''; overlaySig = ''; lastPhase = ''; spentToasted = 0; gameShown = true; s.paused = false; pausedBeforeMenu = false; organTagFor = ''; tut = null;
  toast(`Daily challenge: the ${organTitle(d.level).toLowerCase()}. ${DAILY_MODS[d.mod].name}: ${DAILY_MODS[d.mod].text}`);
}
/** Endless: on to the next stage, the next organ, its map grown. */
function nextStage() {
  if (!s.endless || s.phase !== 'victory') return;
  const k = s.stage + 1, sp = s.speed, learnt = adaptAfter(s);
  s = newGame(stageLevel(k), myPerks(undefined, false, { level: stageLevel(k) }), undefined, k); s.speed = sp; s.adapt = learnt;
  closeSite(); lastSig = ''; overlaySig = ''; lastPhase = ''; spentToasted = 0; organTagFor = '';
  toast(`Stage ${k}: the ${organTitle(s.level).toLowerCase()}. Longer vessels${map.SITES.length ? `, ${map.SITES.length} build sites` : ''}.`);
}

function playLevel(i: number, confirmed = false) {
  if (i >= unlocked) { toast('Clear the previous organ to unlock this one.'); return; }
  if (!confirmed && (runInProgress() || (s.endless && s.stage > 1))) { openMenu({ page: 'switch', level: i }); return; }
  const mode = pendingMode ?? undefined;
  // a new run begins with its patient chosen, before its first organ is played
  if (career.patientOffer && i === frontier(career) && (!mode || mode === career.difficulty)) { pendingMode = null; openMenu({ page: 'patient', level: i }); return; }
  // a fresh go at the next organ to clear is one of its tries; with none left, starting it again ends the run
  if ((!mode || mode === career.difficulty) && !useTry(career, i)) { pendingMode = null; openMenu({ page: 'lastTry', level: i }); return; }
  closeEndlessRun();
  pendingMode = null;
  const sp = s.speed; s = newGame(i, myPerks(mode, true, { level: i })); s.speed = sp;
  applyAssist();
  closeSite(); closeMenu(); lastSig = ''; overlaySig = ''; lastPhase = ''; spentToasted = 0;
  maybeTutorial();
  const miss = missingTargets(i, s.perks);
  toast(miss.length ? `Level ${i + 1}: the ${organTitle(i).toLowerCase()} brings ${miss.map((b) => CONFIG.pathogens[b].plural).join(' and ')}, borrow IgG targets for ${miss.length > 1 ? 'them' : 'it'} from the panel.` : `Level ${i + 1}: defend the ${organTitle(i).toLowerCase()}.`);
}

// ── Saving: at the start of every build phase, and when an organ is won or lost ──
let lastPhase = '';
/** Gold paid for the organ just won (shown on the victory screen). */
let lastPaid = 0, lastFirstClear = false, lastSeals: string[] = [];
/** What the last organ's end changed in the laboratory: the departments it opened, and the research its gold brought
 *  within reach. */
let lastLabNews: { opened: Dept[]; fresh: UpgradeId[] } = { opened: [], fresh: [] };
/** A wave begins: its number and name slide across the map in an ink banner, and go. */
function waveBanner() {
  const L = levelDef(s), w = L.waves[(s.wave - 1) % L.waves.length], el = $('waveBanner');
  el.innerHTML = `<small>${s.endless ? `Stage ${s.stage} · ` : ''}Wave ${s.wave} of ${totalWaves(s)}</small>${esc(w?.title ?? '')}`;
  el.hidden = false; el.classList.remove('go'); void el.offsetWidth; el.classList.add('go');
  clearTimeout(bannerTimer); bannerTimer = setTimeout(() => { el.hidden = true; }, 2300);
}
let bannerTimer: ReturnType<typeof setTimeout> | undefined;
/** A wave cleared: a short card with what it took and any distinctions earned; it goes by itself after a few
 *  seconds, or at a click. Only for the wave just fought (not for a save reopened in its build phase). */
function showWaveSummary() {
  const w = s.lastSummary, el = $('waveSummary');
  if (!w || w.wave !== s.wave - 1) { el.hidden = true; return; }
  s.lastSummary = null; // shown once
  const top = w.distinctions[0];
  // the wave's verdict, read from how it went: nothing let through, the organ left critical, or held with losses
  const L = levelDef(s), frac = s.heartHp / Math.max(1, L.hp);
  const verdict = w.loss === 0 ? 'Perfect defence' : frac < CONFIG.vitals.bands[3] ? (L.id === 'heart' ? 'Still beating' : 'Still holding') : 'Infection contained';
  const count = (n: number, sign = '') => `<b data-count="${n}" data-sign="${sign}">${sign}${motion.reduced ? n : 0}</b>`;
  el.innerHTML = `<div class="verdict${w.loss === 0 ? ' perfect' : frac < CONFIG.vitals.bands[3] ? ' close' : ''}">${verdict}</div><h4>Wave ${w.wave} cleared</h4>${top ? `<div class="dist">${esc(top.name)}</div>` : ''}
    <ul><li>Destroyed</li><li>${count(w.kills)}</li><li>Organ damage</li><li>${count(w.loss)}</li>${w.mvp ? `<li>Most valuable</li><li><b>${esc(w.mvp)}</b></li>` : ''}
    <li>Energy</li><li>${count(w.energy, '+')}${w.bonus ? ` and <b>+${w.bonus}</b> for distinctions` : ''}</li></ul>
    ${w.distinctions.length ? `<div class="tags">${w.distinctions.map((d) => `<span title="${esc(d.why)}">${esc(d.name)}</span>`).join('')}</div>` : ''}${nextWaveHtml()}`;
  el.hidden = false; el.classList.remove('go'); void el.offsetWidth; el.classList.add('go');
  // the figures count up (at once with reduced motion); the card never holds up the next wave
  if (!motion.reduced) {
    const t0 = performance.now(), figs = [...el.querySelectorAll<HTMLElement>('b[data-count]')];
    const tick = (now: number) => {
      const k = Math.min(1, (now - t0) / 650), e = 1 - Math.pow(1 - k, 3);
      for (const f of figs) { if (!f.isConnected) return; f.textContent = `${f.dataset.sign ?? ''}${Math.round(Number(f.dataset.count) * e)}`; }
      if (k < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
  clearTimeout(summaryTimer); summaryTimer = setTimeout(() => { el.hidden = true; }, 4200 + 900 * w.distinctions.length); // (a little longer: it shows the next wave too)
}
let summaryTimer: ReturnType<typeof setTimeout> | undefined;
/** The wave-cleared card's last line: the next wave's name and what it brings (unless the organ hides its waves). */
function nextWaveHtml(): string {
  if (s.phase !== 'prep' || s.wave > totalWaves(s) || waveHidden(s) || s.attack) return '';
  const L = levelDef(s), w = s.endless ? null : L.waves[s.wave - 1];
  return `<div class="nextWave"><small>Next · wave ${s.wave} of ${totalWaves(s)}</small>${w ? `<b>${esc(w.title)}</b>` : ''}<span class="threatRow">${threatIcons(5, 22)}</span></div>`;
}
/** Bosses introduced this visit (a boss is introduced until it has been met: then the Field Guide has it). */
const bossesIntroduced = new Set<PathogenType>();
/** Before a wave with a boss never met, a card introduces it: its picture, what it does and how to fight it. */
function showBossIntro() {
  const el = $('bossIntro');
  const t = s.phase === 'prep' ? [...new Set(wave(s).groups.map((g) => g.type))].find((x) => CONFIG.pathogens[x].boss && !progress.seen.includes(x) && !bossesIntroduced.has(x)) : undefined;
  if (!t) { el.hidden = true; return; }
  bossesIntroduced.add(t);
  const st = CONFIG.pathogens[t], ph = st.phase2;
  const lore = bossLore(t);
  el.innerHTML = `<div class="pic">${icon(t, 132)}</div><div><small>A new boss</small><h4>${esc(st.name)}${lore ? `<i class="bossTitle">${esc(lore.title)}</i>` : ''}</h4>
    ${lore ? `<p class="bossLine">“${esc(lore.line)}”</p>` : ''}<p>${esc(st.blurb ?? '')}</p>${ph ? `<p class="phase"><b>Second phase.</b> At half health ${esc(ph.text)}.</p>` : ''}
    <p class="when">It comes in wave ${s.wave}${s.wave === totalWaves(s) ? ', up every vessel, one after another' : ''}.</p>
    <button type="button" data-act="bossIntroClose">Ready</button></div>`;
  el.hidden = false; el.classList.remove('go'); void el.offsetWidth; el.classList.add('go');
  el.querySelector<HTMLButtonElement>('button')?.focus({ preventScroll: true });
}
/** Bosses already greeted with a lean of the view, and the lean under way. */
const bossesSeen = new Set<number>();
let nudge: { dx: number; dy: number; at: number } | null = null;
/** A mode opened by the heart's wave just cleared: say so, once. */
function unlockToast(before: number, now: number) {
  if (career.cleared[0]) return;
  const opened = (Object.keys(UNLOCK_WAVES) as (keyof typeof UNLOCK_WAVES)[]).filter((k) => UNLOCK_WAVES[k] > before && UNLOCK_WAVES[k] <= now);
  if (!opened.length) return;
  const names = [...new Set(opened.map((k) => (k === 'infect' ? 'Infect a Friend (you send the pathogens)' : k === 'daily' ? 'the daily challenge' : 'Duels')))];
  setTimeout(() => toast(`Opened: ${names.join(' and ')}. Find ${opened.length > 1 ? 'them' : 'it'} on the title page.`), 2600);
}
function autosave() {
  if (practice && s.phase !== 'combat' && (s.wave > 1 || s.phase !== 'prep')) { endPractice(); return; } // (its one wave is over)
  if (watching) return; // a replay is never saved, paid or counted
  if (s.attack) { duelAutosave(); return; } // a duel never touches the career
  const key = `${s.level}:${s.wave}:${s.phase}`;
  if (!gameShown || key === lastPhase) return;
  lastPhase = key;
  if (s.phase === 'prep' && s.level === 0 && !s.endless && !s.daily && !s.rogue && s.wave - 1 > (career.heartWaves ?? 0)) {
    const before = career.heartWaves ?? 0; career.heartWaves = s.wave - 1; unlockToast(before, career.heartWaves);
  }
  if (s.phase === 'prep') { if (s.lastSummary && s.lastSummary.wave === s.wave - 1) note('waves', 'cleared'); career.run = snapshot(s); saveNow(); saveTelemetryNow(); showWaveSummary(); showBossIntro(); }
  else if (s.phase === 'combat') { for (const b of new Set([...s.spawns, ...s.pathogens].map((x) => x.type).filter((t) => CONFIG.pathogens[t].boss))) note('bossTries', CONFIG.pathogens[b].name); retryRun = career.run; waveBanner(); $('waveSummary').hidden = true; $('bossIntro').hidden = true; } // the build phase just left: where Retry this wave goes back to
  else if (s.phase === 'victory' || s.phase === 'defeat') {
    const openWas = DEPTS.filter((d) => deptOpen(career, d)), hadGold = withinGold(career);
    lastFirstClear = s.phase === 'victory' && !s.endless && !career.cleared[s.level]; lastPaid = onOrganEnd(career, s); unlocked = unlockedCount(career);
    lastLabNews = { opened: DEPTS.filter((d) => deptOpen(career, d) && !openWas.includes(d)), fresh: withinGold(career).filter((id) => !hadGold.includes(id)) };
    if (s.phase === 'victory' && career.assist === s.level) delete career.assist; // (help lasts until the organ is cleared)
    if (s.rogue) rogueOrganEnd();
    { const rp = finishRecording(s); if (rp) keepReplay(rp); }
    saveNow(); lastSig = '';
    if (recording() && !tut) { recordOrganEnd(telemetry, s); note('waves', s.phase === 'victory' ? 'cleared' : 'lost'); saveTelemetryNow(); }
    // mastery: every seal this won run met (a loss earns none; seals already held are not given twice)
    lastSeals = s.phase === 'victory' ? grant(progress, levelDef(s).id, sealsEarned(s)) : [];
    if (s.phase === 'victory' && stewardshipOpen(s) && STEWARDSHIP.met(s) && !progress.stewardship) { progress.stewardship = true; lastSeals.push('stewardship'); }
    saveProgressNow();
  }
}

// ── The menu ────────────────────────────────────────────────────────────────
type MenuPage = { page: 'main' } | { page: 'play' } | { page: 'infectHub' } | { page: 'telemetry' } | { page: 'guide' } | { page: 'guideEntry'; type: PathogenType } | { page: 'atlas' } | { page: 'atlasOrgan'; level: number } | { page: 'howto' } | { page: 'settings' } | { page: 'backup' } | { page: 'importConfirm' } | { page: 'organs' } | { page: 'endless' } | { page: 'shop' } | { page: 'difficulty' } | { page: 'abandon' } | { page: 'switch'; level: number; endless?: boolean; daily?: boolean; custom?: boolean } | { page: 'daily' } | { page: 'lastTry'; level: number } | { page: 'patient'; level: number } | { page: 'mastery' } | { page: 'stats' } | { page: 'rogue' } | { page: 'roguePatient' } | { page: 'rogueRoute' } | { page: 'replays' } | { page: 'outbreak'; confirm?: boolean } | { page: 'share'; text: string } | { page: 'creator' } | { page: 'challenge' } | { page: 'duels'; bad?: boolean } | { page: 'duelPick'; for: PickFor } | { page: 'duelCode' } | { page: 'infect' } | { page: 'infectOpen' } | { page: 'infectBad'; why: string } | { page: 'infectReady' } | { page: 'feedback'; rating?: Rating };
let menuPage: MenuPage | null = null;
let pendingImport: Career | null = null;
let pendingProgress: Progress | null = null;
let settings: Settings = loadSettings();
if (recording()) { telemetry.visits++; recordDay(telemetry, new Date().toISOString().slice(0, 10)); saveTelemetryNow(); }
/** The Clear button on the Play data page asks once more before it clears. */
let clearAsked = false;
applySettings(settings); watchSystemMotion(() => settings);
let pausedBeforeMenu = false;
function openMenu(p: MenuPage = { page: 'main' }) {
  if (!menuPage) { pausedBeforeMenu = s.paused; s.paused = true; }
  // (a mode's page opened: no longer new on the main menu)
  if ((MODES as string[]).includes(p.page) && !(career.seenModes ?? []).includes(p.page)) { career.seenModes = [...(career.seenModes ?? []), p.page]; saveNow(); }
  menuPage = p; closeSite(); document.body.classList.add('menu-open'); document.body.classList.toggle('title', !gameShown); renderMenu();
  menuEl.querySelector('.plate, .titleScreen')?.classList.add('enter'); // (only a page being opened comes in softly, not each redraw)
  syncTitle();
}
/** The title's living plate runs while the title's menu is up (no game on screen), and stops otherwise. */
function syncTitle() {
  const c = document.getElementById('titleScene') as HTMLCanvasElement | null;
  if (!c) return;
  const on = !!menuPage && !gameShown;
  c.hidden = !on;
  if (on) startTitle(c, (lub) => { if (settings.heartbeat !== 'off') (lub ? sfx.lub : sfx.dub)(0.6); }); else stopTitle();
}
/** The button to focus when the next page is drawn (the one that opened the page just left), else the first. */
let menuFocus: string | null = null;
/** Back (or Escape) from a menu page: a mode's page returns to the Play list, the rest to the main menu, with the
 *  focus on the button that opened the page left. */
function menuBack() {
  if (!menuPage) return;
  const from = menuPage.page;
  menuFocus = from === 'difficulty' ? 'new' : from === 'rogueRoute' ? 'rogue' : from;
  openMenu({ page: menuParent(from) });
}
/** Back, in the laboratory: a journal page or a question is put away first; then a room returns to the hall; the hall
 *  returns to where the laboratory was opened from (an organ's end screen, or the menu). */
/** Where the keyboard's focus returns when a journal page or a question is put away: what it was about. */
function labFocus(): string | null {
  const a = lab.ask;
  if (a?.kind === 'doctrine') return `[data-menu="docBuy"][data-doc="${a.id}"]`;
  if (a?.kind === 'cosmetic') return `[data-menu="askCos"][data-cos="${a.id}"]`;
  if (a?.kind === 'reset') return '[data-menu="labReset"]';
  if (lab.room === 'doctrine' && lab.just) return `[data-menu="docWear"][data-doc="${lab.just.id}"]`;
  return lab.pick ? `.rnode[data-up="${lab.pick}"]` : null;
}
function labBack() {
  if (lab.journal) { const f = labFocus(); lab = { ...lab, journal: undefined }; renderLab(f); }
  else if (lab.ask) { const f = labFocus(); lab = { room: lab.room, ...(lab.pick ? { pick: lab.pick } : {}) }; renderLab(f); }
  else if (lab.room !== 'hall') { const was = lab.room; lab = { room: 'hall' }; renderLab(`.deptCard[data-room="${was}"], .labTab[data-room="hall"]`, true); }
  else if (labFromEnd) { labFromEnd = false; closeMenu(); }
  else menuBack();
}
function closeMenu() {
  if (!menuPage) return;
  menuPage = null; s.paused = pausedBeforeMenu; document.body.classList.remove('menu-open', 'title'); menuEl.hidden = true; menuEl.innerHTML = ''; lastSig = ''; overlaySig = '';
  syncTitle();
}
const careerStarted = () => career.cleared.some(Boolean) || !!career.run || career.gold > 0;
// ── The Immune Research Laboratory (labUi.ts draws it; lab.ts and career.ts hold its rules) ──
/** Where the visitor stands in the laboratory, kept while its page is open. */
let lab: LabState = { room: 'hall' };
/** The laboratory was opened from an organ's end screen: Back returns there. */
let labFromEnd = false;
/** What the next redraw of the menu should give the focus to (a selector), so a page that redraws under the visitor
 *  keeps their place. */
let focusNext: string | null = null;
function openLab(room: LabRoom = 'hall', fromEnd = false, pick?: UpgradeId) { lab = { room, ...(pick ? { pick } : {}) }; labFromEnd = fromEnd; seeDept(room); openMenu({ page: 'shop' }); }
/** A department's room has been entered: it is no longer new. */
function seeDept(room: LabRoom) {
  if (!(DEPTS as string[]).includes(room) || !deptOpen(career, room as Dept)) return;
  const seen = career.lab?.seen ?? [];
  if (!seen.includes(room as Dept)) { career.lab = { ...(career.lab ?? { v: 1 }), v: 1, seen: [...seen, room as Dept] }; saveNow(); }
}
/** What the laboratory's page knows beyond the career. */
function labCtx(): LabCtx {
  const kinds = Object.keys(CONFIG.pathogens) as PathogenType[];
  const live = gameShown && !s.attack && !watching && s.phase !== 'victory' && s.phase !== 'defeat';
  return {
    career, seals: liveSeals(), nodeIcon: (n) => nodeIcon(n), honours: rewardsHtml(), fromEnd: labFromEnd,
    ...(live ? { playing: { organ: organTitle(s.level), ...(s.perks.doctrine ? { doctrine: s.perks.doctrine } : {}), midWave: s.phase === 'combat' } } : {}),
    found: [
      { label: 'pathogens met', have: kinds.filter((t) => progress.seen.includes(t)).length, of: kinds.length },
      { label: 'node forms found', have: ALL_FORMS.filter((k) => { const [t, l] = k.split(':'); return formKnown(progress.forms, t as NodeType, Number(l)); }).length, of: ALL_FORMS.length },
      { label: 'feats seen', have: progress.feats?.length ?? 0, of: FEAT_IDS.length },
      { label: 'mastery seals', have: LEVELS.reduce((n, _, i) => n + sealCount(progress, i), 0), of: LEVELS.length * 3 },
      { label: 'stars', have: starsOf(career), of: LEVELS.length * 3 },
    ],
  };
}
/** Redraw the laboratory where the visitor is (`top`: a new room, from its top), with the focus on `focus`. */
function renderLab(focus: string | null = null, top = false) {
  const y = menuEl.querySelector('.labRoom')?.scrollTop ?? 0;
  focusNext = focus;
  renderMenu();
  const room = menuEl.querySelector('.labRoom'); if (room) room.scrollTop = top ? 0 : y;
}
/** Research one rank (asking first when it is dear), then show it: the gold leaving, the stamp, what changed. */
function labBuy(id: UpgradeId, confirmed: boolean) {
  const chk = buyCheck(career, id), sel = `.rnode[data-up="${id}"]`;
  if (!chk.ok) { toast(chk.reason); lab = { room: lab.room, pick: id }; renderLab(sel); return; }
  if (!confirmed && asksFirst(chk.price)) { lab = { room: lab.room, pick: id, ask: { kind: 'buy', id } }; renderLab('[data-menu="buyYes"]'); return; }
  const rank = career.bought[id] ?? 0, before = effectAt(id, rank), goldBefore = career.gold;
  const room = lab.room, wasLit = isResearchDept(room) ? linksOf(room).filter((l) => linkLit(career, l)).map((l) => l.to) : [];
  const r = buy(career, id);
  if (!r.ok) { toast(r.reason); return; }
  note('upgrades', id, true); saveNow();
  if (!s.attack) act(s, 'perks', perksAfterResearch());
  const lit = isResearchDept(room) ? linksOf(room).filter((l) => l.from === id && linkLit(career, l) && !wasLit.includes(l.to)).map((l) => l.to) : [];
  const b = breakthrough(career, id);
  lab = { room, pick: id, just: { id, before, after: effectAt(id, rank + 1), lit }, ...(b ? { journal: journalFor(b, id) } : {}) };
  renderLab(b ? '.journal button' : sel);
  purchaseMoment(goldBefore, b ? '.journalSeal' : `${sel} .medal`, !!b);
  toast(`${UPGRADES[id].name}${UPGRADES[id].prices.length > 1 ? ` ${roman(rank + 1)}` : ''} researched.`);
}
/** Learn a doctrine (asking first when it is dear). */
function labLearn(id: DoctrineId, confirmed: boolean) {
  const chk = doctrineCheck(career, id);
  if (!chk.ok) { toast(chk.reason); return; }
  if (!confirmed && asksFirst(chk.price)) { lab = { room: 'doctrine', ask: { kind: 'doctrine', id } }; renderLab('[data-menu="docBuyYes"]'); return; }
  const goldBefore = career.gold;
  if (!buyDoctrine(career, id).ok) return;
  note('upgrades', `doctrine-${id}`, true); saveNow();
  lab = { room: 'doctrine', just: { id, before: '', after: '' }, journal: journalForDoctrine(id) };
  renderLab('.journal button');
  purchaseMoment(goldBefore, '.journalSeal', true);
}
/** The moment of a purchase: its sound, the purse counting down and coins crossing to what was bought. With reduced
 *  motion the page simply shows the result, which is already there. */
function purchaseMoment(goldBefore: number, target: string, big: boolean) {
  sfx.coin(); if (big) sfx.evolveMax(); else sfx.stamp();
  const purse = menuEl.querySelector('#labGold') as HTMLElement | null, to = menuEl.querySelector(target) as HTMLElement | null;
  if (!purse || motion.reduced) return;
  const end = career.gold, t0 = performance.now(), dur = 520;
  const tick = (now: number) => {
    if (!purse.isConnected) return;
    // (a frame's own time can be a moment before the purchase's: never count from before the start)
    const k = Math.max(0, Math.min(1, (now - t0) / dur)), e = 1 - (1 - k) * (1 - k);
    purse.textContent = Math.round(goldBefore + (end - goldBefore) * e).toLocaleString('en-GB');
    if (k < 1) requestAnimationFrame(tick);
  };
  purse.textContent = goldBefore.toLocaleString('en-GB'); requestAnimationFrame(tick);
  if (!to || typeof purse.animate !== 'function') return;
  const a = (menuEl.querySelector('#labPurse') ?? purse).getBoundingClientRect(), b = to.getBoundingClientRect();
  for (let i = 0; i < 6; i++) {
    const coin = document.createElement('i'); coin.className = 'flyCoin'; coin.setAttribute('aria-hidden', 'true');
    document.body.appendChild(coin);
    const x0 = a.left + a.width * 0.25, y0 = a.top + a.height / 2, x1 = b.left + b.width / 2 + (i % 3 - 1) * 6, y1 = b.top + b.height / 2;
    const arc = -40 - (i % 3) * 14;
    coin.animate([{ transform: `translate(${x0}px, ${y0}px) scale(1)`, opacity: 1 }, { transform: `translate(${(x0 + x1) / 2}px, ${(y0 + y1) / 2 + arc}px) scale(1.15)`, opacity: 1, offset: 0.5 }, { transform: `translate(${x1}px, ${y1}px) scale(0.5)`, opacity: 0.2 }],
      { duration: 460, delay: i * 55, easing: 'cubic-bezier(0.3, 0, 0.6, 1)', fill: 'both' }).onfinish = () => coin.remove();
  }
}
/** The loadout before a run: the doctrine worn, changed with one click (it is fixed when an organ begins, so this is
 *  the place to choose). Shown once the Doctrines department is open, or a doctrine is owned. */
function loadoutHtml(): string {
  const owned = career.doctrine?.owned ?? [], worn = career.doctrine?.worn;
  if (!owned.length && !deptOpen(career, 'doctrine')) return '';
  if (!owned.length) return `<section class="loadout" aria-label="Doctrine"><b>Doctrine</b><span class="loadLine">None learnt yet: a doctrine is a way of fighting with a real price.</span><button data-menu="labDoctrine" class="small">See the doctrines</button></section>`;
  const chip = (id: DoctrineId | '', name: string) => `<button data-menu="loadWear" data-doc="${id}" class="small chip${(worn ?? '') === id ? ' on' : ''}" aria-pressed="${(worn ?? '') === id}">${esc(name)}</button>`;
  const D = worn ? DOCTRINES[worn] : null;
  return `<section class="loadout" aria-label="Doctrine for the next organ"><b>Doctrine</b><span class="chips">${chip('', 'None')}${owned.map((id) => chip(id, DOCTRINES[id].name)).join('')}</span>
      <span class="loadLine">${D ? `<i class="gain">${esc(D.gain)}</i> <i class="cost">${esc(D.cost)}</i>` : 'No doctrine: the immune system as it comes.'} <small>Fixed when an organ begins.</small></span>${owned.length < DOCTRINE_IDS.length ? '<button data-menu="labDoctrine" class="small quiet">More doctrines</button>' : ''}</section>`;
}
/** Is there an upgrade the career can afford now? (A dot on the Menu and Shop buttons says so.) */
const canBuy = () => (Object.keys(UPGRADES) as UpgradeId[]).some((id) => buyCheck(career, id).ok);
/** The shop's rewards: stars and what they unlock, contracts on offer, and the organ mastery perks. */
function rewardsHtml(): string {
  const stars = starsOf(career), k = career.contracts?.list ?? [];
  return `<h3>Stars <small>${stars} ★ of ${LEVELS.length * 3}</small></h3><p class="sub">One star for clearing an organ, two with 60% of its health left, three at full health (a win at full health also pays a flawless bonus, every time). Rewards unlock for good as stars add up.</p>
    <ul>${STAR_REWARDS.map((r) => `<li class="${stars >= r.stars ? 'got' : ''}"><span><b>${r.stars} ★</b><small>${esc(r.text)}</small></span><em>${stars >= r.stars ? 'Unlocked' : `${r.stars - stars} to go`}</em></li>`).join('')}</ul>
    <h3>Contracts</h3><p class="sub">Replay a cleared organ a certain way for extra gold. A met contract pays on the win and a new one takes its place.</p>
    <ul>${k.length ? k.map((x) => `<li><span><b>${esc(organTitle(x.organ))}</b><small>${esc(contractText(x))}</small></span><em>+${x.gold} gold</em></li>`).join('') : '<li><span><small>Clear an organ to be offered contracts.</small></span></li>'}</ul>
    <h3>Organ mastery</h3><p class="sub">Earn all three of an organ's seals (see the Anatomy Atlas) and its perk works on every organ, for good.</p>
    <ul>${LEVELS.map((L) => { const live = liveSeals(), m = masteredOrgan(live, L.id), n = (live[L.id] ?? []).length; return `<li class="${m ? 'got' : ''}"><span><b>${esc(L.organ)}</b><small>${esc(MASTERY_PERKS[L.id] ?? '')}</small></span><em>${m ? 'Mastered' : `${Math.min(n, 3)} of 3 seals`}</em></li>`; }).join('')}</ul>`;
}
/** Put the worn cosmetics on the map. */
function applyLook() {
  const on = (slot: CosmeticSlot) => { const id = career.cosmetics?.[slot]; return id && ownsCosmetic(career, id) ? id : undefined; };
  setLook({ vessel: on('vessel'), aura: on('aura'), paper: on('paper') });
}

/** The shelf's small inked pictures (24 × 24, drawn in the page's ink). */
const SHELF_ICON: Record<string, string> = {
  atlas: '<path d="M4 5 Q12 3 12 6 Q12 3 20 5 V19 Q12 17 12 20 Q12 17 4 19 Z"/><path d="M12 6 V20"/><path d="M7 10 Q9 8 10 11 Q8 14 7 10 Z" class="fill"/>',
  shop: '<path d="M9 3 H15 M10 3 V9 L5 18 Q4 21 7 21 H17 Q20 21 19 18 L14 9 V3"/><path d="M7 15 H17 L18.5 18 Q19 20 17 20 H7 Q5 20 5.5 18 Z" class="fill"/>',
  guide: '<circle cx="10" cy="10" r="6"/><path d="M14.5 14.5 L20 20"/><circle cx="10" cy="10" r="2.6" class="fill"/><path d="M10 6.2 V5 M13.8 10 H15 M10 13.8 V15 M6.2 10 H5"/>',
  creator: '<path d="M6 3 H15 L19 7 V21 H6 Z"/><path d="M15 3 V7 H19"/><path d="M9 11 H16 M9 14 H16 M9 17 H13"/><circle cx="16.5" cy="17.5" r="2.5" class="fill"/>',
  infect: '<path d="M3 7 H21 V18 H3 Z"/><path d="M3 7 L12 13 L21 7"/><circle cx="18" cy="17" r="3" class="fill"/><path d="M18 13 V12 M22 17 H23 M18 21 V22 M14 17 H13"/>',
  stats: '<path d="M4 20 H20"/><path d="M6 20 V13 H9 V20 M11 20 V8 H14 V20 M16 20 V11 H19 V20" class="fill"/><path d="M5 10 L10 6 L14 8 L20 4"/>',
  settings: '<circle cx="12" cy="12" r="3.2" class="fill"/><path d="M12 3 V6 M12 18 V21 M3 12 H6 M18 12 H21 M5.6 5.6 L7.8 7.8 M16.2 16.2 L18.4 18.4 M5.6 18.4 L7.8 16.2 M16.2 7.8 L18.4 5.6"/><circle cx="12" cy="12" r="6.2"/>',
  howto: '<path d="M5 4 H19 V20 H5 Z"/><path d="M9.5 9 Q9.5 6.5 12 6.5 Q14.5 6.5 14.5 9 Q14.5 11 12 12 V14"/><circle cx="12" cy="17" r="1.1" class="fill"/>',
};
const SHELF_SHORT: Record<string, string> = { shop: 'Lab', guide: 'Guide', creator: 'Challenge', infect: 'Infect', stats: 'Stats', howto: 'Help' };
const shelfIcon = (k: string) => `<svg viewBox="0 0 24 24" aria-hidden="true" class="shelfIco">${SHELF_ICON[k]}</svg>`;

/** The title screen: the book's title, a Continue card for a game under way, the two great choices (Defend,
 *  Infect), and the shelf of everything else. The living plate behind it is titleScene.ts. */
function titleScreenHtml(run: RunSave | null, runLine: string, lead: string, next: number, mm: ReturnType<typeof menuModes>): string {
  const cleared = career.cleared.filter(Boolean).length;
  // the game in front of the player: the organ under way, else the next organ to clear
  let cont = '';
  if (run || lead === 'next') {
    const level = run ? run.level : next, L = LEVELS[level];
    const hpLine = run && !run.stage ? `<span class="contHp" role="img" aria-label="${L.organ} health ${run.heartHp} of ${L.hp}"><i style="width:${Math.max(4, Math.min(100, Math.round((100 * run.heartHp) / L.hp)))}%"></i></span><span class="contNum">${run.heartHp}/${L.hp}</span>` : '';
    const what = run ? runLine : `next organ: ${esc(L.title)}`;
    cont = `<button ${run ? 'data-menu="continue"' : `data-menu="level" data-level="${next}"`} class="contCard">
      <span class="contPic"><img alt="" src="${organPic(level)}"></span><span class="contText"><b>Continue</b><small>${what}</small>
      <span class="contRow">${hpLine}<span class="contDiff">${esc(CONFIG.difficulty[career.difficulty].name)}</span></span>
      <span class="contProg" role="img" aria-label="${cleared} of ${LEVELS.length} organs cleared"><i style="width:${Math.round((100 * cleared) / LEVELS.length)}%"></i></span><small class="contProgText">${cleared} of ${LEVELS.length} organs cleared</small></span></button>`;
  }
  const infectOpen = mm.show.duels || mm.show.infect;
  // (each with a short name too, for a phone held sideways)
  const shelf = (k: string, menu: string, label: string, open = true, why = '', badge = false) =>
    `<button data-menu="${menu}" class="shelfBtn${badge ? ' badge' : ''}" ${open ? '' : `disabled title="${esc(why)}"`} aria-label="${esc(label)}${open ? '' : `: ${esc(why)}`}">${shelfIcon(k)}<span class="long">${esc(label)}</span><span class="short">${esc(SHELF_SHORT[k] ?? label)}</span></button>`;
  const coll = mm.show.collection, why = 'Play your first organ to open it';
  return `<div class="titleScreen">
    <header class="logo"><p class="logoKicker">An anatomy tower defence</p>
      <h1 class="logoTitle" aria-label="Defend the Heart"><span class="logoWord">Defend</span><span class="logoThe">the</span><span class="logoWord">Heart<svg viewBox="0 0 32 32" class="logoHeart" aria-hidden="true"><path d="M16 29 C4 20 2 12 6 7 C10 3 15 5 16 9 C17 5 22 3 26 7 C30 12 28 20 16 29Z"/></svg></span></h1>
      <p class="logoRule" aria-hidden="true"><span>❦</span></p></header>
    ${cont}
    <div class="choices">
      <button data-menu="play" class="choice defend${!cont ? ' lead' : ''}"><span class="choiceArt" aria-hidden="true"><img alt="" src="${unitIcon('white', 64)}"><img alt="" src="${nodeIcon('igm')}" class="second"></span><b>Defend</b><small>Protect the body from invading pathogens.</small></button>
      <button data-menu="infectHub" class="choice infect${infectOpen ? '' : ' closed'}"><span class="choiceArt" aria-hidden="true">${icon('virus', 52)}${icon('saureus', 44).replace('class="ico"', 'class="ico second"')}</span><b>Infect</b><small>${infectOpen ? 'Build an outbreak and overwhelm the immune system.' : `Build an outbreak. Opens once the heart's wave ${UNLOCK_WAVES.infect} is cleared.`}</small></button>
    </div>
    <nav class="shelf" aria-label="More">
      ${shelf('atlas', 'atlas', 'Atlas', coll, why)}${shelf('shop', 'shop', 'Research lab', true, '', canBuy())}${shelf('guide', 'guide', 'Field Guide', coll, why)}${shelf('creator', 'creator', 'Challenges', mm.show.creator, 'Clear the heart to open it')}${shelf('infect', 'infect', 'Infect a Friend', mm.show.infect, `Clear the heart's wave ${UNLOCK_WAVES.infect} to open it`)}${shelf('stats', 'stats', 'Stats & Replays', coll, why)}${shelf('settings', 'settings', 'Settings')}${shelf('howto', 'howto', 'How to play')}
    </nav>
    <p class="titleFoot">${cleared ? `${cleared} of ${LEVELS.length} organs defended` : `${LEVELS.length} organs to defend, from the heart to the eye`} · ${esc(CONFIG.difficulty[career.difficulty].name)}</p>
  </div>`;
}

function renderMenu() {
  if (!menuPage) return;
  const run = career.run, cleared = career.cleared.filter(Boolean).length;
  let h = '';
  if (menuPage.page === 'main' || menuPage.page === 'play') {
    // the way on is the highlighted button: the game in progress, else the next organ to clear, else endless
    const next = LEVELS.findIndex((_, i) => i < unlocked && !career.cleared[i]), open = endlessOpen(career);
    const lead = run ? 'continue' : next >= 0 && careerStarted() ? 'next' : open ? 'endless' : 'new';
    // a new player sees only what they can play: locked modes appear as they open, marked new until visited
    const mm = menuModes({ heartCleared: !!career.cleared[0], heartWaves: career.heartWaves, careerDone: open, started: careerStarted(), seen: career.seenModes ?? [], usedDuels: duelRecords.length > 0, usedCreator: false, usedInfect: infectSave.log.length > 0 });
    const isNew = (k: Mode) => (mm.fresh[k] ? ' <span class="newMode">new</span>' : '');
    const nb = (k: Mode) => (mm.fresh[k] ? ' isNew' : '');
    const runLine = run ? `${run.daily ? 'daily challenge · ' : run.rogue ? 'One Body, One Life · ' : ''}${esc(organTitle(run.level))} · ${run.stage ? `endless stage ${run.stage}, wave ${run.wave}` : `wave ${run.wave} of ${LEVELS[run.level].waves.length}`}` : '';
    if (menuPage.page === 'main' && !gameShown) {
      h = titleScreenHtml(run, runLine, lead, next, mm);
    } else if (menuPage.page === 'main') {
      // every way to play sits under Play; the main menu keeps the collection, the shop and the settings
      const playLine = run ? `continue: ${runLine}` : lead === 'next' ? `continue: ${esc(LEVELS[next].title)}` : lead === 'new' ? 'start your career, the tutorial and more' : `the career, ${open ? 'endless, ' : ''}the daily modes and duels`;
      const anyNew = playHasNew(mm.fresh);
      h = `<h2>Defend the Heart</h2><p class="kicker tagline">An anatomy tower defence</p>
      <p class="sub">${cleared ? `${cleared} of ${LEVELS.length} organs cleared` : `${LEVELS.length} organs to defend, from the heart to the eye`} · ${esc(CONFIG.difficulty[career.difficulty].name)}${career.patient && careerStarted() ? ` · patient: ${esc(PATIENTS[career.patient].short.toLowerCase())}` : ''}.</p>
      <div class="menuButtons">
        <button data-menu="play" class="primary${anyNew ? ' isNew' : ''}">Defend${anyNew ? ' <span class="newMode">new</span>' : ''}<small>${playLine}</small></button>
        <button data-menu="infectHub">Infect<small>${mm.show.duels || mm.show.infect ? 'duels and Infect a Friend' : `opens once the heart's wave ${UNLOCK_WAVES.infect} is cleared`}</small></button>
        <button data-menu="shop" class="${canBuy() ? 'badge' : ''}">Research Laboratory<small>${career.gold} gold · ${canBuy() ? 'research within your gold' : 'permanent research'}</small></button>
        ${mm.show.collection ? `<button data-menu="atlas">Anatomy Atlas<small>organ mastery: seals, goals and replays</small></button>
        <button data-menu="guide">Pathogen Field Guide<small>${progress.seen.length} of ${Object.keys(CONFIG.pathogens).length} kinds met</small></button>
        <button data-menu="stats">Stats<small>your career's totals and each organ's best</small></button>
        <button data-menu="replays">Replays<small>${replays.length ? `your last ${replays.length} game${replays.length === 1 ? '' : 's'}, to watch again` : 'every organ you play is recorded'}</small></button>` : ''}
        <button data-menu="howto">How to play<small>the whole game on one page</small></button>
        <button data-menu="settings">Settings<small>text size, motion, music, back up your career</small></button>
        ${gameShown && !s.rogue && !watching && !inAttack() && (s.phase === 'prep' || s.phase === 'combat') ? `<button data-menu="restartOrgan" class="danger">${practice ? 'End the practice' : 'Restart this organ'}<small>${practice ? 'back to your own game' : s.endless ? 'the endless run ends: it asks first' : 'from its first wave, with a fresh build'}</small></button>` : ''}
        ${gameShown ? `<button data-menu="mainMenu">Main menu<small>${career.run && !s.attack ? 'back to the title: Continue picks up right here' : 'back to the title'}</small></button><button data-menu="close">Back to the game</button>` : ''}
      </div>`;
    } else {
      h = `<h2>Defend</h2><p class="sub">${cleared ? `${cleared} of ${LEVELS.length} organs cleared` : 'Protect the body from invading pathogens.'}</p>
      <div class="menuButtons">
        ${run ? `<button data-menu="continue" class="primary">Continue<small>${runLine}</small></button>` : ''}
        ${!run && lead === 'next' ? `<button data-menu="level" data-level="${next}" class="primary">Continue<small>next organ: ${esc(LEVELS[next].title)}</small></button>` : ''}
        ${careerStarted() ? '' : `<button data-menu="new" ${lead === 'new' ? 'class="primary"' : ''}>Start playing<small>choose a difficulty</small></button>`}
        <button data-menu="organs">Organs<small>${unlocked} unlocked</small></button>
        ${mm.show.endless ? `<button data-menu="endless" class="${lead === 'endless' ? 'primary' : ''}${nb('endless')}">Endless${isNew('endless')}<small>organ after organ, ever bigger · your leaderboard</small></button>` : ''}
        ${!mm.show.daily ? '' : (() => { const d = dailyFor(today()), done = career.daily?.won === d.date; return `<button data-menu="daily" class="${nb('daily')}" ${dailyOpen() ? '' : 'disabled'}>Daily challenge${isNew('daily')}<small>${!dailyOpen() ? 'clear the heart first' : done ? `today's is won · streak ${career.daily!.streak}` : `today: the ${esc(organTitle(d.level).toLowerCase())} · ${esc(DAILY_MODS[d.mod].name)} · ${dailyGold(d.level, dailyStreak(career, d.date))} gold`}</small></button>`; })()}
        ${!mm.show.rogue ? '' : (() => { const r = liveRun(), best = career.rogueBoard?.[0]; return `<button data-menu="rogue" class="${nb('rogue')}" ${rogueOpen() ? '' : 'disabled'}>One Body, One Life${isNew('rogue')}<small>${!rogueOpen() ? 'clear the heart first' : r ? `a run under way: organ ${stepOf(r) + 1} of ${r.steps}, body ${r.body}%` : best ? `a roguelike run · best: ${best.won ? 'won' : `${best.steps} organs`}` : 'a roguelike run through one patient\'s body'}</small></button>`; })()}
        ${!mm.show.outbreak ? '' : (() => { const o = outbreakFor(today()), done = todaysOutbreak(), live = liveRun(); return `<button data-menu="outbreak" class="${nb('outbreak')}" ${rogueOpen() ? '' : 'disabled'}>Daily Outbreak${isNew('outbreak')}<small>${!rogueOpen() ? 'clear the heart first' : done ? `today's: ${done.grid} · streak ${outbreakStreak(career.outbreaks ?? [], today())}` : live?.outbreak === today() ? `under way: organ ${stepOf(live) + 1} of ${live.steps}` : `today: ${o.steps} organs in ${esc(PATIENTS[o.patient].short.toLowerCase())} · the same for everyone`}</small></button>`; })()}
        ${mm.show.creator ? `<button data-menu="creator" class="${nb('creator')}">Make a challenge${isNew('creator')}<small>an organ, a twist and a patient, to play or send as a link</small></button>` : ''}
        <button data-menu="tutorial">Tutorial<small>a guided first wave on the heart</small></button>
        <button data-menu="back">Back<small>to the main menu</small></button>
      </div>${mm.next ? `<p class="sub nextOpens">${esc(mm.next)}</p>` : ''}`;
    }
  } else if (menuPage.page === 'infectHub') {
    const mm = menuModes({ heartCleared: !!career.cleared[0], heartWaves: career.heartWaves, careerDone: endlessOpen(career), started: careerStarted(), seen: career.seenModes ?? [], usedDuels: duelRecords.length > 0, usedCreator: false, usedInfect: infectSave.log.length > 0 });
    const lock = (k: 'duels' | 'infect') => `opens once the heart's wave ${UNLOCK_WAVES[k]} is cleared`;
    h = `<h2 class="infectHead">Infect</h2><p class="sub">Build an outbreak and overwhelm the immune system.</p>
      <div class="menuButtons">
        <button data-menu="duels" class="${mm.show.duels ? 'primary' : 'locked'}" ${mm.show.duels ? '' : 'disabled'}>Duels${mm.fresh.duels ? ' <span class="newMode">new</span>' : ''}<small>${mm.show.duels ? 'play the infection or the defence, against the AI or a friend\'s code' : lock('duels')}</small></button>
        <button data-menu="infect" class="${mm.show.infect ? '' : 'locked'}" ${mm.show.infect ? '' : 'disabled'}>Infect a Friend${mm.fresh.infect ? ' <span class="newMode">new</span>' : ''}<small>${mm.show.infect ? 'send an outbreak as a link: their result comes back, with their revenge' : lock('infect')}</small></button>
        <button data-menu="back">Back<small>to the ${gameShown ? 'menu' : 'title'}</small></button>
      </div>`;
  } else if (menuPage.page === 'mastery') {
    h = `${masteryCardHtml(s, progress)}<p><button data-menu="close" class="primary">Close</button></p>`;
  } else if (menuPage.page === 'guide') {
    h = guideHtml(progress, defendersHtml(progress.forms, shown().nodes) + combosCollectionHtml() + featsHtml(progress.feats));
  } else if (menuPage.page === 'guideEntry') {
    h = guideEntryHtml(progress, menuPage.type);
  } else if (menuPage.page === 'atlas') {
    h = atlasHtml(progress, unlocked);
  } else if (menuPage.page === 'atlasOrgan') {
    h = atlasOrganHtml(progress, career, menuPage.level, unlocked);
  } else if (menuPage.page === 'howto') {
    h = howToPlayHtml();
  } else if (menuPage.page === 'patient') {
    const offer = career.patientOffer ?? [];
    h = `<h2>Choose your patient</h2><p class="sub">Every run is fought inside one patient, and their body changes the fight until the run ends. A harder patient pays more gold. Endless and the daily have no patient.</p>
      <div class="menuButtons patients">${offer.map((id) => { const P = PATIENTS[id]; return `<button data-menu="patientPick" data-id="${id}" ${id === 'adult' ? 'class="primary"' : ''}>${esc(P.name)}<small>${esc(P.text)} · gold ×${P.gold}</small></button>`; }).join('')}</div>
      <p><button data-menu="back">Not now</button></p>`;
  } else if (menuPage.page === 'lastTry') {
    h = `<h2>No tries left</h2><p>Your ${TRIES} tries at the ${esc(organTitle(menuPage.level).toLowerCase())} are used. Starting it again <b>ends your run</b>: back to the ${esc(organTitle(checkpointFor(menuPage.level)).toLowerCase())}, your checkpoint, which locks again with every organ after it, and the ${career.gold} gold you hold is lost. Your upgrades, stars and records are kept.</p>
      ${career.run && career.run.level === menuPage.level ? '<p class="sub">Your last try is saved: Continue it from Play on the main menu instead.</p>' : ''}
      <div class="menuButtons"><button data-menu="endRunYes" class="danger">End my run</button><button data-menu="back" class="primary">Back</button></div>`;
  } else if (menuPage.page === 'outbreak') {
    const o = outbreakFor(today()), done = todaysOutbreak(), live = liveRun(), hist = career.outbreaks ?? [];
    h = `<h2>Daily Outbreak</h2><p class="sub">One short run a day, the same for everyone: ${o.steps} organs in today's patient, two to choose between at each step, the body carrying its wounds, ending at the heart against ${esc(CONFIG.pathogens[CONFIG.finalBoss.type].name)}. One attempt a day, played with the standard research kit (your own research and doctrine do not count here). It pays more gold than an ordinary run, and its result is a grid to share.</p>
      <p><b>${esc(today())}</b> · ${esc(PATIENTS[o.patient].name)}: ${esc(PATIENTS[o.patient].text)}</p>
      ${done ? `<p class="outbreakGrid">${done.grid}</p><p>${done.won ? 'The body was saved.' : `${done.cleared} of ${done.of} organs · body ${done.body}%`} · streak ${outbreakStreak(hist, today())}</p>` : ''}
      ${menuPage.confirm && live ? `<p class="warn">This gives up your One Body, One Life run under way (organ ${stepOf(live) + 1} of ${live.steps}): it goes on your record as it stands.</p>` : ''}
      ${hist.length ? `<table class="board"><tr><th>Date</th><th>Result</th><th></th></tr>${hist.slice(0, 10).map((x) => `<tr><td>${esc(x.date)}</td><td class="outbreakCell">${x.grid}</td><td>${x.won ? '<b>Saved</b>' : `${x.cleared} of ${x.of}`} · body ${x.body}%</td></tr>`).join('')}</table>` : ''}
      <div class="menuButtons">${done ? '<button data-menu="outbreakShare" class="primary">Share today\'s result</button>' : live?.outbreak === today() ? '<button data-menu="rogueContinue" class="primary">Continue the outbreak</button>' : menuPage.confirm && live ? '<button data-menu="outbreakGo" data-confirm="1" class="primary danger">Give it up and start the outbreak</button>' : '<button data-menu="outbreakGo" class="primary">Start today\'s outbreak</button>'}<button data-menu="back">Back</button></div>`;
  } else if (menuPage.page === 'share') {
    h = `<h2>Share</h2><p class="sub">Copy this and paste it anywhere.</p><textarea class="shareText" readonly rows="6">${esc(menuPage.text)}</textarea><div class="menuButtons"><button data-menu="back">Back</button></div>`;
  } else if (menuPage.page === 'creator') {
    const opt = (v: string | number, label: string, on: boolean) => `<option value="${v}" ${on ? 'selected' : ''}>${esc(label)}</option>`;
    h = `<h2>Make a challenge</h2><p class="sub">Choose an organ, a difficulty, a twist and a patient; each new challenge shuffles the vessels the pathogens take. Play it yourself, or send its link: whoever opens it plays the very same challenge, with the same standard research kit (nobody's own research or doctrine counts). A custom challenge pays no gold and changes nothing in a career.</p>
      <div class="creator">
        <label>Organ <select data-draft="level">${LEVELS.map((L, i) => (i < unlocked ? opt(i, L.title, draft.level === i) : '')).join('')}</select></label>
        <label>Difficulty <select data-draft="mode">${DIFFICULTIES.map((d) => opt(d, CONFIG.difficulty[d].name, draft.mode === d)).join('')}</select></label>
        <label>Twist <select data-draft="mod">${CUSTOM_MODS.map((m) => opt(m, m === 'none' ? 'None' : DAILY_MODS[m].name, draft.mod === m)).join('')}</select></label>
        <label>Patient <select data-draft="patient">${PATIENT_IDS.map((pt) => opt(pt, PATIENTS[pt].name, draft.patient === pt)).join('')}</select></label>
      </div>
      <p class="hint">${draft.mod === 'none' ? 'No twist.' : esc(DAILY_MODS[draft.mod].text)} ${esc(PATIENTS[draft.patient].text)} <button data-menu="draftShuffle" class="link">Shuffle the vessels</button></p>
      <p><b>${esc(customName(draft))}</b></p>
      <div class="menuButtons"><button data-menu="draftPlay" class="primary">Play it</button><button data-menu="draftLink">Share its link</button><button data-menu="back">Back</button></div>`;
  } else if (menuPage.page === 'challenge') {
    const ch = challenge;
    if (!ch) h = '<h2>No challenge</h2><div class="menuButtons"><button data-menu="back" class="primary">Back</button></div>';
    else if (ch.kind === 'custom') h = `<h2>A challenge for you</h2><p class="sub">Someone sent you a custom challenge: the same organ, twist, patient and vessels they played, with the same standard research kit they had (your own research and doctrine do not count here). It pays no gold and changes nothing in your career.</p>
      <p><b>${esc(customName(ch.custom))}</b></p>${ch.vs ? `<p>They kept the ${esc(organTitle(ch.custom.level).toLowerCase())} at ${ch.vs.hp} of ${ch.vs.of}. Can you do better?</p>` : ''}
      <div class="menuButtons"><button data-menu="challengeYes" class="primary">Play it</button><button data-menu="challengeNo">Not now</button></div>`;
    else h = `<h2>A challenge for you</h2><p class="sub">Someone sent you their One Body, One Life run: the same patient, difficulty, route choices and reward cards they had. Your own research comes with you.</p>
      <p><b>${esc(PATIENTS[ch.patient].name)} · ${esc(CONFIG.difficulty[ch.difficulty].name)}</b></p>${ch.vs ? `<p>They ${ch.vs.won ? 'won it' : `cleared ${ch.vs.cleared} organ${ch.vs.cleared === 1 ? '' : 's'}`}, body ${ch.vs.body}%. Can you do better?</p>` : ''}
      ${!rogueOpen() ? '<p class="warn">One Body, One Life opens once the heart is cleared: the challenge waits here until then.</p>' : liveRun() ? '<p class="warn">Taking it on gives up your run under way: it goes on your record as it stands.</p>' : ''}
      <div class="menuButtons"><button data-menu="challengeYes" class="primary" ${rogueOpen() ? '' : 'disabled'}>Take it on</button><button data-menu="challengeNo">Not now</button></div>`;
  } else if (menuPage.page === 'duels') {
    h = duelsHtml(duelRecords, menuPage.bad ? 'The challenge link you opened could not be read: it may have been cut short.' : duelCodeError);
  } else if (menuPage.page === 'duelPick') {
    h = organPickerHtml(menuPage.for);
  } else if (menuPage.page === 'duelCode') {
    h = duelCodeOpen ? duelCodeHtml(duelCodeOpen.code, duelCodeOpen.vs) : '<h2>No challenge</h2><div class="menuButtons"><button data-menu="duels" class="primary">Duels</button></div>';
  } else if (menuPage.page === 'infect') {
    h = infectHtml(infectSave, infectRevenge, infectError);
  } else if (menuPage.page === 'infectOpen') {
    h = infectOpened ? infectOpenHtml(infectOpened, infectOwn) : infectBadHtml('There is no infection link open.');
  } else if (menuPage.page === 'infectBad') {
    h = infectBadHtml(menuPage.why);
  } else if (menuPage.page === 'infectReady') {
    h = infectReady ? infectReadyHtml(infectSave.name, infectText(), { friend: infectReady.thread.friend, outbreak: !!infectReady.outbreak, reply: infectReady.reply }) : infectBadHtml('There is no link ready to send.');
  } else if (menuPage.page === 'replays') {
    h = `<h2>Replays</h2><p class="sub">Every organ you play is recorded, from the moment it is on screen to its end; the last ${KEEP_REPLAYS} are kept here. Watch one again, jump to its highlights, or save it as a file to keep or send: a replay file opens here on any device.</p>
      ${replays.length ? `<table class="board"><tr><th>Game</th><th>Date</th><th>Result</th><th>Length</th><th></th></tr>${replays.map((r, i) => `<tr><td>${esc(r.title)}</td><td>${esc(r.date)}</td><td>${resultOf(r)}</td><td>${clock((r.end?.ticks ?? 0) - ((JSON.parse(r.start) as State).ticks ?? 0))}</td><td><button data-menu="watchReplay" data-i="${i}">Watch</button> <button data-menu="saveReplay" data-i="${i}">Save file</button></td></tr>`).join('')}</table>` : '<p>No replays yet: play an organ to the end.</p>'}
      <p><label class="fileBtn">Open a replay file <input type="file" id="replayFile" accept=".json,application/json"></label></p>
      <div class="menuButtons"><button data-menu="back">Back</button></div>`;
  } else if (menuPage.page === 'rogue') {
    const r = liveRun(), board = career.rogueBoard ?? [], RG = CONFIG.rogue;
    h = `<h2>One Body, One Life</h2><p class="sub">A run through one patient's body: ${RG.steps} organs, a choice of two at each step, each harder than the last, and a finale back at the heart against ${esc(CONFIG.pathogens[CONFIG.finalBoss.type].name)}. The body carries its wounds from organ to organ: each starts with the body's share of its health. After every organ won, choose a reward card (common, rare or legendary) that lasts the run. Lose an organ and the run is over: no retries, no restarts. Your research comes with you, and the doctrine you wear as each organ begins; gold is paid when the run ends.</p>${loadoutHtml()}
      ${board.length ? `<table class="board"><tr><th>#</th><th>Result</th><th>Patient</th><th>Body</th><th>Cards</th><th>Date</th></tr>${board.map((b, i) => `<tr><td>${i + 1}</td><td>${b.won ? '<b>Won</b>' : `${b.steps} organ${b.steps === 1 ? '' : 's'}`}</td><td>${esc(PATIENTS[b.patient].short)}</td><td>${b.body}%</td><td>${b.cards}</td><td>${esc(b.date)}</td></tr>`).join('')}</table>` : '<p>No runs yet.</p>'}
      <div class="menuButtons">${r ? `<button data-menu="rogueContinue" class="primary">Continue the run<small>organ ${stepOf(r) + 1} of ${r.steps} · body ${r.body}% · ${r.cards.length} card${r.cards.length === 1 ? '' : 's'}</small></button>` : ''}<button data-menu="rogueNew" ${r ? '' : 'class="primary"'}>${r ? 'Abandon it and start a new run' : 'Start a run'}</button><button data-menu="back">Back</button></div>`;
  } else if (menuPage.page === 'roguePatient') {
    const seed = career.rogueSeed ?? 1;
    const mode = runMode ?? career.difficulty;
    h = `<h2>Choose your patient</h2><p class="sub">The whole run is fought inside them. A harder patient, or a harder difficulty, pays more gold.</p>
      <p class="runModes">Difficulty: ${DIFFICULTIES.map((d) => `<button data-menu="runMode" data-mode="${d}" class="${d === mode ? 'on' : ''}" aria-pressed="${d === mode}">${esc(CONFIG.difficulty[d].name)}<small>gold ×${CONFIG.rogue.modeGold[d]}</small></button>`).join(' ')}</p>
      <div class="menuButtons">${patientChoices(seed).map((p) => `<button data-menu="roguePick" data-patient="${p}">${esc(PATIENTS[p].name)}<small>${esc(PATIENTS[p].text)}${PATIENTS[p].gold !== 1 ? ` · gold ×${PATIENTS[p].gold}` : ''}</small></button>`).join('')}<button data-menu="rogue">Back</button></div>`;
  } else if (menuPage.page === 'rogueRoute') {
    const r = liveRun();
    if (!r) h = '<h2>No run under way</h2><div class="menuButtons"><button data-menu="rogue" class="primary">One Body, One Life</button></div>';
    else if (r.offer?.length) h = `<h2>Choose a reward</h2><p class="sub">${esc(PATIENTS[r.patient].short)} · ${bodyBar(r)}</p><div class="runCards">${r.offer.map((id) => cardHtml(id, `data-menu="rogueCard" data-id="${id}"`)).join('')}</div><div class="menuButtons"><button data-menu="rogueCard">No card</button></div>`;
    else {
      const i = stepOf(r), ch = nextChoices(r);
      h = `<h2>${i === r.steps - 1 ? 'The finale' : `Organ ${i + 1} of ${r.steps}`}</h2><p class="sub">${esc(PATIENTS[r.patient].short)} · ${esc(CONFIG.difficulty[r.difficulty].name)} · ${bodyBar(r)}</p>
        ${r.outbreak ? `<p class="kicker">Daily Outbreak · ${esc(r.outbreak)}</p>` : ''}${r.vs ? `<p class="vs">${esc(vsLine(r))}</p>` : ''}
        ${r.path.length ? `<p class="runSoFar">So far: ${r.path.map((l) => esc(organTitle(l))).join(' → ')}</p>` : ''}
        ${r.cards.length ? `<div class="runCards small">${r.cards.map((id) => cardHtml(id, 'disabled')).join('')}</div>` : ''}
        <p>${ch.length > 1 ? 'Where does the infection go next? Choose an organ:' : `Back to the heart, against ${esc(CONFIG.pathogens[CONFIG.finalBoss.type].name)}.`}</p>
        <div class="menuButtons">${ch.map((l) => `<button data-menu="rogueGo" data-level="${l}" class="primary">${esc(LEVELS[l].title)}<small>${esc(LEVELS[l].tagline)} · starts at ${startHp(r, l)} of ${LEVELS[l].hp} health</small></button>`).join('')}<button data-menu="back">Later</button></div>`;
    }
  } else if (menuPage.page === 'daily') {
    const d = dailyFor(today()), done = career.daily?.won === d.date, streak = dailyStreak(career, d.date), M = DAILY_MODS[d.mod];
    h = `<h2>Daily challenge</h2><p class="kicker">${esc(d.date)}</p>
      <p>Today: <b>the ${esc(organTitle(d.level).toLowerCase())}</b>, the same for every player, with the same vessels and one twist.</p>
      <p class="notice"><b>${esc(M.name)}.</b> ${esc(M.text)}</p>
      <p class="sub">Played with the standard research kit, the same for everyone (your own research and doctrine do not count here), on ${d.mod === 'hard' ? 'Hard' : 'Normal'} whatever your career's difficulty. ${done ? `<b>Today's is won</b> (a streak of ${career.daily!.streak} day${career.daily!.streak === 1 ? '' : 's'}): play it again for fun, with no gold.` : `Win it for <b>${dailyGold(d.level, streak)} gold</b>, once a day${streak > 1 ? ` (a ${streak}-day streak adds ${Math.min(5, streak - 1) * 10}%)` : '; win on days in a row for up to 50% more'}.`} Losing costs nothing, and nothing else in your career changes: no stars, records or gold lost. A new challenge comes at midnight.</p>
      <div class="menuButtons"><button data-menu="playDaily" class="primary">Play the ${esc(organTitle(d.level).toLowerCase())}</button><button data-menu="back">Back</button></div>`;
  } else if (menuPage.page === 'stats') {
    h = careerStatsHtml(career);
  } else if (menuPage.page === 'telemetry') {
    h = telemetryHtml(telemetry, recording(), (id) => cardById(id)?.name ?? id);
    if (clearAsked) h = h.replace('data-menu="clearTelemetry">Clear', 'data-menu="clearTelemetry" class="danger">Clear: press again to confirm');
  } else if (menuPage.page === 'settings') {
    h = settingsHtml(settings, keyWaiting);
  } else if (menuPage.page === 'backup') {
    h = `<h2>Back up or restore</h2>
      <p class="sub">Your career (organs cleared, gold, upgrades, endless runs, the game in progress) and your permanent progress (organ seals, the Field Guide, Careful use) are kept in this browser only. Copy this code somewhere safe, or to another device, to bring it back there.</p>
      <textarea id="exportCode" class="code" readonly rows="4" aria-label="Your career as a code">${esc(exportBackup(career, progress))}</textarea>
      <div class="menuButtons"><button data-menu="copyCode" class="primary">Copy the code</button><button data-menu="saveFile">Save to a file</button></div>
      <h3>Restore</h3><p class="sub">Paste a code here to replace this career with it.</p>
      <textarea id="importCode" class="code" rows="4" placeholder="DTH1.…" aria-label="A career code to restore"></textarea>
      <div class="menuButtons"><button data-menu="importCode">Restore from this code</button><button data-menu="loadFile">Load from a file</button><button data-menu="settings">Back</button></div>
      <input type="file" id="importFile" accept=".txt,text/plain" hidden>`;
  } else if (menuPage.page === 'importConfirm') {
    const c = pendingImport ?? career, n = c.cleared.filter(Boolean).length;
    h = `<h2>Replace your career?</h2><p>The code holds a career on <b>${esc(CONFIG.difficulty[c.difficulty].name)}</b>: ${n} of ${LEVELS.length} organs cleared, ${c.gold} gold${c.run ? `, a game in progress on the ${esc(organTitle(c.run.level).toLowerCase())}` : ''}.</p>
      <p>This career (${cleared} cleared, ${career.gold} gold) will be replaced. Back it up first if you might want it again.</p>
      <div class="menuButtons"><button data-menu="importYes" class="primary danger">Replace it</button><button data-menu="backup">Keep my career</button></div>`;
  } else if (menuPage.page === 'organs') {
    h = `<h2>Organs</h2><p class="sub">Clear an organ to unlock the next. Cleared organs can be replayed.</p>
      ${bodyMapSvg(career, unlocked)}${loadoutHtml()}
      <div class="menuButtons">${LEVELS.map((l, i) => `<button data-menu="level" data-level="${i}" ${i < unlocked ? '' : 'disabled'}>${i + 1}. ${esc(organTitle(i))}${career.cleared[i] ? ` <span class="stars">${'★'.repeat(organStars(career, i))}${'☆'.repeat(3 - organStars(career, i))}</span>` : ''}<small>${i >= unlocked ? 'locked' : career.cleared[i] ? `cleared · best ${career.best[i]}/${l.hp}${(career.fewest?.[i] ?? -1) >= 0 ? ` · fewest leaks ${career.fewest![i]}` : ''}` : esc(l.tagline)}</small></button>${career.cleared[i] && challengeModes(career).length ? `<div class="challenge">${challengeModes(career).map((d) => { const done = !!career.challenge?.[d]?.[i]; return `<button data-menu="levelMode" data-level="${i}" data-mode="${d}" class="small">Replay on ${esc(CONFIG.difficulty[d].name)}<small>${done ? 'won' : `first win pays ${Math.round(goldFor(i, 0, true, 'normal') * (CHALLENGE_GOLD[d] ?? 1))} gold or more`}</small></button>`; }).join('')}</div>` : ''}`).join('')}</div>
      <p class="sub">★ one for clearing an organ, two with 60% of its health left, three at full health. Stars unlock rewards, listed under Honours in the Research Laboratory.</p>
      <p><button data-menu="back">Back</button></p>`;
  } else if (menuPage.page === 'endless') {
    const E = CONFIG.endless, board = career.endless[career.difficulty] ?? [], open = endlessOpen(career);
    h = `<h2>Endless</h2><p class="sub">Organ after organ, from the heart and round again, each one a stage. Every stage cleared, the vessels wind longer, every ${E.sitesEvery} stages each vessel gets another build site, pathogens come tougher and more of them, and bosses turn up at random, more as you go. Each organ starts at full health. ${Math.round(E.goldPerWave * CONFIG.difficulty[career.difficulty].gold)} gold for every wave survived.</p>
      <section class="card"><h3>Your best · ${esc(CONFIG.difficulty[career.difficulty].name)} <span class="count">${board.length ? `${board[0].stages} stage${board[0].stages === 1 ? '' : 's'}` : 'no runs yet'}</span></h3>
        ${board.length ? `<ol class="board">${board.map((r, k) => `<li><b>${r.stages}</b> stage${r.stages === 1 ? '' : 's'}${r.waves ? `, ${r.waves} wave${r.waves === 1 ? '' : 's'} into the next` : ''} <small>${esc(r.date)}</small>${k === 0 ? ' <span class="bossTag">BEST</span>' : ''}</li>`).join('')}</ol>` : ''}</section>
      ${open ? loadoutHtml() : ''}<div class="menuButtons"><button data-menu="playEndless" class="primary" ${open ? '' : 'disabled'}>${open ? 'Start an endless run' : 'Complete the career first'}</button><button data-menu="back">Back</button></div>`;
  } else if (menuPage.page === 'feedback') {
    const pick = menuPage.rating;
    h = `<h2>How is it going?</h2><p class="sub">A quick word on how the game feels helps make it better. It is kept with your play data in this browser and never sent: copy it from Play data to send it on.</p>
      <div class="menuButtons ratings">${RATINGS.map((r) => `<button data-menu="fbRate" data-rating="${r.id}" class="${pick === r.id ? 'primary' : ''}" aria-pressed="${pick === r.id}">${esc(r.label)}</button>`).join('')}</div>
      <label class="sub" for="fbText">Anything to add? What was confusing, too hard, or the most fun?</label>
      <textarea id="fbText" maxlength="${FEEDBACK_CHARS}" rows="4">${esc(fbDraft)}</textarea>
      <div class="menuButtons"><button data-menu="fbSave" class="primary" ${pick ? '' : 'disabled'}>Save${pick ? '' : '<small>choose one above first</small>'}</button><button data-menu="back">Not now</button></div>`;
  } else if (menuPage.page === 'shop') {
    refreshContracts(career);
    h = labHtml(labCtx(), lab);
  } else if (menuPage.page === 'abandon') {
    h = `<h2>End this endless run?</h2><p>You are on stage ${s.stage}, the ${esc(organTitle(s.level).toLowerCase())}, with ${s.stage - 1} stage${s.stage === 2 ? '' : 's'} cleared. Ending it puts it on your leaderboard and starts a new run from the heart.</p>
      <div class="menuButtons"><button data-menu="abandonYes" class="primary danger">End it and start again</button><button data-menu="close">Carry on</button></div>`;
  } else if (menuPage.page === 'difficulty') {
    h = `<h2>Choose a difficulty</h2><p class="sub">It stays for the whole career, so choose with care. Once you have cleared an organ you can replay it on a harder difficulty from the Organs page, for extra gold.</p>
      <div class="menuButtons">${DIFFICULTIES.map((d) => `<button data-menu="newMode" data-mode="${d}" ${d === 'normal' ? 'class="primary"' : ''}>${esc(CONFIG.difficulty[d].name)}<small>${esc(CONFIG.difficulty[d].blurb)}</small></button>`).join('')}<button data-menu="back">Back</button></div>`;
  } else {
    const L = levelDef(s), same = menuPage.level === s.level && !menuPage.endless && !s.endless && !s.rogue;
    // what leaving ends: an endless run (it goes on the board), or this organ's game
    const ends = s.rogue && liveRun()?.playing ? `This ends your One Body, One Life run: an organ left is an organ lost (it goes on your record).`
      : !s.endless ? `This ends your ${esc(organTitle(s.level).toLowerCase())} run (wave ${s.wave}).`
      : s.phase === 'defeat' ? 'Your endless run is over (it is on your leaderboard).'
      : s.phase === 'victory' ? `This ends your endless run after stage ${s.stage}; it goes on your leaderboard.`
      : `This ends your endless run on stage ${s.stage} (${s.stage - 1} cleared); it goes on your leaderboard.`;
    if (menuPage.custom) h = `<h2>Leave the ${esc(L.organ.toLowerCase())}?</h2><p>${ends}</p>
      <div class="menuButtons"><button data-menu="switchCustom" class="primary">Play the custom challenge</button><button data-menu="close">Stay</button></div>`;
    else if (menuPage.daily) h = `<h2>Leave the ${esc(L.organ.toLowerCase())}?</h2><p>${ends}</p>
      <div class="menuButtons"><button data-menu="switchDaily" class="primary">Play the daily challenge</button><button data-menu="close">Stay</button></div>`;
    else if (menuPage.endless) h = `<h2>Leave the ${esc(L.organ.toLowerCase())}?</h2><p>${ends}</p>
      <div class="menuButtons"><button data-menu="switchEndless" class="primary">Start an endless run</button><button data-menu="close">Stay</button></div>`;
    else h = same
      ? `<h2>Start the ${esc(L.organ.toLowerCase())} again?</h2><p>This ends your run at wave ${s.wave}.</p>
      <div class="menuButtons"><button data-menu="switchYes" data-level="${menuPage.level}">Start again from wave 1</button><button data-menu="close" class="primary">Carry on at wave ${s.wave}</button></div>`
      : `<h2>Leave the ${esc(L.organ.toLowerCase())}?</h2><p>${ends}</p>
      <div class="menuButtons"><button data-menu="switchYes" data-level="${menuPage.level}" class="primary">Play ${esc(LEVELS[menuPage.level].title)}</button><button data-menu="close">Stay</button></div>`;
  }
  menuEl.innerHTML = !gameShown && menuPage.page === 'main' ? forTouch(h) : `<div class="plate">${forTouch(h)}</div>`;
  menuEl.hidden = false;
  const back = (focusNext ? menuEl.querySelector(focusNext) : menuFocus ? menuEl.querySelector(`[data-menu="${menuFocus}"]:not([disabled])`) : null) as HTMLButtonElement | null;
  menuFocus = null; focusNext = null;
  (back ?? menuEl.querySelector('button:not([disabled])') as HTMLButtonElement | null)?.focus({ preventScroll: true });
}
/** Has the player got a game in front of them (so "Back to the game" makes sense)? */
let gameShown = false;
/** The game left for the main menu by its Main menu button, so Continue picks it up as it was (mid-wave too). */
let heldGame: State | null = null;
/** Pause or resume the wave. Between waves nothing moves, so there is nothing to pause (the button is off then). */
function togglePause() {
  if (watching) { watching.paused = !watching.paused; lastSig = ''; return; }
  if (s.phase !== 'combat') { s.paused = false; return; }
  s.paused = !s.paused; lastSig = '';
  setHtml($('btnPause'), pauseHtml(s.paused)); // at once, not on the next frame
}

// ── Info: everything worth reading but not needed to play, in a drawer the player opens and closes ──
function setInfo(open: boolean) {
  infoEl.hidden = !open; document.body.classList.toggle('info-open', open);
  panel.querySelector('[data-act=info]')?.setAttribute('aria-expanded', String(open));
  if (open) (infoEl.querySelector('.x') as HTMLButtonElement | null)?.focus({ preventScroll: true });
}
$('infoClose').addEventListener('click', () => setInfo(false));
infoEl.addEventListener('click', (e) => { if (e.target === infoEl) setInfo(false); });
function onAct(e: MouseEvent) {
  if (watching) { replayAct(e); return; }
  if (menuPage) return; // the menu is on top of the game
  const el = (e.target as HTMLElement).closest('[data-act]') as HTMLButtonElement | null;
  if (!el || el.disabled) return;
  const a = el.dataset.act;
  if (a === 'attackReplan') { replan(); return; }
  if (a === 'attackNewMatch') { const m = match; replan(); if (adraft) match = freshMatch(adraft.level, newSeed(), m?.defence, m?.code); lastSig = ''; return; }
  if (a === 'attackOrgans') { replan(); openMenu({ page: 'duelPick', for: 'attack' }); return; }
  if (a === 'duelsPage') { if (inAttack()) settleAttack(); openMenu({ page: 'duels' }); return; }
  if (a === 'duelShare') { shareDuel(); return; }
  if (a === 'duelRematch') { rematchDefend(); return; }
  if (a === 'infectRevenge' || a === 'infectReply') { infectEndAct(a); return; }
  if (a === 'defenceShare') { shareDefence(); return; }
  if (a === 'reinforce' && inAttack()) {
    const t = el.dataset.type as PathogenType, v = (el.dataset.vessel as VesselId | undefined) ?? aim ?? attackVessels(s.level)[0].id;
    if (act(s, 'reinforce', t, v)) { sfx.coin(); lastSig = ''; } else toast(reinforceCheck(s, t, v).reason);
    return;
  }
  if (a === 'ability') { useAbilityUi(el.dataset.ability as Ability); return; }
  if (inAttack() && a !== 'info' && a !== 'watchLast') return;
  if (a === 'info') { setInfo(infoEl.hidden); return; }
  if (infoEl.contains(el) && a !== 'borrow') setInfo(false);
  if (a === 'site') openSite(el.dataset.site!);
  if (a === 'start') { if (act(s, 'start')) { closeSite(); lastSig = ''; } }
  if (a === 'restart') restart();
  if (a === 'level') playLevel(Number(el.dataset.level));
  if (a === 'shop') openLab();
  if (a === 'mastery') openMenu({ page: 'mastery' });
  if (a === 'borrow') borrow(el.dataset.target as BacteriumType);
  if (a === 'card') {
    const id = el.dataset.card || null;
    if (act(s, 'card', id)) {
      const c = id ? cardById(id) : null; toast(c ? `Research: ${c.name}. ${c.text}` : 'No research this time.'); if (c) sfx.levelUp(); career.run = snapshot(s); saveNow(); lastSig = '';
      if (c && recording()) { recordCard(telemetry, c.id); saveTelemetryNow(); }
    }
  }
  if (a === 'chall') {
    if (act(s, 'challenge', el.dataset.c as ChallengeId)) { career.run = snapshot(s); saveNow(); lastSig = ''; }
    else toast(challengeCheck(s).reason);
  }
  if (a === 'nextStage') nextStage();
  if (a === 'rogueRoute') openMenu({ page: 'rogueRoute' });
  if (a === 'rogueNew') newRogueRun();
  if (a === 'outbreakPage') openMenu({ page: 'outbreak' });
  if (a === 'fever') { raiseFever(); return; }
  if (a === 'abx') { view.abxDrug = (el.dataset.drug as Drug) ?? 'vanco'; startTarget('abx'); }
  if (a === 'pickCell' && el.classList.contains('off')) { const u = el.dataset.u as Unit; toast(s.phase === 'combat' ? deployCheck(u).reason : 'Send cells during a wave.'); return; }
  if (a === 'send' || a === 'pickCell') { const u = el.dataset.u as Unit; if (view.target === u) cancelTarget(); else startTarget(u); }
  if (a === 'targetV') commitTarget(el.dataset.v as VesselId);
  if (a === 'cancelTarget') cancelTarget();
  if (a === 'abxProfile') { progress.abxProfile = el.dataset.p === 'burst' && progress.stewardship ? 'burst' : 'standard'; saveProgressNow(); lastSig = ''; }
}
panel.addEventListener('click', onAct);
// planning on the map: the panel's plan buttons (launch, open a group's vessel, remove a group, mutations, share)
panel.addEventListener('click', (e) => {
  if (!planning()) return;
  const m = (e.target as HTMLElement).closest('[data-menu]') as HTMLButtonElement | null;
  if (!m || m.disabled) return;
  if (m.dataset.menu === 'duels') { openMenu({ page: 'duels' }); return; }
  if (m.dataset.menu === 'duelFor') { openMenu({ page: 'duelPick', for: m.dataset.for as PickFor }); return; }
  attackMenu(m.dataset.menu!, m);
});
// attacking: the vessel squads go up, chosen from the panel
panel.addEventListener('change', (e) => {
  const el = e.target as HTMLSelectElement;
  if (el.dataset.act === 'aim' && inAttack()) { aim = el.value; lastSig = ''; }
});
// the planner's pickers (in the vessel pop-up while planning on the map): a group's pathogen and its vessel
popover.addEventListener('change', (e) => {
  const el = e.target as HTMLSelectElement;
  const i = Number(el.dataset.i), g = adraft?.groups[i];
  if (!planVessel || !g || !adraft) return;
  if (el.dataset.ag === 'vessel') g.vessel = el.value;
  else if (el.dataset.ag === 'delay') g.delay = Math.max(0, Math.min(ATTACK.maxDelay, Number(el.value) || 0));
  planChanged();
  (popover.querySelector(`[data-ag="${el.dataset.ag}"][data-i="${i}"]`) as HTMLElement | null)?.focus({ preventScroll: true });
});
// dragging a group's send slider: the plan, its times and the map's ghosts follow at once; the pop-up is redrawn on release
popover.addEventListener('input', (e) => {
  const el = e.target as HTMLInputElement;
  const i = Number(el.dataset.i), g = adraft?.groups[i];
  if (el.dataset.ag !== 'delay' || !planVessel || !g || !adraft) return;
  g.delay = Math.max(0, Math.min(ATTACK.maxDelay, Number(el.value) || 0)); lastSig = '';
  const row = el.closest('.agroup'), set = row?.querySelector('.agSet'), arr = row?.querySelector('.agArr');
  if (set) set.textContent = `${g.delay} s`;
  if (arr) arr.textContent = `${Math.round(arrivalOf(adraft.level, g))} s`;
});
cellBar.addEventListener('click', onAct);
cellSqs.addEventListener('mouseover', hoverCell); cellSqs.addEventListener('focusin', hoverCell);
cellSqs.addEventListener('mouseleave', () => { cellHover = null; showCellInfo(); }); cellSqs.addEventListener('focusout', () => { cellHover = null; showCellInfo(); });

// ── Choosing a vessel for a cell or the local antibiotic. Map taps, the panel's vessel buttons and the
// route keys pick one; Cancel or Escape leaves without spending anything. ──
/** Pick a cell (or the antibiotic) to send with the next vessel. `byKey`: picked with its key, which picks that cell
 *  even with none waiting (it says so), so the vessel key that follows never sends some other cell in its place. */
function startTarget(kind: 'abx' | Unit, byKey = false) {
  const why = (kind === 'abx' ? abxCheck(s) : deployCheck(kind)).reason;
  const keep = byKey && kind !== 'abx' && s.phase === 'combat' && !s.paused && unitAllowed(s, kind);
  if (why && !keep) { toast(why); return; }
  if (why) toast(why);
  view.target = kind; closeInspect(); lastSig = '';
}
function cancelTarget() { view.target = null; lastSig = ''; }
function commitTarget(v: VesselId) {
  const kind = view.target;
  if (!kind) return;
  if (kind !== 'abx') { if (sendWith(kind, v)) startHold(kind, v); }
  else {
    const chk = abxCheck(s, v);
    if (!chk.ok) { toast(chk.reason); view.target = null; lastSig = ''; return; }
    const profile = progress.stewardship ? progress.abxProfile : 'standard', drug = view.abxDrug ?? 'vanco', cost = abxCost(s);
    act(s, 'abx', v, profile, drug); sfx.cancel();
    toast(`${CONFIG.antibiotic.drugs[drug].name} in the ${vesselName(v).toLowerCase()}: ${CONFIG.antibiotic[profile].duration} s (−${cost} energy).`);
  }
  view.target = null; lastSig = '';
}
/** What each cell does, in a line. */
const UNIT_BLURB: Record<Unit, string> = {
  white: 'Walks out from the organ, stopping to fight everything it touches, until it dies or leaves the map.',
  neutrophil: `Engulfs the first bacterium it meets and dies doing it (a boss loses ${Math.round(CONFIG.cells.neutrophil.bossShare * 100)}% of its health; TB's waxy wall halves it). It passes viruses by.`,
  basophil: `Clings to the first pathogen it meets: from then on everything does it ×${CONFIG.cells.basophil.factor} damage. Best on a boss.`,
  lymphocyte: `Kills the first ${CONFIG.cells.lymphocyte.kills} viruses it meets, then dies. It passes bacteria by; a boss virus loses ${Math.round(CONFIG.cells.lymphocyte.bossShare * 100)}% of its health.`,
  mast: `Bursts at the first pathogen it meets: ${CONFIG.mastCell.damage} damage to every pathogen close by.`,
};
/** The vessel list shown while choosing a vessel, with what each would cost. */
function targetHtml(): string {
  if (s.phase !== 'combat' || !view.target) return '';
  if (view.target !== 'abx') {
    const u = view.target;
    const rows = map.VESSEL_IDS.map((v, i) => `<button data-act="targetV" data-v="${v}">${esc(vesselName(v))}<small>${view.touch ? 'send here' : `key ${ROUTE_KEYS[i].toUpperCase()}`}</small></button>`).join('');
    return `<section class="card targeting"><h3>${esc(unitName(u))}: choose a vessel</h3><p class="hint small">${s.stock[u] ? `${s.stock[u]} waiting.` : `None waiting: one is bought for ${unitPrice(s, u)} energy as it goes.`} ${esc(UNIT_BLURB[u])} Or tap the vessel on the map.</p><div class="choice targets">${rows}</div><button data-act="cancelTarget">Cancel</button></section>`;
  }
  const A = CONFIG.antibiotic, P = A[progress.stewardship ? progress.abxProfile : 'standard'], D = A.drugs[view.abxDrug ?? 'vanco'], cost = abxCost(s);
  const head = `${D.name}: choose a vessel`;
  const info = `${cost} energy, ${P.now ? `${P.now} at once and then ` : ''}${P.dps} a second for ${P.duration} s to every ${D.gram === '+' ? 'thick-walled (Gram-positive)' : 'thin-walled (Gram-negative)'} bacterium in that vessel (${Math.round(D.other * 100)}% on the others), including any that enter while it lasts. Viruses and your own cells are untouched; a bacterial boss takes ${Math.round(A.bossFactor * 100)}%.`;
  const rows = map.VESSEL_IDS.map((v, i) => `<button data-act="targetV" data-v="${v}">${esc(vesselName(v))}<small>${cost} energy${view.touch ? '' : ` · key ${ROUTE_KEYS[i].toUpperCase()}`}</small></button>`).join('');
  return `<section class="card targeting"><h3>${esc(head)}</h3><p class="hint small">${esc(info)} Or tap the vessel on the map.</p><div class="choice targets">${rows}</div><button data-act="cancelTarget">Cancel (free)</button></section>`;
}
/** The two antibiotics during a wave (one dose a wave, either drug); the treatment choice between waves (Stewardship). */
/** This organ's bacteria that have grown resistant to antibiotics, in a line (empty if none have). */
function resistLine(): string {
  const bs = organBacteria(s.level).filter((b) => (s.perks.resistance?.[b] ?? 0) > 0);
  return bs.length ? `<p class="hint small resist"><b>Resistance:</b> ${bs.map((b) => `<i>${esc(CONFIG.pathogens[b].plural)}</i> ${Math.round(s.perks.resistance![b]! * 100)}%`).join(' · ')}: antibiotics do that much less to them.</p>` : '';
}
/** The end screen's note on infection the organ spread to its neighbours, or calmed. */
function spreadNote(): string {
  if (!lastSpread.length) return '';
  const up = lastSpread.filter((x) => x.now > x.was), down = lastSpread.filter((x) => x.now < x.was);
  const name = (o: string) => esc(LEVELS.find((L) => L.id === o)!.organ.toLowerCase());
  return `<p class="spreadNote">${up.length ? `<b>Infection spread</b> to the ${up.map((x) => `${name(x.organ)} (+${Math.round(x.now * 100)}%)`).join(', ')}: their pathogens are tougher now. ` : ''}${down.length ? `<b>Calmed:</b> the ${down.map((x) => name(x.organ)).join(', ')}, by a flawless clear.` : ''}</p>`;
}
/** The end screen's note on resistance the organ bred or let fade. */
function resistNote(): string {
  if (!lastResistance.length) return '';
  const up = lastResistance.filter((r) => r.now > r.was), down = lastResistance.filter((r) => r.now < r.was);
  const name = (b: BacteriumType) => `<i>${esc(CONFIG.pathogens[b].plural)}</i>`;
  return `<p class="resistNote">${up.length ? `<b>Resistance grew:</b> ${up.map((r) => `${name(r.species)} ${Math.round(r.now * 100)}%`).join(', ')}. Every organ you dose a bacterium in, it grows harder to treat. ` : ''}${down.length ? `<b>Resistance fell:</b> ${down.map((r) => `${name(r.species)} ${Math.round(r.now * 100)}%`).join(', ')}, left untreated.` : ''}</p>`;
}
function abxHtml(): string {
  if (!abxAvailable(s)) return '';
  const A = CONFIG.antibiotic, prof = progress.stewardship ? progress.abxProfile : 'standard', cost = abxCost(s);
  if (s.phase === 'prep') return progress.stewardship ? `<section class="card abx"><h3>Antibiotic treatment</h3>${resistLine()}<div class="choice3 two"><button data-act="abxProfile" data-p="standard" aria-pressed="${prof === 'standard'}" class="${prof === 'standard' ? 'on' : ''}">Standard<small>${A.standard.dps}/s for ${A.standard.duration} s: a stream of arrivals</small></button><button data-act="abxProfile" data-p="burst" aria-pressed="${prof === 'burst'}" class="${prof === 'burst' ? 'on' : ''}">Burst<small>${A.burst.now} at once, then ${A.burst.dps}/s for ${A.burst.duration} s: a group in place</small></button></div></section>` : '';
  if (s.phase !== 'combat') return '';
  const chk = abxCheck(s);
  return `<section class="card abx"><h3>Antibiotics <span class="count">${cost} energy · ${s.abxUsed >= A.perWave ? 'used' : '1 dose'}</span></h3>
    ${resistLine()}
    ${s.abx ? `<p class="notice abxOn">${esc(A.drugs[s.abx.drug].name)} in the ${esc(vesselName(s.abx.route).toLowerCase())}: ${Math.ceil(s.abx.t)} s left.</p>` : ''}
    <div class="choice3 two">${DRUGS.map((d) => `<button data-act="abx" data-drug="${d}" class="abxBtn" ${chk.ok ? '' : 'disabled'} title="${esc(chk.reason || A.drugs[d].blurb)}">${esc(A.drugs[d].name)}<small>for ${A.drugs[d].gram === '+' ? 'thick-walled (Gram+)' : 'thin-walled (Gram−)'} bacteria</small></button>`).join('')}</div></section>`;
}
/** Endless: what the infection has adapted to so far in this run, and by how much. */
function adaptHtml(): string {
  if (!s.endless) return '';
  const kinds: Adapter[] = [...NODE_TYPES, 'cell'], got = kinds.map((k) => [k, adaptation(s, k)] as const).filter(([, a]) => a > 0);
  if (!got.length) return '';
  const name = (k: Adapter) => (k === 'cell' ? 'your cells' : CONFIG.nodes[k].short);
  return `<p class="notice adapt"><b>The infection is adapting</b> to what has been killing it: it shrugs off ${got.map(([k, a]) => `${Math.round(a * 100)}% of ${esc(name(k))}`).join(', ')}. Vary your defence and it forgets.</p>`;
}
/** Fever, once an organ during a wave: what it does, its price in health, and the key. */
function feverHtml(): string {
  if (s.phase !== 'combat' || tut || !feverShown()) return ''; // (not in the tutorial's wave: it costs health, and comes with a note later)
  const chk = feverCheck(s), F = CONFIG.fever;
  return `<section class="card fever"><h3>Fever <span class="count">${s.feverT > 0 ? `${Math.ceil(s.feverT)} s left` : s.feverUsed ? 'used' : `−${feverCost(s)} health`}</span></h3>
    <button data-act="fever" class="feverBtn" ${chk.ok ? '' : 'disabled'} title="${esc(chk.reason)}">Raise a fever <kbd>${keyLabel(settings.keys.fever)}</kbd><small>${F.dur} s: every pathogen slows to ${Math.round(F.slow * 100)}% and burns; once an organ</small></button></section>`;
}
/** Raise the fever, if it can be. */
function raiseFever() {
  if (!feverShown()) return; // (not yet opened on a first heart)
  const chk = feverCheck(s);
  if (!chk.ok) { toast(chk.reason); return; }
  act(s, 'fever'); sfx.burst(); lastSig = '';
  toast(`Fever: for ${CONFIG.fever.dur} s every pathogen slows and burns (−${feverCost(s)} ${levelDef(s).organ.toLowerCase()} health).`);
}
infoBody.addEventListener('click', onAct);

/** The cells bar, above the map's top-left corner (never over the battlefield): a small square for each kind, side by
 *  side, with its hotkey's number, its price (or "free" when one waits free) and how many wait free. In a wave a square
 *  picks that cell to send with the next vessel (a free one waiting goes first; otherwise it is paid for as it goes);
 *  between waves the squares only show what is to come. */
function cellBarHtml(): string {
  if (s.phase !== 'prep' && s.phase !== 'combat') return '';
  const units = UNITS.filter((u) => unitAllowed(s, u) && shown().units.includes(u)), combat = s.phase === 'combat';
  if (!units.length) return '';
  const squares = units.map((u) => {
    const dep = deployCheck(u), price = unitPrice(s, u), on = view.target === u, n = s.stock[u], ok = combat && dep.ok;
    const why = combat ? dep.reason : 'Sent during a wave.';
    const role = u === 'white' ? '' : (u === 'mast' ? CONFIG.mastCell.role : CONFIG.cells[u].role);
    const info = `${unitName(u)}${role ? `, the ${role}` : ''} · ${n ? `free (${n} waiting)` : `${price} energy`}${view.touch ? '' : ` · key ${keyLabel(settings.keys[u])}`}. ${UNIT_BLURB[u]}${why ? ` ${why}` : ''}`;
    return `<button data-act="pickCell" data-u="${u}" class="cellSq${on ? ' on' : ''}${ok ? '' : ' off'}" ${ok ? '' : 'aria-disabled="true"'} data-info="${esc(info)}" aria-label="${esc(info)}" aria-pressed="${on}">
      ${view.touch ? '' : `<kbd>${esc(keyLabel(settings.keys[u]))}</kbd>`}${newTag(u)}
      <img alt="" width="26" height="26" src="${unitIcon(u)}">
      <small>${n ? 'free' : price}</small>${n ? `<span class="free">×${n}</span>` : ''}</button>`;
  }).join('');
  // Fever, once an organ during a wave: the bar's last square, glowing while it burns, its time running down round it
  let fever = '';
  if (s.phase === 'combat' && !tut && !s.attack && feverShown()) {
    const chk = feverCheck(s), F = CONFIG.fever, burning = s.feverT > 0;
    const info = `Fever · −${feverCost(s)} ${levelDef(s).organ.toLowerCase()} health${view.touch ? '' : ` · key ${keyLabel(settings.keys.fever)}`}. For ${F.dur} s every pathogen slows to ${Math.round(F.slow * 100)}% and burns; once an organ.${chk.ok ? '' : ` ${chk.reason}`}`;
    fever = `<button data-act="fever" data-u="fever" class="cellSq feverSq${burning ? ' burning' : ''}${chk.ok ? '' : ' off'}" ${chk.ok ? '' : 'aria-disabled="true"'} data-info="${esc(info)}" aria-label="${esc(info)}">
      ${view.touch ? '' : `<kbd>${esc(keyLabel(settings.keys.fever))}</kbd>`}<span class="feverGlyph" aria-hidden="true">🌡</span><small>${burning ? `${Math.ceil(s.feverT)} s` : s.feverUsed ? 'used' : `−${feverCost(s)}`}</small>${burning ? `<span class="cd" style="--cd:${Math.round((1 - s.feverT / F.dur) * 100)}%"></span>` : ''}</button>`;
  }
  return `${squares}${fever}${s.infections ? `<span class="infected" title="White cells infected by hijacker viruses">${s.infections} infected</span>` : ''}`;
}
/** Actions on a duel's result screens, handled by onAct as the panel's are. */
const DUEL_ACTS = new Set(['attackReplan', 'attackNewMatch', 'attackOrgans', 'duelsPage', 'duelShare', 'duelRematch']);
overlay.addEventListener('click', (e) => {
  if (watching) { replayAct(e); return; }
  if ((e.target as HTMLElement).closest('[data-act="watchLast"]') && lastReplay) { startWatching(lastReplay); return; }
  const a = (e.target as HTMLElement).closest('[data-act]') as HTMLElement | null;
  if (a && DUEL_ACTS.has(a.dataset.act ?? '')) { onAct(e); return; } // the duel's result screens: handled with the panel's
  if (a?.dataset.act === 'infectPage') { if (inAttack()) settleAttack(); infectRevenge = null; infectError = ''; openMenu({ page: 'infect' }); return; }
  if (a?.dataset.act === 'infectRevenge' || a?.dataset.act === 'infectReply') { infectEndAct(a.dataset.act); return; }
  if (a?.dataset.act === 'restart') restart();
  if (a?.dataset.act === 'assistRestart') { career.assist = s.level; const id = levelDef(s).id; if (recording()) { (telemetry.assists ??= {})[id] = (telemetry.assists[id] ?? 0) + 1; saveTelemetryNow(); } restart(); }
  if (a?.dataset.act === 'retry') retryWave();
  if (a?.dataset.act === 'feedback') openMenu({ page: 'feedback' });
  if (a?.dataset.act === 'level') playLevel(Number(a.dataset.level));
  if (a?.dataset.act === 'resume') { s.paused = false; lastSig = ''; }
  if (a?.dataset.act === 'shop' || a?.dataset.act === 'lab') {
    // the laboratory from an end screen: at the research recommended, if any, and Back returns here
    const at = a.dataset.up as UpgradeId | undefined, ok = !!at && !!UPGRADES[at];
    openLab(ok ? DEPT_OF[at!] : 'hall', s.phase === 'victory' || s.phase === 'defeat', ok ? at : undefined);
  }
  if (a?.dataset.act === 'endlessBoard') openMenu({ page: 'endless' });
  if (a?.dataset.act === 'nextStage') nextStage();
  if (a?.dataset.act === 'rogueCard' && career.rogue?.offer) { const id = a.dataset.id ?? null; const c = id ? cardOf(id) : null; takeCard(career.rogue, id); saveNow(); if (c) note('runCards', c.id, true); if (c) { sfx.levelUp(); toast(`${c.name}: ${c.text}`); } overlaySig = ''; openMenu({ page: 'rogueRoute' }); }
  if (a?.dataset.act === 'rogueRoute') openMenu({ page: 'rogueRoute' });
  if (a?.dataset.act === 'shareOrgan') shareOrgan();
  if (a?.dataset.act === 'shareOrganImage') shareOrgan(true);
  if (a?.dataset.act === 'shareRun' && career.rogue) shareRun(career.rogue);
  if (a?.dataset.act === 'shareRunImage' && career.rogue) shareRun(career.rogue, true);
  if (a?.dataset.act === 'challengeLink' && career.rogue) shareOut(`Defend the Heart · One Body, One Life: can you beat my run?\n${runLink(siteLink(), career.rogue)}`);
  if (a?.dataset.act === 'outbreakPage') openMenu({ page: 'outbreak' });
  if (a?.dataset.act === 'rogueBoard') openMenu({ page: 'rogue' });
  if (a?.dataset.act === 'rogueNew') newRogueRun();
  if (a?.dataset.act === 'endlessStart') playEndless(true);
  if (a?.dataset.act === 'atlasPage') openMenu({ page: 'atlasOrgan', level: s.level });
  // back to the title screen: the main menu on its own, the finished game out of sight behind it
  if (a?.dataset.act === 'mainMenu') { gameShown = false; openMenu({ page: 'main' }); }
  if (a?.dataset.act === 'guide') openMenu({ page: 'guide' });
});
$('btnMenu').addEventListener('click', () => { if (watching) { stopWatching(); openMenu({ page: 'replays' }); return; } if (menuPage) closeMenu(); else openMenu(); });
// Infect a Friend: the name a link is signed with, kept as it is typed (the link waiting to be sent follows it)
menuEl.addEventListener('input', (e) => {
  const el = e.target as HTMLInputElement;
  if (el.id !== 'infectName') return;
  infectSave = { ...infectSave, name: cleanName(el.value) }; saveInfect();
  const box = menuEl.querySelector('#infectText') as HTMLTextAreaElement | null;
  if (box && infectReady) box.value = infectText();
});
menuEl.addEventListener('change', (e) => {
  const sel = e.target as HTMLSelectElement;
  if (sel.dataset.draft) {
    const k = sel.dataset.draft as keyof Custom, v = k === 'level' ? Number(sel.value) : sel.value;
    const next = readCustom(customCode({ ...draft, [k]: v } as Custom));
    if (next) draft = next;
    renderMenu(); return;
  }
  const input = e.target as HTMLInputElement;
  if (input.id !== 'replayFile' || !input.files?.[0]) return;
  input.files[0].text().then((t) => {
    let r: Replay | null = null;
    try { r = readReplay(JSON.parse(t)); } catch { r = null; }
    if (r) startWatching(r); else toast('That file is not a Defend the Heart replay.');
  }, () => toast('That file could not be read.'));
});
// the title's heart races while the Infect choice is under the pointer (or focused)
for (const ev of ['pointerover', 'focusin'] as const) menuEl.addEventListener(ev, (e) => setTitleMood((e.target as HTMLElement).closest('.choice.infect') ? 1 : 0));
menuEl.addEventListener('pointerleave', () => setTitleMood(0));
menuEl.addEventListener('click', (e) => {
  // a tap on the shade around the menu steps back, as Escape does (never off a question that needs an answer)
  if (e.target === menuEl && menuPage && gameShown && !['switch', 'importConfirm', 'abandon'].includes(menuPage.page)) { if (menuPage.page === 'main') closeMenu(); else menuBack(); return; }
  const el = (e.target as HTMLElement).closest('[data-menu]') as HTMLButtonElement | null;
  if (!el || el.disabled) return;
  const a = el.dataset.menu;
  if (practice && a && !PRACTICE_KEEPS.has(a)) endPractice(false);
  if (a === 'mainMenu') { heldGame = s; gameShown = false; s.paused = true; pausedBeforeMenu = true; openMenu({ page: 'main' }); }
  else if (a === 'continue' && career.run && heldGame === s && s.level === career.run.level && !['victory', 'defeat'].includes(s.phase)) {
    // (back from the main menu: the game held as it was, mid-wave too)
    gameShown = true; closeMenu(); pausedBeforeMenu = false; s.paused = false; lastSig = ''; overlaySig = '';
    toast(`Welcome back: the ${organTitle(s.level).toLowerCase()}, wave ${s.wave}.`);
  } else if (a === 'continue' && career.run) {
    const sp = s.speed; s = resumeGame(career.run, runPerks(career.run)); s.speed = sp; lastPhase = ''; maybeTutorial(); spentToasted = 0; gameShown = true; closeMenu(); pausedBeforeMenu = false; s.paused = false;
    toast(`Welcome back: the ${organTitle(s.level).toLowerCase()}, wave ${s.wave}.`);
  } else if (a === 'new') { if (!careerStarted()) openMenu({ page: 'difficulty' }); } // (a career, once begun, is never wiped: organs are restarted instead)
  else if (a === 'newMode') startCareer(el.dataset.mode as Difficulty);
  else if (a === 'abandonYes') {
    // the run so far goes on the board, as if it had fallen here
    closeEndlessRun();
    gameShown = true; closeMenu(); pausedBeforeMenu = false; s.paused = false; restart();
  }
  else if (a === 'organs') openMenu({ page: 'organs' });
  else if (a === 'duels') { duelCodeError = ''; openMenu({ page: 'duels' }); }
  else if (a === 'duelFor') openMenu({ page: 'duelPick', for: el.dataset.for as PickFor });
  else if (a === 'duelPick') duelPick(el.dataset.for as PickFor, Number(el.dataset.level));
  else if (a === 'duelOpen') openDuelCode((menuEl.querySelector('#duelCodeIn') as HTMLInputElement | null)?.value ?? '');
  else if (a === 'duelAgain') openDuelCode(el.dataset.code ?? '');
  else if (a === 'duelCodeYes') takeDuelCode();
  else if (a === 'infect') { infectError = ''; infectRevenge = null; openMenu({ page: 'infect' }); }
  else if (a === 'infectHome') { infectError = ''; infectHome(); }
  else if (a === 'infectCancel') infectHome();
  else if (a === 'infectOrgan') infectOrgan(Number(el.dataset.level));
  else if (a === 'infectPaste') openInfection((menuEl.querySelector('#infectIn') as HTMLInputElement | null)?.value ?? '', true);
  else if (a === 'infectDefend') infectDefend();
  else if (a === 'infectRevengeOpen') { if (infectOpened) { infectRevenge = { thread: threadOf(infectOpened) }; infectOpened = null; openMenu({ page: 'infect' }); } }
  else if (a === 'infectShare') { if (infectReady) void shareOut(infectText()); }
  else if (a === 'rogue') openMenu({ page: 'rogue' });
  else if (a === 'replays') openMenu({ page: 'replays' });
  else if (a === 'watchReplay') { const r = replays[Number(el.dataset.i)]; if (r) startWatching(r); }
  else if (a === 'saveReplay') { const r = replays[Number(el.dataset.i)]; if (r) downloadReplay(r); }
  else if (a === 'rogueNew') newRogueRun();
  else if (a === 'roguePick') {
    const p = el.dataset.patient as PatientId;
    if (!patientChoices(career.rogueSeed ?? 1).includes(p)) return;
    // a run under way is abandoned: it goes on the record as it stands
    const old = liveRun(); if (old) abandonRun(old);
    career.rogue = newRun(career.rogueSeed ?? 1, p, runMode ?? career.difficulty, new Date().toISOString()); saveNow();
    openMenu({ page: 'rogueRoute' });
  }
  else if (a === 'runMode') { runMode = el.dataset.mode as Difficulty; renderMenu(); }
  else if (a === 'rogueGo') startRogueOrgan(Number(el.dataset.level));
  else if (a === 'rogueCard' && career.rogue?.offer) { const id = el.dataset.id ?? null, c = id ? cardOf(id) : null; takeCard(career.rogue, id); saveNow(); if (c) note('runCards', c.id, true); if (c) { sfx.levelUp(); toast(`${c.name}: ${c.text}`); } openMenu({ page: 'rogueRoute' }); }
  else if (a === 'rogueContinue') {
    const r = liveRun();
    if (r?.playing && career.run?.rogue) { const sp = s.speed; s = resumeGame(career.run, runPerks(career.run)); s.speed = sp; lastPhase = ''; spentToasted = 0; gameShown = true; closeMenu(); pausedBeforeMenu = false; s.paused = false; }
    else if (r?.playing) { r.playing = false; r.path.pop(); saveNow(); openMenu({ page: 'rogueRoute' }); } // its organ was never saved: choose again
    else openMenu({ page: 'rogueRoute' });
  }
  else if (a === 'endless') openMenu({ page: 'endless' });
  else if (a === 'playEndless') playEndless();
  else if (a === 'switchEndless') playEndless(true);
  else if (a === 'shop') openLab();
  else if (a === 'labRoom') { const room = el.dataset.room as LabRoom; lab = { room }; seeDept(room); renderLab(`.labTab[data-room="${room}"]`, true); }
  else if (a === 'labPick') { const id = el.dataset.up as UpgradeId; lab = { room: lab.room, pick: id }; renderLab(`.rnode[data-up="${id}"]`); }
  else if (a === 'buy' || a === 'buyYes') labBuy(el.dataset.up as UpgradeId, a === 'buyYes');
  else if (a === 'labNo') { const f = labFocus(); lab = { room: lab.room, ...(lab.pick ? { pick: lab.pick } : {}) }; renderLab(f); }
  else if (a === 'labReset') { const dept = el.dataset.dept as Dept; if (isResearchDept(dept)) { lab = { room: dept, ...(lab.pick ? { pick: lab.pick } : {}), ask: { kind: 'reset', dept } }; renderLab('[data-menu="labNo"]'); } }
  else if (a === 'labResetYes') {
    const dept = el.dataset.dept as Dept, back = isResearchDept(dept) ? resetDept(career, dept) : 0;
    lab = { room: lab.room };
    if (back) { note('upgrades', `reset-${dept}`, true); saveNow(); if (!s.attack) act(s, 'perks', perksAfterResearch()); sfx.coin(); toast(`${DEPT_INFO[dept].name}: its research handed back for ${back} gold.`); }
    renderLab('[data-menu="labReset"]');
  }
  else if (a === 'docBuy' || a === 'docBuyYes') labLearn(el.dataset.doc as DoctrineId, a === 'docBuyYes');
  else if (a === 'docWear') {
    const id = (el.dataset.doc || null) as DoctrineId | null;
    if (wearDoctrine(career, id)) { saveNow(); toast(id ? `${DOCTRINES[id].name}: worn from the next organ you start.` : 'No doctrine: from the next organ you start.'); }
    lab = { room: 'doctrine' }; renderLab('.docCard.on .worn'); // (the focus stays on the card now worn)
  }
  else if (a === 'labDoctrine') openLab('doctrine');
  else if (a === 'loadWear') {
    const id = (el.dataset.doc || null) as DoctrineId | null;
    if (wearDoctrine(career, id)) saveNow();
    const y = menuEl.scrollTop, py = menuEl.querySelector('.plate')?.scrollTop ?? 0; focusNext = `[data-menu="loadWear"][data-doc="${id ?? ''}"]`; renderMenu(); menuEl.scrollTop = y; const pl = menuEl.querySelector('.plate'); if (pl) pl.scrollTop = py;
  }
  else if (a === 'labJournal') { const f = labFocus(); lab = { ...lab, journal: undefined }; renderLab(f); }
  else if (a === 'labBack') labBack();
  else if (a === 'askCos') { lab = { room: 'collection', ask: { kind: 'cosmetic', id: el.dataset.cos as Cosmetic } }; renderLab('[data-menu="buyCos"]'); }
  else if (a === 'buyCos') {
    const id = el.dataset.cos as Cosmetic, goldBefore = career.gold, r = buyCosmetic(career, id);
    if (menuPage?.page === 'shop') lab = { room: 'collection' };
    if (r.ok) { wearCosmetic(career, COSMETICS[id].slot, id); applyLook(); saveNow(); toast(`${COSMETICS[id].name}: yours, and worn.`); } else toast(r.reason);
    renderLab(r.ok ? `.lookCard .worn[data-slot="${COSMETICS[id].slot}"]` : `[data-menu="askCos"][data-cos="${id}"]`);
    if (r.ok) purchaseMoment(goldBefore, '.lookCard.on .lookPlate', false);
  }
  else if (a === 'wearCos') {
    const slot = el.dataset.slot as CosmeticSlot, id = (el.dataset.cos || null) as Cosmetic | null;
    wearCosmetic(career, slot, id); applyLook(); saveNow();
    renderLab(`.lookCard .worn[data-slot="${slot}"]`); // (the focus stays on the look now worn)
  }
  else if (a === 'levelMode') { pendingMode = el.dataset.mode as Difficulty; gameShown = true; playLevel(Number(el.dataset.level)); if (menuPage?.page !== 'switch') { s.paused = false; pausedBeforeMenu = false; } }
  else if (a === 'back') menuBack();
  else if (a === 'play') openMenu({ page: 'play' });
  else if (a === 'infectHub') openMenu({ page: 'infectHub' });
  else if (a === 'howto') openMenu({ page: 'howto' });
  else if (a === 'stats') openMenu({ page: 'stats' });
  else if (a === 'guide') openMenu({ page: 'guide' });
  else if (a === 'guideEntry') openMenu({ page: 'guideEntry', type: el.dataset.type as PathogenType });
  else if (a === 'atlas') openMenu({ page: 'atlas' });
  else if (a === 'atlasOrgan') openMenu({ page: 'atlasOrgan', level: Number(el.dataset.level) });
  else if (a === 'settings') openMenu({ page: 'settings' });
  else if (a === 'bindKey') { keyWaiting = el.dataset.action as KeyAction; renderMenu(); }
  else if (a === 'resetKeys') { settings = { ...settings, keys: { ...DEFAULT_KEYS } }; saveSettings(settings); keyWaiting = null; renderMenu(); toast('Keys back to how they started.'); }
  else if (a === 'set') {
    const k = el.dataset.key as keyof Settings, v = el.dataset.value!;
    settings = { ...settings, [k]: v }; saveSettings(settings); applySettings(settings); renderMenu();
    if (k === 'graphics' || k === 'text') resize();
  }
  else if (a === 'eventKind') {
    const k = el.dataset.kind as EventKind, off = settings.eventsOff.includes(k);
    settings = { ...settings, eventsOff: off ? settings.eventsOff.filter((x) => x !== k) : [...settings.eventsOff, k] }; saveSettings(settings); applySettings(settings); renderMenu();
  }
  else if (a === 'backup') openMenu({ page: 'backup' });
  else if (a === 'telemetry') { clearAsked = false; openMenu({ page: 'telemetry' }); }
  else if (a === 'feedbackPage') { fbDraft = ''; openMenu({ page: 'feedback' }); }
  else if (a === 'fbRate') { fbDraft = (document.getElementById('fbText') as HTMLTextAreaElement | null)?.value ?? fbDraft; openMenu({ page: 'feedback', rating: el.dataset.rating as Rating }); }
  else if (a === 'fbSave' && menuPage?.page === 'feedback' && menuPage.rating) {
    // (the player's own words, kept even with recording off: they chose to give them)
    const text = (document.getElementById('fbText') as HTMLTextAreaElement | null)?.value ?? '';
    telemetry.feedback = addFeedback(telemetry.feedback ?? [], { date: today(), rating: menuPage.rating, text, organs: career.cleared.filter(Boolean).length });
    saveTelemetry(store, telemetry); fbDraft = ''; // (saved even with recording off)
    toast('Thank you: saved with your play data. Copy it from here to send it on.');
    clearAsked = false; openMenu({ page: 'telemetry' });
  }
  else if (a === 'copyTelemetry') {
    const t = menuEl.querySelector<HTMLTextAreaElement>('#telemetryText')!;
    t.select();
    navigator.clipboard?.writeText(t.value).then(() => toast('Play data copied.'), () => toast('Select the text and copy it.')) ?? toast('Select the text and copy it.');
  }
  else if (a === 'clearTelemetry') {
    if (!clearAsked) { clearAsked = true; renderMenu(); }
    else { clearAsked = false; telemetry = freshTelemetry(); saveTelemetry(store, telemetry); toast('Play data cleared.'); renderMenu(); }
  }
  else if (a === 'copyCode') {
    const t = menuEl.querySelector<HTMLTextAreaElement>('#exportCode')!;
    t.select();
    navigator.clipboard?.writeText(t.value).then(() => toast('Career code copied.'), () => toast('Select the code and copy it.')) ?? toast('Select the code and copy it.');
  }
  else if (a === 'saveFile') {
    const blob = new Blob([exportBackup(career, progress)], { type: 'text/plain' }), url = URL.createObjectURL(blob), link = document.createElement('a');
    link.href = url; link.download = `defend-the-heart-career-${new Date().toISOString().slice(0, 10)}.txt`;
    document.body.append(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast('Career saved to a file.');
  }
  else if (a === 'loadFile') {
    const input = menuEl.querySelector<HTMLInputElement>('#importFile')!;
    input.onchange = () => {
      const f = input.files?.[0];
      if (!f) return;
      if (f.size > 2_000_000) { toast('That file is too big to be a backup.'); return; }
      f.text().then((text) => {
        const got = importBackup(text);
        if (!got) toast('That file holds no backup code.');
        else { pendingImport = got.career; pendingProgress = got.progress; openMenu({ page: 'importConfirm' }); }
      }, () => toast('That file could not be read.'));
    };
    input.click();
  }
  else if (a === 'importCode') {
    const got = importBackup(menuEl.querySelector<HTMLTextAreaElement>('#importCode')!.value);
    if (!got) toast('That is not a backup code (it starts DTH2. or DTH1.).');
    else { pendingImport = got.career; pendingProgress = got.progress; openMenu({ page: 'importConfirm' }); }
  }
  else if (a === 'importYes' && pendingImport) {
    career = pendingImport; pendingImport = null; unlocked = unlockedCount(career); saveNow();
    // the code's permanent progress replaces this browser's (an older career-only code leaves it as it is)
    if (pendingProgress) { progress = pendingProgress; pendingProgress = null; } progress = loadProgress({ get: () => JSON.stringify(progress), set: () => {} }, career); saveProgressNow();
    const sp = s.speed; s = career.run ? resumeGame(career.run, runPerks(career.run)) : newGame(0, myPerks()); s.speed = sp;
    lastPhase = ''; spentToasted = 0; organTagFor = ''; prepareOrgan(s.level); lastSig = '';
    openMenu({ page: 'main' }); toast('Career restored.');
  }
  else if (a === 'close') { gameShown = true; closeMenu(); }
  else if (a === 'restartOrgan') { gameShown = true; closeMenu(); $('btnRestart').click(); }
  else if (a === 'level') { gameShown = true; playLevel(Number(el.dataset.level)); if (menuPage?.page !== 'switch') { s.paused = false; pausedBeforeMenu = false; } }
  else if (a === 'tutorial' && (career.tutorialSeen || runInProgress() || career.cleared.some(Boolean))) startPractice();
  else if (a === 'tutorial') { wantTutorial = true; career.tips = career.tips.filter((x) => !x.startsWith('heart')); // the heart's notes come again too
    gameShown = true; playLevel(0); if (menuPage?.page !== 'switch') { s.paused = false; pausedBeforeMenu = false; } }
  else if (a === 'patientPick' && menuPage?.page === 'patient') {
    const level = menuPage.level;
    if (choosePatient(career, el.dataset.id as PatientId)) { saveNow(); gameShown = true; pausedBeforeMenu = false; playLevel(level, true); s.paused = false; toast(`Your patient: ${PATIENTS[career.patient!].name.toLowerCase()}. ${PATIENTS[career.patient!].text}`); }
  }
  else if (a === 'endRunYes') { const lost = endRun(career); unlocked = unlockedCount(career); saveNow(); gameShown = true; playLevel(lastCheckpoint, true); s.paused = false; pausedBeforeMenu = false; toast(`Your run is over: back to the ${organTitle(lastCheckpoint).toLowerCase()}, your checkpoint${lost ? ` (−${lost} gold)` : ''}.`); }
  else if (a === 'switchDaily') { pausedBeforeMenu = false; startDaily(true); }
  else if (a === 'switchCustom' && pendingCustom) { pausedBeforeMenu = false; const pc = pendingCustom; pendingCustom = null; startCustom(pc.c, true, pc.vs); }
  else if (a === 'outbreak') openMenu({ page: 'outbreak' });
  else if (a === 'outbreakGo') startOutbreak(!!el.dataset.confirm);
  else if (a === 'outbreakShare') { const done = todaysOutbreak(); if (done) shareOut(`Defend the Heart · Daily Outbreak ${done.date}\n${done.grid} ${done.won ? 'the body is saved' : `${done.cleared} of ${done.of} organs`} · body ${done.body}%\n${siteLink()}`); }
  else if (a === 'creator') { draft = { ...draft, level: Math.min(draft.level, Math.max(0, unlocked - 1)) }; openMenu({ page: 'creator' }); }
  else if (a === 'draftShuffle') { draft = { ...draft, vary: 1 + Math.floor(Math.random() * 999_999_999) }; toast('The vessels are shuffled.'); renderMenu(); }
  else if (a === 'draftPlay') startCustom(draft);
  else if (a === 'draftLink') shareOut(`Defend the Heart · a challenge: ${customName(draft)}. Can you save it?\n${customLink(siteLink(), draft)}`);
  else if (a === 'challengeYes') acceptChallenge();
  else if (a === 'challengeNo') { challenge = null; openMenu({ page: 'main' }); }
  else if (a === 'daily') openMenu({ page: 'daily' });
  else if (a === 'playDaily') startDaily();
  else if (a === 'switchYes') { gameShown = true; pausedBeforeMenu = false; playLevel(Number(el.dataset.level), true); s.paused = false; }
});

/** The first start: a fresh career on the chosen difficulty. Never once a career has begun (its gold, upgrades and
 *  cleared organs are kept for good; a player restarts an organ instead). */
function startCareer(mode: Difficulty = 'normal') {
  if (careerStarted()) { closeMenu(); return; }
  const seen = career.tutorialSeen; career = freshCareer(); career.tutorialSeen = seen; career.difficulty = mode; unlocked = unlockedCount(career);
  offerPatients(career, true); saveNow(); // the first patient: the healthy adult among them
  if (!seen) { // a brand-new player starts on the healthy adult, without a choice they can't weigh yet: harder patients are offered when a run ends
    choosePatient(career, 'adult'); saveNow(); gameShown = true; pausedBeforeMenu = false; playLevel(0, true); s.paused = false;
    toast(`A new career on ${CONFIG.difficulty[mode].name.toLowerCase()}. Your patient: a healthy adult.`);
    return;
  }
  toast(`A new career on ${CONFIG.difficulty[mode].name.toLowerCase()}: choose your patient.`);
  openMenu({ page: 'patient', level: 0 });
}
$('btnPause').addEventListener('click', togglePause);
// switching away mid-wave (another tab, a phone call) pauses the game, so it waits rather than carrying on on return
document.addEventListener('visibilitychange', () => { if (document.hidden) saveTelemetryNow(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && !menuPage && s.phase === 'combat' && !s.paused) { s.paused = true; lastSig = ''; } });
// phones: zoom the map to twice its size inside its frame, and swipe to move around it (remembered)
const mapScroll = $('mapScroll'), btnZoom = $('btnZoom');
function setZoom(on: boolean) {
  mapScroll.classList.toggle('zoomed', on); btnZoom.setAttribute('aria-pressed', String(on)); btnZoom.textContent = on ? 'Zoom out' : 'Zoom';
  try { localStorage.setItem('dth-zoom', on ? 'on' : 'off'); } catch { /* no storage */ }
  // centre on the organ
  if (on) requestAnimationFrame(() => mapScroll.scrollTo({ left: (map.HEART.x / W) * canvas.clientWidth - mapScroll.clientWidth / 2, top: (map.HEART.y / H) * canvas.clientHeight - mapScroll.clientHeight / 2 }));
  closeSite();
}
btnZoom.addEventListener('click', () => setZoom(!mapScroll.classList.contains('zoomed')));
try { if (localStorage.getItem('dth-zoom') === 'on' && matchMedia('(max-width: 760px)').matches) setZoom(true); } catch { /* no storage */ }
$('btnSpeed').addEventListener('click', () => { if (watching) { watching.speed = nextSpeed(watching.speed); lastSig = ''; } else s.speed = nextSpeed(s.speed); });
setUpLandscape($<HTMLButtonElement>('btnLandscape'));
fitToVisibleScreen();
const toggleSound = () => { unlockAudio(); setMuted(!isMuted()); toast(isMuted() ? 'Sound off.' : 'Sound on.'); };
$('btnSound').addEventListener('click', toggleSound);
// a top-bar button gives up the focus once clicked: left focused, Enter or Space would press it again (and Enter starts a wave)
document.querySelector('.hud-buttons')!.addEventListener('click', (e) => (e.target as HTMLElement).closest('button')?.blur());
// browsers only allow sound after the player has touched the page
window.addEventListener('pointerdown', unlockAudio, { capture: true });
window.addEventListener('keydown', unlockAudio, { capture: true });
// Restart mid-way through an endless run would throw the run away: ask first, and put it on the board if it goes
$('btnRestart').addEventListener('click', () => { if (practice) { endPractice(); return; } const live = s.phase === 'prep' || s.phase === 'combat'; if (s.endless && live && (s.stage > 1 || runInProgress())) openMenu({ page: 'abandon' }); else restart(); });
/** The live panel's "Next move" by what it suggests (not its counts), so the card changes when the suggestion does. */
const nextMoveKey = (g: State) => { const nx = nextMove(g); return nx ? ('ability' in nx ? nx.ability : `${nx.squad}:${nx.vessel}`) : ''; };
/** Settings: the action waiting for its new key (the next key pressed is assigned to it). */
let keyWaiting: KeyAction | null = null;
window.addEventListener('keydown', (e) => {
  const tag = (e.target as HTMLElement).tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA') return;
  if (watching && !menuPage) { if (e.key === 'Escape') { stopWatching(); openMenu({ page: 'replays' }); } else if (e.key === ' ' || e.key === 'p') { e.preventDefault(); togglePause(); } return; }
  const k = keyName(e), K = settings.keys;
  if (keyWaiting) {
    e.preventDefault();
    if (k !== 'escape') {
      if (!assignable(k)) { toast(`${keyLabel(k)} can't be assigned: the letter row, Q to ], is the vessels'.`); return; }
      settings = { ...settings, keys: bindKey(settings.keys, keyWaiting, k) }; saveSettings(settings);
    }
    keyWaiting = null; renderMenu(); return;
  }
  const keyed = k.length === 1 && ROUTE_KEYS.includes(k) ? map.VESSEL_IDS[ROUTE_KEYS.indexOf(k)] : undefined;
  if (k === K.sound) { toggleSound(); return; }
  // (on the title, Escape steps back through the pages to the title itself, never off a question that needs an answer)
  if (menuPage) { if (e.key === 'Escape' && menuPage.page === 'shop') labBack(); else if (e.key === 'Escape' && menuPage.page !== 'switch') { if (menuPage.page === 'main') { if (gameShown) closeMenu(); } else if (gameShown || !['importConfirm', 'abandon'].includes(menuPage.page)) menuBack(); } return; }
  // a cell's key picks it to send (the next vessel clicked, or its key, sends it)
  const unit = (['white', 'neutrophil', 'basophil', 'lymphocyte', 'mast'] as const).find((u) => K[u] === k);
  // attacking: 1 to 4 use the abilities, a vessel's key takes the squads sent next; nothing of the defender's
  if (inAttack()) {
    const n = ['1', '2', '3', '4'].indexOf(e.key);
    if (n >= 0 && !planning()) { useAbilityUi(ABILITY_IDS[n]); return; }
    if (keyed && !planning() && s.phase === 'combat') { aim = map.entryOf(keyed); lastSig = ''; toast(`Squads now go up the ${vesselName(aim).toLowerCase()}.`); return; }
    if (e.key === 'Escape') { closeSite(); closeInspect(); return; }
    if (k === K.pause && !planning()) { e.preventDefault(); togglePause(); return; }
    if (keyed || unit || k === K.start || k === K.fever || e.key === ' ') { if (e.key === ' ' && tag !== 'BUTTON') e.preventDefault(); return; }
  }
  if (keyed && e.repeat) return; // held: the hold keeps sending (holdTick)
  if (keyed) { if (view.target && s.phase === 'combat') commitTarget(keyed); else choose(keyed); }
  else if (unit && s.phase === 'combat') { if (view.target === unit) cancelTarget(); else startTarget(unit, true); }
  else if (e.key === 'Escape' && view.target) cancelTarget();
  // Esc closes a pathogen's details first, then steps back from the IgG target list, then closes the build menu
  else if (e.key === 'Escape' && !infoEl.hidden) setInfo(false);
  else if (e.key === 'Escape') { if (view.inspectId != null) closeInspect(); else if (view.selectedSite && view.popMode !== 'main') openSite(view.selectedSite, 'main'); else closeSite(); }
  // the details key steps through the pathogens on the map, the one nearest the organ first, showing each one's details
  else if (k === K.inspect && s.phase === 'combat') {
    const on = s.pathogens.filter((p) => p.hp > 0 && p.s > 0).sort((a, b) => b.s / map.VESSELS[b.vessel].length - a.s / map.VESSELS[a.vessel].length);
    if (!on.length) { toast('No pathogens on the map yet.'); return; }
    const i = on.findIndex((p) => p.id === view.inspectId), next = on[(i + 1) % on.length];
    view.inspectId = next.id; inspectSig = ''; inspectEl.hidden = false; updateInspect();
  }
  else if (k === K.start && tag !== 'BUTTON' && s.phase === 'prep') { e.preventDefault(); if (act(s, 'start')) { closeSite(); lastSig = ''; } }
  else if (k === K.pause) { e.preventDefault(); togglePause(); }
  else if (k === K.speed) { s.speed = nextSpeed(s.speed); }
  else if (k === K.fever && s.phase === 'combat') raiseFever();
});


// ── Panel, HUD and overlays ─────────────────────────────────────────────────
let lastSig = '';
function signature() {
  const du = s.duel;
  return JSON.stringify([inAttack() ? [s.spawns.length, s.pathogens.length, s.killed, s.heartHp, s.stock.white, aliveCells(s).length, aim, s.stats.atkCombos, nextMoveKey(s)] : 0, du ? [Math.floor(du.infection), ...ABILITY_IDS.map((a) => Math.ceil(du.cd[a] ?? 0)), du.sent, s.phase === 'combat' ? Math.round(pressureOf(s) * 20) : 0, ABILITY_IDS.map((a) => abilityCheck(s, a).ok)] : 0, view.target, s.abxUsed, s.abx ? Math.ceil(s.abx.t) : 0, progress.abxProfile, career.gold, s.stock, s.lymphoLevel, settings.keys, lodgeCost(s), s.feverUsed, Math.ceil(s.feverT), s.stage, s.level, unlocked, s.phase, s.paused, s.wave, s.phase === 'combat' && surging(s), s.energy, s.nodes.length, aliveCells(s).length, s.infections, s.offer, s.research, s.challenges, s.phase === 'combat' ? eventHtml() : '']);
}


function lungsLine(): string {
  const sg = levelDef(s).surge;
  if (!sg) return '';
  if (surging(s)) return '<p class="notice">Inhaling: everything in the vessels surges forward.</p>';
  const next = sg.every - sg.length - (s.waveTime % sg.every);
  return `<p class="hint small">Next breath in ${Math.ceil(next)}s.</p>`;
}

/** After a wave: what came up each vessel, and what it cost, so the next build can learn from it. */
function lastWaveHtml(): string {
  const log = s.waveLog;
  if (!log || s.phase !== 'prep') return '';
  const rows = map.ENTRY_IDS.map((e) => {
    const mine = log.came.filter((x) => x.entry === e);
    if (!mine.length) return '';
    const cost = log.cost[e] ?? 0;
    return `<li><b>${esc(map.entryDef(e).name)}</b>: ${mine.map((x) => `${x.n} ${esc(x.n === 1 ? CONFIG.pathogens[x.type].name : CONFIG.pathogens[x.type].plural)}`).join(', ')}${cost ? ` <span class="needs">· cost ${cost} health</span>` : ''}</li>`;
  }).join('');
  return `<section class="card"><h3>Last wave</h3><ul class="lastwave">${rows}</ul></section>`;
}

/** Between waves, when the coming wave brings a boss: what it is, and what it does. */
/** Experimental: the three research cards on offer after a cleared wave, and what has been chosen on this organ. */
function researchHtml(): string {
  const chosen = s.research ?? [];
  const list = chosen.length ? `<p class="hint small">Research on this ${esc(levelDef(s).organ.toLowerCase())}: ${chosen.map((id) => `<b title="${esc(cardById(id)?.text ?? '')}">${esc(cardById(id)?.name ?? id)}</b>`).join(', ')}.</p>` : '';
  if (!s.offer?.length) return list ? `<section class="card research">${list}</section>` : '';
  return `<section class="card research"><h3>Research · choose one</h3><p class="hint small">Lasts for the rest of this organ. Choose before the next wave starts, or it is gone.</p>
    <div class="cards">${s.offer.map((id) => { const c = cardById(id)!; return `<button data-act="card" data-card="${id}" class="${c.rare ? 'rare' : ''}"><b>${esc(c.name)}</b>${c.rare ? '<em>rare</em>' : ''}<small>${esc(c.text)}</small></button>`; }).join('')}</div>
    <button data-act="card" data-card="" class="skip">None this time</button>${list}</section>`;
}
/** Experimental: challenges to take on before the first wave, each for a share more of the win's gold. */
function challengesHtml(): string {
  if (!challengeCheck(s).ok) return s.challenges?.length ? `<p class="hint small">Challenges taken on: ${s.challenges.map((c) => `<b>${esc(CHALLENGES[c].name)}</b>`).join(', ')} (+${Math.round(challengeGold(s.challenges) * 100)}% gold on a win).</p>` : '';
  const on = s.challenges ?? [];
  return `<section class="card challenges"><h3>Optional challenges <span class="count">${on.length ? `+${Math.round(challengeGold(on) * 100)}% gold` : 'none'}</span></h3><p class="hint small">Harder rules for this organ, for more of its win gold. Chosen now, before the first wave; they hold until the organ ends.</p>
    <div class="flist">${CHALLENGE_IDS.map((id) => `<button data-act="chall" data-c="${id}" aria-pressed="${on.includes(id)}" class="${on.includes(id) ? 'on' : ''}"><b>${esc(CHALLENGES[id].name)}</b> +${Math.round(CHALLENGES[id].gold * 100)}%<small>${esc(CHALLENGES[id].text)}</small></button>`).join('')}</div></section>`;
}
/** Experimental: the wave's event, once announced: what, where, and how long. */
function eventHtml(): string {
  const ev = s.event;
  if (!ev || !ev.told) return '';
  const E = EVENTS[ev.kind], where = ev.vessel ? ` · ${esc(vesselName(ev.vessel))}` : '';
  const live = eventOn(s, ev.kind), left = ev.begun ? Math.ceil(ev.at + E.dur - s.waveTime) : Math.ceil(ev.at - s.waveTime);
  if (ev.begun && !live) return '';
  return `<p class="notice ${E.good ? 'good' : 'danger'} event"><b>${esc(E.name)}${where}</b> ${ev.begun ? `now, ${left} s left` : `in ${left} s`}: ${esc(E.text)}.</p>`;
}

function bossWarningHtml(): string {
  const bosses = [...new Set(wave(s).groups.map((g) => g.type).filter((t) => CONFIG.pathogens[t].boss))];
  if (!bosses.length) return '';
  const every = s.wave === totalWaves(s) ? ' It comes up every vessel, one after another.' : '';
  return `<section class="card bossWarn"><h3>⚠ Boss next wave</h3>${bosses.map((t) => `<p class="hint small"><b>${esc(CONFIG.pathogens[t].name)}.</b> ${esc(CONFIG.pathogens[t].blurb ?? '')}${every}${CONFIG.pathogens[t].phase2 ? ` At half health, ${esc(CONFIG.pathogens[t].phase2!.text)}.` : ''}</p>`).join('')}</section>`;
}

/** Infections lodged in the organ, and what they cost at every wave's end. */
function lodgedHtml(): string {
  const rows = (Object.entries(s.lodged) as [PathogenType, number][]).filter(([, n]) => n > 0);
  if (!rows.length) return '';
  return `<p class="notice">Lodged in the ${esc(levelDef(s).organ.toLowerCase())}: ${rows.map(([t, n]) => `${n} <i>${esc(CONFIG.pathogens[t].plural)}</i>`).join(', ')}. They cost <b>${lodgeCost(s)}</b> health at the end of every wave until the organ ends.</p>`;
}

// ── The organ's label: its unique feature and its slight disadvantage, at its start ──
const organTag = document.createElement('div');
organTag.id = 'organTag'; organTag.hidden = true; organTag.setAttribute('role', 'note');
noticesEl.append(organTag);
organTag.addEventListener('click', () => { organTag.hidden = true; organTagFor = `${s.level}:${s.stage}:shut`; });
let organTagFor = '';
function renderOrganTag() {
  const key = `${s.level}:${s.stage}`, L = levelDef(s);
  // shown through the first build and the first seconds of wave 1; a click puts it away
  const want = gameShown && !menuPage && !tut && s.wave === 1 && (s.phase === 'prep' || (s.phase === 'combat' && s.waveTime < 8)) && organTagFor !== `${key}:shut`;
  if (!want) { organTag.hidden = true; return; }
  if (organTagFor !== key) {
    organTagFor = key;
    organTag.innerHTML = `<b>${esc(L.title)}</b>${s.endless ? ` <small>· stage ${s.stage}</small>` : ''}<span>${esc(L.feature)}</span><small class="needs">${esc(L.handicap.text)}</small>`;
  }
  organTag.hidden = false;
}

function renderPanel() {
  if (planning()) { panel.innerHTML = forTouch(planPanelHtml(adraft!, match && match.level === adraft!.level ? match : freshMatch(adraft!.level), outbreakBuild ?? undefined, preview, presetsOpen)); infoBody.innerHTML = ''; if (!infoEl.hidden) setInfo(false); return; }
  // (patched in place, not rebuilt: it changes several times a second, and a rebuilt button loses the click on it)
  if (inAttack()) { morph(panel, forTouch(attackPanelHtml(s, attack!.draft, match!, aim) + (duelVs ? `<p class="vs small">Your challenger's result: <b>${esc(duelVs)}</b></p>` : ''))); infoBody.innerHTML = ''; if (!infoEl.hidden) setInfo(false); return; }
  const def = wave(s);
  let h = '', info = '';
  if (s.phase === 'prep') {
    const c = canStartWave(s);
    const empties = map.SITES.filter((x) => !nodeAt(s, x.id));
    const L = levelDef(s);
    // Start wave first, where it is seen without scrolling; then the organ, what you can buy, and the build
    // the column keeps what you act on: start the wave, what you can afford, last wave's report; the rest is in Info
    h = `<div class="start top"><button data-act="start" class="primary" ${c.ok ? '' : 'disabled'}>Start wave ${s.wave}</button><span class="hint small">${s.endless ? `Stage ${s.stage} · ` : ''}wave ${s.wave} of ${totalWaves(s)} · ${s.attack ? 'the duel\'s one wave' : esc(def.title.replace(/^Stage \d+: /, ''))}${triesCount() ? ` · <b>${triesText()}</b>` : ''}${assisted() ? ' · <b class="assistTag">with help</b>' : ''}</span></div>
      <div id="vitalsCard">${vitalsCardHtml()}</div>
      ${lodgedHtml()}
      ${s.attack ? '' : challengesHtml()}
      ${researchHtml()}
      ${bossWarningHtml()}
      ${adaptHtml()}
      ${(() => { const sp = !s.endless && !s.daily ? s.perks.sepsis?.[levelDef(s).id] ?? 0 : 0; return sp ? `<p class="notice danger">Infection has spread here from neighbouring organs: its pathogens are <b>${Math.round(sp * 100)}% tougher</b>. Clearing it cures it.</p>` : ''; })()}
      ${waveHidden(s) ? `<p class="hint small"><b>This wave is hidden:</b> only the vessels it comes up are marked, not what it brings. Build for anything.</p>` : ''}
      ${(() => { const bare = unguarded(s); return bare.length ? `<p class="notice danger">Nothing guards the ${bare.map((v) => esc(vesselName(v).toLowerCase())).join(' or the ')}, and the next wave comes up ${bare.length === 1 ? 'it' : 'them'}: place a node there (its tag is red).</p>` : ''; })()}
      ${(() => { const miss = missingTargets(s.level, s.perks).filter((b) => !s.borrowed.includes(b)); return miss.length ? `<p class="notice">No IgG target for ${bugNames(miss)} yet: borrow one for this organ.</p>
        <details class="borrow"><summary>Borrow a target for this organ · ${CONFIG.borrowTargetEnergy} energy each</summary><div class="flist">${miss.map((b) => `<button data-act="borrow" data-target="${b}" ${borrowCheck(s, b).ok ? '' : 'disabled'}><i>${esc(CONFIG.pathogens[b].plural)}</i></button>`).join('')}</div></details>` : ''; })()}
      ${s.message ? `<p class="notice">${esc(s.message)}</p>` : ''}
      <section class="card nodesCard"><h3>Lymph nodes <span class="count">${s.energy} energy</span></h3>
        ${s.level === 0 && !career.cleared[0] && !s.attack ? '<p class="hint small buildHow">Click a + beside a vessel, then a kind.</p>' : ''}
        <ul class="key compact">${shown().nodes.map((t) => `<li title="${esc(CONFIG.nodes[t].blurb)}"><img alt="" src="${nodeIcon(t)}" width="34" height="26"><b>${esc(nodeFullName(t, 1))}</b>${newTag(t)} <i class="role">${esc(roleBeside(t))}</i> <span class="cost">${CONFIG.nodes[t].cost + (L.handicap.nodeCost ?? 0)}</span></li>`).join('')}</ul>
      </section>
      ${abxHtml()}
      ${lastWaveHtml()}`;
    info = `<section class="card organ"><h3>Level ${s.level + 1} · ${esc(L.title)}</h3><p class="hint small"><b>${esc(L.tagline)}</b> ${esc(L.twist)}</p><p class="hint small needs">${esc(L.handicap.text)}</p>
        <div class="levels">${LEVELS.map((l, i) => `<button data-act="level" data-level="${i}" class="${i === s.level ? 'on' : ''}" ${i < unlocked ? '' : 'disabled'} title="${i < unlocked ? (i === s.level ? 'Restart this organ' : `Play ${esc(l.title)}`) : 'Locked: clear the previous organ'}">${i + 1}<small>${i < unlocked ? esc(organTitle(i)) : 'locked'}</small></button>`).join('')}</div></section>
      <h2><small>Prepare · ${s.endless ? `stage ${s.stage}, wave ${s.wave} of ${totalWaves(s)}` : `wave ${s.wave} of ${totalWaves(s)}`}</small>${esc(def.title)}</h2>
      <p class="hint">What comes, and up which vessels, you will see once the wave begins: build for anything. Building locks once the wave begins.</p>
      ${s.borrowed.length ? `<p class="hint small">Borrowed for this organ: ${bugNames(s.borrowed)}. At most ${CONFIG.iggPerTarget} IgG nodes may aim at each bacterium${iggExtra()}.</p>` : `<p class="hint small">At most ${CONFIG.iggPerTarget} IgG nodes may aim at each bacterium on an organ${iggExtra()}.</p>`}
      <section class="card"><h3>Lymph nodes</h3>
        <p class="hint">Click a + site beside a vessel to place a node. Each fires its antibodies at pathogens on its own vessel.</p>
        <ul class="key">${shown().nodes.map((t) => `<li><img alt="" src="${nodeIcon(t)}" width="40" height="31"><span><b>${esc(nodeFullName(t, 1))}</b>${newTag(t)} · ${CONFIG.nodes[t].cost + (L.handicap.nodeCost ?? 0)}<small>${esc(CONFIG.nodes[t].blurb)}</small></span></li>`).join('')}</ul>
        <p class="hint small">A node placed since the last wave can be cancelled, for everything paid back: click it.</p>
        <details><summary>Place by list (keyboard)</summary><div class="flist">${empties.map((x) => `<button data-act="site" data-site="${x.id}">${esc(vesselName(x.vessel))} · ${map.siteLabel(x)}</button>`).join('') || '<em>Every site has a node.</em>'}</div></details></section>
      <section class="card"><h3>Cells</h3>
        <p class="hint">During the wave, send cells up the vessels: click a vessel to send a waiting white cell, or pick a cell in the panel first. One white cell comes free every wave; energy buys more, and neutrophils, basophils and mast cells.</p>
        <ul class="hint small">${UNITS.filter((u) => unitAllowed(s, u)).map((u) => `<li><b>${esc(unitName(u))}</b> (${unitPrice(s, u)}): ${esc(UNIT_BLURB[u])}</li>`).join('')}</ul></section>`;
  } else if (s.phase === 'combat') {
    h = `${targetHtml()}<h2 class="waveTitle"><small>${s.endless ? `Stage ${s.stage} · ` : ''}Wave ${s.wave} of ${totalWaves(s)}</small>${esc(def.title)}</h2><div id="vitalsCard">${vitalsCardHtml()}</div>${lodgedHtml()}
      ${eventHtml()}
      ${lungsLine()}
      ${feverHtml()}
      ${abxHtml()}`;
    info = `<h2><small>Defend · ${s.endless ? `stage ${s.stage}, wave ${s.wave} of ${totalWaves(s)}` : `wave ${s.wave} of ${totalWaves(s)}`}</small>${esc(def.title)}</h2><p class="hint">${esc(def.hint)}</p>
      <section class="card"><h3>Sending cells</h3><p class="hint">Click a vessel (or press its key) to send a waiting white cell up it; to send another kind, pick it in the panel first, then the vessel. Each cell walks out from the organ along the vessel.</p>
        <ul class="hint small">${UNITS.filter((u) => unitAllowed(s, u)).map((u) => `<li><b>${esc(unitName(u))}</b>: ${esc(UNIT_BLURB[u])}</li>`).join('')}</ul></section>
      <section class="card"><h3>White cells</h3><p class="hint">${s.infections ? `${s.infections} infected by hijacker viruses: each goes for the nearest lymph node on its vessel, and knocks it out for the rest of the wave if it gets there.` : 'Keep them clear of hijacker viruses: an infected cell knocks out the first lymph node it reaches.'}</p></section>`;
  } else {
    const L = levelDef(s), next = s.level + 1 < LEVELS.length ? s.level + 1 : -1;
    if (s.rogue && career.rogue) { const r = career.rogue; h = `<h2><small>${r.outbreak ? 'Daily Outbreak' : 'One Body, One Life'}</small>${r.over ? (r.over.won ? 'The body is saved' : 'The run is over') : `The ${esc(organTitle(s.level).toLowerCase())} ${s.level === 1 ? 'are' : 'is'} safe`}</h2><div class="start">${r.over ? (r.outbreak ? '<button data-act="outbreakPage" class="primary">Daily Outbreak</button>' : '<button data-act="rogueNew" class="primary">A new run</button>') : r.offer ? '<p class="hint">Choose a reward card on the map.</p>' : '<button data-act="rogueRoute" class="primary">On to the next organ</button>'}</div>`; }
    else if (inDefend()) {
      // a defending duel's end: its own result and ways on (never the career's next organ or restart)
      const held = s.phase === 'victory', kind = inInfectDefence() ? `${esc(shownName(infectDefence!.thread.friend))}'s infection` : defend!.building ? 'Testing a defence' : defend!.outbreak ? 'Survive this outbreak' : 'Hold against the AI';
      const ways = inInfectDefence() ? infectResultButtons(infectDefence!.thread.friend) : '<button data-act="duelRematch" class="primary">Rematch</button> <button data-act="duelsPage">Duels</button>';
      h = `<h2><small>${kind}</small>${held ? `The ${esc(organTitle(s.level).toLowerCase())} held` : `The ${esc(L.organ.toLowerCase())} has fallen`}</h2><div class="start">${ways}</div>`;
    }
    else if (s.endless && s.phase === 'victory') h = `<h2><small>Stage ${s.stage} cleared</small>The ${esc(organTitle(s.level).toLowerCase())} ${s.level === 1 ? 'are' : 'is'} safe</h2><div class="start"><button data-act="nextStage" class="primary">Stage ${s.stage + 1}: ${esc(LEVELS[stageLevel(s.stage + 1)].title)}</button></div>`;
    else h = `<h2><small>${s.phase === 'victory' ? 'Organ saved' : s.endless ? 'Endless run over' : `The ${L.organ.toLowerCase()} has failed`}</small>${s.phase === 'victory' ? `The ${esc(organTitle(s.level).toLowerCase())} ${s.level === 1 ? 'are' : 'is'} safe` : s.endless ? `${s.stage - 1} stage${s.stage === 2 ? '' : 's'} cleared` : 'Defeat'}</h2><div class="start">${s.phase === 'victory' && next >= 0 ? `<button data-act="level" data-level="${next}" class="primary">Next: ${esc(LEVELS[next].title)}</button> ` : ''}<button data-act="restart" ${s.phase === 'victory' && next >= 0 ? '' : 'class="primary"'}>${s.phase === 'victory' ? 'Play again' : s.endless ? 'Again' : s.level >= unlocked ? `Back to the ${esc(organTitle(Math.max(0, unlocked - 1)).toLowerCase())}` : 'Restart'}</button></div>`;
  }
  // the foot: Mastery (between waves) and Info, side by side
  const mastery = s.phase === 'prep' && !s.endless && !s.attack && (s.level > 0 || career.cleared[0]) ? `<button data-act="mastery" class="masteryBtn">Mastery · ${sealCount(progress, s.level)} of 3</button>` : '';
  if (inDefend()) h = (inInfectDefence() ? infectCardLine(infectDefence!.thread.friend, infectDefence!.thread.round) : '') + defendCardHtml(s, defend!.outbreak, defend!.building) + h;
  panel.innerHTML = forTouch(h + (info ? `<div class="panelFoot">${mastery}<button data-act="info" class="infoBtn" aria-expanded="${!infoEl.hidden}" aria-controls="info" title="${s.phase === 'prep' ? 'The organ, the levels, how to build' : 'This wave, and how it works'}">Info${s.phase === 'prep' ? '' : ': this wave'}</button></div>` : ''));
  infoBody.innerHTML = forTouch(info);
  const bar = cellBarHtml(); if (cellSqs.innerHTML !== bar) cellSqs.innerHTML = bar; cellBar.hidden = !bar; showCellInfo();
  if (!info && !infoEl.hidden) setInfo(false);
}

/** The combinations this build can set off now (for the first-hour tip). */
function readyCombos() {
  const known = shown(), cells = UNITS.filter((u) => unitAllowed(s, u) && known.units.includes(u));
  return comboStatus(s.nodes.filter((n) => !broken(n)).map((n) => ({ type: n.type, entry: map.entryOf(map.siteById(n.site).vessel) })), cells, known.nodes, {}).filter((c) => c.ready);
}
/** The vitals card at the head of the panel (src/vitalsPanel.ts): its own slot, refreshed every frame but rewritten
 *  only when what it shows changes. Its folds stay as the player left them. */
const vitalsOpen = { coming: true, combos: false };
let comingKey = '', comingList: Spawn[] = [];
/** What is coming: the next wave between waves (its spawns, worked out once a wave), what is still to arrive in one. */
function comingSpawns(): Spawn[] {
  if (s.phase === 'combat') return s.spawns;
  if (s.phase !== 'prep' || s.wave > totalWaves(s) || (s.attack && !s.plan)) return [];
  const key = `${s.level}:${s.wave}:${s.stage}:${s.vary}:${s.perks.mode}:${s.plan ? JSON.stringify(s.plan) : ''}`;
  if (key !== comingKey) { comingKey = key; comingList = s.plan ?? waveSpawns(s.wave, s.level, s.stage, s.perks.mode, s.vary); }
  return comingList;
}
/** The top bar's wave: its track to the boss, and the next wave's (or this wave's still to come) commonest pathogens. */
let hudOrganLevel = -1;
/** The full-window layout (style.css, "The game shell"): the map fills the window, the top bar, the ability tray and
 *  the side panel lie over it. For any landscape window big enough for it; a phone held sideways and a tall, narrow
 *  window keep their own stacked layouts. */
const shellQuery = matchMedia('(min-width: 700px) and (min-height: 480px) and (min-aspect-ratio: 11/10)');
const inShell = () => document.body.classList.contains('shell');
/** The side panel: 'auto' opens it between waves and folds it away while one is fought (the map takes its room),
 *  'pinned' keeps it open, 'slim' keeps it folded (Start wave then stands at the map's foot). Kept. */
type PanelMode = 'auto' | 'pinned' | 'slim';
let panelMode: PanelMode = 'auto';
try { const v = localStorage.getItem('dth-panel'); panelMode = v === 'slim' ? 'slim' : v === 'pinned' ? 'pinned' : 'auto'; } catch { /* no storage */ }
/** Opened by hand during a wave: it stays until the wave ends. */
let panelPeek = false;
/** Whether the panel must show whatever the player chose: an attack's plan and Launch, a replay's controls and the
 *  tutorial's highlighted buttons live in it. */
const panelForced = () => document.body.classList.contains('attacking') || !!watching || !!tut;
const panelOpen = () => panelForced() || panelMode === 'pinned' || panelPeek || (panelMode === 'auto' && s.phase !== 'combat');
let panelSig = '';
/** Bring the page's classes and the panel's buttons in line with the panel's state (every frame: the state follows
 *  the game's phase). */
function syncPanel() {
  if (s.phase !== 'combat') panelPeek = false;
  const shell = inShell(), open = panelOpen(), sig = `${shell}|${open}|${panelMode}|${panelForced()}|${s.phase === 'combat'}`;
  if (sig === panelSig) return;
  panelSig = sig;
  document.body.classList.toggle('panel-open', shell && open);
  // (the older wide layout, a window too tall and narrow for the shell: folded only by the player's own choice)
  document.body.classList.toggle('panel-slim', !shell && panelMode === 'slim' && !document.body.classList.contains('attacking'));
  const folded = shell ? !open : panelMode === 'slim';
  const b = $('btnPanel'), pin = $('btnPin') as HTMLButtonElement;
  b.textContent = folded ? '◂ Panel' : 'Panel ▸';
  b.title = folded ? 'Show the side panel' : 'Hide the side panel: the map takes its room';
  b.setAttribute('aria-pressed', String(folded));
  (b as HTMLButtonElement).hidden = shell && panelForced();
  pin.hidden = !shell || !open || panelForced();
  pin.setAttribute('aria-pressed', String(panelMode === 'pinned'));
  pin.title = panelMode === 'pinned' ? 'Pinned: the panel stays open during waves. Click to let it fold away when a wave starts.' : 'Pin the panel open: it stays during waves instead of folding away';
  if (!shell) window.dispatchEvent(new Event('resize')); // (the map's canvas fits its new size)
}
const applyPanel = () => { panelSig = ''; syncPanel(); };
const savePanel = () => { try { localStorage.setItem('dth-panel', panelMode === 'auto' ? 'full' : panelMode); } catch { /* no storage */ } };
$('btnPanel').addEventListener('click', () => {
  if (!inShell()) panelMode = panelMode === 'slim' ? 'auto' : 'slim';
  else if (panelOpen()) { if (s.phase === 'combat') { panelPeek = false; if (panelMode === 'pinned') panelMode = 'auto'; } else panelMode = 'slim'; }
  else if (s.phase === 'combat') panelPeek = true;
  else panelMode = 'auto';
  savePanel(); applyPanel();
});
$('btnPin').addEventListener('click', () => { panelMode = panelMode === 'pinned' ? 'auto' : 'pinned'; savePanel(); applyPanel(); });
/** What the play needs kept clear, on the screen as the view will settle: the vessels along their length, every site
 *  and the organ. */
function playCircles(): Circle[] {
  const f = vp.to, k = f.scale, out: Circle[] = [];
  for (const id of map.VESSEL_IDS) { const v = map.VESSELS[id]; for (let d = 0; d <= v.length; d += 36) { const q = map.pointAt(v, d), p = frameToScreen(f, q.x, q.y); out.push({ x: p.x, y: p.y, r: 36 * k }); } }
  for (const st of map.SITES) { const p = frameToScreen(f, st.x, st.y); out.push({ x: p.x, y: p.y, r: 42 * k }); }
  const L = levelDef(s), o = frameToScreen(f, map.HEART.x, map.HEART.y);
  { const ring = beadRing(L, organScale()); out.push({ x: o.x, y: o.y, r: (Math.max(ring.rx, ring.ry) + 14) * k }); }
  return out;
}
/** The notes and the boss's bar in the full-window layout: they lie over the map, so each takes the place along the
 *  map's edges that covers least of the play (a vessel's mouth, a site), worked out when the organ, the window or
 *  the note's size changes, and kept unless another place is clearly better. */
let noteSig = '', noteSpot: Spot | null = null, bossSpot: Spot | null = null, tipSpot: Spot | null = null;
function placeNotices() {
  const bossEl = $('bossBar');
  if (!inShell()) { if (noteSig) { noteSig = ''; noteSpot = bossSpot = tipSpot = null; for (const el of [noticesEl, bossEl, tipEl]) el.style.left = el.style.top = ''; tipEl.style.bottom = ''; } return; }
  const w = noticesEl.offsetWidth, h = Math.max(72, Math.ceil(noticesEl.offsetHeight / 24) * 24), bw = vp.bw, bh = vp.bh, ins = vp.insets;
  const bossW = bossEl.hidden ? 0 : bossEl.offsetWidth, bossH = bossEl.hidden ? 0 : bossEl.offsetHeight;
  // a tip floating over the map (not one moved into a result or pause card, or lying over the open panel's foot)
  const tipOn = !tipEl.hidden && tipEl.isConnected && !tipEl.classList.contains('inPlate') && !tipEl.classList.contains('onPanel') && tipEl.offsetWidth > 0, tipW = tipOn ? tipEl.offsetWidth : 0, tipH = tipOn ? tipEl.offsetHeight : 0;
  // (the other things that lie over the map: Start wave, the panel's tab and pin, the tutorial's callout)
  const c0 = canvas.getBoundingClientRect();
  const others = [$('fieldStart'), $('btnPanel'), $('btnPin'), coachEl].filter((el) => el && el.isConnected && !el.hidden && el.offsetWidth > 0).map((el) => { const r = el.getBoundingClientRect(); return { x: r.left - c0.left + r.width / 2, y: r.top - c0.top + r.height / 2, r: r.width / 2 + 8, ry: r.height / 2 + 8 }; });
  const sig = `${s.level}|${map.VESSEL_IDS.length}|${bw}|${bh}|${ins.top}|${ins.bottom}|${ins.right}|${w}|${h}|${bossW}|${bossH}|${tipW}|${tipH}|${others.map((b) => `${Math.round(b.x)},${Math.round(b.y)},${Math.round(b.r)},${Math.round(b.ry)}`).join(';')}`;
  if (sig === noteSig) return;
  noteSig = sig;
  // (a box is counted forty times over: a card covers bare vessel, or a site, long before it covers another card)
  const heavy = (bs: Circle[]) => Array.from({ length: 40 }, () => bs).flat();
  const play = playCircles(), boxes = [...others], x0 = 8, x1 = bw - ins.right - 8, y0 = ins.top + 2, y1 = bh - Math.max(ins.bottom, 76);
  // a tip takes clicks, so it keeps off the sites: at the map's foot on the left as it always was, unless it covers
  // less up either side
  if (tipOn) {
    const span = Math.max(0, bh - ins.bottom - 10 - y0 - tipH), spots: Spot[] = [];
    for (const u of [1, 0.55, 0.12]) { spots.push({ left: 10, top: Math.round(y0 + u * span) }); spots.push({ left: Math.round(x1 - tipW - 2), top: Math.round(y0 + u * span) }); }
    tipSpot = pickSpot(spots, tipW, tipH, [...play, ...heavy(others)], tipSpot);
    const op = (tipEl.offsetParent as HTMLElement | null)?.getBoundingClientRect() ?? c0;
    tipEl.style.left = `${Math.round(tipSpot.left + c0.left - op.left)}px`; tipEl.style.top = `${Math.round(tipSpot.top + c0.top - op.top)}px`; tipEl.style.bottom = 'auto';
    boxes.push({ x: tipSpot.left + tipW / 2, y: tipSpot.top + tipH / 2, r: tipW / 2 + 8, ry: tipH / 2 + 8 });
  } else if (tipSpot || tipEl.style.top) { tipSpot = null; tipEl.style.left = tipEl.style.top = tipEl.style.bottom = ''; }
  if (!w) { noteSig = ''; return; }
  const keep = [...play, ...heavy(boxes)];
  // the boss's bar: along the top, in the middle if no vessel comes in there
  if (bossW) {
    const mid = (x0 + x1 - bossW) / 2, span = Math.max(0, (x1 - x0 - bossW) / 2 - 96);
    bossSpot = pickSpot([0, -0.5, 0.5, -1, 1].map((u) => ({ left: Math.round(mid + u * span), top: y0 })), bossW, bossH, keep, bossSpot);
    bossEl.style.left = `${bossSpot.left}px`; bossEl.style.top = `${bossSpot.top}px`;
    keep.push({ x: bossSpot.left + bossW / 2, y: bossSpot.top + bossH / 2, r: bossW / 2 });
  }
  // the notes: down either side (the panel's tab stands at the top right)
  const span = Math.max(0, y1 - y0 - h), spots: Spot[] = [];
  for (const u of [0, 0.3, 0.6, 0.9]) { spots.push({ left: x0, top: Math.round(y0 + u * span) }); spots.push({ left: Math.round(x1 - w - (u ? 0 : 92)), top: Math.round(y0 + u * span) }); }
  noteSpot = pickSpot(spots, w, h, keep, noteSpot);
  noticesEl.style.left = `${noteSpot.left}px`; noticesEl.style.top = `${noteSpot.top}px`;
}
const applyShell = () => { document.body.classList.toggle('shell', shellQuery.matches); applyPanel(); };
shellQuery.addEventListener('change', applyShell);
applyShell();
$('fieldStart').addEventListener('click', () => { if (s.phase === 'prep' && act(s, 'start')) { closeSite(); lastSig = ''; } });
/** Start wave on the map, while the panel (with its own) is folded away. */
function renderFieldStart() {
  const b = $('fieldStart') as HTMLButtonElement;
  const on = gameShown && !watching && !inAttack() && !planning() && s.phase === 'prep' && (inShell() ? !panelOpen() : panelMode === 'slim' && matchMedia('(min-width: 981px) and (min-height: 541px)').matches);
  b.hidden = !on;
  if (on) { const c = canStartWave(s), t = `Start wave ${s.wave}`; if (b.textContent !== t) b.textContent = t; b.disabled = !c.ok; b.title = c.reason; }
}
function renderHudWave() {
  if (hudOrganLevel !== s.level) { hudOrganLevel = s.level; $('hudOrgan').style.backgroundImage = `url(${organPic(s.level)})`; }
  const total = totalWaves(s), done = Math.min(total, s.wave - 1 + (s.phase === 'combat' ? 0.5 : 0) + (s.phase === 'victory' ? 1 : 0));
  $('waveFill').style.width = `${Math.max(0, Math.min(100, (done / total) * 100))}%`;
  $('bossMark').hidden = !!s.endless || !!s.attack;
  let h = '';
  if (!waveHidden(s) && !s.attack && !watching) {
    h = threatIcons(4, 20);
  }
  setHtml($('threats'), h);
}
/** The coming wave's pathogens as icons, a boss first, then the most numerous. */
function threatIcons(max: number, size: number): string {
  const n = new Map<PathogenType, number>();
  for (const sp of comingSpawns()) n.set(sp.type, (n.get(sp.type) ?? 0) + 1);
  return [...n].sort((a, b) => Number(isBoss(b[0])) - Number(isBoss(a[0])) || b[1] - a[1]).slice(0, max)
    .map(([t, k]) => `<span class="th${isBoss(t) ? ' boss' : ''}" title="${esc(`${k} × ${CONFIG.pathogens[t].plural ?? CONFIG.pathogens[t].name}`)}">${icon(t, size)}${k > 1 ? `×${k}` : ''}</span>`).join('');
}
function vitalsCardHtml(): string {
  if (inAttack() || planning() || (s.phase !== 'prep' && s.phase !== 'combat')) return '';
  const L = levelDef(s), im = s.immune, inWave = s.phase === 'combat';
  // what is coming: the next wave between waves (its spawns, worked out once a wave), what is still to arrive in one
  const spawns = comingSpawns();
  const hide = waveHidden(s) || !!s.attack;
  const known = shown(), cells = UNITS.filter((u) => unitAllowed(s, u) && known.units.includes(u));
  const nodes = s.nodes.filter((n) => !broken(n)).map((n) => ({ type: n.type, entry: map.entryOf(map.siteById(n.site).vessel) }));
  return vitalsHtml({
    hp: s.heartHp, max: L.hp, bpm: ecgRate(s), act: im?.act ?? 0, actLevel: activationLevel(s), combo: im?.comboT && im.comboT > 0 ? im.combo : 0, inWave,
    coming: hide ? null : roster(spawns), comingCount: spawns.length,
    combos: comboStatus(nodes, cells, known.nodes, s.stats.combos ?? {}), vesselName, open: vitalsOpen,
  });
}
function renderVitalsCard() {
  const el = document.getElementById('vitalsCard');
  if (el) setHtml(el, vitalsCardHtml());
}
panel.addEventListener('toggle', (e) => {
  const d = e.target as HTMLElement;
  if (d instanceof HTMLDetailsElement && d.dataset.v && d.dataset.v in vitalsOpen) vitalsOpen[d.dataset.v as keyof typeof vitalsOpen] = d.open;
}, true);
/** Playing the infection, the top bar is yours, not the defender's: in place of its energy, the plan's budget (while
 *  planning) or your infection to spend (in the attack), and in place of its white cells, how many of yours are in and
 *  how much harm reached the organ. The defender's cells bar and immune meter go (src/attackUi.ts has your controls). */
function attackerHud() {
  const on = inAttack();
  if (document.body.classList.contains('attacking') !== on) { document.body.classList.toggle('attacking', on); applyPanel(); }
  const setText = (id: string, t: string) => { const el = $(id); if (el.textContent !== t) el.textContent = t; };
  if (!on) { setText('energyLabel', 'Energy'); setText('cellsLabel', 'White cells'); return; }
  cellBar.hidden = true;
  if (planning() && adraft) {
    const c = checkPlanCost(adraft.level, adraft.groups);
    setText('energyLabel', 'Budget'); setText('energy', `${c.cost} of ${c.budget}`);
    setText('cellsLabel', 'Your plan'); setText('cells', `${adraft.groups.reduce((a, g) => a + g.count, 0)} pathogens`);
    return;
  }
  const du = s.duel, L = levelDef(s), live = s.pathogens.filter((p) => p.hp > 0).length;
  setText('energyLabel', 'Infection'); setText('energy', du ? `${Math.floor(du.infection)} of ${reserveCapOf(s.level)}` : '–');
  setText('cellsLabel', 'Your pathogens'); setText('cells', `${live + s.spawns.length} in · harm ${L.hp - s.heartHp}/${L.hp}`);
}
/** Sets an element's markup only when it changes (the top bar is redrawn every frame). */
/** Set an element's contents only when they change: compared with what was last written here, never with what the
 *  browser reads back (it writes a picture's markup back differently, so that never matches, and a button rebuilt on
 *  every frame loses the click of anyone who presses it: the part pressed is gone before the release). */
const lastHtml = new WeakMap<HTMLElement, string>();
const setHtml = (el: HTMLElement, html: string) => { if (lastHtml.get(el) !== html) { lastHtml.set(el, html); el.innerHTML = html; } };
/** The top bar's buttons' pictures (20 × 20, in the page's ink): shown in the full-window layout, where the words go. */
const hudIc = (d: string) => `<svg class="ic" viewBox="0 0 20 20" aria-hidden="true">${d}</svg>`;
const HUD_IC = {
  pause: hudIc('<path d="M6.6 4.2v11.6M13.4 4.2v11.6" stroke-width="3"/>'),
  play: hudIc('<path class="fill" d="M6 3.6v12.8l10.4-6.4z"/>'),
  sound: hudIc('<path class="fill" d="M2.6 7.8h3.2l4.2-3.6v11.6l-4.2-3.6H2.6z"/><path d="M12.8 7.6q1.7 2.4 0 4.8M15.2 5.4q3.2 4.6 0 9.2"/>'),
  mute: hudIc('<path class="fill" d="M2.6 7.8h3.2l4.2-3.6v11.6l-4.2-3.6H2.6z"/><path d="M13 7.6l4.6 4.8M17.6 7.6L13 12.4"/>'),
  speed: hudIc('<path d="M3.6 5l5.2 5-5.2 5M10.6 5l5.2 5-5.2 5"/>'),
};
const pauseHtml = (paused: boolean) => `${paused ? HUD_IC.play : HUD_IC.pause}<span class="lbl">${paused ? 'Resume' : 'Pause'}</span>`;
/** The vitals in the top bar: the ECG strip, the beats a minute, and the organ's condition in a word, which flashes when
 *  critical. Entering the critical band in a wave also says so, once. */
let criticalFor: object | null = null;
function renderVitals() {
  const L = levelDef(s), cond = conditionOf(s.heartHp / L.hp), now = performance.now() / 1000;
  drawEcg($('ecg') as HTMLCanvasElement, s, L.hp, failProgress(s, now));
  const bpm = ecgRate(s);
  $('bpm').textContent = bpm ? `· ${bpm} a min` : '· flat';
  const band = $('hpBand'), word = BAND_NAMES[cond.band];
  if (band.textContent !== word) band.textContent = word;
  band.className = `band band-${cond.band}`;
  if (cond.critical && s.phase === 'combat' && criticalFor !== s) {
    criticalFor = s;
    notices.toast(`Critical: the ${L.organ.toLowerCase()} is failing. Every pathogen that reaches it now could end the game.`);
  }
  if (!cond.critical) criticalFor = null;
}
function renderHud() {
  const L = levelDef(s);
  setHtml($('title'), `<span class="pre">Defend the </span>${esc(organTitle(s.level))}`);
  if (watching) $('levelName').textContent = `Replay · ${watching.p.r.date}`;
  else if (inAttack()) { setHtml($('title'), `<span class="pre">Attack the </span>${esc(organTitle(s.level))}`); $('levelName').textContent = planning() ? (outbreakBuild?.infect ? 'Infect a Friend · drawing up an outbreak to send' : outbreakBuild ? 'Duel · drawing up an outbreak to share' : 'Duel · planning the attack') : 'Duel · you are the infection'; }
  else if (inInfectDefence()) $('levelName').textContent = `Infected by ${shownName(infectDefence!.thread.friend)} · standard conditions`;
  else if (inDefend()) $('levelName').textContent = `Duel · ${defend!.building ? 'a defence to share' : defend!.outbreak ? 'a shared outbreak' : 'against the AI'} · standard conditions`;
  else if (s.custom) $('levelName').textContent = `Custom challenge · ${CONFIG.difficulty[s.perks.mode ?? 'normal'].name}`;
  else if (s.rogue && career.rogue) $('levelName').textContent = `Run · organ ${career.rogue.path.length} of ${career.rogue.steps} · ${CONFIG.difficulty[career.rogue.difficulty].name}`;
  else $('levelName').textContent = `Level ${s.level + 1} of ${LEVELS.length} · ${CONFIG.difficulty[s.perks.mode ?? career.difficulty].name}${s.perks.mode && s.perks.mode !== career.difficulty ? ' replay' : ''}`;
  $('hpLabel').textContent = `${L.organ} health`;
  document.title = `Defend the ${organTitle(s.level)}`;
  $('hp').textContent = `${s.heartHp}/${levelDef(s).hp}`;
  $('hpbar').style.width = `${(s.heartHp / levelDef(s).hp) * 100}%`;
  $('hpbar').parentElement!.classList.toggle('low', s.heartHp / levelDef(s).hp <= 0.35);
  { // the organ's aid from the laboratory, beside its health: what is left of the reserve, and a second chance held
    const res = s.aid?.reserve ?? 0, sec = s.aid?.second ?? 0, el = $('aid'), key = `${res}:${sec}`;
    if (el.dataset.k !== key) {
      el.dataset.k = key; el.hidden = !res && !sec;
      el.innerHTML = (res ? `<b class="res">+${res}</b>` : '') + (sec ? `<b class="sec">${sec > 1 ? `${sec} ` : ''}↺</b>` : '');
      el.title = [res ? `Reserve: the next ${res} health a breach would take ${res === 1 ? 'is' : 'are'} absorbed.` : '', sec ? `Second chance${sec > 1 ? ` (${sec})` : ''}: the breach that would end the organ leaves it at 1 health.` : ''].filter(Boolean).join(' ');
      el.setAttribute('aria-label', el.title);
    }
  }
  renderVitals(); renderVitalsCard(); renderHudWave(); renderFieldStart();
  $('btnMenu').classList.toggle('badge', !s.attack && canBuy());
  { const left = s.phase === 'combat' ? s.pathogens.filter((p) => p.hp > 0).length + s.spawns.length : 0;
    const wv = (s.endless ? `${Math.min(s.wave, totalWaves(s))}/${totalWaves(s)} · stage ${s.stage}` : `${Math.min(s.wave, totalWaves(s))}/${totalWaves(s)}`) + (left ? `<span class="waveLeft"> · ${left} left</span>` : ''); // (how many are left goes on a phone: the panel says it)
    if ($('wave').innerHTML !== wv) $('wave').innerHTML = wv; }
  $('energy').textContent = String(s.energy);
  { // the energy readout at the head of the cells bar, where the eye is during a wave: bold while one is on, and a
    // brief green or amber flash as energy comes in or is spent
    const n = $('cellEnergyN'), box = $('cellEnergy'), was = Number(n.textContent);
    if (n.textContent !== String(s.energy)) {
      n.textContent = String(s.energy);
      if (s.phase === 'combat' && !motion.reduced) for (const el of [box, $('energy')]) { el.classList.remove('up', 'down'); void el.offsetWidth; el.classList.add(s.energy > was ? 'up' : 'down'); }
    }
    box.classList.toggle('live', s.phase === 'combat');
  }
  { // immune activation, beside the energy during a wave: a meter with its two lines, and what it does now
    const el = $('immune'), act = s.immune?.act ?? 0, lv = activationLevel(s), A = activationOf(s); // (as the upgrades and cards change it)
    el.hidden = s.phase !== 'combat' || !meterShown();
    if (!el.hidden) {
      $('immuneFill').style.width = `${act}%`;
      // its colour climbs with it: blue, turquoise, gold once heightened, orange past the warning, crimson in a storm
      const tone = lv === 'storm' ? '#a3202a' : act >= A.warn ? '#c8641e' : lv === 'heightened' ? '#b8902a' : act >= A.heightened / 2 ? '#2a8a8a' : '#2f6fa0';
      $('immuneFill').style.setProperty('--tone', tone);
      (el.querySelector('.m1') as HTMLElement).style.left = `${A.heightened}%`; (el.querySelector('.m2') as HTMLElement).style.left = `${A.storm}%`;
      const word = lv === 'storm' ? `storm! +${Math.round((A.stormDamage - 1) * 100)}%` : lv === 'heightened' ? `+${Math.round((A.heightenedDamage - 1) * 100)}%` : act >= A.warn ? 'high' : 'calm';
      if ($('immuneWord').textContent !== word) $('immuneWord').textContent = word;
      el.className = `act-${lv}`;
    }
  }
  $('gold').textContent = String(career.gold);
  setHtml($('cells'), unitAllowed(s, 'white') ? `${s.stock.white} waiting${s.phase === 'combat' ? `<span class="cellsOut"> · ${aliveCells(s).filter((c) => c.kind === 'white').length} out</span>` : ''}` : 'none');
  attackerHud();
  // IgE nodes that burnt out: say so once, and close a popover left open on their site
  if (s.phase === 'prep' && s.spent.length && spentToasted !== s.wave) {
    spentToasted = s.wave;
    if (view.selectedSite && s.spent.some((x) => x.site === view.selectedSite)) closeSite();
    toast(s.spent.length === 1 ? `IgE spent: the site beside the ${vesselName(siteById(s.spent[0].site).vessel).toLowerCase()} is free again.` : `${s.spent.length} IgE nodes spent: their sites are free again.`);
  }
  setHtml($('btnPause'), pauseHtml(watching ? watching.paused : s.paused));
  $('btnPause').setAttribute('aria-label', (watching ? watching.paused : s.paused) ? 'Resume' : 'Pause');
  ($('btnRestart') as HTMLButtonElement).hidden = !!s.rogue || !!watching; // one body, one life: a run's organ is never restarted
  ($('btnPause') as HTMLButtonElement).disabled = watching ? playbackOver(watching.p) : s.phase !== 'combat';
  $('btnPause').title = s.phase === 'combat' ? `Pause (${keyLabel(settings.keys.pause)})` : 'Nothing moves between waves: pause during a wave';
  // on a phone the words in .wide go and the note in .narrow shows, so the four buttons fit one row
  setHtml($('btnSpeed'), `${HUD_IC.speed}<span class="wide">Speed </span><b>×${watching ? watching.speed : s.speed}</b>`); // (a replay plays at its own speed)
  $('btnSpeed').setAttribute('aria-label', `Game speed: ×${watching ? watching.speed : s.speed}`);
  setHtml($('btnSound'), `${isMuted() ? HUD_IC.mute : HUD_IC.sound}<span class="lbl"><span class="wide">Sound: </span><span class="narrow" aria-hidden="true">${isMuted() ? '🔇' : '🔊'}</span> ${isMuted() ? 'off' : 'on'}</span>`);
  $('btnSound').setAttribute('aria-label', `Sound: ${isMuted() ? 'off' : 'on'}`);
  $('btnSound').setAttribute('aria-pressed', String(!isMuted()));
  document.body.dataset.phase = s.phase;
}

let spentToasted = 0;
let overlaySig = '';
/** The defeat screen's explanation: where the damage came from, and what would have helped. */
function defeatAdvice(): string {
  const sum = leakSummary(s), organ = esc(levelDef(s).organ.toLowerCase());
  // what to try next, from what happened here (src/advice.ts): where it came in, how it was guarded, what went unused
  const tips = defeatTips(s, map.entryOf, vesselName, feverShown() && !s.attack && !tut);
  const list = tips.length ? `<div class="tip tips"><b>Try next time</b><ol>${tips.map((t) => `<li data-tip="${t.id}">${esc(t.text)}</li>`).join('')}</ol></div>` : '';
  if (!sum) return `<p>Too many pathogens reached the ${organ}.</p>${list}`;
  if (sum.kind === 'remake') return `<p>${Math.round(sum.share * 100)}% of the damage was the ${organ} remaking lost white cells.</p>${list}`;
  const st = CONFIG.pathogens[sum.type], who = st.boss ? `the ${esc(st.name.toLowerCase())}` : st.taxon ? `<i>${esc(st.plural)}</i>` : esc(st.plural.toLowerCase());
  const where = `${Math.round(sum.share * 100)}% of the damage came up the ${esc(map.entryDef(sum.vessel).name.toLowerCase())}`;
  return `<p>${where}, and ${who} did the most harm.</p>${list}`;
}
/** The defeat card's offer of help (src/firstHour.ts): after a loss on the next organ to clear, with tries left. */
function assistHtml(triesLeftNow: number): string {
  if (triesLeftNow <= 0 || !countsTries(career, s) || s.attack || !assistOffered(s.level, frontier(career), triesUsed(career, s.level))) return '';
  const n = assistEnergy(levelDef(s).startEnergy), organ = esc(organTitle(s.level).toLowerCase());
  if (career.assist === s.level) return `<p class="assistOn">Help is on for the ${organ}: each try starts with ${n} more energy and ${ASSIST.white} more white cell, until you clear it.</p>`;
  return `<div class="assistOffer"><p><b>Struggling?</b> Take help for the next tries: ${n} more energy and ${ASSIST.white} more white cell at the start of each, until you clear the ${organ}.</p><button data-act="assistRestart">Restart with help</button></div>`;
}
/** After the third organ cleared, once: the victory card asks how the game is going. */
let feedbackOfferFor: State | null = null;
/** The feedback card's words while a rating is chosen (the page is redrawn). */
let fbDraft = '';
function feedbackAskHtml(): string {
  const cleared = career.cleared.filter(Boolean).length;
  if (feedbackOfferFor !== s) {
    if (!shouldAskFeedback(cleared, !!career.feedbackAsked) || s.endless || s.attack) return '';
    feedbackOfferFor = s; career.feedbackAsked = true; saveNow();
  }
  return `<div class="feedbackAsk"><p>Three organs cleared. <b>How is the game going?</b> A quick word helps.</p><button data-act="feedback">Tell us</button></div>`;
}
/** The heart cleared for the first time: what opens now, the kinds it held back and the modes. */
function heartOpensHtml(): string {
  if (s.level !== 0 || !lastFirstClear || s.attack || s.endless || s.daily || s.custom) return '';
  const later = (['ifn', 'cmp', 'igd'] as const).map((t) => `${CONFIG.nodes[t].short} from ${LEVELS[CONFIG.nodes[t].from ?? 0]?.title.toLowerCase() ?? 'later organs'}`);
  return `<div class="opens"><b>Now open</b><p>IgE (the heavy hitter), lymphocytes, mast cells and basophils (the amplifiers) join your defences; then ${esc(later.join(', '))}.</p><p>One Body, One Life, the Daily Outbreak and your own challenges are on the title page.</p></div>`;
}
/** Share and Picture, for an end screen's "More" (the invitation to infect a friend is a primary action there). */
const shareOnly = () => (!watching && (s.phase === 'victory' || s.phase === 'defeat') ? '<button data-act="shareOrgan">Share</button> <button data-act="shareOrganImage">Picture</button> ' : '');
/** An end screen's actions: up to three that matter most (what to play next, the laboratory, a friend to infect), and
 *  the rest folded away under "More"; both lie in one foot that stays in sight at the bottom of a long plate.
 *  `lab`: the research the laboratory opens at. */
function endActions(first: string, more: string, labAt?: UpgradeId): string {
  const infect = infectShown() ? '<button data-act="infectPage">Infect a Friend</button>' : '';
  return `<div class="endFoot"><div class="endActions">${first}<button data-act="lab"${labAt ? ` data-up="${labAt}"` : ''}${canBuy() ? ' class="badge"' : ''}>Research Laboratory</button>${infect}</div>
    <details class="more"><summary>More</summary><div>${more}</div></details></div>`;
}
/** The debrief of the organ just ended (src/debrief.ts): the gold, what did the most work, what did the most harm, what
 *  is new in the laboratory, and the research recommended for the weakness the game really showed. `earned`: the gold
 *  line as that screen words it. `own`: false where the career's research does not count (the shared challenges). */
function debriefHtml(earned: string, o: { own?: boolean; gold?: boolean } = {}): { html: string; labAt?: UpgradeId } {
  const d = debriefOf(career, s), own = o.own !== false, a = own ? d.advice : null, won = s.phase === 'victory';
  // (what this organ's gold put within reach, less whatever has been bought or outspent since: the line stays true)
  const within = withinGold(career), fresh = lastLabNews.fresh.filter((id) => within.includes(id));
  const news = [
    ...lastLabNews.opened.map((x) => `<b>${esc(DEPT_INFO[x].name)}</b> has opened`),
    ...(fresh.length ? [`${fresh.length} more research within your gold (${fresh.slice(0, 3).map((id) => esc(UPGRADES[id].name)).join(', ')}${fresh.length > 3 ? ', …' : ''})`] : []),
  ];
  const kind = a ? trainedKind(a.id) : null;
  const pic = a ? (kind ? `<img alt="" src="${nodeIcon(kind)}" width="40" height="31">` : labArt(RESEARCH_ART[a.id] ?? DEPT_ART[DEPT_OF[a.id]])) : '';
  const price = a ? (a.stand.state === 'affordable' ? `${COIN}${a.stand.price} gold · within your gold` : `${COIN}${a.stand.price} gold · ${a.stand.price - career.gold} more needed`) : '';
  const advice = a ? `<button class="advice" data-act="lab" data-up="${a.id}" data-room="${DEPT_OF[a.id]}"><span class="adviceMedal">${pic}</span><span class="adviceText">${d.finding ? `<small>${esc(d.finding.said)}</small>` : ''}<b>Recommended research: ${esc(UPGRADES[a.id].name)}${a.stand.max > 1 ? ` ${roman(a.stand.rank + 1)}` : ''}</b><span>${esc(a.next)}${a.toward ? ` It is the way to ${esc(UPGRADES[a.toward].name)}.` : ''}</span><em>${price}</em></span></button>`
    : own && d.finding ? `<p class="adviceNone">${esc(d.finding.said)}</p>` : '';
  const when = !own ? 'This mode is played with the standard research kit: your own research and doctrine do not count in it.'
    : won || lastRunEnded || !canRetry() ? 'Research bought now counts from the next organ you start.' // (a run that has ended has no wave to retry)
    : 'Research bought now counts at once, in a retry of this wave too. A doctrine, and research its page marks “from the next organ”, begin when an organ is started or restarted.';
  return { ...(a ? { labAt: a.id } : {}), html: `<section class="debrief">
      <dl class="facts">
        ${o.gold === false ? '' : `<div class="goldFact"><dt>Gold earned</dt><dd>${earned}</dd></div>
        <div class="goldFact"><dt>Gold in all</dt><dd><b>${career.gold}</b></dd></div>`}
        <div><dt>Most effective</dt><dd>${d.tower ? `<b>${esc(d.tower.name)}</b> on the ${esc(vesselName(d.tower.vessel).toLowerCase())} · ${d.tower.kills} kill${d.tower.kills === 1 ? '' : 's'}` : 'No node made a kill'}</dd></div>
        <div><dt>Most dangerous</dt><dd>${d.danger ? `<b>${esc(d.danger.name)}</b> · cost ${d.danger.health} health` : 'Nothing got through'}</dd></div>
      </dl>
      ${news.length ? `<p class="labNews"><b>New in the laboratory:</b> ${news.join(' · ')}.</p>` : ''}${advice}
      <p class="sub when">${when}</p>
    </section>` };
}
function renderOverlay() {
  if (watching) { renderWatchOverlay(); return; }
  // the organ's last moments play out on the map before the defeat screen
  if (failing(s, performance.now() / 1000)) { overlay.hidden = true; return; }
  const sig = `${s.phase}|${s.paused}|${inAttack() ? attackOutcome(s) : ''}|${planning()}`;
  if (sig === overlaySig) return;
  overlaySig = sig;
  if (planning()) { overlay.hidden = true; overlay.innerHTML = ''; return; }
  if (inAttack()) {
    const out = attackOutcome(s);
    if (out !== 'running') { settleAttack(); overlay.hidden = false; overlay.className = out === 'won' ? 'victory' : 'defeat'; overlay.innerHTML = attackResultHtml(s, attack!.draft, out === 'won', match!, ` ${replayBtn()}${infectBtn()}`); lastSig = ''; }
    else if (s.paused) { overlay.hidden = false; overlay.className = 'paused'; overlay.innerHTML = '<div class="plate"><h2>Paused</h2><button data-act="resume" class="primary">Resume</button> <button data-act="attackReplan">Give up this attack (it counts as held)</button></div>'; }
    else { overlay.hidden = true; overlay.innerHTML = ''; }
    return;
  }
  if (inDefend() && (s.phase === 'victory' || s.phase === 'defeat')) {
    overlay.hidden = false; overlay.className = s.phase;
    const res = defendResultHtml(s, defend!.outbreak, s.phase === 'victory', defend!.vs, ` ${replayBtn()}${inInfectDefence() ? '' : infectBtn()}`);
    // (against a friend's infection, revenge and the reply come first: the rematch steps back)
    overlay.innerHTML = inInfectDefence() ? res.replace('<button data-act="duelRematch" class="primary">', `${infectResultButtons(infectDefence!.thread.friend)} <button data-act="duelRematch">`) : res;
    return;
  }
  const L = levelDef(s), org = organTitle(s.level).toLowerCase(), plural = s.level === 1 ? 'are' : 'is';
  if (s.rogue && career.rogue && (s.phase === 'victory' || s.phase === 'defeat')) {
    // an organ of a One Body, One Life run: a reward card to choose, or the run's end
    const r = career.rogue, L = levelDef(s), won = s.phase === 'victory', safe = `The ${esc(organTitle(s.level).toLowerCase())} ${s.level === 1 ? 'are' : 'is'} safe`;
    overlay.hidden = false; overlay.className = won ? 'victory' : 'defeat';
    // (the run's own summary gives its gold; a Daily Outbreak is played with the standard kit, so no research is advised)
    const db = r.over ? debriefHtml('', { gold: false, own: !r.outbreak }) : null;
    if (r.over) overlay.innerHTML = `<div class="plate"><p class="kicker">${r.outbreak ? `Daily Outbreak · ${esc(r.outbreak)}` : 'One Body, One Life'}</p><div class="flourish${r.over.won ? '' : ' lost'}"></div><h2>${r.over.won ? 'The body is saved' : `The ${esc(L.organ.toLowerCase())} has failed: the run is over`}</h2>${r.over.won ? `<p>${esc(CONFIG.pathogens[CONFIG.finalBoss.type].name)} is beaten, and ${esc(PATIENTS[r.patient].short.toLowerCase())} lives.</p>` : defeatAdvice()}${runSummaryHtml(r)}${vsResult(r)}${organSummaryHtml(s, vesselName)}
      <p class="outbreakGrid">${runGrid(r)}</p><p><button data-act="shareRun">Share the result</button> <button data-act="shareRunImage">Picture</button>${r.outbreak ? '' : ' <button data-act="challengeLink">Challenge a friend</button>'}</p>
      ${db!.html}${endActions(r.outbreak ? '<button data-act="outbreakPage" class="primary">Daily Outbreak</button>' : '<button data-act="rogueNew" class="primary">A new run</button>', `${r.outbreak ? '' : '<button data-act="rogueBoard">Your runs</button> '}${replayBtn()}${shareOnly()}<button data-act="mainMenu">Main menu</button>`, db!.labAt)}</div>`;
    else if (won) overlay.innerHTML = `<div class="plate"><p class="kicker">One Body, One Life · organ ${r.path.length} of ${r.steps}</p><div class="flourish"></div><h2>${safe}</h2><p>${esc(L.organ)} health ${s.heartHp}/${startHp(r, s.level)} · ${destroyed(s.killed)} · ${bodyBar(r)}</p>${organSummaryHtml(s, vesselName)}
      ${r.offer?.length ? `<h3>Choose a reward</h3><div class="runCards">${r.offer.map((id) => cardHtml(id, `data-act="rogueCard" data-id="${id}"`)).join('')}</div><p><button data-act="rogueCard">No card</button></p>` : '<button data-act="rogueRoute" class="primary">On to the next organ</button>'}${replayBtn() ? `<p>${replayBtn()}</p>` : ''}</div>`;
  } else if (s.custom && (s.phase === 'victory' || s.phase === 'defeat')) {
    const won = s.phase === 'victory', c = readCustom(s.custom);
    overlay.hidden = false; overlay.className = won ? 'victory' : 'defeat';
    overlay.innerHTML = `<div class="plate"><p class="kicker">Custom challenge</p><div class="flourish${won ? '' : ' lost'}"></div><h2>${won ? `The ${esc(org)} ${plural} safe` : `The ${esc(L.organ.toLowerCase())} has failed`}</h2>
      <p>${c ? esc(customName(c)) : ''}${won ? ` · ${s.heartHp}/${L.hp} health left` : ''} · ${destroyed(s.killed)}</p>
      ${customVs ? `<p class="vs"><b>${won && s.heartHp > customVs.hp ? 'You beat your challenger.' : won && s.heartHp === customVs.hp ? 'A tie with your challenger.' : 'Your challenger did better.'}</b> They kept ${customVs.hp} of ${customVs.of}.</p>` : ''}
      ${won ? '' : defeatAdvice()}${organSummaryHtml(s, vesselName)}
      ${debriefHtml('<b>0</b> <small>a custom challenge pays none</small>', { own: false }).html}
      ${endActions(!won && canRetry() ? `<button data-act="retry" class="primary">Retry wave ${s.wave}</button>` : '<button data-act="restart" class="primary">Play it again</button>', `${!won && canRetry() ? '<button data-act="restart">Play it again</button> ' : ''}${replayBtn()}${shareOnly()}<button data-act="mainMenu">Main menu</button>`)}</div>`;
  } else if (s.daily && (s.phase === 'victory' || s.phase === 'defeat')) {
    const won = s.phase === 'victory', d = dailyFor(s.daily), M = DAILY_MODS[d.mod];
    overlay.hidden = false; overlay.className = won ? 'victory' : 'defeat';
    overlay.innerHTML = `<div class="plate"><p class="kicker">Daily challenge · ${esc(s.daily)} · ${esc(M.name)}</p><div class="flourish${won ? '' : ' lost'}"></div><h2>${won ? `The ${esc(org)} ${plural} safe` : `The ${esc(L.organ.toLowerCase())} has failed`}</h2>
      ${won ? (lastDaily && !lastDaily.again ? `<p class="gold">+${lastDaily.paid} gold${lastDaily.streak > 1 ? ` · a ${lastDaily.streak}-day streak` : ''} · ${career.gold} in all</p><p class="sub">Come back tomorrow for a new one.</p>` : `<p class="sub">Today's gold was already won: this one was for fun.</p>`) : `${defeatAdvice()}<p class="sub">Losing the daily costs nothing: try it again.</p>`}
      ${organSummaryHtml(s, vesselName)}
      ${debriefHtml(won && lastDaily && !lastDaily.again ? `<b>+${lastDaily.paid}</b>` : '<b>0</b>', { own: false }).html}
      ${endActions(!won && canRetry() ? `<button data-act="retry" class="primary">Retry wave ${s.wave}</button>` : `<button data-act="restart" class="primary">${won ? 'Play it again' : 'Start it again'}</button>`, `${!won && canRetry() ? '<button data-act="restart">Start it again</button> ' : ''}${replayBtn()}${shareOnly()}<button data-act="mainMenu">Main menu</button>`)}</div>`;
  } else if (s.phase === 'victory' && !s.endless) {
    lastSig = '';
    const next = s.level + 1 < LEVELS.length ? s.level + 1 : -1;
    overlay.hidden = false; overlay.className = 'victory';
    const sealNames = lastSeals.map((id) => (id === 'stewardship' ? STEWARDSHIP.title : SEALS[L.id].find((x) => x.id === id)?.title ?? id));
    const st = organStars(career, s.level), db = debriefHtml(`<b>+${lastPaid}</b>`);
    const more = `<button data-act="restart">Play again</button> <button data-act="atlasPage">Atlas page</button> ${replayBtn()}${shareOnly()}<button data-act="mainMenu">Main menu</button>`;
    overlay.innerHTML = `<div class="plate">${feedbackAskHtml()}<p class="kicker">Level ${s.level + 1} complete</p><div class="flourish"></div><h2>The ${esc(org)} ${plural} safe</h2><p class="starRow" aria-label="${st} of 3 stars">${[0, 1, 2].map((i) => `<span class="${i < st ? 'on' : ''}" style="animation-delay:${0.35 + i * 0.3}s">★</span>`).join('')}</p>${lastBests.length ? `<p class="newBest"><span class="bossTag">NEW BEST</span> ${lastBests.map((b) => b.kind === 'health' ? `most health left: ${b.now} (was ${b.was})` : `fewest leaks: ${b.now} (was ${b.was})`).join(' · ')}</p>` : ''}<p>${esc(L.organ)} health ${s.heartHp}/${L.hp} · ${destroyed(s.killed)}</p>${organSummaryHtml(s, vesselName)}${resistNote()}${spreadNote()}${sealNames.length ? `<p class="sealsWon"><b>Seal${sealNames.length === 1 ? '' : 's'} earned:</b> ${sealNames.map(esc).join(', ')}${lastSeals.includes('stewardship') ? ' (the Burst treatment is unlocked)' : ''}</p>` : ''}${heartOpensHtml()}${db.html}${lastExtras.length || lastStarsGained ? `<p class="extras">${lastExtras.map(esc).join(' · ')}${lastStarsGained ? `${lastExtras.length ? ' · ' : ''}<b>+${lastStarsGained} ★</b> (${starsOf(career)} in all)` : ''}</p>` : ''}${next >= 0 ? `<p>${lastFirstClear ? 'Unlocked' : 'Next'}: <b>${esc(LEVELS[next].title)}</b>. ${esc(LEVELS[next].tagline)}</p>${endActions(`<button data-act="level" data-level="${next}" class="primary">Next organ</button>`, more, db.labAt)}` : endlessOpen(career) ? `<p><b>Every organ is safe.</b> The whole body has been defended.${lastFirstClear ? ' <b>Endless is open</b>: organ after organ, each bigger than the last.' : ''}</p>${endActions('<button data-act="endlessStart" class="primary">Start endless</button>', more, db.labAt)}` : `<p>Clear every organ to complete the career and open Endless: ${career.cleared.filter(Boolean).length} of ${LEVELS.length} cleared.</p>${endActions('<button data-act="restart" class="primary">Play again</button>', `<button data-act="atlasPage">Atlas page</button> ${replayBtn()}${shareOnly()}<button data-act="mainMenu">Main menu</button>`, db.labAt)}`}</div>`;
  } else if (s.phase === 'defeat' && s.endless) {
    // an endless run ends here: how far it got, and where that puts it on the board
    const stages = s.stage - 1, board = career.endless[career.difficulty] ?? [], best = board[0]?.stages ?? stages;
    overlay.hidden = false; overlay.className = 'defeat';
    overlay.innerHTML = `<div class="plate"><p class="kicker">Endless · fell on stage ${s.stage}, the ${esc(org)}</p><h2>${stages} stage${stages === 1 ? '' : 's'} cleared</h2>
      <p>${lastPlace === 1 ? '<b>A new best!</b>' : lastPlace ? `<b>#${lastPlace}</b> on your ${esc(CONFIG.difficulty[career.difficulty].name.toLowerCase())} board (best: ${best} stages).` : `Not in your top ${CONFIG.endless.boardSize} (best: ${best} stages).`}</p>
      ${defeatAdvice()}${organSummaryHtml(s, vesselName)}
      ${(() => { const db = debriefHtml(`<b>+${lastPaid}</b> <small>for the waves survived</small>`); return db.html + endActions('<button data-act="restart" class="primary">Again</button>', `<button data-act="endlessBoard">Leaderboard</button> ${replayBtn()}${shareOnly()}<button data-act="mainMenu">Main menu</button>`, db.labAt); })()}</div>`;
  } else if (s.phase === 'victory' && s.endless) {
    lastSig = '';
    const k = s.stage + 1, nl = stageLevel(k);
    overlay.hidden = false; overlay.className = 'victory';
    overlay.innerHTML = `<div class="plate"><p class="kicker">Endless · stage ${s.stage} cleared</p><h2>The ${esc(org)} ${plural} safe</h2><p>${esc(L.organ)} health ${s.heartHp}/${L.hp}${lastPaid ? ` · <span class="gold">+${lastPaid} gold</span>` : ''}</p>
      <p>Next, stage ${k}: <b>${esc(LEVELS[nl].title)}</b>, with longer vessels, tougher pathogens and bosses at random.</p>
      <button data-act="nextStage" class="primary">Stage ${k}</button></div>`;
  } else if (s.phase === 'defeat' && lastRunEnded) {
    overlay.hidden = false; overlay.className = 'defeat';
    overlay.innerHTML = `<div class="plate"><p class="kicker">Wave ${s.wave} · try ${TRIES} of ${TRIES}</p><div class="flourish lost"></div><h2>Your run is over</h2><p>The ${esc(L.organ.toLowerCase())} has failed for the third time. Back to your checkpoint, the ${esc(organTitle(lastCheckpoint).toLowerCase())}: it locks again, with every organ after it.</p>${organSummaryHtml(s, vesselName)}${resistNote()}${spreadNote()}${(() => { const db = debriefHtml(lastGoldLost ? `<b>−${lastGoldLost}</b> <small>all you held</small>` : '<b>0</b> <small>no gold to lose</small>'); return `${db.html}<p class="sub">Your research, stars, records and the Atlas are kept.</p>${endActions(`<button data-act="level" data-level="${lastCheckpoint}" class="primary">Back to the ${esc(organTitle(lastCheckpoint).toLowerCase())}</button>`, `${replayBtn()}${shareOnly()}<button data-act="mainMenu">Main menu</button>`, db.labAt)}`; })()}</div>`;
  } else if (s.phase === 'defeat') {
    const tl = triesCount() ? TRIES - triesUsed(career, s.level) : -1;
    overlay.hidden = false; overlay.className = 'defeat';
    overlay.innerHTML = `<div class="plate"><p class="kicker">Wave ${s.wave}${tl >= 0 ? ` · ${triesText()}` : ''}</p>${tl >= 0 ? `<p class="triesLeft"><b>${tl} ${tl === 1 ? 'try' : 'tries'} left.</b> ${tl === 1 ? `If the next fails too, your run ends: back to your checkpoint, the ${esc(organTitle(checkpointFor(s.level)).toLowerCase())}, and your gold is lost.` : 'Retry or restart to use the next.'}</p>` : ''}<div class="flourish lost"></div><h2>The ${esc(L.organ.toLowerCase())} has failed</h2>${defeatAdvice()}${assistHtml(tl)}${organSummaryHtml(s, vesselName)}${resistNote()}${spreadNote()}${(() => { const db = debriefHtml(`<b>+${lastPaid}</b> <small>for ${s.wave - 1} wave${s.wave === 2 ? '' : 's'} cleared${lastGoldLost ? `, −${lastGoldLost} for the failed organ` : ''}</small>`); return db.html + endActions(canRetry() ? `<button data-act="retry" class="primary">Retry wave ${s.wave}</button>` : '<button data-act="restart" class="primary">Restart the organ</button>', `${canRetry() ? '<button data-act="restart">Restart the organ</button> ' : ''}<button data-act="atlasPage">Atlas page</button> ${replayBtn()}${shareOnly()}<button data-act="mainMenu">Main menu</button>`, db.labAt); })()}</div>`;
  } else if (s.paused) {
    overlay.hidden = false; overlay.className = 'paused';
    const left = triesLeft(), dis = left ? '' : `disabled title="${NO_TRIES}"`;
    overlay.innerHTML = `<div class="plate"><h2>Paused</h2>${triesCount() ? `<p class="kicker">${triesText()}</p>` : ''}<button data-act="resume" class="primary">Resume</button> ${canRetry() ? `<button data-act="retry" ${dis}>Retry this wave</button> ` : ''}${s.rogue ? '' : `<button data-act="restart" ${dis}>Restart the organ</button> `}<button data-act="guide">Field Guide</button><p class="sub">${s.rogue ? 'One body, one life: an organ of a run has no retries and no restarts.' : 'Retry goes back to the start of this wave\'s build; restarting keeps the gold the organ has earned so far.'}${triesCount() ? ` On the next organ to clear, each retry or restart uses one of its ${TRIES} tries${left ? '' : ': none are left'}.` : ''}</p></div>`;
  } else { overlay.hidden = true; overlay.innerHTML = ''; }
}

/** The pressure on the defence, for the music: pathogens in the last stretch of their vessel, how many there are, the
 *  health gone, a boss. Between waves only the health counts. */
function musicPressure(): number {
  const health = s.heartHp / Math.max(1, levelDef(s).hp);
  if (s.phase !== 'combat') return musicPressureOf({ near: 0, count: 0, health, boss: false });
  let near = 0, boss = false;
  for (const p of s.pathogens) {
    if (p.hp <= 0) continue;
    if (CONFIG.pathogens[p.type].boss) boss = true;
    if (p.s >= (map.VESSELS[p.vessel]?.length ?? Infinity) * 0.7) near++;
  }
  return musicPressureOf({ near, count: s.pathogens.length, health, boss });
}
function refresh(now: number) {
  if (view.target && (s.phase !== 'combat' || menuPage)) view.target = null;
  const sig = watching ? watchSig() : signature();
  if (sig !== lastSig) { lastSig = sig; if (watching) renderWatchPanel(); else renderPanel(); }
  renderHud();
  renderOverlay();
  renderCoach();
  renderOrganTag();
  // (a node looked at during a wave stays open until the wave ends; anything else open closes when one starts)
  if (s.phase !== 'prep' && !popover.hidden && !organCardOpen && !(s.phase === 'combat' && nodePeek && view.selectedSite && nodeAt(s, view.selectedSite))) closeSite();
  else if (s.phase === 'prep' && nodePeek) closeSite(); // (the wave over: its read-only view goes)
  // the music follows the game: calm between waves and in the menu, quicker in a wave, darker under a boss
  setMusicMood(menuPage || s.phase !== 'combat' ? 'calm' : s.pathogens.some((p) => p.hp > 0 && CONFIG.pathogens[p.type].boss) ? 'boss' : 'wave');
  setMusicPressure(menuPage ? 0 : musicPressure());
  // the ambience: blood flow pulsing with the organ's beat, fuller in a wave, faint in the menus, fading as it fails
  const ambience = !gameShown ? 0.5 : watching ? 0.4 : s.phase === 'defeat' ? 0.12 : menuPage ? 0.35 : s.phase === 'combat' ? 1 : s.phase === 'prep' ? 0.6 : 0.3;
  setAmbience(ambience, gameShown && !inAttack() ? ecgRate(s) : 66);
  syncPanel();
  resize();
  vp.step(Math.max(0, Math.min(0.1, (now - lastViewAt) / 1000)), motion.reduced); lastViewAt = now;
  placeNotices();
  setView(ctx);
  view.levelGold = s.phase === 'prep' && !tut ? s.energy : 0;
  // a boss coming onto the map: the view leans briefly towards it and settles back (not with reduced motion)
  for (const p of s.pathogens) if (CONFIG.pathogens[p.type].boss && !bossesSeen.has(p.id)) {
    bossesSeen.add(p.id);
    const q = pathogenPos(p), c = levelDef(s).map.center, d = Math.hypot(q.x - c.x, q.y - c.y) || 1;
    if (!motion.reduced && s.phase === 'combat') nudge = { dx: (q.x - c.x) / d, dy: (q.y - c.y) / d, at: now };
  }
  const nk = nudge ? (now - nudge.at) / 1200 : 1;
  if (nudge && nk < 1) { const k = Math.sin(Math.PI * nk) * 16; ctx.save(); ctx.translate(-nudge.dx * k, -nudge.dy * k); } // (map units: the canvas is already scaled to the map)
  draw(ctx, s, view, now / 1000);
  if (nudge && nk < 1) ctx.restore(); else nudge = null;
}

let last = performance.now(), preparedFor = -1, lastViewAt = performance.now(), booted = false;

// ── A text description of the map for screen readers, updated as the wave goes ──
let mapSig = '';
function describeMap() {
  const L = levelDef(s), on = s.pathogens.filter((p) => p.hp > 0 && p.s > 0);
  const byEntry = map.ENTRY_IDS.map((e) => [map.entryDef(e).name, on.filter((p) => map.entryOf(p.vessel) === e).length] as const).filter(([, n]) => n);
  const text = `${L.title}, wave ${s.wave} of ${L.waves.length}, ${s.phase === 'combat' ? 'under attack' : s.phase === 'prep' ? 'building' : s.phase}. ${L.organ} health ${s.heartHp} of ${L.hp}. `
    + (s.phase === 'combat' ? `${on.length} pathogens on the map${byEntry.length ? `: ${byEntry.map(([n, k]) => `${k} on the ${n.toLowerCase()}`).join(', ')}` : ''}. ${aliveCells(s).length ? `${aliveCells(s).length} of your cells out.` : 'None of your cells out.'}` : `${s.nodes.length} lymph nodes placed.`);
  // only when something a listener would care about changes, not every frame
  const sig = text.replace(/\d+ pathogens/, (m) => `${Math.round(parseInt(m) / 5) * 5}`);
  if (sig === mapSig) return;
  mapSig = sig; canvas.setAttribute('aria-label', text);
}

// ── One-time tips: each new rule explained once, the first time it matters ──
/** Before wave n of the heart, in a campaign (not endless). */
const heartWave = (n: number) => s.level === 0 && !s.endless && s.phase === 'prep' && s.wave === n;
const tipEl = $('tip');
let tipShown: string | null = null;
/** The moment (organ, wave, phase) the last tip was dismissed in: the next waits for another. */
let tipDoneAt = '';
const tipMoment = () => `${s.level}:${s.stage}:${s.wave}:${s.phase}`;
const TIPS: { id: string; when: () => boolean; title: string; body: string | (() => string) }[] = [
  // the heart teaches one new thing before each of its waves (the guided tutorial covers wave 1)
  { id: 'heart2', when: () => heartWave(2), title: 'Between waves',
    body: 'Kills paid you energy: spend it before you start. Staph comes up two vessels this time (the tags where the vessels enter the map show which), and one node cannot guard both: a free white cell waits every wave, so send it up the other.' },
  { id: 'heart3', when: () => heartWave(3), title: 'IgA, the binder',
    body: `Fast viruses next. An IgA (${CONFIG.nodes.iga.cost} energy) is quick and light, and every hit slows what it strikes, so your other nodes can land theirs. Put one where the viruses come in.` },
  { id: 'heart4', when: () => heartWave(4), title: 'Grow what you have',
    body: 'Two fronts this time. Sites are few, so make nodes stronger: click one and Evolve (a gold arrow marks the ones you can afford). Press Pause (P) whenever you need to think.' },
  { id: 'heart5', when: () => heartWave(5), title: 'Aim an IgG',
    body: `Place an IgG (${CONFIG.nodes.igg.cost} energy), the sniper, and aim it at staph: it hits staph twice as hard as an IgM, other bacteria half as hard, and barely touches viruses. Staph's trick: a clot shield halves its first 2 antibody hits.` },
  { id: 'heart6', when: () => heartWave(6), title: 'The neutrophil',
    body: `A new cell in the bar under the map: the neutrophil, the devourer (${CONFIG.cells.neutrophil.energy} energy). Sent up a vessel, it engulfs the first bacterium it meets. Where an IgA has just hit a bacterium, it casts an Immune Net that catches two more.` },
  { id: 'heart9', when: () => heartWave(9), title: 'Immune activation',
    body: 'The meter beside your energy climbs with every combination. Past its first line your defences hit harder; past the red line a cytokine storm hits harder still but hurts the heart. Let it fall before it gets there.' },
  { id: 'heart10', when: () => heartWave(10), title: 'The boss',
    body: `A huge staph colony. A warning shows its vessel ${CONFIG.bossWarning} s before it comes. A neutrophil sent up its vessel takes a quarter of its health, and a fever slows it. It bursts into three bacteria: keep nodes further in to catch them.` },
  { id: 'hijackers', when: () => s.phase === 'prep' && levelDef(s).id === 'lungs' && comingSpawns().some((x) => x.type === 'hijacker'), title: 'Hijackers',
    body: 'A hijacker virus takes over any white cell it touches, and the cell goes for your nearest lymph node. Kill hijackers far out, and do not send a white cell up a vessel until its hijackers are dead.' },
  { id: 'antibiotics', when: () => abxAvailable(s) && s.phase === 'combat', title: 'Two antibiotics',
    body: `Once a wave, for ${abxCost(s)} energy, treat one vessel for ${CONFIG.antibiotic.standard.duration} s. Vancomycin is for thick-walled (Gram-positive) bacteria, gentamicin for thin-walled (Gram-negative): click a pathogen to see its wall, then pick the drug that matches what is coming.` },
  { id: 'shop', when: () => s.phase === 'victory' || s.phase === 'defeat', title: 'The Research Laboratory',
    body: 'Every run pays gold for each wave it clears, won or lost, and a win adds a bonus. Spend it in the Research Laboratory, from here or the menu at any time, on research that lasts.' },
  { id: 'hidden', when: () => s.phase === 'prep' && s.level > 0, title: 'You won\'t see what is coming',
    body: 'A wave\'s pathogens, and the vessels they take, show only once it starts. After each wave, the side panel lists what came up each vessel and what it cost: build for the next from that.' },
  { id: 'inspect', when: () => s.phase === 'combat' && s.pathogens.some((p) => p.s > 0), title: 'What is that?',
    body: 'Click or tap any pathogen (or press I) to see its details: its health, its speed and its tricks.' },
  { id: 'borrowEnergy', when: () => s.phase === 'prep' && missingTargets(s.level, s.perks).some((b) => !s.borrowed.includes(b)), title: 'Borrow an IgG target',
    body: `Bacteria come here that your IgG can't aim at yet. IgG always knows staph; borrow any other target for this organ for ${CONFIG.borrowTargetEnergy} energy, from the panel. At most two IgG nodes may aim at any one bacterium.` },
  { id: 'boss', when: () => s.phase === 'combat' && !firstHeart() && s.pathogens.some((p) => p.hp > 0 && CONFIG.pathogens[p.type].boss), title: 'Mark the boss',
    body: `A basophil (${CONFIG.cells.basophil.energy} energy) sent up a boss's vessel clings to it, and from then on everything does it ${CONFIG.cells.basophil.factor} times the damage. A neutrophil takes a quarter of its health in one bite.` },
  { id: 'gallbladder', when: () => s.phase === 'prep' && !!levelDef(s).gallbladder, title: 'Mind the gallbladder',
    body: 'If the liver falls to half health, its gallbladder bursts and bile destroys two of your lymph nodes. The green drop on the health ring marks the point.' },
  { id: 'jumper', when: () => s.phase === 'combat' && s.pathogens.some((p) => p.type === 'jumper' && p.s > 0), title: 'Jumping viruses',
    body: 'A third of the way in, each jumping virus leaps once to another vessel, landing as far along it. Guard more than the vessel they come up.' },
  { id: 'lodged', when: () => lodgeCost(s) > 0, title: 'Lodged in the organ',
    body: 'TB that reaches an organ lodges there, and costs 1 health at the end of every wave until the organ ends. In the stomach, so does H. pylori (1 each), and it starts a small cancer. In the knee, every bacterium that reaches the joint settles there (1 each).' },
  { id: 'infectedNode', when: () => s.pathogens.some((p) => p.goalSite), title: 'An infected cell is after your node',
    body: 'A white cell taken over by a hijacker virus goes for the nearest lymph node on its vessel, and knocks it out for the rest of the wave if it gets there. Kill it on the way.' },
  // a new player's first hour: each new system explained the first time it is there to use
  ...(['ifn', 'cmp', 'igd'] as const).map((t) => ({ id: `node-${t}`, when: () => s.phase === 'prep' && !s.endless && !s.attack && s.level >= (CONFIG.nodes[t].from ?? 0) && shown().nodes.includes(t), title: `New: the ${CONFIG.nodes[t].name.replace(/ (lymph )?node$/, '')} node`,
    body: `${CONFIG.nodes[t].blurb}${t === 'cmp' ? ' Beside an IgG or IgM on the same vessel, its marks set off immune combinations.' : t === 'ifn' ? ' Send a lymphocyte to kill a virus inside its field and the kill ripples on: the Antiviral Cascade.' : ''}` })),
  { id: 'comboReady', when: () => s.phase === 'prep' && !s.attack && readyCombos().length > 0, title: 'Your build can set off a combination',
    body: () => firstHeart() ? 'Two kinds of defence on the same vessel can work together: an IgA hit and a neutrophil sent up its vessel cast an Immune Net. The Vitals card at the top of the panel lists what your nodes can set off, and where; more pairs open after the heart.'
      : 'Two kinds of defence on the same vessel can work together: an IgG or IgM beside complement, an IgE with a mast cell sent up its vessel, an IgA with a neutrophil, interferon with a lymphocyte. The Vitals card at the top of the panel lists what your nodes can set off, and where.' },
  { id: 'comboFirst', when: () => s.phase === 'combat' && $('discovery').hidden && Object.values(s.stats.combos ?? {}).some((n) => (n ?? 0) > 0), title: 'A combination!',
    body: `Each combination hits hard and raises immune activation, the meter beside your energy. Past its first line your nodes and cells hit ${Math.round((CONFIG.synergy.activation.heightenedDamage - 1) * 100)}% harder; past the red line a cytokine storm hits harder still but costs the organ health. It settles by itself.` },
  { id: 'fever', when: () => s.phase === 'combat' && (s.level > 0 || (firstHeart() && s.wave >= HEART_FEVER_WAVE)) && !s.attack && feverCheck(s).ok && s.pathogens.filter((p) => p.hp > 0 && p.s > 0).length >= 8, title: 'Raise a fever',
    body: `Once an organ, for a little of the organ's health, a fever slows and burns every pathogen on the map for a few seconds. Save it for a wave that is getting away from you: it is the golden square at the end of the bar under the map (key ${keyLabel(settings.keys.fever)}), and a card in the panel.` },
  { id: 'cellsMore', when: () => s.phase === 'prep' && s.level > 0 && !s.attack && UNITS.some((u) => u !== 'white' && u !== 'mast' && unitAllowed(s, u)), title: 'More cells to send',
    body: 'Besides white cells: a neutrophil eats a bacterium (a quarter of a boss), a basophil makes everything hit what it clings to harder, a mast cell bursts and stuns what is round it, and a lymphocyte kills viruses. Pick one in the cells bar during a wave, then a vessel.' },
  { id: 'hiv', when: () => s.phase === 'prep' && levelDef(s).id === 'lymphnode' && s.wave === levelDef(s).waves.length, title: 'HIV is coming',
    body: 'The last wave sends HIV up every vessel. White cells can\'t touch it, and every lymph node it passes is switched off for the rest of the wave: kill it far out, with IgM and IgE.' },
  // (levelling up comes after the newer things a fresh organ brings)
  { id: 'levelsEnergy', when: () => s.phase === 'prep' && !s.endless && !(s.level === 0 && s.wave < 4) && s.nodes.length > 0 && s.energy >= CONFIG.nodeLevels.energy[1], title: 'Evolve your lymph nodes',
    body: `Energy can make a node stronger for the rest of this organ. Between waves, click a node and Evolve: its second form for ${CONFIG.nodeLevels.energy[1]} energy, its final form for ${CONFIG.nodeLevels.energy[2]} more, each with its own shape and name. IgM, IgG, IgE and complement hit harder; IgA slows harder and for longer; interferon burns and slows more; IgD boosts more. A gold arrow marks the nodes you can afford to evolve. With fewer sites to build on, evolving is how a defence grows.` },
];
function tips() {
  if (tut || watching || menuPage || !gameShown || inAttack()) { tipEl.hidden = true; placeTip(); return; }
  // (a tip hidden while the menu was open comes back once it closes, and until it is dismissed no other is shown)
  if (tipShown) { tipEl.hidden = false; placeTip(); return; }
  placeTip();
  // one new tip a build phase or wave at most, so a new player is not handed a stack of them at once
  if (tipDoneAt === tipMoment()) return;
  const t = TIPS.find((x) => !career.tips.includes(x.id) && x.when());
  if (!t) return;
  tipShown = t.id;
  tipEl.innerHTML = `<h3>${esc(t.title)}</h3><p>${esc(forTouch(typeof t.body === 'function' ? t.body() : t.body))}</p><button data-act="tipOk">Got it</button>`;
  tipEl.hidden = false;
  placeTip();
  noteSig = ''; placeNotices(); // (placed before it is first painted, so it never shows at one spot and then another)
}
/** A tip floats over the map's corner; while a result or pause card is up, it sits at the top of that card instead,
 *  so it never covers the card's buttons. (Re-placed every frame: the card is rebuilt whenever it changes.) */
let tipPad = '';
function placeTip() {
  const plate = overlay.hidden ? null : overlay.querySelector('.plate');
  if (plate ? tipEl.parentElement !== plate : tipEl.parentElement !== overlay.parentElement) {
    if (plate) plate.prepend(tipEl); else overlay.before(tipEl);
  }
  tipEl.classList.toggle('inPlate', !!plate);
  // In the full-window layout, while the side panel is open, the tip lies over the panel's foot and off the map (the
  // panel gains that much room at its end, so its last rows can still be scrolled into sight). It is laid over the
  // panel, not put inside it: the panel is rebuilt as it changes, and a button rebuilt mid-click loses the click.
  const dock = !plate && !tipEl.hidden && inShell() && panelOpen();
  if (dock !== tipEl.classList.contains('onPanel')) { tipEl.classList.toggle('onPanel', dock); if (dock) tipEl.style.left = tipEl.style.top = tipEl.style.bottom = ''; noteSig = ''; }
  const pad = dock ? `${tipEl.offsetHeight}px` : '';
  if (pad !== tipPad) { tipPad = pad; panel.classList.toggle('tipped', dock); panel.style.setProperty('--tip-h', pad || '0px'); }
}
tipEl.addEventListener('click', (e) => {
  if (!(e.target as HTMLElement).closest('[data-act=tipOk]') || !tipShown) return;
  career.tips.push(tipShown); saveNow(); tipShown = null; tipEl.hidden = true; tipDoneAt = tipMoment();
});

/** What the game reports seeing and defeating goes into the permanent Field Guide. */
function recordDiscoveries() {
  // a lymph node form reached for the first time (not in a replay or a duel: those are not the player's own nodes)
  if (!watching && !s.attack) for (const n of s.nodes) if (n.level && recordForm(progress, n.type, n.level)) {
    saveProgressNow();
    toast(`Field Guide: a new form, ${fullNameOf(n)}.${n.level === MAX_LEVEL ? ` “${EVOLUTION[n.type].motto}”` : ''}`);
  }
  // a feat seen for the first time in the player's own game (the drawing names it when its kills really happen)
  if (!watching && !s.attack) for (const f of streakOf(s).feats.found) if (recordFeat(progress, f)) {
    saveProgressNow();
    toast(`Field Guide: a new feat, ${FEATS[f as Feat].text}. ${FEATS[f as Feat].note}`);
  }
  if (!s.seen.length && !s.kills.length) return;
  if (!watching) for (const k of s.kills) if (CONFIG.pathogens[k.type].boss) note('bossWins', CONFIG.pathogens[k.type].name);
  if (watching || s.attack) { s.seen = []; s.kills = []; return; } // what a replay shows is not a discovery; duels keep clear of the Field Guide
  let changed = false;
  for (const t of s.seen) if (recordSeen(progress, t)) { changed = true; toast(`Field Guide: a new entry, ${CONFIG.pathogens[t].name}.`); }
  for (const k of s.kills) {
    const r = recordKill(progress, k.type, k.method);
    if (r) changed = true;
    if (r === 'second') toast(`Field Guide: second discovery for ${CONFIG.pathogens[k.type].name}, defeated two ways.`);
  }
  s.seen = []; s.kills = [];
  if (changed) saveProgressNow();
}

/** Play data for the game on screen: counted as started (by mode) when it is new, and the game seconds to its first
 *  kill and its first combination. A game reopened part-way (a reload, a retried wave) is not a new start. */
let firstsFor: { s: State | null; kill: boolean; combo: boolean } = { s: null, kill: false, combo: false };
const gameMode = (g: State) => (tut ? 'tutorial' : g.attack ? (g.duel?.side === 'defend' ? 'duel: defending' : 'duel: attacking') : g.rogue ? (career.rogue?.outbreak ? 'Daily Outbreak' : 'One Body, One Life') : g.daily ? 'daily challenge' : g.custom ? 'custom challenge' : g.endless ? 'endless' : 'career');
function firstsTick() {
  if (firstsFor.s !== s) {
    const fresh = s.wave === 1 && s.phase === 'prep' && !(s.ticks ?? 0) && s.stage <= 1;
    firstsFor = { s, kill: !fresh || s.killed > 0, combo: !fresh };
    if (fresh) note('games', gameMode(s));
  }
  if (!firstsFor.kill && s.killed > 0) { firstsFor.kill = true; recordFirst(telemetry, 'kill', s.time); }
  if (!firstsFor.combo && Object.values(s.stats.combos ?? {}).some((n) => (n ?? 0) > 0)) { firstsFor.combo = true; recordFirst(telemetry, 'combo', s.time); }
}
/** A boss destroyed: time slows for a moment (not with reduced motion). `seen`: the game's boss kills already slowed for. */
const SLOW = { dur: 0.9, rate: 0.25 };
/** A combination set off for the first time in the career: kept in the collection (the Field Guide), and shown on a
 *  card over the map while the game slows for a moment. Not in a replay or a duel. */
let discoveryT = 0;
/** The collection, under the Field Guide: every combination, the ones found in full, the rest as the pair that sets
 *  it off. */
function combosCollectionHtml(): string {
  const found = career.combosFound ?? [];
  if (!found.length) return ''; // (the collection opens with the first combination found)
  const cards = COMBO_IDS.map((id) => {
    const C = COMBOS[id], got = found.includes(id);
    return got ? `<li class="comboCard found" style="--combo:${C.color}"><b>${esc(C.name)}</b><i>${esc(C.pair)}</i><p>${esc(C.text)}</p></li>`
      : `<li class="comboCard"><b>Not yet discovered</b><i>${esc(C.pair)}</i><p>Set it off once to learn what it does.</p></li>`;
  }).join('');
  return `<h3 class="comboHead">Immune combinations <span class="sub">${found.length} of ${COMBO_IDS.length} discovered</span></h3><ul class="comboList">${cards}</ul>`;
}
function recordCombos() {
  if (watching || s.attack || !gameShown || s.phase !== 'combat') return;
  const got = s.stats.combos ?? {}, found = career.combosFound ?? [];
  const id = COMBO_IDS.find((k) => (got[k] ?? 0) > 0 && !found.includes(k));
  if (!id) return;
  career.combosFound = [...found, id]; saveNow();
  const C = COMBOS[id], el = $('discovery');
  el.style.setProperty('--combo', C.color);
  el.innerHTML = `<small>New combination discovered</small><b>${esc(C.name)}</b><i>${esc(C.pair)}</i><p>${esc(C.text)}</p><small class="coll">Added to your collection in the Field Guide · ${career.combosFound.length} of ${COMBO_IDS.length}</small>`;
  el.hidden = false; discoveryT = 6;
  if (!motion.reduced) slowT = Math.max(slowT, SLOW.dur * 1.6);
  sfx.announce();
}
$('discovery').addEventListener('click', () => { $('discovery').hidden = true; discoveryT = 0; });
/** Entering a cytokine storm: the game slows for a moment and the map's edge pulses crimson (not with reduced motion). */
let stormWas = false;
function stormMoment() {
  const now = !watching && (s.phase === 'combat') && activationLevel(s) === 'storm';
  if (now && !stormWas && !motion.reduced) {
    slowT = Math.max(slowT, SLOW.dur);
    const f = $('field'); f.classList.remove('storming'); void f.offsetWidth; f.classList.add('storming');
  }
  stormWas = now;
}
/** How smoothly this visit has drawn a game in play: once it is plainly slow, a lower Graphics setting is suggested, once. */
const watchSlow = { frames: 0, slow: 0, told: false };
function watchDrawing(ms: number) {
  if (ms <= 0 || ms > 1000) return; // (a tab coming back from the background is not a slow frame)
  watchSlow.frames++; if (ms > SLOW_FRAME) watchSlow.slow++;
  if (settings.graphics === 'auto') {
    // Automatic: it steps down by itself when drawing is slow, and back up once it has been smooth for a minute
    const next = autoStep(autoGraphics.now, watchSlow.frames, watchSlow.slow, autoGraphics.downs);
    if (next) { if (watchSlow.slow / watchSlow.frames >= 0.25) autoGraphics.downs++; autoGraphics.now = next; applySettings(settings); resize(); }
    if (next || watchSlow.frames >= 3600) watchSlow.frames = watchSlow.slow = 0;
    return;
  }
  const q = slowerQuality(settings.graphics, watchSlow.frames, watchSlow.slow);
  if (q) { watchSlow.told = true; toast(`The game is drawing slowly on this device. Settings → Graphics → ${QUALITY_NAME[q]} draws fewer effects at a lower resolution (Automatic chooses for you).`); }
  else if (watchSlow.frames >= 3600) watchSlow.told = true; // (smooth over a minute: no need to keep watching)
}
let slowT = 0, slowSeen: { s: State | null; n: number; big: number } = { s: null, n: 0, big: 0 };
function frame(now: number) {
  const realDt = Math.min(0.1, (now - last) / 1000);
  // how smoothly the game draws, while a game is on screen and running
  if (recording() && gameShown && !menuPage && !s.paused && !document.hidden) recordFrame(telemetry, now - last);
  if (gameShown && !menuPage && !s.paused && !document.hidden && (!watchSlow.told || settings.graphics === 'auto')) watchDrawing(now - last);
  if (recording() && !document.hidden) recordSeconds(telemetry, (now - last) / 1000);
  if (recording() && !watching && gameShown) firstsTick();
  last = now;
  if (slowSeen.s !== s) slowSeen = { s, n: s.fx.bossKills, big: s.fx.bigMoments ?? 0 };
  if (s.fx.bossKills > slowSeen.n) { slowSeen.n = s.fx.bossKills; if (!motion.reduced) slowT = SLOW.dur; }
  // a great moment (a huge combination, a rare announcement): the same brief slowing, kept rare by the announcements' gap
  if ((s.fx.bigMoments ?? 0) > slowSeen.big) { slowSeen.big = s.fx.bigMoments ?? 0; if (!motion.reduced) slowT = Math.max(slowT, SLOW.dur * 0.8); }
  // eases back to full speed over the last third
  const dt = slowT > 0 ? realDt * (SLOW.rate + (1 - SLOW.rate) * Math.max(0, 1 - slowT / (SLOW.dur / 3))) : realDt;
  slowT = Math.max(0, slowT - realDt);
  // time played, for the career's Stats (a game on screen and running)
  if (gameShown && !watching && !s.attack && !menuPage && !s.paused && (s.phase === 'prep' || s.phase === 'combat')) (career.totals ??= freshTotals()).play += realDt;
  if (attack && s !== attack.state) attack = null; // the player has left the duel for another game
  if (defend && s !== defend.state) defend = null;
  // a game on screen is recorded from the first moment it is shown (not the tutorial's, not a replay's)
  if (gameShown && !watching && !tut && !planning() && recordedFor !== s && (s.phase === 'prep' || s.phase === 'combat')) { recordedFor = s; beginRecording(s, replayTitle(), today()); }
  holdTick(now);
  if (tut && !watching) { tutorialTick(tut, s); if (!tut.step) endTutorial('done'); }
  // the tutorial stops time at the moments that can't wait, until the player acts
  // every vessel's tag: what is planned up it (each group's pathogen and how many), or a + to add some
  view.planTags = planning() && adraft ? attackVessels(adraft.level).map((v) => {
    const gs = adraft!.groups.filter((g) => g.vessel === v.id), cards = previewCards();
    return { vessel: v.id, n: gs.reduce((a, g) => a + g.count, 0), swarm: gs.some((g) => !!swarmOf(g, cards)), open: planVessel === v.id,
      kinds: gs.map((g) => ({ type: g.type, n: g.count, swarm: !!swarmOf(g, cards) })) };
  }) : null;
  previewTick(realDt);
  if (watching) watchTick(dt);
  else if (planning()) { /* nothing moves while planning: the plan's ghosts are drawn from previewTick */ }
  else if (!s.paused && !(tut && tutorialHolds(tut, s))) advance(s, dt);
  autosave();
  recordDiscoveries(); recordCombos(); stormMoment();
  if (discoveryT > 0) { discoveryT -= realDt; if (discoveryT <= 0) $('discovery').hidden = true; }
  notices.tick(s, dt, !!tut || !!s.attack); // (no campaign wave hint over a duel)
  refresh(now);
  updateInspect();
  describeMap();
  playSounds(s, dt);
  tips();
  // once an organ is won, ink the next one while the player reads the result, so it opens without a pause
  if (s.phase === 'victory' && preparedFor !== s.level + 1) { preparedFor = s.level + 1; prepareOrgan(s.level + 1); }
  requestAnimationFrame(frame);
}
resize();
if (infectAtLoad) openInfection(infectAtLoad);
else openMenu(challenge ? { page: 'challenge' } : duelCodeOpen ? { page: 'duelCode' } : /[?&]duel=/.test(location.search) ? { page: 'duels', bad: true } : { page: 'main' });
// the game in progress is what Continue opens: make it ready while the menu is up
if (career.run) prepareOrgan(career.run.level);
refresh(performance.now());
booted = true;
requestAnimationFrame(frame);

// test hooks for driving the game from the console: the dev server only, never the published game
// installable and playable offline (the published site only: the dev server changes its files all the time)
if (import.meta.env.PROD && 'serviceWorker' in navigator) window.addEventListener('load', () => { navigator.serviceWorker.register('./sw.js').catch(() => { /* still plays online */ }); });

if (import.meta.env.DEV) Object.assign(window, {
  __heart: () => s,
  // the drawing's memory of this game's kills: the run in its window, the feats' kills and which have shown
  __streak: () => streakOf(s),
  // The laboratory, for inspection (this browser's own save is changed: use a test profile). With nothing given it
  // reports; otherwise it sets gold, organs cleared, research ('all', 'none', a share 0..1 of every research's ranks,
  // or ranks by id), doctrines learnt ('all' or a list) and the one worn, saves, and can open a room with a pick.
  __lab: (o: { gold?: number; organs?: number; ranks?: 'all' | 'none' | number | Partial<Record<UpgradeId, number>>; doctrines?: 'all' | DoctrineId[]; wear?: DoctrineId | null; room?: LabRoom; pick?: UpgradeId; seen?: boolean } = {}) => {
    const ids = Object.keys(UPGRADES) as UpgradeId[];
    if (o.organs != null) { for (let i = 0; i < LEVELS.length; i++) career.cleared[i] = i < o.organs; unlocked = unlockedCount(career); }
    if (o.ranks === 'none') career.bought = {};
    else if (o.ranks === 'all' || typeof o.ranks === 'number') { const k = o.ranks === 'all' ? 1 : Math.max(0, Math.min(1, o.ranks)); career.bought = {}; for (const id of ids) { const n = Math.round(UPGRADES[id].prices.length * k); if (n) career.bought[id] = n; } }
    else if (o.ranks) for (const [id, n] of Object.entries(o.ranks)) { const top = UPGRADES[id as UpgradeId]?.prices.length ?? 0, r = Math.max(0, Math.min(top, Math.floor(n ?? 0))); if (r) career.bought[id as UpgradeId] = r; else delete career.bought[id as UpgradeId]; }
    if (o.doctrines) career.doctrine = { ...(career.doctrine ?? {}), owned: o.doctrines === 'all' ? [...DOCTRINE_IDS] : o.doctrines.filter((d) => DOCTRINE_IDS.includes(d)) };
    if (o.wear !== undefined) { if (o.wear && !(career.doctrine?.owned ?? []).includes(o.wear)) career.doctrine = { owned: [...(career.doctrine?.owned ?? []), o.wear] }; wearDoctrine(career, o.wear); }
    if (o.gold != null) career.gold = Math.max(0, Math.floor(o.gold));
    if (o.seen === false && career.lab) delete career.lab.seen;
    if (Object.keys(o).length) { saveNow(); if (gameShown && !s.attack && !watching) act(s, 'perks', perksAfterResearch()); }
    if (o.room) { lab = { room: o.room, ...(o.pick ? { pick: o.pick } : {}) }; labFromEnd = false; openMenu({ page: 'shop' }); } else if (menuPage?.page === 'shop') renderLab(null);
    const p = labProgress(career);
    return { gold: career.gold, ranks: `${p.have} of ${p.of}`, title: titleOf(career).title, organs: organsEverCleared(career), doctrine: career.doctrine ?? null, bought: career.bought, perks: myPerks(), aid: gameShown ? s.aid ?? null : null, gamePerks: gameShown ? s.perks : null, bonuses: bonusLines(career, liveSeals()).map((l) => `${l.group}: ${l.name}: ${l.text}`) };
  },
  // The laboratory's sums, tried on a copy of this career (nothing is saved): buy everything it can afford, hand each
  // department back, and report that gold never went below zero and that no round trip made gold.
  __labCheck: () => {
    const c: Career = JSON.parse(JSON.stringify(career)), start = c.gold, log: string[] = []; let low = c.gold, bought = 0;
    for (let again = true; again;) { again = false; for (const id of Object.keys(UPGRADES) as UpgradeId[]) { const r = buy(c, id); if (r.ok) { bought++; again = true; low = Math.min(low, c.gold); } } }
    log.push(`bought ${bought} ranks from ${start} gold, leaving ${c.gold}; lowest ${low}`);
    const spent = start - c.gold; let back = 0;
    for (const d of DEPTS) if (isResearchDept(d)) back += resetDept(c, d);
    log.push(`handed back for ${back} gold; the round trip cost ${spent - back} more than it returned on ${spent} spent this visit`);
    return { ok: low >= 0 && c.gold <= start && Number.isFinite(c.gold), gold: c.gold, log };
  },
  // A save's journey through loading (an old save's text, or this browser's own): what was kept, and whether a
  // second load of what was written back is the same. Nothing is stored.
  __labMigrate: (raw?: string) => {
    const text = raw ?? localStorage.getItem('dth-career-v1') ?? '', mem = new Map<string, string>([['dth-career-v1', text]]);
    const kv: KV = { get: (k) => mem.get(k) ?? null, set: (k, v) => { mem.set(k, v); } };
    const a = loadCareer(kv); saveCareer(kv, a); const b = loadCareer(kv);
    let before: Record<string, unknown> = {}; try { before = JSON.parse(text) ?? {}; } catch { /* unreadable: shown as kept aside */ }
    return { readable: !mem.has('dth-career-unreadable'), gold: [before.gold ?? null, a.gold], bought: [Object.keys((before.bought as object) ?? {}).length, Object.keys(a.bought).length], cleared: a.cleared.filter(Boolean).length, cosmetics: a.cosmetics?.owned.length ?? 0, doctrine: a.doctrine ?? null, lab: a.lab ?? null, run: !!a.run, stable: JSON.stringify(a) === JSON.stringify(b) };
  },
  // where each living white cell is on the map, and how near the nearest living pathogen (for staging pictures)
  __cells: () => s.cells.filter((c) => c.hp > 0 && !c.infected).map((c) => { const q = cellPos(c); let ahead = Infinity; for (const p of s.pathogens) if (p.hp > 0) { const w = pathogenPos(p); ahead = Math.min(ahead, Math.hypot(w.x - q.x, w.y - q.y)); } return { id: c.id, kind: c.kind, x: q.x, y: q.y, hp: c.maxHp > 0 ? c.hp / c.maxHp : 1, ahead }; }),
  __level: (i: number) => { unlocked = Math.max(unlocked, i + 1); playLevel(i); return levelDef(s).id; },
  // (steps as the game does, 1/60 s, so a game driven by it can be replayed)
  __advance: (sec: number) => { for (let t = 0; t < sec && !s.paused; t += STEP) { if (tut) tutorialTick(tut, s); if (tut && tutorialHolds(tut, s)) break; step(s, STEP); autosave(); } refresh(performance.now()); return { phase: s.phase, wave: s.wave, hp: s.heartHp }; },
  __refresh: () => refresh(performance.now()),
  // what one frame's own work costs (a step of the game, the page's figures, the whole drawing), run back to back with
  // no waiting on the screen: for comparing one build with another where the window's frame rate cannot be trusted
  __bench: (n = 300, flush = false) => {
    const ts: number[] = [];
    // (flush: read one pixel back after each frame, which makes the browser finish painting it before the clock stops)
    const from = s.pathogens.length;
    for (let i = 0; i < n; i++) { const a = performance.now(); if (!s.paused) advance(s, STEP); refresh(a); if (flush) ctx.getImageData(0, 0, 1, 1); ts.push(performance.now() - a); }
    ts.sort((x, y) => x - y);
    return { n, flush, mean: +(ts.reduce((x, y) => x + y, 0) / n).toFixed(2), p50: +ts[n >> 1].toFixed(2), p95: +ts[Math.floor(n * 0.95)].toFixed(2), max: +ts[n - 1].toFixed(2), pathogens: [from, s.pathogens.length], nodes: s.nodes.length, phase: s.phase, canvas: `${canvas.width}x${canvas.height}` };
  },
  // the live view, and where a point of the map is on the screen (for driving the page by its real coordinates)
  __vp: () => vp,
  __view: () => view,
  // where a pathogen is drawn, in window pixels (the place a player would click it)
  __shownAt: (id: number) => { const q = s.pathogens.find((x) => x.id === id); if (!q) return null; const w = shownPos(q), r = canvas.getBoundingClientRect(), p = vp.toScreen(w.x, w.y); return { x: r.left + p.x, y: r.top + p.y }; },
  __at: (x: number, y: number) => { const r = canvas.getBoundingClientRect(), p = vp.toScreen(x, y); return { x: r.left + p.x, y: r.top + p.y }; },
  __map: () => map,
  // a crowd of any kind put straight onto the map, for looking at how each family moves, its formation, the crowd's
  // one health bar and dense swarms: `groups` of { type, n, gap (map units between them), vessel (index of a vessel:
  // on an organ whose entries fork, each branch is one), at (how far along the first is), hp (a share of full health,
  // for coats and wear) }. The wave is started, its own
  // pathogens removed, and nothing more arrives. For looking only: such a game is not one a player could have.
  __swarm: (o: { level?: number; groups: { type: PathogenType; n: number; gap?: number; vessel?: number; at?: number; hp?: number }[]; nodes?: NodeType[] }) => {
    if (o.level != null) { unlocked = Math.max(unlocked, o.level + 1); const sp = s.speed; s = newGame(o.level, myPerks()); s.speed = sp; tut = null; closeSite(); closeMenu(); gameShown = true; s.paused = false; lastSig = ''; overlaySig = ''; lastPhase = ''; organTagFor = ''; }
    if (s.phase !== 'prep') return { err: 'not between waves', phase: s.phase };
    s.energy = 5000;
    let built = 0; const kinds = o.nodes ?? [];
    for (const site of map.SITES) { if (built >= kinds.length) break; if (!nodeAt(s, site.id) && act(s, 'place', site.id, kinds[built])) built++; }
    act(s, 'start'); s.pathogens.length = 0; s.spawns.length = 0;
    for (const g of o.groups) {
      const v = map.VESSEL_IDS[(g.vessel ?? 0) % map.VESSEL_IDS.length], st = CONFIG.pathogens[g.type];
      for (let i = 0; i < g.n; i++) {
        const at = (g.at ?? 260) - i * (g.gap ?? 18), id = s.nextId++;
        // (its side across the vessel is seeded from its id, as the game's own are spread: −7 to 7)
        s.pathogens.push({ id, type: g.type, vessel: v, committed: false, s: Math.max(1, at), hp: st.hp * (g.hp ?? 1), maxHp: st.hp, hit: 0, side: (((id * 2654435761) >>> 0) / 4294967296 - 0.5) * 14, wob: 0, slow: 1, slowT: 0 });
      }
    }
    document.querySelectorAll<HTMLButtonElement>('#tip button').forEach((b) => b.click());
    lastSig = ''; refresh(performance.now());
    return { level: levelDef(s).id, built, pathogens: s.pathogens.length, phase: s.phase };
  },
  // a battle set up in one go, for looking at late waves, bosses and dense fights: the organ (begun afresh), the wave,
  // the organ's health, nodes on the first free sites (raised `levels` times), the wave started and run for `advance`
  // seconds, cells sent up the first two vessels, then `after` seconds more
  __scene: (o: { level?: number; wave?: number; hp?: number; kinds?: NodeType[]; levels?: number; advance?: number; cells?: Unit[]; after?: number; energy?: number; start?: boolean } = {}) => {
    if (o.level != null) { unlocked = Math.max(unlocked, o.level + 1); const sp = s.speed; s = newGame(o.level, myPerks()); s.speed = sp; tut = null; closeSite(); closeMenu(); gameShown = true; s.paused = false; lastSig = ''; overlaySig = ''; lastPhase = ''; organTagFor = ''; }
    if (s.phase !== 'prep') return { err: 'not between waves', phase: s.phase };
    s.energy = o.energy ?? 5000; if (o.wave) s.wave = Math.max(1, Math.min(totalWaves(s), o.wave)); if (o.hp != null) s.heartHp = o.hp;
    const kinds = o.kinds ?? (['igm', 'igg', 'iga', 'ige', 'igm', 'cmp', 'igg', 'iga', 'igm', 'ige', 'ifn', 'igm'] as NodeType[]);
    let built = 0;
    for (const site of map.SITES) { if (built >= kinds.length) break; if (nodeAt(s, site.id)) continue; if (act(s, 'place', site.id, kinds[built]) || act(s, 'place', site.id, 'igm')) built++; }
    for (let k = 0; k < (o.levels ?? 0); k++) for (const n of s.nodes) act(s, 'level', n.site);
    const started = o.start === false ? false : act(s, 'start');
    const run = (sec: number) => { for (let t = 0; t < sec; t += STEP) step(s, STEP); };
    if (started) run(o.advance ?? 8);
    const sent: string[] = [];
    if (started) for (const u of o.cells ?? []) for (const v of map.ENTRY_IDS.slice(0, 2)) if (act(s, 'send', u, map.routesOf(v)[0])) sent.push(`${u}>${v}`);
    if (started) run(o.after ?? 0);
    document.querySelectorAll<HTMLButtonElement>('#tip button').forEach((b) => b.click());
    lastSig = ''; refresh(performance.now());
    return { level: levelDef(s).id, built, started, sent, pathogens: s.pathogens.length, hp: s.heartHp, wave: s.wave, phase: s.phase };
  },
});
