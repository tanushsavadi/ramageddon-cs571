import { inYearRange, matchesHardware, PRECISIONS } from '../state.mjs';
import { fitLogTrend, pairedRows } from '../trends.mjs';

export const BANDWIDTH_EXAMPLE_IDS = Object.freeze(['nvidia-h100-sxm5-80gb', 'nvidia-h200-sxm']);

export function metricValue(chip, metric, precision) {
  if (excludedForMetric(chip, metric)) return null;
  const fields = PRECISIONS[precision];
  if (metric === 'ratio') return chip[fields.ratio];
  if (metric === 'bandwidth') return chip.bandwidth_tbps;
  if (metric === 'capacity') return chip.memory_gb;
  return chip[fields.compute];
}

export function explorerSample(accelerators, state) {
  const points = [];
  const counts = { candidates: 0, undated: 0, excluded: 0, missing: 0 };
  const beforeScreen = { ...state, includeUncertain: true };
  let screenedOmitted = 0;
  for (const chip of accelerators) {
    if (!matchesHardware(chip, beforeScreen)) continue;
    if (!state.includeUncertain && chip.uncertain_compute) {
      if (inYearRange(chip, state.dateRange)) screenedOmitted++;
      continue;
    }
    if (!chip.releaseDate) {
      counts.undated++;
      continue;
    }
    if (!inYearRange(chip, state.dateRange)) continue;
    counts.candidates++;
    if (excludedForMetric(chip, state.metric)) {
      counts.excluded++;
      continue;
    }
    const value = metricValue(chip, state.metric, state.precision);
    if (value > 0) points.push({ chip, value });
    else counts.missing++;
  }
  points.sort((a, b) => a.chip.release_date.localeCompare(b.chip.release_date) || a.chip.name.localeCompare(b.chip.name));
  const fitRows = state.metric === 'ratio' ? pairedRows(accelerators, state, state.precision) : [];
  const fit = fitLogTrend(fitRows, chip => metricValue(chip, state.metric, state.precision));
  return { points, counts, fit, fitCount: fitRows.length, screenedOmitted };
}

function median(sortedValues) {
  const middle = Math.floor(sortedValues.length / 2);
  return sortedValues.length % 2 ? sortedValues[middle] : (sortedValues[middle - 1] + sortedValues[middle]) / 2;
}

export function memorySummary(points) {
  const ranked = points.toSorted((a, b) => b.value - a.value || a.chip.name.localeCompare(b.chip.name));
  return {
    ranked,
    median: ranked.length ? median(ranked.map(({ value }) => value)) : null,
  };
}

export function manufacturerSpread(points) {
  const groups = new Map();
  for (const { chip, value } of points) {
    const name = chip.manufacturer ?? 'Unknown manufacturer';
    if (!groups.has(name)) groups.set(name, []);
    groups.get(name).push(value);
  }
  return Array.from(groups, ([name, values]) => {
    values.sort((a, b) => a - b);
    return { name, count: values.length, min: values[0], median: median(values), max: values.at(-1) };
  }).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

function excludedForMetric(chip, metric) {
  return ((metric === 'ratio' || metric === 'bandwidth') && chip.exclude_bandwidth) ||
    (metric === 'capacity' && ['on_chip_sram', 'no_off_chip_memory'].includes(chip.spec_flag));
}

export function hiddenReason(chip, state) {
  if (!chip.releaseDate) return 'Release date unavailable';
  if (chip.uncertain_compute && !state.includeUncertain &&
    matchesHardware(chip, { ...state, includeUncertain: true }) && inYearRange(chip, state.dateRange)) {
    return 'Screened row hidden by the current setting';
  }
  if (!matchesHardware(chip, state) || !inYearRange(chip, state.dateRange)) return 'Outside current filters';
  if (excludedForMetric(chip, state.metric)) return 'Memory spec excluded for this metric';
  if (!(metricValue(chip, state.metric, state.precision) > 0)) return 'Metric unavailable for this chip';
  return null;
}

export function domainValues(accelerators, metric) {
  // Domains include all dated, comparable values in the snapshot.
  // Keep quantitative position stable when precision or filters change.
  const values = [];
  for (const chip of accelerators) {
    if (!chip.releaseDate) continue;
    for (const precision of ['ratio', 'compute'].includes(metric) ? Object.keys(PRECISIONS) : ['tensor16']) {
      const value = metricValue(chip, metric, precision);
      if (value > 0) values.push(value);
    }
  }
  return values;
}
