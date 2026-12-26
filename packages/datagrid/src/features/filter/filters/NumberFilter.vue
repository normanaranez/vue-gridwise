<script setup lang="ts">
import { computed } from 'vue';
import { useLocale } from '../../i18n/LocaleProvider';
import type { NumberFilterOp, NumberFilterValue } from '@gridwise/core';
import { Field, inputClass } from './shared';

const props = defineProps<{ value: NumberFilterValue | undefined; label: string }>();
const emit = defineEmits<{ change: [value: NumberFilterValue | undefined] }>();
const locale = useLocale();
const toNum = (s: string): number | undefined => (s.trim() === '' ? undefined : Number(s));
const op = computed<NumberFilterOp>(() => props.value?.op ?? 'equals');
const ops = computed<[NumberFilterOp, string][]>(() => {
  const t = locale.value;
  return [
    ['equals', t.filterEquals],
    ['notEquals', t.filterNotEquals],
    ['lessThan', t.filterLessThan],
    ['lessThanOrEqual', t.filterLessThanOrEqual],
    ['greaterThan', t.filterGreaterThan],
    ['greaterThanOrEqual', t.filterGreaterThanOrEqual],
    ['between', t.filterBetween],
    ['blank', t.filterBlank],
    ['notBlank', t.filterNotBlank],
  ];
});
const set = (patch: Partial<NumberFilterValue>) => emit('change', { kind: 'number', ...props.value, op: op.value, ...patch });
const text = (e: Event) => (e.target as HTMLInputElement).value;
</script>

<template>
  <div class="flex flex-col gap-2">
    <Field :label="locale.filterOperator">
      <select
        :class="inputClass"
        :value="op"
        :aria-label="`${label} ${locale.filterOperator}`"
        @change="set({ op: ($event.target as HTMLSelectElement).value as NumberFilterOp })"
      >
        <option v-for="[o, l] in ops" :key="o" :value="o">{{ l }}</option>
      </select>
    </Field>
    <Field v-if="op !== 'blank' && op !== 'notBlank'" :label="locale.filterValue">
      <input
        type="number"
        :class="inputClass"
        :value="value?.value ?? ''"
        :aria-label="`${label} ${locale.filterValue}`"
        @input="set({ value: toNum(text($event)) })"
      />
    </Field>
    <Field v-if="op === 'between'" :label="locale.filterValueTo">
      <input
        type="number"
        :class="inputClass"
        :value="value?.valueTo ?? ''"
        :aria-label="`${label} ${locale.filterValueTo}`"
        @input="set({ valueTo: toNum(text($event)) })"
      />
    </Field>
  </div>
</template>
