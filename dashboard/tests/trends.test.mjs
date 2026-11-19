import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { initialState, PRECISIONS } from '../state.mjs';
import { fitLogTrend, pairedRows } from '../trends.mjs';
import { snapshot } from './snapshot.mjs';

const rounded = n => Number(n.toFixed(2));

test('paired fits reproduce the frozen D1 counts, growth and intervals', async () => {
  const { accelerators } = await snapshot();
  const figures = JSON.parse(await readFile(new URL('../../figures/fig_numbers.json', import.meta.url), 'utf8'));
  const expected = Object.entries(figures.fig1b);
  for (const [i, [precision, fields]] of Object.entries(PRECISIONS).entries()) {
    const rows = pairedRows(accelerators, initialState(), precision);
    const [label, target] = expected[i];
    assert.equal(rows.length, target.n, precision);
    assert.equal(new Set(rows.map(row => row.chip_id)).size, target.n);
    const compute = fitLogTrend(rows, row => row[fields.compute]);
    const bandwidth = fitLogTrend(rows, row => row.bandwidth_tbps);
    const ratio = fitLogTrend(rows, row => row[fields.compute] / row.bandwidth_tbps);
    assert.deepEqual([compute.growth, ...compute.interval].map(rounded), target.compute, precision);
    assert.deepEqual([bandwidth.growth, ...bandwidth.interval].map(rounded), target.bandwidth, precision);
    assert.ok(Math.abs(compute.growth / bandwidth.growth - ratio.growth) < 1e-10);
    if (figures.fig1a[label]) {
      assert.deepEqual(
        [ratio.growth, ...ratio.interval].map(rounded),
        [figures.fig1a[label].fpb_x_per_2yr, ...figures.fig1a[label].ci],
      );
    } else {
      assert.equal(rounded(ratio.growth), 1.67);
    }
  }
  const screen = { ...initialState(), includeUncertain: false };
  const fp8 = pairedRows(accelerators, screen, 'fp8');
  assert.equal(fp8.length, 11);
  assert.equal(rounded(fitLogTrend(fp8, row => row.fpb_fp8).growth), 1);
});

test('a log trend needs three observations and at least two distinct dates', () => {
  const row = { release_year: 2024, value: 5 };
  assert.equal(fitLogTrend([row, row], d => d.value), null);
  assert.equal(fitLogTrend([row, row, row], d => d.value), null);
  assert.equal(fitLogTrend([row, row, { ...row, release_year: 2025, value: 0 }], d => d.value), null);
});
