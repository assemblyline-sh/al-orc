// @ts-check
/**
 * A process, as returned by `/api/v1/processes`: an uploaded process file
 * (`processes/<name>.process.yaml`), kept whole by the orchestrator.
 * @typedef {Object} Process
 * @property {string} id
 * @property {string} name            The `<name>` of `<name>.process.yaml`, unique per org.
 * @property {string|null} title      The file's `process`.
 * @property {string|null} client     The file's `client`.
 * @property {string[]} lines         The codes of the file's lines, in process order.
 * @property {string} [content]       The file. Only `get`, `create` and `replace` return it.
 * @property {string} [created_at]
 * @property {string} [updated_at]
 * @property {string[]} [warnings]    What the orchestrator's check found, returned by a write.
 */

export {};
