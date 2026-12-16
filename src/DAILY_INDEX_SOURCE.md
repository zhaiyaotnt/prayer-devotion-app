# New Morning Mercies date and reference index

- Input supplied in this project workspace: `new_morning_mercies_for_further_reading.csv`.
- Runtime data: `src/new_morning_mercies_index.json`. It contains date keys, scripture references only, and the original Chinese reference string for display/audit. It does not include devotional prose or scripture text.
- The CSV has 366 unique dates (`01-01` through `12-31`, including `02-29`) and no missing or duplicate date keys. The four compound references in the CSV are split into separate selectable passages while `sourceReference` retains the full original string.
- A parenthetical emphasis such as “especially verse 13” is removed only from the selectable reference; the source string is preserved. Chapter-only and chapter-range citations use the bundled Bible data to fill the actual verse range. A citation outside the bundled Bible data remains visible but cannot be selected automatically.
- The supplied `06-15` row printed `Acts 3:11–28`, which exceeds the 26 verses in Acts 3. Following the user's correction, the usable reference is `使徒行传 3:11-26`; the CSV retains the printed reference and documents the correction in its note.
- The app uses only this date/reference index to locate passages in its existing bundled Bible data. It does not copy the book's devotional text.
