// The lymph nodes, drawn as the game draws them: each kind in its colour with its letter badge, in one of three forms
// (it evolves with energy on an organ: a different structure at each level, named in src/evolution.ts, with stars along
// the top for each level), and an IgG in the look of the family of bacteria it is aimed at.
import { painted, layPicture, BRUSH, BRUSH_CUT } from './pictures';
import { inkSprite, keptPath, sculptSprite, seeded } from './ink';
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

/** IgG's looks, one for each bacterium it can be aimed at (the plain one for S. aureus), and what each is called. */
const IGG_LOOKS = {
  classic: 'plain', lancet: 'lancet pairs', chained: 'chained', comet: 'comet tails', kidney: 'kidney pair', inclusion: 'inclusion',
  cluster: 'plain', spiked: 'spiked', lobed: 'lobed', capsuled: 'capsuled', flagellar: 'flagellar', veined: 'veined', spiral: 'spiral',
} as const;
export type IggSkin = keyof typeof IGG_LOOKS;
export const IGG_SKIN_OF: Record<BacteriumType, IggSkin> = {
  saureus: 'cluster', spneumo: 'lancet', spyogenes: 'chained', listeria: 'comet', nmening: 'kidney', chlamydia: 'inclusion',
  mtb: 'spiked', ecoli: 'lobed', kpneumo: 'capsuled', salmonella: 'flagellar', paeruginosa: 'veined', hpylori: 'spiral',
};

/** Whom an IgG of this look is aimed at (the plain one: nobody yet). */
const AIMED_AT = new Map(Object.entries(IGG_SKIN_OF).map(([t, look]) => [look, t as BacteriumType]));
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
  const gold = level >= 2;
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

  // behind everything: the afferent lymphatics, pink tendrils reaching off the node (and a gold halo at level 3, put
  // under the finished sprite: gild)
  const R = seeded(type.length * 7 + (type === 'igg' ? skin.length : 0));
  for (const a of [-2.6, -0.5, 0.35, 2.75, 1.95]) {
    const x0 = Math.cos(a) * ex * 0.92, y0 = Math.sin(a) * ey * 0.92, len = 11 + R() * 6, b = a + (R() - 0.5) * 0.8;
    const x1 = x0 + Math.cos(b) * len, y1 = y0 + Math.sin(b) * len * 0.9, mx = (x0 + x1) / 2 + Math.cos(b + 1.57) * 3, my = (y0 + y1) / 2 + Math.sin(b + 1.57) * 3;
    for (const [c, w] of [[INK, 2.6], [PINK, 1.3]] as const) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(mx, my, x1, y1); ctx.stroke(); }
  }

  if (type === 'igm') {
    if (level === 1) {
      // Guardian: five antibodies joined at a hub, the pentamer that IgM is (five round follicles until 2026-12-24,
      // which looked like a cluster of staph)
      outline(ctx, 0, 0, 40, 29, 6); fill(wash(0, 0, 40), 3.2);
      capsule(34, 23, 0, 0, 1.4, 0.45, col.dark);
      const at = (b: number, r: number) => [Math.cos(b) * r, 2 + Math.sin(b) * r * 0.7];
      for (const [c, w] of [[INK, 5.4], ['#fffaf0', 3]] as const) for (let i = 0; i < 5; i++) {
        const a = -Math.PI / 2 + (i / 5) * Math.PI * 2, fork = at(a, 21);
        line([at(a, 10), fork], c, w); line([at(a - 0.27, 31), fork, at(a + 0.27, 31)], c, w);
      }
    } else {
      // Bastion: the follicles swell into walled chambers on spokes, and the capsule bows out round each.
      // The Citadel: five bastions behind a buttressed, crenellated wall, cross-walls between, a gilded ring within.
      const top = level === 3, deep = top ? 0.15 : 0.075, rx = 39, ry = top ? 30 : 28.5, cr = top ? 26.5 : 25.5, cy = top ? 19 : 18;
      const at = (i: number, off = 0) => -Math.PI / 2 + ((i + off) / 5) * Math.PI * 2;
      if (top) for (let i = 0; i < 5; i++) for (const d of [-0.2, 0, 0.2]) {
        // merlons along each bastion's crown, set into the wall before it is drawn
        const b = at(i) + d, r = 1 + deep * Math.cos(5 * (b + Math.PI / 2)), x = Math.cos(b) * (rx * r + 1.6), y = Math.sin(b) * (ry * r + 1.6);
        ctx.save(); ctx.translate(x, y); ctx.rotate(Math.atan2(Math.sin(b) * rx, Math.cos(b) * ry)); ctx.beginPath(); ctx.roundRect(-2.4, -2.1, 4.8, 4.2, 1); fill(col.light, 1.3); ctx.restore();
      }
      lobed(ctx, rx, ry, 5, deep); fill(wash(0, 0, 40), 3.2);
      lobed(ctx, rx - 5.5, ry - 5.5, 5, deep * 0.85); ctx.strokeStyle = GOLD; ctx.globalAlpha = 0.85; ctx.lineWidth = 1.8; ctx.stroke(); ctx.globalAlpha = 1;
      for (let i = 0; i < 5; i++) {
        const a = at(i), x = Math.cos(a) * cr, y = 2 + Math.sin(a) * cy, fr = top ? 7.6 : 7;
        if (top) {
          // the cross-wall between this chamber and the next
          const b = at(i, 0.5); line([[Math.cos(b) * 12, 2 + Math.sin(b) * 9], [Math.cos(b) * (rx - 8) * (1 - deep), Math.sin(b) * (ry - 8) * (1 - deep)]], INK, 2.6);
          line([[Math.cos(b) * 12, 2 + Math.sin(b) * 9], [Math.cos(b) * (rx - 8) * (1 - deep), Math.sin(b) * (ry - 8) * (1 - deep)]], GOLD_L, 1.1);
        } else line([[Math.cos(a) * 11, 2 + Math.sin(a) * 8], [x - Math.cos(a) * fr, y - Math.sin(a) * fr]], GOLD, 1.8);
        ctx.beginPath(); ctx.arc(x, y, fr, 0, Math.PI * 2); fill(top ? col.light : '#fffaf0', top ? 2 : 1.7);
        ctx.strokeStyle = col.dark; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.arc(x, y, fr * (top ? 0.62 : 0.55), 0, Math.PI * 2); ctx.stroke();
        if (top) dot(x, y, 3, col.dark, 0.85);
      }
      if (top) {
        // the gilded ring that joins the five (the pentamer's J chain)
        for (const [c, w] of [[INK, 4.4], [GOLD, 2.6], [GOLD_L, 0.9]] as const) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.ellipse(0, 2, 15.5, 11.5, 0, 0, Math.PI * 2); ctx.stroke(); }
      }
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
    // Binder: a thin coat, one drip. Entangler: the full coat, with knots where its strands root. The Widow: a dark
    // hourglass at the join and a coat drawn taut, the hub of her web (the strands and the web are drawn live).
    const thin = level === 1;
    outline(ctx, 0, 0, thin ? 41 : 44, thin ? 25 : 28, 3); ctx.fillStyle = `rgba(214,240,222,${thin ? 0.5 : 0.75})`; ctx.fill(); ctx.strokeStyle = 'rgba(42,30,24,0.6)'; ctx.lineWidth = thin ? 1.2 : 1.6; ctx.stroke();
    for (const x of thin ? [14] : [-18, 14]) { ctx.beginPath(); ctx.moveTo(x - 4, 22); ctx.quadraticCurveTo(x, 34, x + 1, 37); ctx.quadraticCurveTo(x + 5, 34, x + 4, 22); ctx.fillStyle = 'rgba(214,240,222,0.95)'; ctx.fill(); ctx.strokeStyle = 'rgba(42,30,24,0.55)'; ctx.lineWidth = 1.3; ctx.stroke(); }
    if (level >= 2) for (const a of STRAND_AT) { const x = Math.cos(a) * 43, y = Math.sin(a) * 27; ctx.beginPath(); ctx.arc(x, y, 3.1, 0, Math.PI * 2); fill(level === 3 ? WEB : 'rgba(214,240,222,0.95)', 1.3); }
    for (const cx of [-17, 17]) {
      outline(ctx, cx, 0, 21, 20, 4, 0, cx); fill(wash(cx, 0, 21), 2.4);
      if (gold) { outline(ctx, cx, 0, 16, 15, 3, 0, cx); ctx.strokeStyle = level === 3 ? WEB_D : GOLD; ctx.globalAlpha = 0.8; ctx.lineWidth = 1.6; ctx.stroke(); ctx.globalAlpha = 1; }
    }
    for (const [x, y] of [[-27, -6], [-22, 10], [-10, -13], [27, -6], [22, 10], [10, -13]]) dot(x, y, 2.8, col.dark, 0.4);
    if (level === 3) {
      // the hourglass
      for (const sy of [-1, 1]) { ctx.beginPath(); ctx.moveTo(0, 2); ctx.lineTo(-6.5, 2 + sy * 19); ctx.quadraticCurveTo(0, 2 + sy * 22, 6.5, 2 + sy * 19); ctx.closePath(); fill('#b8321e', 1.6); }
    } else { ctx.fillStyle = col.dark; ctx.beginPath(); ctx.roundRect(-5, -16, 10, 36, 4); ctx.fill(); }
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.arc(-17, -2, 16, Math.PI * 1.1, Math.PI * 1.45); ctx.stroke();
    badge(0, 2, 11);
  } else if (type === 'ifn') {
    // Watchfire: a cell sending its warning out in dashed rings. Beacon: three signal stalks, a bulb on each.
    // The Quarantine: stalks all round and the posts of a cordon (its line is drawn live, turning).
    if (level === 3) for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.39, x0 = Math.cos(a) * 36, y0 = Math.sin(a) * 28, x1 = Math.cos(a) * CORDON[0], y1 = Math.sin(a) * CORDON[1];
      line([[x0, y0], [x1, y1]], INK, 2.6); ctx.beginPath(); ctx.arc(x1, y1, 2.7, 0, Math.PI * 2); fill(GOLD_L, 1.3);
    }
    if (level >= 2) for (const a of level === 3 ? [-2.62, -2.05, -1.57, -1.09, -0.52] : [-2.3, -1.57, -0.84]) {
      const x0 = Math.cos(a) * 31, y0 = Math.sin(a) * 24, len = a === -1.57 ? 13 : 11, x1 = x0 + Math.cos(a) * len, y1 = y0 + Math.sin(a) * len * 1.05;
      line([[x0, y0], [x1, y1]], INK, 4.2); line([[x0, y0], [x1, y1]], col.base, 2);
      ctx.beginPath(); ctx.arc(x1, y1, 4.4, 0, Math.PI * 2); fill(col.light, 1.5); dot(x1 - 1.2, y1 - 1.3, 1.3, '#ffffff', 0.9);
    }
    outline(ctx, 0, 0, 34, 27, 5); fill(wash(0, 0, 34), 2.8);
    capsule(29, 22, 0, 0, gold ? 1.8 : 1.4, gold ? 0.8 : 0.45, gold ? GOLD : col.dark);
    for (let i = 0; i < level + 1; i++) { ctx.strokeStyle = col.dark; ctx.globalAlpha = 0.65 - i * 0.12; ctx.lineWidth = 1.6; ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.ellipse(0, 2, 16 + i * 5, 12 + i * 4, 0, 0, Math.PI * 2); ctx.stroke(); }
    ctx.setLineDash([]); ctx.globalAlpha = 1;
    for (const a of [0.3, 1.6, 2.9, 4.2, 5.4]) dot(Math.cos(a) * 27, 2 + Math.sin(a) * 20, 2.4, col.light, 0.9);
    badge(0, 2, 11);
  } else if (type === 'cmp') {
    // Marker: a ring of proteins round a hole, the pore it punches. Breaker: the ring grows claws that close on the
    // pore. The Unmaker: a second ring of teeth along its edge, and shards of membrane caught between them.
    const claw = (a: number, r0: number, r1: number, w: number, style: string) => {
      const c = Math.cos(a), sn = Math.sin(a), k = 0.78, bx = c * r1, by = 2 + sn * r1 * k, tx = c * r0, ty = 2 + sn * r0 * k, nx = -sn * w, ny = c * w * k;
      ctx.beginPath(); ctx.moveTo(bx + nx, by + ny); ctx.quadraticCurveTo((bx + tx) / 2 + nx * 1.25, (by + ty) / 2 + ny * 1.25, tx, ty);
      ctx.quadraticCurveTo((bx + tx) / 2 - nx * 0.55, (by + ty) / 2 - ny * 0.55, bx - nx, by - ny); ctx.closePath(); fill(style, 1.4);
    };
    if (level === 3) for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2 + 0.26, x = Math.cos(a) * 33.5, y = Math.sin(a) * 26.5; ctx.beginPath(); ctx.ellipse(x, y, 5.6, 4.4, a, 0, Math.PI * 2); fill(i % 2 ? col.light : col.base, 1.5); }
    outline(ctx, 0, 0, 34, 27, 5, 0.06, 3); fill(wash(0, 0, 34), 2.8);
    if (level === 1) {
      for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2, x = Math.cos(a) * 21, y = 2 + Math.sin(a) * 16; ctx.beginPath(); ctx.ellipse(x, y, 6.5, 5, a, 0, Math.PI * 2); fill(i % 2 ? col.light : col.base, 1.4); }
    } else {
      ctx.beginPath(); ctx.ellipse(0, 2, 15.5, 13, 0, 0, Math.PI * 2); ctx.fillStyle = '#3a140a'; ctx.globalAlpha = 0.88; ctx.fill(); ctx.globalAlpha = 1;
      const n = 8;
      for (let i = 0; i < n; i++) claw((i / n) * Math.PI * 2 + 0.2, 12.5, level === 3 ? 25 : 26.5, 5.2, i % 2 ? col.light : col.base);
      if (level === 3) {
        // the membrane it has taken apart: three shards of bilayer, two lines and the pale between
        for (const [a, r, rot] of [[-2.35, 20, 0.5], [0.42, 21, -0.7], [2.3, 19.5, 1.9]]) {
          ctx.save(); ctx.translate(Math.cos(a) * r, 2 + Math.sin(a) * r * 0.78); ctx.rotate(rot);
          ctx.beginPath(); ctx.arc(0, 9, 11, -2.1, -1.04); ctx.arc(0, 9, 7.6, -1.04, -2.1, true); ctx.closePath(); fill('#fbe6d8', 1.3);
          ctx.restore();
        }
        ctx.strokeStyle = GOLD; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.ellipse(0, 2, 28.5, 22.5, 0, 0, Math.PI * 2); ctx.stroke();
      }
    }
    badge(0, 2, 11);
  } else if (type === 'igd') {
    // Messenger: a pale node, the Y of an antibody across it, arrows lifting to the nodes beside it. Coordinator:
    // branching arms, a knot at every fork. The Conductor of War: a crown of fine rays (their beads are lit live).
    const arm = (pts: number[][]) => { line(pts, INK, 3.6); line(pts, col.base, 1.8); };
    if (level === 2) for (const a of [-2.42, -0.72, 0.82, 2.32]) {
      const x0 = Math.cos(a) * 30, y0 = Math.sin(a) * 23, x1 = x0 + Math.cos(a) * 10, y1 = y0 + Math.sin(a) * 9;
      arm([[x0, y0], [x1, y1]]);
      const tips = [a - 0.62, a + 0.55].map((b) => [x1 + Math.cos(b) * 8, y1 + Math.sin(b) * 7]);
      for (const tp of tips) arm([[x1, y1], tp]);
      for (const [x, y] of [[x1, y1], ...tips]) { ctx.beginPath(); ctx.arc(x, y, 2.5, 0, Math.PI * 2); fill(col.light, 1.2); }
    }
    if (level === 3) RAYS.forEach((a, i) => {
      const x0 = Math.cos(a) * 30, y0 = Math.sin(a) * 23, len = i % 2 ? 11 : 17, x1 = x0 + Math.cos(a) * len, y1 = y0 + Math.sin(a) * len * 0.92;
      line([[x0, y0], [x1, y1]], INK, 2.8); line([[x0, y0], [x1, y1]], GOLD_L, 1.3);
      ctx.beginPath(); ctx.arc(x1, y1, i % 2 ? 2.4 : 3, 0, Math.PI * 2); fill(GOLD_L, 1.3);
    });
    outline(ctx, 0, 0, 32, 25, 5); fill(wash(0, 0, 32), 2.6);
    capsule(27, 20, 0, 0, gold ? 1.8 : 1.4, gold ? 0.8 : 0.45, gold ? GOLD : col.dark);
    const yc = level === 3 ? '#8a5a12' : col.dark;
    line([[-20, -12], [-7, 0]], yc, 3); line([[20, -12], [7, 0]], yc, 3); line([[0, 6], [0, 20]], yc, 3);
    for (const x of [-28, 28]) { line([[x, 8], [x, -6]], gold ? GOLD : col.dark, 2.2); line([[x - 4, -2], [x, -7], [x + 4, -2]], gold ? GOLD : col.dark, 2.2); }
    if (level === 3) { ctx.strokeStyle = GOLD; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.ellipse(0, 2, 16.5, 14.5, 0, 0, Math.PI * 2); ctx.stroke(); }
    badge(0, 2, 11);
  } else {
    // Spark: granules and three ember cracks. Eruption: blisters push through the capsule and the cracks join.
    // The Calamity: swollen and lopsided, packed with granules, its fissures alight and one seam split open.
    const blister = (a: number, r: number, out = 0.94) => {
      const x = Math.cos(a) * 38 * out, y = Math.sin(a) * 27 * out;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); fill(wash(x, y, r + 2, '#fbe0ee', col.base), 1.9); dot(x - r * 0.32, y - r * 0.36, r * 0.24, '#ffffff', 0.75);
    };
    if (level === 3) { blister(-2.5, 11.5, 0.86); blister(0.55, 12.5, 0.84); }
    outline(ctx, 0, 0, level === 3 ? 40 : 38, level === 3 ? 29 : 27, 6, level === 3 ? 0.13 : level === 2 ? 0.1 : 0.07, 5); fill(wash(0, 0, 38));
    capsule(32, 21, 0, 0, gold ? 1.8 : 1.4, gold ? 0.8 : 0.45, gold ? GOLD : col.dark);
    if (level === 3) { const g = ctx.createRadialGradient(0, 2, 6, 0, 2, 28); g.addColorStop(0, 'rgba(255,170,90,0.9)'); g.addColorStop(1, 'rgba(255,170,90,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 2, 28, 0, Math.PI * 2); ctx.fill(); }
    const Rg = seeded(23), n = level === 3 ? 46 : level === 2 ? 22 : 26;
    for (let i = 0; i < n; i++) { const a = Rg() * Math.PI * 2, r = (level === 3 ? 13 : 16) + Rg() * (level === 3 ? 20 : 12); dot(Math.cos(a) * r * 1.05, 2 + Math.sin(a) * r * 0.66, (level === 3 ? 1.9 : 1.4) + Rg() * (level === 3 ? 2.3 : 1.6), i % 3 ? col.dark : col.light, level === 3 ? 0.8 : 0.7); }
    const cracks = [[[-30, -10], [-22, -4], [-25, 4], [-17, 10]], [[22, -16], [26, -8], [21, -2]], [[14, 14], [22, 18], [30, 12]]];
    if (level >= 2) cracks.push([[-14, -18], [-8, -14], [-10, -8]], [[-26, 14], [-18, 18], [-10, 15]], [[-22, -4], [-12, -9], [-10, -8]], [[21, -2], [16, 6], [14, 14]]);
    if (level === 3) cracks.push([[-10, 15], [-2, 19], [8, 16], [14, 14]], [[-8, -14], [2, -19], [12, -17], [22, -16]]);
    for (const c of cracks) { line(c, EMBER, level === 3 ? 3.4 : level === 2 ? 2.6 : 2.2); if (level === 3) line(c, '#ffe2a0', 1.1); }
    if (level >= 2) { blister(-0.62, level === 3 ? 8 : 7); blister(2.55, level === 3 ? 7 : 6.4); blister(-2.2, level === 3 ? 6 : 5.6); blister(0.95, level === 3 ? 6.6 : 6); }
    if (level === 3) {
      // the split seam, and the granules it has already let go
      ctx.beginPath(); ctx.moveTo(18, -27); ctx.lineTo(27, -15); ctx.lineTo(31, -24); ctx.closePath(); ctx.fillStyle = '#5a140a'; ctx.fill(); ctx.strokeStyle = EMBER; ctx.lineWidth = 2; ctx.stroke();
      for (const [x, y, r] of [[29, -30, 2.6], [35, -26, 2], [33, -34, 1.7], [39, -31, 1.5]]) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); fill(col.dark, 1); }
    }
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

/** A closed outline with `lobes` rounded swellings, the first at the top, each `depth` of the radius proud: the
 *  bastions of an IgM. */
function lobed(ctx: CanvasRenderingContext2D, rx: number, ry: number, lobes: number, depth: number) {
  const n = 140; ctx.beginPath();
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2, r = 1 + depth * Math.cos(lobes * (a + Math.PI / 2)), x = Math.cos(a) * rx * r, y = Math.sin(a) * ry * r;
    if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
  }
  ctx.closePath();
}

/** Where an IgA's strands root on its coat (levels 2 and 3), the half-size of interferon's cordon, and where the
 *  rays of the Conductor of War stand: shared by the inked body and the living layer drawn over it. */
const STRAND_AT = [-2.72, -2.08, -1.06, -0.42, 0.62, 2.52];
const CORDON: [number, number] = [47, 38];
const RAYS = [-3.3, -2.92, -2.5, -2.08, -1.57, -1.06, -0.64, -0.22, 0.16];
const WEB = '#3cc4c0', WEB_D = '#14706e';

/** What moves on a node, drawn round its inked body every frame (the body itself is inked once and kept): an IgG's
 *  arm turning to what it is aimed at, an IgA's strands and web swaying, a beacon's bulbs lighting in turn, a cordon
 *  that never stops turning, a conductor's beads beating time, a calamity letting granules go, a bastion's chambers
 *  lighting towards its next volley. `under`: the part behind the body (false: the part in front). Level 1 has none. */
export interface NodeLife {
  /** Seconds (a still pose at 0, as the menus and reduced motion draw it). */
  t: number;
  /** The way an IgG points. */
  aim?: number;
  /** An IgM: how far it is towards its next volley (0 to 1: ready). */
  charge?: number;
  /** An IgE in its last wave at its top form: it burns. */
  blaze?: boolean;
}
export function drawNodeLife(ctx: CanvasRenderingContext2D, type: NodeType, level: 1 | 2 | 3, under: boolean, life: NodeLife = { t: 0 }, skin: IggSkin = 'classic') {
  if (level === 1) return;
  const t = life.t, aim = life.aim ?? -0.55;
  // (its threads all at once, the dark edge and then the light, and all its beads: a web alone was seventy strokes of the pen)
  const threads = (trace: () => void, c: string, w: number, ink: string, edge = w + 1.7) => {
    for (const [style, lw] of [[ink, edge], [c, w]] as const) { ctx.strokeStyle = style; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); trace(); ctx.stroke(); }
  };
  const beads = (at: number[][], r: number, c: string) => { ctx.beginPath(); for (const [x, y] of at) { ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, Math.PI * 2); } ctx.fillStyle = c; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.1; ctx.stroke(); };
  const stroke2 = (pts: number[][], c: string, w: number) => threads(() => pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))), c, w, INK);
  const bead = (x: number, y: number, r: number, c: string) => beads([[x, y]], r, c);
  const glow = (x: number, y: number, r: number, c: string, a: number) => { if (a <= 0.02) return; const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, c); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.globalAlpha = a; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1; };
  // (the second form's strands grow from its edge, over its ivory rim; the third form's web hangs behind it)
  if (type === 'iga' && under === (level === 3)) {
    if (level === 2) {
      // six sticky strands, a bead of mucus on each
      const strands = STRAND_AT.map((a, i) => {
        const sway = Math.sin(t * 1.3 + i * 1.7) * 0.16, b = a + sway, x0 = Math.cos(a) * 41, y0 = Math.sin(a) * 25.5, len = 17 + (i % 2) * 4;
        return [[x0, y0], [x0 + Math.cos(b + 0.5) * len * 0.5, y0 + Math.sin(b + 0.5) * len * 0.45], [x0 + Math.cos(b) * len, y0 + Math.sin(b) * len * 0.9]];
      });
      threads(() => { for (const [p, m, q] of strands) { ctx.moveTo(p[0], p[1]); ctx.lineTo(m[0], m[1]); ctx.lineTo(q[0], q[1]); } }, '#cfeedd', 1.7, 'rgba(42,30,24,0.75)'); beads(strands.map((x) => x[2]), 2.7, '#e8f8ee');
    } else {
      // The Widow's web: ten radial threads from the coat, two rounds of thread sagging between them, dew on the outer
      const N = 10, R1: [number, number] = [50, 34], R2: [number, number] = [59, 42], ang = (i: number) => -Math.PI / 2 + ((i + 0.5) / N) * Math.PI * 2;
      const pt = (i: number, R: [number, number], k = 1) => { const a = ang(i) + Math.sin(t * 0.9 + i * 2.1) * 0.035 * k; return [Math.cos(a) * R[0], Math.sin(a) * R[1]]; };
      const at = (R: [number, number]) => Array.from({ length: N }, (_, i) => pt(i, R)), inner = at(R1), outer = at(R2);
      threads(() => outer.forEach((p, i) => { const a = ang(i); ctx.moveTo(Math.cos(a) * 40, Math.sin(a) * 25); ctx.lineTo(p[0], p[1]); }), WEB, 1.25, WEB_D);
      threads(() => { for (const [round, sag] of [[inner, 0.86], [outer, 0.88]] as const) round.forEach((p, i) => { const q = round[(i + 1) % N]; ctx.moveTo(p[0], p[1]); ctx.quadraticCurveTo((p[0] + q[0]) / 2 * sag, (p[1] + q[1]) / 2 * sag, q[0], q[1]); }); }, WEB, 1.2, WEB_D, 2.5);
      beads(outer.filter((_, i) => i % 2 === 0), 2.1, '#d8fbf8');
    }
  } else if (type === 'ifn') {
    if (under && level === 3) {
      // the cordon's line, turning
      for (const [c, w, off] of [[INK, 3.4, 0], [GOLD_L, 1.7, 0]] as const) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.setLineDash([7, 6]); ctx.lineDashOffset = -t * 9 + off; ctx.beginPath(); ctx.ellipse(0, 0, CORDON[0], CORDON[1], 0, 0, Math.PI * 2); ctx.stroke(); }
      ctx.setLineDash([]); ctx.lineDashOffset = 0;
    }
    if (!under) {
      // its bulbs light in turn
      const at = level === 3 ? [-2.62, -2.05, -1.57, -1.09, -0.52] : [-2.3, -1.57, -0.84];
      at.forEach((a, i) => {
        const x0 = Math.cos(a) * 31, y0 = Math.sin(a) * 24, len = a === -1.57 ? 13 : 11, x1 = x0 + Math.cos(a) * len, y1 = y0 + Math.sin(a) * len * 1.05;
        const on = t ? Math.max(0, Math.sin(t * 2.2 - i * (Math.PI * 2 / at.length))) ** 3 : 0.35;
        glow(x1, y1, 9, 'rgba(236,228,255,0.95)', 0.85 * on);
      });
    }
  } else if (type === 'igd' && !under && level === 3) {
    // the beads at its ray tips beat time, a wave passing round
    RAYS.forEach((a, i) => {
      const x0 = Math.cos(a) * 30, y0 = Math.sin(a) * 23, len = i % 2 ? 11 : 17, x1 = x0 + Math.cos(a) * len, y1 = y0 + Math.sin(a) * len * 0.92;
      const on = t ? Math.max(0, Math.sin(t * 2.6 - i * 0.7)) ** 4 : 0.3;
      glow(x1, y1, 8, 'rgba(255,236,170,0.95)', 0.9 * on);
    });
  } else if (type === 'igm' && !under && life.charge) {
    // its chambers light in turn as the shots go by; all five lit, the next one is a volley
    const top = level === 3, lit = life.charge >= 1 ? 5 : Math.max(1, Math.round(life.charge * 5));
    for (let i = 0; i < lit; i++) {
      const b = -Math.PI / 2 + (i / 5) * Math.PI * 2, x = Math.cos(b) * (top ? 26.5 : 25.5), y = 2 + Math.sin(b) * (top ? 19 : 18);
      ctx.fillStyle = life.charge >= 1 ? '#fff0b0' : GOLD_L; ctx.strokeStyle = NODE_COLORS.igm.dark; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(x, y, life.charge >= 1 ? 5 : 3.9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
  } else if (type === 'ige' && under && level === 3 && life.blaze) {
    // its last wave: tongues of ember stand up all round it, flickering (still with reduced motion)
    for (let i = 0; i < 13; i++) {
      const b = (i / 13) * Math.PI * 2 + 0.1, u = t ? 0.5 + 0.5 * Math.sin(t * (6 + (i % 3)) + i * 2.3) : 0.5, h = 9 + 9 * u + (i % 2) * 4;
      const x = Math.cos(b) * 38, y = Math.sin(b) * 28, nx = Math.cos(b), ny = Math.sin(b) * 0.9, w = 6, lean = t ? Math.sin(t * 5 + i) * 3 : 0;
      for (const [c, k] of [[INK, 1.16], [i % 2 ? '#b8321e' : EMBER, 1], ['#f6c25a', 0.5]] as const) {
        ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(x - ny * w * k, y + nx * w * k);
        ctx.quadraticCurveTo(x + nx * h * 0.5 * k - ny * w * 0.7 * k, y + ny * h * 0.5 * k + nx * w * 0.7 * k, x + nx * h * k + lean, y + ny * h * k);
        ctx.quadraticCurveTo(x + nx * h * 0.5 * k + ny * w * 0.7 * k, y + ny * h * 0.5 * k - nx * w * 0.7 * k, x + ny * w * k, y - nx * w * k); ctx.fill();
      }
    }
  } else if (type === 'ige' && !under && level === 3) {
    // it lets a granule go, now and then
    for (let i = 0; i < 3; i++) {
      const u = t ? (t * 0.45 + i / 3) % 1 : -1; if (u < 0) continue;
      const x = 30 + u * 14 + Math.sin(u * 9 + i) * 3, y = -27 - u * 20;
      ctx.globalAlpha = (1 - u) * 0.9; bead(x, y, 2.3 - u * 0.9, '#6a1e4a'); ctx.globalAlpha = 1;
    }
  } else if (type === 'igg' && !under) {
    // Marksman: a forked arm, the antibody's two tips, turned to what it is aimed at. The Last Word: two long arms
    // held level, tipped in gold, a thread drawn taut between them.
    const top = level === 3, c = NODE_COLORS.igg, ox = skin === 'inclusion' ? 20 : 0;
    ctx.save(); ctx.translate(ox, 2); ctx.rotate(aim);
    if (top) {
      for (const sy of [-1, 1]) {
        stroke2([[13, sy * 4.5], [22, sy * 6.6], [50, sy * 5.4]], c.light, 3.8);
        stroke2([[50, sy * 5.4], [57, sy * 5.2]], GOLD_L, 3.8);
      }
      stroke2([[20, -6.2], [20, 6.2]], c.dark, 1.6);
      ctx.strokeStyle = GOLD; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(26, 0); ctx.lineTo(57, 0); ctx.stroke();
      bead(26, 0, 2.2, GOLD_L);
    } else {
      stroke2([[13, 0], [27, 0]], c.light, 3.8);
      for (const sy of [-1, 1]) { stroke2([[27, 0], [35, sy * 7], [43, sy * 8]], c.light, 3.2); bead(43, sy * 8, 2.9, GOLD_L); }
      bead(27, 0, 2.9, c.dark);
    }
    ctx.restore();
  }
}

/** How far above its body a node's form reaches at a level: the level stars sit clear of it. */
const rise = (type: NodeType, level: 1 | 2 | 3) => (level === 1 ? 0 : ({ igm: [2, 6], igg: [0, 0], iga: [5, 15], ige: [2, 8], ifn: [13, 15], cmp: [0, 3], igd: [8, 15] } as Record<NodeType, [number, number]>)[type][level - 2]);

/** The width of the ivory line round every node, in its own units. */
const RIM = 2.4;
/** A soft gold halo under a finished sprite: the top form's. */
function gild(c: HTMLCanvasElement, px: number, rx: number, ry: number) {
  const g = c.getContext('2d')!, m = c.width / 2, r = (rx + 14) * px;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'destination-over'; g.translate(m, m); g.scale(1, (ry + 14) / (rx + 14));
  const h = g.createRadialGradient(0, 0, r * 0.5, 0, 0, r); h.addColorStop(0, 'rgba(255,206,96,0.85)'); h.addColorStop(1, 'rgba(255,214,120,0)');
  g.fillStyle = h; g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.fill(); g.restore();
}

/** A lymph node at (x, y), scaled by k (and swelling while it flashes): inked once, then its letter and level stars set
 *  crisp. Stars are shown only for a placed node (`stars`), not for the icons of the build menu. `life`: the time and
 *  the way it is aimed, for what moves on it (absent: a still pose). */
export function drawNodeIcon(ctx: CanvasRenderingContext2D, type: NodeType, x: number, y: number, k = 1, flash = 0, level: 1 | 2 | 3 = 1, skin: IggSkin = 'classic', stars = false, life?: NodeLife) {
  if (type !== 'igg') skin = 'classic';
  if (painted(`${type}${level}`)) { drawPaintedNode(ctx, type, x, y, k, flash, level, skin, stars, life); return; }
  if (skin === 'cluster') skin = 'classic';
  // (the Calamity is never quite still)
  const throb = type === 'ige' && level === 3 && life?.t ? 0.022 * (Math.sin(life.t * 5.3) + 0.6 * Math.sin(life.t * 8.9 + 1)) : 0;
  ctx.save(); ctx.translate(x, y); ctx.scale(k * (1 + flash * 0.12 + throb), k * (1 + flash * 0.12 + throb));
  const [rx, ry] = extent(type, skin);
  drawNodeLife(ctx, type, level, true, life, skin);
  inkSprite(ctx, `node:${type}:${level}:${skin}`, level === 1 ? 66 : 74, (c) => body(c, type, level, skin), { gap: 2.4, lw: 0.38, wash: 0.6 }, 6, (c, px) => { sculptSprite(c, px, (rx + ry) / 2, true, RIM); if (level === 3) gild(c, px, rx, ry); });
  drawNodeLife(ctx, type, level, false, life, skin);
  const ox = type === 'igg' && skin === 'inclusion' ? 20 : 0;
  ctx.fillStyle = NODE_COLORS[type].dark; ctx.font = 'italic 900 17px Palatino, Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(({ igm: 'M', igg: 'G', iga: 'A', ige: 'E', ifn: 'I', cmp: 'C', igd: 'D' } as Record<NodeType, string>)[type], ox, 3);
  ctx.textBaseline = 'alphabetic';
  // level stars along the top edge: one, two or three
  if (stars) starRow(ctx, level, -ry - 7 - rise(type, level));
  ctx.restore();
}

// ── The painted nodes ──
/** How far each form reaches across, in the node's own units. */
const NODE_SPAN = [70, 74, 79] as const;
/** Where an IgG's letter sits in its picture (shares of its span from the middle) and how large its disc is: the arms
 *  turn about it to what the node is aimed at, while the letter stays upright. */
const G_DISC: Record<2 | 3, { y: number; r: number }> = { 2: { y: -0.013, r: 0.166 }, 3: { y: -0.011, r: 0.155 } };
/** What lights or drips on the painted forms, as shares of the span from the middle. */
const LIGHTS: Partial<Record<string, number[][]>> = {
  ifn2: [[-0.4, -0.16], [-0.24, -0.335], [0.01, -0.41], [0.27, -0.335], [0.41, -0.15]],
  ifn3: [[-0.01, -0.42], [0.26, -0.33], [0.4, -0.06], [0.26, 0.23], [0, 0.33], [-0.26, 0.23], [-0.4, -0.06], [-0.27, -0.33]],
  iga3: [[0, -0.42], [0.265, -0.33], [0.445, -0.03], [0.35, 0.235], [0.17, 0.33], [0, 0.43], [-0.17, 0.33], [-0.35, 0.235], [-0.445, -0.03], [-0.265, -0.33]],
  igd3: Array.from({ length: 12 }, (_, i) => [Math.sin((i * Math.PI) / 6) * 0.41, 0.016 - Math.cos((i * Math.PI) / 6) * 0.41]),
};
/** The dye each IgG is washed in, by the bacterium it is aimed at. (Its shape, a Y, and its letter tell it from the other
 *  kinds of node, whose colours some of these come near.) */
export const IGG_DYE: Record<BacteriumType, string> = {
  saureus: '#e09a2c', spneumo: '#9474c8', spyogenes: '#8e2a78', listeria: '#eab4cc', nmening: '#a81c30', chlamydia: '#2c58a8',
  mtb: '#54301e', ecoli: '#ec9c80', kpneumo: '#e2d27a', salmonella: '#c84a1c', paeruginosa: '#14757a', hpylori: '#6e9a34',
};
/** Where an IgG's arms end in each form, and how large the bacterium held there is (shares of its span from the
 *  middle): an antibody's arms are the part of it that is made to fit. In the top form they sit under the gold points. */
export const IGG_TIPS: Record<1 | 2 | 3, [u: number, v: number, size: number][]> = {
  1: [[-0.29, -0.36, 0.5], [0.295, -0.36, 0.5]],
  2: [[-0.43, -0.37, 0.34], [-0.19, -0.35, 0.34], [0.19, -0.35, 0.34], [0.43, -0.37, 0.34]],
  3: [[-0.29, -0.21, 0.4], [0.29, -0.21, 0.4]],
};
/** An IgG's picture made for one bacterium: dyed from stem to arms, and that bacterium at the end of each arm. */
function layIgg(c: CanvasRenderingContext2D, level: 1 | 2 | 3, foe: BacteriumType, span: number) {
  const name = `igg${level}`, dye = IGG_DYE[foe], [r, g, b] = [1, 3, 5].map((i) => parseInt(dye.slice(i, i + 2), 16)), grey = Math.round(0.3 * r + 0.59 * g + 0.11 * b);
  const wash = (mode: GlobalCompositeOperation, a: number, ink: string) => { c.save(); c.globalCompositeOperation = mode; c.globalAlpha = a; c.fillStyle = ink; c.fillRect(-span, -span, span * 2, span * 2); c.restore(); };
  layPicture(c, name, span);
  // (how light or deep the dye is, then its hue: the brush's own light and shade show through both)
  wash('hard-light', 0.5, `rgb(${grey},${grey},${grey})`); wash('color', 0.88, dye);
  c.save(); c.globalCompositeOperation = 'destination-in'; layPicture(c, name, span); c.restore();
  for (const [u, v, size] of IGG_TIPS[level]) {
    c.save(); c.translate(u * span, v * span); c.rotate(u < 0 ? -Math.PI / 4 : Math.PI / 4);
    // (the arm's end pales behind it: a slender one would be lost on an arm of its own colour)
    const q = size * span * 0.42, pale = c.createRadialGradient(0, 0, q * 0.5, 0, 0, q); pale.addColorStop(0, 'rgba(251,243,222,0.9)'); pale.addColorStop(1, 'rgba(251,243,222,0)');
    c.globalCompositeOperation = 'source-atop'; c.fillStyle = pale; c.beginPath(); c.arc(0, 0, q, 0, Math.PI * 2); c.fill();
    c.globalCompositeOperation = 'source-over'; layPicture(c, foe, size * span); c.restore();
  }
  // (the letter's disc and the top form's gold points keep their own colours, over all of it)
  c.save(); c.beginPath();
  if (level > 1) { const d = G_DISC[level as 2 | 3]; c.arc(0, d.y * span, d.r * span, 0, Math.PI * 2); } else c.arc(0, -0.01 * span, 0.19 * span, 0, Math.PI * 2);
  if (level === 3) for (const sx of [-1, 1]) { c.moveTo(sx * 0.55 * span, -0.55 * span); c.lineTo(sx * 0.43 * span, -0.25 * span); c.lineTo(sx * 0.29 * span, -0.38 * span); c.closePath(); }
  c.clip(); layPicture(c, name, span); c.restore();
}
const LIGHT_OF: Partial<Record<NodeType, string>> = { ifn: 'rgba(240,230,255,0.95)', iga: 'rgba(222,255,240,0.95)', igd: 'rgba(255,240,180,0.95)' };

function drawPaintedNode(ctx: CanvasRenderingContext2D, type: NodeType, x: number, y: number, k: number, flash: number, level: 1 | 2 | 3, skin: IggSkin, stars: boolean, life?: NodeLife) {
  const name = `${type}${level}`, span = NODE_SPAN[level - 1], half = level === 3 ? 58 : 48, t = life?.t ?? 0;
  const throb = type === 'ige' && level === 3 && t ? 0.022 * (Math.sin(t * 5.3) + 0.6 * Math.sin(t * 8.9 + 1)) : 0;
  ctx.save(); ctx.translate(x, y); ctx.scale(k * (1 + flash * 0.12 + throb), k * (1 + flash * 0.12 + throb));
  const glow = (gx: number, gy: number, r: number, c: string, a: number) => { if (a <= 0.02) return; const g = ctx.createRadialGradient(gx, gy, 0, gx, gy, r); g.addColorStop(0, c); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.save(); ctx.globalAlpha *= a; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(gx, gy, r, 0, Math.PI * 2); ctx.fill(); ctx.restore(); };
  // the Calamity's last wave: tongues of ember stand up all round it, flickering (still with reduced motion)
  if (type === 'ige' && level === 3 && life?.blaze) for (let i = 0; i < 13; i++) {
    const b = (i / 13) * Math.PI * 2 + 0.1, u = t ? 0.5 + 0.5 * Math.sin(t * (6 + (i % 3)) + i * 2.3) : 0.5, h = 10 + 10 * u + (i % 2) * 4, nx = Math.cos(b), ny = Math.sin(b), bx = nx * 34, by = ny * 33, w = 6, lean = t ? Math.sin(t * 5 + i) * 3 : 0;
    for (const [c, q] of [[INK, 1.16], [i % 2 ? '#b8321e' : EMBER, 1], ['#f6c25a', 0.5]] as const) {
      ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(bx - ny * w * q, by + nx * w * q);
      ctx.quadraticCurveTo(bx + nx * h * 0.5 * q - ny * w * 0.7 * q, by + ny * h * 0.5 * q + nx * w * 0.7 * q, bx + nx * h * q + lean, by + ny * h * q);
      ctx.quadraticCurveTo(bx + nx * h * 0.5 * q + ny * w * 0.7 * q, by + ny * h * 0.5 * q - nx * w * 0.7 * q, bx + ny * w * q, by - nx * w * q); ctx.fill();
    }
  }
  // (cut out and pasted on the plate: an ivory line round it and a soft shadow under it, a gold halo for the top form)
  const paste = (c: HTMLCanvasElement, px: number) => { sculptSprite(c, px, span / 2, true, RIM, undefined, false); if (level === 3) gild(c, px, span / 2 + 2, span / 2 + 2); };
  const foe = type === 'igg' ? AIMED_AT.get(skin) : undefined, made = foe && painted(foe) ? foe : undefined;
  const body = () => inkSprite(ctx, `pic:node:${name}${made ?? ''}`, half, (c) => (made ? layIgg(c, level, made, span) : layPicture(c, name, span)), BRUSH, 5, paste);
  if (type === 'igg' && level > 1 && life?.aim != null) {
    const d = G_DISC[level as 2 | 3], cy = d.y * span;
    ctx.save(); ctx.translate(0, cy); ctx.rotate(life.aim + Math.PI / 2); ctx.translate(0, -cy); body(); ctx.restore();
    inkSprite(ctx, `pic:disc:${name}`, 16, (c) => { c.beginPath(); c.arc(0, 0, d.r * span, 0, Math.PI * 2); c.clip(); c.translate(0, -cy); layPicture(c, name, span); }, BRUSH_CUT, 5);
  } else if (type === 'iga' && level === 2 && t) {
    // its four arms sway, and now and then a drop falls from one
    ctx.save(); ctx.rotate(Math.sin(t * 1.1) * 0.045); body(); ctx.restore();
    for (let i = 0; i < 2; i++) { const u = (t * 0.4 + i * 0.5) % 1; ctx.save(); ctx.globalAlpha *= 1 - u; ctx.fillStyle = '#9fd0b4'; ctx.strokeStyle = INK; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.arc((i ? 1 : -1) * 0.392 * span, 0.46 * span + u * 13, 2.1 - u * 0.7, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.restore(); }
  } else body();
  // its bulbs, dew or beads light one after another; a bastion's chambers light towards its next volley
  const at = LIGHTS[name];
  if (at && t) at.forEach(([u, v], i) => glow(u * span, v * span, 9, LIGHT_OF[type]!, 0.9 * Math.max(0, Math.sin(t * 2.2 - (i * Math.PI * 2) / at.length)) ** 3));
  if (type === 'igm' && level > 1 && life?.charge) {
    const lit = life.charge >= 1 ? 5 : Math.max(1, Math.round(life.charge * 5)), cy = (level === 3 ? 0.075 : 0.02) * span, r = (level === 3 ? 0.31 : 0.345) * span;
    for (let i = 0; i < lit; i++) {
      const b = -Math.PI / 2 + (i / 5) * Math.PI * 2, bx = Math.cos(b) * r, by = cy + Math.sin(b) * r;
      glow(bx, by, 9, 'rgba(255,240,176,0.95)', 0.8); ctx.fillStyle = life.charge >= 1 ? '#fff0b0' : GOLD_L; ctx.strokeStyle = NODE_COLORS.igm.dark; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(bx, by, life.charge >= 1 ? 4.6 : 3.6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
  }
  if (type === 'ige' && level === 3 && t) for (let i = 0; i < 3; i++) {
    const u = (t * 0.45 + i / 3) % 1; ctx.save(); ctx.globalAlpha *= (1 - u) * 0.9; ctx.fillStyle = '#e8912e'; ctx.strokeStyle = INK; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(20 + u * 14 + Math.sin(u * 9 + i) * 3, -26 - u * 18, 2.4 - u * 0.9, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.restore();
  }
  // an IgG wears a small picture of the bacterium it is made for
  if (made) { ctx.save(); ctx.translate(FOE_AT[0], FOE_AT[1]); inkSprite(ctx, `pic:foe:${made}`, 16, (c) => {
    c.beginPath(); c.arc(0, 0, 13, 0, Math.PI * 2); c.fillStyle = '#fbf3de'; c.fill(); c.strokeStyle = INK; c.lineWidth = 1.5; c.stroke();
    c.beginPath(); c.arc(0, 0, 12.2, 0, Math.PI * 2); c.clip(); layPicture(c, made, 23);
  }, BRUSH_CUT, 5); ctx.restore(); }
  if (stars) starRow(ctx, level, -span / 2 - 7);
  ctx.restore();
}
/** Where that small picture sits on the node: at its lower left, clear of the level arrow, the tags and the bar. */
const FOE_AT = [-29, 14] as const;

/** `n` small gold stars side by side, the middle of the row at 0. */
function starRow(ctx: CanvasRenderingContext2D, n: number, y: number) {
  const row = keptPath(`stars:${n}`, (p) => {
    for (let k = 0; k < n; k++) for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? 2.25 : 5, X = (k - (n - 1) / 2) * 11 + Math.cos(a) * q, Y = Math.sin(a) * q;
      if (i) p.lineTo(X, Y); else p.moveTo(X, Y); if (i === 9) p.closePath();
    }
  });
  ctx.save(); ctx.translate(0, y); ctx.fillStyle = GOLD_L; ctx.fill(row); ctx.strokeStyle = INK; ctx.lineWidth = 1.2; ctx.stroke(row); ctx.restore();
}
