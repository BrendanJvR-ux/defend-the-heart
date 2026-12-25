// The two plates that stop a game: Pause, which holds it still to look at it, and the menu's first page while an
// organ is on the screen, which has everything that can be done with it. Other games, the collections and the ranking
// are on the title, one press away. Markup only: main.ts shows it and acts on its buttons.
import { esc } from './text';

/** A game held still: its field stays in sight, and its pathogens and nodes can be looked at. */
export const pausedCardHtml = () => '<div class="plate"><b>Paused</b><button data-act="resume" class="primary">Resume</button><button data-act="menu">Menu</button></div>';

export interface GameMenuIn {
  /** The player's own game (campaign, endless, a daily), the tutorial's practice, or a duel's attack or defence. */
  kind: 'run' | 'practice' | 'attack' | 'duel';
  /** The organ's name as its title has it ("The Kidney"), and a line under it (the try this is, the patient). */ organ: string; kicker: string;
  /** Can the wave be fought again from its build, and the game started over (an attack: given up)? */ retry: boolean; restart: boolean;
  /** How many of the organ's tries are left, where a retry or a restart uses one (null: they are not counted). */ triesLeft: number | null;
  endless: boolean;
  gold: number; canResearch: boolean;
  /** "7 of 33 kinds met". */ met: string;
  /** Does the title's Continue come back to this game? */ keeps: boolean;
  /** On a phone, whose column holds the speed, Pause and the menu alone: is the sound on, is the screen full (null: it cannot be)? */
  phone?: { sound: boolean; full: boolean | null };
}

export function gameMenuHtml(x: GameMenuIn): string {
  const back = { run: 'Back to the game', practice: 'Back to the practice', attack: 'Back to the attack', duel: 'Back to the duel' }[x.kind];
  const none = x.triesLeft === 0, uses = x.triesLeft === null ? '' : none ? ' · no tries left' : x.triesLeft === 1 ? ' · uses your last try' : ` · uses one of ${x.triesLeft} tries left`, off = none ? ' disabled' : '';
  const again = x.kind === 'attack' ? '<button data-menu="giveUp" class="danger">Give up this attack<small>it counts as held off</small></button>'
    : x.kind === 'duel' ? '<button data-menu="restartOrgan" class="danger">Start the duel again<small>with a fresh build</small></button>'
    : `<button data-menu="restartOrgan" class="danger"${off}>Restart this organ<small>${x.endless ? 'the endless run ends: it asks first' : `from its first wave${uses}`}</small></button>`;
  const row = (on: boolean, html: string) => (on ? html : '');
  return `<h2>${x.kind === 'practice' ? 'A practice wave' : esc(x.organ)}</h2>${x.kicker ? `<p class="kicker">${esc(x.kicker)}</p>` : ''}
    <div class="menuButtons">
      <button data-menu="close" class="primary">${back}</button>
      ${row(x.retry, `<button data-menu="retryWave"${off}>Retry this wave<small>back to its build${uses}</small></button>`)}
      ${x.kind === 'practice' ? `<button data-menu="endPractice">End the practice<small>nothing in it counts, and ${x.keeps ? 'your own game' : 'the title'} waits as you left it</small></button>` : row(x.restart, again)}
      ${row(x.kind === 'run', `<button data-menu="shop"${x.canResearch ? ' class="badge"' : ''}>Research Laboratory<small>${x.gold} gold · ${x.canResearch ? 'something within reach' : 'research that lasts'}</small></button>`)}
      <button data-menu="guide">Field Guide<small>${esc(x.met)}</small></button>
      <button data-menu="howto">How to play<small>the rules, on one page</small></button>
      <button data-menu="settings">Settings<small>text size, motion, sound, keys</small></button>
      ${row(x.kind !== 'practice', `<button data-menu="mainMenu">Main menu<small>${!x.keeps ? 'your other games and collections' : x.phone ? 'Continue comes back here' : 'your other games and collections; Continue comes back here'}</small></button>`)}
      ${x.phone ? `<button data-menu="sound" aria-pressed="${x.phone.sound}">Sound: ${x.phone.sound ? 'on' : 'off'}</button>${x.phone.full === null ? '' : `<button data-menu="fullScreen" aria-pressed="${x.phone.full}">${x.phone.full ? 'Leave full screen' : 'Full screen'}</button>`}` : ''}
    </div>`;
}
