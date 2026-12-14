import { render, waitFor } from '@testing-library/vue';
import { defineComponent } from 'vue';
import { describe, expect, test, vi } from 'vitest';
import { act } from '../renderHook';
import { useDataGrid, type DataGridInstance, type GridColumnDef, type UseDataGridOptions } from '../../src';

interface Item {
  id: string;
  a: string;
  b: string;
}
const data: Item[] = [
  { id: '1', a: 'A1', b: 'B1' },
  { id: '2', a: 'A2', b: 'B2' },
];
const columns: GridColumnDef<Item>[] = [
  { accessorKey: 'a', header: 'A' },
  { accessorKey: 'b', header: 'B' },
];

function renderHeadless(options: Partial<UseDataGridOptions<Item>> = {}) {
  const current: { grid: DataGridInstance<Item> | null } = { grid: null };
  const Probe = defineComponent({
    setup() {
      current.grid = useDataGrid<Item>({ columns, data, getRowId: (r) => r.id, ...options });
      return () => null;
    },
  });
  render(Probe);
  return () => current.grid!;
}

describe('column events use the onXChange names', () => {
  test('onColumnOrderChange gets the new order and the moved column', () => {
    const onColumnOrderChange = vi.fn();
    const grid = renderHeadless({ onColumnOrderChange });
    act(() => void grid().actions.moveColumn('b', 'a'));
    expect(onColumnOrderChange).toHaveBeenCalledWith(['b', 'a'], { columnId: 'b' });
  });

  test('onColumnPinningChange gets the whole pinning and what changed', () => {
    const onColumnPinningChange = vi.fn();
    const grid = renderHeadless({ onColumnPinningChange });
    act(() => grid().actions.pinColumn('b', 'left'));
    expect(onColumnPinningChange).toHaveBeenCalledWith({ left: ['b'], right: [] }, { columnIds: ['b'], side: 'left' });
  });

  test('onColumnSizingChange gets the sizes', async () => {
    const onColumnSizingChange = vi.fn();
    const grid = renderHeadless({ onColumnSizingChange });
    act(() => grid().table.setColumnSizing({ a: 222 }));
    await waitFor(() => expect(onColumnSizingChange).toHaveBeenCalledWith(expect.objectContaining({ a: 222 })));
  });
});
