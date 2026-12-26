---
'@gridwise/vue': patch
---

Bug fixes:

- A layout change made less than 300 ms before the grid goes away is now saved. It used to be lost.
- With a nested grid whose row ids match the outer grid's, keyboard focus and row drops stay in the outer grid.
- Dropping a header on the group panel is announced as "on the group-by panel", not with the panel's internal id.
- A detail panel's row number, as screen readers announce it, matches its row with pinned rows and on later pages.
