import { loadData } from '../dashboard/data.mjs';
import { initialState, inYearRange, matchesHardware, METRICS, PRECISIONS } from '../dashboard/state.mjs';
import { readSharedState, shareUrl } from '../dashboard/share.mjs';
import { explorerSample, hiddenReason, manufacturerSpread, memorySummary } from '../dashboard/views/explorer-data.mjs';
import { bandwidthCell, capacityCell, computeCell, officialConfigs, ratioCell } from '../dashboard/views/comparison-data.mjs';
import { guideFindings, guideState, GUIDES } from '../dashboard/views/explorer-guides.mjs';
import { drawEcosystem, drawTimeline, drawManufacturerDistribution, drawTradeoffs, tradeoffPairs, makerColor, makerGroups, makerName } from './charts.mjs';
import { mountAnalysis } from './analysis.mjs';
import { mountMatrix } from './matrix.mjs';

const d3 = globalThis.d3;
const $ = selector => document.querySelector(selector);
const svg = d3.select('#visualization');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const narrow = matchMedia('(max-width: 900px)');
const dateString = d3.utcFormat('%d %b %Y');
const shortFormats = { fp32: 'FP32', tensor16: 'Dense FP16/BF16', fp8: 'FP8', fp4: 'FP4', lowest: 'Fastest reported float' };
const fitNumber = value => value > 0 && value < .005 ? value.toExponential(2) : value.toFixed(2);
const valueNumber = new Intl.NumberFormat('en-US', { maximumFractionDigits: 3 });
const modes = {
  network: { title: 'Hardware ecosystem' },
  floorplan: { title: 'Manufacturer floorplan' },
  timeline: { title: 'Release timeline' },
  matrix: { title: 'Precision matrix' },
  growth: { title: 'Growth', subtitle: 'Peak compute, memory bandwidth and compute per byte' },
  roofline: { title: 'Roofline', subtitle: 'Theoretical peak performance at a given arithmetic intensity' },
  comparison: { title: 'Compare & plan', subtitle: 'Reported specifications and model-weight capacity' },
  prices: { title: 'RAM price context', subtitle: 'DDR4 and DDR5 · matched U.S. retail listings' },
};
const isMap = mode => mode === 'network' || mode === 'floorplan';
const guides = {
  growth: { title: 'Has compute outpaced memory?', mode: 'growth' },
  precision: { title: 'Does precision change the story?', mode: 'timeline' },
  bandwidth: { title: 'H100 vs. H200', mode: 'timeline' },
  capacity: { title: 'Find memory-rich chips', mode: 'timeline' },
  screening: { title: 'Test the FP8 trend', mode: 'timeline' },
  planning: { title: 'Can this hardware hold DeepSeek-V3?', mode: 'comparison', addIds: ['nvidia-h100-sxm5-80gb'] },
  prices: { title: 'What happened to retail RAM?', mode: 'prices' },
};
const analysisEvidence = {
  matrix: ['Coverage by precision', 'Compare reported peaks across variants. A missing cell marks an unreported value in this snapshot.', 'Select a cell for its value, status and source. Screened rows follow the hardware filters.'],
  growth: ['Two-year growth', 'Compare changes at fixed precision and each chip’s fastest reported float. Fits use deduplicated paired specifications.', 'The approximate 95% intervals show uncertainty about growth rates. The reference at 1× indicates no fitted change.'],
  roofline: ['Theoretical limits', 'Move along arithmetic intensity to see whether peak compute or memory bandwidth constrains theoretical throughput.', 'The bend marks peak FLOP per off-chip byte. The curves use reported specifications.'],
  comparison: ['Shortlist evidence', 'Compare aligned measures and inspect official configurations. For a model, choose its weight storage format in the planner.', 'Chip counts cover model weights alone. Workload memory also depends on activations, caches and runtime.'],
  prices: ['A separate retail sample', 'Compare the median year-over-year changes for matched DDR4 and DDR5 products. Inspect a month for its sample count.', 'The series tracks U.S. retail listings. Product mix and coverage change over time.'],
};

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function button(text, action, className = 'control') {
  const node = element('button', text, className);
  node.type = 'button';
  node.addEventListener('click', action);
  return node;
}

function appendMapKey(caption, floorplan) {
  const keys = floorplan
    ? [['region', 'Manufacturer group'], ['tile', 'Accelerator']]
    : [['manufacturer', 'Manufacturer'], ['accelerator', 'Accelerator'], ['link', 'Recorded link']];
  keys.push(['screened', 'Screened compute'], ['unreported', 'Peak unreported at this precision']);
  caption.append(element('strong', 'Map key', 'map-key-title'));
  for (const [shape, text] of keys) {
    const key = element('span', null, 'caption-key');
    const symbol = element('span', null, 'caption-symbol');
    symbol.dataset.shape = shape;
    symbol.setAttribute('aria-hidden', 'true');
    key.append(symbol, text);
    caption.append(key);
  }
  caption.append(element('span', floorplan ? 'Group area shows record count.' : 'Distance is schematic.', 'map-key-note'));
}

function sourceLink(label, url) {
  if (!url || !/^https?:\/\//i.test(url)) return null;
  const link = element('a', label);
  link.href = url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  return link;
}

function displayCell(cell, unit, digits) {
  if (cell.status !== 'ok') return cell.status === 'missing' ? 'Not reported' : cell.status.replace(/^./, letter => letter.toUpperCase());
  return `${digits === undefined ? valueNumber.format(cell.value) : cell.value.toFixed(digits)} ${unit}`;
}

function fact(list, label, value, status) {
  const row = element('div', null, 'fact-row');
  const dd = element('dd', value);
  if (status) dd.dataset.status = status;
  row.append(element('dt', label), dd);
  list.append(row);
}

function transform({ x = 0, y = 0, k = 1 } = {}) {
  return d3.zoomIdentity.translate(x, y).scale(k);
}

function storage(action) {
  try { return action(localStorage); } catch { return null; }
}

function start(data) {
  const { accelerators, chipsById } = data;
  const allGroups = makerGroups(accelerators);
  const shortlistKey = 'ramageddon-atlas-shortlist';
  const labels = ['key', 'all', 'minimal'];
  const yearBounds = d3.extent(accelerators, row => row.releaseDate?.getUTCFullYear());
  let candidateIds = [];
  let state = readLocation();
  let world;
  let camera = transform(history.state?.camera);
  let returnCamera = history.state?.returnCamera ?? null;
  let focusCamera = Boolean(state.inspectedId && !history.state?.camera);
  let previousGuide = null;
  let focusTrigger = null, focusMarkId = null;
  let cohort = [];
  let groups = [];
  let sample;
  let fits = [];
  let plotWidth = 0, plotHeight = 0;
  const updateMatrix = mountMatrix($('#matrix-view'), {
    data, onInspect: openChip, onPrecision: precision => commit({ precision }),
  });
  const updateAnalysis = mountAnalysis($('#analysis-view'), {
    d3, data, onInspect: openChip,
    actions: {
      setMode,
      setHardware: patch => commit(patch),
      toggleChip: id => toggleShortlist(id, false),
      clearSelection: () => commit({ selectedChipIds: [] }),
      resetFilters,
    },
  });

  function readLocation(entry = history.state) {
    const url = new URL(location.href);
    const shared = readSharedState(url.search, data);
    const hardware = shared ?? initialState();
    if (!shared) {
      const saved = entry?.shortlist ?? storage(store => JSON.parse(store.getItem(shortlistKey) ?? '[]'));
      if (Array.isArray(saved)) hardware.selectedChipIds = [...new Set(saved.filter(id => chipsById.has(id)))];
    }
    const inspectedId = url.searchParams.get('inspect');
    const labelChoice = url.searchParams.get('labels');
    const requestedMode = url.searchParams.get('mode');
    const mapMode = url.searchParams.get('map') === 'floorplan' || url.searchParams.get('layout') === 'floorplan'
      ? 'floorplan' : 'network';
    const mode = Object.hasOwn(modes, requestedMode) ? requestedMode : mapMode;
    return {
      ...hardware,
      mode,
      mapMode: isMap(mode) ? mode : mapMode,
      explorerMode: shared && url.searchParams.get('group') === 'tradeoffs' ? 'tradeoffs' : hardware.explorerMode,
      inspectedId: chipsById.has(inspectedId) ? inspectedId : null,
      labels: labels.includes(labelChoice) ? labelChoice : 'key',
      guide: Object.hasOwn(guides, url.searchParams.get('guide')) ? url.searchParams.get('guide') : null,
    };
  }

  function atlasUrl(next) {
    const url = new URL(shareUrl(location.href, next));
    url.hash = '';
    if (next.mode !== 'network') url.searchParams.set('mode', next.mode);
    if (!isMap(next.mode) && next.mapMode === 'floorplan') url.searchParams.set('map', next.mapMode);
    if (next.inspectedId) url.searchParams.set('inspect', next.inspectedId);
    if (next.labels !== 'key') url.searchParams.set('labels', next.labels);
    if (next.guide) url.searchParams.set('guide', next.guide);
    return url;
  }

  const cameraState = () => ({ camera: { x: camera.x, y: camera.y, k: camera.k }, returnCamera, shortlist: state.selectedChipIds });
  function commit(patch, options = {}) {
    const next = { ...state, ...patch };
    if (JSON.stringify(next) === JSON.stringify(state)) {
      if (options.activateGuide) {
        render(options.activateGuide);
        options.after?.();
      }
      return;
    }
    history.replaceState(cameraState(), '', location.href);
    if (options.returnCamera !== undefined) returnCamera = options.returnCamera;
    if (options.camera) camera = transform(options.camera);
    focusCamera = Boolean(options.focusCamera);
    if (next.dateRange !== state.dateRange || next.segment !== state.segment ||
        next.manufacturers !== state.manufacturers || next.includeUncertain !== state.includeUncertain) candidateIds = [];
    state = next;
    history.pushState(cameraState(), '', atlasUrl(state));
    storage(store => store.setItem(shortlistKey, JSON.stringify(state.selectedChipIds)));
    render(options.activateGuide);
    options.after?.();
  }

  addEventListener('popstate', event => {
    const previous = state;
    state = readLocation(event.state);
    candidateIds = [];
    returnCamera = event.state?.returnCamera ?? null;
    camera = transform(event.state?.camera);
    focusCamera = Boolean(state.inspectedId && !event.state?.camera);
    render();
    if (previous.inspectedId && !state.inspectedId) restoreFocus();
  });

  function filterManufacturer(name, moveFocus = false) {
    const makers = state.manufacturers?.length === 1 && state.manufacturers[0] === name ? null : [name];
    commit({ manufacturers: makers }, { camera: {}, focusCamera: Boolean(state.inspectedId) });
    if (moveFocus) $('#manufacturer summary').focus();
  }

  function openChip(id, keyboard = false, trigger = document.activeElement) {
    if (!state.inspectedId || trigger?.closest('#plot, #matrix-view')) {
      focusTrigger = trigger;
      focusMarkId = trigger?.closest('#visualization [data-chip-id]')?.dataset.chipId ?? null;
    }
    if (state.inspectedId !== id) {
      commit({ inspectedId: id }, {
        ...(state.inspectedId ? {} : { returnCamera: cameraState().camera }),
        focusCamera: true,
      });
    }
    if (keyboard || narrow.matches) $('#dossier-title')?.focus({ preventScroll: true });
  }

  function restoreFocus() {
    const triggerVisible = focusTrigger?.isConnected && focusTrigger !== document.body && focusTrigger.getClientRects().length;
    const restoredMark = focusMarkId && $(`#plot:not([hidden]) [data-chip-id="${CSS.escape(focusMarkId)}"]`);
    const target = triggerVisible ? focusTrigger : restoredMark || $('#workspace-title');
    target.focus({ preventScroll: !narrow.matches });
    focusTrigger = null;
    focusMarkId = null;
  }

  function clearFocus(toOverview = false) {
    if (!state.inspectedId) return;
    const mode = toOverview ? state.mapMode : state.mode;
    commit({ inspectedId: null, mode }, { camera: returnCamera ?? {}, returnCamera: null, after: restoreFocus });
  }

  function toggleShortlist(id, focusAction = true) {
    if (!chipsById.has(id)) return;
    const list = state.selectedChipIds;
    commit({ selectedChipIds: list.includes(id) ? list.filter(chip => chip !== id) : [...list, id] }, {
      after: focusAction ? () => $('#shortlist-action')?.focus({ preventScroll: true }) : undefined,
    });
  }

  function setMode(mode, focus = false) {
    if (!Object.hasOwn(modes, mode)) return;
    const newMap = isMap(mode) && state.mapMode !== mode;
    commit({ mode, ...(isMap(mode) ? { mapMode: mode } : {}) }, {
      ...(newMap ? { camera: {}, returnCamera: null } : {}),
      focusCamera: isMap(mode) && Boolean(state.inspectedId),
      after: focus ? () => $('#workspace-title').focus({ preventScroll: !narrow.matches }) : undefined,
    });
  }

  function resetFilters() {
    const { manufacturers, segment, precision, includeUncertain, dateRange, metric, explorerMode } = initialState();
    commit({ manufacturers, segment, precision, includeUncertain, dateRange, metric, explorerMode, guide: null }, { camera: {} });
  }

  function setYears(dateRange) {
    if (dateRange.every((value, index) => value === state.dateRange[index])) return;
    commit({ dateRange }, { camera: {}, focusCamera: Boolean(state.inspectedId) });
  }

  function chooseCandidates(ids) {
    candidateIds = ids;
    renderCandidateTools();
    renderContext(chipsById.get(state.inspectedId));
    renderPlot();
  }

  function renderCandidateTools() {
    const size = candidateIds.length;
    $('#candidate-shortlist').textContent = size ? `Shortlist ${size} candidate${size === 1 ? '' : 's'}` : 'Shortlist candidates';
    $('#candidate-shortlist').disabled = !size;
    $('#clear-candidates').hidden = !size;
    $('#tradeoff-candidate').value = '';
  }

  const zoom = d3.zoom().scaleExtent([.75, 5]).clickDistance(5)
    .filter(event => (!event.ctrlKey || event.type === 'wheel') && !event.button)
    .on('zoom', event => { camera = event.transform; world?.attr('transform', camera); })
    .on('end', () => {
      // Replace only the camera on this history entry. Panning is not a new navigation.
      history.replaceState({ ...history.state, ...cameraState() }, '', location.href);
    });

  function moveCamera(action, value) {
    svg.interrupt();
    const target = motion.matches ? svg : svg.transition().duration(340).ease(d3.easeCubicOut);
    action(target, value);
  }

  function renderPlot() {
    const plot = $('#plot');
    if (plot.hidden) return;
    const width = plot.clientWidth;
    const height = plot.clientHeight;
    if (width < 200 || height < 150) return;
    plotWidth = width;
    plotHeight = height;
    const map = isMap(state.mode);
    svg.interrupt().on('.zoom', null).selectAll('*').remove();
    svg.attr('viewBox', `0 0 ${width} ${height}`).classed('is-map', map)
      .attr('aria-label', map ? 'Accelerators by manufacturer. Use arrow keys to move between variants.' :
        state.explorerMode === 'tradeoffs' ? 'Accelerator memory capacity and bandwidth.' :
        state.explorerMode === 'vendor' ? 'Manufacturer distributions. Ranges and medians are also listed in evidence.' :
        'Accelerators by release date. Use arrow keys to move between variants.');
    world = svg.append('g');
    const options = { state: { ...state, layout: state.mapMode }, width, height, onChip: openChip,
      onMaker: filterManufacturer, onBrush: setYears, onCandidates: chooseCandidates, candidateIds };
    const message = $('#plot-message');
    const marks = map ? cohort.length : state.explorerMode === 'tradeoffs' ? tradeoffPairs(cohort).length : sample.points.length;
    message.hidden = Boolean(marks);
    message.textContent = !marks ? 'No eligible records. Change the filters or choose another metric.' : '';
    if (map) {
      zoom.extent([[0, 0], [width, height]]);
      svg.call(zoom).on('dblclick.zoom', null);
      const selected = drawEcosystem(world, groups, options);
      const saved = camera;
      svg.call(zoom.transform, saved);
      if (focusCamera && selected) {
        const k = state.mapMode === 'floorplan' ? 1.27 : 1.65;
        const x = state.mapMode === 'floorplan' ? selected.x : (selected.x * 2 + selected.hub.x) / 3;
        const y = state.mapMode === 'floorplan' ? selected.y : (selected.y * 2 + selected.hub.y) / 3;
        moveCamera(zoom.transform, d3.zoomIdentity.translate(width * .51 - x * k, height * .51 - y * k).scale(k));
      }
    } else if (state.explorerMode === 'vendor') {
      drawManufacturerDistribution(world, sample, accelerators, options);
    } else if (state.explorerMode === 'tradeoffs') {
      drawTradeoffs(world, cohort, options);
    } else {
      drawTimeline(world, sample, accelerators, fits, options);
    }
    focusCamera = false;
  }

  function renderContext(chip) {
    const target = $('#context-content');
    target.replaceChildren();
    document.body.toggleAttribute('data-inspecting', Boolean(chip));
    $('#dossier-close').hidden = !chip;
    $('#snapshot-id').hidden = Boolean(chip);
    $('#context-type').textContent = chip ? 'Accelerator dossier' : isMap(state.mode) ? 'Snapshot overview' : `${modes[state.mode].title} evidence`;
    if (chip) {
      const name = element('h2', chip.name);
      name.id = 'dossier-title';
      name.tabIndex = -1;
      const compute = computeCell(chip, state.precision);
      const ratio = ratioCell(chip, state.precision);
      const bandwidth = bandwidthCell(chip);
      const capacity = capacityCell(chip);
      const format = compute.format ?? shortFormats[state.precision];
      target.append(name, element('p', [makerName(chip.manufacturer), chip.type, chip.releaseDate ? dateString(chip.releaseDate) : 'Undated']
        .filter(Boolean).join(' · '), 'chip-meta'));
      if (ratio.status === 'ok') {
        const lead = element('p', ratio.value.toFixed(1), 'dossier-lead');
        lead.append(' ', element('small', 'FLOP/byte'));
        target.append(lead, element('p', `Peak compute per byte · ${format}`));
      }
      const facts = element('dl', null, 'fact-block');
      if (ratio.status !== 'ok') fact(facts, 'Compute per byte', displayCell(ratio, 'FLOP/byte'), ratio.status);
      fact(facts, `Peak · ${format}`, displayCell(compute, 'TFLOP/s'), compute.status);
      fact(facts, 'Off-chip bandwidth', displayCell(bandwidth, 'TB/s'), bandwidth.status);
      fact(facts, 'Off-chip capacity', displayCell(capacity, 'GB'), capacity.status);
      target.append(facts);

      const selected = state.selectedChipIds.includes(chip.chip_id);
      const actions = element('div', null, 'action-row');
      const shortlist = button(selected ? 'Remove from shortlist' : 'Add to shortlist', () => toggleShortlist(chip.chip_id));
      shortlist.id = 'shortlist-action';
      const onTimeline = state.mode === 'timeline';
      actions.append(shortlist, button(onTimeline ? 'Locate on map' : 'View timeline',
        () => setMode(onTimeline ? state.mapMode : 'timeline', true)));
      if (state.mode !== 'matrix') actions.append(button('View precision matrix', () => setMode('matrix', true), 'text-button'));
      if (state.guide === 'bandwidth' && state.mode !== 'roofline') actions.append(button('Open Roofline', () => setMode('roofline', true), 'text-button'));
      target.append(actions);
      if (onTimeline && state.explorerMode === 'time') {
        const point = sample.points.find(row => row.chip.chip_id === chip.chip_id);
        const peers = point ? sample.points.filter(row => row !== point && row.value === point.value &&
          row.chip.release_date === chip.release_date) : [];
        if (peers.length) {
          const list = element('ul', null, 'candidate-list');
          for (const { chip: peer } of peers) {
            const item = element('li');
            item.append(button(peer.name, () => openChip(peer.chip_id, true), 'text-button'));
            list.append(item);
          }
          target.append(element('h3', 'Other variants at this point', 'subsection'), list);
        }
      }
      if (state.mode === 'timeline' && state.explorerMode === 'time' && fits.length) {
        target.append(element('h3', 'Fitted change', 'subsection'), fitValues());
      }

      const inCohort = cohort.some(row => row.chip_id === chip.chip_id);
      const hidden = state.mode === 'timeline' && state.explorerMode === 'time' ? hiddenReason(chip, state) :
        state.mode === 'timeline' && state.explorerMode === 'tradeoffs' && !tradeoffPairs(cohort).some(row => row.chip.chip_id === chip.chip_id)
          ? 'This variant is outside the paired memory sample.'
          : (isMap(state.mode) || state.mode === 'matrix') && !inCohort ? 'Outside the current hardware filters.' : null;
      if (hidden) target.append(element('p', hidden, 'screen-note'));
      if (onTimeline && state.explorerMode === 'time' && !hidden && ['capacity', 'bandwidth'].includes(state.metric)) {
        const point = sample.points.find(row => row.chip.chip_id === chip.chip_id);
        const { median } = memorySummary(sample.points);
        if (point && median !== null) {
          const unit = METRICS[state.metric].unit;
          const difference = point.value - median;
          const comparison = difference === 0 ? 'At the cohort median' :
            `${valueNumber.format(Math.abs(difference))} ${unit} ${difference > 0 ? 'above' : 'below'} the cohort median`;
          target.append(element('p', `${comparison} (${valueNumber.format(median)} ${unit}, n = ${sample.points.length}).`));
        }
      }
      if (chip.uncertain_compute) target.append(element('p', 'Screened compute record. Check the source before using the reported peak.', 'screen-note'));
      const precisionList = element('ul', null, 'precision-list');
      for (const key of ['fp32', 'tensor16', 'fp8', 'fp4']) {
        const cell = computeCell(chip, key);
        const row = element('li');
        row.append(element('span', shortFormats[key]), element('span', displayCell(cell, 'TFLOP/s')));
        precisionList.append(row);
      }
      target.append(element('h3', 'Reported peaks', 'subsection'), precisionList);

      const sources = element('ul', null, 'sources');
      for (const config of officialConfigs(chip, data.official)) {
        const link = sourceLink(config.configuration ?? config.chip, config.source_url);
        if (link) {
          const li = element('li');
          li.append(link);
          sources.append(li);
        }
      }
      const raw = sourceLink('Snapshot record source', chip.datasheet);
      if (raw && ![...sources.querySelectorAll('a')].some(link => link.href === raw.href)) {
        const li = element('li');
        li.append(raw);
        sources.append(li);
      }
      if (sources.children.length) target.append(element('h3', 'Specification sources', 'subsection'), sources);
      for (const note of new Set([chip.bandwidth_note, chip.spec_revision_note, ...[bandwidth, capacity]
        .filter(cell => cell.status === 'excluded').map(cell => cell.reason)].filter(Boolean))) {
        target.append(element('p', note));
      }
      target.append(element('p', 'Theoretical peak specifications from the frozen snapshot.'));
      return;
    }

    if (state.mode === 'timeline') {
      renderTimelineEvidence(target);
    } else if (Object.hasOwn(analysisEvidence, state.mode)) {
      const [title, lead, note] = analysisEvidence[state.mode];
      target.append(element('h2', title), element('p', lead), element('p', note, 'subsection'));
      if (state.mode === 'prices') target.append(element('p', 'Retail series and accelerator specifications are sampled separately.'));
      if (state.mode === 'roofline') target.append(element('p', state.guide === 'bandwidth'
        ? 'The investigation opens with H100 SXM5 and H200 SXM. Use the accelerator selectors to try another pair.'
        : 'Compare up to two accelerators. The first eligible shortlisted variants seed the chart.'));
    } else {
      target.append(element('h2', 'Has compute outpaced memory?'),
        element('p', 'Explore the accelerators behind the trend, then test how the answer changes with numerical precision.'));
      const facts = element('dl', null, 'fact-block');
      fact(facts, 'Variants in view', String(cohort.length));
      fact(facts, 'Named manufacturers', String(groups.filter(group => group.name).length));
      fact(facts, `Reporting ${shortFormats[state.precision]}`, String(cohort.filter(chip => computeCell(chip, state.precision).status === 'ok').length));
      target.append(facts, element('h3', 'Largest groups in view'));
      const makers = element('ul', null, 'maker-list');
      for (const group of groups.slice(0, 6)) {
        const li = element('li');
        const pick = button(null, () => filterManufacturer(group.name), '');
        const dot = element('span', null, 'maker-dot');
        const label = element('span', makerName(group.name));
        const bar = element('span', null, 'maker-bar');
        const fill = element('b');
        fill.style.width = `${100 * group.chips.length / groups[0].chips.length}%`;
        bar.append(fill);
        label.append(bar);
        pick.style.setProperty('--maker', makerColor(group.name));
        pick.append(dot, label, element('span', String(group.chips.length)));
        li.append(pick);
        makers.append(li);
      }
      target.append(makers,
        element('p', 'Select a manufacturer to narrow the map.', 'subsection'),
        element('p', 'Record counts describe the snapshot’s coverage.'));
    }
  }

  function fitValues() {
    const values = element('dl', null, 'fit-values');
    for (const { fit, label } of fits) {
      values.append(element('dt', label), element('dd', fit
        ? `${fitNumber(fit.growth)}× per two years · n = ${fit.n}\nApprox. 95% interval ${fit.interval.map(fitNumber).join('–')}×`
        : 'Fit unavailable for this sample'));
    }
    return values;
  }

  function renderTimelineEvidence(target) {
    if (state.explorerMode === 'tradeoffs') {
      const count = tradeoffPairs(cohort).length;
      target.append(element('h2', 'Capacity and bandwidth'),
        element('p', `${count} of ${cohort.length} eligible variants have both comparable off-chip measures.`),
        element('p', 'Drag a rectangle or choose variants from the list. Add the candidates to your shortlist to compare their exact specifications.'));
      if (candidateIds.length) {
        const list = element('ul', null, 'candidate-list');
        for (const id of candidateIds) {
          const item = element('li');
          item.append(button(chipsById.get(id).name, event => openChip(id, true, event.currentTarget), 'text-button'));
          list.append(item);
        }
        target.append(element('h3', `${candidateIds.length} candidates`, 'subsection'), list);
      }
      return;
    }
    if (state.explorerMode === 'vendor') {
      target.append(element('h2', 'Manufacturer distributions'),
        element('p', 'The line spans the lowest and highest observations. A dot marks the median. Groups share one log scale.'));
      const summary = element('dl', null, 'fit-values');
      for (const group of manufacturerSpread(sample.points)) {
        summary.append(element('dt', `${group.name} · n = ${group.count}`), element('dd',
          `${valueNumber.format(group.min)}–${valueNumber.format(group.max)} ${METRICS[state.metric].unit} · median ${valueNumber.format(group.median)}`));
      }
      target.append(summary);
      return;
    }
    target.append(element('h2', state.guide && guides[state.guide].mode === 'timeline' ? guides[state.guide].title : 'What changed over time?'));
    if (state.metric === 'ratio') {
      target.append(fitValues());
      if (state.guide === 'precision' || state.precision === 'lowest') {
        target.append(element('p', 'Precision cohorts differ. These fits describe the observed samples and cannot isolate the effect of precision.'));
      }
      if (state.precision === 'fp8') target.append(element('p', guideFindings(data, 'screening').note));
    }
    if (['capacity', 'bandwidth'].includes(state.metric) && sample.points.length) {
      const { ranked, median } = memorySummary(sample.points);
      const unit = METRICS[state.metric].unit;
      const rankings = element('ol', null, 'rankings');
      for (const { chip, value } of ranked.slice(0, 6)) {
        const row = element('li');
        row.append(button(chip.name, event => openChip(chip.chip_id, true, event.currentTarget), 'text-button'),
          element('span', `${valueNumber.format(value)} ${unit}`));
        rankings.append(row);
      }
      target.append(element('h3', 'Highest reported values', 'subsection'),
        element('p', `Cohort median ${valueNumber.format(median)} ${unit}`), rankings);
    }
    if (state.guide === 'bandwidth') target.append(element('p', guideFindings(data, 'bandwidth').note));
    const coverage = element('dl', null, 'fact-block');
    fact(coverage, 'Dated candidates', String(sample.counts.candidates));
    fact(coverage, 'Plotted variants', String(sample.points.length));
    fact(coverage, 'Metric missing', String(sample.counts.missing));
    fact(coverage, 'Memory specs excluded', String(sample.counts.excluded));
    fact(coverage, 'Undated', String(sample.counts.undated));
    if (sample.screenedOmitted) fact(coverage, 'Screened records omitted', String(sample.screenedOmitted));
    target.append(coverage, element('p', 'Fit sample sizes count distinct paired specifications. Marks show reported release dates and theoretical peaks.'));
  }

  function renderShortlist() {
    const list = $('#shortlist');
    list.replaceChildren();
    $('#shortlist-count').textContent = state.selectedChipIds.length;
    for (const id of state.selectedChipIds) {
      const chip = chipsById.get(id);
      const row = element('li');
      const remove = button('Remove', () => toggleShortlist(id, false));
      remove.setAttribute('aria-label', `Remove ${chip.name} from shortlist`);
      row.append(button(chip.name, event => openChip(id, true, event.currentTarget)), remove);
      list.append(row);
    }
    if (!list.children.length) list.append(element('li', 'No variants shortlisted.'));
    const compare = $('#compare');
    compare.hidden = !state.selectedChipIds.length;

  }

  function render(activatedGuide) {
    const { mode } = state;
    const map = isMap(mode);
    const timeline = mode === 'timeline';
    const tradeoffs = timeline && state.explorerMode === 'tradeoffs';
    const vendor = timeline && state.explorerMode === 'vendor';
    const matrix = mode === 'matrix';
    const analysis = !map && !timeline && !matrix;
    document.documentElement.dataset.atlasMode = mode;
    const chip = chipsById.get(state.inspectedId);
    cohort = accelerators.filter(row => matchesHardware(row, state) &&
      (state.dateRange.every(value => value === null) || inYearRange(row, state.dateRange)));
    groups = makerGroups(cohort);
    sample = explorerSample(accelerators, state);
    fits = [];
    if (timeline && state.metric === 'ratio') {
      if (state.precision === 'fp8') {
        fits = [
          { fit: explorerSample(accelerators, { ...state, includeUncertain: true }).fit, label: 'Screened records included' },
          { fit: explorerSample(accelerators, { ...state, includeUncertain: false }).fit, label: 'Screened records excluded', secondary: true },
        ];
      } else fits = [{ fit: sample.fit, label: 'Fitted change in FLOP/byte' }];
    }

    const range = state.dateRange.some(value => value !== null) ? `${state.dateRange[0] ?? 'Earliest'}–${state.dateRange[1] ?? 'Latest'}` : '';
    const dateRange = range ? ` · ${range}` : '';
    $('#workspace-title').textContent = vendor ? 'By manufacturer' : tradeoffs ? 'Memory tradeoffs' : modes[mode].title;
    $('#stage-subtitle').textContent = map || matrix ? `${cohort.length} variants · ${groups.filter(group => group.name).length} manufacturers${dateRange}`
      : tradeoffs ? `${tradeoffPairs(cohort).length} paired memory records${dateRange}`
      : timeline ? `${METRICS[state.metric].label} · ${shortFormats[state.precision]} · ${sample.points.length} variants${dateRange}`
      : modes[mode].subtitle;
    $('#map-hint').hidden = !map || Boolean(chip);
    $('#unfocus').hidden = !chip || (!map && !timeline);
    $('#labels-control').hidden = !map;
    $('#metric-control').hidden = !timeline || tradeoffs;
    $('#timeline-group-control').hidden = !timeline;
    $('#timeline-group').value = state.explorerMode;
    $('#zoom-controls').hidden = !map;
    $('#plot').hidden = !map && !timeline;
    $('#matrix-view').hidden = !matrix;
    $('#analysis-view').hidden = !analysis;
    $('.filters').hidden = mode === 'prices';
    $('#labels').value = state.labels;
    $('#metric').value = state.metric;
    $('#manufacturer-label').textContent = state.manufacturers === null ? 'All' :
      state.manufacturers.length === 1 ? makerName(state.manufacturers[0]) : `${state.manufacturers.length} selected`;
    $('#manufacturer-choices').querySelectorAll('input').forEach(input => {
      input.checked = state.manufacturers === null || state.manufacturers.includes(input.value);
    });
    $('#segment').value = state.segment;
    $('#precision').value = state.precision;
    $('#screen').checked = state.includeUncertain;
    $('#date-label').textContent = range || 'All';
    $('#date-from').value = state.dateRange[0] ?? '';
    $('#date-through').value = state.dateRange[1] ?? '';
    $('#clear-years').hidden = !range;
    const browse = $('#browse-variants');
    $('#mobile-picker').hidden = !map && (!timeline || vendor);
    const visibleRows = map ? cohort : tradeoffs ? tradeoffPairs(cohort).map(row => row.chip) : sample.points.map(({ chip }) => chip);
    browse.replaceChildren(new Option('Browse variants', ''));
    const sortedRows = visibleRows.toSorted((a, b) => a.name.localeCompare(b.name));
    for (const row of sortedRows) browse.add(new Option(row.name, row.chip_id));
    browse.value = visibleRows.some(row => row.chip_id === state.inspectedId) ? state.inspectedId : '';
    $('.candidate-tools').hidden = !tradeoffs;
    if (tradeoffs) {
      const candidate = $('#tradeoff-candidate');
      candidate.replaceChildren(new Option('Choose a variant', ''));
      for (const row of sortedRows) candidate.add(new Option(row.name, row.chip_id));
      renderCandidateTools();
    }
    $('#restore').hidden = !previousGuide;
    document.querySelectorAll('.mode-dock button[data-mode]').forEach(node => node.setAttribute('aria-pressed', node.dataset.mode === mode));
    $('#analysis-tab').textContent = analysis ? modes[mode].title : 'Analysis';
    $('.analysis-nav').classList.toggle('is-current', analysis);
    document.querySelectorAll('[data-guide]').forEach(node => node.setAttribute('aria-pressed', node.dataset.guide === state.guide));
    const caption = $('#chart-caption');
    caption.hidden = analysis || matrix;
    caption.replaceChildren();
    if (map) {
      appendMapKey(caption, mode === 'floorplan');
    } else if (tradeoffs) {
      caption.append(element('span', 'Select a rectangular region or use the candidate list. Selection follows you into comparison when shortlisted.'));
    } else if (vendor) {
      caption.append(element('span', 'Line = observed range. Dot = median. n = number of plotted variants.'));
    } else if (timeline) {
      caption.append(element('span', 'Hollow marks are screened. Drag the year strip to filter across views.'));
      if (fits.some(item => item.fit)) caption.append(element('span', state.precision === 'fp8'
        ? 'Solid includes screened · dashed excludes screened · approximate 95% bands'
        : 'Line and shading show the fitted mean and approximate 95% interval.'));
    }
    renderContext(chip);
    renderShortlist();
    if (matrix) updateMatrix(state, cohort);
    updateAnalysis(mode, state, activatedGuide);
    renderPlot();
  }

  const makerChoices = $('#manufacturer-choices');
  const clearMakers = button('Clear all', () => commit({ manufacturers: [] }, { camera: {} }), 'text-button');
  clearMakers.id = 'maker-none';
  const makerActions = element('div', null, 'maker-actions');
  makerActions.append(button('All manufacturers', () => commit({ manufacturers: null }, { camera: {} }), 'text-button'), clearMakers);
  makerChoices.append(makerActions);
  for (const group of allGroups) {
    const label = element('label');
    const input = element('input');
    input.type = 'checkbox';
    input.value = group.name;
    label.append(input, makerName(group.name));
    makerChoices.append(label);
  }
  makerChoices.addEventListener('change', () => {
    const selected = [...makerChoices.querySelectorAll('input:checked')].map(input => input.value);
    commit({ manufacturers: selected.length === allGroups.length ? null : selected }, { camera: {}, focusCamera: Boolean(state.inspectedId) });
  });
  for (const [key, label] of Object.entries(shortFormats)) $('#precision').add(new Option(label, key));
  for (const [key, { label }] of Object.entries(METRICS)) $('#metric').add(new Option(label, key));

  for (const selector of ['#date-from', '#date-through']) {
    $(selector).min = yearBounds[0];
    $(selector).max = yearBounds[1];
    $(selector).addEventListener('input', () => $('#date-through').setCustomValidity(''));
  }
  $('#date-form').addEventListener('submit', event => {
    event.preventDefault();
    const [from, through] = ['#date-from', '#date-through'].map(selector => $(selector).value === '' ? null : $(selector).valueAsNumber);
    if (from !== null && through !== null && through < from) {
      $('#date-through').setCustomValidity('Enter a through year on or after the from year.');
      $('#date-through').reportValidity();
      return;
    }
    setYears([from, through]);
  });
  $('#clear-years').addEventListener('click', () => setYears([null, null]));
  $('#segment').addEventListener('change', event => commit({ segment: event.target.value }, { camera: {}, focusCamera: Boolean(state.inspectedId) }));
  $('#precision').addEventListener('change', event => commit({ precision: event.target.value }));
  $('#screen').addEventListener('change', event => commit({ includeUncertain: event.target.checked }, { camera: {}, focusCamera: Boolean(state.inspectedId) }));
  $('#metric').addEventListener('change', event => commit({ metric: event.target.value }));
  $('#timeline-group').addEventListener('change', event => commit({ explorerMode: event.target.value }));
  $('#browse-variants').addEventListener('change', event => { if (event.target.value) openChip(event.target.value, true); });
  $('#tradeoff-candidate').addEventListener('change', event => {
    if (!event.target.value) return;
    chooseCandidates([...new Set([...candidateIds, event.target.value])]);
  });
  $('#candidate-shortlist').addEventListener('click', () => {
    commit({ mode: 'comparison', selectedChipIds: [...new Set([...state.selectedChipIds, ...candidateIds])] },
      { after: () => $('#workspace-title').focus() });
  });
  $('#clear-candidates').addEventListener('click', () => chooseCandidates([]));
  $('#labels').addEventListener('change', event => commit({ labels: event.target.value }));
  $('#reset-filters').addEventListener('click', resetFilters);
  $('#unfocus').addEventListener('click', () => clearFocus(true));
  $('#dossier-close').addEventListener('click', () => clearFocus());
  $('#compare').addEventListener('click', () => setMode('comparison', true));
  $('#zoom-in').addEventListener('click', () => moveCamera(zoom.scaleBy, 1.35));
  $('#zoom-out').addEventListener('click', () => moveCamera(zoom.scaleBy, 1 / 1.35));
  $('#zoom-reset').addEventListener('click', () => moveCamera(zoom.transform, d3.zoomIdentity));
  const analysisNav = $('.analysis-nav');
  document.querySelectorAll('.mode-dock button[data-mode]').forEach(node => node.addEventListener('click', () => {
    const closeMenu = analysisNav.open;
    analysisNav.open = false;
    setMode(node.dataset.mode, closeMenu);
  }));
  document.addEventListener('click', event => {
    if (analysisNav.open && !analysisNav.contains(event.target)) analysisNav.open = false;
  });
  analysisNav.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !analysisNav.open) return;
    event.stopPropagation();
    analysisNav.open = false;
    analysisNav.querySelector('summary').focus();
  });

  for (const [key, config] of Object.entries(guides)) {
    const guide = button(config.title, () => {
      const existing = GUIDES[key];
      const preset = existing ? guideState(existing, state, chipsById) : {};
      if (config.addIds) preset.selectedChipIds = [...new Set([...state.selectedChipIds, ...config.addIds])];
      const inspectedId = key === 'bandwidth' ? GUIDES.bandwidth.addIds[0] : null;
      const patch = { ...preset, guide: key, inspectedId, mode: config.mode };
      if (JSON.stringify({ ...state, ...patch }) !== JSON.stringify(state)) {
        previousGuide = { state: structuredClone(state), ...cameraState() };
      }
      commit(patch, {
        activateGuide: key,
        after: () => $('#workspace-title').focus(),
      });
    }, 'guide');
    guide.dataset.guide = key;
    $('#investigations').append(guide);
  }
  $('#restore').addEventListener('click', () => {
    if (!previousGuide) return;
    const previous = previousGuide;
    previousGuide = null;
    commit(previous.state, { ...previous, after: () => $('#workspace-title').focus() });
  });

  const shareReadout = $('.share-readout');
  const shareUrlInput = $('#share-url');
  const closeShare = () => {
    shareReadout.hidden = true;
    $('#share').focus();
  };
  $('#share').addEventListener('click', async () => {
    const url = atlasUrl(state).href;
    try {
      await navigator.clipboard.writeText(url);
      $('#share-status').textContent = 'View link copied.';
    } catch {
      shareReadout.hidden = false;
      shareUrlInput.value = url;
      shareUrlInput.focus();
      shareUrlInput.select();
    }
  });
  $('#close-share').addEventListener('click', closeShare);
  shareReadout.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    event.stopPropagation();
    closeShare();
  });
  setupSearch(accelerators, openChip, () => clearFocus());
  const collapseRail = event => { $('.rail-disclosure').open = !event.matches; };
  collapseRail(narrow);
  narrow.addEventListener('change', collapseRail);
  history.replaceState(cameraState(), '', location.href);
  render();
  const plot = $('#plot');
  new ResizeObserver(() => requestAnimationFrame(() => {
    if (plot.clientWidth !== plotWidth || plot.clientHeight !== plotHeight) renderPlot();
  })).observe(plot);
}

function setupSearch(chips, openChip, clearFocus) {
  const search = $('#chip-search');
  const panel = $('.search-panel');
  const list = $('#search-results');
  const corpus = chips.map(chip => ({ chip, search: `${chip.name} ${chip.chip_id} ${chip.manufacturer ?? ''}`.toLowerCase() }));
  let results = [];
  let active = -1;

  function close() {
    active = -1;
    panel.hidden = true;
    search.setAttribute('aria-expanded', 'false');
    search.removeAttribute('aria-activedescendant');
  }

  function select(index) {
    const chip = results[index];
    if (!chip) return;
    search.value = '';
    close();
    openChip(chip.chip_id, true, search);
  }

  function highlight(index) {
    active = index;
    Array.from(list.children).forEach((row, i) => row.setAttribute('aria-selected', String(i === active)));
    search.setAttribute('aria-activedescendant', `search-match-${active}`);
  }

  function update() {
    const query = search.value.trim().toLowerCase();
    if (!query) { close(); return; }
    const words = query.split(/\s+/);
    const found = corpus.filter(row => words.every(word => row.search.includes(word)))
      .sort((a, b) => Number(b.chip.name.toLowerCase().startsWith(query)) - Number(a.chip.name.toLowerCase().startsWith(query))
        || a.chip.name.localeCompare(b.chip.name));
    results = found.slice(0, 8).map(row => row.chip);
    panel.hidden = false;
    search.setAttribute('aria-expanded', 'true');
    $('.search-count').textContent = found.length ? `${results.length} of ${found.length} matches · all segments` : 'No matching accelerator.';
    list.replaceChildren();
    results.forEach((chip, index) => {
      const row = element('li');
      row.id = `search-match-${index}`;
      row.setAttribute('role', 'option');
      row.append(element('span', chip.name), element('small', chip.releaseDate?.getUTCFullYear() ?? 'Undated'));
      row.addEventListener('pointerdown', event => event.preventDefault());
      row.addEventListener('click', () => select(index));
      list.append(row);
    });
    if (results.length) highlight(0);
    else search.removeAttribute('aria-activedescendant');
  }

  search.addEventListener('input', update);
  search.addEventListener('focus', update);
  search.addEventListener('blur', close);
  search.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !panel.hidden) { event.stopPropagation(); close(); return; }
    if (panel.hidden || !results.length) return;
    if (event.key === 'Enter') { event.preventDefault(); select(active); }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      highlight((active + (event.key === 'ArrowDown' ? 1 : -1) + results.length) % results.length);
    }
  });
  document.addEventListener('keydown', event => {
    if (event.key === '/' && !event.metaKey && !event.ctrlKey && !event.target.closest('input, select, textarea, [contenteditable]')) {
      event.preventDefault();
      search.focus();
    }
    if (event.key === 'Escape') clearFocus();
  });
}

loadData(d3).then(start).catch(error => {
  console.error(error);
  $('#stage-subtitle').textContent = 'The hardware snapshot could not be loaded.';
  const message = $('#plot-message');
  message.textContent = 'Serve the project root over HTTP and reload this page.';
  message.hidden = false;
});
