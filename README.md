# @assemblyline/al-orc

The [Assembly Line](https://assemblyline.sh) Orchestrator's client + `al-orc` CLI — a **2-in-1**:
import the client in code, or use the CLI to create and change lines and stations, run them, and
read work records. The Orchestrator holds every line and station definition; you change it here
or in its UI, and the factory session reads it when it starts.

```bash
npm install -g @assemblyline/al-orc
al-orc login                                   # pick orgs in the browser; one profile per org
al-orc status                                  # org and key the profile belongs to
al-orc lines create EX --location my-laptop --name "Example"
al-orc stations create EX1 --line EX --name "Check" --from EX0/output --auto-drain-enabled
al-orc stations edit EX1 --set batch_size=20     # one config key; the value is read as JSON
al-orc stations run EX0
al-orc stations run EX1 --set dry_run=true      # change a config key for this run
al-orc work-records list --station EX0
```

`al-orc login` opens the Orchestrator's approve page (over SSH, add `--no-browser` and open the
printed link on any device). Orgs you already have a profile for show as connected; the current
profile changes only when there was none. To add a key by hand instead:
`al-orc config profiles add acme --api-key <key> --api-secret <secret>`.

## Changing a definition

`stations edit` changes one field at a time, never a whole definition from a file:

```bash
al-orc stations edit EM1 --set ignore_senders='["a.com","b.com"]'   # a top-level config key
al-orc stations edit EM1 --unset model
al-orc stations edit EM1 --config '{"batch_size": 20}'               # replace the whole config
al-orc stations edit EM1 --from EM0/output                           # --from "" removes the conveyor
al-orc stations edit EM1 --schedule "0 * * * *" --timezone Asia/Kolkata
al-orc stations edit EM1 --enabled false | --schedule-enabled false | --auto-drain-enabled true
al-orc stations edit EM1 --name "Classify email" --short-code EM2 --add-tag email
al-orc lines edit EM --location alex-linux-pc
```

The factory session reads definitions when it starts. A change it acts on (`from`,
`auto_drain_enabled`, a line-head's `watch_path`, a code, a line's location, creating or archiving)
prints a warning to restart the session at the line's location:

```
$ al-orc stations edit EM1 --from EM0/out2
Updated EM1: conveyor.
⚠ Restart the factory session at alex-linux-pc for this to take effect (from).
```

Config, cron, `schedule_enabled`, `is_enabled`, names and tags take effect at once.

To copy a line to another org, or under a new code:

```bash
al-orc lines export BK-SR > bk-sr.json            # the line and its stations, without ids
al-orc lines import bk-sr.json --profile chisel   # create them in another org
al-orc lines import bk-sr.json --as BK-SR2        # or a copy: BK-SR1 becomes BK-SR21
```

Profiles live in `~/.al/al-orc/config.yml` (mode 0600; override the folder with
`AL_ORC_CONFIG_DIR`). The CLI never reads `.env`.

## Library

```js
import { alOrc } from '@assemblyline/al-orc';

const orc = alOrc({ api_key, api_secret });   // api_url optional (defaults to the hosted origin)
const { data: stations } = await orc.stations.list({ tag: 'daily' });
const station = await orc.stations.get(id);                       // unwrapped record
const { work_record_id } = await orc.stations.run(id, { overrides: { dry_run: true } });
await orc.workRecords.cancel(wrId);
```

Credentials are **explicit** — the client never reads `process.env`. Code serving several orgs constructs one client per org: `alOrc(orgACreds)`.

## Namespaces

| Namespace | Methods |
|---|---|
| `orc.lines` | `list · getAll · get · create · update · delete · archive · unarchive` — a line owns the location its stations run at |
| `orc.stations` | `list · getAll · get · create · update · delete · archive · unarchive · run · getTags · setTags` |
| `orc.workRecords` | `list · getAll · get · activity · cancel · getTags · setTags` |
| `orc.tags` | `list · create · update · delete · resolveNames · ensure` |
| `orc.supportingDocs` | `get · downloadStream` |
| `orc.factorySessions` | `list · getAll · get` — one row per factory session start |
| `orc.me()` | the org and API key the credentials belong to |
| `orc.checkConnection()` | credentials check via `me`; never throws and never claims work |

Return shapes: single-record ops return the unwrapped record (a write adds `warnings` when the
factory session must restart for it); `list` returns `{ data, page_context }`;
`getAll` returns a flat array.

## Endpoint contract

Station routes live under `/api/v1/stations/*`; work records filter by `?station=`. Every endpoint is defined exactly once, in `src/resources/` — the CLI and the library both
call it, so they can't drift.

## Output conventions

Every command's terminal output follows these. They were implicit for a long time and drifted —
`format.js` is copy-pasted across six sibling CLIs and each copy diverged — so they are written down
here and covered by `tests/cli/format.test.js`. Use the `src/cli/utils/format.js` helpers rather than
formatting inline; that is what keeps `al-orc` and `al-control` agreeing.

**Timestamps** — always `formatDate()`, never `toISOString()` or a raw `Date`. Output is the
operator's **local** timezone, because everything these get compared against (`pm2 logs`, file mtimes,
`al-control` output) is local. The orchestrator returns UTC, so printing it verbatim silently misread
every timestamp by the local offset. Name the zone **once** per table or block via `localTzLabel()` in
the column header — `CREATED (${localTzLabel()})` — never per row. Durations use `formatDuration()`.

**Empty values** — the em-dash `'—'`, never `'-'`, `'N/A'` or blank. `formatDate`, `formatDuration`
and `truncate` already return it, so `|| '—'` is only needed for plain fields.

**Free text** — `truncate(value, max)` for anything unbounded (errors, titles, descriptions). It
collapses whitespace first: a newline inside an error would otherwise break the table's alignment.

**Tables** — `formatTable(headers, rows)`; pass no options object. Headers are UPPERCASE. Prefer the
columns an operator needs to act (what failed, how long, who triggered it) over the minimum that
identifies a row.

**Lists** — print the table, a blank line, then `Total: N <things>`. Follow it with
`formatPaginationHint(page_context)`, which is silent on a single page: `Total:` counts the rows
*returned*, so without the hint a truncated page reads as the whole set. Empty results print
`No <things> found` (no trailing period) and return early. `--json` prints the raw array, before the
empty check, and is never decorated.

**Detail views** — `formatHeader`/`formatSection` for structure, `formatField(label, value, 14)` for
fields; 14 is the shared label width. Order: identity, then timestamps, then nested sections. A nested
section's own empty case *does* take a period (`No tasks.`), unlike a top-level list.

**Advisory lines** — prefix `!  ` and indent continuations by three spaces, after a blank line. Say
what to do about it, not just what is wrong.

## Scripts

```bash
npm test         # jest (mocked fetch)
npm run typecheck  # tsc -p jsconfig.json  → 0 errors
```

## License

Apache-2.0
