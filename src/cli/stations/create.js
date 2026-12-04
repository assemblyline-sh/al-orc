// @ts-check
import { clientFor } from '../_helpers.js';
import { printWarnings } from '../shared/print-warnings.js';
import { definitionBody } from './definition.js';

/** `al-orc stations create <code> --line <code> --name "…"` — create a station in the orchestrator. */
export async function createStationHandler(argv) {
  const { code, json } = argv;
  /** @type {Record<string, any>} */
  const body = { short_code: code, ...definitionBody(argv) };
  if (!body.line) throw new Error('--line is required: every station is on a line');
  if (!body.name) throw new Error('--name is required');

  const station = await clientFor().stations.create(body);
  if (json) {
    console.log(JSON.stringify(station, null, 2));
    return;
  }
  console.log(`Created ${station?.short_code ?? code} (${station?.id}).`);
  printWarnings(station);
}
