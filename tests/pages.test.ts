// The menu's pages: put together the same way, with nothing empty on them, and leading where their names say.
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { careerStatsHtml } from '../src/summary';
import { freshCareer } from '../src/career';
import { LEVELS } from '../src/config';
import { organPickerHtml, duelsHtml } from '../src/attackUi';
import { infectHtml } from '../src/infectUi';
import { organsHtml } from '../src/organsPage';
import { backRow } from '../src/text';

const files = readdirSync('src').filter((f) => f.endsWith('.ts')), read = (f: string) => readFileSync(`src/${f}`, 'utf8');
const all = files.map(read).join('\n'), count = (x: string, re: RegExp) => [...x.matchAll(re)].length;
const nothing = { name: '', log: [] };

describe('Every page is put together the same way', () => {
  it('Back is one row at the foot of the page, made in one place', () => {
    expect(files.filter((f) => f !== 'text.ts' && /data-menu="\w+"[^>]*>Back<\/button>/.test(read(f)))).toEqual([]);
    expect(organPickerHtml().trim().endsWith('</p>')).toBe(true); expect(organPickerHtml()).toContain('class="backRow"');
  });
  it('the one thing a page is for stands in its foot too, beside Back, so it is never below the fold', () => {
    expect(backRow('<button data-menu="x">Go</button>', 'Not now')).toBe('<p class="backRow"><button data-menu="x">Go</button><button data-menu="back">Not now</button></p>');
    for (const go of ['playDaily', 'playEndless', 'fbSave', 'duelCodeYes', 'infectDefend', 'infectRevengeOpen']) expect(new RegExp(`backRow\\([^\\n]*data-menu="${go}"[^\\n]*class="primary"`).test(all), go).toBe(true);
    expect(read('rewards.ts')).toMatch(/backRow\([^\n]*data-menu="level"[^\n]*class="primary"[^\n]*Replay[^\n]*Defend/); // (an organ never cleared is not "replayed")
  });
  it('an organ to choose says what it is in two short lines, the same on every page that asks for one', () => {
    for (const page of [organPickerHtml('attack'), infectHtml(nothing, null)]) expect(count(page, /<small>\d+ health · \d+ vessels<br>budget \d+<\/small>/g)).toBe(LEVELS.length);
    expect(count(organPickerHtml('defend'), /<small>\d+ health · \d+ vessels<br>\d+ energy<\/small>/g)).toBe(LEVELS.length);
  });
  it('a list with nothing in it yet is left out, heading and all', () => {
    expect(duelsHtml([])).not.toMatch(/Your duels|None yet/); expect(infectHtml(nothing, null)).not.toMatch(/Your exchanges|None yet/);
  });
  it('no page speaks of what the game does not have', () => expect(all).not.toMatch(/game server/i));
});

describe('The plates over the game', () => {
  it('the pause plate is made in one place: Resume first, on a row of its own, and the rest under it', () => {
    expect(count(all, /<h2>Paused<\/h2>/g)).toBe(1);
    expect(all).toMatch(/<h2>Paused<\/h2>[^\n]*<div class="pauseActions"><button data-act="resume" class="primary">Resume<\/button>/);
  });
  it('no tip says again what a notice in the panel already says, with its button', () => expect(all).not.toContain("id: 'borrowEnergy'"));
});

describe('The organs, to play or to replay', () => {
  const c = freshCareer(); c.cleared[0] = c.cleared[1] = true; c.best[0] = 14; c.best[1] = 20;
  const page = organsHtml(c, 3, ''), rows = page.split('class="organRow').slice(1);
  it('each organ is one row, its harder replays beside it', () => {
    expect(rows.length).toBe(LEVELS.length);
    expect(rows[0]).toContain('data-menu="level" data-level="0"'); expect(count(rows[0], /data-menu="levelMode" data-level="0"/g)).toBeGreaterThan(0);
    expect(count(rows[2], /data-menu="levelMode"/g)).toBe(0); expect(rows[3]).toContain('disabled');
  });
  it('the next organ to clear stands out, and the page opens on it', () => {
    expect(count(page, /data-first/g)).toBe(1); expect(rows[2]).toMatch(/data-level="2"[^>]*class="primary"[^>]*data-first/);
  });
  it('with every organ cleared, it opens on the first', () => {
    const d = freshCareer(); d.cleared = d.cleared.map(() => true);
    expect(organsHtml(d, LEVELS.length, '').split('class="organRow')[1]).toContain('data-first');
  });
});

describe('Stats & Replays', () => {
  it('the title says both, and the page leads to both; the game\'s own menu has the same one button', () => {
    expect(careerStatsHtml(freshCareer(), 4)).toMatch(/data-menu="replays"[^]*4 games/);
    expect(count(all, /data-menu="replays"/g)).toBe(1); expect(count(all, /'Stats & Replays'|>Stats & Replays</g)).toBe(3); // (the title, the menu and the page itself)
  });
});
