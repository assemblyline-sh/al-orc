// @ts-check
/**
 * The definition options `stations create` and `stations edit` share, and the request body
 * they build. A definition is changed one field at a time, never sent whole from a file.
 */

import { parseSets } from './run.js';

/**
 * Register the definition options on a command.
 * @param {any} yargs
 */
export function definitionOptions(yargs) {
  return yargs
    .option('name', { describe: 'Display name', type: 'string' })
    .option('description', { describe: 'What the station does', type: 'string' })
    .option('line', { describe: 'Line code (moves the station when editing)', type: 'string' })
    .option('config', { describe: 'The whole config, as a JSON object (replaces it)', type: 'string' })
    .option('set', {
      describe: 'Set one top-level config key; repeatable. The value is read as JSON (true, 2, "x", [..]), else text',
      type: 'string',
      array: true,
    })
    .option('unset', { describe: 'Remove a top-level config key; repeatable', type: 'string', array: true })
    .option('from', {
      describe: 'Bin(s) the conveyor moves work from, e.g. EM0/output; repeatable. --from "" removes the conveyor',
      type: 'string',
      array: true,
    })
    .option('output', {
      describe: 'A bin the station writes, as <bin>:<conveyor|end>:<description>, e.g. "parked:end:No extractor for this type"; '
        + 'repeatable, and the list given replaces the station\'s outputs. <bin> is output or a sub-bin name. --output "" clears them',
      type: 'string',
      array: true,
    })
    .option('schedule', { describe: 'Cron expression ("" clears it)', type: 'string' })
    .option('timezone', { describe: 'IANA timezone for the schedule, e.g. Asia/Kolkata', type: 'string' })
    .option('enabled', { describe: 'Station on or off (off: nothing runs, not even by hand)', type: 'boolean' })
    .option('schedule-enabled', { describe: 'Cron on or off, keeping its expression', type: 'boolean' })
    .option('auto-drain-enabled', {
      describe: 'Run automatically whenever work is waiting (input/, or a line-head\'s watch_path)',
      type: 'boolean',
    });
}

/**
 * The API body for the definition options given.
 *
 * @param {Record<string, any>} argv
 * @param {Record<string, any>} [current_config] - The station's config now; --set and --unset change a copy of it
 * @returns {Record<string, any>}
 */
export function definitionBody(argv, current_config = {}) {
  /** @type {Record<string, any>} */
  const body = {};
  if (argv.name !== undefined) body.name = argv.name;
  if (argv.description !== undefined) body.description = argv.description || null;
  if (argv.line !== undefined) body.line = argv.line;

  const sets = argv.set ?? [];
  const unsets = argv.unset ?? [];
  if (argv.config !== undefined || sets.length > 0 || unsets.length > 0) {
    let config = { ...current_config };
    if (argv.config !== undefined) {
      try {
        config = JSON.parse(argv.config);
      } catch (err) {
        throw new Error(`--config is not valid JSON: ${err.message}`);
      }
      if (config === null || typeof config !== 'object' || Array.isArray(config)) {
        throw new Error('--config must be a JSON object');
      }
    }
    Object.assign(config, parseSets(sets));
    for (const key of unsets) delete config[key];
    body.config = config;
  }

  if (argv.from !== undefined) {
    const bins = argv.from.filter((bin) => bin !== '');
    body.conveyor = bins.length === 0 ? null : { from: bins.length === 1 ? bins[0] : bins };
  }
  if (argv.output !== undefined) {
    const entries = argv.output.filter((o) => o !== '');
    body.outputs = entries.length === 0 ? null : entries.map(parseOutput);
  }
  if (argv.schedule !== undefined) body.schedule_cron = argv.schedule || null;
  if (argv.timezone !== undefined) body.schedule_timezone = argv.timezone;
  if (argv.enabled !== undefined) body.is_enabled = argv.enabled;
  if (argv.scheduleEnabled !== undefined) body.schedule_enabled = argv.scheduleEnabled;
  if (argv.autoDrainEnabled !== undefined) body.auto_drain_enabled = argv.autoDrainEnabled;
  return body;
}

/**
 * One `--output`: `<bin>:<type>:<description>`. The description may hold colons. A bare name is
 * a sub-bin (`parked` → `output/parked`); `output` is the station's plain output bin.
 *
 * @param {string} value
 * @returns {{ bin: string, type: string, description: string }}
 */
export function parseOutput(value) {
  const [name, type, ...rest] = value.split(':');
  const description = rest.join(':').trim();
  if (!name || !type || !description) {
    throw new Error(`--output "${value}" must be <bin>:<conveyor|end>:<description>`);
  }
  const bin = name === 'output' || name.startsWith('output/') ? name : `output/${name}`;
  return { bin, type: type.trim(), description };
}
