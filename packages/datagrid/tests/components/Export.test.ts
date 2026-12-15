import { fireEvent, render, screen, waitFor, within } from '@testing-library/vue';
import { h, ref } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DataGrid, type DataGridProps, type DataGridRef, type ExportOptions, type FetchAllParams, type GridColumnDef } from '../../src';

// Vue-only: the `export` emit carries React's `onExport` argument (the options with the scope resolved).

interface Item {
  id: string;
  name: string;
  age: number;
}
const data: Item[] = [
  { id: 'a', name: 'Ada', age: 30 },
  { id: 'b', name: 'Bob', age: 40 },
  { id: 'c', name: 'Cy', age: 50 },
];
const columns: GridColumnDef<Item>[] = [
  { accessorKey: 'name', header: 'Name' },
  { accessorKey: 'age', header: 'Age', meta: { dataType: 'number' } },
];

let files: { name: string; text: Promise<string> }[] = [];
beforeEach(() => {
  files = [];
  let blob: Blob | null = null;
  Object.defineProperty(URL, 'createObjectURL', { configurable: true, value: vi.fn((b: Blob) => ((blob = b), 'blob:x')) });
  Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, value: vi.fn() });
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
    files.push({ name: this.download, text: blob!.text() });
  });
});
afterEach(() => vi.restoreAllMocks());

function renderGrid(extra: Partial<DataGridProps<Item>> & Record<string, unknown> = {}) {
  const api = ref<DataGridRef<Item> | null>(null);
  const onExport = vi.fn<(o: ExportOptions) => void>();
  render(() => h(DataGrid<Item>, { ref: api, columns, data, getRowId: (r: Item) => r.id, height: 400, onExport, ...extra } as never));
  return { api, onExport };
}
const csvRows = async (i = 0) => (await files[i]!.text).replace(/^﻿/, '').trim().split(/\r?\n/);

describe('export emit', () => {
  it('exportData emits export with the options and the resolved scope ("all" for client data)', async () => {
    const { api, onExport } = renderGrid();
    await api.value!.exportData({ format: 'csv', fileName: 'people' });
    expect(onExport).toHaveBeenCalledWith({ format: 'csv', fileName: 'people', scope: 'all' });
    expect(files[0]!.name).toBe('people.csv');
    expect(await csvRows()).toEqual(['Name,Age', 'Ada,30', 'Bob,40', 'Cy,50']);
  });

  it('with server rows the default scope is "loaded"', async () => {
    const fetchPage = vi.fn(async () => ({ rows: data, nextCursor: null }));
    const { api, onExport } = renderGrid({ data: undefined, fetchPage });
    await waitFor(() => expect(screen.getAllByRole('row').filter((r) => r.hasAttribute('data-row-id'))).toHaveLength(3));
    await api.value!.exportData({ format: 'csv' });
    expect(onExport).toHaveBeenCalledWith({ format: 'csv', scope: 'loaded' });
    expect(files[0]!.name).toBe('export.csv');
  });

  it('"all" on the server calls fetchAllForExport and exports what it returns', async () => {
    const fetchPage = vi.fn(async () => ({ rows: data.slice(0, 1), nextCursor: 1 }));
    const fetchAllForExport = vi.fn(async (_params: FetchAllParams) => data);
    const { api, onExport } = renderGrid({ data: undefined, fetchPage, fetchAllForExport });
    await waitFor(() => expect(fetchPage).toHaveBeenCalled());
    await api.value!.exportData({ format: 'csv', scope: 'all' });
    expect(fetchAllForExport.mock.calls[0]![0]).toMatchObject({ sorting: [], columnFilters: [], globalFilter: '' });
    expect(onExport).toHaveBeenCalledWith({ format: 'csv', scope: 'all' });
    expect(await csvRows()).toHaveLength(4);
  });

  it('the toolbar export menu exports the selected rows and emits scope "selected"', async () => {
    const { onExport } = renderGrid({ selectionMode: 'multiple', toolbarControls: { export: true } });
    await fireEvent.click(document.querySelector('[data-row-id="b"] [data-col-id="name"]')!);
    await fireEvent.click(screen.getByRole('button', { name: 'Export' }));
    const dialog = screen.getByRole('dialog', { name: 'Export' });
    await fireEvent.click(within(dialog).getByRole('radio', { name: 'Selected rows' }));
    await fireEvent.click(within(dialog).getByRole('button', { name: 'Export' }));
    await waitFor(() => expect(onExport).toHaveBeenCalledWith({ format: 'csv', scope: 'selected' }));
    expect(await csvRows()).toEqual(['Name,Age', 'Bob,40']);
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Export' })).toBeNull());
  });
});
