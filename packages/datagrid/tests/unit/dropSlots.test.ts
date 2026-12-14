import { describe, expect, test } from 'vitest';
import { blockedIds, isNoop, keyboardSlots, pointerPosition, type SlotRow } from '../../src/features/rowDrag/dropSlots';

const row = (id: string, depth = 0, expandedWithChildren = false, droppable = true): SlotRow => ({ id, depth, expandedWithChildren, droppable });
const flat = [row('a'), row('b'), row('c'), row('d')];
// docs > (cv, work > q3), pics
const tree = [row('docs', 0, true), row('cv', 1), row('work', 1, true), row('q3', 2), row('pics', 0)];
const all = () => true;
const fmt = (s: { rowId: string; position: string }[]) => s.map((t) => `${t.position} ${t.rowId}`);

describe('blockedIds', () => {
  test('a row blocks itself and its visible descendants', () => {
    expect([...blockedIds(tree, 0)]).toEqual(['docs', 'cv', 'work', 'q3']);
    expect([...blockedIds(tree, 2)]).toEqual(['work', 'q3']);
    expect([...blockedIds(flat, 1)]).toEqual(['b']);
  });
});

describe('isNoop', () => {
  test('after the previous sibling and before the next one leave the row in place', () => {
    expect(isNoop(flat, 1, { rowId: 'a', position: 'after' })).toBe(true);
    expect(isNoop(flat, 1, { rowId: 'c', position: 'before' })).toBe(true);
    expect(isNoop(flat, 1, { rowId: 'c', position: 'after' })).toBe(false);
  });
  test('siblings are found across deeper rows, never across shallower ones', () => {
    expect(isNoop(tree, 4, { rowId: 'docs', position: 'after' })).toBe(true);
    expect(isNoop(tree, 4, { rowId: 'q3', position: 'after' })).toBe(false);
    expect(isNoop(tree, 1, { rowId: 'work', position: 'before' })).toBe(true);
  });
});

describe('pointerPosition', () => {
  test('flat rows split at the middle', () => {
    expect([pointerPosition(0.2, false, false), pointerPosition(0.8, false, false)]).toEqual(['before', 'after']);
  });
  test('tree rows have a middle band for inside, and an open parent has no after', () => {
    expect([pointerPosition(0.1, true, false), pointerPosition(0.5, true, false), pointerPosition(0.9, true, false)]).toEqual(['before', 'inside', 'after']);
    expect(pointerPosition(0.9, true, true)).toBe('inside');
  });
});

describe('keyboardSlots', () => {
  test('flat: no-op positions are skipped and the start sits where the row is', () => {
    const { slots, start } = keyboardSlots(flat, 1, false, all);
    expect(fmt(slots)).toEqual(['before a', 'after c', 'after d']);
    expect(start).toBe(1);
  });
  test('tree: inside positions, no after on open parents, no descendants of the lifted row', () => {
    expect(fmt(keyboardSlots(tree, 4, true, all).slots)).toEqual(['before docs', 'inside docs', 'inside cv', 'after cv', 'inside work', 'inside q3', 'after q3']);
    expect(fmt(keyboardSlots(tree, 0, true, all).slots)).toEqual(['inside pics', 'after pics']);
  });
  test('rows that are not droppable and refused positions are left out', () => {
    const rows = [row('a'), row('g', 0, false, false), row('b')];
    expect(fmt(keyboardSlots(rows, 2, false, (t) => t.position !== 'before').slots)).toEqual(['after a']);
    expect(fmt(keyboardSlots(rows, 0, false, all).slots)).toEqual(['after b']);
  });
});
