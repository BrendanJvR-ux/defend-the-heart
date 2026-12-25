// Permanent progress, kept in this browser apart from the career (it survives new careers): organ mastery seals,
// the Pathogen Field Guide (kinds seen, and the methods each has been defeated by), Stewardship and the antibiotic
// treatment it unlocks. No DOM here; the store is passed in, as for the career.
import { CONFIG, LEVELS, type NodeType, type PathogenType } from './config';
import { ALL_FORMS, formKey } from './evolution';
import { FEAT_IDS } from './combatFeel';
import { type Career, exportCareer, importCareer } from './career';
import { safeGet, safeSet, type KV } from './store';
import type { KillMethod } from './sim';

export interface Progress {
  version: 1;
  /** Per organ id: the seals earned ('clear' and the organ's two tactical seals). */
  seals: Record<string, string[]>;
  /** Pathogen kinds seen on the battlefield, and per kind the methods that have defeated one. */
  seen: PathogenType[];
  methods: Partial<Record<PathogenType, KillMethod[]>>;
  /** Lymph node forms found (src/evolution.ts: "igm:2"), each the first time one of the player's nodes reached it. */
  forms?: string[];
  /** Feats seen in play (src/combatFeel.ts: "bound", "perfect", "team", "clear"), each the first time. */
  feats?: string[];
  /** Stewardship earned: the Burst treatment can be chosen (`abxProfile`). */
  stewardship: boolean;
  abxProfile: 'standard' | 'burst';
}

export const PROGRESS_KEY = 'dth-progress-v1';
/** Methods the Field Guide records (acid and other organ effects don't count). */
export const GUIDE_METHODS: KillMethod[] = ['node', 'cell', 'pulse', 'antibiotic'];
export const METHOD_NAMES: Record<KillMethod, string> = { node: 'your lymph nodes', cell: 'a white cell, lymphocyte or mast cell', pulse: 'a neutrophil', antibiotic: 'an antibiotic', organ: 'the organ itself' };

export const freshProgress = (): Progress => ({ version: 1, seals: {}, seen: [], methods: {}, stewardship: false, abxProfile: 'standard' });

/** The methods that can defeat a kind at all: none of your cells reaches what ignores them, and neutrophils and the
 *  antibiotics are for bacteria only. */
export function methodsFor(type: PathogenType): KillMethod[] {
  const st = CONFIG.pathogens[type];
  return GUIDE_METHODS.filter((m) => (m === 'cell' ? !st.ignoresCells : m === 'pulse' ? !!st.taxon && !st.ignoresCells : m === 'antibiotic' ? !!st.taxon : true));
}
/** How many of them give a kind's second discovery: two, or the one there is. */
export const discoveriesFor = (type: PathogenType) => Math.min(2, methodsFor(type).length);

/** Read progress, keeping only what makes sense; then grant the first-clear seal for every organ the career has
 *  cleared (older careers predate the seals). */
export function loadProgress(kv: KV, career?: Career): Progress {
  const p = parseProgress(safeGet(kv, PROGRESS_KEY)) ?? freshProgress();
  if (career) LEVELS.forEach((L, i) => { if (career.cleared[i]) grant(p, L.id, ['clear']); });
  return p;
}
export function parseProgress(raw: string | null): Progress | null {
  if (!raw) return null;
  let o: Partial<Progress>;
  try { o = JSON.parse(raw); } catch { return null; }
  if (!o || typeof o !== 'object' || o.version !== 1) return null;
  const p = freshProgress(), kinds = Object.keys(CONFIG.pathogens) as PathogenType[], organs: string[] = LEVELS.map((L) => L.id);
  if (o.seals && typeof o.seals === 'object') for (const [id, list] of Object.entries(o.seals)) if (organs.includes(id) && Array.isArray(list)) p.seals[id] = [...new Set(list.filter((x) => typeof x === 'string'))];
  if (Array.isArray(o.seen)) p.seen = [...new Set(o.seen.filter((t) => kinds.includes(t)))];
  if (o.methods && typeof o.methods === 'object') for (const [t, list] of Object.entries(o.methods)) if (kinds.includes(t as PathogenType) && Array.isArray(list)) p.methods[t as PathogenType] = [...new Set(list.filter((m) => GUIDE_METHODS.includes(m)))];
  if (Array.isArray(o.forms)) { const f = [...new Set(o.forms.filter((k) => ALL_FORMS.includes(k)))]; if (f.length) p.forms = f; }
  if (Array.isArray(o.feats)) { const f = [...new Set(o.feats.filter((k) => (FEAT_IDS as string[]).includes(k)))]; if (f.length) p.feats = f; }
  p.stewardship = o.stewardship === true;
  p.abxProfile = o.abxProfile === 'burst' && p.stewardship ? 'burst' : 'standard';
  return p;
}
export function saveProgress(kv: KV, p: Progress) { safeSet(kv, PROGRESS_KEY, JSON.stringify(p)); }

/** Add seals to an organ; returns the ones that are new. */
export function grant(p: Progress, organ: string, ids: string[]): string[] {
  const have = (p.seals[organ] ??= []), fresh = ids.filter((x) => !have.includes(x));
  have.push(...fresh);
  return fresh;
}
/** A feat seen in play: true the first time. */
export function recordFeat(p: Progress, f: string): boolean {
  if (!(FEAT_IDS as string[]).includes(f)) return false;
  const list = (p.feats ??= []);
  if (list.includes(f)) return false;
  list.push(f); return true;
}
/** A lymph node form reached (levels 2 and 3; level 1 is always known): true the first time. */
export function recordForm(p: Progress, t: NodeType, level: number): boolean {
  if (level < 2) return false;
  const k = formKey(t, level), list = (p.forms ??= []);
  if (list.includes(k)) return false;
  list.push(k); return true;
}
/** A kind seen on the battlefield: true the first time. */
export function recordSeen(p: Progress, t: PathogenType): boolean {
  if (p.seen.includes(t)) return false;
  p.seen.push(t); return true;
}
/** A kind defeated by a method: 'second' when that is all its second discovery takes. */
export function recordKill(p: Progress, t: PathogenType, m: KillMethod): 'new' | 'second' | null {
  if (!methodsFor(t).includes(m)) return null;
  recordSeen(p, t);
  const list = (p.methods[t] ??= []);
  if (list.includes(m)) return null;
  list.push(m);
  return list.length === discoveriesFor(t) ? 'second' : 'new';
}
/** Something a game added to the Field Guide: a pathogen met for the first time, a feat, or a pathogen's second note;
 *  and in which wave. */
export interface GuideNews { kind: 'entry' | 'feat' | 'note'; name: string; wave: number }
/** The news in one sentence: what was met and done by name, then whose second notes; `most` names, and how many more. */
export function guideNewsText(news: readonly GuideNews[], most = 5): string {
  const named = news.filter((x) => x.kind !== 'note').map((x) => x.name), notes = news.filter((x) => x.kind === 'note' && !named.includes(x.name)).map((x) => x.name);
  const all = [...named, ...notes], shown = all.slice(0, most), list = (xs: string[]) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}` : xs[0] ?? '');
  const parts = shown.slice(0, named.length), noted = shown.slice(named.length);
  if (noted.length) parts.push(`a second note on ${list(noted)}`);
  if (all.length > most) parts.push(`${all.length - most} more`);
  return list(parts);
}
export const secondDiscovery = (p: Progress, t: PathogenType) => (p.methods[t]?.length ?? 0) >= discoveriesFor(t);

// ── Backup: the career and the permanent progress together ──
const BOTH = 'DTH2.';
export function exportBackup(c: Career, p: Progress): string {
  const bytes = new TextEncoder().encode(JSON.stringify({ career: c, progress: p }));
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return BOTH + btoa(bin);
}
/** A backup code back: the career, and the progress if the code carries it (older DTH1 codes don't). */
export function importBackup(code: string): { career: Career; progress: Progress | null } | null {
  const t = code.replace(/\s+/g, '');
  if (t.startsWith('DTH1.')) { const c = importCareer(t); return c ? { career: c, progress: null } : null; }
  if (!t.startsWith(BOTH)) return null;
  try {
    const bin = atob(t.slice(BOTH.length)), o = JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, (ch) => ch.charCodeAt(0))));
    // the career goes through the same checks as any saved career
    const career = o && typeof o.career === 'object' ? importCareer(exportCareer(o.career as Career)) : null;
    const progress = parseProgress(JSON.stringify(o.progress));
    return career && progress ? { career, progress } : null;
  } catch { return null; }
}
