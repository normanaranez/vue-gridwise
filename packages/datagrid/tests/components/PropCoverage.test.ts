import { fireEvent, render, screen, waitFor, within } from '@testing-library/vue';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { h } from 'vue';
import userEvent from '@testing-library/user-event';
import { DataGrid, type GridColumnDef } from '../../src';

// Vue only: props React implements but has no tests for. Each pins React's behaviour (read from its source at the
// pinned commit) so `docs/FEATURE_PARITY.md` can mark them done on evidence.
interface Item {
  id: string;
  name: string;
}
const columns: GridColumnDef<Item>[] = [{ accessorKey: 'name', header: 'Name' }];
const data: Item[] = [
  { id: 'b', name: 'Bob' },
  { id: 'a', name: 'Ada' },
];
const base = { columns, data, getRowId: (r: Item) => r.id, height: 400 };
const names = () => [...document.querySelectorAll('[data-row-id] [data-col-id="name"]')].map((c) => c.textContent);
const dataRows = () => document.querySelectorAll('[role="rowgroup"] [data-row-id]').length;

describe('manual sorting and filtering', () => {
  test('manualSorting leaves the rows in data order and still reports the sort', async () => {
    const onSort = vi.fn();
    render(h(DataGrid<Item>, { ...base, manualSorting: true, onSortChange: onSort }));
    await fireEvent.click(screen.getByText('Name'));
    expect(onSort).toHaveBeenLastCalledWith([{ id: 'name', desc: false }]);
    expect(names()).toEqual(['Bob', 'Ada']);
  });

  test('client sorting reorders the rows (the control for manualSorting)', async () => {
    render(h(DataGrid<Item>, base));
    await fireEvent.click(screen.getByText('Name'));
    await waitFor(() => expect(names()).toEqual(['Ada', 'Bob']));
  });

  test('manualFiltering keeps every row under a quick filter; client filtering removes them', () => {
    const { unmount } = render(h(DataGrid<Item>, { ...base, manualFiltering: true, initialConfig: { globalFilter: 'Ada' } }));
    expect(dataRows()).toBe(2);
    unmount();
    render(h(DataGrid<Item>, { ...base, initialConfig: { globalFilter: 'Ada' } }));
    expect(dataRows()).toBe(1);
  });
});

describe('defaultColumn', () => {
  test("applies to every column, and a column's own option wins", () => {
    const cols: GridColumnDef<Item>[] = [
      { accessorKey: 'name', header: 'Name' },
      { accessorKey: 'id', header: 'Id', size: 90 },
    ];
    render(h(DataGrid<Item>, { ...base, columns: cols, defaultColumn: { size: 222 } }));
    const width = (id: string) => (document.querySelector(`[role="columnheader"][data-col-id="${id}"]`) as HTMLElement).style.width;
    expect(width('name')).toBe('222px');
    expect(width('id')).toBe('90px');
  });
});

describe('virtualization options', () => {
  const many: Item[] = Array.from({ length: 500 }, (_, i) => ({ id: `r${i}`, name: `Row ${i}` }));

  test('overscan renders that many extra rows past the viewport', () => {
    const { unmount } = render(h(DataGrid<Item>, { ...base, data: many, overscan: 0 }));
    const none = dataRows();
    unmount();
    render(h(DataGrid<Item>, { ...base, data: many, overscan: 20 }));
    // At the top only rows below the viewport exist to overscan.
    expect(dataRows()).toBe(none + 20);
  });

  test('columnOverscan renders that many extra columns past the viewport', () => {
    const wide: GridColumnDef<Item>[] = Array.from({ length: 60 }, (_, i) => ({ id: `c${i}`, header: `C${i}`, accessorFn: (r: Item) => r.name, size: 100 }));
    const headers = () => document.querySelectorAll('[role="columnheader"]').length;
    const { unmount } = render(h(DataGrid<Item>, { ...base, columns: wide, columnOverscan: 0 }));
    const none = headers();
    unmount();
    render(h(DataGrid<Item>, { ...base, columns: wide, columnOverscan: 5 }));
    expect(headers()).toBe(none + 5);
  });

  describe('dynamicRowHeight', () => {
    const rect = Element.prototype.getBoundingClientRect;
    afterEach(() => {
      Element.prototype.getBoundingClientRect = rect;
    });
    const bodyHeight = () => (document.querySelector('[role="rowgroup"][style*="height"]') as HTMLElement).style.height;

    test('measures each row instead of using the fixed row height', async () => {
      Element.prototype.getBoundingClientRect = () => ({ height: 100, width: 300, top: 0, left: 0, right: 300, bottom: 100, x: 0, y: 0, toJSON: () => ({}) });
      const { unmount } = render(h(DataGrid<Item>, { ...base, rowHeight: 30 }));
      expect(bodyHeight()).toBe('60px');
      unmount();
      render(h(DataGrid<Item>, { ...base, rowHeight: 30, dynamicRowHeight: true }));
      await waitFor(() => expect(bodyHeight()).toBe('200px'));
    });
  });
});

describe('tree data options', () => {
  interface Node {
    id: string;
    path: string[];
    name: string;
  }
  // The parents are data rows of their own, so a filter can match one.
  const nodes: Node[] = [
    { id: 'docs', path: ['Docs'], name: 'Docs' },
    { id: 'cv', path: ['Docs', 'cv'], name: 'cv' },
    { id: 'pics', path: ['Pics'], name: 'Pics' },
  ];
  const treeCols: GridColumnDef<Node>[] = [{ accessorKey: 'name', header: 'Name' }];
  const tree = (treeData: Record<string, unknown>, extra: Record<string, unknown> = {}) =>
    h(DataGrid<Node>, {
      columns: treeCols,
      data: nodes,
      getRowId: (r: Node) => r.id,
      height: 400,
      treeData: { getDataPath: (r: Node) => r.path, defaultExpanded: -1, ...treeData },
      ...extra,
    } as never);
  const rowIds = () => [...document.querySelectorAll('[role="rowgroup"] [data-row-id]')].map((r) => r.getAttribute('data-row-id'));

  test("a parent that matches the filter keeps all its children by default", () => {
    render(tree({}, { initialConfig: { globalFilter: 'Docs' } }));
    expect(rowIds()).toEqual(['docs', 'cv']);
  });

  test('excludeChildrenWhenFiltering hides children that do not match themselves', () => {
    render(tree({ excludeChildrenWhenFiltering: true }, { initialConfig: { globalFilter: 'Docs' } }));
    expect(rowIds()).toEqual(['docs']);
  });

  test('selectDescendants: false selects only the parent', async () => {
    const onSelectionChange = vi.fn();
    render(tree({ selectDescendants: false }, { selectionMode: 'multiple', checkboxSelection: true, onSelectionChange }));
    const docsRow = document.querySelector('[data-row-id="docs"]') as HTMLElement;
    await fireEvent.click(within(docsRow).getByRole('checkbox'));
    expect((onSelectionChange.mock.calls.at(-1)![1] as Node[]).map((n) => n.id)).toEqual(['docs']);
  });

  test('by default selecting a parent selects its descendants (the control for selectDescendants)', async () => {
    const onSelectionChange = vi.fn();
    render(tree({}, { selectionMode: 'multiple', checkboxSelection: true, onSelectionChange }));
    const docsRow = document.querySelector('[data-row-id="docs"]') as HTMLElement;
    await fireEvent.click(within(docsRow).getByRole('checkbox'));
    expect((onSelectionChange.mock.calls.at(-1)![1] as Node[]).map((n) => n.id).sort()).toEqual(['cv', 'docs']);
  });
});

describe('attribute fallthrough', () => {
  test('native class and style land on the grid root, next to classNames.root', () => {
    render(h(DataGrid<Item>, { ...base, class: 'app-grid', style: { maxWidth: '640px' }, classNames: { root: 'slot-root' } }));
    const root = document.querySelector('[data-dg-mode]') as HTMLElement;
    expect(root).toHaveClass('app-grid', 'slot-root');
    expect(root.style.maxWidth).toBe('640px');
  });
});

describe('events React fires but never tests', () => {
  const two: GridColumnDef<Item>[] = [
    { accessorKey: 'name', header: 'Name' },
    { accessorKey: 'id', header: 'Id' },
  ];

  test('row-click gets the row and the mouse event', async () => {
    const onRowClick = vi.fn();
    render(h(DataGrid<Item>, { ...base, onRowClick }));
    await fireEvent.click(document.querySelector('[data-row-id="a"]')!);
    const [row, event] = onRowClick.mock.calls.at(-1)!;
    expect(row.original).toEqual({ id: 'a', name: 'Ada' });
    expect(event).toBeInstanceOf(MouseEvent);
  });

  test('cell-click gets the row, column id, value and event', async () => {
    const onCellClick = vi.fn();
    render(h(DataGrid<Item>, { ...base, onCellClick }));
    await fireEvent.click(document.querySelector('[data-row-id="a"] [data-col-id="name"]')!);
    const [{ row, columnId, value, event }] = onCellClick.mock.calls.at(-1)!;
    expect([row.id, columnId, value]).toEqual(['a', 'name', 'Ada']);
    expect(event).toBeInstanceOf(MouseEvent);
  });

  test('column-visibility-change reports the new visibility when a column is hidden', async () => {
    const onColumnVisibilityChange = vi.fn();
    render(h(DataGrid<Item>, { ...base, columns: two, onColumnVisibilityChange }));
    await userEvent.click(screen.getByRole('button', { name: 'Id column menu' }));
    await userEvent.click(await screen.findByRole('menuitem', { name: /Hide column/ }));
    expect(onColumnVisibilityChange).toHaveBeenLastCalledWith(expect.objectContaining({ id: false }));
  });
});
