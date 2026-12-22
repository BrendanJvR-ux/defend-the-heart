// Small pictures for the page (panel, shop, cards): pathogens, white cells and lymph nodes drawn once on a canvas in
// the map's own style, kept as image data.
import { CONFIG, type NodeType, type PathogenType } from './config';
import { drawPathogen, drawWhiteCell, drawNodeIcon, drawNeutrophil, drawLymphocyte, drawBasophil, drawMastCell } from './draw';
import type { Unit } from './sim';
import type { IggSkin } from './nodeArt';

const icons = new Map<string, string>();
/** An <img> of a pathogen or a white cell, `size` pixels square. */
export function icon(kind: PathogenType | 'cell', size = 36): string {
  const key = kind + size;
  if (!icons.has(key)) {
    const c = document.createElement('canvas'); const dpr = 2; c.width = size * dpr; c.height = size * dpr;
    const x = c.getContext('2d')!; x.scale(dpr, dpr);
    if (kind === 'cell') drawWhiteCell(x, size / 2, size / 2, 0, 0, size / 60);
    else drawPathogen(x, kind, size / 2, size / 2, 0, 0, CONFIG.pathogens[kind].boss ? size / 100 : CONFIG.pathogens[kind].taxon ? size / 44 : size / 36);
    icons.set(key, c.toDataURL());
  }
  return `<img class="ico" alt="" width="${size}" height="${size}" src="${icons.get(key)}">`;
}
/** The image data of one of the player's cells, as drawn on the map (for the Cells panel). */
export function unitIcon(u: Unit, size = 26): string {
  const key = 'unit-' + u + size;
  if (!icons.has(key)) {
    const c = document.createElement('canvas'); const dpr = 2; c.width = c.height = size * dpr;
    const x = c.getContext('2d')!; x.scale(dpr, dpr); const m = size / 2, r = size * 0.42;
    if (u === 'white') drawWhiteCell(x, m, m, 0, 0, r / 16);
    else if (u === 'neutrophil') drawNeutrophil(x, m, m, r, 0);
    else if (u === 'lymphocyte') drawLymphocyte(x, m, m, r, 0);
    else if (u === 'basophil') drawBasophil(x, m, m, r, 0);
    else drawMastCell(x, m, m, r * 0.85, 0);
    icons.set(key, c.toDataURL());
  }
  return icons.get(key)!;
}
/** The image data of a lymph node in one of its three forms, large enough to read its structure (148 × 116 at two
 *  pixels a point); `silhouette`: its shape only, in sepia, for a form not yet found. */
export function formIcon(t: NodeType, level: 1 | 2 | 3 = 1, skin: IggSkin = 'classic', silhouette = false): string {
  const key = `form-${t}${level}${skin}${silhouette ? 's' : ''}`;
  if (!icons.has(key)) {
    const c = document.createElement('canvas'); c.width = 296; c.height = 232;
    const x = c.getContext('2d')!; x.scale(2, 2); drawNodeIcon(x, t, 74, 59, 1.18, 0, level, skin);
    if (silhouette) {
      x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = 'rgba(74,52,38,0.62)'; x.fillRect(0, 0, c.width, c.height);
      x.globalCompositeOperation = 'source-over'; x.fillStyle = 'rgba(250,240,220,0.92)'; x.font = 'italic 700 56px Palatino, Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('?', 148, 128);
    }
    icons.set(key, c.toDataURL());
  }
  return icons.get(key)!;
}
/** The image data of a lymph node of this type (for an <img src>). */
export function nodeIcon(t: NodeType, skin: IggSkin = 'classic'): string {
  const key = 'node-' + t + skin;
  if (!icons.has(key)) {
    const c = document.createElement('canvas'); c.width = 88; c.height = 68;
    const x = c.getContext('2d')!; x.scale(2, 2); drawNodeIcon(x, t, 22, 18, 0.48, 0, 1, skin);
    icons.set(key, c.toDataURL());
  }
  return icons.get(key)!;
}
