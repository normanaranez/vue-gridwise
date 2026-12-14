import { defineComponent, h, type FunctionalComponent, type PropType, type VNode, type VNodeChild } from 'vue';
import type { CellEditorProps, DataGridProps, GridColumnMeta, TreeDataCommonOptions } from '../../src';
import EmitsEditor from './fixtures/EmitsEditor.vue';
import PropsEditor from './fixtures/PropsEditor.vue';

// The places the public types change from React's: components, rendered content and DOM
// events (spec, Public API → Prop, event and slot types). Declared types are pinned exactly,
// so widening one to `any` or `unknown` fails here too.

type Row = { id: string };
type Editor = NonNullable<GridColumnMeta['editor']>;
type RenderLabel = NonNullable<NonNullable<TreeDataCommonOptions<Row>['column']>['renderLabel']>;

test('rendered content props are VNodeChild; the toolbar gets the built-in toolbar as a VNode', () => {
  expectTypeOf<DataGridProps<Row>['emptyState']>().toEqualTypeOf<VNodeChild>();
  expectTypeOf<DataGridProps<Row>['loadingState']>().toEqualTypeOf<VNodeChild>();
  expectTypeOf<NonNullable<DataGridProps<Row>['errorState']>>().toEqualTypeOf<(error: unknown, retry: () => void) => VNodeChild>();
  expectTypeOf<NonNullable<DataGridProps<Row>['toolbar']>>().toEqualTypeOf<(defaultToolbar: VNode) => VNodeChild>();
  expectTypeOf<ReturnType<NonNullable<DataGridProps<Row>['renderDetail']>>>().toEqualTypeOf<VNodeChild>();
  expectTypeOf<ReturnType<RenderLabel>>().toEqualTypeOf<VNodeChild>();
});

test('row click handlers receive a DOM MouseEvent', () => {
  type OnRowClick = NonNullable<DataGridProps<Row>['onRowClick']>;
  expectTypeOf<Parameters<OnRowClick>[1]>().toEqualTypeOf<MouseEvent>();
});

test('a column editor is a built-in name or a component', () => {
  expectTypeOf<Extract<Editor, string>>().toEqualTypeOf<'text' | 'number' | 'select' | 'date' | 'checkbox'>();
  // @ts-expect-error a number is not an editor
  const notAnEditor: Editor = 42;
  // @ts-expect-error nor is an unknown editor name
  const unknownName: Editor = 'textarea';
  expect([notAnEditor, unknownName]).toHaveLength(2);
});

// Spec: an editor may take onChange/onCommit/onCancel as props or declare them as emits.
test('custom editors type-check whether they take the callbacks as props or emit them', () => {
  const Functional: FunctionalComponent<CellEditorProps> = (props) => h('input', { value: String(props.value ?? '') });
  const Options = defineComponent({
    props: {
      value: { type: null as unknown as PropType<unknown>, required: true },
      row: { type: null as unknown as PropType<unknown>, required: true },
      columnId: { type: String, required: true },
      ariaLabel: { type: String, required: true },
      error: String,
      options: Array as PropType<ReadonlyArray<{ label: string; value: unknown }>>,
      initialText: String,
    },
    emits: ['change', 'commit', 'cancel'],
    setup: () => () => h('input'),
  });
  const editors: Editor[] = [PropsEditor, EmitsEditor, Functional, Options];
  expect(editors).toHaveLength(4);
});
