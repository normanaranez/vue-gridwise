// Twin of React's SearchTyping.test.tsx.
import { fireEvent, render, screen, waitFor } from '@testing-library/vue';
import { defineComponent, h, nextTick } from 'vue';
import { describe, expect, it } from 'vitest';
import { DataGrid, type DataGridProps, type GridColumnDef } from '../../src';

interface Item {
  id: string;
  name: string;
}
const data: Item[] = [
  { id: '1', name: 'Ada' },
  { id: '2', name: 'Arc' },
  { id: '3', name: 'Bob' },
];
const columns: GridColumnDef<Item>[] = [{ accessorKey: 'name', header: 'Name' }];
async function renderGrid(props: Partial<DataGridProps<Item>> = {}) {
  render(defineComponent(() => () => h(DataGrid<Item>, { columns, data, getRowId: (r: Item) => r.id, height: 400, ...props } as never)));
  await nextTick();
}
const searchbox = () => screen.getByRole<HTMLInputElement>('searchbox');
const filterBox = () => screen.getByRole<HTMLInputElement>('textbox', { name: 'Filter Name' });
const type = (box: HTMLInputElement, value: string) => void fireEvent.input(box, { target: { value } });
const rowIds = () => Array.from(document.querySelectorAll('[data-row-id]'), (r) => r.getAttribute('data-row-id'));

/** Types "a", then "r" in the first task after the 250 ms debounce applied "a", and waits for the rows of "ar". */
async function typeOn(box: () => HTMLInputElement) {
  type(box(), 'a');
  setTimeout(() => type(box(), `${box().value}r`), 250);
  await waitFor(() => expect(rowIds()).toEqual(['2']), { timeout: 2000 });
}

async function clearAndRetype(box: () => HTMLInputElement) {
  type(box(), 'ar');
  await waitFor(() => expect(rowIds()).toEqual(['2']));
  await fireEvent.click(screen.getByRole('button', { name: /Clear all filters/i }));
  await waitFor(() => expect(box().value).toBe(''));
  await waitFor(() => expect(rowIds()).toEqual(['1', '2', '3']));
  type(box(), 'ar');
  await waitFor(() => expect(rowIds()).toEqual(['2']));
  expect(box().value).toBe('ar');
}

describe('typing in the search box', () => {
  it('keeps a letter typed while the previous search is being applied', async () => {
    await renderGrid();
    await typeOn(searchbox);
    expect(searchbox().value).toBe('ar');
  });

  it('is emptied when the search is cleared elsewhere, and can search for the same text again', async () => {
    await renderGrid();
    await clearAndRetype(searchbox);
  });
});

describe('typing in the filter row', () => {
  it('keeps a letter typed while the previous filter is being applied', async () => {
    await renderGrid({ floatingFilters: true });
    await typeOn(filterBox);
    expect(filterBox().value).toBe('ar');
  });

  it('is emptied when the filter is cleared elsewhere, and can filter by the same text again', async () => {
    await renderGrid({ floatingFilters: true });
    await clearAndRetype(filterBox);
  });
});

describe('aria-rowcount', () => {
  it('counts the rows left by a search, not all rows', async () => {
    await renderGrid();
    expect(screen.getByRole('grid').getAttribute('aria-rowcount')).toBe('4');
    type(searchbox(), 'bob');
    await waitFor(() => expect(rowIds()).toEqual(['3']));
    expect(screen.getByRole('grid').getAttribute('aria-rowcount')).toBe('2');
  });
});
