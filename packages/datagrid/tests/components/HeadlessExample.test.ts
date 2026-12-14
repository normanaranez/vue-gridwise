// Vue-only: the docs' Headless example (apps/docs/src/examples/Headless.vue) driven like a user, until its docs page
// and e2e arrive (Phase 6). React checks it only in the browser.
import { fireEvent, render, screen, within } from '@testing-library/vue';
import Headless from '../../../../apps/docs/src/examples/Headless.vue';

const bodyRows = () => within(screen.getAllByRole('rowgroup')[1]!).getAllByRole('row');
const firstNames = () => bodyRows().map((r) => within(r).getAllByRole('cell')[0]!.textContent);

beforeEach(() => localStorage.clear());

test('renders a plain table of the headless grid\'s rows and columns', () => {
  render(Headless);
  expect(screen.getAllByRole('columnheader')).toHaveLength(6);
  expect(bodyRows()).toHaveLength(20);
});

test('clicking a header sorts the rows and updates aria-sort', async () => {
  render(Headless);
  const header = screen.getAllByRole('columnheader')[0]!;
  await fireEvent.click(within(header).getByRole('button'));
  expect(header.getAttribute('aria-sort')).toBe('ascending');
  const names = firstNames();
  expect(names).toEqual([...names].sort((a, b) => a!.localeCompare(b!)));
});

test('typing in the search box filters the rows', async () => {
  render(Headless);
  const first = firstNames()[0]!;
  await fireEvent.update(screen.getByRole('searchbox', { name: 'Search' }), first);
  expect(bodyRows().length).toBeGreaterThan(0);
  expect(bodyRows().length).toBeLessThan(20);
  for (const row of bodyRows()) expect(row.textContent).toContain(first);
});
