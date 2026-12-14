import { QueryClient, VueQueryPlugin } from '@tanstack/vue-query';
import { describe, expect, it, vi } from 'vitest';
import { renderHook, waitFor } from '../renderHook';
import { useGridInfiniteQuery } from '../../src/vueQuery';
import type { FetchPageParams } from '../../src';

// Twin of React's ReactQueryAdapter test (same file name); the adapter is `@gridwise/vue/vue-query` on Vue Query.
const withClient = () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return { plugins: [[VueQueryPlugin, { queryClient: client }]] as never };
};

describe('useGridInfiniteQuery', () => {
  it('passes each page its pageIndex, also when React Query refetches every page', async () => {
    const fetchPage = vi.fn(async (p: FetchPageParams) => ({ rows: [{ id: String(p.pageIndex) }], nextCursor: { after: p.pageIndex } }));
    const { result } = renderHook(() => useGridInfiniteQuery<{ id: string }>({ queryKey: ['t'], fetchPage }), { global: withClient() });
    await waitFor(() => expect(result.current.dataSource.value.rows).toHaveLength(1));
    result.current.dataSource.value.fetchNextPage();
    await waitFor(() => expect(result.current.dataSource.value.rows).toHaveLength(2));
    expect(fetchPage.mock.calls.map((c) => c[0].pageIndex)).toEqual([0, 1]);
    // A refetch reloads page 0 then page 1 again, with cursors rebuilt as new objects.
    result.current.dataSource.value.retry();
    await waitFor(() => expect(fetchPage).toHaveBeenCalledTimes(4));
    expect(fetchPage.mock.calls.map((c) => c[0].pageIndex)).toEqual([0, 1, 0, 1]);
  });

  // Vue only: the grid's sort and filter events reach the query through `gridProps`, and each combination is a new
  // query from page 0 (React's spread `onSortChange`/`onFilterChange` props; Vue binds them as listeners).
  it('a sort or filter change from the grid queries again from page 0 with that sort and filter', async () => {
    const fetchPage = vi.fn(async (p: FetchPageParams) => ({ rows: [{ id: `${p.pageIndex}` }], nextCursor: null }));
    const { result } = renderHook(() => useGridInfiniteQuery<{ id: string }>({ queryKey: ['s'], fetchPage, pageSize: 25 }), {
      global: withClient(),
    });
    await waitFor(() => expect(fetchPage).toHaveBeenCalledTimes(1));
    result.current.gridProps.onSortChange([{ id: 'name', desc: true }]);
    await waitFor(() => expect(fetchPage).toHaveBeenCalledTimes(2));
    expect(fetchPage.mock.calls[1]![0]).toMatchObject({ pageIndex: 0, pageSize: 25, sorting: [{ id: 'name', desc: true }] });
    result.current.gridProps.onFilterChange([], 'ada');
    await waitFor(() => expect(fetchPage).toHaveBeenCalledTimes(3));
    expect(fetchPage.mock.calls[2]![0]).toMatchObject({ pageIndex: 0, globalFilter: 'ada', sorting: [{ id: 'name', desc: true }] });
    expect(result.current.query.value).toMatchObject({ globalFilter: 'ada' });
    // No next cursor: fetchNextPage does nothing.
    result.current.dataSource.value.fetchNextPage();
    await new Promise((r) => setTimeout(r, 20));
    expect(fetchPage).toHaveBeenCalledTimes(3);
  });

  it('reports the last page\'s totalCount and a failed page as an error', async () => {
    let fail = false;
    const fetchPage = vi.fn(async () => {
      if (fail) throw new Error('down');
      return { rows: [{ id: 'a' }], nextCursor: null, totalCount: 42 };
    });
    const { result } = renderHook(() => useGridInfiniteQuery<{ id: string }>({ queryKey: ['e'], fetchPage }), { global: withClient() });
    await waitFor(() => expect(result.current.dataSource.value.totalCount).toBe(42));
    fail = true;
    result.current.dataSource.value.retry();
    await waitFor(() => expect(result.current.dataSource.value.error).toBeInstanceOf(Error));
  });

  // Vue only: the grid calls fetchNextPage on every scroll near the end; one in flight must not start another.
  it('fetchNextPage while the next page is still loading starts no second request', async () => {
    let release: () => void = () => {};
    const fetchPage = vi.fn(async (p: FetchPageParams) => {
      if (p.pageIndex === 1) await new Promise<void>((r) => (release = r));
      return { rows: [{ id: String(p.pageIndex) }], nextCursor: { after: p.pageIndex } };
    });
    const { result } = renderHook(() => useGridInfiniteQuery<{ id: string }>({ queryKey: ['g'], fetchPage }), { global: withClient() });
    await waitFor(() => expect(result.current.dataSource.value.rows).toHaveLength(1));
    result.current.dataSource.value.fetchNextPage();
    await waitFor(() => expect(fetchPage).toHaveBeenCalledTimes(2));
    result.current.dataSource.value.fetchNextPage();
    result.current.dataSource.value.fetchNextPage();
    await new Promise((r) => setTimeout(r, 20));
    expect(fetchPage).toHaveBeenCalledTimes(2);
    release();
    await waitFor(() => expect(result.current.dataSource.value.rows).toHaveLength(2));
  });
});
