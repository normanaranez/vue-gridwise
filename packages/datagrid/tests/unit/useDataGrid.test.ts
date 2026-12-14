// Vue-only: what the composable form of useDataGrid promises beyond React's hook (spec: useDataGrid, Data reactivity).
// Behaviour shared with React is covered by the component twins (Phase 4) and HeadlessHistory/selectionPerf.
import { computed, isProxy, reactive, ref, shallowRef, toRaw } from 'vue';
import { act, renderHook, waitFor } from '../renderHook';
import { useDataGrid, type GridColumnDef, type UseDataGridOptions } from '../../src';
import type { FetchPageParams } from '../../src';

interface Item {
  id: string;
  name: string;
  n: number;
}
const items = (count: number): Item[] => Array.from({ length: count }, (_, i) => ({ id: `r${i}`, name: `Item ${i}`, n: i }));
const columns: GridColumnDef<Item>[] = [
  { accessorKey: 'name', header: 'Name' },
  { accessorKey: 'n', header: 'N' },
];
const base = { columns, getRowId: (r: Item) => r.id };
const ids = (rows: { id: string }[]) => rows.map((r) => r.id);

describe('options', () => {
  test('a plain object works', () => {
    const { result } = renderHook(() => useDataGrid<Item>({ ...base, data: items(3) }));
    expect(result.current.rows).toHaveLength(3);
  });

  test('a getter is read again when what it reads changes', async () => {
    const data = shallowRef(items(2));
    const { result } = renderHook(() => useDataGrid<Item>(() => ({ ...base, data: data.value })));
    data.value = items(5);
    expect(result.current.rows).toHaveLength(5);
  });

  test('a ref of options works', () => {
    const options = ref<UseDataGridOptions<Item>>({ ...base, data: items(1) });
    const { result } = renderHook(() => useDataGrid<Item>(options));
    options.value = { ...base, data: items(4) };
    expect(result.current.rows).toHaveLength(4);
  });

  test('a reactive object works, including a property set later', () => {
    const options = reactive<UseDataGridOptions<Item>>({ ...base, data: items(2) });
    const { result } = renderHook(() => useDataGrid<Item>(options));
    options.data = items(3);
    expect(result.current.rows).toHaveLength(3);
  });
});

describe('data reactivity', () => {
  test('rows pushed into a reactive array show up', () => {
    const data = ref(items(2));
    const { result } = renderHook(() => useDataGrid<Item>(() => ({ ...base, data: data.value })));
    data.value.push({ id: 'x', name: 'New', n: 99 });
    expect(ids(result.current.rows)).toEqual(['r0', 'r1', 'x']);
    data.value.splice(0, 1);
    expect(ids(result.current.rows)).toEqual(['r1', 'x']);
  });

  test('a field changed inside a row is not picked up (replace the row instead), as in React', () => {
    const data = ref(items(2));
    const { result } = renderHook(() => useDataGrid<Item>(() => ({ ...base, data: data.value })));
    expect(result.current.rows[0]!.getValue('name')).toBe('Item 0');
    data.value[0]!.name = 'Changed';
    expect(result.current.rows[0]!.getValue('name')).toBe('Item 0');
    data.value[0] = { ...data.value[0]!, name: 'Replaced' };
    expect(result.current.rows[0]!.getValue('name')).toBe('Replaced');
  });

  test('an unrelated option change keeps the rows, columns and config', () => {
    const data = ref(items(3));
    const mode = ref<'none' | 'single'>('none');
    const { result } = renderHook(() =>
      useDataGrid<Item>(() => ({ ...base, data: data.value, selectionMode: mode.value })),
    );
    const before = {
      rows: result.current.rows,
      config: result.current.config,
      core: result.current.table.getCoreRowModel(),
      columns: result.current.columnTree,
    };
    mode.value = 'single';
    expect(result.current.rows).toBe(before.rows);
    expect(result.current.config).toBe(before.config);
    expect(result.current.table.getCoreRowModel()).toBe(before.core);
    expect(result.current.columnTree).toBe(before.columns);
  });

  test("the app's own computeds still see field changes in its rows", () => {
    const data = ref(items(2));
    const shown = computed(() => data.value[0]!.name);
    renderHook(() => useDataGrid<Item>(() => ({ ...base, data: data.value })));
    expect(shown.value).toBe('Item 0');
    data.value[0]!.name = 'Z';
    expect(shown.value).toBe('Z');
  });

  test('the table gets the raw rows, not Vue proxies', () => {
    const data = ref(items(1));
    const { result } = renderHook(() => useDataGrid<Item>(() => ({ ...base, data: data.value })));
    const original = result.current.rows[0]!.original;
    expect(isProxy(original)).toBe(false);
    expect(original).toBe(toRaw(data.value[0]));
  });

  test('instance members are reactive in a computed', () => {
    const data = shallowRef(items(2));
    const { result } = renderHook(() => useDataGrid<Item>(() => ({ ...base, data: data.value })));
    const count = computed(() => result.current.rows.length);
    expect(count.value).toBe(2);
    data.value = items(6);
    expect(count.value).toBe(6);
  });
});

describe('actions', () => {
  test('sorting and filtering update the rows right away and call the option callbacks', () => {
    const onSortChange = vi.fn();
    const onFilterChange = vi.fn();
    const { result } = renderHook(() => useDataGrid<Item>({ ...base, data: items(4), onSortChange, onFilterChange }));
    act(() => result.current.actions.setSorting([{ id: 'n', desc: true }]));
    expect(ids(result.current.rows)).toEqual(['r3', 'r2', 'r1', 'r0']);
    expect(result.current.config.sorting).toEqual([{ id: 'n', desc: true }]);
    expect(onSortChange).toHaveBeenCalledWith([{ id: 'n', desc: true }]);
    act(() => result.current.actions.setColumnFilter('n', { kind: 'number', op: 'greaterThan', value: 1 }));
    expect(ids(result.current.rows)).toEqual(['r3', 'r2']);
    expect(onFilterChange).toHaveBeenCalled();
  });

  test('methods are stable references across changes', () => {
    const data = shallowRef(items(2));
    const { result } = renderHook(() => useDataGrid<Item>(() => ({ ...base, data: data.value })));
    const { actions, selection, history } = result.current;
    const setSorting = actions.setSorting;
    data.value = items(3);
    act(() => result.current.actions.setSorting([{ id: 'n', desc: false }]));
    expect(result.current.actions.setSorting).toBe(setSorting);
    expect(result.current.selection.toggle).toBe(selection.toggle);
    expect(result.current.history.undo).toBe(history.undo);
  });
});

describe('selection', () => {
  test('toggling a row reports the state and the rows', () => {
    const onSelectionChange = vi.fn();
    const { result } = renderHook(() => useDataGrid<Item>({ ...base, data: items(3), selectionMode: 'multiple', onSelectionChange }));
    act(() => result.current.selection.toggle('r1'));
    expect(result.current.selection.count).toBe(1);
    expect(result.current.selection.checkState('r1')).toBe('checked');
    expect(onSelectionChange).toHaveBeenCalledWith({ mode: 'some', selectedIds: ['r1'] }, [expect.objectContaining({ id: 'r1' })]);
  });
});

describe('pagination', () => {
  test('shows one page and moves between pages', () => {
    const onPaginationChange = vi.fn();
    const { result } = renderHook(() => useDataGrid<Item>({ ...base, data: items(12), pagination: true, pageSize: 5, onPaginationChange }));
    expect(ids(result.current.rows)).toEqual(['r0', 'r1', 'r2', 'r3', 'r4']);
    expect(result.current.pagination).toMatchObject({ pageIndex: 0, pageSize: 5, pageCount: 3, rowCount: 12, canNextPage: true });
    act(() => result.current.pagination!.setPagination({ pageIndex: 2 }));
    expect(ids(result.current.rows)).toEqual(['r10', 'r11']);
    return waitFor(() => expect(onPaginationChange).toHaveBeenCalledWith({ pageIndex: 2, pageSize: 5 }));
  });

  test('a new filter goes back to the first page', () => {
    const { result } = renderHook(() => useDataGrid<Item>({ ...base, data: items(12), pagination: true, pageSize: 5 }));
    act(() => result.current.pagination!.setPagination({ pageIndex: 1 }));
    act(() => result.current.actions.setGlobalFilter('Item'));
    expect(result.current.pagination!.pageIndex).toBe(0);
  });
});

describe('tree data', () => {
  test('rows nest by path and expandAll opens every parent', () => {
    interface F {
      id: string;
      path: string[];
    }
    const files: F[] = [
      { id: 'a', path: ['docs', 'a'] },
      { id: 'b', path: ['docs', 'b'] },
    ];
    const { result } = renderHook(() =>
      useDataGrid<F>({ columns: [{ accessorKey: 'id', header: 'Id' }], data: files, getRowId: (r) => r.id, treeData: { getDataPath: (r) => r.path } }),
    );
    expect(result.current.rows).toHaveLength(1);
    act(() => result.current.tree!.expandAll());
    expect(result.current.rows).toHaveLength(3);
  });
});

describe('server data', () => {
  test('loads pages from fetchPage and aborts the request on unmount', async () => {
    const calls: { params: FetchPageParams; resolve: (r: { rows: Item[]; nextCursor: unknown }) => void }[] = [];
    const fetchPage = vi.fn(
      (params: FetchPageParams) => new Promise<{ rows: Item[]; nextCursor: unknown }>((resolve) => calls.push({ params, resolve })),
    );
    const { result, unmount } = renderHook(() => useDataGrid<Item>({ ...base, fetchPage, pageSize: 2 }));
    expect(result.current.data).toMatchObject({ status: 'loading', isServer: true });
    calls[0]!.resolve({ rows: items(2), nextCursor: 1 });
    await waitFor(() => expect(result.current.rows).toHaveLength(2));
    act(() => result.current.data.fetchNextPage());
    unmount();
    expect(calls[1]!.params.signal.aborted).toBe(true);
  });
});
