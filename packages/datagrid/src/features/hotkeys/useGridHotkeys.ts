import { EDITING_KEYS, NAVIGATION, resolveHotkeys, type NavigationKey } from '@gridwise/core';
import type { Ref } from 'vue';
import { useHotkeys, type UseHotkeyDefinition } from '@tanstack/vue-hotkeys';
import type { GridHotkeyAction, HotkeysOptions } from '../../types';

export interface GridHotkeyHandlers {
  navigate: (key: NavigationKey, extend: boolean) => void;
  actions: Partial<Record<GridHotkeyAction, () => void>>;
  /** Whether a column is editable. Without one, the editing keys (F2, Backspace, Escape) aren't handled. */
  editable?: boolean;
}

/**
 * Registers the grid's keyboard shortcuts on the grid element only, so they
 * never fire elsewhere on the page. Typing in inputs (search, filters) is ignored.
 *
 * `options` and `handlers` are read reactively: the registered list follows them, as React's re-render does.
 */
export function useGridHotkeys(
  target: Ref<HTMLElement | null>,
  bodyTarget: Ref<HTMLElement | null>,
  options: () => HotkeysOptions | undefined,
  handlers: () => GridHotkeyHandlers,
): void {
  // Keys from inside one of this grid's detail panels belong to the panel (a form, a nested grid). Hotkeys share one
  // listener, so the grid checks this itself, and leaves such keys' default action alone.
  const run = (fn: () => void) => (event: KeyboardEvent) => {
    const panel = (event.target as Element | null)?.closest?.('[data-dg-detail]');
    if (panel && bodyTarget.value?.contains(panel)) return;
    // A row's drag grip handles its own keys (Space lifts the row).
    if ((event.target as Element | null)?.closest?.('[data-dg-drag-handle]')) return;
    event.preventDefault();
    fn();
  };

  useHotkeys(() => {
    const opts = options();
    const h = handlers();
    const enabled = opts?.enabled !== false;
    const bindings = resolveHotkeys(opts);
    const definitions: UseHotkeyDefinition[] = [];
    for (const [hotkey, key, extend] of NAVIGATION) {
      if (!h.editable && EDITING_KEYS.has(key)) continue;
      definitions.push({
        hotkey: hotkey as UseHotkeyDefinition['hotkey'],
        callback: run(() => h.navigate(key, extend)),
        options: { target: bodyTarget, enabled, ignoreInputs: true, preventDefault: false, meta: { name: `navigate:${key}` } },
      } as UseHotkeyDefinition);
    }
    for (const action of Object.keys(bindings) as GridHotkeyAction[]) {
      const hotkey = bindings[action];
      const handler = h.actions[action];
      if (!hotkey || !handler) continue;
      const bodyOnly = action === 'toggleRowSelection' || action === 'copy' || action === 'selectAll' || action === 'paste' || action === 'clearCells' || action === 'fillDown';
      definitions.push({
        hotkey: hotkey as UseHotkeyDefinition['hotkey'],
        callback: run(handler),
        options: {
          target: bodyOnly ? bodyTarget : target,
          enabled,
          ignoreInputs: true,
          preventDefault: false,
          conflictBehavior: 'allow',
          meta: { name: action },
        },
      } as UseHotkeyDefinition);
    }
    return definitions;
  });
}
