// The cosmetics' colours, shared by the map (draw.ts wears them) and the laboratory's collection (labUi.ts previews
// them), so a preview shows the very colours the map will take.

/** The vessel colourings: wall wash, lumen, lumen centre. (`plain`, the one worn until another is chosen, was nearly
 *  white in the lumen until 2026-12-29 and read as a pale pipe on the plate: it is a rose now, still the palest red.) */
export const VESSEL_LOOKS: Record<string, [string, string, string]> = {
  plain: ['#cf8e80', '#edc6ba', '#f6ddd2'],
  vesselCrimson: ['#c8665a', '#e09a8c', '#eebcb0'],
  vesselBlue: ['#9fb4cf', '#c6d4e6', '#dae4f0'],
  vesselInk: ['#b9b0a4', '#d9d2c6', '#e8e2d8'],
  vesselSea: ['#8fc2b8', '#bfe0d8', '#d8eee8'],
  vesselViolet: ['#a98cc4', '#cdb8de', '#e2d6ec'],
  vesselGold: ['#d2a648', '#ebcf86', '#f6e4b4'],
};
/** The glow round the organ, as "r,g,b". */
export const AURAS: Record<string, string> = { auraGold: '232,180,60', auraBlue: '80,150,220', auraGreen: '90,180,110', auraRose: '226,120,150', auraViolet: '150,100,210', auraEmber: '230,110,50' };
/** The map's paper: a colour laid over it (multiplied, so the ink and the drawing stay) and how strongly. */
export const PAPERS: Record<string, [string, number]> = { paperSepia: ['#b88a52', 0.32], paperMoss: ['#9cb48a', 0.32], paperSlate: ['#8ea4bc', 0.38], paperNight: ['#c89058', 0.5] };
