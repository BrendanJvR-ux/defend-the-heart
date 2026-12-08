// Short vibrations on phones that have them: a leak into the organ, a boss arriving, the organ failing. Off when the
// player turns them off or asks for reduced motion; nothing at all where the browser can't vibrate.
import { motion } from './draw';

export const haptics = { on: true };
export const canVibrate = () => typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';
export function buzz(pattern: number | number[]) {
  if (!haptics.on || motion.reduced || !canVibrate()) return;
  try { navigator.vibrate(pattern); } catch { /* not allowed here */ }
}
export const BUZZ = { leak: 35, boss: [70, 50, 70], lost: 300 };
