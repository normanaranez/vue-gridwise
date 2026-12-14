/**
 * Contract tests for @tanstack/vue-hotkeys: the behaviour the grid relies on, called the way React's
 * `useGridHotkeys` calls @tanstack/react-hotkeys (element target, ignoreInputs, preventDefault: false,
 * conflictBehavior: 'allow'). They guard dependency upgrades.
 */
import { defineComponent, h, ref } from 'vue';
import { mount } from '@vue/test-utils';
import { formatForDisplay, useHotkeys, type UseHotkeyDefinition } from '@tanstack/vue-hotkeys';

function mountWithHotkey(hotkey: string, callback: (event: KeyboardEvent) => void) {
  const Comp = defineComponent({
    setup() {
      const target = ref<HTMLElement | null>(null);
      useHotkeys([
        {
          hotkey,
          callback,
          options: { target, ignoreInputs: true, preventDefault: false, conflictBehavior: 'allow' },
        } as UseHotkeyDefinition,
      ]);
      return () =>
        h('div', [
          h('div', { ref: target, 'data-testid': 'grid', tabindex: 0 }, [
            h('button', { 'data-testid': 'cell' }, 'cell'),
            h('input', { 'data-testid': 'editor' }),
          ]),
          h('button', { 'data-testid': 'outside' }, 'outside'),
        ]);
    },
  });
  return mount(Comp, { attachTo: document.body });
}

const press = (el: Element, init: KeyboardEventInit) =>
  el.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init }));

test('keys from inside the grid reach a hotkey registered on the grid', () => {
  const fn = vi.fn();
  const w = mountWithHotkey('Mod+Z', fn);
  press(w.get('[data-testid="cell"]').element, { key: 'z', code: 'KeyZ', ctrlKey: true });
  expect(fn).toHaveBeenCalledTimes(1);
  w.unmount();
});

test('keys outside the grid do not fire its hotkeys', () => {
  const fn = vi.fn();
  const w = mountWithHotkey('Mod+Z', fn);
  press(w.get('[data-testid="outside"]').element, { key: 'z', code: 'KeyZ', ctrlKey: true });
  expect(fn).not.toHaveBeenCalled();
  w.unmount();
});

test('matches modifiers exactly', () => {
  const fn = vi.fn();
  const w = mountWithHotkey('Mod+Z', fn);
  press(w.get('[data-testid="cell"]').element, { key: 'z', code: 'KeyZ', ctrlKey: true, metaKey: true });
  expect(fn).not.toHaveBeenCalled();
  w.unmount();
});

test('the handler sees the event target', () => {
  let target: EventTarget | null = null;
  const w = mountWithHotkey('Mod+Z', (event) => {
    target = event.target;
  });
  const cell = w.get('[data-testid="cell"]').element;
  press(cell, { key: 'z', code: 'KeyZ', ctrlKey: true });
  expect(target).toBe(cell);
  w.unmount();
});

test('keys typed in an input are ignored', () => {
  const fn = vi.fn();
  const w = mountWithHotkey('Delete', fn);
  press(w.get('[data-testid="editor"]').element, { key: 'Delete', code: 'Delete' });
  expect(fn).not.toHaveBeenCalled();
  press(w.get('[data-testid="cell"]').element, { key: 'Delete', code: 'Delete' });
  expect(fn).toHaveBeenCalledTimes(1);
  w.unmount();
});

test('stops listening after unmount', () => {
  const fn = vi.fn();
  const w = mountWithHotkey('Mod+Z', fn);
  const cell = w.get('[data-testid="cell"]').element;
  w.unmount();
  document.body.appendChild(cell);
  press(cell, { key: 'z', code: 'KeyZ', ctrlKey: true });
  expect(fn).not.toHaveBeenCalled();
  cell.remove();
});

test('the help shortcut Shift+/ fires', () => {
  const fn = vi.fn();
  const w = mountWithHotkey('Shift+/', fn);
  press(w.get('[data-testid="cell"]').element, { key: '?', code: 'Slash', shiftKey: true });
  expect(fn).toHaveBeenCalledTimes(1);
  w.unmount();
});

// Expected strings are what @tanstack/hotkeys 0.47.0 (under @tanstack/react-hotkeys 0.35) produces.
test.each([
  ['Mod+Shift+Z', 'mac', '⇧ ⌘ Z'],
  ['Mod+Shift+Z', 'windows', 'Ctrl+Shift+Z'],
  ['Mod+C', 'mac', '⌘ C'],
  ['Mod+C', 'linux', 'Ctrl+C'],
  ['Shift+/', 'mac', '⇧ /'],
  ['Shift+/', 'windows', 'Shift+/'],
  ['Alt+ArrowDown', 'mac', '⌥ ↓'],
  ['Alt+ArrowDown', 'windows', 'Alt+↓'],
  ['Delete', 'linux', '⌦'],
] as const)('formats %s on %s like the React package', (hotkey, platform, expected) => {
  // React casts bindings the same way: `Shift+/` (the help shortcut) isn't in the typed hotkey union.
  expect(formatForDisplay(hotkey as Parameters<typeof formatForDisplay>[0], { platform })).toBe(expected);
});
