import assert from 'node:assert/strict';
import test from 'node:test';
import { snapshot } from './snapshot.mjs';
import { createStore, inYearRange, matchesHardware } from '../state.mjs';

test('corrected dashboard tables retain their IDs, missing values and source flags', async () => {
  const data = await snapshot();
  assert.equal(data.chipsById.size, 183);
  assert.equal(data.accelerators.filter(row => !row.releaseDate).length, 18);
  assert.equal(data.accelerators.filter(row => row.exclude_bandwidth).length, 4);
  assert.equal(data.accelerators.filter(row => row.uncertain_compute && row.releaseDate).length, 8);
  const groq = data.chipsById.get('groqchip-lpu-v1');
  assert.equal(groq.exclude_bandwidth, true);
  assert.match(groq.bandwidth_note, /SRAM/);
  const rubin = data.chipsById.get('nvidia-vr200-vera-rubin');
  assert.equal(rubin.fp32_tflops, null);
  assert.equal(rubin.releaseDate.toISOString(), '2026-09-30T00:00:00.000Z');
  assert.equal(rubin.official_configs[0].bandwidth_tbps, 19.2);
  assert.equal(data.official.find(row => row.spec_id === 'rubin_hgx').bandwidth_tbps, 22);
  assert.equal(data.modelsByName.size, 1092);
  assert.equal(data.modelsByName.get('DeepSeek-V3').parameters, 671e9);
  assert.equal(data.modelsByName.get('Gemini 4 Carbon').parameters, null);
  assert.equal(data.prices.length, 50);
  const october = data.prices.find(row => row.segment === 'ddr5' && row.month === '2026-10');
  assert.deepEqual([october.median_yoy_pct, october.pairs, october.low_n_flag], [322.79, 61, false]);
});

test('hardware corrections reach the existing fields and their derived ratios', async () => {
  const { chipsById, modelsByName } = await snapshot();
  const weightGB = modelsByName.get('DeepSeek-V3').weights_gb_16bit;
  for (const [id, gb, bw, fp32, tensor16, minChips] of [
    ['meta-mtia-v1-mtia-100', 64, 0.176, 1.6, 51.2, 21],
    ['meta-mtia-v2-mtia-200', 128, 0.2048, 2.76, 177, 11],
  ]) {
    const chip = chipsById.get(id);
    assert.deepEqual([chip.memory_gb, chip.bandwidth_tbps, chip.fp32_tflops, chip.tensor16_tflops],
      [gb, bw, fp32, tensor16]);
    assert.ok(Math.abs(chip.fpb_fp32 - fp32 / bw) < 1e-10);
    assert.ok(Math.abs(chip.fpb_tensor16 - tensor16 / bw) < 1e-10);
    assert.equal(chip.fpb_lowest_float, chip.fpb_tensor16);
    assert.equal(Math.ceil(weightGB / chip.memory_gb), minChips);
    assert.match(chip.spec_revision_note, /LPDDR5/);
  }
  const tpu = chipsById.get('google-tpu-v8i');
  assert.equal(tpu.uncertain_compute, true);
  assert.deepEqual([tpu.fp8_tflops, tpu.tensor16_tflops, tpu.fpb_fp8, tpu.fpb_tensor16], Array(4).fill(null));
  assert.equal(tpu.lowest_float_format, 'FP4');
  assert.equal(tpu.lowest_float_tflops, 10100);
  const trainium = chipsById.get('amazon-trainium3');
  assert.equal(trainium.memory_gb, null);
  assert.equal(trainium.bandwidth_tbps, 4.9);
  assert.ok(Math.abs(trainium.fpb_fp4 - 2517 / 4.9) < 1e-10);
  const k80 = chipsById.get('nvidia-tesla-k80');
  assert.deepEqual([k80.memory_gb, k80.bandwidth_tbps, k80.fp32_tflops], [12, 0.24, 4.37]);
  assert.equal(chipsById.get('amd-radeon-rx-7900-xtx').segment, 'consumer/workstation');
  const groq = chipsById.get('groqchip-lpu-v1');
  assert.equal(groq.memory_gb, null);
  for (const id of ['groqchip-lpu-v1', 'tesla-d1-dojo', 'metax-mxc500-pcie', 'metax-mxc500-oam',
    'amd-radeon-instinct-mi308x']) {
    const chip = chipsById.get(id);
    assert.equal(chip.bandwidth_tbps, null);
    assert.equal(chip.fpb_lowest_float, null);
  }
});

test('shared state preserves real chip selections when filters change or reset', async () => {
  const data = await snapshot();
  const store = createStore(data.chipsById, true);
  const id = 'nvidia-h100-sxm5-80gb';
  const chip = data.chipsById.get(id);
  const history = [];
  const unsubscribe = store.subscribe(state => history.push(state));
  assert.ok(store.getState().selectedChipIds.includes(id));
  store.actions.setHardware({ precision: 'fp4', manufacturers: [] });
  assert.equal(matchesHardware(chip, store.getState()), false);
  assert.ok(store.getState().selectedChipIds.includes(id));
  store.actions.resetFilters();
  assert.equal(matchesHardware(chip, store.getState()), true);
  assert.ok(inYearRange(chip, [2022, 2022]));
  assert.ok(!inYearRange(chip, [2023, null]));
  assert.equal(store.getState().precision, 'tensor16');
  assert.ok(store.getState().selectedChipIds.includes(id));
  store.actions.toggleChip(id);
  store.actions.toggleChip('invalid-id');
  assert.ok(!store.getState().selectedChipIds.includes(id));
  assert.equal(history.length, 3);
  unsubscribe();
  store.actions.clearSelection();
  assert.deepEqual(store.getState().selectedChipIds, []);
  assert.equal(history.length, 3);
});
