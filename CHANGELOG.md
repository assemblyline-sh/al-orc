# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.14.0] - 2026-12-21

### Added
- `al-orc processes push|list|show|delete`: upload and read process files
  (`processes/<name>.process.yaml`), which the Orchestrator checks against the org's stations
  and lines and draws the process views from. `push <file>` takes the name from the file name,
  replaces the process or creates it when the name is new, prints the check's warnings, and
  prints each error and exits non-zero when the Orchestrator refuses the file. `show <name>`
  prints the file; `--json` gives the record. Needs an Orchestrator with `/api/v1/processes`.
- The library gains `processes.list|getAll|get|create|replace|push|delete`. An `ApiError` now
  carries the error's `details` from the Orchestrator, such as the `errors` and `warnings` of a
  refused process file.

## [0.13.0] - 2026-12-12

### Added
- `--add-tag` / `--remove-tag` on `lines edit`, as on `stations edit` (repeatable, by name; a new
  name creates the tag). `lines show` lists the line's tags. The library gains
  `lines.getTags(id)` and `lines.setTags(id, tag_ids)`.

## [0.12.0] - 2026-12-12

### Added
- `--output <bin>:<conveyor|end>:<description>` on `stations create|edit`: the bins a station
  writes (lib-factory D9). Repeatable; the list replaces the station's outputs; `--output ""`
  clears them. `stations show` lists them, and `lines export|import` copies them.

## [0.11.0] - 2026-12-04

Simplify stage 7, contract: the Orchestrator is the only copy of a definition.

### Removed (breaking)
- `al-orc stations pull|push` and `al-orc lines pull|push`, and the station and line files
  they read and wrote in `.orchestrator/`. Change a definition with `stations create|edit`,
  `lines create|edit`, or copy a line with `lines export|import`.
- `watch_enabled` and `dependencies` from the station type; `stations show` reads only
  `auto_drain_enabled`.

## [0.10.0] - 2026-12-04

The Orchestrator holds every station and line definition; these commands change it there
(lib-factory simplify stage 7).

### Added
- `stations create <code> --line --name [--from] [--config] [--set] [--schedule] …`.
- `stations edit` changes every definition field: `--set`/`--unset` a config key, `--config`,
  `--from`, `--schedule`, `--timezone`, `--enabled`, `--schedule-enabled`,
  `--auto-drain-enabled`, `--name`, `--description`, `--line`, besides `--short-code` and tags.
- `lines create`, `lines edit`, `lines archive`, `lines unarchive`.
- `lines export` and `lines import [--as CODE] [--location]`: copy a line and its stations.
- Restart warnings: a change the factory session reads only at start prints
  `⚠ Restart the factory session at <location> …`. The client keeps them as `warnings` on the
  returned record.

### Changed
- `stations show` prints From, Enabled, Schedule and Auto-drain instead of Dependencies.

## [0.9.0] - 2026-12-03

### Changed
- **Breaking:** `factory-sessions show --tasks` is now `--runs`. The orchestrator reads a
  session's runs from work records (the step queue is gone): outcomes by station and the
  recent runs, each with its station code.

## [0.8.0] - 2026-12-03

### Changed
- **Breaking:** `work-records show --steps` is now `--output`: the config the run used (with
  any overrides) and what its handler returned. The orchestrator no longer keeps step outputs.
- `stations list` drops the STEPS column; `stations show` prints the station's config.
- `factory-sessions show` groups outcomes and recent tasks by station.

### Removed
- `stations pull` no longer keeps `steps` in a local file that has them: every factory is on
  lib-factory 0.42, and the orchestrator refuses `steps`.
- `supporting-docs show` no longer prints a document's step.

## [0.7.0] - 2026-12-03

### Changed
- `stations pull` writes a station's config as `"config": { … }`. A local file that still has
  `steps` (a factory not yet on lib-factory 0.41's `defineStation`) keeps `steps` instead.
  `stations push` sends whichever the file has; the orchestrator keeps the two in step.
- `stations run --set` sends `config_overrides` (the orchestrator's new name for
  `step_overrides`).

## [0.6.0] - 2026-12-02

### Added
- `stations push` and `pull` carry a station's `conveyor` (`{ "from": … }`). The file is the
  truth: a file without one clears it in the orchestrator.

## [0.5.0] - 2026-12-02

### Changed (breaking)

- `stations run` takes per-run step overrides as `--set key=value` (repeatable; the value is
  read as JSON, else text), the same spelling as lib-factory's `factory steps run --set`. A bare
  `--key=value` is now rejected as an unknown argument, so a typo no longer becomes an override.

### Removed (breaking)

- `stations run --scenario` and station scenarios (`.orchestrator/scenarios/stations/`).

## [0.4.1] - 2026-11-05

### Changed

- The move from `~/.assemblyline` to `~/.al` no longer leaves a symlink at the old path. Update
  al-control, al-orc and control-room together.

## [0.4.0] - 2026-11-05

### Changed

- The config root is `~/.al`, not `~/.assemblyline`. The first run moves the folder and leaves a
  `~/.assemblyline` symlink for tools not yet updated.

## [0.3.1] - 2026-10-26

### Fixed
- `al-orc --version` shows al-orc's own version when installed from npm. It printed the
  version of whatever `package.json` was nearest to the install (`unknown`, or e.g. `1.0.0`),
  because yargs looked it up from the bin link instead of from this package.

## [0.3.0] - 2026-10-26

### Added
- `al-orc login`: sign in through the browser instead of pasting a key and secret. Opens
  the Orchestrator's approve page (`--no-browser` only prints the URL, e.g. over SSH), where
  you pick one or more orgs; saves one profile per org, named after it (an existing name gets
  the org id appended). Orgs you already have a profile for show as connected. The current
  profile changes only when there was none.

## [0.2.0] - 2026-10-19

### Fixed
- `stations run <id> --key=value` passes extra flags as step overrides again; strict
  argument checking rejected them (broken since fob-orc 2026-07-26). Kebab-case flags become
  snake_case keys (`--max-files=3` → `max_files`), and yargs' camelCase copies are no longer
  sent. Every other command still rejects unknown flags.
- `work-records list --page <n>` works, as its "use --page" hint says.
- `lines list` and `stations list` honour `--page` and `--limit` instead of always returning the
  first 100, and print the same next-page hint.

### Removed
- **BREAKING (library):** the `location` credential and its `X-Location` header. Only the
  factory protocol (`/api/factory/*`) reads it, and al-orc never calls that.
- `formatCsv`, `formatCurrency` and `formatAmount` from `format.js`, unused since the fork.

### Changed
- Every source file is `// @ts-check`ed, and the API types now cover the fields the CLI reads
  (work-record timings and errors, supporting-document metadata, tag usage).
- `stations delete --cascade` and the code no longer say server support is pending; the
  orchestrator supports it.

## [0.1.1] - 2026-10-19

### Fixed
- `config profiles add` no longer requires `--api-url`; it defaults to
  `https://orchestrator.assemblyline.sh`, as the README's quick start assumes.

## [0.1.0] - 2026-10-19

First release as `@assemblyline/al-orc`, forked from `@finopsbricks/fob-orc` 0.2.0. Entries
below 0.1.0 are the history of `fob-orc`.

### Changed
- **BREAKING:** package `@assemblyline/al-orc`, binary `al-orc`, client factory `alOrc()`.
- **BREAKING:** default API URL `https://orchestrator.assemblyline.sh`.
- **BREAKING:** profiles live in `~/.assemblyline/al-orc/config.yml`; override with
  `AL_ORC_CONFIG_DIR`. `AL_DEBUG=1` prints stacks.
- **BREAKING:** station routes are `/api/v1/stations/*`; work records filter by `?station=`
  and carry the station id in `station`.
- **BREAKING:** `worker-sessions` is `factory-sessions` (`orc.factorySessions`,
  `/api/v1/factory-sessions`); fields `factory_name` and `factory_version`.
- `status` / `checkConnection()` read `GET /api/v1/me` and print the org and key. The old
  probe used the session poll, which could claim a pending step.

### Added
- `orc.me()`: the org and API key the credentials belong to.

### Removed
- **BREAKING:** `stations run --item` and the `item` option of `orc.stations.run()`.

## [0.2.0] - 2026-09-05

### Added
- `orc.lines` namespace (`list`, `getAll`, `get`, `create`, `update`, `delete`) against `/api/v1/lines`; `id` arguments accept a line code or id.
- `fob-orc lines list|show|pull|push`. Local files live at `.orchestrator/lines/<CODE>.json` with `id`, `code`, `name`, `description`, `location`. A line owns the worker location; stations name their line by code and inherit it (orchestrator D3).
- `stations list --line` now filters server-side (code or id).

### Changed
- **BREAKING:** `stations pull --all` pulls lines first, then stations. Station files no longer carry `location`.
- **BREAKING:** `stations push --all` pushes line files before station files, so a new station's `line` code exists server-side. `stations push` strips a stale per-station `location` with a notice, and refuses a station file with no `line`.

### Migration
- In every worker repo: `fob-orc lines pull --all && fob-orc stations pull --all`, commit.

## [0.1.1] - 2026-07-29

### Changed
- Help output: each command's own options now render under `Options:` above a dedicated `Global Options:` group (`--profile`/`--org`, `--help`, `--version`), instead of being interleaved. Help text only — no behavior change.
