# al-orc

The [Assembly Line](https://assemblyline.sh) Orchestrator's CLI and client: create and change
lines and stations, run them, upload process files, and read work records.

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
al-orc stations edit EX1 --output "checked:conveyor:Checked, for EX2" --output "rejected:end:Failed a check"
                                               # the bins EX1 writes; the list replaces its outputs
al-orc stations run EX1 --set dry_run=true     # change a config key for this run only
al-orc work-records list --station EX1
al-orc processes push processes/acme-ap.process.yaml
                                               # upload a process file; replace it, or create it
```

The Orchestrator holds every line and station definition, and the factory session reads them
when it starts. When a change needs a restart, al-orc says so:

```
$ al-orc stations edit EX1 --from EX0/output/checked
Updated EX1: conveyor.
⚠ Restart the factory session at my-laptop for this to take effect (from).
```

A station's outputs are checked against every conveyor at its location. A save that makes a
station take from a bin its writer doesn't list is refused; a conveyor bin nobody takes from
yet, or an end bin someone takes from, comes back as a warning, and the factory session won't
start until it's fixed.

A process file (`processes/<name>.process.yaml` in a factory repo) describes one business
process across lines, in business words. `processes push` uploads it, and the Orchestrator
checks it against the org's stations and lines. A file with errors is refused: al-orc prints
each error and exits non-zero. Warnings come back with a file that passes.

```
$ al-orc processes push processes/acme-ap.process.yaml
Replaced process acme-ap (IN-AC, PY-AC).
⚠ IN-AC: station IN-AC3 is on the Orchestrator but not in the file
```

## Library

The same package is the Orchestrator's JavaScript client:

```js
import { alOrc } from '@assemblyline/al-orc';

const orc = alOrc({ api_key, api_secret });
const { data: stations } = await orc.stations.list({ tag: 'daily' });
```

Every namespace and return shape: [the al-orc library reference](https://assemblyline.sh/docs/reference/al-orc-library).

## Docs

- [al-orc reference](https://assemblyline.sh/docs/reference/al-orc): every command and option
- [assemblyline.sh/docs](https://assemblyline.sh/docs): the method, the quickstart and the guides
- For agents: [assemblyline.sh/llms.txt](https://assemblyline.sh/llms.txt)
- The Orchestrator's HTTP API: [orchestrator.assemblyline.sh/docs](https://orchestrator.assemblyline.sh/docs)

## License

Apache-2.0
