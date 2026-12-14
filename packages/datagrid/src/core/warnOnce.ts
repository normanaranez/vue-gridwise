import { watch } from 'vue';

const warned = new Set<string>();

const isDev = (): boolean => {
  const env = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env;
  return env?.NODE_ENV !== 'production';
};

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

/** Logs `message` once per page load, in development only. */
export function warnOnce(message: string): void {
  if (warned.has(message) || !isDev()) return;
  warned.add(message);
  console.warn(message);
}

/** Test helper: forget which warnings were logged. */
export function resetWarnings(): void {
  warned.clear();
}
