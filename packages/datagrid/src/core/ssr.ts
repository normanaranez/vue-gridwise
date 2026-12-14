import { getCurrentInstance, inject, ssrContextKey } from 'vue';

/**
 * True while the calling component renders on the server. Vue runs `immediate` watchers during setup there too;
 * React's effects never run on the server, so first loads and storage reads that React does in effects check this.
 * Call it in setup.
 */
export function isServerRendering(): boolean {
  return !!getCurrentInstance() && inject(ssrContextKey, null) !== null;
}
