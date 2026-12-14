import { h, type FunctionalComponent } from 'vue';

export const inputClass =
  'h-8 w-full rounded-dg border border-dg-input-border bg-dg-input px-2 text-dg-text outline-none focus-visible:border-dg-accent';

export const Field: FunctionalComponent<{ label: string }> = (props, { slots }) =>
  h('label', { class: 'flex flex-col gap-1 text-xs text-dg-muted' }, [h('span', props.label), slots.default?.()]);
Field.props = ['label'];

/** What every filter editor takes; it emits `change` with the new value (React's `onChange`). */
export interface FilterEditorProps<TValue> {
  value: TValue | undefined;
  label: string;
}
