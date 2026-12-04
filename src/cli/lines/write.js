// @ts-check
import { clientFor } from '../_helpers.js';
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

/** `al-orc lines edit <id> [--code] [--name] [--description] [--location]` */
export async function editLineHandler(argv) {
  const { id, code, name, description, location, json } = argv;
  /** @type {Record<string, any>} */
  const body = {};
  if (code !== undefined) body.code = code;
  if (name !== undefined) body.name = name;
  if (description !== undefined) body.description = description || null;
  if (location !== undefined) body.location = location;
  if (Object.keys(body).length === 0) {
    throw new Error('Nothing to change: give --code, --name, --description or --location');
  }

  const line = await clientFor().lines.update(id, body);
  if (json) {
    console.log(JSON.stringify(line, null, 2));
    return;
  }
  console.log(`Updated line ${line?.code ?? id}: ${Object.keys(body).join(', ')}.`);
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
