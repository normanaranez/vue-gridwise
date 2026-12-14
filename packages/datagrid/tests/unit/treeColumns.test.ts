// Vue-only: the tree cell's markup, rendered through the tree column like the grid will (React covers it in
// TreeData.test.tsx, ported in Phase 4).
import { fireEvent, render, screen } from '@testing-library/vue';
import { defineComponent, h, type VNodeChild } from 'vue';
import { createTreeColumn, type TreeRef } from '../../src/features/tree/treeColumns';
import { provideGridUi } from '../../src/components/GridContext';
import { en } from '../../src/features/i18n/locales/en';
import { asShape } from '../../src/core/columns';
import type { DataGridInstance } from '../../src/core/useDataGrid';
import type { GridRow } from '../../src';

interface Node {
  name: string;
}
const parent: Node = { name: 'docs' };
const tree: TreeRef<Node> = { current: { children: new Map([[parent, [{ name: 'a' }, { name: 'b' }]]]) } as never };

function renderCell(row: Partial<GridRow<Node>>, column: { showChildCount?: boolean } = {}) {
  const def = asShape(createTreeColumn<Node>(() => column, 'Name', (r) => r.name, tree)) as {
    cell: (ctx: { row: GridRow<Node>; getValue: () => unknown }) => VNodeChild;
  };
  const Host = defineComponent({
    setup() {
      // TreeCell reads only `grid.locale` from the context.
      provideGridUi({ grid: { locale: en } as unknown as DataGridInstance<Node> } as never);
      return () => def.cell({ row: row as GridRow<Node>, getValue: () => (row.original as Node).name });
    },
  });
  return render(Host);
}

test('a parent row shows an expand button named from the locale, indented by depth', async () => {
  const toggleExpanded = vi.fn();
  const { container } = renderCell(
    { original: parent, depth: 2, getCanExpand: () => true, getIsExpanded: () => false, toggleExpanded },
    { showChildCount: true },
  );
  const button = screen.getByRole('button', { name: en.expandRow });
  expect(button.getAttribute('aria-expanded')).toBe('false');
  expect((container.firstElementChild as HTMLElement).style.paddingInlineStart).toBe('36px');
  expect(container.textContent).toContain('docs');
  expect(container.textContent).toContain('(2)');
  await fireEvent.click(button);
  expect(toggleExpanded).toHaveBeenCalledOnce();
});

test('a leaf row has a spacer instead of a button', () => {
  const { container } = renderCell({ original: { name: 'a' }, depth: 1, getCanExpand: () => false, getIsExpanded: () => false });
  expect(screen.queryByRole('button')).toBeNull();
  expect(container.querySelector('[aria-hidden="true"]')).not.toBeNull();
});

test('outside a grid the cell fails with React\'s message', () => {
  const def = asShape(createTreeColumn<Node>(() => undefined, 'Name', (r) => r.name, tree)) as {
    cell: (ctx: unknown) => VNodeChild;
  };
  const errors = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  expect(() => render(() => h('div', [def.cell({ row: { original: parent, depth: 0, getCanExpand: () => false, getIsExpanded: () => false }, getValue: () => 'x' })]))).toThrow(
    'Grid components must be rendered inside <DataGrid>.',
  );
  errors.mockRestore();
});
