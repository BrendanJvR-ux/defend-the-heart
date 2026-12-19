// Infect a Friend: the links of an exchange, written and read back, and every way a bad or old link is refused.
import { describe, expect, it } from 'vitest';
import { LEVELS } from '../src/config';
import { checkOutbreak, launchDefence, type Outbreak } from '../src/attack';
import { presetPlans } from '../src/attackPresets';
import {
  INFECT_VERSION, NAME_MAX, CODE_MAX, cleanName, shownName, threadId, infectCode, infectLink, readInfection, threadOf, newThread, nextInfection,
  scoreAfter, readInfectSave, noteInfection, rivalries, sentHere, INFECT_KEEP, type Infection,
} from '../src/infect';

/** A real outbreak for an organ: its first ready-made plan, which is within the budget. */
const outbreakFor = (level: number, cards: string[] = []): Outbreak => ({ level, cards, plan: presetPlans(level)[0].groups.map((g) => ({ ...g })) });
const b64 = (x: unknown) => btoa(unescape(encodeURIComponent(JSON.stringify(x)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const why = (t: string) => { const r = readInfection(t); expect(r.ok).toBe(false); return r.ok ? '' : r.why; };

describe('infect a friend: links written and read back', () => {
  it('every organ\'s outbreak goes round a link unchanged, and can be played', () => {
    for (let level = 0; level < LEVELS.length; level++) {
      const o = outbreakFor(level);
      expect(checkOutbreak(o).ok).toBe(true);
      const x: Infection = { from: 'Sam', id: 'abc123', round: 1, score: [0, 0], outbreak: o };
      const r = readInfection(infectLink('https://example.org/defend-the-heart/', x));
      expect(r.ok).toBe(true);
      if (!r.ok) continue;
      expect(r.infection).toEqual(x);
      expect(r.code).toBe(infectCode(x));
      expect(launchDefence(level, r.infection.outbreak!)).not.toBeNull();
    }
  });

  it('a mutation, a reply and a score travel too; the link stays short', () => {
    const x: Infection = { from: 'Zoë O\'Neil', id: 'z9z9z9', round: 4, score: [2, 1], outbreak: outbreakFor(2, ['virulent']), reply: { level: 1, held: true, hp: 7, of: LEVELS[1].hp, killed: 63 } };
    if (!checkOutbreak(x.outbreak!).ok) x.outbreak!.cards = []; // (in case that card is no longer passive)
    const r = readInfection(infectCode(x));
    expect(r.ok && r.infection).toEqual(x);
    expect(infectLink('https://brendanjvr-ux.github.io/defend-the-heart/', x).length).toBeLessThan(600);
  });

  it('a code is read from a bare code, a whole link, or a message with the link in it', () => {
    const x: Infection = { from: '', id: '000001', round: 1, score: [0, 0], outbreak: outbreakFor(0) };
    const code = infectCode(x), link = infectLink('https://x.test/', x);
    expect(code.startsWith(`I${INFECT_VERSION}.`)).toBe(true);
    for (const t of [code, `  ${code}\n`, link, `I infected your heart! Survive it: ${link} good luck`, link.replace(code, encodeURIComponent(code))]) {
      const r = readInfection(t);
      expect(r.ok && r.infection).toEqual(x);
    }
  });

  it('a reply alone (no revenge) is a valid link; the first link must carry an outbreak', () => {
    const reply: Infection = { from: 'Ana', id: 'qwerty', round: 2, score: [1, 0], reply: { level: 0, held: false, hp: 0, of: LEVELS[0].hp, killed: 12 } };
    expect(readInfection(infectCode(reply)).ok).toBe(true);
    expect(why(infectCode({ ...reply, round: 1, reply: undefined }))).toMatch(/damaged/);
  });
});

describe('infect a friend: bad and old links are refused, with a reason', () => {
  const good: Infection = { from: 'Sam', id: 'abc123', round: 1, score: [0, 0], outbreak: outbreakFor(0) };
  const packed = (fields: unknown[]) => `I${INFECT_VERSION}.${b64(fields)}`;
  const fields = (): unknown[] => ['Sam', 'abc123', 1, 0, 0, [0, [], good.outbreak!.plan.map((g) => [g.type, g.vessel, g.count, g.delay])], 0];

  it('nothing, or something that is no infection link', () => {
    expect(why('')).toMatch(/Paste/);
    expect(why('   ')).toMatch(/Paste/);
    expect(why('hello there')).toMatch(/not an infection link/);
    expect(why('O1.abcdef')).toMatch(/not an infection link/); // a duel's outbreak code is not one
  });

  it('a link cut short or tampered with', () => {
    const code = infectCode(good);
    expect(why(code.slice(0, code.length - 9))).toMatch(/damaged/);
    expect(why(`https://x.test/?infect=${code.slice(0, 12)}`)).toMatch(/damaged/);
    expect(why(`${code}%%`)).toMatch(/damaged/);
    expect(why(`I1.${'A'.repeat(CODE_MAX)}`)).toMatch(/damaged/);
    expect(why(packed(['Sam', 'abc123', 1, 0, 0]))).toMatch(/damaged/); // fields missing
    expect(why(packed({ from: 'Sam' } as unknown as unknown[]))).toMatch(/damaged/);
  });

  it('an old or a newer version', () => {
    const body = infectCode(good).split('.')[1];
    expect(why(`I0.${body}`)).toMatch(/older version/);
    expect(why(`I${INFECT_VERSION + 1}.${body}`)).toMatch(/newer version/);
  });

  it('every field is checked', () => {
    const bad = (i: number, v: unknown) => { const f = fields(); f[i] = v; return why(packed(f)); };
    expect(readInfection(packed(fields())).ok).toBe(true);
    expect(bad(0, '<img src=x onerror=alert(1)>')).toMatch(/damaged/); // a name with markup in it
    expect(bad(0, 'x'.repeat(NAME_MAX + 1))).toMatch(/damaged/);
    expect(bad(0, 5)).toMatch(/damaged/);
    expect(bad(1, 'ABC123')).toMatch(/damaged/);
    expect(bad(1, 'abc')).toMatch(/damaged/);
    expect(bad(2, 0)).toMatch(/damaged/);
    expect(bad(2, 1.5)).toMatch(/damaged/);
    expect(bad(3, -1)).toMatch(/damaged/);
    expect(bad(4, '1')).toMatch(/damaged/);
    expect(bad(5, [LEVELS.length, [], []])).toMatch(/damaged/); // no such organ
    expect(bad(5, [0, [], [['saureus', 'aorta', 2]]])).toMatch(/damaged/); // a group missing its delay
    expect(bad(5, 0)).toMatch(/damaged/); // neither outbreak nor reply
  });

  it('an outbreak over the budget, or otherwise against the rules, says the rules may have changed', () => {
    const f = fields(); (f[5] as unknown[])[2] = [['saureus', (f[5] as [number, unknown[], unknown[][]])[2][0][1], 999, 0]];
    expect(why(packed(f))).toMatch(/current rules/);
    const g = fields(); (g[5] as unknown[])[2] = [['saureus', 'no-such-vessel', 1, 0]];
    expect(why(packed(g))).toMatch(/current rules/);
    const h = fields(); (h[5] as unknown[])[1] = ['no-such-card'];
    expect(why(packed(h))).toMatch(/current rules/);
  });

  it('a reply must be a result the organ could have had', () => {
    const of = LEVELS[0].hp, reply = (r: unknown[]) => { const f = fields(); f[2] = 2; f[6] = r; return readInfection(packed(f)); };
    expect(reply([0, 1, of, of, 10]).ok).toBe(true);
    expect(reply([0, 0, 0, of, 10]).ok).toBe(true);
    expect(reply([0, 1, 0, of, 10]).ok).toBe(false); // held with no health
    expect(reply([0, 0, 3, of, 10]).ok).toBe(false); // fell with health left
    expect(reply([0, 1, of + 1, of, 10]).ok).toBe(false);
    expect(reply([0, 1, 5, of + 5, 10]).ok).toBe(false); // not the organ's health
    expect(reply([0, 2, 5, of, 10]).ok).toBe(false);
    expect(reply([0, 1, 5, of, -1]).ok).toBe(false);
  });
});

describe('infect a friend: the exchange', () => {
  it('names are cleaned to letters, digits and a little punctuation', () => {
    expect(cleanName('  Sam  ')).toBe('Sam');
    expect(cleanName('<b>Al</b>')).toBe('bAlb');
    expect(cleanName('Ünal   the\tGreat')).toBe('Ünal the Great');
    expect(cleanName('x'.repeat(40))).toHaveLength(NAME_MAX);
    expect(cleanName(42)).toBe('');
    expect(shownName('')).toBe('A friend');
    expect(threadId(0)).toBe('000000');
    expect(threadId(0.999999999)).toMatch(/^[0-9a-z]{6}$/);
  });

  it('a full round trip: infect, defend and reply with revenge, defend that, and reply again', () => {
    // Sam starts it
    const t0 = newThread('sam001');
    const first = nextInfection(t0, 'Sam', { outbreak: outbreakFor(0) });
    expect(first).toMatchObject({ from: 'Sam', round: 1, score: [0, 0] });
    // Ana opens it, holds the heart, and takes revenge on the lungs
    const a = readInfection(infectLink('https://x.test/', first));
    if (!a.ok) throw new Error(a.why);
    const ta = threadOf(a.infection);
    expect(ta).toEqual({ friend: 'Sam', id: 'sam001', round: 1, score: [0, 0] });
    const back = nextInfection(ta, 'Ana', { reply: { level: 0, held: true, hp: 9, of: LEVELS[0].hp, killed: 40 }, outbreak: outbreakFor(1) });
    expect(back).toMatchObject({ from: 'Ana', id: 'sam001', round: 2, score: [1, 0] });
    // Sam opens it: Ana leads 1-0 in Sam's eyes; Sam's lungs fall; Sam replies without revenge
    const b = readInfection(infectCode(back));
    if (!b.ok) throw new Error(b.why);
    const tb = threadOf(b.infection);
    expect(tb.score).toEqual([0, 1]);
    expect(b.infection.reply?.held).toBe(true);
    const last = nextInfection(tb, 'Sam', { reply: { level: 1, held: false, hp: 0, of: LEVELS[1].hp, killed: 22 } });
    expect(last).toMatchObject({ round: 3, score: [0, 2] });
    expect(last.outbreak).toBeUndefined();
    const c = readInfection(infectCode(last));
    expect(c.ok && threadOf(c.infection).score).toEqual([2, 0]); // Ana's eyes
    expect(scoreAfter(tb, true)).toEqual([1, 1]);
  });

  it('the record on the device is read back checked, noted once, and gives each exchange\'s score', () => {
    expect(readInfectSave(null)).toEqual({ name: '', log: [] });
    expect(readInfectSave({ name: '<i>Bo</i>', log: [{ junk: 1 }, 5] })).toEqual({ name: 'iBoi', log: [] });
    let save = readInfectSave({ name: 'Sam', log: [] });
    const e = { date: '2026-12-19T10:00:00.000Z', id: 'sam001', friend: '', dir: 'sent' as const, round: 1, level: 0, score: [0, 0] as [number, number], outbreak: true };
    save = noteInfection(save, e);
    save = noteInfection(save, e);
    expect(save.log).toHaveLength(1);
    save = noteInfection(save, { ...e, date: '2026-12-19T11:00:00.000Z', dir: 'got', round: 2, friend: 'Ana', score: [0, 1], reply: { held: true, hp: 9, of: LEVELS[0].hp } });
    expect(readInfectSave(JSON.parse(JSON.stringify(save)))).toEqual(save);
    expect(rivalries(save)).toEqual([{ id: 'sam001', friend: 'Ana', round: 2, date: '2026-12-19T11:00:00.000Z', score: [0, 1] }]);
    // the link this device sent is known as its own (opening it here is not receiving it); the friend's is not
    expect(sentHere(save, { from: 'Sam', id: 'sam001', round: 1, score: [0, 0] })).toBe(true);
    expect(sentHere(save, { from: 'Ana', id: 'sam001', round: 2, score: [0, 1] })).toBe(false);
    for (let i = 0; i < INFECT_KEEP + 5; i++) save = noteInfection(save, { ...e, id: `x${String(i).padStart(5, '0')}` });
    expect(save.log).toHaveLength(INFECT_KEEP);
  });
});
