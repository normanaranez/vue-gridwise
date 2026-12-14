/**
 * React Testing Library's `renderHook` / `act` / `waitFor`, for composables, so React's hook
 * tests port with their bodies intact.
 *
 * - The composable runs once, in a mounted component's setup (lifecycle hooks work).
 * - `props` is a `shallowReactive` object: read it inside a getter option to see `rerender`.
 * - `result.current` is the value the composable returned; composables return getters, so
 *   it reads live state the way React's re-rendered value does.
 * - Mounted hooks are unmounted after each test, like RTL's automatic cleanup.
 * - `global` (plugins, provide) stands in for RTL's `wrapper`, e.g. Vue Query's plugin for a `QueryClientProvider`.
 * - `rerender` returns a promise that settles after Vue's next tick: RTL flushes effects inside
 *   `act` synchronously, Vue runs watchers on the next tick. Await it before asserting on what
 *   a watcher does (a fetch, an abort); reads of computed state are live without it.
 */
import { mount, type MountingOptions } from '@vue/test-utils';
import { defineComponent, nextTick, shallowReactive } from 'vue';

export { waitFor } from '@testing-library/vue';

const mounted = new Set<() => void>();
afterEach(() => {
  for (const unmount of mounted) unmount();
});

export interface RenderHookResult<P, R> {
  result: { readonly current: R };
  rerender: (props?: P) => Promise<void>;
  unmount: () => void;
}

export function renderHook<P extends object, R>(
  cb: (props: P) => R,
  options: { initialProps?: P; global?: MountingOptions<unknown>['global'] } = {},
): RenderHookResult<P, R> {
  const props = shallowReactive({ ...options.initialProps }) as P;
  let value: R | undefined;
  const Host = defineComponent({
    setup() {
      value = cb(props);
      return () => null;
    },
  });
  const wrapper = mount(Host, { global: options.global });
  const unmount = () => {
    if (!mounted.delete(unmount)) return;
    wrapper.unmount();
  };
  mounted.add(unmount);
  return {
    result: {
      get current() {
        return value as R;
      },
    },
    rerender: (next) => {
      if (!next) return nextTick();
      const target = props as Record<string, unknown>;
      for (const key of Object.keys(target)) if (!(key in next)) delete target[key];
      Object.assign(target, next);
      return nextTick();
    },
    unmount,
  };
}

/** Runs `fn`. Async work returns a promise that settles after it and Vue's next tick. */
export function act(fn: () => Promise<unknown>): Promise<void>;
export function act(fn: () => unknown): void;
export function act(fn: () => unknown): void | Promise<void> {
  const out = fn();
  if (out && typeof (out as Promise<unknown>).then === 'function') return (out as Promise<unknown>).then(() => nextTick());
  return undefined;
}
