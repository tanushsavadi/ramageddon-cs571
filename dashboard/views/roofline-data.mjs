import { PRECISIONS } from '../state.mjs';

export const ROOFLINE_PRECISIONS = Object.keys(PRECISIONS).filter(key => key !== 'lowest');

export function rooflineSpec(chip, precision, includeUncertain) {
  if (!ROOFLINE_PRECISIONS.includes(precision)) return { reason: 'Choose a fixed arithmetic precision.' };
  if (!includeUncertain && chip.uncertain_compute) return { reason: 'Screened chip hidden by the hardware filters.' };
  if (chip.exclude_bandwidth) return { reason: chip.bandwidth_note ?? 'Off-chip bandwidth excluded.' };
  const bandwidth = chip.bandwidth_tbps;
  if (!(Number.isFinite(bandwidth) && bandwidth > 0)) return { reason: 'No off-chip bandwidth in the snapshot.' };
  const peak = chip[PRECISIONS[precision].compute];
  if (!(Number.isFinite(peak) && peak > 0)) return { reason: 'No reported compute peak at this precision.' };
  return { bandwidth, peak, ridge: peak / bandwidth };
}

export function rooflineAt({ peak, bandwidth, ridge }, intensity) {
  const ceiling = Math.min(peak, bandwidth * intensity);
  const limit = intensity === ridge ? 'At the ridge' : intensity < ridge ? 'Bandwidth-limited' : 'Compute-limited';
  return { ceiling, limit };
}
