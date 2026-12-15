# @gridwise/vue

## 1.0.0

### Major Changes

- [#1](https://github.com/normanaranez/vue-gridwise/pull/1) [`0444184`](https://github.com/normanaranez/vue-gridwise/commit/04441845c529dab56d985133609ee6bb44fd688c) Thanks [@normanaranez](https://github.com/normanaranez)! - **1.0: the API is stable.** `@gridwise/vue` now has every feature of `@gridwise/react` 3.0, and from here on only a major release breaks anything. See [Versioning & Upgrading](https://normanaranez.github.io/vue-gridwise/versioning).
  
  - **New `toolbarControls` prop** chooses which built-in toolbar controls show: `search`, `undoRedo`, `density`, `export`, `shortcuts` and `sidebarToggle`. **Breaking:** the toolbar now shows only the search box by default. To get the 0.1 toolbar back:
  
    ```vue
    <DataGrid :toolbar-controls="{ undoRedo: true, density: true, export: true, shortcuts: true, sidebarToggle: true }" />
    ```
  
    Keyboard shortcuts keep working whether or not their button shows. See [Toolbar](https://normanaranez.github.io/vue-gridwise/features/toolbar).
  
  - **The sidebar's tabs can be turned on one by one** with `sidebar.columns`, `sidebar.filters` and `sidebar.views`. **Breaking:** only the **Columns** tab is on by default, and with a single tab the sidebar shows its panel without a tab strip. To get the 0.1 sidebar back:
  
    ```vue
    <DataGrid :sidebar="{ filters: true, views: true }" />
    ```
  
    The Views tab also shows the toolbar's **Views** button. If you pass `sidebar.tabs`, the tabs you list stay on (with only one, there is no tab strip). With every tab off there is no sidebar and no toggle. See [Columns Sidebar](https://normanaranez.github.io/vue-gridwise/features/sidebar).
