import { fireEvent, render, screen } from '@testing-library/vue';
import { h, nextTick, shallowRef } from 'vue';
import { describe, expect, test } from 'vitest';
import { DataGrid, de, type DataGridProps, type GridColumnDef } from '../../src';

interface Item {
  id: string;
  name: string;
  price: number | null;
  stock: number;
  dept: string;
}

const items: Item[] = [
  { id: 'a', name: 'Ada', price: 1000, stock: 1, dept: 'Sales' },
  { id: 'b', name: 'Bob', price: 2000, stock: 2, dept: 'Sales' },
  { id: 'c', name: 'Cy', price: null, stock: 3, dept: 'Sales' },
  { id: 'd', name: 'Di', price: 4000, stock: 4, dept: 'Tech' },
];

const columns: GridColumnDef<Item>[] = [
  { accessorKey: 'name', header: 'Name' },
  { accessorKey: 'price', header: 'Price', meta: { dataType: 'number', aggregation: 'sum' } },
  { accessorKey: 'stock', header: 'Stock', meta: { dataType: 'number' } },
  { accessorKey: 'dept', header: 'Department' },
];

function renderGrid(props: Partial<DataGridProps<Item>> = {}) {
  const more = shallowRef<Partial<DataGridProps<Item>>>({});
  render(() =>
    h(DataGrid<Item>, { columns, data: items, getRowId: (r: Item) => r.id, height: 400, showSelectionSummary: true, ...props, ...more.value } as never),
  );
  return {
    update: (next: Partial<DataGridProps<Item>>) => {
      more.value = next;
      return nextTick();
    },
  };
}

const cellEl = (rowId: string, colId: string) =>
  document.querySelector<HTMLElement>(`[data-row-id="${rowId}"] [role="gridcell"][data-col-id="${colId}"]`)!;
const focusCell = async (el: HTMLElement) => {
  await fireEvent.mouseDown(el);
  await fireEvent.mouseUp(el);
};
const extend = async (...keys: string[]) => {
  for (const key of keys) await fireEvent.keyDown(document.querySelector('[role$="grid"]')!, { key, shiftKey: true });
};
const summary = () => document.querySelector<HTMLElement>('.dg-selection-summary');
const texts = () => [...(summary()?.children ?? [])].map((el) => el.textContent);

describe('selection summary', () => {
  test('is off unless showSelectionSummary is set', async () => {
    renderGrid({ showSelectionSummary: false });
    await focusCell(cellEl('a', 'price'));
    await extend('ArrowDown');
    expect(summary()).toBeNull();
  });

  test('shows once more than one cell is selected, and goes again', async () => {
    renderGrid();
    expect(summary()).toBeNull();
    await focusCell(cellEl('a', 'price'));
    expect(summary()).toBeNull();
    await extend('ArrowDown');
    expect(texts()).toEqual(['Average: 1,500', 'Count: 2', 'Min: 1,000', 'Max: 2,000', 'Sum: 3,000']);
    await focusCell(cellEl('d', 'price'));
    expect(summary()).toBeNull();
  });

  test('follows the range; blank cells do not count', async () => {
    renderGrid();
    await focusCell(cellEl('a', 'price'));
    await extend('ArrowDown', 'ArrowDown');
    expect(texts()).toContain('Count: 2');
    await extend('ArrowDown');
    expect(texts()).toEqual(['Average: 2,333.333', 'Count: 3', 'Min: 1,000', 'Max: 4,000', 'Sum: 7,000']);
  });

  test('text alone has only a count', async () => {
    renderGrid();
    await focusCell(cellEl('a', 'name'));
    await extend('ArrowDown');
    expect(texts()).toEqual(['Count: 2']);
  });

  test('counts the right columns beside the checkbox column', async () => {
    renderGrid({ selectionMode: 'multiple', checkboxSelection: true });
    await focusCell(cellEl('a', 'price'));
    await extend('ArrowRight');
    expect(texts()).toContain('Sum: 1,001');
  });

  test('counts the rows of the current page', async () => {
    renderGrid({ pagination: true, pageSize: 2 });
    await fireEvent.click(screen.getByRole('button', { name: 'Next page' }));
    await focusCell(cellEl('c', 'stock'));
    await extend('ArrowDown');
    expect(texts()).toContain('Sum: 7');
  });

  test('group rows are not counted on top of their rows', async () => {
    renderGrid({ initialConfig: { grouping: ['dept'] }, groupDefaultExpanded: -1 });
    await focusCell(cellEl('b', 'price'));
    await extend('ArrowDown', 'ArrowDown', 'ArrowDown');
    expect(cellEl('d', 'price')).toHaveAttribute('data-range');
    expect(texts()).toEqual(['Average: 3,000', 'Count: 2', 'Min: 2,000', 'Max: 4,000', 'Sum: 6,000']);
  });

  test('new data changes it', async () => {
    const { update } = renderGrid();
    await focusCell(cellEl('a', 'price'));
    await extend('ArrowDown');
    await update({ data: items.map((i) => (i.id === 'a' ? { ...i, price: 5 } : i)) });
    expect(texts()).toContain('Sum: 2,005');
  });

  test("speaks the grid's language, and is not read out on every change", async () => {
    renderGrid({ locale: de });
    await focusCell(cellEl('a', 'price'));
    await extend('ArrowDown');
    expect(texts()).toContain('Summe: 3.000');
    expect(summary()).toHaveAttribute('aria-live', 'off');
  });
});
