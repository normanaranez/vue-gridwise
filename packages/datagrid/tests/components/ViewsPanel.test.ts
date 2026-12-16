import { fireEvent, render, screen, within } from '@testing-library/vue';
import { describe, expect, it } from 'vitest';
import { h } from 'vue';
import { DataGrid, type DataGridProps, type GridView } from '../../src';
import { flatColumns, makePeople, type Person } from '../fixtures';

const builtIn: GridView = {
  id: 'top',
  name: 'Top earners',
  readOnly: true,
  config: {
    version: 1,
    columnOrder: [],
    columnSizing: {},
    columnVisibility: {},
    columnPinning: { left: [], right: [] },
    sorting: [{ id: 'age', desc: true }],
    columnFilters: [],
    alignment: {},
  },
};

const renderGrid = (props: Partial<DataGridProps<Person>> = {}) =>
  render(
    h(DataGrid<Person>, {
      columns: flatColumns,
      data: makePeople(5),
      getRowId: (r: Person) => r.id,
      sidebar: { views: true, defaultTab: 'views' },
      initialConfig: { sidebarOpen: true },
      ...props,
    } as never),
  );

const panel = () => within(screen.getByRole('tabpanel', { name: 'Views' }));
const list = () => within(panel().getByRole('list', { name: 'Views' }));
const saveNew = async (name: string) => {
  await fireEvent.update(panel().getByRole('textbox', { name: 'View name' }), name);
  await fireEvent.click(panel().getByRole('button', { name: 'Save as new view' }));
};
const viewItem = (name: string) => list().getAllByRole('listitem').find((li) => li.textContent?.includes(name))!;

describe('views panel', () => {
  it('a saved view is listed as the current view', async () => {
    renderGrid();
    await saveNew('Mine');
    expect(list().getByRole('button', { name: /^Mine/ })).toHaveAttribute('aria-current', 'true');
  });

  it('saving with no name uses the default name', async () => {
    renderGrid();
    await fireEvent.click(panel().getByRole('button', { name: 'Save as new view' }));
    expect(list().getByRole('button', { name: /^My view/ })).toBeInTheDocument();
  });

  it('each view has icon actions named after the view', async () => {
    renderGrid();
    await saveNew('Mine');
    const item = within(viewItem('Mine'));
    for (const name of ['Rename Mine', 'Duplicate Mine', 'Set as default Mine', 'Delete Mine']) {
      expect(item.getByRole('button', { name })).toBeInTheDocument();
    }
  });

  it('built-in views can be duplicated and made default but not renamed or deleted', async () => {
    renderGrid({ views: [builtIn] });
    const item = within(viewItem('Top earners'));
    expect(item.getByText('Built-in')).toBeInTheDocument();
    expect(item.getByRole('button', { name: 'Duplicate Top earners' })).toBeInTheDocument();
    expect(item.queryByRole('button', { name: 'Rename Top earners' })).not.toBeInTheDocument();
    expect(item.queryByRole('button', { name: 'Delete Top earners' })).not.toBeInTheDocument();
  });

  it('renaming saves on Enter and Escape cancels', async () => {
    renderGrid();
    await saveNew('Mine');
    await fireEvent.click(within(viewItem('Mine')).getByRole('button', { name: 'Rename Mine' }));
    const input = panel().getByRole('textbox', { name: 'Rename Mine' });
    await fireEvent.update(input, 'Ours');
    await fireEvent.keyDown(input, { key: 'Escape' });
    expect(list().getByRole('button', { name: /^Mine/ })).toBeInTheDocument();

    await fireEvent.click(within(viewItem('Mine')).getByRole('button', { name: 'Rename Mine' }));
    const again = panel().getByRole('textbox', { name: 'Rename Mine' });
    await fireEvent.update(again, 'Ours');
    await fireEvent.submit(again);
    expect(list().getByRole('button', { name: /^Ours/ })).toBeInTheDocument();
  });

  it('deleting asks for a second click', async () => {
    renderGrid();
    await saveNew('Mine');
    await fireEvent.click(within(viewItem('Mine')).getByRole('button', { name: 'Delete Mine' }));
    // Armed: still listed, and the button now says Delete.
    const confirm = within(viewItem('Mine')).getByRole('button', { name: 'Delete Mine' });
    expect(confirm).toHaveTextContent('Delete');
    await fireEvent.click(confirm);
    expect(list().queryByRole('button', { name: /^Mine/ })).not.toBeInTheDocument();
  });

  it('the star marks the default view', async () => {
    renderGrid();
    await saveNew('Mine');
    const star = within(viewItem('Mine')).getByRole('button', { name: 'Set as default Mine' });
    expect(star).toHaveAttribute('aria-pressed', 'false');
    await fireEvent.click(star);
    expect(within(viewItem('Mine')).getByRole('button', { name: 'Set as default Mine' })).toHaveAttribute('aria-pressed', 'true');
    expect(within(viewItem('Mine')).getByText('Default')).toBeInTheDocument();
  });

  it('duplicating adds a copy', async () => {
    renderGrid();
    await saveNew('Mine');
    await fireEvent.click(within(viewItem('Mine')).getByRole('button', { name: 'Duplicate Mine' }));
    expect(list().getByRole('button', { name: /^Mine \(copy\)/ })).toBeInTheDocument();
  });
});
