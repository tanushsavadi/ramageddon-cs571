import assert from 'node:assert/strict';
import test from 'node:test';
import { comparisonRows } from '../views/comparison-data.mjs';
import {
  STORAGE_FORMATS, applicableCapacity, chipsNeeded, findModel, weightRows, weightsGB,
} from '../views/model-weights-data.mjs';
import { snapshot } from './snapshot.mjs';

const formats = ['fp16', 'fp8', 'int4'];
const count = (data, model, id) => formats.map(storage =>
  chipsNeeded(weightsGB(model, storage), applicableCapacity(data.chipsById.get(id)).capacity));

test('DeepSeek-V3 weights are 1,342 / 671 / 335.5 decimal GB', async () => {
  const data = await snapshot();
  const model = data.modelsByName.get('DeepSeek-V3');
  assert.equal(model.parameters, 671e9);
  assert.deepEqual(formats.map(storage => weightsGB(model, storage)), [1342, 671, 335.5]);
  assert.deepEqual(Object.values(STORAGE_FORMATS).map(format => format.bytes), [2, 1, 0.5]);
});

test('minimum chip counts match the r2 answer key', async () => {
  const data = await snapshot();
  const model = data.modelsByName.get('DeepSeek-V3');
  assert.deepEqual(count(data, model, 'nvidia-h100-sxm5-80gb'), [17, 9, 5]);
  assert.deepEqual(count(data, model, 'meta-mtia-v1-mtia-100'), [21, 11, 6]);
  assert.deepEqual(count(data, model, 'meta-mtia-v2-mtia-200'), [11, 6, 3]);
  assert.deepEqual(count(data, model, 'nvidia-tesla-k80'), [112, 56, 28]);
});

test('exact divisibility does not round up an extra chip', () => {
  assert.equal(chipsNeeded(160, 80), 2);
  assert.equal(chipsNeeded(160.0000001, 80), 3);
  assert.equal(chipsNeeded(weightsGB({ parameters: 40e9 }, 'fp16'), 80), 1);
  assert.equal(chipsNeeded(weightsGB({ parameters: 0.3e9 * 8 }, 'fp8'), 0.3), 8);
  assert.equal(chipsNeeded(weightsGB({ parameters: 0.1e9 * 3 }, 'fp16'), 0.2), 3);
  assert.equal(chipsNeeded(1, 80), 1);
});

test('a real excess above an exact multiple rounds up', () => {
  assert.equal(chipsNeeded(0.14, 0.01), 14);
  assert.equal(chipsNeeded(160.00000000001, 80), 3);
});

test('missing model counts and inapplicable capacity give unavailable states', async () => {
  const data = await snapshot();
  const unknown = data.models.find(model => model.parameters === null);
  assert.ok(unknown);
  assert.equal(weightsGB(unknown, 'fp16'), null);
  assert.equal(chipsNeeded(null, 80), null);
  const rows = weightRows(unknown, 'fp8', comparisonRows(['nvidia-h100-sxm5-80gb'], data, 'tensor16'));
  assert.equal(rows[0].count, null);
  assert.match(rows[0].reason, /Parameter count unavailable/);
  for (const [id, reason] of [
    ['groqchip-lpu-v1', /SRAM/], ['tesla-d1-dojo', /No off-chip memory/], ['amazon-trainium3', /withheld/],
  ]) {
    const result = applicableCapacity(data.chipsById.get(id));
    assert.equal(result.capacity, null);
    assert.match(result.reason, reason);
  }
  assert.equal(applicableCapacity(data.chipsById.get('amd-radeon-instinct-mi308x')).capacity, 192);
  assert.equal(weightsGB(data.modelsByName.get('DeepSeek-V3'), 'fp6'), null);
});

test('storage format is independent of arithmetic precision', async () => {
  const data = await snapshot();
  const model = data.modelsByName.get('DeepSeek-V3');
  const counts = precision => weightRows(model, 'fp8', comparisonRows(['nvidia-h100-sxm5-80gb'], data, precision))
    .map(row => row.count);
  assert.deepEqual(counts('fp32'), counts('fp4'));
  assert.deepEqual(counts('tensor16'), [9]);
});

test('config-specific rows: official capacities that differ get their own count', async () => {
  const data = await snapshot();
  const model = data.modelsByName.get('DeepSeek-V3');
  const rows = weightRows(model, 'fp16', comparisonRows(['nvidia-gb200', 'nvidia-b200', 'nvidia-vr200-vera-rubin'], data, 'tensor16'));
  const gb200 = rows.filter(row => row.id.startsWith('nvidia-gb200'));
  assert.deepEqual(gb200.map(row => [row.kind, row.capacity, row.count]), [['epoch', 186, 8], ['official', 186.1, 8]]);
  const b200 = rows.find(row => row.id === 'nvidia-b200');
  assert.deepEqual(b200.confirmedBy, ['HGX/DGX B200 (8-GPU board; per GPU = total / 8)']);
  const rubin = rows.filter(row => row.id.startsWith('nvidia-vr200'));
  assert.equal(rubin.length, 1);
  assert.equal(rubin[0].confirmedBy.length, 2);
  const k80 = weightRows(model, 'fp16', comparisonRows(['nvidia-tesla-k80'], data, 'tensor16'))[0];
  assert.match(k80.note, /12 GB per GPU/);
});

test('model lookup is case-insensitive and needs a unique match', async () => {
  const data = await snapshot();
  assert.equal(findModel(data.modelsByName, 'deepseek-v3').model, 'DeepSeek-V3');
  assert.equal(findModel(data.modelsByName, '  DeepSeek-V3 ').model, 'DeepSeek-V3');
  assert.equal(findModel(data.modelsByName, 'DeepSeek'), null);
  assert.equal(findModel(data.modelsByName, ''), null);
  assert.equal(findModel(data.modelsByName, 'llama 3.1-405b').parameters, 405e9);
});
