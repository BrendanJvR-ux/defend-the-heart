// scripts/deploy.sh, run in a sandbox. On 2026-12-22 its upload was refused on a slow connection (HTTP 408): the
// script stopped before its own tidying up, left a temporary worktree and branch behind, and that branch would have
// stopped the next deploy without a word.
//
// Nothing here can reach the real remote. The script works on the repository it lies in, so each test copies it into
// a throwaway repository of its own, whose only remote is a folder beside it; a stand-in `npm` passes the tests and
// writes a small dist/, and a stand-in `git` notes each command before handing it to the real one.
import { describe, it, expect, afterAll } from 'vitest';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, copyFileSync, readFileSync, readdirSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const SCRIPT = resolve('scripts', 'deploy.sh'); // (tests run from the project's folder, as the others that read its files assume)
const find = (tool: string) => { try { return execFileSync('which', [tool], { encoding: 'utf8' }).trim(); } catch { return ''; } };
const GIT = find('git'), BASH = find('bash');
const made: string[] = [];
afterAll(() => { for (const dir of made) rmSync(dir, { recursive: true, force: true }); });

interface Box {
  /** Run the sandbox's copy of the script. */ run(extra?: Record<string, string>): { status: number | null; out: string };
  /** git in the sandbox's working repository; in its remote. */ work(...args: string[]): string; origin(...args: string[]): string;
  /** Uploads that reached the remote; every git command the script ran; what the script's scratch folder holds. */
  uploads(): number; ran(): string[]; scratch(): string[];
  head: string;
}

/** A repository with one commit on main, a remote beside it that refuses the first `refuse` uploads, and the script. */
function sandbox(refuse = 0): Box {
  const root = mkdtempSync(join(tmpdir(), 'dth-deploy-')); made.push(root);
  const work = join(root, 'work'), origin = join(root, 'origin.git'), bin = join(root, 'bin'), tmp = join(root, 'tmp');
  const log = join(root, 'git.log'), count = join(root, 'uploads');
  for (const dir of [join(work, 'scripts'), bin, tmp]) mkdirSync(dir, { recursive: true });
  writeFileSync(join(root, 'gitconfig'), '');
  const env = {
    PATH: `${bin}:${process.env.PATH}`, HOME: root, TMPDIR: tmp, GIT_CONFIG_GLOBAL: join(root, 'gitconfig'), GIT_CONFIG_NOSYSTEM: '1', GIT_TERMINAL_PROMPT: '0',
    GIT_AUTHOR_NAME: 'Sandbox', GIT_AUTHOR_EMAIL: 'sandbox@example.invalid', GIT_COMMITTER_NAME: 'Sandbox', GIT_COMMITTER_EMAIL: 'sandbox@example.invalid',
    DEPLOY_PUSH_PAUSE: '0',
  };
  const git = (cwd: string) => (...args: string[]) => execFileSync(GIT, args, { cwd, env, encoding: 'utf8' }).trim();
  const inWork = git(work), inOrigin = git(origin);
  const exe = (path: string, text: string) => writeFileSync(path, text, { mode: 0o755 });
  // the stand-ins
  exe(join(bin, 'npm'), `#!/bin/bash
case "$1 \${2:-}" in
  "test ") exit 0 ;;
  "run build") mkdir -p dist/assets
    [ "\${SANDBOX_BUILD:-}" = empty ] && exit 0
    printf '<!doctype html><title>built</title>\\n' > dist/index.html && printf 'console.log(1)\\n' > dist/assets/main.js ;;
  *) echo "unexpected: npm $*" >&2; exit 64 ;;
esac
`);
  exe(join(bin, 'git'), `#!/bin/bash\nprintf '%s\\n' "$*" >> "${log}"\nexec "${GIT}" "$@"\n`);
  // the remote, and its doorkeeper
  mkdirSync(origin); inOrigin('init', '--quiet', '--bare', '-b', 'main');
  exe(join(origin, 'hooks', 'pre-receive'), `#!/bin/bash
n=$(( $(cat "${count}" 2>/dev/null || echo 0) + 1 )); echo "$n" > "${count}"
if [ "$n" -le ${refuse} ]; then echo "sandbox: upload refused" >&2; exit 1; fi
`);
  // the working repository, with the script under test in it
  copyFileSync(SCRIPT, join(work, 'scripts', 'deploy.sh'));
  writeFileSync(join(work, 'game.txt'), 'the game\n');
  inWork('init', '--quiet', '-b', 'main'); inWork('add', '-A'); inWork('commit', '--quiet', '-m', 'The game');
  inWork('remote', 'add', 'origin', origin);
  // (the guard: this repository lies in the sandbox, and so does the only place it can upload to)
  if (!work.startsWith(root) || inWork('remote', 'get-url', 'origin') !== origin || inWork('remote') !== 'origin') throw new Error('the sandbox is not closed');
  return {
    run: (extra = {}) => { const r = spawnSync(BASH, [join(work, 'scripts', 'deploy.sh')], { cwd: root, env: { ...env, ...extra }, encoding: 'utf8' }); return { status: r.status, out: `${r.stdout}${r.stderr}` }; },
    work: inWork, origin: inOrigin,
    uploads: () => existsSync(count) ? Number(readFileSync(count, 'utf8')) : 0,
    ran: () => existsSync(log) ? readFileSync(log, 'utf8').split('\n').filter(Boolean) : [],
    scratch: () => readdirSync(tmp),
    head: inWork('rev-parse', 'HEAD'),
  };
}

/** The script left the working repository as it found it: its branch and commit, its index, and nothing extra. */
function expectNothingLeftBehind(b: Box) {
  expect(b.work('branch', '--format=%(refname:short)')).toBe('main');
  expect(b.work('worktree', 'list', '--porcelain').split('\n').filter((l) => l.startsWith('worktree ')).length).toBe(1);
  expect(b.work('rev-parse', 'HEAD')).toBe(b.head); expect(b.work('symbolic-ref', '--short', 'HEAD')).toBe('main');
  expect(b.work('status', '--porcelain')).toBe('?? dist/');
  expect(b.scratch()).toEqual([]);
}
const published = (b: Box) => b.origin('for-each-ref', '--format=%(refname:short)', 'refs/heads').split('\n').filter(Boolean);

describe.skipIf(!GIT || !BASH)('the deploy script, in a sandbox', { timeout: 60000 }, () => {
  it('publishes dist/, and nothing else, as one commit on gh-pages', () => {
    const b = sandbox(), r = b.run();
    expect(r.status, r.out).toBe(0);
    expect(published(b)).toEqual(['gh-pages']);
    expect(b.origin('ls-tree', '-r', '--name-only', 'gh-pages').split('\n')).toEqual(['.nojekyll', 'assets/main.js', 'index.html']);
    expect(b.origin('show', 'gh-pages:index.html')).toBe('<!doctype html><title>built</title>');
    expect(b.origin('log', '--format=%s|%P', 'gh-pages')).toBe(`Deploy ${b.head.slice(0, 7)}|`); // (one commit, with no parent)
    expect(r.out).toMatch(/Deployed/);
    expectNothingLeftBehind(b);
  });
  it('an upload that is refused is tried again', () => {
    const b = sandbox(1), r = b.run();
    expect(r.status, r.out).toBe(0);
    expect(b.uploads()).toBe(2); expect(published(b)).toEqual(['gh-pages']);
    expectNothingLeftBehind(b);
  });
  it('an upload refused every time: it says the game is not deployed, fails, and leaves nothing behind', () => {
    const b = sandbox(3), r = b.run();
    expect(r.status, r.out).not.toBe(0);
    expect(b.uploads()).toBe(3); expect(published(b)).toEqual([]);
    expect(r.out).toMatch(/NOT DEPLOYED/); expect(r.out).not.toMatch(/Deployed to|Deployed [0-9a-f]{7}/);
    expectNothingLeftBehind(b);
    // and the deploy after it, from the same repository, goes through
    const second = b.run();
    expect(second.status, second.out).toBe(0);
    expect(b.uploads()).toBe(4); expect(published(b)).toEqual(['gh-pages']);
    expectNothingLeftBehind(b);
  });
  it('how often it tries is the caller\'s to set', () => {
    const b = sandbox(99), r = b.run({ DEPLOY_PUSH_TRIES: '5' });
    expect(r.status).not.toBe(0); expect(b.uploads()).toBe(5);
  });
  it('a branch left behind by an earlier, interrupted deploy does not stop it', () => {
    const b = sandbox(); b.work('branch', 'gh-pages-tmp');
    const r = b.run();
    expect(r.status, r.out).toBe(0); expect(published(b)).toEqual(['gh-pages']);
  });
  it('the upload is made the way a slow connection needs: over HTTP/1.1, with a large post buffer', () => {
    const b = sandbox(); b.run();
    const push = b.ran().filter((l) => /\bpush\b/.test(l));
    expect(push.length).toBe(1);
    expect(push[0]).toMatch(/-c http\.version=HTTP\/1\.1\b/); expect(push[0]).toMatch(/-c http\.postBuffer=\d{8,}\b/);
    expect(push[0]).toMatch(/push --force origin [0-9a-f]{40}:refs\/heads\/gh-pages$/);
  });
  it('a build that made no index.html is not published', () => {
    const b = sandbox(), r = b.run({ SANDBOX_BUILD: 'empty' });
    expect(r.status, r.out).not.toBe(0); expect(r.out).toMatch(/NOT DEPLOYED/);
    expect(b.uploads()).toBe(0); expect(published(b)).toEqual([]);
  });
});
