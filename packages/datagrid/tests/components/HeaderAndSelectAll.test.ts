import { fireEvent, render, screen } from '@testing-library/vue';
import { h, nextTick } from 'vue';
import { beforeAll, expect, test } from 'vitest';
import { DataGrid, type DataGridProps, type GridColumnDef } from '../../src';

interface Item {
  id: string;
  name: string;
}
const items: Item[] = [
  { id: 'a', name: 'Ada' },
  { id: 'b', name: 'Bob' },
  { id: 'c', name: 'Cy' },
];
const columns: GridColumnDef<Item>[] = [{ accessorKey: 'name', header: 'Name' }];
const renderGrid = (props: Partial<DataGridProps<Item>> = {}) =>
  render(() => h(DataGrid<Item>, { columns, data: items, getRowId: (r: Item) => r.id, height: 400, selectionMode: 'multiple', ...props } as never));
const row = (id: string) => document.querySelector(`[data-row-id="${id}"]`)!;

// jsdom lacks what dnd-kit reads when Space lifts the column.
beforeAll(() => {
  document.getAnimations ??= () => [];
  Element.prototype.getAnimations ??= () => [];
  globalThis.IntersectionObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
    takeRecords() {
      return [];
    }
  } as unknown as typeof IntersectionObserver;
  document.elementFromPoint ??= () => null;
});

test('Space on a focused header leaves the selection alone; on a cell it still toggles the row', async () => {
  renderGrid();
  const cell = row('b').querySelector('[data-col-id="name"]')!;
  await fireEvent.mouseDown(cell);
  await fireEvent.mouseUp(cell);
  const before = row('b').getAttribute('aria-selected');
  const header = screen.getByRole('columnheader', { name: /Name/ });
  header.focus();
  await fireEvent.keyDown(header, { key: ' ', code: 'Space' });
  expect(row('b')).toHaveAttribute('aria-selected', before);
  await fireEvent.keyDown(header, { key: 'Escape', code: 'Escape' });

  header.blur();
  await fireEvent.keyDown(cell, { key: ' ', code: 'Space' });
  expect(row('b')).not.toHaveAttribute('aria-selected', before);
});

test('the select-all box stays mixed when some rows can’t be selected', async () => {
  renderGrid({ checkboxSelection: true, isRowSelectable: (r) => r.id !== 'c' });
  const all = screen.getByRole<HTMLInputElement>('checkbox', { name: 'Select all rows' });
  await fireEvent.click(all);
  expect(row('a')).toHaveAttribute('aria-selected', 'true');
  expect(all.indeterminate).toBe(true);
  // Nothing changes, so nothing renders again: the browser alone would clear the mark.
  await fireEvent.click(all);
  await nextTick();
  expect(all.indeterminate).toBe(true);
  expect(all.checked).toBe(false);
});
