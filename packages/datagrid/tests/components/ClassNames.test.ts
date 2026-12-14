import { render, screen } from '@testing-library/vue';
import userEvent from '@testing-library/user-event';
import { h } from 'vue';
import { expect, test } from 'vitest';
import { DataGrid, type GridColumnDef } from '../../src';

interface Item {
  id: string;
  name: string;
}
const columns: GridColumnDef<Item>[] = [{ accessorKey: 'name', header: 'Name' }];

test('classNames.menu styles the grid menus', async () => {
  render(h(DataGrid<Item>, { columns, data: [{ id: 'a', name: 'Ada' }], getRowId: (r: Item) => r.id, height: 300, classNames: { menu: 'my-menu' } }));
  await userEvent.click(screen.getByRole('button', { name: 'Name column menu' }));
  const menu = await screen.findByRole('menu');
  expect(menu.closest('.my-menu')).not.toBeNull();
});
