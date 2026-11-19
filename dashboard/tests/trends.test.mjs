import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import d3 from '../vendor/d3.min.js';
import { initialState, PRECISIONS } from '../state.mjs';
import { fitLogTrend, pairedRows } from '../trends.mjs';
import { snapshot } from './snapshot.mjs';

test('paired fits match the independent Python audit with and without screened rows', async () => {
  const { accelerators } = await snapshot();
  const csv = await readFile(new URL('../../data/processed/audit_hardware_revision.csv', import.meta.url), 'utf8');
  const targets = d3.csvParse(csv).filter(row => row.revision === 'r2');
  assert.equal(targets.length, 2 * Object.keys(PRECISIONS).length);
  for (const target of targets) {
    const { precision } = target;
    const state = { ...initialState(), includeUncertain: target.include_screened === 'True' };
    const fields = PRECISIONS[precision];
    const rows = pairedRows(accelerators, state, precision);
    assert.equal(rows.length, Number(target.n), precision);
    assert.equal(new Set(rows.map(row => row.chip_id)).size, rows.length);
    const compute = fitLogTrend(rows, row => row[fields.compute]);
    const bandwidth = fitLogTrend(rows, row => row.bandwidth_tbps);
    const ratio = fitLogTrend(rows, row => row[fields.ratio]);
    assert.ok(Math.abs(compute.growth / bandwidth.growth - ratio.growth) < 1e-10);
    for (const [key, fit] of Object.entries({ compute, bandwidth, ratio })) {
      assert.equal(fit.span.map(Math.floor).join('-'), target.years);
      const expected = ['g', 'lo', 'hi'].map(stat => Number(target[`${key}_${stat}`]));
      [fit.growth, ...fit.interval].forEach((value, index) => {
        assert.ok(Math.abs(value - expected[index]) < 1e-8, `${precision} ${key}`);
      });
    }
  }
});

test('a log trend needs three observations and at least two distinct dates', () => {
  const row = { release_year: 2024, value: 5 };
  assert.equal(fitLogTrend([row, row], d => d.value), null);
  assert.equal(fitLogTrend([row, row, row], d => d.value), null);
  assert.equal(fitLogTrend([row, row, { ...row, release_year: 2025, value: 0 }], d => d.value), null);
});
