export const FILES = Object.freeze({
  accelerators: '../data/processed/accelerators.csv',
  models: '../data/processed/models.csv',
  prices: '../data/processed/dram_matched_yoy.csv',
  officialRatios: '../data/processed/nvidia_official_ratios.csv',
  officialSpecs: '../data/manual/nvidia_official_specs.csv',
  specFlags: '../data/manual/spec_flags.csv',
});

const acceleratorNumbers = [
  'release_year', 'memory_gb', 'bandwidth_tbps', 'fp32_tflops', 'tensor16_tflops', 'fp8_tflops',
  'fp4_tflops', 'lowest_float_tflops', 'epoch_max_performance', 'int8_tops', 'fpb_fp32',
  'fpb_tensor16', 'fpb_fp8', 'fpb_fp4', 'fpb_lowest_float', 'transistors_millions', 'process_nm',
  'tdp_w', 'release_price_usd',
];
const modelNumbers = [
  'publication_year', 'parameters', 'training_compute_flop', 'hardware_quantity',
  'weights_gb_16bit', 'weights_gb_8bit', 'weights_gb_4bit',
];
const officialRatioNumbers = [
  'bandwidth_tbps', 'fpb_fp16_dense', 'fpb_fp8_dense', 'fpb_fp4_dense', 'fpb_lowest_float_dense',
];
const officialSpecNumbers = [
  'fp16_bf16_dense_tflops', 'fp8_dense_tflops', 'fp4_dense_tflops', 'bandwidth_tbps', 'memory_gb',
];

function typed(row, quantities) {
  const numbers = new Set(quantities);
  return Object.fromEntries(Object.entries(row).map(([key, raw]) => {
    const value = raw.trim();
    if (!value) return [key, null];
    if (!numbers.has(key)) return [key, value];
    const number = Number(value);
    return [key, Number.isFinite(number) ? number : null];
  }));
}

function uniqueIndex(rows, key) {
  const index = new Map();
  for (const row of rows) {
    const id = row[key];
    if (!id || index.has(id)) throw new Error(`Expected a unique ${key}: ${id}`);
    index.set(id, row);
  }
  return index;
}

export function normalizeData(raw) {
  const flags = uniqueIndex(raw.specFlags.map(row => typed(row, [])), 'hardware_name');
  const officialSpecs = uniqueIndex(raw.officialSpecs.map(row => typed(row, officialSpecNumbers)), 'spec_id');
  const official = raw.officialRatios.map(row => {
    const ratio = typed(row, officialRatioNumbers);
    const spec = officialSpecs.get(ratio.spec_id);
    if (!spec) throw new Error(`Missing official spec: ${ratio.spec_id}`);
    return { ...spec, ...ratio };
  });
  const officialByName = new Map();
  for (const spec of official) {
    if (!spec.epoch_hardware_name) continue;
    const list = officialByName.get(spec.epoch_hardware_name) ?? [];
    list.push(spec);
    officialByName.set(spec.epoch_hardware_name, list);
  }
  const accelerators = raw.accelerators.map(row => {
    const chip = typed(row, acceleratorNumbers);
    // Same non-NVIDIA screen as scripts/audit_growth.py. A flag is a reason to check a spec.
    const screenFromRates = chip.manufacturer !== 'NVIDIA' && chip.fp8_tflops > 0 &&
      chip.tensor16_tflops > 0 && Math.abs(chip.fp8_tflops / chip.tensor16_tflops - 2) >= 0.05;
    return {
      ...chip,
      releaseDate: chip.release_date ? new Date(`${chip.release_date}T00:00:00Z`) : null,
      exclude_bandwidth: chip.exclude_bandwidth === 'True',
      uncertain_compute: chip.uncertain_compute == null ? screenFromRates : chip.uncertain_compute === 'True',
      bandwidth_note: flags.get(chip.name)?.reason ?? null,
      official_configs: officialByName.get(chip.name) ?? [],
    };
  });
  const models = raw.models.map(row => typed(row, modelNumbers));
  const prices = raw.prices
    .filter(row => row.segment === 'ddr4' || row.segment === 'ddr5')
    .map(row => ({
      ...typed(row, ['median_yoy_pct', 'pairs']),
      low_n_flag: row.low_n_flag === 'True',
      monthDate: new Date(`${row.month}-01T00:00:00Z`),
    }))
    .sort((a, b) => a.month.localeCompare(b.month) || a.segment.localeCompare(b.segment));

  return {
    accelerators,
    chipsById: uniqueIndex(accelerators, 'chip_id'),
    models,
    modelsByName: uniqueIndex(models, 'model'),
    prices,
    official,
    officialByName,
  };
}

export async function loadData(d3) {
  const tables = await Promise.all(Object.entries(FILES).map(async ([key, path]) => [
    key, await d3.csv(new URL(path, import.meta.url).href),
  ]));
  return normalizeData(Object.fromEntries(tables));
}
