// Which layout a window gets, and when the side panel shows (src/panelState.ts).
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { layoutFor, panelShows, railShows, type PanelIn } from '../src/panelState';

const at = (o: Partial<PanelIn>): PanelIn => ({ layout: 'shell', phase: 'prep', mode: 'auto', peek: false, forced: false, ...o });

describe('the layout for a window', () => {
  it('fills the window on desktops, laptops and tablets held sideways', () => {
    for (const [w, h] of [[1920, 1080], [1440, 900], [1366, 768], [1280, 720], [1024, 768], [1133, 744], [900, 600]]) expect(layoutFor(w, h), `${w}x${h}`).toBe('shell');
  });
  it('is the compact full window on a phone held sideways, and in any small wide window: a page\'s usual frames for a game', () => {
    for (const [w, h] of [[844, 390], [667, 375], [932, 430], [568, 320], [1280, 440], [640, 480], [800, 600], [960, 540], [720, 600], [600, 500]]) expect(layoutFor(w, h), `${w}x${h}`).toBe('compact');
  });
  it('is the stacked page for tall, narrow windows', () => {
    for (const [w, h] of [[390, 844], [768, 1024], [820, 1180], [1000, 1000], [500, 480]]) expect(layoutFor(w, h), `${w}x${h}`).toBe('stacked');
  });
});

describe('the side panel', () => {
  it('is open between waves and folds away as a wave starts', () => {
    expect(panelShows(at({ phase: 'prep' }))).toBe(true);
    expect(panelShows(at({ phase: 'combat' }))).toBe(false);
  });
  it('stays open through a wave when the player pinned it, or opened it by hand in that wave', () => {
    expect(panelShows(at({ phase: 'combat', mode: 'pinned' }))).toBe(true);
    expect(panelShows(at({ phase: 'combat', peek: true }))).toBe(true);
  });
  it('is out of the way at the end of an organ, pinned or not: the end card says everything', () => {
    for (const phase of ['victory', 'defeat'] as const) for (const mode of ['auto', 'pinned', 'slim'] as const) expect(panelShows(at({ phase, mode, peek: true })), `${phase} ${mode}`).toBe(false);
  });
  it('stays folded between waves when the player folded it', () => {
    expect(panelShows(at({ phase: 'prep', mode: 'slim' }))).toBe(false);
  });
  it('shows whatever was chosen while the controls in play live in it (an attack, a replay)', () => {
    for (const phase of ['prep', 'combat', 'victory', 'defeat'] as const) expect(panelShows(at({ phase, mode: 'slim', forced: true })), phase).toBe(true);
  });
  it('waits to be asked for on a phone, where it would cover the map', () => {
    expect(panelShows(at({ layout: 'compact', phase: 'prep' }))).toBe(false);
    expect(panelShows(at({ layout: 'compact', phase: 'prep', mode: 'pinned' }))).toBe(false);
    expect(panelShows(at({ layout: 'compact', phase: 'prep', peek: true }))).toBe(true);
    expect(panelShows(at({ layout: 'compact', phase: 'combat', peek: true }))).toBe(true);
    expect(panelShows(at({ layout: 'compact', phase: 'combat', forced: true }))).toBe(true);
  });
  it('is part of the page in the stacked layout', () => {
    for (const phase of ['prep', 'combat', 'victory', 'defeat'] as const) expect(panelShows(at({ layout: 'stacked', phase, mode: 'slim' })), phase).toBe(true);
  });
});

describe('the rail of cells', () => {
  it('shows only while a wave is fought: nothing can be sent between waves', () => {
    expect(railShows('combat')).toBe(true);
    for (const phase of ['prep', 'victory', 'defeat'] as const) expect(railShows(phase), phase).toBe(false);
  });
});

describe('the page for an upright window', () => {
  const css = readFileSync('src/style.css', 'utf8'), main = readFileSync('src/main.ts', 'utf8');
  it('is one column at every width: the map as wide as the window, the panel under it', () => {
    // (a window 981 px wide or more used to keep the panel beside the map, which left the map a third of the page)
    const columns = [...css.matchAll(/#layout\s*\{([^}]*)\}/g)].map((m) => /grid-template-columns:\s*([^;]+)/.exec(m[1])?.[1]).filter(Boolean);
    expect(columns).toEqual([]);
  });
  it('has no panel to fold away: only the full window folds it', () => {
    expect(css).not.toContain('panel-slim'); expect(main).not.toContain('panel-slim');
    expect(main).not.toMatch(/matchMedia\('\(min-width: 981px\)/);
  });
});
