import { computed, inject, onBeforeUnmount, onMounted, provide, readonly, ref, watch, type ComputedRef, type InjectionKey, type Ref } from 'vue';
import { themes, type ThemeName } from '@gridwise/vue';
import type { DocsThemeName } from '../brand/gridTheme';

export type { DocsThemeName };

export type ColorPreference = 'system' | 'light' | 'dark';
export type ColorMode = 'light' | 'dark';

export interface DocsSettings {
  themeName: Readonly<Ref<DocsThemeName>>;
  /** What the reader chose; `system` follows the OS. */
  colorPreference: Readonly<Ref<ColorPreference>>;
  /** The mode in effect right now. */
  colorMode: ComputedRef<ColorMode>;
  dir: Readonly<Ref<'ltr' | 'rtl'>>;
  setThemeName: (t: DocsThemeName) => void;
  setColorPreference: (p: ColorPreference) => void;
  setDir: (d: 'ltr' | 'rtl') => void;
}

const KEY: InjectionKey<DocsSettings> = Symbol('docs-settings');

function stored<T extends string>(key: string, allowed: readonly T[], fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  const v = window.localStorage.getItem(`docs:${key}`) as T | null;
  return v && allowed.includes(v) ? v : fallback;
}

const THEME_NAMES = ['gridwise', ...(Object.keys(themes) as ThemeName[])] as const;

function systemDark() {
  return typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-color-scheme: dark)').matches;
}

/** Docs-wide settings: grid theme preset, light/dark and text direction. Call once at the app root. */
export function provideDocsSettings(): DocsSettings {
  const themeName = ref<DocsThemeName>(stored('theme', THEME_NAMES, 'gridwise'));
  // Same storage key and rule as the inline script in index.html, so Vue agrees with the first paint.
  const colorPreference = ref<ColorPreference>(stored('mode', ['system', 'light', 'dark'] as const, 'system'));
  const isSystemDark = ref(systemDark());
  const dir = ref<'ltr' | 'rtl'>('ltr');

  let mq: MediaQueryList | undefined;
  const onChange = () => {
    isSystemDark.value = !!mq?.matches;
  };
  onMounted(() => {
    mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    mq?.addEventListener('change', onChange);
  });
  onBeforeUnmount(() => mq?.removeEventListener('change', onChange));

  const colorMode = computed<ColorMode>(() =>
    colorPreference.value === 'system' ? (isSystemDark.value ? 'dark' : 'light') : colorPreference.value,
  );

  watch(themeName, (t) => localStorage.setItem('docs:theme', t));
  watch(colorPreference, (p) => localStorage.setItem('docs:mode', p));
  watch(colorMode, (m) => document.documentElement.classList.toggle('dark', m === 'dark'), { immediate: true });

  const settings: DocsSettings = {
    themeName: readonly(themeName),
    setThemeName: (t) => {
      themeName.value = t;
    },
    colorPreference: readonly(colorPreference),
    colorMode,
    dir: readonly(dir),
    setColorPreference: (p) => {
      colorPreference.value = p;
    },
    setDir: (d) => {
      dir.value = d;
    },
  };
  provide(KEY, settings);
  return settings;
}

export function useDocsSettings(): DocsSettings {
  const v = inject(KEY, null);
  if (!v) throw new Error('provideDocsSettings missing');
  return v;
}
