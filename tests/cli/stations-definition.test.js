import { describe, it, expect } from '@jest/globals';

import { definitionBody, parseOutput } from '../../src/cli/stations/definition.js';
import { buildExport, renameLine } from '../../src/cli/lines/copy.js';

describe('definitionBody', () => {
  it('changes config keys on a copy of the current config', () => {
    const current = { batch_size: 50, model: 'x', keep: true };
    expect(definitionBody({ set: ['batch_size=20', 'ignore=["a.com"]'], unset: ['model'] }, current)).toEqual({
      config: { batch_size: 20, ignore: ['a.com'], keep: true },
    });
    expect(current).toEqual({ batch_size: 50, model: 'x', keep: true });
  });

  it('replaces the whole config with --config, then applies --set', () => {
    expect(definitionBody({ config: '{"a":1}', set: ['b=2'] }, { old: 1 })).toEqual({ config: { a: 1, b: 2 } });
    expect(() => definitionBody({ config: '[1]' })).toThrow('--config must be a JSON object');
    expect(() => definitionBody({ config: '{' })).toThrow(/--config is not valid JSON/);
  });

  it('builds the conveyor from --from, and --from "" removes it', () => {
    expect(definitionBody({ from: ['EM0/output'] })).toEqual({ conveyor: { from: 'EM0/output' } });
    expect(definitionBody({ from: ['A/output', 'B/output'] })).toEqual({ conveyor: { from: ['A/output', 'B/output'] } });
    expect(definitionBody({ from: [''] })).toEqual({ conveyor: null });
  });

  it('maps the schedule and the three switches to their API names', () => {
    expect(definitionBody({
      schedule: '0 * * * *', timezone: 'Asia/Kolkata', enabled: false, scheduleEnabled: true, autoDrainEnabled: true,
      name: 'Classify', description: '',
    })).toEqual({
      schedule_cron: '0 * * * *', schedule_timezone: 'Asia/Kolkata', is_enabled: false, schedule_enabled: true,
      auto_drain_enabled: true, name: 'Classify', description: null,
    });
    expect(definitionBody({ schedule: '' })).toEqual({ schedule_cron: null });
  });

  it('is empty when no option is given', () => {
    expect(definitionBody({})).toEqual({});
  });
});

describe('lines export and import', () => {
  const line = { id: 'l1', code: 'BK-SR', name: 'BK-SR', description: null, location: 'pc', stations: [] };
  const stations = [
    { id: 's2', short_code: 'BK-SR1', name: 'Post', config: { a: 1 }, conveyor: { from: 'BK-SR0/output' }, is_enabled: true, auto_drain_enabled: true, created_at: 'x', tags: [] },
    { id: 's1', short_code: 'BK-SR0', name: 'Fetch', config: {}, conveyor: null, is_enabled: true, schedule_cron: '0 * * * *', schedule_enabled: true },
  ];

  it('exports the definition only: no ids, state or old names, ordered by code', () => {
    const data = buildExport(line, stations);
    expect(data.line).toEqual({ code: 'BK-SR', name: 'BK-SR', description: null, location: 'pc' });
    expect(data.stations.map((s) => s.short_code)).toEqual(['BK-SR0', 'BK-SR1']);
    expect(data.stations[1]).toEqual({ short_code: 'BK-SR1', name: 'Post', config: { a: 1 }, conveyor: { from: 'BK-SR0/output' }, is_enabled: true, auto_drain_enabled: true });
  });

  it('renames the line, its station codes and their from bins', () => {
    const renamed = renameLine(buildExport(line, stations), 'BK-SR2');
    expect(renamed.line.code).toBe('BK-SR2');
    expect(renamed.line.name).toBe('BK-SR2');
    expect(renamed.stations.map((s) => s.short_code)).toEqual(['BK-SR20', 'BK-SR21']);
    expect(renamed.stations[1].conveyor).toEqual({ from: 'BK-SR20/output' });
    expect(renamed.stations[0].conveyor).toBeNull();
  });
});

describe('--output', () => {
  it('builds the outputs list, sub-bin names prefixed and colons kept in the description', () => {
    expect(definitionBody({ output: ['extract:conveyor:Invoices: to extract', 'output:end:Done'] })).toEqual({
      outputs: [
        { bin: 'output/extract', type: 'conveyor', description: 'Invoices: to extract' },
        { bin: 'output', type: 'end', description: 'Done' },
      ],
    });
  });

  it('clears the outputs with --output ""', () => {
    expect(definitionBody({ output: [''] })).toEqual({ outputs: null });
  });

  it('refuses an output without a type or description', () => {
    expect(() => parseOutput('parked:end')).toThrow(/<bin>:<conveyor\|end>:<description>/);
  });
});
