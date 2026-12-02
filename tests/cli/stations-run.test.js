import { describe, it, expect } from '@jest/globals';
import { execFileSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { parseSets } from '../../src/cli/stations/run.js';

const bin = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'bin', 'cli.js');

describe('stations run --set', () => {
  it('reads each value as JSON, else as text; a later flag wins', () => {
    expect(parseSets(['dry_run=true', 'batch_size=2', 'name="7"', 'month=2026-10', 'note=a=b', 'batch_size=3'])).toEqual({
      dry_run: true,
      batch_size: 3,
      name: '7',
      month: '2026-10',
      note: 'a=b',
    });
    expect(parseSets()).toEqual({});
    expect(() => parseSets(['dry_run'])).toThrow('--set needs key=value, got: dry_run');
  });

  it('parses --set and rejects any other unknown flag', () => {
    const env = { ...process.env, AL_ORC_CONFIG_DIR: mkdtempSync(join(tmpdir(), 'al-orc-')) };
    const run = (args) => {
      try {
        execFileSync('node', [bin, ...args], { env, encoding: 'utf8', stdio: 'pipe' });
        return '';
      } catch (err) {
        return String(err.stderr);
      }
    };
    // With no profile, run stops at credentials, after parsing.
    expect(run(['stations', 'run', 'EX1', '--set', 'source_bin=a/b', '--set', 'dry_run=true'])).toMatch(/No orchestrator profile selected/);
    expect(run(['stations', 'run', 'EX1', '--source_bin=a/b'])).toMatch(/Unknown argument: source_bin/);
    expect(run(['stations', 'run', 'EX1', '--scenario', 'x'])).toMatch(/Unknown argument: scenario/);
  });
});
