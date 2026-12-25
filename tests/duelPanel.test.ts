import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { launchDefence, MUTATIONS, MUTATION_IDS } from '../src/attack';
import { defendCardHtml, outbreakHead, outbreakWhen, outbreakList } from '../src/attackUi';
import { waveCardHtml, roster, type WaveCardIn } from '../src/wavePanel';

const main = readFileSync('src/main.ts', 'utf8'), css = readFileSync('src/style.css', 'utf8');
const text = (h: string) => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').replace(/ ([,.:])/g, '$1').trim();
const plan = [{ type: 'saureus', vessel: 'left', count: 3, delay: 0 }, { type: 'saureus', vessel: 'left', count: 2, delay: 0 }, { type: 'saureus', vessel: 'right', count: 4, delay: 8 }, { type: 'virus', vessel: 'left', count: 5, delay: 6 }];
const outbreak = (cards: string[] = []) => ({ level: 1, plan, cards }) as unknown as Parameters<typeof outbreakList>[0];
const card = (o: Partial<WaveCardIn>): WaveCardIn => ({ title: 'The outbreak', inWave: false, coming: null, comingCount: 9, combos: [], combosOpen: false, vesselName: (v) => v, pic: () => '', ...o });

describe('Defending against an outbreak somebody drew up', () => {
  it('each kind says how many, up which vessel, from when, and when it arrives; equal groups are one', () => {
    expect(outbreakWhen(outbreak(), 'saureus')).toMatch(/^5 up the left vessel from 0 s \(there ≈ \d+ s\), 4 up the right vessel from 8 s \(there ≈ \d+ s\)$/);
    expect(outbreakWhen(outbreak(), 'virus')).toMatch(/^up the left vessel from 6 s \(there ≈ \d+ s\)$/); // (all of them: its number is said already)
    expect(outbreakWhen(outbreak(), 'ecoli')).toBe('');
  });
  it('the wave\'s own card shows it, in sight, with what each kind is weak to', () => {
    const coming = roster(plan.flatMap((g) => Array.from({ length: g.count }, () => ({ type: g.type as 'virus' })))).map((a) => ({ ...a, when: outbreakWhen(outbreak(), a.type) }));
    const h = waveCardHtml(card({ coming, nodes: ['igm', 'igg'], nodePic: (n) => `[${n}]` }));
    expect(text(h)).toMatch(/×9 .*5 up the left vessel from 0 s/); expect(h).toContain('[igg]'); expect(text(h)).not.toMatch(/hidden/);
    expect(h).toMatch(/<small class="when">/);
  });
  it('a set outbreak is not called hidden: the rules say which waves are', () => {
    expect(main).toMatch(/const spawns = comingSpawns\(\), hide = waveHidden\(s\),/);
  });
  it('"build for anything" is said while there is something to build', () => {
    expect(text(waveCardHtml(card({})))).toMatch(/Build for anything/); expect(text(waveCardHtml(card({ inWave: true })))).not.toMatch(/Build for anything|hidden/);
  });
  it('is one card: whose it is, the mutation in force, what holding it takes, and the outbreak itself', () => {
    const s = launchDefence(1, null)!, id = MUTATION_IDS[0], h = outbreakHead(outbreak([id]), { friend: 'Ada', round: 2 });
    expect(h.title).toBe('Ada\'s outbreak · round 2'); expect(h.hint).toContain(MUTATIONS[id].name); expect(h.hint).toContain('old the lungs through it to win');
    expect(outbreakHead(outbreak(), { friend: '', round: 1 }).title).toBe('A friend\'s outbreak'); expect(outbreakHead(outbreak()).title).toBe('Survive this outbreak');
    expect(defendCardHtml(s, outbreak(), false)).toBe(''); // (nothing left for a card of its own before the wave)
    const w = waveCardHtml(card({ title: h.title, hint: h.hint, coming: [{ type: 'virus', n: 5, boss: false, when: 'up the left vessel from 6 s' }] }));
    expect(text(w)).toMatch(/Ada's outbreak · round 2 .*through it to win.*×5/);
  });
  it('nobody is called "by A friend" in the middle of a line', () => {
    expect(main).not.toMatch(/by \$\{shownName\(/);
  });
  it('a card with nothing to come has no heading for it, and no rule over its first line', () => {
    const combos = [{ id: 'cascade', ready: false, where: [], fired: 0 }] as unknown as WaveCardIn['combos'];
    for (const inWave of [true, false]) { const h = waveCardHtml(card({ title: '', comingCount: 0, inWave, combos })); expect(h).not.toContain('<h3>'); expect(h).toContain('Combinations'); }
    expect(waveCardHtml(card({ title: '', comingCount: 0, inWave: true }))).toBe('');
    expect(css).toMatch(/\.waveCard > details:first-child \{[^}]*border-top: 0/);
  });
  it('the button that starts it stands first', () => {
    expect(main).not.toMatch(/defendCardHtml\([^\n]*\) \+ h;/);
  });
  it('its list on a page has no bullets beside centred lines', () => expect(css).toMatch(/\.outbreakList \{[^}]*list-style: none/));
});
