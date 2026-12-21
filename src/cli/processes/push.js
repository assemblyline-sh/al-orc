// @ts-check
import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { clientFor } from '../_helpers.js';
import { printWarnings } from '../shared/print-warnings.js';

const SUFFIX = '.process.yaml';

/**
 * The process's name from its file path: `processes/halden.process.yaml` is `halden`.
 * @param {string} file
 * @returns {string}
 */
export function processNameOf(file) {
  const base = basename(file);
  if (!base.endsWith(SUFFIX) || base.length === SUFFIX.length) {
    throw new Error(`The file name must be <name>${SUFFIX}: ${file}`);
  }
  return base.slice(0, -SUFFIX.length);
}

/**
 * Print the errors and warnings of a process file that the orchestrator refused, to stderr.
 * @param {any} err - An ApiError
 */
function printRefusal(err) {
  for (const e of err.details?.errors ?? []) console.error(`✗ ${e}`);
  for (const w of err.details?.warnings ?? []) console.error(`⚠ ${w}`);
}

/** `al-orc processes push <file>`: upload a process file; replace the process, or create it. */
export async function pushProcessHandler(argv) {
  const { file, json } = argv;
  const name = processNameOf(file);
  const content = readFileSync(file, 'utf8');

  let process_record;
  try {
    process_record = await clientFor().processes.push(name, content);
  } catch (err) {
    printRefusal(err);
    throw err;
  }

  if (json) {
    console.log(JSON.stringify(process_record, null, 2));
    return;
  }
  const lines = process_record.lines?.length ? ` (${process_record.lines.join(', ')})` : '';
  console.log(`${process_record.created ? 'Created' : 'Replaced'} process ${process_record.name ?? name}${lines}.`);
  printWarnings(process_record);
}
