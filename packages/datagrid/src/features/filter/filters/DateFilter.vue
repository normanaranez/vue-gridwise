<script setup lang="ts">
import { computed } from 'vue';
import { useGridUi } from '../../../components/GridContext';
import { useLocale } from '../../i18n/LocaleProvider';
import { dateFilterOps, dateFilterTexts, dateOpNeedsValue, datePresets, type DateFilterOp, type DateFilterValue } from '@gridwise/core';
import { Field, inputClass } from './shared';

/** `presets: false` leaves out the preset buttons; the menu still has them. */
const props = withDefaults(defineProps<{ value: DateFilterValue | undefined; label: string; presets?: boolean }>(), { presets: true });
const emit = defineEmits<{ change: [value: DateFilterValue | undefined] }>();
const locale = useLocale();
const op = computed<DateFilterOp>(() => props.value?.op ?? 'on');
const texts = computed(() => dateFilterTexts(locale.value));
const ui = useGridUi();
const offered = computed(() => datePresets(ui.props.dateFilterPresets));
const set = (patch: Partial<DateFilterValue>) => emit('change', { kind: 'date', op: op.value, ...props.value, ...patch });
const text = (e: Event) => (e.target as HTMLInputElement).value || undefined;
</script>

<template>
  <div class="flex flex-col gap-2">
    <div v-if="presets && offered.length" class="flex flex-wrap gap-1" role="group" :aria-label="label">
      <button
        v-for="p in offered"
        :key="p"
        type="button"
        :aria-pressed="op === p"
        :class="`rounded-dg border px-2 py-0.5 text-xs ${op === p ? 'border-dg-accent bg-dg-accent text-dg-accent-text' : 'border-dg-input-border'}`"
        @click="emit('change', { kind: 'date', op: p })"
      >
        {{ texts[p] }}
      </button>
    </div>
    <Field :label="locale.filterOperator">
      <select
        :class="inputClass"
        :value="op"
        :aria-label="`${label} ${locale.filterOperator}`"
        @change="set({ op: ($event.target as HTMLSelectElement).value as DateFilterOp })"
      >
        <option v-for="o in dateFilterOps(offered, op)" :key="o" :value="o">{{ texts[o] }}</option>
      </select>
    </Field>
    <Field v-if="dateOpNeedsValue(op)" :label="locale.filterValue">
      <input type="date" :class="inputClass" :value="value?.value ?? ''" :aria-label="`${label} ${locale.filterValue}`" @input="set({ value: text($event) })" />
    </Field>
    <Field v-if="op === 'between'" :label="locale.filterValueTo">
      <input
        type="date"
        :class="inputClass"
        :value="value?.valueTo ?? ''"
        :aria-label="`${label} ${locale.filterValueTo}`"
        @input="set({ valueTo: text($event) })"
      />
    </Field>
  </div>
</template>
