import assert from 'node:assert/strict';
import test from 'node:test';
import { initialState } from '../state.mjs';
import { domainValues, explorerSample, hiddenReason, metricValue } from '../views/explorer-data.mjs';
import { snapshot } from './snapshot.mjs';

test('explorer discloses missing and excluded observations separately from the deduplicated fit', async () => {
  const { accelerators } = await snapshot();
  const state = initialState();
  const tensor16 = explorerSample(accelerators, state);
  assert.equal(tensor16.points.length, 63);
  assert.deepEqual(tensor16.counts, { candidates: 130, undated: 18, excluded: 4, missing: 63 });
  assert.equal(tensor16.fitCount, 51);
  for (const { chip, value } of tensor16.points) {
    assert.equal(chip.exclude_bandwidth, false);
    assert.ok(Math.abs(value - chip.tensor16_tflops / chip.bandwidth_tbps) < 1e-10);
  }
  const fp8 = explorerSample(accelerators, { ...state, precision: 'fp8', includeUncertain: false });
  assert.equal(fp8.points.length, 12);
  assert.equal(fp8.fitCount, 11);
  const empty = explorerSample(accelerators, { ...state, manufacturers: [] });
  assert.equal(empty.points.length, 0);
  assert.equal(empty.fit, null);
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
    [2, 1875]);
});
