import type { Ref } from 'vue';
import { useHotkeys, type UseHotkeyDefinition } from '@tanstack/vue-hotkeys';
import type { GridHotkeyAction, HotkeysOptions } from '../../types';

/** Default shortcut for each configurable action. */
export const defaultHotkeys: Readonly<Record<GridHotkeyAction, string>> = {
  copy: 'Mod+C',
  paste: 'Mod+V',
  selectAll: 'Mod+A',
  toggleRowSelection: 'Space',
  focusSearch: 'Mod+F',
  openFilter: 'Alt+ArrowDown',
  alignLeft: 'Mod+Shift+L',
  alignCenter: 'Mod+Shift+C',
  alignRight: 'Mod+Shift+R',
  cyclePin: 'Mod+Shift+P',
  toggleSidebar: 'Mod+B',
  undo: 'Mod+Z',
  redo: 'Mod+Shift+Z',
  export: 'Mod+E',
  help: 'Shift+/',
  toggleExpand: 'Alt+Enter',
  clearCells: 'Delete',
  fillDown: 'Mod+D',
};

/** Resolved bindings: defaults merged with overrides; `null` disables an action. */
export function resolveHotkeys(options?: HotkeysOptions): Partial<Record<GridHotkeyAction, string>> {
  const out: Partial<Record<GridHotkeyAction, string>> = {};
  for (const action of Object.keys(defaultHotkeys) as GridHotkeyAction[]) {
    const override = options?.bindings?.[action];
    if (override === null) continue;
    out[action] = override ?? defaultHotkeys[action];
  }
  return out;
}

export type NavigationKey =
  | 'up'
  | 'down'
  | 'left'
  | 'right'
  | 'home'
  | 'end'
  | 'pageUp'
  | 'pageDown'
  | 'gridStart'
  | 'gridEnd'
  /** Enter: toggles a group row, or starts editing an editable cell. */
  | 'activate'
  /** F2: starts editing. */
  | 'edit'
  /** Backspace: starts editing with an empty value (or clears a multi-cell range). */
  | 'editEmpty'
  /** Escape: clears a save error on the focused cell. */
  | 'escape';

export interface GridHotkeyHandlers {
  navigate: (key: NavigationKey, extend: boolean) => void;
  actions: Partial<Record<GridHotkeyAction, () => void>>;
  /** Whether a column is editable. Without one, the editing keys (F2, Backspace, Escape) aren't handled. */
  editable?: boolean;
}

const EDITING_KEYS = new Set<NavigationKey>(['edit', 'editEmpty', 'escape']);

/** Fixed navigation keys (not configurable). */
const NAVIGATION: [string, NavigationKey, boolean][] = [
  ['ArrowUp', 'up', false],
  ['ArrowDown', 'down', false],
  ['ArrowLeft', 'left', false],
  ['ArrowRight', 'right', false],
  ['Shift+ArrowUp', 'up', true],
  ['Shift+ArrowDown', 'down', true],
  ['Shift+ArrowLeft', 'left', true],
  ['Shift+ArrowRight', 'right', true],
  ['Home', 'home', false],
  ['End', 'end', false],
  ['PageUp', 'pageUp', false],
  ['PageDown', 'pageDown', false],
  ['Mod+Home', 'gridStart', false],
  ['Mod+End', 'gridEnd', false],
  ['Enter', 'activate', false],
  ['F2', 'edit', false],
  ['Backspace', 'editEmpty', false],
  ['Escape', 'escape', false],
];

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
