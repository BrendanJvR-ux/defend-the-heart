// The vessel pop-up while planning an attack: room as pips, the budget left, each group as a card with a kind picker
// (too dear or a second boss greyed out), a send slider and, for viruses, the swarm bar.
import { describe, expect, it } from 'vitest';
import { vesselPopHtml, type AttackDraft } from '../src/attackUi';
import { ATTACK, attackBudget, attackVessels, pathogenCost } from '../src/attack';

describe('vessel editor', () => {
  const v = attackVessels(0)[0].id;
  it('shows the room as pips, a slider per group and a picker of every kind', () => {
    const d: AttackDraft = { level: 0, groups: [{ type: 'saureus', vessel: v, count: 4, delay: 6 }, { type: 'virus', vessel: v, count: 9, delay: 0 }] };
    const html = vesselPopHtml(d, v);
    expect((html.match(/<i class="(full|half|)"><\/i>/g) ?? []).length).toBe(ATTACK.maxPerVessel);
    expect((html.match(/<i class="full"><\/i>/g) ?? []).length).toBe(8); // 4 bacteria and 9 viruses at half a place: 8.5
    expect((html.match(/<i class="half"><\/i>/g) ?? []).length).toBe(1);
    expect((html.match(/type="range" data-ag="delay"/g) ?? []).length).toBe(2);
    expect(html).toContain('value="6"');
    expect(html).toContain('data-menu="agType" data-i="0" data-type="virus"');
    expect(html).toContain('swarmMeter on'); // nine viruses are a swarm
  });
  it('greys out kinds the budget cannot pay for and a second boss', () => {
    const B = attackBudget(0), n = Math.floor((B - pathogenCost('virus')) / pathogenCost('saureus'));
    const d: AttackDraft = { level: 0, groups: [{ type: 'saureus', vessel: v, count: n, delay: 0 }, { type: 'virus', vessel: v, count: 1, delay: 0 }] };
    const html = vesselPopHtml(d, v);
    expect(html).toMatch(/data-i="1" data-type="mtb" class="kindTile" disabled title="Over the budget"/);
    const withBoss: AttackDraft = { level: 0, groups: [{ type: 'flu', vessel: attackVessels(0)[1].id, count: 1, delay: 0 }, { type: 'virus', vessel: v, count: 2, delay: 0 }] };
    expect(vesselPopHtml(withBoss, v)).toMatch(/data-i="1" data-type="flu" class="kindTile" disabled title="Only one boss an attack"/);
  });
});
