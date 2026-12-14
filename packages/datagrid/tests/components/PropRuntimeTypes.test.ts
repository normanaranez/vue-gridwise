import { render, screen } from '@testing-library/vue';
import { getCurrentInstance, h, defineComponent } from 'vue';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { DataGrid, type GridColumnDef } from '../../src';

// Vue-only: `defineProps` turns TypeScript into runtime prop types. A `BivariantFn` prop reads as its return type
// (`Promise`, `Boolean`) and a `VNodeChild` prop as `Boolean`, and a Boolean prop that isn't passed is `false`, not
// React's `undefined`.

interface Item {
  id: string;
  name: string;
}
const columns: GridColumnDef<Item>[] = [{ accessorKey: 'name', header: 'Name' }];
afterEach(() => vi.restoreAllMocks());

describe('runtime prop types', () => {
  test('function props passed as functions raise no Vue prop warning', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(
      h(DataGrid<Item>, {
        columns,
        getRowId: (r: Item) => r.id,
        fetchPage: async () => ({ rows: [], nextCursor: null }),
        canDropRow: () => true,
        hasDetail: () => false,
      } as never),
    );
    expect(warn.mock.calls.flat().join(' ')).not.toMatch(/Invalid prop/);
  });

  test('function and render props left out are undefined, as in React', () => {
    let seen: Record<string, unknown> = {};
    const Probe = defineComponent(() => {
      // The grid's own props, read from its instance (the probe renders inside it through a slot).
      let owner = getCurrentInstance()!.parent;
      while (owner && !('columns' in owner.props)) owner = owner.parent;
      seen = { ...(owner?.props as Record<string, unknown>) };
      return () => null;
    });
    render(h(DataGrid<Item>, { columns, data: [], getRowId: (r: Item) => r.id } as never, { toolbar: () => h(Probe) }));
    expect(seen.columns).toBe(columns);
    for (const key of ['canDropRow', 'hasDetail', 'fetchPage', 'fetchGroups', 'emptyState', 'loadingState']) expect(seen[key], key).toBeUndefined();
  });

  test('an empty grid shows the built-in empty text', () => {
    render(h(DataGrid<Item>, { columns, data: [], getRowId: (r: Item) => r.id } as never));
    expect(screen.getByText('No rows to show')).toBeTruthy();
  });
});
