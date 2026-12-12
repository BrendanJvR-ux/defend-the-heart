// The Organs page's body map: the organs where they lie in the body, linked to their neighbours, each showing whether
// it is cleared (and its stars), the next to clear, or locked, and how much infection has spread into it.
import { CONFIG, LEVELS } from './config';
import { BODY, organStars, CHECKPOINTS, type Career } from './career';
import { esc } from './text';

/** The body's outline (head drawn apart), in the map's 200 × 300 figure. */
export const FIGURE_PATH = 'M88 46 L88 54 Q52 56 46 74 L26 172 Q24 180 30 182 L38 182 Q44 180 45 172 L58 108 L60 200 L56 292 Q56 298 64 298 L80 298 Q88 298 88 290 L96 212 L104 212 L112 290 Q112 298 120 298 L136 298 Q144 298 144 292 L140 200 L142 108 L155 172 Q156 180 162 182 L170 182 Q176 180 174 172 L154 74 Q148 56 112 54 L112 46 Z';

/** The title screen's plate: the body inked as in an old anatomy book, the arteries branching from a beating heart to
 *  every organ, a few pathogens closing in from outside, and its caption. Decorative: hidden from screen readers. */
export function titleArtSvg(): string {
  const H = BODY.heart, ORG = LEVELS.map((L) => [L.id, BODY[L.id]] as const).filter(([, b]) => b);
  const artery = (x: number, y: number, i: number) => { const mx = (H.x + x) / 2 + (i % 2 ? 14 : -14), my = (H.y + y) / 2 - 10; return `<path d="M${H.x} ${H.y} Q${mx} ${my} ${x} ${y}" class="taArtery"/><path d="M${H.x + 3} ${H.y + 3} Q${mx + 6} ${my + 8} ${x + 3} ${y + 3}" class="taVein"/>`; };
  const organs = ORG.map(([id, b], i) => `${id === 'heart' ? '' : artery(b.x, b.y, i)}`).join('') + ORG.map(([id, b]) => id === 'heart' ? '' : `<circle cx="${b.x}" cy="${b.y}" r="6.5" class="taOrgan"/>`).join('');
  const bugs = [[18, 60, 'b'], [186, 96, 'v'], [14, 200, 'v'], [190, 240, 'b'], [40, 286, 'b'], [176, 22, 'v']].map(([x, y, k], i) => k === 'b'
    ? `<rect x="${+x - 6}" y="${+y - 3}" width="12" height="6" rx="3" class="taBug" transform="rotate(${i * 37} ${x} ${y})"/>`
    : `<g class="taVirus" transform="translate(${x} ${y})"><circle r="3.6"/>${[0, 1, 2, 3, 4, 5].map((j) => `<line x1="0" y1="0" x2="${Math.cos(j) * 6}" y2="${Math.sin(j) * 6}"/>`).join('')}</g>`).join('');
  return `<svg class="titleArt" viewBox="-10 -6 220 330" aria-hidden="true">
    <rect x="-8" y="-4" width="216" height="326" rx="6" class="taPaper"/>
    <rect x="-2" y="2" width="204" height="314" class="taRule"/>
    <g class="bmFigure taFigure"><circle cx="100" cy="28" r="20"/><path d="${FIGURE_PATH}"/></g>
    ${organs}${bugs}
    <g class="taHeart" transform="translate(${H.x} ${H.y})"><path d="M0 9 C-14 -2 -10 -12 -3 -11 C0 -10 0 -7 0 -6 C0 -7 0 -10 3 -11 C10 -12 14 -2 0 9 Z"/></g>
    <text x="100" y="312" class="taCaption">Fig. 1 · the body defended</text>
  </svg>`;
}

/** The body map as inline SVG. `unlocked`: how many organs can be played. */
export function bodyMapSvg(c: Career, unlocked: number): string {
  const at = (id: string) => BODY[id];
  const pairs = new Set<string>();
  for (const [id, b] of Object.entries(BODY)) for (const o of b.near) pairs.add([id, o].sort().join('|'));
  const links = [...pairs].map((p) => { const [a, b] = p.split('|'), A = at(a), B = at(b); return A && B ? `<line x1="${A.x}" y1="${A.y}" x2="${B.x}" y2="${B.y}" class="bmLink"/>` : ''; }).join('');
  const nodes = LEVELS.map((L, i) => {
    const b = at(L.id);
    if (!b) return '';
    const cleared = !!c.cleared[i], open = i < unlocked, next = open && !cleared, sep = c.sepsis?.[L.id] ?? 0, stars = organStars(c, i);
    const cls = cleared ? 'cleared' : next ? 'next' : 'locked', cp = CHECKPOINTS.includes(L.id);
    const halo = sep > 0 ? `<circle cx="${b.x}" cy="${b.y}" r="${12 + sep * 90}" class="bmSepsis" style="opacity:${0.25 + sep * 3}"/>` : '';
    const label = `<text x="${b.x}" y="${b.y + 23}" class="bmName">${esc(L.organ)}</text>${sep > 0 ? `<text x="${b.x}" y="${b.y - 15}" class="bmSep">+${Math.round(sep * 100)}%</text>` : ''}`;
    const starTxt = cleared ? `<text x="${b.x}" y="${b.y + 32}" class="bmStars">${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}</text>` : '';
    const title = `${L.title}: ${cleared ? 'cleared' : next ? 'next to clear' : 'locked'}${sep > 0 ? `, infection +${Math.round(sep * 100)}% from its neighbours` : ''}${cp ? ', a checkpoint' : ''}`;
    const body = `${halo}<circle cx="${b.x}" cy="${b.y}" r="10" class="bmNode ${cls}"/>${cp ? `<circle cx="${b.x}" cy="${b.y}" r="13.5" class="bmCheck"/>` : ''}<text x="${b.x}" y="${b.y + 3.5}" class="bmNum">${i + 1}</text>${label}${starTxt}`;
    return open ? `<g data-menu="level" data-level="${i}" class="bmOrgan" aria-label="${esc(title)}"><title>${esc(title)}</title>${body}</g>` : `<g class="bmOrgan locked" aria-label="${esc(title)}"><title>${esc(title)}</title>${body}</g>`;
  }).join('');
  // a simple inked figure: head, neck, torso, arms and legs
  const figure = `<g class="bmFigure"><circle cx="100" cy="28" r="20"/><path d="${FIGURE_PATH}"/></g>`;
  return `<svg class="bodyMap" viewBox="0 0 200 300" role="group" aria-label="The body: your organs and how infection has spread between them">${figure}${links}${nodes}</svg>
    <p class="sub bmKey"><span class="k cleared"></span> cleared <span class="k next"></span> next <span class="k locked"></span> locked · <span class="k check"></span> checkpoint · <span class="k sepsis"></span> infection: an organ that loses health spreads it to its uncleared neighbours, making their pathogens up to ${Math.round(CONFIG.sepsis.max * 100)}% tougher; a flawless clear calms them.</p>`;
}
