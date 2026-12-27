<script lang="ts">
import { computed, defineComponent, h, ref, watch, type PropType } from 'vue';
import { useDebouncer } from '@tanstack/vue-pacer';
import type { RowData } from '@tanstack/vue-table';
import type { GridColumn } from '../../types';
import { useGridUi } from '../GridContext';
import { getFilterType } from '../../features/filter/ColumnFilter.vue';
import { describeFilter } from '../../features/filter/FilterChips.vue';
import { dateOpNeedsValue, isColumnFilterValue, type ColumnFilterValue } from '@gridwise/core';
import { isSystemColumn } from '../../core/columns';
import { IconFilter } from '../Icons';

function toText(v: ColumnFilterValue | undefined): string {
  if (!v) return '';
  if (v.kind === 'text') return v.value ?? '';
  if (v.kind === 'number') return v.value === undefined ? '' : String(v.value);
  if (v.kind === 'date') return (dateOpNeedsValue(v.op) && v.value) || '';
  return v.values.join(', ');
}

/** A compact filter input under each column header ("floating filter"). */
export const FloatingFilter = defineComponent({
  name: 'FloatingFilter',
  props: { column: { type: Object as PropType<GridColumn<RowData>>, required: true } },
  setup(props) {
    const ui = useGridUi();
    const type = computed(() => getFilterType(props.column.columnDef.meta));
    const value = computed(() => {
      const raw = ui.grid.config.columnFilters.find((f) => f.id === props.column.id)?.value;
      return isColumnFilterValue(raw) ? raw : undefined;
    });
    // The filter, when it has several conditions. An input holds one: typing would erase the others.
    const several = computed(() => {
      const v = value.value;
      return v && v.kind !== 'set' && v.more?.length ? v : undefined;
    });
    const text = ref(toText(value.value));
    watch(value, (v) => {
      text.value = toText(v);
    });

    const debouncer = useDebouncer(
      (s: string) => {
        // Text typed before a filter with several conditions arrived would erase them.
        if (several.value) return;
        const id = props.column.id;
        const v = value.value;
        if (type.value === 'number') {
          const n = s.trim() === '' ? undefined : Number(s);
          const op = v?.kind === 'number' ? v.op : 'equals';
          ui.grid.actions.setColumnFilter(id, n === undefined ? undefined : { kind: 'number', op, value: n });
        } else if (type.value === 'date') {
          ui.grid.actions.setColumnFilter(id, s ? { kind: 'date', op: v?.kind === 'date' && dateOpNeedsValue(v.op) ? v.op : 'on', value: s } : undefined);
        } else {
          ui.grid.actions.setColumnFilter(id, s ? { kind: 'text', op: v?.kind === 'text' ? v.op : 'contains', value: s } : undefined);
        }
      },
      { wait: 250 },
    );

    return () => {
      const column = props.column;
      const width = `${column.getSize()}px`;
      if (isSystemColumn(column.id) || !column.getCanFilter()) {
        return h('div', { role: 'gridcell', class: 'h-full shrink-0 border-e border-b border-dg-border bg-dg-header', style: { width } });
      }
      const label = `${ui.grid.locale.filter} ${ui.grid.getLabel(column.id)}`;
      const v = several.value;
      return h(
        'div',
        {
          role: 'gridcell',
          class: `flex h-full shrink-0 items-center gap-1 border-e border-b border-dg-border bg-dg-header px-1 ${ui.classNames.filterCell ?? ''}`,
          style: { width },
        },
        type.value === 'set' || v
          ? h(
              'button',
              {
                type: 'button',
                class:
                  'flex h-6 w-full items-center gap-1 truncate rounded-dg border border-dg-input-border bg-dg-input px-1.5 text-start text-dg-muted',
                'aria-label': label,
                onClick: () => ui.setFilterOpenFor(column.id),
              },
              [h(IconFilter), h('span', { class: 'truncate' }, v ? describeFilter(v, ui.grid.locale) : toText(value.value))],
            )
          : h('input', {
              type: type.value === 'number' ? 'number' : type.value === 'date' ? 'date' : 'text',
              'aria-label': label,
              value: text.value,
              onInput: (e: Event) => {
                text.value = (e.target as HTMLInputElement).value;
                debouncer.maybeExecute(text.value);
              },
              onKeydown: (e: KeyboardEvent) => e.stopPropagation(),
              class:
                'h-6 w-full min-w-0 rounded-dg border border-dg-input-border bg-dg-input px-1.5 text-dg-text outline-none focus-visible:border-dg-accent',
            }),
      );
    };
  },
});
</script>

<script setup lang="ts">
const ui = useGridUi();
</script>

<template>
  <div
    role="row"
    :aria-rowindex="ui.grid.table.getHeaderGroups().length + 1"
    class="flex"
    :style="{ height: `${Math.max(32, ui.rowHeight)}px`, width: `${ui.layout.totalWidth}px` }"
  >
    <div v-if="ui.layout.start.length" class="dg-pinned-start sticky start-0 z-20 flex" :style="{ width: `${ui.layout.startWidth}px` }">
      <FloatingFilter v-for="c in ui.layout.start" :key="c.id" :column="c" />
    </div>
    <div class="flex" :style="{ width: `${ui.layout.centerWidth}px` }">
      <div aria-hidden="true" class="shrink-0" :style="{ width: `${ui.layout.centerOffset}px` }" />
      <FloatingFilter v-for="c in ui.layout.visibleCenter" :key="c.id" :column="c" />
    </div>
    <div v-if="ui.layout.end.length" class="dg-pinned-end sticky end-0 z-20 flex" :style="{ width: `${ui.layout.endWidth}px` }">
      <FloatingFilter v-for="c in ui.layout.end" :key="c.id" :column="c" />
    </div>
  </div>
</template>
