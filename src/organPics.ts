// The painted organs: watercolour pictures cut out of their paper, drawn in place of the organs' own drawings (the
// lymph node and the skin keep theirs). Each is fitted to a box around the organ's centre, in map units.
import heart from './assets/organs/heart.webp';
import lungs from './assets/organs/lungs.webp';
import liver from './assets/organs/liver.webp';
import kidney from './assets/organs/kidney.webp';
import spleen from './assets/organs/spleen.webp';
import marrow from './assets/organs/marrow.webp';
import stomach from './assets/organs/stomach.webp';
import eye from './assets/organs/eye.webp';

/** For each painted organ: its picture, the box it fits in (w × h) and how far its centre sits from the organ's. */
const PICS: Record<string, { src: string; w: number; h: number; dx?: number; dy?: number }> = {
  heart: { src: heart, w: 300, h: 330, dy: -26 },
  lungs: { src: lungs, w: 472, h: 385 },
  liver: { src: liver, w: 630, h: 330 },
  kidney: { src: kidney, w: 290, h: 400 },
  spleen: { src: spleen, w: 320, h: 440 },
  marrow: { src: marrow, w: 560, h: 272 },
  stomach: { src: stomach, w: 420, h: 320 },
  eye: { src: eye, w: 320, h: 320 },
};

const IMGS = new Map<string, HTMLImageElement>();
/** Start loading every picture; resolves once all have loaded. */
export function loadOrganPics(): Promise<void> {
  if (typeof Image === 'undefined') return Promise.resolve();
  return Promise.all(Object.entries(PICS).map(([id, p]) => new Promise<void>((ok) => {
    const i = new Image(); i.onload = () => { IMGS.set(id, i); ok(); }; i.onerror = () => ok(); i.src = p.src;
  }))).then(() => undefined);
}
/** Whether an organ is painted (it has a picture), and whether that picture has loaded. */
export const isPainted = (id: string) => id in PICS;
export const pictureReady = (id: string) => IMGS.has(id);

/** Draw an organ's picture centred on (cx, cy). The marrow is seen through a window cut into a bone. */
export function drawOrganPic(ctx: CanvasRenderingContext2D, id: string, cx: number, cy: number) {
  const p = PICS[id], img = IMGS.get(id);
  if (!p || !img) return;
  if (id === 'marrow') { drawBone(ctx, img, cx, cy); return; }
  const k = Math.min(p.w / img.naturalWidth, p.h / img.naturalHeight), w = img.naturalWidth * k, h = img.naturalHeight * k;
  const x = cx + (p.dx ?? 0), y = cy + (p.dy ?? 0);
  ctx.drawImage(img, x - w / 2, y - h / 2, w, h);
  if (id === 'eye') { ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(x, y, w / 2 - 3, h / 2 - 3, 0, 0, Math.PI * 2); ctx.stroke(); }
}

const INK = '#2a1e18';
/** A long bone lying across the map, seen from outside: a shaft between two knobbly ends, ivory, with an oval window
 *  cut into the shaft through its compact bone onto the spongy bone inside: trabeculae with red marrow between. */
function drawBone(ctx: CanvasRenderingContext2D, img: HTMLImageElement, cx: number, cy: number) {
  ctx.save(); ctx.translate(cx, cy);
  const SH = 66, KX = 220, KY = 56, KR = 60;
  const shaft = () => { ctx.beginPath(); ctx.moveTo(-KX, -SH); ctx.quadraticCurveTo(0, -SH + 12, KX, -SH); ctx.lineTo(KX, SH); ctx.quadraticCurveTo(0, SH - 12, -KX, SH); ctx.closePath(); };
  const knobs: [number, number, number][] = [[-KX, -KY, KR], [-KX - 8, KY, KR - 4], [KX, -KY, KR - 4], [KX + 8, KY, KR]];
  const parts = () => { shaft(); ctx.fill(); ctx.stroke(); for (const [x, y, r] of knobs) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); } };
  // the outline of the whole bone: every part stroked thick, then every part filled over it
  ctx.strokeStyle = INK; ctx.fillStyle = INK; ctx.lineWidth = 7; parts();
  const g = ctx.createLinearGradient(0, -130, 0, 130); g.addColorStop(0, '#fbf1dc'); g.addColorStop(0.55, '#ead6ae'); g.addColorStop(1, '#c9ad7c');
  ctx.fillStyle = g; ctx.strokeStyle = 'rgba(0,0,0,0)'; ctx.lineWidth = 0; parts();
  // the knobs' grooves, and faint lines along the shaft
  ctx.strokeStyle = 'rgba(120,88,48,0.55)'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * (KX - 4), -4); ctx.quadraticCurveTo(s * (KX + 30), 0, s * (KX + 58), 2); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(150,115,70,0.35)'; ctx.lineWidth = 1.4;
  for (const y of [-48, -36, 40, 52]) { ctx.beginPath(); ctx.moveTo(-KX + 40, y); ctx.quadraticCurveTo(0, y + (y < 0 ? 8 : -8), KX - 40, y); ctx.stroke(); }
  ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.beginPath(); ctx.ellipse(-60, -48, 120, 6, 0, 0, Math.PI * 2); ctx.fill();
  // the window: its cut edge (the compact bone's thickness), then the marrow inside it, shaded under the top lip
  const WX = 168, WY = 52, RIM = 8;
  ctx.fillStyle = '#f6ead0'; ctx.strokeStyle = INK; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.ellipse(0, 0, WX + RIM, WY + RIM, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.save(); ctx.beginPath(); ctx.ellipse(0, 2, WX, WY, 0, 0, Math.PI * 2); ctx.clip();
  const k = Math.max((WX * 2) / img.naturalWidth, (WY * 2) / img.naturalHeight) * 1.02;
  ctx.drawImage(img, -img.naturalWidth * k / 2, -img.naturalHeight * k / 2 + 2, img.naturalWidth * k, img.naturalHeight * k);
  const sh = ctx.createLinearGradient(0, -WY, 0, -WY + 26); sh.addColorStop(0, 'rgba(40,20,10,0.55)'); sh.addColorStop(1, 'rgba(40,20,10,0)');
  ctx.fillStyle = sh; ctx.fillRect(-WX, -WY, WX * 2, 30);
  ctx.restore();
  ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.ellipse(0, 2, WX, WY, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
}
