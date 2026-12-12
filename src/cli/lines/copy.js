// @ts-check
/**
 * `al-orc lines export` and `import`: copy a line and its stations, to another org or under a
 * new code. The export file is made once and imported once, like a database dump; it is never
 * kept or edited as the definition, which lives in the orchestrator.
 */

import fs from 'node:fs';
import { clientFor } from '../_helpers.js';
import { printWarnings } from '../shared/print-warnings.js';

/** The station fields an export carries: the definition, without ids or orchestrator state. */
const STATION_FIELDS = [
  'short_code', 'name', 'description', 'config', 'conveyor', 'outputs', 'is_enabled',
  'schedule_cron', 'schedule_timezone', 'schedule_enabled', 'auto_drain_enabled',
];

/**
 * @typedef {Object} LineExport
 * @property {{ code: string, name: string, description: string|null, location: string }} line
 * @property {Array<Record<string, any>>} stations
 */

/**
 * The export of a line and its stations, ordered by code.
 *
 * @param {Record<string, any>} line - As the API returns it
 * @param {Array<Record<string, any>>} stations - The line's stations, as the API returns them
 * @returns {LineExport}
 */
export function buildExport(line, stations) {
  return {
    line: { code: line.code, name: line.name, description: line.description ?? null, location: line.location },
    stations: [...stations]
      .sort((a, b) => String(a.short_code).localeCompare(String(b.short_code)))
      .map((s) => Object.fromEntries(STATION_FIELDS.filter((f) => s[f] !== undefined).map((f) => [f, s[f]]))),
  };
}

/**
 * Rename a line on import: the line's code, every station code that starts with it, and the
 * bins in `conveyor.from` that name those stations. `BK-SR` → `BK-SR2` turns `BK-SR1` into
 * `BK-SR21` and `BK-SR0/output` into `BK-SR20/output`.
 *
 * @param {LineExport} data
 * @param {string} new_code
 * @returns {LineExport}
 */
export function renameLine(data, new_code) {
  const old_code = data.line.code;
  const rename = (code) => (typeof code === 'string' && code.startsWith(old_code) ? new_code + code.slice(old_code.length) : code);
  const renameBin = (bin) => {
    const [code, ...rest] = bin.split('/');
    return [rename(code), ...rest].join('/');
  };
  return {
    line: { ...data.line, code: new_code, name: data.line.name === old_code ? new_code : data.line.name },
    stations: data.stations.map((s) => {
      const from = s.conveyor?.from;
      return {
        ...s,
        short_code: rename(s.short_code),
        ...(from ? { conveyor: { from: Array.isArray(from) ? from.map(renameBin) : renameBin(from) } } : {}),
      };
    }),
  };
}

/** `al-orc lines export <code>` — the line and its stations as JSON, on stdout. */
export async function exportLineHandler(argv) {
  const orc = clientFor();
  const line = await orc.lines.get(argv.id);
  if (!line) throw new Error(`Line not found: ${argv.id}`);
  const stations = await orc.stations.getAll({ line: line.code });
  console.log(JSON.stringify(buildExport(line, stations), null, 2));
}

/** `al-orc lines import <file> [--as CODE] [--location LOC]` — create the line and its stations. */
export async function importLineHandler(argv) {
  let data = /** @type {LineExport} */ (JSON.parse(fs.readFileSync(argv.file, 'utf8')));
  if (!data?.line?.code || !Array.isArray(data.stations)) {
    throw new Error(`${argv.file} is not a line export: it needs { line: { code, … }, stations: [ … ] }`);
  }
  if (argv.as) data = renameLine(data, argv.as);
  if (argv.location) data = { ...data, line: { ...data.line, location: argv.location } };

  const orc = clientFor();
  const line = await orc.lines.create(data.line);
  console.log(`Created line ${line?.code ?? data.line.code} at ${data.line.location}.`);
  let last = null;
  for (const station of data.stations) {
    last = await orc.stations.create({ ...station, line: data.line.code });
    console.log(`Created ${last?.short_code ?? station.short_code}.`);
  }
  printWarnings(last ?? line);
}
