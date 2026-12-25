// Diagnostic: the heart's map in screen pixels, the tutorial's keep-clear circles, and the callout spot chosen.
import { loadLevel, W, H, HEART, VESSELS } from '../../src/level';
import { newGame } from '../../src/sim';
import { NO_PERKS } from '../../src/career';
import { tutorialKeepClear } from '../../src/tutorial';
import { placeCallout } from '../../src/callout';
loadLevel(0);
const fw = Number(process.argv[2] ?? 824), fh = Number(process.argv[3] ?? 510), k = fw / W;
console.log('W H', W, H, 'k', k.toFixed(3), 'heart', Math.round(HEART.x * k), Math.round(HEART.y * k), 'r', Math.round(172 * k));
for (const id of Object.keys(VESSELS)) { const v = VESSELS[id]; console.log(id, v.pts.filter((_, i) => i % 8 === 0).map((p) => `${Math.round(p.x * k)},${Math.round(p.y * k)}`).join(' ')); }
const keep = tutorialKeepClear(newGame(0, NO_PERKS, 1)).map((c) => ({ x: c.x * k, y: c.y * k, r: c.r * k }));
for (const [w, h] of [[350, 280], [350, 150]]) console.log(w, h, JSON.stringify(placeCallout(w, h, { x: 0, y: 0, w: fw, h: fh }, { x: (HEART.x - 90) * k, y: HEART.y * k }, keep)), JSON.stringify(placeCallout(w, h, { x: 0, y: 0, w: fw, h: fh }, null, keep)));
