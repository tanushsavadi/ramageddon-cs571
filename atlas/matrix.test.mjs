import assert from 'node:assert/strict';
import test from 'node:test';
import { initialState } from '../dashboard/state.mjs';
import { snapshot } from '../dashboard/tests/snapshot.mjs';
import { MATRIX_COLUMNS, matrixCell, screenedMatrixOmissions } from './matrix.mjs';

const data = await snapshot();

test('withheld and missing values keep their own statuses on screened variants', () => {
  const chip = data.chipsById.get('google-tpu-v8i');
  assert.deepEqual(MATRIX_COLUMNS.map(precision => matrixCell(chip, precision).kind),
    ['missing', 'withheld', 'withheld', 'screened']);
  const withheld = matrixCell(chip, 'fp8');
  assert.equal(withheld.value, null);
  assert.match(withheld.reason, /does not establish those rates/);
  assert.equal(matrixCell(chip, 'fp4').value, 10_100);
  const reported = matrixCell(data.chipsById.get('nvidia-h100-sxm5-80gb'), 'tensor16');
  assert.equal(reported.kind, 'reported');
  assert.equal(reported.value, 989.5);
});

test('screened omissions tally only potential rows in the hardware cohort', () => {
  const state = {
    ...initialState(), manufacturers: ['Google'], dateRange: [2026, 2026],
  };
  assert.equal(screenedMatrixOmissions(data.accelerators, state), 0);
  assert.equal(screenedMatrixOmissions(data.accelerators, { ...state, includeUncertain: false }), 1);
  assert.equal(screenedMatrixOmissions(data.accelerators, { ...state, includeUncertain: false, dateRange: [2025, 2025] }), 0);
  assert.equal(screenedMatrixOmissions(data.accelerators, { ...state, includeUncertain: false, segment: 'consumer/workstation' }), 0);
});
