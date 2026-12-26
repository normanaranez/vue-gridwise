import { emptySelection, selectAllAcrossPages, setRowsSelected, toggleRow } from '@gridwise/core';
import { computed, shallowRef, toValue, type MaybeRefOrGetter } from 'vue';
import type { SelectionMode, SelectionState } from '../../types';

export interface RowSelectionApi {
  state: SelectionState;
  isSelected: (id: string) => boolean;
  /** Click semantics: plain click selects only this row, Ctrl/Cmd toggles, Shift selects a range. */
  handleRowClick: (id: string, index: number, event: { shiftKey: boolean; metaKey: boolean; ctrlKey: boolean }) => void;
  toggle: (id: string, index?: number, shiftKey?: boolean) => void;
  setRows: (ids: readonly string[], value: boolean) => void;
  selectAllAcrossPages: () => void;
  clear: () => void;
  setState: (state: SelectionState) => void;
  /** Sets the anchor for the next Shift-click range (used by group rows, which select through `setRows`). */
  setAnchor: (index: number) => void;
}

export interface UseRowSelectionOptions {
  mode: SelectionMode;
  /** Row ids at a visible index: one id for a data row, a collapsed group's rows, nothing for an open group. */
  getRowIdsAt: (index: number) => string[];
  isSelectable: (id: string) => boolean;
  onChange?: (state: SelectionState) => void;
}

export function useRowSelection(options: MaybeRefOrGetter<UseRowSelectionOptions>): RowSelectionApi {
  // Options are read when used, so a getter or ref option that changes is always current.
  const opts = () => toValue(options);
  const state = shallowRef<SelectionState>(emptySelection);
  let anchor: number | null = null;

  const setState = (next: SelectionState) => {
    state.value = next;
    opts().onChange?.(next);
  };

  const selectedSet = computed(() => new Set(state.value.mode === 'all' ? state.value.excludedIds : state.value.selectedIds));
  const isSelected = (id: string) => (state.value.mode === 'all' ? !selectedSet.value.has(id) : selectedSet.value.has(id));

  const rangeIds = (from: number, to: number) => {
    const { getRowIdsAt, isSelectable } = opts();
    const ids: string[] = [];
    for (let i = Math.min(from, to); i <= Math.max(from, to); i++) {
      for (const id of getRowIdsAt(i)) if (isSelectable(id)) ids.push(id);
    }
    return ids;
  };

  const toggle: RowSelectionApi['toggle'] = (id, index, shiftKey) => {
    const { mode, isSelectable } = opts();
    if (mode === 'none' || !isSelectable(id)) return;
    if (shiftKey && mode === 'multiple' && anchor !== null && index !== undefined) {
      setState(setRowsSelected(state.value, rangeIds(anchor, index), true));
      return;
    }
    if (index !== undefined) anchor = index;
    setState(toggleRow(state.value, id, mode));
  };

  const handleRowClick: RowSelectionApi['handleRowClick'] = (id, index, event) => {
    const { mode, isSelectable } = opts();
    if (mode === 'none' || !isSelectable(id)) return;
    if (event.shiftKey && mode === 'multiple' && anchor !== null) {
      setState(setRowsSelected(emptySelection, rangeIds(anchor, index), true));
      return;
    }
    anchor = index;
    if ((event.metaKey || event.ctrlKey) && mode === 'multiple') {
      setState(toggleRow(state.value, id, mode));
      return;
    }
    setState({ mode: 'some', selectedIds: [id] });
  };

  return {
    get state() {
      return state.value;
    },
    isSelected,
    handleRowClick,
    toggle,
    setRows: (ids, value) => setState(setRowsSelected(state.value, ids.filter(opts().isSelectable), value)),
    selectAllAcrossPages: () => setState(selectAllAcrossPages()),
    clear: () => setState(emptySelection),
    setState,
    setAnchor: (index) => {
      anchor = index;
    },
  };
}
