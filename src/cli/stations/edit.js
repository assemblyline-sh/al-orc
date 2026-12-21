// @ts-check
import { clientFor } from '../_helpers.js';
import { editEntityTags } from '../shared/edit-tags.js';
import { printWarnings } from '../shared/print-warnings.js';
import { definitionBody } from './definition.js';

/**
 * `al-orc stations edit <id> [options]` — change a station's definition in the orchestrator,
 * field by field, and its tags.
 */
export async function editStationHandler(argv) {
  const { id, shortCode: short_code, addTag: add_tag, removeTag: remove_tag, json } = argv;

  const add_tags = add_tag ? [].concat(add_tag) : [];
  const remove_tags = remove_tag ? [].concat(remove_tag) : [];
  const orc = clientFor();

  const has_config_changes = (argv.set ?? []).length > 0 || (argv.unset ?? []).length > 0;
  const current = has_config_changes ? await orc.stations.get(id) : null;
  if (has_config_changes && !current) throw new Error(`Station not found: ${id}`);

  const body = definitionBody(argv, current?.config ?? {});
  if (short_code !== undefined) body.short_code = short_code || null;

  if (Object.keys(body).length === 0 && add_tags.length === 0 && remove_tags.length === 0) {
    throw new Error('Nothing to change: give at least one option (see al-orc stations edit --help)');
  }

  let station = null;
  if (Object.keys(body).length > 0) {
    station = await orc.stations.update(id, body);
  }
  if (add_tags.length > 0 || remove_tags.length > 0) {
    await editEntityTags(orc.stations, orc.tags, id, add_tags, remove_tags);
  }

  if (json) {
    console.log(JSON.stringify(station ?? (await orc.stations.get(id)), null, 2));
    return;
  }
  const changed = [...Object.keys(body), ...(add_tags.length || remove_tags.length ? ['tags'] : [])];
  console.log(`Updated ${station?.short_code ?? id}: ${changed.join(', ')}.`);
  printWarnings(station);
}
