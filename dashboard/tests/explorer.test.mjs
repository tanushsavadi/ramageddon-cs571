import assert from 'node:assert/strict';
import test from 'node:test';
import { initialState } from '../state.mjs';
import { domainValues, explorerSample, hiddenReason, manufacturerSpread, memorySummary, metricValue } from '../views/explorer-data.mjs';
import { snapshot } from './snapshot.mjs';

test('explorer discloses missing and excluded observations separately from the deduplicated fit', async () => {
  const { accelerators } = await snapshot();
  const state = initialState();
  const tensor16 = explorerSample(accelerators, state);
  assert.equal(tensor16.points.length, 62);
  assert.deepEqual(tensor16.counts, { candidates: 129, undated: 18, excluded: 4, missing: 63 });
  assert.equal(tensor16.fitCount, 50);
  for (const { chip, value } of tensor16.points) {
    assert.equal(chip.exclude_bandwidth, false);
    assert.ok(Math.abs(value - chip.tensor16_tflops / chip.bandwidth_tbps) < 1e-10);
  }
  const fp8 = explorerSample(accelerators, { ...state, precision: 'fp8', includeUncertain: false });
  assert.equal(fp8.points.length, 12);
  assert.equal(fp8.fitCount, 11);
  assert.equal(fp8.screenedOmitted, 8);
  assert.equal(fp8.counts.candidates, 121);
  assert.match(hiddenReason(accelerators.find(chip => chip.chip_id === 'google-tpu-v8i'),
    { ...state, precision: 'fp8', includeUncertain: false }), /Screened row hidden/);
  const empty = explorerSample(accelerators, { ...state, manufacturers: [] });
  assert.equal(empty.points.length, 0);
  assert.equal(empty.fit, null);
});

test('memory ranking uses only dated plotted variants and keeps precision-independent values', async () => {
  const { accelerators } = await snapshot();
  const state = { ...initialState(), metric: 'capacity', dateRange: [2022, 2024] };
  const { points } = explorerSample(accelerators, state);
  const { ranked, median } = memorySummary(points);
  assert.equal(ranked.length, 44);
  assert.equal(median, 80);
  assert.equal(ranked[0].chip.chip_id, 'amd-instinct-mi325x');
  assert.equal(ranked[0].value - median, 176);
  assert.deepEqual(ranked.slice(1, 3).map(({ value }) => value), [192, 192]);
  assert.deepEqual(explorerSample(accelerators, { ...state, precision: 'fp4' }).points, points);
  assert.ok(!ranked.some(({ chip }) => chip.chip_id === 'groqchip-lpu-v1'));
  assert.deepEqual(memorySummary([]), { ranked: [], median: null });
});

test('manufacturer spread preserves exact names, one-chip groups and the filtered sample', async () => {
  const { accelerators } = await snapshot();
  const state = { ...initialState(), dateRange: [2022, 2024] };
  const { points } = explorerSample(accelerators, state);
  const groups = manufacturerSpread(points);
  assert.equal(groups.reduce((n, group) => n + group.count, 0), 31);
  assert.equal(groups.length, 9);
  const [nvidia] = groups;
  assert.equal(nvidia.name, 'NVIDIA');
  assert.equal(nvidia.count, 15);
  assert.equal(nvidia.min, 37);
  assert.equal(Math.round(nvidia.median), 209);
  assert.equal(Math.round(nvidia.max), 403);
  const meta = groups.find(group => group.name === 'Meta');
  assert.equal(meta.count, 2);
  assert.deepEqual([meta.min, meta.median, meta.max].map(n => n.toFixed(1)), ['290.9', '577.6', '864.3']);
  const biren = groups.find(group => group.name === 'Biren');
  assert.equal(biren.count, 1);
  assert.equal(biren.min, biren.median);
  assert.equal(biren.median, biren.max);
  const intel = groups.find(group => group.name === 'Intel');
  assert.equal(intel.count, 2);
  assert.equal(intel.median, (intel.min + intel.max) / 2);
  assert.deepEqual(manufacturerSpread(explorerSample(accelerators, { ...state, manufacturers: ['Intel'] }).points), [intel]);
});

test('hardware controls select real observations and distinguish underspecified chip metrics', async () => {
  const { accelerators, chipsById } = await snapshot();
  const state = initialState();
  const filtered = { ...state, manufacturers: ['NVIDIA'], dateRange: [2022, 2024] };
  const { points } = explorerSample(accelerators, filtered);
  assert.ok(points.length > 0);
  assert.ok(points.every(({ chip }) => chip.manufacturer === 'NVIDIA' && /^202[234]/.test(chip.release_date)));
  const h100 = chipsById.get('nvidia-h100-sxm5-80gb');
  const h200 = chipsById.get('nvidia-h200-sxm');
  assert.equal(Math.round(metricValue(h100, 'ratio', 'tensor16')), 295);
  assert.equal(Math.round(metricValue(h200, 'ratio', 'tensor16')), 206);
  assert.equal(metricValue(h100, 'compute', 'fp4'), null);
  assert.equal(metricValue(h100, 'capacity', 'fp4'), 80);
  assert.match(hiddenReason(h100, { ...state, precision: 'fp4' }), /unavailable/);
  const metax = chipsById.get('metax-mxc500-pcie');
  assert.equal(metricValue(metax, 'bandwidth', 'tensor16'), null);
  assert.equal(metricValue(metax, 'capacity', 'tensor16'), 64);
  assert.match(hiddenReason(metax, state), /excluded/);
  const groq = chipsById.get('groqchip-lpu-v1');
  assert.equal(metricValue(groq, 'capacity', 'tensor16'), null);
  assert.match(hiddenReason(chipsById.get('nvidia-rubin-cpx'), state), /date unavailable/);
  assert.deepEqual([Math.min(...domainValues(accelerators, 'ratio')), Math.max(...domainValues(accelerators, 'ratio'))],
    [3.864864864864865, 1875]);
});
