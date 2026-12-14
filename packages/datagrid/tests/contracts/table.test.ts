/**
 * What `useDataGrid` relies on from `@tanstack/vue-table` 9: options pushed with `table.setOptions` are read
 * synchronously (the grid syncs them in a sync watcher, so `grid.rows` is current right after an action, as React's
 * `act` makes it), controlled state round-trips through `on*Change`, and row-model reads are tracked by `computed`.
 */
import { computed, effectScope, shallowRef } from 'vue';
import { useTable, type SortingState } from '@tanstack/vue-table';
import { gridFeatures } from '../../src/core/features';

interface Row {
  id: string;
  n: number;
}
const columns = [{ accessorKey: 'n', header: 'N' }];
const rowsOf = (ns: number[]): Row[] => ns.map((n) => ({ id: `r${n}`, n }));

function setup(data: Row[]) {
  const scope = effectScope();
  const sorting = shallowRef<SortingState>([]);
  const table = scope.run(() =>
    useTable<typeof gridFeatures, Row>({
      features: gridFeatures,
      columns,
      data,
      getRowId: (r) => r.id,
      state: { sorting: sorting.value },
      onSortingChange: (u) => {
        sorting.value = typeof u === 'function' ? u(sorting.value) : u;
      },
    }),
  )!;
  const push = (patch: Record<string, unknown>) => table.setOptions((prev) => ({ ...prev, ...patch }));
  return { table, sorting, push, scope };
}

const ns = (table: ReturnType<typeof setup>['table']) => table.getRowModel().rows.map((r) => r.original.n);

test('new data pushed with setOptions is in the row model right away', () => {
  const { table, push } = setup(rowsOf([1, 2]));
  expect(ns(table)).toEqual([1, 2]);
  push({ data: rowsOf([3]) });
  expect(ns(table)).toEqual([3]);
});

test('controlled sorting: the change handler gets the next state, and pushed state sorts the rows', () => {
  const { table, sorting, push } = setup(rowsOf([2, 1, 3]));
  table.getColumn('n')!.toggleSorting(true);
  expect(sorting.value).toEqual([{ id: 'n', desc: true }]);
  // Not sorted until the state is pushed back: the grid owns the state.
  push({ state: { sorting: sorting.value } });
  expect(ns(table)).toEqual([3, 2, 1]);
});

test('a computed over the row model re-evaluates after setOptions', () => {
  const { table, push, scope } = setup(rowsOf([1]));
  const count = scope.run(() => computed(() => table.getRowModel().rows.length))!;
  expect(count.value).toBe(1);
  push({ data: rowsOf([1, 2, 3]) });
  expect(count.value).toBe(3);
});
