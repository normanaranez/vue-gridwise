import { defineComponent, Fragment, h, type PropType, type VNodeChild } from 'vue';
import { useGridUi } from '../GridContext';

const Center = defineComponent({
  props: { label: { type: String, required: true }, busy: { type: Boolean, default: undefined } },
  setup(props, { slots }) {
    const ui = useGridUi();
    return () =>
      h(
        'div',
        {
          role: 'status',
          'aria-live': 'polite',
          'aria-busy': props.busy,
          'aria-label': props.label,
          class: `pointer-events-none sticky start-0 flex w-full items-center justify-center p-8 text-dg-muted ${ui.classNames.overlay ?? ''}`,
        },
        [h('div', { class: 'pointer-events-auto flex flex-col items-center gap-2 text-center' }, slots.default?.())],
      );
  },
});

/** The loading state; its default slot replaces the built-in text. */
export const Loading = defineComponent({
  name: 'GridLoading',
  setup(_, { slots }) {
    const { grid } = useGridUi();
    return () => h(Center, { label: grid.locale.loading, busy: true }, () => slots.default?.() ?? grid.locale.loading);
  },
});

/** The empty state; its default slot replaces the built-in text and "clear all filters" button. */
export const Empty = defineComponent({
  name: 'GridEmpty',
  setup(_, { slots }) {
    const { grid } = useGridUi();
    return () => {
      const filtered = grid.config.columnFilters.length > 0 || !!grid.config.globalFilter;
      const text = filtered ? grid.locale.noRowsFiltered : grid.locale.noRows;
      return h(
        Center,
        { label: text },
        () =>
          slots.default?.() ??
          h(Fragment, [
            h('span', text),
            filtered
              ? h(
                  'button',
                  { type: 'button', class: 'rounded-dg px-2 py-1 text-dg-accent hover:bg-dg-hover', onClick: () => grid.actions.clearFilters() },
                  grid.locale.clearAllFilters,
                )
              : null,
          ]),
      );
    };
  },
});

/** The error state, with a retry button; `render` replaces its content. */
export const ErrorState = defineComponent({
  name: 'GridErrorState',
  props: {
    error: null as unknown as PropType<unknown>,
    retry: { type: Function as PropType<() => void>, required: true },
    render: { type: Function as PropType<(error: unknown, retry: () => void) => VNodeChild>, default: undefined },
  },
  setup(props) {
    const { grid } = useGridUi();
    return () => {
      const error: unknown = props.error;
      return h(
        'div',
        { role: 'alert', class: 'sticky start-0 flex w-full flex-col items-center justify-center gap-2 p-8 text-center' },
        props.render
          ? [props.render(props.error, props.retry) as never]
          : [
              h('span', { class: 'font-semibold text-dg-danger' }, grid.locale.error),
              error instanceof Error ? h('span', { class: 'text-xs text-dg-muted' }, error.message) : null,
              h('button', { type: 'button', class: 'rounded-dg bg-dg-accent px-3 py-1 text-dg-accent-text', onClick: props.retry }, grid.locale.retry),
            ],
      );
    };
  },
});
