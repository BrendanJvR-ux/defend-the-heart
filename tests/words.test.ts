// The words match the game: what a wave's advice, an organ's notes and a seal's goal say is what they are, and a key
// is named as it is set.
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { CONFIG, LEVELS, organWord, organMany } from '../src/config';
import { waveSpawns, unitAllowed, unitPrice, newGame, startWave, levelUpNode, levelUpCheck, UNITS } from '../src/sim';
import { NO_PERKS, UPGRADES, type UpgradeId } from '../src/career';
import { effectAt, effectMax } from '../src/lab';
import { DAILY_MODS } from '../src/daily';
import { loadLevel, entryOf, ENTRY_IDS } from '../src/level';
import { SEALS } from '../src/mastery';
import { forTouch } from '../src/text';

const src = readdirSync('src').filter((f) => f.endsWith('.ts')).map((f) => readFileSync(`src/${f}`, 'utf8')).join('\n');
const NUMBER = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
const used = (level: number, wave: number, boss = false) => { loadLevel(level); return new Set(waveSpawns(wave, level, 0, 'normal', 0).filter((x) => boss || !CONFIG.pathogens[x.type].boss).map((x) => entryOf(x.vessel))).size; };

describe('A wave\'s advice', () => {
  it('only the last wave is called the last', () => {
    LEVELS.forEach((L) => L.waves.slice(0, -1).forEach((w, i) => expect(/\b(final|last) wave\b/i.test(w.hint), `${L.title} ${i + 1}: ${w.hint}`).toBe(false)));
  });
  it('says "every vessel" only when every vessel brings something', () => {
    LEVELS.forEach((L, l) => L.waves.forEach((w, i) => {
      if (/\b(on|up) every vessel|every vessel at once/i.test(w.hint)) expect(used(l, i + 1, true), `${L.title} ${i + 1}: ${w.hint}`).toBe(ENTRY_IDS.length);
    }));
  });
  it('counts the vessels right when it counts them', () => {
    LEVELS.forEach((L, l) => L.waves.forEach((w, i) => {
      const m = w.hint.match(/\b(three|four|five|six|seven) vessels(?:\.| at once)/i);
      if (m) expect(used(l, i + 1), `${L.title} ${i + 1}: ${w.hint}`).toBe(NUMBER.indexOf(m[1].toLowerCase()));
    }));
  });
  it('gives nobody a white cell of their own: they are paid for as they go', () => {
    for (const L of LEVELS) for (const w of [...L.waves.map((x) => x.hint), L.twist, L.feature]) expect(/\byour white cell\b(?!s)|white cells now/i.test(w), w).toBe(false);
  });
  it('nothing speaks of levelling up: a node evolves', () => { for (const L of LEVELS) for (const w of L.waves) expect(/level (it|them) up|levels? up/i.test(w.hint), w.hint).toBe(false); });
});

describe('The seals', () => {
  it('the first asks for as many waves as the organ has', () => {
    LEVELS.forEach((L) => expect(SEALS[L.id][0].goal, L.id).toContain(`all ${NUMBER[L.waves.length]} waves`));
  });
  it('and none speaks of a rule the game no longer has', () => { for (const k of Object.keys(SEALS)) for (const x of SEALS[k]) expect(/makes one more each wave|weekly|daily challenge/i.test(x.goal), x.goal).toBe(false); });
});

describe('The laboratory\'s research', () => {
  const says = (Object.keys(UPGRADES) as UpgradeId[]).map((id) => [id, `${UPGRADES[id].blurb} ${effectAt(id, 1)} ${effectMax(id)}`] as const);
  it('speaks of nodes evolving, not of their levels, and of its own steps as ranks, as its page does', () => {
    for (const [id, x] of says) { expect(/level \d|per level|levell/i.test(x), `${id}: ${x}`).toBe(false); if (UPGRADES[id].prices.length > 1) expect(UPGRADES[id].blurb, id).toMatch(/per rank|second rank/); }
  });
  it('claims nothing the rules no longer do', () => {
    for (const [id, x] of says) expect(/its shape|its wall|not two|daily challenge/i.test(x), `${id}: ${x}`).toBe(false);
    // cheaper cells: every kind of cell, the lymphocyte among them
    const s = newGame(0, { ...NO_PERKS, cheapCells: 2 }), plain = newGame(0); for (const u of ['white', 'neutrophil', 'basophil', 'lymphocyte', 'mast'] as const) expect(unitPrice(s, u), u).toBeLessThan(unitPrice(plain, u));
    expect(UPGRADES.cells.blurb).toMatch(/^Every cell you send/);
  });
});

describe('Evolving', () => {
  it('is what a node does everywhere it is spoken of', () => {
    const s = newGame(0), id = s.nodes[0].site; s.energy = 9999; expect(levelUpNode(s, id)).toBeGreaterThan(0); expect(levelUpNode(s, id)).toBeGreaterThan(0);
    expect(levelUpCheck(s, id).reason).toBe('Already fully evolved.'); startWave(s); expect(levelUpCheck(s, id).reason).toBe('A node evolves between waves.');
    for (const m of Object.values(DAILY_MODS)) expect(/level/i.test(m.rule), m.rule).toBe(false);
  });
});

describe('The cells an organ allows', () => {
  it('an organ that keeps some away names them all', () => {
    LEVELS.forEach((L, l) => {
      const s = newGame(l), none = UNITS.filter((u) => !unitAllowed(s, u));
      if (none.length) for (const u of none) expect(L.twist.toLowerCase(), `${L.title}: ${u}`).toContain(u === 'mast' ? 'mast cell' : u === 'white' ? 'white cell' : u);
    });
  });
});

describe('Keys', () => {
  it('no text names a key by hand: the player can change them', () => { for (const m of src.matchAll(/or press [A-Z]\)| \([PIMFZ]\)/g)) expect(m[0]).toBe('a key read from the settings'); });
  it('on a touch screen a key is not spoken of, whatever it is called', () => {
    expect(forTouch('Click any pathogen (or press Z) to see it.', true)).toBe('Tap any pathogen to see it.');
    expect(forTouch('Press Pause (or press Space) whenever you need to think.', true)).toBe('Press Pause whenever you need to think.');
  });
});

describe('An organ in a sentence', () => {
  it('has the name its title gives it, and a verb that fits: the lungs are, the bone marrow is', () => {
    expect(LEVELS.map((_, i) => organWord(i)).slice(0, 6)).toEqual(['heart', 'lungs', 'liver', 'kidney', 'spleen', 'bone marrow']);
    expect(LEVELS.map((_, i) => i).filter(organMany).map(organWord)).toEqual(['lungs']);
  });
  it('is never "the lung" or "the marrow" there (those are for labels: "Lung health")', () => {
    const main = readFileSync('src/main.ts', 'utf8'), ui = readFileSync('src/attackUi.ts', 'utf8');
    for (const x of ['Leave the', 'Start the', 'Critical: the', 'Hold the', 'Lodged in the', 'Research on the']) expect(main + ui, x).not.toMatch(new RegExp(`${x} \\$\\{(esc\\()?(L|levelDef\\(s\\))\\.organ`));
    expect(main + ui).not.toMatch(/\.organ\.toLowerCase\(\)\)?\} (has|is) (failed|fallen|failing)/);
    expect(main).not.toMatch(/plural = s\.level === 1/); // (told by its name, in one place)
  });
});
