import { computed, watch, type Ref } from 'vue';
import { useVirtualizer, type Virtualizer } from '@tanstack/vue-virtual';

export interface GridVirtualizerOptions {
  scrollRef: Ref<HTMLDivElement | null>;
  rowCount: number;
  rowHeight: number;
  getRowHeight?: (index: number) => number;
  getRowKey: (index: number) => string;
  dynamicRowHeight: boolean;
  overscan: number;
  /** Widths of the unpinned (center) columns, in display order. */
  centerColumnSizes: number[];
  startPinnedWidth: number;
  endPinnedWidth: number;
  columnOverscan: number;
  isRtl: boolean;
  /** Header height, so scrolled-to rows are not hidden under the sticky header. */
  headerHeight: number;
  /** Height of the sticky stack at the bottom (pinned bottom rows, totals), so scrolled-to rows stay clear of it. */
  footerHeight?: number;
}

type GridVirtualizer = Virtualizer<HTMLDivElement, HTMLDivElement>;

/**
 * Row and column virtualizers. Pinned columns are rendered outside the column
 * virtualizer and never virtualized away; the virtualizer only sees the center
 * columns, padded by the pinned widths on each side.
 *
 * `options` is read reactively; the virtualizers are refs that change identity-free (`triggerRef`) on every update.
 */
export function useGridVirtualizer(options: () => GridVirtualizerOptions): {
  rowVirtualizer: Readonly<Ref<GridVirtualizer>>;
  columnVirtualizer: Readonly<Ref<GridVirtualizer>>;
} {
  const o = computed(options);

  const rowVirtualizer = useVirtualizer<HTMLDivElement, HTMLDivElement>(
    computed(() => {
      const { scrollRef, rowCount, rowHeight, getRowHeight, getRowKey, dynamicRowHeight, overscan, headerHeight, footerHeight = 0 } = o.value;
      return {
        count: rowCount,
        getScrollElement: () => scrollRef.value,
        estimateSize: getRowHeight ?? (() => rowHeight),
        getItemKey: getRowKey,
        overscan,
        scrollPaddingStart: headerHeight,
        scrollPaddingEnd: footerHeight,
        initialRect: { width: 1024, height: 600 },
        ...(dynamicRowHeight ? { measureElement: (el: HTMLDivElement) => el.getBoundingClientRect().height } : {}),
      };
    }),
  );

  const columnVirtualizer = useVirtualizer<HTMLDivElement, HTMLDivElement>(
    computed(() => {
      const { scrollRef, centerColumnSizes, columnOverscan, startPinnedWidth, endPinnedWidth, isRtl } = o.value;
      return {
        horizontal: true,
        count: centerColumnSizes.length,
        getScrollElement: () => scrollRef.value,
        estimateSize: (i: number) => centerColumnSizes[i] ?? 150,
        overscan: columnOverscan,
        paddingStart: startPinnedWidth,
        paddingEnd: endPinnedWidth,
        isRtl,
        initialRect: { width: 1024, height: 600 },
      };
    }),
  );

  // Column widths change on resize: re-measure the horizontal virtualizer.
  watch(
    () => [o.value.centerColumnSizes.join(','), o.value.startPinnedWidth, o.value.endPinnedWidth],
    () => columnVirtualizer.value.measure(),
  );
  watch(
    () => [o.value.rowHeight, o.value.dynamicRowHeight] as const,
    ([, dynamic]) => {
      if (!dynamic) rowVirtualizer.value.measure();
    },
  );

  return { rowVirtualizer, columnVirtualizer };
}
