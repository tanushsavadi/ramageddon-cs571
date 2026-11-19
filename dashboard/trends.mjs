import { inYearRange, matchesHardware, PRECISIONS } from './state.mjs';

function roundHalfEven(value, digits) {
  // An exact halfway value is an odd multiple of 1 / 2^(digits + 1).
  if (value * 2 ** (digits + 1) % 2 !== 1) return Number(value.toFixed(digits));
  const scale = 10 ** digits;
  const lower = Math.floor(value * scale);
  return (lower + lower % 2) / scale;
}

export function pairedRows(accelerators, state, precision) {
  const key = PRECISIONS[precision].compute;
  const eligible = accelerators.filter(chip =>
    matchesHardware(chip, state) && inYearRange(chip, state.dateRange) &&
    Number.isFinite(chip.release_year) && !chip.exclude_bandwidth && chip.bandwidth_tbps > 0 && chip[key] > 0
  ).sort((a, b) => a.release_date.localeCompare(b.release_date));
  const seen = new Set();
  return eligible.filter(chip => {
    // The D1 audit keeps the earliest rounded specification for each manufacturer.
    const signature = JSON.stringify([
      chip.manufacturer, roundHalfEven(chip.bandwidth_tbps, 2), roundHalfEven(chip[key], 0),
    ]);
    if (seen.has(signature)) return false;
    seen.add(signature);
    return true;
  });
}

export function fitLogTrend(rows, valueOf) {
  const points = rows.map(row => [row.release_year, Math.log10(valueOf(row))]);
  const n = points.length;
  if (n < 3 || points.some(([x, y]) => !Number.isFinite(x) || !Number.isFinite(y))) return null;

  const mean = values => values.reduce((sum, value) => sum + value, 0) / n;
  const xMean = mean(points.map(([x]) => x));
  const yMean = mean(points.map(([, y]) => y));
  const sxx = points.reduce((sum, [x]) => sum + (x - xMean) ** 2, 0);
  if (sxx === 0) return null;
  const slope = points.reduce((sum, [x, y]) => sum + (x - xMean) * (y - yMean), 0) / sxx;
  const predict = x => yMean + slope * (x - xMean);
  const sigma = Math.sqrt(points.reduce((sum, [x, y]) => sum + (y - predict(x)) ** 2, 0) / (n - 2));
  const slopeHalf = 1.96 * sigma / Math.sqrt(sxx);

  return {
    n,
    span: [Math.min(...points.map(([x]) => x)), Math.max(...points.map(([x]) => x))],
    growth: 10 ** (2 * slope),
    interval: [10 ** (2 * (slope - slopeHalf)), 10 ** (2 * (slope + slopeHalf))],
    meanAt(x) {
      const estimate = predict(x);
      const half = 1.96 * sigma * Math.sqrt(1 / n + (x - xMean) ** 2 / sxx);
      return { estimate: 10 ** estimate, low: 10 ** (estimate - half), high: 10 ** (estimate + half) };
    },
  };
}
