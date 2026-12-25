// A replay's panel: what it is, how far it has got, and the moments to jump to. Pause, speed and sound are the top
// bar's, and their keys', as in a game. Pure: main.ts draws it, the tests read it.

import { esc } from './text';
import { STEP } from './sim';
import type { Highlight, Replay } from './replay';

/** Steps of the game as minutes and seconds. */
export const clock = (ticks: number) => { const sec = Math.max(0, Math.floor(ticks * STEP)); return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`; };

/** How it ended, in a few words. */
export function resultOf(r: Replay): string {
  if (!r.end) return 'unfinished';
  if (r.title.startsWith('Attack on')) return r.end.phase === 'defeat' ? 'the organ fell' : 'the organ held';
  return r.end.phase === 'victory' ? `won, ${r.end.heartHp} health left` : r.end.phase === 'defeat' ? 'lost' : 'left unfinished';
}

export interface WatchView {
  title: string; result: string;
  /** Steps played so far, and in all. */ at: number; len: number;
  /** The game's step the recording starts at: the highlights count from the game's own first. */ t0: number;
  marks: Highlight[];
  /** Recorded under other rules than today's. */ old: boolean;
}
export function watchPanelHtml(v: WatchView): string {
  // (a highlight in the first second is the start under another name)
  const marks = [{ tick: v.t0, label: 'The start' }, ...v.marks.filter((h) => clock(h.tick - v.t0) !== '0:00')];
  return `<h2><small>Replay</small>${esc(v.title)}</h2>
    <p class="hint">${clock(v.at)} of ${clock(v.len)} · ${esc(v.result)}</p>
    ${v.old ? '<p class="notice small">Recorded under an earlier version of the game\'s rules: the balance has changed since, so it may not play out exactly as it did.</p>' : ''}
    <section class="card"><h3>Highlights</h3><ul class="replayHl">${marks.map((h) => `<li><button data-act="replayJump" data-tick="${h.tick}"${h.tick <= v.t0 + v.at ? ' class="past"' : ''}><small>${clock(h.tick - v.t0)}</small> ${esc(h.label)}</button></li>`).join('')}</ul></section>
    <div class="replayFoot"><button data-act="replayExit" class="primary">Back</button><button data-act="replaySave">Save as a file</button></div>`;
}
