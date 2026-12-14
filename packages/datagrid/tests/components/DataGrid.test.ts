import { render } from '@testing-library/vue';
import { DataGrid } from '../../src';

test('renders the grid root with the default height', () => {
  const { container } = render(DataGrid, {
    props: { columns: [], data: [], getRowId: (_row: unknown, index: number) => String(index) },
  });
  const root = container.querySelector('.dg-root') as HTMLElement;
  expect(root).toHaveAttribute('role', 'grid');
  expect(root.style.height).toBe('480px');
});
