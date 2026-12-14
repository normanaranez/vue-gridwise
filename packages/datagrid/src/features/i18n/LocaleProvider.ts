import { computed, defineComponent, inject, provide, toValue, type InjectionKey, type MaybeRefOrGetter, type PropType, type Ref } from 'vue';
import { en, type GridLocale } from './locales/en';

const LocaleKey: InjectionKey<Readonly<Ref<GridLocale>>> = Symbol('dgLocale');
const ENGLISH = computed(() => en);

/** Merges partial overrides over English so new strings never render blank. */
export function mergeLocale(overrides?: Partial<GridLocale>, base: GridLocale = en): GridLocale {
  if (!overrides) return base;
  return {
    ...base,
    ...overrides,
    shortcutLabels: { ...base.shortcutLabels, ...overrides.shortcutLabels },
  };
}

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
