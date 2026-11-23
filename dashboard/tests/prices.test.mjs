import assert from 'node:assert/strict';
import test from 'node:test';
import { pricePercent, priceSeries } from '../views/prices.mjs';
import { snapshot } from './snapshot.mjs';

const data = await snapshot();
const { months, series } = priceSeries(data.prices);
const find = (segment, month) => series.find(s => s.segment === segment).rows.find(r => r.month === month);

test('all 50 frozen price observations are separated, chronological and preserved exactly', () => {
  assert.equal(months.length, 25);
  assert.equal(months[0], '2024-10');
  assert.equal(months.at(-1), '2026-10');
  assert.deepEqual(series.map(s => s.segment), ['ddr4', 'ddr5']);
  assert.equal(series.flatMap(s => s.rows).length, 50);
  for (const s of series) {
    assert.equal(s.rows.length, 25);
    assert.ok(s.rows.every(r => r.segment === s.segment));
    assert.deepEqual(s.rows.map(r => r.month), months);
    s.rows.forEach(row => assert.strictEqual(row, data.prices.find(r => r.segment === row.segment && r.month === row.month)));
  }
});

test('October 2026 DDR4 and DDR5 match the published audit', () => {
  assert.equal(pricePercent(find('ddr5', '2026-10').median_yoy_pct), '+322.79%');
  assert.equal(find('ddr5', '2026-10').pairs, 61);
  assert.equal(pricePercent(find('ddr4', '2026-10').median_yoy_pct), '+106.66%');
  assert.equal(find('ddr4', '2026-10').pairs, 27);
});

test('April 2025 DDR4 remains a flagged observation with its exact denominator', () => {
  const row = find('ddr4', '2025-04');
  assert.equal(pricePercent(row.median_yoy_pct), '-20.85%');
  assert.equal(row.pairs, 16);
  assert.equal(row.low_n_flag, true);
  assert.ok(data.prices.every(r => r.low_n_flag === (r.pairs < 20)));
});

test('first positive published YoY months are derived from the series', () => {
  assert.deepEqual(series.map(s => { const r = s.rows.find(r => r.median_yoy_pct > 0); return [r.month, r.median_yoy_pct]; }), [['2025-07', 13.70], ['2025-09', 6.14]]);
});

test('missing calendar months become explicit gaps separately for each generation', () => {
  const missing = priceSeries(data.prices.filter(r => !(r.segment === 'ddr4' && r.month === '2025-04') && r.month !== '2025-06'));
  assert.equal(missing.months.length, 25);
  assert.equal(missing.series[0].rows.find(r => r.month === '2025-04').median_yoy_pct, null);
  assert.strictEqual(missing.series[1].rows.find(r => r.month === '2025-04'), find('ddr5', '2025-04'));
  assert.ok(missing.series.every(s => s.rows.find(r => r.month === '2025-06').median_yoy_pct === null));
});

test('input order does not affect chronology and empty data is safe', () => {
  assert.deepEqual(priceSeries([...data.prices].reverse()), { months, series });
  assert.deepEqual(priceSeries([]), { months: [], series: [{ segment: 'ddr4', rows: [] }, { segment: 'ddr5', rows: [] }] });
  assert.equal(pricePercent(null), 'Unavailable');
  assert.equal(pricePercent(0), '0.00%');
});
