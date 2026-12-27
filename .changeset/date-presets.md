---
'@gridwise/vue': minor
---

`:date-filter-presets` chooses which presets date filters offer. Six are new: `yesterday`, `last30Days`, `lastMonth`, `thisQuarter`, `thisYear` and `lastYear`. Without it, users see the same three as before. On a server grid, offer only the presets the server knows. Also, chips and the floating filter row no longer show an old date after a preset was picked from the menu, and a date typed in the floating row now replaces a preset.
