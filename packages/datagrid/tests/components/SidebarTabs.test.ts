import { fireEvent, render, screen, within } from '@testing-library/vue';
import { describe, expect, it } from 'vitest';
import { h } from 'vue';
import { DataGrid, type DataGridProps } from '../../src';
import { flatColumns, makePeople, type Person } from '../fixtures';

const renderGrid = (props: Partial<DataGridProps<Person>> = {}) =>
  render(
    h(DataGrid<Person>, {
      columns: flatColumns,
      data: makePeople(5),
      getRowId: (r: Person) => r.id,
      initialConfig: { sidebarOpen: true },
      ...props,
    } as never),
  );

const sidebar = () => screen.getByRole('complementary');
const tabNames = () => within(sidebar()).getAllByRole('tab').map((t) => t.textContent?.trim());

describe('sidebar tabs', () => {
  it('shows only the columns panel by default, with no tab strip', () => {
    renderGrid();
    const aside = within(sidebar());
    expect(aside.queryByRole('tablist')).not.toBeInTheDocument();
    expect(aside.queryByRole('tab')).not.toBeInTheDocument();
    expect(aside.queryByRole('tabpanel')).not.toBeInTheDocument();
    expect(aside.getByRole('searchbox', { name: /Search columns/ })).toBeInTheDocument();
  });

  it('shows a tab for each tab that is turned on', () => {
    renderGrid({ sidebar: { filters: true, views: true } });
    expect(tabNames()).toEqual(['Columns', 'Filters', 'Views']);
    expect(within(sidebar()).getByRole('tabpanel')).toBeInTheDocument();
  });

  it('turns tabs on one at a time', () => {
    renderGrid({ sidebar: { filters: true } });
    expect(tabNames()).toEqual(['Columns', 'Filters']);
  });

  it('a single tab other than columns shows its panel without a tab strip', () => {
    renderGrid({ sidebar: { columns: false, filters: true } });
    const aside = within(sidebar());
    expect(aside.queryByRole('tablist')).not.toBeInTheDocument();
    expect(aside.queryByRole('searchbox', { name: /Search columns/ })).not.toBeInTheDocument();
  });

  it('tabs sets the order, and a tab listed there is on unless its flag is false', () => {
    renderGrid({ sidebar: { tabs: ['views', 'columns', 'filters'], filters: false } });
    expect(tabNames()).toEqual(['Views', 'Columns']);
  });

  it('a flag turns on a tab that tabs leaves out, after the listed ones', () => {
    renderGrid({ sidebar: { tabs: ['filters'], columns: true } });
    expect(tabNames()).toEqual(['Filters', 'Columns']);
  });

  it('defaultTab falls back to the first shown tab when it is off', () => {
    renderGrid({ sidebar: { defaultTab: 'views' } });
    expect(within(sidebar()).getByRole('searchbox', { name: /Search columns/ })).toBeInTheDocument();
  });

  it('with every tab off there is no sidebar and no toggle', () => {
    renderGrid({ sidebar: { columns: false }, toolbarControls: { sidebarToggle: true } });
    expect(screen.queryByRole('complementary')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Toggle sidebar' })).not.toBeInTheDocument();
  });

  it('the views tab also shows the toolbar Views button', () => {
    renderGrid({ sidebar: { views: true } });
    expect(within(screen.getByRole('toolbar')).getByRole('button', { name: /Views/ })).toBeInTheDocument();
  });

  it('no toolbar Views button by default', () => {
    renderGrid();
    expect(within(screen.getByRole('toolbar')).queryByRole('button', { name: /Views/ })).not.toBeInTheDocument();
  });

  it('arrow keys still move between tabs', async () => {
    renderGrid({ sidebar: { filters: true } });
    const columnsTab = within(sidebar()).getByRole('tab', { name: 'Columns' });
    await fireEvent.keyDown(columnsTab, { key: 'ArrowRight' });
    expect(within(sidebar()).getByRole('tab', { name: 'Filters' })).toHaveAttribute('aria-selected', 'true');
  });
});
