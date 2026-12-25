// Phones held sideways, for the tests: the window the page really gets there (the browser's own bars taken off), and how
// much of each side the game's column, the notch and a margin take. An iPhone keeps 47 to 62 px clear at both ends for
// its notch or island; an Android in Chrome loses about 80 px of its height to the two bars.
export interface PhoneWindow { name: string; w: number; h: number; left: number; right: number; notch: number }
const COL = 138 + 10;
const phone = (name: string, w: number, h: number, notch = 0): PhoneWindow => ({ name, w, h, notch, left: Math.max(4, notch), right: COL + Math.max(4, notch) });
export const PHONES: PhoneWindow[] = [
  phone('iPhone SE in Safari', 667, 331), phone('iPhone 13 mini in Safari', 812, 327, 50), phone('iPhone 14 in Safari', 844, 340, 47),
  phone('iPhone 14 from the home screen', 844, 390, 47), phone('iPhone 16 Pro in Safari', 874, 352, 62), phone('iPhone 16 Pro Max in Safari', 956, 390, 62),
  phone('small Android in Chrome', 640, 280), phone('small Android in full screen', 640, 360), phone('Galaxy S in Chrome', 780, 280), phone('Galaxy S in full screen', 780, 360),
  phone('Pixel 8 in Chrome', 915, 332), phone('Pixel 8 in full screen', 915, 412),
];
