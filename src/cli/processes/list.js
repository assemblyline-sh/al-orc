// @ts-check
import { clientFor } from '../_helpers.js';
import { formatTable, formatPaginationHint } from '../utils/format.js';

/** `al-orc processes list`: the org's processes, with their lines. */
export async function listProcessesHandler(argv) {
  const { json, page, limit } = argv || {};

  const { data, page_context } = await clientFor().processes.list({ page, limit });
  const processes = data || [];

  if (json) {
    console.log(JSON.stringify(processes, null, 2));
    return;
  }
  if (processes.length === 0) {
    console.log('No processes found');
    return;
  }

  const rows = processes.map((p) => [
    p.name,
    p.title || '—',
    p.client || '—',
    (p.lines || []).join(', ') || '—',
    p.updated_at ? String(p.updated_at).slice(0, 16).replace('T', ' ') : '—',
  ]);
  console.log(formatTable(['NAME', 'TITLE', 'CLIENT', 'LINES', 'UPDATED'], rows));
  console.log('');
  console.log(`Total: ${processes.length} processes`);

  const hint = formatPaginationHint(page_context);
  if (hint) console.log(hint);
}
