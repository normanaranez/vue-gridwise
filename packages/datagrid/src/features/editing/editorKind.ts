import type { BuiltInEditor, EditorKind as CoreEditorKind } from '@gridwise/core';
import type { GridColumnMeta } from '../../types';

/** A column's editor: a built-in one, or the app's own Vue component. */
export type EditorKind = CoreEditorKind<Exclude<GridColumnMeta['editor'], BuiltInEditor | undefined>>;
