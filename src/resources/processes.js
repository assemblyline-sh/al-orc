// @ts-check
/**
 * The `processes` resource: every process endpoint, defined once.
 *
 * A process is a process file (`processes/<name>.process.yaml` in a factory repo) that the
 * orchestrator keeps whole and checks against the org's stations and lines. A write with a
 * file that fails the check throws an ApiError whose `details` hold `{ errors, warnings }`.
 *
 * Return shapes: single-record ops return the unwrapped record (writes add the check's
 * `warnings`); `list` returns the raw `{ data, page_context }` envelope; `getAll` returns a
 * flat array.
 */

/**
 * @typedef {import('../types/general/index.js').Transport} Transport
 * @typedef {import('../types/api/Process.types.js').Process} Process
 */

/**
 * @typedef {Object} ProcessesApi
 * @property {(params?: { page?: number, limit?: number }) => Promise<{ data: Process[], page_context: object|null }>} list
 * @property {() => Promise<Process[]>} getAll
 * @property {(name: string) => Promise<Process|null>} get
 * @property {(name: string, content: string) => Promise<Process|null>} create
 * @property {(name: string, content: string) => Promise<Process|null>} replace
 * @property {(name: string, content: string) => Promise<Process & { created: boolean }>} push
 * @property {(name: string) => Promise<any>} delete
 */

/** @param {any} r @returns {any} */
const unwrap = (r) => r?.data ?? null;
/** Unwrap a write's response, keeping the warnings of the orchestrator's check.
 * @param {any} r @returns {any} */
const unwrapWithWarnings = (r) => (r?.data && r.warnings ? { ...r.data, warnings: r.warnings } : unwrap(r));
/** @param {string} s */
const enc = (s) => encodeURIComponent(s);

/**
 * @param {Transport} ctx
 * @returns {ProcessesApi}
 */
export function buildProcesses(ctx) {
  /** @type {ProcessesApi} */
  const api = {
    /** One page of processes, without their content. Returns the `{ data, page_context }` envelope. */
    list: (params = {}) => ctx.get('/api/v1/processes', { searchParams: params }),

    /** Every process, walking pagination. Returns a flat array. */
    getAll: async () => (await ctx.getAll('/api/v1/processes')).data,

    /** One process by name, with its content. */
    get: (name) => ctx.get(`/api/v1/processes/${enc(name)}`).then(unwrap),

    /** Create a process from the text of its file. Refused when the name exists (409). */
    create: (name, content) => ctx.post('/api/v1/processes', { name, content }).then(unwrapWithWarnings),

    /** Replace the file of a process. The id stays. */
    replace: (name, content) => ctx.put(`/api/v1/processes/${enc(name)}`, { content }).then(unwrapWithWarnings),

    /**
     * Upload a file: replace the process, or create it when the name is new (the replace gives 404).
     * `created` says which.
     */
    push: async (name, content) => {
      try {
        return { ...(await api.replace(name, content)), created: false };
      } catch (err) {
        if (/** @type {any} */ (err)?.status !== 404) throw err;
        return { ...(await api.create(name, content)), created: true };
      }
    },

    /** Delete a process. The file in the factory repo does not change. */
    delete: (name) => ctx.delete(`/api/v1/processes/${enc(name)}`).then(unwrap),
  };
  return api;
}
