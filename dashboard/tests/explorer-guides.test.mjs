import assert from 'node:assert/strict';
import test from 'node:test';
import { initialState } from '../state.mjs';
import { BANDWIDTH_EXAMPLE_IDS } from '../views/explorer-data.mjs';
import { GUIDES, guideFindings, guideState } from '../views/explorer-guides.mjs';
import { snapshot } from './snapshot.mjs';

test('guided starting views reset filters and keep or extend the shortlist', async () => {
  const { chipsById } = await snapshot();
  const original = {
    ...initialState(),
    explorerMode: 'vendor',
    dateRange: [2025, 2025],
    selectedChipIds: ['nvidia-b200', BANDWIDTH_EXAMPLE_IDS[0]],
    manufacturers: ['AMD'],
    includeUncertain: false,
    segment: 'all',
  };
  for (const [id, guide] of Object.entries(GUIDES)) {
    const starting = guideState(guide, original, chipsById);
    assert.deepEqual(starting, {
      ...initialState(),
      ...guide.patch,
      selectedChipIds: id === 'bandwidth'
        ? [...original.selectedChipIds, BANDWIDTH_EXAMPLE_IDS[1]]
        : original.selectedChipIds,
    });
  }
  assert.deepEqual(original.manufacturers, ['AMD']);
  assert.equal(original.selectedChipIds.length, 2);
});

test('guides derive the case evidence from the frozen explorer sample', async () => {
  const data = await snapshot();
  const values = id => guideFindings(data, id).results.map(([, ...value]) => value.join(' · '));
  const [lowest, half, single] = values('precision');
  assert.match(lowest, /^1\.67×.*n = 87/);
  assert.match(half, /^1\.13×.*n = 51/);
  assert.match(single, /^0\.98×.*n = 65/);
  assert.deepEqual(values('bandwidth'), [
    '295.4 FLOP/byte · 989.5 TFLOP/s peak · 3.35 TB/s bandwidth',
    '206.1 FLOP/byte · 989.5 TFLOP/s peak · 4.8 TB/s bandwidth',
  ]);
  const capacity = guideFindings(data, 'capacity');
  assert.deepEqual(capacity.results, [['AMD Instinct MI325X', '256 GB'], ['Sample median', '64 GB']]);
  assert.match(capacity.note, /45 plotted.*2022–2024/);
  const [included, excluded] = values('screening');
  assert.match(included, /^1\.40×.*n = 18.*1\.04–1\.89/);
  assert.match(excluded, /^1\.00×.*n = 11.*0\.61–1\.62/);
});
