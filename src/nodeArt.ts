// The lymph nodes, drawn as the game draws them: each kind in its colour with its letter badge, at one of three levels
// (bought with gold on this organ: gold rims at level 2; gold veins and a halo at level 3, stars along the top for each
// level), and an IgG in the look of the family of bacteria it is aimed at.
import { inkSprite, sculptSprite, seeded } from './ink';
import type { BacteriumType, NodeType } from './config';

export const NODE_COLORS: Record<NodeType, { base: string; dark: string; light: string }> = {
  igm: { base: '#e0a33a', dark: '#8a5a12', light: '#f6d68a' },
  igg: { base: '#4a8ad8', dark: '#1e4a8a', light: '#a8ccf6' },
  iga: { base: '#4ab88a', dark: '#1e6a4a', light: '#a8e8c8' },
  ige: { base: '#c8508a', dark: '#6a1e4a', light: '#f0b8d8' },
  ifn: { base: '#7a6ad0', dark: '#3a2a7a', light: '#cfc6f4' },
  cmp: { base: '#d8603a', dark: '#7a2a12', light: '#f6c0a4' },
  igd: { base: '#c8b26a', dark: '#6a5a1e', light: '#f2e6b4' },
};

const INK = '#2a1e18', EMBER = '#e8762a', GOLD = '#c8922a', GOLD_L = '#f0c860', PINK = '#d89090';

/** IgG's looks: one for each bacterium it can be aimed at (generic for S. aureus, free). */
export type IggSkin = 'classic' | 'lancet' | 'chained' | 'comet' | 'kidney' | 'inclusion' | 'spiked' | 'lobed' | 'capsuled' | 'flagellar' | 'veined' | 'spiral';
export const IGG_SKINS: { skin: IggSkin; name: string; targets: string }[] = [
  { skin: 'classic', name: 'Generic', targets: 'Staph (free)' },
  { skin: 'lancet', name: 'Lancet pairs', targets: 'Pneumococci' },
  { skin: 'chained', name: 'Chained', targets: 'Strep' },
  { skin: 'comet', name: 'Comet tails', targets: 'Listeria' },
  { skin: 'kidney', name: 'Kidney pair', targets: 'Meningococci' },
  { skin: 'inclusion', name: 'Inclusion', targets: 'Chlamydia' },
  { skin: 'spiked', name: 'Spiked', targets: 'TB' },
  { skin: 'lobed', name: 'Lobed', targets: 'E. coli' },
  { skin: 'capsuled', name: 'Capsuled', targets: 'Klebsiella' },
  { skin: 'flagellar', name: 'Flagellar', targets: 'Salmonella' },
  { skin: 'veined', name: 'Veined', targets: 'Pseudomonas' },
  { skin: 'spiral', name: 'Spiral', targets: 'H. pylori' },
];
export const IGG_SKIN_OF: Record<BacteriumType, IggSkin> = {
  saureus: 'classic', spneumo: 'lancet', spyogenes: 'chained', listeria: 'comet', nmening: 'kidney', chlamydia: 'inclusion',
  mtb: 'spiked', ecoli: 'lobed', kpneumo: 'capsuled', salmonella: 'flagellar', paeruginosa: 'veined', hpylori: 'spiral',
};

/** The look of a placed IgG: its target's family. */
export function iggSkin(n: { type: NodeType; targets: BacteriumType[] }): IggSkin {
  if (n.type !== 'igg') return 'classic';
  return IGG_SKIN_OF[n.targets[0]] ?? 'classic';
}

function outline(ctx: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number, notch = 7, knobs = 0, seed = 1) {
  const R = seeded(seed), n = 72, amp = [R(), R()], pts: { x: number; y: number }[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, r = 1 + (knobs ? knobs * (0.5 * Math.sin(a * 9 + amp[0] * 6) + 0.35 * Math.sin(a * 14 + amp[1] * 6)) : 0);
    const d = Math.atan2(Math.sin(a - Math.PI / 2), Math.cos(a - Math.PI / 2));
    pts.push({ x: cx + Math.cos(a) * rx * r, y: cy + Math.sin(a) * ry * r - notch * Math.exp(-(d * d) / 0.09) });
  }
  ctx.beginPath();
  for (let i = 0; i <= n; i++) {
    const p = pts[i % n], q = pts[(i + 1) % n], m = { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 };
    if (i === 0) ctx.moveTo(m.x, m.y); else ctx.quadraticCurveTo(p.x, p.y, m.x, m.y);
  }
  ctx.closePath();
}

/** Each body's half-size, for tendrils, halo and the level stars. */
function extent(type: NodeType, skin: IggSkin): [number, number] {
  if (type === 'igg') return skin === 'comet' ? [50, 19] : skin === 'kidney' ? [51, 27] : skin === 'inclusion' ? [44, 26] : skin === 'spiral' ? [44, 23] : skin === 'chained' ? [44, 24] : skin === 'flagellar' ? [44, 22] : skin === 'lobed' ? [44, 25] : skin === 'capsuled' ? [52, 30] : [44, 22];
  return type === 'igm' ? [40, 29] : type === 'iga' ? [44, 28] : type === 'ifn' ? [38, 30] : type === 'cmp' ? [38, 30] : type === 'igd' ? [36, 28] : [38, 27];
}

function body(ctx: CanvasRenderingContext2D, type: NodeType, level: 1 | 2 | 3, skin: IggSkin = 'classic') {
  const col = NODE_COLORS[type];
  const wash = (cx: number, cy: number, r: number, light = col.light, base = col.base) => { const g = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.4, 3, cx, cy, r * 1.1); g.addColorStop(0, light); g.addColorStop(1, base); return g; };
  const fill = (style: string | CanvasGradient, line = 2.6) => { ctx.fillStyle = style; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = line; ctx.stroke(); };
  const dot = (x: number, y: number, r: number, style: string, a = 1) => { ctx.globalAlpha = a; ctx.fillStyle = style; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1; };
  const capsule = (rx: number, ry: number, cx = 0, cy = 0, w = 1.4, a = 0.45, c: string = col.dark) => { outline(ctx, cx, cy, rx, ry, 5); ctx.strokeStyle = c; ctx.globalAlpha = a; ctx.lineWidth = w; ctx.stroke(); ctx.globalAlpha = 1; };
  const line = (pts: number[][], style: string, w: number) => { ctx.strokeStyle = style; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); };
  const [ex, ey] = extent(type, skin);
  const gold = level >= 2, glow = level === 3;
  // the badge: white, ringed in gold from level 2
  const badge = (x = 0, y = 2, r = 12) => {
    ctx.fillStyle = '#ffffff'; ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    if (gold) { ctx.strokeStyle = GOLD; ctx.lineWidth = level === 3 ? 3 : 2.2; ctx.beginPath(); ctx.arc(x, y, r + 2.4, 0, Math.PI * 2); ctx.stroke(); }
  };
  // gold veins under the capsule, branching from the badge (level 3, and the veined IgG at any level)
  const veins = (n: number, seed: number, w = 1.5, c = GOLD) => {
    const R = seeded(seed);
    ctx.save(); outline(ctx, 0, 0, ex - 3, ey - 3, 5); ctx.clip();
    for (let i = 0; i < n; i++) {
      let a = (i / n) * Math.PI * 2 + R() * 0.4, x = Math.cos(a) * 13, y = 2 + Math.sin(a) * 10;
      const pts = [[x, y]];
      for (let k = 0; k < 4; k++) { a += (R() - 0.5) * 0.9; x += Math.cos(a) * 9; y += Math.sin(a) * 6; pts.push([x, y]); }
      line(pts, c, w);
      const m = pts[2]; line([m, [m[0] + Math.cos(a + 1) * 7, m[1] + Math.sin(a + 1) * 5]], c, w * 0.7);
    }
    ctx.restore();
  };

  // behind everything: a soft halo at level 3, then the afferent lymphatics, pink tendrils reaching off the node
  if (glow) {
    const g = ctx.createRadialGradient(0, 0, Math.min(ex, ey), 0, 0, ex + 12);
    g.addColorStop(0, 'rgba(255,214,120,0.75)'); g.addColorStop(1, 'rgba(255,214,120,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 0, ex + 12, ey + 12, 0, 0, Math.PI * 2); ctx.fill();
  }
  const R = seeded(type.length * 7 + (type === 'igg' ? skin.length : 0));
  for (const a of [-2.6, -0.5, 0.35, 2.75, 1.95]) {
    const x0 = Math.cos(a) * ex * 0.92, y0 = Math.sin(a) * ey * 0.92, len = 11 + R() * 6, b = a + (R() - 0.5) * 0.8;
    const x1 = x0 + Math.cos(b) * len, y1 = y0 + Math.sin(b) * len * 0.9, mx = (x0 + x1) / 2 + Math.cos(b + 1.57) * 3, my = (y0 + y1) / 2 + Math.sin(b + 1.57) * 3;
    for (const [c, w] of [[INK, 2.6], [PINK, 1.3]] as const) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(mx, my, x1, y1); ctx.stroke(); }
  }

  if (type === 'igm') {
    // L1 the plain rosette; L2 hollow follicles on spokes; L3 rounder, with dark hearts
    const rx = level === 3 ? 38 : 40, ry = level === 3 ? 31 : 29;
    outline(ctx, 0, 0, rx, ry, level === 3 ? 4 : 6); fill(wash(0, 0, 40), 3.2);
    capsule(rx - 6, ry - 6, 0, 0, gold ? 1.8 : 1.4, gold ? 0.8 : 0.45, gold ? GOLD : col.dark);
    if (level === 3) veins(5, 3);
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i / 5) * Math.PI * 2, x = Math.cos(a) * 25, y = 2 + Math.sin(a) * 17, fr = 6.2;
      if (level === 2) line([[Math.cos(a) * 11, 2 + Math.sin(a) * 8], [x - Math.cos(a) * fr, y - Math.sin(a) * fr]], GOLD, 1.8);
      ctx.beginPath(); ctx.arc(x, y, fr, 0, Math.PI * 2); fill(level === 2 ? '#fffaf0' : col.light, 1.5);
      if (level === 2) { ctx.strokeStyle = col.dark; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.arc(x, y, fr * 0.5, 0, Math.PI * 2); ctx.stroke(); }
      else dot(x - 1.3, y - 1.3, level === 3 ? 3.2 : 2.2, col.dark, level === 3 ? 0.8 : 0.5);
    }
    badge(0, 2, 10);
  } else if (type === 'igg') {
    const ry = ey;
    if (skin === 'lobed') {
      // a cluster of lobes with seams between
      // lobes in two blues, so the cluster reads at a glance, each outer one carrying a small pink rod (E. coli)
      [[-31, 2, 15], [-14, -11, 14], [-16, 13, 14], [14, -12, 14], [16, 13, 14], [32, 1, 15], [0, 0, 17]].forEach(([x, y, r], i) => {
        const deep = i % 2 === 1;
        ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); fill(deep ? wash(x, y, r, '#7aa8e8', '#1e4a9a') : wash(x, y, r, '#e4f0fc', '#6a9ade'), 2.8);
        dot(x - r * 0.3, y - r * 0.3, r * 0.25, '#ffffff', 0.5);
        if (i < 6) { const a = Math.atan2(y, x) + 1.2; ctx.save(); ctx.translate(x + Math.cos(a - 1.2) * 4, y + Math.sin(a - 1.2) * 3); ctx.rotate(a); ctx.beginPath(); ctx.roundRect(-5, -2.2, 10, 4.4, 2.2); fill('#e0507a', 1.2); ctx.restore(); }
      });
      for (const [x, y, a0, a1] of [[-14, -10, 2.3, 3.6], [14, -11, -0.5, 0.8], [-16, 12, 2.6, 3.9], [16, 12, -0.8, 0.5], [0, 0, 0.9, 2.2], [0, 0, 4.0, 5.4]]) {
        ctx.strokeStyle = gold ? GOLD : col.dark; ctx.globalAlpha = gold ? 0.95 : 0.5; ctx.lineWidth = gold ? 2 : 1.4;
        ctx.beginPath(); ctx.arc(x, y, x || y ? 13 : 17, a0, a1); ctx.stroke(); ctx.globalAlpha = 1;
      }
    } else if (skin === 'spiked') {
      // M. tuberculosis is acid-fast (red in the Ziehl-Neelsen stain): big crimson horns curving out all round
      // (none straight up, where the level stars go)
      for (const a of [-2.75, -2.15, -0.95, -0.35, 0.3, 0.95, 1.57, 2.2, 2.85, 3.45]) {
        const bx = Math.cos(a) * 41, by = Math.sin(a) * 20, tx = Math.cos(a) * 60, ty = Math.sin(a) * 34, nx = -Math.sin(a) * 6.5, ny = Math.cos(a) * 6.5;
        ctx.beginPath(); ctx.moveTo(bx + nx, by + ny); ctx.quadraticCurveTo((bx + tx) / 2 + nx * 0.7, (by + ty) / 2 + ny * 0.7, tx + nx * 0.5, ty + ny * 0.5);
        ctx.lineTo(bx - nx, by - ny); ctx.closePath(); fill(wash(tx, ty, 12, '#ff9a8a', '#b8202a'), 1.8);
      }
      outline(ctx, 0, 0, 44, ry, 5); fill(wash(0, 0, 44));
    } else if (skin === 'veined') {
      // Pseudomonas: its blue-green pigment, and one long whip-like flagellum off one end
      const whip: number[][] = []; for (let k = 0; k <= 16; k++) { const t = k / 16; whip.push([40 + t * 26, 2 + Math.sin(t * Math.PI * 3) * 4 * (0.4 + t)]); }
      line(whip, INK, 4.2); line(whip, gold ? GOLD_L : '#2ab0d8', 2.2);
      outline(ctx, 0, 0, 44, ry, 5); fill(wash(0, 0, 44, '#b8f2fa', '#1a9ac4'));
    } else if (skin === 'kidney') {
      // a diplococcus: two kidney-shaped halves, their notched sides facing across the gap, in one pale capsule
      ctx.beginPath(); ctx.ellipse(0, 0, 51, ry + 5, 0, 0, Math.PI * 2); ctx.fillStyle = 'rgba(236,242,252,0.85)'; ctx.fill();
      ctx.setLineDash([5, 4]); ctx.strokeStyle = 'rgba(42,30,24,0.55)'; ctx.lineWidth = 1.5; ctx.stroke(); ctx.setLineDash([]);
      const kidney = (cx: number, sx: number, rx: number, ky: number, notch: number) => {
        const n = 64; ctx.beginPath();
        for (let i = 0; i <= n; i++) {
          const a = (i / n) * Math.PI * 2, inner = Math.cos(a) * sx < 0;
          const x = cx + Math.cos(a) * rx * (inner ? 0.78 : 1) + (inner ? sx * notch * Math.exp(-(Math.sin(a) ** 2) / 0.18) : 0), y = Math.sin(a) * ky;
          if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
        }
        ctx.closePath();
      };
      for (const sx of [-1, 1]) {
        const cx = sx * 25;
        kidney(cx, sx, 23, ry + 1, 9); fill(wash(cx, 0, 24, col.light, '#2f6cc0'), 2.8);
        // a dark crescent inside, following the notch
        kidney(cx + sx * 3, sx, 13, ry - 6, 6); ctx.fillStyle = gold ? GOLD : col.dark; ctx.globalAlpha = gold ? 0.75 : 0.6; ctx.fill(); ctx.globalAlpha = 1;
        dot(cx + sx * 9, -ry + 8, 3.2, '#ffffff', 0.55);
      }
    } else if (skin === 'capsuled') {
      // Klebsiella's thick capsule: glossy and mucoid pink (as its colonies grow), firmly inked, with rods set in it
      outline(ctx, 0, 0, 53, ry + 9, 5); fill(wash(-14, -10, 54, '#fde8f0', '#eca8c0'), 2.4);
      ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.ellipse(0, 0, 47, ry + 4, 0, Math.PI * 1.08, Math.PI * 1.42); ctx.stroke();
      for (const [ang, rot] of [[0.2, 1.4], [2.95, 1.8], [1.5, 0], [-2.35, 0.7], [3.9, 2.4], [-0.75, 0.9]]) {
        const rx = Math.cos(ang) * 48, rY = Math.sin(ang) * (ry + 4.5);
        ctx.save(); ctx.translate(rx, rY); ctx.rotate(rot); ctx.beginPath(); ctx.roundRect(-4.5, -2, 9, 4, 2); fill('#b83a64', 1.1); ctx.restore();
      }
      outline(ctx, 0, 0, 42, ry - 1, 5); fill(wash(0, 0, 42));
    } else if (skin === 'flagellar') {
      // Salmonella swims with flagella all round its body: thick, wavy and dark navy (unlike the node's thin pink lymphatics)
      for (const ang of [-2.75, -2.15, -1.05, -0.4, 0.3, 0.95, 1.6, 2.25, 2.9, 3.4]) {
        const ca = Math.cos(ang), sa = Math.sin(ang), x0 = ca * 40, y0 = sa * (ry - 3), len = 22 + (Math.abs(ca) > 0.8 ? 6 : 0);
        const pts: number[][] = []; for (let k = 0; k <= 12; k++) { const t = k / 12, w = Math.sin(t * Math.PI * 2.4) * 3.4 * t; pts.push([x0 + ca * len * t - sa * w, y0 + sa * len * t * 0.8 + ca * w]); }
        line(pts, INK, 4.6); line(pts, gold ? GOLD_L : '#2a4a9a', 2.4);
      }
      outline(ctx, 0, 0, 44, ry, 5); fill(wash(0, 0, 44));
    } else {
      outline(ctx, 0, 0, 44, ry, 5); fill(skin === 'classic' ? wash(0, 0, 44, '#9cc4f4', '#2a64bc') : wash(0, 0, 44), skin === 'classic' ? 3.2 : 2.6);
    }
    if (skin !== 'lobed' && skin !== 'kidney') capsule(38, ry - 6, 0, 0, gold ? 1.8 : 1.4, gold ? 0.8 : 0.45, gold ? GOLD : col.dark);
    if (skin === 'veined') veins(9, 11, 2.6, level >= 2 ? GOLD : '#0a3a5a');
    else if (level === 3) veins(6, 7);
    const ox = skin === 'inclusion' ? 20 : 0;
    if (skin === 'comet') {
      // short rods, each trailing the actin comet tail Listeria pushes itself along with
      for (const [x, y, w] of [[-17, -6, -1], [-21, 8, 1], [18, -6, 1], [22, 8, -1]]) {
        // a long ember tail, wavy and tapering, streaming out past the edge of the node
        const d = Math.sign(x), x0 = x + d * 5, tx = x + d * 33, mx = (x0 + tx) / 2, h = 4.4;
        ctx.beginPath(); ctx.moveTo(x0, y - h);
        ctx.bezierCurveTo(mx - d * 4, y - h + w * 5, mx + d * 6, y - 1 - w * 4, tx, y + w * 2);
        ctx.bezierCurveTo(mx + d * 6, y + 1 - w * 4, mx - d * 4, y + h + w * 5, x0, y + h); ctx.closePath();
        fill(EMBER, 1.4);
        line([[x0 + d * 3, y], [mx, y + w * 1.6], [tx - d * 8, y + w * 2]], '#ffd2a8', 1.4);
        ctx.beginPath(); ctx.roundRect(x - 7, y - 3.2, 14, 6.4, 3.2); fill(gold ? GOLD_L : '#ffffff', 1.5);
      }
    } else if (skin === 'lancet') {
      // pneumococci: big lancet-shaped cocci in pairs, Gram-positive purple, each pair in a thick capsule poking out of the node
      for (const [x, a] of [[-40, 0.18], [40, -0.18]]) {
        ctx.beginPath(); ctx.ellipse(x, 0, 19, 12, a, 0, Math.PI * 2); ctx.fillStyle = 'rgba(246,250,255,0.95)'; ctx.fill();
        ctx.strokeStyle = gold ? GOLD : 'rgba(42,30,24,0.7)'; ctx.lineWidth = gold ? 2.2 : 1.6; ctx.stroke();
        for (const sd of [-1, 1]) {
          const cx = x + Math.cos(a) * sd * 7.6, cy = Math.sin(a) * sd * 7.6, ux = Math.cos(a) * 7.4, uy = Math.sin(a) * 7.4, vx = -Math.sin(a) * 10.5, vy = Math.cos(a) * 10.5;
          // a lancet: rounded where the pair meets, pointed at its outer end
          const tip = sd; ctx.beginPath();
          ctx.moveTo(cx + ux * tip, cy + uy * tip);
          ctx.quadraticCurveTo(cx + vx * 1.1, cy + vy * 1.1, cx - ux * tip, cy - uy * tip);
          ctx.quadraticCurveTo(cx - vx * 1.1, cy - vy * 1.1, cx + ux * tip, cy + uy * tip);
          fill(wash(cx, cy, 9, '#9a6ac8', '#4a1a7a'), 1.8);
          dot(cx - ux * tip * 0.15 - 1, cy - 2.4, 1.8, '#ffffff', 0.7);
        }
      }
    } else if (skin === 'inclusion') {
      // Chlamydia lives inside the cell: a big inclusion swelling out of the node, packed with purple-stained bodies
      ctx.beginPath(); ctx.ellipse(-16, 0, 25, ry + 4, 0, 0, Math.PI * 2); fill(wash(-22, -6, 26, '#fff6dc', '#f0d6a0'), 2.6);
      if (gold) { ctx.beginPath(); ctx.ellipse(-16, 0, 21, ry, 0, 0, Math.PI * 2); ctx.strokeStyle = GOLD; ctx.lineWidth = 2; ctx.stroke(); }
      const R = seeded(31);
      for (let i = 0; i < 22; i++) { const a = R() * Math.PI * 2, r = Math.sqrt(R()); dot(-16 + Math.cos(a) * r * 19, Math.sin(a) * r * (ry - 3), 1.3 + R() * 0.7, '#4a1a5a', 0.8); }
      for (const [x, y, r] of [[-26, -8, 4.6], [-11, -11, 4], [-30, 6, 4.2], [-17, 3, 5], [-6, 9, 3.8], [-20, 14, 3.6]]) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); fill('#9a4aac', 1.3); dot(x - r * 0.3, y - r * 0.3, r * 0.3, '#ffffff', 0.5); }
    } else if (skin === 'spiked') {
      // acid-fast rods, red on the blue
      for (const [x, y, r] of [[-29, -8, 0.4], [-21, 9, -0.3], [24, -9, -0.4], [30, 6, 0.3], [-3, -16, 0.1], [4, 17, -0.1]]) { ctx.save(); ctx.translate(x, y); ctx.rotate(r); ctx.beginPath(); ctx.roundRect(-5.5, -2, 11, 4, 2); fill('#c8303a', 1.1); ctx.restore(); }
    } else if (skin === 'classic') {
      // S. aureus grows in grape-like clusters: one at each end, dark on the blue
      for (const sx of [-1, 1]) for (const [dx, dy] of [[0, 0], [6.6, -3], [6.4, 4.2], [-0.4, -7.4], [-0.6, 7.2], [-6.6, -3.4], [-6.4, 3.8], [12.4, 0.6]]) {
        const x = sx * (29 + dx * 0.95), y = 1 + dy;
        ctx.beginPath(); ctx.arc(x, y, 3.5, 0, Math.PI * 2); fill(wash(x, y, 4.5, '#5a7ac8', '#14306e'), 1.1); dot(x - 1.1, y - 1.2, 1, '#ffffff', 0.6);
      }
    } else if (skin === 'chained') {
      // streptococci grow in long chains: one arcs over the node and trails past both ends, a shorter one runs under it
      const bead = (x: number, y: number, r: number) => { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); fill(wash(x, y, r + 1, '#9a6ac8', '#4a1a7a'), 1.5); dot(x - r * 0.35, y - r * 0.35, r * 0.3, '#ffffff', 0.65); };
      for (let i = 0; i <= 12; i++) { const u = i / 12; bead(-56 + 112 * u, 9 - (ry + 1) * Math.sin(Math.PI * u), 4.6); }
      for (let i = 0; i <= 6; i++) { const u = i / 6; bead(-27 + 54 * u, ry - 3 + Math.sin(Math.PI * u) * 2, 4.2); }
    } else if (skin === 'lobed' || skin === 'capsuled' || skin === 'flagellar') {
      for (let i = 0; i < 6; i++) { const x = -25 + i * 10; dot(x, -ry + 9, 2.6, col.dark, 0.4); }
    } else if (skin === 'spiral') {
      // H. pylori: a fat corkscrew in the stomach's acid green, running the length of the node and out past its ends,
      // with a tuft of flagella at one end
      const pts: number[][] = []; for (let k = 0; k <= 48; k++) { const u = k / 48; pts.push([-52 + u * 100, 1 + Math.sin(u * Math.PI * 5 + 0.4) * (ry - 6)]); }
      line(pts, INK, 8.4); line(pts, gold ? GOLD_L : '#c4d23c', 5.6); line(pts.map(([x, y]) => [x - 0.8, y - 1.6]), 'rgba(255,255,255,0.65)', 1.4);
      for (const dy of [-5, 0, 5]) { const f: number[][] = []; for (let k = 0; k <= 8; k++) f.push([48 + k * 2.1, 1 + dy * (1 + k * 0.08) + Math.sin(k * 1.5) * 1.6]); line(f, INK, 1.4); }
    }
    if (skin !== 'lobed' && skin !== 'kidney') {
      const rings: [number, number, string][] = skin === 'comet' ? [[16, 2, col.dark]] : skin === 'inclusion' ? [[15, 2, col.dark], [12, 1.4, col.light]] : skin === 'classic' ? [[20, 3, col.dark], [16.5, 1.8, col.light]] : [[20, 2, col.dark], [16.5, 1.4, col.light]];
      for (const [r, w, c] of rings) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.arc(ox, 2, Math.min(r, ry - 1), 0, Math.PI * 2); ctx.stroke(); }
    }
    badge(ox, 2, skin === 'inclusion' ? 10 : 12);
  } else if (type === 'iga') {
    // L1 thin coat, one drip; L2 the full coat with two drips; L3 a coat with bubbles and a ringed join
    const thin = level === 1;
    outline(ctx, 0, 0, thin ? 41 : 44, thin ? 25 : 28, 3); ctx.fillStyle = `rgba(214,240,222,${thin ? 0.5 : 0.75})`; ctx.fill(); ctx.strokeStyle = 'rgba(42,30,24,0.6)'; ctx.lineWidth = thin ? 1.2 : 1.6; ctx.stroke();
    for (const x of thin ? [14] : [-18, 14]) { ctx.beginPath(); ctx.moveTo(x - 4, 22); ctx.quadraticCurveTo(x, 34, x + 1, 37); ctx.quadraticCurveTo(x + 5, 34, x + 4, 22); ctx.fillStyle = 'rgba(214,240,222,0.95)'; ctx.fill(); ctx.strokeStyle = 'rgba(42,30,24,0.55)'; ctx.lineWidth = 1.3; ctx.stroke(); }
    if (level === 3) for (const [x, y, r] of [[-36, -8, 3], [-33, 10, 2], [35, -12, 2.5], [37, 6, 3.4], [0, -24, 2.2]]) { ctx.strokeStyle = 'rgba(42,30,24,0.55)'; ctx.lineWidth = 1.1; ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
    for (const cx of [-17, 17]) {
      outline(ctx, cx, 0, 21, 20, 4, 0, cx); fill(wash(cx, 0, 21), 2.4);
      if (gold) { outline(ctx, cx, 0, 16, 15, 3, 0, cx); ctx.strokeStyle = GOLD; ctx.globalAlpha = 0.8; ctx.lineWidth = 1.6; ctx.stroke(); ctx.globalAlpha = 1; }
    }
    for (const [x, y] of [[-27, -6], [-22, 10], [-10, -13], [27, -6], [22, 10], [10, -13]]) dot(x, y, 2.8, col.dark, 0.4);
    if (level === 3) { ctx.strokeStyle = GOLD; ctx.lineWidth = 3.4; ctx.beginPath(); ctx.ellipse(0, 2, 6, 18, 0, 0, Math.PI * 2); ctx.stroke(); }
    else { ctx.fillStyle = col.dark; ctx.beginPath(); ctx.roundRect(-5, -16, 10, 36, 4); ctx.fill(); }
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.arc(-17, -2, 16, Math.PI * 1.1, Math.PI * 1.45); ctx.stroke();
    badge(0, 2, 11);
  } else if (type === 'ifn') {
    // interferon: a cell sending out its warning in rings of signal, more rings with each level
    outline(ctx, 0, 0, 34, 27, 5); fill(wash(0, 0, 34), 2.8);
    capsule(29, 22, 0, 0, gold ? 1.8 : 1.4, gold ? 0.8 : 0.45, gold ? GOLD : col.dark);
    for (let i = 0; i < level + 1; i++) { ctx.strokeStyle = col.dark; ctx.globalAlpha = 0.65 - i * 0.12; ctx.lineWidth = 1.6; ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.ellipse(0, 2, 16 + i * 5, 12 + i * 4, 0, 0, Math.PI * 2); ctx.stroke(); }
    ctx.setLineDash([]); ctx.globalAlpha = 1;
    for (const a of [0.3, 1.6, 2.9, 4.2, 5.4]) dot(Math.cos(a) * 27, 2 + Math.sin(a) * 20, 2.4, col.light, 0.9);
    badge(0, 2, 11);
  } else if (type === 'cmp') {
    // complement: a ring of proteins round a hole, the pore it punches in a bacterium's wall
    outline(ctx, 0, 0, 34, 27, 5, 0.06, 3); fill(wash(0, 0, 34), 2.8);
    const n = 6 + level;
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, x = Math.cos(a) * 21, y = 2 + Math.sin(a) * 16; ctx.beginPath(); ctx.ellipse(x, y, 6.5, 5, a, 0, Math.PI * 2); fill(i % 2 ? col.light : col.base, 1.4); }
    if (gold) { ctx.strokeStyle = GOLD; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.ellipse(0, 2, 28, 22, 0, 0, Math.PI * 2); ctx.stroke(); }
    badge(0, 2, 11);
  } else if (type === 'igd') {
    // IgD: a pale node with the Y of an antibody across it, and arrows lifting to the nodes beside it
    outline(ctx, 0, 0, 32, 25, 5); fill(wash(0, 0, 32), 2.6);
    capsule(27, 20, 0, 0, gold ? 1.8 : 1.4, gold ? 0.8 : 0.45, gold ? GOLD : col.dark);
    line([[-20, -12], [-7, 0]], col.dark, 3); line([[20, -12], [7, 0]], col.dark, 3); line([[0, 6], [0, 20]], col.dark, 3);
    for (const x of [-28, 28]) { line([[x, 8], [x, -6]], gold ? GOLD : col.dark, 2.2); line([[x - 4, -2], [x, -7], [x + 4, -2]], gold ? GOLD : col.dark, 2.2); }
    if (level === 3) veins(4, 7);
    badge(0, 2, 11);
  } else {
    // L1 granules and three cracks; L2 more cracks, fewer granules; L3 a glowing core with flame ticks
    outline(ctx, 0, 0, 38, 27, 6, level === 3 ? 0.1 : 0.07, 5); fill(wash(0, 0, 38));
    capsule(32, 21, 0, 0, gold ? 1.8 : 1.4, gold ? 0.8 : 0.45, gold ? GOLD : col.dark);
    if (level === 3) { const g = ctx.createRadialGradient(0, 2, 6, 0, 2, 26); g.addColorStop(0, 'rgba(255,170,90,0.9)'); g.addColorStop(1, 'rgba(255,170,90,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 2, 26, 0, Math.PI * 2); ctx.fill(); }
    const Rg = seeded(23), n = level === 2 ? 14 : 26;
    for (let i = 0; i < n; i++) { const a = Rg() * Math.PI * 2, r = (level === 3 ? 20 : 16) + Rg() * 12; dot(Math.cos(a) * r * 1.05, 2 + Math.sin(a) * r * 0.66, 1.4 + Rg() * 1.6, i % 3 ? col.dark : col.light, 0.7); }
    const cracks = [[[-30, -10], [-22, -4], [-25, 4], [-17, 10]], [[22, -16], [26, -8], [21, -2]], [[14, 14], [22, 18], [30, 12]]];
    if (level >= 2) cracks.push([[-14, -18], [-8, -14], [-10, -8]], [[-26, 14], [-18, 18], [-10, 15]]);
    for (const c of cracks) line(c, EMBER, level >= 2 ? 2.4 : 2.2);
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + Math.PI / 4, x1 = Math.cos(a) * 15, y1 = 2 + Math.sin(a) * 15;
      if (level === 3) {
        const x2 = Math.cos(a) * 23, y2 = 2 + Math.sin(a) * 23, nx = -Math.sin(a) * 3, ny = Math.cos(a) * 3;
        ctx.beginPath(); ctx.moveTo(x1 + nx, y1 + ny); ctx.quadraticCurveTo((x1 + x2) / 2 + nx * 1.6, (y1 + y2) / 2 + ny * 1.6, x2, y2); ctx.quadraticCurveTo((x1 + x2) / 2 - nx * 1.6, (y1 + y2) / 2 - ny * 1.6, x1 - nx, y1 - ny); ctx.closePath();
        ctx.fillStyle = EMBER; ctx.fill(); ctx.strokeStyle = col.dark; ctx.lineWidth = 1.2; ctx.stroke();
      } else line([[x1, y1], [Math.cos(a) * 20, 2 + Math.sin(a) * 20]], col.dark, 2.4);
    }
    badge(0, 2, 12);
  }
}

/** A lymph node at (x, y), scaled by k (and swelling while it flashes): inked once, then its letter and level stars set
 *  crisp. Stars are shown only for a placed node (`stars`), not for the icons of the build menu. */
export function drawNodeIcon(ctx: CanvasRenderingContext2D, type: NodeType, x: number, y: number, k = 1, flash = 0, level: 1 | 2 | 3 = 1, skin: IggSkin = 'classic', stars = false) {
  if (type !== 'igg') skin = 'classic';
  ctx.save(); ctx.translate(x, y); ctx.scale(k * (1 + flash * 0.12), k * (1 + flash * 0.12));
  const [rx, ry] = extent(type, skin);
  inkSprite(ctx, `node:${type}:${level}:${skin}`, 62, (c) => body(c, type, level, skin), { gap: 2.4, lw: 0.38, wash: 0.6 }, 6, (c, px) => sculptSprite(c, px, (rx + ry) / 2));
  const ox = type === 'igg' && skin === 'inclusion' ? 20 : 0;
  ctx.fillStyle = NODE_COLORS[type].dark; ctx.font = 'italic 900 17px Palatino, Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(({ igm: 'M', igg: 'G', iga: 'A', ige: 'E', ifn: 'I', cmp: 'C', igd: 'D' } as Record<NodeType, string>)[type], ox, 3);
  ctx.textBaseline = 'alphabetic';
  // level stars along the top edge: one, two or three
  const [, ey] = extent(type, skin);
  if (stars) for (let i = 0; i < level; i++) star(ctx, (i - (level - 1) / 2) * 11, -ey - 7, 5);
  ctx.restore();
}

function star(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * 0.45 : r; ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
  ctx.closePath(); ctx.fillStyle = GOLD_L; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.2; ctx.stroke();
}
