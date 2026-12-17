import { fireEvent, render, screen, waitFor, within } from '@testing-library/vue';
import { describe, expect, it } from 'vitest';
import { computed, defineComponent, h, nextTick, ref } from 'vue';
import { DataGrid, type DataGridProps, type DataGridRef } from '../../src';
import { flatColumns, makePeople, type Person } from '../fixtures';

const people = makePeople(5);
const renderGrid = (props: Partial<DataGridProps<Person>> = {}) => {
  const gridRef = ref<DataGridRef<Person> | null>(null);
  const utils = render(
    defineComponent({
      setup: () => () => h(DataGrid<Person>, { ref: gridRef, columns: flatColumns, data: people, getRowId: (r: Person) => r.id, ...props } as never),
    }),
  );
  return { ref: { get current() { return gridRef.value; } }, ...utils };
};
const dataRows = () => screen.getAllByRole('row').filter((r) => r.hasAttribute('data-row-id'));
const panelTitle = () => document.querySelector('[data-dg-sidebar-title]')?.textContent;

describe('external controls', () => {
  it('ref.setSearch filters the rows, and the toolbar search box shows the text', async () => {
    const { ref } = renderGrid();
    const name = people[2]!.firstName;
    ref.current!.setSearch(name);
    await waitFor(() => expect(dataRows().every((r) => r.textContent?.includes(name))).toBe(true));
    expect(dataRows().length).toBeLessThan(people.length);
    expect(within(screen.getByRole('toolbar')).getByRole('searchbox')).toHaveValue(name);
  });

  it('ref.openSidebar opens the given panel, and ref.closeSidebar closes it', async () => {
    const { ref } = renderGrid({ sidebar: { tabs: ['columns', 'filters', 'views'] } });
    ref.current!.openSidebar('filters');
    await nextTick();
    expect(screen.getByRole('complementary')).toBeInTheDocument();
    expect(panelTitle()).toBe('Filters');
    ref.current!.openSidebar('views');
    await nextTick();
    expect(panelTitle()).toBe('Views');
    ref.current!.closeSidebar();
    await nextTick();
    expect(screen.queryByRole('complementary')).not.toBeInTheDocument();
  });

  it('openSidebar() without a tab opens the last panel shown, and a tab the sidebar does not show opens the first', async () => {
    const { ref } = renderGrid({ sidebar: { tabs: ['columns', 'filters'] } });
    ref.current!.openSidebar('filters');
    ref.current!.closeSidebar();
    ref.current!.openSidebar();
    await nextTick();
    expect(panelTitle()).toBe('Filters');
    ref.current!.openSidebar('views');
    await nextTick();
    expect(panelTitle()).toBe('Columns');
  });

  it('openSidebar does nothing when the sidebar is turned off', async () => {
    const { ref } = renderGrid({ sidebar: { enabled: false } });
    ref.current!.openSidebar('columns');
    await nextTick();
    expect(screen.queryByRole('complementary')).not.toBeInTheDocument();
  });

  it('sidebar.buttons false hides the button strip; the panel still opens and its close button returns focus', async () => {
    const { ref } = renderGrid({
      sidebar: { buttons: false, tabs: ['columns', 'filters'] },
    });
    expect(screen.queryByRole('tablist')).not.toBeInTheDocument();
    const outside = document.createElement('button');
    document.body.appendChild(outside);
    outside.focus();
    ref.current!.openSidebar('filters');
    await nextTick();
    expect(screen.queryByRole('tablist')).not.toBeInTheDocument();
    const panel = screen.getByRole('complementary');
    expect(panelTitle()).toBe('Filters');
    await fireEvent.click(within(panel).getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('complementary')).not.toBeInTheDocument();
    expect(document.activeElement).toBe(outside);
    outside.remove();
  });

  it('ref.openShortcuts opens the keyboard shortcuts dialog without a toolbar', async () => {
    const { ref } = renderGrid({ showToolbar: false });
    ref.current!.openShortcuts();
    await nextTick();
    expect(screen.getByRole('dialog', { name: 'Keyboard shortcuts' })).toBeInTheDocument();
  });

  it('ref.views saves the layout as a view, lists it and applies it', async () => {
    const { ref } = renderGrid({ showToolbar: false });
    ref.current!.setConfig({ sorting: [{ id: 'age', desc: true }] });
    await nextTick();
    ref.current!.views.saveAsNew('Oldest first');
    await nextTick();
    const view = ref.current!.views.state.views.find((v) => v.name === 'Oldest first');
    expect(view).toBeDefined();
    expect(ref.current!.views.activeView?.name).toBe('Oldest first');
    ref.current!.setConfig({ sorting: [] });
    await nextTick();
    expect(ref.current!.views.modified).toBe(true);
    ref.current!.views.apply(view!.id);
    await nextTick();
    expect(ref.current!.getConfig().sorting).toEqual([{ id: 'age', desc: true }]);
  });

  it('ref.views is live: a held views object shows a change as soon as the action returns', () => {
    const { ref } = renderGrid({ showToolbar: false });
    const views = ref.current!.views;
    views.saveAsNew('Mine');
    expect(views.state.views.map((v) => v.name)).toEqual(['Mine']);
    expect(views.activeView?.name).toBe('Mine');
  });
});

describe('external controls in a Vue parent', () => {
  it('a parent that renders ref.views with inline grid props does not re-render forever', async () => {
    let renders = 0;
    const grid = ref<DataGridRef<Person> | null>(null);
    const Parent = defineComponent({
      setup: () => {
        const views = computed(() => grid.value?.views.state.views ?? []);
        const active = computed(() => grid.value?.views.activeView?.id ?? '');
        return () => {
          renders++;
          if (renders > 50) throw new Error('render loop');
          return h('div', [
            h('select', { value: active.value }, views.value.map((v) => h('option', { key: v.id, value: v.id }, v.name))),
            // Inline props: a new object and function on every render, as templates write them.
            h(DataGrid<Person>, { ref: grid, columns: flatColumns, data: people, getRowId: (r: Person) => r.id, sidebar: { buttons: false, tabs: ['columns'] } } as never),
          ]);
        };
      },
    });
    render(Parent);
    await new Promise((r) => setTimeout(r, 100));
    expect(renders).toBeLessThan(10);
    grid.value!.views.saveAsNew('Mine');
    await nextTick();
    expect(document.querySelector('option')?.textContent).toBe('Mine');
    expect(renders).toBeLessThan(12);
  });
});

describe('external controls: reactive reads', () => {
  it('a computed over ref.canUndo() and ref.canRedo() follows layout changes', async () => {
    const { ref: grid } = renderGrid({ showToolbar: false });
    const canUndo = computed(() => grid.current?.canUndo() ?? false);
    const canRedo = computed(() => grid.current?.canRedo() ?? false);
    expect(canUndo.value).toBe(false);
    grid.current!.setConfig({ sorting: [{ id: 'age', desc: true }] });
    await nextTick();
    expect(canUndo.value).toBe(true);
    grid.current!.undo();
    await nextTick();
    expect(canRedo.value).toBe(true);
  });
});
