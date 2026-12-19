// Infect a Friend's pages: the page under Play (sign your name, choose an organ to infect, open a link, your
// exchanges), a link opened (what the friend did, and their outbreak to survive), a bad link, and the link ready to
// send. HTML only; main.ts wires the buttons (data-menu in the menu, data-act on the result screens).
import { LEVELS } from './config';
import { attackBudget, MUTATIONS } from './attack';
import { outbreakList } from './attackUi';
import { NAME_MAX, shownName, rivalries, scoreAfter, type Infection, type InfectSave, type Thread, type Strike } from './infect';
import { esc } from './text';

const organ = (i: number) => LEVELS[i].title.replace(/^The /, '').toLowerCase();
/** An organ's, as in "the lungs' energy". */
const organs = (i: number) => (organ(i).endsWith('s') ? `${organ(i)}'` : `${organ(i)}'s`);
const nameField = (name: string) => `<label class="infectName">Your name, as your friend will see it <input id="infectName" type="text" maxlength="${NAME_MAX}" value="${esc(name)}" placeholder="optional" autocomplete="nickname" spellcheck="false"></label>`;
const scoreLine = (t: { friend: string; score: [number, number] }) => `You ${t.score[0]} – ${t.score[1]} ${esc(shownName(t.friend))}`;
/** A result against an outbreak, in words, as its defender would say it. */
export const strikeWords = (r: Strike) => (r.held ? `held the ${organ(r.level)}, ${r.hp} of ${r.of} health kept` : `lost the ${organ(r.level)}`);
/** The same, said to the friend whose outbreak it was. */
export const strikeToSender = (r: Strike) => (r.held ? `I held my ${organ(r.level)} against your outbreak, with ${r.hp} of ${r.of} health left.` : `Your outbreak took my ${organ(r.level)}.`);

/** The page under Play: an organ to infect (or, for revenge, whom it goes to), a link to open, and the exchanges. */
export function infectHtml(save: InfectSave, revenge: { thread: Thread; strike?: Strike } | null, error = ''): string {
  const rows = rivalries(save).slice(0, 10).map((r) => `<tr><td>${esc(r.date.slice(0, 10))}</td><td>${esc(shownName(r.friend))}</td><td>round ${r.round}</td><td><b>${r.score[0]}</b> – ${r.score[1]}</td></tr>`).join('');
  const head = revenge
    ? `<h2>Revenge on ${esc(shownName(revenge.thread.friend))}</h2><p class="kicker">Choose the organ to infect</p>
      <p class="sub">${revenge.strike ? `You ${esc(strikeWords(revenge.strike))}. ` : ''}Now draw up an outbreak for them to survive: the link you send carries ${revenge.strike ? 'your result and ' : ''}your outbreak. ${scoreLine({ friend: revenge.thread.friend, score: revenge.strike ? scoreAfter(revenge.thread, revenge.strike.held) : revenge.thread.score })}.</p>`
    : `<h2>Infect a Friend</h2><p class="kicker">Send an outbreak as a link</p>
      <p class="sub">Draw up an outbreak on an organ, within its budget, and send the link. Your friend builds a defence with the organ's standard energy and tries to hold it; their result comes back to you as a link, with their revenge on you in it if they take it. Standard conditions on both sides: no career upgrades. Nothing here touches your career, and nothing is sent anywhere but where you send the link.</p>`;
  return `${head}
    ${nameField(save.name)}
    <div class="menuButtons attackOrgans">${LEVELS.map((l, i) => `<button data-menu="infectOrgan" data-level="${i}">${i + 1}. ${esc(l.title.replace(/^The /, ''))}<small>${l.hp} health · ${l.map.vessels.length} vessels · budget ${attackBudget(i)}</small></button>`).join('')}</div>
    ${revenge ? '' : `<h3>Open an infection link</h3>
    <p class="codeIn"><input id="infectIn" type="text" placeholder="https://…?infect=I1.…" autocomplete="off" spellcheck="false" aria-label="Infection link"><button data-menu="infectPaste">Open</button></p>
    ${error ? `<p class="needs small" role="alert">${esc(error)}</p>` : ''}
    <h3>Your exchanges</h3>
    ${rows ? `<table class="board"><tr><th>Last</th><th>With</th><th></th><th>Score</th></tr>${rows}</table>` : '<p class="hint">None yet.</p>'}`}
    <p><button data-menu="${revenge ? 'infectCancel' : 'back'}">Back</button></p>`;
}

/** A link opened: who sent it, how they did against yours, and what they send you. */
export function infectOpenHtml(x: Infection, own = false): string {
  const who = esc(shownName(x.from)), o = x.outbreak, r = x.reply;
  if (own) return `<h2>A link you sent</h2><p class="kicker">Infect a Friend</p><p class="warn">This is the link you made on this device: it is for your friend to open. You can try your own outbreak, but the result does not go back to anyone.</p>${o ? outbreakList(o) : ''}
    <div class="menuButtons">${o ? `<button data-menu="infectDefend">Try the outbreak yourself</button>` : ''}<button data-menu="infectHome" class="primary">Infect a Friend</button></div>`;
  const theirs = [x.score[1], x.score[0]];
  const res = r ? `<p class="vs"><b>${r.held ? `${who} held your outbreak` : `Your outbreak took ${who}'s ${organ(r.level)}`}</b>: ${r.held ? `the ${organ(r.level)} kept ${r.hp} of ${r.of} health` : 'its health reached 0'}, ${r.killed} pathogen${r.killed === 1 ? '' : 's'} destroyed.</p>` : '';
  const score = x.round > 1 ? `<p>Round ${x.round} · You <b>${theirs[0]}</b> – <b>${theirs[1]}</b> ${who}</p>` : '';
  if (!o) {
    return `<h2>${who} sent their result</h2><p class="kicker">Infect a Friend</p>${res}${score}
      <p class="sub">They took no revenge this time. Infect them again: draw up an outbreak, and send it back.</p>
      <div class="menuButtons"><button data-menu="infectRevengeOpen" class="primary">Revenge: infect ${who} back</button><button data-menu="infectHome">Not now</button></div>`;
  }
  const n = o.plan.reduce((a, g) => a + g.count, 0), vs = new Set(o.plan.map((g) => g.vessel)).size, L = LEVELS[o.level];
  return `<h2>${who} infected your ${organ(o.level)}</h2><p class="kicker">Infect a Friend${r ? ' · their revenge' : ''}</p>${res}${score}
    <p class="sub">Build a defence with the ${organs(o.level)} standard energy (${L.startEnergy}, no career upgrades) and hold it through the wave: ${L.hp} health, ${L.cells} white cell${L.cells === 1 ? '' : 's'}. The outbreak is shown on the map as you build.</p>
    <p><b>${n} pathogens</b> up ${vs} vessel${vs === 1 ? '' : 's'}${o.cards.length ? ` · mutation: ${esc(MUTATIONS[o.cards[0]].name)}` : ''}</p>
    ${outbreakList(o)}
    <div class="menuButtons"><button data-menu="infectDefend" class="primary">Defend the ${organ(o.level)}</button><button data-menu="infectHome">Not now</button></div>`;
}

/** A link that cannot be played, and why. */
export function infectBadHtml(why: string): string {
  return `<h2>This link cannot be played</h2><p class="kicker">Infect a Friend</p><p class="needs" role="alert">${esc(why)}</p>
    <div class="menuButtons"><button data-menu="infectHome" class="primary">Infect a Friend</button><button data-menu="back">Back</button></div>`;
}

/** The link, ready to send (signed with the player's name, which can be changed here). */
export function infectReadyHtml(name: string, text: string, what: { friend: string; outbreak: boolean; reply?: Strike }): string {
  const to = what.friend ? esc(what.friend) : 'your friend';
  return `<h2>${what.outbreak ? (what.reply ? 'Your result and your revenge are' : 'Your infection is') : 'Your result is'} ready</h2><p class="kicker">Infect a Friend</p>
    <p class="sub">Send this to ${to} any way you like: a message, an email, a chat. ${what.outbreak ? 'Whoever opens it defends against your outbreak, and can send their result back to you.' : 'Opening it shows them how you did, and lets them infect you again.'}</p>
    ${nameField(name)}
    <textarea id="infectText" class="shareText" readonly rows="5" aria-label="The link to send">${esc(text)}</textarea>
    <div class="menuButtons"><button data-menu="infectShare" class="primary">Share the link<small>your device's share sheet, or copied</small></button><button data-menu="infectHome">Done</button></div>`;
}

/** The buttons a defence against a friend's infection ends with. */
export function infectResultButtons(friend: string): string {
  const who = esc(shownName(friend));
  return `<button data-act="infectRevenge" class="primary">Revenge: infect ${who} back</button> <button data-act="infectReply">Send ${who} your result</button>`;
}
/** A line for the duel card while defending one. */
export const infectCardLine = (friend: string, round: number) => `<p class="hint small"><b>${esc(shownName(friend))}'s infection</b>${round > 1 ? ` · round ${round}` : ''}: when it ends, send your result back, or take revenge.</p>`;
