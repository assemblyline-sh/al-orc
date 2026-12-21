// @ts-check
import { clientFor } from '../_helpers.js';

/** `al-orc processes delete <name>`: delete a process from the orchestrator. */
export async function deleteProcessHandler(argv) {
  await clientFor().processes.delete(argv.name);
  console.log(`Deleted process ${argv.name}. The file in the factory repo is not changed.`);
}
