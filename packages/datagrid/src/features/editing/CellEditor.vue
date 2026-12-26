<script setup lang="ts">
import { computed, h, onBeforeUnmount, onMounted, ref, useId, watch, type Component, type VNodeChild } from 'vue';
import type { RowData } from '@tanstack/vue-table';
import type { EditMove, GridColumnMeta, GridRow } from '../../types';
import { useGridUi } from '../../components/GridContext';
import type { EditingInternal } from './useCellEditing';
import type { EditorKind } from './editorKind';

/** The editor shown in a cell while it is edited: a built-in input, or the column's own component. */
const props = defineProps<{
  row: GridRow<RowData>;
  columnId: string;
  meta: GridColumnMeta;
  editor: EditorKind;
  /** Whether this editor should take focus (the active cell; in row mode, the others don't). */
  active: boolean;
}>();

const ui = useGridUi();
const editing = ui.grid.editing as EditingInternal<RowData>;
const errorId = useId();
const inputEl = ref<HTMLElement | null>(null);
const wrapperEl = ref<HTMLDivElement | null>(null);
const draft = computed(() => editing.getDraft(props.row.id, props.columnId));
const error = computed(() => editing.getError(props.row.id, props.columnId));
const label = computed(() => ui.grid.locale.editCell(ui.grid.getLabel(props.columnId)));
const initialText = computed(() => (props.active ? editing.initialText : undefined));

// Focus the editor when it becomes the active one. With typed text, the caret goes after it; otherwise select all.
const focusIn = () => {
  if (!props.active) return;
  const el = inputEl.value ?? wrapperEl.value?.querySelector<HTMLElement>('input, select, textarea, [tabindex]');
  if (!el) return;
  el.focus({ preventScroll: true });
  if (el instanceof HTMLInputElement && el.type === 'text') {
    if (initialText.value !== undefined) el.setSelectionRange(el.value.length, el.value.length);
    else el.select();
  }
};
onMounted(focusIn);
watch(() => props.active, focusIn, { flush: 'post' });

const finish = (move: EditMove | 'cancel') => {
  const { row, columnId } = props;
  if (move === 'cancel') {
    editing.stop({ cancel: true });
    ui.focusCell(row.id, columnId);
    return;
  }
  if (editing.mode === 'row' && (move === 'next' || move === 'previous')) {
    ui.moveRowEditor(row.id, columnId, move);
    return;
  }
  editing.commit(move);
};

const onKeyDown = (e: KeyboardEvent) => {
  // Keys typed in an editor never reach the grid's navigation.
  e.stopPropagation();
  if (e.key === 'Escape') {
    e.preventDefault();
    finish('cancel');
  } else if (e.key === 'Enter' && !e.altKey && !e.ctrlKey && !e.metaKey) {
    e.preventDefault();
    finish(e.shiftKey ? 'up' : 'down');
  } else if (e.key === 'Tab') {
    e.preventDefault();
    finish(e.shiftKey ? 'previous' : 'next');
  }
};

// Blur commits, unless focus stays in this cell (or, in row mode, in this row). `focusout` is React's bubbling `onBlur`.
// Scrolled out of view, the virtualizer unmounts the cell, and the browser fires `focusout` as the focused input
// goes. That isn't the user leaving: the draft stays, and the editor comes back with it. (React never sees this event:
// its listener is on the root, which a removed node no longer reaches.)
let unmounting = false;
onBeforeUnmount(() => (unmounting = true));
const onFocusOut = (e: FocusEvent) => {
  if (unmounting) return;
  const next = e.relatedTarget as Node | null;
  if (next && wrapperEl.value?.contains(next)) return;
  if (editing.mode === 'row') {
    const rowEl = wrapperEl.value?.closest('[role="row"]');
    // The row's detail panel lives inside the row element but isn't part of the row edit. Only this row's panel counts:
    // a grid nested in an outer grid's panel has that panel around all of it.
    const panel = (next as Element | null)?.closest?.('[data-dg-detail]');
    if (next && rowEl?.contains(next) && !(panel && rowEl.contains(panel))) return;
  }
  const active = editing.active;
  if (!active) return;
  if (editing.mode === 'row' || (active.rowId === props.row.id && active.columnId === props.columnId)) editing.commit('none');
};

const set = (value: unknown) => editing.setDraft(props.row.id, props.columnId, value);
const setInput = (el: unknown) => (inputEl.value = (el as HTMLElement | null) ?? null);

/** The input, as a render function: the editor kind picks one of three shapes, and a custom one gets `CellEditorProps`. */
const Input = (): VNodeChild => {
  const { editor, row, columnId, meta } = props;
  const err = error.value;
  const common = {
    'aria-label': label.value,
    'aria-invalid': err ? true : undefined,
    'aria-describedby': err ? errorId : undefined,
    class: `dg-editor ${ui.classNames.editor ?? ''}`,
  };
  if (typeof editor !== 'string') {
    // `CellEditorComponent` is a union of component shapes `h()`'s overloads can't take as one.
    return h(editor as Component, {
      value: draft.value,
      row: row.original,
      columnId,
      onChange: set,
      onCommit: (move?: EditMove) => finish(move ?? 'none'),
      onCancel: () => finish('cancel'),
      ...(err ? { error: err } : {}),
      ...(meta.editorOptions ? { options: meta.editorOptions } : {}),
      ariaLabel: label.value,
      ...(initialText.value !== undefined ? { initialText: initialText.value } : {}),
    });
  }
  if (editor === 'select') {
    const options = meta.editorOptions ?? [];
    const index = options.findIndex((o) => Object.is(o.value, draft.value));
    return h(
      'select',
      {
        ...common,
        ref: setInput,
        value: index < 0 ? '' : String(index),
        onChange: (e: Event) => {
          const option = options[Number((e.target as HTMLSelectElement).value)];
          if (!option) return;
          set(option.value);
          if (editing.mode === 'row') return;
          editing.commit('none');
          ui.focusCell(row.id, columnId);
        },
      },
      [
        index < 0 ? h('option', { value: '', disabled: true }) : null,
        ...options.map((o, i) => h('option', { key: i, value: String(i) }, o.label)),
      ],
    );
  }
  return h('input', {
    ...common,
    ref: setInput,
    type: editor === 'date' ? 'date' : 'text',
    inputmode: editor === 'number' ? 'decimal' : undefined,
    value: String(draft.value ?? ''),
    onInput: (e: Event) => set((e.target as HTMLInputElement).value),
  });
};
</script>

<template>
  <div ref="wrapperEl" class="dg-editor-wrap" @keydown="onKeyDown" @focusout="onFocusOut">
    <Input />
    <div v-if="error" :id="errorId" class="dg-edit-msg">{{ error }}</div>
  </div>
</template>
