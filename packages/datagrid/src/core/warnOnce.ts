import { watch } from 'vue';
import { warnOnce } from '@gridwise/core';

/** Logs `message` once, in development, the first time `condition` is true. */
export function useWarnOnce(condition: () => boolean, message: string): void {
  watch(
    condition,
    (on) => {
      if (on) warnOnce(message);
    },
    { immediate: true },
  );
}
