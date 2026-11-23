import { PRECISIONS } from '../state.mjs';

// Pure helpers for the chip comparison (T1). No DOM access so Node tests can import them.

export const MEASURES = Object.freeze([
  { key: 'ratio', label: 'Compute per byte', unit: 'FLOP/byte', precisionDependent: true },
  { key: 'compute', label: 'Peak compute', unit: 'TFLOP/s', precisionDependent: true },
  { key: 'bandwidth', label: 'Off-chip bandwidth', unit: 'TB/s', precisionDependent: false },
  { key: 'capacity', label: 'Off-chip capacity', unit: 'GB', precisionDependent: false },
]);

// Official NVIDIA table fields by dashboard precision. FP32 has no official field in our table.
const OFFICIAL_FIELDS = Object.freeze({
  tensor16: { compute: 'fp16_bf16_dense_tflops', ratio: 'fpb_fp16_dense' },
  fp8: { compute: 'fp8_dense_tflops', ratio: 'fpb_fp8_dense' },
  fp4: { compute: 'fp4_dense_tflops', ratio: 'fpb_fp4_dense' },
});
const OFFICIAL_FORMAT_FIELDS = Object.freeze({ 'FP16/BF16': 'tensor16', FP8: 'fp8', FP4: 'fp4' });

const WITHHELD_PATTERNS = Object.freeze({ tensor16: /tensor16|FP16|BF16/i, fp8: /FP8/i, fp4: /FP4/i, fp32: /FP32/i });
const noteMentions = (chip, pattern) => Boolean(chip.spec_revision_note) && pattern.test(chip.spec_revision_note);
const positive = value => Number.isFinite(value) && value > 0;
const ok = (value, extra = {}) => ({ value, status: 'ok', reason: null, ...extra });
const unavailable = (status, reason) => ({ value: null, status, reason });

export const SOURCE_LABELS = Object.freeze({
  epoch: 'Epoch snapshot (frozen 2026-11-04, r2)',
  official: 'Official NVIDIA specification (audited)',
  none: 'No official cross-check in our table',
});

// Off-chip bandwidth with an explicit state. Never treats on-chip SRAM as comparable.
export function bandwidthCell(chip) {
  if (chip.spec_flag === 'on_chip_sram') {
    return unavailable('excluded', 'On-chip SRAM bandwidth is not comparable with off-chip memory bandwidth.');
  }
  if (chip.spec_flag === 'no_off_chip_memory') {
    return unavailable('excluded', 'No off-chip memory. The reported fabric figure is not DRAM/HBM bandwidth.');
  }
  if (chip.exclude_bandwidth) return unavailable('excluded', chip.bandwidth_note ?? 'Off-chip bandwidth excluded.');
  if (!positive(chip.bandwidth_tbps)) {
    return noteMentions(chip, /bandwidth/i)
      ? unavailable('withheld', `Withheld in the r2 hardware revision. ${chip.spec_revision_note}`)
      : unavailable('missing', 'No off-chip bandwidth in the snapshot.');
  }
  return ok(chip.bandwidth_tbps);
}

export function capacityCell(chip) {
  if (chip.spec_flag === 'on_chip_sram') {
    return unavailable('excluded', 'Only on-chip SRAM is reported. There is no applicable off-chip capacity.');
  }
  if (chip.spec_flag === 'no_off_chip_memory') return unavailable('excluded', 'No off-chip memory is reported.');
  if (!positive(chip.memory_gb)) {
    return noteMentions(chip, /capacity/i)
      ? unavailable('withheld', `Withheld in the r2 hardware revision. ${chip.spec_revision_note}`)
      : unavailable('missing', 'No off-chip capacity in the snapshot.');
  }
  return ok(chip.memory_gb);
}

export function computeCell(chip, precision) {
  const spec = PRECISIONS[precision];
  const value = chip[spec.compute];
  if (!positive(value)) {
    const withheld = noteMentions(chip, /withh/i) && noteMentions(chip, WITHHELD_PATTERNS[precision] ?? /$^/);
    return withheld
      ? unavailable('withheld', `Withheld in the r2 hardware revision. ${chip.spec_revision_note}`)
      : unavailable('missing', `No reported ${spec.label} peak.`);
  }
  return ok(value, precision === 'lowest' ? { format: chip.lowest_float_format } : {});
}

export function ratioCell(chip, precision) {
  const bandwidth = bandwidthCell(chip);
  const compute = computeCell(chip, precision);
  if (bandwidth.status !== 'ok') return { ...bandwidth, reason: `No ratio: ${lower(bandwidth.reason)}` };
  if (compute.status !== 'ok') return { ...compute, reason: `No ratio: ${lower(compute.reason)}` };
  const stored = chip[PRECISIONS[precision].ratio];
  const value = positive(stored) ? stored : compute.value / bandwidth.value;
  return ok(value, compute.format ? { format: compute.format } : {});
}

const lower = text => text.charAt(0).toLowerCase() + text.slice(1);

// Official configurations for a chip. Rubin's HGX NVL8 row has no Epoch key, so attach it by chip name
// when the same chip already has an exact official match.
export function officialConfigs(chip, official = []) {
  const exact = chip.official_configs ?? [];
  if (!exact.length) return [];
  const names = new Set(exact.map(config => config.chip));
  const extra = official.filter(config => !config.epoch_hardware_name && names.has(config.chip) &&
    !exact.some(known => known.spec_id === config.spec_id));
  return [...exact, ...extra];
}

export function officialValues(config, precision) {
  let key = precision;
  let format = null;
  if (precision === 'lowest') {
    format = config.lowest_float_format;
    key = OFFICIAL_FORMAT_FIELDS[format];
  }
  const bandwidth = positive(config.bandwidth_tbps)
    ? ok(config.bandwidth_tbps)
    : unavailable('missing', 'The official page lists no memory bandwidth.');
  const capacity = positive(config.memory_gb) ? ok(config.memory_gb) : unavailable('missing', 'No official capacity.');
  const fields = OFFICIAL_FIELDS[key];
  if (!fields) {
    const reason = precision === 'fp32' ? 'Our official table has no FP32 field.' : 'No official value at this precision.';
    return { bandwidth, capacity, compute: unavailable('missing', reason), ratio: unavailable('missing', reason) };
  }
  const computeValue = config[fields.compute];
  const compute = positive(computeValue)
    ? ok(computeValue, format ? { format } : {})
    : unavailable('missing', 'No official dense peak at this precision.');
  const ratioValue = precision === 'lowest' ? config.fpb_lowest_float_dense : config[fields.ratio];
  let ratio;
  if (positive(ratioValue)) ratio = ok(ratioValue, format ? { format } : {});
  else if (bandwidth.status !== 'ok') ratio = unavailable('missing', 'No official ratio: the page lists no bandwidth.');
  else ratio = unavailable('missing', 'No official ratio at this precision.');
  return { bandwidth, capacity, compute, ratio };
}

// One row per shortlisted chip, in shortlist order. Unknown IDs are dropped.
export function comparisonRows(ids, data, precision) {
  return ids.map(id => data.chipsById.get(id)).filter(Boolean).map(chip => {
    const configs = officialConfigs(chip, data.official).map(config => ({
      config,
      label: config.configuration,
      values: officialValues(config, precision),
    }));
    return {
      id: chip.chip_id,
      chip,
      screened: Boolean(chip.uncertain_compute),
      source: configs.length ? 'official' : 'none',
      epoch: {
        ratio: ratioCell(chip, precision),
        compute: computeCell(chip, precision),
        bandwidth: bandwidthCell(chip),
        capacity: capacityCell(chip),
      },
      configs,
    };
  });
}

// Log domain for one measure over the shortlist. Precision-dependent measures use every precision, so
// positions stay put when the hardware precision changes and only move when the shortlist changes.
export function shortlistDomain(ids, data, measure) {
  const precisions = MEASURES.find(m => m.key === measure).precisionDependent ? Object.keys(PRECISIONS) : ['tensor16'];
  const values = [];
  for (const precision of precisions) {
    for (const row of comparisonRows(ids, data, precision)) {
      const extent = rowExtent(row, measure);
      if (extent) values.push(...extent);
    }
  }
  if (!values.length) return null;
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  return [niceStep(lo / 1.2, Math.floor), niceStep(hi * 1.2, Math.ceil)];
}

// Round to the 1–2–5 sequence in the given direction.
export function niceStep(value, round) {
  const decade = 10 ** Math.floor(Math.log10(value));
  const steps = [1, 2, 5, 10];
  const scaled = value / decade;
  const pick = round === Math.floor
    ? Math.max(...steps.filter(step => step <= scaled + 1e-9))
    : Math.min(...steps.filter(step => step >= scaled - 1e-9));
  return Number((pick * decade).toPrecision(6));
}

// The range of a measure for one row across Epoch and official values.
export function rowExtent(row, measure) {
  const values = [row.epoch[measure], ...row.configs.map(c => c.values[measure])]
    .filter(cell => cell.status === 'ok').map(cell => cell.value);
  return values.length ? [Math.min(...values), Math.max(...values)] : null;
}

// Pairs of chips whose FLOP/byte order depends on which source or configuration is used. Two chips swap
// when their ranges across Epoch and official values overlap and at least one has more than one value.
export function configurationSwaps(rows) {
  const ranged = rows.map(row => ({ row, extent: rowExtent(row, 'ratio') })).filter(item => item.extent);
  const swaps = [];
  for (let i = 0; i < ranged.length; i += 1) {
    for (let j = i + 1; j < ranged.length; j += 1) {
      const [a, b] = [ranged[i].extent, ranged[j].extent];
      const overlap = a[0] <= b[1] && b[0] <= a[1];
      if (overlap && (a[0] !== a[1] || b[0] !== b[1])) swaps.push([ranged[i].row, ranged[j].row]);
    }
  }
  return swaps;
}

// Shortlist order by Epoch FLOP/byte (highest first) plus the rows without a ratio.
export function ratioRanking(rows) {
  const ranked = rows.filter(row => row.epoch.ratio.status === 'ok')
    .sort((a, b) => b.epoch.ratio.value - a.epoch.ratio.value);
  return { ranked, unavailable: rows.filter(row => row.epoch.ratio.status !== 'ok') };
}
