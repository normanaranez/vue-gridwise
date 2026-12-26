<script setup lang="ts">
import { computed } from 'vue';
import { useLocale } from '../../i18n/LocaleProvider';
import type { TextFilterOp, TextFilterValue } from '@gridwise/core';
import { Field, inputClass } from './shared';

const props = defineProps<{ value: TextFilterValue | undefined; label: string }>();
const emit = defineEmits<{ change: [value: TextFilterValue | undefined] }>();
const locale = useLocale();
const op = computed<TextFilterOp>(() => props.value?.op ?? 'contains');
const ops = computed<[TextFilterOp, string][]>(() => {
  const t = locale.value;
  return [
    ['contains', t.filterContains],
    ['notContains', t.filterNotContains],
    ['equals', t.filterEquals],
    ['startsWith', t.filterStartsWith],
    ['endsWith', t.filterEndsWith],
    ['blank', t.filterBlank],
    ['notBlank', t.filterNotBlank],
  ];
});
const needsValue = computed(() => op.value !== 'blank' && op.value !== 'notBlank');
const onOp = (e: Event) =>
  emit('change', { kind: 'text', op: (e.target as HTMLSelectElement).value as TextFilterOp, value: props.value?.value ?? '' });
const onValue = (e: Event) => emit('change', { kind: 'text', op: op.value, value: (e.target as HTMLInputElement).value });
</script>

<template>
  <div class="flex flex-col gap-2">
    <Field :label="locale.filterOperator">
      <select :class="inputClass" :value="op" :aria-label="`${label} ${locale.filterOperator}`" @change="onOp">
        <option v-for="[o, l] in ops" :key="o" :value="o">{{ l }}</option>
      </select>
    </Field>
    <Field v-if="needsValue" :label="locale.filterValue">
      <input :class="inputClass" :value="value?.value ?? ''" :aria-label="`${label} ${locale.filterValue}`" @input="onValue" />
    </Field>
  </div>
</template>
