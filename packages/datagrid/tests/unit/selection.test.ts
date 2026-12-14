import {
  countSelected,
  emptySelection,
  isRowSelected,
  selectAllAcrossPages,
  setRowsSelected,
  toggleRow,
} from '../../src/features/selection/useRowSelection';
import type { SelectionState } from '../../src';

const some = (...ids: string[]): SelectionState => ({ mode: 'some', selectedIds: ids });
const all = (...excluded: string[]): SelectionState => ({ mode: 'all', excludedIds: excluded });

describe('isRowSelected', () => {
  it('checks selectedIds in "some" mode', () => {
    expect(isRowSelected(some('a'), 'a')).toBe(true);
    expect(isRowSelected(some('a'), 'b')).toBe(false);
    expect(isRowSelected(emptySelection, 'a')).toBe(false);
  });

  it('treats every id except excludedIds as selected in "all" mode', () => {
    expect(isRowSelected(all('b'), 'a')).toBe(true);
    expect(isRowSelected(all('b'), 'b')).toBe(false);
    expect(isRowSelected(all(), 'anything-on-another-page')).toBe(true);
  });
});

describe('toggleRow', () => {
  it('does nothing in "none" mode', () => {
    const s = some('a');
    expect(toggleRow(s, 'b', 'none')).toBe(s);
  });

  it('single mode selects only the toggled row, or clears it', () => {
    expect(toggleRow(some('a'), 'b', 'single')).toEqual(some('b'));
    expect(toggleRow(some('b'), 'b', 'single')).toEqual(some());
    expect(toggleRow(all(), 'x', 'single')).toEqual(some());
  });

  it('multiple mode adds and removes ids', () => {
    expect(toggleRow(some('a'), 'b', 'multiple')).toEqual(some('a', 'b'));
    expect(toggleRow(some('a', 'b'), 'a', 'multiple')).toEqual(some('b'));
  });

  it('in "all" mode, toggling excludes and re-includes rows', () => {
    expect(toggleRow(all(), 'a', 'multiple')).toEqual(all('a'));
    expect(toggleRow(all('a', 'b'), 'a', 'multiple')).toEqual(all('b'));
  });

  it('does not mutate the input state', () => {
    const s = some('a');
    toggleRow(s, 'b', 'multiple');
    expect(s).toEqual(some('a'));
  });
});

describe('setRowsSelected', () => {
  it('adds and removes many ids in "some" mode without duplicates', () => {
    expect(setRowsSelected(some('a'), ['a', 'b', 'c'], true)).toEqual(some('a', 'b', 'c'));
    expect(setRowsSelected(some('a', 'b', 'c'), ['a', 'c', 'z'], false)).toEqual(some('b'));
  });

  it('updates excludedIds in "all" mode', () => {
    expect(setRowsSelected(all(), ['a', 'b'], false)).toEqual(all('a', 'b'));
    expect(setRowsSelected(all('a', 'b'), ['a'], true)).toEqual(all('b'));
  });

  it('is a no-op for an empty id list', () => {
    expect(setRowsSelected(some('a'), [], true)).toEqual(some('a'));
  });
});

describe('selectAllAcrossPages', () => {
  it('returns "all" mode with nothing excluded', () => {
    expect(selectAllAcrossPages()).toEqual(all());
  });

  it('works with excludedIds after deselecting a few rows', () => {
    let s = selectAllAcrossPages();
    s = toggleRow(s, 'r2', 'multiple');
    s = setRowsSelected(s, ['r5', 'r6'], false);
    expect(isRowSelected(s, 'r1')).toBe(true);
    expect(isRowSelected(s, 'r2')).toBe(false);
    expect(isRowSelected(s, 'r6')).toBe(false);
    expect(countSelected(s, 1000)).toBe(997);
  });
});

describe('countSelected', () => {
  it('counts selectedIds in "some" mode regardless of total', () => {
    expect(countSelected(some('a', 'b'), undefined)).toBe(2);
    expect(countSelected(some(), 10)).toBe(0);
  });

  it('subtracts exclusions from the total in "all" mode', () => {
    expect(countSelected(all('a'), 10)).toBe(9);
    expect(countSelected(all(), 0)).toBe(0);
  });

  it('is undefined in "all" mode without a total, and never negative', () => {
    expect(countSelected(all(), undefined)).toBeUndefined();
    expect(countSelected(all('a', 'b', 'c'), 2)).toBe(0);
  });
});
