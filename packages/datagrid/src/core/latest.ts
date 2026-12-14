import { watch } from 'vue';

/**
 * React's `ref.current = value` on every render: the latest value, read without Vue tracking it, so a computed that
 * reads it doesn't recompute when it changes (React leaves such refs out of a memo's dependencies on purpose).
 */
export function latest<T>(get: () => T): { readonly current: T } {
  const box = { current: get() };
  watch(
    get,
    (value) => {
      box.current = value;
    },
    { flush: 'sync' },
  );
  return box;
}
