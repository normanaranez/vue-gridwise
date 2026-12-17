---
"@gridwise/vue": minor
---

Build your own controls outside the grid. New ref methods: `setSearch(text)`, `openSidebar(tab?)`, `closeSidebar()`, `openShortcuts()`, and `views` (list, apply, save, rename, delete and set default saved views). `sidebar.buttons: false` hides the sidebar's button strip so its panels open only from your controls. See the new External Controls page, and the overview's new Custom tab.

`toolbarControls.sidebarToggle` is deprecated and no longer adds a toolbar button: the sidebar has its own button strip, and Ctrl/⌘+B still toggles it. It will be removed in the next major version.
