// One Body, One Life: a roguelike run through one patient's body. A seeded route of organs, a choice of two at each
// step, the body's health carried from organ to organ, a reward card (common, rare or legendary) after each organ
// won, and a finale back at the heart against the final boss. Lose an organ and the run is over. Pure: no DOM, and
// every draw comes from the run's own seed, so the same seed always offers the same route and the same cards.
import { CONFIG, LEVELS, NODE_TYPES, type Difficulty, type NodeType } from './config';
import { PATIENT_IDS, PATIENTS, withPatientPerks, type Perks, type PatientId } from './career';
import { CARDS, seeded, type Card } from './experiments';

export type Rarity = 'common' | 'rare' | 'legendary';
export interface RunCard { id: string; name: string; text: string; rarity: Rarity; perk?: (p: Perks) => Perks; body?: number }

export interface RogueRun {
  seed: number; patient: PatientId; difficulty: Difficulty;
  /** How many organs the run has (the last is the finale, the heart alone). */
  steps: number;
  /** The organs chosen so far, in order (the last is the one being played, while `playing`). */
  path: number[];
  /** An organ of the route is under way. */
  playing: boolean;
  /** The body's health, 0–100: each organ starts with that share of its own health. */
  body: number;
  /** Reward cards taken, in order; the three on offer after an organ won (null: none). */
  cards: string[]; offer: string[] | null;
  /** Each organ played: which, the health it ended with of its full, and the card taken after it. */
  log: { level: number; left: number; of: number; card?: string }[];
  /** Kills and leaks over the run, and gold it has paid. */
  kills: number; leaks: number; gold: number;
  started: string;
  /** Set when the run ends: won (the finale cleared) or lost, and on which step. */
  over?: { won: boolean; step: number; date: string };
  /** The Daily Outbreak's date, for that day's run (social.ts). */
  outbreak?: string;
  /** A challenger's result, for a run begun from their link: organs cleared, body, won. */
  vs?: { cleared: number; body: number; won: boolean };
}

export interface RogueRecord { steps: number; won: boolean; patient: PatientId; body: number; cards: number; date: string; seed: number }

const R = () => CONFIG.rogue;
/** The levels open at step i: a window that climbs the career as the run goes on, so later organs come later. */
/** (A shorter run, the Daily Outbreak's, climbs the same windows in fewer steps.) */
const tier = (i: number, steps: number) => { const T = R().tiers, t = T[Math.min(T.length - 1, Math.round(i * (T.length - 1) / Math.max(1, steps - 2)))]; return Array.from({ length: t[1] - t[0] + 1 }, (_, k) => t[0] + k).filter((l) => l < LEVELS.length); };

/** A new run, at its start. */
export function newRun(seed: number, patient: PatientId, difficulty: Difficulty, date: string, steps = R().steps): RogueRun {
  return { seed, patient, difficulty, steps, path: [], playing: false, body: 100, cards: [], offer: null, log: [], kills: 0, leaks: 0, gold: 0, started: date.slice(0, 10) };
}

/** The two organs offered at step i, from the seed: from that step's window of the career, none already played (the
 *  window widens to every organ if too few are left); the last step is the heart. */
export function choicesAt(r: RogueRun, i: number): number[] {
  if (i >= r.steps - 1) return [0];
  const played = new Set(r.path.slice(0, i));
  let pool = tier(i, r.steps).filter((l) => !played.has(l));
  if (pool.length < 2) pool = LEVELS.map((_, l) => l).filter((l) => l > 0 && !played.has(l));
  const rnd = seeded(r.seed, 1, i), pick: number[] = [];
  while (pick.length < 2 && pool.length) { const k = Math.floor(rnd() * pool.length); pick.push(pool[k]); pool.splice(k, 1); }
  return pick.sort((a, b) => a - b);
}

/** Patients a new run may be fought in (seeded): three, a harder one paying more gold. */
export function patientChoices(seed: number): PatientId[] {
  const rnd = seeded(seed, 2), pool = [...PATIENT_IDS], out: PatientId[] = [];
  while (out.length < 3) { const k = Math.floor(rnd() * pool.length); out.push(pool[k]); pool.splice(k, 1); }
  return out;
}

/** Which step the run is on (0 = the first organ), and whether it is the finale. */
export const stepOf = (r: RogueRun) => r.path.length - (r.playing ? 1 : 0);
export const isFinale = (r: RogueRun) => stepOf(r) === r.steps - 1;
/** The organs to choose between next (none while one is being played, or once the run is over or a card waits). */
export const nextChoices = (r: RogueRun) => (r.playing || r.over || r.offer ? [] : choicesAt(r, stepOf(r)));

/** Choose the next organ: it becomes the one being played. */
export function chooseOrgan(r: RogueRun, level: number): boolean {
  if (!nextChoices(r).includes(level)) return false;
  r.path.push(level); r.playing = true;
  return true;
}

/** The health an organ of the run starts with: the body's share of its own (never under `minStart` of it). */
export const startHp = (r: RogueRun, level: number) => Math.max(1, Math.round(LEVELS[level].hp * Math.max(R().minStart, r.body / 100)));

/** The perks a run's organ is played with: the career's base (its upgrades), the run's patient, and its cards. */
export function runPerks(base: Perks, r: RogueRun): Perks {
  let p: Perks = withPatientPerks({ ...base, mode: r.difficulty }, r.patient);
  for (const id of r.cards) p = cardOf(id)?.perk?.(p) ?? p;
  return p;
}

/** An organ of the run has ended. Won: the body pays a share of the health it lost, rests a little, and three cards
 *  are offered (or, after the finale, the run is won). Lost: the run is over. */
export function organDone(r: RogueRun, won: boolean, left: number, of: number, kills: number, leaks: number, gold: number, date: string) {
  if (!r.playing) return;
  r.playing = false;
  const level = r.path[r.path.length - 1];
  r.log.push({ level, left, of }); r.kills += kills; r.leaks += leaks; r.gold += gold;
  if (!won) { r.over = { won: false, step: r.path.length - 1, date: date.slice(0, 10) }; return; }
  const lost = of > 0 ? (1 - left / of) * 100 : 0;
  r.body = Math.max(1, Math.min(100, Math.round(r.body - lost * R().carry + R().rest)));
  if (r.path.length >= r.steps) { r.over = { won: true, step: r.path.length - 1, date: date.slice(0, 10) }; return; }
  r.offer = offerCards(r);
}

/** Take a card on offer (or none: `null`). */
export function takeCard(r: RogueRun, id: string | null): boolean {
  if (!r.offer) return false;
  if (id !== null) {
    const c = cardOf(id);
    if (!c || !r.offer.includes(id)) return false;
    r.cards.push(id);
    if (c.body) r.body = Math.min(100, r.body + c.body);
    if (r.log.length) r.log[r.log.length - 1].card = id;
  }
  r.offer = null;
  return true;
}

// ── Reward cards: the research cards that last (common, or rare), and the run's own ──
const dmg = (types: NodeType[], f: number) => (p: Perks): Perks => ({ ...p, dmg: Object.fromEntries(NODE_TYPES.map((t) => [t, p.dmg[t] * (types.includes(t) ? f : 1)])) as Record<NodeType, number> });
const add = (k: keyof Perks, n: number) => (p: Perks): Perks => ({ ...p, [k]: ((p[k] as number | undefined) ?? 0) + n });
const mul = (k: keyof Perks, f: number) => (p: Perks): Perks => ({ ...p, [k]: ((p[k] as number | undefined) ?? 1) * f });
const fromResearch = (c: Card): RunCard => ({ id: c.id, name: c.name, text: c.text.replace(/\.$/, '') + ', for the rest of the run.', rarity: c.rare ? 'rare' : 'common', perk: c.perk });
/** Every card a run can offer. Built on first use, not at load: rogue.ts and the research cards import each other
 *  through career.ts, so `CARDS` may not exist yet while this module loads. */
let cards: RunCard[] | null = null;
export const runCards = (): RunCard[] => (cards ??= [
  // the research cards that last (those that act once belong to a single organ; the antibiotic ones need the shop's)
  ...CARDS.filter((c) => c.perk && c.id !== 'abx' && c.id !== 'abxOther').map(fromResearch),
  { id: 'run-mend', name: 'Convalescence', text: 'The body regains 20 health.', rarity: 'common', body: 20 },
  { id: 'run-energy', name: 'Well fed', text: '30 more energy at the start of every organ.', rarity: 'common', perk: add('startEnergy', 30) },
  { id: 'run-mend-rare', name: 'Deep rest', text: 'The body regains 45 health.', rarity: 'rare', body: 45 },
  { id: 'run-stock', name: 'Trained reserves', text: 'Two white cells wait at the start of every organ.', rarity: 'rare', perk: (p) => ({ ...p, startStock: { ...p.startStock, white: (p.startStock?.white ?? 0) + 2 } }) },
  { id: 'run-memory', name: 'Memory B cells', text: 'Every lymph node deals 20% more damage.', rarity: 'legendary', perk: dmg([...NODE_TYPES], 1.2) },
  { id: 'run-thymus', name: 'Thymic education', text: 'Lymph nodes fire 10% more often, and levelling one up costs 10% less.', rarity: 'legendary', perk: (p) => mul('levelCost', 0.9)(mul('cooldown', 0.9)(p)) },
  { id: 'run-storm', name: 'Controlled inflammation', text: 'A cytokine storm harms the organ half as often, and heightened and storming activation each add 10% more damage.', rarity: 'legendary', perk: (p) => ({ ...p, stormEvery: (p.stormEvery ?? 1) * 2, actDamage: (p.actDamage ?? 0) + 0.1 }) },
  { id: 'run-marrow', name: 'Bone marrow transplant', text: 'Every cell costs 30% less, and 60 more energy at every organ\'s start.', rarity: 'legendary', perk: (p) => add('startEnergy', 60)(add('cheapCells', 3)(p)) },
]);
export const cardOf = (id: string) => runCards().find((c) => c.id === id);

/** Three cards after an organ won, none already taken (bar the mending ones), by rarity's weight. */
export function offerCards(r: RogueRun): string[] {
  const rnd = seeded(r.seed, 3, r.path.length), W = R().weights;
  const pool = runCards().filter((c) => c.body || !r.cards.includes(c.id)), out: string[] = [];
  while (out.length < 3 && pool.length) {
    const w = pool.map((c) => W[c.rarity]), total = w.reduce((a, b) => a + b, 0);
    let x = rnd() * total, i = 0;
    while (x >= w[i]) { x -= w[i]; i++; }
    out.push(pool[i].id); pool.splice(i, 1);
  }
  return out;
}

/** The run's place on the record of runs (kept to the best `board`): furthest first, a win above all, then the body
 *  left. Returns its place (1 = best) or 0. */
export function recordRun(board: RogueRecord[], r: RogueRun): { board: RogueRecord[]; place: number } {
  const rec: RogueRecord = { steps: r.log.filter((x) => x.left > 0).length, won: !!r.over?.won, patient: r.patient, body: r.body, cards: r.cards.length, date: r.over?.date ?? r.started, seed: r.seed };
  const all = [...board, rec].sort((a, b) => Number(b.won) - Number(a.won) || b.steps - a.steps || b.body - a.body);
  const kept = all.slice(0, R().board);
  return { board: kept, place: kept.indexOf(rec) + 1 };
}

/** Gold a run pays when it ends: a share for every organ cleared, more for a win, × the patient's gold. */
export const runGold = (r: RogueRun) => Math.round((R().goldPerOrgan * r.log.filter((x) => x.left > 0).length + (r.over?.won ? R().winGold : 0)) * PATIENTS[r.patient].gold * R().modeGold[r.difficulty] * (r.outbreak ? R().outbreakGold : 1));

/** A saved run, checked: anything malformed is dropped (null). */
export function readRun(o: unknown): RogueRun | null {
  const r = o as RogueRun;
  if (!r || typeof r !== 'object' || !Number.isFinite(r.seed) || !PATIENT_IDS.includes(r.patient) || !Number.isInteger(r.steps) || r.steps < 2 || !Array.isArray(r.path) || !Array.isArray(r.cards) || !Array.isArray(r.log)) return null;
  if (!r.path.every((l) => Number.isInteger(l) && l >= 0 && l < LEVELS.length)) return null;
  return { ...r, body: Math.max(1, Math.min(100, Number(r.body) || 100)), cards: r.cards.filter((id) => typeof id === 'string' && !!cardOf(id)), offer: Array.isArray(r.offer) ? r.offer.filter((id) => !!cardOf(id)) : null, kills: r.kills | 0, leaks: r.leaks | 0, gold: r.gold | 0,
    outbreak: typeof r.outbreak === 'string' ? r.outbreak.slice(0, 10) : undefined,
    vs: r.vs && typeof r.vs === 'object' ? { cleared: Math.max(0, r.vs.cleared | 0), body: Math.max(0, Math.min(100, r.vs.body | 0)), won: !!r.vs.won } : undefined };
}
