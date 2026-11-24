import { initialState } from '../state.mjs';
import { BANDWIDTH_EXAMPLE_IDS, explorerSample, memorySummary, metricValue } from './explorer-data.mjs';

const CAPACITY_WINDOW = [2022, 2024];
const capacityWindow = CAPACITY_WINDOW.join('–');

export const GUIDES = {
  precision: {
    title: 'Does precision change the story?',
    settings: 'Compute per byte, starting with each chip’s fastest reported floating-point format. Switch to either fixed format to compare on the same axes.',
    patch: { precision: 'lowest' },
    options: [
      { label: 'Fastest reported float', patch: { precision: 'lowest' } },
      { label: 'Dense FP16/BF16', patch: { precision: 'tensor16' } },
      { label: 'FP32', patch: { precision: 'fp32' } },
    ],
  },
  bandwidth: {
    title: 'When does more bandwidth matter?',
    settings: 'Compute per byte at dense FP16/BF16. Add H100 and H200 to the shortlist so both are marked on the plot.',
    patch: {},
    addIds: BANDWIDTH_EXAMPLE_IDS,
  },
  capacity: {
    title: 'Which recent chips have the most memory?',
    settings: `Memory capacity for ${capacityWindow}, with dense FP16/BF16 in the chip details.`,
    patch: { metric: 'capacity', dateRange: CAPACITY_WINDOW },
  },
  screening: {
    title: 'How sensitive is the FP8 trend?',
    settings: 'Compute per byte at FP8. Switch the screen to see how the fit changes.',
    patch: { precision: 'fp8' },
    options: [
      { label: 'Include screened rows', patch: { includeUncertain: true } },
      { label: 'Exclude screened rows', patch: { includeUncertain: false } },
    ],
  },
};

export function guideState(guide, current, chipsById) {
  const addIds = (guide.addIds ?? []).filter(id => chipsById.has(id));
  return {
    ...initialState(),
    ...guide.patch,
    selectedChipIds: [...new Set([...current.selectedChipIds, ...addIds])],
  };
}

export function guideFindings(data, id) {
  const guide = GUIDES[id];
  const state = guideState(guide, initialState(), data.chipsById);
  const fitText = patch => {
    const { fit } = explorerSample(data.accelerators, { ...state, ...patch });
    if (!fit) return ['Fit unavailable'];
    const interval = fit.interval.map(value => value.toFixed(2)).join('–');
    const years = fit.span.map(Math.floor);
    const period = years[0] === years[1] ? years[0] : years.join('–');
    return [`${fit.growth.toFixed(2)}×`, `n = ${fit.n} · ${period} · Approx. 95% interval ${interval}×`];
  };
  if (id === 'precision' || id === 'screening') {
    return {
      measure: 'Fitted change in compute per byte per two years',
      results: guide.options.map(({ label, patch }) => [label, ...fitText(patch)]),
      note: id === 'precision'
        ? 'The formats use different sets of dated chips. These fits describe the samples and cannot isolate the effect of precision.'
        : 'The screen removes whole rows. Some flagged rates have vendor support. TPU v8i’s FP8 value is withheld in both settings.',
    };
  }
  if (id === 'capacity') {
    const { ranked, median } = memorySummary(explorerSample(data.accelerators, state).points);
    const leader = ranked[0];
    return {
      results: leader ? [[leader.chip.name, `${leader.value} GB`], ['Sample median', `${median} GB`]] : [],
      note: `${ranked.length} plotted datacenter / other variants with eligible off-chip capacity in ${capacityWindow}. The live ranking follows the current filters.`,
    };
  }
  const chips = state.selectedChipIds.map(chipId => data.chipsById.get(chipId));
  const results = chips.map(chip => {
    const ratio = metricValue(chip, 'ratio', state.precision);
    const compute = metricValue(chip, 'compute', state.precision);
    const bandwidth = metricValue(chip, 'bandwidth', state.precision);
    return ratio > 0
      ? [chip.name, `${ratio.toFixed(1)} FLOP/byte`, `${compute} TFLOP/s peak · ${bandwidth} TB/s bandwidth`]
      : [chip.name, 'Compute per byte unavailable'];
  });
  return {
    results,
    note: 'The H200 adds bandwidth while keeping the same reported compute peak. In Roofline, try this pair at dense FP16/BF16. Compare which limit binds at 250 FLOP/byte, then press End to compare the plateaus.',
  };
}

function matchesGuide(state, starting) {
  return Object.entries(starting).every(([key, value]) => key === 'selectedChipIds' ||
    (Array.isArray(value)
      ? Array.isArray(state[key]) && value.every((item, index) => item === state[key][index])
      : state[key] === value));
}

export function mountGuides(container, { data, actions, openRoofline }) {
  container.innerHTML = `
    <details class="explorer-guides">
      <summary>Explore a question</summary>
      <div class="guide-body">
        <label class="field">Starting question <select></select></label>
        <p class="note guide-preview"></p>
        <div class="guide-actions">
          <button type="button" class="quiet-button" data-apply>
            Apply starting view
            <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
              <path d="M3 8h10M9 4l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.5"/>
            </svg>
          </button>
          <button type="button" class="quiet-button" data-undo hidden>Restore previous filters and shortlist</button>
        </div>
        <section class="guide-evidence" aria-labelledby="guide-title" hidden>
          <h3 id="guide-title"></h3>
          <p class="note guide-measure" hidden></p>
          <dl></dl>
          <p class="note guide-note"></p>
          <div class="guide-options" role="group" aria-label="Starting comparison settings" hidden></div>
          <button type="button" class="quiet-button guide-roofline" hidden>Open Roofline</button>
        </section>
        <p class="note guide-status" role="status"></p>
      </div>
    </details>`;

  const $ = selector => container.querySelector(selector);
  const picker = $('select');
  const apply = $('[data-apply]');
  const undo = $('[data-undo]');
  const status = $('.guide-status');
  const options = $('.guide-options');
  let state;
  let active;
  for (const [id, guide] of Object.entries(GUIDES)) picker.add(new Option(guide.title, id));

  function preview() {
    const guide = GUIDES[picker.value];
    const years = picker.value === 'capacity' ? '' : ' All release years.';
    $('.guide-preview').textContent =
      `Over time · Datacenter / other · All manufacturers · Screened rows included.${years} ${guide.settings} Existing selections stay selected.`;
  }

  function showEvidence(id, guide) {
    const period = id === 'capacity' ? ` · ${capacityWindow}` : '';
    $('#guide-title').textContent = `Preset example${period} · ${guide.title}`;
    const { measure, results, note } = guideFindings(data, id);
    const caption = $('.guide-measure');
    caption.textContent = measure ?? '';
    caption.hidden = !measure;
    const list = $('dl');
    list.replaceChildren();
    for (const [label, value, detail] of results) {
      const term = document.createElement('dt');
      term.textContent = label;
      const definition = document.createElement('dd');
      const estimate = document.createElement('strong');
      estimate.textContent = value;
      definition.append(estimate);
      if (detail) {
        const caption = document.createElement('span');
        caption.className = 'note';
        caption.textContent = detail;
        definition.append(caption);
      }
      const row = document.createElement('div');
      row.append(term, definition);
      list.append(row);
    }
    $('.guide-note').textContent = note;
    $('.guide-roofline').hidden = id !== 'bandwidth' || !openRoofline;
    options.hidden = !guide.options;
    options.replaceChildren(...(guide.options ?? []).map(({ label, patch }) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'quiet-button';
      button.textContent = label;
      button.addEventListener('click', () => actions.setHardware(patch));
      return button;
    }));
    $('.guide-evidence').hidden = false;
  }

  if (openRoofline) $('.guide-roofline').addEventListener('click', openRoofline);
  picker.addEventListener('change', preview);
  preview();
  apply.addEventListener('click', () => {
    const id = picker.value;
    const guide = GUIDES[id];
    const starting = guideState(guide, state, data.chipsById);
    const previous = Object.fromEntries(Object.keys(starting).map(key => [key, state[key]]));
    active = { guide, starting, previous };
    undo.hidden = false;
    showEvidence(id, guide);
    actions.setHardware(starting);
  });
  undo.addEventListener('click', () => {
    const previous = active.previous;
    active = null;
    apply.focus();
    undo.hidden = true;
    $('.guide-evidence').hidden = true;
    actions.setHardware(previous);
    status.textContent = 'Previous view restored.';
  });

  return next => {
    state = next;
    if (!active) return;
    const { guide, starting } = active;
    const choices = guide.options ?? [];
    const knownSettings = matchesGuide(state, starting) ||
      choices.some(({ patch }) => matchesGuide(state, { ...starting, ...patch }));
    const missingHighlights = guide.addIds?.some(id => data.chipsById.has(id) && !state.selectedChipIds.includes(id));
    [...options.children].forEach((button, index) => {
      const patch = choices[index].patch;
      button.setAttribute('aria-pressed', Object.entries(patch).every(([key, value]) => state[key] === value));
    });
    const message = knownSettings && !missingHighlights
      ? 'A starting view is shown below. You can change any filter.'
      : 'View customized. The starting evidence describes the example settings.';
    if (status.textContent !== message) status.textContent = message;
  };
}
