import assert from 'node:assert/strict';
import test from 'node:test';
import { dashboardView, readSharedState, shareUrl } from '../share.mjs';
import { initialState } from '../state.mjs';
import { snapshot } from './snapshot.mjs';

test('share URLs round-trip hardware state, ordered stable IDs, and route', async () => {
  const data = await snapshot();
  const original = {
    ...initialState(),
    manufacturers: ['', 'Amazon AWS', 'Moore Threads (Tencent)'],
    explorerMode: 'vendor',
    precision: 'fp8',
    segment: 'all',
    metric: 'bandwidth',
    includeUncertain: false,
    dateRange: [null, 2024],
    selectedChipIds: ['nvidia-h200-sxm', 'nvidia-h100-sxm5-80gb'],
  };
  const url = new URL(shareUrl('https://example.org/course/dashboard/?demo=1#comparison', original));
  assert.equal(url.pathname, '/course/dashboard/');
  assert.equal(url.hash, '#comparison');
  assert.equal(url.searchParams.has('demo'), false);
  assert.deepEqual(readSharedState(url.search, data), original);
  for (const manufacturers of [null, []]) {
    const emptyOrAll = { ...initialState(), manufacturers };
    const link = new URL(shareUrl('https://example.org/#prices', emptyOrAll));
    assert.equal(link.hash, '#prices');
    assert.deepEqual(readSharedState(link.search, data), emptyOrAll);
  }
});

test('invalid URL values fall back without dropping valid filters or selection', async () => {
  const data = await snapshot();
  assert.equal(dashboardView('#old-view'), 'hardware');
  assert.equal(readSharedState('?demo=1', data), null);
  assert.equal(readSharedState('?ramView=2&demo=1', data), null);
  const query = '?ramView=1&metric=capacity&precision=constructor&group=old&segment=legacy&' +
    'from=2025&through=2022&screen=invalid&vendor=removed&chip=retired&chip=nvidia-b200&chip=nvidia-b200';
  assert.deepEqual(readSharedState(query, data), {
    ...initialState(), metric: 'capacity', selectedChipIds: ['nvidia-b200'],
  });
  assert.deepEqual(readSharedState('?ramView=1&from=0001&through=2024&vendor=removed&vendor=NVIDIA', data), {
    ...initialState(), dateRange: [null, 2024], manufacturers: ['NVIDIA'],
  });
});
