// The few Node APIs the balance lab's scripts and the deploy script's test (tests/deployScript.test.ts) use (the
// project has no Node type package).
declare const process: { env: Record<string, string | undefined>; argv: string[] };
declare module 'node:fs' {
  export function readdirSync(dir: string): string[];
  export function readFileSync(path: string, enc: 'utf8'): string;
  export function readFileSync(path: string): Uint8Array;
  export function statSync(path: string): { size: number };
  export function writeFileSync(path: string, data: string, opts?: { mode?: number }): void;
  export function mkdirSync(dir: string, opts?: { recursive?: boolean }): void;
  export function mkdtempSync(prefix: string): string;
  export function copyFileSync(from: string, to: string): void;
  export function existsSync(path: string): boolean;
  export function rmSync(path: string, opts?: { recursive?: boolean; force?: boolean }): void;
}
declare module 'node:child_process' {
  interface RunOptions { cwd?: string; env?: Record<string, string | undefined>; encoding: 'utf8' }
  export function execFileSync(file: string, args: string[], opts: RunOptions): string;
  export function spawnSync(file: string, args: string[], opts: RunOptions): { status: number | null; stdout: string; stderr: string };
}
declare module 'node:os' { export function tmpdir(): string; }
declare module 'node:path' { export function join(...parts: string[]): string; export function resolve(...parts: string[]): string; }
