import { defineComponent, inject, provide, toValue, type InjectionKey, type MaybeRefOrGetter, type PropType } from 'vue';
import type { ColorMode, Density } from '../types';
import type { ThemeInput } from '@gridwise/core';

export interface ThemeContextValue {
  theme?: ThemeInput;
  colorMode?: ColorMode;
  density?: Density;
}

const ThemeKey: InjectionKey<() => ThemeContextValue> = Symbol('dgTheme');

/** Applies a theme to every `DataGrid` in this component's subtree. A grid's own `theme` prop wins. */
export function provideDataGridTheme(value: MaybeRefOrGetter<ThemeContextValue>): void {
  provide(ThemeKey, () => {
    const { theme, colorMode, density } = toValue(value);
    const out: ThemeContextValue = {};
    if (theme) out.theme = theme;
    if (colorMode) out.colorMode = colorMode;
    if (density) out.density = density;
    return out;
  });
}

/** Applies a theme to every `DataGrid` below it. A grid's own `theme` prop wins. */
export const DataGridThemeProvider = defineComponent({
  name: 'DataGridThemeProvider',
  props: {
    theme: { type: Object as PropType<ThemeInput>, default: undefined },
    colorMode: { type: String as PropType<ColorMode>, default: undefined },
    density: { type: String as PropType<Density>, default: undefined },
  },
  setup(props, { slots }) {
    provideDataGridTheme(() => ({ theme: props.theme, colorMode: props.colorMode, density: props.density }) as ThemeContextValue);
    return () => slots.default?.();
  },
});

const none = (): ThemeContextValue => ({});

/** The nearest provided theme, read each time it's called (so it stays reactive). */
export function useThemeContext(): () => ThemeContextValue {
  return inject(ThemeKey, none);
}
