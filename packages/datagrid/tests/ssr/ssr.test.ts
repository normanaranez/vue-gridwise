// @vitest-environment node
import { h } from 'vue';
import { renderToString } from '@vue/server-renderer';
import { DataGrid } from '../../src';

it('has no DOM globals in this environment', () => {
  expect(typeof window).toBe('undefined');
  expect(typeof document).toBe('undefined');
});

it('renders a client-data grid', async () => {
  const html = await renderToString(
    h(DataGrid<{ id: string }>, { columns: [], data: [{ id: 'a' }], getRowId: (row) => row.id }),
  );
  expect(html).toContain('class="dg-root');
});
