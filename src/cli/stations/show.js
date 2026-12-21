// @ts-check
import { clientFor } from '../_helpers.js';
import { formatHeader, formatField, formatTable, formatSection, formatDate, formatDuration, localTzLabel, truncate } from '../utils/format.js';

/** `al-orc stations show <id>` — one station's definition, optionally with recent work records. */
export async function showStationHandler(argv) {
  const { id, workRecords: work_records, all, json } = argv;

  const orc = clientFor();
  const station = await orc.stations.get(id);

  if (json) {
    console.log(JSON.stringify(station, null, 2));
    return;
  }

  if (!station) {
    console.error(`Station not found: ${id}`);
    process.exit(1);
  }

  console.log(formatHeader('Station', station.short_code || station.id));
  const lw = 14;
  console.log(formatField('Name', station.name, lw));
  console.log(formatField('ID', station.id, lw));
  if (station.short_code) console.log(formatField('Short Code', station.short_code, lw));
  if (station.line) console.log(formatField('Line', station.line, lw));

  const tags = station.tags?.map((t) => (typeof t === 'string' ? t : t.name)).join(', ');
  if (tags) console.log(formatField('Tags', tags, lw));

  const from = station.conveyor?.from;
  console.log(formatField('From', from ? [].concat(from).join(', ') : 'none', lw));
  if (station.outputs) {
    console.log(formatField('Outputs', station.outputs.length === 0 ? 'none' : '', lw));
    for (const o of station.outputs) console.log(`  ${o.bin.padEnd(28)} ${o.type.padEnd(9)} ${o.description}`);
  } else {
    console.log(formatField('Outputs', 'not declared', lw));
  }
  console.log(formatField('Enabled', station.is_enabled ? 'yes' : 'no', lw));
  const schedule = station.schedule_cron
    ? `${station.schedule_cron} (${station.schedule_timezone || 'UTC'}), ${station.schedule_enabled ? 'on' : 'off'}`
    : 'none';
  console.log(formatField('Schedule', schedule, lw));
  console.log(formatField('Auto-drain', station.auto_drain_enabled ? 'on' : 'off', lw));

  console.log(formatSection('Config'));
  console.log(JSON.stringify(station.config ?? {}, null, 2));

  if (work_records || all) {
    const records = await orc.workRecords.list({ station: station.id, limit: 10 }).then((r) => r.data || []);
    console.log(formatSection(`Recent Work Records (${records.length})`));
    if (records.length > 0) {
      // No STATION column — this section is already scoped to one station.
      const rows = records.map((r) => [
        r.id,
        r.status || '—',
        formatDate(r.created_at),
        formatDuration(r.started_at, r.completed_at),
        r.performed_by || '—',
        truncate(r.error, 40),
      ]);
      console.log(formatTable(
        ['ID', 'STATUS', `CREATED (${localTzLabel()})`, 'TOOK', 'BY', 'ERROR'],
        rows,
      ));
      // `--station` takes an id or a short_code — suggest the readable form.
      console.log(`\nUse \`al-orc work-records list --station ${station.short_code || station.id}\` for the full list.`);
    } else {
      console.log('No work records found.');
    }
  } else {
    console.log('\nUse --work-records or --all for linked entities.');
  }
}
