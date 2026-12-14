import { describe, expect, test } from 'vitest';
import { fillTarget, planFill } from '../../src/features/fill/planFill';

const b = (minRowIndex: number, maxRowIndex: number, minColumnIndex: number, maxColumnIndex: number) => ({ minRowIndex, maxRowIndex, minColumnIndex, maxColumnIndex });

describe('fillTarget', () => {
  test('a pointer inside the source fills nothing', () => {
    expect(fillTarget(b(2, 3, 1, 1), { rowIndex: 3, columnIndex: 1 })).toBeNull();
  });
  test('dragging down extends the rows to the pointer', () => {
    expect(fillTarget(b(2, 3, 1, 2), { rowIndex: 7, columnIndex: 1 })).toEqual(b(2, 7, 1, 2));
  });
  test('dragging up extends the rows upwards', () => {
    expect(fillTarget(b(4, 4, 0, 0), { rowIndex: 1, columnIndex: 0 })).toEqual(b(1, 4, 0, 0));
  });
  test('the axis moved further wins', () => {
    expect(fillTarget(b(2, 2, 1, 1), { rowIndex: 3, columnIndex: 5 })).toEqual(b(2, 2, 1, 5));
    expect(fillTarget(b(2, 2, 1, 1), { rowIndex: 6, columnIndex: 3 })).toEqual(b(2, 6, 1, 1));
  });
  test('dragging towards the start extends the columns backwards', () => {
    expect(fillTarget(b(0, 0, 3, 3), { rowIndex: 0, columnIndex: 1 })).toEqual(b(0, 0, 1, 3));
  });
});

describe('planFill', () => {
  test('a two-row block repeats down', () => {
    const cells = planFill(b(0, 1, 0, 0), b(0, 4, 0, 0));
    expect(cells).toEqual([
      { rowIndex: 2, columnIndex: 0, fromRowIndex: 0, fromColumnIndex: 0 },
      { rowIndex: 3, columnIndex: 0, fromRowIndex: 1, fromColumnIndex: 0 },
      { rowIndex: 4, columnIndex: 0, fromRowIndex: 0, fromColumnIndex: 0 },
    ]);
  });
  test('filling up keeps the pattern aligned with the source', () => {
    const cells = planFill(b(3, 4, 0, 0), b(1, 4, 0, 0));
    expect(cells.map((c) => [c.rowIndex, c.fromRowIndex])).toEqual([[1, 3], [2, 4]]);
  });
  test('filling right copies each row across', () => {
    const cells = planFill(b(0, 1, 0, 0), b(0, 1, 0, 2));
    expect(cells.map((c) => [c.rowIndex, c.columnIndex, c.fromRowIndex, c.fromColumnIndex])).toEqual([
      [0, 1, 0, 0], [0, 2, 0, 0], [1, 1, 1, 0], [1, 2, 1, 0],
    ]);
  });
  test('source cells are never in the plan', () => {
    expect(planFill(b(0, 0, 0, 0), b(0, 0, 0, 0))).toEqual([]);
  });
});
