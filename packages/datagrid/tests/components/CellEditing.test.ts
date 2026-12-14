import { fireEvent, render, screen, waitFor } from '@testing-library/vue';
import { defineComponent, h, nextTick, ref } from 'vue';
import { describe, expect, test, vi } from 'vitest';
import { act } from '../renderHook';
import { DataGrid, useDataGrid, type CellEditorProps, type DataGridInstance, type DataGridProps, type DataGridRef, type GridColumnDef } from '../../src';

interface Item {
  id: string;
  sku: string;
  name: string;
  price: number;
  status: string;
  active: boolean;
  due: string | Date;
}

const items: Item[] = [
  { id: 'a', sku: 'A-1', name: 'Ada', price: 10, status: 'open', active: true, due: '2026-01-02' },
  { id: 'b', sku: 'B-1', name: 'Bob', price: 20, status: 'done', active: false, due: '2026-02-03' },
  { id: 'c', sku: 'C-1', name: 'Cy', price: 30, status: 'open', active: true, due: '2026-03-04' },
];

const columns: GridColumnDef<Item>[] = [
  { accessorKey: 'sku', header: 'SKU' },
  { accessorKey: 'name', header: 'Name', meta: { editable: true } },
  { accessorKey: 'price', header: 'Price', meta: { dataType: 'number', editable: true } },
  {
    accessorKey: 'status',
    header: 'Status',
    meta: { editable: true, editor: 'select', editorOptions: [{ label: 'Open', value: 'open' }, { label: 'Done', value: 'done' }] },
  },
  { accessorKey: 'active', header: 'Active', meta: { dataType: 'boolean', editable: true } },
  { accessorKey: 'due', header: 'Due', meta: { dataType: 'date', editable: true } },
];

// Emits (onSelectionChange, …) are passed as `onX` listeners next to the props.
type Props = Partial<DataGridProps<Item>> & Record<string, unknown>;

function renderGrid(props: Props = {}) {
  const api = ref<DataGridRef<Item> | null>(null);
  const utils = render(() =>
    h(DataGrid<Item>, { ref: api, columns, data: items, getRowId: (r: Item) => r.id, height: 400, ...props } as never),
  );
  return { ref: api, ...utils };
}

const cellEl = (rowId: string, colId: string) =>
  document.querySelector<HTMLElement>(`[data-row-id="${rowId}"] [role="gridcell"][data-col-id="${colId}"]`)!;
const grid = () => screen.getByRole('grid');
async function focus(rowId: string, colId: string) {
  const el = cellEl(rowId, colId);
  await fireEvent.mouseDown(el);
  await fireEvent.mouseUp(el);
  return el;
}
const key = (k: string, init: Partial<KeyboardEventInit> = {}) => fireEvent.keyDown(grid(), { key: k, ...init });
const announcer = () => document.querySelector('.dg-sr[role="status"]');

describe('cell editing', () => {
  test('Enter opens a text editor named "Edit Name" with the current value', async () => {
    renderGrid();
    await focus('a', 'name');
    await key('Enter');
    const input = await screen.findByRole('textbox', { name: 'Edit Name' });
    expect(input).toHaveValue('Ada');
    await waitFor(() => expect(input).toHaveFocus());
  });

  test('F2 and double-click open the editor; non-editable cells ignore them', async () => {
    renderGrid();
    await focus('a', 'sku');
    await key('F2');
    await fireEvent.dblClick(cellEl('a', 'sku'));
    expect(screen.queryByRole('textbox', { name: /^Edit/ })).not.toBeInTheDocument();
    await focus('a', 'name');
    await key('F2');
    expect(await screen.findByRole('textbox', { name: 'Edit Name' })).toBeInTheDocument();
    await fireEvent.keyDown(screen.getByRole('textbox', { name: 'Edit Name' }), { key: 'Escape' });
    await fireEvent.dblClick(cellEl('b', 'price'));
    expect(await screen.findByRole('textbox', { name: 'Edit Price' })).toHaveValue('20');
  });

  test('typing a character opens the editor with that character', async () => {
    renderGrid();
    const el = await focus('a', 'name');
    await fireEvent.keyDown(el, { key: 'Z' });
    expect(await screen.findByRole('textbox', { name: 'Edit Name' })).toHaveValue('Z');
  });

  test('Backspace opens the editor empty', async () => {
    renderGrid();
    await focus('a', 'name');
    await key('Backspace');
    expect(await screen.findByRole('textbox', { name: 'Edit Name' })).toHaveValue('');
  });

  test('Enter commits and moves down; Shift+Enter moves up', async () => {
    const onCellEdit = vi.fn();
    renderGrid({ onCellEdit });
    await focus('a', 'name');
    await key('Enter');
    const input = await screen.findByRole('textbox', { name: 'Edit Name' });
    await fireEvent.update(input, 'Ada L.');
    await fireEvent.keyDown(input, { key: 'Enter' });
    expect(onCellEdit).toHaveBeenCalledWith(expect.objectContaining({ rowId: 'a', columnId: 'name', newValue: 'Ada L.', source: 'editor' }));
    expect(cellEl('a', 'name')).toHaveTextContent('Ada L.');
    await waitFor(() => expect(cellEl('b', 'name')).toHaveFocus());
    await key('Enter');
    const second = await screen.findByRole('textbox', { name: 'Edit Name' });
    await fireEvent.keyDown(second, { key: 'Enter', shiftKey: true });
    await waitFor(() => expect(cellEl('a', 'name')).toHaveFocus());
  });

  test('Tab commits and opens the next editable cell, wrapping to the next row', async () => {
    const onCellEdit = vi.fn();
    renderGrid({ onCellEdit });
    await focus('a', 'due');
    await key('Enter');
    const date = await screen.findByLabelText('Edit Due');
    await fireEvent.update(date, '2026-05-06');
    await fireEvent.keyDown(date, { key: 'Tab' });
    expect(onCellEdit).toHaveBeenCalledWith(expect.objectContaining({ rowId: 'a', columnId: 'due', newValue: '2026-05-06' }));
    // The next editable (non-checkbox) cell is the first one of row b.
    const next = await screen.findByRole('textbox', { name: 'Edit Name' });
    expect(next.closest('[data-row-id]')).toHaveAttribute('data-row-id', 'b');
    await fireEvent.keyDown(next, { key: 'Tab', shiftKey: true });
    expect(await screen.findByLabelText('Edit Due')).toBeInTheDocument();
  });

  test('Escape cancels and keeps the old value', async () => {
    const onCellEdit = vi.fn();
    renderGrid({ onCellEdit });
    await focus('a', 'name');
    await key('Enter');
    const input = await screen.findByRole('textbox', { name: 'Edit Name' });
    await fireEvent.update(input, 'Nope');
    await fireEvent.keyDown(input, { key: 'Escape' });
    expect(screen.queryByRole('textbox', { name: 'Edit Name' })).not.toBeInTheDocument();
    expect(cellEl('a', 'name')).toHaveTextContent('Ada');
    expect(onCellEdit).not.toHaveBeenCalled();
    await waitFor(() => expect(cellEl('a', 'name')).toHaveFocus());
  });

  test('blur commits', async () => {
    const onCellEdit = vi.fn();
    renderGrid({ onCellEdit });
    await focus('a', 'name');
    await key('Enter');
    const input = await screen.findByRole('textbox', { name: 'Edit Name' });
    await fireEvent.update(input, 'Blurred');
    // React's onBlur is a bubbling focusout (React Testing Library's blur fires it too); Vue's blur doesn't.
    await fireEvent.focusOut(input, { relatedTarget: document.body });
    expect(onCellEdit).toHaveBeenCalledWith(expect.objectContaining({ newValue: 'Blurred' }));
  });

  test('the number editor shows the locale decimal and rejects text with an invalid value error', async () => {
    const onCellEdit = vi.fn();
    const decimal: Item[] = items.map((i) => (i.id === 'a' ? { ...i, price: 10.5 } : i));
    renderGrid({ onCellEdit, data: decimal, locale: { code: 'de' } });
    await focus('a', 'price');
    await key('Enter');
    const input = await screen.findByRole('textbox', { name: 'Edit Price' });
    expect(input).toHaveValue('10,5');
    await fireEvent.update(input, 'abc');
    await fireEvent.keyDown(input, { key: 'Enter' });
    expect(onCellEdit).not.toHaveBeenCalled();
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription('Invalid value');
    await fireEvent.update(input, '12,25');
    await fireEvent.keyDown(input, { key: 'Enter' });
    expect(onCellEdit).toHaveBeenCalledWith(expect.objectContaining({ newValue: 12.25 }));
  });

  test('the date editor keeps Date values as Date', async () => {
    const onCellEdit = vi.fn();
    const dated: Item[] = items.map((i) => ({ ...i, due: new Date(2026, 0, 2) }));
    renderGrid({ onCellEdit, data: dated });
    await focus('a', 'due');
    await key('Enter');
    const input = await screen.findByLabelText('Edit Due');
    expect(input).toHaveValue('2026-01-02');
    await fireEvent.update(input, '2026-07-08');
    await fireEvent.keyDown(input, { key: 'Enter' });
    const value = onCellEdit.mock.calls[0]?.[0].newValue as Date;
    expect(value).toBeInstanceOf(Date);
    expect([value.getFullYear(), value.getMonth(), value.getDate()]).toEqual([2026, 6, 8]);
  });

  test('the select editor commits the chosen option value', async () => {
    const onCellEdit = vi.fn();
    renderGrid({ onCellEdit });
    await focus('a', 'status');
    await key('Enter');
    const select = await screen.findByRole('combobox', { name: 'Edit Status' });
    await fireEvent.update(select, '1');
    expect(onCellEdit).toHaveBeenCalledWith(expect.objectContaining({ columnId: 'status', oldValue: 'open', newValue: 'done' }));
    expect(screen.queryByRole('combobox', { name: 'Edit Status' })).not.toBeInTheDocument();
  });

  test('Space and click toggle a checkbox cell; Space elsewhere still toggles row selection', async () => {
    const onCellEdit = vi.fn();
    const onSelectionChange = vi.fn();
    renderGrid({ onCellEdit, onSelectionChange, selectionMode: 'multiple', checkboxSelection: false });
    await focus('a', 'active');
    await key(' ');
    expect(onCellEdit).toHaveBeenLastCalledWith(expect.objectContaining({ rowId: 'a', columnId: 'active', newValue: false }));
    await fireEvent.click(screen.getAllByRole('checkbox', { name: 'Edit Active' })[1]!);
    expect(onCellEdit).toHaveBeenLastCalledWith(expect.objectContaining({ rowId: 'b', newValue: true }));
    onSelectionChange.mockClear();
    await focus('c', 'name');
    await key(' ');
    expect(onSelectionChange).toHaveBeenCalled();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });

  test('a custom editor gets CellEditorProps and can commit with a move', async () => {
    const onCellEdit = vi.fn();
    const Stars = defineComponent(
      (p: CellEditorProps) => () =>
        h(
          'button',
          {
            type: 'button',
            'aria-label': p.ariaLabel,
            onClick: () => {
              p.onChange((p.value as number) + 1);
              p.onCommit('down');
            },
          },
          String(p.value),
        ),
      { props: ['value', 'row', 'columnId', 'onChange', 'onCommit', 'onCancel', 'error', 'options', 'ariaLabel', 'initialText'] },
    );
    const cols: GridColumnDef<Item>[] = [{ accessorKey: 'price', header: 'Price', meta: { dataType: 'number', editable: true, editor: Stars } }];
    renderGrid({ onCellEdit, columns: cols });
    await focus('a', 'price');
    await key('Enter');
    await fireEvent.click(await screen.findByRole('button', { name: 'Edit Price' }));
    expect(onCellEdit).toHaveBeenCalledWith(expect.objectContaining({ newValue: 11 }));
    await waitFor(() => expect(cellEl('b', 'price')).toHaveFocus());
  });

  test('a validation error shows under the editor, is linked by aria-describedby and announced', async () => {
    const cols: GridColumnDef<Item>[] = [
      { accessorKey: 'name', header: 'Name', meta: { editable: true, validate: (v) => (v ? null : 'Name is required') } },
    ];
    renderGrid({ columns: cols });
    await focus('a', 'name');
    await key('Backspace');
    const input = await screen.findByRole('textbox', { name: 'Edit Name' });
    await fireEvent.keyDown(input, { key: 'Enter' });
    expect(input).toHaveAccessibleDescription('Name is required');
    await waitFor(() => expect(announcer()).toHaveTextContent('Invalid value: Name is required'));
  });

  test('a saving cell is aria-busy and a failed save shows the error icon and announces it', async () => {
    let reject!: (e: unknown) => void;
    renderGrid({ onCellEdit: () => new Promise<void>((_, r) => (reject = r)) });
    await focus('a', 'name');
    await key('Enter');
    const input = await screen.findByRole('textbox', { name: 'Edit Name' });
    await fireEvent.update(input, 'X');
    await fireEvent.keyDown(input, { key: 'Enter' });
    expect(cellEl('a', 'name')).toHaveAttribute('aria-busy', 'true');
    await waitFor(() => expect(announcer()).toHaveTextContent('Saving…'));
    await act(async () => reject(new Error('Server said no')));
    // The rejection settles a few microtasks later than React's act flushes it.
    await waitFor(() => expect(cellEl('a', 'name')).not.toHaveAttribute('aria-busy'));
    const cell = cellEl('a', 'name');
    expect(cell).not.toHaveAttribute('aria-busy');
    expect(cell).toHaveAttribute('aria-invalid', 'true');
    expect(cell).toHaveTextContent('Ada');
    expect(screen.getByRole('img', { name: 'Server said no' })).toBeInTheDocument();
    await waitFor(() => expect(announcer()).toHaveTextContent('Server said no'));
  });

  test('Escape on a cell with a save error clears the error', async () => {
    renderGrid({ onCellEdit: () => Promise.reject(new Error('Nope')) });
    await focus('a', 'name');
    await key('Enter');
    const input = await screen.findByRole('textbox', { name: 'Edit Name' });
    await fireEvent.update(input, 'X');
    await fireEvent.keyDown(input, { key: 'Enter' });
    expect(await screen.findByRole('img', { name: 'Nope' })).toBeInTheDocument();
    await focus('a', 'name');
    await key('Escape');
    expect(screen.queryByRole('img', { name: 'Nope' })).not.toBeInTheDocument();
  });

  test('Enter on a group row still toggles the group', async () => {
    renderGrid({ showGroupPanel: true, initialConfig: { grouping: ['status'] } });
    const groupCell = screen.getAllByRole('gridcell').find((c) => c.textContent?.includes('open'))!;
    await fireEvent.mouseDown(groupCell);
    await fireEvent.mouseUp(groupCell);
    const row = groupCell.closest('[role="row"]')!;
    const before = row.getAttribute('aria-expanded');
    await fireEvent.keyDown(screen.getByRole('treegrid'), { key: 'Enter' });
    expect(row.getAttribute('aria-expanded')).not.toBe(before);
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });

  test('a grid without editable columns renders no editor, announcer or edit attributes', async () => {
    const plain = columns.map((c) => ({ ...c, meta: { ...c.meta, editable: false } })) as GridColumnDef<Item>[];
    renderGrid({ columns: plain });
    await focus('a', 'name');
    await key('Enter');
    await fireEvent.keyDown(cellEl('a', 'name'), { key: 'Z' });
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(announcer()).toBeNull();
    expect(screen.queryByRole('checkbox', { name: /^Edit/ })).not.toBeInTheDocument();
    expect(document.querySelector('[data-editing],[data-edit-status],[data-edit-error]')).toBeNull();
  });

  test('ref.startEditing and ref.stopEditing({ cancel: true }) open and discard an editor', async () => {
    const onCellEdit = vi.fn();
    const { ref } = renderGrid({ onCellEdit });
    act(() => ref.value?.startEditing('b', 'name'));
    const input = await screen.findByRole('textbox', { name: 'Edit Name' });
    expect(input).toHaveValue('Bob');
    await fireEvent.update(input, 'Discard me');
    act(() => ref.value?.stopEditing({ cancel: true }));
    await nextTick();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(onCellEdit).not.toHaveBeenCalled();
    act(() => ref.value?.startEditing('b', 'name'));
    await fireEvent.update(await screen.findByRole('textbox', { name: 'Edit Name' }), 'Kept');
    act(() => ref.value?.stopEditing());
    await nextTick();
    expect(onCellEdit).toHaveBeenCalledWith(expect.objectContaining({ newValue: 'Kept' }));
  });
});

describe('shortcuts dialog', () => {
  const openDialog = async () => {
    await fireEvent.keyDown(screen.getByRole('grid'), { key: '?', shiftKey: true });
    return screen.findByRole('dialog');
  };

  test('lists the editing keys when a column is editable', async () => {
    renderGrid();
    const dialog = await openDialog();
    for (const label of ['Edit cell', 'Cancel editing', 'Save and edit next cell', 'Clear cells', 'Paste']) {
      expect(dialog).toHaveTextContent(label);
    }
  });

  test('leaves editing keys out when nothing is editable', async () => {
    renderGrid({ columns: columns.map((c) => ({ ...c, meta: { ...c.meta, editable: false } })) });
    const dialog = await openDialog();
    for (const label of ['Edit cell', 'Cancel editing', 'Clear cells', 'Paste']) {
      expect(dialog).not.toHaveTextContent(label);
    }
  });
});

describe('checkbox columns with a custom cell (0.6)', () => {
  interface Flag {
    id: string;
    on: boolean;
  }
  const flagColumns: GridColumnDef<Flag>[] = [
    { accessorKey: 'on', header: 'On', cell: ({ getValue }) => (getValue() ? 'Yes' : 'No'), meta: { dataType: 'boolean', editable: true, editor: 'checkbox' } },
  ];

  test('double-click toggles the value instead of opening an editor you cannot see', async () => {
    const onCellEdit = vi.fn();
    render(() =>
      h(DataGrid<Flag>, { columns: flagColumns, data: [{ id: 'x', on: false }], getRowId: (r: Flag) => r.id, height: 300, onCellEdit } as never),
    );
    const cell = document.querySelector<HTMLElement>('[data-row-id="x"] [role="gridcell"][data-col-id="on"]')!;
    await fireEvent.dblClick(cell);
    await waitFor(() => expect(onCellEdit).toHaveBeenCalledWith(expect.objectContaining({ rowId: 'x', oldValue: false, newValue: true })));
    expect(document.querySelector('[data-editing]')).toBeNull();
    expect(cell).toHaveTextContent('Yes');
  });

  test('starting an edit on a checkbox column opens nothing in cell mode', () => {
    const current: { grid: DataGridInstance<Flag> | null } = { grid: null };
    const Probe = defineComponent({
      setup() {
        current.grid = useDataGrid<Flag>({ columns: flagColumns, data: [{ id: 'x', on: false }], getRowId: (r) => r.id });
        return () => null;
      },
    });
    render(Probe);
    act(() => current.grid!.editing.start('x', 'on'));
    expect(current.grid!.editing.active).toBeNull();
  });
});

describe('starting an edit from code while another editor has focus (0.6)', () => {
  test('ref.startEditing saves the open editor and focus lands in the new one', async () => {
    const onCellEdit = vi.fn();
    const { ref } = renderGrid({ onCellEdit });
    await focus('a', 'name');
    await key('Enter');
    const first = await screen.findByRole('textbox', { name: 'Edit Name' });
    await waitFor(() => expect(first).toHaveFocus());
    await fireEvent.update(first, 'Ada L.');
    act(() => ref.value?.startEditing('b', 'name'));
    await waitFor(() => expect(onCellEdit).toHaveBeenCalledWith(expect.objectContaining({ rowId: 'a', newValue: 'Ada L.' })));
    await waitFor(() =>
      expect(document.querySelector<HTMLElement>('[data-row-id="b"] [role="gridcell"][data-col-id="name"] input')).toHaveFocus(),
    );
    const second = document.querySelector<HTMLElement>('[data-row-id="b"] [role="gridcell"][data-col-id="name"] input')!;
    await new Promise((r) => setTimeout(r, 50));
    expect(second).toHaveFocus();
    expect(cellEl('b', 'name')).toHaveAttribute('data-focused');
    expect(cellEl('a', 'name')).not.toHaveAttribute('data-focused');
  });
});

describe('row model rebuilds (0.6)', () => {
  test('a save going from "saving" to "saved" does not rebuild the rows again', async () => {
    let reads = 0;
    const counted: GridColumnDef<Item>[] = [
      { id: 'skuCount', header: 'SKU', accessorFn: (r) => (reads++, r.sku) },
      { accessorKey: 'name', header: 'Name', meta: { editable: true } },
    ];
    let finish: () => void = () => undefined;
    const onCellEdit = vi.fn(() => new Promise<void>((r) => (finish = r)));
    renderGrid({ columns: counted, onCellEdit });
    await focus('a', 'name');
    await key('Enter');
    const input = await screen.findByRole('textbox', { name: 'Edit Name' });
    await fireEvent.update(input, 'Ada L.');
    await fireEvent.keyDown(input, { key: 'Enter' });
    await waitFor(() => expect(cellEl('a', 'name')).toHaveAttribute('data-edit-status', 'saving'));
    const before = reads;
    await act(async () => finish());
    await waitFor(() => expect(cellEl('a', 'name')).not.toHaveAttribute('data-edit-status'));
    expect(reads - before).toBe(0);
  });
});
