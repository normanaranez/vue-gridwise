/**
 * Vue Query adapter (`@gridwise/vue/vue-query`): drives the grid's infinite loading with `useInfiniteQuery`, so pages
 * are cached and shared like any other query. React's `@gridwise/react/react-query`, on `@tanstack/vue-query`.
 */
import { computed, shallowRef, toValue, type ComputedRef, type MaybeRefOrGetter, type Ref } from 'vue';
import { useInfiniteQuery, type QueryKey } from '@tanstack/vue-query';
import type { ExternalDataSource, FetchPage, FetchPageResult, FilterItem, SortItem } from './types';
import type { DataQuery } from './features/infinite/useInfiniteRows';
import { stableStringify } from './features/persistence/config';

/** Options for `useGridInfiniteQuery`. */
export interface UseGridInfiniteQueryOptions<TData> {
  /** Base query key. The grid's sort and filters are appended, so each combination is cached separately. */
  queryKey: MaybeRefOrGetter<QueryKey>;
  /** Loads one page of rows; the same function the grid's `fetchPage` prop takes. */
  fetchPage: FetchPage<TData>;
  /** Rows per page. @default 100 */
  pageSize?: number;
  /** Vue Query `staleTime` for the pages. Default: Vue Query's own default. */
  staleTime?: number;
}

/** What `useGridInfiniteQuery` returns. */
export interface GridInfiniteQuery<TData> {
  /** Pass to `<DataGrid :data-source="q.dataSource.value" />`. */
  dataSource: ComputedRef<ExternalDataSource<TData>>;
  /** Bind onto `<DataGrid v-bind="q.gridProps" />` so sort and filter changes refetch from page 1. */
  gridProps: {
    onSortChange: (sorting: SortItem[]) => void;
    onFilterChange: (filters: FilterItem[], globalFilter: string) => void;
  };
  /** The sort and filters the current query was made with. */
  query: Readonly<Ref<DataQuery>>;
}

/**
 * Loads server rows for the grid with Vue Query's `useInfiniteQuery`. Pass `dataSource` and bind `gridProps` onto
 * `<DataGrid>`. Needs Vue Query's plugin (`app.use(VueQueryPlugin)`), as React's needs a `QueryClientProvider`.
 */
export function useGridInfiniteQuery<TData>(options: UseGridInfiniteQueryOptions<TData>): GridInfiniteQuery<TData> {
  const { fetchPage, pageSize = 100, staleTime } = options;
  const query = shallowRef<DataQuery>({ sorting: [], columnFilters: [], globalFilter: '', grouping: [] });

  // Vue Query doesn't say which page a cursor is for, so remember it from the page that returned the cursor.
  const pageOfCursor = new Map<string, number>();
  const result = useInfiniteQuery({
    queryKey: computed(() => [...toValue(options.queryKey), query.value]),
    queryFn: async ({ pageParam, signal }): Promise<FetchPageResult<TData>> => {
      const q = query.value;
      const pageIndex = pageParam === undefined ? 0 : (pageOfCursor.get(stableStringify(pageParam)) ?? 0);
      const page = await fetchPage({
        pageParam,
        pageIndex,
        pageSize,
        sorting: q.sorting,
        columnFilters: q.columnFilters,
        globalFilter: q.globalFilter,
        grouping: q.grouping,
        groupKeys: [],
        signal,
      });
      if (page.nextCursor != null) pageOfCursor.set(stableStringify(page.nextCursor), pageIndex + 1);
      return page;
    },
    initialPageParam: undefined as unknown,
    getNextPageParam: (last) => (last.nextCursor === null ? undefined : last.nextCursor),
    ...(staleTime === undefined ? {} : { staleTime }),
  });

  const rows = computed(() => result.data.value?.pages.flatMap((p) => p.rows) ?? []);

  const dataSource = computed<ExternalDataSource<TData>>(() => {
    const pages = result.data.value?.pages;
    const totalCount = pages?.[pages.length - 1]?.totalCount;
    const hasNextPage = result.hasNextPage.value;
    return {
      rows: rows.value,
      hasNextPage,
      isFetching: result.isFetching.value,
      isLoading: result.isLoading.value,
      error: result.error.value,
      fetchNextPage: () => {
        if (result.hasNextPage.value && !result.isFetchingNextPage.value) void result.fetchNextPage();
      },
      retry: () => void result.refetch(),
      ...(totalCount === undefined ? {} : { totalCount }),
    };
  });

  const onSortChange = (sorting: SortItem[]) => (query.value = { ...query.value, sorting });
  const onFilterChange = (columnFilters: FilterItem[], globalFilter: string) =>
    (query.value = { ...query.value, columnFilters, globalFilter });

  return { dataSource, gridProps: { onSortChange, onFilterChange }, query };
}
