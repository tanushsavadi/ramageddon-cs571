import assert from 'node:assert/strict';
import test from 'node:test';
import { initialState } from '../state.mjs';
import {
  comparisonRows, configurationSwaps, niceStep, officialConfigs, ratioRanking, shortlistDomain,
} from '../views/comparison-data.mjs';
import { snapshot } from './snapshot.mjs';

const H100 = 'nvidia-h100-sxm5-80gb';
const H200 = 'nvidia-h200-sxm';
const B200 = 'nvidia-b200';
const RUBIN = 'nvidia-vr200-vera-rubin';
const round = value => Number(value.toFixed(1));

test('snapshot is r2 and the demo fixture preselects real H100, H200 and B200 IDs', async () => {
  const { readFile } = await import('node:fs/promises');
  const text = await readFile(new URL('../../data/processed/SNAPSHOT.txt', import.meta.url), 'utf8');
  assert.match(text, /2026-11-04-r2/);
  const data = await snapshot();
  assert.deepEqual(initialState(true).selectedChipIds, [H100, H200, B200]);
  for (const id of initialState(true).selectedChipIds) assert.ok(data.chipsById.has(id));
});

test('zero, one and multiple selections keep shortlist order and drop unknown IDs', async () => {
  const data = await snapshot();
  assert.deepEqual(comparisonRows([], data, 'tensor16'), []);
  assert.equal(comparisonRows([H200], data, 'tensor16').length, 1);
  const rows = comparisonRows([B200, 'not-a-chip', H100, H200], data, 'tensor16');
  assert.deepEqual(rows.map(row => row.id), [B200, H100, H200]);
  assert.equal(shortlistDomain([], data, 'ratio'), null);
});

test('T1 checklist values at dense FP16/BF16 and FP8', async () => {
  const data = await snapshot();
  const at = precision => comparisonRows([H100, H200], data, precision).map(row => round(row.epoch.ratio.value));
  assert.deepEqual(at('tensor16'), [295.4, 206.1]);
  assert.deepEqual(at('fp8'), [590.7, 412.3]);
  const ranking = ratioRanking(comparisonRows([H200, H100], data, 'tensor16'));
  assert.deepEqual(ranking.ranked.map(row => row.id), [H100, H200]);
});

test('B200 keeps its Epoch 7.7 TB/s distinct from the 8.0 TB/s HGX/DGX cross-check', async () => {
  const data = await snapshot();
  const [row] = comparisonRows([B200], data, 'tensor16');
  assert.equal(row.epoch.bandwidth.value, 7.7);
  assert.equal(row.source, 'official');
  assert.deepEqual(row.configs.map(c => [c.config.spec_id, c.values.bandwidth.value]), [['b200_hgx', 8]]);
  assert.equal(round(row.configs[0].values.ratio.value), 281.3);
  assert.equal(round(row.epoch.ratio.value), 292.2);
});

test('Rubin shows both official per-GPU configurations and the system-row conflict', async () => {
  const data = await snapshot();
  const chip = data.chipsById.get(RUBIN);
  assert.deepEqual(officialConfigs(chip, data.official).map(c => c.spec_id), ['rubin_nvl72', 'rubin_hgx']);
  const [row] = comparisonRows([RUBIN], data, 'tensor16');
  assert.deepEqual(row.configs.map(c => c.values.bandwidth.value), [19.2, 22]);
  assert.deepEqual(row.configs.map(c => round(c.values.ratio.value)), [208.3, 181.8]);
  assert.match(row.configs[1].config.notes, /system row.*contradicts/i);
  assert.ok(row.configs.every(c => c.config.source_url.startsWith('https://www.nvidia.com/')));
});

test('the H200/Rubin order depends on configuration at FP16 but not at FP8', async () => {
  const data = await snapshot();
  const swaps = configurationSwaps(comparisonRows([H200, RUBIN], data, 'tensor16'));
  assert.deepEqual(swaps.map(pair => pair.map(row => row.id)), [[H200, RUBIN]]);
  assert.deepEqual(configurationSwaps(comparisonRows([H200, RUBIN], data, 'fp8')), []);
  assert.deepEqual(configurationSwaps(comparisonRows([H100, H200], data, 'tensor16')), []);
});

test('a tie at the end of a configuration range is not an order reversal', () => {
  const row = (epoch, official) => ({
    epoch: { ratio: { value: epoch, status: 'ok' } },
    configs: official.map(value => ({ values: { ratio: { value, status: 'ok' } } })),
  });
  assert.deepEqual(configurationSwaps([row(100, [200]), row(200, [])]), []);
  assert.equal(configurationSwaps([row(100, [200]), row(150, [])]).length, 1);
});

test('FP32 has no official field and lowest float names the format used', async () => {
  const data = await snapshot();
  const [fp32] = comparisonRows([H100], data, 'fp32');
  assert.equal(fp32.epoch.ratio.status, 'ok');
  assert.equal(fp32.configs[0].values.ratio.status, 'missing');
  assert.match(fp32.configs[0].values.ratio.reason, /no FP32 field/);
  const [lowest] = comparisonRows([B200], data, 'lowest');
  assert.equal(lowest.epoch.ratio.format, 'FP4');
  assert.equal(lowest.configs[0].values.compute.format, 'FP4');
  assert.equal(lowest.configs[0].values.ratio.value, 1125);
});

test('excluded, withheld, missing and screened states are explicit', async () => {
  const data = await snapshot();
  const row = id => comparisonRows([id], data, 'fp8')[0];
  const groq = row('groqchip-lpu-v1');
  assert.equal(groq.epoch.bandwidth.status, 'excluded');
  assert.match(groq.epoch.bandwidth.reason, /SRAM/);
  assert.equal(groq.epoch.bandwidth.value, null);
  assert.equal(groq.epoch.capacity.status, 'excluded');
  assert.equal(row('tesla-d1-dojo').epoch.bandwidth.status, 'excluded');
  for (const id of ['metax-mxc500-pcie', 'metax-mxc500-oam']) assert.equal(row(id).epoch.bandwidth.status, 'excluded');
  assert.equal(row('amd-radeon-instinct-mi308x').epoch.bandwidth.status, 'withheld');
  const trainium = row('amazon-trainium3');
  assert.equal(trainium.epoch.bandwidth.value, 4.9);
  assert.equal(trainium.epoch.capacity.status, 'withheld');
  assert.ok(trainium.screened);
  for (const precision of ['tensor16', 'fp8']) {
    const tpu = comparisonRows(['google-tpu-v8i'], data, precision)[0];
    assert.equal(tpu.epoch.compute.status, 'withheld');
    assert.equal(tpu.epoch.ratio.value, null);
  }
  const k80 = row('nvidia-tesla-k80');
  assert.equal(k80.epoch.compute.status, 'missing');
  assert.equal(k80.source, 'none');
  assert.deepEqual([row('meta-mtia-v1-mtia-100'), row('meta-mtia-v2-mtia-200')]
    .map(r => [r.epoch.capacity.value, r.epoch.bandwidth.value]), [[64, 0.176], [128, 0.2048]]);
});

test('shortlist domains use 1–2–5 bounds and stay fixed across precision changes', async () => {
  const data = await snapshot();
  assert.deepEqual(shortlistDomain([H100, H200, B200], data, 'bandwidth'), [2, 10]);
  assert.deepEqual(shortlistDomain([H100, H200, B200], data, 'capacity'), [50, 500]);
  const domain = shortlistDomain([H100, H200, B200], data, 'ratio');
  for (const precision of ['fp32', 'tensor16', 'fp8', 'fp4', 'lowest']) {
    for (const row of comparisonRows([H100, H200, B200], data, precision)) {
      if (row.epoch.ratio.status === 'ok') assert.ok(row.epoch.ratio.value >= domain[0] && row.epoch.ratio.value <= domain[1]);
    }
  }
  assert.equal(niceStep(3.4, Math.floor), 2);
  assert.equal(niceStep(3.4, Math.ceil), 5);
  assert.equal(niceStep(0.21, Math.ceil), 0.5);
});
