// @ts-check
/**
 * Subtree builder for `al-orc lines <action>`.
 *
 * A line is a sequence of stations that runs at exactly one location.
 * The line owns `location`; stations name their line by `code` and inherit it.
 * The orchestrator holds the definition; create and edit change it there.
 */

import { safe, paginationOptions, localOptions } from '../_helpers.js';

import { listLinesHandler } from './list.js';
import { showLineHandler } from './show.js';
import { pullLinesHandler } from './pull.js';
import { pushLinesHandler } from './push.js';
import { createLineHandler, editLineHandler, archiveLineHandler, unarchiveLineHandler } from './write.js';
import { exportLineHandler, importLineHandler } from './copy.js';

export function buildLinesSubcommands(yargs) {
  return yargs
    .usage('$0 lines <action> [options]')
    .command(
      'list',
      'List lines from the orchestrator',
      (y) =>
        paginationOptions(y)
          .option('location', { describe: 'Only lines served by this location', type: 'string' })
          .option('include-archived', { describe: 'Include archived lines', type: 'boolean' }),
      safe(listLinesHandler),
    )
    .command(
      'show <id>',
      'Show a line by code or ID, with its stations',
      (y) =>
        localOptions(y.positional('id', { describe: 'Line code or ID', type: 'string' }))
          .option('json', { describe: 'Output raw JSON', type: 'boolean' }),
      safe(showLineHandler),
    )
    .command(
      'create <code>',
      'Create a line: al-orc lines create EM --location alex-linux-pc --name "Email"',
      (y) =>
        localOptions(y.positional('code', { describe: 'Line code, e.g. EM', type: 'string' }))
          .option('location', { describe: 'Where the line runs (FACTORY_LOCATION of its session)', type: 'string', demandOption: true })
          .option('name', { describe: 'Display name (defaults to the code)', type: 'string' })
          .option('description', { describe: 'What the line does', type: 'string' })
          .option('json', { describe: 'Output raw JSON', type: 'boolean' }),
      safe(createLineHandler),
    )
    .command(
      'edit <id>',
      'Change a line\'s code, name, description or location',
      (y) =>
        localOptions(y.positional('id', { describe: 'Line code or ID', type: 'string' }))
          .option('code', { describe: 'New code', type: 'string' })
          .option('name', { describe: 'Display name', type: 'string' })
          .option('description', { describe: 'What the line does ("" clears it)', type: 'string' })
          .option('location', { describe: 'Where the line runs', type: 'string' })
          .option('json', { describe: 'Output raw JSON', type: 'boolean' }),
      safe(editLineHandler),
    )
    .command(
      'archive <id>',
      'Archive a line (its stations must be archived first)',
      (y) => localOptions(y.positional('id', { describe: 'Line code or ID', type: 'string' })),
      safe(archiveLineHandler),
    )
    .command(
      'unarchive <id>',
      'Unarchive a line (its stations stay archived)',
      (y) => localOptions(y.positional('id', { describe: 'Line code or ID', type: 'string' })),
      safe(unarchiveLineHandler),
    )
    .command(
      'export <id>',
      'Print a line and its stations as JSON, without ids, to import elsewhere',
      (y) => localOptions(y.positional('id', { describe: 'Line code or ID', type: 'string' })),
      safe(exportLineHandler),
    )
    .command(
      'import <file>',
      'Create a line and its stations from an export (into the --profile org)',
      (y) =>
        localOptions(y.positional('file', { describe: 'A file from al-orc lines export', type: 'string' }))
          .option('as', { describe: 'Import under a new line code; station codes and from bins follow', type: 'string' })
          .option('location', { describe: 'Run the line at another location', type: 'string' }),
      safe(importLineHandler),
    )
    .command(
      'pull [id]',
      'Pull line definitions to .orchestrator/lines/ (--all for every line)',
      (y) =>
        localOptions(y.positional('id', { describe: 'Line code or ID (omit with --all)', type: 'string' }))
          .option('all', { describe: 'Pull every line', type: 'boolean' }),
      safe(pullLinesHandler),
    )
    .command(
      'push [id]',
      'Push local line files to the orchestrator (create/update; --all for every file)',
      (y) =>
        localOptions(y.positional('id', { describe: 'Filename, line code, or ID (omit with --all)', type: 'string' }))
          .option('all', { describe: 'Push every local line file', type: 'boolean' }),
      safe(pushLinesHandler),
    )
    .demandCommand(1, 'Specify an action: list, show, create, edit, archive, unarchive, export, import, pull, push');
}
