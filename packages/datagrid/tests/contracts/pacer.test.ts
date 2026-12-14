/**
 * Contract tests for @tanstack/vue-pacer: the timing React gets from @tanstack/react-pacer's
 * `useDebouncedCallback` (trailing, `wait` 200–300 ms) and `useThrottledCallback` (`wait` 16/100 ms, leading and
 * trailing). The Vue adapter has no `use*Callback` helpers; the grid calls `maybeExecute` on `useDebouncer` /
 * `useThrottler`. These pin that bridge.
 */
import { defineComponent, h } from 'vue';
import { mount } from '@vue/test-utils';
import { useDebouncer, useThrottler } from '@tanstack/vue-pacer';

type Fn = (value: string) => void;

function withDebouncer(fn: Fn, wait: number) {
  let maybeExecute!: Fn;
  const w = mount(
    defineComponent({
      setup() {
        const debouncer = useDebouncer(fn, { wait });
        maybeExecute = (v) => debouncer.maybeExecute(v);
        return () => h('div');
      },
    }),
  );
  return { w, call: (v: string) => maybeExecute(v) };
}

function withThrottler(fn: Fn, wait: number) {
  let maybeExecute!: Fn;
  const w = mount(
    defineComponent({
      setup() {
        const throttler = useThrottler(fn, { wait, leading: true, trailing: true });
        maybeExecute = (v) => throttler.maybeExecute(v);
        return () => h('div');
      },
    }),
  );
  return { w, call: (v: string) => maybeExecute(v) };
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

test('debouncer calls once with the latest args after the wait', () => {
  const fn = vi.fn<Fn>();
  const { w, call } = withDebouncer(fn, 300);
  call('a');
  vi.advanceTimersByTime(100);
  call('b');
  vi.advanceTimersByTime(299);
  expect(fn).not.toHaveBeenCalled();
  vi.advanceTimersByTime(1);
  expect(fn).toHaveBeenCalledTimes(1);
  expect(fn).toHaveBeenCalledWith('b');
  w.unmount();
});

test('throttler runs leading and trailing like useThrottledCallback', () => {
  const fn = vi.fn<Fn>();
  const { w, call } = withThrottler(fn, 16);
  call('a');
  expect(fn).toHaveBeenCalledTimes(1);
  expect(fn).toHaveBeenLastCalledWith('a');
  vi.advanceTimersByTime(5);
  call('b');
  vi.advanceTimersByTime(5);
  call('c');
  expect(fn).toHaveBeenCalledTimes(1);
  vi.advanceTimersByTime(6);
  expect(fn).toHaveBeenCalledTimes(2);
  expect(fn).toHaveBeenLastCalledWith('c');
  w.unmount();
});

test('pending debounced calls are cancelled on unmount', () => {
  const fn = vi.fn<Fn>();
  const { w, call } = withDebouncer(fn, 300);
  call('a');
  w.unmount();
  vi.advanceTimersByTime(1000);
  expect(fn).not.toHaveBeenCalled();
});

test('pending throttled trailing calls are cancelled on unmount', () => {
  const fn = vi.fn<Fn>();
  const { w, call } = withThrottler(fn, 100);
  call('a');
  call('b');
  w.unmount();
  vi.advanceTimersByTime(1000);
  expect(fn).toHaveBeenCalledTimes(1);
});
