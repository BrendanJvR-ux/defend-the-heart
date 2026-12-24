// What the game keeps in this browser: one way to read it and one to write it, whatever the browser allows (no storage,
// a full one, a value from an older or a broken save). Everything stays on the device.

/** A place that keeps text under keys: the browser's storage, or a stand-in in the tests. */
export interface KV { get(k: string): string | null; set(k: string, v: string): void }
export const safeGet = (kv: KV, k: string) => { try { return kv.get(k); } catch { return null; } };
export const safeSet = (kv: KV, k: string, v: string) => { try { kv.set(k, v); } catch { /* no storage: this visit only */ } };

/** Text kept in this browser, or null. */
export function keptText(key: string): string | null { try { return localStorage.getItem(key); } catch { return null; } }
/** Keep text. False if the browser would not take it: it lasts for this visit only. */
export function keepText(key: string, text: string): boolean { try { localStorage.setItem(key, text); return true; } catch { return false; } }
export function dropKept(key: string) { try { localStorage.removeItem(key); } catch { /* nothing was kept */ } }
/** A value kept as JSON, through a reader that makes sense of anything it is given (null: nothing kept, or nonsense). */
export function kept<T>(key: string, read: (x: unknown) => T): T {
  try { return read(JSON.parse(keptText(key) ?? 'null')); } catch { return read(null); }
}
export const keep = (key: string, value: unknown): boolean => keepText(key, JSON.stringify(value));
