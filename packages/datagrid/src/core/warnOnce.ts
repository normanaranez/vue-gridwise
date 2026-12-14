const warned = new Set<string>();

const isDev = (): boolean => {
  const env = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env;
  return env?.NODE_ENV !== 'production';
};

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
