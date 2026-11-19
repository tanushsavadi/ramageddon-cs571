import assert from 'node:assert/strict';
import test from 'node:test';
import { BANDWIDTH_EXAMPLE_IDS } from '../views/explorer-data.mjs';
import { rooflineAt, rooflineSpec } from '../views/roofline-data.mjs';
import { snapshot } from './snapshot.mjs';

test('default Rooflines use reported peaks and switch regimes at the expected intensities', async () => {
  const { chipsById } = await snapshot();
  const specs = BANDWIDTH_EXAMPLE_IDS.map(id => rooflineSpec(chipsById.get(id), 'tensor16', true));
  assert.deepEqual(specs.map(spec => spec.peak), [989.5, 989.5]);
  assert.deepEqual(specs.map(spec => spec.bandwidth), [3.35, 4.8]);
  assert.deepEqual(specs.map(spec => spec.ridge.toFixed(1)), ['295.4', '206.1']);
  const bandwidth = 'Bandwidth-limited';
  const compute = 'Compute-limited';
  for (const [intensity, expected] of [
    [100, [[335, bandwidth], [480, bandwidth]]],
    [250, [[837.5, bandwidth], [989.5, compute]]],
    [1000, [[989.5, compute], [989.5, compute]]],
  ]) {
    assert.deepEqual(specs.map(spec => Object.values(rooflineAt(spec, intensity))), expected);
  }
  for (const spec of specs) {
    const point = rooflineAt(spec, spec.ridge);
    assert.ok(Math.abs(point.ceiling - spec.peak) < 1e-8);
    assert.equal(point.limit, 'At the ridge');
  }
});

test('Rooflines distinguish missing, excluded, screened and mixed-format specifications', async () => {
  const { chipsById } = await snapshot();
  const spec = (id, precision = 'tensor16', include = true) => rooflineSpec(chipsById.get(id), precision, include);
  assert.match(spec('amd-radeon-instinct-mi308x').reason, /No off-chip bandwidth/);
  assert.equal(spec('amazon-trainium3').bandwidth, 4.9);
  assert.deepEqual(
    ['meta-mtia-v1-mtia-100', 'meta-mtia-v2-mtia-200'].map(id => rooflineAt(spec(id), 250).ceiling),
    [44, 51.2],
  );
  assert.match(spec('groqchip-lpu-v1').reason, /SRAM/);
  assert.match(spec('intel-habana-gaudi2', 'tensor16', false).reason, /Screened chip/);
  assert.equal(spec('intel-habana-gaudi2').bandwidth, 2.45);
  const [h100] = BANDWIDTH_EXAMPLE_IDS;
  assert.match(spec(h100, 'fp4').reason, /No reported compute peak/);
  assert.match(spec(h100, 'lowest').reason, /fixed arithmetic precision/);
  assert.equal(spec(h100, 'fp8').peak, 1979);
});
