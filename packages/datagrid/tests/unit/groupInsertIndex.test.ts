import { groupInsertIndex } from '../../src/features/grouping/groupInsertIndex';

// Two chips on the first line (x 10–60 and 70–120), one on the second (y 40–60).
const chips = [
  { left: 10, top: 10, width: 50, height: 20 },
  { left: 70, top: 10, width: 50, height: 20 },
  { left: 10, top: 40, width: 50, height: 20 },
];

describe('groupInsertIndex', () => {
  it('an empty panel inserts at the start', () => {
    expect(groupInsertIndex([], { x: 100, y: 20 })).toBe(0);
  });
  it('a point before the first chip inserts first', () => {
    expect(groupInsertIndex(chips, { x: 20, y: 20 })).toBe(0);
  });
  it('a point between two chips inserts between them', () => {
    expect(groupInsertIndex(chips, { x: 80, y: 20 })).toBe(1);
  });
  it('a point after the last chip of a line inserts after it', () => {
    expect(groupInsertIndex(chips, { x: 200, y: 20 })).toBe(2);
  });
  it('a point on the second line counts every chip on the first', () => {
    expect(groupInsertIndex(chips, { x: 5, y: 50 })).toBe(2);
    expect(groupInsertIndex(chips, { x: 200, y: 50 })).toBe(3);
  });
  it('right to left, chips are read from the right', () => {
    // RTL: the first chip is the right-most one.
    const rtl = [
      { left: 70, top: 10, width: 50, height: 20 },
      { left: 10, top: 10, width: 50, height: 20 },
    ];
    expect(groupInsertIndex(rtl, { x: 110, y: 20 }, true)).toBe(0);
    expect(groupInsertIndex(rtl, { x: 65, y: 20 }, true)).toBe(1);
    expect(groupInsertIndex(rtl, { x: 5, y: 20 }, true)).toBe(2);
  });
});
