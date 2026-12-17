import { defineComponent, h, nextTick, ref, type Component } from 'vue';
import { fireEvent, render, screen, waitFor } from '@testing-library/vue';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { DataGrid, type DataGridRef, type FetchPageResult, type GridColumnDef } from '../../src';

// Vue-only: what React has no equivalent for, pinned through the component — slots and slot-over-prop precedence,
// the exposed ref (`defineExpose`), and listener cleanup on unmount.
interface Item {
  id: string;
  name: string;
}
const columns: GridColumnDef<Item>[] = [{ accessorKey: 'name', header: 'Name' }];
const data: Item[] = [
  { id: 'a', name: 'Ada' },
  { id: 'b', name: 'Grace' },
];
const base = { columns, getRowId: (r: Item) => r.id, height: 300 };

function renderGrid(props: Record<string, unknown>, slots: Record<string, unknown> = {}) {
  const gridRef = ref<DataGridRef<Item> | null>(null);
  const utils = render(defineComponent({ setup: () => () => h(DataGrid<Item>, { ref: gridRef, ...base, ...props }, slots) }));
  return { ...utils, api: () => gridRef.value! };
}
const never = () => new Promise<FetchPageResult<Item>>(() => {});
const failing = async (): Promise<FetchPageResult<Item>> => {
  throw new Error('down');
};

describe('slots win over their render props', () => {
  test('#empty replaces emptyState', () => {
    renderGrid({ data: [], emptyState: 'from prop' }, { empty: () => h('p', 'from slot') });
    expect(screen.getByText('from slot')).toBeInTheDocument();
    expect(screen.queryByText('from prop')).toBeNull();
  });

  test('#loading replaces loadingState', () => {
    renderGrid({ fetchPage: never, loadingState: 'from prop' }, { loading: () => h('p', 'from slot') });
    expect(screen.getByText('from slot')).toBeInTheDocument();
    expect(screen.queryByText('from prop')).toBeNull();
  });

  test('#error replaces errorState and gets the error and retry', async () => {
    const fetchPage = vi.fn(failing);
    renderGrid(
      { fetchPage, errorState: () => 'from prop' },
      { error: ({ error, retry }: { error: unknown; retry: () => void }) => h('button', { onClick: retry }, `slot: ${(error as Error).message}`) },
    );
    const button = await screen.findByRole('button', { name: 'slot: down' });
    expect(screen.queryByText('from prop')).toBeNull();
    const calls = fetchPage.mock.calls.length;
    await fireEvent.click(button);
    await waitFor(() => expect(fetchPage.mock.calls.length).toBeGreaterThan(calls));
  });

  test('#toolbar replaces toolbar and can render the built-in one', () => {
    renderGrid(
      { data, toolbar: () => h('p', 'from prop') },
      { toolbar: ({ defaultToolbar }: { defaultToolbar: Component }) => [h('p', 'from slot'), h(defaultToolbar)] },
    );
    expect(screen.getByText('from slot')).toBeInTheDocument();
    expect(screen.queryByText('from prop')).toBeNull();
    expect(screen.getByRole('searchbox')).toBeInTheDocument();
  });

  test('#detail replaces renderDetail', async () => {
    renderGrid({ data, renderDetail: () => 'from prop' }, { detail: ({ row }: { row: { original: Item } }) => h('p', `slot ${row.original.name}`) });
    await fireEvent.click(screen.getAllByRole('button', { name: 'Expand row' })[0]!);
    expect(screen.getByText('slot Ada')).toBeInTheDocument();
    expect(screen.queryByText('from prop')).toBeNull();
  });

  test('#tree-label replaces treeData.column.renderLabel', () => {
    const tree = [
      { id: 'p', name: 'Parent', parentId: null },
      { id: 'c', name: 'Child', parentId: 'p' },
    ];
    renderGrid(
      {
        data: tree,
        treeData: { getParentId: (r: { parentId: string | null }) => r.parentId, getLabel: (r: Item) => r.name, column: { renderLabel: () => 'from prop' } },
      },
      { 'tree-label': ({ label }: { label: string }) => h('b', `slot ${label}`) },
    );
    expect(screen.getByText('slot Parent')).toBeInTheDocument();
    expect(screen.queryByText('from prop')).toBeNull();
  });
});

describe('the exposed ref', () => {
  const METHODS = [
    'getConfig', 'setConfig', 'resetConfig', 'exportConfig', 'importConfig', 'undo', 'redo', 'canUndo', 'canRedo',
    'getSelectedRows', 'getSelectionState', 'clearSelection', 'selectAll', 'exportData', 'copySelection', 'autosizeColumns', 'sizeColumnsToFit',
    'setSearch', 'openSidebar', 'closeSidebar', 'openShortcuts',
    'setPagination', 'scrollToRow', 'refresh', 'focus', 'expandAll', 'collapseAll', 'setDetailExpanded', 'startEditing', 'stopEditing',
  ] as const satisfies readonly (keyof DataGridRef<Item>)[];

  test('exposes all 30 DataGridRef methods and the views object', () => {
    const { api } = renderGrid({ data });
    for (const name of METHODS) expect(typeof api()[name], name).toBe('function');
    expect(METHODS).toHaveLength(30);
    expect(typeof api().views.saveAsNew).toBe('function');
  });

  test('config methods round-trip a layout, and it can be undone', async () => {
    const { api } = renderGrid({ data });
    expect(api().canUndo()).toBe(false);
    api().setConfig({ density: 'compact' });
    await nextTick();
    expect(api().getConfig().density).toBe('compact');
    expect(api().canUndo()).toBe(true);
    const json = api().exportConfig();
    expect(JSON.parse(json).density).toBe('compact');
    api().resetConfig();
    await nextTick();
    expect(api().getConfig().density).toBe('standard');
    api().importConfig(json);
    await nextTick();
    expect(api().getConfig().density).toBe('compact');
    api().importConfig('not json');
    await nextTick();
    expect(api().getConfig().density).toBe('compact');
  });

  test('selection methods read and change the selection', async () => {
    const { api } = renderGrid({ data, selectionMode: 'multiple' });
    api().selectAll();
    await nextTick();
    expect(api().getSelectedRows().map((r) => r.id)).toEqual(['a', 'b']);
    api().clearSelection();
    await nextTick();
    expect(api().getSelectionState()).toEqual({ mode: 'some', selectedIds: [] });
  });

  test('focus moves keyboard focus into the grid', async () => {
    const { api } = renderGrid({ data });
    api().focus();
    await nextTick();
    expect(screen.getByRole('grid').contains(document.activeElement)).toBe(true);
  });
});

describe('cleanup', () => {
  afterEach(() => vi.restoreAllMocks());

  test('unmounting removes every document and window listener the grid added', () => {
    const added = new Map<EventTarget, Map<string, number>>();
    const track = (target: EventTarget) => {
      const counts = new Map<string, number>();
      added.set(target, counts);
      const add = target.addEventListener.bind(target);
      const remove = target.removeEventListener.bind(target);
      vi.spyOn(target, 'addEventListener').mockImplementation((type, fn, opts) => {
        counts.set(type, (counts.get(type) ?? 0) + 1);
        add(type, fn, opts);
      });
      vi.spyOn(target, 'removeEventListener').mockImplementation((type, fn, opts) => {
        counts.set(type, (counts.get(type) ?? 0) - 1);
        remove(type, fn, opts);
      });
    };
    track(document);
    track(window);
    const { unmount } = renderGrid({ data, selectionMode: 'multiple', rowDrag: true, cellSelection: true, fillHandle: true });
    unmount();
    for (const [target, counts] of added) {
      const left = [...counts].filter(([, n]) => n > 0);
      expect(left, target === window ? 'window' : 'document').toEqual([]);
    }
  });
});
