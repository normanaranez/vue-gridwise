<script setup lang="ts">
import { computed, ref, shallowRef, watch } from 'vue';
import { useLocale } from '../../i18n/LocaleProvider';
import type { SetFilterValue } from '@gridwise/core';
import { inputClass } from './shared';
import { toSearchText } from '@gridwise/core';

const props = defineProps<{
  value: SetFilterValue | undefined;
  label: string;
  /** Distinct values: an array (client data) or a loader (server data). */
  options: string[] | ((signal: AbortSignal) => Promise<string[]> | string[]);
}>();
const emit = defineEmits<{ change: [value: SetFilterValue | undefined] }>();
const locale = useLocale();
const all = shallowRef<string[]>(Array.isArray(props.options) ? props.options : []);
const loading = ref(!Array.isArray(props.options));
const search = ref('');

// A loader runs again whenever ColumnFilter hands a new one (its context changed); stopping the watcher (closing the
// filter) aborts the request in flight.
watch(
  () => props.options,
  (options, _, onCleanup) => {
    if (Array.isArray(options)) {
      all.value = options;
      return;
    }
    let cancelled = false;
    const controller = new AbortController();
    loading.value = true;
    Promise.resolve(options(controller.signal)).then(
      (v) => {
        if (!cancelled) {
          all.value = v;
          loading.value = false;
        }
      },
      () => {
        if (!cancelled) loading.value = false;
      },
    );
    onCleanup(() => {
      cancelled = true;
      controller.abort();
    });
  },
  { immediate: true },
);

const shown = computed(() => {
  const q = toSearchText(search.value.trim());
  return q ? all.value.filter((v) => toSearchText(v).includes(q)) : all.value;
});

// No filter value means everything is selected.
const selected = computed(() => new Set(props.value?.values ?? all.value));
const allShownSelected = computed(() => shown.value.length > 0 && shown.value.every((v) => selected.value.has(v)));
const commit = (next: Set<string>) =>
  emit('change', next.size === all.value.length ? undefined : { kind: 'set', values: all.value.filter((v) => next.has(v)) });
const toggleAll = () => {
  const next = new Set(selected.value);
  for (const v of shown.value) {
    if (allShownSelected.value) next.delete(v);
    else next.add(v);
  }
  commit(next);
};
const toggle = (v: string) => {
  const next = new Set(selected.value);
  if (next.has(v)) next.delete(v);
  else next.add(v);
  commit(next);
};
</script>

<template>
  <div class="flex flex-col gap-2">
    <input v-model="search" :class="inputClass" :placeholder="locale.filterSearchValues" :aria-label="`${label} ${locale.filterSearchValues}`" />
    <div class="max-h-56 overflow-auto" role="group" :aria-label="label" :aria-busy="loading">
      <div v-if="loading" class="p-2 text-dg-muted">{{ locale.loading }}</div>
      <template v-else>
        <label class="flex items-center gap-2 rounded-dg px-1 py-1 hover:bg-dg-hover">
          <input type="checkbox" :checked="allShownSelected" @change="toggleAll" />
          <span>{{ locale.filterSelectAll }}</span>
        </label>
        <label v-for="v in shown" :key="v" class="flex items-center gap-2 rounded-dg px-1 py-1 hover:bg-dg-hover">
          <input type="checkbox" :checked="selected.has(v)" @change="toggle(v)" />
          <span class="truncate">{{ v === '' ? `(${locale.filterBlank})` : v }}</span>
        </label>
      </template>
    </div>
  </div>
</template>
