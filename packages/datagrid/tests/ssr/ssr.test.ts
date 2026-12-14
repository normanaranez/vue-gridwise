// @vitest-environment node
import { h } from 'vue';
import { renderToString } from '@vue/server-renderer';
import { DataGrid, localStorageAdapter, memoryStorageAdapter, themes, type FetchGroupsResult, type FetchPageResult } from '../../src';
import { flatColumns, groupedColumns, makePeople, type Person } from '../fixtures';

// Server rendering must not touch window/document/localStorage, and must
// produce the grid's skeleton so hydration has something to match.
describe('server rendering', () => {
  it('has no DOM globals in this environment', () => {
    expect(typeof window).toBe('undefined');
    expect(typeof document).toBe('undefined');
  });

  it('renders a client-data grid', async () => {
    const html = await renderToString(h(DataGrid<Person>, { columns: flatColumns, data: makePeople(50), getRowId: (r: Person) => r.id, height: 400 }));
    expect(html).toContain('role="grid"');
    expect(html).toContain('First name');
  });

  it('renders grouped columns, selection, theme and RTL', async () => {
    const html = await renderToString(
      h(DataGrid<Person>, {
        columns: groupedColumns,
        data: makePeople(10),
        getRowId: (r: Person) => r.id,
        selectionMode: 'multiple',
        checkboxSelection: true,
        theme: themes.material,
        colorMode: 'dark',
        dir: 'rtl',
        floatingFilters: true,
      }),
    );
    expect(html).toContain('dir="rtl"');
    expect(html).toContain('data-dg-mode="dark"');
  });

  it('renders a server-data grid without fetching', async () => {
    const fetchPage = vi.fn(async (): Promise<FetchPageResult<Person>> => ({ rows: [], nextCursor: null }));
    const html = await renderToString(h(DataGrid<Person>, { columns: flatColumns, fetchPage, getRowId: (r: Person) => r.id }));
    expect(html).toContain('role="grid"');
    expect(fetchPage).not.toHaveBeenCalled();
  });

  it('does not touch storage while rendering on the server', async () => {
    const html = await renderToString(
      h(DataGrid<Person>, { columns: flatColumns, data: makePeople(5), getRowId: (r: Person) => r.id, storage: localStorageAdapter('ssr'), storageKey: 'ssr' }),
    );
    expect(html).toContain('role="grid"');
  });

  // Vue-only: Vue runs `immediate` watchers during setup, also on the server, where React's effects never run.
  it('does not read storage while rendering on the server', async () => {
    const storage = memoryStorageAdapter();
    const get = vi.spyOn(storage, 'get');
    await renderToString(h(DataGrid<Person>, { columns: flatColumns, data: makePeople(5), getRowId: (r: Person) => r.id, storage, storageKey: 'ssr' }));
    expect(get).not.toHaveBeenCalled();
  });

  it('renders a server-grouped grid without fetching groups', async () => {
    const fetchGroups = vi.fn(async (): Promise<FetchGroupsResult> => ({ groups: [], nextCursor: null }));
    const fetchPage = vi.fn(async (): Promise<FetchPageResult<Person>> => ({ rows: [], nextCursor: null }));
    const html = await renderToString(
      h(DataGrid<Person>, { columns: flatColumns, fetchPage, fetchGroups, getRowId: (r: Person) => r.id, initialConfig: { grouping: ['city'] } }),
    );
    expect(html).toContain('role="treegrid"');
    expect(fetchGroups).not.toHaveBeenCalled();
    expect(fetchPage).not.toHaveBeenCalled();
  });
});
