import { defineComponent, h, nextTick, shallowRef } from 'vue';
import { render, screen } from '@testing-library/vue';
import { expect, test } from 'vitest';
import { DataGrid, en, type GridColumnDef, type GridLocale } from '../../src';

// Vue-only: the `locale` prop is merged over English on the grid, and follows changes (provideLocale is a computed).
interface Item {
  id: string;
  name: string;
}
const columns: GridColumnDef<Item>[] = [{ accessorKey: 'name', header: 'Name' }];

function renderGrid(locale: Partial<GridLocale> | undefined, data: Item[] = [{ id: 'a', name: 'Ada' }]) {
  const current = shallowRef(locale);
  const Host = defineComponent({
    setup: () => () => h(DataGrid<Item>, { columns, data, getRowId: (r: Item) => r.id, height: 300, locale: current.value }),
  });
  render(Host);
  return async (next: Partial<GridLocale> | undefined) => {
    current.value = next;
    await nextTick();
  };
}

test('a partial locale replaces only the strings it gives', () => {
  renderGrid({ searchPlaceholder: 'Alle Spalten durchsuchen…' });
  expect(screen.getByPlaceholderText('Alle Spalten durchsuchen…')).toBeInTheDocument();
  // Not given: still English.
  expect(screen.getByRole('grid', { name: en.grid })).toBeInTheDocument();
});

test('function strings receive their arguments', () => {
  renderGrid({ rowsCount: (shown, total) => `${shown}/${total ?? '?'} Zeilen` });
  expect(screen.getByText('1/1 Zeilen')).toBeInTheDocument();
});

test('changing the locale prop re-renders the text', async () => {
  const setLocale = renderGrid(undefined, []);
  expect(screen.getByText(en.noRows)).toBeInTheDocument();
  await setLocale({ noRows: 'Keine Zeilen' });
  expect(screen.getByText('Keine Zeilen')).toBeInTheDocument();
  expect(screen.queryByText(en.noRows)).toBeNull();
});
