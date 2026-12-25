// The Organs page: the body with its organs, the doctrine worn, and every organ to play or replay, one to a row.
import { CONFIG, LEVELS, organWord } from './config';
import { CHALLENGE_GOLD, challengeModes, goldFor, organStars, type Career } from './career';
import { bodyMapSvg } from './bodyMap';
import { backRow, esc } from './text';

/** The page, for a career with its first `unlocked` organs open. `loadout`: the doctrine's row, if there is one. */
export function organsHtml(c: Career, unlocked: number, loadout: string): string {
  const next = LEVELS.findIndex((_, i) => i < unlocked && !c.cleared[i]), modes = challengeModes(c);
  const rows = LEVELS.map((L, i) => {
    const done = !!c.cleared[i], stars = organStars(c, i), fewest = c.fewest?.[i] ?? -1;
    const line = i >= unlocked ? 'locked' : done ? `cleared · best ${c.best[i]}/${L.hp}${fewest >= 0 ? ` · fewest leaks ${fewest}` : ''}` : esc(L.tagline);
    const again = !done ? '' : modes.map((d) => {
      const won = !!c.challenge?.[d]?.[i], gold = Math.round(goldFor(i, 0, true, 'normal') * (CHALLENGE_GOLD[d] ?? 1)), name = esc(CONFIG.difficulty[d].name);
      return `<button data-menu="levelMode" data-level="${i}" data-mode="${d}" aria-label="Replay the ${esc(organWord(i))} on ${name}: ${won ? 'won' : `the first win pays ${gold} gold or more`}">On ${name}<small>${won ? 'won' : `${gold}+ gold`}</small></button>`;
    }).join('');
    return `<li class="organRow"><button data-menu="level" data-level="${i}"${i === next ? ' class="primary"' : ''}${i === Math.max(0, next) ? ' data-first' : ''}${i < unlocked ? '' : ' disabled'}><span>${i + 1}. ${esc(L.title.replace(/^The /, ''))}${done ? ` <span class="stars">${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}</span>` : ''}</span><small>${line}</small></button>${again}</li>`;
  }).join('');
  return `<h2>Organs</h2><p class="sub">Clear an organ to unlock the next.${c.cleared.some(Boolean) ? ` A cleared organ can be replayed${modes.length ? ', and its first win on a harder difficulty pays extra gold' : ''}.` : ''}</p>
    <div class="organsPage"><div>${bodyMapSvg(c, unlocked)}${loadout}</div>
      <div><ol class="organList">${rows}</ol><p class="sub">★ one for clearing an organ, two with 60% of its health left, three at full health. Stars unlock rewards, listed under Honours in the Research Laboratory.</p></div></div>
    ${backRow()}`;
}
