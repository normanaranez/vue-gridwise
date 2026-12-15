<script setup lang="ts">
import { computed, h, type FunctionalComponent } from 'vue';
import { useGridUi } from '../../components/GridContext';
import { IconChevronRight } from '../../components/Icons';

const DEFAULT_SIZES = [10, 25, 50, 100];
const button = 'inline-flex h-7 w-7 items-center justify-center rounded-dg hover:bg-dg-hover disabled:pointer-events-none disabled:opacity-40';

/** Chevrons point the way pages go, so they flip in right-to-left layouts. */
const Chevron: FunctionalComponent<{ back?: boolean; double?: boolean }> = ({ back = false, double = false }) => {
  const one = () => h(IconChevronRight, { width: 14, height: 14, class: back ? 'rotate-180 rtl:rotate-0' : 'rtl:rotate-180' });
  return h('span', { 'aria-hidden': 'true', class: double ? 'flex -space-x-2' : 'flex' }, double ? [one(), one()] : [one()]);
};
// Declared so `<Chevron back />` casts to `true`: an undeclared prop arrives as the attribute's empty string, which is falsy.
Chevron.props = { back: Boolean, double: Boolean };

/** The pager bar under the grid (`pagination`): page size, the rows shown, the page, and the page buttons. */
const ui = useGridUi();
const t = computed(() => ui.grid.locale);
const view = computed(() => {
  const p = ui.grid.pagination;
  if (!p) return null;
  const sizes = ui.props.pageSizeOptions ?? DEFAULT_SIZES;
  const options = sizes.includes(p.pageSize) ? sizes : [...sizes, p.pageSize].sort((a, b) => a - b);
  // While a server page loads there are no rows yet: show the range it will have.
  const loading = !ui.grid.rows.length && ui.grid.data.isFetching;
  const shown = loading ? Math.min(p.pageSize, Math.max(0, (p.rowCount ?? Infinity) - p.pageIndex * p.pageSize)) : ui.grid.rows.length;
  const from = shown ? p.pageIndex * p.pageSize + 1 : 0;
  const to = p.pageIndex * p.pageSize + shown;
  return { p, options, from, to };
});
</script>

<template>
  <nav
    v-if="view"
    :aria-label="t.pagination"
    :class="`flex flex-wrap items-center justify-end gap-x-4 gap-y-1 border-t border-dg-border px-2 py-1 text-xs ${ui.classNames.pager ?? ''}`"
  >
    <label class="flex items-center gap-2">
      <span>{{ t.rowsPerPage }}</span>
      <select
        class="h-7 rounded-dg border border-dg-input-border bg-dg-input px-1"
        :value="view.p.pageSize"
        @change="view.p.setPagination({ pageSize: Number(($event.target as HTMLSelectElement).value) })"
      >
        <option v-for="n in view.options" :key="n" :value="n">{{ n }}</option>
      </select>
    </label>
    <span>{{ t.pageRange(view.from, view.to, view.p.rowCount) }}</span>
    <span>{{ t.pageStatus(view.p.pageIndex + 1, view.p.pageCount) }}</span>
    <span class="flex items-center gap-0.5">
      <button type="button" :class="button" :aria-label="t.firstPage" :title="t.firstPage" :disabled="!view.p.canPreviousPage" @click="view.p.setPagination({ pageIndex: 0 })">
        <Chevron back double />
      </button>
      <button
        type="button"
        :class="button"
        :aria-label="t.previousPage"
        :title="t.previousPage"
        :disabled="!view.p.canPreviousPage"
        @click="view.p.setPagination({ pageIndex: view.p.pageIndex - 1 })"
      >
        <Chevron back />
      </button>
      <button
        type="button"
        :class="button"
        :aria-label="t.nextPage"
        :title="t.nextPage"
        :disabled="!view.p.canNextPage"
        @click="view.p.setPagination({ pageIndex: view.p.pageIndex + 1 })"
      >
        <Chevron />
      </button>
      <button
        v-if="view.p.pageCount !== undefined"
        type="button"
        :class="button"
        :aria-label="t.lastPage"
        :title="t.lastPage"
        :disabled="!view.p.canNextPage"
        @click="view.p.setPagination({ pageIndex: view.p.pageCount! - 1 })"
      >
        <Chevron double />
      </button>
    </span>
  </nav>
</template>
