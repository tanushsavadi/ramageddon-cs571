import { inYearRange, matchesHardware, PRECISIONS } from '../state.mjs';
import { fitLogTrend, pairedRows } from '../trends.mjs';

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
  for (const chip of accelerators) {
    if (!matchesHardware(chip, state)) continue;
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
  return { points, counts, fit, fitCount: fitRows.length, vendors: new Set(points.map(({ chip }) => chip.manufacturer)).size };
}

function excludedForMetric(chip, metric) {
  return ((metric === 'ratio' || metric === 'bandwidth') && chip.exclude_bandwidth) ||
    (metric === 'capacity' && ['on_chip_sram', 'no_off_chip_memory'].includes(chip.spec_flag));
}

export function hiddenReason(chip, state) {
  if (!chip.releaseDate) return 'Release date unavailable';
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
