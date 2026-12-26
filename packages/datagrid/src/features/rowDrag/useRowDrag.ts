import { computed, onBeforeUnmount, shallowRef, toValue, watch, type MaybeRefOrGetter, type Ref } from 'vue';
import type { RowData } from '@tanstack/vue-table';
import type { Virtualizer } from '@tanstack/vue-virtual';
import { isOwnElement } from '../../components/ownElement';
import type { GridRow, RowDropEvent } from '../../types';
import {
  blockedIds,
  isNoop,
  keyboardSlots,
  pointerPosition,
  type DropTarget,
  type GridLocale,
  type SlotRow,
} from '@gridwise/core';

export interface RowDragState {
  rowId: string;
  target: DropTarget | null;
  mode: 'pointer' | 'keyboard';
  /** Pointer position (pointer drags), for the preview. */
  x?: number;
  y?: number;
}

/** What the grid's components read (getters: current wherever they're read). */
export interface RowDragUi<TData extends RowData = RowData> {
  /** Grips are shown but do nothing (sorted or grouped). */
  readonly disabled: boolean;
  readonly state: RowDragState | null;
  /** What the drag preview says: the row, or the row and where it will land. */
  readonly previewText: string | null;
  canDrag: (row: GridRow<TData>) => boolean;
  onHandleMouseDown: (row: GridRow<TData>, e: MouseEvent) => void;
  onHandleKeyDown: (row: GridRow<TData>, e: KeyboardEvent) => void;
}

export interface UseRowDragArgs<TData extends RowData> {
  enabled: boolean;
  disabled: boolean;
  tree: boolean;
  rows: GridRow<TData>[];
  isDroppable: (row: GridRow<TData>) => boolean;
  scrollRef: Ref<HTMLDivElement | null>;
  rowVirtualizer: Virtualizer<HTMLDivElement, HTMLDivElement>;
  /** React's `onRowDrop`; here the `row-drop` event. */
  onRowDrop: ((event: RowDropEvent<TData>) => void) | undefined;
  canDropRow: ((event: RowDropEvent<TData>) => boolean) | undefined;
  announce: (text: string) => void;
  labelOf: (row: GridRow<TData>) => string;
  locale: GridLocale;
  /** After a keyboard drop or cancel: put focus back on the row's grip (or its cell, if the grip is gone). */
  refocus: (rowId: string) => void;
}

const DRAG_THRESHOLD = 4;
const EDGE = 40;

export function useRowDrag<TData extends RowData>(options: MaybeRefOrGetter<UseRowDragArgs<TData>>): RowDragUi<TData> {
  // Current in every handler, as React's `latest` ref is, and cached: per-row loops call it once per row.
  const args = computed(() => toValue(options));
  const a = () => args.value;
  const state = shallowRef<RowDragState | null>(null);
  let keyboard: { slots: DropTarget[]; index: number; start: number } | null = null;
  let pointer: { rowId: string; x: number; y: number; started: boolean; lastX: number; lastY: number } | null = null;

  const slotRows = (): SlotRow[] =>
    a().rows.map((r) => ({
      id: r.id,
      depth: r.depth,
      expandedWithChildren: r.getIsExpanded() && r.subRows.length > 0,
      droppable: a().isDroppable(r),
    }));
  // Rows by id, rebuilt when the rows change: lookups run for every drop position, so they must be O(1).
  let byId: { rows: GridRow<TData>[]; map: Map<string, GridRow<TData>> } | null = null;
  const rowById = (id: string) => {
    const rows = a().rows;
    if (byId?.rows !== rows) byId = { rows, map: new Map(rows.map((r) => [r.id, r])) };
    return byId.map.get(id);
  };
  const eventFor = (rowId: string, target: DropTarget): RowDropEvent<TData> | null => {
    const row = rowById(rowId);
    const targetRow = rowById(target.rowId);
    if (!row || !targetRow) return null;
    return { row: row.original, rowId, targetRow: targetRow.original, targetRowId: target.rowId, position: target.position };
  };
  const allowed = (rowId: string) => (target: DropTarget) => {
    if (target.position === 'inside' && !a().tree) return false;
    const event = eventFor(rowId, target);
    return !!event && (a().canDropRow?.(event) ?? true);
  };
  const say = (rowId: string, text: (label: string) => string) => {
    const row = rowById(rowId);
    if (row) a().announce(text(a().labelOf(row)));
  };
  const drop = (s: RowDragState) => {
    state.value = null;
    keyboard = null;
    if (!s.target) return false;
    const event = eventFor(s.rowId, s.target);
    if (!event) return false;
    const target = rowById(s.target.rowId);
    a().onRowDrop?.(event);
    say(s.rowId, (label) => a().locale.rowDrop(label, event.position, target ? a().labelOf(target) : ''));
    return true;
  };
  const cancel = (s: RowDragState) => {
    state.value = null;
    keyboard = null;
    say(s.rowId, a().locale.rowDragCancel);
  };

  /* ------------------------------ keyboard ------------------------------ */

  const moveKeyboard = (s: RowDragState, step: 1 | -1) => {
    const k = keyboard;
    if (!k || !k.slots.length) return;
    // From "where it is": down goes to `start`, up to `start - 1`.
    const next = k.index < 0 ? (step === 1 ? k.start : k.start - 1) : k.index + step;
    const index = Math.max(0, Math.min(k.slots.length - 1, next));
    k.index = index;
    const target = k.slots[index] as DropTarget;
    state.value = { ...s, target };
    const targetRow = rowById(target.rowId);
    const rowIndex = a().rows.findIndex((r) => r.id === target.rowId);
    if (rowIndex >= 0) a().rowVirtualizer.scrollToIndex(rowIndex, { align: 'auto' });
    say(s.rowId, (label) => a().locale.rowDragOver(label, target.position, targetRow ? a().labelOf(targetRow) : ''));
  };

  // While a row is lifted, its keys belong to the drag: capture them before the grid's navigation and shortcuts,
  // wherever focus is (the grip may scroll out of view and unmount).
  const onKey = (e: KeyboardEvent) => {
    const s = state.value;
    if (!s) return;
    // Keys typed outside the grid (focus moved away) are not the drag's.
    const scroll = a().scrollRef.value;
    const target = e.target as Node | null;
    if (target && target !== document.body && scroll && !scroll.contains(target)) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      // A pointer drag ends here too: the mouse up that follows drops nothing.
      pointer = null;
      cancel(s);
      if (s.mode === 'keyboard') a().refocus(s.rowId);
      return;
    }
    if (s.mode !== 'keyboard') return;
    if (e.key === 'Tab') {
      cancel(s);
      return;
    }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      e.stopPropagation();
      moveKeyboard(s, e.key === 'ArrowDown' ? 1 : -1);
      return;
    }
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      e.stopPropagation();
      if (!drop(s)) say(s.rowId, a().locale.rowDragCancel);
      a().refocus(s.rowId);
      return;
    }
    // Everything else waits until the row is dropped.
    if (!e.ctrlKey && !e.metaKey) {
      e.preventDefault();
      e.stopPropagation();
    }
  };
  // A keyboard drag ends when the user clicks anywhere or focus leaves the grid.
  const onPointerDown = () => {
    const s = state.value;
    if (s?.mode === 'keyboard') cancel(s);
  };
  const onFocusIn = (e: FocusEvent) => {
    const s = state.value;
    const scroll = a().scrollRef.value;
    if (s?.mode === 'keyboard' && scroll && !scroll.contains(e.target as Node)) cancel(s);
  };
  const removeWindowListeners = () => {
    window.removeEventListener('keydown', onKey, true);
    window.removeEventListener('pointerdown', onPointerDown, true);
    window.removeEventListener('focusin', onFocusIn, true);
  };
  // Turning `rowDrag` off drops a lifted row, or its window listeners keep swallowing keys (DECISIONS: a fix React lacks).
  watch(
    () => a().enabled,
    (on) => {
      if (!on) state.value = null;
    },
    { flush: 'sync' },
  );
  // `sync`: React adds these in an effect right after the render that lifts the row; a key pressed straight after
  // must already be the drag's.
  watch(
    () => state.value !== null,
    (active) => {
      removeWindowListeners();
      if (!active) return;
      window.addEventListener('keydown', onKey, true);
      window.addEventListener('pointerdown', onPointerDown, true);
      window.addEventListener('focusin', onFocusIn, true);
    },
    { flush: 'sync' },
  );

  /* ------------------------------- pointer ------------------------------ */

  const targetAt = (rowId: string, x: number, y: number): DropTarget | null => {
    const el = document.elementFromPoint?.(x, y)?.closest<HTMLElement>('[data-row-id]');
    const scroll = a().scrollRef.value;
    if (!el || !scroll || !isOwnElement(scroll, el)) return null;
    const id = el.getAttribute('data-row-id') as string;
    const rows = slotRows();
    const dragIndex = rows.findIndex((r) => r.id === rowId);
    const row = rows.find((r) => r.id === id);
    if (!row || !row.droppable || dragIndex < 0 || blockedIds(rows, dragIndex).has(id)) return null;
    const rect = el.getBoundingClientRect();
    const fraction = rect.height ? (y - rect.top) / rect.height : 0.5;
    const target: DropTarget = { rowId: id, position: pointerPosition(fraction, a().tree, row.expandedWithChildren) };
    if (isNoop(rows, dragIndex, target) || !allowed(rowId)(target)) return null;
    return target;
  };

  // Near the top or bottom edge, scroll, and re-read the row under the still pointer.
  let frame = 0;
  const tick = () => {
    const p = pointer;
    const scroll = a().scrollRef.value;
    if (p && scroll) {
      const rect = scroll.getBoundingClientRect();
      const speed = p.lastY < rect.top + EDGE ? -12 : p.lastY > rect.bottom - EDGE ? 12 : 0;
      if (speed && rect.height) {
        scroll.scrollTop += speed;
        const s = state.value;
        if (s) state.value = { ...s, target: targetAt(s.rowId, p.lastX, p.lastY) };
      }
    }
    frame = requestAnimationFrame(tick);
  };
  // A grabbing hand everywhere while a row is held, not only over the grip.
  let previousCursor: string | null = null;
  const pointerDrag = computed(() => state.value?.mode === 'pointer');
  watch(pointerDrag, (on) => {
    cancelAnimationFrame(frame);
    if (on) {
      frame = requestAnimationFrame(tick);
      previousCursor = document.body.style.cursor;
      document.body.style.cursor = 'grabbing';
    } else if (previousCursor !== null) {
      document.body.style.cursor = previousCursor;
      previousCursor = null;
    }
  });

  let removeMouse: (() => void) | null = null;
  const onHandleMouseDown = (row: GridRow<TData>, e: MouseEvent) => {
    e.stopPropagation();
    if (e.button !== 0 || a().disabled) return;
    e.preventDefault();
    pointer = { rowId: row.id, x: e.clientX, y: e.clientY, started: false, lastX: e.clientX, lastY: e.clientY };
    const onMove = (ev: MouseEvent) => {
      const p = pointer;
      if (!p) return;
      p.lastX = ev.clientX;
      p.lastY = ev.clientY;
      if (!p.started) {
        if (Math.abs(ev.clientX - p.x) < DRAG_THRESHOLD && Math.abs(ev.clientY - p.y) < DRAG_THRESHOLD) return;
        p.started = true;
      }
      state.value = { rowId: p.rowId, mode: 'pointer', target: targetAt(p.rowId, ev.clientX, ev.clientY), x: ev.clientX, y: ev.clientY };
    };
    const onUp = (ev: MouseEvent) => {
      removeMouse?.();
      const p = pointer;
      pointer = null;
      if (!p?.started) return;
      const s = state.value;
      if (!s || s.mode !== 'pointer') return;
      drop({ ...s, target: targetAt(p.rowId, ev.clientX, ev.clientY) ?? s.target });
    };
    removeMouse?.();
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
    removeMouse = () => {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
      removeMouse = null;
    };
  };

  const onHandleKeyDown = (row: GridRow<TData>, e: KeyboardEvent) => {
    if (state.value || (e.key !== ' ' && e.key !== 'Enter')) return;
    e.preventDefault();
    if (a().disabled) return;
    const rows = slotRows();
    const dragIndex = rows.findIndex((r) => r.id === row.id);
    if (dragIndex < 0) return;
    const { slots, start } = keyboardSlots(rows, dragIndex, a().tree, allowed(row.id));
    keyboard = { slots, index: -1, start };
    state.value = { rowId: row.id, mode: 'keyboard', target: null };
    say(row.id, a().locale.rowDragStart);
  };

  onBeforeUnmount(() => {
    removeWindowListeners();
    removeMouse?.();
    cancelAnimationFrame(frame);
    if (previousCursor !== null) document.body.style.cursor = previousCursor;
  });

  const previewText = computed(() => {
    const s = state.value;
    const dragged = s ? rowById(s.rowId) : undefined;
    if (!dragged || !s) return null;
    const targetRow = s.target ? rowById(s.target.rowId) : undefined;
    return s.target && targetRow ? a().locale.rowDragOver(a().labelOf(dragged), s.target.position, a().labelOf(targetRow)) : a().labelOf(dragged);
  });

  return {
    get disabled() {
      return a().enabled ? a().disabled : true;
    },
    get state() {
      return a().enabled ? state.value : null;
    },
    get previewText() {
      return a().enabled ? previewText.value : null;
    },
    canDrag: (row) => a().enabled && a().isDroppable(row),
    onHandleMouseDown: (row, e) => {
      if (a().enabled) onHandleMouseDown(row, e);
    },
    onHandleKeyDown: (row, e) => {
      if (a().enabled) onHandleKeyDown(row, e);
    },
  };
}
