import { render, screen, within } from '@testing-library/vue';
import { h } from 'vue';
import { DataGrid } from '../../src';
import { flatColumns, groupedColumns, makePeople, type Person } from '../fixtures';

const grid = (props: Record<string, unknown>) => render(h(DataGrid<Person>, { getRowId: (r: Person) => r.id, ...props } as never));

describe('DataGrid', () => {
  it('renders headers and rows from client data', () => {
    grid({ columns: flatColumns, data: makePeople(50) });
    const el = screen.getByRole('grid');
    expect(within(el).getByRole('columnheader', { name: /First name/ })).toBeInTheDocument();
    expect(within(el).getByText('First1')).toBeInTheDocument();
    expect(el).toHaveAttribute('aria-colcount', '4');
  });

  it('renders grouped headers on two rows', () => {
    grid({ columns: groupedColumns, data: makePeople(5) });
    expect(screen.getByRole('columnheader', { name: /^Name/ })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: /Details/ })).toBeInTheDocument();
    expect(screen.getAllByRole('row').filter((r) => r.getAttribute('aria-rowindex') === '1')).toHaveLength(1);
  });

  it('a column outside any header group spans every header row, so its label is centred', () => {
    grid({ columns: groupedColumns, data: makePeople(5) });
    const rowHeight = parseFloat(screen.getAllByRole('row')[0]!.style.height);
    const joined = screen.getByRole('columnheader', { name: /^Joined/ });
    expect(joined.style.height).toBe(`${rowHeight * 2}px`);
    expect(joined.style.marginTop).toBe(`${-rowHeight}px`);
    // A grouped column keeps its own row.
    const age = screen.getByRole('columnheader', { name: /^Age/ });
    expect(age.style.height).toBe('');
    expect(age.style.marginTop).toBe('');
  });
});

// Vue-only: the root element.
test('renders the grid root with the default height', () => {
  const { container } = grid({ columns: [], data: [] });
  const root = container.querySelector('.dg-root') as HTMLElement;
  expect(root.style.height).toBe('480px');
  expect(within(root).getByRole('grid')).toBeInTheDocument();
});
