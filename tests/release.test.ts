// The release shell: the version shown is the package's, the page has its loading screen, nothing in the page or
// the service worker assumes it is served from a site's root, and the service worker minds only its own caches.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { VERSION, VERSION_LABEL } from '../src/version';
import { settingsHtml, loadSettings } from '../src/settings';

const read = (p: string) => readFileSync(p, 'utf8');

describe('version 1.0.0-rc.1', () => {
  it('one version everywhere: the package, the game, and the label in Settings', () => {
    expect(VERSION).toBe('1.0.0-rc.1');
    expect(JSON.parse(read('package.json')).version).toBe(VERSION);
    expect(VERSION_LABEL).toBe('Defend the Heart — v1.0.0-rc.1');
    expect(settingsHtml(loadSettings())).toContain(VERSION_LABEL);
  });
});

describe('the page, wherever it is served from (a site\'s folder, an itch.io frame)', () => {
  const html = read('index.html');
  it('has a light loading screen of its own, drawn before any script arrives, that the game takes away', () => {
    expect(html).toMatch(/<div id="loading"[^>]*role="status"/);
    expect(html.indexOf('id="loading"')).toBeLessThan(html.indexOf('<script type="module"'));
    // its styles are in the page itself (the game's stylesheet comes with the script)
    expect(html).toMatch(/<style>[^<]*#loading/);
    expect(read('src/main.ts')).toMatch(/getElementById\('loading'\)\?\.remove\(\)/);
    // and it says so if the script never arrives or fails
    expect(html).toContain('id="loadingMsg"');
  });
  it('names no file by a path from the site\'s root in what the game itself loads', () => {
    // (what the page loads: links in its head, scripts, pictures; a hyperlink for the reader to follow is not a file)
    for (const m of html.matchAll(/<(?:link|script|img|source)\b[^>]*?(?:src|href)="([^"]+)"/g)) {
      const u = m[1];
      if (u.startsWith('data:') || u.startsWith('#')) continue;
      // (Vite rewrites these few public files to the relative base when it builds: checked on the build by scripts/itch.sh)
      if (['/manifest.webmanifest', '/apple-touch-icon.png', '/src/main.ts'].includes(u)) continue;
      expect(u.startsWith('/') || /^https?:/.test(u), u).toBe(false);
    }
    expect(read('vite.config.ts')).toContain("base: './'");
  });
  it('the service worker caches each page under its own address and clears only its own old caches', () => {
    const sw = read('public/sw.js');
    expect(sw).not.toMatch(/c\.put\('\.\/', copy\)/); // (every navigation used to overwrite the start page's copy)
    expect(sw).toMatch(/k\.startsWith\('dth-'\)/); // (other games on a shared host keep theirs)
    expect(sw).toMatch(/const CACHE = 'dth-v\d+'/);
    // not registered inside someone else's frame, nor in the itch.io build
    expect(read('src/main.ts')).toMatch(/window\.top === window\.self/);
  });
  it('no development hook, console output or placeholder text ships: the hooks sit behind the development flag', () => {
    const src = read('src/main.ts');
    expect(src).toMatch(/if \(import\.meta\.env\.DEV\) Object\.assign\(window, \{/);
    for (const f of ['src/main.ts', 'src/sim.ts', 'src/draw.ts', 'src/career.ts', 'src/daily.ts', 'src/routes.ts']) expect(read(f), f).not.toMatch(/console\.(log|debug|info)\(|TODO|FIXME|lorem ipsum/i);
  });
});
