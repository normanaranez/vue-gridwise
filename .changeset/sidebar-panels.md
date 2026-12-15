---
'@gridwise/vue': major
---

**The sidebar works like AG Grid's side bar** (parity with `@gridwise/react` 4.0). A strip of buttons, one per panel (Columns, Filters, Views), sits on the grid's edge. Click a button to open its panel, click it again to close it, or click another to switch. The open panel has a header with its name and a close button, and sits on a raised surface with a shadow. <kbd>Ctrl</kbd>/<kbd>⌘</kbd>+<kbd>B</kbd> and the toolbar toggle open the last panel chosen.

**Breaking:** every grid with the sidebar enabled (the default) now shows the button strip, even while the sidebar is closed. Turn the sidebar off with `:sidebar="{ enabled: false }"` to hide it. A single panel now gets its button too (1.0 hid the tab strip with one tab). `classNames.sidebar` now styles the strip and panel together and is rendered while closed (a `div`, no longer an `aside`). No props, events, config fields, locale keys or shortcuts changed. See [Columns Sidebar](https://normanaranez.github.io/vue-gridwise/features/sidebar).
