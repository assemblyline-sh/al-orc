import { describe, it, expect, beforeAll, afterAll } from '@jest/globals';
import { execFile } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdtempSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

import { processNameOf } from '../../src/cli/processes/push.js';

const bin = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'bin', 'cli.js');

describe('processNameOf', () => {
  it('takes the name from <name>.process.yaml', () => {
    expect(processNameOf('processes/halden.process.yaml')).toBe('halden');
    expect(processNameOf('/x/y/acme-ap.process.yaml')).toBe('acme-ap');
  });

  it('refuses any other file name', () => {
    expect(() => processNameOf('processes/halden.yaml')).toThrow('The file name must be <name>.process.yaml: processes/halden.yaml');
    expect(() => processNameOf('.process.yaml')).toThrow(/must be <name>\.process\.yaml/);
  });
});

/**
 * `al-orc processes push` against a local server. `answers` maps "METHOD /path" to
 * { status, body }; a request with no answer gets 500.
 */
describe('al-orc processes push', () => {
  /** @type {Record<string, { status: number, body: any }>} */
  let answers = {};
  /** @type {string[]} */
  let requests = [];
  let server;
  let env;
  let dir;

  beforeAll(async () => {
    server = createServer((req, res) => {
      const key = `${req.method} ${req.url}`;
      requests.push(key);
      req.resume();
      req.on('end', () => {
        const a = answers[key] ?? { status: 500, body: { error: { code: 'INTERNAL_ERROR', message: 'no answer' } } };
        res.writeHead(a.status, { 'content-type': 'application/json' });
        res.end(JSON.stringify(a.body));
      });
    });
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const config_dir = mkdtempSync(join(tmpdir(), 'al-orc-'));
    writeFileSync(
      join(config_dir, 'config.yml'),
      `current_org: acme\norgs:\n  acme:\n    api_url: http://127.0.0.1:${server.address().port}\n    api_key: k\n    api_secret: s\n`,
    );
    env = { ...process.env, AL_ORC_CONFIG_DIR: config_dir };
    dir = mkdtempSync(join(tmpdir(), 'al-orc-proc-'));
    mkdirSync(join(dir, 'processes'));
    writeFileSync(join(dir, 'processes', 'halden.process.yaml'), 'process: Halden · Expense claims\n');
    writeFileSync(join(dir, 'processes', 'halden.yaml'), 'process: x\n');
  });

  afterAll(() => new Promise((resolve) => server.close(resolve)));

  /** @param {string[]} args @returns {Promise<{ code: number, stdout: string, stderr: string }>} */
  async function run(args) {
    try {
      const { stdout, stderr } = await promisify(execFile)('node', [bin, ...args], { env, encoding: 'utf8' });
      return { code: 0, stdout, stderr };
    } catch (err) {
      return { code: err.code, stdout: err.stdout, stderr: err.stderr };
    }
  }

  it('creates the process when the replace gives 404, and prints the warnings', async () => {
    requests = [];
    answers = {
      'PUT /api/v1/processes/halden': { status: 404, body: { error: { code: 'NOT_FOUND', message: 'Process not found' } } },
      'POST /api/v1/processes': { status: 201, body: { data: { name: 'halden', lines: ['EC-HL', 'PY-HL'] }, warnings: ['EC-HL: station EC-HL3 is on the Orchestrator but not in the file'] } },
    };
    const r = await run(['processes', 'push', join(dir, 'processes', 'halden.process.yaml')]);
    expect(r.code).toBe(0);
    expect(r.stdout).toBe('Created process halden (EC-HL, PY-HL).\n');
    expect(r.stderr).toContain('⚠ EC-HL: station EC-HL3 is on the Orchestrator but not in the file');
    expect(requests).toEqual(['PUT /api/v1/processes/halden', 'POST /api/v1/processes']);
  });

  it('replaces a process that exists', async () => {
    requests = [];
    answers = { 'PUT /api/v1/processes/halden': { status: 200, body: { data: { name: 'halden', lines: ['EC-HL'] } } } };
    const r = await run(['processes', 'push', join(dir, 'processes', 'halden.process.yaml')]);
    expect(r.code).toBe(0);
    expect(r.stdout).toBe('Replaced process halden (EC-HL).\n');
    expect(requests).toEqual(['PUT /api/v1/processes/halden']);
  });

  it('prints each error of a refused file and exits non-zero', async () => {
    requests = [];
    answers = {
      'PUT /api/v1/processes/halden': {
        status: 400,
        body: { error: { code: 'VALIDATION_ERROR', message: 'The process file has 1 error', details: {
          errors: ['PY-HL1: the file sends work to written, which the station does not define'],
          warnings: ['PY-HL1: bin posted is defined but no path in the file reaches it'],
        } } },
      },
    };
    const r = await run(['processes', 'push', join(dir, 'processes', 'halden.process.yaml')]);
    expect(r.code).toBe(1);
    expect(r.stderr).toContain('✗ PY-HL1: the file sends work to written, which the station does not define');
    expect(r.stderr).toContain('⚠ PY-HL1: bin posted is defined but no path in the file reaches it');
    expect(r.stderr).toContain('Error: The process file has 1 error');
    expect(requests).toEqual(['PUT /api/v1/processes/halden']);
  });

  it('refuses a file that is not <name>.process.yaml, and sends nothing', async () => {
    requests = [];
    const r = await run(['processes', 'push', join(dir, 'processes', 'halden.yaml')]);
    expect(r.code).toBe(1);
    expect(r.stderr).toMatch(/The file name must be <name>\.process\.yaml/);
    expect(requests).toEqual([]);
  });
});
