// Pure helpers for the model-weight estimator (T4). Storage format is independent of compute precision.

export const STORAGE_FORMATS = Object.freeze({
  fp16: { label: 'FP16 / BF16', short: '16-bit', bytes: 2 },
  fp8: { label: 'FP8', short: '8-bit', bytes: 1 },
  int4: { label: 'Packed 4-bit', short: '4-bit', bytes: 0.5 },
});

export const DEFAULT_MODEL = 'DeepSeek-V3';
export const DEFAULT_STORAGE = 'fp16';

const positive = value => Number.isFinite(value) && value > 0;

// Decimal GB of weights: parameters × bytes per parameter / 1e9. Null when the count is unknown.
export function weightsGB(model, storage) {
  const format = STORAGE_FORMATS[storage];
  if (!model || !format || !positive(model.parameters)) return null;
  return model.parameters * format.bytes / 1e9;
}

// Off-chip capacity that can hold weights. Groq (on-chip SRAM), Dojo (no off-chip memory) and blank or
// withheld capacities give an explicit unavailable state instead of a number.
export function applicableCapacity(chip) {
  if (chip.spec_flag === 'on_chip_sram') {
    return { capacity: null, reason: 'Only on-chip SRAM (0.23 GB) is reported, so there is no applicable off-chip capacity.' };
  }
  if (chip.spec_flag === 'no_off_chip_memory') return { capacity: null, reason: 'No off-chip memory is reported.' };
  if (!positive(chip.memory_gb)) {
    return {
      capacity: null,
      reason: /capacity/i.test(chip.spec_revision_note ?? '')
        ? 'Capacity withheld in the r2 hardware revision.'
        : 'No off-chip capacity in the snapshot.',
    };
  }
  return { capacity: chip.memory_gb, reason: null };
}

// Minimum chips to hold the weights. Rounds away floating-point noise before the ceiling so an exact
// multiple (for example 160 GB on 80 GB chips) gives 2, not 3.
export function chipsNeeded(weightGB, capacity) {
  if (!positive(weightGB) || !positive(capacity)) return null;
  const quotient = weightGB / capacity;
  const nearest = Math.round(quotient);
  const tolerance = Number.EPSILON * nearest;
  return Math.max(1, Math.abs(quotient - nearest) <= tolerance ? nearest : Math.ceil(quotient));
}

// Estimator rows: one per shortlisted chip plus its official configurations with a capacity.
export function weightRows(model, storage, rows) {
  const weight = weightsGB(model, storage);
  const out = [];
  for (const row of rows) {
    const { capacity, reason } = applicableCapacity(row.chip);
    out.push({
      id: row.id,
      label: row.chip.name,
      kind: 'epoch',
      capacity,
      count: chipsNeeded(weight, capacity),
      reason: weight === null ? 'Parameter count unavailable for this model.' : reason,
      note: row.chip.chip_id === 'nvidia-tesla-k80' ? '12 GB per GPU. The K80 board carries two GPUs.' : null,
      confirmedBy: (row.configs ?? []).filter(({ config }) => capacity !== null && config.memory_gb === capacity)
        .map(({ config }) => config.configuration),
    });
    for (const { config } of row.configs ?? []) {
      if (!positive(config.memory_gb) || config.memory_gb === row.chip.memory_gb) continue;
      out.push({
        id: `${row.id}:${config.spec_id}`,
        label: `${row.chip.name} · ${config.configuration}`,
        kind: 'official',
        capacity: config.memory_gb,
        count: chipsNeeded(weight, config.memory_gb),
        reason: weight === null ? 'Parameter count unavailable for this model.' : null,
        note: config.spec_id === 'rubin_hgx'
          ? 'Per-GPU table. The same page\'s 8-GPU system row implies 250 GB per GPU.'
          : 'Official per-GPU capacity for this configuration.',
        confirmedBy: [],
      });
    }
  }
  return out;
}

// Models that can be looked up: unique names, newest first. Models without parameters are kept so the
// unavailable state is reachable.
export function modelChoices(models) {
  return [...models].sort((a, b) =>
    (b.publication_date ?? '').localeCompare(a.publication_date ?? '') || a.model.localeCompare(b.model));
}

// Case-insensitive exact match first, then a unique prefix or substring match.
export function findModel(modelsByName, query) {
  const text = (query ?? '').trim();
  if (!text) return null;
  if (modelsByName.has(text)) return modelsByName.get(text);
  const needle = text.toLowerCase();
  const all = [...modelsByName.values()];
  const exact = all.find(model => model.model.toLowerCase() === needle);
  if (exact) return exact;
  const prefix = all.filter(model => model.model.toLowerCase().startsWith(needle));
  if (prefix.length === 1) return prefix[0];
  const contains = all.filter(model => model.model.toLowerCase().includes(needle));
  return contains.length === 1 ? contains[0] : null;
}
