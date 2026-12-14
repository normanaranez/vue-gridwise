import { defineComponent, h, nextTick, shallowRef } from 'vue';
import { render } from '@testing-library/vue';
import { DataGrid, DataGridThemeProvider, materialTheme, provideDataGridTheme, type GridColumnDef } from '../../src';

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
