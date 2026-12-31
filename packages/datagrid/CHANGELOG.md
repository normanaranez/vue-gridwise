# @gridwise/vue

## 2.16.1

### Patch Changes

- [#63](https://github.com/normanaranez/vue-gridwise/pull/63) [`a6ae5c8`](https://github.com/normanaranez/vue-gridwise/commit/a6ae5c8fbfee75352abbdd07e9fac5112422766d) Thanks [@normanaranez](https://github.com/normanaranez)! - `aria-rowcount` now counts the rows left by a search or filter on client data, instead of all rows.

## 2.16.0

### Minor Changes

- [#59](https://github.com/normanaranez/vue-gridwise/pull/59) [`b0df780`](https://github.com/normanaranez/vue-gridwise/commit/b0df780268e4c79d82fd05076f648ed176fb9c7c) Thanks [@normanaranez](https://github.com/normanaranez)! - - `@gridwise/vue/headless` exports `isColumnFilterValue`, `isFilterEmpty`, `toDayKey` and `toText` as functions. They were exported as types only, so they couldn't be called.
  - Muted text in the default theme is easier to read on hovered and selected rows: it now meets WCAG AA (4.5:1) there. Comes with `@gridwise/core` 0.10.1.

## 2.15.0

### Minor Changes

- [#55](https://github.com/normanaranez/vue-gridwise/pull/55) [`6bac869`](https://github.com/normanaranez/vue-gridwise/commit/6bac8695fb20af8af1762d73254b1a194257acd7) Thanks [@normanaranez](https://github.com/normanaranez)! - Export options: `exportData` takes `columns` (in your order, hidden ones too), `csvDelimiter`, `csvDecimal` and `sheetName`, and `:export-defaults` sets options for every export, including the toolbar's and the cell menu's.
  
  Fixed:
  
  - On a server grid, exporting the selected rows after "select all" across pages now writes all of them, through `fetchAllForExport`. It wrote only the loaded ones. With row grouping or tree data it still writes the loaded ones.
  - That export leaves out rows `isRowSelectable` rejects.
  - Excel files show the time of dates that have one, instead of only the day. A `Date` made from a day in UTC, such as `new Date('2026-03-15')`, has a time in other time zones: use local midnight for plain days.

## 2.14.0

### Minor Changes

- [#53](https://github.com/normanaranez/vue-gridwise/pull/53) [`e340871`](https://github.com/normanaranez/vue-gridwise/commit/e340871409e626764bfb138f865c81e0de66b18c) Thanks [@normanaranez](https://github.com/normanaranez)! - `:date-filter-presets` chooses which presets date filters offer. Six are new: `yesterday`, `last30Days`, `lastMonth`, `thisQuarter`, `thisYear` and `lastYear`. Without it, users see the same three as before. On a server grid, offer only the presets the server knows. Also, chips and the floating filter row no longer show an old date after a preset was picked from the menu, and a date typed in the floating row now replaces a preset.

## 2.13.1

### Patch Changes

- [#51](https://github.com/normanaranez/vue-gridwise/pull/51) [`3dcf481`](https://github.com/normanaranez/vue-gridwise/commit/3dcf481cf184119dc165d2f9d1196000888a45b8) Thanks [@normanaranez](https://github.com/normanaranez)! - Chips for a filter with two conditions read correctly in Spanish ("u Hoy") and Arabic ("and" written together with the next word).

## 2.13.0

### Minor Changes

- [#49](https://github.com/normanaranez/vue-gridwise/pull/49) [`3af7bb0`](https://github.com/normanaranez/vue-gridwise/commit/3af7bb0626306ec33363f7758e0ed62db9194895) Thanks [@normanaranez](https://github.com/normanaranez)! - `:filter-conditions="2"` lets users filter a text, number or date column by two conditions joined by "and" or "or", such as "greater than 30 and less than 50". Off by default. Filters keep the extra conditions in `join` and `more`; a server has to handle them before you turn this on for a server grid. The filter popup also stays inside the window when its content grows.

### Patch Changes

- [#48](https://github.com/normanaranez/vue-gridwise/pull/48) [`86a5853`](https://github.com/normanaranez/vue-gridwise/commit/86a58539641e409e91e9041486e2967b66c19cbe) Thanks [@normanaranez](https://github.com/normanaranez)! - Filter editors keep a condition chosen before its value. The menu used to show the chosen condition while the grid filtered by the default one ("Equals" for "Greater than"). Sections in the sidebar's Filters tab also stay open when you empty their value; they open when a filter arrives, and after that only you close them.

## 2.12.0

### Minor Changes

- [#46](https://github.com/normanaranez/vue-gridwise/pull/46) [`3730805`](https://github.com/normanaranez/vue-gridwise/commit/37308051db76a4cf0725b972c736a98093eed68c) Thanks [@normanaranez](https://github.com/normanaranez)! - `show-selection-summary` shows the average, count, minimum, maximum and sum of the selected cells below the grid, as in Excel. It is off by default.

## 2.11.0

### Minor Changes

- [#44](https://github.com/normanaranez/vue-gridwise/pull/44) [`0c2340b`](https://github.com/normanaranez/vue-gridwise/commit/0c2340b42ae1f0ba5a30a9805c62bedc1696cb0f) Thanks [@normanaranez](https://github.com/normanaranez)! - Ready-made languages: import `de`, `fr`, `es`, `ja` or `ar` and pass it as `locale`. The screen-reader texts for dragging columns, which were always English, are now locale strings too.
  
  The pin menu in the columns sidebar has a maximum width, so long texts no longer squeeze out the column names.

## 2.10.0

### Minor Changes

- [#42](https://github.com/normanaranez/vue-gridwise/pull/42) [`a56d416`](https://github.com/normanaranez/vue-gridwise/commit/a56d4168577cca1701f1d9c859e2997ebfb561b1) Thanks [@normanaranez](https://github.com/normanaranez)! - `fill-handle="series"` continues a series of numbers or dates when the fill handle is dragged: `2, 3` gives `4, 5`. `fillHandle` on its own still copies.

## 2.9.0

### Minor Changes

- [#40](https://github.com/normanaranez/vue-gridwise/pull/40) [`76631b7`](https://github.com/normanaranez/vue-gridwise/commit/76631b74dc51c28f8e660d658073036568100815) Thanks [@normanaranez](https://github.com/normanaranez)! - - Searches ignore accents: "jose" finds "José" in the quick search, in set filters and in the column list. Column text filters still tell accents apart.
  - `min` and `max` aggregations find the earliest and latest date, from `Date` values and ISO date strings.
  - Fixed: copied and exported dates could be a day early in time zones east of UTC. In CSV, a date without a time is now written as `2026-03-15`.
  - Fixed: copying cells uses `meta.exportValue` when a column has one, as the docs say.
  - Fixed: an invalid date is copied and exported as a blank, and no longer makes the export fail.

## 2.8.0

### Minor Changes

- [#38](https://github.com/normanaranez/vue-gridwise/pull/38) [`818f348`](https://github.com/normanaranez/vue-gridwise/commit/818f348c6c30ebd1b20370774c6b67011844bdaa) Thanks [@normanaranez](https://github.com/normanaranez)! - Users can rename columns with `column-renaming`: **Rename column** in the header menu, or `F2` on a header. The new title is saved with the layout (`config.columnLabels`) and used in menus, filters and exports, and the column's id doesn't change. Lock a column with `meta: { renamable: false }`, or rename from code with `grid.actions.renameColumn`.

### Patch Changes

- [#37](https://github.com/normanaranez/vue-gridwise/pull/37) [`ae8eab0`](https://github.com/normanaranez/vue-gridwise/commit/ae8eab072587955d3e71a61bba80a006632bb912) Thanks [@normanaranez](https://github.com/normanaranez)! - Bug fixes:
  
  - A layout change made less than 300 ms before the grid goes away is now saved. It used to be lost.
  - With a nested grid whose row ids match the outer grid's, keyboard focus and row drops stay in the outer grid.
  - Dropping a header on the group panel is announced as "on the group-by panel", not with the panel's internal id.
  - A detail panel's row number, as screen readers announce it, matches its row with pinned rows and on later pages.

## 2.7.2

### Patch Changes

- [#35](https://github.com/normanaranez/vue-gridwise/pull/35) [`23dc3a6`](https://github.com/normanaranez/vue-gridwise/commit/23dc3a6e7b2bce1ca7076e37489d56d07cd7c818) Thanks [@normanaranez](https://github.com/normanaranez)! - The framework-independent logic now comes from `@gridwise/core`, a new dependency. The public API and behaviour are unchanged.
  
  Development warnings no longer appear in production browser builds.

## 2.7.1

### Patch Changes

- [#31](https://github.com/normanaranez/vue-gridwise/pull/31) [`b82f70f`](https://github.com/normanaranez/vue-gridwise/commit/b82f70fb820d3b85936b95d7bce48d2d9dce154e) Thanks [@normanaranez](https://github.com/normanaranez)! - `fitColumns` no longer shows a horizontal scrollbar on high-DPI displays. At 150% scale (for example 4K on Windows) the grid's inner width is a fraction of a pixel, which `clientWidth` rounds, sometimes up, so the fitted columns were up to a pixel too wide. The fit now measures the true width.

## 2.7.0

### Minor Changes

- [#29](https://github.com/normanaranez/vue-gridwise/pull/29) [`2ccc7f4`](https://github.com/normanaranez/vue-gridwise/commit/2ccc7f4215e3a8148f1282271c84fc32771d9846) Thanks [@normanaranez](https://github.com/normanaranez)! - New `width` prop, next to `height`: a number in pixels or any CSS length. It defaults to `'100%'`, so the grid fills its container even inside a flex row, where it used to shrink to its content (pass `width="auto"` for the old behaviour there). The grid's border now counts inside its size (`box-sizing: border-box`), so in an app without a CSS reset `:height="480"` makes a grid exactly 480px tall (it was 482px) and `width="100%"` never overflows its container.

## 2.6.2

### Patch Changes

- [#27](https://github.com/normanaranez/vue-gridwise/pull/27) [`456defd`](https://github.com/normanaranez/vue-gridwise/commit/456defdd8bd7e4435e78f421f26529718d373736) Thanks [@normanaranez](https://github.com/normanaranez)! - `fit-columns` grids no longer blink when their rows and columns both only just overflow. The grid now always keeps room for its vertical scrollbar while `fit-columns` is on, so the fitted widths don't change as the scrollbar comes and goes (each scrollbar used to make the other appear and disappear, refitting the columns every frame). If you added `scrollbar-gutter: stable` to the grid yourself as a workaround, you can remove it.

## 2.6.1

### Patch Changes

- [#25](https://github.com/normanaranez/vue-gridwise/pull/25) [`bc017b5`](https://github.com/normanaranez/vue-gridwise/commit/bc017b5010ec2d96cb8ad01facb1fbd3e75564e5) Thanks [@normanaranez](https://github.com/normanaranez)! - The sidebar's button strip and its panel's close button now use the header's text colour, so they stay readable when a theme makes the header dark (they were nearly invisible before).

## 2.6.0

### Minor Changes

- [#23](https://github.com/normanaranez/vue-gridwise/pull/23) [`5f387d1`](https://github.com/normanaranez/vue-gridwise/commit/5f387d19a7c0845635af04ef2cee1601bdf27aa3) Thanks [@normanaranez](https://github.com/normanaranez)! - Build your own controls outside the grid. New ref methods: `setSearch(text)`, `openSidebar(tab?)`, `closeSidebar()`, `openShortcuts()`, and `views` (list, apply, save, rename, delete and set default saved views). `sidebar.buttons: false` hides the sidebar's button strip so its panels open only from your controls. See the new External Controls page, and the overview's new Custom tab.
  
  `toolbarControls.sidebarToggle` is deprecated and no longer adds a toolbar button: the sidebar has its own button strip, and Ctrl/⌘+B still toggles it. It will be removed in the next major version.

## 2.5.0

### Minor Changes

- [#21](https://github.com/normanaranez/vue-gridwise/pull/21) [`a82665e`](https://github.com/normanaranez/vue-gridwise/commit/a82665e35df9950bb732196d7ea42a7f8eaeba45) Thanks [@normanaranez](https://github.com/normanaranez)! - Size columns to fit the grid's width. Turn on `fitColumns` to fit on first render and again whenever the grid's width changes or a column is shown or hidden, or fit once with the header menu's new "Size columns to fit" item or `ref.sizeColumnsToFit()`. Columns keep their proportions and never pass their `minSize`/`maxSize`; `meta.fit: false` keeps a column at its own width.

## 2.4.0

### Minor Changes

- [#19](https://github.com/normanaranez/vue-gridwise/pull/19) [`792aebe`](https://github.com/normanaranez/vue-gridwise/commit/792aebe8d4085f0b224bf21cb272562f56820b21) Thanks [@normanaranez](https://github.com/normanaranez)! - Columns can set background colours: `meta.headerBgColor` for the header, and `meta.cellBgColor` for the cells, either one colour or a function of the value and row (for colour scales or flagging values). Row hover, selection and ranges still show over coloured cells. See the new Column Colors page.

### Patch Changes

- [#19](https://github.com/normanaranez/vue-gridwise/pull/19) [`792aebe`](https://github.com/normanaranez/vue-gridwise/commit/792aebe8d4085f0b224bf21cb272562f56820b21) Thanks [@normanaranez](https://github.com/normanaranez)! - Hovered and selected rows are highlighted again: the highlight was painted behind the cells, so it never showed.

## 2.3.0

### Minor Changes

- [#16](https://github.com/normanaranez/vue-gridwise/pull/16) [`f81edb3`](https://github.com/normanaranez/vue-gridwise/commit/f81edb381eb7c2842ad204d7142ca2989554fe8e) Thanks [@normanaranez](https://github.com/normanaranez)! - The saved views panel (sidebar tab and toolbar popover) is tidier and matches the rest of the grid: compact rows with a check on the current view, small Default and Built-in tags, and a dot when the current view has unsaved changes. Rename, duplicate, default (a star) and delete are small icon buttons that appear on hover or focus (always on touch screens). Renaming happens in place (Enter saves, Escape cancels), deleting takes a second click, and unsaved changes show a Save button.

### Patch Changes

- [#16](https://github.com/normanaranez/vue-gridwise/pull/16) [`f81edb3`](https://github.com/normanaranez/vue-gridwise/commit/f81edb381eb7c2842ad204d7142ca2989554fe8e) Thanks [@normanaranez](https://github.com/normanaranez)! - With grouped column headers, a column outside any group (and the select-all checkbox) now spans every header row with its label centred, instead of sitting on the bottom row under an empty cell. The whole tall cell can be clicked to sort and dragged.

## 2.2.0

### Minor Changes

- [#14](https://github.com/normanaranez/vue-gridwise/pull/14) [`89c78b1`](https://github.com/normanaranez/vue-gridwise/commit/89c78b1b888f4bd2506ef7ac44d3c034641718dc) Thanks [@normanaranez](https://github.com/normanaranez)! - The group panel works like AG Grid's row group panel, as in `@gridwise/react` 4.2: drag a chip (or use Space and the arrow keys) to reorder the groups, drag a chip out of the panel to remove its group, and a header dropped on the panel lands where you drop it among the chips. Chips are now tinted so they stand out from the panel in every theme. New `groupChip…` locale strings cover the screen-reader announcements.

## 2.1.0

### Minor Changes

- [#12](https://github.com/normanaranez/vue-gridwise/pull/12) [`3c8f379`](https://github.com/normanaranez/vue-gridwise/commit/3c8f3797c82eef64f1f82614168785e60e69460f) Thanks [@normanaranez](https://github.com/normanaranez)! - New `groupPanelSize` (`'small'`, `'medium'` or `'large'`) and `groupPanelHeight` props size the group panel's chips and set its minimum height, as in `@gridwise/react` 4.1. The panel also starts with a group icon now. The defaults keep the current size.

## 2.0.3

### Patch Changes

- [#10](https://github.com/normanaranez/vue-gridwise/pull/10) [`79f60a3`](https://github.com/normanaranez/vue-gridwise/commit/79f60a36e2cd1c6c1a5bca47e014effbed0454c3) Thanks [@normanaranez](https://github.com/normanaranez)! - The Element Plus theme no longer draws a shadow down the left edge of the body rows next to a pinned column (such as the checkbox column). The rows now line up with the header and footer, in light and dark mode.

## 2.0.2

### Patch Changes

- [#8](https://github.com/normanaranez/vue-gridwise/pull/8) [`a1a8cd0`](https://github.com/normanaranez/vue-gridwise/commit/a1a8cd055839ab90872ac858e9e34f6b0f4d8fdf) Thanks [@normanaranez](https://github.com/normanaranez)! - The pager's Previous and First page buttons now point left, and First and Last page show a double chevron, as in `@gridwise/react`. All four buttons showed a single right-pointing chevron.

## 2.0.1

### Patch Changes

- [#6](https://github.com/normanaranez/vue-gridwise/pull/6) [`192d738`](https://github.com/normanaranez/vue-gridwise/commit/192d7382c6a1954236f4906572df97c04d0bfaa2) Thanks [@normanaranez](https://github.com/normanaranez)! - The README (shown on the npm page) now has animated demos of the live 10,000-row grid and the sidebar panels, a feature comparison with the free tiers of AG Grid, Element Plus and TanStack Table, and screenshots of styled grids. No code changes.

## 2.0.0

### Major Changes

- [#4](https://github.com/normanaranez/vue-gridwise/pull/4) [`90f2464`](https://github.com/normanaranez/vue-gridwise/commit/90f2464e7c1f88b4ffb4ed227db54ea3f95a6e05) Thanks [@normanaranez](https://github.com/normanaranez)! - **The sidebar works like AG Grid's side bar** (parity with `@gridwise/react` 4.0). A strip of buttons, one per panel (Columns, Filters, Views), sits on the grid's edge. Click a button to open its panel, click it again to close it, or click another to switch. The open panel has a header with its name and a close button, and sits on a raised surface with a shadow. <kbd>Ctrl</kbd>/<kbd>⌘</kbd>+<kbd>B</kbd> and the toolbar toggle open the last panel chosen.
  
  **Breaking:** every grid with the sidebar enabled (the default) now shows the button strip, even while the sidebar is closed. Turn the sidebar off with `:sidebar="{ enabled: false }"` to hide it. A single panel now gets its button too (1.0 hid the tab strip with one tab). `classNames.sidebar` now styles the strip and panel together and is rendered while closed (a `div`, no longer an `aside`). No props, events, config fields, locale keys or shortcuts changed. See [Columns Sidebar](https://normanaranez.github.io/vue-gridwise/features/sidebar).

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
