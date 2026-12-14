// Vue-only: React tests this hook through <DataGrid> (ServerGrouping.test.tsx, ported in Phase 4); these pin the
// composable on its own so the port is checked before the grid exists.
import { shallowRef } from 'vue';
import type { ExpandedState } from '@tanstack/vue-table';
import { act, renderHook } from '../renderHook';
import { MAX_IN_FLIGHT, useServerGroups } from '../../src/features/grouping/useServerGroups';
import type { DataQuery } from '../../src/features/infinite/useInfiniteRows';
import type { FetchGroups, FetchGroupsParams, FetchPage, FetchPageParams, GroupResult } from '../../src';
import { isServerNode, type ServerNode } from '../../src/features/grouping/serverGroups';

interface Item {
  id: string;
}
type Groups = { groups: GroupResult[]; nextCursor?: unknown };

function held<P, R>() {
  const calls: { params: P; resolve: (r: R) => void; reject: (e: unknown) => void }[] = [];
  const fn = vi.fn((params: P) => new Promise<R>((resolve, reject) => calls.push({ params, resolve, reject })));
  return { fn, calls, last: () => calls.at(-1)! };
}

const query = (globalFilter = ''): DataQuery => ({ sorting: [], columnFilters: [], globalFilter, grouping: ['city'] });
const settle = () => act(async () => { await Promise.resolve(); await Promise.resolve(); });

function setup(initial: { enabled?: boolean; query?: DataQuery; grouping?: string[]; defaultExpanded?: number } = {}) {
  const groups = held<FetchGroupsParams, Groups>();
  const pages = held<FetchPageParams, { rows: Item[]; nextCursor?: unknown }>();
  const expanded = shallowRef<ExpandedState>({});
  const hook = renderHook(
    (props: { enabled: boolean; query: DataQuery; grouping: string[] }) =>
      useServerGroups<Item>(() => ({
        enabled: props.enabled,
        fetchGroups: groups.fn as unknown as FetchGroups,
        fetchPage: pages.fn as unknown as FetchPage<Item>,
        grouping: props.grouping,
        query: props.query,
        pageSize: 2,
        defaultExpanded: initial.defaultExpanded ?? 0,
        expanded: expanded.value,
        setExpanded: (u) => {
          expanded.value = typeof u === 'function' ? u(expanded.value) : u;
        },
        stuckCursorMessage: 'stuck',
      })),
    { initialProps: { enabled: initial.enabled ?? true, query: initial.query ?? query(), grouping: initial.grouping ?? ['city'] } },
  );
  return { ...hook, groups, pages, expanded };
}

const g = (key: string, count = 1): GroupResult => ({ key, count });
const groupNodes = (roots: unknown[]) => roots.filter((n): n is ServerNode => isServerNode(n) && n.__dgServer === 'group');

test('loads the top level of groups when enabled, with the query and groupKeys []', async () => {
  const { result, groups } = setup();
  expect(groups.fn).toHaveBeenCalledTimes(1);
  expect(groups.last().params).toMatchObject({ groupKeys: [], pageSize: 2, grouping: ['city'] });
  expect(result.current.value?.status).toBe('loading');
  groups.last().resolve({ groups: [g('Oslo', 2), g('Rome', 3)], nextCursor: null });
  await settle();
  const api = result.current.value!;
  expect(api.status).toBe('success');
  expect(api.totalCount).toBe(5);
  expect(groupNodes(api.tree.roots).map((n) => n.id)).toHaveLength(2);
});

test('is null and fetches nothing while disabled', () => {
  const { result, groups } = setup({ enabled: false });
  expect(result.current.value).toBeNull();
  expect(groups.fn).not.toHaveBeenCalled();
});

test('a query change aborts the request in flight and reloads the top level; the late answer is ignored', async () => {
  const { result, groups, rerender } = setup();
  const first = groups.last();
  await rerender({ enabled: true, query: query('x'), grouping: ['city'] });
  expect(first.params.signal.aborted).toBe(true);
  expect(groups.fn).toHaveBeenCalledTimes(2);
  expect(groups.last().params.globalFilter).toBe('x');
  first.resolve({ groups: [g('Stale')], nextCursor: null });
  await settle();
  expect(result.current.value?.status).toBe('loading');
  groups.last().resolve({ groups: [g('Fresh')], nextCursor: null });
  await settle();
  expect(result.current.value?.topGroups.map((x) => x.key)).toEqual(['Fresh']);
});

test('an equal query with a new identity does not reload', async () => {
  const { groups, rerender } = setup();
  await rerender({ enabled: true, query: query(), grouping: ['city'] });
  expect(groups.fn).toHaveBeenCalledTimes(1);
});

test('loadMore on a "more" node appends the next page of groups', async () => {
  const { result, groups } = setup();
  groups.last().resolve({ groups: [g('A'), g('B')], nextCursor: 'c1' });
  await settle();
  const more = result.current.value!.tree.roots.find((n): n is ServerNode => isServerNode(n) && n.__dgServer === 'more')!;
  act(() => result.current.value!.loadMore(more));
  expect(groups.last().params).toMatchObject({ pageParam: 'c1', pageIndex: 1 });
  groups.last().resolve({ groups: [g('C')], nextCursor: null });
  await settle();
  expect(result.current.value!.topGroups.map((x) => x.key)).toEqual(['A', 'B', 'C']);
});

test('an opened last-level group loads its rows through fetchPage with its groupKeys', async () => {
  const { result, groups, pages, expanded } = setup();
  groups.last().resolve({ groups: [g('Oslo', 2)], nextCursor: null });
  await settle();
  const oslo = groupNodes(result.current.value!.tree.roots)[0]!;
  expanded.value = { [oslo.id]: true };
  // The tree rebuilds with the new expansion: read the node again.
  const opened = groupNodes(result.current.value!.tree.roots)[0]!;
  const placeholder = result.current.value!.tree.children.get(opened)!.find((n): n is ServerNode => isServerNode(n))!;
  act(() => result.current.value!.loadMore(placeholder));
  expect(pages.last().params.groupKeys).toEqual(['Oslo']);
  pages.last().resolve({ rows: [{ id: 'r1' }, { id: 'r2' }], nextCursor: null });
  await settle();
  expect(result.current.value!.loadedRows(['Oslo']).map((r) => r.id)).toEqual(['r1', 'r2']);
  expect(result.current.value!.loadedRows().map((r) => r.id)).toEqual(['r1', 'r2']);
});

test(`runs at most ${MAX_IN_FLIGHT} requests at once and queues the rest`, async () => {
  const { result, groups, pages, expanded } = setup();
  const keys = Array.from({ length: MAX_IN_FLIGHT + 2 }, (_, i) => `k${i}`);
  groups.last().resolve({ groups: keys.map((k) => g(k)), nextCursor: null });
  await settle();
  const nodes = groupNodes(result.current.value!.tree.roots);
  expanded.value = Object.fromEntries(nodes.map((n) => [n.id, true]));
  // Each load rebuilds the tree, so take every placeholder first.
  const { tree } = result.current.value!;
  const placeholders = groupNodes(tree.roots).map((n) => tree.children.get(n)!.find((c): c is ServerNode => isServerNode(c))!);
  act(() => {
    for (const placeholder of placeholders) result.current.value!.loadMore(placeholder);
  });
  expect(pages.fn).toHaveBeenCalledTimes(MAX_IN_FLIGHT);
  pages.calls[0]!.resolve({ rows: [], nextCursor: null });
  await settle();
  expect(pages.fn).toHaveBeenCalledTimes(MAX_IN_FLIGHT + 1);
});

test('groupDefaultExpanded opens groups above that depth once, never a last-level group', async () => {
  const { groups, expanded } = setup({ grouping: ['city', 'team'], defaultExpanded: -1 });
  groups.last().resolve({ groups: [g('Oslo')], nextCursor: null });
  await settle();
  expect(Object.keys(expanded.value as Record<string, boolean>)).toHaveLength(1);
  // The user closes it: it stays closed when the groups change.
  expanded.value = {};
  await settle();
  expect(expanded.value).toEqual({});
});

test('turning grouping off aborts its requests', async () => {
  const { groups, rerender } = setup();
  const first = groups.last();
  await rerender({ enabled: false, query: query(), grouping: ['city'] });
  expect(first.params.signal.aborted).toBe(true);
});

test('unmount aborts the requests in flight', () => {
  const { groups, unmount } = setup();
  unmount();
  expect(groups.last().params.signal.aborted).toBe(true);
});
