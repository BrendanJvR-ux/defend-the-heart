import './style.css';
import { defeatTips, heartTip, type HeartTipId } from './advice';
import { revealed, HEART_FEVER_WAVE, HEART_ACTIVATION_WAVE } from './reveal';
import { cardById, withResearch, CHALLENGES, CHALLENGE_IDS, challengeCheck, challengeGold, EVENTS, eventOn, type EventKind, type ChallengeId } from './experiments';
import { CONFIG, LEVELS, NODE_TYPES, DIFFICULTIES, DRUGS, type Drug, type BacteriumType, type Difficulty, type NodeType, type SpecialKind, type PathogenType, type VesselId, organTitle, organWord, organMany } from './config';
import * as map from './level';
import { W, H, siteById, nearestOnVessel, dist, loadLevel } from './level';
import {
  type State, type Unit, type LymphNode, UNITS, PACE, broken, newGame, somethingToLose, step, advance, nextSpeed, canStartWave, sendUnitCheck, unitPrice, unitName, unitAllowed,
  aliveCells, wave, resumeGame, leakSummary, nodeCost, buildCheck, iggBuildCheck, nodeAt, levelUpCheck, levelDef, totalWaves,
  hasTarget, borrowCheck, pathogenPos, cellPos, igeLife,
  lodgeCost, waveSpawns, type Spawn, stageLevel, stageMap, unguarded, waveHidden, adaptAfter, adaptation, type Adapter, feverCheck, feverCost,
  STEP, abxAvailable, abxCheck, abxCost, play, nodeRange, PRIORITIES, type Priority,
} from './sim';
// every game this page starts shuffles which vessels the pathogens take
play.vary = true;
import { loadProgress, saveProgress, grant, recordSeen, recordKill, recordForm, recordFeat, guideNewsText, exportBackup, importBackup, type GuideNews, type Progress } from './progress';
import { FEATS, FEAT_IDS, featsHtml, type Feat } from './combatFeel';
import { streakOf } from './spectacle';
import { ALL_FORMS, formKnown, nodeFullName, fullNameOf, nodeClass, nodeTitle } from './evolution';
import { linksOf, linkLit, effectAt, breakthrough, roman, DEPT_INFO, labProgress, titleOf, bonusLines, withinGold } from './lab';
import { labHtml, journalFor, journalForDoctrine, asksFirst, isResearchDept, type LabState, type LabCtx, type LabRoom } from './labUi';
import { DOCTRINES, DOCTRINE_IDS, type DoctrineId } from './doctrine';
import { debriefOf, trainedKind } from './debrief';
import { RESEARCH_ART, DEPT_ART, art as labArt, COIN } from './labArt';
import { defendersHtml, roleBeside } from './evolutionUi';
import { kindLine, nodeCardHtml } from './nodeCard';
import { aimChoices, aimRow, aimListHtml } from './aim';
import { cellsAgainst } from './guide';
import { beginPractice, triesLine, type Kept } from './practice';
import { goTo, goBack, sameView, selectorOf, type Stop } from './pageTrail';
import { bossLore } from './personality';
import { sealsEarned, atlasRunNotes, SEALS, STEWARDSHIP, stewardshipOpen } from './mastery';
import { honoursHtml, atlasHtml, atlasOrganHtml, sealCount, guideHtml, guideEntryHtml, organPic } from './rewards';
import { startTitle, stopTitle, setTitleMood, repaintTitle } from './titleScene';
import { loadPictures } from './pictures';
import { refreshIcons } from './icons';
import { loadCareer, saveCareer, snapshot, runDoctrine, freshTotals, onOrganEnd, lastPlace, lastGoldLost, recordEndless, restartStage, restartFalls, wavesGold, unlockedCount, freshCareer, perksOf, buy, buyCheck, UPGRADES, organBacteria, endlessOpen, type Career, type KV, type UpgradeId,
  dailyStreakNow, storageState, loadState, starsOf, organStars, refreshContracts, COSMETICS, ownsCosmetic, buyCosmetic, wearCosmetic, lastExtras, lastStarsGained, lastBests, lastDaily, lastResistance, lastSpread, lastRunEnded, lastCheckpoint, checkpointFor, frontier, PATIENTS, offerPatients, choosePatient, type PatientId, TRIES, countsTries, triesUsed, useTry, endRun, type RunSave, type Cosmetic, type CosmeticSlot, standardPerks, type PerkOptions, type Perks, DEPTS, DEPT_OF, deptOpen, buyDoctrine, doctrineCheck, wearDoctrine, resetDept, organsEverCleared, type Dept } from './career';
import { startTutorial, lessonOf, manualStep, tutorialTick, tutorialNext, tutorialHolds, tutorialTarget, tutorialText, tutorialKeepClear, tutorialOver, lessonRefuses, lessonPlace, lessonLearned, resumeAt, type Tutorial } from './tutorial';
import { LESSONS, lessonGame, lessonOffers, lessonWords } from './lessons';
import { placeCallout, pickSpot, playCircles, mapBox, organBox, OFF_ORGAN, edgeSpots, entrances, courses, sideSpot, sideWidth, columnFor, type Spot, type Circle, drawnSize, putCard } from './callout';
import { morph } from './morph';
import { setText, setAttr, setHidden, setStyle, setHtml, forgetHtml } from './write';
import { unlockAudio, soundOnTouch, isMuted, setMuted, sfx, setMusicMood, setMusicPressure, setMusicBoss, setSoundTheme, setAmbience, setAudioHidden } from './sound';
import { pressureOf as musicPressureOf } from './music';
import { timeline, ghostsAt } from './attackPreview';
import { presetPlans } from './attackPresets';
import { playSounds } from './soundEvents';
import { pathogenAt, inspectHtml } from './inspect';
import { backRow, esc, forTouch, destroyed } from './text';
import { fadeWhenMore } from './moreFade';
import { loadTelemetry, saveTelemetry, freshTelemetry, recordOrganEnd, recordCard, recordFrame, telemetryHtml, countEvent, recordFirst, recordDay, recordSeconds, SLOW_FRAME, type Telemetry, type EventGroup } from './telemetry';
import { organScale, draw, bossTags, waveTags, setView, vp, screenToMap, planTagAt, vesselWidth, prepareOrgan, setLook, motion, display, tooSoon, QUALITY, failing, failProgress, showCrossing, clearCrossing, type View } from './draw';
import { canvasDensity, autoScale, frameToScreen, NO_INSETS, type Insets, stripRoom } from './viewport';
import { createPhoneNotes } from './phoneNotes';
import { comingOnBar, layoutFor, panelShows, railShows, type LayoutKind, type PanelMode } from './panelState';
import { intoFootprint, beadRing, shownPos, figureScale } from './stage';
import { drawEcg, ecgRate } from './ecg';
import { conditionOf, BAND_NAMES } from './vitals';
import { organShareText, retiredLink } from './social';
import { nextInDirection, type Dir } from './menuNav';
import { routesOf, upWords, ROUTE_KEYS } from './routes';
import { clock, resultOf, watchPanelHtml } from './watchPanel';
import { act as doAct, type Op, type Args, type Ret, beginRecording, finishRecording, startPlayback, stepPlayback, playTo, playbackOver, highlightsOf, readReplay, sameRules, type Replay, type Playback, type Highlight } from './replay';
import { activationLevel, activationOf, COMBOS, COMBO_IDS } from './synergy';
import { pairCover } from './pairs';
import { type ComboId } from './synergy';
import { soakOf, nodeLevel, moveCheck, moveCost, roomCheck } from './sim';
import { drawSpecial, pulseVessel, sealAt } from './placeArt';
import { nodesOn, reached, crowdOf, stretches, snap as snapTo, specials, SPECIAL, overloaded, countsOf, inflammationOf, type Inflammation } from './placement';
import { placingHtml, PLACE_LESSONS, preview as previewPlace, previewHtml, vesselFacts, vesselCardHtml, forecast, forecastHtml, crossing, type Preview } from './placeInfo';
import { bestPlace } from './defender';
import { waveCardHtml, roster, comboStatus, kindsHtml, lastWaveHtml, placeKindsHtml, type KindRow, waveEndHtml, guideLine } from './wavePanel';
import { menuModes, hasPlayed, MODES, DEFEND_MODES, INFECT_MODES, hasNew, hubOpensAt, UNLOCK_WAVES, type Mode, ASSIST, assistOffered, assistEnergy, RATINGS, shouldAskFeedback, addFeedback, feedbackMessage, FEEDBACK_CHARS, type Rating } from './firstHour';
import { VERSION } from './version';
import { nextMove, launchAttack, launchDefence, checkPlan as checkPlanCost, reserveCap as reserveCapOf, attackOutcome, freshMatch, matchWinner, matchScore, matchOffer, nextCards, recordAttack, defenderPerks, isBoss, pathogenCost, attackBudget, planCost, perVessel, swarmOf, attackVessels, buildDefence, defenceOf, defenceCode, outbreakCode, readDuelCode, readDuelLink, readDuelRecords, checkOutbreak, reinforceCheck, abilityCheck, pressureOf, duelLink, ABILITY_IDS, ATTACK, attackTypesFor, arrivalOf, type AttackMatch, type Ability, type DuelCode, type DuelRecord, type Outbreak } from './attack';
import { RATING, KIND_WORDS, ratingRules, matchEff, applyRated, readRatingSave, rankOf, duelOpp, dailyOpp, endlessChange, type RatingSave, type RatedMatch } from './rating';
import { readInfection, sentHere, infectLink, nextInfection, newThread, threadOf, threadId, readInfectSave, noteInfection, cleanName, shownName, friendName, type Infection, type InfectSave, type Thread, type Strike } from './infect';
import { infectHtml, infectOpenHtml, infectBadHtml, infectReadyHtml, infectHeldHtml, infectResultButtons, strikeToSender } from './infectUi';
import { INFECT_LIVE } from './flags';
import { freshDraft, maxCount, organPickerHtml, attackPanelHtml, attackResultHtml, vesselPopHtml, planPanelHtml, duelsHtml, duelCodeHtml, defendCardHtml, outbreakHead, outbreakWhen, defendResultHtml, type AttackDraft, type PickFor } from './attackUi';
import { icon, nodeIcon, unitIcon } from './icons';
import { IGG_SKIN_OF } from './nodeArt';
import { setUpLandscape, whenUpright, keepInPlace, stayAwake } from './orientation';
import { loadSettings, saveSettings, applySettings, watchSystemMotion, settingsHtml, keyName, keyLabel, pressesControl, assignable, bindKey, DEFAULT_KEYS, slowerQuality, autoStep, autoGraphics, QUALITY_NAME, type Settings, type KeyAction } from './settings';
import { howToPlayHtml } from './howto';
import { gameMenuHtml, pausedCardHtml, stageRestartHtml } from './gameMenu';
import { organSummaryHtml, careerStatsHtml, spreadNoteHtml, damageShare } from './summary';
import { organsHtml } from './organsPage';
import { dailyBestText, dailyFor, dailyOfSave, dailyPerks, applyDaily, today, untilNextText, featuredOf, dailyRating, DAILY_MODS, dailyGold, dailyStreak, hash as textHash } from './daily';
import { createNotices } from './notices';
import { kept, keep, keptText, keepText, dropKept } from './store';

// ── The career: organs cleared, the game in progress, saved in this browser ──
const store: KV = {
  get: keptText,
  set(k: string, v: string) { if (!keepText(k, v)) saveFailed = true; /* no room, or not allowed: the player is told (saveNow) */ },
};
/** A save could not be written this visit (storage full, or the browser will not allow it). */
let saveFailed = false, saveWarned = false;
/** Whether this browser keeps saves at all, found out once at the start. */
const storageOk = storageState(store) === 'ok';
let career: Career = loadCareer(store);
/** How the save was found at the start (told to the player once, below). */
const loadedAs = loadState();
let unlocked = unlockedCount(career);
/** The tutorial is on (src/practice.ts): what it was opened from waits here, whole. While it runs nothing of the
 *  player's is written but the lesson they have come to: every save, count and record below looks here first. */
let practice: Kept | null = null;
/** Its coach (src/tutorial.ts): the lesson being taught and the step it is at. On only while a practice is. */
let tut: Tutorial | null = null;
const saveNow = () => {
  if (practice) return;
  saveCareer(store, career);
  // a save that failed part-way through a visit (storage filled up): said once, so nothing is lost in silence
  if (saveFailed && storageOk && !saveWarned) { saveWarned = true; setTimeout(() => toast('The game could not be saved just now (this browser\'s storage is full or blocked). Copy a backup from Settings to keep your progress.'), 0); }
};
// permanent progress (seals, Field Guide, Stewardship), kept apart from the career; old careers get their first-clear seals
let progress: Progress = loadProgress(store, career);
// play data (telemetry.ts): this browser only, never sent; recorded unless turned off in Settings
let telemetry: Telemetry = loadTelemetry(store);
const recording = () => settings.telemetry !== 'off' && !practice;
const saveTelemetryNow = () => { if (recording()) saveTelemetry(store, telemetry); };
/** One more of a play-data event (kept on this device only; nothing when recording is off, and of a practice only that
 *  the tutorial was begun, finished or skipped). */
const note = (g: EventGroup, key: string, save = false) => { if (settings.telemetry === 'off' || (practice && g !== 'tutorial')) return; countEvent(telemetry, g, key); if (save) saveTelemetry(store, telemetry); };
const saveProgressNow = () => { if (!practice) saveProgress(store, progress); };
saveProgressNow();
const vesselName = (v: VesselId) => map.VESSELS[v]?.name ?? map.LEVEL.map.vessels.find((x) => x.id === v)?.name ?? v; // (an entry of a forked vessel by its own name)

/** The career's perks: its upgrades, organ mastery (from the seals earned) and star rewards; `mode`: a challenge
 *  replay's difficulty. */
/** The career's perks for a game (`withPatient`: with the run's patient, false for endless and the daily). */
const myPerks = (mode?: Difficulty, withPatient = true, o: PerkOptions = {}) => { const p = perksOf(career, liveSeals(), withPatient, o); if (mode) p.mode = mode; return p; };
/** The perks a saved game is played with: a Daily Outbreak's own, else the career's at the game's difficulty. */
const runPerks = (r: RunSave) => {
  // (the doctrine is the one the organ began under, kept in its save; the shared challenges have the standard kit)
  // (an endless stage saved before it began has none yet: it takes the one worn now, as its "Stage" button does)
  const o: PerkOptions = { level: r.level, doctrine: runDoctrine(r) };
  return r.daily ? dailyPerks(standardPerks(), dailyOfSave(r.daily, r.dailyV === 2)) : myPerks(r.mode, !r.stage, o);
};
/** The perks the game on screen is owed once the career's research has changed (a purchase, a reset): the shared
 *  challenges keep their standard kit; the rest are worked out again under the doctrine the organ began with, and with
 *  what this organ's own research cards (an optional rule) added. */
function perksAfterResearch(): Perks {
  if (s.daily) return s.perks;
  const o: PerkOptions = { level: s.level, doctrine: s.perks.doctrine ?? null };
  const base = myPerks(s.perks.mode, !s.endless, o);
  return withResearch({ ...base, targets: s.perks.targets }, s.research ?? []);
}
/** The seals earned, counting only seals the organs still have (older saves may hold retired ones). */
function liveSeals(): Record<string, string[]> {
  return Object.fromEntries(Object.entries(progress.seals).map(([o, ids]) => [o, ids.filter((x) => (SEALS[o] ?? []).some((k) => k.id === x))]));
}
applyLook();
let s: State = career.run ? resumeGame(career.run, runPerks(career.run)) : newGame(0, myPerks(undefined, true, { level: 0 }));
const view: View = { hoverVessel: null, hoverSite: null, selectedSite: null, popMode: 'main', coachAt: null, touch: matchMedia('(pointer: coarse)').matches };


const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
/** What the build menu and the cell list show now (a first time on the heart: a little more each wave; in one of the
 *  tutorial's lessons: what the lesson is about). */
const firstHeart = () => !!practice || s.level === 0 && !s.endless && !s.daily && !s.attack && !career.cleared[0];
const shown = () => (tut ? { ...lessonOffers(lessonOf(tut)), fresh: new Set<NodeType | Unit>() } : revealed(firstHeart(), s.wave, s.endless ? undefined : s.level));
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
/** The square of what is in hand. */
const inHand = () => (view.target === 'abx' ? view.abxDrug ?? 'vanco' : view.target);
function showCellInfo() {
  const told = view.touch ? inHand() ?? cellHover : cellHover, sq = told ? cellSqs.querySelector<HTMLElement>(`.cellSq[data-u="${told}"]`) : null;
  const u = sq?.dataset.u, text = sq?.dataset.info ?? `${view.touch ? 'Tap' : 'Pick'} a cell, then a vessel: it goes at once, paid for with energy.`;
  // (on a phone a note of its own, clear of the vessels: src/phoneNotes.ts; where that is one line, its name)
  if (cellInfo.textContent !== text) { const cut = text.indexOf(' · '); if (layout === 'compact' && cut > 0) cellInfo.innerHTML = `<b>${esc(text.slice(0, cut))}</b><span>${esc(text.slice(cut))}</span>`; else cellInfo.textContent = text; }
  cellInfo.classList.toggle('on', !!u); setHidden(cellInfo, layout === 'compact' && !u);
}
/** Nothing is in hand any more. By touch nothing hovers, and the square pressed last keeps the focus: its line goes with the cell. */
function emptyHand() { view.target = null; if (view.touch) cellHover = null; lastSig = ''; }
const hoverCell = (e: Event) => { const sq = (e.target as HTMLElement).closest('.cellSq') as HTMLElement | null; cellHover = sq?.dataset.u ?? null; showCellInfo(); };
const overlay = $('overlay');
/** A new boss's card, before the wave it comes in. */
const bossCard = $('bossIntro');
const toastEl = $('toast');
const tipEl = $('tip');
const popover = $('popover');
fadeWhenMore(popover); // a long list of nodes or targets scrolls: its foot fades while there is more below
const menuEl = $('menu');
// the cell bar's height, for what sits above it at the foot of the map in the stacked layout (the tips)
{ const bar = $('cellBar'), field = $('field'); const fit = () => field.style.setProperty('--bar-h', `${bar.hidden ? 0 : bar.offsetHeight}px`);
  new ResizeObserver(fit).observe(bar); new MutationObserver(fit).observe(bar, { attributes: true, attributeFilter: ['hidden'] }); }
// the top bar's height, for what the full-window layout hangs beneath it (the panel, its tabs, the notes); on a phone the
// bar is a column at the side: nothing hangs beneath it but an attack's or a replay's panel
const fitHud = () => { const h = $('hud').offsetHeight, side = layout === 'compact'; document.body.style.setProperty('--hud-h', `${side ? 0 : h}px`); document.body.style.setProperty('--col-h', `${side ? h : 0}px`); };
new ResizeObserver(fitHud).observe($('hud'));
// full screen (the full-window layout's top bar): the whole page, so the menus and cards come with the map. Hidden
// where the browser cannot (an iPhone) or the page may not (a frame without leave)
const canFill = typeof document.documentElement.requestFullscreen === 'function' && document.fullscreenEnabled !== false;
const fillScreen = () => { if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined); else void document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => undefined); };
{ const b = $('btnFull') as HTMLButtonElement;
  b.hidden = !canFill;
  b.addEventListener('click', fillScreen);
  // (the menu has it too on a phone, and says how it stands)
  document.addEventListener('fullscreenchange', () => { const on = !!document.fullscreenElement; b.setAttribute('aria-pressed', String(on)); b.title = on ? 'Leave full screen' : 'Full screen'; if (menuPage?.page === 'main') renderMenu(true); }); }
// the volume sliders (Settings): heard at once while dragged, kept when let go; the effects play a sound to judge by
menuEl.addEventListener('input', (e) => {
  const el = e.target as HTMLInputElement, k = el.dataset?.vol as 'masterVol' | 'musicVol' | 'sfxVol' | 'ambientVol' | undefined;
  if (!k) return;
  settings = { ...settings, [k]: Math.round(Number(el.value)) }; applySettings(settings);
  const out = el.nextElementSibling; if (out) out.textContent = `${settings[k]}%`;
});
menuEl.addEventListener('change', (e) => {
  const el = e.target as HTMLInputElement;
  if (!el.dataset?.vol) return;
  saveSettings(settings);
  if (el.dataset.vol === 'sfxVol' || el.dataset.vol === 'masterVol') sfx.place();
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
/** The window's own margin on a side, in CSS pixels: a notch or a camera hole (which may be on one side alone), the home bar. */
const windowEdge = (side: 'left' | 'bottom') => parseFloat(getComputedStyle(document.documentElement).getPropertyValue(`--safe-${side}`)) || 0;
/** What covers the canvas's edges in the full-window layout (the top bar; at the right the rail of cells in a wave and
 *  the side panel while it is open, or on a phone the column that holds everything): the map is fitted into what is
 *  left, and the rest of the canvas shows tissue beyond the map's edge. On a phone a panel opened by hand lies over the
 *  map, which stays where it is. Rounded up to 4 px, so a pixel's change in a bar's height never sets the view easing.
 *  `wave`: as it will be in a wave, a boss's too, for the picture of the map to be painted beforehand. */
function viewInsets(wave = false): Insets {
  if (!document.body.classList.contains('shell')) return NO_INSETS;
  const up = (n: number) => Math.ceil(Math.max(0, n) / 4) * 4;
  const c = canvas.getBoundingClientRect(), hud = $('hud').getBoundingClientRect();
  // (the boss's bar is part of the top bar: the map is fitted below it for the whole of a boss's wave)
  if (layout === 'compact') return { top: up(4) + bossRoom(wave), left: up(Math.max(4, windowEdge('left'))), bottom: 4, right: up(hud.width ? c.right - hud.left + 6 : 0) };
  // (the panel's and the rail's own widths, not where they are drawn: both slide in and out)
  if (!cellBar.hidden) railW = cellBar.offsetWidth;
  const open = wave ? panelShows({ layout, phase: 'combat', mode: panelMode, peek: false, forced: inAttack() || !!watching }) : panelOpen();
  const dock = open ? panel.offsetWidth + 14 : 0, rail = cellBar.hidden && (!wave || inAttack() || !!watching) ? 0 : railW + 14;
  return { top: up(hud.height ? hud.bottom - c.top + 6 : 0) + bossRoom(wave), left: 8, bottom: 8, right: up(dock + rail) };
}
let bossWave = '', bossStripH = 0;
/** Room under the top bar for the boss's bar, through the whole of a wave that brings a boss (so the map does not
 *  move when the boss comes in or dies), in CSS pixels; none in any other wave. */
function bossRoom(wave: boolean): number {
  if (wave) return stripRoom(bossStripH || 38);
  if (!gameShown || s.phase !== 'combat') { bossWave = ''; return 0; }
  const key = `${s.level}:${s.stage}:${s.wave}`;
  if (bossWave !== key && (s.pathogens.some((p) => p.hp > 0 && CONFIG.pathogens[p.type].boss) || s.spawns.some((x) => CONFIG.pathogens[x.type].boss))) bossWave = key;
  if (bossWave !== key) return 0;
  const el = $('bossBar');
  if (!el.hidden && el.offsetHeight) bossStripH = el.offsetHeight;
  return stripRoom(bossStripH || 38);
}
/** How wide the rail of cells stands (as last seen; its usual width until then). */
let railW = 74;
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
  if (s.phase === 'prep') vp.foresee(viewInsets(true));
  viewLaidOut = true;
  return resized;
}
// (a canvas is cleared when its size changes: draw it again at once, so a window being dragged never shows it blank)
new ResizeObserver(() => { if (resize() && booted) refresh(performance.now()); }).observe(canvas);

function toMap(e: PointerEvent, up = 0) { // (`up`: that many screen pixels above the pointer)
  const r = canvas.getBoundingClientRect(), q = vp.toWorld(e.clientX - r.left, e.clientY - r.top - up);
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
/** Lays a card beside a point of the window, inside the part of the map nothing covers and off what is to stay in sight
 *  (src/callout.ts), and says where it went: `was` keeps it there while it is open. */
function layBeside(el: HTMLElement, at: { x: number; y: number } | null, keep: Circle[], was?: Spot | null, gap?: number): Spot {
  const z = cardZoom(el), { w, h } = drawnSize(el, z), spot = placeCallout(w, h, vp.safe(), at, keep, was, gap);
  putCard(el, spot, z); return spot;
}
/** How many times its own pixels a card over the map is drawn: once, or more with larger text (style.css). */
const cardZoom = (el: HTMLElement) => Number(getComputedStyle(el).zoom) || 1;
/** How far the organ reaches on the map, with its health round it. */
const organRing = () => beadRing(levelDef(s), organScale());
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
/** The pointer is on the card: it stands still under it (else it goes along with its pathogen), so its button can be pressed. */
let inspectHeld = false;
/** On a phone it stands at the side of the map, like a node's: where. */
let inspectSpot: Spot | null = null;
inspectEl.addEventListener('pointerenter', () => { inspectHeld = true; }); inspectEl.addEventListener('pointerleave', () => { inspectHeld = false; });
function closeInspect() { view.inspectId = null; inspectEl.hidden = true; inspectHeld = false; }
function openInspect(id: number) { view.inspectId = id; inspectEl.hidden = false; inspectHeld = false; inspectSpot = null; updateInspect(); }
function updateInspect() {
  if (view.inspectId == null) return;
  const q = s.pathogens.find((x) => x.id === view.inspectId && x.hp > 0);
  if (!q || s.phase !== 'combat') { closeInspect(); return; }
  setHtml(inspectEl, inspectHtml(s, q, shown().nodes, (n) => `<img alt="" src="${nodeIcon(n)}" width="22" height="17">`));
  if (inspectHeld) return;
  // keep the card beside the pathogen, inside the map (in the map's own coordinates, so it scrolls with a zoomed map)
  const pos = pathogenPos(q), { x, y } = vp.toScreen(pos.x, pos.y), a = vp.safe(), z = cardZoom(inspectEl);
  if (layout === 'compact') { const w = Math.min(250, sideWidth(a)); inspectSpot = sideSpot(w, a, { x }, inspectSpot); putCard(inspectEl, inspectSpot, z, w); return; }
  setStyle(inspectEl, 'width', '');
  const { w, h } = drawnSize(inspectEl, z);
  putCard(inspectEl, inSafe(x + (x + w + 40 > a.x + a.w ? -w - 30 : 30), y - h / 2, w, h), z);
}
$('waveSummary').addEventListener('click', () => { if (openNote($('waveSummary'))) clearTimeout(summaryTimer); else $('waveSummary').hidden = true; });
bossCard.addEventListener('click', (e) => { if ((e.target as HTMLElement).closest('[data-act="bossIntroClose"]')) bossCard.hidden = true; });
bossCard.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); bossCard.hidden = true; } });
inspectEl.addEventListener('click', (e) => { if ((e.target as HTMLElement).closest('[data-act=closeInspect]')) closeInspect(); });

/** Is a map point on the organ's picture? */
// (the organ is drawn larger than its footprint: a click anywhere on the drawing is a click on it)
const onOrgan = (p: { x: number; y: number }) => map.organClearance(intoFootprint(map.LEVEL, organScale(), p)) < 0;
/** Tap the organ: a card with its health and what makes it different. */
function openOrgan() {
  const L = levelDef(s), lodged = lodgeCost(s);
  view.selectedSite = null; organCardOpen = true;
  popoverIs('organCard');
  popover.innerHTML = `<button class="x" data-act="close" aria-label="Close">×</button><h3>${esc(L.title)}</h3>
    <div class="hpRow"><b>${s.heartHp}/${L.hp}</b><i><b style="width:${(s.heartHp / L.hp) * 100}%"></b></i><small>health</small></div>
    <p><b>${esc(L.feature)}.</b> ${esc(L.twist)}</p><p class="sub needs">${esc(L.handicap.text)}</p>
    ${lodged ? `<p class="sub">Infection lodged in it costs <b>${lodged}</b> health at the end of every wave.</p>` : ''}
    ${!s.endless ? `<p class="sub">Organ ${s.level + 1} of ${LEVELS.length}: pathogens here have ${Math.round(CONFIG.levelHpGrowth * s.level * 100)}% more health than on the heart.</p>` : ''}`;
  popover.hidden = false;
  // (on a phone a column at the side of the map, so the organ stays in sight beside what is said of it, if the words have room there)
  const a = vp.safe(), z = cardZoom(popover), at = vp.toScreen(map.HEART.x, map.HEART.y);
  const col = layout === 'compact' ? columnFor(a, (w) => { popWidth(z, w); return popover.scrollHeight <= popover.clientHeight + 1; }) : 0;
  popWidth(z, col);
  if (col) putCard(popover, sideSpot(drawnSize(popover, z).w, a, at), z);
  else layBeside(popover, at, [], null, organRing().rx * vp.scale + 12);
}
let organCardOpen = false;

/** The node under a point on the map. */
function siteAt(p: { x: number; y: number }): string | null {
  let best: string | null = null, bd = view.touch ? Math.max(46, px(24)) : 40; // (a finger needs a bigger target)
  for (const n of s.nodes) { const d = dist(p, siteById(n.site)); if (d < bd) { bd = d; best = n.site; } }
  return best;
}
/** With nothing in hand: the place beside a wall that a press here would build on (outside the vessel itself: that opens its card). */
function placeAt(p: { x: number; y: number }): map.Site | null {
  if (s.phase !== 'prep' || map.VESSEL_IDS.some((v) => nearestOnVessel(map.VESSELS[v], p).d < 24)) return null;
  const q = snapTo(s, p, { reach: view.touch ? Math.max(56, px(32)) : 64 });
  return q && !q.near ? q.site : null;
}
// ── A node in hand: its preview follows the pointer (or a finger, a little above it), and says what it would do there ──
/** What is told of the place being previewed: a slip beside it, with the way to confirm or put back on a touch screen. */
const placeSlip = document.createElement('div'); placeSlip.id = 'placeSlip'; placeSlip.className = 'popover placeSlip'; placeSlip.hidden = true; placeSlip.setAttribute('role', 'status'); placeSlip.tabIndex = -1; popover.after(placeSlip);
const movingNode = () => (view.moving ? nodeAt(s, view.moving) : undefined);
let slipSig = '';
/** Show a node of this kind at a place (none: put the preview away). */
function showGhost(site: map.Site | null, type: NodeType | null = view.pick ?? null) {
  if (!site || !type) { view.ghost = null; renderSlip(null); return; }
  const n = movingNode(), q = previewPlace(s, site, type, n);
  view.ghost = { site: site.id, type, tone: q.tone, partners: q.partners, crowds: q.crowds, near: q.near, share: q.share, but: n, ...(n ? { level: nodeLevel(n), targets: n.targets } : {}) };
  renderSlip(view.pick ? q : null);
}
/** The vessels near a place, for a card that should leave them in sight. */
const reachCircles = (site: map.Site) => map.VESSEL_IDS.flatMap((v) => { const V = map.VESSELS[v], out: Circle[] = []; for (let d = 0; d <= V.length; d += 40) { const p = map.pointAt(V, d); if (dist(p, site) < 260) out.push({ ...vp.toScreen(p.x, p.y), r: 30 * vp.scale, weight: 0.25 }); } return out; });
/** `q`: the place previewed (only while a node is in hand: the build menu says the same itself). */
function renderSlip(q: Preview | null) {
  document.body.classList.toggle('placing', !!view.pick);
  setHidden(placeSlip, !q); if (!q) { slipSig = ''; return; }
  const move = !!view.moving, n = movingNode(), brief = layout === 'compact', sig = `${q.site.id}${view.pick}${q.text}${q.cost}${view.touch}${brief}${q.vessel.next?.join() ?? ''}${q.vessel.nodes.join()}`;
  if (sig === slipSig) return; slipSig = sig;
  placeSlip.className = `popover placeSlip ${q.tone}${view.touch ? ' touch' : ''}`;
  // (the node by its own name, as its card has it; its vessel before and after; local crowding apart: src/placeInfo.ts)
  setHtml(placeSlip, previewHtml(q, { name: `${nodeClass(view.pick!)} ${nodeTitle(view.pick!, n ? nodeLevel(n) : 1)}`, move, brief, touch: view.touch }));
  layBeside(placeSlip, vp.toScreen(q.site.x, q.site.y), [organBox(vp.to, organRing(), 0.5), ...s.nodes.map((n) => siteById(n.site)).concat(q.site).map((x) => ({ ...vp.toScreen(x.x, x.y), r: 40 * vp.scale, weight: 0.4 })), ...reachCircles(q.site)], undefined, 44 * vp.scale + 12);
}
placeSlip.addEventListener('click', (e) => { const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-slip]'); if (!b || b.disabled) return; if (b.dataset.slip === 'yes' && view.ghost) setDown(view.ghost.site); else dropKind(true); });
/** The preview, moved to a point on the map. */
function aimGhost(p: { x: number; y: number }) { const q = snapTo(s, p, { touch: view.touch, but: movingNode() }); if (q) showGhost(q.site); else if (!view.touch) showGhost(null); } // (a finger off the walls leaves it where it was)
/** With nothing in hand, a special place pointed at says what it is and gives. */
function tellSpecial(p: { x: number; y: number } | null) {
  const x = p && specials().find((q) => dist(q.site, p) < 32); if (!x) { renderSlip(null); return; }
  const sig = `special:${x.site.id}`; if (sig === slipSig) return;
  renderSlip(null); slipSig = sig; placeSlip.className = 'popover placeSlip'; setHidden(placeSlip, false);
  setHtml(placeSlip, `<h3>${esc(SPECIAL[x.kind].name)}</h3><p>A node here: ${esc(SPECIAL[x.kind].gain)}. It helps one.</p>`);
  layBeside(placeSlip, vp.toScreen(x.site.x, x.site.y), [organBox(vp.to, organRing(), OFF_ORGAN)], undefined, 34 * vp.scale + 10);
}
/** The arrow keys walk a node in hand along the walls: left and right along the vessel, up and down to its other side and
 *  on to the next one. */
function stepGhost(dir: 'left' | 'right' | 'up' | 'down') {
  const rows = map.VESSEL_IDS.flatMap((v) => ([1, -1] as const).map((side) => map.wallsOf(map.entryOf(v)).filter((w) => w.vessel === v && w.side === side))).filter((r) => r.length), now = view.ghost ? siteById(view.ghost.site) : null;
  let i = now ? rows.findIndex((r) => r[0].vessel === now.vessel && r[0].side === now.side) : 0; if (i < 0) i = 0;
  if (!now) { showGhost(rows[i][Math.floor(rows[i].length / 2)]); return; }
  if (dir === 'up' || dir === 'down') { const row = rows[(i + (dir === 'down' ? 1 : rows.length - 1)) % rows.length]; showGhost(row.reduce((a, b) => (Math.abs(b.frac - now.frac) < Math.abs(a.frac - now.frac) ? b : a))); }
  else { const row = rows[i], to = now.at + (dir === 'right' ? 24 : -24), on = row.filter((w) => (dir === 'right' ? w.at > now.at : w.at < now.at)); if (on.length) showGhost(on.reduce((a, b) => (Math.abs(b.at - to) < Math.abs(a.at - to) ? b : a))); }
  notices.say(placeSlip.textContent ?? '');
}
/** A vessel looked at between waves: what stands on it, what comes up it, what its shape does. */
function openVessel(v: VesselId) {
  const e = map.entryOf(v), f = vesselFacts(s, e);
  closeSite(); view.vesselOpen = e; popoverIs('vesselCard');
  popover.innerHTML = `<button class="x" data-act="close" aria-label="Close">×</button>${vesselCardHtml(f)}`;
  const q = map.pointAt(map.VESSELS[v], map.alongOwn(v, 0.35)); popover.hidden = false; layBeside(popover, vp.toScreen(q.x, q.y), [organBox(vp.to, organRing(), OFF_ORGAN)], undefined, 40);
  popover.setAttribute('aria-label', f.name); popover.focus({ preventScroll: true });
}

/** Whatever the player does to a game goes through here, to the rules (src/replay.ts). In one of the tutorial's lessons
 *  the coach is asked first: what is not part of the lesson is not done, and the reason is said. */
function act<K extends Op>(g: State, op: K, ...args: Args<K>): Ret<K> {
  const why = tut && g === s ? lessonRefuses(tut, g, op, args) : '';
  if (why) { toast(why); return (op === 'sell' ? -1 : op === 'level' || op === 'repair' || op === 'cancel' ? 0 : false) as Ret<K>; } // (as the rules themselves say no)
  return doAct(g, op, ...args);
}
/** A click on a vessel (on the map or its key) with no cell chosen: send a waiting white cell up it. */
function choose(v: VesselId) { if (sendWith('white', v) && !tut) startHold('white', v); } // (a lesson sends one cell: holding on sends no more)
/** Send a waiting cell of this kind up vessel v. */
/** What each kind of cell does once it is sent. */
const CELL_DOES: Record<Unit, () => string> = {
  white: () => 'it fights its way out', neutrophil: () => 'it engulfs the first bacterium it meets', basophil: () => 'it clings to the first pathogen it meets',
  lymphocyte: () => `it kills the viruses it meets, ${s.lymphoLevel} at most`, mast: () => 'it bursts at the first pathogen it meets',
};
const cellsTold = new Set<Unit>();
/** Send one up a vessel (one waiting, or paid for as it goes). What it does is told the first time a kind goes out in a
 *  visit; after that the cell itself shows it. */
function sendWith(u: Unit, v: VesselId): boolean {
  if (tut) { const why = lessonRefuses(tut, s, 'send', [u, v]); if (why) { toast(why); return false; } }
  const chk = sendUnitCheck(s, u, v);
  if (!chk.ok) { toast(chk.reason); return false; }
  act(s, 'send', u, v); sfx.coin(); lastSig = '';
  const up = `${unitName(u)} up the ${vesselName(v).toLowerCase()}`;
  if (cellsTold.has(u)) notices.say(`${up}.`); else { cellsTold.add(u); toast(`${up}: ${CELL_DOES[u]()}.`); }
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
/** The bacteria an IgG at this site can be aimed at (src/aim.ts). */
function targetList(mode: 'aim' | 'reaim', site: string): string {
  const { here, rest } = aimChoices(s, waveHidden(s) ? [] : comingSpawns()), row = (b: BacteriumType) => aimRow(s, b, mode, site);
  // (a lesson's IgG is aimed at what its wave brings: no list of other organs' bacteria to borrow from)
  return aimListHtml(mode, here.map(row), (tut ? [] : rest).map(row), { bug: (b) => icon(b, 34), look: (b) => `<img class="look" alt="" width="44" height="34" src="${nodeIcon('igg', IGG_SKIN_OF[b])}">` });
}
/** The target chosen for an IgG is known here, or is borrowed now for the rest of the organ. */
function haveTarget(b: BacteriumType): boolean {
  if (hasTarget(s, b)) return true;
  if (tut) { const why = lessonRefuses(tut, s, 'borrow', [b]); if (why) { toast(why); return false; } }
  if (!act(s, 'borrow', b)) { toast(borrowCheck(s, b).reason); return false; }
  return true;
}
/** Bacteria names in italics, joined. */
const targetNames = (ts: BacteriumType[]) => ts.map((b) => `<i>${esc(CONFIG.pathogens[b].plural)}</i>`).join(' and ');
const MULT_LINE = `×${CONFIG.iggMatch.target} on its target, ×${CONFIG.iggMatch.other} on every other bacterium, ×${CONFIG.iggMatch.nonBacterium} on viruses.`;

/** What the one popover over the map holds now, as its class: a site's ring of kinds to build, a placed node's card, the
 *  IgG target list, the organ's card, a vessel of an attack being planned, or (touch) the list of kinds. */
function popoverIs(kind: '' | 'radial' | 'wide' | 'kindsCard' | 'nodeCard' | 'organCard' | 'vesselCard' | 'planPop') { popover.className = kind ? `popover ${kind}` : 'popover'; }
const cardView = (v: VesselId) => ({ vessel: vesselName(v), found: progress.forms, narrow: layout === 'compact' });
/** The ring was opened with a key from the panel's list of places: the list has the focus again when it closes. */
let fromList = false;
/** `byKey`: opened from the keyboard, so the first kind takes the focus. */
function openSite(id: string, mode: View['popMode'] = 'main', byKey = false) {
  if (byKey) fromList = true;
  // in a lesson the one place to build on is the ringed one: a press near it means it, and no other opens
  if (tut && s.phase === 'prep' && !nodeAt(s, id)) { id = lessonPlace(tut, id) ?? id; const why = lessonRefuses(tut, s, 'place', [id, lessonOf(tut).build?.type]); if (why) { toast(why); return; } }
  if (s.phase !== 'prep') {
    // during a wave a placed node can be looked at (what it is, and what an IgG is aimed at), not changed
    const node = nodeAt(s, id);
    if (!node || s.phase !== 'combat') { toast('Lymph nodes can only be placed between waves.'); return; }
    view.selectedSite = id; view.popMode = 'main'; organCardOpen = false; nodePeek = true; popoverIs('nodeCard'); showPeek(node);
    placePopover(siteById(id));
    return;
  }
  view.selectedSite = id; view.popMode = mode; organCardOpen = false; nodePeek = false;
  const site = siteById(id);
  const node = nodeAt(s, id);
  popoverIs(mode !== 'main' ? 'wide' : node ? 'nodeCard' : view.touch ? 'kindsCard' : 'radial'); // (the target list is wide, so all twelve fit without scrolling)
  const x = `<button class="x" data-act="close" aria-label="Close">×</button>`;
  const back = `<p><button data-act="back">Back</button></p>`;
  if (mode === 'aim') {
    popover.innerHTML = `${x}<h3>Aim the IgG node</h3><p class="sub">${MULT_LINE}</p>
      ${targetList('aim', id)}${back}`;
  } else if (mode === 'reaim' && node) {
    popover.innerHTML = `${x}<h3>Re-aim the IgG node</h3><p class="sub">Now aimed at ${targetNames(node.targets)}. Re-aiming costs ${CONFIG.iggRetarget} energy.</p>
      ${targetList('reaim', id)}${back}`;
  } else if (node) {
    popover.innerHTML = nodeCardHtml(s, node, cardView(site.vessel));
  } else if (!view.touch) {
    // with a pointer: the kinds of node in a ring round the site; pointing at one (or focusing it) previews it on the
    // site, reach and all, and describes it under the ring, with the combinations it would join here
    const kinds = shown().nodes, n = kinds.length, R = 75;
    const btns = kinds.map((t, i) => {
      const st = CONFIG.nodes[t], c = t === 'igg' ? iggBuildCheck(s, id) : buildCheck(s, id, t);
      const a = -Math.PI / 2 + (i / n) * Math.PI * 2, x = 104 + Math.cos(a) * R, y = 104 + Math.sin(a) * R;
      const combos = comboPreview(t, id), ready = combos.some((m) => m.ready);
      const blurb = t === 'ige' ? st.blurb.replace('two waves', `${igeLife(s)} wave${igeLife(s) === 1 ? '' : 's'}`) : st.blurb;
      const here = previewPlace(s, site, t).lines.filter((l) => l.tone === 'warn' || l.tone === 'synergy').slice(0, 3);
      const info = `<h4>${esc(nodeFullName(t, 1))} <i class="role">${esc(roleBeside(t))}</i> · ${nodeCost(s, t)} energy</h4><p>${esc(blurb)}</p>${here.map((l) => `<p class="${l.tone}">${esc(l.text)}</p>`).join('')}${combos.map((m) => `<p class="cmb">${m.ready ? '<b>Ready here:</b> ' : ''}${esc(m.text)}</p>`).join('')}${c.ok ? '' : `<p class="why">${esc(c.reason)}</p>`}`;
      return `<button data-act="build" data-type="${t}" class="rbtn${ready ? ' combo' : ''}" style="left:${x}px;top:${y}px" ${c.ok ? '' : 'aria-disabled="true" data-off="1"'} aria-label="${esc(`${nodeFullName(t, 1)}, ${st.role}, ${nodeCost(s, t)} energy${c.ok ? '' : `: ${c.reason}`}`)}" data-info="${esc(info)}"><img alt="" src="${nodeIcon(t)}">${newTag(t)}<span class="rc">${nodeCost(s, t)}</span></button>`;
    }).join('');
    const intro = `<h4>Place a lymph node</h4><p>Beside the ${esc(vesselName(site.vessel).toLowerCase())}.${s.perks.cheapFirst && !s.discountUsed ? ' Your first node this build costs half.' : ''} Point at a kind to see its reach.</p>${firstHeart() && !tut ? '<p class="sub">More kinds open as the heart\'s waves go on.</p>' : ''}`;
    popover.innerHTML = `<span class="ring" aria-hidden="true"></span>${btns}<button class="x rx" data-act="close" aria-label="Close">×</button><div class="rcap" role="status" data-intro="${esc(intro)}">${intro}</div>`;
  } else {
    // on a touch screen there is no pointing first: preview the first node that can be placed, so its reach shows
    if (view.touch && !view.ghost) { const first = shown().nodes.find((t) => (t === 'igg' ? iggBuildCheck(s, id) : buildCheck(s, id, t)).ok); if (first) showGhost(site, first); }
    popover.innerHTML = `${x}<h3>Place a lymph node</h3><p class="sub">Beside the ${esc(vesselName(site.vessel).toLowerCase())}.${s.perks.cheapFirst && !s.discountUsed ? ' Your first node this build costs half.' : ''} <span class="undo">You can cancel it, for all of it back, until the wave starts.</span></p>
      ${placeKindsHtml(kindRows().map((x) => {
        // IgG still needs a target, picked (or borrowed) in the next step: open while any target can take it
        const c = x.type === 'igg' ? iggBuildCheck(s, id) : buildCheck(s, id, x.type);
        return { ...x, blurb: kindLine(s, x.type), why: c.ok ? '' : c.reason };
      }), s.energy, nodeIcon)}${firstHeart() && !tut ? '<p class="sub">More kinds open as the heart\'s waves go on.</p>' : ''}`;
  }
  placePopover(site, byKey);
}
/** The pop-up's width: `w` as a column at the side of a phone's map, else its own (style.css). Larger text takes it no farther than the free part of the map. */
function popWidth(z: number, w = 0) {
  const own = w ? `${Math.round(w / z)}px` : ''; setStyle(popover, 'width', own); setStyle(popover, '--w', own);
  const most = vp.safe().w - 12; if (z > 1 && popover.offsetWidth * z > most) setStyle(popover, 'width', `${Math.floor(most / z)}px`);
}
/** Shows the site's popover beside it, kept wholly inside the map (in the map's own coordinates: a zoomed map scrolls). */
/** A special place's picture, for the Field Guide. */
const specialPics = new Map<SpecialKind, string>();
function specialIcon(k: SpecialKind): string {
  if (!specialPics.has(k)) { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d')!; x.translate(64, 64); x.scale(1.9, 1.9); drawSpecial(x, k); specialPics.set(k, c.toDataURL()); }
  return specialPics.get(k)!;
}
function placePopover(site: ReturnType<typeof siteById>, byKey = false) {
  popover.hidden = false;
  const a = vp.safe(), side = layout === 'compact' && /nodeCard|kindsCard/.test(popover.className); // (on a phone, a column at the side)
  const z = cardZoom(popover); popWidth(z, side ? sideWidth(a) : 0);
  // (kinds that do not all fit one above the other become tiles, two to a row: none has to be scrolled for)
  popover.classList.toggle('tiles', side && popover.classList.contains('kindsCard') && popover.scrollHeight > popover.clientHeight + 1);
  const { w: pw, h: ph } = drawnSize(popover, z);
  const { x: cx, y: cy } = vp.toScreen(site.x, site.y);
  if (popover.classList.contains('radial')) {
    // the ring keeps to the map's uncovered part: near an edge it slides inward rather than run under a bar
    const at = inSafe(cx - pw / 2, cy - ph / 2, pw, ph, 4);
    putCard(popover, at, z);
    popover.classList.toggle('up', cy > a.y + a.h * 0.55); // (its description above the ring when the site is low on the map)
    const cap = popover.querySelector<HTMLElement>('.rcap')!, half = cap.offsetWidth * z / 2, mid = at.left + pw / 2; // (and moved aside near an edge)
    cap.style.setProperty('--aside', `${Math.round((Math.max(a.x + 6 + half, Math.min(a.x + a.w - 6 - half, mid)) - mid) / z)}px`);
    popover.setAttribute('aria-label', 'Place a lymph node');
    ((byKey ? popover.querySelector<HTMLElement>('.rbtn:not([data-off])') : null) ?? popover).focus({ preventScroll: true }); // (as below)
    return;
  }
  if (popover.classList.contains('wide')) putCard(popover, inSafe(a.x + (a.w - pw) / 2, a.y + (a.h - ph) / 2, pw, ph), z);
  else if (side) putCard(popover, sideSpot(pw, a, { x: cx }), z);
  else layBeside(popover, { x: cx, y: cy }, [organBox(vp.to, organRing(), OFF_ORGAN)]);
  // (the card itself takes the focus, not its first button: a press of the space bar must never buy something)
  popover.setAttribute('aria-label', popover.querySelector('h3')?.textContent ?? '');
  popover.focus({ preventScroll: true });
}
/** A kind of node picked up in the panel, to be set down on the next + chosen (pressed again, it is put back). */
/** `byKey`: picked with the keyboard, which goes on in the panel (its list of places). */
function pickKind(t: NodeType, why: string, byKey = false) {
  if (s.phase !== 'prep') return;
  if (kindRows().find((x) => x.type === t)?.why) { toast(why); return; }
  const was = view.pick; closeSite(); dropKind(); view.pick = was === t ? null : t; renderSlip(null); lastSig = '';
  if (view.pick && layout === 'compact' && !byKey) { panelPeek = false; toast(`${nodeFullName(t, 1)}: tap beside a vessel to try a place.`); } // (the panel gives the map back)
  else notices.say(view.pick ? `${nodeFullName(t, 1)} in hand: place it anywhere along a vessel's wall. The arrow keys move it, Enter places it, Escape puts it back.` : `${nodeFullName(t, 1)} put back.`);
  // (in a lesson it stands on the ringed place at once: Enter places it)
  if (view.pick && byKey) { const v = unguarded(s)[0] ?? map.ENTRY_IDS[0], at = tut ? lessonOf(tut).build?.site : undefined; showGhost((at ? siteById(at) : bestPlace(s, map.routesOf(v)[0], t, true)) ?? null); }
}
/** A placed node taken in hand, to stand somewhere else: nothing is paid until it is set down. */
function takeUp(id: string) {
  if (tut) { toast(lessonRefuses(tut, s, 'move', [id])); return; } // (a lesson's nodes stand where it needs them)
  const n = nodeAt(s, id), c = moveCheck(s, id); if (!n || !c.ok) { toast(c.reason); return; }
  closeSite(); dropKind(); view.pick = n.type; view.moving = id; lastSig = ''; showGhost(null);
  notices.say(`${fullNameOf(n)} in hand: choose its new place. ${moveCost(s, n) ? `Moving costs ${moveCost(s, n)} energy.` : 'Moving it is free: it was placed since the last wave.'} Escape leaves it where it is.`);
  if (view.touch) toast('Tap beside a vessel to try a new place.');
}
/** `told`: the player put it back (rather than set it down). */
function dropKind(told = false) { if (view.pick) { if (told) notices.say(view.moving ? 'Left where it was.' : 'Put back: nothing spent.'); view.pick = null; view.moving = null; view.ghost = null; renderSlip(null); dragFrom = null; lastSig = ''; } }
/** The wave starts, and what was open for building is put away. */
function startTheWave() { if (s.phase === 'prep' && act(s, 'start')) { closeSite(); dropKind(); lastSig = ''; } }
/** The kind in hand, set down on this place (an IgG's target is chosen next). */
function setDown(id: string, byKey = false) {
  if (tut) id = lessonPlace(tut, id) ?? id; // (beside the ringed place is the ringed place)
  const t = view.pick!, from = view.moving, c = from ? moveCheck(s, from, id) : t === 'igg' ? iggBuildCheck(s, id) : buildCheck(s, id, t);
  if (tut && !from) { const why = lessonRefuses(tut, s, 'place', [id, t]); if (why) { toast(why); return; } } // (it stays in hand, to be tried again)
  if (!c.ok) { toast(c.reason); return; }
  dropKind();
  if (from) { const n = nodeAt(s, from)!, price = moveCost(s, n); if (act(s, 'move', from, id)) { sfx.coin(); saveBuild(); notices.say(`${fullNameOf(n)} moved${price ? `, for ${price} energy` : ''}.`); } return; }
  if (t === 'igg') openSite(id, 'aim');
  else if (act(s, 'place', id, t)) {
    saveBuild(); notices.say(`${nodeFullName(t, 1)} placed.`);
    // (its place has left the list: the keyboard goes back to the kinds; in a lesson, whose one node now stands, to Start)
    if (byKey) { drawPanel(); (panel.querySelector<HTMLElement>(tut ? '[data-act="start"]' : `[data-act="pickKind"][data-type="${t}"]`) ?? (tut ? $('fieldStart') : null))?.focus(); }
  }
}
/** A duel's planner: the vessel whose pop-up is open. */
let planVessel: VesselId | null = null, planSpot: Spot | null = null;
/** A placed node looked at during a wave (its popover open, read-only). */
let nodePeek = false, peekHtml = '', peekAt = 0;
/** That card, with the node as it is now: its kills, its health. */
function showPeek(n: LymphNode) {
  const h = nodeCardHtml(s, n, cardView(siteById(n.site).vessel));
  if (h !== peekHtml || popover.hidden) { peekHtml = h; morph(popover, h); }
}
function closeSite() {
  nodePeek = false;
  if (popover.contains(document.activeElement)) {
    (document.activeElement as HTMLElement).blur();
    if (fromList) panel.querySelector<HTMLElement>(`[data-act="site"][data-site="${view.selectedSite}"]`)?.focus({ preventScroll: true });
  }
  fromList = false;
  popover.hidden = true; setStyle(popover, 'width', ''); view.selectedSite = null; view.vesselOpen = null; if (!view.pick) view.ghost = null; view.popMode = 'main'; organCardOpen = false; planVessel = null; popoverIs('');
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
  if (cap) setHtml(cap, b?.dataset.info ?? cap.dataset.intro ?? '');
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
  if (b && view.selectedSite && !nodeAt(s, view.selectedSite)) showGhost(siteById(view.selectedSite), b.dataset.type as NodeType);
});
popover.addEventListener('focusin', (e) => {
  ringCaption((e.target as HTMLElement).closest('[data-act="build"]') as HTMLElement | null);
  const b = (e.target as HTMLElement).closest('[data-act="build"]') as HTMLElement | null;
  if (b && view.selectedSite && !nodeAt(s, view.selectedSite)) showGhost(siteById(view.selectedSite), b.dataset.type as NodeType);
});
popover.addEventListener('pointerleave', () => { if (!view.pick) view.ghost = null; ringCaption(null); });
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
  const what = el.dataset.act;
  if (what === 'close') closeSite();
  else if (what === 'back') openSite(id, 'main');
  else if (what === 'toreaim') openSite(id, 'reaim');
  else if (what === 'move') takeUp(id);
  else if (what === 'levelUp') {
    const paid = act(s, 'level', id);
    if (paid) { sfx.coin(); notices.say(`Evolved: ${fullNameOf(nodeAt(s, id)!)}, for ${paid} energy.`); lastSig = ''; openSite(id, 'main'); }
  }
  else if (what === 'repair') {
    const paid = act(s, 'repair', id);
    if (paid) { sfx.coin(); notices.say(`Repaired to full health, for ${paid} energy.`); lastSig = ''; openSite(id, 'main'); }
  }
  else if (what === 'sell') {
    const was = nodeAt(s, id), name = was ? fullNameOf(was) : 'Node', back = act(s, 'sell', id);
    if (back >= 0) { notices.say(`${name} sold: ${back} energy back.`); closeSite(); lastSig = ''; }
  }
  else if (what === 'cancel') {
    const was = nodeAt(s, id), name = was ? fullNameOf(was) : 'Node', back = act(s, 'cancel', id);
    if (back) { notices.say(`${name} cancelled: ${back} energy back.`); closeSite(); lastSig = ''; }
  } else if (what === 'build') {
    const type = el.dataset.type as NodeType;
    if (el.dataset.off) { const c = type === 'igg' ? iggBuildCheck(s, id) : buildCheck(s, id, type); toast(c.reason); return; }
    // (by touch a kind is first shown at the place, and confirmed or moved about there)
    if (view.touch) { closeSite(); view.pick = type; lastSig = ''; showGhost(siteById(id)); return; }
    if (type === 'igg') { openSite(id, 'aim'); return; }
    if (act(s, 'place', id, type)) { notices.say(`${nodeFullName(type, 1)} placed.`); closeSite(); lastSig = ''; }
  } else if (what === 'aim') {
    const b = el.dataset.target as BacteriumType;
    if (haveTarget(b) && act(s, 'place', id, 'igg', [b])) { notices.say(`${nodeFullName('igg', 1)} placed, aimed at ${CONFIG.pathogens[b].plural}.`); closeSite(); lastSig = ''; }
  } else if (what === 'prio') {
    if (act(s, 'priority', id, el.dataset.prio as Priority)) { notices.say(`It now fires at ${PRIORITIES.find((p) => p.id === el.dataset.prio)!.blurb}.`); openSite(id, view.popMode); }
  } else if (what === 'reaim') {
    const b = el.dataset.target as BacteriumType;
    if (haveTarget(b) && act(s, 'retarget', id, [b])) { notices.say(`IgG re-aimed at ${CONFIG.pathogens[b].plural}, for ${CONFIG.iggRetarget} energy.`); closeSite(); lastSig = ''; }
  }
});

/** Every build (placing, evolving, re-aiming) is saved at once, so a reload keeps it. */
function saveBuild() { if (s.phase === 'prep' && gameShown && !s.attack) { career.run = snapshot(s); saveNow(); } }
popover.addEventListener('click', saveBuild);

// A tap outside an open pop-up (the build menu or a pathogen's card) closes it. On the map, that tap does only that,
// so closing it never also opens the next site or a vessel by accident; elsewhere, the button tapped still works.
let swallowTap = false;
document.addEventListener('pointerdown', (e) => {
  const t = e.target as Node;
  const openPop = !popover.hidden && !popover.contains(t) ? 'site' : !inspectEl.hidden && !inspectEl.contains(t) ? 'inspect' : null;
  if (!openPop || menuPage || tut || placeSlip.contains(t)) return;
  if (openPop === 'site') closeSite(); else closeInspect();
  swallowTap = t === canvas;
}, { capture: true });
/** The cards that lie over the map in the full-window layout (the boss's bar, a wave's hint, a short note, the organ's
 *  label): they never take a click meant for the map, and the one under the pointer fades so what it covers shows. */
const overMap = () => (inShell() ? [$('bossBar'), $('waveHint'), toastEl, organTag].filter((el) => el && !el.hidden && el.offsetWidth > 0) : []);
const cardAt = (x: number, y: number) => overMap().find((el) => { const r = el.getBoundingClientRect(); return x >= r.left - 4 && x <= r.right + 4 && y >= r.top - 4 && y <= r.bottom + 4; }) ?? null;
function peekCards(x: number, y: number) { const at = x < 0 ? null : cardAt(x, y); for (const el of [$('bossBar'), $('waveHint'), toastEl, organTag]) el?.classList.toggle('peek', el === at); }
// right click puts back what is in hand
canvas.addEventListener('contextmenu', (e) => { if (view.pick || view.touch) { e.preventDefault(); if (!view.touch) dropKind(true); } });
/** A finger dragging a node in hand: where it went down (the preview then keeps above it, in sight). */
let dragFrom: { x: number; y: number } | null = null;
canvas.addEventListener('pointerdown', (e) => {
  if (e.button === 2) return;
  if (swallowTap) { swallowTap = false; return; }
  if (watching) return; // a replay is watched, not played
  const p = toMap(e);
  // a click on a card where the map under it has nothing to click puts the card away, as a click on it always did
  const card = cardAt(e.clientX, e.clientY);
  if (card && (card.id === 'waveHint' || card.id === 'organTag') && !siteAt(p) && !vesselAt(p) && !onOrgan(p) && !(s.phase === 'combat' && pathogenAt(s, p, 0, figureScale(vp.scale))) && !(planning() && planTagAt(p.x, p.y))) { card.click(); return; }
  if (planning()) {
    // (a vessel's tag of what is planned up it opens it too)
    const tag = planTagAt(p.x, p.y), v = tag ?? (vesselAt(p) ? map.entryOf(vesselAt(p)!) : null);
    if (v) openPlanVessel(v); else closeSite();
    return;
  }
  if (inAttack()) {
    // the defender plays the organ; a pathogen can be looked at, and a vessel tapped takes the squads sent next
    const bug = s.phase === 'combat' ? pathogenAt(s, p, view.touch ? Math.max(8, px(14) - 16) : 0, figureScale(vp.scale)) : null;
    if (bug) { openInspect(bug.id); return; }
    closeInspect();
    const v = vesselAt(p);
    if (v && s.phase === 'combat') { aim = map.entryOf(v); lastSig = ''; toast(`Squads now go up the ${vesselName(aim).toLowerCase()}.`); }
    return;
  }
  if (s.phase === 'prep') {
    if (view.pick) { // a node in hand: a click sets it down; a tap tries the place (its slip confirms)
      aimGhost(p); if (view.touch) dragFrom = { x: e.clientX, y: e.clientY }; else if (view.ghost) setDown(view.ghost.site);
      return;
    }
    const site = siteAt(p);
    const at = placeAt(p);
    if (site && !(at && dist(p, at) < dist(p, siteById(site)))) { openSite(site); return; } // (between a node and a free place beside it: the nearer)
    closeSite();
    if (at) { openSite(at.id); return; }
    if (onOrgan(p)) { openOrgan(); return; }
    const v = vesselAt(p); if (v) openVessel(v);
  } else if (s.phase === 'combat' && view.target) {
    const v = vesselAt(p);
    if (v) commitTarget(v);
  } else if (s.phase === 'combat') {
    const bug = pathogenAt(s, p, view.touch ? Math.max(8, px(14) - 16) : 0, figureScale(vp.scale));
    if (bug) { openInspect(bug.id); return; }
    closeInspect();
    if (onOrgan(p)) { openOrgan(); return; }
    const v = vesselAt(p);
    if (v) choose(v);
    else if (siteAt(p)) openSite(siteAt(p)!);
  }
});
// (a touch does one thing: no click follows it, for it would fall on whatever the touch has just opened under the finger)
canvas.addEventListener('touchend', (e) => { if (e.cancelable) e.preventDefault(); });
// (a card opened by a press keeps the focus: the press itself would give it back to the page)
canvas.addEventListener('mousedown', (e) => { if (document.activeElement === popover) e.preventDefault(); });
canvas.addEventListener('pointermove', (e) => {
  const p = toMap(e);
  peekCards(e.clientX, e.clientY);
  view.hoverSite = siteAt(p);
  view.hoverVessel = s.phase === 'combat' || planning() ? vesselAt(p) : null;
  if (inAttack()) view.hoverSite = null;
  view.hoverPlace = !view.touch && !view.pick && !view.hoverSite && !inAttack() && !planning() ? placeAt(p) : null;
  if (view.pick && s.phase === 'prep') {
    if (!view.touch) aimGhost(p);
    else if (dragFrom) { const lift = Math.min(58, Math.hypot(e.clientX - dragFrom.x, e.clientY - dragFrom.y)); if (lift > 8) aimGhost(toMap(e, lift)); }
  }
  if (!view.pick && !view.touch) tellSpecial(popover.hidden && !planning() ? p : null);
  canvas.style.cursor = view.pick ? 'crosshair' : (s.phase === 'prep' && (view.hoverSite || view.hoverPlace)) || view.hoverVessel ? 'pointer' : 'default';
});
canvas.addEventListener('pointerleave', () => { view.hoverVessel = null; view.hoverSite = null; view.hoverPlace = null; dragFrom = null; if (view.pick && !view.touch) showGhost(null); endHold(); peekCards(-1, -1); });
for (const ev of ['pointerup', 'pointercancel'] as const) window.addEventListener(ev, () => { endHold(); dragFrom = null; });
window.addEventListener('keyup', endHold);
window.addEventListener('blur', endHold);

/** The build phase before the wave being fought (or just lost): Retry this wave goes back there. */
let retryRun: ReturnType<typeof snapshot> | null = null;
/** Retry this wave: back to the start of its build phase, with the health, energy, nodes and cells it had then. After
 *  a loss the gold its cleared waves earned has been paid, so it isn't counted again. */
/** This game's tries, when they count (the next organ to clear): "try 2 of 3"; and whether another may begin. */
const triesCount = () => !practice && !s.attack && countsTries(career, s);
const triesText = () => triesLine(career, s, { practice: !!practice, guided: !!tut });
const NO_TRIES = 'No tries left: this is your third try at this organ.';
const canRetry = () => !s.attack && !practice && !!retryRun && retryRun.level === s.level && (s.phase === 'combat' || (s.phase === 'defeat' && !s.endless));
function retryWave() {
  if (!canRetry() || !retryRun) return;
  if (triesCount() && !useTry(career, s.level)) { toast(NO_TRIES); return; }
  note('restarts', 'wave');
  const sp = s.speed, lost = s.phase === 'defeat';
  s = resumeGame(retryRun, runPerks(retryRun)); s.speed = sp;
  if (lost) s.goldEarned = 0;
  career.run = snapshot(s); saveNow();
  lastPhase = `${s.level}:${s.wave}:${s.phase}`; spentToasted = 0; closeSite(); closeInspect(); lastSig = ''; overlaySig = '';
  notices.say(`Back to the start of wave ${s.wave}: build, then try it again.`);
}
/** Help on a struggling organ (src/firstHour.ts): a fresh try at it, the next to clear, starts with more energy and an
 *  extra white cell, once the player has asked for it after a loss. */
const assisted = () => career.assist === s.level && triesCount();
function applyAssist() {
  if (!assisted() || s.wave !== 1 || s.phase !== 'prep') return;
  s.energy += assistEnergy(levelDef(s).startEnergy); s.stock.white += ASSIST.white;
}
function restart() {
  if (practice) { if (tut) beginLesson(tut.lesson); return; } // (a lesson begins again: nothing in it counts)
  if (inAttack()) { replan(); return; }
  if (inDefend()) { rematchDefend(); return; }
  if (s.daily) { startDaily(true, s.daily, s.dailyV === 2); return; }
  // an organ locked again (the run ended on it): back to its checkpoint, not a free replay of it
  if (!s.endless && s.level >= unlocked) { playLevel(Math.max(0, unlocked - 1), true); return; }
  if (triesCount() && !useTry(career, s.level)) { toast(NO_TRIES); return; }
  note('restarts', 'organ');
  // the gold this organ's cleared waves have earned is kept, not thrown away with the run
  if (!s.endless && (s.phase === 'prep' || s.phase === 'combat') && s.goldEarned) { career.gold += s.goldEarned; s.goldEarned = 0; saveNow(); }
  const sp = s.speed, borrowed = s.borrowed, endless = s.endless; s = endless ? newGame(stageLevel(1), myPerks(undefined, false, { level: stageLevel(1) }), undefined, 1) : newGame(s.level, myPerks(s.perks.mode, true, { level: s.level })); if (!endless) { s.borrowed = borrowed; applyAssist(); } lastPhase = ''; spentToasted = 0; s.speed = sp; closeSite(); lastSig = ''; overlaySig = ''; toast(endless ? 'A new endless run, from the heart.' : `A fresh start: the ${levelDef(s).organ.toLowerCase()} is at full health.`); }
/** Is the career's game being played: no duel, and neither won nor lost? */
const playing = (g: State) => !g.attack && (g.phase === 'prep' || g.phase === 'combat');
/** A run worth asking about before it is thrown away: past the first wave, or with something built for it. */
const runInProgress = () => playing(ownGame()) && somethingToLose(ownGame());
/** Would another game end a run: one in progress, or an endless one between its stages? */
const endsRun = () => { const g = ownGame(); return runInProgress() || (!!g.endless && (g.stage > 1 || g.phase === 'victory')); };
/** Another game comes on the screen: whatever was open over the last one is put away. */
function clearTheTable() { closeSite(); dropKind(); closeInspect(); view.target = null; lastSig = ''; overlaySig = ''; organTagFor = ''; }
/** The game just begun goes on the screen, running. */
function putOnScreen() { clearTheTable(); closeMenu(); lastPhase = ''; spentToasted = 0; gameShown = true; s.paused = false; pausedBeforeMenu = false; }
// ── The tutorial: its lessons, apart from the campaign (src/lessons.ts, src/tutorial.ts) ──
const coachEl = $('coach');
/** The one control the tutorial's step is about, ringed (a control drawn again has lost its ring: it is put back). */
let ringed: Element | null = null;
function ringControl(el: Element | null) {
  if (ringed !== el) { ringed?.classList.remove('coach-hl'); ringed = el; }
  if (el && !el.classList.contains('coach-hl')) el.classList.add('coach-hl');
}
/** The slip and its ring away (the tutorial over, or a page open over it). */
function hideCoach() {
  if (coachEl.hidden) return;
  coachEl.hidden = true; coachSpot = null; coachStep = coachSaid = null; ringControl(null); drawCoachLink(null, null, 0, 0);
}
/** Menu actions that only look around (its own pages, settings) or go on with the tutorial itself: it carries on under
 *  them. Any other ends it first, so that a backup, a purchase or another game is always the campaign's. */
const PRACTICE_KEEPS = new Set(['close', 'back', 'settings', 'set', 'eventKind', 'bindKey', 'resetKeys', 'howto', 'guide', 'guideEntry', 'endPractice', 'lessonAgain', 'sound', 'fullScreen']);
/** The menu's Tutorial: its lessons, one little game each on the heart, played with what every new player has. What
 *  the player keeps and the game on the screen are put aside, and come back as they were when it ends. It opens on the
 *  lesson the player had come to. */
function startLessons(from = resumeAt(career)) {
  if (practice) endPractice(false);
  if (watching) stopWatching(false); // (a replay makes way: the game it was shown over is the one that comes back)
  const sp = s.speed, p = beginPractice({ career, progress, s, gameShown, retryRun }, lessonGame(from));
  practice = p.held; ({ career, progress, s, gameShown, retryRun } = p.now); s.speed = sp;
  tut = startTutorial(from); note('tutorial', 'started', true);
  prepareOrgan(s.level); putOnScreen(); bareMap();
  if (practice.gameShown) toast('The tutorial: nothing in it counts, and your game waits as you left it.');
}
/** The next lesson's little game (or the same one again) takes the last one's place. */
function beginLesson(i: number) {
  if (!practice) return;
  const sp = s.speed; s = lessonGame(i); s.speed = sp;
  tut = startTutorial(i);
  putOnScreen(); bareMap();
}
/** A lesson's map begins bare: the cards the game before it left over the map (a wave's summary and banner, a boss's
 *  introduction, a combination found) are put away. (A game of the player's own puts its cards right as it is saved.) */
function bareMap() { for (const id of ['waveSummary', 'bossIntro', 'discovery', 'waveBanner']) $(id).hidden = true; discoveryT = 0; }
/** A lesson is behind the player: written at once to the career they keep (which waits aside while the tutorial runs),
 *  so a page closed in the tutorial opens where it had come to. Nothing else of a lesson is kept. */
function lessonDone(i: number) {
  if (!practice) return;
  lessonLearned(practice.career, i); lessonLearned(career, i);
  saveCareer(store, practice.career);
}
/** The coach looks at the game; a lesson that has just shown what it teaches is written down at once. */
function tickCoach() {
  if (!tut) return;
  const was = tut.step; tutorialTick(tut, s);
  if (tut.step === 'after' && was !== 'after' && tut.passed) lessonDone(tut.lesson);
}
/** Back from the tutorial to the game it was opened from (paused, if a wave is on), or to the title. Left before its
 *  end, it waits at the lesson it had come to. */
function endPractice(say = true) {
  if (!practice) return;
  // (left with the coach still up: before its end, unless its last lesson is learned already; Finish has put the coach away)
  const left = !!tut, over = !!tut && tutorialOver(tut);
  if (tut) { note('tutorial', over ? 'done' : 'skipped', true); tut = null; hideCoach(); }
  ({ career, progress, s, gameShown, retryRun } = practice); practice = null;
  loadLevel(s.level, s.stage ? stageMap(s.stage) : {}); prepareOrgan(s.level); // (the lessons were fought on the heart's vessels)
  clearTheTable(); closeMenu(); lastPhase = `${s.level}:${s.wave}:${s.phase}`; spentToasted = 0;
  s.paused = s.phase === 'combat'; // (between waves nothing moves: there is nothing to pause)
  if (!gameShown) openMenu({ page: 'main' });
  if (say) toast(`${left && !over ? `The tutorial waits at lesson ${resumeAt(career) + 1}.` : 'Tutorial complete.'}${gameShown ? ` Your game is as you left it${s.paused ? ', paused' : ''}.` : careerStarted() ? ' Your career is as you left it.' : left && !over ? '' : ' Defend begins the campaign.'}`);
}
/** The last card's Finish: the tutorial is over (its last lesson wrote that down), and what it was opened from comes back. */
function finishLessons() {
  note('tutorial', 'done', true); tut = null; hideCoach();
  endPractice();
}
coachEl.addEventListener('click', (e) => {
  const el = (e.target as HTMLElement).closest('[data-coach]') as HTMLElement | null;
  if (!el || !tut) return;
  const what = el.dataset.coach, i = tut.lesson;
  if (what === 'leave') { endPractice(); return; }
  if (what === 'again') { beginLesson(i); return; }
  const after = tut.step === 'after', to = tutorialNext(tut);
  if (after) lessonDone(i); // (one that showed what it teaches is written already; one left behind with Go on is behind the player all the same)
  if (to === 'lesson') beginLesson(i + 1); else if (to === 'finish') finishLessons();
});
/** Draw the coach: the callout box near what it is about but leaving the action in view (src/callout.ts), and a
 *  highlight on panel controls. */
let coachSpot: Spot | null = null, coachStep: string | null = null, coachSaid: string | null = null;
function renderCoach() {
  const text = tut && !menuPage ? tutorialText(tut, s) : null;
  const target = tut && text ? tutorialTarget(tut, s, view.target === 'abx' ? null : view.target) : null;
  view.coachAt = target?.at ?? null;
  if (!tut || !text) { hideCoach(); return; }
  // (the button and the prices are in the side panel, or on the map and in the top bar while it is folded away)
  const side = panelOpen() && layout !== 'compact', hl = target?.panel === 'start' ? (side ? panel.querySelector('[data-act=start]') : $('fieldStart')) : target?.panel === 'cells' ? cellBar.querySelector(`[data-act="pickCell"][data-u="${lessonOf(tut).send?.unit}"]`) ?? cellBar : null;
  ringControl(hl);
  // (the cards to read end with a button; the others wait for the player to do what they ask)
  const body = forTouch(view.touch ? text.body.replace(' (or press its number)', '') : text.body);
  setHtml(coachEl, `<p class="coachKicker">${esc(text.kicker)}</p><h3>${esc(text.title)}</h3><p>${esc(body)}</p>${text.next ? `<div class="coachButtons">${text.again ? '<button data-coach="again" class="primary">Try again</button>' : ''}<button data-coach="next"${text.again ? '' : ' class="primary"'}>${esc(text.next)}</button>${tut.step === 'end' ? '' : '<button data-coach="leave">Leave</button>'}</div>` : ''}`);
  coachEl.hidden = false;
  // (a new card with buttons takes the keyboard for its first, so Enter goes on; a pointer sees no ring for it. A card
  // that turns from the map to a control, the cell to pick, or back finds its place afresh, beside what it is about)
  { const at = `${tut.lesson}:${tut.step}:${tut.card}:${target?.panel ?? ''}`; if (coachStep !== at) { coachStep = at; coachSpot = null; if (text.next) coachEl.querySelector<HTMLElement>('button')?.focus({ preventScroll: true }); } }
  // A card of the game's left open over the map, the heart's or a node's, is put away when the coach has something new
  // to say: the callout steps aside under such a card, and in a lesson a press beside it does not close it, so the card
  // that ends a lesson, or the one that stops time for a cell, would stay unseen. (By its words, not its step: the
  // card that stops time for a white cell comes in the step of the one before it, and points at the map as that did.)
  { const said = `${text.title}\n${text.body}`; if (coachSaid !== said) { coachSaid = said; if (!popover.hidden) closeSite(); } }
  // a build or node pop-up open is what the callout asked for: the callout steps aside until it closes (on a phone
  // the two would overlap)
  coachEl.classList.toggle('under', !popover.hidden);
  // what it is about: a point on the map, or the side of the map nearest the panel control it highlights
  const area = vp.safe();
  let at: { x: number; y: number } | null = target?.at ? vp.toScreen(target.at.x, target.at.y) : null;
  if (!at && hl) {
    const r = hl.getBoundingClientRect(), c = canvas.getBoundingClientRect();
    at = { x: Math.max(area.x, Math.min(area.x + area.w, r.left + r.width / 2 - c.left)), y: Math.max(area.y, Math.min(area.y + area.h, r.top + r.height / 2 - c.top)) };
  }
  coachSpot = layBeside(coachEl, at, tutorialKeepClear(s, tut).map((q) => ({ ...vp.toScreen(q.x, q.y), r: q.r * vp.scale })), coachSpot);
  const { w, h } = drawnSize(coachEl, cardZoom(coachEl)); drawCoachLink(at, coachSpot, w, h);
}
/** A dashed leader from the callout's nearest edge to what it is about (a point on the map, or the map's edge
 *  nearest the panel control it highlights), so the eye goes from the words to the place. Hidden when they touch. */
const coachLink = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
coachLink.id = 'coachLink'; coachLink.setAttribute('aria-hidden', 'true'); coachLink.style.display = 'none';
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

/** What ranking an endless run at so many stages will do to the ranking: the change as `rateEndless` will apply it. */
const endlessDelta = (stages: number) => applyRated(ratingSave, null, { date: '', kind: 'endless', delta: endlessChange(ratingSave.rating, career.difficulty, stages) }).delta;
/** An endless run that has ended, rated by the stages it cleared against what the ranking expects. */
function rateEndless(stages: number) {
  rate(s, null, { date: new Date().toISOString(), kind: 'endless', delta: endlessChange(ratingSave.rating, career.difficulty, stages), vs: `${stages} stage${stages === 1 ? '' : 's'}, ${CONFIG.difficulty[career.difficulty].name.toLowerCase()}` });
}
/** Leaving an endless run still in play (for another organ, a new run, or Restart): it goes on the board, as if it
 *  had fallen where it was. */
function closeEndlessRun() {
  if (!s.endless || s.phase === 'defeat') return; // a run that has fallen is on the board already
  // the waves it survived on this stage still pay (a stage-cleared screen has paid them already)
  if (s.phase !== 'victory') { career.gold += s.goldEarned; s.goldEarned = 0; }
  // at a stage-cleared screen the run has cleared this stage too (the next is saved, waiting)
  if (s.phase === 'victory') recordEndless(career, s.stage, 0, new Date().toISOString(), s.fell);
  else recordEndless(career, s.stage - 1, Math.max(0, s.wave - 1), new Date().toISOString(), s.fell);
  // (a run left before its first wave was played is no run: it is not rated; one that has fallen was rated where it first fell)
  if (!s.fell && !(s.stage === 1 && s.wave <= 1 && s.phase === 'prep')) rateEndless(s.phase === 'victory' ? s.stage : s.stage - 1);
  career.run = null; saveNow();
}

// ── Sharing (social.ts): an organ's result, as text or as a picture ──
/** The address a shared link leads to: the page's own, or the one the build was given (VITE_SITE_URL: an itch.io
 *  page, say, whose game runs in a frame at another address). */
const siteLink = () => (import.meta.env.VITE_SITE_URL as string | undefined) || location.origin + location.pathname;
/** The game's own page elsewhere (an itch.io page, with its comments), where the build was given one. */
const GAME_PAGE = (import.meta.env.VITE_SITE_URL as string | undefined) ?? '';
/** Copy what stands in a text box: the clipboard, or the browser's older way (a frame on another site may refuse the first). */
async function copyBox(t: HTMLTextAreaElement | null): Promise<boolean> {
  if (!t) return false; t.focus(); t.select();
  try { await navigator.clipboard.writeText(t.value); return true; } catch { /* refused, or none here */ }
  try { t.focus(); t.select(); return document.execCommand('copy'); } catch { return false; }
}
const copyFeedback = () => { void copyBox(document.getElementById('fbMessage') as HTMLTextAreaElement | null).then((ok) => toast(ok ? 'Copied: now paste it.' : 'Select the text and copy it.')); };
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
/** What the organ just played was, in a few words (for its shared result). */
function organShareTitle(): string {
  const o = organTitle(s.level);
  return s.daily ? `Daily Outbreak ${s.daily}, ${DAILY_MODS[dailyOfSave(s.daily, s.dailyV === 2).mod].name}: the ${o.toLowerCase()}` : s.endless ? `Endless, stage ${s.stage}: the ${o.toLowerCase()}` : `The ${o.toLowerCase()}`;
}
function shareOrgan(image = false) {
  const won = s.phase === 'victory', of = LEVELS[s.level].hp;
  if (image) { shareImage(organShareTitle(), [won ? `Safe, ${s.heartHp}/${of} health left` : 'Lost', `${destroyed(s.killed)}`], `defend-the-heart-${organWord(s.level).replace(/\s+/g, '-')}`); return; }
  shareOut(organShareText({ title: organShareTitle(), won, hp: s.heartHp, of, killed: s.killed, extra: s.daily && lastDaily ? `Score ${lastDaily.score}` : undefined }, siteLink()));
}

/** The page was opened from a link to a mode the game no longer has (a run or a custom challenge): said once. */
let retiredLinkOpened = retiredLink(location.search);
/** A duel's code from the address the page was opened at (read once, then taken off it), or one typed in. */
let duelCodeOpen: { code: DuelCode; raw: string; vs: string } | null = readDuelLink(location.search);
/** An infection link the page was opened at (Infect a Friend), read once the page is ready. */
const infectAtLoad = /[?&]infect=/.test(location.search) ? location.search : null;
if (retiredLinkOpened || duelCodeOpen || infectAtLoad || /[?&]duel=/.test(location.search)) try { history.replaceState(null, '', location.pathname + location.hash); } catch { /* the address stays */ }
// ── Replays (replay.ts): every organ played is recorded, and the last few kept to watch again ──
const REPLAYS_KEY = 'dth-replays-v1', KEEP_REPLAYS = 5;
/** The game being recorded (each new game on screen starts a recording). */
let recordedFor: State | null = null;
/** The newest replay, and the game it is of (its end screen offers it). */
let lastReplay: Replay | null = null, lastReplayFor: State | null = null;
/** A replay being watched: it is drawn as the game (`s` is its state) while the game it replaced waits. */
let watching: { p: Playback; hl: Highlight[]; t0: number; speed: number; paused: boolean; acc: number; before: State; beforePhase: string; /** What it was opened from: was a game on the screen, and the menu's pages (null: a plate over the game). */ shown: boolean; wasPaused: boolean; path: Stop<MenuPage>[] | null } | null = null;
let replays: Replay[] = kept(REPLAYS_KEY, (a) => (Array.isArray(a) ? a.map(readReplay).filter((r): r is Replay => !!r) : []));
/** The kept replays, saved: as many as fit (the oldest go first if storage is short). */
function saveReplays() {
  for (let n = replays.length; n > 0; n--) if (keep(REPLAYS_KEY, replays.slice(0, n))) return; // (too big: one fewer)
  dropKept(REPLAYS_KEY);
}
function keepReplay(r: Replay) { replays = [r, ...replays].slice(0, KEEP_REPLAYS); lastReplay = r; lastReplayFor = s; saveReplays(); }
const replayBtn = () => (lastReplay && lastReplayFor === s ? '<button data-act="watchLast">Watch the replay</button> ' : '');

// ── The ranking (rating.ts): one rating, kept on this device, moved by duels, Infect a Friend, the Daily Outbreak
// and endless runs. Nothing is sent anywhere; a friend's rating is what their link carries. ──
const RATING_KEY = 'dth-rating-v1';
let ratingSave: RatingSave = kept(RATING_KEY, readRatingSave);
/** What the match a game was did to the ranking, for its end screen. */
const ratedBy = new WeakMap<State, { delta: number; after: number }>();
/** Rate a match (once, if it has a key). Returns the change, or null if it was rated before. */
function rate(g: State | null, key: string | null, m: RatedMatch): { delta: number; after: number } | null {
  const r = applyRated(ratingSave, key, m);
  if (r.save === ratingSave) return null;
  ratingSave = r.save;
  keep(RATING_KEY, ratingSave);
  const out = { delta: r.delta, after: ratingSave.rating };
  if (g) ratedBy.set(g, out);
  return out;
}
const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '±0');
const ratingWords = (r: { delta: number; after: number }) => `Ranking <b>${r.after}</b> <span class="${r.delta > 0 ? 'up' : r.delta < 0 ? 'down' : ''}">${signed(r.delta)}</span> · ${esc(rankOf(r.after).name)}`;
/** The ranking line of a game's end screen (nothing for a game that was not rated). */
const ratingLine = (g: State, why = '') => { const r = ratedBy.get(g); return r ? `<p class="ranking">${ratingWords(r)}</p>` : why ? `<p class="ranking none">${esc(why)}</p>` : ''; };
/** The ranking as a card: the rating, its rank, the way to the next, and the last matches. */
function rankCardHtml(full = false): string {
  const v = ratingSave, rk = rankOf(v.rating);
  const log = (full ? v.log.slice(-8) : []).reverse().map((e) => `<li><span>${esc(KIND_WORDS[e.kind])}${e.vs ? ` · ${esc(e.vs)}` : ''}${e.won === undefined ? '' : e.won ? ' · won' : ' · lost'}</span><b class="${e.delta > 0 ? 'up' : e.delta < 0 ? 'down' : ''}">${signed(e.delta)}</b></li>`).join('');
  return `<section class="rankCard"><p class="kicker">Your ranking</p><p class="rankNow"><b>${v.rating}</b> · ${esc(rk.name)}</p>
    <p class="sub">${rk.next ? `${rk.next.from - v.rating} to ${esc(rk.next.name)}` : 'The highest rank'}${v.games ? ` · best ${v.peak} · ${v.games} rated match${v.games === 1 ? '' : 'es'}, ${v.wins} won` : ' · no rated match yet'}</p>
    ${log ? `<ol class="rankLog">${log}</ol>` : ''}
    ${full ? `<p class="sub">${ratingRules()}</p>` : ''}</section>`;
}
/** The ranking's news on the page of a link just opened (the result of an outbreak of the player's own). */
let infectRated: { delta: number; after: number } | null = null;

// ── Duels (attack.ts, attackUi.ts): infection against immunity, against the AI or a code a friend shared. Kept apart
// from the career: nothing in a duel is saved to it, and it earns and spends no gold. `attack.state` (attacking) or
// `defend.state` (defending) is the game on screen while `s` is it. The duels played are kept on the device. ──
const DUELS_KEY = 'dth-duels-v1';
let duelRecords: DuelRecord[] = kept(DUELS_KEY, readDuelRecords);
function recordDuel(r: DuelRecord) { duelRecords = [...duelRecords, r].slice(-30); keep(DUELS_KEY, duelRecords); }
let attack: { draft: AttackDraft; state: State; recorded: boolean; planning?: boolean } | null = null;
/** The best-of-three match on the organ being attacked. */
let match: AttackMatch | null = null;
/** The plan being drawn up (kept for a re-plan after the attack). */
let adraft: AttackDraft | null = null;
/** Drawing up an outbreak for a friend (the planner without a launch): its mutation, and whom it is for. */
let outbreakBuild: { pick?: string; to: string } | null = null;
/** Attacking: the vessel squads go up. */
let aim: VesselId | null = null;
/** A defending duel: its outbreak (null: the AI's), the code it came from, the challenger's result, building to share. */
let defend: { state: State; outbreak: Outbreak | null; code?: string; vs: string; building: boolean; recorded: boolean; /** The player's own outbreak, tried out: not rated. */ own?: boolean } | null = null;
/** The challenger's result shown in an attack on a shared defence. */
let duelVs = '';
const inAttack = () => !!attack && s === attack.state;
/** Planning an attack (or an outbreak to share) on the organ's map. */
const planning = () => inAttack() && !!attack!.planning;
const inDefend = () => !!defend && s === defend.state;
const newSeed = () => 1 + Math.floor(Math.random() * 999_999_999);
/** What a duel (or an infection) was begun over, the career's game and the pages: it comes back when the duel is left. */
let aside: { s: State; gameShown: boolean; lastPhase: string; wasPaused: boolean; path: Stop<MenuPage>[] } | null = null;
/** The career's own game: the one on the screen, or the one a duel is played over. */
const ownGame = (): State => (s.attack && aside ? aside.s : s);
function showDuelGame(g: State) {
  if (practice) endPractice(false); // (the tutorial makes way: the game a duel is played over is the player's own)
  if (!s.attack) aside = { s, gameShown, lastPhase, wasPaused: menuPage ? pausedBeforeMenu : s.paused, path: menuPage ? [...trail, thisStop()!] : [] };
  const sp = s.speed; s = g; s.speed = sp;
  putOnScreen();
}
/** The duel is left for the title or another game (an attack under way counts as held): what it was begun over comes
 *  back, as it was. */
function leaveDuel() {
  if (!s.attack || !aside) return;
  if (inAttack()) settleAttack();
  const sp = s.speed; ({ s, gameShown, lastPhase } = aside); s.speed = sp;
  aside = null; attack = null; defend = null; outbreakBuild = null;
  loadLevel(s.level, s.stage ? stageMap(s.stage) : {}); prepareOrgan(s.level); clearTheTable();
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
/** The match whose attacks have not gone to the ranking yet. */
let duelPending: { m: AttackMatch; effs: number[] } | null = null;
/** The pending match rated: won or lost, by how its attacks went together. One against a defence that came as a code
 *  is the same every time, and is rated once. */
function rateDuelMatch(g: State | null, won: boolean) {
  const p = duelPending; if (!p) return null;
  duelPending = null;
  return rate(g, p.m.code ? `dcode:${textHash(p.m.code, 7)}` : null, { date: new Date().toISOString(), kind: 'duel-attack', won, eff: matchEff(p.effs), opp: duelOpp(p.m.level), vs: `the ${organWord(p.m.level)}` });
}
/** A match left before it was decided (another organ, a new match, another mode) is lost, as a game walked out of is. */
function forfeitDuelMatch() {
  if (!duelPending || duelPending.m === match) return;
  const r = rateDuelMatch(null, false);
  if (r) toast(`The duel you left counts as lost: ranking ${r.after} (${signed(r.delta)}).`);
}
/** Count a finished attack in the match, once; one given up part-way counts as held. A match won or lost goes on the
 *  record of duels. */
function settleAttack() {
  forfeitDuelMatch();
  if (!attack || attack.recorded || attack.planning || !match) return;
  const out = attackOutcome(attack.state);
  attack.recorded = true;
  recordAttack(match, attack.draft.groups, out === 'won' ? 'won' : 'held');
  // the ranking takes the match, once, when it is decided: each attack adds how much of the organ's health it took
  if (duelPending?.m !== match) duelPending = { m: match, effs: [] };
  duelPending.effs.push(out === 'won' ? 1 : 1 - Math.min(levelDef(attack.state).hp, Math.max(0, attack.state.heartHp) + (attack.state.duel?.overHarm ?? 0)) / levelDef(attack.state).hp); // (what an overload's extra pathogens took is not the attacker's doing)
  if (matchWinner(match)) rateDuelMatch(attack.state, matchWinner(match) === 'attacker');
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
  toast('Click a vessel to choose what to send up it.');
}
/** Open (or refresh) the pop-up beside a vessel while planning. */
function openPlanVessel(entry: VesselId) {
  if (!adraft) return;
  if (planVessel !== entry || popover.hidden) planSpot = null;
  planVessel = entry; view.selectedSite = null;
  const y = popover.querySelector('.attackGroups')?.scrollTop ?? 0;
  popover.innerHTML = forTouch(vesselPopHtml(adraft, entry));
  popoverIs('planPop');
  popover.hidden = false; popWidth(cardZoom(popover));
  // near the vessel's middle, but off the vessel and the organ: the planned attack walks up it while the pop-up is open
  const v = map.VESSELS[map.routesOf(entry)[0]], at = map.pointAt(v, v.length * 0.45);
  planSpot = layBeside(popover, vp.toScreen(at.x, at.y), playCircles(vp.to, organRing(), map.routesOf(entry)), planSpot);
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
  if (a === 'attackLaunch') launch();
  else if (!adraft) return;
  else if (a === 'planOpen' && el.dataset.vessel) openPlanVessel(el.dataset.vessel);
  else if (a === 'planPlay') { preview.playing = !preview.playing; planChanged(); }
  else if (a === 'planPresets') { presetsOpen = !presetsOpen; planChanged(); }
  else if (a === 'planPreset') {
    const p = presetPlans(adraft.level).find((x) => x.id === el.dataset.id);
    if (p) { adraft.groups = p.groups.map((g) => ({ ...g })); presetsOpen = false; preview.at = 0; preview.playing = true; planChanged(); toast(`${p.name}: change any group by tapping its vessel.`); }
  }
  else if (a === 'mutPick') {
    const id = el.dataset.id!;
    if (outbreakBuild) outbreakBuild.pick = outbreakBuild.pick === id ? undefined : id;
    else if (match && matchOffer(match).includes(id)) match.pick = id;
    planChanged();
  }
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
    adraft.groups.push({ type: want, vessel, count, delay: 0 }); planChanged();
  }
  else if (a === 'agType' && g && el.dataset.type) { g.type = el.dataset.type as PathogenType; g.count = Math.min(g.count, maxCount(adraft, i)); planChanged(); }
  else if (a === 'agRemove' && g) { adraft.groups.splice(i, 1); planChanged(); }
  else if (a === 'agMax' && g) { g.count = maxCount(adraft, i); planChanged(); }
  else if (a === 'agStep' && g) {
    const d = Number(el.dataset.d);
    if (el.dataset.f === 'count') g.count = Math.max(1, Math.min(maxCount(adraft, i), g.count + d));
    else g.delay = Math.max(0, Math.min(ATTACK.maxDelay, g.delay + d));
    planChanged();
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
  else startDefend(level, null, { building: true });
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
let infectSave: InfectSave = kept(INFECT_KEY, readInfectSave);
const saveInfect = () => { keep(INFECT_KEY, infectSave); };
/** The link opened, shown before it is taken on. */
let infectOpened: Infection | null = null;
/** The link opened is one this device sent. */
let infectOwn = false;
/** Revenge being drawn up: the exchange, and the result against the friend's outbreak if one was just defended. */
let infectRevenge: { thread: Thread; strike?: Strike } | null = null;
/** The defence under way against a friend's infection, and its exchange. */
let infectDefence: { state: State; thread: Thread; /** The sender's ranking, if their link carried one. */ rating?: number } | null = null;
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
  // (held back from this build: the link is not read, so nothing of it is recorded or rated; a notice says so)
  if (!INFECT_LIVE) { openMenu({ page: 'infectHeld' }); return; }
  const r = readInfection(text);
  if (!r.ok) { if (pasted) { infectError = r.why; openMenu({ page: 'infect' }); } else openMenu({ page: 'infectBad', why: r.why }); return; }
  const x = r.infection;
  infectError = ''; infectOpened = x; infectRevenge = null; infectReady = null;
  // a link this device sent, opened here: shown (to try the outbreak), but not counted as received
  infectOwn = sentHere(infectSave, x);
  // the result of an outbreak this device sent (the link before this one in the exchange): rated, once
  infectRated = !infectOwn && x.reply && infectSave.log.some((e) => e.dir === 'sent' && e.outbreak && e.id === x.id && e.round === x.round - 1)
    ? rate(null, `infect:${x.id}:${x.round}:atk`, { date: new Date().toISOString(), kind: 'infect-attack', won: !x.reply.held, eff: 1 - x.reply.hp / x.reply.of, opp: x.rating ?? RATING.start, vs: shownName(x.from) }) : null;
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
  if (inDefend() && !infectOwn) infectDefence = { state: defend!.state, thread: threadOf(x), ...(x.rating === undefined ? {} : { rating: x.rating }) };
  if (inDefend() && infectOwn) defend!.own = true;
  infectOpened = null;
}
/** The planner, drawing up an outbreak to send (to the friend whose exchange it is, for revenge). */
function infectOrgan(level: number) {
  if (!LEVELS[level]) return;
  adraft = freshDraft(level); match = freshMatch(level, newSeed());
  outbreakBuild = { to: infectRevenge?.thread.friend ?? '' };
  planOnMap();
}
/** The outbreak drawn up, made into the next link of the exchange (a new exchange if none). */
function infectSend() {
  if (!adraft || !outbreakBuild) return;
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
const infectNext = () => nextInfection(infectReady!.thread, infectSave.name, { outbreak: infectReady!.outbreak, reply: infectReady!.reply, rating: ratingSave.rating });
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
/** To the Infect a Friend page, leaving any exchange being carried on. */
function infectHome() { infectOpened = null; infectRevenge = null; infectReady = null; openMenu({ page: 'infect' }); }
/** The link is sent: the planner, or the defence, it came from is left, and Infect a Friend comes back with the pages
 *  that led to it. */
function infectDone() {
  const path = (aside?.path ?? []).filter((x) => x.page.page === 'main' || x.page.page === 'infectHub'), wasPaused = aside?.wasPaused ?? false;
  infectOpened = null; infectRevenge = null; infectReady = null;
  leaveDuel(); returnTo([...path, { page: { page: 'infect' }, scroll: 0, from: null }], wasPaused);
}
/** Which ways to play are open, and which of them are new. */
const modesNow = () => menuModes({ heartCleared: !!career.cleared[0], heartWaves: career.heartWaves, careerDone: endlessOpen(career), started: hasPlayed(career, replays.length), seen: career.seenModes ?? [], usedDuels: duelRecords.length > 0, usedInfect: infectSave.log.length > 0 });
const infectShown = () => modesNow().show.infect;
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
    if (!defend!.own) {
      const won = s.phase === 'victory', eff = won ? s.heartHp / levelDef(s).hp : 0, date = new Date().toISOString();
      if (inInfectDefence()) { const t = infectDefence!; rate(s, `infect:${t.thread.id}:${t.thread.round}:def`, { date, kind: 'infect-defence', won, eff, opp: t.rating ?? RATING.start, vs: shownName(t.thread.friend) }); }
      // (an outbreak that came as a code is the same every time: it is rated once)
      else rate(s, defend!.code ? `code:${textHash(defend!.code, 7)}` : null, { date, kind: 'duel-defence', won, eff, opp: duelOpp(s.level), vs: `the ${organWord(s.level)}` });
    }
    if (!defend!.building || s.phase === 'defeat' || s.phase === 'victory') recordDuel({ date: new Date().toISOString(), kind: defend!.outbreak ? 'defend-code' : 'defend-ai', level: s.level, won: s.phase === 'victory', score: s.phase === 'victory' ? `${s.heartHp}/${levelDef(s).hp} health` : 'fell', ...(defend!.code ? { code: defend!.code } : {}) });
  }
  const rp = finishRecording(s); if (rp) keepReplay(rp);
}
function replayTitle(): string {
  const o = organWord(s.level);
  if (s.attack) return s.duel?.side === 'attack' ? `Attack on the ${o}` : `Duel: holding the ${o}`;
  const what = s.daily ? `Daily Outbreak: the ${o}` : s.endless ? `Endless stage ${s.stage}: the ${o}` : `The ${o}`;
  return `${what}${s.wave > 1 || s.phase === 'combat' ? `, from wave ${s.wave}` : ''}`;
}
function startWatching(r: Replay) {
  if (watching) stopWatching(false);
  if (!menuPage) openedWith = pressed;
  const hl = highlightsOf(r), p = startPlayback(r);
  p.s.paused = false;
  watching = { p, hl, t0: p.s.ticks ?? 0, speed: 1, paused: false, acc: 0, before: s, beforePhase: lastPhase, shown: gameShown, wasPaused: pausedBeforeMenu, path: menuPage ? [...trail, thisStop()!] : null };
  s = p.s; prepareOrgan(r.level); putOnScreen();
}
/** The replay is left: what it was opened from comes back, the page of the menu or the game's own plate. */
function stopWatching(back = true) {
  const w = watching;
  if (!w) return;
  watching = null; s = w.before; lastPhase = w.beforePhase; gameShown = w.shown; // the game left waits as it was: nothing saved or paid again
  loadLevel(s.level, s.stage ? stageMap(s.stage) : {}); prepareOrgan(s.level); clearTheTable();
  if (back) { if (w.path) returnTo(w.path, w.wasPaused); else backOnPlate(); }
}
/** The replay moves on with the clock (build phases go by six times as fast: little happens in them). */
function watchTick(dt: number) {
  const w = watching!;
  if (w.paused || menuPage) return;
  w.acc += Math.min(dt, 0.1) * w.speed * PACE * (w.p.s.phase === 'prep' ? 3 : 1);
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
  a.download = `defend-the-heart-replay-${r.date}-${organWord(r.level).replace(/\s+/g, '-')}.json`;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
const watchSig = () => { const w = watching!; return JSON.stringify(['watch', w.paused, w.speed, Math.floor(((w.p.s.ticks ?? 0) - w.t0) / 60), w.p.s.phase, w.p.s.wave, playbackOver(w.p)]); };
function renderWatchPanel() {
  const w = watching!;
  // (at its end the panel is empty, and goes: the end card has every way on)
  panelFor('replay'); morph(panel, playbackOver(w.p) ? '' : watchPanelHtml({ title: w.p.r.title, result: resultOf(w.p.r), at: (w.p.s.ticks ?? 0) - w.t0, len: (w.p.r.end?.ticks ?? 0) - w.t0, t0: w.t0, marks: w.hl, old: !sameRules(w.p.r) }));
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
    <button data-act="replayJump" data-tick="${w.t0}" class="primary">Watch again</button> <button data-act="replaySave">Save as a file</button> <button data-act="replayExit">Back</button></div>`;
}
/** The replay's own buttons (in the panel and on its end screen). */
function replayAct(e: MouseEvent) {
  const el = (e.target as HTMLElement).closest('[data-act]') as HTMLElement | null, a = el?.dataset.act, w = watching;
  if (!a || !w) return;
  if (a === 'replayJump') watchJump(Number(el!.dataset.tick));
  else if (a === 'replaySave') downloadReplay(w.p.r);
  else if (a === 'replayExit') stopWatching();
}

/** Endless (once the career is complete, every organ cleared): a run through organ after organ, from the heart, each stage bigger. */
function playEndless(confirmed = false) {
  if (!endlessOpen(career)) { toast('Complete the career, every organ cleared, to open endless.'); return; }
  if (!confirmed && endsRun()) { openMenu({ page: 'switch', level: 0, endless: true }); return; }
  leaveDuel(); closeEndlessRun();
  const sp = s.speed; s = newGame(stageLevel(1), myPerks(undefined, false, { level: stageLevel(1) }), undefined, 1); s.speed = sp;
  putOnScreen();
  notices.say(`Endless, stage 1: the ${organWord(s.level)}.`);
}
/** Today's outbreak is won (its gold paid). */
const dailyDone = () => !!career.daily && career.daily.won === today();
/** The seal on the Daily Outbreak's button: red wax while today's waits, a gold one once it is contained. */
const dailySeal = () => (dailyDone() ? 'done' : 'due');
const sealHtml = (done: boolean) => `<span class="waxSeal${done ? ' done' : ''}" aria-hidden="true"><svg viewBox="0 0 24 24">${done ? '<path d="M6.5 12.5l3.6 3.6 7.4-8"/>' : '<path d="M12 6.2v6.6M12 16.4v.4"/>'}</svg></span>`;
/** The Daily Outbreak's page: today's scenario, what it pays, the best score, the streak and when the next comes. */
function dailyPageHtml(): string {
  const d = dailyFor(today()), M = DAILY_MODS[d.mod], done = dailyDone(), next = dailyStreak(career, d.date), P = CONFIG.pathogens[featuredOf(d)];
  const best = career.daily?.best?.date === d.date ? career.daily.best.score : null, played = career.daily?.log?.some((x) => x.date === d.date), rating = dailyRating(d);
  const streak = dailyStreakNow(career, d.date), log = (career.daily?.log ?? []).slice(0, 7);
  return `<h2>Daily Outbreak</h2><p class="kicker">${esc(d.date)} · the same for every player</p>
    <div class="outbreakCard${done ? ' done' : ''}">
      <div class="outbreakArt">${icon(featuredOf(d), 96)}<small>${esc(P.common ?? P.name)}</small></div>
      <div class="outbreakText">
        <h3>${esc(M.name)}</h3>
        <p class="lead">${esc(M.text)}</p>
        <dl>
          <dt>Organ</dt><dd>The ${esc(organWord(d.level))}</dd>
          <dt>Difficulty</dt><dd><span class="ratingPips" role="img" aria-label="${rating} of 5">${'●'.repeat(rating)}<i>${'●'.repeat(5 - rating)}</i></span></dd>
          <dt>Special rule</dt><dd>${esc(M.rule)}</dd>
          <dt>Reward</dt><dd>${done ? 'Paid today. Play again for a better score.' : `<b>${dailyGold(d.level, next)} gold</b> for a win, once today${next > 1 ? ` (a ${next}-day streak adds ${Math.min(5, next - 1) * 10}%)` : ''}`}</dd>
          <dt>Your best</dt><dd>${dailyBestText({ best, done })}</dd>
          <dt>Streak</dt><dd>${streak ? `${streak} day${streak === 1 ? '' : 's'} in a row` : 'none yet; days in a row pay up to 50% more'}</dd>
          <dt>Next outbreak</dt><dd>in ${esc(untilNextText())} (midnight UTC)</dd>
        </dl>
      </div>
      ${sealHtml(done)}
    </div>
    <p class="sub">Everyone plays with the same standard research: your own and your doctrine do not count. A win is 1,000 points and up to 1,000 more for the health kept. Losing costs nothing.</p>
    ${log.length ? `<p class="sub outbreakLog">Lately: ${log.map((x) => `<span class="${x.won ? 'won' : 'lost'}" title="${esc(x.date)}: ${x.won ? 'contained' : 'not contained'}, ${x.score} points">${x.won ? '●' : '○'}</span>`).join('')}</p>` : ''}
    ${backRow(`<button data-menu="playDaily" class="primary">${played ? 'Play it again' : `Defend the ${esc(organWord(d.level))}`}</button>`)}`;
}
/** The Daily Outbreak opens once the heart's third wave is cleared (src/firstHour.ts). */
const dailyOpen = () => !!career.cleared[0] || (career.heartWaves ?? 0) >= UNLOCK_WAVES.daily;
/** Play the Daily Outbreak (today's, or the one a restart repeats: a game begun on a day is that day's to its end). */
function startDaily(confirmed = false, date = today(), v2 = true) {
  if (!dailyOpen()) { toast(`Clear the heart's wave ${UNLOCK_WAVES.daily} to open the Daily Outbreak.`); return; }
  if (!confirmed && endsRun()) { openMenu({ page: 'switch', level: 0, daily: true }); return; }
  leaveDuel(); closeEndlessRun();
  const d = dailyOfSave(date, v2), sp = s.speed;
  s = newGame(d.level, dailyPerks(standardPerks(), d), undefined, 0, d.vary); applyDaily(s, d); if (!v2) delete s.dailyV; s.speed = sp;
  prepareOrgan(d.level);
  putOnScreen();
  toast(`${DAILY_MODS[d.mod].name}: the ${organWord(d.level)}. ${DAILY_MODS[d.mod].rule}`);
}
/** Endless: on to the next stage, the next organ, its map grown. */
function nextStage() {
  if (!s.endless || s.phase !== 'victory') return;
  const k = s.stage + 1, sp = s.speed, learnt = adaptAfter(s);
  const fell = s.fell; s = newGame(stageLevel(k), myPerks(undefined, false, { level: stageLevel(k) }), undefined, k); s.speed = sp; s.adapt = learnt; if (fell) s.fell = fell;
  closeSite(); lastSig = ''; overlaySig = ''; lastPhase = ''; spentToasted = 0; organTagFor = '';
  toast(`Stage ${k}: the ${organWord(s.level)}. Longer vessels, with more wall to build along.`);
}

/** Endless: a stage's start, as the career holds it (`r`), comes on the screen in place of the game there. */
function stageFromItsStart(r: RunSave) {
  const sp = s.speed; note('restarts', 'organ'); s = resumeGame(r, runPerks(r)); s.speed = sp;
  closeSite(); lastSig = ''; overlaySig = ''; lastPhase = ''; spentToasted = 0; organTagFor = '';
}
/** Endless: the organ the run fell on is begun again from its first wave (saved so when it fell); the run goes on. */
function stageAgain() {
  const r = career.run; if (!s.endless || s.phase !== 'defeat' || !r?.stage) return;
  stageFromItsStart(r);
  toast(`Stage ${s.stage} again: the ${organWord(s.level)} is at full health.`);
}
/** Endless, from the menu's Restart: the stage in play is begun again from its first wave, and the run goes on. Once
 *  a wave of it is cleared that is a fall where the run stands (career.ts `restartStage`: paid and put on the board
 *  as one), and the run is ranked there if it had not fallen before, as when its organ fails. The page that asked gave
 *  the figures; the note says what happened in a few words, and what no page said: resistance bred by the stage's doses. */
function restartStageNow() {
  const r = restartStage(career, s); if (!r || !career.run) return;
  if (r.fall && !s.fell) rateEndless(s.stage - 1); // (once a run, where it first falls)
  const grew = r.fall ? lastResistance.filter((x) => x.now > x.was).map((x) => `${CONFIG.pathogens[x.species].plural} ${Math.round(x.now * 100)}%`).join(', ') : '';
  stageFromItsStart(career.run); clearTheTable(); saveNow();
  toast(`Stage ${s.stage} again: the ${organWord(s.level)} is at full health.${r.fall ? ' Counted as a fall.' : ''}${grew ? ` Resistance grew: ${grew}.` : ''}`);
}

/** Play an organ from its first wave, asking first where that costs something: a run it ends, the patient a new run is
 *  fought in, the last try. `mode`: a harder replay of a cleared organ, chosen on the Organs page. */
function playLevel(i: number, confirmed = false, mode?: Difficulty) {
  if (i >= unlocked) { toast('Clear the previous organ to unlock this one.'); return; }
  if (!confirmed && endsRun()) { openMenu({ page: 'switch', level: i, ...(mode ? { mode } : {}) }); return; }
  const own = !mode || mode === career.difficulty;
  // a new run begins with its patient chosen, before its first organ is played
  if (own && career.patientOffer && i === frontier(career)) { openMenu({ page: 'patient', level: i }); return; }
  // a fresh go at the next organ to clear is one of its tries; with none left, starting it again ends the run
  if (own && !useTry(career, i)) { openMenu({ page: 'lastTry', level: i }); return; }
  leaveDuel(); closeEndlessRun();
  const sp = s.speed; s = newGame(i, myPerks(mode, true, { level: i })); s.speed = sp;
  applyAssist(); putOnScreen();
  notices.say(`Level ${i + 1}: defend the ${organWord(i)}.`);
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
  el.innerHTML = waveEndHtml(w, { share: s.heartHp / Math.max(1, levelDef(s).hp), beating: levelDef(s).id === 'heart', still: motion.reduced, news: waveNews() });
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
  clearTimeout(summaryTimer); summaryTimer = setTimeout(() => { el.hidden = true; }, 3600 + 900 * w.distinctions.length + (waveNews() ? 1600 : 0));
}
let summaryTimer: ReturnType<typeof setTimeout> | undefined;
/** Bosses introduced this visit (a boss is introduced until it has been met: then the Field Guide has it). */
const bossesIntroduced = new Set<PathogenType>();
/** Before a wave with a boss never met, a card introduces it: its picture, what it does and how to fight it. */
function showBossIntro() {
  const el = bossCard;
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
  const opened = (Object.keys(UNLOCK_WAVES) as (keyof typeof UNLOCK_WAVES)[]).filter((k) => UNLOCK_WAVES[k] > before && UNLOCK_WAVES[k] <= now).filter((k) => INFECT_LIVE || k !== 'infect');
  if (!opened.length) return;
  const names = [...new Set(opened.map((k) => (k === 'infect' ? 'Infect a Friend (you send the pathogens)' : k === 'daily' ? 'the Daily Outbreak' : 'Duels')))];
  setTimeout(() => toast(`Opened: ${names.join(' and ')}. Find ${opened.length > 1 ? 'them' : 'it'} on the title page.`), 2600);
}
function autosave() {
  if (practice) return; // (the tutorial: nothing of a lesson is saved, paid or counted, and its coach says when its wave is over)
  if (watching) return; // a replay is never saved, paid or counted
  if (s.attack) { duelAutosave(); return; } // a duel never touches the career
  const key = `${s.level}:${s.wave}:${s.phase}`;
  if (!gameShown || key === lastPhase) return;
  lastPhase = key;
  if (s.phase === 'prep' && s.level === 0 && !s.endless && !s.daily && s.wave - 1 > (career.heartWaves ?? 0)) {
    const before = career.heartWaves ?? 0; career.heartWaves = s.wave - 1; unlockToast(before, career.heartWaves);
  }
  if (s.phase === 'prep') { if (s.lastSummary && s.lastSummary.wave === s.wave - 1) note('waves', 'cleared'); career.run = snapshot(s); saveNow(); saveTelemetryNow(); showWaveSummary(); showBossIntro(); }
  else if (s.phase === 'combat') { for (const b of new Set([...s.spawns, ...s.pathogens].map((x) => x.type).filter((t) => CONFIG.pathogens[t].boss))) note('bossTries', CONFIG.pathogens[b].name); retryRun = career.run; waveBanner(); $('waveSummary').hidden = true; $('bossIntro').hidden = true; } // the build phase just left: where Retry this wave goes back to
  else if (s.phase === 'victory' || s.phase === 'defeat') {
    const openWas = DEPTS.filter((d) => deptOpen(career, d)), hadGold = withinGold(career);
    lastFirstClear = s.phase === 'victory' && !s.endless && !career.cleared[s.level]; lastPaid = onOrganEnd(career, s); unlocked = unlockedCount(career);
    lastLabNews = { opened: DEPTS.filter((d) => deptOpen(career, d) && !openWas.includes(d)), fresh: withinGold(career).filter((id) => !hadGold.includes(id)) };
    if (s.phase === 'victory' && career.assist === s.level) delete career.assist; // (help lasts until the organ is cleared)
    // the ranking: the day's first result of the Daily Outbreak, and an endless run where it falls
    if (s.daily) { const d = dailyOfSave(s.daily, s.dailyV === 2), won = s.phase === 'victory'; rate(s, `daily:${s.daily}`, { date: new Date().toISOString(), kind: 'daily', won, eff: won ? s.heartHp / levelDef(s).hp : 0, opp: dailyOpp(dailyRating(d)), vs: s.daily }); }
    else if (s.endless && s.phase === 'defeat' && !s.fell) rateEndless(s.stage - 1); // (once a run, where it first falls)
    { const rp = finishRecording(s); if (rp) keepReplay(rp); }
    saveNow(); lastSig = '';
    if (recording()) { recordOrganEnd(telemetry, s); note('waves', s.phase === 'victory' ? 'cleared' : 'lost'); saveTelemetryNow(); }
    // mastery: every seal this won run met (a loss earns none; seals already held are not given twice)
    lastSeals = s.phase === 'victory' ? grant(progress, levelDef(s).id, sealsEarned(s)) : [];
    if (s.phase === 'victory' && stewardshipOpen(s) && STEWARDSHIP.met(s) && !progress.stewardship) { progress.stewardship = true; lastSeals.push('stewardship'); }
    saveProgressNow();
  }
}

// ── The menu ────────────────────────────────────────────────────────────────
type MenuPage = { page: 'main' } | { page: 'play' } | { page: 'infectHub' } | { page: 'telemetry' } | { page: 'guide' } | { page: 'guideEntry'; type: PathogenType } | { page: 'atlas' } | { page: 'atlasOrgan'; level: number } | { page: 'howto' } | { page: 'settings' } | { page: 'backup' } | { page: 'importConfirm' } | { page: 'organs' } | { page: 'endless' } | { page: 'shop' } | { page: 'difficulty' } | { page: 'abandon' } | { page: 'switch'; level: number; endless?: boolean; daily?: boolean; /** The harder replay asked for. */ mode?: Difficulty } | { page: 'daily' } | { page: 'lastTry'; level: number } | { page: 'patient'; level: number } | { page: 'stats' } | { page: 'replays' } | { page: 'share'; text: string } | { page: 'duels'; bad?: boolean } | { page: 'duelPick'; for: PickFor } | { page: 'duelCode' } | { page: 'infect' } | { page: 'infectOpen' } | { page: 'infectBad'; why: string } | { page: 'infectReady' } | { page: 'infectHeld' } | { page: 'feedback'; rating?: Rating; sent?: string };
let menuPage: MenuPage | null = null;
let pendingImport: Career | null = null;
let pendingProgress: Progress | null = null;
let settings: Settings = loadSettings();
if (recording()) { telemetry.visits++; recordDay(telemetry, new Date().toISOString().slice(0, 10)); saveTelemetryNow(); }
/** The Clear button on the Play data page asks once more before it clears. */
let clearAsked = false;
applySettings(settings); watchSystemMotion(() => settings);
let pausedBeforeMenu = false;
/** The pages behind the one on the screen (src/pageTrail.ts); none once the menu is closed. */
let trail: Stop<MenuPage>[] = [];
/** The button last pressed, by what it does: it has the focus again when its page comes back. */
let pressed: { sel: string | null } = { sel: null };
const selOf = (el: Element | null) => { const b = el?.closest?.('[data-menu], [data-act]') as HTMLElement | null; return b ? selectorOf({ ...b.dataset }) : null; };
document.addEventListener('click', (e) => {
  // (the top bar's Menu only when a key pressed it: after the mouse, Enter is the wave's again)
  pressed = { sel: selOf(e.target as Element) ?? ((e.target as Element).closest?.('#btnMenu') && !e.detail ? '#btnMenu' : null) };
}, true);
/** The menu opened with Escape: back in the game, the focus is where it was. */
function menuByKey() { pressed = { sel: selOf(document.activeElement) }; openMenu(); }
/** The button on the game's own plate, or in its panel, that the menu (or a replay) was opened with. */
let openedWith = pressed;
/** The page on the screen, as it stands. */
const thisStop = (): Stop<MenuPage> | null => (menuPage ? { page: menuPage, scroll: menuEl.querySelector('.plate')?.scrollTop || menuEl.scrollTop, from: pressed.sel } : null);
/** Infect a Friend's own pages (the Infect choice's page is not one: Duels is on it). */
const INFECT_PAGES = new Set<string>(['infect', 'infectOpen', 'infectBad', 'infectReady']);
function openMenu(p: MenuPage = { page: 'main' }) {
  // (Infect a Friend held back from this build, flags.ts: whatever led to one of its pages, the notice is shown)
  if (!INFECT_LIVE && INFECT_PAGES.has(p.page)) p = { page: 'infectHeld' };
  if (sameView(menuPage, p)) { menuPage = p; renderMenu(true); return; }
  if (!menuPage) openedWith = pressed;
  trail = goTo(trail, thisStop(), p);
  showPage(p);
}
/** A page goes on the screen, the game waiting under it; `at`: one returned to, as it was left. */
function showPage(p: MenuPage, at: Stop<MenuPage> | null = null) {
  forfeitDuelMatch();
  if (!menuPage) { pausedBeforeMenu = s.paused; s.paused = true; }
  // (a mode's page opened: no longer new on the main menu)
  if ((MODES as string[]).includes(p.page) && !(career.seenModes ?? []).includes(p.page)) { career.seenModes = [...(career.seenModes ?? []), p.page]; saveNow(); }
  if (at) focusNext = at.from;
  menuPage = p; closeSite(); document.body.classList.add('menu-open'); document.body.classList.toggle('title', !gameShown); syncReach(); renderMenu();
  const plate = menuEl.querySelector('.plate');
  if (at) { menuEl.scrollTop = at.scroll; if (plate) plate.scrollTop = at.scroll; }
  (plate ?? menuEl.querySelector('.titleScreen'))?.classList.add('enter'); // (only a page being opened comes in softly, not each redraw)
  syncTitle();
}
/** One page back, as it was left; with none behind, to the game the menu was opened over, or the title. */
function menuBack() {
  const b = goBack(trail);
  if (b) { trail = b.trail; showPage(b.to.page, b.to); }
  else if (gameShown) { closeMenu(); backOnPlate(); } else if (menuPage && menuPage.page !== 'main') openMenu();
}
/** Back on the plate or the panel that a page or a replay was opened from, with the focus where it was. */
function backOnPlate() {
  renderOverlay(); overlay.classList.add('again'); drawPanel();
  const b = !openedWith.sel ? null : openedWith.sel === '#btnMenu' ? $('btnMenu') : (overlay.hidden ? panel : overlay).querySelector<HTMLElement>(openedWith.sel);
  const more = b?.closest('details'); if (more) more.open = true; // (among the "More" of an end screen: open, as it was)
  b?.focus({ preventScroll: true });
}
/** One step back, however it is asked for: Back, Escape, a press on the shade round a page. */
const stepBack = () => { if (menuPage?.page === 'shop') labBack(); else menuBack(); };
/** Back on the page something was begun from (a replay, a link made), with the pages behind it. */
function returnTo(path: Stop<MenuPage>[], wasPaused: boolean) {
  const to = path[path.length - 1];
  trail = path.slice(0, -1); showPage(to.page, to); pausedBeforeMenu = wasPaused;
}
/** What a page covers is closed to the keyboard and to a screen reader, as it is to the pointer: the map with all that
 *  lies on it and the panel; the top bar only where the page lies over it too (the title, a phone). */
function syncReach() {
  const open = !!menuPage;
  for (const e of $('field').children) if (e !== menuEl) (e as HTMLElement).inert = open;
  panel.inert = open;
  for (const id of ['hud', 'foot']) $(id).inert = open && (!gameShown || layout !== 'shell');
}
/** The title's living plate runs while the title's menu is up (no game on screen), and stops otherwise. */
function syncTitle() {
  const c = document.getElementById('titleScene') as HTMLCanvasElement | null;
  if (!c) return;
  const on = !!menuPage && !gameShown;
  c.hidden = !on;
  if (on) startTitle(c, (lub) => { if (settings.heartbeat !== 'off') (lub ? sfx.lub : sfx.dub)(0.6); }); else stopTitle();
}
/** Where the keyboard's focus returns when a journal page or a question is put away: what it was about. */
function labFocus(): string | null {
  const a = lab.ask;
  if (a?.kind === 'doctrine') return `[data-menu="docBuy"][data-doc="${a.id}"]`;
  if (a?.kind === 'cosmetic') return `[data-menu="askCos"][data-cos="${a.id}"]`;
  if (a?.kind === 'reset') return '[data-menu="labReset"]';
  if (lab.room === 'doctrine' && lab.just) return `[data-menu="docWear"][data-doc="${lab.just.id}"]`;
  return lab.pick ? `.rnode[data-up="${lab.pick}"]` : null;
}
/** Back, in the laboratory: a journal page or a question is put away first; then a room returns to the hall; the hall
 *  (or the room it was entered by) returns to where the laboratory was opened from. */
function labBack() {
  if (lab.journal) { const f = labFocus(); lab = { ...lab, journal: undefined }; renderLab(f); }
  else if (lab.ask) { const f = labFocus(); lab = { room: lab.room, ...(lab.pick ? { pick: lab.pick } : {}) }; renderLab(f); }
  else if (lab.room !== 'hall' && lab.room !== labEntry) { const was = lab.room; lab = { room: 'hall' }; renderLab(`.deptCard[data-room="${was}"], .labTab[data-room="hall"]`, true); }
  else menuBack();
}
function closeMenu() {
  if (!menuPage) return;
  menuPage = null; trail = []; s.paused = pausedBeforeMenu; document.body.classList.remove('menu-open', 'title'); menuEl.hidden = true; menuEl.innerHTML = ''; lastSig = ''; overlaySig = '';
  syncReach(); syncTitle();
}
/** Is there a career to keep: a game under way, an organ cleared, gold? Without one, "Start playing" asks for a difficulty and begins anew. */
const careerStarted = () => career.cleared.some(Boolean) || !!career.run || career.gold > 0;
// ── The Immune Research Laboratory (labUi.ts draws it; lab.ts and career.ts hold its rules) ──
/** Where the visitor stands in the laboratory, kept while its page is open. */
let lab: LabState = { room: 'hall' }, labEntry: LabRoom = 'hall';
/** What the next redraw of the menu should give the focus to (a selector), so a page that redraws under the visitor
 *  keeps their place. */
let focusNext: string | null = null;
function openLab(room: LabRoom = 'hall', pick?: UpgradeId) { labEntry = room; lab = { room, ...(pick ? { pick } : {}) }; seeDept(room); openMenu({ page: 'shop' }); }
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
    career, seals: liveSeals(), nodeIcon: (n) => nodeIcon(n), honours: honoursHtml(career, liveSeals()), entry: labEntry, fromEnd: !trail.length && gameShown && (s.phase === 'victory' || s.phase === 'defeat'),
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
  if (lab.ask) room?.querySelector('.asking, .insRow:has([data-menu="buyYes"]), .docAsk')?.scrollIntoView({ block: 'nearest' }); // (it can open below the fold)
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
  // (a day's page from the calendar, with a germ on it)
  daily: '<path d="M5 6 H19 V20 H5 Z"/><path d="M5 10 H19 M8.5 4 V7.5 M15.5 4 V7.5"/><circle cx="12" cy="15" r="2.4" class="fill"/><path d="M12 11.6 V12.4 M12 17.6 V18.4 M8.6 15 H9.4 M14.6 15 H15.4 M9.7 12.7 L10.2 13.2 M13.8 16.8 L14.3 17.3 M14.3 12.7 L13.8 13.2 M10.2 16.8 L9.7 17.3"/>',
  infect: '<path d="M3 7 H21 V18 H3 Z"/><path d="M3 7 L12 13 L21 7"/><circle cx="18" cy="17" r="3" class="fill"/><path d="M18 13 V12 M22 17 H23 M18 21 V22 M14 17 H13"/>',
  stats: '<path d="M4 20 H20"/><path d="M6 20 V13 H9 V20 M11 20 V8 H14 V20 M16 20 V11 H19 V20" class="fill"/><path d="M5 10 L10 6 L14 8 L20 4"/>',
  settings: '<circle cx="12" cy="12" r="3.2" class="fill"/><path d="M12 3 V6 M12 18 V21 M3 12 H6 M18 12 H21 M5.6 5.6 L7.8 7.8 M16.2 16.2 L18.4 18.4 M5.6 18.4 L7.8 16.2 M16.2 7.8 L18.4 5.6"/><circle cx="12" cy="12" r="6.2"/>',
  // (a mortarboard: the lessons)
  tutorial: '<path d="M12 4 L22 9 L12 14 L2 9 Z" class="fill"/><path d="M6 11.2 V16 Q12 19.5 18 16 V11.2"/><path d="M22 9 V15"/>',
  howto: '<path d="M5 4 H19 V20 H5 Z"/><path d="M9.5 9 Q9.5 6.5 12 6.5 Q14.5 6.5 14.5 9 Q14.5 11 12 12 V14"/><circle cx="12" cy="17" r="1.1" class="fill"/>',
};
const SHELF_SHORT: Record<string, string> = { shop: 'Lab', guide: 'Guide', daily: 'Daily', infect: 'Friend', stats: 'Stats', howto: 'Help' };
const shelfIcon = (k: string) => `<svg viewBox="0 0 24 24" aria-hidden="true" class="shelfIco">${SHELF_ICON[k]}</svg>`;

/** The Tutorial's line on the Defend page: what it is, and the lesson the player had come to. */
const tutorialLine = () => `every lymph node and every combination, one short lesson each${resumeAt(career) ? ` · lesson ${resumeAt(career) + 1} of ${LESSONS.length} is next` : career.tutorialDone ? ' · completed' : ''}`;
/** The title screen: the book's title, a Continue card for a game under way, the two great choices (Defend,
 *  Infect), and the shelf of everything else: the Tutorial first, in the ring of the way on until it has been played
 *  to its end once (Defend has that ring after it). The living plate behind it is titleScene.ts. */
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
      <span class="contRow">${hpLine}<span class="contDiff">${esc(CONFIG.difficulty[run?.mode ?? career.difficulty].name)}</span></span>
      <span class="contProg" role="img" aria-label="${cleared} of ${LEVELS.length} organs cleared"><i style="width:${Math.round((100 * cleared) / LEVELS.length)}%"></i></span><small class="contProgText">${cleared} of ${LEVELS.length} organs cleared</small></span></button>`;
  }
  const infectOpen = mm.show.duels || mm.show.infect, newOn = (modes: Mode[]) => (hasNew(mm.fresh, modes) ? ' <span class="newMode">new</span>' : '');
  // (each with a short name too, for a phone held sideways)
  // (`lead`: the one to start with, in the brass ring of the way on; with no game to continue the keyboard begins on it)
  const shelf = (k: string, menu: string, label: string, open = true, why = '', badge = false, seal = '', lead = false) =>
    `<button data-menu="${menu}" class="shelfBtn${badge ? ' badge' : ''}${lead ? ' lead' : ''}"${lead && !cont ? ' data-first' : ''} ${open ? '' : `disabled title="${esc(why)}"`} aria-label="${esc(label)}${lead ? ': start here' : ''}${open ? (seal ? `: ${seal === 'done' ? 'contained today' : 'not yet played today'}` : '') : `: ${esc(why)}`}">${shelfIcon(k)}${open && seal ? sealHtml(seal === 'done') : ''}<span class="long">${esc(label)}</span><span class="short">${esc(SHELF_SHORT[k] ?? label)}</span></button>`;
  const coll = mm.show.collection, why = 'Play your first organ to open it';
  return `<div class="titleScreen">
    <header class="logo"><p class="logoKicker">An anatomy tower defence</p>
      <h1 class="logoTitle" aria-label="Defend the Heart"><span class="logoWord">Defend</span><span class="logoThe">the</span><span class="logoWord">Heart<svg viewBox="0 0 32 32" class="logoHeart" aria-hidden="true"><path d="M16 29 C4 20 2 12 6 7 C10 3 15 5 16 9 C17 5 22 3 26 7 C30 12 28 20 16 29Z"/></svg></span></h1>
      <p class="logoRule" aria-hidden="true"><span>❦</span></p></header>
    ${cont}
    <div class="choices">
      <button data-menu="play" class="choice defend${!cont && career.tutorialDone ? ' lead' : ''}"><span class="choiceArt" aria-hidden="true"><img alt="" src="${unitIcon('white', 64)}"><img alt="" src="${nodeIcon('igm')}" class="second"></span><b>Defend${newOn(DEFEND_MODES)}</b><small>Protect the body from invading pathogens.</small></button>
      <button data-menu="infectHub" class="choice infect${infectOpen ? '' : ' closed'}"><span class="choiceArt" aria-hidden="true">${icon('virus', 52)}${icon('saureus', 44).replace('class="ico"', 'class="ico second"')}</span><b>Infect${newOn(INFECT_MODES)}</b><small>${infectOpen ? 'Build an outbreak and overwhelm the immune system.' : `Build an outbreak. Opens once the heart's wave ${hubOpensAt()} is cleared.`}</small></button>
    </div>
    <nav class="shelf${INFECT_LIVE ? ' nine' : ''}" aria-label="More">
      ${shelf('tutorial', 'tutorial', 'Tutorial', true, '', false, '', !career.tutorialDone)}${shelf('daily', 'daily', 'Daily Outbreak', mm.show.daily, `Clear the heart's wave ${UNLOCK_WAVES.daily} to open it`, false, dailySeal())}${INFECT_LIVE ? shelf('infect', 'infect', 'Infect a Friend', mm.show.infect, `Clear the heart's wave ${UNLOCK_WAVES.infect} to open it`) : ''}${shelf('shop', 'shop', 'Research lab', true, '', canBuy())}${shelf('atlas', 'atlas', 'Atlas', coll, why)}${shelf('guide', 'guide', 'Field Guide', coll, why)}${shelf('stats', 'stats', 'Stats & Replays', coll, why)}${shelf('settings', 'settings', 'Settings')}${shelf('howto', 'howto', 'How to play')}
    </nav>
    <p class="titleFoot">${[cont ? '' : cleared ? `${cleared} of ${LEVELS.length} organs defended · ${esc(CONFIG.difficulty[career.difficulty].name)}` : `${LEVELS.length} organs to defend, from the heart to the eye`,
      mm.show.duels || mm.show.infect || mm.show.daily || ratingSave.games ? `<button data-menu="stats" class="titleRank" title="Your ranking: open Stats & Replays">Ranking <b>${ratingSave.rating}</b> · ${esc(rankOf(ratingSave.rating).name)}</button>` : ''].filter(Boolean).join(' · ')}</p>
  </div>`;
}

/** What the menu's first page knows of the game under it. */
function gameMenu(): Parameters<typeof gameMenuHtml>[0] {
  const own = !s.attack && !practice, live = s.phase === 'prep' || s.phase === 'combat';
  const kicker = tut ? `Lesson ${tut.lesson + 1} of ${LESSONS.length} · ${lessonWords(lessonOf(tut)).name}` : !own ? '' : [s.daily ? 'Daily Outbreak' : s.endless ? `Endless · stage ${s.stage}` : '', triesCount() ? triesText() : '', !s.daily && career.patient ? `patient: ${PATIENTS[career.patient].short.toLowerCase()}` : ''].filter(Boolean).join(' · ');
  return {
    kind: practice ? 'practice' : inAttack() ? 'attack' : inDefend() ? 'duel' : 'run', organ: LEVELS[s.level].title, kicker,
    retry: canRetry() && s.phase === 'combat', restart: live && !planning(), triesLeft: triesCount() ? Math.max(0, TRIES - triesUsed(career, s.level)) : null, endless: !!s.endless,
    gold: career.gold, canResearch: canBuy(), met: `${progress.seen.length} of ${Object.keys(CONFIG.pathogens).length} kinds met`, keeps: practice ? practice.gameShown : own && live,
    ...(practice ? { waits: tut && !tutorialOver(tut) ? resumeAt(practice.career) + 1 : null } : {}),
    ...(layout === 'compact' ? { phone: { sound: !isMuted(), full: canFill ? !!document.fullscreenElement : null } } : {}),
  };
}
function renderMenu(again = false) {
  if (!menuPage) return;
  const run = career.run, cleared = career.cleared.filter(Boolean).length;
  let h = '';
  if (menuPage.page === 'main' || menuPage.page === 'play') {
    // the way on is the highlighted button: the game in progress, else the next organ to clear, else endless
    const next = LEVELS.findIndex((_, i) => i < unlocked && !career.cleared[i]), open = endlessOpen(career);
    const lead = run ? 'continue' : next >= 0 && careerStarted() ? 'next' : open ? 'endless' : 'new';
    // a new player sees only what they can play: locked modes appear as they open, marked new until visited
    const mm = modesNow();
    const isNew = (k: Mode) => (mm.fresh[k] ? ' <span class="newMode">new</span>' : '');
    const runLine = run ? `${run.daily ? 'Daily Outbreak · ' : ''}${esc(organTitle(run.level))} · ${run.stage ? `endless stage ${run.stage}, wave ${run.wave}` : `wave ${run.wave} of ${LEVELS[run.level].waves.length}`}` : '';
    if (menuPage.page === 'main' && !gameShown) {
      h = titleScreenHtml(run, runLine, lead, next, mm);
    } else if (menuPage.page === 'main') {
      h = gameMenuHtml(gameMenu());
    } else {
      h = `<h2>Defend</h2><p class="sub">${cleared ? `${cleared} of ${LEVELS.length} organs cleared` : 'Protect the body from invading pathogens.'}</p>
      <div class="menuButtons">
        ${run ? `<button data-menu="continue" class="primary">Continue<small>${runLine}</small></button>` : ''}
        ${!run && lead === 'next' ? `<button data-menu="level" data-level="${next}" class="primary">Continue<small>next organ: ${esc(LEVELS[next].title)}</small></button>` : ''}
        ${careerStarted() ? '' : `<button data-menu="new" ${lead === 'new' ? 'class="primary"' : ''}>Start playing<small>choose a difficulty</small></button>`}
        <button data-menu="organs">Organs<small>${unlocked} unlocked</small></button>
        ${mm.show.endless ? `<button data-menu="endless" class="${lead === 'endless' ? 'primary' : ''}">Endless${isNew('endless')}<small>organ after organ, ever bigger · your leaderboard</small></button>` : ''}
        ${!mm.show.daily ? '' : (() => { const d = dailyFor(today()), done = dailyDone(); return `<button data-menu="daily" ${dailyOpen() ? '' : 'disabled'}>Daily Outbreak${isNew('daily')}<small>${!dailyOpen() ? `clear the heart's wave ${UNLOCK_WAVES.daily} first` : done ? `today's is contained · streak ${career.daily!.streak} · next in ${untilNextText()}` : `${esc(DAILY_MODS[d.mod].name)} · the ${esc(organWord(d.level))} · ${dailyGold(d.level, dailyStreak(career, d.date))} gold`}</small></button>`; })()}
        <button data-menu="tutorial"${career.tutorialDone ? '' : ' class="lead"'}>Tutorial<small>${esc(tutorialLine())}</small></button>
      </div>${mm.next ? `<p class="sub nextOpens">${esc(mm.next)}</p>` : ''}${backRow()}`;
    }
  } else if (menuPage.page === 'infectHub') {
    const mm = modesNow();
    const lock = (k: 'duels' | 'infect') => `opens once the heart's wave ${UNLOCK_WAVES[k]} is cleared`;
    h = `<h2 class="infectHead">Infect</h2><p class="sub">Build an outbreak and overwhelm the immune system.</p>${mm.show.duels || mm.show.infect ? rankCardHtml() : ''}
      <div class="menuButtons">
        <button data-menu="duels" class="${mm.show.duels ? 'primary' : 'locked'}" ${mm.show.duels ? '' : 'disabled'}>Duels${mm.fresh.duels ? ' <span class="newMode">new</span>' : ''}<small>${mm.show.duels ? 'play the infection or the defence, against the AI or a friend\'s code' : lock('duels')}</small></button>
        ${INFECT_LIVE ? `<button data-menu="infect" class="${mm.show.infect ? '' : 'locked'}" ${mm.show.infect ? '' : 'disabled'}>Infect a Friend${mm.fresh.infect ? ' <span class="newMode">new</span>' : ''}<small>${mm.show.infect ? 'send an outbreak as a link, and get their revenge back' : lock('infect')}</small></button>` : ''}
      </div>${backRow()}`;
  } else if (menuPage.page === 'guide') {
    h = guideHtml(progress, defendersHtml(progress.forms, tut ? [...NODE_TYPES] : revealed(firstHeart(), s.wave).nodes) + placingHtml(specialIcon) + combosCollectionHtml() + featsHtml(progress.feats));
  } else if (menuPage.page === 'guideEntry') {
    h = guideEntryHtml(progress, menuPage.type);
  } else if (menuPage.page === 'atlas') {
    h = atlasHtml(progress, unlocked);
  } else if (menuPage.page === 'atlasOrgan') {
    h = atlasOrganHtml(progress, career, menuPage.level, unlocked, gameShown && !s.attack && !practice && s.level === menuPage.level ? { seals: s.daily ? {} : atlasRunNotes(s, progress) } : null);
  } else if (menuPage.page === 'howto') {
    h = howToPlayHtml({ bug: icon, node: nodeIcon }, view.touch ? null : settings.keys);
  } else if (menuPage.page === 'patient') {
    const offer = career.patientOffer ?? [];
    h = `<h2>Choose your patient</h2><p class="sub">Every run is fought inside one patient, and their body changes the fight until the run ends. A harder patient pays more gold. Endless and the daily have no patient.</p>
      <div class="menuButtons patients">${offer.map((id) => { const P = PATIENTS[id]; return `<button data-menu="patientPick" data-id="${id}" ${id === 'adult' ? 'class="primary"' : ''}>${esc(P.name)}<small>${esc(P.text)} · gold ×${P.gold}</small></button>`; }).join('')}</div>
      ${backRow('', 'Not now')}`;
  } else if (menuPage.page === 'lastTry') {
    h = `<h2>No tries left</h2><p>Your ${TRIES} tries at the ${esc(organWord(menuPage.level))} are used. Starting it again <b>ends your run</b>: back to the ${esc(organWord(checkpointFor(menuPage.level)))}, your checkpoint, which locks again with every organ after it, and the ${career.gold} gold you hold is lost. Your upgrades, stars and records are kept.</p>
      ${career.run && career.run.level === menuPage.level ? '<p class="sub">Your last try is saved: go on with it from Continue instead.</p>' : ''}
      <div class="menuButtons"><button data-menu="endRunYes" class="danger">End my run</button><button data-menu="back" class="primary" data-first>Not now</button></div>`;
  } else if (menuPage.page === 'share') {
    h = `<h2>Share</h2><p class="sub">Copy this and paste it anywhere.</p><textarea class="shareText" readonly rows="6">${esc(menuPage.text)}</textarea>${backRow()}`;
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
    if (infectOpened && infectRated) h = h.replace('</h2>', `</h2><p class="ranking">${ratingWords(infectRated)} · for your outbreak</p>`);
  } else if (menuPage.page === 'infectBad') {
    h = infectBadHtml(menuPage.why);
  } else if (menuPage.page === 'infectHeld') {
    h = infectHeldHtml();
  } else if (menuPage.page === 'infectReady') {
    h = infectReady ? infectReadyHtml(infectSave.name, infectText(), { friend: infectReady.thread.friend, outbreak: !!infectReady.outbreak, reply: infectReady.reply }) : infectBadHtml('There is no link ready to send.');
  } else if (menuPage.page === 'replays') {
    h = `<h2>Replays</h2><p class="sub">Every organ you play is recorded, from the moment it is on screen to its end; the last ${KEEP_REPLAYS} are kept here. Watch one again, jump to its highlights, or save it as a file to keep or send: a replay file opens here on any device.</p>
      ${replays.length ? `<table class="board"><tr><th>Game</th><th>Date</th><th>Result</th><th>Length</th><th></th></tr>${replays.map((r, i) => `<tr><td>${esc(r.title)}</td><td>${esc(r.date)}</td><td>${resultOf(r)}</td><td>${clock((r.end?.ticks ?? 0) - ((JSON.parse(r.start) as State).ticks ?? 0))}</td><td><button data-menu="watchReplay" data-i="${i}">Watch</button> <button data-menu="saveReplay" data-i="${i}">Save file</button></td></tr>`).join('')}</table>` : '<p>No replays yet: play an organ to the end.</p>'}
      <p><label class="fileBtn">Open a replay file <input type="file" id="replayFile" accept=".json,application/json"></label></p>
      ${backRow()}`;
  } else if (menuPage.page === 'daily') {
    h = dailyPageHtml();
  } else if (menuPage.page === 'stats') {
    h = careerStatsHtml(career, replays.length).replace('</h2>', `</h2>${rankCardHtml(true)}`); // (the ranking first, under the page's heading)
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
      <div class="menuButtons"><button data-menu="importCode">Restore from this code</button><button data-menu="loadFile">Load from a file</button></div>
      <input type="file" id="importFile" accept=".txt,text/plain" hidden>${backRow()}`;
  } else if (menuPage.page === 'importConfirm') {
    const c = pendingImport ?? career, n = c.cleared.filter(Boolean).length;
    h = `<h2>Replace your career?</h2><p>The code holds a career on <b>${esc(CONFIG.difficulty[c.difficulty].name)}</b>: ${n} of ${LEVELS.length} organs cleared, ${c.gold} gold${c.run ? `, a game in progress on the ${esc(organWord(c.run.level))}` : ''}.</p>
      <p>This career (${cleared} cleared, ${career.gold} gold) will be replaced. Back it up first if you might want it again.</p>
      <div class="menuButtons"><button data-menu="importYes" class="primary danger">Replace it</button><button data-menu="back">Keep my career</button></div>`;
  } else if (menuPage.page === 'organs') {
    h = organsHtml(career, unlocked, loadoutHtml());
  } else if (menuPage.page === 'endless') {
    const E = CONFIG.endless, board = career.endless[career.difficulty] ?? [], open = endlessOpen(career);
    h = `<h2>Endless</h2><p class="sub">Organ after organ, from the heart and round again, each one a stage. Every stage cleared, the vessels wind longer, with more wall to build along, pathogens come tougher and more of them, and bosses turn up at random, more as you go. Each organ starts at full health; fall, and you try that organ again. A run is ranked once, where it first falls. ${Math.round(E.goldPerWave * CONFIG.difficulty[career.difficulty].gold)} gold for every wave survived.</p>
      <section class="card"><h3>Your best · ${esc(CONFIG.difficulty[career.difficulty].name)} <span class="count">${board.length ? `${board[0].stages} stage${board[0].stages === 1 ? '' : 's'}` : 'no runs yet'}</span></h3>
        ${board.length ? `<ol class="board">${board.map((r, k) => `<li><b>${r.stages}</b> stage${r.stages === 1 ? '' : 's'}${r.waves ? `, ${r.waves} wave${r.waves === 1 ? '' : 's'} into the next` : ''} <small>${esc(r.date)}${r.falls ? ` · fell ${r.falls === 1 ? 'once' : `${r.falls} times`}` : ''}</small>${k === 0 ? ' <span class="bossTag">BEST</span>' : ''}</li>`).join('')}</ol>` : ''}</section>
      ${open ? loadoutHtml() : ''}${backRow(`<button data-menu="playEndless" class="primary" ${open ? '' : 'disabled'}>${open ? 'Start an endless run' : 'Complete the career first'}</button>`)}`;
  } else if (menuPage.page === 'feedback') {
    const pick = menuPage.rating;
    if (menuPage.sent) h = `<h2>Thank you</h2><p class="sub">${GAME_PAGE ? 'Now paste it as a comment on the game\'s page.' : 'Now paste it to whoever gave you the game.'} Nothing is sent by itself.</p>
      <textarea id="fbMessage" readonly rows="6" aria-label="Your feedback">${esc(menuPage.sent)}</textarea>
      <div class="menuButtons"><button data-menu="fbCopy">Copy it again</button></div>${backRow(GAME_PAGE ? `<a class="btn" href="${esc(GAME_PAGE)}" target="_blank" rel="noopener">Open the game's page</a>` : '', 'Done')}`;
    else h = `<h2>How is it going?</h2><p class="sub">A quick word on how the game feels helps make it better. It is never sent by itself: this copies it, for you to paste.</p>
      <div class="menuButtons ratings">${RATINGS.map((r) => `<button data-menu="fbRate" data-rating="${r.id}" class="${pick === r.id ? 'primary' : ''}" aria-pressed="${pick === r.id}">${esc(r.label)}</button>`).join('')}</div>
      <label class="sub" for="fbText">Anything to add? What was confusing, too hard, or the most fun?</label>
      <textarea id="fbText" maxlength="${FEEDBACK_CHARS}" rows="4">${esc(fbDraft)}</textarea>
      ${backRow(`<button data-menu="fbSave" class="primary" ${pick ? '' : 'disabled'}>Copy my feedback${pick ? '' : '<small>choose one above first</small>'}</button>`, 'Not now')}`;
  } else if (menuPage.page === 'shop') {
    refreshContracts(career);
    h = labHtml(labCtx(), lab);
  } else if (menuPage.page === 'abandon') {
    h = stageRestartHtml({ organ: organWord(s.level), stage: s.stage, wave: s.wave, fall: restartFalls(s) ? { gold: wavesGold(career, s), ranked: s.fell ? null : signed(endlessDelta(s.stage - 1)) } : null });
  } else if (menuPage.page === 'difficulty') {
    h = `<h2>Choose a difficulty</h2><p class="sub">It stays for the whole career, so choose with care. Once you have cleared an organ you can replay it on a harder difficulty from the Organs page, for extra gold.</p>
      <div class="menuButtons">${DIFFICULTIES.map((d) => `<button data-menu="newMode" data-mode="${d}" ${d === 'normal' ? 'class="primary" data-first' : ''}>${esc(CONFIG.difficulty[d].name)}<small>${esc(CONFIG.difficulty[d].blurb)}</small></button>`).join('')}</div>${backRow()}`;
  } else {
    const g = ownGame(), same = menuPage.level === g.level && !menuPage.endless && !g.endless, mode = menuPage.mode ? ` data-mode="${menuPage.mode}"` : '';
    // what leaving ends: an endless run (it goes on the board), or this organ's game
    const ends = !g.endless ? `This ends your ${esc(organWord(g.level))} run (wave ${g.wave}).`
      : g.phase === 'victory' ? `This ends your endless run after stage ${g.stage}; it goes on your leaderboard.`
      : `This ends your endless run on stage ${g.stage} (${g.stage - 1} cleared); it goes on your leaderboard.`;
    if (menuPage.daily) h = `<h2>Leave the ${esc(organWord(g.level))}?</h2><p>${ends}</p>
      <div class="menuButtons"><button data-menu="switchDaily" class="primary">Play the Daily Outbreak</button><button data-menu="back">Stay</button></div>`;
    else if (menuPage.endless) h = `<h2>Leave the ${esc(organWord(g.level))}?</h2><p>${ends}</p>
      <div class="menuButtons"><button data-menu="switchEndless" class="primary">Start an endless run</button><button data-menu="back">Stay</button></div>`;
    else h = same
      ? `<h2>Start the ${esc(organWord(g.level))} again?</h2><p>This ends your run at wave ${g.wave}.</p>
      <div class="menuButtons"><button data-menu="switchYes" data-level="${menuPage.level}"${mode}>Start again from wave 1</button><button data-menu="continue" class="primary" data-first>Carry on at wave ${g.wave}</button></div>`
      : `<h2>Leave the ${esc(organWord(g.level))}?</h2><p>${ends}</p>
      <div class="menuButtons"><button data-menu="switchYes" data-level="${menuPage.level}"${mode} class="primary">Play ${esc(LEVELS[menuPage.level].title)}</button><button data-menu="back">Stay</button></div>`;
  }
  const page = !gameShown && menuPage.page === 'main' ? forTouch(h) : `<div class="plate">${forTouch(h)}</div>`, fresh = !again || menuEl.hidden;
  if (fresh) menuEl.innerHTML = page; else morph(menuEl, page);
  menuEl.hidden = false;
  const back = focusNext ? menuEl.querySelector<HTMLButtonElement>(focusNext) : null;
  focusNext = null;
  if (!fresh) menuEl.querySelector('[role="alert"]')?.scrollIntoView({ block: 'nearest' }); // (what it could not read)
  if (!fresh && !back && menuEl.contains(document.activeElement)) return;
  // (else the button the page is opened for, if it marks one; else its first)
  const first = menuEl.querySelector<HTMLButtonElement>('[data-first]');
  (back && !back.disabled ? back : first ?? menuEl.querySelector<HTMLButtonElement>('button:not([disabled])'))?.focus({ preventScroll: true });
  if (first === document.activeElement) first!.scrollIntoView({ block: 'nearest' });
}
/** Has the player got a game in front of them (so "Back to the game" makes sense)? */
let gameShown = false;
/** The game left for the title by a Main menu button, so Continue picks it up as it was (mid-wave too). */
let heldGame: State | null = null;
function toTitle() {
  leaveDuel();
  if (gameShown) heldGame = s;
  gameShown = false; s.paused = true; openMenu({ page: 'main' }); pausedBeforeMenu = true;
}
/** On with the career's game: as it stands on the screen, or was left for the title, mid-wave too; else from its save. */
function continueRun() {
  const r = career.run;
  if (!r) return;
  leaveDuel();
  const here = gameShown;
  if (!((here || heldGame === s) && playing(s) && s.level === r.level && s.wave === r.wave && (s.stage ?? 0) === (r.stage ?? 0))) {
    const sp = s.speed; s = resumeGame(r, runPerks(r)); s.speed = sp; lastPhase = ''; spentToasted = 0;
  }
  clearTheTable(); closeMenu(); gameShown = true; pausedBeforeMenu = false; s.paused = false;
  if (!here) notices.say(`Back in the game: the ${organWord(s.level)}, wave ${s.wave}.`);
}
/** Pause or resume the wave. Between waves nothing moves, so there is nothing to pause (the button is off then). */
/** The next speed, for the game or for the replay on the screen. */
function faster() { if (watching) { watching.speed = nextSpeed(watching.speed); lastSig = ''; } else s.speed = nextSpeed(s.speed); }
function togglePause() {
  if (watching) { watching.paused = !watching.paused; lastSig = ''; return; }
  if (s.phase !== 'combat') { s.paused = false; return; }
  s.paused = !s.paused; lastSig = '';
  setHtml($('btnPause'), pauseHtml(s.paused)); // at once, not on the next frame
}

function onAct(e: MouseEvent) {
  if (watching) { replayAct(e); return; }
  if (menuPage) return; // the menu is on top of the game
  const el = (e.target as HTMLElement).closest('[data-act]') as HTMLButtonElement | null;
  if (!el || el.disabled) return;
  const a = el.dataset.act;
  if (a === 'attackReplan') { replan(); return; }
  if (a === 'attackNewMatch') { const m = match; replan(); if (adraft) match = freshMatch(adraft.level, newSeed(), m?.defence, m?.code); lastSig = ''; return; }
  if (a === 'attackOrgans') { openMenu({ page: 'duelPick', for: 'attack' }); return; }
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
  if (inAttack() && a !== 'watchLast') return;
  if (a === 'site') { if (view.pick) setDown(el.dataset.site!, e.detail === 0); else openSite(el.dataset.site!, 'main', e.detail === 0); } // (a click made by a key has no count)
  if (a === 'start') startTheWave();
  if (a === 'restart') restart();
  if (a === 'level') playLevel(Number(el.dataset.level));
  if (a === 'shop') openLab();
  if (a === 'atlasPage') openMenu({ page: 'atlasOrgan', level: s.level });
  if (a === 'pickKind') pickKind(el.dataset.type as NodeType, el.title, e.detail === 0);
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
  if (a === 'fever') { raiseFever(); return; }
  if (a === 'abx') { view.abxDrug = (el.dataset.drug as Drug) ?? 'vanco'; startTarget('abx'); }
  if (a === 'pickCell' && el.classList.contains('off')) { const u = el.dataset.u as Unit; toast(sendUnitCheck(s, u).reason); return; }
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
  const why = (kind === 'abx' ? abxCheck(s) : sendUnitCheck(s, kind)).reason;
  const keep = byKey && kind !== 'abx' && s.phase === 'combat' && !s.paused && unitAllowed(s, kind);
  if (why && !keep) { toast(why); return; }
  if (why) toast(why);
  view.target = kind; closeInspect(); lastSig = '';
}
function cancelTarget() { emptyHand(); }
function commitTarget(v: VesselId) {
  const kind = view.target;
  if (!kind) return;
  if (kind !== 'abx') { if (sendWith(kind, v) && !tut) startHold(kind, v); }
  else {
    const chk = abxCheck(s, v);
    if (!chk.ok) { toast(chk.reason); emptyHand(); return; }
    const profile = progress.stewardship ? progress.abxProfile : 'standard', drug = view.abxDrug ?? 'vanco', cost = abxCost(s);
    act(s, 'abx', v, profile, drug); sfx.cancel();
    toast(`${CONFIG.antibiotic.drugs[drug].name} in the ${vesselName(v).toLowerCase()}: ${CONFIG.antibiotic[profile].duration} s (−${cost} energy).`);
  }
  emptyHand();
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
    // (in a lesson, the one vessel its cell goes up)
    const rows = map.VESSEL_IDS.map((v, i) => (tut && v !== lessonOf(tut).send?.vessel ? '' : `<button data-act="targetV" data-v="${v}">${esc(vesselName(v))}<small>${view.touch ? 'send here' : `key ${ROUTE_KEYS[i].toUpperCase()}`}</small></button>`)).join('');
    return `<section class="card targeting"><h3>${esc(unitName(u))}: choose a vessel</h3><p class="hint small">${s.stock[u] ? `${s.stock[u]} waiting.` : `None waiting: one is bought for ${unitPrice(s, u)} energy as it goes.`} ${esc(UNIT_BLURB[u])} Or click the vessel on the map.</p><div class="targets">${rows}</div><button data-act="cancelTarget">Cancel</button></section>`;
  }
  const A = CONFIG.antibiotic, P = A[progress.stewardship ? progress.abxProfile : 'standard'], D = A.drugs[view.abxDrug ?? 'vanco'], cost = abxCost(s);
  const head = `${D.name}: choose a vessel`;
  const info = `${cost} energy, ${P.now ? `${P.now} at once and then ` : ''}${P.dps} a second for ${P.duration} s to every ${D.gram === '+' ? 'thick-walled (Gram-positive)' : 'thin-walled (Gram-negative)'} bacterium in that vessel (${Math.round(D.other * 100)}% on the others), including any that enter while it lasts. Viruses and your own cells are untouched; a bacterial boss takes ${Math.round(A.bossFactor * 100)}%.`;
  const rows = map.VESSEL_IDS.map((v, i) => `<button data-act="targetV" data-v="${v}">${esc(vesselName(v))}<small>${cost} energy${view.touch ? '' : ` · key ${ROUTE_KEYS[i].toUpperCase()}`}</small></button>`).join('');
  return `<section class="card targeting"><h3>${esc(head)}</h3><p class="hint small">${esc(info)} Or click the vessel on the map.</p><div class="targets">${rows}</div><button data-act="cancelTarget">Cancel (free)</button></section>`;
}
/** The two antibiotics during a wave (one dose a wave, either drug); the treatment choice between waves (Stewardship). */
/** This organ's bacteria that have grown resistant to antibiotics, in a line (empty if none have). */
function resistLine(): string {
  const bs = organBacteria(s.level).filter((b) => (s.perks.resistance?.[b] ?? 0) > 0);
  return bs.length ? `<p class="hint small resist"><b>Resistance:</b> ${bs.map((b) => `<i>${esc(CONFIG.pathogens[b].plural)}</i> ${Math.round(s.perks.resistance![b]! * 100)}%`).join(' · ')}: antibiotics do that much less to them.</p>` : '';
}
/** The end screen's note on resistance the organ bred or let fade. */
function resistNote(): string {
  if (!lastResistance.length) return '';
  const up = lastResistance.filter((r) => r.now > r.was), down = lastResistance.filter((r) => r.now < r.was);
  const name = (b: BacteriumType) => `<i>${esc(CONFIG.pathogens[b].plural)}</i>`;
  return `<p class="resistNote">${up.length ? `<b>Resistance grew:</b> ${up.map((r) => `${name(r.species)} ${Math.round(r.now * 100)}%`).join(', ')}. Every organ you dose a bacterium in, it grows harder to treat. ` : ''}${down.length ? `<b>Resistance fell:</b> ${down.map((r) => `${name(r.species)} ${Math.round(r.now * 100)}%`).join(', ')}, left untreated.` : ''}</p>`;
}
function abxHtml(): string {
  if (!abxAvailable(s) || s.phase !== 'prep') return '';
  const A = CONFIG.antibiotic, prof = progress.stewardship ? progress.abxProfile : 'standard';
  return progress.stewardship ? `<section class="card abx"><h3>Antibiotic treatment</h3>${resistLine()}<div class="choice3 two"><button data-act="abxProfile" data-p="standard" aria-pressed="${prof === 'standard'}" class="${prof === 'standard' ? 'on' : ''}">Standard<small>${A.standard.dps}/s for ${A.standard.duration} s: a stream of arrivals</small></button><button data-act="abxProfile" data-p="burst" aria-pressed="${prof === 'burst'}" class="${prof === 'burst' ? 'on' : ''}">Burst<small>${A.burst.now} at once, then ${A.burst.dps}/s for ${A.burst.duration} s: a group in place</small></button></div></section>` : '';
}
/** The two antibiotics on the rail, in a wave: one dose a wave, of either; its time runs down round the one in use. */
function abxSquares(): string {
  if (!abxAvailable(s) || s.phase !== 'combat') return '';
  const chk = abxCheck(s), prof = progress.stewardship ? progress.abxProfile : 'standard';
  return DRUGS.map((d) => {
    const D = CONFIG.antibiotic.drugs[d], live = s.abx?.drug === d ? s.abx : null, on = view.target === 'abx' && (view.abxDrug ?? 'vanco') === d;
    const info = `${D.name} · ${abxCost(s)} energy, one dose a wave. ${D.blurb} Pick it, then a vessel.${live ? ` In the ${vesselName(live.route).toLowerCase()} for ${Math.ceil(live.t)} s more.` : chk.ok ? '' : ` ${chk.reason}`}`;
    return `<button data-act="abx" data-drug="${d}" data-u="${d}" class="cellSq abxSq gram${D.gram === '+' ? 'Pos' : 'Neg'}${on ? ' on' : ''}${live ? ' burning' : ''}${chk.ok || live ? '' : ' off'}" ${chk.ok ? '' : 'aria-disabled="true"'} data-info="${esc(info)}" aria-label="${esc(info)}" aria-pressed="${on}">
      ${ABX_IC}<small>${live ? `${Math.ceil(live.t)} s` : s.abxUsed >= CONFIG.antibiotic.perWave ? 'used' : abxCost(s)}</small>${live ? `<span class="cd" style="--cd:${Math.round((1 - live.t / CONFIG.antibiotic[prof].duration) * 100)}%"></span>` : ''}</button>`;
  }).join('');
}
/** An antibiotic capsule in ink, one half washed in its colour. */
const ABX_IC = `<svg viewBox="0 0 48 48" class="labArt" aria-hidden="true">${RESEARCH_ART.antibiotic}</svg>`;
/** Endless: what the infection has adapted to so far in this run, and by how much. */
function adaptHtml(): string {
  if (!s.endless) return '';
  const kinds: Adapter[] = [...NODE_TYPES, 'cell'], got = kinds.map((k) => [k, adaptation(s, k)] as const).filter(([, a]) => a > 0);
  if (!got.length) return '';
  const name = (k: Adapter) => (k === 'cell' ? 'your cells' : CONFIG.nodes[k].short);
  return `<p class="notice adapt"><b>The infection is adapting</b> to what has been killing it: it shrugs off ${got.map(([k, a]) => `${Math.round(a * 100)}% of ${esc(name(k))}`).join(', ')}. Vary your defence and it forgets.</p>`;
}
/** Raise the fever, if it can be. */
function raiseFever() {
  if (!feverShown()) return; // (not yet opened on a first heart)
  const chk = feverCheck(s);
  if (!chk.ok) { toast(chk.reason); return; }
  act(s, 'fever'); sfx.burst(); if (view.touch) cellHover = null; lastSig = '';
  toast(`Fever: for ${CONFIG.fever.dur} s every pathogen slows and burns (−${feverCost(s)} ${levelDef(s).organ.toLowerCase()} health).`);
}

/** The cells to send, in a wave only (a rail beside the map, or a tray under it in an upright window): a small square
 *  for each kind with its hotkey's number, its price (or "free" when one waits free) and how many wait free. A square
 *  picks that cell to send with the next vessel (a free one waiting goes first; otherwise it is paid for as it goes). */
function cellBarHtml(): string {
  if (!railShows(s.phase)) return '';
  const units = UNITS.filter((u) => unitAllowed(s, u) && shown().units.includes(u));
  if (!units.length) return '';
  const squares = units.map((u) => {
    const dep = sendUnitCheck(s, u), price = unitPrice(s, u), on = view.target === u, n = s.stock[u];
    const role = u === 'white' ? '' : (u === 'mast' ? CONFIG.mastCell.role : CONFIG.cells[u].role);
    const info = `${unitName(u)}${role ? `, the ${role}` : ''} · ${n ? `free (${n} waiting)` : `${price} energy`}${view.touch ? '' : ` · key ${keyLabel(settings.keys[u])}`}. ${UNIT_BLURB[u]}${dep.reason ? ` ${dep.reason}` : ''}`;
    return `<button data-act="pickCell" data-u="${u}" class="cellSq${on ? ' on' : ''}${dep.ok ? '' : ' off'}" ${dep.ok ? '' : 'aria-disabled="true"'} data-info="${esc(info)}" aria-label="${esc(info)}" aria-pressed="${on}">
      ${view.touch ? '' : `<kbd>${esc(keyLabel(settings.keys[u]))}</kbd>`}${newTag(u)}
      <img alt="" width="26" height="26" src="${unitIcon(u)}">
      <small>${n ? 'free' : price}</small>${n ? `<span class="free">×${n}</span>` : ''}</button>`;
  }).join('');
  // Fever, once an organ during a wave: the bar's last square, glowing while it burns, its time running down round it
  let fever = '';
  if (!tut && !s.attack && feverShown()) {
    const chk = feverCheck(s), F = CONFIG.fever, burning = s.feverT > 0;
    const info = `Fever · −${feverCost(s)} ${levelDef(s).organ.toLowerCase()} health${view.touch ? '' : ` · key ${keyLabel(settings.keys.fever)}`}. For ${F.dur} s every pathogen slows to ${Math.round(F.slow * 100)}% and burns; once an organ.${chk.ok ? '' : ` ${chk.reason}`}`;
    fever = `<button data-act="fever" data-u="fever" class="cellSq feverSq${burning ? ' burning' : ''}${chk.ok ? '' : ' off'}" ${chk.ok ? '' : 'aria-disabled="true"'} data-info="${esc(info)}" aria-label="${esc(info)}">
      ${view.touch ? '' : `<kbd>${esc(keyLabel(settings.keys.fever))}</kbd>`}<span class="feverGlyph" aria-hidden="true">🌡</span><small>${burning ? `${Math.ceil(s.feverT)} s` : s.feverUsed ? 'used' : `−${feverCost(s)}`}</small>${burning ? `<span class="cd" style="--cd:${Math.round((1 - s.feverT / F.dur) * 100)}%"></span>` : ''}</button>`;
  }
  return `${squares}${fever}${abxSquares()}${s.infections ? `<span class="infected" title="White cells infected by hijacker viruses">${s.infections} infected</span>` : ''}`;
}
/** Between waves, what the cells will cost in the wave (they stand by the map only then): some energy is worth keeping. */
function cellPricesHtml(): string {
  const units = UNITS.filter((u) => unitAllowed(s, u) && shown().units.includes(u));
  if (!units.length) return '';
  return `<div class="cellPrices"><span>Cells, sent in the wave</span><ul>${units.map((u) => `<li title="${esc(`${unitName(u)}: ${UNIT_BLURB[u]}`)}"><img alt="${esc(unitName(u))}" src="${unitIcon(u)}" width="26" height="26">${newTag(u)}${s.stock[u] ? 'free' : unitPrice(s, u)}</li>`).join('')}</ul></div>`;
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
    openLab(ok ? DEPT_OF[at!] : 'hall', ok ? at : undefined);
  }
  if (a?.dataset.act === 'endlessBoard') openMenu({ page: 'endless' });
  if (a?.dataset.act === 'nextStage') nextStage();
  if (a?.dataset.act === 'stageAgain') stageAgain();
  if (a?.dataset.act === 'shareOrgan') shareOrgan();
  if (a?.dataset.act === 'shareOrganImage') shareOrgan(true);
  if (a?.dataset.act === 'endlessStart') playEndless(true);
  if (a?.dataset.act === 'atlasPage') openMenu({ page: 'atlasOrgan', level: s.level });
  // back to the title screen: the main menu on its own, the finished game out of sight behind it
  if (a?.dataset.act === 'mainMenu') toTitle();
  if (a?.dataset.act === 'menu') openMenu();
});
$('btnMenu').addEventListener('click', () => { if (watching) { const byPlate = !watching.path; stopWatching(); if (byPlate) openMenu(); } else if (menuPage) closeMenu(); else openMenu(); });
// Infect a Friend: the name a link is signed with, kept as it is typed (the link waiting to be sent follows it)
menuEl.addEventListener('input', (e) => {
  const el = e.target as HTMLInputElement;
  if (el.id !== 'infectName') return;
  infectSave = { ...infectSave, name: cleanName(el.value) }; saveInfect();
  const box = menuEl.querySelector('#infectText') as HTMLTextAreaElement | null;
  if (box && infectReady) box.value = infectText();
});
menuEl.addEventListener('change', (e) => {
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
let shadeDown = false;
menuEl.addEventListener('pointerdown', (e) => { shadeDown = e.target === menuEl; });
menuEl.addEventListener('click', (e) => {
  // a press on the shade round a page steps back, as Escape does (not the end of a drag begun on the page)
  if (e.target === menuEl && shadeDown) { stepBack(); return; }
  const el = (e.target as HTMLElement).closest('[data-menu]') as HTMLButtonElement | null;
  if (!el || el.disabled) return;
  const a = el.dataset.menu;
  if (practice && a && !PRACTICE_KEEPS.has(a)) endPractice(false);
  if (a === 'endPractice') endPractice();
  else if (a === 'sound') { toggleSound(); renderMenu(true); }
  else if (a === 'fullScreen') fillScreen();
  else if (a === 'mainMenu') toTitle();
  else if (a === 'continue') { continueRun();
  } else if (a === 'new') { if (!careerStarted()) openMenu({ page: 'difficulty' }); } // (a career, once begun, is never wiped: organs are restarted instead)
  else if (a === 'newMode') startCareer(el.dataset.mode as Difficulty);
  else if (a === 'stageRestart') { closeMenu(); restartStageNow(); }
  else if (a === 'abandonYes') {
    // "End the run": the run so far goes on the board, as if it had fallen here, and a new one begins from the heart
    closeEndlessRun(); closeMenu(); restart();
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
  else if (a === 'infectDone') infectDone();
  else if (a === 'infectOrgan') infectOrgan(Number(el.dataset.level));
  else if (a === 'infectPaste') openInfection((menuEl.querySelector('#infectIn') as HTMLInputElement | null)?.value ?? '', true);
  else if (a === 'infectDefend') infectDefend();
  else if (a === 'infectRevengeOpen') { if (infectOpened) { infectRevenge = { thread: threadOf(infectOpened) }; infectOpened = null; openMenu({ page: 'infect' }); } }
  else if (a === 'infectShare') { if (infectReady) void shareOut(infectText()); }
  else if (a === 'replays') openMenu({ page: 'replays' });
  else if (a === 'watchReplay') { const r = replays[Number(el.dataset.i)]; if (r) startWatching(r); }
  else if (a === 'saveReplay') { const r = replays[Number(el.dataset.i)]; if (r) downloadReplay(r); }
  else if (a === 'endless') openMenu({ page: 'endless' });
  else if (a === 'playEndless') playEndless();
  else if (a === 'switchEndless') playEndless(true);
  else if (a === 'shop') openLab();
  else if (a === 'labRoom') { const room = el.dataset.room as LabRoom; lab = { room }; seeDept(room); renderLab(`.labTab[data-room="${room}"]`, true); }
  else if (a === 'labPick') { const id = el.dataset.up as UpgradeId; lab = { room: lab.room, pick: id }; renderLab(`.rnode[data-up="${id}"]`); }
  else if (a === 'buy' || a === 'buyYes') labBuy(el.dataset.up as UpgradeId, a === 'buyYes');
  else if (a === 'labReset') { const dept = el.dataset.dept as Dept; if (isResearchDept(dept)) { lab = { room: dept, ...(lab.pick ? { pick: lab.pick } : {}), ask: { kind: 'reset', dept } }; renderLab('.labReset.asking [data-menu="labBack"]'); } }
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
    renderMenu(true);
  }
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
  else if (a === 'level' || a === 'levelMode' || a === 'switchYes') playLevel(Number(el.dataset.level), a === 'switchYes', el.dataset.mode as Difficulty | undefined);
  else if (a === 'back' || a === 'labBack') stepBack();
  else if (a === 'play') openMenu({ page: 'play' });
  else if (a === 'infectHub') openMenu({ page: 'infectHub' });
  else if (a === 'howto') openMenu({ page: 'howto' });
  else if (a === 'stats') openMenu({ page: 'stats' });
  else if (a === 'guide') openMenu({ page: 'guide' });
  else if (a === 'guideEntry') openMenu({ page: 'guideEntry', type: el.dataset.type as PathogenType });
  else if (a === 'atlas') openMenu({ page: 'atlas' });
  else if (a === 'atlasOrgan') openMenu({ page: 'atlasOrgan', level: Number(el.dataset.level) });
  else if (a === 'settings') openMenu({ page: 'settings' });
  else if (a === 'bindKey') { keyWaiting = el.dataset.action as KeyAction; renderMenu(true); }
  else if (a === 'resetKeys') { settings = { ...settings, keys: { ...DEFAULT_KEYS } }; saveSettings(settings); keyWaiting = null; renderMenu(true); toast('Keys back to how they started.'); }
  else if (a === 'set') {
    const k = el.dataset.key as keyof Settings, v = el.dataset.value!;
    settings = { ...settings, [k]: v }; saveSettings(settings); applySettings(settings); renderMenu(true);
    if (k === 'graphics' || k === 'text') resize();
  }
  else if (a === 'eventKind') {
    const k = el.dataset.kind as EventKind, off = settings.eventsOff.includes(k);
    settings = { ...settings, eventsOff: off ? settings.eventsOff.filter((x) => x !== k) : [...settings.eventsOff, k] }; saveSettings(settings); applySettings(settings); renderMenu(true);
  }
  else if (a === 'backup') openMenu({ page: 'backup' });
  else if (a === 'telemetry') { clearAsked = false; openMenu({ page: 'telemetry' }); }
  else if (a === 'feedbackPage') { fbDraft = ''; openMenu({ page: 'feedback' }); }
  else if (a === 'fbRate') { fbDraft = (document.getElementById('fbText') as HTMLTextAreaElement | null)?.value ?? fbDraft; openMenu({ page: 'feedback', rating: el.dataset.rating as Rating }); }
  else if (a === 'fbSave' && menuPage?.page === 'feedback' && menuPage.rating) {
    // (the player's own words, kept even with recording off: they chose to give them)
    const text = (document.getElementById('fbText') as HTMLTextAreaElement | null)?.value ?? '';
    const f = { date: today(), rating: menuPage.rating, text, organs: career.cleared.filter(Boolean).length };
    telemetry.feedback = addFeedback(telemetry.feedback ?? [], f);
    saveTelemetry(store, telemetry); fbDraft = ''; // (saved even with recording off)
    openMenu({ page: 'feedback', sent: feedbackMessage(f, { build: VERSION, touch: view.touch }) }); copyFeedback();
  }
  else if (a === 'fbCopy') copyFeedback();
  else if (a === 'copyTelemetry') {
    const t = menuEl.querySelector<HTMLTextAreaElement>('#telemetryText')!;
    t.select();
    navigator.clipboard?.writeText(t.value).then(() => toast('Play data copied.'), () => toast('Select the text and copy it.')) ?? toast('Select the text and copy it.');
  }
  else if (a === 'clearTelemetry') {
    if (!clearAsked) { clearAsked = true; renderMenu(true); }
    else { clearAsked = false; telemetry = freshTelemetry(); saveTelemetry(store, telemetry); toast('Play data cleared.'); renderMenu(true); }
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
  else if (a === 'close') { closeMenu(); backOnPlate(); } // (as Back and Escape do)
  else if (a === 'restartOrgan') askRestart();
  else if (a === 'retryWave') { closeMenu(); retryWave(); }
  else if (a === 'giveUp') { closeMenu(); replan(); }
  else if (a === 'tutorial') startLessons();
  else if (a === 'lessonAgain') { closeMenu(); if (tut) beginLesson(tut.lesson); }
  else if (a === 'patientPick' && menuPage?.page === 'patient') {
    const level = menuPage.level;
    if (choosePatient(career, el.dataset.id as PatientId)) { saveNow(); playLevel(level, true); toast(`Your patient: ${PATIENTS[career.patient!].name.toLowerCase()}. ${PATIENTS[career.patient!].text}`); }
  }
  else if (a === 'endRunYes') { const lost = endRun(career); unlocked = unlockedCount(career); saveNow(); playLevel(lastCheckpoint, true); toast(`Your run is over: back to the ${organWord(lastCheckpoint)}, your checkpoint${lost ? ` (−${lost} gold)` : ''}.`); }
  else if (a === 'switchDaily') startDaily(true);
  else if (a === 'daily') openMenu({ page: 'daily' });
  else if (a === 'playDaily') startDaily();
});

/** The first start: a fresh career on the chosen difficulty. Never once a career has begun (its gold, upgrades and
 *  cleared organs are kept for good; a player restarts an organ instead). */
function startCareer(mode: Difficulty = 'normal') {
  if (careerStarted()) { closeMenu(); return; }
  // (what the tutorial taught is the player's, not a career's: it is kept)
  const { tutorialSeen: seen, tutorialDone, tutorialAt } = career; career = { ...freshCareer(), tutorialSeen: seen, tutorialDone, tutorialAt }; career.difficulty = mode; unlocked = unlockedCount(career);
  offerPatients(career, true); saveNow(); // the first patient: the healthy adult among them
  if (!seen) { // a brand-new player starts on the healthy adult, without a choice they can't weigh yet: harder patients are offered when a run ends
    career.tutorialSeen = true; choosePatient(career, 'adult'); saveNow(); playLevel(0, true);
    toast(`A new career on ${CONFIG.difficulty[mode].name.toLowerCase()}. Your patient: a healthy adult.`);
    return;
  }
  toast(`A new career on ${CONFIG.difficulty[mode].name.toLowerCase()}: choose your patient.`);
  openMenu({ page: 'patient', level: 0 });
}
$('btnPause').addEventListener('click', togglePause);
/** What nobody can see waits, rather than carry on: a wave or a replay, while another tab, a phone call or the notice to
 *  turn the phone sideways is over it. */
const waitUnseen = () => {
  if (watching) watching.paused = true;
  else if (!menuPage && s.phase === 'combat' && !s.paused) { s.paused = true; lastSig = ''; }
};
whenUpright(waitUnseen);
// (there is no sound from a tab nobody is looking at: it comes back with the page)
document.addEventListener('visibilitychange', () => {
  setAudioHidden(document.hidden);
  if (!document.hidden) return;
  saveTelemetryNow(); waitUnseen();
});
// phones: zoom the map to twice its size inside its frame, and swipe to move around it (remembered)
const mapScroll = $('mapScroll'), btnZoom = $('btnZoom');
function setZoom(on: boolean) {
  mapScroll.classList.toggle('zoomed', on); btnZoom.setAttribute('aria-pressed', String(on)); btnZoom.textContent = on ? 'Zoom out' : 'Zoom';
  keepText('dth-zoom', on ? 'on' : 'off');
  // centre on the organ
  if (on) requestAnimationFrame(() => mapScroll.scrollTo({ left: (map.HEART.x / W) * canvas.clientWidth - mapScroll.clientWidth / 2, top: (map.HEART.y / H) * canvas.clientHeight - mapScroll.clientHeight / 2 }));
  closeSite();
}
btnZoom.addEventListener('click', () => setZoom(!mapScroll.classList.contains('zoomed')));
if (keptText('dth-zoom') === 'on' && matchMedia('(max-width: 760px)').matches) setZoom(true);
$('btnSpeed').addEventListener('click', faster);
setUpLandscape($<HTMLButtonElement>('btnLandscape'));
keepInPlace();
const awake = stayAwake(navigator);
const toggleSound = () => { unlockAudio(); setMuted(!isMuted()); toast(isMuted() ? 'Sound off.' : 'Sound on.'); };
$('btnSound').addEventListener('click', toggleSound);
// a top-bar button gives up the focus once clicked: left focused, Enter or Space would press it again (and Enter starts a wave)
document.querySelector('.hud-buttons')!.addEventListener('click', (e) => (e.target as HTMLElement).closest('button')?.blur());
// browsers only allow sound after the player has touched the page
soundOnTouch(window);
/** Restart, from the menu. In an endless run it begins the stage in play again and the run goes on; with a run worth
 *  asking about it asks first (gameMenu.ts `stageRestartHtml`: what it costs, and ending the run as a choice of its own). */
function askRestart() {
  if (!s.endless || !playing(s)) { closeMenu(); restart(); return; }
  if (s.stage > 1 || runInProgress()) openMenu({ page: 'abandon' }); else { closeMenu(); restartStageNow(); }
}
/** The live panel's "Next move" by what it suggests (not its counts), so the card changes when the suggestion does. */
const nextMoveKey = (g: State) => { const nx = nextMove(g); return nx ? ('ability' in nx ? nx.ability : `${nx.squad}:${nx.vessel}`) : ''; };
/** Settings: the action waiting for its new key (the next key pressed is assigned to it). */
let keyWaiting: KeyAction | null = null;
window.addEventListener('keydown', (e) => {
  const tag = (e.target as HTMLElement).tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA') {
    // (Escape leaves a field that is being written in; the next one steps back. A slider or a box holds no words to lose)
    const words = tag === 'TEXTAREA' || (e.target as HTMLInputElement).type === 'text';
    if (e.key !== 'Escape' || words) { if (e.key === 'Escape') (e.target as HTMLElement).blur(); return; }
  }
  const k = keyName(e), K = settings.keys;
  if (watching && !menuPage) { // (a replay: the game's own keys for pause, speed and sound; Escape leaves it)
    if (e.key === 'Escape') stopWatching(); else if (k === K.pause) { e.preventDefault(); togglePause(); } else if (k === K.speed) faster(); else if (k === K.sound) toggleSound();
    return;
  }
  if (keyWaiting) {
    e.preventDefault();
    if (k !== 'escape') {
      if (!assignable(k)) { toast(`${keyLabel(k)} can't be assigned: the letter row, Q to ], is the vessels'.`); return; }
      settings = { ...settings, keys: bindKey(settings.keys, keyWaiting, k) }; saveSettings(settings);
    }
    keyWaiting = null; renderMenu(true); return;
  }
  const keyed = k.length === 1 && ROUTE_KEYS.includes(k) ? map.VESSEL_IDS[ROUTE_KEYS.indexOf(k)] : undefined;
  if (k === K.sound) { toggleSound(); return; }
  // the arrow keys walk a menu's buttons (not inside a slider, a select or the lab's own tree, which have their own)
  if (menuPage && e.key.startsWith('Arrow') && !e.altKey && !e.ctrlKey && !e.metaKey && tag !== 'SELECT' && !(e.target as HTMLElement).closest?.('.labTree, [role="slider"], [role="tablist"], [role="radiogroup"]')) {
    const all = [...$('menu').querySelectorAll<HTMLElement>('button:not([disabled]), a[href], summary')].filter((b) => b.offsetParent !== null && b.getClientRects().length > 0);
    if (all.length) {
      const at = nextInDirection(all.map((b) => { const r = b.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; }), all.indexOf(document.activeElement as HTMLElement), e.key.slice(5).toLowerCase() as Dir);
      if (at >= 0) { e.preventDefault(); all[at].focus(); all[at].scrollIntoView({ block: 'nearest' }); }
      return;
    }
  }
  if (menuPage) { if (e.key === 'Escape') stepBack(); return; }
  // a cell's key picks it to send (the next vessel clicked, or its key, sends it)
  const unit = (['white', 'neutrophil', 'basophil', 'lymphocyte', 'mast'] as const).find((u) => K[u] === k);
  // attacking: 1 to 4 use the abilities, a vessel's key takes the squads sent next; nothing of the defender's
  if (inAttack()) {
    const n = ['1', '2', '3', '4'].indexOf(e.key);
    if (n >= 0 && !planning()) { useAbilityUi(ABILITY_IDS[n]); return; }
    if (keyed && !planning() && s.phase === 'combat') { aim = map.entryOf(keyed); lastSig = ''; toast(`Squads now go up the ${vesselName(aim).toLowerCase()}.`); return; }
    if (e.key === 'Escape') { if (popover.hidden && view.inspectId == null) menuByKey(); closeSite(); closeInspect(); return; }
    if (k === K.pause && !planning()) { e.preventDefault(); togglePause(); return; }
    if (keyed || unit || k === K.start || k === K.fever || e.key === ' ') { if (e.key === ' ' && tag !== 'BUTTON') e.preventDefault(); return; }
  }
  if (keyed && e.repeat) return; // held: the hold keeps sending (holdTick)
  if (keyed) { if (view.target && s.phase === 'combat') commitTarget(keyed); else choose(keyed); }
  else if (unit && s.phase === 'combat') { if (view.target === unit) cancelTarget(); else startTarget(unit, true); }
  else if (e.key === 'Escape' && view.target) cancelTarget();
  // Esc closes a pathogen's details first, then steps back from the IgG target list, then closes the build menu
  else if (e.key === 'Escape' && view.pick) dropKind(true);
  else if (view.pick && popover.hidden && e.key.startsWith('Arrow')) { e.preventDefault(); stepGhost(e.key.slice(5).toLowerCase() as 'left'); }
  else if (view.pick && view.ghost && popover.hidden && e.key === 'Enter' && !(e.target as HTMLElement).closest?.('#panel [data-act="site"], #placeSlip')) { e.preventDefault(); setDown(view.ghost.site, true); }
  else if (e.key === 'Escape') { if (view.inspectId != null) closeInspect(); else if (view.selectedSite && view.popMode !== 'main') openSite(view.selectedSite, 'main'); else if (!popover.hidden) closeSite(); else menuByKey(); }
  // the details key steps through the pathogens on the map, the one nearest the organ first, showing each one's details
  else if (k === K.inspect && s.phase === 'combat') {
    const on = s.pathogens.filter((p) => p.hp > 0 && p.s > 0).sort((a, b) => b.s / map.VESSELS[b.vessel].length - a.s / map.VESSELS[a.vessel].length);
    if (!on.length) { toast('No pathogens on the map yet.'); return; }
    const i = on.findIndex((p) => p.id === view.inspectId), next = on[(i + 1) % on.length];
    openInspect(next.id);
  }
  else if (k === K.start && !pressesControl(k, tag) && s.phase === 'prep') { e.preventDefault(); startTheWave(); }
  else if (k === K.pause && !((s.phase === 'prep' || (!!tut && manualStep(tut))) && pressesControl(k, tag))) { e.preventDefault(); togglePause(); } // (between waves, and at a lesson's card to read, there is nothing to pause: Space works the button in focus)
  else if (k === K.speed) faster();
  else if (k === K.fever && s.phase === 'combat') raiseFever();
});


// ── Panel, HUD and overlays ─────────────────────────────────────────────────
let lastSig = '';
function signature() {
  const du = s.duel;
  return JSON.stringify([inAttack() ? [s.spawns.length, s.pathogens.length, s.killed, s.heartHp, s.stock.white, aliveCells(s).length, aim, s.stats.atkCombos, nextMoveKey(s)] : 0, du ? [Math.floor(du.infection), ...ABILITY_IDS.map((a) => Math.ceil(du.cd[a] ?? 0)), du.sent, s.phase === 'combat' ? Math.round(pressureOf(s) * 20) : 0, ABILITY_IDS.map((a) => abilityCheck(s, a).ok)] : 0, view.target, s.abxUsed, s.abx ? Math.ceil(s.abx.t) : 0, progress.abxProfile, career.gold, s.stock, s.lymphoLevel, settings.keys, lodgeCost(s), s.feverUsed, Math.ceil(s.feverT), s.stage, s.level, unlocked, s.phase, s.paused, s.wave, s.energy, s.nodes.length, aliveCells(s).length, s.infections, s.offer, s.research, s.challenges, s.phase === 'combat' ? eventHtml() : '']);
}



/** An optional rule: the three research cards on offer after a cleared wave, and what has been chosen on this organ. */
function researchHtml(): string {
  const chosen = s.research ?? [];
  const list = chosen.length ? `<p class="hint small">Research on the ${esc(organWord(s.level))}: ${chosen.map((id) => `<b title="${esc(cardById(id)?.text ?? '')}">${esc(cardById(id)?.name ?? id)}</b>`).join(', ')}.</p>` : '';
  if (!s.offer?.length) return list ? `<section class="card research">${list}</section>` : '';
  return `<section class="card research"><h3>Research · choose one</h3><p class="hint small">Lasts for the rest of this organ. Choose before the next wave starts, or it is gone.</p>
    <div class="cards">${s.offer.map((id) => { const c = cardById(id)!; return `<button data-act="card" data-card="${id}" class="${c.rare ? 'rare' : ''}"><b>${esc(c.name)}</b>${c.rare ? '<em>rare</em>' : ''}<small>${esc(c.text)}</small></button>`; }).join('')}</div>
    <button data-act="card" data-card="" class="skip">None this time</button>${list}</section>`;
}
/** An optional rule: challenges to take on before the first wave, each for a share more of the win's gold. */
function challengesHtml(): string {
  if (!challengeCheck(s).ok) return s.challenges?.length ? `<p class="hint small">Challenges taken on: ${s.challenges.map((c) => `<b>${esc(CHALLENGES[c].name)}</b>`).join(', ')} (+${Math.round(challengeGold(s.challenges) * 100)}% gold on a win).</p>` : '';
  const on = s.challenges ?? [];
  return `<section class="card challenges"><h3>Optional challenges <span class="count">${on.length ? `+${Math.round(challengeGold(on) * 100)}% gold` : 'none'}</span></h3><p class="hint small">Harder rules for this organ, for more of its win gold. Chosen now, before the first wave; they hold until the organ ends.</p>
    <div class="flist">${CHALLENGE_IDS.map((id) => `<button data-act="chall" data-c="${id}" aria-pressed="${on.includes(id)}" class="${on.includes(id) ? 'on' : ''}"><b>${esc(CHALLENGES[id].name)}</b> +${Math.round(CHALLENGES[id].gold * 100)}%<small>${esc(CHALLENGES[id].text)}</small></button>`).join('')}</div></section>`;
}
/** An optional rule: the wave's event, once announced: what, where, and how long. */
function eventHtml(): string {
  const ev = s.event;
  if (!ev || !ev.told) return '';
  const E = EVENTS[ev.kind], where = ev.vessel ? ` · ${esc(vesselName(ev.vessel))}` : '';
  const live = eventOn(s, ev.kind), left = ev.begun ? Math.ceil(ev.at + E.dur - s.waveTime) : Math.ceil(ev.at - s.waveTime);
  if (ev.begun && !live) return '';
  return `<p class="notice ${E.good ? 'good' : 'danger'} event"><b>${esc(E.name)}${where}</b> ${ev.begun ? `now, ${left} s left` : `in ${left} s`}: ${esc(E.text)}.</p>`;
}

/** Infections lodged in the organ, and what they cost at every wave's end. */
function lodgedHtml(): string {
  const rows = (Object.entries(s.lodged) as [PathogenType, number][]).filter(([, n]) => n > 0);
  if (!rows.length) return '';
  return `<p class="notice">Lodged in the ${esc(organWord(s.level))}: ${rows.map(([t, n]) => `${n} <i>${esc(CONFIG.pathogens[t].plural)}</i>`).join(', ')}. They cost <b>${lodgeCost(s)}</b> health at the end of every wave until the organ ends.</p>`;
}

// ── The organ's label: its unique feature and its slight disadvantage, at its start ──
const organTag = document.createElement('div');
organTag.id = 'organTag'; organTag.hidden = true; organTag.setAttribute('role', 'note');
noticesEl.append(organTag);
organTag.addEventListener('click', () => { const line = isLine(organTag); organTag.hidden = true; organTagFor = `${s.level}:${s.stage}:shut`; if (line) openOrgan(); });
let organTagFor = '';
function renderOrganTag() {
  const key = `${s.level}:${s.stage}`, L = levelDef(s);
  // shown through the first build and the first seconds of wave 1; a click puts it away
  const want = gameShown && !menuPage && !tut && s.wave === 1 && (s.phase === 'prep' || (s.phase === 'combat' && s.waveTime < 8)) && organTagFor !== `${key}:shut`;
  if (!want) { setHidden(organTag, true); return; }
  if (organTagFor !== key) {
    organTagFor = key;
    setHtml(organTag, `<b>${esc(L.title)}</b>${s.endless ? ` <small>· stage ${s.stage}</small>` : ''}<span>${esc(L.feature)}</span><small class="needs">${esc(L.handicap.text)}</small>`);
  }
  setHidden(organTag, false);
}

/** What the side panel is about: once that is something else it is read from its top (launched from the foot of its plan, an attack began in the middle). */
let panelIs = '';
function panelFor(about: string) { if (about !== panelIs) { panelIs = about; panel.scrollTop = 0; } }
function renderPanel() {
  panelFor(planning() ? 'plan' : inAttack() ? 'attack' : 'organ');
  if (planning()) { panel.innerHTML = forTouch(planPanelHtml(adraft!, match && match.level === adraft!.level ? match : freshMatch(adraft!.level), outbreakBuild ?? undefined, preview, presetsOpen)); return; }
  if (inAttack()) { morph(panel, forTouch(attackPanelHtml(s, match!, aim) + (duelVs ? `<p class="vs small">Your challenger's result: <b>${esc(duelVs)}</b></p>` : ''))); return; }
  const L = levelDef(s);
  const duel = inDefend() ? defendCardHtml(s, defend!.outbreak, defend!.building, inInfectDefence() ? infectDefence!.thread : undefined) : '', first = inDefend() && defend!.building; // (a defence built to be shared: sharing it comes first)
  let h = '';
  if (s.phase === 'prep') {
    const c = canStartWave(s);
    // (a few good places, for the keyboard: a node may stand anywhere along a wall; in a lesson, the ringed place alone)
    const empties = map.SITES.filter((x) => roomCheck(s, x.id).ok && (!tut || x.id === lessonOf(tut).build?.site));
    // Start wave first, where it is seen without scrolling; then what comes, what stands in its way, and what to build
    // (the wave's number is in the top bar and on the button, its name on its own card: here only what those don't say)
    const more = [s.endless ? `Stage ${s.stage}` : '', triesCount() ? `<b>${triesText()}</b>` : '', assisted() ? '<b class="assistTag">with help</b>' : ''].filter(Boolean).join(' · ');
    h = `${first ? duel : ''}<div class="start top"><button data-act="start" class="primary" ${c.ok ? '' : `disabled title="${esc(c.reason)}"`}>Start wave ${s.wave}</button>${more ? `<span class="hint small">${more}</span>` : ''}</div>
      ${first ? '' : duel}
      <div id="waveCard">${waveCard()}</div>
      ${lodgedHtml()}
      ${s.attack ? '' : challengesHtml()}
      ${researchHtml()}
      ${adaptHtml()}
      ${(() => { const sp = !s.endless && !s.daily ? s.perks.sepsis?.[levelDef(s).id] ?? 0 : 0; return sp ? `<p class="notice danger">Infection has spread here from neighbouring organs: its pathogens are <b>${Math.round(sp * 100)}% tougher</b>. Clearing it cures it.</p>` : ''; })()}
      ${(() => { const bare = tut ? [] : unguarded(s); return bare.length ? `<p class="notice danger">Nothing guards the ${bare.map((v) => esc(vesselName(v).toLowerCase())).join(' or the ')}, and the next wave comes up ${bare.length === 1 ? 'it' : 'them'}: place a node there (its tag is red).</p>` : ''; })()}
      ${overloadHtml()}
      ${s.message ? `<p class="notice">${esc(s.message)}</p>` : ''}
      <section class="card nodesCard">${kindsHtml(kindRows(), view.pick ?? null, nodeIcon)}
        ${cellPricesHtml()}
        ${empties.length ? `<details class="byList"${byListOpen ? ' open' : ''} data-v="byList"><summary>Choose a place from a list</summary><div class="flist">${empties.map((x) => `<button data-act="site" data-site="${x.id}">${esc(vesselName(x.vessel))} · ${map.siteLabel(x)}</button>`).join('')}</div></details>` : ''}
      </section>
      ${abxHtml()}
      ${lastWaveHtml(s.waveLog, { entries: map.ENTRY_IDS, vessel: (v) => map.entryDef(v).name, kind: (k, n) => (n === 1 ? CONFIG.pathogens[k].name : CONFIG.pathogens[k].plural), hidden: s.wave > 1 && waveHidden(s, s.wave - 1) })}`;
  } else if (s.phase === 'combat') {
    h = `${duel}${targetHtml()}<div id="waveCard">${waveCard()}</div>${lodgedHtml()}
      ${eventHtml()}
      ${resistLine()}`;
  } // (at the end the panel is empty, and goes: the end card has the result and every way on)
  // the foot: the organ's own page, with its feature, its seals and how this game stands on them
  const foot = s.phase === 'prep' && !tut ? `<button data-act="atlasPage" class="organBtn">${esc(L.title)}${s.endless || s.attack ? '' : `<small>${sealCount(progress, s.level)} of 3 seals</small>`}</button>` : '';
  morph(panel, forTouch(h + foot));
  { const card = document.getElementById('waveCard'); if (card) forgetHtml(card); } // (written here as well as by renderWaveCard)
  const bar = cellBarHtml(); setHtml(cellSqs, bar); setHidden(cellBar, !bar || !railShows(s.phase)); showCellInfo();
}

/** The kinds of node to build from, each at the price the ring asks for it. */
const kindRows = (): KindRow[] => shown().nodes.map((t) => { const cost = nodeCost(s, t); return { type: t, name: nodeClass(t), title: nodeTitle(t, 1), cost, blurb: CONFIG.nodes[t].blurb, fresh: shown().fresh.has(t), why: cost > s.energy ? `Costs ${cost} energy: you have ${s.energy}.` : '' }; });
let byListOpen = false;
/** The next wave vessel by vessel, while any is inflamed: what was due, what its state adds, what comes (src/placeInfo.ts). */
const overloadHtml = (): string => (s.attack && !s.plan ? '' : forecastHtml(forecast(s)));
/** How much of a vessel a pair covers (src/pairs.ts), worked out once for each set of nodes: the card asks every frame. */
let coverOf = { key: '', seen: new Map<string, 'all' | 'part' | 'none'>() };
function pairCovers(id: ComboId, v: VesselId) {
  const live = s.nodes.filter((n) => !broken(n)), key = `${s.level}|${s.stage}|${live.map((n) => `${n.type}${n.level ?? 1}${n.site}`).join()}`;
  if (coverOf.key !== key) coverOf = { key, seen: new Map() };
  const at = `${id}|${v}`; let c = coverOf.seen.get(at);
  if (!c) coverOf.seen.set(at, (c = pairCover(s, id, v, live)));
  return c;
}
/** Each working node under every vessel it guards: its own, and any other it reaches a good stretch of. */
const nodesByVessel = () => s.nodes.filter((n) => !broken(n)).flatMap((n) => { const q = siteById(n.site), own = map.entryOf(q.vessel), got = reached(q, nodeRange(s, n)); return map.ENTRY_IDS.filter((e) => e === own || (got[e] ?? 0) >= 60).map((entry) => ({ type: n.type, entry })); });
/** The combinations this build can set off now (for the first-hour tip). */
function readyCombos() {
  const known = shown(), cells = UNITS.filter((u) => unitAllowed(s, u) && known.units.includes(u));
  return comboStatus(nodesByVessel(), cells, known.nodes, {}, pairCovers).filter((c) => c.ready);
}
/** The wave card at the head of the panel (src/wavePanel.ts): its own slot, refreshed every frame but rewritten only
 *  when what it shows changes. Its fold stays as the player left it. */
let combosOpen = false;
let comingKey = '', comingList: Spawn[] = [];
/** What is coming: the next wave between waves (its spawns, worked out once a wave), what is still to arrive in one. */
function comingSpawns(): Spawn[] {
  if (s.phase === 'combat') return s.spawns;
  if (s.phase !== 'prep' || s.wave > totalWaves(s) || (s.attack && !s.plan)) return [];
  const key = `${s.level}:${s.wave}:${s.stage}:${s.vary}:${s.perks.mode}:${s.plan ? JSON.stringify(s.plan) : ''}:${Object.values(countsOf(s)).join()}`;
  if (key !== comingKey) { comingKey = key; comingList = overloaded(s.plan ?? waveSpawns(s.wave, s.level, s.stage, s.perks.mode, s.vary), countsOf(s), s.overCarry).spawns; } // (with what an overloaded vessel brings on top)
  return comingList;
}
/** The top bar's wave: its track to the boss, and the next wave's (or this wave's still to come) commonest pathogens. */
let hudOrganLevel = -1;
/** Which layout this window has (src/panelState.ts; style.css, "The game shell"): the full window, the same on a phone
 *  held sideways with everything in one column, or the parts one under another in a tall, narrow window. */
let layout: LayoutKind = layoutFor(window.innerWidth, window.innerHeight);
const inShell = () => layout !== 'stacked';
/** The side panel's setting (src/panelState.ts). Kept. */
let panelMode: PanelMode = 'auto';
{ const v = keptText('dth-panel'); panelMode = v === 'slim' ? 'slim' : v === 'pinned' ? 'pinned' : 'auto'; }
/** Opened by hand for now: during a wave it stays until the wave ends, on a phone until it is closed or a wave starts. */
let panelPeek = false, panelPhase = '';
/** Whether the panel must show whatever the player chose: an attack's plan and Launch, a replay's controls, and (where
 *  there is room beside the map) the buttons the tutorial points at live in it. */
const panelForced = () => (!!watching && !playbackOver(watching.p)) || (document.body.classList.contains('attacking') && s.phase !== 'victory' && s.phase !== 'defeat') || (!!tut && layout === 'shell' && s.phase === 'prep');
const panelOpen = () => panelShows({ layout, phase: s.phase, mode: panelMode, peek: panelPeek, forced: panelForced() });
let panelSig = '';
/** Bring the page's classes and the panel's buttons in line with the panel's state (every frame: the state follows
 *  the game's phase). */
function syncPanel() {
  if (panelPhase !== s.phase) { panelPhase = s.phase; panelPeek = false; }
  const shell = inShell(), open = panelOpen(), sig = `${layout}|${open}|${panelMode}|${panelForced()}|${s.phase}`;
  if (sig === panelSig) return;
  panelSig = sig;
  document.body.classList.toggle('panel-open', shell && open);
  document.body.classList.toggle('panel-forced', shell && panelForced());
  const folded = !open, ended = s.phase === 'victory' || s.phase === 'defeat';
  const b = $('btnPanel'), pin = $('btnPin') as HTMLButtonElement;
  b.textContent = layout === 'compact' ? (folded ? 'The wave' : 'Close') : folded ? '◂ Panel' : 'Panel ▸';
  b.title = folded ? 'Show the side panel' : 'Hide the side panel: the map takes its room';
  b.setAttribute('aria-pressed', String(folded));
  (b as HTMLButtonElement).hidden = panelForced() || ended;
  pin.hidden = layout !== 'shell' || !open || panelForced();
  pin.setAttribute('aria-pressed', String(panelMode === 'pinned'));
  pin.title = panelMode === 'pinned' ? 'Pinned: the panel stays open during waves. Click to let it fold away when a wave starts.' : 'Pin the panel open: it stays during waves instead of folding away';
}
const applyPanel = () => { panelSig = ''; syncPanel(); };
const savePanel = () => { keepText('dth-panel', panelMode === 'auto' ? 'full' : panelMode); };
$('btnPanel').addEventListener('click', () => {
  if (layout === 'compact') panelPeek = !panelPeek;
  else if (panelOpen()) { if (s.phase === 'combat') { panelPeek = false; if (panelMode === 'pinned') panelMode = 'auto'; } else panelMode = 'slim'; }
  else if (s.phase === 'combat') panelPeek = true;
  else panelMode = 'auto';
  savePanel(); applyPanel();
});
$('btnPin').addEventListener('click', () => { panelMode = panelMode === 'pinned' ? 'auto' : 'pinned'; savePanel(); applyPanel(); });
/** The notes and the boss's bar in the full-window layout: they lie over the map, so each takes the place along the
 *  map's edges that covers least of the play (a vessel's mouth, a site), worked out when the organ, the window or
 *  the note's size changes, and kept unless another place is clearly better. */
let noteSig = '', noteSpot: Spot | null = null, bossSpot: Spot | null = null, tipSpot: Spot | null = null;
/** The pause plate stands under the boss's bar, where there is one. */
const lowerPlate = (h: number) => document.body.style.setProperty('--boss-room', `${h ? h + 6 : 0}px`);
function placeNotices() {
  const bossEl = $('bossBar');
  // (told to the style sheet as classes: a rule that asks what the page holds is asked again at every change on it)
  document.body.classList.toggle('card-open', !popover.hidden || !inspectEl.hidden || !bossCard.hidden); document.body.classList.toggle('boss-up', !bossEl.hidden);
  if (!inShell()) { if (noteSig) { lowerPlate(0); noteSig = ''; noteSpot = bossSpot = tipSpot = null; for (const el of [noticesEl, bossEl, tipEl]) el.style.left = el.style.top = ''; tipEl.style.bottom = ''; } return; }
  if (layout === 'compact') {
    // (the boss's bar at the top, in the middle of the map; the rest one by one)
    if (noteSig) { noteSig = ''; noteSpot = tipSpot = null; noticesEl.style.left = noticesEl.style.top = tipEl.style.bottom = ''; }
    const a = vp.safe(), bossH = bossEl.hidden ? 0 : bossEl.offsetHeight; lowerPlate(bossH);
    if (bossH) { setStyle(bossEl, 'left', `${Math.round(Math.max(a.x + 4, a.x + (a.w - bossEl.offsetWidth) / 2))}px`); setStyle(bossEl, 'top', '4px'); }
    placeOnPhone([coachEl].filter((el) => !el.hidden && el.offsetWidth > 0).map((el) => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, r: r.width / 2 + 6, ry: r.height / 2 + 6 }; }));
    return;
  }
  phoneNotes.clear();
  const w = noticesEl.offsetWidth, h = Math.max(72, Math.ceil(noticesEl.offsetHeight / 24) * 24), bw = vp.bw, bh = vp.bh, ins = vp.insets;
  const bossW = bossEl.hidden ? 0 : bossEl.offsetWidth, bossH = bossEl.hidden ? 0 : bossEl.offsetHeight;
  // a tip floating over the map (not one moved into a result or pause card, or lying over the open panel's foot)
  const tipOn = !tipEl.hidden && !tipEl.classList.contains('onPanel') && tipEl.offsetWidth > 0, tipW = tipOn ? tipEl.offsetWidth : 0, tipH = tipOn ? tipEl.offsetHeight : 0;
  // (the other things that lie over the map: Start wave, the panel's tab and pin, the tutorial's callout, a wave's card or a combination's)
  const c0 = canvas.getBoundingClientRect();
  const others = [$('fieldStart'), $('btnPanel'), $('btnPin'), coachEl, $('waveSummary'), $('discovery')].filter((el) => el && el.isConnected && !el.hidden && el.offsetWidth > 0).map((el) => { const r = el.getBoundingClientRect(); return { x: r.left - c0.left + r.width / 2, y: r.top - c0.top + r.height / 2, r: r.width / 2 + 8, ry: r.height / 2 + 8 }; });
  // (the wave's title, where it comes to rest: it slides in, and is centred on its left edge)
  const title = $('waveBanner'); if (!title.hidden && title.offsetWidth) others.push({ x: title.offsetLeft, y: title.offsetTop + title.offsetHeight / 2, r: title.offsetWidth / 2 + 8, ry: title.offsetHeight / 2 + 8 });
  // (the tags of bosses about to come: like a site, so a note leaves one alone where it hides no more elsewhere)
  const tags = bossTags(s).map((b) => mapBox(vp.to, b));
  const sig = `${s.level}|${map.VESSEL_IDS.length}|${bw}|${bh}|${ins.top}|${ins.bottom}|${ins.right}|${w}|${h}|${bossW}|${bossH}|${tipW}|${tipH}|${[...others, ...tags].map((b) => `${Math.round(b.x)},${Math.round(b.y)},${Math.round(b.r)},${Math.round(b.ry)}`).join(';')}`;
  if (sig === noteSig) return;
  noteSig = sig; lowerPlate(bossH);
  // (a card covers bare vessel, or a site, long before it covers another card)
  const heavy = (bs: Circle[]) => bs.map((b) => ({ ...b, weight: 40 }));
  const play = playCircles(vp.to, organRing()), boxes = [...others], x0 = 8, x1 = bw - ins.right - 8, y0 = ins.top + 2, y1 = bh - ins.bottom - 6;
  // a tip takes clicks, so it keeps off the sites: at the map's foot on the left as it always was, unless it covers
  // less up either side
  if (tipOn) {
    tipSpot = pickSpot(edgeSpots(tipW, tipH, { x0: 10, x1: x1 - 2, y0, y1: bh - ins.bottom - 10 }, [1, 0.55, 0.12]), tipW, tipH, [...play, ...heavy(others)], tipSpot);
    const op = (tipEl.offsetParent as HTMLElement | null)?.getBoundingClientRect() ?? c0;
    tipEl.style.left = `${Math.round(tipSpot.left + c0.left - op.left)}px`; tipEl.style.top = `${Math.round(tipSpot.top + c0.top - op.top)}px`; tipEl.style.bottom = 'auto';
    boxes.push({ x: tipSpot.left + tipW / 2, y: tipSpot.top + tipH / 2, r: tipW / 2 + 8, ry: tipH / 2 + 8 });
  } else if (tipSpot || (tipEl.style.top && !tipEl.classList.contains('onPanel'))) { tipSpot = null; tipEl.style.left = tipEl.style.top = tipEl.style.bottom = ''; }
  if (!w) { noteSig = ''; return; }
  const keep = [...play, ...tags, ...heavy(boxes)];
  // the boss's bar: docked under the top bar, in the middle
  if (bossW) {
    // (under the top bar, in the room the view keeps for it: never over the map's play)
    bossSpot = { left: Math.round(Math.max(x0, (x0 + x1 - bossW) / 2)), top: Math.round($('hud').getBoundingClientRect().bottom - c0.top + 4) };
    bossEl.style.left = `${bossSpot.left}px`; bossEl.style.top = `${bossSpot.top}px`;
  }
  // the notes: down either side
  // (close under the boss's bar where there is one)
  noteSpot = pickSpot(edgeSpots(w, h, { x0, x1, y0: bossW ? Math.min(y0, bossSpot!.top + bossH + 4) : y0, y1 }, [0, 0.3, 0.6, 0.9]), w, h, keep, noteSpot);
  noticesEl.style.left = `${noteSpot.left}px`; noticesEl.style.top = `${noteSpot.top}px`;
}
/** On a phone each note has a place of its own, clear of the sites, the vessels' mouths and the tags, as one line where
 *  there is no room for all of its words (src/phoneNotes.ts): what the line opens is in "The wave" (the advice), in the
 *  organ's card (its label), or the note itself. In a wave, a tip and a wave's end are always a line at first. */
const phoneNotes = createPhoneNotes([
  { el: cellInfo, forms: (open) => (open ? ['', 'wide', 'narrow'] : ['', 'wide', 'narrow', 'brief']), must: true, offCourse: true },
  { el: tipEl, forms: (open) => (open ? ['wide', '', 'narrow'] : s.phase === 'combat' ? ['brief', 'tiny'] : ['wide', '', 'narrow', 'brief', 'tiny']), must: true, overQuiet: true },
  { el: $('waveSummary'), forms: (open) => (open ? ['', 'wide'] : ['brief']), must: true },
  { el: $('discovery'), forms: () => ['', 'brief'] },
  { el: $('waveBanner'), forms: () => [''] },
  { el: $('waveHint'), forms: () => ['', 'narrow', 'brief'] },
  { el: organTag, forms: () => ['', 'narrow', 'brief'] },
  { el: toastEl, forms: () => ['', 'wide', 'narrow'], must: true },
]);
const isLine = (el: HTMLElement) => el.classList.contains('brief') || el.classList.contains('tiny');
/** A press on a note that is a line for now: it gets all its words. False: it had them. */
function openNote(el: HTMLElement): boolean {
  if (layout !== 'compact' || !isLine(el)) return false;
  phoneNotes.open(el); placeNotices(); return true;
}
cellInfo.addEventListener('click', () => { openNote(cellInfo); });
$('waveHint').addEventListener('click', () => { if (isLine($('waveHint')) && !panelOpen()) $('btnPanel').click(); }, { capture: true });
/** The wave whose advice the player has seen no more than a line of ("The wave" is marked until it is opened). */
let adviceLeft = '';
function placeOnPhone(others: Circle[]) {
  const i = vp.insets, tags = [...bossTags(s), ...waveTags(s)].map((b) => mapBox(vp.to, b)), own = `${s.level}:${s.stage}:${s.wave}`;
  const at = (bs: Circle[]) => bs.map((b) => [b.x, b.y, b.r, b.ry ?? 0].map(Math.round).join()).join(';');
  phoneNotes.place(`${own}|${s.phase}|${map.VESSEL_IDS.length}|${vp.bw}|${vp.bh}|${i.top}|${i.right}|${i.left}|${settings.text}|${s.nodes.map((n) => n.site).join()}|${at(tags)}|${at(others)}`, () => {
    const a = vp.safe(), area = { ...a, h: a.h - Math.max(0, windowEdge('bottom') - i.bottom) }, c = canvas.getBoundingClientRect();
    // (which vessels stay quiet is told only where the coming wave is)
    const busy = s.phase === 'prep' && !waveHidden(s) ? new Set(comingSpawns().map((x) => map.entryOf(x.vessel))) : null, live = (v: VesselId) => !busy?.size || busy.has(map.entryOf(v));
    const spots = (on: boolean) => s.nodes.map((n) => siteById(n.site)).filter((x) => live(x.vessel) === on).map((x) => ({ ...frameToScreen(vp.to, x.x, x.y), r: 19 }));
    return { area, x: c.left, y: c.top, soft: playCircles(vp.to, organRing()), course: courses(vp.to), quiet: spots(false), hard: [...spots(true), ...entrances(vp.to, area), ...tags, ...others.map((b) => ({ ...b, weight: 5 }))], cards: others };
  });
  if (!$('waveHint').hidden && phoneNotes.formOf($('waveHint')) !== '' && phoneNotes.formOf($('waveHint')) !== 'narrow') adviceLeft = own;
  if (adviceLeft && (panelOpen() || adviceLeft !== own || s.phase !== 'prep')) adviceLeft = '';
  $('btnPanel').classList.toggle('badge', !!adviceLeft);
}
/** Bring the page's layout in line with the window's size. */
function applyLayout() {
  layout = layoutFor(window.innerWidth, window.innerHeight);
  for (const el of [document.documentElement, document.body]) el.classList.toggle('shell', inShell());
  document.body.classList.toggle('compact', layout === 'compact');
  fitHud(); applyPanel(); syncReach();
}
window.addEventListener('resize', () => { if (layout !== layoutFor(window.innerWidth, window.innerHeight)) applyLayout(); });
applyLayout();
$('fieldStart').addEventListener('click', startTheWave);
/** Start wave on the map, while the panel (with its own) is folded away. */
function renderFieldStart() {
  const b = $('fieldStart') as HTMLButtonElement;
  const on = gameShown && !watching && !inAttack() && !planning() && s.phase === 'prep' && (layout === 'compact' || !panelOpen());
  setHidden(b, !on);
  if (on) { const c = canStartWave(s); setText(b, `Start wave ${s.wave}`); setAttr(b, 'title', c.reason); b.disabled = !c.ok; }
}
function renderHudWave() {
  if (hudOrganLevel !== s.level) { hudOrganLevel = s.level; $('hudOrgan').style.backgroundImage = `url(${organPic(s.level)})`; }
  const total = totalWaves(s), done = Math.min(total, s.wave - 1 + (s.phase === 'combat' ? 0.5 : 0) + (s.phase === 'victory' ? 1 : 0));
  setStyle($('waveFill'), 'width', `${Math.max(0, Math.min(100, (done / total) * 100))}%`);
  setHidden($('bossMark'), !!s.endless || !!s.attack || !!s.lesson);
  setHtml($('threats'), comingOnBar({ phase: s.phase, layout, panel: panelOpen() }) && !waveHidden(s) && !s.attack && !watching ? threatIcons(4, 20) : '');
}
/** The coming wave's pathogens as icons, a boss first, then the most numerous. */
function threatIcons(max: number, size: number): string {
  const n = new Map<PathogenType, number>();
  for (const sp of comingSpawns()) n.set(sp.type, (n.get(sp.type) ?? 0) + 1);
  return [...n].sort((a, b) => Number(isBoss(b[0])) - Number(isBoss(a[0])) || b[1] - a[1]).slice(0, max)
    .map(([t, k]) => `<span class="th${isBoss(t) ? ' boss' : ''}" title="${esc(`${k} × ${CONFIG.pathogens[t].plural ?? CONFIG.pathogens[t].name}`)}">${icon(t, size)}${k > 1 ? `×${k}` : ''}</span>`).join('');
}
function waveCard(): string {
  if (inAttack() || planning() || (s.phase !== 'prep' && s.phase !== 'combat')) return '';
  const spawns = comingSpawns(), hide = waveHidden(s), up = new Map(routesOf(spawns).map((r) => [r.type, upWords(r, s.level)])), def = wave(s);
  const set = s.phase === 'prep' && inDefend() ? defend!.outbreak : null, head = set && outbreakHead(set, inInfectDefence() ? infectDefence!.thread : undefined); // (an outbreak somebody drew up says whose it is, and when each of its groups comes)
  const all = roster(spawns, s.phase === 'combat').map((a) => ({ ...a, up: up.get(a.type), ...(set ? { when: outbreakWhen(set, a.type) } : {}) }));
  const known = shown(), cells = UNITS.filter((u) => unitAllowed(s, u) && known.units.includes(u));
  const nodes = nodesByVessel();
  return waveCardHtml({
    title: s.attack ? head?.title ?? '' : def.title.replace(/^Stage \d+: /, ''), hint: head?.hint ?? (s.attack || tut ? '' : forTouch(def.hint ?? '')), inWave: s.phase === 'combat',
    coming: hide ? null : all, bosses: s.attack ? [] : all.filter((a) => a.boss), comingCount: spawns.length,
    combos: comboStatus(nodes, cells, known.nodes, s.stats.combos ?? {}, pairCovers), combosOpen, capsules: s.plan ? [] : [...new Set(spawns.filter((x) => x.capsule).map((x) => map.entryOf(x.vessel)))], vesselName, nodes: known.nodes,
    pic: (t, boss) => icon(t, boss ? 34 : 26), bossNote, borrow: (b) => (hasTarget(s, b as BacteriumType) ? 0 : CONFIG.borrowTargetEnergy), nodePic: (n) => `<img alt="" src="${nodeIcon(n)}" width="27" height="21">`,
  });
}
/** What a boss does, for its row: its own words, how it comes in the last wave, and what it does at half health. */
function bossNote(t: PathogenType): string {
  const st = CONFIG.pathogens[t];
  return `${st.blurb ?? ''}${s.wave === totalWaves(s) ? ' It comes up every vessel, one after another.' : ''}${st.phase2 ? ` At half health, ${st.phase2.text}.` : ''}`.trim();
}
function renderWaveCard() {
  const el = document.getElementById('waveCard');
  if (el) setHtml(el, waveCard());
}
panel.addEventListener('toggle', (e) => {
  const d = e.target as HTMLElement;
  if (d instanceof HTMLDetailsElement && d.dataset.v === 'combos') combosOpen = d.open;
  if (d instanceof HTMLDetailsElement && d.dataset.v === 'byList') byListOpen = d.open;
}, true);
/** Playing the infection, the top bar is yours, not the defender's: in place of its energy, the plan's budget (while
 *  planning) or your infection to spend (in the attack). The defender's cells bar and immune meter go
 *  (src/attackUi.ts has your controls). */
function attackerHud() {
  const on = inAttack();
  if (document.body.classList.contains('attacking') !== on) { document.body.classList.toggle('attacking', on); applyPanel(); }
  if (!on) { setText($('energyLabel'), 'Energy'); return; }
  setHidden(cellBar, true);
  if (planning() && adraft) {
    const c = checkPlanCost(adraft.level, adraft.groups);
    setText($('energyLabel'), 'Budget'); setText($('energy'), `${c.cost} of ${c.budget}`);
    return;
  }
  const du = s.duel;
  setText($('energyLabel'), 'Infection'); setText($('energy'), du ? `${Math.floor(du.infection)} of ${reserveCapOf(s.level)}` : '–');
}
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
/** The strip's size on the page, told by the browser when it changes (asked for in every frame, the page would be laid
 *  out for it each time): nothing where the top bar has no room for it. */
const ecgSize = { w: 0, h: 0 };
new ResizeObserver(([e]) => { ecgSize.w = e.contentRect.width; ecgSize.h = e.contentRect.height; }).observe($('ecg'));
function renderVitals() {
  const L = levelDef(s), cond = conditionOf(s.heartHp / L.hp), now = performance.now() / 1000;
  drawEcg($('ecg') as HTMLCanvasElement, s, L.hp, failProgress(s, now), ecgSize);
  const bpm = ecgRate(s);
  setText($('bpm'), bpm ? `· ${bpm} a min` : '· flat');
  const band = $('hpBand'), word = cond.band === 'healthy' ? '' : BAND_NAMES[cond.band]; // (all well needs no saying)
  setText(band, word); setAttr(band, 'class', `band band-${cond.band}`);
  if (cond.critical && s.phase === 'combat' && criticalFor !== s) {
    criticalFor = s;
    notices.toast(`Critical: the ${organWord(s.level)} ${organMany(s.level) ? 'are' : 'is'} failing. Every pathogen that reaches it now could end the game.`);
  }
  if (!cond.critical) criticalFor = null;
}
function renderHud() {
  const L = levelDef(s);
  setHtml($('title'), `<span class="pre">${inAttack() && !watching ? 'Attack' : 'Defend'} the </span>${esc(organTitle(s.level))}`);
  setText($('levelName'), watching ? `Replay · ${watching.p.r.date}`
    : inAttack() ? (planning() ? (outbreakBuild ? 'Infect a Friend · drawing up an outbreak to send' : 'Duel · planning the attack') : 'Duel · you are the infection')
    : inInfectDefence() ? `Infected by ${friendName(infectDefence!.thread.friend)} · standard conditions`
    : inDefend() ? `Duel · ${defend!.building ? 'a defence to share' : defend!.outbreak ? 'a shared outbreak' : 'against the AI'} · standard conditions`
    : s.daily ? `Daily Outbreak · ${DAILY_MODS[dailyOfSave(s.daily, s.dailyV === 2).mod].name}`
    : tut ? `Tutorial · lesson ${tut.lesson + 1} of ${LESSONS.length}`
    : `Level ${s.level + 1} of ${LEVELS.length} · ${CONFIG.difficulty[s.perks.mode ?? career.difficulty].name}${s.perks.mode && s.perks.mode !== career.difficulty ? ' replay' : ''}`);
  setText($('hpLabel'), `${L.organ} health`);
  if (document.title !== `Defend the ${organTitle(s.level)}`) document.title = `Defend the ${organTitle(s.level)}`;
  setText($('hp'), `${s.heartHp}/${L.hp}`);
  setStyle($('hpbar'), 'width', `${(s.heartHp / L.hp) * 100}%`);
  setStyle($('hptrail'), 'width', `${(s.heartHp / L.hp) * 100}%`);
  $('hpbar').parentElement!.classList.toggle('low', s.heartHp / L.hp <= 0.35);
  { // the organ's aid from the laboratory, beside its health: what is left of the reserve, and a second chance held
    const res = s.aid?.reserve ?? 0, sec = s.aid?.second ?? 0, el = $('aid'), key = `${res}:${sec}`;
    if (el.dataset.k !== key) {
      setAttr(el, 'data-k', key); setHidden(el, !res && !sec);
      setHtml(el, (res ? `<b class="res">+${res}</b>` : '') + (sec ? `<b class="sec">${sec > 1 ? `${sec} ` : ''}↺</b>` : ''));
      const says = [res ? `Reserve: the next ${res} health a breach would take ${res === 1 ? 'is' : 'are'} absorbed.` : '', sec ? `Second chance${sec > 1 ? ` (${sec})` : ''}: the breach that would end the organ leaves it at 1 health.` : ''].filter(Boolean).join(' ');
      setAttr(el, 'title', says); setAttr(el, 'aria-label', says);
    }
  }
  renderVitals(); renderWaveCard(); renderHudWave(); renderFieldStart();
  $('btnMenu').classList.toggle('badge', !s.attack && canBuy());
  { const left = s.phase === 'combat' ? s.pathogens.filter((p) => p.hp > 0).length + s.spawns.length : 0;
    const wv = (s.endless ? `${Math.min(s.wave, totalWaves(s))}/${totalWaves(s)}<span class="stageNo"> · stage ${s.stage}</span>` : `${Math.min(s.wave, totalWaves(s))}/${totalWaves(s)}`) + (left ? `<span class="waveLeft"> · ${left} left</span>` : ''); // (how many are left goes on a phone: the panel says it)
    setHtml($('wave'), wv); }
  if (!inAttack()) { // (an attack has its own figure there: attackerHud) a brief green or amber flash as energy comes in or is spent
    const el = $('energy'), was = Number(el.textContent);
    if (el.textContent !== String(s.energy)) {
      setText(el, String(s.energy)); el.classList.toggle('long', s.energy >= 1000); el.classList.toggle('longer', s.energy >= 10000);
      if (s.phase === 'combat' && !motion.reduced) { el.classList.remove('up', 'down'); void el.offsetWidth; el.classList.add(s.energy > was ? 'up' : 'down'); }
    }
  }
  { // immune activation, beside the energy during a wave: a meter with its two lines, and what it does now
    const el = $('immune'), act = s.immune?.act ?? 0, lv = activationLevel(s), A = activationOf(s); // (as the upgrades and cards change it)
    setHidden(el, s.phase !== 'combat' || !meterShown());
    if (!el.hidden) {
      setStyle($('immuneFill'), 'width', `${act}%`);
      // its colour climbs with it: blue, turquoise, gold once heightened, orange past the warning, crimson in a storm
      const tone = lv === 'storm' ? '#a3202a' : act >= A.warn ? '#c8641e' : lv === 'heightened' ? '#b8902a' : act >= A.heightened / 2 ? '#2a8a8a' : '#2f6fa0';
      setStyle($('immuneFill'), '--tone', tone);
      setStyle(el.querySelector('.m1') as HTMLElement, 'left', `${A.heightened}%`); setStyle(el.querySelector('.m2') as HTMLElement, 'left', `${A.storm}%`);
      const word = lv === 'storm' ? `storm! +${Math.round((A.stormDamage - 1) * 100)}%` : lv === 'heightened' ? `+${Math.round((A.heightenedDamage - 1) * 100)}%` : act >= A.warn ? 'high' : 'calm';
      setText($('immuneWord'), word); setAttr(el, 'class', `act-${lv}`);
    }
  }
  attackerHud();
  // IgE nodes that burnt out: say so once, and close a popover left open on their site
  if (s.phase === 'prep' && s.spent.length && spentToasted !== s.wave) {
    spentToasted = s.wave;
    if (view.selectedSite && s.spent.some((x) => x.site === view.selectedSite)) closeSite();
    toast(s.spent.length === 1 ? `IgE spent: its place beside the ${vesselName(siteById(s.spent[0].site).vessel).toLowerCase()} is free again.` : `${s.spent.length} IgE nodes spent: their places are free again.`);
  }
  setHtml($('btnPause'), pauseHtml(watching ? watching.paused : s.paused));
  setAttr($('btnPause'), 'aria-label', (watching ? watching.paused : s.paused) ? 'Resume' : 'Pause');
  ($('btnPause') as HTMLButtonElement).disabled = watching ? playbackOver(watching.p) : s.phase !== 'combat';
  setAttr($('btnPause'), 'title', s.phase === 'combat' ? `Pause (${keyLabel(settings.keys.pause)})` : 'Nothing moves between waves: pause during a wave');
  // on a phone the words in .wide go and the note in .narrow shows, so the four buttons fit one row
  setHtml($('btnSpeed'), `${HUD_IC.speed}<span class="wide">Speed </span><b>×${watching ? watching.speed : s.speed}</b>`); // (a replay plays at its own speed)
  setAttr($('btnSpeed'), 'aria-label', `Game speed: ×${watching ? watching.speed : s.speed}`);
  setHtml($('btnSound'), `${isMuted() ? HUD_IC.mute : HUD_IC.sound}<span class="lbl"><span class="wide">Sound: </span><span class="narrow" aria-hidden="true">${isMuted() ? '🔇' : '🔊'}</span> ${isMuted() ? 'off' : 'on'}</span>`);
  setAttr($('btnSound'), 'aria-label', `Sound: ${isMuted() ? 'off' : 'on'}`); setAttr($('btnSound'), 'aria-pressed', String(!isMuted()));
  setAttr(document.body, 'data-phase', s.phase);
}

let spentToasted = 0;
let overlaySig = '';
/** The defeat screen's explanation: where the damage came from, and what would have helped. */
function defeatAdvice(): string {
  const sum = leakSummary(s), organ = esc(organWord(s.level));
  // what to try next, from what happened here (src/advice.ts): where it came in, how it was guarded, what went unused
  const tips = defeatTips(s, map.entryOf, vesselName, feverShown() && !s.attack && !tut);
  const list = tips.length ? `<div class="tip tips"><b>Try next time</b><ol>${tips.map((t) => `<li data-tip="${t.id}">${esc(t.text)}</li>`).join('')}</ol></div>` : '';
  if (!sum) return `<p>Too many pathogens reached the ${organ}.</p>${list}`;
  if (sum.kind === 'remake') return `<p>${damageShare(sum.share)} was the ${organ} remaking lost white cells.</p>${list}`;
  const st = CONFIG.pathogens[sum.type], who = st.boss ? `the ${esc(st.name.toLowerCase())}` : st.taxon ? `<i>${esc(st.plural)}</i>` : esc(st.plural.toLowerCase());
  const where = `${damageShare(sum.share)} came up the ${esc(map.entryDef(sum.vessel).name.toLowerCase())}`;
  return `<p>${where}, and ${who} did the most harm.</p>${list}`;
}
/** The defeat card's offer of help (src/firstHour.ts): after a loss on the next organ to clear, with tries left. */
function assistHtml(triesLeftNow: number): string {
  if (triesLeftNow <= 0 || !countsTries(career, s) || s.attack || !assistOffered(s.level, frontier(career), triesUsed(career, s.level))) return '';
  const n = assistEnergy(levelDef(s).startEnergy), organ = esc(organWord(s.level));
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
  return `<div class="feedbackAsk"><p><b>How is the game going?</b> A quick word helps.</p><button data-act="feedback">Tell us</button></div>`;
}
/** The heart cleared for the first time: what opens now, the kinds it held back and the modes. */
function heartOpensHtml(): string {
  if (s.level !== 0 || !lastFirstClear || s.attack || s.endless || s.daily) return '';
  const later = (['cmp', 'ifn', 'igd'] as const).map((t) => `${CONFIG.nodes[t].short} from the ${organWord(CONFIG.nodes[t].from ?? 0)}`);
  return `<div class="opens"><b>Now open</b><p>IgE (the heavy hitter), lymphocytes, mast cells and basophils (the amplifiers) join your defences; then ${esc(later.join(', '))}.</p><p>The Daily Outbreak is on the title page: a new one every day.</p></div>`;
}
/** Share and Picture, for an end screen's "More" (the invitation to infect a friend is a primary action there). */
const shareOnly = () => (!watching && (s.phase === 'victory' || s.phase === 'defeat') ? '<button data-act="shareOrgan">Share</button> <button data-act="shareOrganImage">Picture</button> ' : '');
/** An end screen's actions: up to three that matter most (what to play next, the laboratory, a friend to infect), and
 *  the rest folded away under "More"; both lie in one foot that stays in sight at the bottom of a long plate.
 *  `lab`: the research the laboratory opens at. */
function endActions(first: string, more: string, labAt?: UpgradeId): string {
  const infect = infectShown() ? '<button data-act="infectPage">Infect a Friend</button>' : '';
  return `<div class="endFoot"><div class="endActions">${first}<button data-act="lab"${labAt ? ` data-up="${labAt}"` : ''}${canBuy() ? ' class="badge"' : ''}>Research Laboratory</button>${infect}</div>
    <details class="more"><summary>More</summary><div>${more} <button data-act="feedback">Give feedback</button></div></details></div>`;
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
    ...(fresh.length ? [`${fresh.length} more to research with your gold (${fresh.slice(0, 3).map((id) => esc(UPGRADES[id].name)).join(', ')}${fresh.length > 3 ? ', …' : ''})`] : []),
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
        <div><dt>Most effective</dt><dd>${d.tower ? `<b>${esc(d.tower.name)}</b> on the ${esc(vesselName(d.tower.vessel).toLowerCase())} · ${d.tower.kills}\u00a0kill${d.tower.kills === 1 ? '' : 's'}` : 'No node made a kill'}</dd></div>
        <div><dt>Most dangerous</dt><dd>${d.danger ? `<b>${esc(d.danger.name)}</b> · cost ${d.danger.health}\u00a0health` : 'Nothing got through'}</dd></div>
        ${d.damage ? `<div><dt>Highest damage</dt><dd><b>${esc(d.damage.name)}</b> on the ${esc(vesselName(d.damage.vessel).toLowerCase())} · ${d.damage.dealt.toLocaleString('en')}\u00a0dealt</dd></div>` : ''}
        ${d.combo >= 2 ? `<div><dt>Largest combo</dt><dd><b>${d.combo}</b> kills in a chain</dd></div>` : ''}
      </dl>
      ${organSummaryHtml(s, vesselName)}
      <p class="labNews news"${newsOf(s).length ? '' : ' hidden'}>${guideLine(guideNewsText(newsOf(s)))}</p>
      ${news.length ? `<p class="labNews"><b>New in the laboratory:</b> ${news.join(' · ')}.</p>` : ''}${advice}
      <p class="sub when">${when}</p>
    </section>` };
}
/** What each game has added to the Field Guide (src/progress.ts). It is told on the card of the wave that brought it, and
 *  all together on the organ's: a note about it in the middle of a wave would only lie over the fight. */
const guideNews = new WeakMap<State, GuideNews[]>();
const newsOf = (g: State) => guideNews.get(g) ?? [];
const waveNews = () => guideNewsText(newsOf(s).filter((x) => x.wave === s.wave - 1));
function tellGuide(kind: GuideNews['kind'], name: string) {
  guideNews.set(s, [...newsOf(s), { kind, name, wave: s.phase === 'prep' ? s.wave - 1 : s.wave }]);
  // (what the last blow brought is noted a moment after its card has opened: the wave's, or the organ's)
  const card = s.phase === 'prep' ? $('waveSummary') : overlay, line = card.hidden ? null : card.querySelector<HTMLElement>('.news');
  if (line) { line.innerHTML = guideLine(s.phase === 'prep' ? waveNews() : guideNewsText(newsOf(s))); line.hidden = false; }
}
/** The game held still by its player: the field stays in sight, to be looked at. */
function holdStill() { overlay.hidden = false; overlay.className = 'paused'; overlay.innerHTML = pausedCardHtml(); }
function renderOverlay() {
  if (watching) { renderWatchOverlay(); return; }
  // the organ's last moments play out on the map before the defeat screen
  if (failing(s, performance.now() / 1000)) { overlay.hidden = true; return; }
  const paused = s.paused && !menuPage; // (a menu pauses the game under it: one plate at a time)
  const sig = `${s.phase}|${paused}|${inAttack() ? attackOutcome(s) : ''}|${planning()}`;
  if (sig === overlaySig) return;
  overlaySig = sig;
  if (planning()) { overlay.hidden = true; overlay.innerHTML = ''; return; }
  // (a lesson's wave is over: its coach says what was seen, and what comes next)
  if (practice && (s.phase === 'victory' || s.phase === 'defeat')) { overlay.hidden = true; overlay.innerHTML = ''; return; }
  if (inAttack()) {
    const out = attackOutcome(s);
    if (out !== 'running') { settleAttack(); overlay.hidden = false; overlay.className = out === 'won' ? 'victory' : 'defeat'; overlay.innerHTML = attackResultHtml(s, attack!.draft, out === 'won', match!, ` ${replayBtn()}${infectBtn()}`).replace('</h2>', `</h2>${ratingLine(s, matchWinner(match!) ? 'This defence was rated the first time you met it.' : 'The ranking moves when the match is decided; a match left early counts as lost.')}`); lastSig = ''; }
    else if (paused) holdStill();
    else { overlay.hidden = true; overlay.innerHTML = ''; }
    return;
  }
  if (inDefend() && (s.phase === 'victory' || s.phase === 'defeat')) {
    overlay.hidden = false; overlay.className = s.phase;
    const res = defendResultHtml(s, defend!.outbreak, s.phase === 'victory', defend!.vs, ` ${replayBtn()}${inInfectDefence() ? '' : infectBtn()}`).replace('</h2>', `</h2>${ratingLine(s, defend!.own ? 'Your own outbreak: not rated.' : 'This outbreak was rated the first time you met it.')}`);
    // (against a friend's infection, revenge and the reply come first: the rematch steps back)
    overlay.innerHTML = inInfectDefence() ? res.replace('<button data-act="duelRematch" class="primary">', `${infectResultButtons(infectDefence!.thread.friend)} <button data-act="duelRematch">`) : res;
    return;
  }
  const L = levelDef(s), org = organWord(s.level), many = organMany(s.level), plural = many ? 'are' : 'is', failed = `${esc(org)} ${many ? 'have' : 'has'} failed`;
  if (s.daily && (s.phase === 'victory' || s.phase === 'defeat')) {
    const won = s.phase === 'victory', d = dailyOfSave(s.daily, s.dailyV === 2), M = DAILY_MODS[d.mod], D = lastDaily;
    overlay.hidden = false; overlay.className = won ? 'victory' : 'defeat';
    const scoreLine = D ? `<p class="outbreakScore">Score <b>${D.score}</b>${D.better ? (D.best === D.score && D.score > 0 ? ' · your best today' : '') : ` · your best today is ${D.best}`}</p>` : '';
    overlay.innerHTML = `<div class="plate"><p class="kicker">Daily Outbreak · ${esc(s.daily)} · ${esc(M.name)}</p><div class="flourish${won ? '' : ' lost'}"></div><h2>${won ? `The ${esc(org)} ${plural} safe` : `The ${failed}`}</h2>
      ${won ? `<p class="certLine">${sealHtml(true)} Outbreak contained</p>` : ''}${scoreLine}${ratingLine(s, "The ranking took today's first result.")}
      ${won ? (D && !D.again ? `<p class="sub">The next outbreak comes in ${esc(untilNextText())}. Play this one again to better your score.</p>` : `<p class="sub">Today's gold is already paid: this one was for the score.</p>`) : `${defeatAdvice()}<p class="sub">Losing the Daily Outbreak costs nothing: try it again.</p>`}
      ${debriefHtml(won && D && !D.again ? `<b>+${D.paid}</b>${D.streak > 1 ? ` <small>with a ${D.streak}-day streak</small>` : ''}` : '<b>0</b>', { own: false }).html}
      ${endActions(!won && canRetry() ? `<button data-act="retry" class="primary">Retry wave ${s.wave}</button>` : `<button data-act="restart" class="primary">${won ? 'Play it again' : 'Start it again'}</button>`, `${!won && canRetry() ? '<button data-act="restart">Start it again</button> ' : ''}${replayBtn()}${shareOnly()}<button data-act="mainMenu">Main menu</button>`)}</div>`;
  } else if (s.phase === 'victory' && !s.endless) {
    lastSig = '';
    const next = s.level + 1 < LEVELS.length ? s.level + 1 : -1;
    overlay.hidden = false; overlay.className = 'victory';
    const sealNames = lastSeals.map((id) => (id === 'stewardship' ? STEWARDSHIP.title : SEALS[L.id].find((x) => x.id === id)?.title ?? id));
    const st = organStars(career, s.level), db = debriefHtml(`<b>+${lastPaid}</b>${lastExtras.length ? ` <small>including ${esc(lastExtras.join(', '))}</small>` : ''}`);
    const ahead = `<p class="ahead">${next >= 0 ? `${lastFirstClear ? 'Unlocked' : 'Next'}: <b>${esc(LEVELS[next].title)}</b>. ${esc(LEVELS[next].tagline)}` : endlessOpen(career) ? `<b>Every organ is safe.</b> The whole body has been defended.${lastFirstClear ? ' <b>Endless is open</b>: organ after organ, each bigger than the last.' : ''}` : `Clear every organ to complete the career and open Endless: ${career.cleared.filter(Boolean).length} of ${LEVELS.length} cleared.`}</p>`;
    const more = `<button data-act="restart">Play again</button> <button data-act="atlasPage">Atlas page</button> ${replayBtn()}${shareOnly()}<button data-act="mainMenu">Main menu</button>`;
    overlay.innerHTML = `<div class="plate"><p class="kicker">Level ${s.level + 1} complete</p><div class="flourish"></div><h2>The ${esc(org)} ${plural} safe</h2><p class="starRow" aria-label="${st} of 3 stars">${[0, 1, 2].map((i) => `<span class="${i < st ? 'on' : ''}" style="animation-delay:${0.35 + i * 0.3}s">★</span>`).join('')}</p>${lastStarsGained ? `<p class="newBest"><b>+${lastStarsGained} ★</b> · ${starsOf(career)} in all</p>` : ''}${lastBests.length ? `<p class="newBest"><span class="bossTag">New best</span> ${lastBests.map((b) => b.kind === 'health' ? `most health left: ${b.now} (was ${b.was})` : `fewest leaks: ${b.now} (was ${b.was})`).join(' · ')}</p>` : ''}<p>${esc(L.organ)} health ${s.heartHp}/${L.hp} · ${destroyed(s.killed)}</p>${ahead}${sealNames.length ? `<p class="sealsWon"><b>Seal${sealNames.length === 1 ? '' : 's'} earned:</b> ${sealNames.map(esc).join(', ')}${lastSeals.includes('stewardship') ? ' (the Burst treatment is unlocked)' : ''}</p>` : ''}${heartOpensHtml()}${db.html}${resistNote()}${spreadNoteHtml(lastSpread)}${feedbackAskHtml()}${next >= 0 ? endActions(`<button data-act="level" data-level="${next}" class="primary">Next organ</button>`, more, db.labAt) : endlessOpen(career) ? endActions('<button data-act="endlessStart" class="primary">Start endless</button>', more, db.labAt) : endActions('<button data-act="restart" class="primary">Play again</button>', `<button data-act="atlasPage">Atlas page</button> ${replayBtn()}${shareOnly()}<button data-act="mainMenu">Main menu</button>`, db.labAt)}</div>`;
  } else if (s.phase === 'defeat' && s.endless) {
    // an endless run falls: how far it got, where that puts it on the board, and the same organ again
    const stages = s.stage - 1, board = career.endless[career.difficulty] ?? [], best = board[0]?.stages ?? stages;
    overlay.hidden = false; overlay.className = 'defeat';
    overlay.innerHTML = `<div class="plate"><p class="kicker">Endless · fell on stage ${s.stage}, the ${esc(org)}</p><h2>${stages} stage${stages === 1 ? '' : 's'} cleared</h2>
      <p>${lastPlace === 1 && !(s.fell && stages <= s.fell.stages) ? '<b>A new best!</b>' : lastPlace ? `<b>#${lastPlace}</b> on your ${esc(CONFIG.difficulty[career.difficulty].name.toLowerCase())} board (best: ${best} stages).` : `Not in your top ${CONFIG.endless.boardSize} (best: ${best} stages).`}</p>${ratingLine(s)}
      ${defeatAdvice()}
      ${(() => { const db = debriefHtml(`<b>+${lastPaid}</b> <small>for the waves survived</small>`); return db.html + endActions(`<button data-act="stageAgain" class="primary">Try the ${esc(org)} again</button>`, `<button data-act="restart">New run</button> <button data-act="endlessBoard">Leaderboard</button> ${replayBtn()}${shareOnly()}<button data-act="mainMenu">Main menu</button>`, db.labAt); })()}</div>`;
  } else if (s.phase === 'victory' && s.endless) {
    lastSig = '';
    const k = s.stage + 1, nl = stageLevel(k);
    overlay.hidden = false; overlay.className = 'victory';
    overlay.innerHTML = `<div class="plate"><p class="kicker">Endless · stage ${s.stage} cleared</p><h2>The ${esc(org)} ${plural} safe</h2><p>${esc(L.organ)} health ${s.heartHp}/${L.hp}${lastPaid ? ` · <span class="gold">+${lastPaid} gold</span>` : ''}</p>
      <p>Next, stage ${k}: <b>${esc(LEVELS[nl].title)}</b>, with longer vessels, tougher pathogens and bosses at random.</p>
      <button data-act="nextStage" class="primary">Stage ${k}</button></div>`;
  } else if (s.phase === 'defeat' && lastRunEnded) {
    overlay.hidden = false; overlay.className = 'defeat';
    overlay.innerHTML = `<div class="plate"><p class="kicker">Wave ${s.wave} · try ${TRIES} of ${TRIES}</p><div class="flourish lost"></div><h2>Your run is over</h2><p>The ${failed} for the third time. Back to your checkpoint, the ${esc(organWord(lastCheckpoint))}: it locks again, with every organ after it.</p>${(() => { const db = debriefHtml(lastGoldLost ? `<b>−${lastGoldLost}</b> <small>all you held</small>` : '<b>0</b> <small>no gold to lose</small>'); return `${db.html}${resistNote()}${spreadNoteHtml(lastSpread)}<p class="sub">Your research, stars, records and the Atlas are kept.</p>${endActions(`<button data-act="level" data-level="${lastCheckpoint}" class="primary">Back to the ${esc(organWord(lastCheckpoint))}</button>`, `${replayBtn()}${shareOnly()}<button data-act="mainMenu">Main menu</button>`, db.labAt)}`; })()}</div>`;
  } else if (s.phase === 'defeat') {
    const tl = triesCount() ? TRIES - triesUsed(career, s.level) : -1;
    overlay.hidden = false; overlay.className = 'defeat';
    overlay.innerHTML = `<div class="plate"><p class="kicker">Wave ${s.wave}${tl >= 0 ? ` · ${triesText()}` : ''}</p><div class="flourish lost"></div><h2>The ${failed}</h2>${tl >= 0 ? `<p class="triesLeft"><b>${tl} ${tl === 1 ? 'try' : 'tries'} left.</b> ${tl === 1 ? `If the next fails too, your run ends: back to your checkpoint, the ${esc(organWord(checkpointFor(s.level)))}, and your gold is lost.` : 'Retry or restart to use the next.'}</p>` : ''}${defeatAdvice()}${assistHtml(tl)}${(() => { const db = debriefHtml(`<b>+${lastPaid}</b> <small>for ${s.wave - 1} wave${s.wave === 2 ? '' : 's'} cleared${lastGoldLost ? `, −${lastGoldLost} for the failed organ` : ''}</small>`); return db.html + resistNote() + spreadNoteHtml(lastSpread) + endActions(canRetry() ? `<button data-act="retry" class="primary">Retry wave ${s.wave}</button>` : '<button data-act="restart" class="primary">Restart the organ</button>', `${canRetry() ? '<button data-act="restart">Restart the organ</button> ' : ''}<button data-act="atlasPage">Atlas page</button> ${replayBtn()}${shareOnly()}<button data-act="mainMenu">Main menu</button>`, db.labAt); })()}</div>`;
  } else if (paused) holdStill();
  else { overlay.hidden = true; overlay.innerHTML = ''; }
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
/** The side panel, drawn again when what it shows has changed; whoever stands on one of its buttons stays on it. */
function drawPanel() {
  const sig = watching ? watchSig() : signature();
  if (sig === lastSig) return;
  lastSig = sig;
  const on = document.activeElement as HTMLElement | null, sel = on && panel.contains(on) ? selectorOf({ ...on.dataset }) : null;
  if (watching) renderWatchPanel(); else renderPanel();
  if (sel && !(panel.contains(document.activeElement) && document.activeElement!.matches(sel))) panel.querySelector<HTMLElement>(sel)?.focus({ preventScroll: true });
}
function refresh(now: number) {
  if (view.target && (s.phase !== 'combat' || menuPage)) view.target = null;
  drawPanel();
  renderHud();
  renderOverlay();
  renderCoach();
  renderOrganTag();
  // (a node looked at during a wave stays open until the wave ends; anything else open closes when one starts)
  if (s.phase !== 'prep' && !popover.hidden && !organCardOpen && !(s.phase === 'combat' && nodePeek && view.selectedSite && nodeAt(s, view.selectedSite))) closeSite();
  else if (s.phase === 'prep' && nodePeek) closeSite(); // (the wave over: its read-only view goes)
  else if (nodePeek && !popover.hidden && now - peekAt > 400) { peekAt = now; showPeek(nodeAt(s, view.selectedSite!)!); }
  // the music follows the game: the organ's own (the heart's on the title), calm between waves and in the menu,
  // quicker in a wave, darker under a boss, whose own drums and call it takes up
  const bossOn = menuPage || s.phase !== 'combat' ? undefined : s.pathogens.find((p) => p.hp > 0 && CONFIG.pathogens[p.type].boss);
  setSoundTheme(gameShown ? levelDef(s).id : 'heart');
  setMusicBoss(bossOn?.type ?? null);
  setMusicMood(menuPage || s.phase !== 'combat' ? 'calm' : bossOn ? 'boss' : 'wave');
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
  view.coming = s.phase === 'prep' && gameShown ? { types: [...new Set((planning() && adraft ? adraft.groups : comingSpawns()).map((x) => x.type))], units: UNITS.filter((u) => unitAllowed(s, u)) } : null;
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
const ORDINAL: Record<number, string> = { 4: 'fourth', 5: 'fifth', 6: 'sixth', 8: 'eighth', 9: 'ninth', 10: 'tenth' };
/** Before wave n of the heart, in a campaign (not endless). */
const heartWave = (n: number) => s.level === 0 && !s.endless && s.phase === 'prep' && s.wave === n;
const heartSays = (id: HeartTipId) => heartTip(id, s, comingSpawns(), map.entryOf, vesselName, keyLabel(settings.keys.pause));
let tipShown: string | null = null;
/** The moment (organ, wave, phase) the last tip was dismissed in: the next waits for another. */
let tipDoneAt = '';
/** The moment the standing tip came in, and for how long it has stood (seconds). */
let tipCame = '', tipStood = 0;
const TIP_READ = 8;
/** What the tip on screen circles on the map. */
function tipShows() { const t = tipShown && !tipEl.hidden ? TIPS.find((x) => x.id === tipShown) : null; view.showing = t?.show?.() ?? []; }
const tipMoment = () => `${s.level}:${s.stage}:${s.wave}:${s.phase}`;
/** A boss on the map that your cells can reach. */
const bossMet = () => s.pathogens.find((p) => p.hp > 0 && p.s > 0 && CONFIG.pathogens[p.type].boss && !CONFIG.pathogens[p.type].ignoresCells);
/** `done`: what it teaches has been done already, so it goes, or never comes. */
const TIPS: { id: string; when: () => boolean; done?: () => boolean; title: string; body: string | (() => string); /** Points on the map it speaks of: circled while it stands. */ show?: () => { x: number; y: number }[];
  /** Its moment is this one (a rule about to be met for the first time): it is not held over for having followed another. */ now?: boolean }[] = [
  // where nodes stand: told before it costs anything
  // (vessel inflammation: said once as the fifth node on a vessel comes near, and once more before the ninth)
  { id: 'inflamed5', when: () => s.phase === 'prep' && !s.attack && map.ENTRY_IDS.some((v) => nodesOn(s, v) >= CONFIG.placement.overload[0].from - 1), title: 'Vessel inflammation',
    body: `Too many lymph nodes inflame a vessel. A ${ORDINAL[CONFIG.placement.overload[0].from] ?? `${CONFIG.placement.overload[0].from}th`} node attracts ${CONFIG.placement.overload[0].pct}% more pathogens here. Spread your defences or accept the risk. Click a vessel between waves to see how it stands.`,
    now: true, show: () => s.nodes.filter((n) => nodesOn(s, map.entryOf(n.vessel)) >= CONFIG.placement.overload[0].from - 1).map((n) => siteById(n.site)) },
  { id: 'inflamed9', when: () => s.phase === 'prep' && !s.attack && map.ENTRY_IDS.some((v) => nodesOn(s, v) >= CONFIG.placement.overload[1].from - 1), title: 'Severe inflammation',
    body: `Severe inflammation attracts ${CONFIG.placement.overload[1].pct}% more pathogens, in place of the ${CONFIG.placement.overload[0].pct}%: it comes with the ${ORDINAL[CONFIG.placement.overload[1].from] ?? `${CONFIG.placement.overload[1].from}th`} node on a vessel. Consider upgrading your existing defences.`,
    now: true, show: () => map.ENTRY_IDS.filter((v) => nodesOn(s, v) >= CONFIG.placement.overload[1].from - 1).map((v) => sealAt(v)) },
  { id: 'crowdSoon', when: () => s.phase === 'prep' && !s.attack && s.nodes.some((n) => crowdOf(s, n) >= 3), title: 'Local crowding',
    body: () => { const C = CONFIG.placement.congestion.steps, p = (k: number) => `${Math.round(k * 100)}%`; return `Three nodes close together work at full strength. A fourth brings each of them down to ${p(C[0].share)}, a fifth to ${p(C[1].share)}, more to ${p(C[2].share)}. A preview shows it before you pay.`; },
    show: () => s.nodes.filter((n) => crowdOf(s, n) >= 3).map((n) => siteById(n.site)) },
  ...PLACE_LESSONS.map((x) => ({ id: `place-${x.organ}`, when: () => s.phase === 'prep' && !s.attack && !s.endless && levelDef(s).id === x.organ, title: x.title, body: x.body,
    show: () => (x.show === 'special' ? specials().map((q) => q.site) : x.show ? stretches().filter((q) => q.kind === x.show).map((q) => map.pointAt(map.VESSELS[q.vessel], (q.from + q.to) / 2)) : []) })),
  // the heart teaches one new thing before each of its waves (its first wave's own hint says how to begin; the tutorial is
  // apart, on the menu)
  { id: 'heart2', when: () => heartWave(2), title: 'Between waves',
    body: 'Kills paid you energy: spend it before you start. Staph comes up two vessels this time (the tags where the vessels enter the map show which), and one node cannot guard both: so send a white cell up the other (it costs energy: keep some back).' },
  // (these four look at what stands on the map: src/advice.ts)
  { id: 'heart3', when: () => heartWave(3), done: () => heartWave(3) && heartSays('heart3').done, title: 'IgA, the binder', body: () => heartSays('heart3').body },
  { id: 'heart4', when: () => heartWave(4), done: () => heartWave(4) && heartSays('heart4').done, title: 'Grow what you have', body: () => heartSays('heart4').body },
  { id: 'heart5', when: () => heartWave(5), done: () => heartWave(5) && heartSays('heart5').done, title: 'Aim an IgG', body: () => heartSays('heart5').body },
  { id: 'heart6', when: () => heartWave(6), done: () => heartWave(6) && heartSays('heart6').done, title: 'The neutrophil', body: () => heartSays('heart6').body },
  { id: 'capsules', when: () => s.phase === 'prep' && !s.attack && !heartWave(6) && comingSpawns().some((x) => x.capsule), done: () => (s.stats.capsules ?? 0) > 2, title: 'Capsules',
    body: () => `Some of the bacteria now wear a capsule, a thick pale jelly: your nodes and cells do it only ${Math.round(soakOf(s) * 100)}% of their damage. Any combination that catches it opens the capsule for good. The wave's card names the vessels they come up and what you have ready there: build a pair on each, and keep energy for the cells it needs. An opened capsule pays ${CONFIG.capsules.pays} energy.` },
  { id: 'heart9', when: () => heartWave(9), title: 'Immune activation',
    body: 'The meter beside your energy climbs with every combination. Past its first line your defences hit harder; past the red line a cytokine storm hits harder still but hurts the heart. Let it fall before it gets there.' },
  { id: 'heart10', when: () => heartWave(10), title: 'The boss',
    body: `A huge staph colony. A warning shows its vessel ${CONFIG.bossWarning} s before it comes. A neutrophil sent up its vessel takes a quarter of its health, and a fever slows it. It bursts into three bacteria: keep nodes further in to catch them.` },
  { id: 'hijackers', when: () => s.phase === 'prep' && levelDef(s).id === 'lungs' && comingSpawns().some((x) => x.type === 'hijacker'), title: 'Hijackers',
    body: 'A hijacker virus takes over any white cell it touches, and the cell goes for your nearest lymph node. Kill hijackers far out, and do not send a white cell up a vessel until its hijackers are dead.' },
  { id: 'antibiotics', when: () => abxAvailable(s) && s.phase === 'combat', done: () => s.stats.doses > 0, title: 'Two antibiotics',
    body: `Once a wave, for ${abxCost(s)} energy, treat one vessel for ${CONFIG.antibiotic.standard.duration} s. Vancomycin is for thick-walled (Gram-positive) bacteria, gentamicin for thin-walled (Gram-negative): click a pathogen to see its wall, then pick the drug that matches what is coming.` },
  { id: 'hidden', when: () => s.phase === 'prep' && waveHidden(s), title: 'A hidden wave',
    body: 'Some waves keep what they bring hidden: the map marks the vessels they come up, not the pathogens. Build for anything. After each wave, the side panel lists what came up each vessel and what it cost.' },
  { id: 'inspect', when: () => s.phase === 'combat' && s.pathogens.some((p) => p.s > 0), done: () => view.inspectId != null, title: 'What is that?',
    body: () => `Click any pathogen (or press ${keyLabel(settings.keys.inspect)}) to see its details: its health, its speed and its tricks.` },
  { id: 'boss', when: () => s.phase === 'combat' && !firstHeart() && !!bossMet(), title: 'Send a cell at the boss',
    body: () => `${cellsAgainst(bossMet()!.type)} Pick one in the cells bar, then the boss's vessel.` },
  { id: 'gallbladder', when: () => s.phase === 'prep' && !!levelDef(s).gallbladder, title: 'Mind the gallbladder',
    body: 'If the liver falls to half health, its gallbladder bursts and bile destroys two of your lymph nodes. How near that is stands written on the liver.' },
  { id: 'jumper', when: () => s.phase === 'combat' && s.pathogens.some((p) => p.type === 'jumper' && p.s > 0), title: 'Jumping viruses',
    body: 'A third of the way in, each jumping virus leaps once to another vessel, landing as far along it. Guard more than the vessel they come up.' },
  { id: 'lodged', when: () => lodgeCost(s) > 0, title: 'Lodged in the organ',
    body: 'TB that reaches an organ lodges there, and costs 1 health at the end of every wave until the organ ends. In the stomach, so does H. pylori (1 each), and it starts a small cancer. In the knee, every bacterium that reaches the joint settles there (1 each).' },
  { id: 'infectedNode', when: () => s.pathogens.some((p) => p.goalSite), title: 'An infected cell is after your node',
    body: 'A white cell taken over by a hijacker virus goes for the nearest lymph node on its vessel, and knocks it out for the rest of the wave if it gets there. Kill it on the way.' },
  // a new player's first hour: each new system explained the first time it is there to use
  ...(['cmp', 'ifn', 'igd'] as const).map((t) => ({ id: `node-${t}`, when: () => s.phase === 'prep' && !s.endless && !s.attack && s.level >= (CONFIG.nodes[t].from ?? 0) && shown().nodes.includes(t), title: `New: the ${CONFIG.nodes[t].name.replace(/ (lymph )?node$/, '')} node`,
    body: `${CONFIG.nodes[t].blurb}${t === 'cmp' ? ' Beside an IgM or IgG on the same vessel its marks set off immune combinations, which open capsules without a cell being sent.' : t === 'ifn' ? ' A lymphocyte sent through its field is primed: it kills twice as many viruses, and each kill ripples on: the Antiviral Cascade.' : ''}` })),
  { id: 'comboReady', when: () => s.phase === 'prep' && !s.attack && readyCombos().length > 0, done: () => Object.values(s.stats.combos ?? {}).some((n) => (n ?? 0) > 0), title: 'Your build can set off a combination',
    body: () => firstHeart() ? 'Two kinds of defence on the same vessel can work together: an IgA hit and a neutrophil sent up its vessel cast an Immune Net. Under Combinations, the coming wave\'s card lists what your nodes can set off, and where; more pairs open after the heart.'
      : 'Two kinds of defence on the same vessel can work together: an IgG or IgM beside complement, an IgE with a mast cell sent up its vessel, an IgA with a neutrophil, interferon with a lymphocyte. Under Combinations, the coming wave\'s card lists what your nodes can set off, and where.' },
  { id: 'comboFirst', when: () => s.phase === 'combat' && $('discovery').hidden && Object.values(s.stats.combos ?? {}).some((n) => (n ?? 0) > 0), title: 'A combination!',
    body: `Each combination hits hard and raises immune activation, the meter beside your energy. Past its first line your nodes and cells hit ${Math.round((CONFIG.synergy.activation.heightenedDamage - 1) * 100)}% harder; past the red line a cytokine storm hits harder still but costs the organ health. It settles by itself.` },
  { id: 'fever', when: () => s.phase === 'combat' && (s.level > 0 || (firstHeart() && s.wave >= HEART_FEVER_WAVE)) && !s.attack && feverCheck(s).ok && s.pathogens.filter((p) => p.hp > 0 && p.s > 0).length >= 8, done: () => s.feverUsed, title: 'Raise a fever',
    body: `Once an organ, for a little of the organ's health, a fever slows and burns every pathogen on the map for a few seconds. Save it for a wave that is getting away from you: it is the golden square with your cells (key ${keyLabel(settings.keys.fever)}).` },
  { id: 'cellsMore', when: () => s.phase === 'prep' && s.level > 0 && !s.attack && UNITS.some((u) => u !== 'white' && u !== 'mast' && unitAllowed(s, u)), title: 'More cells to send',
    body: 'Besides white cells: a neutrophil eats a bacterium, a lymphocyte kills viruses, a basophil makes everything hit what it clings to harder, and a mast cell bursts among whatever it meets. Pick one in the cells bar during a wave, then a vessel.' },
  { id: 'hiv', when: () => s.phase === 'prep' && levelDef(s).id === 'lymphnode' && s.wave === levelDef(s).waves.length, title: 'HIV is coming',
    body: `The last wave sends HIV up every vessel. None of your cells can touch it, and every ${CONFIG.pathogens.hiv.latches!.every} s each one seizes the nearest lymph node: hurt for good, and silent until it seizes the next or dies. Kill it far out, with IgM and IgE.` },
  { id: 'moveNode', when: () => s.phase === 'prep' && !s.attack && s.wave >= 5 && s.nodes.some((n) => n.paid == null), title: 'Nodes can move',
    body: `Between waves, click a node and Move it anywhere along the walls, for ${Math.round(CONFIG.placement.moveCost * 100)}% of its price. It keeps its form, its health and its record.` },
  // (levelling up comes after the newer things a fresh organ brings)
  { id: 'levelsEnergy', when: () => s.phase === 'prep' && !s.endless && !(s.level === 0 && s.wave < 4) && s.nodes.some((n) => levelUpCheck(s, n.site).ok), done: () => s.nodes.some((n) => (n.level ?? 1) > 1), title: 'Evolve your lymph nodes',
    body: 'Energy can make a node stronger for the rest of this organ. Between waves, click a node and Evolve: each of its two later forms has its own shape and name, hits harder and learns something new, and its card says exactly what. A gold arrow marks the nodes you can afford to evolve. Crowding more nodes onto a vessel brings more pathogens up it: evolving is how a defence grows.' },
];
/** A tip is known once it is dismissed, once what it teaches is done, or once it has stood long enough to be read. */
function tipKnown(id: string) {
  if (!career.tips.includes(id)) { career.tips.push(id); saveNow(); }
  if (tipShown === id) tipGoes();
}
function tipGoes() { tipShown = null; view.showing = []; tipEl.hidden = true; tipDoneAt = tipMoment(); }
function tips(dt: number) {
  // (never over a result: an organ's end has its own words, and a tip for the build phase means nothing there)
  // (on a phone the panel or a card, opened over the map, has no room beside it, and a cell in the hand is told about there: the tip waits)
  // (nor under a new boss's card)
  // (in the stacked layout a short note lies on the foot of the map, over the tip's button: the tip waits for the game's own word,
  // a saved game's nodes moved, which stays some ten seconds; on a phone and in a wide window each note is given a place clear of it)
  if (tut || watching || menuPage || !gameShown || s.paused || inAttack() || s.phase === 'victory' || s.phase === 'defeat' || !bossCard.hidden || (layout === 'compact' && (panelOpen() || !!view.target || !inspectEl.hidden || !popover.hidden)) || (layout === 'stacked' && notices.wordStands(s))) { setHidden(tipEl, true); placeTip(); return; }
  // (a tip hidden while the menu was open comes back once it closes, and until it is dismissed no other is shown)
  // (what has been done needs no telling)
  for (const x of TIPS) if (x.done && !career.tips.includes(x.id) && x.done()) tipKnown(x.id);
  // (one leaves with the build phase or the wave it came in: it comes again another time if it had no time to be read)
  if (tipShown && tipMoment() !== tipCame) { const id = tipShown; if (tipStood >= TIP_READ) tipKnown(id); else tipGoes(); tipDoneAt = ''; }
  tipShows();
  if (tipShown) { tipStood += dt; setHidden(tipEl, false); placeTip(); return; }
  placeTip();
  // one new tip a build phase or wave at most, so a new player is not handed a stack of them at once
  // (but one whose moment is now, a rule about to be met for the first time, is not put off for that)
  const said = tipDoneAt === tipMoment(), t = TIPS.find((x) => (!said || x.now) && !career.tips.includes(x.id) && x.when());
  if (!t) return;
  tipShown = t.id; tipCame = tipMoment(); tipStood = 0;
  tipEl.innerHTML = `<h3>${esc(t.title)}</h3><p>${esc(forTouch(typeof t.body === 'function' ? t.body() : t.body))}</p><button data-act="tipOk">Got it</button>`;
  tipEl.hidden = false;
  if (t.id.startsWith('heart')) phoneNotes.open(tipEl); // (the heart's own lessons are read before they are put away, on a phone too)
  placeTip();
  noteSig = ''; placeNotices(); // (placed before it is first painted, so it never shows at one spot and then another)
}
/** A tip floats over the map's corner, or with the panel where that is open. (Re-placed every frame.) */
let tipPad = '';
function placeTip() {
  // In the full-window layout, while the side panel is open, the tip lies under the panel or over its foot, off the map
  // (the panel then gains that much room at its end, so its last rows can still be scrolled into sight). It is laid over
  // the panel, not put inside it: the panel is rebuilt as it changes, and a button rebuilt mid-click loses the click.
  const dock = !tipEl.hidden && inShell() && panelOpen();
  if (dock !== tipEl.classList.contains('onPanel')) { tipEl.classList.toggle('onPanel', dock); if (dock) tipEl.style.left = tipEl.style.top = tipEl.style.bottom = ''; noteSig = ''; }
  // (under the panel where it fits, or else over its foot)
  const h = dock ? tipEl.offsetHeight : 0, foot = dock ? panel.offsetTop + panel.offsetHeight - (panel.classList.contains('tipped') ? parseFloat(tipPad) || 0 : 0) : 0, under = dock && foot + h + 16 <= (panel.offsetParent as HTMLElement | null ?? document.body).clientHeight;
  if (dock) { const top = under ? `${foot + 8}px` : ''; if (tipEl.style.top !== top) { tipEl.style.top = top; tipEl.style.bottom = under ? 'auto' : ''; } }
  const pad = dock && !under ? `${h}px` : '';
  if (pad !== tipPad) { tipPad = pad; panel.classList.toggle('tipped', !!pad); panel.style.setProperty('--tip-h', pad || '0px'); }
}
tipEl.addEventListener('click', (e) => {
  if ((e.target as HTMLElement).closest('[data-act=tipOk]') && tipShown) tipKnown(tipShown); else openNote(tipEl);
});

/** What the game reports seeing and defeating goes into the permanent Field Guide. */
function recordDiscoveries() {
  if (practice) { s.seen = []; s.kills = []; return; }
  // a lymph node form reached for the first time (not in a replay or a duel: those are not the player's own nodes)
  // (the slip over the node says which)
  if (!watching && !s.attack) for (const n of s.nodes) if (n.level && recordForm(progress, n.type, n.level)) saveProgressNow();
  // a feat seen for the first time in the player's own game (the drawing names it when its kills really happen)
  if (!watching && !s.attack) for (const f of streakOf(s).feats.found) if (recordFeat(progress, f)) { saveProgressNow(); tellGuide('feat', FEATS[f as Feat].text); }
  if (!s.seen.length && !s.kills.length) return;
  if (!watching) for (const k of s.kills) if (CONFIG.pathogens[k.type].boss) note('bossWins', CONFIG.pathogens[k.type].name);
  if (watching || s.attack) { s.seen = []; s.kills = []; return; } // what a replay shows is not a discovery; duels keep clear of the Field Guide
  let changed = false;
  for (const t of s.seen) if (recordSeen(progress, t)) { changed = true; tellGuide('entry', CONFIG.pathogens[t].name); }
  for (const k of s.kills) {
    const r = recordKill(progress, k.type, k.method);
    if (r) changed = true;
    if (r === 'second') tellGuide('note', CONFIG.pathogens[k.type].name);
  }
  s.seen = []; s.kills = [];
  if (changed) saveProgressNow();
}

/** Play data for the game on screen: counted as started (by mode) when it is new, and the game seconds to its first
 *  kill and its first combination. A game reopened part-way (a reload, a retried wave) is not a new start. */
let firstsFor: { s: State | null; kill: boolean; combo: boolean } = { s: null, kill: false, combo: false };
const gameMode = (g: State) => (tut ? 'tutorial' : g.attack ? (g.duel?.side === 'defend' ? 'duel: defending' : 'duel: attacking') : g.daily ? 'Daily Outbreak' : g.endless ? 'endless' : 'career');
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
  if (watching || practice || s.attack || !gameShown || s.phase !== 'combat') return; // (in the tutorial its coach says what was seen, and nothing is added to the collection)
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
$('discovery').addEventListener('click', () => { if (openNote($('discovery'))) { discoveryT = 12; return; } $('discovery').hidden = true; discoveryT = 0; });
// ── Vessel inflammation: a vessel the nodes on it carry over a threshold is told once, as it happens ──
/** Each vessel's state when it was last looked at, for the game on screen. */
let inflSeen: { of: State | null; map: object | null; states: Record<VesselId, Inflammation> } = { of: null, map: null, states: {} };
/** A notice beside the vessel's mouth for a couple of seconds, a swell along its walls and a quiet cue: never for a game
 *  just loaded, started again or watched (it is taken as it stands), and never twice for one state. A node moved from one
 *  vessel to another can change both: the worse news is the one said, and both vessels are seen to change. */
function inflameWatch(now: number) {
  const here: Record<VesselId, Inflammation> = Object.fromEntries(map.ENTRY_IDS.map((e) => [e, inflammationOf(nodesOn(s, e))]));
  if (inflSeen.of !== s || inflSeen.map !== map.VESSELS || !gameShown || !!watching || planning() || s.phase !== 'prep') {
    if (inflSeen.of !== s || inflSeen.map !== map.VESSELS) clearCrossing();
    inflSeen = { of: s, map: map.VESSELS, states: here }; return;
  }
  const crossed = map.ENTRY_IDS.flatMap((e) => { const c = crossing(inflSeen.states[e] ?? 'stable', here[e]); return c ? [{ e, c }] : []; });
  if (!crossed.length) return;
  inflSeen.states = here;
  const rank = { bad: 0, warn: 1, good: 2, synergy: 3 } as const, [first, ...rest] = crossed.sort((a, b) => rank[a.c.tone] - rank[b.c.tone]), t = now / 1000;
  showCrossing(first.e, { title: first.c.title, body: first.c.body, state: first.c.state, good: first.c.tone === 'good' }, t);
  for (const x of rest) pulseVessel(x.e, x.c.state, t);
  sfx.inflame(first.c.tone === 'good' ? 'eased' : first.c.state === 'severe' ? 'severe' : 'inflamed');
  notices.say(`${vesselName(first.e)}: ${first.c.title}. ${first.c.body}`);
  lastSig = ''; // (the panel's forecast is rewritten with it)
}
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
  // Automatic: it steps down by itself when drawing is slow, and back up once the fighting has been smooth for a minute
  if (settings.graphics === 'auto') { if (autoStep(autoGraphics, ms, s.phase === 'combat')) { applySettings(settings); resize(); } return; }
  watchSlow.frames++; if (ms > SLOW_FRAME) watchSlow.slow++;
  const q = slowerQuality(settings.graphics, watchSlow.frames, watchSlow.slow);
  if (q) { watchSlow.told = true; toast(`The game is drawing slowly on this device. Settings → Graphics → ${QUALITY_NAME[q]} draws fewer effects at a lower resolution (Automatic chooses for you).`); }
  else if (watchSlow.frames >= 3600) watchSlow.told = true; // (smooth over a minute: no need to keep watching)
}
let slowT = 0, slowSeen: { s: State | null; n: number; big: number } = { s: null, n: 0, big: 0 };
function frame(now: number) {
  if (tooSoon(now - last)) { requestAnimationFrame(frame); return; }
  const realDt = Math.min(0.1, (now - last) / 1000);
  // how smoothly the game draws, while a game is on screen and running
  if (recording() && gameShown && !menuPage && !s.paused && !document.hidden) recordFrame(telemetry, now - last);
  if (gameShown && !menuPage && !s.paused && !document.hidden && (!watchSlow.told || settings.graphics === 'auto')) watchDrawing(now - last);
  if (recording() && !document.hidden) recordSeconds(telemetry, (now - last) / 1000);
  if (recording() && !watching && gameShown) firstsTick();
  awake(gameShown && !menuPage && (watching ? !watching.paused : s.phase === 'combat' && !s.paused));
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
  if (attack && s !== attack.state && !practice && !watching) attack = null; // the player has left the duel for another game (a practice and a replay come back to it)
  if (defend && s !== defend.state && !practice && !watching) defend = null;
  // a game on screen is recorded from the first moment it is shown (not the tutorial's or a practice, not a replay's)
  if (gameShown && !watching && !tut && !practice && !planning() && recordedFor !== s && (s.phase === 'prep' || s.phase === 'combat')) { recordedFor = s; beginRecording(s, replayTitle(), today()); }
  holdTick(now);
  if (!watching) tickCoach();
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
  recordDiscoveries(); recordCombos(); stormMoment(); inflameWatch(now);
  if (discoveryT > 0) { discoveryT -= realDt; if (discoveryT <= 0) $('discovery').hidden = true; }
  // (the coming wave's advice, as a note: only while the panel that says it is folded away, and once the last wave's card has gone.
  // The game's own word, a saved game's nodes moved: whatever the panel shows, whose line of it lies under what a phone, a tablet and
  // a small window show of the panel; it waits for a boss's card to be closed, which hides every note)
  const calm = gameShown && !menuPage && !tut && !watching && s.phase === 'prep';
  notices.tick(s, realDt, calm && !s.attack && !panelOpen() && !waveHidden(s) && $('waveSummary').hidden, calm && bossCard.hidden);
  refresh(now);
  updateInspect();
  describeMap();
  playSounds(s, dt);
  tips(realDt);
  // once an organ is won, ink the next one while the player reads the result, so it opens without a pause
  if (s.phase === 'victory' && !practice && preparedFor !== s.level + 1) { preparedFor = s.level + 1; prepareOrgan(s.level + 1); }
  requestAnimationFrame(frame);
}
resize();
// what the player must know about their save, said once, in plain words: no storage here, or a save that could not be read
if (!storageOk) setTimeout(() => toast('This browser is not keeping saves (private browsing, or storage is blocked or full): progress will last only until this page is closed. Settings has a backup you can copy out.'), 1400);
else if (loadedAs === 'unreadable') setTimeout(() => toast('Your saved game could not be read, so a new one was started. The old save was not erased: it is kept in this browser.'), 1400);
// a save brought up to date, or a link to a mode the game no longer has: said once, in plain words
if (career.migrated) { const m = career.migrated; delete career.migrated; saveNow(); setTimeout(() => toast(m), 900); }
else if (retiredLinkOpened) { retiredLinkOpened = false; setTimeout(() => toast('That link is to a mode the game no longer has. The Daily Outbreak is on the menu: a new one every day.'), 900); }
if (infectAtLoad) openInfection(infectAtLoad);
else openMenu(duelCodeOpen ? { page: 'duelCode' } : /[?&]duel=/.test(location.search) ? { page: 'duels', bad: true } : { page: 'main' });
// the game in progress is what Continue opens: make it ready while the menu is up
if (career.run) prepareOrgan(career.run.level);
refresh(performance.now());
booted = true;
requestAnimationFrame(frame);

// test hooks for driving the game from the console: the dev server only, never the published game
// installable and playable offline (the published site only: the dev server changes its files all the time)
// (offline play, on the game's own site only: never inside another site's frame, nor in the itch.io build, whose
// host is shared with other games)
if (import.meta.env.PROD && import.meta.env.VITE_TARGET !== 'itch' && window.top === window.self && 'serviceWorker' in navigator) window.addEventListener('load', () => { navigator.serviceWorker.register('./sw.js').catch(() => { /* still plays online */ }); });

if (import.meta.env.DEV) Object.assign(window, {
  __heart: () => s,
  // the tutorial's coach: its lesson and step, what the lesson builds and sends, whether time is held, the cell in hand
  __tut: () => (tut ? { ...tut, id: lessonOf(tut).id, build: lessonOf(tut).build?.type ?? null, site: lessonOf(tut).build?.site ?? null, unit: lessonOf(tut).send?.unit ?? null, vessel: lessonOf(tut).send?.vessel ?? null, combo: lessonOf(tut).combo ?? null, holds: tutorialHolds(tut, s), picked: view.target ?? null } : null),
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
    if (o.room) { lab = { room: o.room, ...(o.pick ? { pick: o.pick } : {}) }; openMenu({ page: 'shop' }); } else if (menuPage?.page === 'shop') renderLab(null);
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
  __advance: (sec: number) => { for (let t = 0; t < sec && !s.paused; t += STEP) { tickCoach(); if (tut && tutorialHolds(tut, s)) break; step(s, STEP); autosave(); } tickCoach(); refresh(performance.now()); return { phase: s.phase, wave: s.wave, hp: s.heartHp }; },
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
  // the vessels in play and the tags drawn on the map (the coming wave's, a boss's), for checking what lies over what
  __busy: () => [...new Set(comingSpawns().map((x) => map.entryOf(x.vessel)))],
  __tags: () => { const r = canvas.getBoundingClientRect(); return [...bossTags(s), ...waveTags(s)].map((b) => { const c = mapBox(vp.to, b); return { l: r.left + c.x - c.r, r: r.left + c.x + c.r, t: r.top + c.y - c.ry, b: r.top + c.y + c.ry }; }); },
  // a crowd of any kind put straight onto the map, for looking at how each family moves, its formation, the crowd's
  // one health bar and dense swarms: `groups` of { type, n, gap (map units between them), vessel (index of a vessel:
  // on an organ whose entries fork, each branch is one), at (how far along the first is), hp (a share of full health,
  // for coats and wear) }. The wave is started, its own
  // pathogens removed, and nothing more arrives. For looking only: such a game is not one a player could have.
  __swarm: (o: { level?: number; groups: { type: PathogenType; n: number; gap?: number; vessel?: number; at?: number; hp?: number }[]; nodes?: NodeType[] }) => {
    if (o.level != null) { if (practice) endPractice(false); unlocked = Math.max(unlocked, o.level + 1); const sp = s.speed; s = newGame(o.level, myPerks()); s.speed = sp; closeSite(); closeMenu(); gameShown = true; s.paused = false; lastSig = ''; overlaySig = ''; lastPhase = ''; organTagFor = ''; }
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
    if (o.level != null) { if (practice) endPractice(false); unlocked = Math.max(unlocked, o.level + 1); const sp = s.speed; s = newGame(o.level, myPerks()); s.speed = sp; closeSite(); closeMenu(); gameShown = true; s.paused = false; lastSig = ''; overlaySig = ''; lastPhase = ''; organTagFor = ''; }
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
// (the game is up: the page's own loading screen goes once its pictures are there: nothing is seen drawn one way and then another. A picture that comes later, or never,
// holds up nothing: the drawing made in code stands in for it)
void loadPictures(() => { refreshIcons(); repaintTitle(); }).then(() => document.getElementById('loading')?.remove());
