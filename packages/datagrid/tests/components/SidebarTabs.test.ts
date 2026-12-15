import { fireEvent, render, screen, waitFor, within } from '@testing-library/vue';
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
  it('shows only the Columns button and panel by default', () => {
    renderGrid();
    const aside = within(sidebar());
    expect(tabNames()).toEqual(['Columns']);
    expect(aside.getByRole('tabpanel', { name: 'Columns' })).toBeInTheDocument();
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

  it('a single tab other than columns shows its button and panel', () => {
    renderGrid({ sidebar: { columns: false, filters: true } });
    const aside = within(sidebar());
    expect(tabNames()).toEqual(['Filters']);
    expect(aside.getByRole('tabpanel', { name: 'Filters' })).toBeInTheDocument();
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

describe('sidebar panels (AG Grid style)', () => {
  const closedGrid = (props: Partial<DataGridProps<Person>> = {}) => renderGrid({ initialConfig: { sidebarOpen: false }, ...props });
  // The strip stays while the sidebar is closed; the sidebar is a landmark only while a panel is open.
  const strip = () => screen.getByRole('tablist', { name: 'Columns' });
  const tab = (name: string) => within(strip()).getByRole('tab', { name });
  const panel = () => screen.queryByRole('tabpanel');

  it('the side buttons show while the sidebar is closed', () => {
    closedGrid({ sidebar: { filters: true, views: true } });
    expect(within(strip()).getAllByRole('tab').map((t) => t.textContent?.trim())).toEqual(['Columns', 'Filters', 'Views']);
    expect(strip()).toHaveAttribute('aria-orientation', 'vertical');
    expect(panel()).not.toBeInTheDocument();
    // Many grids on one page would otherwise each add a "Columns" landmark.
    expect(screen.queryByRole('complementary')).not.toBeInTheDocument();
    expect(tab('Columns')).toHaveAttribute('aria-selected', 'false');
  });

  it('a side button opens its panel, and clicking it again closes it', async () => {
    closedGrid({ sidebar: { filters: true } });
    await fireEvent.click(tab('Filters'));
    expect(panel()).toHaveAccessibleName('Filters');
    expect(tab('Filters')).toHaveAttribute('aria-selected', 'true');
    await fireEvent.click(tab('Filters'));
    await waitFor(() => expect(panel()).not.toBeInTheDocument());
    expect(tab('Filters')).toHaveAttribute('aria-selected', 'false');
  });

  it('another side button switches the open panel', async () => {
    renderGrid({ sidebar: { filters: true, views: true } });
    expect(panel()).toHaveAccessibleName('Columns');
    await fireEvent.click(tab('Views'));
    expect(panel()).toHaveAccessibleName('Views');
    expect(tab('Columns')).toHaveAttribute('aria-selected', 'false');
  });

  it('the panel header shows its title and its close button closes it', async () => {
    renderGrid({ sidebar: { filters: true } });
    const open = panel()!;
    expect(within(open).getByText('Columns', { selector: '[data-dg-sidebar-title]' })).toBeInTheDocument();
    await fireEvent.click(within(open).getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(panel()).not.toBeInTheDocument());
    expect(tab('Columns')).toHaveAttribute('aria-selected', 'false');
  });

  it('closing with the close button moves focus to the panel button', async () => {
    renderGrid({ sidebar: { filters: true } });
    const close = within(panel()!).getByRole('button', { name: 'Close' });
    close.focus();
    await fireEvent.click(close);
    await waitFor(() => expect(panel()).not.toBeInTheDocument());
    expect(tab('Columns')).toHaveFocus();
  });

  it('the sidebar shortcut reopens the last panel used', async () => {
    renderGrid({ sidebar: { filters: true } });
    await fireEvent.click(tab('Filters'));
    await fireEvent.click(tab('Filters'));
    await waitFor(() => expect(panel()).not.toBeInTheDocument());
    const grid = screen.getByRole('grid');
    const cell = within(grid).getAllByRole('gridcell')[0]!;
    await fireEvent.mouseDown(cell);
    await fireEvent.mouseUp(cell);
    await fireEvent.keyDown(grid, { key: 'b', ctrlKey: true });
    await waitFor(() => expect(panel()).toHaveAccessibleName('Filters'));
  });

  it('arrow keys move between side buttons without opening a closed panel', async () => {
    closedGrid({ sidebar: { filters: true } });
    await fireEvent.keyDown(tab('Columns'), { key: 'ArrowDown' });
    expect(tab('Filters')).toHaveFocus();
    expect(panel()).not.toBeInTheDocument();
  });
});
