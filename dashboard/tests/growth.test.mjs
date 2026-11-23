import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import d3 from '../vendor/d3.min.js';
import { initialState, PRECISIONS } from '../state.mjs';
import { growthResults } from '../views/growth.mjs';
import { snapshot } from './snapshot.mjs';

const data = await snapshot();
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, `${a} != ${b}`);
const ids = rows => rows.map(row => row.chip_id);

test('all five growth rows reproduce every r2 audit estimate and interval in both screen settings', async () => {
  const audit = d3.csvParse(await readFile(new URL('../../data/processed/audit_hardware_revision.csv', import.meta.url), 'utf8'));
  for (const includeUncertain of [true, false]) {
    const results = growthResults(data.accelerators, { ...initialState(), includeUncertain });
    assert.deepEqual(results.map(r => r.precision), Object.keys(PRECISIONS));
    for (const result of results) {
      const target = audit.find(r => r.revision === 'r2' && r.precision === result.precision && (r.include_screened === 'True') === includeUncertain);
      assert.equal(result.reason, null);
      assert.equal(result.rows.length, Number(target.n));
      for (const [measure, fit] of Object.entries(result.fits)) {
        close(fit.growth, Number(target[`${measure}_g`]));
        fit.interval.forEach((value, i) => close(value, Number(target[`${measure}_${i ? 'hi' : 'lo'}`])));
        assert.equal(fit.n, result.rows.length);
        assert.equal(fit.span.map(Math.floor).join('-'), target.years);
      }
      close(result.fits.compute.growth / result.fits.bandwidth.growth, result.fits.ratio.growth);
    }
  }
});

test('default paired membership matches every independent per-chip audit flag', async () => {
  const audit = d3.csvParse(await readFile(new URL('../../data/processed/audit_growth_sample.csv', import.meta.url), 'utf8'));
  for (const result of growthResults(data.accelerators, initialState())) {
    const flag = result.precision === 'lowest' ? 'S4' : `F_${result.precision}`;
    assert.deepEqual(result.rows.map(r => r.name).sort(), audit.filter(r => r[flag] === 'True').map(r => r.chip).sort());
    assert.ok(result.rows.every(r => r[PRECISIONS[result.precision].compute] > 0 && r.bandwidth_tbps > 0));
  }
});

test('screened FP8 uses eleven chips and the audited 0.61–1.62 interval', () => {
  const result = growthResults(data.accelerators, { ...initialState(), includeUncertain: false }).find(r => r.precision === 'fp8');
  assert.equal(result.rows.length, 11);
  assert.equal(result.fits.ratio.growth.toFixed(2), '1.00');
  assert.deepEqual(result.fits.ratio.interval.map(v => v.toFixed(2)), ['0.61', '1.62']);
  assert.ok(result.rows.every(r => !r.uncertain_compute));
});

test('both shared comparisons match independent Python membership, fits and intervals with either screen', async () => {
  const audit = JSON.parse(await readFile(new URL('./growth-shared-audit.json', import.meta.url), 'utf8'));
  for (const target of audit.comparisons) {
    const results = growthResults(data.accelerators, { ...initialState(), includeUncertain: target.includeUncertain }, target.mode);
    assert.strictEqual(results[0].rows, results[1].rows);
    results.forEach((result, index) => {
      assert.deepEqual(ids(result.rows), target.ids);
      for (const [measure, fit] of Object.entries(result.fits)) {
        const expected = target.fits[index][measure];
        assert.equal(fit.n, expected.n);
        close(fit.growth, expected.g);
        close(fit.interval[0], expected.lo);
        close(fit.interval[1], expected.hi);
      }
    });
  }
});

test('manufacturer, segment and inclusive calendar-year filters apply to all and shared modes', () => {
  for (const mode of ['all', 'fp32-tensor16', 'tensor16-fp8']) {
    const state = { ...initialState(), manufacturers: ['NVIDIA'], segment: 'all', dateRange: [2022, 2024] };
    const results = growthResults(data.accelerators, state, mode);
    assert.ok(results.some(r => r.rows.length));
    for (const result of results) assert.ok(result.rows.every(r => r.manufacturer === 'NVIDIA' && r.releaseDate.getUTCFullYear() >= 2022 && r.releaseDate.getUTCFullYear() <= 2024));
    const consumer = growthResults(data.accelerators, { ...initialState(), segment: 'consumer/workstation' }, mode);
    assert.ok(consumer.every(r => r.rows.every(chip => chip.segment === 'consumer/workstation')));
  }
  const dated = growthResults(data.accelerators, { ...initialState(), dateRange: [2024, 2024] });
  assert.ok(dated.some(r => r.rows.length >= 3 && r.fits.ratio));
  assert.ok(dated.every(r => r.rows.every(chip => chip.releaseDate.getUTCFullYear() === 2024)));
});

test('metric, shortlist and selected precision do not alter the five comparison samples', () => {
  const original = growthResults(data.accelerators, initialState());
  const changed = growthResults(data.accelerators, { ...initialState(), precision: 'fp4', metric: 'capacity', selectedChipIds: ['nvidia-h200-sxm'] });
  assert.deepEqual(changed.map(r => ids(r.rows)), original.map(r => ids(r.rows)));
});

const chip = (id, year, patch = {}) => ({ chip_id: id, manufacturer: 'Test', segment: 'datacenter/other', release_date: `${year}-01-01`, releaseDate: new Date(`${year}-01-01T00:00:00Z`), release_year: year, bandwidth_tbps: year - 2019, fp32_tflops: (year - 2019) * 10, tensor16_tflops: (year - 2019) * 20, ...patch });

test('empty filters and fewer than three observations disclose unavailable fits', () => {
  for (const mode of ['all', 'fp32-tensor16', 'tensor16-fp8']) {
    assert.ok(growthResults(data.accelerators, { ...initialState(), manufacturers: [] }, mode).every(r => r.rows.length === 0 && r.reason.includes('at least 3')));
    for (const n of [0, 1, 2]) {
      const rows = Array.from({ length: n }, (_, i) => chip(String(i), 2020 + i));
      assert.ok(growthResults(rows, initialState(), mode).every(r => r.reason && r.fits.ratio === null));
    }
  }
});

test('identical fitted dates are unavailable even with three distinct specifications', () => {
  const rows = [1, 2, 3].map(i => chip(String(i), 2024, { fp32_tflops: i * 10, tensor16_tflops: i * 20 }));
  for (const mode of ['all', 'fp32-tensor16']) assert.match(growthResults(rows, initialState(), mode)[0].reason, /variation/);
});

test('missing values, excluded bandwidth and undated rows never enter a fit', () => {
  const rows = [chip('ok', 2020), chip('missing', 2021, { fp32_tflops: null }), chip('excluded', 2022, { exclude_bandwidth: true }), chip('undated', 2023, { releaseDate: null }), chip('zero', 2024, { bandwidth_tbps: 0 })];
  assert.deepEqual(ids(growthResults(rows, initialState())[0].rows), ['ok']);
});

test('duplicate specifications keep earliest eligible row; shared eligibility precedes deduplication', () => {
  const rows = [chip('early-missing-second', 2020, { bandwidth_tbps: 1, fp32_tflops: 10, tensor16_tflops: null }), chip('later-both', 2021, { bandwidth_tbps: 1, fp32_tflops: 10, tensor16_tflops: 20 }), chip('last-duplicate', 2022, { bandwidth_tbps: 1, fp32_tflops: 10, tensor16_tflops: 40 })];
  assert.deepEqual(ids(growthResults(rows, initialState())[0].rows), ['early-missing-second']);
  assert.deepEqual(ids(growthResults(rows, initialState(), 'fp32-tensor16')[0].rows), ['later-both']);
});
