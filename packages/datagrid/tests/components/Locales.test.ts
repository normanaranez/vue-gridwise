import { defineComponent, h, nextTick, shallowRef } from 'vue';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/vue';
import { beforeAll, describe, expect, test } from 'vitest';
import { DataGrid, ar, de, en, es, fr, ja, type DataGridProps } from '../../src';
import * as headless from '../../src/headless';
import { flatColumns, makePeople, type Person } from '../fixtures';

const renderGrid = (props: Partial<DataGridProps<Person>> = {}) => {
  const current = shallowRef(props);
  const data = makePeople(3);
  render(defineComponent({ setup: () => () => h(DataGrid<Person>, { columns: flatColumns, data, getRowId: (r: Person) => r.id, height: 300, ...current.value }) }));
  return {
    rerender: async (p: Partial<DataGridProps<Person>>) => {
      current.value = p;
      await nextTick();
    },
  };
};

beforeAll(() => {
  // Drag and drop reads these once a drag starts; jsdom lacks them.
  document.getAnimations ??= () => [];
  Element.prototype.getAnimations ??= () => [];
  document.elementFromPoint ??= () => null;
  globalThis.IntersectionObserver ??= class {
    observe = () => undefined;
    unobserve = () => undefined;
    disconnect = () => undefined;
    takeRecords() {
      return [];
    }
  } as unknown as typeof IntersectionObserver;
});

const header = (id: string) => document.querySelector<HTMLElement>(`[role="columnheader"][data-col-id="${id}"]`)!;
const press = async (el: Element, key: string) => {
  await fireEvent.keyDown(el, { key, code: key === ' ' ? 'Space' : key });
};

describe('ready-made languages', () => {
  test('the main and headless entries export them', () => {
    for (const [name, locale] of Object.entries({ de, fr, es, ja, ar })) {
      expect(headless).toHaveProperty(name, locale);
      expect(locale.code.startsWith(name)).toBe(true);
    }
  });

  test('one import puts the whole grid in that language', async () => {
    renderGrid({ locale: de, initialConfig: { sidebarOpen: true } });
    expect(screen.getByRole('grid', { name: 'Datentabelle' })).toBeInTheDocument();
    expect(screen.getByText('3 von 3 Zeilen')).toBeInTheDocument();
    const texts = [...document.querySelectorAll<HTMLElement>('[aria-label], [title], [placeholder]')].flatMap((el) =>
      ['aria-label', 'title', 'placeholder'].map((a) => el.getAttribute(a)).filter((v) => v !== null),
    );
    const english = new Set(Object.values(en).filter((v): v is string => typeof v === 'string' && !Object.values(de).includes(v)));
    expect(texts.filter((v) => english.has(v))).toEqual([]);
  });

  test('dragging a column is described and announced in the language', async () => {
    renderGrid({ locale: de });
    const first = header('firstName');
    expect(first).toHaveAttribute('aria-roledescription', 'verschiebbare Spaltenüberschrift');
    await waitFor(() => expect(first).toHaveAccessibleDescription(de.columnDragInstructions));
    first.focus();
    await press(first, ' ');
    await waitFor(() => expect(screen.getByText('Spalte First name aufgenommen.')).toBeInTheDocument());
    await press(document.activeElement ?? first, 'Escape');
    await waitFor(() => expect(screen.getByText('Verschieben der Spalte First name abgebrochen.')).toBeInTheDocument());
  });

  test('the sidebar names what its grips do', async () => {
    renderGrid({ locale: de, initialConfig: { sidebarOpen: true } });
    const grip = within(screen.getByRole('complementary')).getByRole('button', { name: 'First name verschieben' });
    expect(grip).toHaveAttribute('aria-roledescription', 'verschiebbar');
  });

  test("long texts leave room for the sidebar's column names", async () => {
    renderGrid({ locale: de, initialConfig: { sidebarOpen: true } });
    const pin = within(screen.getByRole('complementary')).getAllByRole('combobox', { name: /^Fixieren/ })[0]!;
    expect(pin).toHaveStyle({ maxWidth: '96px' });
  });

  test('changing the language changes the drag instructions too', async () => {
    const grouped = { showGroupPanel: true, initialConfig: { grouping: ['city'] } };
    const { rerender } = renderGrid({ locale: de, ...grouped });
    const chip = () => document.querySelector<HTMLElement>('[data-dg-group-panel] [aria-describedby]')!;
    await waitFor(() => expect(header('firstName')).toHaveAccessibleDescription(de.columnDragInstructions));
    await waitFor(() => expect(chip()).toHaveAccessibleDescription(de.groupChipInstructions));
    await rerender({ locale: fr, ...grouped });
    await waitFor(() => expect(header('firstName')).toHaveAccessibleDescription(fr.columnDragInstructions));
    await waitFor(() => expect(chip()).toHaveAccessibleDescription(fr.groupChipInstructions));
  });
});
