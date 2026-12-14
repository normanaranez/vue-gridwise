import { computed, shallowRef, toValue, watch, type MaybeRefOrGetter } from 'vue';
import { isServerRendering } from '../../core/ssr';
import type { FetchPage, FilterItem, SortItem } from '../../types';
import { sameCursor, stableStringify } from '../persistence/config';

export interface DataQuery {
  sorting: SortItem[];
  columnFilters: FilterItem[];
  globalFilter: string;
  grouping: string[];
}

const EMPTY_KEYS: string[] = [];

export type InfiniteStatus = 'idle' | 'loading' | 'loadingMore' | 'error' | 'success';

export interface InfiniteRowsState<TData> {
  rows: TData[];
  status: InfiniteStatus;
  error: unknown;
  hasNextPage: boolean;
  totalCount: number | undefined;
  /** Number of pages loaded so far. */
  pageCount: number;
}

export interface InfiniteRowsApi<TData> extends InfiniteRowsState<TData> {
  fetchNextPage: () => void;
  retry: () => void;
  refresh: () => void;
  isFetching: boolean;
}

export interface UseInfiniteRowsOptions<TData> {
  fetchPage: FetchPage<TData> | undefined;
  pageSize: number;
  query: DataQuery;
  /** When false, nothing is fetched and the status stays 'idle'. Default true. */
  enabled?: boolean;
  /** Passed to `fetchPage` as `groupKeys`. Default []. */
  groupKeys?: string[];
  /** The error text when an empty page's `nextCursor` doesn't move (`locale.serverCursorStuck`). */
  stuckCursorMessage: string;
  /** Pagination: load only this page, replacing the rows, instead of appending pages as the user scrolls. */
  paged?: { pageIndex: number };
}

/**
 * Loads pages from `fetchPage` on demand. Only one request is in flight at a
 * time; when the query (sort/filter/search) changes the in-flight request is
 * aborted and loading restarts from the first page.
 */
export function useInfiniteRows<TData>(options: MaybeRefOrGetter<UseInfiniteRowsOptions<TData>>): InfiniteRowsApi<TData> {
  const opts = () => toValue(options);
  const fetchPage = () => {
    const o = opts();
    return o.enabled === false ? undefined : o.fetchPage;
  };
  // Compared by value: an equal query with a new identity must not refetch.
  const queryKey = computed(() => stableStringify(opts().query));
  const pageSize = () => opts().pageSize;
  const pagedIndex = () => opts().paged?.pageIndex;

  const state = shallowRef<InfiniteRowsState<TData>>({
    rows: [],
    status: fetchPage() ? 'loading' : 'idle',
    error: null,
    hasNextPage: !!fetchPage(),
    totalCount: undefined,
    pageCount: 0,
  });
  const setState = (fn: (s: InfiniteRowsState<TData>) => InfiniteRowsState<TData>) => {
    state.value = fn(state.value);
  };

  let cursor: unknown;
  let inFlight: AbortController | null = null;
  let generation = 0;
  // Pagination: the cursor that leads to each page, learnt from the page before it.
  const cursors = new Map<number, unknown>();

  const load = (first: boolean) => {
    const fetcher = fetchPage();
    if (!fetcher) return;
    if (inFlight && !first) return; // prevent duplicate requests
    inFlight?.abort();
    const controller = new AbortController();
    inFlight = controller;
    const paged = pagedIndex();
    const gen = first ? ++generation : generation;
    if (first) cursor = undefined;
    if (paged !== undefined) cursor = cursors.get(paged);
    setState((s) =>
      first
        ? // A new page keeps the known total, so the pager doesn't lose "of 3" and its Last button while it loads.
          { rows: [], status: 'loading', error: null, hasNextPage: true, totalCount: paged !== undefined ? s.totalCount : undefined, pageCount: 0 }
        : { ...s, status: 'loadingMore', error: null },
    );
    const { query: q, groupKeys = EMPTY_KEYS } = opts();
    const asked = cursor;
    const index = paged ?? (first ? 0 : state.value.pageCount);
    fetcher({
      pageParam: asked,
      pageIndex: index,
      pageSize: pageSize(),
      sorting: q.sorting,
      columnFilters: q.columnFilters,
      globalFilter: q.globalFilter,
      grouping: q.grouping,
      groupKeys,
      signal: controller.signal,
    }).then(
      (result) => {
        if (controller.signal.aborted || gen !== generation) return;
        inFlight = null;
        // An empty page that points back at itself would be requested forever: show it as a failed load.
        if (paged !== undefined && result.nextCursor != null) cursors.set(paged + 1, result.nextCursor);
        if (paged === undefined && !first && !result.rows.length && result.nextCursor != null && sameCursor(result.nextCursor, asked)) {
          setState((s) => ({ ...s, status: 'error', error: new Error(opts().stuckCursorMessage) }));
          return;
        }
        cursor = result.nextCursor ?? undefined;
        const hasNextPage = result.nextCursor !== null && result.nextCursor !== undefined;
        setState((s) => ({
          rows: s.rows.concat(result.rows),
          status: 'success',
          error: null,
          hasNextPage,
          totalCount: result.totalCount ?? s.totalCount,
          pageCount: s.pageCount + 1,
        }));
      },
      (error: unknown) => {
        if (controller.signal.aborted || gen !== generation) return;
        inFlight = null;
        setState((s) => ({ ...s, status: 'error', error }));
      },
    );
  };

  // Cursors belong to one query and one page size: with another page size they point into the wrong rows.
  let lastQuery = `${queryKey.value}|${pageSize()}`;

  // First page, and a fresh first page whenever the query changes (with pagination, the page shown).
  // One pre-flush watcher, not sync ones: a filter change that also resets the page index sends one request.
  const onServer = isServerRendering();
  watch(
    [queryKey, fetchPage, pageSize, pagedIndex],
    ([key, fetcher, size], _old, onCleanup) => {
      // A new query starts over: the cursors learnt for the old one lead elsewhere.
      if (lastQuery !== `${key}|${size}`) {
        lastQuery = `${key}|${size}`;
        cursors.clear();
      }
      // Server rendering shows the loading state; the browser loads (React's effect never runs on the server).
      if (!fetcher || onServer) return;
      load(true);
      onCleanup(() => {
        inFlight?.abort();
        inFlight = null;
      });
    },
    { immediate: true },
  );

  const fetchNextPage = () => {
    const s = state.value;
    // Pages replace each other; the body's "near the end" check must not append the next one.
    if (pagedIndex() !== undefined || !s.hasNextPage || s.status === 'error' || inFlight) return;
    load(false);
  };

  // Getters, so a caller holding the returned object always reads the current state.
  return {
    get rows() {
      return state.value.rows;
    },
    get status() {
      return state.value.status;
    },
    get error() {
      return state.value.error;
    },
    get hasNextPage() {
      return state.value.hasNextPage;
    },
    get totalCount() {
      return state.value.totalCount;
    },
    get pageCount() {
      return state.value.pageCount;
    },
    get isFetching() {
      return state.value.status === 'loading' || state.value.status === 'loadingMore';
    },
    fetchNextPage,
    retry: () => load(state.value.pageCount === 0),
    refresh: () => load(true),
  };
}

/** True when the last rendered row is within `threshold` rows of the end. */
export function isNearEnd(lastVisibleIndex: number, rowCount: number, threshold: number): boolean {
  return rowCount === 0 || lastVisibleIndex >= rowCount - 1 - threshold;
}
