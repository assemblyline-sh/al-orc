// @ts-check
import { clientFor } from '../_helpers.js';
import { editEntityTags } from '../shared/edit-tags.js';

/** `al-orc work-records edit <id>` — add/remove tags on a work record. */
export async function editWorkRecordHandler(argv) {
  const { id, addTag: add_tag, removeTag: remove_tag } = argv;

  const add_tags = add_tag ? [].concat(add_tag) : [];
  const remove_tags = remove_tag ? [].concat(remove_tag) : [];

  if (add_tags.length === 0 && remove_tags.length === 0) {
    console.error('Usage: al-orc work-records edit <id> --add-tag <name> [--remove-tag <name>]');
    console.error('At least one --add-tag or --remove-tag is required');
    process.exit(1);
  }

  console.log(`Work record: ${id}`);
  const orc = clientFor();
  await editEntityTags(orc.workRecords, orc.tags, id, add_tags, remove_tags);
  console.log('');
  console.log('Tags updated');
}
