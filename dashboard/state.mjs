export const PRECISIONS = Object.freeze({
  fp32: { label: 'FP32', compute: 'fp32_tflops', ratio: 'fpb_fp32' },
  tensor16: { label: 'Dense FP16/BF16', compute: 'tensor16_tflops', ratio: 'fpb_tensor16' },
  fp8: { label: 'FP8', compute: 'fp8_tflops', ratio: 'fpb_fp8' },
  fp4: { label: 'FP4', compute: 'fp4_tflops', ratio: 'fpb_fp4' },
  lowest: { label: 'Fastest reported float per chip', compute: 'lowest_float_tflops', ratio: 'fpb_lowest_float' },
});

export const METRICS = Object.freeze({
  ratio: { label: 'Compute per byte', unit: 'FLOP/byte' },
  bandwidth: { label: 'Memory bandwidth', unit: 'TB/s' },
  capacity: { label: 'Memory capacity', unit: 'GB' },
  compute: { label: 'Peak compute', unit: 'TFLOP/s' },
});

export const SEGMENTS = Object.freeze({
  'datacenter/other': 'Datacenter / other',
  'consumer/workstation': 'Consumer / workstation',
});

export function initialState(demo = false) {
  return {
    explorerMode: 'time',
    precision: 'tensor16',
    metric: 'ratio',
    manufacturers: null,
    segment: 'datacenter/other',
    dateRange: [null, null],
    selectedChipIds: demo ? ['nvidia-h100-sxm5-80gb', 'nvidia-h200-sxm', 'nvidia-b200'] : [],
    includeUncertain: true,
  };
}

export function matchesHardware(chip, state) {
  const manufacturer = chip.manufacturer ?? '';
  return (state.manufacturers === null || state.manufacturers.includes(manufacturer)) &&
    (state.segment === 'all' || chip.segment === state.segment) &&
    (state.includeUncertain || !chip.uncertain_compute);
}

export function inYearRange(chip, [start, end]) {
  const year = chip.releaseDate?.getUTCFullYear();
  return Number.isFinite(year) && (start === null || year >= start) && (end === null || year <= end);
}

export function createStore(chipsById, demo = false) {
  let state = initialState(demo);
  const listeners = new Set();
  const setHardware = patch => {
    state = { ...state, ...patch };
    for (const listener of listeners) listener(state);
  };
  const actions = {
    setHardware,
    toggleChip(id) {
      if (!chipsById.has(id)) return;
      const ids = state.selectedChipIds;
      setHardware({ selectedChipIds: ids.includes(id) ? ids.filter(value => value !== id) : [...ids, id] });
    },
    clearSelection() {
      setHardware({ selectedChipIds: [] });
    },
    resetFilters() {
      setHardware({
        ...initialState(), selectedChipIds: state.selectedChipIds, explorerMode: state.explorerMode,
      });
    },
  };
  return {
    actions,
    getState: () => state,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
