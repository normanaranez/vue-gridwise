import { computed, toValue, watch, type ComputedRef, type MaybeRefOrGetter } from 'vue';
import type { ExpandedState, RowData } from '@tanstack/vue-table';
import type { FilterItem, GridColumnDef, TreeDataOptions } from '../../types';
import type { GridLocale } from '../i18n/locales/en';
import { asShape, resolveColumnId, type ColumnDefShape } from '../../core/columns';
import { latest } from '../../core/latest';
import { isColumnFilterValue, matchFilter, matchGlobal } from '../filter/filterFns';
import { buildTree, defaultExpandedIds, filterTree, type TreeModel, type TreeSource, type VisibleTree } from './treeData';
import { createTreeColumn, wrapColumnsForTree, type TreeRef } from './treeColumns';

type TreeKind = 'path' | 'children' | 'parentId';

function kindOf<TData extends RowData>(tree: TreeDataOptions<TData> | undefined): TreeKind | null {
  if (!tree) return null;
  if (typeof tree.getDataPath === 'function') return 'path';
  if (typeof tree.getChildren === 'function') return 'children';
  if (typeof tree.getParentId === 'function') return 'parentId';
  return null;
}

/**
 * Step 1 (before the column model is built): adds the tree column and wraps the
 * other columns' accessors. Returns the columns to use and the shared tree ref.
 */
export function useTreeColumns<TData extends RowData>(
  params: MaybeRefOrGetter<{
    columns: ReadonlyArray<GridColumnDef<TData>>;
    treeData: TreeDataOptions<TData> | undefined;
    locale: GridLocale;
  }>,
): {
  columns: ComputedRef<ReadonlyArray<GridColumnDef<TData>>>;
  kind: ComputedRef<TreeKind | null>;
  treeRef: TreeRef<TData>;
  optionsRef: { readonly current: TreeDataOptions<TData> | undefined };
} {
  const p = () => toValue(params);
  const kind = computed(() => kindOf(p().treeData));
  // Read when used (labels, the tree column's options), never a reason to rebuild the columns.
  const optionsRef = latest(() => p().treeData);
  const treeRef: TreeRef<TData> = { current: null };
  const columns = computed(() => p().columns);
  const header = computed(() => p().treeData?.column?.header ?? p().locale.treeColumn);

  const treeColumns = computed(() => {
    if (!kind.value) return columns.value;
    const labelOf = (row: TData): string => {
      const model = treeRef.current;
      if (model?.fillers.has(row)) return model.pathLabel.get(row) ?? '';
      const getLabel = optionsRef.current?.getLabel;
      if (getLabel) return getLabel(row);
      return model?.pathLabel.get(row) ?? '';
    };
    return [
      createTreeColumn<TData>(() => optionsRef.current?.column, header.value, labelOf, treeRef),
      ...wrapColumnsForTree(columns.value, treeRef),
    ];
  });

  return { columns: treeColumns, kind, treeRef, optionsRef };
}

export interface TreeState<TData> {
  model: TreeModel<TData>;
  visible: VisibleTree<TData>;
  /** Row id of any node, including filler rows. */
  idOf: (row: TData) => string;
  nodeById: Map<string, TData>;
  allIds: string[];
}

export interface UseTreeModelParams<TData extends RowData> {
  kind: TreeKind | null;
  data: readonly TData[];
  optionsRef: { readonly current: TreeDataOptions<TData> | undefined };
  treeRef: TreeRef<TData>;
  getRowId: (row: TData, index: number) => string;
  columns: ReadonlyArray<GridColumnDef<TData>>;
  /** Filter on the client (false when the server filters). */
  clientFiltering: boolean;
  columnFilters: FilterItem[];
  globalFilter: string;
  setExpanded: (updater: ExpandedState | ((prev: ExpandedState) => ExpandedState)) => void;
}

/**
 * Step 2 (once the rows are known): builds the tree, filters it on the client,
 * assigns ids and opens the default-expanded rows. A ref: null without tree data.
 */
export function useTreeModel<TData extends RowData>(
  params: MaybeRefOrGetter<UseTreeModelParams<TData>>,
): ComputedRef<TreeState<TData> | null> {
  const p = () => toValue(params);
  // Stable holders, taken once (React reads them through refs too).
  const { optionsRef, treeRef } = p();
  const getRowIdRef = latest(() => p().getRowId);
  const kind = computed(() => p().kind);
  const data = computed(() => p().data);
  const columns = computed(() => p().columns);
  const clientFiltering = computed(() => p().clientFiltering);
  const columnFilters = computed(() => p().columnFilters);
  const globalFilter = computed(() => p().globalFilter);

  // Rebuilt only for new data or another kind of tree, as React's memo: new option functions alone don't rebuild it.
  const model = computed(() => {
    if (!kind.value) return null;
    const opts = optionsRef.current;
    let source: TreeSource<TData>;
    if (kind.value === 'path' && opts?.getDataPath) {
      const get = opts.getDataPath;
      source = { kind: 'path', getDataPath: (row) => get(row) };
    } else if (kind.value === 'children' && opts?.getChildren) {
      const get = opts.getChildren;
      source = { kind: 'children', getChildren: (row) => get(row) };
    } else if (kind.value === 'parentId' && opts?.getParentId) {
      const get = opts.getParentId;
      source = { kind: 'parentId', getParentId: (row) => get(row), getRowId: (row, i) => getRowIdRef.current(row, i) };
    } else return null;
    return buildTree(data.value, source, () => Object.freeze({}) as TData);
  });
  // Column accessors read the tree through this holder; set before anything reads the new rows.
  watch(
    model,
    (m) => {
      treeRef.current = m;
    },
    { immediate: true, flush: 'sync' },
  );

  // Ids: fillers get a path-based id; real rows use getRowId with their index among siblings.
  const ids = computed(() => {
    const m = model.value;
    const map = new Map<TData, string>();
    const byId = new Map<string, TData>();
    if (!m) return { map, byId, all: [] as string[] };
    const assign = (list: readonly TData[]) =>
      list.forEach((node, i) => {
        const id = m.fillerIds.get(node) ?? getRowIdRef.current(node, i);
        map.set(node, id);
        byId.set(id, node);
        assign(m.children.get(node) ?? []);
      });
    assign(m.roots);
    return { map, byId, all: m.all.map((n) => map.get(n) ?? '') };
  });

  // Getters for client-side filtering: every leaf column with an accessor.
  const getters = computed(() => {
    const out: { id: string; get: (row: TData) => unknown; global: boolean }[] = [];
    const walk = (defs: ReadonlyArray<ColumnDefShape>) =>
      defs.forEach((d) => {
        if (d.columns?.length) walk(d.columns);
        else if (typeof d.accessorFn === 'function') {
          const fn = d.accessorFn as (row: TData, index: number) => unknown;
          out.push({ id: resolveColumnId(d), get: (row) => fn(row, 0), global: d.enableGlobalFilter !== false });
        }
      });
    walk(columns.value.map(asShape));
    return out;
  });

  // Re-read on every change, like React reading the ref each render; a boolean, so filtering reruns only when it flips.
  const excludeChildren = computed(() => {
    void p();
    return optionsRef.current?.excludeChildrenWhenFiltering ?? false;
  });
  const visible = computed<VisibleTree<TData> | null>(() => {
    const m = model.value;
    if (!m) return null;
    const filters = clientFiltering.value ? columnFilters.value.filter((f) => isColumnFilterValue(f.value)) : [];
    const search = clientFiltering.value ? globalFilter.value.trim() : '';
    if (!filters.length && !search) return { roots: m.roots, children: m.children };
    const byId = new Map(getters.value.map((g) => [g.id, g.get]));
    const matches = (row: TData) =>
      filters.every((f) => {
        const get = byId.get(f.id);
        return !get || !isColumnFilterValue(f.value) || matchFilter(get(row), f.value);
      }) && (!search || getters.value.some((g) => g.global && matchGlobal(g.get(row), search)));
    return filterTree(m, matches, excludeChildren.value);
  });

  // Open the default-expanded rows the first time each parent appears; after
  // that the user's own expand/collapse choices are kept across data updates.
  const seen = new Set<string>();
  watch(
    [model, ids],
    ([m, { map }]) => {
      if (!m) return;
      const opts = optionsRef.current;
      const idOf = (row: TData) => map.get(row) ?? '';
      const open = defaultExpandedIds(m, idOf, opts?.defaultExpanded ?? 0, opts?.isOpenByDefault).filter((id) => !seen.has(id));
      for (const node of m.all) if (m.children.get(node)?.length) seen.add(idOf(node));
      if (open.length) {
        p().setExpanded((prev) => (prev === true ? prev : { ...prev, ...Object.fromEntries(open.map((id) => [id, true])) }));
      }
    },
    // Synchronous, like React's layout effect: the rows open before anything reads them.
    { immediate: true, flush: 'sync' },
  );

  return computed(() => {
    const m = model.value;
    const v = visible.value;
    if (!m || !v) return null;
    const { map, byId, all } = ids.value;
    return {
      model: m,
      visible: v,
      idOf: (row: TData) => map.get(row) ?? '',
      nodeById: byId,
      allIds: all,
    };
  });
}
