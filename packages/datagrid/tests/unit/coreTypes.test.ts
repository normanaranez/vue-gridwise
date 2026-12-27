/**
 * `types.ts` keeps this package's public types; `@gridwise/core` has its own copy of the framework-free ones its functions
 * use. They must stay identical: a field added on one side only fails here (at `pnpm typecheck`).
 */
import type * as Core from '@gridwise/core';
import type * as Grid from '../../src/types';

type Same<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;

const same: {
  Align: Same<Core.Align, Grid.Align>;
  Density: Same<Core.Density, Grid.Density>;
  ColorMode: Same<Core.ColorMode, Grid.ColorMode>;
  FilterType: Same<Core.FilterType, Grid.FilterType>;
  SelectionMode: Same<Core.SelectionMode, Grid.SelectionMode>;
  SidebarTab: Same<Core.SidebarTab, Grid.SidebarTab>;
  ExportCellValue: Same<Core.ExportCellValue, Grid.ExportCellValue>;
  ExportFormat: Same<Core.ExportFormat, Grid.ExportFormat>;
  ExportScope: Same<Core.ExportScope, Grid.ExportScope>;
  ExportOptions: Same<Core.ExportOptions, Grid.ExportOptions>;
  AggregationKind: Same<Core.AggregationKind, Grid.AggregationKind>;
  SortItem: Same<Core.SortItem, Grid.SortItem>;
  FilterItem: Same<Core.FilterItem, Grid.FilterItem>;
  AlignmentConfig: Same<Core.AlignmentConfig, Grid.AlignmentConfig>;
  GridConfig: Same<Core.GridConfig, Grid.GridConfig>;
  GridConfigInput: Same<Core.GridConfigInput, Grid.GridConfigInput>;
  StorageAdapter: Same<Core.StorageAdapter, Grid.StorageAdapter>;
  GridView: Same<Core.GridView, Grid.GridView>;
  ViewsState: Same<Core.ViewsState, Grid.ViewsState>;
  GroupResult: Same<Core.GroupResult, Grid.GroupResult>;
  SelectionState: Same<Core.SelectionState, Grid.SelectionState>;
  HotkeysOptions: Same<Core.HotkeysOptions, Grid.HotkeysOptions>;
  GridHotkeyAction: Same<Core.GridHotkeyAction, Grid.GridHotkeyAction>;
  SidebarOptions: Same<Core.SidebarOptions, Grid.SidebarOptions>;
  GridColumnMeta: Same<Core.GridColumnMeta<Exclude<Grid.GridColumnMeta['editor'], Core.BuiltInEditor | undefined>>, Grid.GridColumnMeta>;
} = {
  Align: true,
  Density: true,
  ColorMode: true,
  FilterType: true,
  SelectionMode: true,
  SidebarTab: true,
  ExportCellValue: true,
  ExportFormat: true,
  ExportScope: true,
  ExportOptions: true,
  AggregationKind: true,
  SortItem: true,
  FilterItem: true,
  AlignmentConfig: true,
  GridConfig: true,
  GridConfigInput: true,
  StorageAdapter: true,
  GridView: true,
  ViewsState: true,
  GroupResult: true,
  SelectionState: true,
  HotkeysOptions: true,
  GridHotkeyAction: true,
  SidebarOptions: true,
  GridColumnMeta: true,
};

test("core's framework-free types are the same as this package's", () => {
  expect(Object.values(same).every(Boolean)).toBe(true);
});
