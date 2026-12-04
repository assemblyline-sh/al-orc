// @ts-check

/**
 * Print the restart warnings an orchestrator write returned: changes the factory session reads
 * only when it starts. To stderr, like every diagnostic.
 *
 * @param {{ warnings?: string[] } | null | undefined} record
 */
export function printWarnings(record) {
  for (const warning of record?.warnings ?? []) console.error(`⚠ ${warning}`);
}
