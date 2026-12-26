import { fireEvent, render, screen, waitFor } from '@testing-library/vue';
import { h, nextTick, ref } from 'vue';
import { describe, expect, test, vi } from 'vitest';
import { DataGrid, type CellEditParams, type DataGridProps, type DataGridRef, type GridColumnDef } from '../../src';

interface Item {
  id: string;
  name: string;
  price: number;
  dept: string;
}

const items: Item[] = [
  { id: 'a', name: 'Ada', price: 10, dept: 'Sales' },
  { id: 'b', name: 'Bob', price: 20, dept: 'Sales' },
  { id: 'c', name: 'Cy', price: 30, dept: 'Sales' },
  { id: 'd', name: 'Di', price: 40, dept: 'Tech' },
];

const columns: GridColumnDef<Item>[] = [
  { accessorKey: 'name', header: 'Name', meta: { editable: true } },
  { accessorKey: 'price', header: 'Price', meta: { dataType: 'number', editable: true } },
  { accessorKey: 'dept', header: 'Department' },
];

function renderGrid(props: Partial<DataGridProps<Item>> = {}) {
  const api = ref<DataGridRef<Item> | null>(null);
  const onCellsEdit = vi.fn<(edits: CellEditParams<Item>[]) => void>();
  render(() =>
    h(DataGrid<Item>, { ref: api, columns, data: items, getRowId: (r: Item) => r.id, height: 400, fillHandle: true, onCellsEdit, ...props } as never),
  );
  return { api, onCellsEdit };
}

const gridEl = () => screen.getByRole('grid');
const cellEl = (rowId: string, colId: string) =>
  document.querySelector<HTMLElement>(`[data-row-id="${rowId}"] [role="gridcell"][data-col-id="${colId}"]`)!;
const focusCell = async (el: HTMLElement) => {
  await fireEvent.mouseDown(el);
  await fireEvent.mouseUp(el);
};
const handle = () => document.querySelector<HTMLElement>('[data-dg-fill-handle]');
const announcer = () => document.querySelector('.dg-sr[role="status"]');
const editsOf = (fn: { mock: { calls: CellEditParams<Item>[][][] } }) =>
  (fn.mock.calls.at(-1)?.[0] ?? []).map((e) => `${e.rowId}.${e.columnId}=${String(e.newValue)}:${e.source}`);
const dragHandleTo = async (target: HTMLElement) => {
  await fireEvent.mouseDown(handle()!, { button: 0 });
  await fireEvent.mouseEnter(target);
  await fireEvent.mouseUp(document);
};
async function flush() {
  await Promise.resolve();
  await Promise.resolve();
  await nextTick();
}

describe('fill handle', () => {
  test('without fillHandle there is no handle', async () => {
    renderGrid({ fillHandle: false });
    await focusCell(cellEl('a', 'name'));
    expect(handle()).toBeNull();
  });

  test('the handle sits in the corner cell of the selection', async () => {
    renderGrid();
    await focusCell(cellEl('a', 'price'));
    expect(cellEl('a', 'price').contains(handle())).toBe(true);
    await fireEvent.keyDown(gridEl(), { key: 'ArrowDown', shiftKey: true });
    expect(cellEl('b', 'price').contains(handle())).toBe(true);
    expect(document.querySelectorAll('[data-dg-fill-handle]')).toHaveLength(1);
  });

  test('dragging the handle down copies the value as one "fill" batch', async () => {
    const { onCellsEdit } = renderGrid();
    await focusCell(cellEl('a', 'name'));
    await dragHandleTo(cellEl('c', 'name'));
    await flush();
    expect(onCellsEdit).toHaveBeenCalledTimes(1);
    expect(editsOf(onCellsEdit)).toEqual(['b.name=Ada:fill', 'c.name=Ada:fill']);
    expect(cellEl('c', 'name')).toHaveTextContent('Ada');
    await waitFor(() => expect(announcer()).toHaveTextContent('Filled 2 cells'));
  });

  test('a two-row block repeats its pattern', async () => {
    const { onCellsEdit } = renderGrid();
    await focusCell(cellEl('a', 'price'));
    await fireEvent.keyDown(gridEl(), { key: 'ArrowDown', shiftKey: true });
    await dragHandleTo(cellEl('d', 'price'));
    await flush();
    expect(editsOf(onCellsEdit)).toEqual(['c.price=10:fill', 'd.price=20:fill']);
  });

  test('while dragging, the cells to fill are outlined', async () => {
    renderGrid();
    await focusCell(cellEl('a', 'name'));
    await fireEvent.mouseDown(handle()!, { button: 0 });
    await fireEvent.mouseEnter(cellEl('c', 'name'));
    expect(cellEl('b', 'name')).toHaveAttribute('data-fill');
    expect(cellEl('c', 'name')).toHaveAttribute('data-fill');
    expect(cellEl('d', 'name')).not.toHaveAttribute('data-fill');
    await fireEvent.keyDown(document, { key: 'Escape' });
    expect(cellEl('b', 'name')).not.toHaveAttribute('data-fill');
  });

  test('Escape during the drag fills nothing', async () => {
    const { onCellsEdit } = renderGrid();
    await focusCell(cellEl('a', 'name'));
    await fireEvent.mouseDown(handle()!, { button: 0 });
    await fireEvent.mouseEnter(cellEl('c', 'name'));
    await fireEvent.keyDown(document, { key: 'Escape' });
    await fireEvent.mouseUp(document);
    await flush();
    expect(onCellsEdit).not.toHaveBeenCalled();
  });

  test('values another column cannot take, and read-only cells, are skipped and announced', async () => {
    const { onCellsEdit } = renderGrid();
    await focusCell(cellEl('a', 'name'));
    await dragHandleTo(cellEl('a', 'dept'));
    await flush();
    expect(onCellsEdit).not.toHaveBeenCalled();
    await waitFor(() => expect(announcer()).toHaveTextContent("2 cells weren't pasted"));
  });

  test('a number copied into a text column goes through as text', async () => {
    const { onCellsEdit } = renderGrid({ columns: [columns[1]!, columns[0]!, columns[2]!] });
    await focusCell(cellEl('a', 'price'));
    await dragHandleTo(cellEl('a', 'name'));
    await flush();
    expect(editsOf(onCellsEdit)).toEqual(['a.name=10:fill']);
  });

  test('the filled area becomes the selection', async () => {
    renderGrid();
    await focusCell(cellEl('a', 'name'));
    await dragHandleTo(cellEl('c', 'name'));
    await flush();
    expect(cellEl('c', 'name')).toHaveAttribute('aria-selected', 'true');
    expect(cellEl('c', 'name').contains(handle())).toBe(true);
  });

  test('one undo reverts the whole fill', async () => {
    const { api, onCellsEdit } = renderGrid();
    await focusCell(cellEl('a', 'name'));
    await dragHandleTo(cellEl('c', 'name'));
    await flush();
    api.value!.undo();
    await flush();
    expect(editsOf(onCellsEdit).sort()).toEqual(['b.name=Bob:undo', 'c.name=Cy:undo']);
    expect(cellEl('c', 'name')).toHaveTextContent('Cy');
  });

  test('Mod+D fills the selection down from its first row', async () => {
    const { onCellsEdit } = renderGrid();
    await focusCell(cellEl('a', 'price'));
    await fireEvent.keyDown(gridEl(), { key: 'ArrowDown', shiftKey: true });
    await fireEvent.keyDown(gridEl(), { key: 'ArrowDown', shiftKey: true });
    await fireEvent.keyDown(gridEl(), { key: 'd', ctrlKey: true });
    await flush();
    expect(editsOf(onCellsEdit)).toEqual(['b.price=10:fill', 'c.price=10:fill']);
  });

  test('Mod+D on one cell copies the cell above', async () => {
    const { onCellsEdit } = renderGrid();
    await focusCell(cellEl('b', 'price'));
    await fireEvent.keyDown(gridEl(), { key: 'd', ctrlKey: true });
    await flush();
    expect(editsOf(onCellsEdit)).toEqual(['b.price=10:fill']);
  });

  test('Mod+D does nothing without fillHandle', async () => {
    const { onCellsEdit } = renderGrid({ fillHandle: false });
    await focusCell(cellEl('b', 'price'));
    await fireEvent.keyDown(gridEl(), { key: 'd', ctrlKey: true });
    await flush();
    expect(onCellsEdit).not.toHaveBeenCalled();
  });

  test('rows hidden by a filter are not filled', async () => {
    const { onCellsEdit } = renderGrid({ initialConfig: { columnFilters: [{ id: 'name', value: { kind: 'text', op: 'notContains', value: 'Bob' } }] } });
    await focusCell(cellEl('a', 'price'));
    await dragHandleTo(cellEl('c', 'price'));
    await flush();
    expect(editsOf(onCellsEdit)).toEqual(['c.price=10:fill']);
  });

  test('group rows are skipped', async () => {
    const { onCellsEdit } = renderGrid({ initialConfig: { grouping: ['dept'] }, showGroupPanel: true, groupDefaultExpanded: -1 });
    await waitFor(() => expect(cellEl('a', 'price')).toBeTruthy());
    await focusCell(cellEl('a', 'price'));
    await dragHandleTo(cellEl('d', 'price'));
    await flush();
    const edits = editsOf(onCellsEdit);
    expect(edits).toContain('d.price=10:fill');
    expect(edits.every((e) => /^[a-d]\./.test(e))).toBe(true);
  });

  test('Mod+D on the first row of a page does not copy from the page before', async () => {
    const { onCellsEdit } = renderGrid({ pagination: true, pageSize: 2 } as Partial<DataGridProps<Item>>);
    await fireEvent.click(screen.getByRole('button', { name: 'Next page' }));
    await waitFor(() => expect(cellEl('c', 'price')).toBeTruthy());
    await focusCell(cellEl('c', 'price'));
    await fireEvent.keyDown(gridEl(), { key: 'd', ctrlKey: true });
    await flush();
    expect(onCellsEdit).not.toHaveBeenCalled();
  });

  test('no handle while a cell is being edited', async () => {
    renderGrid();
    await focusCell(cellEl('a', 'name'));
    await fireEvent.keyDown(gridEl(), { key: 'Enter' });
    expect(handle()).toBeNull();
  });
});

describe('fill handle with tree data', () => {
  interface File {
    path: string[];
    size: number;
  }
  const files: File[] = [
    { path: ['Docs', 'x'], size: 10 },
    { path: ['Docs', 'y'], size: 20 },
  ];
  const fileColumns: GridColumnDef<File>[] = [{ accessorKey: 'size', header: 'Size', meta: { dataType: 'number', editable: true, aggregation: 'sum' } }];

  test('an auto-created parent or an aggregated parent is not a fill source', async () => {
    const onCellsEdit = vi.fn<(edits: CellEditParams<File>[]) => void>();
    render(() =>
      h(DataGrid<File>, {
        columns: fileColumns,
        data: files,
        getRowId: (r: File) => r.path.join('/'),
        treeData: { getDataPath: (r: File) => r.path, defaultExpanded: -1 },
        height: 400,
        fillHandle: true,
        onCellsEdit,
      } as never),
    );
    const parent = await waitFor(() => {
      const row = [...document.querySelectorAll<HTMLElement>('[data-row-id]')].find((r) => r.getAttribute('aria-level') === '1')!;
      expect(row).toBeTruthy();
      return row;
    });
    const cell = parent.querySelector<HTMLElement>('[data-col-id="size"]')!;
    await fireEvent.mouseDown(cell);
    await fireEvent.mouseUp(cell);
    const handleEl = handle();
    if (handleEl) {
      await fireEvent.mouseDown(handleEl, { button: 0 });
      await fireEvent.mouseEnter(document.querySelector<HTMLElement>('[data-row-id="Docs/y"] [data-col-id="size"]')!);
      await fireEvent.mouseUp(document);
    }
    await flush();
    expect(onCellsEdit).not.toHaveBeenCalled();
  });
});

describe("fillHandle 'series'", () => {
  const rows = [
    { id: 'a', name: 'Ada', price: 10, qty: 1, dept: 'Sales', due: '2026-01-31' },
    { id: 'b', name: 'Bob', price: 20, qty: 3, dept: 'Sales', due: '2026-02-28' },
    { id: 'c', name: 'Cy', price: 0, qty: 0, dept: 'Sales', due: '' },
    { id: 'd', name: 'Di', price: 0, qty: 0, dept: 'Tech', due: '' },
  ];
  const cols = [
    columns[0]!,
    columns[1]!,
    { accessorKey: 'qty', header: 'Quantity', meta: { dataType: 'number', editable: true } },
    { accessorKey: 'due', header: 'Due', meta: { dataType: 'date', editable: true } },
    columns[2]!,
  ] as GridColumnDef<Item>[];
  const series = (props: Partial<DataGridProps<Item>> = {}) => renderGrid({ data: rows, columns: cols, fillHandle: 'series', ...props });
  // A grouped grid has the role treegrid.
  const root = () => document.querySelector<HTMLElement>('[role="grid"], [role="treegrid"]')!;
  /** Selects from one cell with Shift+arrow, then drags the handle. */
  const fillFrom = async (row: string, column: string, arrow: string | null, to: HTMLElement) => {
    await focusCell(cellEl(row, column));
    if (arrow) await fireEvent.keyDown(root(), { key: arrow, shiftKey: true });
    await dragHandleTo(to);
    await flush();
  };

  test('numbers go on with their step', async () => {
    const { onCellsEdit } = series();
    await fillFrom('a', 'price', 'ArrowDown', cellEl('d', 'price'));
    expect(onCellsEdit).toHaveBeenCalledTimes(1);
    expect(editsOf(onCellsEdit)).toEqual(['c.price=30:fill', 'd.price=40:fill']);
  });

  test('dates go on too, by month ends here', async () => {
    const { onCellsEdit } = series();
    await fillFrom('a', 'due', 'ArrowDown', cellEl('d', 'due'));
    expect(editsOf(onCellsEdit)).toEqual(['c.due=2026-03-31:fill', 'd.due=2026-04-30:fill']);
  });

  test('one cell, and text, are copied', async () => {
    const { onCellsEdit } = series();
    await fillFrom('b', 'price', null, cellEl('c', 'price'));
    expect(editsOf(onCellsEdit)).toEqual(['c.price=20:fill']);
    await fillFrom('a', 'name', 'ArrowDown', cellEl('d', 'name'));
    expect(editsOf(onCellsEdit)).toEqual(['c.name=Ada:fill', 'd.name=Bob:fill']);
  });

  test('sideways, a row goes on into the next column', async () => {
    const { onCellsEdit } = series({ columns: [cols[1]!, cols[2]!, { accessorKey: 'dept', header: 'Department', meta: { editable: true } }] });
    await fillFrom('b', 'price', 'ArrowRight', cellEl('b', 'dept'));
    expect(editsOf(onCellsEdit)).toEqual(['b.dept=-14:fill']);
  });

  test('a value the column refuses is skipped, and the series goes on after it', async () => {
    const { onCellsEdit } = series({
      columns: [{ accessorKey: 'price', header: 'Price', meta: { dataType: 'number', editable: true, validate: (v) => (v === 30 ? 'No' : null) } }],
    });
    await fillFrom('a', 'price', 'ArrowDown', cellEl('d', 'price'));
    expect(editsOf(onCellsEdit)).toEqual(['d.price=40:fill']);
  });

  test('group rows in between are not counted', async () => {
    const { onCellsEdit } = series({ initialConfig: { grouping: ['dept'] }, showGroupPanel: true, groupDefaultExpanded: -1 });
    await waitFor(() => expect(cellEl('a', 'price')).toBeTruthy());
    await fillFrom('a', 'price', 'ArrowDown', cellEl('d', 'price'));
    expect(editsOf(onCellsEdit)).toEqual(['c.price=30:fill', 'd.price=40:fill']);
  });

  test('Mod+D still copies', async () => {
    const { onCellsEdit } = series();
    await focusCell(cellEl('b', 'price'));
    fireEvent.keyDown(root(), { key: 'ArrowDown', shiftKey: true });
    fireEvent.keyDown(root(), { key: 'd', ctrlKey: true });
    await flush();
    expect(editsOf(onCellsEdit)).toEqual(['c.price=20:fill']);
  });

  // Vue: with a text value allowed too, the attribute alone must still mean true, not ''.
  test('the bare fill-handle attribute turns the handle on, and it copies', async () => {
    const { onCellsEdit } = renderGrid({ data: rows, columns: cols, fillHandle: '' as never });
    await fillFrom('a', 'price', 'ArrowDown', cellEl('d', 'price'));
    expect(editsOf(onCellsEdit)).toEqual(['c.price=10:fill', 'd.price=20:fill']);
  });
});
