# Output Conventions

Every al-orc command prints through the helpers in `src/cli/utils/format.js`, never formatting
inline. `tests/cli/format.test.js` covers them. al-control keeps a copy of the same helpers, so
the two CLIs print alike.

## The rules

- **Timestamps:** `formatDate()`, never `toISOString()` or a raw `Date`. It prints the
  operator's local time. Name the zone once per table or block with `localTzLabel()` in the
  column header (`CREATED (${localTzLabel()})`), never per row. Durations use
  `formatDuration()`.
- **Empty values:** the em dash `'—'`, never `'-'`, `'N/A'` or blank. `formatDate`,
  `formatDuration` and `truncate` already return it, so `|| '—'` is needed only for plain fields.
- **Free text:** `truncate(value, max)` for anything unbounded (errors, titles, descriptions).
  It collapses whitespace first, so a newline inside an error can't break a table's alignment.
- **Tables:** `formatTable(headers, rows)`, with no options object. Headers are UPPERCASE.
  Prefer the columns an operator needs to act (what failed, how long, who started it) over the
  minimum that identifies a row.
- **Lists:** the table, a blank line, then `Total: N <things>`, then
  `formatPaginationHint(page_context)`, which is silent on a single page. An empty result
  prints `No <things> found` (no full stop) and returns early. `--json` prints the raw array,
  before the empty check, and is never decorated.
- **Detail views:** `formatHeader` and `formatSection` for structure, `formatField(label,
  value, 14)` for fields; 14 is the shared label width. Order: identity, then timestamps, then
  nested sections. A nested section's own empty case takes a full stop (`No tasks.`), unlike a
  top-level list.
- **Advisory lines:** after a blank line, prefix `!  ` and indent continuations by three
  spaces. Say what to do about it, not only what is wrong.
- **Restart warnings** from a write (`stations create`, `stations edit`, `lines edit`, …) are
  the exception: `printWarnings()` (`src/cli/shared/print-warnings.js`) prints each as
  `⚠ <warning>` to stderr.

## Why

- **Local time:** the Orchestrator returns UTC, but everything an operator compares a
  timestamp against (`pm2 logs`, file mtimes, al-control's output) is local. Printing UTC
  verbatim makes every time read wrong by the local offset, with nothing on screen to say so.
- **`Total:` with the pagination hint:** `Total:` counts the rows returned, so without the
  hint a truncated page reads as the whole set.
- **One set of helpers:** output written inline drifts command by command, and between al-orc
  and al-control; an agent parsing the output then meets a different shape per command.

## Related Notes

- [al-orc reference](https://assemblyline.sh/docs/reference/al-orc): every command and option
- [CONTRIBUTING.md](/CONTRIBUTING.md): how to develop and test al-orc
