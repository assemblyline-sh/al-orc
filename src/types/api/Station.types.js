// @ts-check
/**
 * A station, as returned by `/api/v1/stations`.
 * @typedef {Object} Station
 * @property {string} id
 * @property {string} name
 * @property {string} [short_code]
 * @property {string} line              Line code. The line owns the location; a station has none of its own.
 * @property {string} [description]
 * @property {Record<string, any>} [config]  The station's config, passed to its handler.
 * @property {{ from: string | string[] } | null} [conveyor]  Bins the factory session moves workpieces from into input/
 * @property {boolean} [is_enabled]  Off: nothing runs, not even by hand.
 * @property {string|null} [schedule_cron]
 * @property {string|null} [schedule_timezone]
 * @property {boolean} [schedule_enabled]  Cron on or off.
 * @property {boolean} [auto_drain_enabled]  The factory session runs it whenever work is waiting (was watch_enabled).
 * @property {boolean} [watch_enabled]  The old name of auto_drain_enabled, returned until the orchestrator drops it.
 * @property {(string|{ id: string, short_code?: string })[]} [dependencies]  Being removed: order comes from conveyor.from.
 * @property {string[]} [warnings]  Restart warnings returned by a write.
 * @property {(string|Tag)[]} [tags]
 * @property {string} [applies_to]
 * @property {boolean} [archived]
 * @property {string|null} [archived_at]
 * @property {string} [created_at]
 */

/**
 * The result of triggering a station run.
 * @typedef {Object} StationRunResult
 * @property {string} work_record_id
 */

/**
 * @typedef {import('./Tag.types.js').Tag} Tag
 */

export {};
