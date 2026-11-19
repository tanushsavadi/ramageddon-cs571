import { METRICS, PRECISIONS } from '../state.mjs';
import { domainValues, explorerSample, hiddenReason, metricValue } from './explorer-data.mjs';

const vendors = new Map([
  ['NVIDIA', '#265d9b'],
  ['Huawei', '#a94730'],
  ['Google', '#08766d'],
  ['AMD', '#764795'],
  ['Cambricon', '#86601f'],
  ['Other', '#64748b'],
]);
const group = chip => vendors.has(chip.manufacturer) ? chip.manufacturer : 'Other';

const officialCompute = {
  tensor16: 'fp16_bf16_dense_tflops',
  fp8: 'fp8_dense_tflops',
  fp4: 'fp4_dense_tflops',
};

const metricCopy = {
  ratio: 'Peak compute ÷ off-chip memory bandwidth. A higher value means more arithmetic per byte is needed to reach peak compute.',
  bandwidth: 'Off-chip memory bandwidth measures how much data can move per second.',
  capacity: 'Off-chip memory capacity shows how much data fits on a device.',
  compute: 'Peak arithmetic throughput at the selected precision, in trillions of operations per second.',
};

const chartMargins = { top: 14, left: 67, right: 20, bottom: 49 };

function loadStyle() {
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = new URL('./explorer.css', import.meta.url).href;
  document.head.append(link);
}

function monthDate(decimalYear) {
  const year = Math.floor(decimalYear);
  return new Date(Date.UTC(year, Math.round((decimalYear - year) * 12), 1));
}

function officialStatus(chip, compute, precision, official) {
  if (!official) return chip.uncertain_compute ? 'Screened · compute spec needs checking' : 'Epoch peak specification';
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
  loadStyle();
  container.classList.add('explorer');
  container.innerHTML = `
    <div class="explorer-heading">
      <div>
        <h2 id="explorer-title">Hardware explorer</h2>
        <p class="note" data-metric-copy></p>
      </div>
      <div class="explorer-meta">
        <p class="plot-count" role="status"></p>
        <p class="note" data-fit-summary></p>
      </div>
    </div>
    <div class="explorer-grid">
      <div class="explorer-chart">
        <div class="plot-frame">
          <svg class="chart explorer-svg" role="group" aria-labelledby="explorer-title" aria-describedby="plot-instructions"></svg>
          <p class="plot-empty" hidden>No chips match this metric and filter combination.</p>
        </div>
        <div class="plot-legends">
          <ul class="vendor-legend" aria-label="Manufacturers in the plot"></ul>
          <ul class="mark-legend" aria-label="Point and fit markings">
            <li data-screened-legend><span class="legend-dot screened"></span>Screened spec</li>
            <li><span class="legend-dot selected"></span>Selected chip</li>
            <li data-fit-legend><span class="legend-trend"></span>Log-linear fit · 95% band</li>
          </ul>
        </div>
        <p class="note" id="plot-instructions">Hover or focus a point for details. Use arrow keys to move and Enter to select.</p>
        <p class="note coverage" data-coverage></p>
        <p class="note" data-precision-note></p>
        <details class="fit-method">
          <summary>Sample and fit details</summary>
          <p class="note">Points show named variants. The unweighted ratio fit counts spec-identical variants once and uses month-resolution dates. Its approximate 95% band describes the fitted mean and may extend past the fixed axis limits. These are theoretical peaks. Workload bottlenecks depend on the workload's arithmetic intensity.</p>
        </details>
      </div>
      <aside class="chip-sidebar" aria-label="Inspect and select chips">
        <label class="field">Find a chip <select class="chip-picker"></select></label>
        <button type="button" class="pick-chip quiet-button" disabled>Add to comparison</button>
        <div class="chip-detail" aria-label="Inspected chip">
          <p class="note">Choose a chip or hover over a point to see its specifications.</p>
        </div>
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
  const picker = root.select('.chip-picker');
  const detail = root.select('.chip-detail');
  const pick = root.select('.pick-chip');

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
  picker.selectAll('option').data([
    { chip_id: '', name: 'Choose a chip' }, ...data.accelerators.toSorted((a, b) => a.name.localeCompare(b.name)),
  ]).join('option').attr('value', chip => chip.chip_id).text(chip => chip.name);

  let state;
  let sample;
  let width = 760;
  let inspectedId = null;
  let pointerId = null;
  let focusId = null;
  let keyboardChipId = null;

  function renderDetail() {
    const chip = data.chipsById.get(pointerId ?? focusId ?? inspectedId);
    const pickerId = picker.property('value');
    pick.property('disabled', !pickerId).text(state.selectedChipIds.includes(pickerId) ? 'Remove from comparison' : 'Add to comparison');
    detail.selectAll('*').remove();
    if (!chip) {
      detail.append('p').attr('class', 'note').text('Choose a chip or hover over a point to see its specifications.');
      return;
    }

    const precision = PRECISIONS[state.precision];
    const compute = chip[precision.compute];
    const bandwidth = metricValue(chip, 'bandwidth', state.precision);
    const capacity = metricValue(chip, 'capacity', state.precision);
    const ratio = metricValue(chip, 'ratio', state.precision);
    detail.append('h3').text(chip.name);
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
    const official = chip.official_configs[0];
    const hasVendorCheck = official && (official.bandwidth_tbps > 0 || official.fp16_bf16_dense_tflops > 0 || official.fp8_dense_tflops > 0 || official.fp4_dense_tflops > 0);
    detail.append('p').attr('class', 'spec-status')
      .text(officialStatus(chip, compute, state.precision, hasVendorCheck ? official : null));
    if (reason) detail.append('p').attr('class', 'note').text(reason);
    if (chip.bandwidth_note) detail.append('p').attr('class', 'note').text(chip.bandwidth_note);
    const source = hasVendorCheck ? official.source_url : chip.datasheet;
    if (source && /^https?:\/\//.test(source)) {
      detail.append('a').attr('href', source).attr('target', '_blank').attr('rel', 'noopener noreferrer')
        .text(hasVendorCheck ? 'Official specifications ↗' : 'Source specifications ↗');
    }
  }

  function inspect(id) {
    inspectedId = id;
    picker.property('value', id ?? '');
    renderDetail();
  }

  picker.on('change', event => inspect(event.target.value || null));
  pick.on('click', () => actions.toggleChip(picker.property('value')));
  root.select('.clear-chips').on('click', actions.clearSelection);

  function drawChart() {
    const height = width < 515 ? 322 : 370;
    const m = { ...chartMargins, left: width < 515 ? 57 : chartMargins.left };
    const right = width - m.right;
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
    const withinPlot = y.copy().clamp(true);
    const metric = METRICS[state.metric];
    const { fit, points } = sample;

    chart.attr('viewBox', `0 0 ${width} ${height}`);
    clip.attr('x', m.left).attr('y', m.top).attr('width', right - m.left).attr('height', bottom - m.top);
    const oneYear = first !== null && first === last;
    const yearStep = Math.max(1, Math.ceil((through.getUTCFullYear() - from.getUTCFullYear()) / (width < 515 ? 5 : 10)));
    const dateTicks = oneYear ? d3.utcMonth.every(width < 515 ? 3 : 2).range(from, through) : d3.utcYear.every(yearStep);
    const dates = d3.axisBottom(x).tickSizeOuter(0).tickFormat(d3.utcFormat(oneYear ? '%b' : '%Y'));
    if (oneYear) dates.tickValues(dateTicks);
    else dates.ticks(dateTicks);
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
    fitBand.attr('d', d3.area().x(d => x(d.date)).y0(d => withinPlot(d.low)).y1(d => withinPlot(d.high))(fitted));

    const ids = points.map(({ chip }) => chip.chip_id);
    if (!ids.includes(keyboardChipId)) keyboardChipId = ids[0] ?? null;
    const selected = new Set(state.selectedChipIds);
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
      .attr('aria-label', ({ chip, value }) => `${chip.name}, ${pretty(value, metric.unit)}, ${dateFormat(chip.releaseDate)}${chip.uncertain_compute ? ', screened spec' : ''}`)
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
      renderDetail();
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
    items.select('.inspect-chip').text(chip => chip.name).on('click', (_, chip) => inspect(chip.chip_id));
    items.select('small').text(chip => hiddenReason(chip, state) ?? '');
    items.select('.remove-chip').attr('aria-label', chip => `Remove ${chip.name}`)
      .on('click', (_, chip) => {
        actions.toggleChip(chip.chip_id);
        picker.node().focus();
      });
  }

  new ResizeObserver(([entry]) => {
    const available = Math.floor(entry.contentRect.width);
    if (!sample || !available || available === width) return;
    width = available;
    drawChart();
  }).observe(root.select('.plot-frame').node());

  return next => {
    state = next;
    sample = explorerSample(data.accelerators, state);
    const { counts, fit, fitCount, points } = sample;
    if (!points.some(({ chip }) => chip.chip_id === pointerId)) pointerId = null;
    if (!points.some(({ chip }) => chip.chip_id === focusId)) focusId = null;
    root.select('[data-metric-copy]').text(metricCopy[state.metric]);
    root.select('.plot-count').text(`${points.length} of ${counts.candidates} dated chips plotted`);
    root.select('.plot-empty').property('hidden', Boolean(points.length));
    root.select('[data-fit-legend]').property('hidden', !fit);
    root.select('[data-screened-legend]').property('hidden', !points.some(({ chip }) => chip.uncertain_compute));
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
    const countsNote = [
      `${sample.vendors} manufacturers represented`,
      `${counts.missing} missing metric`,
      `${counts.excluded} excluded specs`,
      `${counts.undated} undated before the year filter`,
    ].join(' · ');
    root.select('[data-coverage]').text(countsNote);
    const formatFactor = value => value >= 1e4 || (value > 0 && value < 0.01)
      ? value.toExponential(2) : value.toFixed(2);
    const fitSummary = fit
      ? `Fit ${formatFactor(fit.growth)}× per 2 years · n = ${fitCount}`
      : `Fit unavailable · n = ${fitCount}`;
    root.select('[data-fit-summary]').text(fitSummary).property('hidden', state.metric !== 'ratio');
    let description = '';
    if (state.metric === 'ratio') {
      description = fit
        ? `Approx. 95% CI for growth ${formatFactor(fit.interval[0])}–${formatFactor(fit.interval[1])}× per 2 years.`
        : 'A trend needs at least three chips across different release months.';
    }
    if (['ratio', 'compute'].includes(state.metric) && state.precision === 'lowest') {
      description += ' Lowest float mixes each chip’s highest-throughput reported floating-point format.';
    }
    if (['ratio', 'compute'].includes(state.metric) && ['fp8', 'fp4'].includes(state.precision)) {
      description += ' Low-precision coverage is limited and some specifications are uncertain.';
    }
    root.select('[data-precision-note]').text(description.trim()).property('hidden', !description.trim());
    renderDetail();
    renderShortlist();
    drawChart();
  };
}
