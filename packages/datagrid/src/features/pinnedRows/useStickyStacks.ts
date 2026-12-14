import { onBeforeUnmount, onMounted, shallowRef, watch, type Ref, type WatchSource } from 'vue';

export interface StickyStacks {
  top: number;
  bottom: number;
}

/**
 * Heights of the sticky blocks at the top (header, pinned top rows) and bottom
 * (pinned bottom rows, totals) of the scroll element, measured because borders
 * and header rows make them differ from a multiple of the row height.
 */
export function useStickyStacks(scrollRef: Ref<HTMLElement | null>, deps: WatchSource[]): Readonly<Ref<StickyStacks>> {
  const size = shallowRef<StickyStacks>({ top: 0, bottom: 0 });
  let observer: ResizeObserver | null = null;
  const setup = () => {
    observer?.disconnect();
    observer = null;
    const el = scrollRef.value;
    if (!el) return;
    const find = (side: string) => el.querySelector<HTMLElement>(`:scope > [data-dg-sticky="${side}"]`);
    const measure = () => {
      const next = { top: find('top')?.offsetHeight ?? 0, bottom: find('bottom')?.offsetHeight ?? 0 };
      const prev = size.value;
      if (prev.top !== next.top || prev.bottom !== next.bottom) size.value = next;
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    observer = new ResizeObserver(measure);
    for (const side of ['top', 'bottom']) {
      const node = find(side);
      if (node) observer.observe(node);
    }
  };
  // React's layout effect: after the DOM is updated, before paint.
  onMounted(() => {
    setup();
    watch(deps, setup, { flush: 'post' });
  });
  onBeforeUnmount(() => observer?.disconnect());
  return size;
}
