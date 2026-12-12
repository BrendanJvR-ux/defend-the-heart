import { describe, it, expect } from 'vitest';
import { CONFIG, NODE_TYPES, BACTERIA, describeBug, nodeLabel, wallName } from '../src/config';
import * as M from '../src/level';
import { newGame, startWave } from '../src/sim';
import { inspectHtml } from '../src/inspect';
import { quiet, mk } from './players';

describe('Plain names for non-medical players', () => {
  it('every lymph node and cell has a role in a word or two', () => {
    expect(NODE_TYPES.map(nodeLabel)).toEqual(['IgM · all-rounder', 'IgG · sniper', 'IgA · slower', 'IgE · heavy hitter', 'Interferon · antiviral', 'Complement · hole-puncher', 'IgD · booster']);
    expect([CONFIG.cells.neutrophil.role, CONFIG.cells.basophil.role, CONFIG.cells.lymphocyte.role, CONFIG.mastCell.role]).toEqual(['eater', 'marker', 'virus killer', 'bomb']);
  });
  it('bacteria are described by their wall and shape in plain words, never as coccus or Gram stain alone', () => {
    expect(describeBug('saureus')).toBe('thick-walled (Gram+), round, in clusters, quick');
    expect(describeBug('ecoli')).toBe('thin-walled (Gram−), rod-shaped');
    for (const b of BACTERIA) { const d = describeBug(b); expect(d, b).toMatch(/^(thick|thin)-walled/); expect(d, b).not.toMatch(/coccus|cocci\b|Gram[+−] (coccus|rod)/); }
    expect([wallName('+'), wallName('-')]).toEqual(['thick-walled (Gram+)', 'thin-walled (Gram−)']);
  });
  it('the common names lead where there is one; the Latin stays on the card', () => {
    expect(['saureus', 'spneumo', 'spyogenes', 'nmening', 'mtb'].map((b) => CONFIG.pathogens[b as 'mtb'].plural)).toEqual(['Staph', 'Pneumococci', 'Strep', 'Meningococci', 'TB']);
    const s = newGame(0); startWave(s); quiet(s);
    const card = inspectHtml(s, mk(s, 'saureus', M.VESSEL_IDS[0], 10));
    expect(card).toContain('Staph <small><i>Staphylococcus aureus</i></small>'); expect(card).toContain('thick-walled (Gram+), round');
    expect([CONFIG.pathogens.plasmodium.name, CONFIG.pathogens.granuloma.name, CONFIG.pathogens.sepsis.name]).toEqual(['Malaria parasite', 'TB nodule', 'Blood hijacker']);
  });
});
