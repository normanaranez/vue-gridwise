// Vue-only: React tests tree data through <DataGrid> (TreeData.test.tsx, ported in Phase 4); these pin the two
// composables on their own.
import { shallowRef, type ShallowRef } from 'vue';
import type { ExpandedState } from '@tanstack/vue-table';
import { renderHook } from '../renderHook';
import { useTreeColumns, useTreeModel } from '../../src/features/tree/useTreeData';
import { TREE_COLUMN_ID } from '../../src/features/tree/treeData';
import { en } from '../../src/features/i18n/locales/en';
import { asShape } from '../../src/core/columns';
import type { FilterItem, GridColumnDef, TreeDataOptions } from '../../src';

interface File {
  id: string;
  path: string[];
  size: number;
}
const files: File[] = [
  { id: 'a', path: ['docs', 'a.md'], size: 1 },
  { id: 'b', path: ['docs', 'b.md'], size: 2 },
  { id: 'c', path: ['src', 'deep', 'c.ts'], size: 3 },
];
const columns: GridColumnDef<File>[] = [{ accessorKey: 'size', header: 'Size' }];

function setup(initial: { treeData?: TreeDataOptions<File>; filters?: FilterItem[]; data?: File[] } = {}) {
  const expanded: ShallowRef<ExpandedState> = shallowRef({});
  const hook = renderHook(
    (props: { treeData: TreeDataOptions<File> | undefined; filters: FilterItem[]; data: File[] }) => {
      const tree = useTreeColumns<File>(() => ({ columns, treeData: props.treeData, locale: en }));
      const state = useTreeModel<File>(() => ({
        kind: tree.kind.value,
        data: props.data,
        optionsRef: tree.optionsRef,
        treeRef: tree.treeRef,
        getRowId: (r) => r.id,
        columns: tree.columns.value,
        clientFiltering: true,
        columnFilters: props.filters,
        globalFilter: '',
        setExpanded: (u) => {
          expanded.value = typeof u === 'function' ? u(expanded.value) : u;
        },
      }));
      return { tree, state };
    },
    {
      initialProps: {
        treeData: 'treeData' in initial ? initial.treeData : { getDataPath: (r: File) => r.path },
        filters: initial.filters ?? [],
        data: initial.data ?? files,
      },
    },
  );
  return { ...hook, expanded };
}

test('without treeData the columns are the user\'s and there is no tree', () => {
  const { result } = setup({ treeData: undefined });
  expect(result.current.tree.columns.value).toBe(columns);
  expect(result.current.state.value).toBeNull();
});

test('adds the tree column first, with the locale\'s header, and wraps the others', () => {
  const { result } = setup();
  const ids = result.current.tree.columns.value.map((c) => asShape(c).id);
  expect(ids[0]).toBe(TREE_COLUMN_ID);
  expect(asShape(result.current.tree.columns.value[0]!).header).toBe(en.treeColumn);
  expect(result.current.tree.columns.value).toHaveLength(2);
});

test('builds the tree with filler rows for missing parents, and ids for every node', () => {
  const { result } = setup();
  const t = result.current.state.value!;
  expect(t.model.roots).toHaveLength(2);
  expect(t.allIds).toHaveLength(6); // docs, a, b, src, deep, c
  expect(t.allIds).toEqual(expect.arrayContaining(['a', 'b', 'c']));
  const docs = t.model.roots[0]!;
  expect(t.model.fillers.has(docs)).toBe(true);
  expect(t.nodeById.get(t.idOf(docs))).toBe(docs);
});

test('the tree column labels fillers by their path and rows by their last segment', () => {
  const { result } = setup();
  const t = result.current.state.value!;
  const col = asShape(result.current.tree.columns.value[0]!) as { accessorFn: (r: File, i: number) => string };
  expect(col.accessorFn(t.model.roots[0]!, 0)).toBe('docs');
  expect(col.accessorFn(files[0]!, 0)).toBe('a.md');
});

test('defaultExpanded opens parents once; a parent the user closes stays closed when the data changes', async () => {
  const { expanded, rerender } = setup({ treeData: { getDataPath: (r) => r.path, defaultExpanded: -1 } });
  expect(Object.keys(expanded.value as Record<string, boolean>)).toHaveLength(3);
  expanded.value = {};
  await rerender({ treeData: { getDataPath: (r) => r.path, defaultExpanded: -1 }, filters: [], data: [...files] });
  expect(expanded.value).toEqual({});
});

test('client filtering keeps the ancestors of matching rows', async () => {
  const { result, rerender } = setup();
  await rerender({
    treeData: { getDataPath: (r) => r.path },
    filters: [{ id: 'size', value: { kind: 'number', op: 'equals', value: 3 } }],
    data: files,
  });
  const v = result.current.state.value!.visible;
  expect(v.roots).toHaveLength(1);
  const src = v.roots[0]!;
  const deep = v.children.get(src)![0]!;
  expect(v.children.get(deep)).toEqual([files[2]]);
});

test('a new treeData object with the same data does not rebuild the tree', async () => {
  const getDataPath = (r: File) => r.path;
  const { result, rerender } = setup({ treeData: { getDataPath } });
  const before = result.current.state.value!.model;
  await rerender({ treeData: { getDataPath }, filters: [], data: files });
  expect(result.current.state.value!.model).toBe(before);
});
