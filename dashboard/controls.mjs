import { initialState, METRICS, PRECISIONS, SEGMENTS } from './state.mjs';

export function mountControls(container, { d3, data, actions }) {
  container.className = 'controls';
  container.innerHTML = `
    <div class="control-row">
      <div class="field precision-field">
        <span id="precision-label" class="field-label">Numerical precision</span>
        <div class="precision-options" role="group" aria-labelledby="precision-label"></div>
      </div>
      <label class="field precision-select">Numerical precision <select data-control="precision"></select></label>
      <label class="field metric-field">Plot metric <select data-control="metric"></select></label>
    </div>
    <details class="sample-filters">
      <summary>Hardware sample filters <span class="sample-filter-count"></span></summary>
      <div class="filter-row">
        <details class="vendor-filter">
          <summary>Manufacturers <span></span></summary>
          <div class="vendor-menu">
            <div class="vendor-actions">
              <button type="button" class="quiet-button" data-vendors="all">Select all</button>
              <button type="button" class="quiet-button" data-vendors="none">Clear all</button>
            </div>
            <div class="vendor-options"></div>
          </div>
        </details>
        <label class="field segment-field">Chip segment <select data-control="segment" aria-describedby="segment-note"></select></label>
        <fieldset class="year-range">
          <legend>Release years</legend>
          <select data-control="start" aria-label="From release year"></select>
          <span aria-hidden="true">–</span>
          <select data-control="end" aria-label="Through release year"></select>
        </fieldset>
        <label class="check-field"><input type="checkbox" data-control="uncertain" aria-describedby="screening-note"> Include screened rows</label>
        <button type="button" class="quiet-button reset" data-control="reset">Reset filters</button>
      </div>
      <details class="note filter-notes">
        <summary>Filter and precision notes</summary>
        <p id="segment-note">Segments use chip names and a documented Radeon exception. Datacenter / other includes unclassified devices.</p>
        <p id="screening-note">The screen flags unusual FP8-to-FP16 rates for review. Unchecking excludes entire variants, including from memory views.</p>
        <p>FP numbers indicate bits per floating-point value. BF16 is another 16-bit format. Dense peaks assume all values are used, without a throughput boost for skipping zeros.</p>
      </details>
    </details>
  `;

  const root = d3.select(container);
  const defaultSegment = initialState().segment;
  const manufacturers = [...new Set(data.accelerators.map(chip => chip.manufacturer ?? ''))]
    .sort((a, b) => (a || 'Unknown').localeCompare(b || 'Unknown'));
  const years = data.accelerators.map(chip => chip.releaseDate?.getUTCFullYear()).filter(Number.isFinite);
  const yearOptions = d3.range(d3.min(years), d3.max(years) + 1).map(String);
  const control = key => root.select(`[data-control="${key}"]`);
  const fill = (key, options) => control(key).selectAll('option').data(options).join('option')
    .attr('value', option => option[0]).text(option => option[1]);

  const precision = root.select('.precision-options').selectAll('button').data(Object.entries(PRECISIONS))
    .join('button').attr('type', 'button').text(([, value]) => value.label)
    .on('click', (_, [value]) => actions.setHardware({ precision: value }));

  fill('precision', Object.entries(PRECISIONS).map(([key, value]) => [
    key, key === 'lowest' ? 'Fastest float per chip' : value.label,
  ]));
  fill('metric', Object.entries(METRICS).map(([key, value]) => [key, value.label]));
  fill('segment', [['all', 'All segments'], ...Object.entries(SEGMENTS)]);
  for (const key of ['precision', 'metric', 'segment']) {
    control(key).on('change', event => actions.setHardware({ [key]: event.target.value }));
  }

  let state;
  const vendors = root.select('.vendor-options').selectAll('label').data(manufacturers)
    .join('label').attr('class', 'check-field');
  vendors.append('input').attr('type', 'checkbox').on('change', (event, manufacturer) => {
    const selected = new Set(state.manufacturers ?? manufacturers);
    if (event.target.checked) selected.add(manufacturer);
    else selected.delete(manufacturer);
    actions.setHardware({ manufacturers: selected.size === manufacturers.length ? null : [...selected] });
  });
  vendors.append('span').text(name => name || 'Unknown manufacturer');
  root.select('[data-vendors="all"]').on('click', () => actions.setHardware({ manufacturers: null }));
  root.select('[data-vendors="none"]').on('click', () => actions.setHardware({ manufacturers: [] }));
  for (const [index, key] of ['start', 'end'].entries()) {
    fill(key, [['', key === 'start' ? 'Earliest' : 'Latest'], ...yearOptions.map(year => [year, year])]);
    control(key).on('change', event => {
      const next = [...state.dateRange];
      next[index] = event.target.value ? Number(event.target.value) : null;
      if (next[0] !== null && next[1] !== null && next[0] > next[1]) next[1 - index] = next[index];
      actions.setHardware({ dateRange: next });
    });
  }
  control('uncertain').on('change', event => actions.setHardware({ includeUncertain: event.target.checked }));
  control('reset').on('click', actions.resetFilters);

  return next => {
    state = next;
    precision.attr('aria-pressed', ([key]) => next.precision === key);
    control('precision').property('value', next.precision);
    control('metric').property('value', next.metric);
    control('segment').property('value', next.segment);
    control('start').property('value', next.dateRange[0] ?? '');
    control('end').property('value', next.dateRange[1] ?? '');
    control('uncertain').property('checked', next.includeUncertain);
    const changedFilters = [
      next.manufacturers !== null, next.segment !== defaultSegment,
      next.dateRange.some(year => year !== null), !next.includeUncertain,
    ].filter(Boolean).length;
    root.select('.sample-filter-count').text(changedFilters ? `· ${changedFilters} changed` : '');
    vendors.select('input').property('checked', name => next.manufacturers === null || next.manufacturers.includes(name));
    root.select('.vendor-filter summary span').text(next.manufacturers === null ? 'All' : next.manufacturers.length);
  };
}
