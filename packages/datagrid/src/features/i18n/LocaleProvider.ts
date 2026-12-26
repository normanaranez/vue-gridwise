import { computed, defineComponent, inject, provide, toValue, type InjectionKey, type MaybeRefOrGetter, type PropType, type Ref } from 'vue';
import { en, mergeLocale, type GridLocale } from '@gridwise/core';

const LocaleKey: InjectionKey<Readonly<Ref<GridLocale>>> = Symbol('dgLocale');
const ENGLISH = computed(() => en);

/** Provides the merged locale to the components below; returns it. */
export function provideLocale(locale: MaybeRefOrGetter<Partial<GridLocale> | undefined>): Readonly<Ref<GridLocale>> {
  const value = computed(() => mergeLocale(toValue(locale)));
  provide(LocaleKey, value);
  return value;
}

/** The locale provided above, or English. A ref, so a locale change re-renders its readers. */
export function useLocale(): Readonly<Ref<GridLocale>> {
  return inject(LocaleKey, ENGLISH);
}

export const LocaleProvider = defineComponent({
  name: 'LocaleProvider',
  props: { locale: { type: Object as PropType<Partial<GridLocale>>, default: undefined } },
  setup(props, { slots }) {
    provideLocale(() => props.locale);
    return () => slots.default?.();
  },
});
