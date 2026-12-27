<script lang="ts">
import { isColumnFilterValue, type ColumnFilterValue, type GridLocale } from '@gridwise/core';
import { splitConditions } from './conditions';

export function describeFilter(v: ColumnFilterValue, t: GridLocale): string {
  if (v.kind !== 'set' && v.more?.length) {
    const join = (v.join === 'or' ? t.filterOr : t.filterAnd).toLowerCase();
    return splitConditions(v).map((c) => describeFilter(c, t)).reduce((first, second) => t.filterJoined(first, join, second));
  }
  switch (v.kind) {
    case 'text': {
      const ops = { contains: t.filterContains, notContains: t.filterNotContains, equals: t.filterEquals, startsWith: t.filterStartsWith, endsWith: t.filterEndsWith, blank: t.filterBlank, notBlank: t.filterNotBlank };
      return v.op === 'blank' || v.op === 'notBlank' ? ops[v.op] : `${ops[v.op].toLowerCase()} “${v.value ?? ''}”`;
    }
    case 'number': {
      const sym = { equals: '=', notEquals: '≠', lessThan: '<', lessThanOrEqual: '≤', greaterThan: '>', greaterThanOrEqual: '≥' };
      const op = v.op;
      if (op === 'blank') return t.filterBlank;
      if (op === 'notBlank') return t.filterNotBlank;
      if (op === 'between') return `${v.value ?? ''} – ${v.valueTo ?? ''}`;
      return `${sym[op as keyof typeof sym]} ${v.value ?? ''}`;
    }
    case 'date': {
      const ops = { on: t.filterOn, before: t.filterBefore, after: t.filterAfter, between: t.filterBetween, today: t.filterToday, last7Days: t.filterLast7Days, thisMonth: t.filterThisMonth, blank: t.filterBlank, notBlank: t.filterNotBlank };
      if (v.op === 'between') return `${v.value ?? ''} – ${v.valueTo ?? ''}`;
      return v.value ? `${ops[v.op].toLowerCase()} ${v.value}` : ops[v.op];
    }
    case 'set':
      return v.values.length > 3 ? `${v.values.slice(0, 3).join(', ')} +${v.values.length - 3}` : v.values.join(', ');
  }
}
</script>

<script setup lang="ts">
import { computed } from 'vue';
import { useGridUi } from '../../components/GridContext';
import { IconClose } from '../../components/Icons';

/** One chip per active filter with a remove button, plus "Clear all filters". */
const ui = useGridUi();
const t = computed(() => ui.grid.locale);
const filters = computed(() => ui.grid.config.columnFilters.filter((f) => isColumnFilterValue(f.value)));
const search = computed(() => ui.grid.config.globalFilter ?? '');
</script>

<template>
  <div v-if="filters.length > 0 || search" role="region" :aria-label="t.activeFilters" class="flex flex-wrap items-center gap-1.5 border-b border-dg-border px-2 py-1.5 text-xs">
    <span v-if="search" class="inline-flex items-center gap-1 rounded-full bg-dg-hover px-2 py-0.5">
      {{ t.search }}: “{{ search }}”
      <button type="button" :aria-label="t.clearSearch" class="rounded-full hover:text-dg-danger" @click="ui.grid.actions.setGlobalFilter('')">
        <IconClose :width="12" :height="12" />
      </button>
    </span>
    <span v-for="f in filters" :key="f.id" class="inline-flex items-center gap-1 rounded-full bg-dg-hover px-2 py-0.5">
      <strong class="font-semibold">{{ ui.grid.getLabel(f.id) }}</strong>
      {{ describeFilter(f.value as ColumnFilterValue, t) }}
      <button
        type="button"
        :aria-label="`${t.clearFilter} ${ui.grid.getLabel(f.id)}`"
        class="rounded-full hover:text-dg-danger"
        @click="ui.grid.actions.setColumnFilter(f.id, undefined)"
      >
        <IconClose :width="12" :height="12" />
      </button>
    </span>
    <button type="button" class="ms-1 rounded-dg px-1.5 py-0.5 text-dg-accent hover:bg-dg-hover" @click="ui.grid.actions.clearFilters()">
      {{ t.clearAllFilters }}
    </button>
  </div>
</template>
