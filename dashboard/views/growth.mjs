import { PRECISIONS } from '../state.mjs';
import { fitLogTrend, pairedRows } from '../trends.mjs';

export const SHARED_COMPARISONS = Object.freeze({
  'fp32-tensor16': ['fp32', 'tensor16'],
  'tensor16-fp8': ['tensor16', 'fp8'],
});

export function growthResults(accelerators, state, mode = 'all') {
  const precisions = SHARED_COMPARISONS[mode] ?? Object.keys(PRECISIONS);
  // Require BOTH formats before the audit's first-format deduplication.
  // Intersecting independently deduplicated samples would change membership.
  const shared = mode === 'all' ? null : pairedRows(accelerators.filter(chip =>
    precisions.every(key => Number.isFinite(chip[PRECISIONS[key].compute]) && chip[PRECISIONS[key].compute] > 0)
  ), state, precisions[0]);
  return precisions.map(precision => {
    const key = PRECISIONS[precision].compute;
    const rows = shared ?? pairedRows(accelerators, state, precision);
    const fits = {
      compute: fitLogTrend(rows, row => row[key]),
      bandwidth: fitLogTrend(rows, row => row.bandwidth_tbps),
      ratio: fitLogTrend(rows, row => row[key] / row.bandwidth_tbps),
    };
    const dates = rows.map(row => row.release_date).sort();
    const period = rows.length ? `${dates[0].slice(0, 7)} – ${dates.at(-1).slice(0, 7)}` : 'No release period';
    const reason = rows.length < 3 ? `Unavailable: ${rows.length} qualifying chips; at least 3 required.`
      : !fits.ratio ? 'Unavailable: no usable variation in release dates.'
        : Object.values(fits).some(fit => !Number.isFinite(fit.growth) || fit.growth <= 0)
          ? 'Unavailable: estimate exceeds numerical range.' : null;
    return { precision, rows, fits, period, reason };
  });
}

const measures = [
  { key: 'compute', label: 'Peak compute', color: '#234e88', shape: 'circle' },
  { key: 'bandwidth', label: 'Memory bandwidth', color: '#9a4c13', shape: 'square' },
  { key: 'ratio', label: 'FLOP/byte', color: '#176b61', shape: 'diamond' },
];
const factor = (value, digits = 2) => {
  if (!Number.isFinite(value)) return value === Infinity ? '∞' : 'Unavailable';
  if (value === 0) return 'Below numerical range';
  const fixed = value.toFixed(digits);
  return `${Number(fixed) === 0 || value >= 1e6 ? value.toExponential(digits) : fixed}×`;
};
const exactFit = fit => fit ? `${factor(fit.growth, 6)} [${factor(fit.interval[0], 6)}, ${factor(fit.interval[1], 6)}]` : 'Unavailable';

export function mount(container, { d3, data, actions }) {
  container.classList.add('growth');
  container.innerHTML = `
    <h2 id="growth-title">Growth by precision</h2>
    <p class="note">Has peak compute grown faster than off-chip bandwidth? Compare estimated growth per two years.</p>
    <div class="growth-toolbar">
      <label class="field">Comparison sample
        <select class="growth-mode">
          <option value="all">All five precisions · separate samples</option>
          <option value="fp32-tensor16">Shared chips · FP32 vs dense FP16/BF16</option>
          <option value="tensor16-fp8">Shared chips · dense FP16/BF16 vs FP8</option>
        </select>
      </label>
      <p class="note">Activate a row to select the Explorer precision.</p>
    </div>
    <p class="growth-context note"></p>
    <ul class="growth-legend" aria-label="Growth chart legend">
      <li class="growth-legend-interval"><svg viewBox="-9 -9 18 18" aria-hidden="true"><path d="M-7,-4V4M-7,0H7M7,-4V4" fill="none" stroke="currentColor"/></svg>Whiskers · approximate 95% intervals</li>
    </ul>
    <svg class="growth-svg chart" role="group" aria-label="Growth estimates by precision; activate a row to change Explorer precision"></svg>
    <p class="growth-range-note note" hidden>Intervals beyond the displayed range have arrowheads. Exact values are below.</p>
    <p class="growth-selected" role="status" aria-live="polite"></p>
    <details class="growth-values"><summary>Exact estimates, approximate 95% intervals and samples</summary>
      <table aria-label="Exact growth estimates"><caption>Growth factors per two years [approximate 95% CI]</caption>
        <thead><tr><th scope="col">Precision / sample</th><th scope="col">Peak compute</th><th scope="col">Bandwidth</th><th scope="col">FLOP/byte</th></tr></thead><tbody></tbody>
      </table>
      <p class="note">Fits in each row use identical chip IDs for all three measures. Shared mode also uses identical IDs across both formats.</p>
      <details class="growth-membership"><summary>Fitted chip IDs by precision</summary><div></div></details>
    </details>
    <p class="note growth-caveat">Different precision rows generally use different chip samples and release periods. A fixed-precision comparison is not a controlled comparison across the same hardware. Use shared chips to compare formats on one sample.</p>
    <details class="growth-method"><summary>Method, sources and interpretation</summary>
      <p class="note">We fit unweighted log10 ordinary least squares on month-resolution release years; growth = 10^(2 × slope). Whiskers use slope ± 1.96 × standard error. The 1× reference means no estimated change over two years; FLOP/byte above 1× means compute grew faster than bandwidth on that sample.</p>
      <p class="note">We require positive reported compute and comparable off-chip bandwidth, exclude missing values rather than treating them as zero, and keep the earliest specification per manufacturer rounded to 0.01 TB/s and 1 TFLOP/s. Shared comparisons require both formats before deduplicating on the first format. The global hardware filters apply; the Explorer metric and shortlist do not change these fits.</p>
      <p class="note">These are reported theoretical peaks, not application benchmarks. Vendors are not equally represented. FP8 and FP4 have small samples and short release periods. Some manufacturer specifications are screened for uncertainty; the global screen tests sensitivity. Regression confidence intervals do not measure whether hardware specifications are correct. Fastest float mixes formats and may change format across chips.</p>
      <p class="note">Source: Epoch AI ML Hardware, frozen 2026-11-04-r2. <a href="../docs/audits/growth_rates.md">Growth audit</a> · <a href="../docs/audits/hardware-revision-2.md">Specification corrections</a>.</p>
    </details>`;
  const root = d3.select(container), svg = root.select('.growth-svg');
  const modeSelect = container.querySelector('.growth-mode');
  let state, results = [], width = 1000;
  const symbol = measure => d3.symbol().type({ circle: d3.symbolCircle, square: d3.symbolSquare, diamond: d3.symbolDiamond }[measure.shape]).size(52)();
  const legend = root.select('.growth-legend').selectAll('.growth-legend-measure').data(measures)
    .join(enter => enter.insert('li', '.growth-legend-interval').attr('class', 'growth-legend-measure'));
  legend.append('svg').attr('viewBox', '-9 -9 18 18').attr('aria-hidden', 'true')
    .append('path').attr('d', symbol).attr('fill', d => d.color);
  legend.append('span').text(d => d.label);

  function draw() {
    if (!state) return;
    const mobile = width < 620, left = mobile ? 24 : 265, right = 25;
    const rowHeight = mobile ? 135 : 100, top = 38;
    const height = top + results.length * rowHeight + 58;
    const plotted = modeSelect.value === 'all' ? measures : measures.filter(d => d.key === 'ratio');
    const values = [1, ...results.filter(d => !d.reason).flatMap(d => plotted.flatMap(m => [d.fits[m.key].growth, ...d.fits[m.key].interval]))];
    const bounded = values.map(value => Math.max(1e-6, Math.min(1e6, value)));
    const lo = Math.min(...bounded, 0.8), hi = Math.max(...bounded, 1.25);
    const x = d3.scaleLog().domain([Math.max(1e-6, lo / 1.15), Math.min(1e6, hi * 1.15)]).range([left, width - right]).clamp(true);
    const [min, max] = x.domain();
    svg.attr('viewBox', `0 0 ${width} ${height}`);
    // D3 log ticks can include every minor tick even with a small count hint.
    // Select 1/2/5 ticks explicitly so labels remain separate at 320 px.
    const ticks = [];
    for (let power = -6; power <= 6; power++) for (const multiple of [1, 2, 5]) {
      const value = multiple * 10 ** power;
      if (value >= x.domain()[0] && value <= x.domain()[1]) ticks.push(value);
    }
    // A narrow domain such as 0.54–1.99 contains just one 1/2/5 tick. Add
    // intermediate labeled values, then thin by actual screen position.
    const candidates = ticks.length < 3 ? [...new Set([1, ...d3.ticks(...x.domain(), 6)])] : ticks;
    const axisTicks = [1];
    const label = value => `${d3.format('~g')(value)}×`;
    for (const value of candidates) {
      if (value === 1) continue;
      if (axisTicks.every(other => Math.abs(x(value) - x(other)) >= Math.max(40, (label(value).length + label(other).length) * 3 + 10))) axisTicks.push(value);
    }
    axisTicks.sort((a, b) => a - b);
    const axis = d3.axisBottom(x).tickValues(axisTicks)
      .tickFormat(d => `${d3.format('~g')(d)}×`).tickSize(mobile ? 6 : -(height - 78));
    svg.selectAll('.growth-axis').data([null]).join('g').attr('class', 'growth-axis')
      .attr('transform', `translate(0,${height - 45})`).call(axis);
    svg.selectAll('.growth-reference').data([null]).join('line').attr('class', 'growth-reference')
      .attr('x1', x(1)).attr('x2', x(1)).attr('y1', 25).attr('y2', height - 45).attr('visibility', mobile ? 'hidden' : null);
    svg.selectAll('.growth-reference-label').data([null]).join('text').attr('class', 'growth-reference-label')
      .attr('x', Math.max(46, Math.min(width - 46, x(1)))).attr('y', 15).attr('text-anchor', 'middle').text('1× · no change');
    svg.selectAll('.growth-axis-title').data([null]).join('text').attr('class', 'growth-axis-title')
      .attr('x', (left + width - right) / 2).attr('y', height - 5).attr('text-anchor', 'middle').text('Growth per two years · log scale');
    const rowLabel = d => PRECISIONS[d.precision].label;
    const rowSample = d => `n = ${d.rows.length} · ${d.period}`;
    const rowResult = d => d.reason ? '' : `FLOP/byte ${factor(d.fits.ratio.growth)}`;
    const rowUnavailable = d => d.reason ? (d.rows.length < 3
      ? `${d.rows.length} chips · need at least 3 to fit`
      : 'No usable release-date variation or estimate') : '';
    const rows = svg.selectAll('.growth-row').data(results, d => d.precision).join(enter => {
      const row = enter.append('g').attr('class', 'growth-row').attr('role', 'button').attr('tabindex', 0);
      row.append('rect').attr('class', 'growth-row-bg');
      for (const name of ['label', 'sample', 'result']) {
        // Adjacent SVG text elements need whitespace when read as a single label.
        row.append('text').attr('class', `growth-row-${name}`).each(function() { this.after(' '); });
      }
      row.append('text').attr('class', 'growth-unavailable');
      return row;
    }).attr('data-precision', d => d.precision)
      .attr('aria-pressed', d => String(state.precision === d.precision))
      .attr('aria-label', d => [rowLabel(d), rowSample(d), rowResult(d) || rowUnavailable(d)].join(' '))
      .attr('aria-description', d => (d.reason ??
        `Exact FLOP/byte growth ${exactFit(d.fits.ratio)} per two years.`) + ' Select Explorer precision.')
      .attr('transform', (_, i) => `translate(0,${top + i * rowHeight})`)
      .on('click', (_, d) => actions.setHardware({ precision: d.precision }))
      .on('keydown', function(event, d) {
        if (['Enter', ' '].includes(event.key)) { event.preventDefault(); actions.setHardware({ precision: d.precision }); }
        if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
          event.preventDefault();
          const nodes = rows.nodes(), i = nodes.indexOf(this);
          nodes[event.key === 'Home' ? 0 : event.key === 'End' ? nodes.length - 1 : (i + (event.key === 'ArrowDown' ? 1 : -1) + nodes.length) % nodes.length].focus();
        }
      });
    rows.select('.growth-row-bg').attr('x', 0).attr('y', 0).attr('width', width).attr('height', rowHeight - 5).attr('rx', 6);
    rows.select('.growth-row-label').attr('x', 10).attr('y', mobile ? 19 : 27).text(rowLabel);
    rows.select('.growth-row-sample').attr('x', 10).attr('y', mobile ? 36 : 46).text(rowSample);
    rows.select('.growth-row-result').attr('x', 10).attr('y', mobile ? 52 : 66).text(rowResult);
    rows.select('.growth-unavailable').attr('x', mobile ? 10 : left).attr('y', mobile ? 83 : 45)
      .text(rowUnavailable);
    // On mobile the row heading sits above its marks. Keep the reference line
    // inside each plotting area so it cannot run through the precision labels.
    rows.selectAll('.growth-row-reference').data(mobile ? [null] : []).join('line').attr('class', 'growth-row-reference')
      .attr('x1', x(1)).attr('x2', x(1)).attr('y1', 63).attr('y2', 123);
    let clipped = false;
    rows.each(function(result) {
      const marks = d3.select(this).selectAll('.growth-estimate').data(result.reason ? [] : plotted, d => d.key).join('g').attr('class', 'growth-estimate')
        .attr('aria-hidden', 'true').attr('data-measure', d => d.key).attr('transform', (_, i) => `translate(0,${(mobile ? 76 : 27) + i * 20})`);
      marks.each(function(measure) {
        const fit = result.fits[measure.key], g = d3.select(this);
        g.selectAll('*').remove();
        const [lower, upper] = fit.interval;
        if (upper >= min && lower <= max) {
          g.append('line').attr('x1', x(lower)).attr('x2', x(upper)).attr('stroke', measure.color).attr('stroke-width', 2);
        }
        for (const [value, outside, arrow] of [
          [lower, lower < min, 'M5,-4L0,0L5,4'],
          [upper, upper > max, 'M-5,-4L0,0L-5,4'],
        ]) {
          if (outside) {
            clipped = true;
            g.append('path').attr('d', arrow).attr('transform', `translate(${x(value)},0)`).attr('fill', 'none').attr('stroke', measure.color);
          } else if (value >= min && value <= max) {
            g.append('line').attr('x1', x(value)).attr('x2', x(value)).attr('y1', -4).attr('y2', 4).attr('stroke', measure.color);
          }
        }
        if (fit.growth >= min && fit.growth <= max) {
          g.append('path').attr('d', symbol(measure)).attr('transform', `translate(${x(fit.growth)},0)`)
            .attr('fill', measure.color).attr('stroke', 'white').attr('stroke-width', 1);
        }
        g.append('title').text(`${measure.label}: ${exactFit(fit)}`);
      });
    });
    root.select('.growth-range-note').property('hidden', !clipped);
  }

  function render() {
    const mode = modeSelect.value;
    legend.property('hidden', measure => mode !== 'all' && measure.key !== 'ratio');
    results = growthResults(data.accelerators, state, mode);
    root.select('.growth-context').text(`${state.segment === 'all' ? 'All segments' : state.segment} · ${state.manufacturers === null ? 'All manufacturers' : `${state.manufacturers.length} manufacturers`} · ${state.dateRange[0] ?? 'earliest'}–${state.dateRange[1] ?? 'latest'} · screened rows ${state.includeUncertain ? 'included' : 'excluded'}. ${mode === 'all' ? 'Separate paired sample per precision; all five rows remain visible.' : `Shared sample: ${results[0].rows.length} chips, ${results[0].period}. Both formats required; deduplicated on ${PRECISIONS[results[0].precision].label}. Only FLOP/byte is plotted.`}`);
    const selected = results.find(d => d.precision === state.precision);
    root.select('.growth-selected').text(selected ? `${PRECISIONS[selected.precision].label}: ${selected.reason ?? `FLOP/byte ${factor(selected.fits.ratio.growth)} per two years [${selected.fits.ratio.interval.map(v => factor(v)).join(' – ')}], n = ${selected.rows.length}.`}` : `Explorer precision: ${PRECISIONS[state.precision].label}. Choose a visible row to compare it in Explorer.`);
    const tableRows = root.select('.growth-values tbody').selectAll('tr').data(results, d => d.precision).join('tr');
    tableRows.each(function(result) {
      const row = d3.select(this);
      row.selectAll('*').remove();
      row.append('th').attr('scope', 'row').text(`${PRECISIONS[result.precision].label} · n = ${result.rows.length} · ${result.period}`);
      measures.forEach(m => row.append('td').attr('data-label', m.label).text(result.reason ?? exactFit(result.fits[m.key])));
    });
    root.select('.growth-membership > div').selectAll('p').data(results, d => d.precision).join('p')
      .text(d => `${PRECISIONS[d.precision].label}: ${d.rows.map(row => row.chip_id).join(', ') || 'No chips'}`);
    draw();
  }
  modeSelect.addEventListener('change', () => { if (state) render(); });
  new ResizeObserver(entries => {
    const measured = entries[0].contentRect.width;
    if (measured > 0 && measured !== width) {
      width = measured;
      requestAnimationFrame(draw);
    }
  }).observe(container);
  return nextState => { state = nextState; render(); };
}
