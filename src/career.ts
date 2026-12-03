// The career: gold, purchases, organs cleared and the game in progress, saved in one versioned
// localStorage entry. No DOM here, so it is tested directly; the store is passed in.
import { CONFIG, LEVELS, BACTERIA, DIFFICULTIES, type BacteriumType, type Difficulty, type NodeType, type PathogenType } from './config';
import type { State, RunStats, Unit } from './sim';

/** Things gold can buy (Stage 3 prices them). */
export type UpgradeId =
  | 'dmg-igm' | 'dmg-igg' | 'dmg-iga' | 'dmg-ige'
  | 'cells' | 'extraNode' | 'cheapFirst' | 'antibiotic';

/** Node damage: +5% per level, over 10 levels. Permanent, and apart from levelling a node up during an organ. */
export const DMG_STEP = 0.05;
const DMG_PRICES = [20, 30, 40, 50, 60, 70, 80, 90, 100, 110];

/** The shop: what each upgrade is called, does and costs per level. IgG targets are not sold: S. aureus is always
 *  there, and any other is borrowed for one organ with energy. */
export const UPGRADES: Record<UpgradeId, { name: string; blurb: string; prices: number[] }> = {
  'dmg-igm': { name: 'IgM damage', blurb: '+5% damage for every IgM node, per level.', prices: DMG_PRICES },
  'dmg-igg': { name: 'IgG damage', blurb: '+5% damage for every IgG node, per level.', prices: DMG_PRICES },
  'dmg-iga': { name: 'IgA damage', blurb: '+5% damage for every IgA node, per level.', prices: DMG_PRICES },
  'dmg-ige': { name: 'IgE damage', blurb: '+5% damage for every IgE node, per level.', prices: DMG_PRICES },
  cells: { name: 'Cheaper cells', blurb: 'White cells, neutrophils, basophils and mast cells cost 10% less energy, per level.', prices: [100, 200] },
  extraNode: { name: 'Extra starting node', blurb: 'Every organ starts with one more IgM node already placed.', prices: [150] },
  cheapFirst: { name: 'Cheaper first node', blurb: 'The first node you place in each build phase costs half.', prices: [150] },
  antibiotic: { name: 'Local antibiotics', blurb: 'Once a wave, treat one vessel with vancomycin (strong on Gram-positive bacteria) or gentamicin (strong on Gram-negative). Pick the one that matches what is coming.', prices: [300] },
};

/** What the career's upgrades do in play. */
export interface Perks {
  /** Damage multiplier per node type. */
  dmg: Record<NodeType, number>;
  /** IgG targets there without borrowing: S. aureus for a career (Attack mode's defender is given more). */
  targets: BacteriumType[];
  /** The career's difficulty mode. */
  mode: Difficulty;
  /** Levels of the shop's cheaper cells (10% off each). */
  cheapCells: number;
  extraNode: boolean;
  cheapFirst: boolean;
  /** The local antibiotics are bought. */
  antibiotic?: boolean;
}
export const NO_PERKS: Perks = { dmg: { igm: 1, igg: 1, iga: 1, ige: 1 }, targets: ['saureus'], mode: 'normal', cheapCells: 0, extraNode: false, cheapFirst: false, antibiotic: false };

export function perksOf(c: Career): Perks {
  const lvl = (id: UpgradeId) => c.bought[id] ?? 0;
  const dmg = (t: NodeType) => Math.round((1 + DMG_STEP * lvl(`dmg-${t}` as UpgradeId)) * 100) / 100;
  return {
    dmg: { igm: dmg('igm'), igg: dmg('igg'), iga: dmg('iga'), ige: dmg('ige') },
    targets: ['saureus'], mode: c.difficulty, cheapCells: lvl('cells'), extraNode: lvl('extraNode') > 0, cheapFirst: lvl('cheapFirst') > 0,
    antibiotic: lvl('antibiotic') > 0,
  };
}

/** The bacteria an organ's waves bring (bosses counted as their species), in order of first appearance. */
export function organBacteria(level: number): BacteriumType[] {
  const out: BacteriumType[] = [];
  for (const w of LEVELS[level].waves) for (const g of w.groups) {
    const sp = CONFIG.pathogens[g.type].taxon?.species;
    if (sp && !out.includes(sp)) out.push(sp);
  }
  return out;
}

/** An organ's bacteria that need an IgG target borrowed (all but S. aureus, for a career). */
export const missingTargets = (level: number, perks: Perks): BacteriumType[] => organBacteria(level).filter((b) => !perks.targets.includes(b));

/** Gold for winning organ `level` (0-based) with `healthLeft`: full on the first clear, a quarter on a replay, scaled
 *  by the difficulty. */
export function goldFor(level: number, healthLeft: number, firstClear: boolean, mode: Difficulty = 'normal'): number {
  const full = Math.round((CONFIG.goldPerOrgan * (level + 1) + 4 * healthLeft) * CONFIG.difficulty[mode].gold);
  return firstClear ? full : Math.floor(full / 4);
}

export function buyCheck(c: Career, id: UpgradeId): { ok: boolean; reason: string; price: number } {
  const prices = UPGRADES[id].prices, have = c.bought[id] ?? 0;
  if (have >= prices.length) return { ok: false, reason: 'Already at the top level.', price: 0 };
  if (c.gold < prices[have]) return { ok: false, reason: 'Not enough gold.', price: prices[have] };
  return { ok: true, reason: '', price: prices[have] };
}
export function buy(c: Career, id: UpgradeId): { ok: boolean; reason: string } {
  const chk = buyCheck(c, id);
  if (!chk.ok) return { ok: false, reason: chk.reason };
  c.gold -= chk.price;
  c.bought[id] = (c.bought[id] ?? 0) + 1;
  return { ok: true, reason: '' };
}

/** A build phase, enough to put the player back where they were. */
export interface RunSave {
  level: number; wave: number; heartHp: number; energy: number;
  /** (Old saves: NO, no longer used.) */
  no?: number;
  nodes: { site: string; type: NodeType; targets: BacteriumType[]; wavesFought: number; kills?: number; level?: 2 | 3; levelPaid?: number; paid?: number; discounted?: boolean }[];
  /** Lymph vessels from an older version (no longer built; ignored). */
  lymph?: [string, string][];
  /** This game's shuffle of the vessels the pathogens take (absent: as listed). */
  vary?: number;
  /** Gold earned so far on this organ, paid when it ends. */
  goldEarned?: number;
  /** IgG targets borrowed for this organ. */
  borrowed?: BacteriumType[];
  /** Liver: where the gallbladder's bile fell (it has burst if any). */
  bile?: { x: number; y: number }[];
  /** An endless run: which stage this organ is (absent: an ordinary organ). */
  stage?: number;
  /** White cells bought with gold for this organ. */
  /** (Old saves: white cells bought for the organ; no longer sold, so ignored.) */
  extraCells?: number;
  /** Cells bought (or given) and not yet sent, by kind. */
  stock?: Partial<Record<Unit, number>>;
  /** The lymphocyte's level for the organ (1 when absent). */
  lymphoLevel?: number;
  /** (Old saves: mast cells bought and not yet sent.) */
  mastStock?: number;
  /** Infections lodged in the organ, by kind. */
  lodged?: Partial<Record<PathogenType, number>>;
  /** Saved since every vessel started with a free IgM (older saves get theirs when they are continued). */
  freeNodes?: boolean;
  /** What happened in this organ so far, for its mastery seals. */
  stats?: RunStats;
}

export interface Career {
  version: 1;
  gold: number;
  /** The organs, in order, as this save numbers them (`cleared`, `best` and `run.level` count in this order). */
  organs?: string[];
  /** Per organ: cleared at least once. */
  cleared: boolean[];
  /** Per organ: the most organ health left on a win. */
  best: number[];
  /** Upgrade levels bought. */
  bought: Partial<Record<UpgradeId, number>>;
  /** 2: the shop of ten +5% damage levels and no IgG targets. Older careers are converted when read. */
  shop?: 2;
  /** The game in progress, saved at the start of each build phase; null when none. */
  run: RunSave | null;
  /** The heart's guided first wave has been finished or skipped. */
  tutorialSeen: boolean;
  /** One-time tips already shown (each new rule is explained once, the first time it matters). */
  tips: string[];
  /** The difficulty mode, chosen when the career began. */
  difficulty: Difficulty;
  /** Endless: your best runs at each difficulty, furthest first. */
  endless: Partial<Record<Difficulty, EndlessRun[]>>;
}

/** One endless run on the leaderboard: stages (organs) cleared, waves into the stage it fell on, and the date, so a
 *  board reads as a history. */
export interface EndlessRun { stages: number; waves: number; date: string }

/** Where things are kept. localStorage, or a stand-in in tests. */
export interface KV { get(k: string): string | null; set(k: string, v: string): void }

export const SAVE_KEY = 'dth-career-v1';
/** An unreadable (or newer) save is copied here before a fresh career replaces it, so it is never lost. */
export const BACKUP_KEY = 'dth-career-unreadable';

export function freshCareer(): Career {
  const n = LEVELS.length;
  return { version: 1, organs: LEVELS.map((L) => L.id), gold: 0, cleared: Array(n).fill(false), best: Array(n).fill(0), bought: {}, shop: 2, run: null, tutorialSeen: false, tips: [], difficulty: 'normal', endless: {} };
}

const safeGet = (kv: KV, k: string) => { try { return kv.get(k); } catch { return null; } };
const safeSet = (kv: KV, k: string, v: string) => { try { kv.set(k, v); } catch { /* no storage: this visit only */ } };

export function loadCareer(kv: KV): Career {
  const raw = safeGet(kv, SAVE_KEY);
  if (raw != null) {
    const c = parse(raw);
    if (c) return c;
    // unreadable, or from a newer version: keep it aside (beside any kept before), play on with a fresh career
    keepAside(kv, raw);
    return freshCareer();
  }
  // older saves kept only how many organs were unlocked (one more than cleared)
  const c = freshCareer();
  const unlocked = Number(safeGet(kv, 'dth-unlocked'));
  if (Number.isFinite(unlocked)) for (let i = 0; i < Math.min(LEVELS.length, unlocked - 1); i++) c.cleared[i] = true;
  return c;
}

/** Copy an unreadable save to the first free backup slot (dth-career-unreadable, -2, -3 …), unless it is already kept. */
function keepAside(kv: KV, raw: string) {
  for (let i = 1; i <= 20; i++) {
    const key = i === 1 ? BACKUP_KEY : `${BACKUP_KEY}-${i}`, have = safeGet(kv, key);
    if (have === raw) return;
    if (have == null) { safeSet(kv, key, raw); return; }
  }
}

export function saveCareer(kv: KV, c: Career): void { safeSet(kv, SAVE_KEY, JSON.stringify(c)); }

// ── Backup: the whole career as one code to copy, and back again on another device or browser ──
const CODE_PREFIX = 'DTH1.';
/** The career as a code: a prefix and the save, base64 (letters, digits, + / =), safe to paste anywhere. */
export function exportCareer(c: Career): string {
  const bytes = new TextEncoder().encode(JSON.stringify(c));
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return CODE_PREFIX + btoa(bin);
}
/** A career from a code made by `exportCareer` (spaces and line breaks ignored); null if it is not one. */
export function importCareer(code: string): Career | null {
  const t = code.replace(/\s+/g, '');
  if (!t.startsWith(CODE_PREFIX)) return null;
  try {
    const bin = atob(t.slice(CODE_PREFIX.length)), bytes = Uint8Array.from(bin, (ch) => ch.charCodeAt(0));
    return parse(new TextDecoder().decode(bytes));
  } catch { return null; }
}

/** Read a stored career, filling in anything missing; null if it is not a version-1 career. */
function parse(raw: string): Career | null {
  let v: unknown;
  try { v = JSON.parse(raw); } catch { return null; }
  if (!v || typeof v !== 'object' || (v as { version?: unknown }).version !== 1) return null;
  const o = v as Partial<Career>, c = freshCareer();
  if (typeof o.gold === 'number' && o.gold >= 0) c.gold = Math.floor(o.gold);
  // the save's organs may be in another order, or include one the game no longer has (the brain, removed): each
  // organ's record goes to that organ, wherever it is now; records of organs that are gone are dropped
  const from = savedOrgans(o), to = (i: number) => LEVELS.findIndex((L) => L.id === from[i]);
  if (Array.isArray(o.cleared)) o.cleared.forEach((x, i) => { const j = to(i); if (j >= 0) c.cleared[j] = x === true; });
  if (Array.isArray(o.best)) o.best.forEach((x, i) => { const j = to(i); if (j >= 0 && typeof x === 'number') c.best[j] = x; });
  const moved = from.length !== LEVELS.length || from.some((id, i) => LEVELS[i].id !== id);
  // only known upgrades, at whole-number levels, capped at the top level
  const oldShop = o.shop !== 2;
  if (o.bought && typeof o.bought === 'object') for (const [k, n] of Object.entries(o.bought)) {
    if (!Number.isInteger(n) || (n as number) < 1) continue;
    // the old shop: IgG targets (120 gold), broad IgG (400) and dual-target IgG (its forerunner) are no longer sold,
    // and their gold comes back; its damage levels were +15% each, now three of +5%
    if (oldShop && (k.startsWith('target-') || k === 'broad' || k === 'dual')) { if (k !== 'dual' || !(o.bought as Record<string, unknown>).broad) c.gold += k.startsWith('target-') ? 120 : 400; continue; }
    if (k === 'no') { c.bought.cells = Math.min(n as number, UPGRADES.cells.prices.length); continue; } // More NO became Cheaper cells
    if (!Object.prototype.hasOwnProperty.call(UPGRADES, k)) continue;
    const lv = oldShop && k.startsWith('dmg-') ? (n as number) * 3 : (n as number);
    c.bought[k as UpgradeId] = Math.min(lv, UPGRADES[k as UpgradeId].prices.length);
  }
  c.run = null;
  if (o.run && typeof o.run === 'object' && Number.isInteger((o.run as RunSave).level)) {
    const r = { ...(o.run as RunSave) }, j = to(r.level);
    // an organ's game carries on at that organ (none if the organ is gone); an endless run is numbered by stage over
    // the whole round of organs, so it can't carry on across a change to them
    if (j >= 0 && !(moved && r.stage)) { r.level = j; c.run = validRun(r) ? r : null; }
    // from the old shop: an IgG aimed at a target that was bought for good keeps it, borrowed for that organ
    if (c.run && oldShop) {
      const keep = new Set([...(c.run.borrowed ?? []), ...c.run.nodes.filter((n) => n.type === 'igg').flatMap((n) => n.targets).filter((b) => b !== 'saureus')]);
      c.run = { ...c.run, borrowed: [...keep] };
    }
  }
  // a run from the old one-organ endless (it had no stages) can't be continued in the endless of organ after organ
  if (c.run && (c.run as { endless?: unknown }).endless === true && !c.run.stage) c.run = null;
  // older saves had no flag: a player who has cleared an organ has no need of the tutorial
  c.tutorialSeen = typeof o.tutorialSeen === 'boolean' ? o.tutorialSeen : c.cleared.some(Boolean);
  c.tips = Array.isArray(o.tips) ? o.tips.filter((x): x is string => typeof x === 'string').slice(0, 50) : [];
  c.difficulty = DIFFICULTIES.includes(o.difficulty as Difficulty) ? o.difficulty as Difficulty : 'normal';
  // endless boards, one per difficulty: whole non-negative counts and a date (boards from the old one-organ endless,
  // kept by organ, don't carry over)
  if (o.endless && typeof o.endless === 'object') for (const d of DIFFICULTIES) {
    const runs = (o.endless as Record<string, unknown>)[d];
    if (!Array.isArray(runs)) continue;
    const ok = (r: EndlessRun) => !!r && Number.isInteger(r.stages) && r.stages >= 0 && Number.isInteger(r.waves) && r.waves >= 0 && typeof r.date === 'string';
    c.endless[d] = runs.filter(ok).map((r) => ({ stages: r.stages, waves: r.waves, date: r.date.slice(0, 10) })).sort(byDistance).slice(0, CONFIG.endless.boardSize);
  }
  return c;
}

/** The organs of the old eleven, in order, for saves made before the order was recorded (the brain was third). */
const ELEVEN = ['heart', 'lungs', 'brain', 'liver', 'kidney', 'spleen', 'marrow', 'stomach', 'lymphnode', 'skin', 'eye'];
function savedOrgans(o: Partial<Career>): string[] {
  if (Array.isArray(o.organs) && o.organs.every((x) => typeof x === 'string')) return o.organs;
  // saves made before the order was recorded grew one organ at a time, always in the old order (the brain third)
  if (!Array.isArray(o.cleared)) return LEVELS.map((L) => L.id);   // nothing to go by: today's order
  return ELEVEN.slice(0, Math.min(o.cleared.length, ELEVEN.length));
}

function validRun(r: unknown): r is RunSave {
  if (!r || typeof r !== 'object') return false;
  const x = r as RunSave;
  return Number.isInteger(x.level) && x.level >= 0 && x.level < LEVELS.length
    && [x.wave, x.heartHp, x.energy].every((n) => typeof n === 'number' && Number.isFinite(n)) && Array.isArray(x.nodes)
    && x.nodes.every((n) => n && typeof n.site === 'string' && typeof n.type === 'string' && Array.isArray(n.targets)
      && n.targets.every((b) => (BACTERIA as string[]).includes(b)))
    && (x.borrowed === undefined || (Array.isArray(x.borrowed) && x.borrowed.every((b) => (BACTERIA as string[]).includes(b))))
    // the newer fields: whole, non-negative counts where present
    && [x.stage, x.extraCells, x.mastStock, x.vary, x.goldEarned, x.lymphoLevel].every((n) => n === undefined || (Number.isInteger(n) && n >= 0))
    && (x.stock === undefined || (typeof x.stock === 'object' && x.stock !== null && Object.values(x.stock).every((n) => Number.isInteger(n) && (n as number) >= 0)))
    && (x.lymph === undefined || (Array.isArray(x.lymph) && x.lymph.every((p) => Array.isArray(p) && p.length === 2 && p.every((v) => typeof v === 'string'))))
    && (x.lodged === undefined || (typeof x.lodged === 'object' && x.lodged !== null && Object.values(x.lodged).every((n) => Number.isInteger(n) && (n as number) >= 0)));
}

/** Furthest first: more stages, then more waves into the next. */
const byDistance = (a: EndlessRun, b: EndlessRun) => b.stages - a.stages || b.waves - a.waves;

/** Endless opens once the last organ, the eye, has been cleared. */
export const endlessOpen = (c: Career) => !!c.cleared[LEVELS.length - 1];

/** How many organs can be played: every cleared one, and the next. */
export function unlockedCount(c: Career): number {
  const cleared = c.cleared.filter(Boolean).length;
  return Math.min(LEVELS.length, cleared + 1);
}

export function snapshot(s: State): RunSave {
  return {
    level: s.level, wave: s.wave, heartHp: s.heartHp, energy: s.energy,
    nodes: s.nodes.map((n) => ({ site: n.site, type: n.type, targets: [...n.targets], wavesFought: n.wavesFought, ...(n.kills ? { kills: n.kills } : {}), ...(n.level ? { level: n.level, levelPaid: n.levelPaid ?? 0 } : {}), ...(n.paid != null ? { paid: n.paid, discounted: !!n.discounted } : {}) })),
    borrowed: [...s.borrowed],
    bile: s.bile.map((p) => ({ x: p.x, y: p.y })),
    freeNodes: true,
    ...(s.stage ? { stage: s.stage } : {}),
    ...(Object.values(s.stock).some(Boolean) ? { stock: { ...s.stock } } : {}),
    ...(s.lymphoLevel > 1 ? { lymphoLevel: s.lymphoLevel } : {}),
    ...(Object.keys(s.lodged).length ? { lodged: { ...s.lodged } } : {}),
    ...(s.vary ? { vary: s.vary } : {}),
    ...(s.goldEarned ? { goldEarned: s.goldEarned } : {}),
    stats: JSON.parse(JSON.stringify(s.stats)) as RunStats,
  };
}

/** Put a finished endless run on its difficulty's board (kept to the best `boardSize`). Returns its place (1 = best),
 *  or 0 if it didn't make the board. */
export function recordEndless(c: Career, stages: number, waves: number, date: string): number {
  const run = { stages, waves, date: date.slice(0, 10) };
  // a stable sort with the new run last: on a tie, the earlier run stays ahead
  const board = [...(c.endless[c.difficulty] ?? []), run].sort(byDistance);
  c.endless[c.difficulty] = board.slice(0, CONFIG.endless.boardSize);
  return c.endless[c.difficulty]!.indexOf(run) + 1;
}

/** Where the last endless run placed on its board (1 = best, 0 = off it), for the end screen. */
export let lastPlace = 0;

/** An organ was won or lost: record it, pay the gold earned for every wave cleared (and a bonus for a win) and end the
 *  run. Returns the gold paid. In endless, a stage won pays its waves and the run goes on (the caller starts the next
 *  stage); a stage lost pays its waves and ends the run, which goes on the leaderboard. */
/** Gold the last failed organ cost (0 after a win, or an endless run). */
export let lastGoldLost = 0;
export function onOrganEnd(c: Career, s: State, date = new Date().toISOString()): number {
  lastGoldLost = 0;
  let paid = s.goldEarned;
  c.gold += paid;
  if (s.endless) {
    if (s.phase === 'victory') {
      // the run goes on: saved as the next stage's start, so leaving now and coming back carries on from there
      const k = s.stage + 1, next = LEVELS[(k - 1) % LEVELS.length];
      c.run = { level: (k - 1) % LEVELS.length, wave: 1, heartHp: next.hp, energy: Math.round(next.startEnergy * CONFIG.difficulty[c.difficulty].energy), nodes: [], stage: k, ...(s.vary ? { vary: s.vary + k } : {}) };
      return paid;
    }
    lastPlace = recordEndless(c, s.stage - 1, Math.max(0, s.wave - 1), date);
    c.run = null;
    return paid;
  }
  // failing an organ costs a share of the gold held (after its waves are paid): what the next try can buy is less
  if (s.phase === 'defeat') {
    lastGoldLost = Math.floor(c.gold * CONFIG.defeatGoldLoss);
    c.gold -= lastGoldLost;
  }
  if (s.phase === 'victory') {
    const bonus = goldFor(s.level, s.heartHp, !c.cleared[s.level], c.difficulty);
    c.gold += bonus; paid += bonus;
    c.cleared[s.level] = true;
    c.best[s.level] = Math.max(c.best[s.level] ?? 0, s.heartHp);
  }
  c.run = null;
  return paid;
}
