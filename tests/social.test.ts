// Sharing: an organ's result as text, and links to modes the game no longer has.
import { describe, it, expect } from 'vitest';
import { organShareText, retiredLink } from '../src/social';

describe('sharing', () => {
  it('an organ result reads well', () => {
    const t = organShareText({ title: 'The heart', won: true, hp: 18, of: 20, killed: 300, stars: 2 }, 'https://x.test/');
    expect(t).toContain('★★☆'); expect(t).toContain('18/20'); expect(t).toContain('https://x.test/');
    expect(organShareText({ title: 'Daily Outbreak', won: false, hp: 0, of: 20, killed: 12, extra: 'Score 450' }, 'L')).toContain('Lost');
  });
  it('a link to a retired mode (a One Body run, a custom challenge) is known for what it is; other links are not', () => {
    expect(retiredLink('?run=5.adult.normal&vs=3.60.0')).toBe(true);
    expect(retiredLink('?custom=0.normal.lean.adult.77')).toBe(true);
    for (const q of ['', '?duel=abc', '?infect=xyz', '?other=1']) expect(retiredLink(q)).toBe(false);
  });
});
