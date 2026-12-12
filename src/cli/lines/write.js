// @ts-check
import { clientFor } from '../_helpers.js';
import { editEntityTags } from '../shared/edit-tags.js';
import { printWarnings } from '../shared/print-warnings.js';

/** `al-orc lines create <code> --location <loc> [--name] [--description]` */
export async function createLineHandler(argv) {
  const { code, location, name, description, json } = argv;
  const line = await clientFor().lines.create({ code, location, name, description });
  if (json) {
    console.log(JSON.stringify(line, null, 2));
    return;
  }
  console.log(`Created line ${line?.code ?? code} at ${line?.location ?? location}.`);
  printWarnings(line);
}

/** `al-orc lines edit <id> [--code] [--name] [--description] [--location] [--add-tag] [--remove-tag]` */
export async function editLineHandler(argv) {
  const { id, code, name, description, location, addTag: add_tag, removeTag: remove_tag, json } = argv;
  const add_tags = add_tag ? [].concat(add_tag) : [];
  const remove_tags = remove_tag ? [].concat(remove_tag) : [];
  /** @type {Record<string, any>} */
  const body = {};
  if (code !== undefined) body.code = code;
  if (name !== undefined) body.name = name;
  if (description !== undefined) body.description = description || null;
  if (location !== undefined) body.location = location;
  if (Object.keys(body).length === 0 && add_tags.length === 0 && remove_tags.length === 0) {
    throw new Error('Nothing to change: give --code, --name, --description, --location, --add-tag or --remove-tag');
  }

  const orc = clientFor();
  const line = Object.keys(body).length > 0 ? await orc.lines.update(id, body) : null;
  // A code change renames the line: tag it under its new code.
  const tag_target = line?.id ?? id;
  if (add_tags.length > 0 || remove_tags.length > 0) {
    await editEntityTags(orc.lines, orc.tags, tag_target, add_tags, remove_tags);
  }

  if (json) {
    console.log(JSON.stringify(line ?? (await orc.lines.get(tag_target)), null, 2));
    return;
  }
  const changed = [...Object.keys(body), ...(add_tags.length || remove_tags.length ? ['tags'] : [])];
  console.log(`Updated line ${line?.code ?? id}: ${changed.join(', ')}.`);
  printWarnings(line);
}

/** `al-orc lines archive <id>` */
export async function archiveLineHandler(argv) {
  const line = await clientFor().lines.archive(argv.id);
  console.log(`Archived line ${argv.id}.`);
  printWarnings(line);
}

/** `al-orc lines unarchive <id>` */
export async function unarchiveLineHandler(argv) {
  const line = await clientFor().lines.unarchive(argv.id);
  console.log(`Unarchived line ${argv.id}.`);
  printWarnings(line);
}
