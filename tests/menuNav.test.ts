// The arrow keys on the menus: from the button in focus to the nearest one in that direction.
import { describe, it, expect } from 'vitest';
import { nextInDirection, type Box } from '../src/menuNav';

// the title's layout, roughly: Continue across the top, two great choices, a shelf of 4 by 2
const box = (x: number, y: number, w: number, h: number): Box => ({ x, y, w, h });
const title: Box[] = [
  box(0, 0, 400, 80), // 0 Continue
  box(0, 100, 190, 120), box(210, 100, 190, 120), // 1 Defend, 2 Infect
  box(0, 240, 95, 50), box(102, 240, 95, 50), box(204, 240, 95, 50), box(306, 240, 95, 50), // 3..6
  box(0, 296, 95, 50), box(102, 296, 95, 50), box(204, 296, 95, 50), box(306, 296, 95, 50), // 7..10
];

describe('arrow keys on a menu', () => {
  it('down and up move between the rows, keeping to the column under the button', () => {
    expect(nextInDirection(title, 0, 'down')).toBe(1);
    expect(nextInDirection(title, 1, 'down')).toBe(3);
    expect(nextInDirection(title, 2, 'down')).toBe(6); // (of the two under Infect, the one whose middle is nearer)
    expect(nextInDirection(title, 5, 'up')).toBe(2);
    expect(nextInDirection(title, 6, 'down')).toBe(10);
    expect(nextInDirection(title, 10, 'up')).toBe(6);
    expect(nextInDirection(title, 6, 'up')).toBe(2);
    expect(nextInDirection(title, 2, 'up')).toBe(0);
  });
  it('left and right move along a row and stop at its ends', () => {
    expect(nextInDirection(title, 1, 'right')).toBe(2);
    expect(nextInDirection(title, 3, 'right')).toBe(4);
    expect(nextInDirection(title, 6, 'right')).toBe(6);
    expect(nextInDirection(title, 7, 'left')).toBe(7);
    expect(nextInDirection(title, 9, 'left')).toBe(8);
  });
  it('at an edge the focus stays where it is; with nothing in focus the first button takes it', () => {
    expect(nextInDirection(title, 0, 'up')).toBe(0);
    expect(nextInDirection(title, 8, 'down')).toBe(8);
    expect(nextInDirection(title, -1, 'down')).toBe(0);
    expect(nextInDirection(title, -1, 'up')).toBe(title.length - 1);
    expect(nextInDirection([], -1, 'down')).toBe(-1);
  });
  it('a plain list is walked in order', () => {
    const list = [0, 1, 2, 3].map((i) => box(0, i * 60, 300, 50));
    expect([0, 1, 2].map((i) => nextInDirection(list, i, 'down'))).toEqual([1, 2, 3]);
    expect([3, 2, 1].map((i) => nextInDirection(list, i, 'up'))).toEqual([2, 1, 0]);
    expect(nextInDirection(list, 1, 'right')).toBe(1);
  });
});
