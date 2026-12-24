// The 3D prototype's paper: an organ's whole map as one flat drawing (the game paints its ground to fit the window
// instead: src/tissueWorld.ts).
import type { LevelDef } from '../config';
import { W, H } from '../level';
import { paper, seeded } from '../ink';
import { groundExtras } from '../draw';

const INK = '#2a1e18';

/** Each organ's own tissue, inked faintly behind the map, so every organ is a different place: the heart's muscle
 *  fibres, the lungs' air sacs, the liver's lobules, the kidney's tubules, the spleen's red pulp and white nodules, the
 *  marrow's spongy bone and fat, the stomach's folds, the lymph node's follicles, the skin's layers and the retina's
 *  vessels. Kept pale (it is the ground, not the game) and faded where the organ sits. */
function tissue(ctx: CanvasRenderingContext2D, L: LevelDef) {
  const R = seeded(L.id.length * 131 + 17), O = L.map.center;
  const ink = (rgb: string, a: number) => `rgba(${rgb},${Math.min(1, a * 1.9)})`;
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  // each organ's own colour, washed over the paper
  const TINT: Record<string, string> = { heart: '200,90,80', lungs: '230,150,160', liver: '170,100,60', kidney: '180,100,100', spleen: '150,60,110', marrow: '210,180,120', stomach: '220,120,100', lymphnode: '110,120,180', skin: '220,160,120', knee: '190,170,140', eye: '200,150,80' };
  ctx.fillStyle = `rgba(${TINT[L.id] ?? '200,150,120'},0.11)`; ctx.fillRect(0, 0, W, H);
  const fill = (rgb: string, a: number) => { ctx.fillStyle = ink(rgb, a); };
  const stroke = (rgb: string, a: number, w: number) => { ctx.strokeStyle = ink(rgb, a); ctx.lineWidth = w; };
  switch (L.id) {
    case 'heart': { // cardiac muscle: broad bundles of fibres sweeping round in curves, branching, with faint striations
      for (let i = 0; i < 22; i++) {
        const y0 = -140 + i * 56 + R() * 20, bend = 90 + R() * 80, tilt = (R() - 0.5) * 120;
        const at = (u: number) => [-60 + (W + 120) * u, y0 + 3 * (1 - u) ** 2 * u * -bend + 3 * (1 - u) * u * u * bend + u ** 3 * tilt] as const;
        const band = () => { ctx.beginPath(); for (let k = 0; k <= 40; k++) { const [x, y] = at(k / 40); k ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } };
        band(); stroke('160,70,60', 0.06, 26); ctx.stroke();
        band(); stroke('160,70,60', 0.08, 1.2); ctx.stroke();
        for (let k = 0; k < 60; k++) { const u = R(), [x, y] = at(u), [x2, y2] = at(Math.min(1, u + 0.01)), a = Math.atan2(y2 - y, x2 - x) + Math.PI / 2; stroke('150,60,50', 0.07, 1); ctx.beginPath(); ctx.moveTo(x - Math.cos(a) * 10, y - Math.sin(a) * 10); ctx.lineTo(x + Math.cos(a) * 10, y + Math.sin(a) * 10); ctx.stroke(); }
      }
      break;
    }
    case 'lungs': { // alveoli: clustered thin-walled air sacs
      for (let i = 0; i < 420; i++) { const x = R() * W, y = R() * H, r = 9 + R() * 16; stroke('170,90,100', 0.16, 1.3); fill('240,200,205', 0.12); ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
      break;
    }
    case 'liver': { // hexagonal lobules, each round a central vein, with portal triads at their corners
      const s = 46, hx = s * Math.sqrt(3);
      for (let row = -1; row < H / (s * 1.5) + 1; row++) for (let col = -1; col < W / hx + 1; col++) {
        const cx = col * hx + (row % 2 ? hx / 2 : 0), cy = row * s * 1.5;
        stroke('140,80,50', 0.15, 1.4); ctx.beginPath(); for (let k = 0; k <= 6; k++) { const a = Math.PI / 6 + (k * Math.PI) / 3; const x = cx + Math.cos(a) * s, y = cy + Math.sin(a) * s; k ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke();
        stroke('140,80,50', 0.07, 1); for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + (k * Math.PI) / 3; ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * 6, cy + Math.sin(a) * 6); ctx.lineTo(cx + Math.cos(a) * s * 0.9, cy + Math.sin(a) * s * 0.9); ctx.stroke(); }
        fill('120,50,40', 0.14); ctx.beginPath(); ctx.arc(cx, cy, 4.5, 0, Math.PI * 2); ctx.fill();
      }
      break;
    }
    case 'kidney': { // tubules looping through the cortex
      for (let i = 0; i < 70; i++) {
        let x = R() * W, y = R() * H, a = R() * Math.PI * 2;
        stroke('150,70,60', 0.13, 5); ctx.beginPath(); ctx.moveTo(x, y);
        for (let k = 0; k < 14; k++) { a += (R() - 0.5) * 1.6; x += Math.cos(a) * 14; y += Math.sin(a) * 14; ctx.lineTo(x, y); }
        ctx.stroke();
      }
      for (let i = 0; i < 26; i++) { const x = R() * W, y = R() * H; stroke('150,70,60', 0.18, 1.4); ctx.beginPath(); ctx.arc(x, y, 12, 0, Math.PI * 2); ctx.stroke(); fill('190,80,80', 0.12); ctx.beginPath(); ctx.arc(x, y, 8, 0, Math.PI * 2); ctx.fill(); } // glomeruli
      break;
    }
    case 'spleen': { // red pulp, densely stippled, with pale white-pulp nodules round little arterioles
      for (let i = 0; i < 2600; i++) { fill('160,40,60', 0.1 + R() * 0.08); ctx.beginPath(); ctx.arc(R() * W, R() * H, 1 + R() * 1.6, 0, Math.PI * 2); ctx.fill(); }
      for (let i = 0; i < 22; i++) { const x = R() * W, y = R() * H, r = 22 + R() * 18; fill('245,235,230', 0.5); stroke('140,60,80', 0.18, 1.2); ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); fill('170,40,50', 0.35); ctx.beginPath(); ctx.arc(x + r * 0.3, y, 2.5, 0, Math.PI * 2); ctx.fill(); }
      break;
    }
    case 'marrow': { // spongy bone: a lattice of trabeculae, the spaces holding fat cells
      for (let i = 0; i < 110; i++) { const x = R() * W, y = R() * H, a = R() * Math.PI, l = 40 + R() * 80; stroke('170,140,100', 0.2, 6 + R() * 6); ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + Math.cos(a + 0.5) * l * 0.5, y + Math.sin(a + 0.5) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l); ctx.stroke(); }
      for (let i = 0; i < 160; i++) { stroke('190,160,110', 0.16, 1); ctx.beginPath(); ctx.arc(R() * W, R() * H, 7 + R() * 9, 0, Math.PI * 2); ctx.stroke(); }
      break;
    }
    case 'stomach': { // the lining's folds, long and wavering
      for (let i = 0; i < 40; i++) {
        const y0 = i * 28 + R() * 10; stroke('170,80,70', 0.13, 8); ctx.beginPath();
        for (let x = -20; x <= W + 20; x += 20) { const y = y0 + Math.sin(x * 0.012 + i) * 14 + Math.sin(x * 0.04 + i * 2) * 4; x > -20 ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
        ctx.stroke();
      }
      break;
    }
    case 'lymphnode': { // follicles, each a dark rim round a pale germinal centre, among sinuses
      for (let i = 0; i < 34; i++) { const x = R() * W, y = R() * H, r = 26 + R() * 18; fill('80,90,150', 0.1); ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); fill('245,240,250', 0.35); ctx.beginPath(); ctx.arc(x + 4, y - 3, r * 0.55, 0, Math.PI * 2); ctx.fill(); }
      for (let i = 0; i < 1400; i++) { fill('60,70,130', 0.08); ctx.beginPath(); ctx.arc(R() * W, R() * H, 1.2, 0, Math.PI * 2); ctx.fill(); }
      break;
    }
    case 'skin': { // layers: the epidermis's cells in rows, wavy dermal papillae, hair follicles
      for (let row = 0; row < H; row += 46) {
        stroke('150,100,80', 0.14, 2); ctx.beginPath(); for (let x = 0; x <= W; x += 16) { const y = row + Math.sin(x * 0.03 + row) * 10; x ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke();
        for (let x = R() * 20; x < W; x += 22 + R() * 6) { stroke('150,100,80', 0.1, 1); ctx.beginPath(); ctx.ellipse(x, row + 20 + Math.sin(x * 0.03 + row) * 10, 9, 6, 0, 0, Math.PI * 2); ctx.stroke(); }
      }
      for (let i = 0; i < 10; i++) { const x = R() * W, y = R() * H; stroke('120,80,60', 0.16, 3); ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 20, y + 40, x + 6, y + 90); ctx.stroke(); }
      break;
    }
    case 'knee': { // connective tissue: long collagen fibres running along the leg, with a few fat cells between
      for (let i = 0; i < 120; i++) { const x = R() * W, y = R() * H, l = 60 + R() * 140, a = Math.PI / 2 + (R() - 0.5) * 0.4; stroke('170,140,110', 0.16, 1 + R() * 2); ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + (R() - 0.5) * 20, y + Math.sin(a) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l); ctx.stroke(); }
      for (let i = 0; i < 40; i++) { const x = R() * W, y = R() * H, r = 14 + R() * 14; fill('250,236,200', 0.18); stroke('180,150,110', 0.14, 1); ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
      break;
    }
    case 'eye': { // the retina: vessels branching out from the optic disc, over a field of photoreceptors
      for (let i = 0; i < 1800; i++) { fill('150,90,60', 0.07); ctx.beginPath(); ctx.arc(R() * W, R() * H, 1.4, 0, Math.PI * 2); ctx.fill(); }
      const branch = (x: number, y: number, a: number, len: number, w: number, d: number) => {
        if (d > 5 || w < 0.6) return;
        const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len;
        stroke('170,50,40', 0.16, w); ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo((x + x2) / 2 + Math.cos(a + 1.3) * len * 0.15, (y + y2) / 2 + Math.sin(a + 1.3) * len * 0.15, x2, y2); ctx.stroke();
        branch(x2, y2, a + 0.4 + R() * 0.2, len * 0.78, w * 0.7, d + 1); branch(x2, y2, a - 0.4 - R() * 0.2, len * 0.78, w * 0.7, d + 1);
      };
      for (let k = 0; k < 6; k++) branch(O.x, O.y, (k / 6) * Math.PI * 2 + 0.3, 150, 5, 0);
      break;
    }
  }
  ctx.restore();
}

/** The whole map's paper, at twice its size. */
export function paperArt(L: LevelDef): HTMLCanvasElement {
  const bg = document.createElement('canvas');
  bg.width = W * 2; bg.height = H * 2;
  const ctx = bg.getContext('2d')!;
  ctx.scale(2, 2);
  paper(ctx, W, H, 3);
  tissue(ctx, L);
  // soft light from the upper left, a little shade towards the lower right
  const light = ctx.createLinearGradient(0, 0, W, H);
  light.addColorStop(0, 'rgba(255,250,235,0.22)'); light.addColorStop(0.55, 'rgba(255,250,235,0)'); light.addColorStop(1, 'rgba(80,50,30,0.12)');
  ctx.fillStyle = light; ctx.fillRect(0, 0, W, H);
  // a faint warm wash where the organ sits
  const O = L.map.center;
  const g = ctx.createRadialGradient(O.x, O.y, 60, O.x, O.y, 420 + Math.max(L.map.rx, L.map.ry));
  g.addColorStop(0, 'rgba(230,170,150,0.18)'); g.addColorStop(1, 'rgba(230,170,150,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // aged parchment: the edges darkened and browned, a few foxing spots
  const edge = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.42, W / 2, H / 2, Math.hypot(W, H) * 0.56);
  edge.addColorStop(0, 'rgba(120,80,40,0)'); edge.addColorStop(1, 'rgba(120,80,40,0.2)');
  ctx.fillStyle = edge; ctx.fillRect(0, 0, W, H);
  const F = seeded(L.id.length * 97 + 3);
  for (let i = 0; i < 22; i++) {
    const x = F() * W, y = F() * H, r = 3 + F() * 10, fx = ctx.createRadialGradient(x, y, 0, x, y, r);
    fx.addColorStop(0, `rgba(150,100,50,${0.08 + F() * 0.1})`); fx.addColorStop(1, 'rgba(150,100,50,0)');
    ctx.fillStyle = fx; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  groundExtras(ctx, L);
  // the plate's frame: a heavy rule, a fine one inside it, and a small ornament at each corner
  ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.strokeRect(10, 10, W - 20, H - 20);
  ctx.lineWidth = 0.8; ctx.strokeRect(15, 15, W - 30, H - 30);
  for (const [cx, cy, sx, sy] of [[15, 15, 1, 1], [W - 15, 15, -1, 1], [15, H - 15, 1, -1], [W - 15, H - 15, -1, -1]] as const) {
    ctx.save(); ctx.translate(cx, cy); ctx.scale(sx, sy); ctx.lineWidth = 1.1; ctx.strokeStyle = INK;
    ctx.beginPath(); ctx.moveTo(0, 26); ctx.quadraticCurveTo(4, 4, 26, 0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(6, 30); ctx.quadraticCurveTo(10, 10, 30, 6); ctx.stroke();
    ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(9, 9, 2.4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  return bg;
}
