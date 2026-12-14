import { fireEvent, render, screen, waitFor, within } from '@testing-library/vue';
import { h, nextTick, ref } from 'vue';
import { describe, expect, test, vi } from 'vitest';
import { DataGrid, type CellEditParams, type DataGridProps, type DataGridRef, type GridColumnDef } from '../../src';

interface Item {
  id: string;
  name: string;
  price: number;
  active: boolean;
  sku: string;
}

const items: Item[] = [
  { id: 'a', name: 'Ada', price: 10, active: true, sku: 'A1' },
  { id: 'b', name: 'Bob', price: 20, active: false, sku: 'B1' },
];

const columns: GridColumnDef<Item>[] = [
  { accessorKey: 'name', header: 'Name', meta: { editable: true, validate: (v) => (v ? null : 'Name is required') } },
  { accessorKey: 'price', header: 'Price', meta: { dataType: 'number', editable: true } },
  { accessorKey: 'active', header: 'Active', meta: { dataType: 'boolean', editable: true, editor: 'checkbox' } },
  { accessorKey: 'sku', header: 'SKU' },
];

function renderGrid(props: Partial<DataGridProps<Item>> = {}) {
  const api = ref<DataGridRef<Item> | null>(null);
  const onCellsEdit = vi.fn<(edits: CellEditParams<Item>[]) => void>();
  render(() =>
    h(DataGrid<Item>, {
      ref: api,
      columns,
      data: items,
      getRowId: (r: Item) => r.id,
      height: 400,
      editMode: 'row',
      onCellsEdit,
      ...props,
    } as never),
  );
  return { api, onCellsEdit };
}

const gridEl = () => screen.getByRole('grid');
const rowEl = (id: string) => document.querySelector<HTMLElement>(`[data-row-id="${id}"]`)!;
const cellEl = (rowId: string, colId: string) =>
  document.querySelector<HTMLElement>(`[data-row-id="${rowId}"] [role="gridcell"][data-col-id="${colId}"]`)!;
const focusCell = async (el: HTMLElement) => {
  await fireEvent.mouseDown(el);
  await fireEvent.mouseUp(el);
};
const editors = (rowId: string) => within(rowEl(rowId)).queryAllByRole('textbox');
const editsOf = (fn: { mock: { calls: CellEditParams<Item>[][][] } }) =>
  (fn.mock.calls.at(-1)?.[0] ?? []).map((e) => `${e.rowId}.${e.columnId}=${String(e.newValue)}:${e.source}`);

async function startRow(rowId: string, colId = 'name') {
  await focusCell(cellEl(rowId, colId));
  await fireEvent.keyDown(gridEl(), { key: 'F2' });
  await waitFor(() => expect(editors(rowId).length).toBeGreaterThan(0));
}

async function flush() {
  await Promise.resolve();
  await Promise.resolve();
  await nextTick();
}

describe('row editing', () => {
  test('starting an edit opens editors on every editable cell of the row', async () => {
    renderGrid();
    await startRow('a');
    expect(within(rowEl('a')).getByRole('textbox', { name: 'Edit Name' })).toHaveValue('Ada');
    expect(within(rowEl('a')).getByRole('textbox', { name: 'Edit Price' })).toHaveValue('10');
    expect(within(rowEl('a')).getByRole('checkbox', { name: 'Edit Active' })).toBeChecked();
    expect(within(cellEl('a', 'sku')).queryByRole('textbox')).toBeNull();
    await waitFor(() => expect(within(rowEl('a')).getByRole('textbox', { name: 'Edit Name' })).toHaveFocus());
  });

  test("Tab moves between the row's editors without saving and stops at the ends", async () => {
    const { onCellsEdit } = renderGrid();
    await startRow('a');
    const name = within(rowEl('a')).getByRole('textbox', { name: 'Edit Name' });
    await fireEvent.update(name, 'Ann');
    await fireEvent.keyDown(name, { key: 'Tab' });
    await waitFor(() => expect(within(rowEl('a')).getByRole('textbox', { name: 'Edit Price' })).toHaveFocus());
    expect(onCellsEdit).not.toHaveBeenCalled();
    const price = within(rowEl('a')).getByRole('textbox', { name: 'Edit Price' });
    // Price is the last text editor (Active is a checkbox): Tab stays put.
    await fireEvent.keyDown(price, { key: 'Tab' });
    await flush();
    expect(price).toHaveFocus();
    await fireEvent.keyDown(price, { key: 'Tab', shiftKey: true });
    await waitFor(() => expect(within(rowEl('a')).getByRole('textbox', { name: 'Edit Name' })).toHaveValue('Ann'));
    await waitFor(() => expect(within(rowEl('a')).getByRole('textbox', { name: 'Edit Name' })).toHaveFocus());
    expect(onCellsEdit).not.toHaveBeenCalled();
  });

  test('Enter saves changed cells as one batch with source "row" and moves down', async () => {
    const { onCellsEdit } = renderGrid();
    await startRow('a');
    const name = within(rowEl('a')).getByRole('textbox', { name: 'Edit Name' });
    await fireEvent.update(name, 'Ann');
    await fireEvent.update(within(rowEl('a')).getByRole('textbox', { name: 'Edit Price' }), '12');
    await fireEvent.keyDown(name, { key: 'Enter' });
    await flush();
    expect(onCellsEdit).toHaveBeenCalledTimes(1);
    expect(editsOf(onCellsEdit)).toEqual(['a.name=Ann:row', 'a.price=12:row']);
    expect(editors('a')).toHaveLength(0);
    expect(cellEl('a', 'name')).toHaveTextContent('Ann');
    await waitFor(() => expect(cellEl('b', 'name')).toHaveFocus());
  });

  test('Escape discards every draft in the row', async () => {
    const { onCellsEdit } = renderGrid();
    await startRow('a');
    const name = within(rowEl('a')).getByRole('textbox', { name: 'Edit Name' });
    await fireEvent.update(name, 'Ann');
    await fireEvent.update(within(rowEl('a')).getByRole('textbox', { name: 'Edit Price' }), '12');
    await fireEvent.keyDown(name, { key: 'Escape' });
    await flush();
    expect(editors('a')).toHaveLength(0);
    expect(onCellsEdit).not.toHaveBeenCalled();
    expect(cellEl('a', 'name')).toHaveTextContent('Ada');
    expect(cellEl('a', 'price')).toHaveTextContent('10');
  });

  test('an invalid cell keeps the row open and focuses the first invalid editor', async () => {
    const { onCellsEdit } = renderGrid();
    await startRow('a', 'price');
    await fireEvent.update(within(rowEl('a')).getByRole('textbox', { name: 'Edit Name' }), '');
    const price = within(rowEl('a')).getByRole('textbox', { name: 'Edit Price' });
    await fireEvent.update(price, '15');
    await fireEvent.keyDown(price, { key: 'Enter' });
    await flush();
    expect(onCellsEdit).not.toHaveBeenCalled();
    const name = within(rowEl('a')).getByRole('textbox', { name: 'Edit Name' });
    expect(name).toHaveAttribute('aria-invalid', 'true');
    await waitFor(() => expect(name).toHaveFocus());
  });

  test('moving focus to another row saves the row', async () => {
    const { onCellsEdit } = renderGrid();
    await startRow('a');
    const name = within(rowEl('a')).getByRole('textbox', { name: 'Edit Name' });
    await fireEvent.update(name, 'Ann');
    // @testing-library/react's blur also fires focusout (React's onBlur); Vue's doesn't, so fire it directly.
    await fireEvent.focusOut(name, { relatedTarget: cellEl('b', 'sku') });
    await flush();
    expect(editsOf(onCellsEdit)).toEqual(['a.name=Ann:row']);
    expect(editors('a')).toHaveLength(0);
  });

  test('a checkbox toggles inside the draft and saves with the row', async () => {
    const { onCellsEdit } = renderGrid();
    await startRow('a');
    await fireEvent.click(within(rowEl('a')).getByRole('checkbox', { name: 'Edit Active' }));
    expect(onCellsEdit).not.toHaveBeenCalled();
    expect(within(rowEl('a')).getByRole('checkbox', { name: 'Edit Active' })).not.toBeChecked();
    await fireEvent.keyDown(within(rowEl('a')).getByRole('textbox', { name: 'Edit Name' }), { key: 'Enter' });
    await flush();
    expect(editsOf(onCellsEdit)).toEqual(['a.active=false:row']);
  });

  test('a saved row is one undo step', async () => {
    const { api } = renderGrid();
    await startRow('a');
    await fireEvent.update(within(rowEl('a')).getByRole('textbox', { name: 'Edit Name' }), 'Ann');
    await fireEvent.update(within(rowEl('a')).getByRole('textbox', { name: 'Edit Price' }), '12');
    await fireEvent.keyDown(within(rowEl('a')).getByRole('textbox', { name: 'Edit Name' }), { key: 'Enter' });
    await flush();
    api.value?.undo();
    await flush();
    expect(cellEl('a', 'name')).toHaveTextContent('Ada');
    expect(cellEl('a', 'price')).toHaveTextContent('10');
  });
});

describe('row editing: validation (0.6)', () => {
  const strict: GridColumnDef<Item>[] = [
    { accessorKey: 'name', header: 'Name', meta: { editable: true, validate: (v) => (v ? null : 'Name is required') } },
    { accessorKey: 'price', header: 'Price', meta: { dataType: 'number', editable: true, validate: (v) => (Number(v) > 0 ? null : 'Price must be positive') } },
    { accessorKey: 'sku', header: 'SKU', meta: { editable: true, validate: (v) => (String(v).length === 3 ? null : 'SKU has 3 characters') } },
  ];

  test('every invalid cell is marked, and the first one gets focus', async () => {
    const { onCellsEdit } = renderGrid({ columns: strict });
    await startRow('a', 'sku');
    await fireEvent.update(within(rowEl('a')).getByRole('textbox', { name: 'Edit Name' }), '');
    await fireEvent.update(within(rowEl('a')).getByRole('textbox', { name: 'Edit Price' }), '-1');
    const sku = within(rowEl('a')).getByRole('textbox', { name: 'Edit SKU' });
    await fireEvent.update(sku, 'ABC');
    await fireEvent.keyDown(sku, { key: 'Enter' });
    await flush();
    expect(onCellsEdit).not.toHaveBeenCalled();
    expect(within(rowEl('a')).getByRole('textbox', { name: 'Edit Name' })).toHaveAttribute('aria-invalid', 'true');
    expect(within(rowEl('a')).getByRole('textbox', { name: 'Edit Price' })).toHaveAttribute('aria-invalid', 'true');
    expect(within(rowEl('a')).getByRole('textbox', { name: 'Edit SKU' })).not.toHaveAttribute('aria-invalid');
    await waitFor(() => expect(within(rowEl('a')).getByRole('textbox', { name: 'Edit Name' })).toHaveFocus());
  });

  test('a cell the user did not change is not validated, so old data cannot block the save', async () => {
    // 'A1' fails the SKU rule, but the user only edits the name.
    const { onCellsEdit } = renderGrid({ columns: strict });
    await startRow('a');
    const name = within(rowEl('a')).getByRole('textbox', { name: 'Edit Name' });
    await fireEvent.update(name, 'Ada L');
    await fireEvent.keyDown(name, { key: 'Enter' });
    await flush();
    expect(editsOf(onCellsEdit)).toEqual(['a.name=Ada L:row']);
  });
});

describe('row editing: saving state (0.6)', () => {
  test('the row is aria-busy while its edits save', async () => {
    let finish: () => void = () => undefined;
    const onCellsEdit = vi.fn(() => new Promise<void>((r) => (finish = r)));
    renderGrid({ onCellsEdit });
    await startRow('a');
    const name = within(rowEl('a')).getByRole('textbox', { name: 'Edit Name' });
    await fireEvent.update(name, 'Ada L');
    await fireEvent.keyDown(name, { key: 'Enter' });
    await waitFor(() => expect(rowEl('a')).toHaveAttribute('aria-busy', 'true'));
    expect(rowEl('b')).not.toHaveAttribute('aria-busy');
    finish();
    await flush();
    await waitFor(() => expect(rowEl('a')).not.toHaveAttribute('aria-busy'));
  });
});
