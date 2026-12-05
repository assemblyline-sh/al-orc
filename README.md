# al-orc

The [Assembly Line](https://assemblyline.sh) Orchestrator's CLI and client: create and change
lines and stations, run them, and read work records.

## Install

```bash
npm install -g @assemblyline/al-orc
```

## Example

```bash
al-orc login                                   # pick orgs in the browser; one profile per org
al-orc lines create EX --location my-laptop --name "Example"
al-orc stations create EX1 --line EX --name "Check" --from EX0/output --auto-drain-enabled
al-orc stations edit EX1 --set batch_size=20   # one config key; the value is read as JSON
al-orc stations run EX1 --set dry_run=true     # change a config key for this run only
al-orc work-records list --station EX1
```

The Orchestrator holds every line and station definition, and the factory session reads them
when it starts. When a change needs a restart, al-orc says so:

```
$ al-orc stations edit EX1 --from EX0/output/checked
Updated EX1: conveyor.
⚠ Restart the factory session at my-laptop for this to take effect (from).
```

## Library

The same package is the Orchestrator's JavaScript client. It takes credentials as arguments
and never reads `process.env`:

```js
import { alOrc } from '@assemblyline/al-orc';

const orc = alOrc({ api_key, api_secret });   // api_url defaults to the hosted Orchestrator
const { data: stations } = await orc.stations.list({ tag: 'daily' });
const { work_record_id } = await orc.stations.run(id, { overrides: { dry_run: true } });
```

| Namespace | Methods |
|---|---|
| `orc.lines` | `list · getAll · get · create · update · delete · archive · unarchive` |
| `orc.stations` | `list · getAll · get · create · update · delete · archive · unarchive · run · getTags · setTags` |
| `orc.workRecords` | `list · getAll · get · activity · cancel · getTags · setTags` |
| `orc.tags` | `list · create · update · delete · resolveNames · ensure` |
| `orc.supportingDocs` | `get · downloadStream` |
| `orc.factorySessions` | `list · getAll · get` |
| `orc.me()`, `orc.checkConnection()` | The org and key the credentials belong to; a check that never throws |

A single-record call returns the record (a write adds `warnings` when the factory session must
restart for it); `list` returns `{ data, page_context }`; `getAll` returns a flat array.

## Docs

- [al-orc reference](https://assemblyline.sh/docs/reference/al-orc): every command and option
- [assemblyline.sh/docs](https://assemblyline.sh/docs): the method, the quickstart and the guides
- For agents: [assemblyline.sh/llms.txt](https://assemblyline.sh/llms.txt)
- The Orchestrator's HTTP API: [orchestrator.assemblyline.sh/docs](https://orchestrator.assemblyline.sh/docs)

## License

Apache-2.0
