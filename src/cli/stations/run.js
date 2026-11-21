// @ts-check
import { clientFor } from '../_helpers.js';
import { loadStation, loadStationScenario, listStationScenarios } from '../utils/station-files.js';

// yargs auto-fills these on every argv; everything else is a candidate override.
const YARGS_KEYS = new Set(['_', '$0', 'help', 'version', 'h', 'v', 'profile', 'org']);
// Flags this command owns explicitly — not treated as step overrides.
const COMMAND_KEYS = new Set(['id', 'scenario', 'json']);

/**
 * Build the merged step-override map: a local scenario file (if any) applied
 * first, then direct CLI flags (which win on conflict). Any flag that isn't a
 * reserved/known key becomes a per-run override, shallow-merged into every
 * step's config server-side.
 */
export function buildStepOverrides(argv, station) {
  const overrides = {};
  const fromScenario = [];
  const fromCli = [];

  if (argv.scenario) {
    const short_code = station?.short_code || station?.id || argv.id;
    const scenario = loadStationScenario(short_code, argv.scenario);
    if (scenario === null) {
      const available = listStationScenarios(short_code);
      const hint = available.length
        ? `Available scenarios for ${short_code}: ${available.join(', ')}`
        : `No scenarios defined under .orchestrator/scenarios/stations/${short_code}/`;
      throw new Error(`Scenario not found: ${argv.scenario}\n${hint}`);
    }
    for (const [k, v] of Object.entries(scenario)) {
      overrides[k] = v;
      fromScenario.push(k);
    }
  }

  // yargs adds a camelCase copy of every kebab-case flag (--max-files → maxFiles).
  // Step configs are snake_case, so a kebab flag becomes max_files and its
  // camelCase copy is dropped.
  const camel_copies = new Set(
    Object.keys(argv).filter((k) => k.includes('-')).map((k) => k.replace(/-([a-z0-9])/g, (_, c) => c.toUpperCase())),
  );
  for (const [k, v] of Object.entries(argv)) {
    if (YARGS_KEYS.has(k) || COMMAND_KEYS.has(k) || camel_copies.has(k)) continue;
    const key = k.replace(/-/g, '_');
    overrides[key] = v;
    fromCli.push(key);
  }

  return { overrides, fromScenario, fromCli };
}

function formatOverridesLine(overrides, fromScenario, fromCli, scenarioName) {
  return Object.entries(overrides)
    .map(([k, v]) => {
      const sources = [];
      if (fromScenario.includes(k)) sources.push(`scenario ${scenarioName}`);
      if (fromCli.includes(k)) sources.push('CLI');
      return `${k}=${JSON.stringify(v)} (${sources.join(' + ')})`;
    })
    .join(', ');
}

/** `al-orc stations run <id>` — trigger an orchestrator run; returns a work record id. */
export async function runStationHandler(argv) {
  const { id, scenario, json } = argv;

  // A local station file is only needed to resolve short_code for scenario lookup.
  const station = loadStation(id);
  if (!station && scenario) {
    console.error(`Error: --scenario requires a local station definition for ${id}.`);
    console.error(`Run "al-orc stations pull ${id}" first.`);
    process.exit(1);
  }

  const { overrides, fromScenario, fromCli } = buildStepOverrides(argv, station);
  const has_overrides = Object.keys(overrides).length > 0;

  const orc = clientFor();
  const result = await orc.stations.run(id, { overrides: has_overrides ? overrides : undefined });

  if (json) {
    console.log(JSON.stringify(result, null, 2));
    return;
  }

  if (has_overrides) {
    console.log(`Overrides:   ${formatOverridesLine(overrides, fromScenario, fromCli, scenario)}`);
  }
  console.log(`Triggered:   ${id}`);
  console.log(`Work Record: ${result?.work_record_id ?? '—'}`);
  console.log('');
  console.log(`Use \`al-orc work-records show ${result?.work_record_id ?? '<id>'}\` to check status.`);
}
