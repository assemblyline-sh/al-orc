// @ts-check
/**
 * Subtree builder for `al-orc processes <action>`.
 *
 * A process is a process file, `processes/<name>.process.yaml` in a factory repo: one business
 * process across lines, in business words. The orchestrator keeps the latest upload, checks it
 * against the org's stations and lines, and draws the process views from it.
 */

import { safe, paginationOptions, localOptions } from '../_helpers.js';

import { pushProcessHandler } from './push.js';
import { listProcessesHandler } from './list.js';
import { showProcessHandler } from './show.js';
import { deleteProcessHandler } from './delete.js';

export function buildProcessesSubcommands(yargs) {
  return yargs
    .usage('$0 processes <action> [options]')
    .command(
      'push <file>',
      'Upload a process file (<name>.process.yaml): replace the process, or create it',
      (y) =>
        localOptions(y.positional('file', { describe: 'Path to <name>.process.yaml', type: 'string' }))
          .option('json', { describe: 'Output raw JSON', type: 'boolean' }),
      safe(pushProcessHandler),
    )
    .command('list', 'List processes', (y) => paginationOptions(y), safe(listProcessesHandler))
    .command(
      'show <name>',
      'Print a process file; --json gives the record',
      (y) =>
        localOptions(y.positional('name', { describe: 'The <name> of <name>.process.yaml', type: 'string' }))
          .option('json', { describe: 'Output raw JSON', type: 'boolean' }),
      safe(showProcessHandler),
    )
    .command(
      'delete <name>',
      'Delete a process from the orchestrator (the file is not changed)',
      (y) => localOptions(y.positional('name', { describe: 'The <name> of <name>.process.yaml', type: 'string' })),
      safe(deleteProcessHandler),
    )
    .demandCommand(1, 'Specify an action: push, list, show, delete');
}
