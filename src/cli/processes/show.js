// @ts-check
import { clientFor } from '../_helpers.js';

/** `al-orc processes show <name>`: print the process file; with --json, the record. */
export async function showProcessHandler(argv) {
  const { name, json } = argv;
  const process_record = await clientFor().processes.get(name);

  if (json) {
    console.log(JSON.stringify(process_record, null, 2));
    return;
  }
  process.stdout.write(process_record?.content ?? '');
}
