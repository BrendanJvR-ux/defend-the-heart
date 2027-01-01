// The two plates that stop a game: Pause, which holds it still to look at it, and the menu's first page while an
// organ is on the screen, which has everything that can be done with it. Other games, the collections and the ranking
// are on the title, one press away. And the page its Restart asks on in an endless run. Markup only: main.ts shows
// it and acts on its buttons.
import { esc } from './text';

/** A game held still: its field stays in sight, and its pathogens and nodes can be looked at. */
export const pausedCardHtml = () => '<div class="plate"><b>Paused</b><button data-act="resume" class="primary">Resume</button><button data-act="menu">Menu</button></div>';

export interface GameMenuIn {
  /** The player's own game (campaign, endless, a daily), one of the tutorial's lessons (a practice: nothing in it counts),
   *  or a duel's attack or defence. */
  kind: 'run' | 'practice' | 'attack' | 'duel';
  /** The organ's name as its title has it ("The Kidney"), and a line under it (the try this is, the patient; in the
   *  tutorial, which lesson this is). */ organ: string; kicker: string;
  /** Can the wave be fought again from its build, and the game started over (an attack: given up)? */ retry: boolean; restart: boolean;
  /** How many of the organ's tries are left, where a retry or a restart uses one (null: they are not counted). */ triesLeft: number | null;
  endless: boolean;
  gold: number; canResearch: boolean;
  /** "7 of 33 kinds met". */ met: string;
  /** Does the title's Continue come back to this game? */ keeps: boolean;
  /** In the tutorial: the lesson it waits at if it is left now (1: the first); null once its last lesson is learned. */ waits?: number | null;
  /** On a phone, whose column holds the speed, Pause and the menu alone: is the sound on, is the screen full (null: it cannot be)? */
  phone?: { sound: boolean; full: boolean | null };
}

export function gameMenuHtml(x: GameMenuIn): string {
  const back = { run: 'Back to the game', practice: 'Back to the lesson', attack: 'Back to the attack', duel: 'Back to the duel' }[x.kind];
  const none = x.triesLeft === 0, uses = x.triesLeft === null ? '' : none ? ' · no tries left' : x.triesLeft === 1 ? ' · uses your last try' : ` · uses one of ${x.triesLeft} tries left`, off = none ? ' disabled' : '';
  const again = x.kind === 'attack' ? '<button data-menu="giveUp" class="danger">Give up this attack<small>it counts as held off</small></button>'
    : x.kind === 'duel' ? '<button data-menu="restartOrgan" class="danger">Start the duel again<small>with a fresh build</small></button>'
    : `<button data-menu="restartOrgan" class="danger"${off}>Restart this organ<small>${x.endless ? 'from its first wave: the run goes on' : `from its first wave${uses}`}</small></button>`;
  const row = (on: boolean, html: string) => (on ? html : '');
  return `<h2>${x.kind === 'practice' ? 'The tutorial' : esc(x.organ)}</h2>${x.kicker ? `<p class="kicker">${esc(x.kicker)}</p>` : ''}
    <div class="menuButtons">
      <button data-menu="close" class="primary">${back}</button>
      ${row(x.retry, `<button data-menu="retryWave"${off}>Retry this wave<small>back to its build${uses}</small></button>`)}
      ${x.kind === 'practice' ? `<button data-menu="lessonAgain">Start this lesson again<small>from its first card</small></button><button data-menu="endPractice">Leave the tutorial<small>${x.waits ? `it waits at lesson ${x.waits}` : 'it is complete'}, and ${x.keeps ? 'your own game' : 'the title'} is as you left it</small></button>` : row(x.restart, again)}
      ${row(x.kind === 'run', `<button data-menu="shop"${x.canResearch ? ' class="badge"' : ''}>Research Laboratory<small>${x.gold} gold · ${x.canResearch ? 'something within reach' : 'research that lasts'}</small></button>`)}
      <button data-menu="guide">Field Guide<small>${esc(x.met)}</small></button>
      <button data-menu="howto">How to play<small>the rules, on one page</small></button>
      <button data-menu="settings">Settings<small>text size, motion, sound, keys</small></button>
      ${row(x.kind !== 'practice', `<button data-menu="mainMenu">Main menu<small>${!x.keeps ? 'your other games and collections' : x.phone ? 'Continue comes back here' : 'your other games and collections; Continue comes back here'}</small></button>`)}
      ${x.phone ? `<button data-menu="sound" aria-pressed="${x.phone.sound}">Sound: ${x.phone.sound ? 'on' : 'off'}</button>${x.phone.full === null ? '' : `<button data-menu="fullScreen" aria-pressed="${x.phone.full}">${x.phone.full ? 'Leave full screen' : 'Full screen'}</button>`}` : ''}
    </div>`;
}

/** Endless: what the menu's Restart asks before it begins the stage again. That organ again is its first choice, and
 *  the run is kept; ending the run (onto its board, and a new one from the heart) is a choice of its own, named as that. */
export interface StageRestartIn {
  /** The organ as a sentence has it ("knee"), the run's stage and the wave it is at. */ organ: string; stage: number; wave: number;
  /** What it costs where it counts as a fall (a wave of the stage is cleared: career.ts `restartFalls`), else null: the
   *  gold the waves survived will pay, and what being ranked here will do to the ranking, as an end screen writes it
   *  ("+25"; null for a run that has fallen before: it is on its board, and was ranked then). */
  fall: { gold: number; ranked: string | null } | null;
}
export function stageRestartHtml(x: StageRestartIn): string {
  const organ = esc(x.organ), cleared = x.stage - 1, f = x.fall;
  const kept = cleared ? `: its ${cleared} stage${cleared === 1 ? '' : 's'} cleared ${cleared === 1 ? 'is' : 'are'} kept` : '';
  const board = f?.ranked == null ? 'your leaderboard keeps the run\'s furthest point and counts one more fall' : 'the run is put on your leaderboard where it stands';
  const cost = f
    ? `<b>It counts as a fall</b>, as if the ${organ} had failed at wave ${x.wave}: ${board}, and the waves it survived are paid${f.gold ? ` (${f.gold} gold)` : ''}.${f.ranked == null ? '' : ` It is ranked here, where it first falls (ranking ${esc(f.ranked)}).`}`
    : 'None of its waves is cleared yet, so it costs nothing.';
  return `<h2>Restart the ${organ}?</h2>
    <p>The ${organ} begins again from its first wave, at full health. Your run continues${kept}.</p>
    <p>${cost}</p>
    <div class="menuButtons">
      <button data-menu="stageRestart" class="primary">Restart the ${organ}<small>stage ${x.stage} again, from its first wave</small></button>
      <button data-menu="abandonYes" class="danger">End the run<small>a new run, from the heart</small></button>
      <button data-menu="back" data-first>Carry on</button>
    </div>`;
}
