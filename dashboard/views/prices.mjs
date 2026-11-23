const segments = ['ddr4', 'ddr5'];
const colors = { ddr4: '#234e88', ddr5: '#9a4c13' };
export const pricePercent = value => Number.isFinite(value) ? `${value > 0 ? '+' : ''}${value.toFixed(2)}%` : 'Unavailable';
const monthLabel = date => new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(date);

export function priceSeries(prices) {
  const records = prices.filter(row => segments.includes(row.segment) && Number.isFinite(+row.monthDate));
  const dates = records.map(row => +row.monthDate);
  const months = [];
  if (dates.length) {
    const last = Math.max(...dates), date = new Date(Math.min(...dates));
    date.setUTCDate(1);
    while (+date <= last) {
      months.push(date.toISOString().slice(0, 7));
      date.setUTCMonth(date.getUTCMonth() + 1);
    }
  }
  return {
    months,
    series: segments.map(segment => {
      const byMonth = new Map(records.filter(row => row.segment === segment).map(row => [row.month, row]));
      // Explicit nulls at absent months break D3's line instead of bridging a gap.
      return { segment, rows: months.map(month => byMonth.get(month) ?? { segment, month, monthDate: new Date(`${month}-01T00:00:00Z`), median_yoy_pct: null, pairs: null, low_n_flag: false }) };
    }),
  };
}

export function mount(container, { d3, data }) {
  container.classList.add('prices');
  container.innerHTML = `
    <link rel="stylesheet" href="${new URL('./prices.css', import.meta.url).href}">
    <h2>Consumer RAM price changes</h2>
    <p class="note">Matched-product median year-over-year retail change · independent market context</p>
    <ul class="prices-legend" aria-label="RAM generations and sample markers">
      <li><svg viewBox="0 0 38 18" aria-hidden="true"><path d="M0,9H38" stroke="#234e88" stroke-width="2"/><circle cx="19" cy="9" r="4" fill="#234e88"/></svg>DDR4 · solid</li>
      <li><svg viewBox="0 0 38 18" aria-hidden="true"><path d="M0,9H38" stroke="#9a4c13" stroke-width="2" stroke-dasharray="6 4"/><path d="M15,5H23V13H15Z" fill="#9a4c13"/></svg>DDR5 · dashed</li>
      <li><svg viewBox="0 0 20 18" aria-hidden="true"><path d="M10,2L18,15H2Z" fill="white" stroke="#18243a" stroke-width="1.5"/></svg>Hollow triangle · fewer than 20 matched products</li>
    </ul>
    <p class="prices-turning note"></p>
    <svg class="prices-svg chart" role="group" aria-label="DDR4 and DDR5 matched-product year-over-year changes. Focus a point and use arrow keys to inspect months."></svg>
    <p class="prices-empty note" hidden>No matched-product observations are available.</p>
    <div class="prices-controls">
      <button type="button" class="prices-previous" aria-label="Previous price month">Previous</button>
      <label class="field">Inspect month<select class="prices-month"></select></label>
      <button type="button" class="prices-next" aria-label="Next price month">Next</button>
    </div>
    <div class="prices-inspection" role="status" aria-live="polite" aria-atomic="true">
      <h3 class="prices-inspected-month"></h3>
      <table aria-label="Selected month price changes"><thead><tr><th scope="col">RAM type</th><th scope="col">Median YoY change</th><th scope="col">Matched products</th><th scope="col">Sample status</th></tr></thead><tbody></tbody></table>
    </div>
    <p class="note prices-help">Choose a month, activate a chart point, or use Previous / Next. On a focused point, Left / Right moves by month, Up / Down switches RAM type, and Home / End moves to the first / last month. A vertical guide and outlined marks identify the selected month. Missing months remain gaps.</p>
    <p class="note prices-source">Source: <a href="https://memradar.com/data/">MemRadar</a>, frozen November 4, 2026. Each product is compared with itself a year earlier; the reported number is the median of those percentage changes. The count is matched products, not listings in a changing monthly level sample.</p>
    <details class="prices-method"><summary>Coverage and interpretation</summary>
      <p class="note">These observations describe the published retail listing sample. Different products may contribute to different months. MemRadar assembled its historical catalog in July 2026, so discontinued products can be missing (survivorship bias). Hollow triangles flag fewer than 20 matched products; they remain visible and should be interpreted cautiously.</p>
      <p class="note">The chart does not establish why prices changed, or a causal relationship between AI hardware and consumer RAM prices. Positive year-over-year change means prices exceeded the same month a year earlier; it does not locate the first month-over-month increase. Hardware precision, shortlist and filters do not affect this view.</p>
      <p class="note"><a href="../docs/audits/ddr5_price_audit.md">Matched-index audit and comparison with monthly levels</a>.</p>
    </details>`;
  const root = d3.select(container), svg = root.select('.prices-svg');
  const { months, series } = priceSeries(data.prices);
  const monthDates = months.map(month => new Date(`${month}-01T00:00:00Z`));
  const records = series.flatMap(s => s.rows).filter(row => Number.isFinite(row.median_yoy_pct));
  const select = container.querySelector('.prices-month');
  let selected = months.at(-1), width = 1000;
  let keyboardPoint = records.at(-1);
  root.select('.prices-month').selectAll('option').data(months).join('option')
    .attr('value', d => d).text(d => monthLabel(new Date(`${d}-01T00:00:00Z`)));
  root.select('.prices-turning').text(series.map(s => {
    const first = s.rows.find(row => row.median_yoy_pct > 0);
    return `${s.segment.toUpperCase()}: ${first ? `first positive published YoY observation ${monthLabel(first.monthDate)} (${pricePercent(first.median_yoy_pct)})` : 'no positive published YoY observation'}`;
  }).join(' · '));
  const symbol = row => d3.symbol().type(row.low_n_flag ? d3.symbolTriangle : row.segment === 'ddr4' ? d3.symbolCircle : d3.symbolSquare).size(row.low_n_flag ? 70 : 40)();
  let x, y;

  function inspect(month, preferredSegment = keyboardPoint?.segment) {
    selected = month;
    select.value = month ?? '';
    const index = months.indexOf(month);
    root.select('.prices-previous').property('disabled', index <= 0);
    root.select('.prices-next').property('disabled', index < 0 || index >= months.length - 1);
    root.select('.prices-inspected-month').text(month ? monthLabel(new Date(`${month}-01T00:00:00Z`)) : 'No month to inspect');
    const chosen = series.map(s => s.rows.find(row => row.month === month)).filter(Boolean);
    root.select('.prices-inspection tbody').selectAll('tr').data(chosen, d => d.segment).join('tr').each(function(row) {
      const tr = d3.select(this);
      tr.selectAll('*').remove();
      tr.append('th').attr('scope', 'row').text(row.segment.toUpperCase());
      tr.append('td').attr('data-label', 'Median YoY change').text(pricePercent(row.median_yoy_pct));
      tr.append('td').attr('data-label', 'Matched products').text(row.pairs ?? 'Unavailable');
      tr.append('td').attr('data-label', 'Sample status').attr('class', row.low_n_flag ? 'prices-low' : null)
        .text(!Number.isFinite(row.median_yoy_pct) ? 'No observation' : row.low_n_flag ? 'Low sample · fewer than 20' : '20 or more matched products');
    });
    const available = chosen.filter(row => Number.isFinite(row.median_yoy_pct));
    keyboardPoint = available.find(row => row.segment === preferredSegment) ?? available[0] ?? keyboardPoint;
    svg.selectAll('.prices-point').attr('aria-pressed', row => String(row.month === selected))
      .attr('tabindex', row => row === keyboardPoint ? 0 : -1);
    svg.selectAll('.prices-selection').data(selected && x ? [selected] : []).join('line').attr('class', 'prices-selection')
      .attr('x1', d => x(new Date(`${d}-01T00:00:00Z`))).attr('x2', d => x(new Date(`${d}-01T00:00:00Z`)))
      .attr('y1', 35).attr('y2', 325).lower();
    svg.selectAll('.prices-selected-mark').data(x ? available : [], d => d.segment).join('path')
      .attr('class', 'prices-selected-mark').attr('d', symbol)
      .attr('transform', row => `translate(${x(row.monthDate)},${y(row.median_yoy_pct)}) scale(1.9)`);
  }

  function movePoint(event, row) {
    let index = months.indexOf(row.month), segment = row.segment;
    if (['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(event.key)) {
      const direction = event.key === 'ArrowLeft' || event.key === 'End' ? -1 : 1;
      index = event.key === 'Home' ? 0 : event.key === 'End' ? months.length - 1 : index + direction;
      // Skip missing observations for point focus; the selector still inspects gaps.
      while (index >= 0 && index < months.length && !records.some(r => r.segment === segment && r.month === months[index])) index += direction;
    } else if (['ArrowUp', 'ArrowDown'].includes(event.key)) segment = segment === 'ddr4' ? 'ddr5' : 'ddr4';
    else if (['Enter', ' '].includes(event.key)) { event.preventDefault(); inspect(row.month, row.segment); return; }
    else return;
    event.preventDefault();
    const node = svg.selectAll('.prices-point').filter(r => r.segment === segment && r.month === months[index]).node();
    node?.focus();
  }

  function activatePoint(event, row) {
    // Adjacent hit targets can overlap on narrow screens. Both series share
    // the readout, so use the closest month on the time axis for pointer input.
    const [pointerX] = d3.pointer(event, svg.node());
    const month = event.detail ? months[d3.bisectCenter(monthDates, x.invert(pointerX))] : row.month;
    inspect(month, row.segment);
    if (keyboardPoint !== row && keyboardPoint?.month === month && this === document.activeElement) {
      svg.selectAll('.prices-point').filter(point => point === keyboardPoint).node()?.focus({ preventScroll: true });
    }
  }

  function draw() {
    const height = 385, left = 55, right = 24;
    const available = records.length > 0;
    root.select('.prices-empty').property('hidden', available);
    svg.property('hidden', !available).attr('viewBox', `0 0 ${width} ${height}`);
    select.disabled = !months.length;
    if (!available) { inspect(selected); return; }
    const extent = [monthDates[0], monthDates.at(-1)];
    if (+extent[0] === +extent[1]) extent[1] = d3.utcMonth.offset(extent[1], 1);
    x = d3.scaleUtc().domain(extent).range([left, width - right]);
    const min = Math.min(0, ...records.map(r => r.median_yoy_pct)), max = Math.max(0, ...records.map(r => r.median_yoy_pct));
    const pad = Math.max(5, (max - min) * .08);
    y = d3.scaleLinear().domain([min - pad, max + pad]).nice().range([325, 35]);
    const axisX = svg.selectAll('.prices-axis-x').data([null]).join('g').attr('class', 'prices-axis-x').attr('transform', 'translate(0,325)')
      .call(d3.axisBottom(x).ticks(width < 500 ? 3 : 7).tickFormat(d3.utcFormat('%b %Y')));
    axisX.selectAll('.tick text').attr('text-anchor', date => x(date) > width - right - 30 ? 'end' : x(date) < left + 30 ? 'start' : 'middle');
    svg.selectAll('.prices-axis-y').data([null]).join('g').attr('class', 'prices-axis-y').attr('transform', `translate(${left},0)`)
      .call(d3.axisLeft(y).ticks(5).tickFormat(d => `${d}%`).tickSize(-(width - left - right)));
    svg.selectAll('.prices-zero').data([null]).join('line').attr('class', 'prices-zero')
      .attr('x1', left).attr('x2', width - right).attr('y1', y(0)).attr('y2', y(0));
    svg.selectAll('.prices-zero-label').data([null]).join('text').attr('class', 'prices-zero-label')
      .attr('x', left + 7).attr('y', y(0) - (width < 500 ? 30 : 7)).text('0% · no YoY change');
    svg.selectAll('.prices-axis-title').data([null]).join('text').attr('class', 'prices-axis-title')
      .attr('x', left).attr('y', 16).text('Median YoY change (%)');
    svg.selectAll('.prices-month-title').data([null]).join('text').attr('class', 'prices-month-title')
      .attr('x', (left + width - right) / 2).attr('y', height - 5).attr('text-anchor', 'middle').text('Month');
    const line = d3.line().defined(row => Number.isFinite(row.median_yoy_pct)).x(row => x(row.monthDate)).y(row => y(row.median_yoy_pct));
    svg.selectAll('.prices-line').data(series, s => s.segment).join('path').attr('class', 'prices-line')
      .attr('data-segment', s => s.segment).attr('d', s => line(s.rows)).attr('stroke', s => colors[s.segment])
      .attr('stroke-dasharray', s => s.segment === 'ddr5' ? '7 4' : null);
    const points = svg.selectAll('.prices-point').data(records, row => `${row.segment}-${row.month}`).join(enter => {
      const point = enter.append('g').attr('class', 'prices-point').attr('role', 'button');
      point.append('circle').attr('r', 10).attr('class', 'prices-hit');
      point.append('path').attr('class', 'prices-symbol');
      return point;
    }).attr('data-month', row => row.month).attr('data-segment', row => row.segment)
      .attr('aria-label', row => `${monthLabel(row.monthDate)}, ${row.segment.toUpperCase()}, ${pricePercent(row.median_yoy_pct)}, ${row.pairs} matched products${row.low_n_flag ? ', low sample: fewer than 20' : ''}`)
      .attr('transform', row => `translate(${x(row.monthDate)},${y(row.median_yoy_pct)})`)
      .on('click', activatePoint).on('focus', (_, row) => inspect(row.month, row.segment)).on('keydown', movePoint);
    points.select('.prices-symbol').attr('d', symbol).attr('fill', row => row.low_n_flag ? 'white' : colors[row.segment]).attr('stroke', row => colors[row.segment]);
    inspect(selected);
  }
  select.addEventListener('change', () => inspect(select.value));
  container.querySelector('.prices-previous').addEventListener('click', () => inspect(months[Math.max(0, months.indexOf(selected) - 1)]));
  container.querySelector('.prices-next').addEventListener('click', () => inspect(months[Math.min(months.length - 1, months.indexOf(selected) + 1)]));
  new ResizeObserver(entries => {
    const measured = entries[0].contentRect.width;
    if (measured > 0 && measured !== width) { width = measured; draw(); }
  }).observe(container);
  draw();
  // No hardware state or actions are accepted; local selection survives navigation.
  return () => {};
}
