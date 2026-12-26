---
'@gridwise/vue': minor
---

- Searches ignore accents: "jose" finds "José" in the quick search, in set filters and in the column list. Column text filters still tell accents apart.
- `min` and `max` aggregations find the earliest and latest date, from `Date` values and ISO date strings.
- Fixed: copied and exported dates could be a day early in time zones east of UTC. In CSV, a date without a time is now written as `2026-03-15`.
- Fixed: copying cells uses `meta.exportValue` when a column has one, as the docs say.
- Fixed: an invalid date is copied and exported as a blank, and no longer makes the export fail.
