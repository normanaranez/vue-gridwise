import type { SidebarOptions, ToolbarControls } from '@gridwise/vue';

// The grid shows only search by default; the docs turn on the controls most apps want.
// The density picker and the sidebar toggle stay off: the sidebar's own tab strip opens it.
export const allToolbarControls: ToolbarControls = {
  search: true,
  undoRedo: true,
  export: true,
  shortcuts: true,
};

// The sidebar shows only Columns by default; the docs turn every tab on.
export const allSidebarTabs: SidebarOptions = { columns: true, filters: true, views: true };
