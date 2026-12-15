import { defineComponent, h, nextTick, shallowRef } from 'vue';
import { render } from '@testing-library/vue';
import { DataGrid, DataGridThemeProvider, elementPlusTheme, materialTheme, provideDataGridTheme, themes, type GridColumnDef } from '../../src';

// Vue-only: React's provider is covered by its SSR test only; here the provider, its composable form, precedence and
// reactivity are pinned through the grid's root attributes.
interface Item {
  id: string;
  name: string;
}
const columns: GridColumnDef<Item>[] = [{ accessorKey: 'name', header: 'Name' }];
const data: Item[] = [{ id: 'a', name: 'Ada' }];
const grid = (props: Record<string, unknown> = {}) => h(DataGrid<Item>, { columns, data, getRowId: (r: Item) => r.id, ...props });
const root = (container: Element) => container.querySelector('[data-dg-mode]') as HTMLElement;

test('grids below the provider take its theme and color mode', () => {
  const { container } = render(() => h(DataGridThemeProvider, { theme: materialTheme, colorMode: 'dark' }, () => grid()));
  expect(root(container)).toHaveAttribute('data-dg-mode', 'dark');
  expect(root(container)).toHaveAttribute('data-dg-theme', materialTheme.name);
});

test("a grid's own props win over the provider", () => {
  const { container } = render(() => h(DataGridThemeProvider, { colorMode: 'dark' }, () => grid({ colorMode: 'light' })));
  expect(root(container)).toHaveAttribute('data-dg-mode', 'light');
});

test('provideDataGridTheme applies a theme from setup, and follows changes', async () => {
  const mode = shallowRef<'light' | 'dark'>('dark');
  const Host = defineComponent({
    setup() {
      provideDataGridTheme(() => ({ colorMode: mode.value }));
      return () => grid();
    },
  });
  const { container } = render(Host);
  expect(root(container)).toHaveAttribute('data-dg-mode', 'dark');
  mode.value = 'light';
  await nextTick();
  expect(root(container)).toHaveAttribute('data-dg-mode', 'light');
});

test('without a provider the grid is light, default and standard', () => {
  const { container } = render(() => grid());
  expect(root(container)).toHaveAttribute('data-dg-mode', 'light');
  expect(root(container)).toHaveAttribute('data-dg-density', 'standard');
});

// React 1.3.1 drops the provider's density (the grid's config always has one); Vue makes it the default (DECISIONS).
test("the provider's density is the grid's starting density", () => {
  const { container } = render(() => h(DataGridThemeProvider, { density: 'compact' }, () => grid()));
  expect(root(container)).toHaveAttribute('data-dg-density', 'compact');
});

test("a grid's own initialConfig density wins over the provider's", () => {
  const { container } = render(() =>
    h(DataGridThemeProvider, { density: 'compact' }, () => grid({ initialConfig: { density: 'comfortable' } })),
  );
  expect(root(container)).toHaveAttribute('data-dg-density', 'comfortable');
});

// Vue only (user, 2026-12-14): an Element Plus preset, for apps built with Element Plus. Values are Element Plus's own
// CSS variables (theme-chalk base.css and dark/css-vars.css) and its default table sizes.
test('the Element Plus preset applies its tokens and table sizes', () => {
  const { container } = render(() => grid({ theme: themes.elementPlus }));
  const r = root(container);
  expect(r).toHaveAttribute('data-dg-theme', 'elementPlus');
  expect(r.style.getPropertyValue('--dg-accent')).toBe('#409eff');
  expect(r.style.getPropertyValue('--dg-header-text')).toBe('#909399');
  expect(r.style.getPropertyValue('--dg-radius')).toBe('4px');
  expect(r.style.getPropertyValue('--dg-row-height')).toBe('40px');
});

test('the Element Plus preset has a dark mode from Element Plus dark tokens', () => {
  const { container } = render(() => grid({ theme: elementPlusTheme, colorMode: 'dark' }));
  expect(root(container).style.getPropertyValue('--dg-bg')).toBe('#141414');
  expect(root(container).style.getPropertyValue('--dg-text')).toBe('#cfd3dc');
});

// An inset shadow on the pinned cells drew a band down the body rows' outer edge only (cell backgrounds hide it in the
// header and footer), so the pinned edge stays a plain line, as in the header and footer.
test('the Element Plus preset draws no pinned-column shadow in either mode', () => {
  for (const colorMode of ['light', 'dark'] as const) {
    const { container, unmount } = render(() => grid({ theme: elementPlusTheme, colorMode }));
    expect(root(container).style.getPropertyValue('--dg-pinned-shadow')).toBe('none');
    unmount();
  }
});
