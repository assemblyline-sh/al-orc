// @ts-check
import { clientFor } from '../_helpers.js';
import { formatTable, formatDate, formatField, formatSection, localTzLabel, truncate } from '../utils/format.js';

/** `al-orc factory-sessions show <id>` — one factory session, and what it did. */
export async function showFactorySessionHandler(argv) {
  const { id, runs, json } = argv;

  const orc = clientFor();
  const session = await orc.factorySessions.get(id);

  if (!session) {
    console.log(`Factory session ${id} not found`);
    return;
  }

  if (json) {
    console.log(JSON.stringify(session, null, 2));
    return;
  }

  console.log(formatSection(`Factory session ${session.id}`));
  console.log(formatField('Factory', session.factory_name || '—', 14));
  console.log(formatField('Location', session.location || '—', 14));
  console.log(formatField('Status', session.status, 14));
  console.log(formatField('Host', session.hostname || '—', 14));
  console.log(formatField('PID', session.pid != null ? String(session.pid) : '—', 14));
  console.log(formatField('Version', session.factory_version || '—', 14));
  console.log(formatField('Directory', session.cwd || '—', 14));
  console.log(formatField('Started', formatDate(session.started_at), 14));
  console.log(formatField('Last seen', formatDate(session.last_seen_at), 14));
  if (session.ended_at) {
    console.log(formatField('Ended', formatDate(session.ended_at), 14));
  }
  console.log(formatField('Runs', `${session.tasks_completed ?? 0} completed, ${session.tasks_failed ?? 0} failed`, 14));

  const breakdown = session.station_breakdown || [];
  console.log('');
  console.log(formatSection(`Outcomes by station (${breakdown.length})`));
  if (breakdown.length === 0) {
    console.log('This session never claimed a run.');
  } else {
    console.log(formatTable(
      ['STATION', 'OK', 'FAILED', 'OTHER'],
      breakdown.map((s) => [s.station, String(s.completed), String(s.failed), String(s.other)]),
    ));

    // The stale-deploy signature: some stations work, others never do. A factory session
    // with bad credentials or a dead upstream fails everything; one whose code predates a
    // station fails only that station.
    const all_fail = breakdown.filter((s) => s.completed === 0 && s.failed > 0);
    const any_ok = breakdown.filter((s) => s.completed > 0);
    if (all_fail.length > 0 && any_ok.length > 0) {
      console.log('');
      console.log(`!  ${all_fail.length} station(s) never succeeded here while ${any_ok.length} did.`);
      console.log(`   Never succeeded: ${all_fail.map((s) => s.station).join(', ')}`);
      console.log("   A factory session that handles some stations and no others usually predates them — check its version and restart it.");
    }
  }

  if (runs) {
    const recent = session.recent_runs || [];
    console.log('');
    console.log(formatSection(`Recent runs (${recent.length})`));
    if (recent.length === 0) {
      console.log('No runs.');
    } else {
      console.log(formatTable(
        ['WORK RECORD', 'STATION', 'STATUS', 'TRIES', `CLAIMED (${localTzLabel()})`, 'ERROR'],
        recent.map((t) => [
          t.work_record,
          t.station,
          t.status,
          String(t.retry_count ?? 0),
          formatDate(t.claimed_at),
          truncate(t.error, 60),
        ]),
      ));
    }
  } else {
    console.log('');
    console.log('Use --runs to list the runs this session claimed.');
  }
}
