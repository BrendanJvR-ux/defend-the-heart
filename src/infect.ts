// Infect a Friend: a player draws up an outbreak on an organ (the attack planner) and sends it as a link; the friend
// who opens it defends against exactly that outbreak, and their result goes back as a link of their own, which may
// carry their revenge: an outbreak of theirs for the sender to survive. Each link in the exchange carries the thread
// (who sent it, its id, the round and the score so far). There is no server: everything travels in the link, as a
// short versioned code checked in full when read (a bad, cut or old link is refused with a reason). Pure: no page,
// no randomness of its own. The exchanges played are kept on the device only.
import { LEVELS, type PathogenType } from './config';
import { checkOutbreak, type Outbreak } from './attack';
import { cleanRating } from './rating';

export const INFECT_VERSION = 1;
/** The longest a sender's name may be. */
export const NAME_MAX = 16;
/** The longest code read (a link cut to a few thousand characters is no outbreak anyone drew). */
export const CODE_MAX = 3000;
const ROUND_MAX = 999, SCORE_MAX = 999, KILLED_MAX = 100_000;

/** A defence's result against the outbreak it was sent: the organ, whether it held, the health it kept. */
export interface Strike { level: number; held: boolean; hp: number; of: number; killed: number }
/** One link of an exchange. */
export interface Infection {
  /** The sender's name ('' unsigned). */ from: string;
  /** The exchange's id, the same in every link of it. */ id: string;
  /** Links sent in the exchange so far, this one included. */ round: number;
  /** The score in the sender's eyes: [the sender's, the receiver's]. An outbreak that takes the organ is a point to
   *  its sender; one held, a point to the defender. */ score: [number, number];
  /** The outbreak to survive (absent from a reply sent without revenge). */ outbreak?: Outbreak;
  /** The sender's result against the outbreak they were sent (absent from the first link). */ reply?: Strike;
  /** The sender's ranking when they sent it (rating.ts; absent from links made before there was one). */ rating?: number;
}

/** A name as it may travel: letters, digits, spaces and a little punctuation, trimmed, at most NAME_MAX. */
export function cleanName(name: unknown): string {
  if (typeof name !== 'string') return '';
  return name.normalize('NFC').replace(/\s+/g, ' ').replace(/[^\p{L}\p{N} .'_-]/gu, '').replace(/ +/g, ' ').trim().slice(0, NAME_MAX).trim();
}
const NAME_OK = /^[\p{L}\p{N} .'_-]*$/u;
/** A name to show: "A friend" for one unsigned. */
export const shownName = (name: string) => name || 'A friend';
/** A new exchange's id: six base-36 characters (from the caller's random number in [0, 1)). */
export const threadId = (r: number) => Math.floor(r * 36 ** 6).toString(36).padStart(6, '0').slice(-6);

const b64 = (x: unknown) => btoa(unescape(encodeURIComponent(JSON.stringify(x)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64 = (t: string): unknown => { try { return JSON.parse(decodeURIComponent(escape(atob(t.replace(/-/g, '+').replace(/_/g, '/'))))); } catch { return undefined; } };

/** An infection as its code: `I<version>.` and its fields, packed. */
export function infectCode(x: Infection): string {
  const o = x.outbreak ? [x.outbreak.level, x.outbreak.cards, x.outbreak.plan.map((g) => [g.type, g.vessel, g.count, g.delay])] : 0;
  const r = x.reply ? [x.reply.level, x.reply.held ? 1 : 0, x.reply.hp, x.reply.of, x.reply.killed] : 0;
  // (the rating is an eighth field, written only when there is one: a link without it reads as before)
  const rating = cleanRating(x.rating);
  return `I${INFECT_VERSION}.${b64([cleanName(x.from), x.id, x.round, x.score[0], x.score[1], o, r, ...(rating === undefined ? [] : [rating])])}`;
}
/** The link that opens it. */
export const infectLink = (base: string, x: Infection) => `${base}?infect=${infectCode(x)}`;

export type ReadInfection = { ok: true; infection: Infection; code: string } | { ok: false; why: string };
const DAMAGED = 'This infection link is damaged: part of it may have been cut off when it was copied. Ask your friend to send it again.';
const int = (n: unknown, lo: number, hi: number): n is number => Number.isInteger(n) && (n as number) >= lo && (n as number) <= hi;

/** Read a code (or a whole link, or text with a link in it), checked in full: the infection, or why it cannot be
 *  played here. */
export function readInfection(text: unknown): ReadInfection {
  if (typeof text !== 'string' || !text.trim()) return { ok: false, why: 'Paste an infection link first.' };
  const t = text.trim(), inLink = /[?&]infect=([^&#\s]*)/.exec(t), code = (inLink ? decodeURIComponent(inLink[1]) : t).trim();
  if (code.length > CODE_MAX) return { ok: false, why: DAMAGED };
  const m = /^I(\d+)\.([A-Za-z0-9_-]+)$/.exec(code);
  if (!m) return { ok: false, why: inLink || /^I\d/.test(code) ? DAMAGED : 'That is not an infection link: it should contain "?infect=I1.".' };
  const v = Number(m[1]);
  if (v > INFECT_VERSION) return { ok: false, why: 'This infection link was made by a newer version of Defend the Heart. Reload the game to update it, then open the link again.' };
  if (v < INFECT_VERSION) return { ok: false, why: 'This infection link was made by an older version of Defend the Heart and cannot be played any more. Ask your friend to send a new one.' };
  const x = unb64(m[2]);
  if (!Array.isArray(x) || (x.length !== 7 && x.length !== 8)) return { ok: false, why: DAMAGED };
  const [from, id, round, s0, s1, o, r, rated] = x as unknown[];
  if (x.length === 8 && cleanRating(rated) === undefined) return { ok: false, why: DAMAGED };
  if (typeof from !== 'string' || from.length > NAME_MAX || !NAME_OK.test(from) || typeof id !== 'string' || !/^[0-9a-z]{6}$/.test(id)) return { ok: false, why: DAMAGED };
  if (!int(round, 1, ROUND_MAX) || !int(s0, 0, SCORE_MAX) || !int(s1, 0, SCORE_MAX)) return { ok: false, why: DAMAGED };
  const out: Infection = { from, id, round, score: [s0, s1], ...(x.length === 8 ? { rating: rated as number } : {}) };
  if (o !== 0) {
    if (!Array.isArray(o) || o.length !== 3 || !int(o[0], 0, LEVELS.length - 1) || !Array.isArray(o[1]) || !Array.isArray(o[2])) return { ok: false, why: DAMAGED };
    const plan = (o[2] as unknown[]).map((g) => (Array.isArray(g) && g.length === 4 && typeof g[0] === 'string' && typeof g[1] === 'string' ? { type: g[0] as PathogenType, vessel: g[1], count: Number(g[2]), delay: Number(g[3]) } : null));
    if (plan.some((g) => !g) || !(o[1] as unknown[]).every((c) => typeof c === 'string')) return { ok: false, why: DAMAGED };
    const ob: Outbreak = { level: o[0] as number, cards: o[1] as string[], plan: plan as Outbreak['plan'] };
    const chk = checkOutbreak(ob);
    if (!chk.ok) return { ok: false, why: `This outbreak cannot be played under the game's current rules (${chk.reason.charAt(0).toLowerCase()}${chk.reason.slice(1).replace(/\.$/, '')}). The rules may have changed since it was sent: ask your friend to draw it up again.` };
    out.outbreak = ob;
  }
  if (r !== 0) {
    if (!Array.isArray(r) || r.length !== 5 || !int(r[0], 0, LEVELS.length - 1) || !int(r[1], 0, 1)) return { ok: false, why: DAMAGED };
    const of = LEVELS[r[0] as number].hp, held = r[1] === 1;
    // a held organ kept some health; a fallen one none; the organ's health is the organ's
    if (r[3] !== of || !int(r[2], held ? 1 : 0, held ? of : 0) || !int(r[4], 0, KILLED_MAX)) return { ok: false, why: DAMAGED };
    out.reply = { level: r[0] as number, held, hp: r[2] as number, of, killed: r[4] as number };
  }
  if (!out.outbreak && !out.reply) return { ok: false, why: DAMAGED };
  if (!out.reply && out.round !== 1) return { ok: false, why: DAMAGED }; // only the first link has no reply in it
  return { ok: true, infection: out, code };
}

/** The exchange as the receiver of a link carries it on: who it is with, its id, the round, and the score in the
 *  receiver's eyes ([mine, theirs]). */
export interface Thread { friend: string; id: string; round: number; score: [number, number] }
/** The thread a link opens, for its receiver (the sender's score turned round). */
export const threadOf = (x: Infection): Thread => ({ friend: x.from, id: x.id, round: x.round, score: [x.score[1], x.score[0]] });
/** A new exchange (no link yet). */
export const newThread = (id: string): Thread => ({ friend: '', id, round: 0, score: [0, 0] });
/** The score after defending the outbreak a link carried: a point to whoever won it. */
export const scoreAfter = (t: Thread, held: boolean): [number, number] => (held ? [t.score[0] + 1, t.score[1]] : [t.score[0], t.score[1] + 1]);

/** The next link in the exchange: signed by `me`, with my result against their outbreak (if I defended one) and my
 *  outbreak for them (if I take revenge, or start the exchange). */
export function nextInfection(t: Thread, me: string, opts: { reply?: Strike; outbreak?: Outbreak; rating?: number }): Infection {
  const score = opts.reply ? scoreAfter(t, opts.reply.held) : t.score;
  return { from: cleanName(me), id: t.id, round: Math.min(ROUND_MAX, t.round + 1), score, ...(opts.outbreak ? { outbreak: opts.outbreak } : {}), ...(opts.reply ? { reply: opts.reply } : {}), ...(cleanRating(opts.rating) === undefined ? {} : { rating: opts.rating }) };
}

// ── The record kept on this device (`dth-infect-v1`): the player's name and the links sent and opened ──
export type InfectDir = 'sent' | 'got';
export interface InfectLog { date: string; id: string; friend: string; dir: InfectDir; round: number; level: number; score: [number, number]; outbreak: boolean; reply?: { held: boolean; hp: number; of: number } }
export interface InfectSave { name: string; log: InfectLog[] }
export const INFECT_KEEP = 30;
/** The saved record read back, checked: anything malformed dropped, the last INFECT_KEEP. */
export function readInfectSave(o: unknown): InfectSave {
  const x = (o && typeof o === 'object' ? o : {}) as Partial<InfectSave>;
  const log = (Array.isArray(x.log) ? x.log : []).filter((e): e is InfectLog => !!e && typeof e === 'object'
    && typeof e.date === 'string' && typeof e.id === 'string' && /^[0-9a-z]{6}$/.test(e.id) && (e.dir === 'sent' || e.dir === 'got')
    && int(e.round, 1, ROUND_MAX) && int(e.level, 0, LEVELS.length - 1) && Array.isArray(e.score) && int(e.score[0], 0, SCORE_MAX) && int(e.score[1], 0, SCORE_MAX))
    .map((e) => ({ date: e.date.slice(0, 24), id: e.id, friend: cleanName(e.friend), dir: e.dir, round: e.round, level: e.level, score: [e.score[0], e.score[1]] as [number, number], outbreak: !!e.outbreak,
      ...(e.reply && typeof e.reply === 'object' && typeof e.reply.held === 'boolean' && int(e.reply.hp, 0, 10_000) && int(e.reply.of, 1, 10_000) ? { reply: { held: e.reply.held, hp: e.reply.hp, of: e.reply.of } } : {}) }));
  return { name: cleanName(x.name), log: log.slice(-INFECT_KEEP) };
}
/** A link sent or opened, noted (the same link opened twice is noted once). */
export function noteInfection(save: InfectSave, e: InfectLog): InfectSave {
  if (save.log.some((x) => x.id === e.id && x.round === e.round && x.dir === e.dir)) return save;
  return { ...save, log: [...save.log, e].slice(-INFECT_KEEP) };
}
/** Was this link sent from this device? (Opening it here is trying it out, not receiving it.) */
export const sentHere = (save: InfectSave, x: Infection) => save.log.some((e) => e.dir === 'sent' && e.id === x.id && e.round === x.round);
/** Each exchange's latest score (in the player's eyes) and the friend's name, newest first. */
export function rivalries(save: InfectSave): { id: string; friend: string; score: [number, number]; round: number; date: string }[] {
  const by = new Map<string, InfectLog>(), names = new Map<string, string>();
  for (const e of save.log) {
    const was = by.get(e.id); if (!was || e.round >= was.round) by.set(e.id, e);
    if (e.friend) names.set(e.id, e.friend); // (the first link of an exchange is sent before the friend has a name)
  }
  return [...by.values()].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.round - a.round))
    .map((e) => ({ id: e.id, friend: names.get(e.id) ?? '', round: e.round, date: e.date, score: e.score }));
}
