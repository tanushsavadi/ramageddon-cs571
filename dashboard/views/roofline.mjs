import { PRECISIONS } from '../state.mjs';
import { BANDWIDTH_EXAMPLE_IDS } from './explorer-data.mjs';
import { ROOFLINE_PRECISIONS, rooflineAt, rooflineSpec } from './roofline-data.mjs';

const INTENSITIES = [1, 10, 100, 1000].flatMap(decade =>
  [1, 1.25, 1.6, 2, 2.5, 3.2, 4, 5, 6.3, 8].map(step => Number((decade * step).toPrecision(4))),
).concat(10000);
const ANNOUNCEMENT_DELAY_MS = 230;
const X_TICKS = [1, 10, 100, 1000, 10000];
const STYLE = [
  { color: '#234e88', symbol: 'circle', width: 3.5 },
  { color: '#007963', symbol: 'square', width: 2, dash: '6 4' },
];

export function mountRoofline(container, { d3, data }) {
  container.innerHTML = `
    <summary><h2>Explain the memory wall with Roofline</h2></summary>
    <div class="roofline-body">
      <p class="note">Arithmetic intensity is how many floating-point operations a workload does per byte moved to or from off-chip memory. A chip’s ridge is the intensity where its bandwidth and compute ceilings meet. Try a hypothetical workload to see which limit binds.</p>
      <div class="roofline-controls">
        <label class="field">First accelerator <select data-chip="0"></select></label>
        <label class="field">Second accelerator <select data-chip="1"></select></label>
        <label class="field">Roofline precision <select data-precision></select></label>
      </div>
      <p class="note">Choose the example chips or use your explorer shortlist. Screened chips follow the hardware screening setting.</p>
      <div class="roofline-grid">
        <div class="roofline-plot">
          <svg class="chart" role="img" aria-labelledby="roofline-title roofline-desc">
            <title id="roofline-title">Roofline theoretical performance ceilings</title>
            <desc id="roofline-desc">On two logarithmic axes, rising lines show bandwidth limits and flat lines show compute limits. Open markers show ridge points. Filled markers on the vertical guide show the hypothetical workload. Exact values follow the chart.</desc>
          </svg>
          <p class="roofline-empty note" hidden>See the accelerator readouts for why curves are unavailable.</p>
          <label class="roofline-intensity">
            <span id="roofline-slider-label">Workload arithmetic intensity</span>
            <strong data-intensity></strong>
            <input type="range" min="0" step="1" aria-labelledby="roofline-slider-label" aria-describedby="roofline-steps">
          </label>
          <p class="note" id="roofline-steps">Equal intervals on the axis multiply intensity by ten.</p>
          <div class="roofline-key note">
            <span><strong>Rising</strong> · bandwidth limit</span>
            <span><strong>Flat</strong> · compute limit</span>
            <span><strong>Open marker</strong> · ridge</span>
            <span><strong>Filled marker</strong> · workload</span>
          </div>
        </div>
        <div class="roofline-values" role="group" aria-label="Theoretical ceiling by accelerator"></div>
      </div>
      <p class="roofline-status" role="status"></p>
      <p class="note roofline-method">Ceiling = min(peak compute, bandwidth × arithmetic intensity). At the ridge, the two limits meet. A chip’s FLOP/byte ratio gives that threshold. To judge a workload’s bottleneck, you also need its intensity and measured performance. These ceilings use reported peaks at the chosen precision. Actual performance can be much lower because of effects such as caching, latency and how well software uses the hardware. Workload intensity is hypothetical and we measured no applications. <a href="https://doi.org/10.1145/1498765.1498785">Williams, Waterman and Patterson (2009)</a></p>
    </div>`;

  const $ = selector => container.querySelector(selector);
  const selectors = [...container.querySelectorAll('[data-chip]')];
  const precision = $('[data-precision]');
  const slider = $('input');
  const status = $('[role="status"]');
  let pendingAnnouncement;
  slider.max = INTENSITIES.length - 1;
  slider.value = INTENSITIES.indexOf(100);
  for (const key of ROOFLINE_PRECISIONS) precision.add(new Option(PRECISIONS[key].label, key));
  precision.value = 'tensor16';

  const svg = d3.select($('svg'));
  const xAxis = svg.append('g');
  const yAxis = svg.append('g');
  const lines = svg.append('g');
  const guide = svg.append('line').attr('class', 'roofline-guide');
  const markers = svg.append('g');
  const xLabel = svg.append('text').attr('class', 'axis-label').attr('text-anchor', 'middle')
    .text('Arithmetic intensity (FLOP/byte · log)');
  const yLabel = svg.append('text').attr('class', 'axis-label').text('Theoretical ceiling (TFLOP/s · log)');
  const values = d3.select($('.roofline-values'));
  const format = d3.format(',.5~g');
  const formatRidge = d3.format(',.1~f');

  const examples = BANDWIDTH_EXAMPLE_IDS.filter(id => data.chipsById.has(id));
  let ids = [examples[0] ?? '', examples[1] ?? ''];
  let choices = [];
  let state;

  function syncSelects() {
    selectors.forEach((select, index) => {
      select.value = ids[index];
      for (const option of select.options) {
        option.disabled = Boolean(option.value && option.value === ids[1 - index]);
      }
    });
  }

  function updateChoices(selectedChipIds) {
    const next = [...new Set([...examples, ...selectedChipIds])];
    if (next.length === choices.length && next.every((id, index) => id === choices[index])) return;
    choices = next;
    if (!choices.includes(ids[1])) ids[1] = '';
    if (!choices.includes(ids[0])) ids[0] = choices.find(id => id !== ids[1]) ?? '';
    selectors.forEach((select, index) => {
      const empty = index === 1 || !choices.length ? [new Option(index ? 'None' : 'No available chip', '')] : [];
      select.replaceChildren(...empty, ...choices.map(id => new Option(data.chipsById.get(id).name, id)));
    });
    syncSelects();
  }

  function renderChart(rows, intensity) {
    const width = Math.floor($('.roofline-plot').clientWidth);
    if (!width || !rows.length) return;
    const height = width < 420 ? 246 : 285;
    const left = 51;
    const right = width - 24;
    if (right <= left) return;
    const top = 25;
    const bottom = height - 46;
    const x = d3.scaleLog([X_TICKS[0], X_TICKS.at(-1)], [left, right]);
    const bounds = [
      d3.min(rows, row => rooflineAt(row, X_TICKS[0]).ceiling) / 1.45,
      d3.max(rows, row => row.peak) * 1.45,
    ];
    const y = d3.scaleLog(bounds, [bottom, top]);
    const yTicks = d3.range(Math.ceil(Math.log10(bounds[0])), Math.floor(Math.log10(bounds[1])) + 1)
      .map(power => 10 ** power);
    svg.attr('viewBox', `0 0 ${width} ${height}`);
    xAxis.attr('transform', `translate(0,${bottom})`)
      .call(d3.axisBottom(x).tickValues(X_TICKS).tickSizeOuter(0).tickFormat(d3.format('~s')));
    yAxis.attr('transform', `translate(${left},0)`)
      .call(d3.axisLeft(y).tickValues(yTicks).tickSizeInner(left - right).tickSizeOuter(0).tickFormat(d3.format('~s')));
    yLabel.attr('x', left).attr('y', 14);
    xLabel.attr('x', (left + right) / 2).attr('y', height - 7);
    guide.attr('x1', x(intensity)).attr('x2', x(intensity)).attr('y1', top).attr('y2', bottom);

    const interior = value => value > X_TICKS[0] && value < X_TICKS.at(-1);
    const line = d3.line().x(([ai]) => x(ai)).y(([, ceiling]) => y(ceiling));
    lines.selectAll('path').data(rows, row => row.chip.chip_id).join('path').order()
      .attr('d', row => {
        const intensities = interior(row.ridge) ? [X_TICKS[0], row.ridge, X_TICKS.at(-1)] : [X_TICKS[0], X_TICKS.at(-1)];
        return line(intensities.map(ai => [ai, rooflineAt(row, ai).ceiling]));
      })
      .attr('fill', 'none').attr('stroke', row => row.color)
      .attr('stroke-width', row => row.width).attr('stroke-dasharray', row => row.dash ?? null);

    const points = rows.flatMap(row => {
      const workload = { ...row, ai: intensity, ceiling: rooflineAt(row, intensity).ceiling, kind: 'workload' };
      const ridge = { ...row, ai: row.ridge, ceiling: row.peak, kind: 'ridge' };
      return interior(row.ridge) ? [ridge, workload] : [workload];
    });
    markers.selectAll('path').data(points, row => `${row.chip.chip_id}/${row.kind}`).join('path').order()
      .attr('d', row => d3.symbol(row.symbol === 'circle' ? d3.symbolCircle : d3.symbolSquare,
        row.symbol === 'circle' ? 104 : 38)())
      .attr('transform', row => `translate(${x(row.ai)},${y(row.ceiling)})`)
      .attr('stroke', row => row.color).attr('stroke-width', 1.8)
      .attr('fill', row => row.kind === 'ridge' ? 'white' : row.color);
  }

  function render() {
    if (!state || !container.open) return;
    const intensity = INTENSITIES[Number(slider.value)];
    const label = `${format(intensity)} FLOP/byte`;
    slider.setAttribute('aria-valuetext', label);
    $('[data-intensity]').textContent = label;
    const rows = ids.flatMap((id, index) => {
      const chip = data.chipsById.get(id);
      if (!chip) return [];
      const spec = rooflineSpec(chip, precision.value, state.includeUncertain);
      const result = spec.reason ? null : rooflineAt(spec, intensity);
      return [{
        chip, ...spec, ...STYLE[index],
        ceilingText: result ? `${format(result.ceiling)} TFLOP/s` : '',
        limitText: result?.limit ?? spec.reason,
      }];
    });
    const ready = rows.filter(row => !row.reason);
    slider.disabled = !ready.length;
    svg.attr('hidden', ready.length ? null : '');
    $('.roofline-empty').hidden = Boolean(ready.length);
    renderChart(ready, intensity);

    const cards = values.selectAll('article').data(rows, row => row.chip.chip_id).join(enter => {
      const card = enter.append('article').attr('class', 'roofline-value');
      card.append('h3');
      card.append('p').attr('class', 'roofline-ceiling');
      card.append('p').attr('class', 'roofline-limit');
      card.append('p').attr('class', 'note roofline-spec');
      card.append('p').attr('class', 'note roofline-screen').text('Screened compute specification');
      return card;
    }).order();
    cards.style('--chip-color', row => row.color).attr('data-symbol', row => row.symbol);
    cards.select('h3').text(row => row.chip.name);
    cards.select('.roofline-ceiling').property('hidden', row => Boolean(row.reason))
      .text(row => row.ceilingText);
    cards.select('.roofline-limit').text(row => row.limitText);
    cards.select('.roofline-spec').property('hidden', row => Boolean(row.reason))
      .text(row => row.reason ? '' : `Ridge ${formatRidge(row.ridge)} FLOP/byte · ${format(row.bandwidth)} TB/s bandwidth · ${format(row.peak)} TFLOP/s peak`);
    cards.select('.roofline-screen').property('hidden', row => Boolean(row.reason) || !row.chip.uncertain_compute);
    const results = rows.map(row => [row.chip.name, row.ceilingText, row.limitText].filter(Boolean).join(', '));
    return [`${PRECISIONS[precision.value].label} at ${label}.`,
      ...results.map(result => result.endsWith('.') ? result : `${result}.`)].join(' ');
  }

  function renderAndAnnounce() {
    clearTimeout(pendingAnnouncement);
    const message = render();
    if (message && status.textContent !== message) status.textContent = message;
  }

  selectors.forEach((select, index) => select.addEventListener('change', () => {
    ids[index] = select.value;
    syncSelects();
    renderAndAnnounce();
  }));
  precision.addEventListener('change', renderAndAnnounce);
  slider.addEventListener('input', () => {
    clearTimeout(pendingAnnouncement);
    // Keep the cards current during a drag or repeated key presses. Announce when movement settles.
    if (status.textContent) status.textContent = '';
    render();
  });
  slider.addEventListener('change', () => {
    clearTimeout(pendingAnnouncement);
    pendingAnnouncement = setTimeout(renderAndAnnounce, ANNOUNCEMENT_DELAY_MS);
  });
  container.addEventListener('toggle', () => {
    if (container.open) render();
    else {
      clearTimeout(pendingAnnouncement);
      status.textContent = '';
    }
  });
  new ResizeObserver(render).observe($('.roofline-plot'));

  return next => {
    const screenChanged = state && state.includeUncertain !== next.includeUncertain;
    const [first, second] = ids;
    state = next;
    updateChoices(state.selectedChipIds);
    if (screenChanged || first !== ids[0] || second !== ids[1]) renderAndAnnounce();
    else render();
  };
}
