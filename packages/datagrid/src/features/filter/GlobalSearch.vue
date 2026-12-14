<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useDebouncer } from '@tanstack/vue-pacer';
import { useGridUi } from '../../components/GridContext';
import { IconClose, IconSearch } from '../../components/Icons';

/** Quick search across all columns, debounced so typing doesn't refilter on every key. */
const props = withDefaults(defineProps<{ wait?: number }>(), { wait: 250 });
const ui = useGridUi();
const current = computed(() => ui.grid.config.globalFilter ?? '');
const text = ref(current.value);
// The latest text the user wants; a debounced commit for older text is dropped,
// so clearing with Escape isn't undone by a commit still waiting from typing.
let latest = text.value;
watch(current, (v) => {
  latest = v;
  text.value = v;
});
const commit = useDebouncer(
  (v: string) => {
    if (v === latest) ui.grid.actions.setGlobalFilter(v);
  },
  { wait: props.wait },
);
const clear = () => {
  latest = '';
  text.value = '';
  ui.grid.actions.setGlobalFilter('');
};
const onInput = (e: Event) => {
  const v = (e.target as HTMLInputElement).value;
  latest = v;
  text.value = v;
  commit.maybeExecute(v);
};
const onKeyDown = (e: KeyboardEvent) => {
  if (e.key === 'Escape' && text.value) {
    e.stopPropagation();
    clear();
  }
};
const setSearchEl = (el: unknown) => {
  ui.searchRef.value = (el as HTMLInputElement | null) ?? null;
};
</script>

<template>
  <div class="relative flex items-center">
    <IconSearch class="pointer-events-none absolute start-2 text-dg-muted" />
    <input
      :ref="setSearchEl"
      type="search"
      role="searchbox"
      :aria-label="ui.grid.locale.search"
      :placeholder="ui.grid.locale.searchPlaceholder"
      :value="text"
      class="h-8 w-56 rounded-dg border border-dg-input-border bg-dg-input ps-7 pe-7 text-dg-text outline-none placeholder:text-dg-muted focus-visible:border-dg-accent [&::-webkit-search-cancel-button]:hidden"
      @input="onInput"
      @keydown="onKeyDown"
    />
    <button
      v-if="text"
      type="button"
      :aria-label="ui.grid.locale.clearSearch"
      class="absolute end-1.5 rounded p-0.5 text-dg-muted hover:bg-dg-hover"
      @click="
        clear();
        ui.searchRef.value?.focus();
      "
    >
      <IconClose />
    </button>
  </div>
</template>
