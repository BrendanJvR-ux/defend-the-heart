// The laboratory's small inked pictures: one for each department, each research and each doctrine. Each is a few pen
// strokes in a 48 × 48 box, drawn in the page's ink (the stylesheet gives the stroke), with a `fill` class on the part
// a watercolour wash sits in. Pure strings: no DOM. (The seven node trainings use the nodes' own pictures instead.)
import type { UpgradeId, Dept } from './career';
import type { DoctrineId } from './doctrine';

const HEART = 'M24 40 C10 30 9 17 17 14 C21 13 24 16 24 19 C24 16 27 13 31 14 C39 17 38 30 24 40 Z';
const Y = 'M24 44 V28 M24 28 L13 13 M24 28 L35 13 M19.5 27 L9.5 14 M28.5 27 L38.5 14';

/** Departments' emblems. */
export const DEPT_ART: Record<Dept | 'honours' | 'hall', string> = {
  hall: '<path d="M6 42 H42 M9 42 V20 M39 42 V20 M5 20 L24 6 L43 20 Z"/><path d="M19 42 V28 Q24 22 29 28 V42 Z" class="fill"/><path d="M13 26 H16 M32 26 H35 M13 33 H16 M32 33 H35"/>',
  antibody: `<circle cx="24" cy="9" r="5" class="fill"/><path d="${Y}"/>`,
  cellular: '<circle cx="24" cy="24" r="17"/><path d="M15 22 Q13 14 21 15 Q25 16 24 21 Q30 17 33 22 Q36 29 29 30 Q24 30 23 26 Q19 30 16 27 Z" class="fill"/><path d="M12 33 l2 1 M33 35 l2 -1 M35 14 l1 2"/>',
  organ: `<path d="${HEART}" class="fill"/><path d="M21 14 V6 M27 13 Q29 6 35 8"/><path d="M17 24 Q21 21 23 26 M27 22 Q30 26 28 31"/>`,
  metabolic: '<path d="M8 25 C8 13 19 10 29 12 C39 14 43 23 40 30 C36 39 21 40 13 35 C9.5 32 8 29 8 25 Z" class="fill"/><path d="M13 27 Q15.5 17 18.5 26 Q21.5 35 24.5 25 Q27.5 15 30.5 26 Q33 34 36 24"/>',
  advanced: '<path d="M10 42 H38 M15 42 Q12 30 23 29 M21 9 L31 25 M18 11 L24 7 M28 27 L34 23"/><path d="M19 12 L25 8 L33 22 L27 26 Z" class="fill"/><circle cx="25" cy="33" r="3"/><path d="M33 26 Q40 32 34 42"/>',
  doctrine: '<path d="M13 5 V45"/><path d="M13 8 H38 L32 17 L38 26 H13 Z" class="fill"/><path d="M19 14 H28 M19 20 H26"/><circle cx="13" cy="5" r="2"/>',
  collection: '<path d="M15 9 H33 V14 H15 Z"/><path d="M17 14 V18 Q10 22 10 30 V39 Q10 44 15 44 H33 Q38 44 38 39 V30 Q38 22 31 18 V14" class="fill"/><path d="M18 34 Q22 26 25 33 Q28 39 31 30"/><path d="M15 23 H22"/>',
  honours: '<path d="M16 4 L20 20 M32 4 L28 20 M16 4 H24 M32 4 H24"/><circle cx="24" cy="31" r="12" class="fill"/><path d="M24 23 L26.4 28.4 L32 29 L27.8 32.8 L29 38.6 L24 35.6 L19 38.6 L20.2 32.8 L16 29 L21.6 28.4 Z"/>',
};

/** Each research's picture (the node trainings are drawn with the node's own art). */
export const RESEARCH_ART: Partial<Record<UpgradeId, string>> = {
  // ── Antibody Engineering ──
  affinity: `<circle cx="24" cy="12" r="6" class="fill"/><path d="${Y}"/><path d="M17 8 L20 11 M31 8 L28 11"/>`,
  synthesis: '<path d="M19 6 H29 M21 6 V17 L10 37 Q8 42 13 42 H35 Q40 42 38 37 L27 17 V6"/><path d="M14 32 H34 L37 38 Q38 40.5 35 40.5 H13 Q10 40.5 11 38 Z" class="fill"/><circle cx="21" cy="26" r="1.6"/><circle cx="27" cy="22" r="1.2"/><path d="M36 10 H44 M38 15 H45 M36 20 H42"/>',
  recognition: '<path d="M5 24 Q24 6 43 24 Q24 42 5 24 Z"/><circle cx="24" cy="24" r="8" class="fill"/><circle cx="24" cy="24" r="3"/><path d="M24 3 V7 M10 8 L13 11 M38 8 L35 11"/>',
  germinal: '<circle cx="24" cy="24" r="18"/><circle cx="24" cy="24" r="9" class="fill"/><path d="M24 15 V11 M33 24 H37 M24 33 V37 M15 24 H11"/><circle cx="14" cy="13" r="1.4"/><circle cx="35" cy="14" r="1.4"/><circle cx="34" cy="35" r="1.4"/><circle cx="13" cy="34" r="1.4"/>',
  memory: '<circle cx="24" cy="25" r="14" class="fill"/><path d="M24 16 V25 L30 29"/><path d="M40 14 A19 19 0 1 0 43 25"/><path d="M40 6 V14 H32"/>',
  igmSplash: '<path d="M24 8 L27.6 18.6 L39 19 L30 26 L33.4 37 L24 30.4 L14.6 37 L18 26 L9 19 L20.4 18.6 Z" class="fill"/><path d="M6 8 L9 11 M42 8 L39 11 M24 42 V46 M5 30 L8 29 M43 30 L40 29"/>',
  igeLong: '<path d="M13 6 H35 M13 42 H35 M16 6 Q16 19 24 24 Q32 29 32 42 M32 6 Q32 19 24 24 Q16 29 16 42"/><path d="M19 12 H29 Q27 19 24 22 Q21 19 19 12 Z M17.5 40 Q18 34 24 31 Q30 34 30.5 40 Z" class="fill"/>',
  // ── Cellular Immunity ──
  whiteLevel: '<circle cx="24" cy="19" r="13"/><path d="M18 17 Q17 11 23 13 Q26 14 25 18 Q30 16 31 20 Q31 25 26 24 Q22 23 23 20 Q20 22 18 17 Z" class="fill"/><path d="M14 36 L24 43 L34 36 M14 41 L24 48 L34 41"/>',
  cells: '<circle cx="18" cy="22" r="12"/><path d="M13 21 Q13 16 18 17 Q21 18 20 21 Q24 20 24 24 Q23 28 19 27 Q15 26 13 21 Z" class="fill"/><circle cx="35" cy="34" r="9" class="fill"/><path d="M31 34 H39"/>',
  headStart: '<path d="M9 44 V6"/><path d="M9 8 H25 L21 14 L25 20 H9 Z" class="fill"/><circle cx="32" cy="33" r="10"/><path d="M28 32 Q28 28 32 29 Q35 30 34 33 Q37 34 35 37 Q31 39 28 32 Z" class="fill"/>',
  neutroEats: '<path d="M21 24 L36 13 A18.5 18.5 0 1 0 36 35 Z" class="fill"/><circle cx="17" cy="16" r="2"/><circle cx="37" cy="24" r="2.4"/><circle cx="44" cy="24" r="2"/>',
  mastBurst: '<circle cx="24" cy="24" r="7" class="fill"/><path d="M24 13 V5 M24 35 V43 M13 24 H5 M35 24 H43 M16 16 L10.5 10.5 M32 16 L37.5 10.5 M16 32 L10.5 37.5 M32 32 L37.5 37.5"/><circle cx="24" cy="24" r="2"/>',
  chemotaxis: '<circle cx="23" cy="24" r="10" class="fill"/><path d="M3 17 H11 M2 24 H10 M3 31 H11"/><path d="M35 24 H45 M40.5 19.5 L45 24 L40.5 28.5"/><path d="M19 23 Q19 19 23 20 Q26 21 25 24 Q28 25 26 28 Q22 29 19 23 Z"/>',
  marrow: '<path d="M11 30 a4.6 4.6 0 1 1 6 -6 L24 17 a4.6 4.6 0 1 1 6 -6 a4.6 4.6 0 1 1 7 7 a4.6 4.6 0 1 1 -6 6 L24 31 a4.6 4.6 0 1 1 -6 6 a4.6 4.6 0 1 1 -7 -7 Z" class="fill"/><circle cx="22" cy="26" r="1.5"/><circle cx="26" cy="22" r="1.5"/>',
  // ── Organ Resilience ──
  reserve: `<path d="M24 4 L41 10 V24 Q41 37 24 45 Q7 37 7 24 V10 Z"/><path d="${HEART}" class="fill" transform="translate(4.8 5) scale(0.8)"/>`,
  repair: '<ellipse cx="24" cy="24" rx="15" ry="19" class="fill"/><path d="M24 7 Q19 15 25 23 Q30 31 24 41"/><path d="M17 12 H28 M19 19 H31 M20 28 H33 M17 36 H29"/>',
  rally: '<path d="M13 35 Q13 16 24 13 Q35 16 35 35 Z" class="fill"/><path d="M10 35 H38 M24 13 V7"/><circle cx="24" cy="6" r="2"/><circle cx="24" cy="39" r="2.6"/><path d="M6 19 Q2.5 26 6 33 M42 19 Q45.5 26 42 33"/>',
  second: `<path d="${HEART}" class="fill" transform="translate(6 7.5) scale(0.75)"/><path d="M41 28 A18 18 0 1 1 36 11"/><path d="M36 3 V11 H28"/>`,
  antibiotic: '<path d="M12 28 L28 12 a6.4 6.4 0 0 1 9 9 L21 37 a6.4 6.4 0 0 1 -9 -9 Z"/><path d="M20 20 L29 29 L21 37 a6.4 6.4 0 0 1 -9 -9 Z" class="fill"/>',
  abxDoses: '<path d="M6 24 L17 13 a5 5 0 0 1 7 7 L13 31 a5 5 0 0 1 -7 -7 Z"/><path d="M11.5 18.5 L18.5 25.5 L13 31 a5 5 0 0 1 -7 -7 Z" class="fill"/><path d="M24 34 L35 23 a5 5 0 0 1 7 7 L31 41 a5 5 0 0 1 -7 -7 Z"/><path d="M29.5 28.5 L36.5 35.5 L31 41 a5 5 0 0 1 -7 -7 Z" class="fill"/>',
  broadSpectrum: '<path d="M10 34 L21 23 a5 5 0 0 1 7 7 L17 41 a5 5 0 0 1 -7 -7 Z" class="fill"/><path d="M15.5 28.5 L22.5 35.5"/><path d="M26 18 L20 6 M29 19 L31 5 M32 21 L41 10 M34 24 L45 20"/>',
  tolerance: '<path d="M6 34 A18 18 0 0 1 42 34 Z"/><path d="M33.5 18.5 A18 18 0 0 1 42 34 H30 Z" class="fill"/><path d="M24 34 L15 20"/><circle cx="24" cy="34" r="2.4"/><path d="M8 26 L11 27.5 M15 16 L17 19 M24 13 V16"/>',
  // ── Metabolic Research ──
  metabolism: '<path d="M7 25 C7 13 18 10 29 12 C39 14 44 23 41 30 C37 39 21 40 12 35 C8.5 32 7 29 7 25 Z" class="fill"/><path d="M12 27 Q14.5 17 17.5 26 Q20.5 35 23.5 25 Q26.5 15 29.5 26 Q32 34 35.5 24"/>',
  funding: '<ellipse cx="24" cy="35" rx="14" ry="5"/><path d="M10 35 V29 M38 35 V29"/><ellipse cx="24" cy="28" rx="14" ry="5"/><path d="M10 28 V22 M38 28 V22"/><ellipse cx="24" cy="20" rx="14" ry="5" class="fill"/><path d="M20 20 Q24 17 28 20"/>',
  perfect: '<path d="M17 41 Q5 33 9 16 M31 41 Q43 33 39 16"/><path d="M9 16 Q14 17 13 22 M8 24 Q13 24 13 29 M10 31 Q15 30 16 35 M39 16 Q34 17 35 22 M40 24 Q35 24 35 29 M38 31 Q33 30 32 35"/><path d="M24 12 L26.9 19 L34.5 19.6 L28.7 24.5 L30.5 32 L24 28 L17.5 32 L19.3 24.5 L13.5 19.6 L21.1 19 Z" class="fill"/>',
  startEnergy: '<path d="M24 4 C32 15 38 22 38 30 A14 14 0 0 1 10 30 C10 22 16 15 24 4 Z"/><path d="M26.5 16 L17.5 30 H23.5 L21.5 40 L30.5 26 H24.5 Z" class="fill"/>',
  cheapFirst: '<path d="M6 22 L21 7 H40 V26 L25 41 Z" class="fill"/><circle cx="33" cy="14" r="2.6"/><path d="M17 26 H27"/>',
  extraNode: '<path d="M10 26 C10 13 26 9 33 18 C38 25 31 29 32 35 C29 42 10 39 10 26 Z" class="fill"/><path d="M17 26 Q20 21 24 25"/><path d="M38 5 V15 M33 10 H43"/>',
  veteran: '<path d="M24 4 L26.5 10 L33 10.5 L28 14.7 L29.6 21 L24 17.6 L18.4 21 L20 14.7 L15 10.5 L21.5 10 Z" class="fill"/><path d="M10 27 L24 37 L38 27 M10 35 L24 45 L38 35"/>',
  // ── Advanced Immunology ──
  inflammation: '<path d="M24 45 C12 45 9 33 17 24 C17 30 21.5 30 21.5 26 C21.5 18 28 14 26 5 C36 13 41 26 37 35 C35 41 30 45 24 45 Z" class="fill"/><path d="M24 40 C20 38 20 33 24 29 C28 33 28 38 24 40 Z"/>',
  homeostasis: '<path d="M24 8 V41 M15 41 H33 M9 15 H39"/><circle cx="24" cy="8" r="2.2"/><path d="M9 15 L4 27 H14 Z M39 15 L34 27 H44 Z"/><path d="M4 27 Q9 33 14 27 Z M34 27 Q39 33 44 27 Z" class="fill"/>',
  cytokines: '<circle cx="10" cy="24" r="7" class="fill"/><circle cx="38" cy="24" r="7"/><path d="M20 17 Q24 24 20 31 M25 14 Q30.5 24 25 34"/><circle cx="38" cy="24" r="2"/>',
  maturation: '<path d="M11 44 V36 M11 36 L6 29 M11 36 L16 29"/><path d="M26 44 V31 M26 31 L18 20 M26 31 L34 20"/><circle cx="26" cy="17" r="4" class="fill"/><path d="M41 30 V8 M36 13 L41 8 L46 13"/>',
};

/** Each doctrine's device, for its banner. */
export const DOCTRINE_ART: Record<DoctrineId, string> = {
  citadel: '<path d="M11 43 V17 H16 V12 H21 V17 H27 V12 H32 V17 H37 V43 Z" class="fill"/><path d="M20 43 V33 Q24 27 28 33 V43 M16 24 H19 M29 24 H32"/>',
  web: '<path d="M24 4 V44 M4 24 H44 M10 10 L38 38 M38 10 L10 38"/><path d="M24 12 L32.5 15.5 L36 24 L32.5 32.5 L24 36 L15.5 32.5 L12 24 L15.5 15.5 Z"/><path d="M24 18 L28.2 19.8 L30 24 L28.2 28.2 L24 30 L19.8 28.2 L18 24 L19.8 19.8 Z" class="fill"/>',
  executioner: '<path d="M8 12 H30 M8 22 H30 M8 32 H30"/><path d="M5 22 H33" stroke-width="3.4"/><circle cx="37" cy="34" r="8" class="fill"/><path d="M37 23 V45 M26 34 H48"/>',
  calamity: '<path d="M15 8 H33 M17 8 V15 Q9 20 9 29 V38 Q9 44 15 44 H33 Q39 44 39 38 V29 Q39 20 31 15 V8"/><path d="M27 17 L18 29 H24 L20 40 L31 26 H25 Z" class="fill"/>',
  army: '<circle cx="24" cy="14" r="8" class="fill"/><circle cx="13" cy="32" r="8" class="fill"/><circle cx="35" cy="32" r="8" class="fill"/><path d="M22 13 Q23 10 26 12 M11 31 Q12 28 15 30 M33 31 Q34 28 37 30"/>',
  fortress: `<path d="M24 3 L28 7 H34 V11 L41 13 V24 Q41 37 24 45 Q7 37 7 24 V13 L14 11 V7 H20 Z"/><path d="${HEART}" class="fill" transform="translate(6 7) scale(0.75)"/>`,
  glass: '<circle cx="17" cy="30" r="12" class="fill"/><path d="M24 20 L34 10 M29 26 L39 15"/><path d="M12 27 L17 31 L14 36 M19 24 L22 28"/><path d="M40 4 V9 M46 11 H41 M44 5 L41 8"/>',
  rapid: '<circle cx="25" cy="28" r="14" class="fill"/><path d="M21 8 H29 M25 8 V14 M25 28 L32 20 M36 16 L39 13"/><path d="M2 22 H8 M1 28 H7 M2 34 H8"/>',
  efficient: '<path d="M24 5 L27 10 L33 9 L33 15 L38 18 L35 23 L38 28 L33 31 L33 37 L27 36 L24 41 L21 36 L15 37 L15 31 L10 28 L13 23 L10 18 L15 15 L15 9 L21 10 Z"/><circle cx="24" cy="23" r="7" class="fill"/><path d="M24 19 V23 L27 25"/>',
  laststand: '<path d="M5 44 Q24 30 43 44 Z" class="fill"/><path d="M24 37 V6"/><path d="M24 8 H39 L34 14.5 L39 21 H24 Z"/><path d="M28.5 12.5 Q30 11 31 12.5 Q32 11 33.5 12.5 Q33.5 15 31 17 Q28.5 15 28.5 12.5 Z" class="fill"/>',
};

/** A picture as an inline SVG (the stylesheet draws it in ink; `fill` parts take the wash). */
export const art = (body: string, cls = '') => `<svg class="labArt${cls ? ` ${cls}` : ''}" viewBox="0 0 48 48" aria-hidden="true" focusable="false">${body}</svg>`;
/** A small coin, for prices and the purse. */
export const COIN = '<svg class="coin" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><circle cx="8" cy="8" r="6.6"/><path d="M8 4.4 V11.6 M5.8 6.2 Q8 4.6 10.2 6.2 M5.8 9.8 Q8 11.4 10.2 9.8"/></svg>';
/** A padlock, for what is closed. */
export const LOCK = '<svg class="lockArt" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M4 7.5 H12 V14 H4 Z"/><path d="M5.6 7.5 V5.2 Q5.6 2.6 8 2.6 Q10.4 2.6 10.4 5.2 V7.5" fill="none"/></svg>';
