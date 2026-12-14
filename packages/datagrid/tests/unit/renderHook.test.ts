import { computed, onBeforeUnmount, ref, toValue, watch, type MaybeRefOrGetter } from 'vue';
import { act, renderHook } from '../renderHook';

function useCounter(options: MaybeRefOrGetter<{ step: number }>) {
  const count = ref(0);
  const step = computed(() => toValue(options).step);
  return {
    get count() {
      return count.value;
    },
    get step() {
      return step.value;
    },
    add: () => (count.value += step.value),
  };
}

test('result.current reads the composable state after act', () => {
  const { result } = renderHook(() => useCounter({ step: 2 }));
  act(() => result.current.add());
  act(() => result.current.add());
  expect(result.current.count).toBe(4);
});

test('rerender replaces the props a getter option reads', () => {
  const { result, rerender } = renderHook((p: { step: number }) => useCounter(() => ({ step: p.step })), { initialProps: { step: 1 } });
  expect(result.current.step).toBe(1);
  rerender({ step: 5 });
  expect(result.current.step).toBe(5);
});

test('unmount runs onBeforeUnmount', () => {
  const cleanup = vi.fn();
  const { unmount } = renderHook(() => onBeforeUnmount(cleanup));
  expect(cleanup).not.toHaveBeenCalled();
  unmount();
  expect(cleanup).toHaveBeenCalledOnce();
});

test('act returns a promise for async work and resolves after it', async () => {
  let done = false;
  await act(async () => {
    await Promise.resolve();
    done = true;
  });
  expect(done).toBe(true);
});

test('an awaited rerender has run the watchers that read the new props', async () => {
  const seen = vi.fn();
  const { rerender } = renderHook((props: { step: number }) => watch(() => props.step, seen), { initialProps: { step: 1 } });
  await rerender({ step: 2 });
  expect(seen).toHaveBeenCalledOnce();
  expect(seen.mock.calls[0]?.[0]).toBe(2);
});
