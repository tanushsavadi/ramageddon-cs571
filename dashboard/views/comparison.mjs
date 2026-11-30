import { PRECISIONS } from '../state.mjs';
import {
  MEASURES, SOURCE_LABELS, comparisonRows, configurationSwaps, ratioRanking, rowExtent, shortlistDomain,
} from './comparison-data.mjs';
import {
  DEFAULT_MODEL, DEFAULT_STORAGE, STORAGE_FORMATS, findModel, modelChoices, weightRows, weightsGB,
} from './model-weights-data.mjs';

const ROW_HEIGHT = 34;
const AXIS_HEIGHT = 30;
const AXIS_GAP = 4;
const PLOT_TOP = 36;
const LABEL_WIDTH = 190;
const STATUS_TEXT = { missing: 'Not reported', excluded: 'Excluded', withheld: 'Withheld' };
const BASIS_FIELDS = [
  ['fp16_basis', 'FP16/BF16'], ['fp8_basis', 'FP8'], ['fp4_basis', 'FP4'],
  ['bandwidth_basis', 'Bandwidth'], ['memory_basis', 'Capacity'],
];

const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, ch =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);

export function formatValue(value) {
  if (!Number.isFinite(value)) return '—';
  const abs = Math.abs(value);
  const digits = abs >= 100 ? 1 : abs >= 1 ? 3 : 4;
  return Number(value.toFixed(digits)).toLocaleString('en-US', { maximumFractionDigits: digits });
}

function formatWeight(value) {
  if (value < 1) return `${(value * 1000).toLocaleString('en-US', { maximumSignificantDigits: 4 })} MB`;
  return `${value.toLocaleString('en-US', { maximumFractionDigits: 1 })} GB`;
}
const formatCount = value => value.toLocaleString('en-US');

function cellText(cell) {
  if (cell.status === 'ok') return formatValue(cell.value) + (cell.format ? ` (${cell.format})` : '');
  return STATUS_TEXT[cell.status] ?? 'Unavailable';
}

export function mount(container, { d3, data, actions }) {
  container.classList.add('comparison');
  container.innerHTML = `
    <link rel="stylesheet" href="${new URL('./comparison.css', import.meta.url).href}">
    <div class="comparison-head">
      <h2>Chip comparison and model weights</h2>
      <p class="note">Compare a shortlist at the arithmetic precision you plan to run, then check how many chips
        a model's weights need. Add chips in <a href="#hardware">Hardware trends</a>.</p>
    </div>
    <div class="comparison-bar">
      <p class="comparison-precision">Arithmetic precision <strong data-precision-label></strong>
        <a href="#hardware">Change</a></p>
      <ul class="comparison-shortlist" aria-label="Shortlisted chips. Use the up and down arrow keys to inspect."></ul>
      <button type="button" class="comparison-clear" data-clear>Clear shortlist</button>
    </div>
    <p class="comparison-empty" data-empty hidden>No chips are shortlisted. Open
      <a href="#hardware">Hardware trends</a> and select accelerators to compare them here.</p>

    <section class="comparison-t1" data-t1 aria-labelledby="comparison-t1-title">
      <h3 id="comparison-t1-title">Which shortlisted chip needs the most arithmetic per byte?</h3>
      <p class="comparison-finding" data-finding></p>
      <div class="comparison-key note" aria-hidden="true">
        <span><svg width="12" height="12"><circle cx="6" cy="6" r="4.5" class="comparison-epoch"/></svg> Epoch snapshot</span>
        <span><svg width="12" height="12"><circle cx="6" cy="6" r="4.2" class="comparison-epoch is-screened"/></svg> Screened compute</span>
        <span><svg width="14" height="14"><path d="M7 1.5 12.5 7 7 12.5 1.5 7Z" class="comparison-official"/></svg> Official NVIDIA configuration</span>
        <span><svg width="22" height="10"><line x1="1" x2="21" y1="5" y2="5" class="comparison-range"/></svg> Range across sources</span>
      </div>
      <div class="comparison-plots" data-plots>
        <svg class="chart comparison-chart" role="img" aria-labelledby="comparison-chart-title comparison-chart-desc">
          <title id="comparison-chart-title">Shortlisted chips on four aligned measures</title>
          <desc id="comparison-chart-desc">One row per shortlisted chip in shortlist order. Each column is one measure on its own logarithmic scale. Exact values are in the inspector and the specification table.</desc>
        </svg>
      </div>
      <p class="note">Each column has its own log scale fitted to the shortlist, so equal distances mean equal ratios.
        Scales stay fixed when precision changes. Values are reported peaks, not measured performance.</p>
      <div class="comparison-inspector" data-inspector aria-live="polite"></div>
      <details class="comparison-table-wrap">
        <summary>Exact specifications table</summary>
        <div class="comparison-table-scroll">
          <table class="comparison-table">
            <caption data-table-caption></caption>
            <thead><tr>
              <th scope="col">Chip</th><th scope="col">Source and configuration</th>
              <th scope="col">FLOP/byte</th><th scope="col">Compute (TFLOP/s)</th>
              <th scope="col">Bandwidth (TB/s)</th><th scope="col">Capacity (GB)</th><th scope="col">Data limits</th>
            </tr></thead>
            <tbody data-table></tbody>
          </table>
        </div>
      </details>
    </section>

    <section class="comparison-weights" aria-labelledby="comparison-weights-title">
      <h3 id="comparison-weights-title">How many chips just to hold a model's weights?</h3>
      <div class="comparison-weights-controls">
        <label class="field comparison-model-field">Model
          <input type="search" list="comparison-model-list" autocomplete="off" spellcheck="false"
            aria-describedby="comparison-model-help" data-model-input>
          <datalist id="comparison-model-list"></datalist>
        </label>
        <fieldset class="comparison-storage">
          <legend>Weight storage format</legend>
          ${Object.entries(STORAGE_FORMATS).map(([key, format]) => `
            <label><input type="radio" name="comparison-storage" value="${key}"> ${format.label}
              <span class="note">${format.bytes} B/param</span></label>`).join('')}
        </fieldset>
      </div>
      <p class="note" id="comparison-model-help">Type a model name from Epoch's notable models. Storage format is
        independent of the arithmetic precision above and does not imply that a chip computes natively in it.</p>
      <div class="comparison-model-readout" data-model-readout></div>
      <div class="comparison-table-scroll">
        <table class="comparison-table comparison-weights-table">
          <caption data-weights-caption></caption>
          <thead><tr>
            <th scope="col">Chip</th><th scope="col">Off-chip capacity (GB)</th>
            <th scope="col">Minimum chips for weights</th>
          </tr></thead>
          <tbody data-weights></tbody>
        </table>
      </div>
      <p class="comparison-caveat"><strong>Weights-only lower bound.</strong> Chips = ⌈weights ÷ capacity⌉ with
        weights = parameters × bytes per parameter ÷ 10<sup>9</sup> (decimal GB). Mixture-of-experts models use total
        parameters. Serving and training also need memory for activations, KV cache, packing metadata and runtime
        overhead, and depend on how the model is parallelized.</p>
      <p class="comparison-status" role="status" data-status></p>
    </section>`;

  const $ = selector => container.querySelector(selector);
  const shortlist = $('.comparison-shortlist');
  const plots = $('[data-plots]');
  const svg = d3.select($('.comparison-chart'));
  const chart = svg.append('g');
  const modelInput = $('[data-model-input]');
  const status = $('[data-status]');

  const datalist = $('#comparison-model-list');
  for (const model of modelChoices(data.models)) datalist.append(new Option(model.model));

  let state = null;
  let rows = [];
  let inspectedId = null;
  let model = data.modelsByName.get(DEFAULT_MODEL) ?? null;
  let storage = DEFAULT_STORAGE;
  let width = 0;
  modelInput.value = model?.model ?? '';
  container.querySelector(`input[value="${storage}"]`).checked = true;

  const emptyLink = $('[data-empty] a');
  $('[data-clear]').addEventListener('click', () => {
    actions.clearSelection();
    emptyLink.focus();
    announce('Shortlist cleared.');
  });

  shortlist.addEventListener('click', event => {
    const remove = event.target.closest('[data-remove]');
    if (remove) {
      const id = remove.dataset.remove;
      const index = state.selectedChipIds.indexOf(id);
      const name = data.chipsById.get(id)?.name ?? id;
      actions.toggleChip(id);
      announce(`Removed ${name} from the shortlist.`);
      const buttons = [...shortlist.querySelectorAll('[data-inspect]')];
      const next = buttons[Math.min(index, buttons.length - 1)];
      if (next) setInspected(next.dataset.inspect);
      (next ?? emptyLink).focus();
      return;
    }
    const inspect = event.target.closest('[data-inspect]');
    if (inspect) setInspected(inspect.dataset.inspect);
  });

  shortlist.addEventListener('keydown', event => {
    const current = event.target.closest('[data-inspect]');
    if (!current || !['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End', 'Delete', 'Backspace'].includes(event.key)) return;
    event.preventDefault();
    const buttons = [...shortlist.querySelectorAll('[data-inspect]')];
    const index = buttons.indexOf(current);
    if (event.key === 'Delete' || event.key === 'Backspace') {
      shortlist.querySelector(`[data-remove="${CSS.escape(current.dataset.inspect)}"]`).click();
      return;
    }
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1
      : (index + (['ArrowUp', 'ArrowLeft'].includes(event.key) ? -1 : 1) + buttons.length) % buttons.length;
    buttons[next].focus();
    setInspected(buttons[next].dataset.inspect);
  });

  // Roving tab stop: the focused or inspected chip is the single tab stop in the list.
  shortlist.addEventListener('focusin', event => {
    if (!event.target.matches('[data-inspect]')) return;
    for (const button of shortlist.querySelectorAll('[data-inspect]')) button.tabIndex = button === event.target ? 0 : -1;
  });

  modelInput.addEventListener('input', () => {
    model = findModel(data.modelsByName, modelInput.value);
    renderWeights(Boolean(model));
  });
  modelInput.addEventListener('change', () => {
    model = findModel(data.modelsByName, modelInput.value);
    if (model) modelInput.value = model.model;
    renderWeights(true);
  });
  for (const radio of container.querySelectorAll('input[name="comparison-storage"]')) {
    radio.addEventListener('change', () => {
      storage = radio.value;
      renderWeights(true);
    });
  }

  const observer = new ResizeObserver(entries => {
    const next = Math.floor(entries[0].contentRect.width);
    if (next !== width) {
      width = next;
      requestAnimationFrame(renderChart);
    }
  });
  observer.observe(plots);

  function announce(text) {
    status.textContent = '';
    requestAnimationFrame(() => { status.textContent = text; });
  }

  function setInspected(id) {
    inspectedId = id;
    for (const button of shortlist.querySelectorAll('[data-inspect]')) {
      button.setAttribute('aria-pressed', String(button.dataset.inspect === id));
      button.tabIndex = button.dataset.inspect === id ? 0 : -1;
    }
    renderInspector();
    renderChart();
  }

  function renderShortlist() {
    const ids = state.selectedChipIds.filter(id => data.chipsById.has(id));
    shortlist.replaceChildren(...ids.map((id, index) => {
      const chip = data.chipsById.get(id);
      const item = document.createElement('li');
      item.innerHTML = `
        <button type="button" class="comparison-inspect" data-inspect="${escapeHTML(id)}"
          aria-pressed="${id === inspectedId}" tabindex="${id === inspectedId ? 0 : -1}">
          <span class="comparison-rank">${index + 1}</span> ${escapeHTML(chip.name)}
        </button>
        <button type="button" class="comparison-remove" data-remove="${escapeHTML(id)}"
          aria-label="Remove ${escapeHTML(chip.name)} from the shortlist">×</button>`;
      return item;
    }));
  }

  function renderFinding() {
    const finding = $('[data-finding]');
    const label = PRECISIONS[state.precision].label;
    if (!rows.length) {
      finding.textContent = '';
      return;
    }
    const { ranked, unavailable } = ratioRanking(rows);
    const parts = [];
    if (ranked.length) {
      const top = ranked[0];
      const format = top.epoch.ratio.format ? ` (${top.epoch.ratio.format})` : '';
      const tied = ranked.filter(row => row.epoch.ratio.value === top.epoch.ratio.value);
      const value = `${formatValue(top.epoch.ratio.value)} FLOP/byte`;
      if (tied.length > 1) {
        parts.push(`At ${label}, ${tied.map(row => row.chip.name).join(' and ')} tie for the highest Epoch ratio at ${value}.`);
      } else {
        parts.push(ranked.length > 1
          ? `At ${label}, ${top.chip.name} needs the most arithmetic per byte: ${value}${format} in the Epoch snapshot.`
          : `At ${label}, ${top.chip.name} has ${value}${format} in the Epoch snapshot.`);
      }
      if (ranked.length > 1) {
        const order = ranked.map((row, index) => {
          if (!index) return row.chip.name;
          const same = row.epoch.ratio.value === ranked[index - 1].epoch.ratio.value;
          return `${same ? ' = ' : ' › '}${row.chip.name}`;
        }).join('');
        parts.push(`Order from highest: ${order}.`);
      }
    }
    const swaps = configurationSwaps(rows);
    if (swaps.length) {
      parts.push(`The order depends on configuration for ${swaps.map(([a, b]) => `${a.chip.name} and ${b.chip.name}`).join('; ')}.`);
    } else if (ranked.length > 1 && ranked.some(row => row.configs.some(config => config.values.ratio.status === 'ok'))) {
      parts.push('The available official NVIDIA ratios show no order reversal.');
    }
    if (unavailable.length) parts.push(`No comparable ratio for ${unavailable.map(row => row.chip.name).join(', ')}.`);
    finding.textContent = parts.join(' ');
  }

  function renderChart() {
    chart.selectAll('*').remove();
    if (!state || !rows.length || width <= 0) {
      svg.attr('height', 0);
      return;
    }
    const ids = rows.map(row => row.id);
    const columnsPerBand = width >= 860 ? 4 : width >= 520 ? 2 : 1;
    const labelWidth = Math.min(LABEL_WIDTH, Math.max(120, width * 0.28));
    const columnWidth = (width - labelWidth) / columnsPerBand;
    const plotBottom = PLOT_TOP + rows.length * ROW_HEIGHT + AXIS_GAP;
    const bandHeight = plotBottom + AXIS_HEIGHT;
    const bands = Math.ceil(MEASURES.length / columnsPerBand);
    const gap = 18;
    svg.attr('width', width).attr('height', bands * bandHeight + (bands - 1) * gap)
      .attr('viewBox', `0 0 ${width} ${bands * bandHeight + (bands - 1) * gap}`);

    MEASURES.forEach((measure, index) => {
      const band = Math.floor(index / columnsPerBand);
      const column = index % columnsPerBand;
      const top = band * (bandHeight + gap);
      const left = labelWidth + column * columnWidth;
      const g = chart.append('g').attr('class', 'comparison-measure').attr('transform', `translate(${left},${top})`);
      const inner = columnWidth - 34;
      const domain = shortlistDomain(ids, data, measure.key);
      const x = d3.scaleLog().domain(domain ?? [1, 10]).range([8, inner]);
      const unit = `${measure.unit} · log`;
      g.append('text').attr('class', 'comparison-measure-title').attr('x', 8).attr('y', 12).text(measure.label);
      const subtitle = g.append('text').attr('class', 'comparison-measure-sub').attr('x', 8).attr('y', 27).text(unit);
      if (measure.precisionDependent) {
        subtitle.text(`${unit} · ${PRECISIONS[state.precision].label}`);
        if (subtitle.node().getComputedTextLength() > columnWidth - 16) subtitle.text(unit);
      }
      const plotTop = PLOT_TOP;
      const ticks = domain ? logTicks(domain) : [];
      g.append('g').attr('class', 'comparison-grid').selectAll('line').data(ticks).join('line')
        .attr('x1', d => x(d)).attr('x2', d => x(d)).attr('y1', plotTop).attr('y2', plotBottom);
      g.append('g').attr('class', 'axis').attr('transform', `translate(0,${plotBottom})`)
        .call(d3.axisBottom(x).tickValues(ticks).tickFormat(tickLabel).tickSizeOuter(0));

      rows.forEach((row, rowIndex) => {
        const y = plotTop + rowIndex * ROW_HEIGHT + ROW_HEIGHT / 2;
        const r = g.append('g').attr('class', `comparison-row${row.id === inspectedId ? ' is-inspected' : ''}`)
          .attr('data-chip', row.id);
        if (row.id === inspectedId) {
          r.append('rect').attr('class', 'comparison-row-band').attr('x', 0).attr('width', columnWidth - 6)
            .attr('y', y - ROW_HEIGHT / 2 + 2).attr('height', ROW_HEIGHT - 4);
        }
        const epoch = row.epoch[measure.key];
        const configs = row.configs.map(c => c.values[measure.key]).filter(cell => cell.status === 'ok');
        const extent = rowExtent(row, measure.key);
        if (!extent || !domain) {
          const cell = epoch.status !== 'ok' ? epoch : row.configs[0]?.values[measure.key] ?? epoch;
          r.append('text').attr('class', `comparison-unavailable is-${cell.status}`).attr('x', 8).attr('y', y + 4)
            .text(STATUS_TEXT[cell.status] ?? 'Unavailable');
          r.append('title').text(cell.reason ?? 'Unavailable');
          return;
        }
        if (extent[0] !== extent[1]) {
          r.append('line').attr('class', 'comparison-range').attr('x1', x(extent[0])).attr('x2', x(extent[1]))
            .attr('y1', y).attr('y2', y);
        }
        for (const cell of configs) {
          r.append('path').attr('class', 'comparison-official')
            .attr('d', d3.symbol(d3.symbolDiamond, 120)()).attr('transform', `translate(${x(cell.value)},${y})`);
        }
        if (epoch.status === 'ok') {
          r.append('circle').attr('class', `comparison-epoch${row.screened && measure.precisionDependent ? ' is-screened' : ''}`)
            .attr('cx', x(epoch.value)).attr('cy', y).attr('r', 5);
        }
        const values = [epoch.status === 'ok' ? epoch.value : null, ...configs.map(cell => cell.value)]
          .filter(value => value !== null);
        const unique = [...new Set(values.map(formatValue))];
        const label = epoch.status === 'ok' ? unique.join(' / ') : `${unique.join(' / ')} · Epoch ${STATUS_TEXT[epoch.status].toLowerCase()}`;
        const right = x(extent[1]) + 9;
        const text = r.append('text').attr('class', 'comparison-value').attr('y', y + 4).text(label);
        const labelWidth = text.node().getComputedTextLength();
        const left = x(extent[0]) - 9;
        if (right + labelWidth <= columnWidth - 4) {
          text.attr('x', right);
        } else if (left - labelWidth >= 4) {
          text.attr('x', left).attr('text-anchor', 'end');
        } else {
          text.attr('x', 4).attr('y', y + 16);
        }
        r.append('title').text(`${row.chip.name}: ${label} ${measure.unit}`);
      });
    });

    for (let band = 0; band < bands; band += 1) {
      const top = band * (bandHeight + gap) + PLOT_TOP;
      const labels = chart.append('g').attr('class', 'comparison-labels').attr('transform', `translate(0,${top})`);
      rows.forEach((row, rowIndex) => {
        const y = rowIndex * ROW_HEIGHT + ROW_HEIGHT / 2;
        const fullName = `${rowIndex + 1}. ${row.chip.name}`;
        const label = labels.append('text').attr('class', `comparison-chip-label${row.id === inspectedId ? ' is-inspected' : ''}`)
          .attr('x', labelWidth - 10).attr('y', y + 4).attr('text-anchor', 'end')
          .style('cursor', 'pointer').on('click', () => setInspected(row.id))
          .text(fullName);
        for (let limit = fullName.length - 1; limit > 1 && label.node().getComputedTextLength() > labelWidth - 14; limit -= 1) {
          label.text(truncate(fullName, limit));
        }
        label.append('title').text(row.chip.name);
        if (row.screened) {
          labels.append('text').attr('class', 'comparison-screen-tag').attr('x', labelWidth - 10).attr('y', y + 15)
            .attr('text-anchor', 'end').text('screened compute');
        }
      });
    }
  }

  function renderInspector() {
    const panel = $('[data-inspector]');
    const row = rows.find(item => item.id === inspectedId);
    if (!row) {
      panel.innerHTML = '';
      return;
    }
    const { chip } = row;
    const label = PRECISIONS[state.precision].label;
    const source = (cell, name, unit) => `
      <div><dt>${name}</dt><dd>${cell.status === 'ok'
        ? `<strong>${formatValue(cell.value)}</strong> ${unit}${cell.format ? ` · ${escapeHTML(cell.format)}` : ''}`
        : `<span class="comparison-limit is-${cell.status}">${STATUS_TEXT[cell.status]}</span> <span class="note">${escapeHTML(cell.reason)}</span>`}</dd></div>`;
    const values = cells => `<dl class="comparison-values">
      ${source(cells.ratio, `FLOP/byte · ${escapeHTML(label)}`, '')}
      ${source(cells.compute, `Compute · ${escapeHTML(label)}`, 'TFLOP/s')}
      ${source(cells.bandwidth, 'Off-chip bandwidth', 'TB/s')}
      ${source(cells.capacity, 'Off-chip capacity', 'GB')}</dl>`;
    const configs = row.configs.map(({ config, values: cells }) => {
      const basis = BASIS_FIELDS.filter(([key]) => config[key])
        .map(([key, name]) => `<li><strong>${name}:</strong> ${escapeHTML(config[key])}</li>`).join('');
      return `<div class="comparison-source is-official">
        <h5>${SOURCE_LABELS.official} · ${escapeHTML(config.chip)}, ${escapeHTML(config.configuration)}</h5>
        ${values(cells)}
        ${config.notes ? `<p class="comparison-config-note">${escapeHTML(config.notes)}</p>` : ''}
        <details><summary>How each value was derived</summary><ul class="note">${basis}</ul></details>
        <p class="note"><a href="${escapeHTML(config.source_url)}" rel="noopener" target="_blank">Official source</a>
          · accessed ${escapeHTML((config.accessed_utc ?? '').slice(0, 10))}</p>
      </div>`;
    }).join('');
    const notes = [
      row.screened && 'Screened compute: the FP8 to FP16/BF16 rate ratio departs from 2× by 5% or more, so the explorer can hide this chip. It stays in the comparison.',
      chip.bandwidth_note && `Bandwidth flag: ${chip.bandwidth_note}`,
      chip.spec_revision_note && `r2 revision: ${chip.spec_revision_note}`,
    ].filter(Boolean);
    panel.innerHTML = `
      <h4>${escapeHTML(chip.name)}</h4>
      <p class="note">${escapeHTML(chip.manufacturer ?? 'Unknown manufacturer')} · ${escapeHTML(chip.type ?? '')}
        · released ${escapeHTML(chip.release_date ?? 'date unavailable')} · ${escapeHTML(chip.segment ?? '')}</p>
      <div class="comparison-sources">
        <div class="comparison-source is-epoch">
          <h5>${SOURCE_LABELS.epoch}</h5>
          ${values(row.epoch)}
          ${chip.datasheet ? `<p class="note"><a href="${escapeHTML(chip.datasheet)}" rel="noopener" target="_blank">Datasheet in snapshot</a></p>` : ''}
        </div>
        ${configs || `<div class="comparison-source is-none"><h5>${SOURCE_LABELS.none}</h5>
          <p class="note">We audited official specifications for NVIDIA flagships only. This row uses Epoch's single value.</p></div>`}
      </div>
      ${notes.length ? `<ul class="comparison-notes">${notes.map(note => `<li>${escapeHTML(note)}</li>`).join('')}</ul>` : ''}`;
  }

  function renderTable() {
    $('[data-table-caption]').textContent = rows.length
      ? `Exact specifications at ${PRECISIONS[state.precision].label}, in shortlist order`
      : 'No chips shortlisted';
    const line = (row, sourceLabel, cells, limits, first) => `<tr${first ? ' class="comparison-first"' : ''}>
      ${first ? `<th scope="rowgroup" rowspan="${1 + row.configs.length}">${escapeHTML(row.chip.name)}${row.screened ? '<br><span class="note">Screened compute</span>' : ''}</th>` : ''}
      <td>${sourceLabel}</td>
      <td>${cellText(cells.ratio)}</td><td>${cellText(cells.compute)}</td>
      <td>${cellText(cells.bandwidth)}</td><td>${cellText(cells.capacity)}</td>
      <td class="note">${limits}</td></tr>`;
    // The ratio inherits its reason from bandwidth or compute, so list it only when nothing else explains it.
    const limitsFor = cells => {
      const parts = ['compute', 'bandwidth', 'capacity'].map(key => cells[key]).filter(cell => cell.status !== 'ok');
      if (!parts.length && cells.ratio.status !== 'ok') parts.push(cells.ratio);
      return [...new Set(parts.map(cell => cell.reason))].map(escapeHTML).join(' ');
    };
    $('[data-table]').innerHTML = rows.map(row => [
      line(row, `Epoch snapshot${row.configs.length ? '' : '<br><span class="note">No official cross-check</span>'}`,
        row.epoch, limitsFor(row.epoch), true),
      ...row.configs.map(({ config, values }) => line(row,
        `<a href="${escapeHTML(config.source_url)}" rel="noopener" target="_blank">Official · ${escapeHTML(config.configuration)}</a>`,
        values, [limitsFor(values), config.notes && escapeHTML(config.notes)].filter(Boolean).join(' '), false)),
    ].join('')).join('');
  }

  function renderWeights(fromInput = false) {
    const readout = $('[data-model-readout]');
    const weight = weightsGB(model, storage);
    const format = STORAGE_FORMATS[storage];
    if (!model) {
      readout.innerHTML = modelInput.value.trim()
        ? '<p class="comparison-limit is-missing">No unique model matches that name. Keep typing or choose a suggestion.</p>'
        : '<p class="note">Choose a model to estimate its weight memory.</p>';
    } else {
      const facts = [
        model.organization, model.publication_date && `published ${model.publication_date}`,
        model.open_weights && `open weights: ${model.open_weights}`, model.confidence && `Epoch confidence: ${model.confidence}`,
      ].filter(Boolean).map(escapeHTML).join(' · ');
      readout.innerHTML = weight === null
        ? `<h4>${escapeHTML(model.model)}</h4><p class="comparison-limit is-missing">Parameter count unavailable, so weight memory cannot be estimated.</p><p class="note">${facts}</p>`
        : `<h4>${escapeHTML(model.model)}</h4>
          <p class="comparison-weight"><strong>${formatWeight(weight)}</strong> of weights at ${format.label}</p>
          <p class="note">${formatCount(model.parameters)} total parameters × ${format.bytes} ${format.bytes === 1 ? 'byte' : 'bytes'} ÷ 10<sup>9</sup> · ${facts}</p>`;
    }
    const items = model ? weightRows(model, storage, rows) : [];
    const max = Math.max(1, ...items.map(item => item.count ?? 0));
    $('[data-weights-caption]').textContent = !rows.length
      ? 'Shortlist chips to see how many each would need.'
      : `Minimum chips to hold ${model?.model ?? 'the selected model'} at ${format.label}, weights only`;
    $('[data-weights]').innerHTML = !rows.length
      ? '<tr><td colspan="3" class="note">No chips shortlisted.</td></tr>'
      : !model ? '<tr><td colspan="3" class="note">Choose a model to calculate chip counts.</td></tr>'
      : items.map(item => `<tr class="${item.kind === 'official' ? 'is-official' : ''}">
          <th scope="row">${escapeHTML(item.label)}${item.note ? `<br><span class="note">${escapeHTML(item.note)}</span>` : ''}
            ${item.confirmedBy?.length ? `<br><span class="note">Matches official ${escapeHTML(item.confirmedBy.join(' and '))}</span>` : ''}</th>
          <td>${item.capacity === null ? '<span class="comparison-limit is-excluded">Unavailable</span>' : formatValue(item.capacity)}</td>
          <td>${item.count === null
            ? `<span class="comparison-limit is-missing">Unavailable</span> <span class="note">${escapeHTML(item.reason ?? '')}</span>`
            : `<span class="comparison-count"><span class="comparison-count-bar" style="--share:${(item.count / max).toFixed(4)}"></span><strong>≥ ${formatCount(item.count)}</strong></span>`}</td>
        </tr>`).join('');
    if (fromInput) {
      const first = items.find(item => item.count !== null);
      announce(!model ? 'No model selected.'
        : weight === null ? `${model.model}: parameter count unavailable.`
          : `${model.model} at ${format.label}: ${formatWeight(weight)} of weights.${first ? ` ${first.label} needs at least ${first.count}.` : ''}`);
    }
  }

  return function update(next) {
    state = next;
    const ids = state.selectedChipIds.filter(id => data.chipsById.has(id));
    rows = comparisonRows(ids, data, state.precision);
    if (!ids.includes(inspectedId)) inspectedId = ids[0] ?? null;
    $('[data-precision-label]').textContent = PRECISIONS[state.precision].label;
    $('[data-empty]').hidden = rows.length > 0;
    $('[data-t1]').hidden = rows.length === 0;
    $('[data-clear]').hidden = rows.length === 0;
    renderShortlist();
    renderFinding();
    renderInspector();
    renderTable();
    renderChart();
    renderWeights(false);
  };
}

function logTicks([lo, hi]) {
  const within = value => value >= lo * 0.999 && value <= hi * 1.001;
  const decades = [];
  for (let decade = Math.floor(Math.log10(lo)); decade <= Math.ceil(Math.log10(hi)); decade += 1) {
    decades.push(Number((10 ** decade).toPrecision(6)));
  }
  const major = decades.filter(within);
  if (major.length >= 3) return major;
  const fine = decades.flatMap(value => [value, value * 2, value * 5])
    .map(value => Number(value.toPrecision(6))).filter(within);
  if (fine.length <= 6) return fine;
  return decades.flatMap(value => [value, value * 3])
    .map(value => Number(value.toPrecision(6))).filter(within);
}

export function tickLabel(value) {
  return value >= 1000 ? `${Number((value / 1000).toPrecision(3))}k` : String(Number(value.toPrecision(3)));
}

function truncate(text, max) {
  return text.length > max ? `${text.slice(0, Math.max(1, max - 1))}…` : text;
}
