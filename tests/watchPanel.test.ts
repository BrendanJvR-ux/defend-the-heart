import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { watchPanelHtml, clock, resultOf } from '../src/watchPanel';
import type { Replay } from '../src/replay';

const main = readFileSync('src/main.ts', 'utf8'), css = readFileSync('src/style.css', 'utf8');
const view = { title: 'The kidney', result: 'won, 14 health left', at: 60 * 65, len: 60 * 200, old: false, t0: 600, marks: [{ tick: 601, label: 'Wave 1' }, { tick: 600 + 60 * 30, label: 'Oxidative Burst' }, { tick: 600 + 60 * 120, label: 'A boss destroyed' }] };
const text = (h: string) => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

describe('A replay\'s panel', () => {
  const h = watchPanelHtml(view);
  it('says what is watched, how far it has got and how it ended', () => {
    expect(text(h)).toContain('The kidney'); expect(text(h)).toContain('1:05 of 3:20'); expect(text(h)).toContain('won, 14 health left');
  });
  it('leaves pause and speed to the top bar, as in a game: no second set of them', () => {
    expect(h).not.toMatch(/Pause|Play|Speed/); expect(main).not.toMatch(/replayPause|replaySpeed/);
  });
  it('lists the moments to jump to, the start first, and one that falls on the start only once', () => {
    const li = [...h.matchAll(/<li>.*?<\/li>/gs)].map((m) => text(m[0]));
    expect(li).toEqual(['0:00 The start', '0:30 Oxidative Burst', '2:00 A boss destroyed']);
    expect([...h.matchAll(/data-act="replayJump" data-tick="(\d+)"/g)].map((m) => +m[1])).toEqual([600, 2400, 7800]);
  });
  it('shows which are already past', () => {
    const past = [...h.matchAll(/<button data-act="replayJump"[^>]*>/g)].map((m) => /class="past"/.test(m[0]));
    expect(past).toEqual([true, true, false]);
  });
  it('has a way back and a way to keep it', () => { expect(h).toContain('data-act="replayExit"'); expect(h).toContain('data-act="replaySave"'); });
  it('says when it was recorded under other rules, and only then', () => {
    expect(text(h)).not.toMatch(/earlier version/); expect(text(watchPanelHtml({ ...view, old: true }))).toMatch(/earlier version of the game's rules/);
  });
  it('takes nothing of a title from outside as markup', () => expect(watchPanelHtml({ ...view, title: '<img src=x>' })).not.toContain('<img'));
  it('its list is drawn as a list of moments, not with a bullet beside each button', () => {
    expect(css).toMatch(/\.replayHl \{[^}]*list-style: none/); expect(css).toMatch(/\.replayHl button\.past \{/);
  });
});

describe('A replay is worked like a game', () => {
  it('its end empties the panel: the end card has every way on', () => {
    expect(main).toMatch(/const panelForced = \(\) => \(!!watching && !playbackOver\(watching\.p\)\)/);
    expect(main).toMatch(/if \(watching\) \{? ?(if \(playbackOver\(watching\.p\)\) morph\(panel, ''\)|renderWatchPanel)/);
  });
  it('a duel waits for it: its end card is there again when the replay of its attack is left, not the campaign\'s', () => {
    for (const match of ['attack', 'defend']) {
      const drops = [...main.matchAll(new RegExp(`if \\(([^\\n]*)\\) ${match} = null;`, 'g'))].map((m) => m[1]);
      expect(drops.length, match).toBe(1); expect(drops[0]).toContain('!watching'); expect(drops[0]).toContain('!practice');
    }
  });
  it('pause, speed and sound have the player\'s own keys, as in a game', () => {
    const keys = main.slice(main.indexOf("window.addEventListener('keydown', (e) => {"), main.indexOf('if (keyWaiting) {'));
    for (const k of ['K.pause', 'K.speed', 'K.sound']) expect(keys, k).toContain(k);
    expect(keys).not.toMatch(/e\.key === 'p'/);
  });
});

describe('Its times and results in words', () => {
  it('counts minutes and seconds of the game', () => { expect(clock(0)).toBe('0:00'); expect(clock(60 * 61)).toBe('1:01'); expect(clock(-5)).toBe('0:00'); });
  it('says how it ended', () => {
    const r = (o: object) => ({ v: 1, title: 'The heart', date: '', level: 0, stage: 0, start: '{}', actions: [], ...o }) as unknown as Replay;
    expect(resultOf(r({}))).toBe('unfinished'); expect(resultOf(r({ end: { phase: 'victory', heartHp: 9, ticks: 1 } }))).toBe('won, 9 health left');
    expect(resultOf(r({ end: { phase: 'defeat', heartHp: 0, ticks: 1 } }))).toBe('lost'); expect(resultOf(r({ end: { phase: 'prep', heartHp: 5, ticks: 1 } }))).toBe('left unfinished');
    expect(resultOf(r({ title: 'Attack on the liver', end: { phase: 'defeat', heartHp: 0, ticks: 1 } }))).toBe('the organ fell'); expect(resultOf(r({ title: 'Attack on the liver', end: { phase: 'victory', heartHp: 3, ticks: 1 } }))).toBe('the organ held');
  });
});
