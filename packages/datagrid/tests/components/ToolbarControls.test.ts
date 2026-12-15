import { fireEvent, render, screen, waitFor, within } from '@testing-library/vue';
import { describe, expect, it } from 'vitest';
import { h } from 'vue';
import { DataGrid, type DataGridProps } from '../../src';
import { flatColumns, makePeople, type Person } from '../fixtures';

const renderGrid = (props: Partial<DataGridProps<Person>> = {}) =>
  render(h(DataGrid<Person>, { columns: flatColumns, data: makePeople(5), getRowId: (r: Person) => r.id, ...props } as never));

const toolbar = () => screen.getByRole('toolbar');

describe('toolbarControls', () => {
  it('shows only the search box by default', () => {
    renderGrid();
    const bar = within(toolbar());
    expect(bar.getByRole('searchbox')).toBeInTheDocument();
    expect(bar.queryByRole('button', { name: 'Undo' })).not.toBeInTheDocument();
    expect(bar.queryByRole('button', { name: 'Redo' })).not.toBeInTheDocument();
    expect(bar.queryByRole('combobox', { name: 'Density' })).not.toBeInTheDocument();
    expect(bar.queryByRole('button', { name: /Export/ })).not.toBeInTheDocument();
    expect(bar.queryByRole('button', { name: 'Keyboard shortcuts' })).not.toBeInTheDocument();
    expect(bar.queryByRole('button', { name: 'Toggle sidebar' })).not.toBeInTheDocument();
  });

  it('shows each control that is turned on', () => {
    renderGrid({ toolbarControls: { undoRedo: true, density: true, export: true, shortcuts: true, sidebarToggle: true } });
    const bar = within(toolbar());
    expect(bar.getByRole('searchbox')).toBeInTheDocument();
    expect(bar.getByRole('button', { name: 'Undo' })).toBeInTheDocument();
    expect(bar.getByRole('button', { name: 'Redo' })).toBeInTheDocument();
    expect(bar.getByRole('combobox', { name: 'Density' })).toBeInTheDocument();
    expect(bar.getByRole('button', { name: /Export/ })).toBeInTheDocument();
    expect(bar.getByRole('button', { name: 'Keyboard shortcuts' })).toBeInTheDocument();
    expect(bar.getByRole('button', { name: 'Toggle sidebar' })).toBeInTheDocument();
  });

  it('hides the search box when search is off', () => {
    renderGrid({ toolbarControls: { search: false, density: true } });
    const bar = within(toolbar());
    expect(bar.queryByRole('searchbox')).not.toBeInTheDocument();
    expect(bar.getByRole('combobox', { name: 'Density' })).toBeInTheDocument();
  });

  it('the sidebar toggle still needs the sidebar to be enabled', () => {
    renderGrid({ toolbarControls: { sidebarToggle: true }, sidebar: { enabled: false } });
    expect(within(toolbar()).queryByRole('button', { name: 'Toggle sidebar' })).not.toBeInTheDocument();
  });

  it('the export shortcut still opens the export menu when its button is hidden', async () => {
    renderGrid();
    const grid = screen.getByRole('grid');
    const cell = within(grid).getAllByRole('gridcell')[0]!;
    await fireEvent.mouseDown(cell);
    await fireEvent.mouseUp(cell);
    await fireEvent.keyDown(grid, { key: 'e', ctrlKey: true });
    await waitFor(() => expect(screen.getByRole('dialog', { name: 'Export' })).toBeInTheDocument());
  });
});
