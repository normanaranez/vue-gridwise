<script setup lang="ts">
import { computed } from 'vue';
import { useLocale } from '../../i18n/LocaleProvider';
import type { DateFilterOp, DateFilterValue } from '@gridwise/core';
import { Field, inputClass } from './shared';

const PRESETS: DateFilterOp[] = ['today', 'last7Days', 'thisMonth'];

/** `presets: false` leaves out the preset buttons; the menu still has them. */
const props = withDefaults(defineProps<{ value: DateFilterValue | undefined; label: string; presets?: boolean }>(), { presets: true });
const emit = defineEmits<{ change: [value: DateFilterValue | undefined] }>();
const locale = useLocale();
const op = computed<DateFilterOp>(() => props.value?.op ?? 'on');
const ops = computed<[DateFilterOp, string][]>(() => {
  const t = locale.value;
  return [
    ['on', t.filterOn],
    ['before', t.filterBefore],
    ['after', t.filterAfter],
    ['between', t.filterBetween],
    ['today', t.filterToday],
    ['last7Days', t.filterLast7Days],
    ['thisMonth', t.filterThisMonth],
    ['blank', t.filterBlank],
    ['notBlank', t.filterNotBlank],
  ];
});
const set = (patch: Partial<DateFilterValue>) => emit('change', { kind: 'date', op: op.value, ...props.value, ...patch });
const text = (e: Event) => (e.target as HTMLInputElement).value || undefined;
</script>

<template>
  <div class="flex flex-col gap-2">
    <div v-if="presets" class="flex flex-wrap gap-1" role="group" :aria-label="label">
      <button
        v-for="p in PRESETS"
        :key="p"
        type="button"
        :aria-pressed="op === p"
        :class="`rounded-dg border px-2 py-0.5 text-xs ${op === p ? 'border-dg-accent bg-dg-accent text-dg-accent-text' : 'border-dg-input-border'}`"
        @click="emit('change', { kind: 'date', op: p })"
      >
        {{ ops.find(([o]) => o === p)?.[1] }}
      </button>
    </div>
    <Field :label="locale.filterOperator">
      <select
        :class="inputClass"
        :value="op"
        :aria-label="`${label} ${locale.filterOperator}`"
        @change="set({ op: ($event.target as HTMLSelectElement).value as DateFilterOp })"
      >
        <option v-for="[o, l] in ops" :key="o" :value="o">{{ l }}</option>
      </select>
    </Field>
    <Field v-if="!PRESETS.includes(op) && op !== 'blank' && op !== 'notBlank'" :label="locale.filterValue">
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
