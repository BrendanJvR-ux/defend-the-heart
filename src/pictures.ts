// The painted pictures: the watercolours of the sprite atlas (2026-12-26) for the nodes, the pathogens, two of the
// cells and the eleven organs, cut out and laid on a few sheets (src/art/). Where each lies, how large it is on the
// map, and the loading of them. Until they are there, and if one cannot be had, the drawings made in code stand in.
import { inked, inkify, inkSprite, struck, forgetInked, type InkOpts } from './ink';

type SheetName = 'nodes' | 'creatures' | 'bosses';
interface Sheet { /** Pixels across one picture's place. */ cell: number; cols: number; /** Empty paper round a picture in its place, both sides together. */ gap: number; names: string[] }
const words = (s: string) => s.split(' ');
export const SHEETS: Record<SheetName, Sheet> = {
  nodes: { cell: 200, cols: 7, gap: 1, names: ['igm', 'iga', 'igg', 'igd', 'ige', 'ifn', 'cmp'].flatMap((t) => [t + 1, t + 2, t + 3]) },
  creatures: { cell: 212, cols: 6, gap: 10, names: words('saureus spneumo spyogenes nmening listeria ecoli kpneumo salmonella mtb hpylori paeruginosa chlamydia virus jumper hijacker infected white neutrophil') },
  bosses: { cell: 300, cols: 5, gap: 10, names: words('colony flu meningo hepatitis sepsis granuloma burrower necrotizer herpes hiv superbug trojan biofilm fluke mimic plague storm plasmodium pandemic') },
};
const AT = new Map<string, { sheet: SheetName; x: number; y: number }>();
for (const [sheet, s] of Object.entries(SHEETS) as [SheetName, Sheet][]) s.names.forEach((n, i) => AT.set(n, { sheet, x: (i % s.cols) * s.cell, y: Math.floor(i / s.cols) * s.cell }));
/** Where a picture lies: its sheet and its place there (null: there is none of that name). */
export const spriteOf = (name: string) => AT.get(name) ?? null;

/** How far each reaches across on the map at scale 1 (its longer side, in map units): what the drawing it takes the
 *  place of did, so nothing on the map grows or shrinks. */
const SPAN: Record<string, number> = {
  saureus: 40, spneumo: 41, spyogenes: 50, nmening: 36, listeria: 46, ecoli: 47, kpneumo: 44, salmonella: 48, mtb: 46, hpylori: 48, paeruginosa: 56, chlamydia: 34,
  virus: 31, jumper: 38, hijacker: 41, infected: 38, white: 40, neutrophil: 36,
  colony: 82, flu: 84, meningo: 92, hepatitis: 92, sepsis: 92, granuloma: 80, burrower: 86, necrotizer: 84, herpes: 84, hiv: 86, superbug: 82, trojan: 80, biofilm: 84, fluke: 84, mimic: 86, plague: 96, storm: 92, plasmodium: 78, pandemic: 110,
};
export const spriteSpan = (name: string) => SPAN[name] ?? 0;

/** Painted standing up, with a crown, legs, claws or a face: it keeps upright whichever way it travels. (The rest point
 *  the way they go, or are as good one way up as another.) */
export const FACES_UP: ReadonlySet<string> = new Set(words('jumper hijacker infected colony flu meningo sepsis granuloma burrower necrotizer hiv superbug trojan biofilm fluke mimic plasmodium pandemic'));

/** Each organ's picture about its organ's centre, in map units: laid over the footprint the vessels run up to. */
export interface Placed { x: number; y: number; w: number; h: number }
export const ORGAN_ART: Record<string, Placed> = {
  heart: { x: -119, y: -205, w: 238, h: 331 }, lungs: { x: -222, y: -190, w: 444, h: 377 }, liver: { x: -296, y: -165, w: 610, h: 334 },
  kidney: { x: -138, y: -206, w: 331, h: 412 }, spleen: { x: -206, y: -212, w: 382, h: 425 }, marrow: { x: -268, y: -124, w: 540, h: 257 },
  stomach: { x: -296, y: -258, w: 462, h: 470 }, lymphnode: { x: -214, y: -206, w: 428, h: 386 }, skin: { x: -284, y: -152, w: 568, h: 278 },
  knee: { x: -134, y: -214, w: 268, h: 430 }, eye: { x: -158, y: -162, w: 396, h: 324 },
};

// ── Loading ──
const files: Record<string, string> = {
  nodes: new URL('./art/nodes.webp', import.meta.url).href, creatures: new URL('./art/creatures.webp', import.meta.url).href, bosses: new URL('./art/bosses.webp', import.meta.url).href,
  heart: new URL('./art/organ-heart.webp', import.meta.url).href, lungs: new URL('./art/organ-lungs.webp', import.meta.url).href, liver: new URL('./art/organ-liver.webp', import.meta.url).href,
  kidney: new URL('./art/organ-kidney.webp', import.meta.url).href, spleen: new URL('./art/organ-spleen.webp', import.meta.url).href, marrow: new URL('./art/organ-marrow.webp', import.meta.url).href,
  stomach: new URL('./art/organ-stomach.webp', import.meta.url).href, lymphnode: new URL('./art/organ-lymphnode.webp', import.meta.url).href, skin: new URL('./art/organ-skin.webp', import.meta.url).href,
  knee: new URL('./art/organ-knee.webp', import.meta.url).href, eye: new URL('./art/organ-eye.webp', import.meta.url).href,
};
const have = new Map<string, HTMLImageElement>();
/** One picture file: true once it is there and ready to be drawn, false when it cannot be had. */
const load = (name: string) => new Promise<boolean>((done) => {
  const im = new Image();
  im.onload = () => { const ok = () => { have.set(name, im); done(true); }; if (im.decode) im.decode().then(ok, ok); else ok(); };
  im.onerror = () => done(false);
  im.src = files[name];
});
/** Fetch them all. The promise is kept when what the first screen and any battle need is there (or cannot be had, or
 *  after `within` milliseconds: nobody waits longer); `came` is told of every arrival, so what was drawn in the
 *  meantime can be drawn again. */
export function loadPictures(came: () => void, within = 9000): Promise<void> {
  if (typeof document === 'undefined') return Promise.resolve();
  const tell = (ok: boolean) => { if (ok) { forgetInked(); came(); } return ok; };
  const first = Promise.all(['nodes', 'creatures', 'bosses', 'heart'].map(load)).then((r) => tell(r.some(Boolean)));
  void first.then(() => Promise.all(Object.keys(ORGAN_ART).filter((k) => k !== 'heart').map(load))).then((r) => tell(r.some(Boolean)));
  return Promise.race([first, new Promise<boolean>((r) => setTimeout(() => r(false), within))]).then(() => undefined);
}

// ── Drawing ──
/** The pen that goes over every painted picture of a node, a pathogen, a boss or a cell before it is shown, so that
 *  it sits among the drawings round it (2026-12-28: laid down bare, they stood out from the plate like stickers). It
 *  is the pen of the drawings made in code, held more lightly: more of the colour is kept (`wash`), less is hatched
 *  (`tone`), and a pen line runs round the picture where it was painted with a pale edge (`contour`). */
export const BRUSH: Omit<InkOpts, 'px'> = { gap: 1.8, lw: 0.3, wash: 0.88, tone: -0.25, contour: 0.8 };
/** The same for a piece cut out of a picture (a virus's core, the disc of an IgG's letter): no line at the cut. */
export const BRUSH_CUT: Omit<InkOpts, 'px'> = { ...BRUSH, contour: 0 };
/** Whether this one's picture is there to be drawn. */
export const painted = (name: string) => { const s = AT.get(name); return !!s && have.has(s.sheet); };
/** The way to turn a pathogen that travels at `angle`: not at all when its picture stands up. */
export const facing = (type: string, angle: number) => (FACES_UP.has(type) && painted(type) ? 0 : angle);
export const organPainted = (id: string) => have.has(id);
/** The same pen for the organs' paintings (2026-12-29, the day after the sprites': laid down bare, the organ was the
 *  one glossy thing on the plate). An organ is five times a pathogen's size, so its hatching is set wider apart and
 *  its line is heavier; a little more of its colour is taken off, and the side away from the light is shaded with the
 *  pen (`form`), as the organs drawn in code were. */
export const ORGAN_BRUSH: Omit<InkOpts, 'px'> = { gap: 3, lw: 0.36, wash: 0.84, tone: -0.2, contour: 1.3, form: 22 };
/** How sharp the pen is run over an organ's painting, in pixels to the map unit: as sharp as the organ is drawn, but
 *  never finer than `max` (the paintings hold under two pixels to the unit; at three the liver is two million pixels
 *  to go over, which took Chrome a tenth of a second and Apple's engine up to 0.7 s: leaning in, the one at two
 *  serves) nor coarser than `min` (a small picture of the atlas is not gone over at eleven times its size: the eleven
 *  took 120 ms together at a pixel to the unit, 26 ms at half). And how many gone-over paintings are kept (the organ on
 *  the map, the one made ahead of time, and a small one). */
export const ORGAN_PEN = { min: 0.5, max: 2, kept: 3 };
export const organPenScale = (px: number) => Math.min(ORGAN_PEN.max, Math.max(ORGAN_PEN.min, Math.ceil(px * 2) / 2));
const brushed = new Map<string, HTMLCanvasElement>();
/** An organ's painting gone over with the pen, at `q` pixels to the unit: made once, the last few kept. */
function brushedOrgan(id: string, im: HTMLImageElement, o: Placed, q: number): HTMLCanvasElement {
  const key = `${id}@${q}`, kept = brushed.get(key);
  if (kept) { brushed.delete(key); brushed.set(key, kept); return kept; } // (most recently used last)
  while (brushed.size >= ORGAN_PEN.kept) brushed.delete(brushed.keys().next().value!);
  const c = document.createElement('canvas'); c.width = Math.ceil(o.w * q); c.height = Math.ceil(o.h * q);
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, c.width, c.height);
  inkify(c, { px: q, ...ORGAN_BRUSH });
  brushed.set(key, c);
  return c;
}
/** Lay an organ's painting, gone over with the pen, about its organ's centre; `px`: how sharp it will be shown. False:
 *  it is not there. */
export function drawOrganPicture(ctx: CanvasRenderingContext2D, id: string, cx: number, cy: number, px = 1): boolean {
  const im = have.get(id), o = ORGAN_ART[id];
  if (!im || !o) return false;
  ctx.imageSmoothingQuality = 'high'; ctx.drawImage(brushedOrgan(id, im, o, organPenScale(px)), cx + o.x, cy + o.y, o.w, o.h);
  return true;
}

/** The picture itself, `span` across, centred at the origin of `c`. */
export function layPicture(c: CanvasRenderingContext2D, name: string, span: number) {
  const s = AT.get(name)!, sh = SHEETS[s.sheet], size = (span * sh.cell) / (sh.cell - sh.gap);
  c.imageSmoothingQuality = 'high'; c.drawImage(have.get(s.sheet)!, s.x, s.y, sh.cell, sh.cell, -size / 2, -size / 2, size, size);
}
/** Draw a picture at the origin, from a copy kept at the size it is shown. False: it is not there. */
export function drawPicture(ctx: CanvasRenderingContext2D, name: string, hit = false, span = spriteSpan(name), maxPx = 5): boolean {
  if (!painted(name)) return false;
  inkSprite(ctx, `pic:${name}:${span}${hit ? 'hit' : ''}`, span / 2 + 2, (c) => layPicture(c, name, span), BRUSH, maxPx, hit ? struck : undefined);
  return true;
}
/** The same, bent: cut into `n` slices from its tail (left) to its head, each moved across by `sway(u)`, u from 0 at the
 *  tail to 1 at the head. */
export function drawPictureBent(ctx: CanvasRenderingContext2D, name: string, hit: boolean, n: number, sway: (u: number) => number): boolean {
  if (!painted(name)) return false;
  const span = spriteSpan(name), half = span / 2 + 2, m = ctx.getTransform(), dw = (half * 2) / n;
  const im = pictureCopy(name, span, hit, Math.min(5, Math.hypot(m.a, m.b))), sw = im.width / n;
  for (let i = 0; i < n; i++) ctx.drawImage(im, i * sw, 0, sw, im.height, -half + i * dw, -half + sway((i + 0.5) / n), dw + 0.35, half * 2);
  return true;
}
const pictureCopy = (name: string, span: number, hit: boolean, px: number) => inked(`pic:${name}:${span}${hit ? 'hit' : ''}`, px, span + 4, span + 4, (c) => layPicture(c, name, span), BRUSH, hit ? struck : undefined);
