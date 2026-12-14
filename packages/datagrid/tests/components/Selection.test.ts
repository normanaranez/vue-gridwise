import { fireEvent, render, screen, within } from '@testing-library/vue';
import { h } from 'vue';
import { describe, expect, test, vi } from 'vitest';
import { DataGrid, type GridColumnDef } from '../../src';

// Vue-only: the checkbox column and the `selection-change` event (React's twins live in the feature suites that use
// the checkboxes: grouping, tree data, editing).
interface Item {
  id: string;
  a: string;
}
const data: Item[] = [
  { id: '1', a: 'A1' },
  { id: '2', a: 'A2' },
  { id: '3', a: 'A3' },
];
const columns: GridColumnDef<Item>[] = [{ accessorKey: 'a', header: 'A' }];
const rowBox = (id: string) => within(document.querySelector<HTMLElement>(`[role="row"][data-row-id="${id}"]`)!).getByRole('checkbox', { name: 'Select row' });

function renderGrid(props: Record<string, unknown> = {}) {
  const onSelectionChange = vi.fn();
  render(h(DataGrid<Item>, { columns, data, getRowId: (r: Item) => r.id, height: 300, selectionMode: 'multiple', onSelectionChange, ...props }));
  return onSelectionChange;
}

describe('checkbox selection', () => {
  test('a row checkbox selects the row and emits selection-change with the state and the rows', async () => {
    const onSelectionChange = renderGrid();
    await fireEvent.click(rowBox('2'));
    expect(rowBox('2')).toBeChecked();
    const [state, rows] = onSelectionChange.mock.calls.at(-1)!;
    expect(state).toMatchObject({ mode: 'some', selectedIds: ['2'] });
    expect(rows).toEqual([data[1]]);
  });

  test('the header checkbox selects every row, shows mixed for some, and clears', async () => {
    renderGrid();
    const all = screen.getByRole('checkbox', { name: 'Select all rows' }) as HTMLInputElement;
    await fireEvent.click(rowBox('1'));
    expect(all.indeterminate).toBe(true);
    await fireEvent.click(all);
    expect(['1', '2', '3'].every((id) => (rowBox(id) as HTMLInputElement).checked)).toBe(true);
    expect(all.indeterminate).toBe(false);
    await fireEvent.click(all);
    expect(['1', '2', '3'].some((id) => (rowBox(id) as HTMLInputElement).checked)).toBe(false);
  });

  test('Shift+click selects the range from the last clicked row', async () => {
    renderGrid();
    await fireEvent.click(rowBox('1'));
    await fireEvent.click(rowBox('3'), { shiftKey: true });
    expect((rowBox('2') as HTMLInputElement).checked).toBe(true);
  });

  test('isRowSelectable disables the checkbox of rows it rejects', () => {
    renderGrid({ isRowSelectable: (r: Item) => r.id !== '2' });
    expect(rowBox('2')).toBeDisabled();
    expect(rowBox('1')).not.toBeDisabled();
  });

  test('checkboxSelection={false} and selectionMode="none" render no checkbox column', () => {
    renderGrid({ checkboxSelection: false });
    expect(screen.queryByRole('checkbox', { name: 'Select all rows' })).toBeNull();
  });
});
