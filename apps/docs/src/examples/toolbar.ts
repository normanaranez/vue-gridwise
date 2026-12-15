import type { SidebarOptions, ToolbarControls } from '@gridwise/vue';

// The grid shows only search by default; the docs turn every toolbar control on.
export const allToolbarControls: ToolbarControls = {
  search: true,
  undoRedo: true,
  density: true,
  export: true,
  shortcuts: true,
  sidebarToggle: true,
};

// The sidebar shows only Columns by default; the docs turn every tab on.
export const allSidebarTabs: SidebarOptions = { columns: true, filters: true, views: true };
