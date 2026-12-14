import { fireEvent, render, screen, waitFor } from '@testing-library/vue';
import { defineComponent, h, nextTick, ref, shallowRef } from 'vue';
import { describe, expect, test, vi } from 'vitest';
import { DataGrid, type CellEditParams, type DataGridProps, type DataGridRef, type GridColumnDef } from '../../src';
import type { EditingInternal } from '../../src/features/editing/useCellEditing';
import { useDataGrid } from '../../src/core/useDataGrid';
import { act, renderHook } from '../renderHook';

interface Item {
  id: string;
  name: string;
  price: number;
}

const items: Item[] = [
  { id: 'a', name: 'Ada', price: 10 },
  { id: 'b', name: 'Bob', price: 20 },
];

const columns: GridColumnDef<Item>[] = [
  { accessorKey: 'name', header: 'Name', meta: { editable: true } },
  { accessorKey: 'price', header: 'Price', meta: { dataType: 'number', editable: true } },
];

function renderGrid(props: Partial<DataGridProps<Item>> = {}) {
  const api = ref<DataGridRef<Item> | null>(null);
  render(() => h(DataGrid<Item>, { ref: api, columns, data: items, getRowId: (r: Item) => r.id, height: 400, ...props } as never));
  return api;
}

const cellEl = (rowId: string, colId: string) =>
  document.querySelector<HTMLElement>(`[data-row-id="${rowId}"] [role="gridcell"][data-col-id="${colId}"]`)!;

async function editCell(rowId: string, colId: string, text: string) {
  const el = cellEl(rowId, colId);
  await fireEvent.mouseDown(el);
  await fireEvent.mouseUp(el);
  await fireEvent.keyDown(screen.getByRole('grid'), { key: 'Enter' });
  const input = await screen.findByRole('textbox', { name: /^Edit/ });
  await fireEvent.update(input, text);
  await fireEvent.keyDown(input, { key: 'Enter' });
  await waitFor(() => expect(screen.queryByRole('textbox', { name: /^Edit/ })).not.toBeInTheDocument());
}

const undoKey = () => fireEvent.keyDown(screen.getByRole('grid'), { key: 'z', ctrlKey: true });

// React wraps this in `act`; Vue re-renders on the next tick.
async function flush() {
  await Promise.resolve();
  await Promise.resolve();
  await nextTick();
}

describe('undo and redo of edits', () => {
  test('Mod+Z undoes an edit through onCellEdit with source "undo"', async () => {
    const onCellEdit = vi.fn();
    renderGrid({ onCellEdit });
    await editCell('a', 'name', 'Ada L.');
    await undoKey();
    await flush();
    expect(onCellEdit).toHaveBeenLastCalledWith(expect.objectContaining({ rowId: 'a', columnId: 'name', oldValue: 'Ada L.', newValue: 'Ada', source: 'undo' }));
    expect(cellEl('a', 'name')).toHaveTextContent('Ada');
  });

  test('redo re-applies it with source "redo"', async () => {
    const onCellEdit = vi.fn();
    const api = renderGrid({ onCellEdit });
    await editCell('a', 'name', 'Ada L.');
    api.value?.undo();
    await flush();
    api.value?.redo();
    await flush();
    expect(onCellEdit).toHaveBeenLastCalledWith(expect.objectContaining({ oldValue: 'Ada', newValue: 'Ada L.', source: 'redo' }));
    expect(cellEl('a', 'name')).toHaveTextContent('Ada L.');
  });

  test('undo alternates correctly between an edit and a column resize', async () => {
    const onCellEdit = vi.fn();
    const api = renderGrid({ onCellEdit });
    await editCell('a', 'name', 'First');
    api.value?.setConfig({ columnSizing: { price: 222 } });
    await nextTick();
    await editCell('b', 'name', 'Second');
    api.value?.undo();
    await flush();
    expect(cellEl('b', 'name')).toHaveTextContent('Bob');
    expect(api.value?.getConfig().columnSizing.price).toBe(222);
    api.value?.undo();
    await flush();
    expect(api.value?.getConfig().columnSizing.price).not.toBe(222);
    expect(cellEl('a', 'name')).toHaveTextContent('First');
    api.value?.undo();
    await flush();
    expect(cellEl('a', 'name')).toHaveTextContent('Ada');
    api.value?.redo();
    await flush();
    expect(cellEl('a', 'name')).toHaveTextContent('First');
    api.value?.redo();
    await flush();
    expect(api.value?.getConfig().columnSizing.price).toBe(222);
  });

  test('a failed save leaves no undo step', async () => {
    const onCellEdit = vi.fn((p: CellEditParams<Item>) => (p.newValue === 'Bad' ? Promise.reject(new Error('no')) : undefined));
    const api = renderGrid({ onCellEdit });
    await editCell('a', 'name', 'Good');
    await editCell('b', 'name', 'Bad');
    await flush();
    api.value?.undo();
    await flush();
    // The failed edit is skipped: undo reverts the successful one.
    expect(onCellEdit).toHaveBeenLastCalledWith(expect.objectContaining({ rowId: 'a', newValue: 'Ada', source: 'undo' }));
  });

  test('a batch with one failed cell undoes only the cells that saved', async () => {
    const onCellEdit = vi.fn((p: CellEditParams<Item>) => (p.rowId === 'b' && p.source !== 'undo' ? Promise.reject(new Error('no')) : undefined));
    const hook = renderHook(() => useDataGrid<Item>({ columns, data: items, getRowId: (r) => r.id, onCellEdit }));
    const editing = () => hook.result.current.editing as EditingInternal<Item>;
    const batch: CellEditParams<Item>[] = [
      { row: items[0] as Item, rowId: 'a', columnId: 'price', oldValue: 10, newValue: 11, source: 'paste' },
      { row: items[1] as Item, rowId: 'b', columnId: 'price', oldValue: 20, newValue: 21, source: 'paste' },
    ];
    await act(async () => {
      await editing().applyBatch(batch, true);
    });
    onCellEdit.mockClear();
    act(() => editing().undo());
    await flush();
    expect(onCellEdit).toHaveBeenCalledTimes(1);
    expect(onCellEdit).toHaveBeenCalledWith(expect.objectContaining({ rowId: 'a', columnId: 'price', newValue: 10, source: 'undo' }));
  });

  test('a failed undo save puts the step back', async () => {
    let failUndo = true;
    const onCellEdit = vi.fn((p: CellEditParams<Item>) => (p.source === 'undo' && failUndo ? Promise.reject(new Error('no')) : undefined));
    const api = renderGrid({ onCellEdit });
    await editCell('a', 'name', 'Changed');
    api.value?.undo();
    await flush();
    expect(cellEl('a', 'name')).toHaveTextContent('Changed');
    failUndo = false;
    api.value?.undo();
    await flush();
    expect(cellEl('a', 'name')).toHaveTextContent('Ada');
  });

  test('a new edit clears redo', async () => {
    const onCellEdit = vi.fn();
    const api = renderGrid({ onCellEdit });
    await editCell('a', 'name', 'One');
    api.value?.undo();
    await flush();
    await editCell('b', 'name', 'Two');
    onCellEdit.mockClear();
    api.value?.redo();
    await flush();
    expect(onCellEdit).not.toHaveBeenCalled();
    expect(cellEl('a', 'name')).toHaveTextContent('Ada');
  });
});


describe('undo and redo: gone rows and partial failures (0.6)', () => {
  test('undo skips a step whose rows are gone and undoes the one before, in one press', async () => {
    const onCellEdit = vi.fn();
    const api = ref<DataGridRef<Item> | null>(null);
    const data = shallowRef<Item[]>(items);
    const Host = defineComponent(() => () =>
      h(DataGrid<Item>, { ref: api, columns, data: data.value, getRowId: (r: Item) => r.id, height: 400, onCellEdit } as never),
    );
    render(Host);
    await editCell('a', 'name', 'Ada L.');
    await editCell('b', 'name', 'Bob L.');
    data.value = [items[0]!];
    await nextTick();
    api.value?.undo();
    await flush();
    expect(cellEl('a', 'name')).toHaveTextContent('Ada');
    expect(onCellEdit).toHaveBeenLastCalledWith(expect.objectContaining({ rowId: 'a', newValue: 'Ada', source: 'undo' }));
  });

  test('a partly failed undo puts back only the cells that failed', async () => {
    let failName = true;
    const onCellEdit = vi.fn((p: CellEditParams<Item>) => (p.source === 'undo' && p.columnId === 'name' && failName ? Promise.reject(new Error('no')) : undefined));
    const api = renderGrid({ onCellEdit, editMode: 'row' });
    const name = cellEl('a', 'name');
    await fireEvent.mouseDown(name);
    await fireEvent.mouseUp(name);
    await fireEvent.keyDown(screen.getByRole('grid'), { key: 'F2' });
    await fireEvent.update(await screen.findByRole('textbox', { name: 'Edit Name' }), 'Changed');
    const price = screen.getByRole('textbox', { name: 'Edit Price' });
    await fireEvent.update(price, '11');
    await fireEvent.keyDown(price, { key: 'Enter' });
    await flush();
    api.value?.undo();
    await flush();
    expect(cellEl('a', 'price')).toHaveTextContent('10');
    expect(cellEl('a', 'name')).toHaveTextContent('Changed');
    failName = false;
    onCellEdit.mockClear();
    api.value?.undo();
    await flush();
    expect(onCellEdit.mock.calls.map(([p]) => p.columnId)).toEqual(['name']);
    expect(cellEl('a', 'name')).toHaveTextContent('Ada');
  });
});

describe('ref.canUndo (0.6)', () => {
  test('is current right after undo and redo, before the grid re-renders', async () => {
    const api = renderGrid();
    await editCell('a', 'name', 'Ada L.');
    let afterUndo: boolean | undefined;
    let afterRedo: boolean | undefined;
    act(() => {
      api.value!.undo();
      afterUndo = api.value!.canUndo();
      api.value!.redo();
      afterRedo = api.value!.canRedo();
    });
    expect(afterUndo).toBe(false);
    expect(afterRedo).toBe(false);
  });
});

describe('a failed redo after a newer edit (1.0)', () => {
  test('does not come back: the newer edit cleared redo', async () => {
    let rejectRedo: (e: Error) => void = () => undefined;
    const onCellEdit = vi.fn((p: CellEditParams<Item>) => (p.source === 'redo' ? new Promise<void>((_, rej) => (rejectRedo = rej)) : undefined));
    const api = renderGrid({ onCellEdit });
    await editCell('a', 'name', 'Ada L.');
    api.value!.undo();
    await flush();
    api.value!.redo();
    await flush();
    await editCell('b', 'name', 'Bob L.');
    await act(async () => rejectRedo(new Error('no')));
    await flush();
    expect(api.value!.canRedo()).toBe(false);
  });
});
