export interface NavPage {
  slug: string;
  title: string;
  /** Extra words for the nav search. */
  keywords?: string;
  /** Search-result snippet; by default the build takes the page's opening prose. */
  description?: string;
  advanced?: boolean;
  /** `full`: no sidebar or table of contents (landing page, playground). */
  layout?: 'full';
}

export interface NavSection {
  title: string;
  pages: NavPage[];
}

// Same sections, titles and keywords as React's nav (a few keywords name Vue's tools instead).
export const nav: NavSection[] = [
  {
    title: 'Getting Started',
    pages: [
      { slug: '', title: 'Overview', keywords: 'features kitchen sink demo', layout: 'full' },
      { slug: 'getting-started', title: 'Getting Started', keywords: 'install tailwind css vite nuxt setup', description: 'Install @gridwise/vue, import its stylesheet, register the component and render your first Vue data grid, then size it and pick an entry point.' },
      { slug: 'playground', title: 'Playground', keywords: 'try toggles code generator', description: 'Try GridWise in the browser: turn grid features on and off, see the Vue data grid update live, then copy the generated code into your app.' },
    ],
  },
  {
    title: 'Features',
    pages: [
      { slug: 'features/sorting', title: 'Sorting', keywords: 'multi sort server' },
      { slug: 'features/filtering', title: 'Filtering', keywords: 'text number date set quick search global', description: 'Text, number, date and set filters per column, filter chips above the grid and a quick search box, on client data or sent to your server.' },
      { slug: 'features/row-selection', title: 'Row Selection', keywords: 'checkbox select all pages' },
      { slug: 'features/virtualization', title: 'Virtualization', keywords: 'performance 100k rows columns' },
      { slug: 'features/infinite-scroll', title: 'Infinite Scroll', keywords: 'fetchPage pagination vue query cursor' },
      { slug: 'features/pagination', title: 'Pagination', keywords: 'pages pager page size offset' },
      { slug: 'features/tree-data', title: 'Tree Data', keywords: 'hierarchy nested children parent path org chart file system expand' },
      { slug: 'features/grouped-columns', title: 'Grouped Columns', keywords: 'parent sub columns header groups' },
      { slug: 'features/cell-range', title: 'Cell Range & Clipboard', keywords: 'copy excel tsv' },
      { slug: 'features/export', title: 'Export', keywords: 'csv excel xlsx download' },
      { slug: 'features/header-menu', title: 'Header Menu', keywords: 'context menu column menu' },
      { slug: 'features/drag-and-drop', title: 'Drag & Drop', keywords: 'reorder move columns dnd' },
      { slug: 'features/resizing', title: 'Resizing', keywords: 'autosize width fit size to fit stretch fill' },
      { slug: 'features/pinning', title: 'Pinning', keywords: 'freeze sticky columns' },
      { slug: 'features/pinned-rows', title: 'Pinned Rows', keywords: 'sticky frozen top bottom totals row' },
      { slug: 'features/row-drag', title: 'Row Drag', keywords: 'drag drop reorder move rows priority tree re-parent' },
      { slug: 'features/alignment', title: 'Alignment', keywords: 'left center right' },
      { slug: 'features/column-renaming', title: 'Column Renaming', keywords: 'rename title label header f2 edit name' },
      { slug: 'features/column-colors', title: 'Column Colors', keywords: 'background colour color header cell conditional formatting heatmap' },
      { slug: 'features/sidebar', title: 'Columns Sidebar', keywords: 'tool panel visibility' },
      { slug: 'features/toolbar', title: 'Toolbar', keywords: 'toolbar controls search undo redo density export shortcuts buttons', description: 'The toolbar above the grid: search, undo and redo, density, export, views and shortcuts. Choose which controls show with toolbar-controls.' },
      { slug: 'features/external-controls', title: 'External Controls', keywords: 'custom toolbar own buttons ref api open sidebar search views export shortcuts headless' },
      { slug: 'features/persistence', title: 'Config Persistence', keywords: 'save layout undo redo localStorage' },
      { slug: 'features/saved-views', title: 'Saved Views', keywords: 'views layouts' },
      { slug: 'features/error-handling', title: 'Error Handling', keywords: 'error boundary retry' },
      { slug: 'advanced/cell-editing', title: 'Cell Editing', advanced: true, keywords: 'edit editors validation paste' },
      { slug: 'advanced/fill-handle', title: 'Fill Handle', advanced: true, keywords: 'fill down drag copy spreadsheet excel' },
      { slug: 'advanced/row-grouping', title: 'Row Grouping & Aggregation', advanced: true, keywords: 'group by sum totals' },
      { slug: 'advanced/master-detail', title: 'Master-Detail', advanced: true, keywords: 'expand detail nested grid' },
    ],
  },
  {
    title: 'Customization',
    pages: [
      { slug: 'theming', title: 'Theming', keywords: 'material antd bootstrap chakra shadcn dark mode density tokens' },
      { slug: 'features/i18n-rtl', title: 'i18n & RTL', keywords: 'locale translation arabic hebrew' },
      { slug: 'hotkeys', title: 'Hotkeys', keywords: 'keyboard shortcuts' },
      { slug: 'headless', title: 'Headless', keywords: 'useDataGrid custom markup' },
    ],
  },
  {
    title: 'API Reference',
    pages: [
      { slug: 'api/props', title: 'Props' },
      { slug: 'api/column-def', title: 'ColumnDef & meta', keywords: 'columns meta align filterType' },
      { slug: 'api/events', title: 'Events', keywords: 'callbacks onRowClick onConfigChange' },
      { slug: 'api/ref', title: 'Ref methods', keywords: 'imperative getConfig exportData', description: 'Control the grid from outside through a template ref: read and set the config, export data, expand rows, open the sidebar, scroll to a row and more.' },
      { slug: 'api/config', title: 'GridConfig schema', keywords: 'version migrate persistence' },
      { slug: 'api/storage', title: 'Storage adapter', keywords: 'localStorage api backend' },
    ],
  },
  {
    title: 'Examples',
    pages: [
      { slug: 'recipes', title: 'Recipes', keywords: 'url graphql rest websocket modal', description: 'Recipes for common setups: keeping the view in the URL, GraphQL backends, live updates, grids in modals and saving layouts per user.' },
    ],
  },
  {
    title: 'Guides',
    pages: [
      { slug: 'performance', title: 'Performance', keywords: 'benchmark fps' },
      { slug: 'contributing', title: 'Contributing & Support', keywords: 'bugs issues reproduction' },
      { slug: 'changelog', title: 'Changelog', keywords: 'releases versions' },
      { slug: 'versioning', title: 'Versioning & Upgrading', keywords: 'semver deprecated breaking migration 1.0 rename' },
    ],
  },
];

export const allPages = nav.flatMap((s) => s.pages);

/** The site's own title, used for the overview page and as the suffix of every other page's title. */
export const siteTitle = 'GridWise — the fast, flexible Vue data grid';

/** The browser-tab and search-result title of a page; the build plugin writes the same one into its HTML. */
export const pageTitle = (page: NavPage | undefined) =>
  !page || page.slug === '' ? siteTitle : `${page.title} — GridWise Vue Data Grid`;
