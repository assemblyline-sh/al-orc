import { jest } from '@jest/globals';

// Data-layer contract for the processes namespace: URLs against /api/v1/processes, the
// check's warnings on writes, and push = replace, or create when the name is new.
const { alOrc } = await import('../../src/index.js');

/** Each response: { status?, body }. A status of 400 or more makes the transport throw. */
function mockFetch(responses) {
  const calls = [];
  global.fetch = jest.fn(async (url, init) => {
    calls.push({ url: String(url), method: init?.method, body: init?.body ? JSON.parse(init.body) : undefined });
    const { status = 200, body } = responses.shift();
    return { ok: status < 400, status, statusText: String(status), text: async () => JSON.stringify(body) };
  });
  return calls;
}

const CREDS = { api_url: 'https://orc.example.com', api_key: 'k', api_secret: 's' };
const BASE = 'https://orc.example.com/api/v1/processes';

describe('processes resource namespace (via alOrc)', () => {
  afterEach(() => jest.restoreAllMocks());

  it('list(), get(), create(), replace() and delete() use /api/v1/processes', async () => {
    const calls = mockFetch([
      { body: { data: [], page_context: { has_more: false } } },
      { body: { data: { name: 'halden', content: 'process: x' } } },
      { status: 201, body: { data: { name: 'halden' } } },
      { body: { data: { name: 'halden' } } },
      { status: 204, body: null },
    ]);
    const orc = alOrc(CREDS);
    await orc.processes.list({ page: 2 });
    expect(await orc.processes.get('halden')).toEqual({ name: 'halden', content: 'process: x' });
    await orc.processes.create('halden', 'process: x');
    await orc.processes.replace('halden', 'process: y');
    await orc.processes.delete('halden');
    expect(calls.map((c) => [c.method, c.url])).toEqual([
      ['GET', `${BASE}?page=2`],
      ['GET', `${BASE}/halden`],
      ['POST', BASE],
      ['PUT', `${BASE}/halden`],
      ['DELETE', `${BASE}/halden`],
    ]);
    expect(calls[2].body).toEqual({ name: 'halden', content: 'process: x' });
    expect(calls[3].body).toEqual({ content: 'process: y' });
  });

  it('push() replaces a process that exists', async () => {
    const calls = mockFetch([{ body: { data: { name: 'halden' }, warnings: ['EC-HL: station EC-HL3 is on the Orchestrator but not in the file'] } }]);
    const pushed = await alOrc(CREDS).processes.push('halden', 'process: x');
    expect(pushed).toEqual({ name: 'halden', warnings: ['EC-HL: station EC-HL3 is on the Orchestrator but not in the file'], created: false });
    expect(calls.map((c) => c.method)).toEqual(['PUT']);
  });

  it('push() creates the process when the replace gives 404', async () => {
    const calls = mockFetch([
      { status: 404, body: { error: { code: 'NOT_FOUND', message: 'Process not found' } } },
      { status: 201, body: { data: { name: 'halden' } } },
    ]);
    const pushed = await alOrc(CREDS).processes.push('halden', 'process: x');
    expect(pushed).toEqual({ name: 'halden', created: true });
    expect(calls.map((c) => [c.method, c.url])).toEqual([['PUT', `${BASE}/halden`], ['POST', BASE]]);
  });

  it('push() throws a refused file\'s errors in details, and does not create', async () => {
    const details = { errors: ['PY-HL1: the file sends work to written, which the station does not define'], warnings: [] };
    const calls = mockFetch([{ status: 400, body: { error: { code: 'VALIDATION_ERROR', message: 'The process file has 1 error', details } } }]);
    await expect(alOrc(CREDS).processes.push('halden', 'process: x')).rejects.toMatchObject({
      code: 'VALIDATION_ERROR', status: 400, message: 'The process file has 1 error', details,
    });
    expect(calls).toHaveLength(1);
  });
});
