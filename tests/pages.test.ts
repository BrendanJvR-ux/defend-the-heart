// The menu's pages: put together the same way, with nothing empty on them, and leading where their names say.
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { careerStatsHtml } from '../src/summary';
import { freshCareer, snapshot, NO_PERKS } from '../src/career';
import { newGame } from '../src/sim';
import { LEVELS } from '../src/config';
import { organPickerHtml, duelsHtml } from '../src/attackUi';
import { infectHtml } from '../src/infectUi';
import { organsHtml } from '../src/organsPage';
import { backRow } from '../src/text';
import { TITLE_ROOM, titleArteries, titleChoices, titleLabels, titleLayout, titleShadow, titleTop, titleTrace } from '../src/titleScene';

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
  it('the pause is made in one place, whatever is being played: Resume first', () => {
    expect(count(all, /<b>Paused<\/b>/g)).toBe(1); expect(count(all, /holdStill\(\)/g)).toBe(3); // (the function itself, a duel\'s attack, and every other game)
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
  it('the title says both, and the page leads to both', () => {
    expect(careerStatsHtml(freshCareer(), 4)).toMatch(/data-menu="replays"[^]*4 games/);
    expect(count(all, /data-menu="replays"/g)).toBe(1); expect(count(all, /'Stats & Replays'|>Stats & Replays</g)).toBe(2); // (the title and the page itself)
  });
});

describe('The title\'s page', () => {
  const css = readFileSync('src/style.css', 'utf8');
  // (from, to: how high the name stands with a game to go on with and without one, as measured in the browser)
  const wide = [[1920, 1080, 230, 473], [1440, 900, 140, 383], [1366, 768, 114, 277], [1280, 720, 92, 251], [1024, 768, 127, 270], [844, 390, 38, 110], [1000, 850, 169, 310]] as const;
  // (in an upright window the name stands across the middle, from a little below the top of the choices)
  const tall = [[768, 1024], [820, 1180], [1000, 1000], [900, 900], [1024, 1366], [600, 800]].map(([W, H]) => ({ W, H, left: W * 0.29, right: W * 0.72, from: titleTop(H) + 16, to: titleTop(H) + 96 }));
  it('no artery runs behind the game\'s name, so its words stand on clean paper', () => {
    for (const { W, H, left, right, from, to } of [...wide.map(([W, H, from, to]) => ({ W, H, left: W * 0.97 - Math.min(W * 0.46, 560), right: W * 0.97, from, to })), ...tall]) {
      for (const [i, a] of titleArteries(W, H).entries()) for (const p of a.pts) {
        const near = Math.hypot(Math.max(left - p.x, 0, p.x - right), Math.max(from - p.y, 0, p.y - to));
        expect(near, `${W}x${H}, artery ${i}`).toBeGreaterThan(a.w / 2);
      }
    }
  });
  it('nor through a label of the page or the plate\'s caption, which stay inside its frame', () => {
    for (const [W, H] of [...wide.map((x) => [x[0], x[1]] as const), [932, 430], [844, 360], [844, 340], [740, 340], [667, 331], [740, 360], [1024, 540], [1152, 720], [768, 1024], [820, 1180], [1000, 1000], [900, 900], [1024, 1366]] as const) {
      const size = titleLayout(W, H).size, em = Math.max(11, size * 0.034), arteries = titleArteries(W, H), said = titleLabels(W, H, (x) => x.length * em * 0.5);
      const trace = titleTrace(W, H), caption = said.find((l) => /^Fig\. 1/.test(l.text));
      if (W >= 740) expect(caption, `${W}x${H}`).toBeTruthy(); // (on the smallest phones there is no clean paper for it)
      for (const l of said) {
        expect(l.y, `${W}x${H}, ${l.text}, above the trace`).toBeLessThan(trace.y - trace.amp);
        const sh = titleShadow(W, H), nx = Math.max(l.x, Math.min(l.x + l.w, sh.x)), ny = Math.max(l.y - em * 0.75, Math.min(l.y, sh.y));
        expect(((nx - sh.x) / sh.rx) ** 2 + ((ny - sh.y) / sh.ry) ** 2, `${W}x${H}, ${l.text}, off the heart's shadow`).toBeGreaterThanOrEqual(1);
        if (W / H > 1.15) expect(l.x + l.w, `${W}x${H}, ${l.text}, not behind the choices`).toBeLessThan(titleChoices(W, H));
        expect(l.x >= 24 && l.x + l.w <= W - 24 && l.y - em > 24 && l.y < H - 24, `${W}x${H}, ${l.text}, inside the frame`).toBe(true);
        for (const a of arteries) for (const p of a.pts) expect(Math.hypot(Math.max(l.x - p.x, 0, p.x - l.x - l.w), Math.max(l.y - em * 0.8 - p.y, 0, p.y - l.y)), `${W}x${H}, ${l.text}`).toBeGreaterThan(a.w / 2);
        // (on a phone the caption ran on into the label of the apex, as if they were one sentence)
        for (const o of said) if (o !== l) expect(l.x >= o.x + o.w + em * 1.5 || o.x >= l.x + l.w + em * 1.5 || Math.abs(o.y - l.y) >= em * 1.8, `${W}x${H}, ${l.text} beside ${o.text}`).toBe(true);
      }
    }
  });
  it('the Continue card names the difficulty of the game it goes on with, not the career\'s', () => {
    // (a Daily Outbreak or an organ played again on Hard said "Normal")
    const main = read('main.ts'), card = main.slice(main.indexOf('function titleScreenHtml'), main.indexOf('const infectOpen'));
    expect(card).toMatch(/class="contDiff">\$\{esc\(CONFIG\.difficulty\[run\?\.mode \?\? career\.difficulty\]\.name\)\}/);
    // and the saved game does remember it
    const s = newGame(2, { ...NO_PERKS, mode: 'hard' }); expect(snapshot(s).mode).toBe('hard'); expect(snapshot(newGame(2)).mode).toBe('normal');
  });
  it('the drawing knows where the choices begin, in low windows too, and the heart stands clear of them', () => {
    // (as measured in the browser)
    for (const [W, H, at] of [[844, 390, 361], [932, 430, 400], [1024, 540, 441], [900, 620, 459], [1280, 720, 682], [1440, 900, 837], [1920, 1080, 1302]] as const) {
      expect(Math.abs(titleChoices(W, H) - at), `${W}x${H}`).toBeLessThan(1.5);
      const { cx, size } = titleLayout(W, H); expect(cx + size * 0.38, `${W}x${H}`).toBeLessThan(at);
    }
    expect(css).toMatch(/\.titleScreen \{[^}]*right: 3vw; width: min\(46vw, 560px\)/); expect(css).toMatch(/@media \(orientation: landscape\) and \(max-height: 540px\) \{\n  \.titleScreen \{ right: max\(10px,[^}]*width: 56vw/);
  });
  it('they all start at the heart and leave the page', () => {
    for (const [W, H] of [...wide, [768, 1024], [1000, 1000]]) {
      const { cx, cy, size } = titleLayout(W, H), out = titleArteries(W, H); expect(out).toHaveLength(7);
      for (const { pts } of out) { const a = pts[0], b = pts[pts.length - 1]; expect(Math.hypot(a.x - cx, a.y - cy)).toBeLessThan(size * 0.5); expect(b.x < 0 || b.y < 0 || b.x > W || b.y > H).toBe(true); }
    }
  });
});

describe('An upright window', () => {
  const css = readFileSync('src/style.css', 'utf8'), sizes = [[768, 1024], [820, 1180], [1000, 1000], [900, 900], [1024, 1366]] as const;
  it('the title fits it, all its choices with it, and the heart with its trace stands clear above them', () => {
    // (the last row of buttons was cut off in a square window)
    for (const [W, H] of sizes) {
      const top = titleTop(H), { cx, cy, size } = titleLayout(W, H), at = `${W}x${H}`;
      expect(top + TITLE_ROOM, at).toBeLessThanOrEqual(H); expect(cx).toBe(W / 2);
      expect(cy - size * 0.62, `${at}: its vessels are whole`).toBeGreaterThan(0); expect(cy + size * 0.86, `${at}: the trace is above the name`).toBeLessThan(top + 24);
    }
    expect(css).toContain(`top: clamp(20%, calc(100% - ${TITLE_ROOM}px), 52%)`);
  });
  it('a page or an end card has the whole window, not the map\'s frame, so half of it does not stand empty under a card that scrolls', () => {
    expect(css).toMatch(/body:not\(\.shell\) #menu, body:not\(\.shell\) #overlay:not\(\.paused\) \{ position: fixed;/);
  });
  it('the title\'s small buttons do not share a name', () => {
    const short = read('main.ts').match(/const SHELF_SHORT[^{]*\{([^}]*)\}/)![1], names = [...short.matchAll(/'([^']+)'/g)].map((m) => m[1]);
    expect(new Set(names).size).toBe(names.length); for (const n of ['Defend', 'Infect']) expect(names, `${n} is a mode`).not.toContain(n);
  });
});
