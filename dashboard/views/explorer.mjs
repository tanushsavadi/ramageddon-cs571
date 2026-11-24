import { METRICS, PRECISIONS } from '../state.mjs';
import { domainValues, explorerSample, hiddenReason, manufacturerSpread, memorySummary, metricValue } from './explorer-data.mjs';

const vendors = new Map([
  ['NVIDIA', '#0072b2'],
  ['Huawei', '#c34d00'],
  ['Google', '#007c61'],
  ['AMD', '#9d4083'],
  ['Cambricon', '#806000'],
  ['Other', '#596475'],
]);
const group = chip => vendors.has(chip.manufacturer) ? chip.manufacturer : 'Other';

const officialCompute = {
  tensor16: 'fp16_bf16_dense_tflops',
  fp8: 'fp8_dense_tflops',
  fp4: 'fp4_dense_tflops',
};

const metricCopy = {
  ratio: 'Peak compute divided by off-chip memory bandwidth. A higher ratio means a workload needs more arithmetic per byte to reach peak compute.',
  bandwidth: 'Peak transfer rate between the accelerator and its off-chip memory.',
  capacity: 'Amount of data that fits in the accelerator’s off-chip memory.',
  compute: 'Reported peak arithmetic throughput at the selected precision.',
};

const memoryMetrics = new Set(['bandwidth', 'capacity']);
const yearText = ([first, last]) => first === last ? String(first) : `${first}–${last}`;
const formatFactor = value => value >= 1e4 || (value > 0 && value < 0.01)
  ? value.toExponential(2) : value.toFixed(2);

const chartMargins = { top: 14, left: 67, right: 20, bottom: 49 };

function monthDate(decimalYear) {
  const year = Math.floor(decimalYear);
  return new Date(Date.UTC(year, Math.round((decimalYear - year) * 12), 1));
}

function officialStatus(chip, compute, precision, official) {
  if (!official && chip.uncertain_compute) return 'Screened · compute spec needs checking';
  if (!official) return chip.spec_revision_note ? 'Revised specification' : 'Epoch peak specification';
  const field = officialCompute[precision];
  const approxEqual = (a, b) => a > 0 && b > 0 && Math.abs(a / b - 1) < 0.01;
  const comparable = !chip.exclude_bandwidth && chip.bandwidth_tbps > 0 && official.bandwidth_tbps > 0;
  const sameBandwidth = comparable && approxEqual(chip.bandwidth_tbps, official.bandwidth_tbps);
  if (comparable && !sameBandwidth) return 'Bandwidth differs in the official configuration';
  if (sameBandwidth && approxEqual(compute, official[field])) return 'Compute and bandwidth match the official configuration';
  if (sameBandwidth) return 'Bandwidth matches the official configuration';
  return 'Official configuration recorded';
}

export function mount(container, { d3, data, actions }) {
  container.classList.add('explorer');
  container.innerHTML = `
    <div class="explorer-heading">
      <h2 id="explorer-title"></h2>
      <div class="explorer-meta">
        <p class="plot-count" role="status"></p>
      </div>
    </div>
    <div class="explorer-toolbar">
      <div class="explorer-modes" role="group" aria-label="Group observations">
        <button type="button" data-mode="time" aria-pressed="true">Over time</button>
        <button type="button" data-mode="vendor" aria-pressed="false">By manufacturer</button>
      </div>
    </div>
    <div class="explorer-grid">
      <div class="explorer-chart">
        <div class="plot-empty" hidden>
          <p>No chips match this metric and filter combination.</p>
          <button type="button" class="quiet-button" data-explorer-reset>Restore default filters</button>
        </div>
        <div class="time-view">
          <div class="fit-header" hidden>
            <p data-fit-summary></p>
            <p class="note" data-fit-interval></p>
          </div>
          <div class="plot-frame">
            <svg class="chart explorer-svg" role="group" aria-labelledby="explorer-title" aria-describedby="plot-instructions"></svg>
          </div>
          <button type="button" class="quiet-button inspect-picked-chip" hidden></button>
          <div class="plot-legends">
            <ul class="vendor-legend" aria-label="Manufacturers in the plot"></ul>
            <ul class="mark-legend" aria-label="Point and fit markings">
              <li data-screened-legend><span class="legend-dot screened"></span>Compute screened</li>
              <li data-selection-legend><span class="legend-dot selected"></span>Selected chip</li>
              <li data-fit-legend><span class="legend-trend"></span>Log-linear fit · 95% fitted mean band</li>
            </ul>
          </div>
          <p class="note" id="plot-instructions">Hover or focus to inspect. Click or tap to select. On the chart, use arrow keys to move and Enter to select.</p>
        </div>
        <section class="fp8-sensitivity" aria-labelledby="fp8-sensitivity-title" hidden>
          <h3 id="fp8-sensitivity-title">How screening affects the FP8 fit</h3>
          <p class="note">Fitted change per two years for the current manufacturers, segment and release years.</p>
          <dl>
            <div><dt>Screened records included</dt><dd data-fp8-fit="included"></dd></div>
            <div><dt>Screened records excluded</dt><dd data-fp8-fit="excluded"></dd></div>
          </dl>
        </section>
        <div class="vendor-view" hidden>
          <p class="note vendor-context"></p>
          <table class="spread-table">
            <caption class="explorer-sr-only">Metric ranges by manufacturer</caption>
            <thead><tr>
              <th scope="col">Vendor</th>
              <th scope="col">Chips</th>
              <th scope="col">Min–max <span class="spread-unit"></span><div class="spread-axis" aria-hidden="true"></div></th>
              <th scope="col">Median</th>
            </tr></thead>
            <tbody></tbody>
          </table>
        </div>
        <div class="plot-scope">
          <p class="note" data-precision-note></p>
          <p class="note" data-window></p>
        </div>
        <p class="note precision-context" data-precision-context></p>
        <p class="note" data-metric-copy></p>
        <p class="note coverage" data-coverage></p>
        <details class="fit-method">
          <summary>How to read the sample and fit</summary>
          <p class="note">Points and summaries count named variants. The unweighted log-linear fit keeps the earliest variant per manufacturer and rounded compute/bandwidth pair. It uses month-resolution dates, which can refer to announcements. The band expresses uncertainty in the fitted mean and the growth interval expresses uncertainty in the slope. Both are approximate and omit coverage bias and specification error. The dashboard uses theoretical peaks. Actual workload performance also depends on workload intensity and the implementation.</p>
        </details>
        <section class="memory-ranking" aria-labelledby="rank-heading" hidden>
          <h3 id="rank-heading"></h3>
          <p class="note rank-context"></p>
          <table class="rank-table">
            <thead><tr><th scope="col">Chip</th><th scope="col">Year</th><th scope="col" data-rank-unit></th></tr></thead>
            <tbody></tbody>
          </table>
        </section>
      </div>
      <aside class="chip-sidebar" aria-labelledby="chip-inspector-title">
        <h3 id="chip-inspector-title">Chip inspector</h3>
        <label class="field">Find a chip <input type="search" class="chip-search" placeholder="e.g. H200, MI300X" aria-controls="chip-search-results"></label>
        <div class="chip-search-panel" hidden>
          <p class="note" data-search-status role="status"></p>
          <ul id="chip-search-results"></ul>
        </div>
        <div class="chip-detail" aria-label="Inspected chip">
          <p class="note">Find a chip by name or inspect a point to see its specifications.</p>
        </div>
        <button type="button" class="pick-chip quiet-button" hidden>Add to comparison</button>
        <div class="shortlist">
          <div class="shortlist-heading"><h3>Selected chips</h3><button type="button" class="quiet-button clear-chips">Clear</button></div>
          <p class="note shortlist-empty">Choose chips to build a comparison.</p>
          <ul class="chip-list"></ul>
          <a class="comparison-link" href="#comparison" hidden>Open chip comparison →</a>
        </div>
      </aside>
    </div>
  `;

  const root = d3.select(container);
  const chart = root.select('svg');
  const clip = chart.append('defs').append('clipPath').attr('id', 'explorer-plot-clip').append('rect');
  const axisX = chart.append('g').attr('class', 'axis-x').attr('aria-hidden', 'true');
  const axisY = chart.append('g').attr('class', 'axis-y').attr('aria-hidden', 'true');
  const xLabel = chart.append('text').attr('class', 'axis-label').attr('text-anchor', 'middle').text('Reported release date');
  const yLabel = chart.append('text').attr('class', 'axis-label').attr('text-anchor', 'middle');
  const fitLayer = chart.append('g').attr('clip-path', 'url(#explorer-plot-clip)').attr('aria-hidden', 'true');
  const fitBand = fitLayer.append('path').attr('class', 'fit-band');
  const fitLine = fitLayer.append('path').attr('class', 'fit-line');
  const pointLayer = chart.append('g');
  const selectionLayer = chart.append('g').attr('aria-hidden', 'true');
  const inspectedLayer = chart.append('g').attr('class', 'point-label').attr('aria-hidden', 'true');
  const inspectedLabel = inspectedLayer.append('text');
  const inspectedRing = inspectedLayer.append('circle').attr('r', 7.4);
  const search = root.select('.chip-search');
  const detail = root.select('.chip-detail');
  const pick = root.select('.pick-chip');
  const inspectPicked = root.select('.inspect-picked-chip');

  const formatValue = d3.format(',.4~g');
  const largeTick = d3.format('.3~s');
  const decimalTick = d3.format('~g');
  const tickLabel = value => value >= 1000 ? largeTick(value) : decimalTick(value);
  const pretty = (value, unit) => value > 0 ? `${formatValue(value)} ${unit}` : 'Unavailable';
  const dateFormat = d3.utcFormat('%b %d, %Y');

  const allDated = data.accelerators.filter(chip => chip.releaseDate);
  const timeDomains = Object.fromEntries(['all', 'datacenter/other', 'consumer/workstation'].map(segment => {
    const dated = allDated.filter(chip => segment === 'all' || chip.segment === segment);
    const bounds = d3.extent(dated, chip => chip.releaseDate);
    return [segment, d3.scaleUtc().domain(bounds).nice(d3.utcYear).domain()];
  }));
  const metricDomains = Object.fromEntries(Object.keys(METRICS).map(metric => {
    const [low, high] = d3.extent(domainValues(allDated, metric));
    return [metric, [low / 1.25, high * 1.25]];
  }));
  const searchable = data.accelerators.toSorted((a, b) => a.name.localeCompare(b.name))
    .map(chip => {
      const terms = `${chip.name} ${chip.chip_id}`.toLowerCase();
      return { chip, terms, tokens: new Set(terms.split(/[^\p{L}\p{N}]+/u)) };
    });

  let state;
  let sample;
  let memory;
  let width = 760;
  let inspectedId = null;
  let pointerId = null;
  let focusId = null;
  let keyboardChipId = null;

  const isDetailControl = node => node === pick.node() || detail.node().contains(node);

  function renderDetail() {
    const id = pick.node().matches(':focus-visible') ? inspectedId : pointerId ?? focusId ?? inspectedId;
    const chip = data.chipsById.get(id);
    pick.property('hidden', !chip || id !== inspectedId)
      .text(state.selectedChipIds.includes(id) ? 'Remove from comparison' : 'Add to comparison');
    detail.selectAll('*').remove();
    if (!chip) {
      detail.append('p').attr('class', 'note').text('Find a chip by name or inspect a point to see its specifications.');
      return;
    }

    const precision = PRECISIONS[state.precision];
    const compute = chip[precision.compute];
    const bandwidth = metricValue(chip, 'bandwidth', state.precision);
    const capacity = metricValue(chip, 'capacity', state.precision);
    const ratio = metricValue(chip, 'ratio', state.precision);
    detail.append('h3').attr('tabindex', -1).text(chip.name);
    detail.append('p').attr('class', 'note').text([
      chip.manufacturer ?? 'Unknown manufacturer',
      chip.releaseDate ? dateFormat(chip.releaseDate) : 'Undated',
    ].join(' · '));
    const format = state.precision === 'lowest' ? chip.lowest_float_format ?? precision.label : precision.label;
    const terms = [
      ['Compute per byte', pretty(ratio, 'FLOP/byte')],
      [`Peak compute · ${format}`, pretty(compute, 'TFLOP/s')],
      ['Off-chip bandwidth', chip.exclude_bandwidth ? 'Excluded' : pretty(bandwidth, 'TB/s')],
      ['Off-chip capacity', pretty(capacity, 'GB')],
    ];
    const dl = detail.append('dl');
    for (const [label, value] of terms) {
      const row = dl.append('div');
      row.append('dt').text(label);
      row.append('dd').text(value);
    }

    const reason = hiddenReason(chip, state);
    if (!reason && memory?.ranked.length >= 3) {
      const metric = METRICS[state.metric];
      const difference = metricValue(chip, state.metric, state.precision) - memory.median;
      const comparison = difference === 0
        ? 'At the median'
        : `${pretty(Math.abs(difference), metric.unit)} ${difference > 0 ? 'above' : 'below'} the median`;
      detail.append('p').attr('class', 'memory-difference')
        .text(`${comparison} of ${pretty(memory.median, metric.unit)} (n = ${memory.ranked.length} plotted variants).`);
    }
    const official = chip.official_configs[0];
    const hasVendorCheck = official && (official.bandwidth_tbps > 0 || official.fp16_bf16_dense_tflops > 0 || official.fp8_dense_tflops > 0 || official.fp4_dense_tflops > 0);
    detail.append('p').attr('class', 'spec-status')
      .text(officialStatus(chip, compute, state.precision, hasVendorCheck ? official : null));
    if (reason) detail.append('p').attr('class', 'note').text(reason);
    if (chip.bandwidth_note) detail.append('p').attr('class', 'note').text(chip.bandwidth_note);
    if (chip.spec_revision_note) detail.append('p').attr('class', 'note').text(chip.spec_revision_note);
    if (state.precision === 'tensor16' && ['h100_sxm', 'h200_sxm'].includes(official?.spec_id)) {
      detail.append('p').attr('class', 'note').text('The dense peak is half the 1,979 TFLOP/s listed with structured sparsity.');
    }
    const source = hasVendorCheck ? official.source_url : chip.datasheet;
    if (source && /^https?:\/\//.test(source)) {
      detail.append('a').attr('href', source).attr('target', '_blank').attr('rel', 'noopener noreferrer')
        .text(hasVendorCheck ? 'Official specifications ↗' : 'Source specifications ↗');
    }
  }

  function inspect(id, focusDetail = false) {
    inspectedId = id;
    pointerId = null;
    focusId = null;
    inspectPicked.property('hidden', false).text(`Inspect ${data.chipsById.get(id).name}`);
    renderDetail();
    drawChart();
    if (focusDetail) detail.select('h3').node()?.focus();
  }
  inspectPicked.on('click', () => inspect(inspectedId, true));

  function chooseSearchResult(chip) {
    search.property('value', '');
    renderSearch();
    inspect(chip.chip_id, true);
  }

  let searchMatches = [];
  function renderSearch() {
    const query = search.property('value').trim().toLowerCase();
    const words = query.split(/\s+/);
    const exact = ({ tokens }) => words.every(word => tokens.has(word));
    searchMatches = query ? searchable
      .filter(({ terms }) => words.every(word => terms.includes(word)))
      .sort((a, b) => Number(exact(b)) - Number(exact(a))) : [];
    root.select('.chip-search-panel').property('hidden', !query);
    const shown = searchMatches.slice(0, 6);
    root.select('[data-search-status]').text(searchMatches.length
      ? `${shown.length} of ${searchMatches.length} matches · all release dates`
      : 'No chips match that name.');
    root.select('#chip-search-results').selectAll('li').data(shown, ({ chip }) => chip.chip_id)
      .join(enter => {
        const item = enter.append('li');
        item.append('button').attr('type', 'button').attr('class', 'quiet-button');
        return item;
      }).select('button').text(({ chip }) => chip.name)
      .on('click', (_, { chip }) => chooseSearchResult(chip));
  }

  search.on('input search', renderSearch).on('keydown', event => {
    if (event.key === 'Enter' && searchMatches.length) {
      event.preventDefault();
      chooseSearchResult(searchMatches[0].chip);
    }
  });
  pick.on('click', () => {
    if (inspectedId) actions.toggleChip(inspectedId);
  });
  root.select('.chip-sidebar').on('focusout', event => {
    if (!isDetailControl(event.target) || isDetailControl(event.relatedTarget)) return;
    // The browser may still be removing the blurred element.
    queueMicrotask(() => {
      if (!isDetailControl(document.activeElement)) renderDetail();
    });
  });
  root.select('.clear-chips').on('click', () => {
    actions.clearSelection();
    search.node().focus();
  });
  root.select('[data-explorer-reset]').on('click', () => {
    actions.resetFilters();
    root.select(`[data-mode="${state.explorerMode}"]`).node().focus();
  });
  root.selectAll('[data-mode]').on('click', event => {
    focusId = null;
    pointerId = null;
    actions.setHardware({ explorerMode: event.currentTarget.dataset.mode });
  });

  function drawChart() {
    if (state.explorerMode !== 'time') return;
    const height = width < 515 ? 322 : 370;
    const m = { ...chartMargins, left: width < 515 ? 57 : chartMargins.left };
    const right = width - m.right;
    if (right <= m.left) return;
    const bottom = height - m.bottom;
    const [first, last] = state.dateRange;
    const timeDomain = timeDomains[state.segment];
    const from = first === null ? new Date(timeDomain[0]) : new Date(Date.UTC(first, 0, 1));
    const through = last === null ? new Date(timeDomain[1]) : new Date(Date.UTC(last + 1, 0, 1));
    // A filter can request years entirely outside the chosen segment.
    if (through <= from) {
      if (first === null) from.setUTCFullYear(through.getUTCFullYear() - 1);
      else through.setUTCFullYear(from.getUTCFullYear() + 1);
    }
    const x = d3.scaleUtc().domain([from, through]).range([m.left, right]);
    const y = d3.scaleLog().domain(metricDomains[state.metric]).range([bottom, m.top]);
    const metric = METRICS[state.metric];
    const { fit, points } = sample;

    chart.attr('viewBox', `0 0 ${width} ${height}`);
    clip.attr('x', m.left).attr('y', m.top).attr('width', right - m.left).attr('height', bottom - m.top);
    const oneYear = first !== null && first === last;
    const yearStep = Math.max(1, Math.ceil((through.getUTCFullYear() - from.getUTCFullYear()) / (width < 515 ? 5 : 10)));
    const dateInterval = oneYear ? d3.utcMonth.every(width < 515 ? 3 : 2) : d3.utcYear.every(yearStep);
    const dates = d3.axisBottom(x).tickSizeOuter(0).tickFormat(d3.utcFormat(oneYear ? '%b' : '%Y'));
    if (last === null) dates.ticks(dateInterval);
    else dates.tickValues(dateInterval.range(from, through));
    axisX.attr('transform', `translate(0,${bottom})`).call(dates);
    const yTicks = y.ticks().filter(value => {
      const leading = value / 10 ** Math.floor(Math.log10(value));
      const ticks = width < 515 ? [1] : [1, 2, 5];
      return ticks.some(n => Math.abs(leading - n) < 0.0001);
    });
    axisY.attr('transform', `translate(${m.left},0)`)
      .call(d3.axisLeft(y).tickValues(yTicks).tickFormat(tickLabel).tickSize(-(right - m.left)).tickSizeOuter(0));
    xLabel.attr('x', (m.left + right) / 2).attr('y', height - 5)
      .text(oneYear ? `Reported release date · ${first}` : 'Reported release date');
    yLabel.attr('transform', `translate(12,${(m.top + bottom) / 2}) rotate(-90)`)
      .text(`${metric.unit} (log scale)`);

    // Use the audit's calendar-month resolution to place the fitted mean.
    const fitted = fit ? d3.range(0, Math.round((fit.span[1] - fit.span[0]) * 12) + 1)
      .map(month => {
        const year = fit.span[0] + month / 12;
        return { date: monthDate(year), ...fit.meanAt(year) };
      }) : [];
    fitLine.attr('d', d3.line().x(d => x(d.date)).y(d => y(d.estimate))(fitted));
    fitBand.attr('d', d3.area().x(d => x(d.date)).y0(d => y(d.low)).y1(d => y(d.high))(fitted));

    const ids = points.map(({ chip }) => chip.chip_id);
    chart.classed('has-pointer-chip', Boolean(pointerId));
    if (!ids.includes(keyboardChipId)) keyboardChipId = ids[0] ?? null;
    const selected = new Set(state.selectedChipIds);
    const inspected = points.find(({ chip }) => chip.chip_id === inspectedId);
    inspectedLayer.attr('display', inspected ? null : 'none');
    if (inspected) {
      const cx = x(inspected.chip.releaseDate);
      const cy = y(inspected.value);
      inspectedRing.attr('cx', cx).attr('cy', cy);
      inspectedLabel.attr('display', null).text(inspected.chip.name);
      const textWidth = inspectedLabel.node().getComputedTextLength();
      inspectedLabel.attr('display', textWidth > width - 20 ? 'none' : null)
        .attr('text-anchor', 'middle')
        .attr('x', Math.min(width - textWidth / 2 - 9, Math.max(cx, textWidth / 2 + 9)))
        .attr('y', cy < m.top + 26 ? cy + 23 : cy - 13);
    }
    selectionLayer.selectAll('circle').data(points.filter(({ chip }) => selected.has(chip.chip_id)), d => d.chip.chip_id)
      .join('circle').attr('class', 'selected-outline').attr('r', 7.4)
      .attr('cx', ({ chip }) => x(chip.releaseDate)).attr('cy', ({ value }) => y(value));
    const marks = pointLayer.selectAll('.chip-mark').data(points, d => d.chip.chip_id).join(enter => {
      const mark = enter.append('g').attr('class', 'chip-mark').attr('role', 'button');
      mark.append('circle').attr('class', 'selection-ring').attr('r', 7.4);
      mark.append('circle').attr('class', 'chip-dot').attr('r', 4.4);
      return mark;
    });
    marks
      .attr('data-id', ({ chip }) => chip.chip_id)
      .attr('tabindex', ({ chip }) => chip.chip_id === keyboardChipId ? 0 : -1)
      .attr('aria-pressed', ({ chip }) => selected.has(chip.chip_id))
      .attr('aria-label', ({ chip, value }) => `${chip.name}, ${pretty(value, metric.unit)}, ${dateFormat(chip.releaseDate)}${chip.uncertain_compute ? ', compute screened' : ''}`)
      .attr('transform', ({ chip, value }) => `translate(${x(chip.releaseDate)},${y(value)})`)
      .style('--vendor', ({ chip }) => vendors.get(group(chip)))
      .classed('is-screened', ({ chip }) => chip.uncertain_compute)
      .classed('is-selected', ({ chip }) => selected.has(chip.chip_id))
      .classed('is-hovered', ({ chip }) => chip.chip_id === pointerId)
      .on('focus', (_, { chip }) => {
        setPointer(null);
        focusId = chip.chip_id;
        keyboardChipId = focusId;
        marks.attr('tabindex', ({ chip: row }) => row.chip_id === focusId ? 0 : -1);
        renderDetail();
      })
      .on('blur', () => { focusId = null; renderDetail(); })
      .on('keydown', (event, { chip }) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          inspect(chip.chip_id);
          actions.toggleChip(chip.chip_id);
          return;
        }
        const index = ids.indexOf(chip.chip_id);
        const targets = { ArrowRight: index + 1, ArrowDown: index + 1, ArrowLeft: index - 1, ArrowUp: index - 1, Home: 0, End: ids.length - 1 };
        if (!(event.key in targets)) return;
        event.preventDefault();
        const id = ids[Math.max(0, Math.min(ids.length - 1, targets[event.key]))];
        marks.filter(({ chip: row }) => row.chip_id === id).node()?.focus();
      });

    function nearest(event) {
      const [px, py] = d3.pointer(event, chart.node());
      const distance = ({ chip, value }) => Math.hypot(px - x(chip.releaseDate), py - y(value));
      const point = d3.least(points, distance);
      return point && distance(point) <= 12 ? point.chip.chip_id : null;
    }

    function setPointer(id) {
      if (id === pointerId) return;
      pointerId = id;
      marks.classed('is-hovered', ({ chip }) => chip.chip_id === pointerId);
      chart.classed('has-pointer-chip', Boolean(pointerId));
      const active = document.activeElement;
      if (!isDetailControl(active) || !active.matches(':focus-visible')) renderDetail();
    }

    chart
      .on('pointermove', event => setPointer(nearest(event)))
      .on('pointerleave', () => setPointer(null))
      .on('click', event => {
        const id = event.detail ? nearest(event) : event.target.closest('.chip-mark')?.dataset.id;
        if (!id) return;
        inspect(id);
        actions.toggleChip(id);
      });
  }

  function renderShortlist() {
    const list = state.selectedChipIds.map(id => data.chipsById.get(id));
    root.select('.shortlist-empty').property('hidden', Boolean(list.length));
    root.select('.clear-chips').property('hidden', !list.length);
    root.select('.comparison-link').property('hidden', !list.length);
    const items = root.select('.chip-list').selectAll('li').data(list, chip => chip.chip_id).join(enter => {
      const item = enter.append('li');
      const copy = item.append('div');
      copy.append('button').attr('class', 'inspect-chip quiet-button').attr('type', 'button');
      copy.append('small').attr('class', 'note');
      item.append('button').attr('class', 'remove-chip quiet-button').attr('type', 'button').text('×');
      return item;
    });
    items.select('.inspect-chip').text(chip => chip.name).on('click', (_, chip) => inspect(chip.chip_id, true));
    items.select('small').text(chip => hiddenReason(chip, state) ??
      pretty(metricValue(chip, state.metric, state.precision), METRICS[state.metric].unit));
    items.select('.remove-chip').attr('aria-label', chip => `Remove ${chip.name}`)
      .on('click', (_, chip) => {
        actions.toggleChip(chip.chip_id);
        search.node().focus();
      });
  }

  function renderMemoryRanking() {
    const ranking = root.select('.memory-ranking');
    const show = state.explorerMode === 'time' && Boolean(memory?.ranked.length);
    ranking.property('hidden', !show);
    if (!show) return;
    const { label, unit } = METRICS[state.metric];
    const count = memory.ranked.length;
    ranking.select('h3').text(`Highest ${label.toLowerCase()}`);
    const comparison = count >= 3
      ? `Median ${pretty(memory.median, unit)} among ${count} plotted variants in the current filters.`
      : `${count} plotted ${count === 1 ? 'variant' : 'variants'} in the current filters.`;
    ranking.select('.rank-context').text(count > 5 ? comparison + ' Five highest shown.' : comparison);
    ranking.select('[data-rank-unit]').text(unit);
    const rows = ranking.select('tbody').selectAll('tr').data(memory.ranked.slice(0, 5), ({ chip }) => chip.chip_id)
      .join(enter => {
        const row = enter.append('tr');
        row.append('th').attr('scope', 'row').append('button').attr('type', 'button').attr('class', 'quiet-button');
        row.append('td').attr('class', 'rank-year');
        row.append('td').attr('class', 'rank-value');
        return row;
      });
    rows.select('button').text(({ chip }) => chip.name).on('click', (_, { chip }) => inspect(chip.chip_id, true));
    rows.select('.rank-year').text(({ chip }) => chip.releaseDate.getUTCFullYear());
    rows.select('.rank-value').text(({ value }) => formatValue(value));
  }

  function renderManufacturerSpread() {
    const view = root.select('.vendor-view');
    const { metric, precision, dateRange } = state;
    const unit = METRICS[metric].unit;
    const format = memoryMetrics.has(metric) ? '' : ` · ${PRECISIONS[precision].label}`;
    const period = dateRange.some(year => year !== null)
      ? `${dateRange[0] ?? 'Earliest'}–${dateRange[1] ?? 'Latest'}`
      : 'All release years';
    view.select('.vendor-context').text(`${period}${format} · Segment and manufacturer filters apply. One dot marks the median. The line spans the lowest to highest observed value.`);
    view.select('.spread-unit').text(`(${unit}, log scale)`);
    const scale = d3.scaleLog().domain(metricDomains[metric]).range([0, 100]);
    const position = value => `${scale(value)}%`;
    view.select('.spread-axis').selectAll('span').data(scale.ticks().filter(value => Number.isInteger(Math.log10(value))))
      .join('span').style('left', position).text(tickLabel);
    const rows = view.select('tbody').selectAll('tr').data(manufacturerSpread(sample.points), row => row.name)
      .join(enter => {
        const row = enter.append('tr');
        row.append('th').attr('scope', 'row');
        row.append('td').attr('class', 'spread-count');
        const cell = row.append('td').attr('class', 'spread-value');
        const range = cell.append('div').attr('class', 'spread-range');
        range.append('span').attr('class', 'spread-line').attr('aria-hidden', 'true');
        range.append('span').attr('class', 'spread-dot').attr('aria-hidden', 'true');
        cell.append('span').attr('class', 'spread-endpoints');
        row.append('td').attr('class', 'spread-median');
        return row;
      });
    rows.select('th').text(row => row.name);
    rows.select('.spread-count').text(row => row.count);
    rows.select('.spread-endpoints').text(row => `${formatValue(row.min)}–${formatValue(row.max)}`);
    rows.select('.spread-line').style('left', row => position(row.min))
      .style('width', row => `${scale(row.max) - scale(row.min)}%`);
    rows.select('.spread-dot').style('left', row => position(row.median));
    rows.select('.spread-median').text(row => formatValue(row.median));
  }

  function renderView() {
    const mode = state.explorerMode;
    const { points, fit } = sample;
    const showTime = mode === 'time' && Boolean(points.length);
    const showVendors = mode === 'vendor' && Boolean(points.length);
    root.selectAll('[data-mode]').attr('aria-pressed', function () { return this.dataset.mode === mode; });
    root.select('#explorer-title').text(`${METRICS[state.metric].label} ${mode === 'time' ? 'over time' : 'by manufacturer'}`);
    root.select('.plot-empty').property('hidden', Boolean(points.length));
    root.select('.time-view').property('hidden', !showTime);
    root.select('.vendor-view').property('hidden', !showVendors);
    root.select('.fit-header').property('hidden', state.metric !== 'ratio');
    root.select('[data-fit-legend]').property('hidden', !fit);
    root.select('[data-screened-legend]').property('hidden', !points.some(({ chip }) => chip.uncertain_compute));
    root.select('[data-selection-legend]').property('hidden', !points.some(({ chip }) => state.selectedChipIds.includes(chip.chip_id)));
    if (showVendors) renderManufacturerSpread();
    renderMemoryRanking();
    drawChart();
  }

  function renderScreeningSensitivity() {
    const panel = root.select('.fp8-sensitivity');
    const show = state.precision === 'fp8' && state.metric === 'ratio' && state.explorerMode === 'time';
    panel.property('hidden', !show);
    if (!show) return;

    for (const [label, includeUncertain] of [['included', true], ['excluded', false]]) {
      const { fit, fitCount } = state.includeUncertain === includeUncertain ? sample
        : explorerSample(data.accelerators, { ...state, includeUncertain });
      const cell = panel.select(`[data-fp8-fit="${label}"]`);
      const interval = fit ? ` · Approx. 95% interval ${fit.interval.map(formatFactor).join('–')}×` : '';
      cell.selectAll('*').remove();
      cell.append('strong').text(fit ? `${formatFactor(fit.growth)}×` : 'Fit unavailable');
      cell.append('span').text(` · n = ${fitCount}${interval}`);
    }
  }

  new ResizeObserver(([entry]) => {
    const available = Math.floor(entry.contentRect.width);
    if (!sample || !available || available === width) return;
    width = available;
    drawChart();
  }).observe(root.select('.explorer-chart').node());

  return next => {
    state = next;
    sample = explorerSample(data.accelerators, state);
    const { counts, fit, fitCount, points, screenedOmitted } = sample;
    memory = memoryMetrics.has(state.metric) ? memorySummary(points) : null;
    if (!points.some(({ chip }) => chip.chip_id === pointerId)) pointerId = null;
    if (!points.some(({ chip }) => chip.chip_id === focusId)) focusId = null;
    root.select('[data-metric-copy]').text(metricCopy[state.metric]);
    root.select('.plot-count').text(`${points.length} of ${counts.candidates} dated variants plotted`);
    const years = points.length ? [points[0], points.at(-1)].map(({ chip }) => chip.releaseDate.getUTCFullYear()) : [];
    root.select('[data-window]').text(points.length ? `Observed releases · ${yearText(years)}` : '');
    const groupCounts = d3.rollup(points, rows => rows.length, ({ chip }) => group(chip));
    const legend = root.select('.vendor-legend').selectAll('li').data(
      [...vendors].filter(([name]) => groupCounts.has(name)), ([name]) => name,
    ).join(enter => {
      const item = enter.append('li');
      item.append('span').attr('class', 'legend-dot').attr('aria-hidden', 'true');
      item.append('span').attr('class', 'legend-name');
      return item;
    });
    legend.select('.legend-dot').style('--vendor', ([, color]) => color);
    legend.select('.legend-name').text(([name]) => `${name} ${groupCounts.get(name)}`);
    const coverage = [
      `${counts.missing} missing metric`,
      `${counts.excluded} excluded memory specs`,
      `${counts.undated} undated before year filter`,
    ];
    if (!state.includeUncertain) coverage.push(`${screenedOmitted} dated screened rows left out`);
    root.select('[data-coverage]').text(coverage.join(' · '));
    const fitSummary = fit
      ? `Fit ${formatFactor(fit.growth)}× per 2 years · n = ${fitCount} distinct specs · ${yearText(fit.span.map(Math.floor))}`
      : `Fit unavailable · n = ${fitCount} distinct specs`;
    root.select('[data-fit-summary]').text(fitSummary);
    const interval = fit
      ? `Approx. 95% interval for fitted growth ${formatFactor(fit.interval[0])}–${formatFactor(fit.interval[1])}×`
      : 'A trend needs three distinct specifications across at least two release months.';
    const shortSpan = fit && fit.span[1] - fit.span[0] < 2 ? ' · Observed fit spans less than two years' : '';
    root.select('[data-fit-interval]').text(interval + shortSpan);
    const precision = state.precision;
    const mixed = precision === 'lowest';
    const precisionNote = memory ? 'Memory values are independent of numerical precision'
      : mixed ? 'Mixed precision · Fastest reported float per chip' : `Fixed precision · ${PRECISIONS[precision].label}`;
    let context = '';
    if (!memory) {
      context = mixed
        ? 'Uses the highest reported floating-point rate on each chip. Formats use different hardware samples.'
        : 'Formats use different hardware samples. Values are theoretical peaks.';
      if (precision === 'fp8') context += ' TPU v8i’s FP8 value is withheld. Google publishes 10.1 PFLOP/s at FP4.';
    }
    root.select('[data-precision-note]').text(precisionNote);
    root.select('[data-precision-context]').text(context).property('hidden', !context);
    renderView();
    renderScreeningSensitivity();
    renderDetail();
    renderShortlist();
  };
}
