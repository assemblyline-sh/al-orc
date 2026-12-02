// @ts-check
import { clientFor } from '../_helpers.js';

/**
 * Turn `--set key=value` flags into per-run config overrides, shallow-merged into the station's
 * config by the orchestrator. The value is read as JSON (`true`, `2`, `"x"`, `[1,2]`) and,
 * when it isn't JSON, kept as text. A later flag for the same key wins. The same spelling as
 * lib-factory's `factory stations run --set`.
 *
 * @param {string[]} [sets]
 * @returns {Record<string, unknown>}
 */
export function parseSets(sets = []) {
  /** @type {Record<string, unknown>} */
  const overrides = {};
  for (const arg of sets) {
    const eq = arg.indexOf('=');
    if (eq < 1) throw new Error(`--set needs key=value, got: ${arg}`);
    const raw = arg.slice(eq + 1);
    let value;
    try {
      value = JSON.parse(raw);
    } catch {
      value = raw;
    }
    overrides[arg.slice(0, eq)] = value;
  }
  return overrides;
}

/** `al-orc stations run <id>` — trigger an orchestrator run; returns a work record id. */
export async function runStationHandler(argv) {
  const { id, json } = argv;
  const overrides = parseSets(argv.set);
  const has_overrides = Object.keys(overrides).length > 0;

  const orc = clientFor();
  const result = await orc.stations.run(id, { overrides: has_overrides ? overrides : undefined });

  if (json) {
    console.log(JSON.stringify(result, null, 2));
    return;
  }

  if (has_overrides) {
    const line = Object.entries(overrides).map(([k, v]) => `${k}=${JSON.stringify(v)}`).join(', ');
    console.log(`Overrides:   ${line}`);
  }
  console.log(`Triggered:   ${id}`);
  console.log(`Work Record: ${result?.work_record_id ?? '—'}`);
  console.log('');
  console.log(`Use \`al-orc work-records show ${result?.work_record_id ?? '<id>'}\` to check status.`);
}
