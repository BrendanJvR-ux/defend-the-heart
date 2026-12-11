// The Organs page's body map: the organs where they lie in the body, linked to their neighbours, each showing whether
// it is cleared (and its stars), the next to clear, or locked, and how much infection has spread into it.
import { CONFIG, LEVELS } from './config';
import { BODY, organStars, CHECKPOINTS, type Career } from './career';
import { esc } from './text';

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
  const figure = `<g class="bmFigure"><circle cx="100" cy="30" r="22"/><path d="M90 52 L90 60 Q62 62 58 78 L42 168 Q40 176 46 178 L52 178 Q56 176 57 168 L70 100 L72 196 L68 290 Q68 296 76 296 L88 296 Q94 296 94 290 L98 210 L102 210 L106 290 Q106 296 112 296 L124 296 Q132 296 132 290 L128 196 L130 100 L143 168 Q144 176 148 178 L154 178 Q160 176 158 168 L142 78 Q138 62 110 60 L110 52 Z"/></g>`;
  return `<svg class="bodyMap" viewBox="0 0 200 300" role="group" aria-label="The body: your organs and how infection has spread between them">${figure}${links}${nodes}</svg>
    <p class="sub bmKey"><span class="k cleared"></span> cleared <span class="k next"></span> next <span class="k locked"></span> locked · <span class="k check"></span> checkpoint · <span class="k sepsis"></span> infection: an organ that loses health spreads it to its uncleared neighbours, making their pathogens up to ${Math.round(CONFIG.sepsis.max * 100)}% tougher; a flawless clear calms them.</p>`;
}
