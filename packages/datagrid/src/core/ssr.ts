import { getCurrentInstance, inject, onMounted, shallowRef, ssrContextKey, type Ref } from 'vue';

/**
 * True while the calling component renders on the server. Vue runs `immediate` watchers during setup there too;
 * React's effects never run on the server, so first loads and storage reads that React does in effects check this.
 * Call it in setup.
 */
export function isServerRendering(): boolean {
  return !!getCurrentInstance() && inject(ssrContextKey, null) !== null;
}

/**
 * Whether browser-only state (storage) may be applied yet: `false` on the server and while hydrating server HTML,
 * flipping to `true` once mounted. React reads storage in effects, after hydration; applying it during hydration would
 * render a different layout than the server's HTML. On a plain client mount it's `true` from the start, so sync
 * storage still applies before the first paint, as React's layout effects do. Call it in setup.
 */
export function useClientReady(): Readonly<Ref<boolean>> {
  // Hydration sets the component's element to the server's node before setup runs; a fresh mount has none yet.
  const hydrating = !!getCurrentInstance()?.vnode.el;
  const ready = shallowRef(!isServerRendering() && !hydrating);
  if (!ready.value) onMounted(() => (ready.value = true));
  return ready;
}
