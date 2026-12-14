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

// The DOM-bound `useGridHotkeys` composable (registration through `@tanstack/vue-hotkeys`) arrives with the
// base grid; the bindings and key types above are what the headless layer and the editor need.
