import { growthResults, mount as mountGrowth } from '../dashboard/views/growth.mjs';
import { BANDWIDTH_EXAMPLE_IDS } from '../dashboard/views/explorer-data.mjs';
import { mountRoofline } from '../dashboard/views/roofline.mjs';
import { rooflineSpec } from '../dashboard/views/roofline-data.mjs';
import { mount as mountComparison } from '../dashboard/views/comparison.mjs';
import { DEFAULT_MODEL } from '../dashboard/views/model-weights-data.mjs';
import { mount as mountPrices } from '../dashboard/views/prices.mjs';

function addScreening(view, data, d3) {
  const panel = document.createElement('section');
  panel.className = 'analysis-screening';
  panel.setAttribute('aria-labelledby', 'analysis-screening-title');
  panel.innerHTML = `
    <header>
      <h3 id="analysis-screening-title">FP8 screening sensitivity</h3>
      <p class="note" data-fit-cohort></p>
    </header>
    <dl class="analysis-screening-fits">
      ${['included', 'excluded'].map(label => `
        <div data-screening="${label}">
          <dt>Screened records ${label}</dt>
          <dd><strong data-fit-value></strong> <span data-fit-count></span></dd>
          <dd class="note" data-fit-interval></dd>
        </div>`).join('')}
    </dl>
    <p class="note">FLOP/byte growth per two years · approximate 95% intervals</p>`;
  const mode = view.querySelector('.growth-mode');
  view.querySelector('.growth-context').after(panel);
  const output = [...panel.querySelectorAll('[data-screening]')];
  const fixed = d3.format('.2f');
  const scientific = d3.format('.2e');
  function factor(value) {
    if (!Number.isFinite(value)) return value === Infinity ? '∞' : 'Unavailable';
    if (!value) return 'Below numerical range';
    return `${value < .005 || value >= 1e6 ? scientific(value) : fixed(value)}×`;
  }

  let state;
  function render() {
    if (!state) return;
    const shared = mode.value === 'tensor16-fp8';
    panel.querySelector('[data-fit-cohort]').textContent = shared ? 'Shared dense FP16/BF16 and FP8 sample' : 'Separate FP8 sample';
    for (const fit of output) {
      const sample = { ...state, includeUncertain: fit.dataset.screening === 'included' };
      const result = growthResults(data.accelerators, sample, shared ? mode.value : 'all')
        .find(row => row.precision === 'fp8');
      fit.querySelector('[data-fit-count]').textContent = `n = ${result.rows.length}`;
      fit.querySelector('[data-fit-value]').textContent = result.reason ? 'Unavailable' : factor(result.fits.ratio.growth);
      fit.querySelector('[data-fit-interval]').textContent = result.reason
        ? result.reason.replace('Unavailable: ', '')
        : `Interval ${result.fits.ratio.interval.map(factor).join(' to ')}`;
    }
  }

  mode.addEventListener('change', render);
  return next => { state = next; render(); };
}

function moveToMethod(view, label, parts) {
  const details = document.createElement('details');
  details.className = 'analysis-method';
  const summary = document.createElement('summary');
  summary.textContent = label;
  details.append(summary, ...parts);
  view.append(details);
}

function addComparisonTools(view) {
  const tools = document.createElement('div');
  tools.className = 'analysis-tools';
  tools.setAttribute('role', 'group');
  tools.setAttribute('aria-label', 'Comparison views');
  tools.innerHTML = `
    <button type="button" data-tool="specs" aria-controls="analysis-chip-comparison">Chip comparison</button>
    <button type="button" data-tool="weights" aria-controls="analysis-model-weights">Model weights</button>`;
  view.querySelector('[data-t1]').id = 'analysis-chip-comparison';
  view.querySelector('.comparison-weights').id = 'analysis-model-weights';
  view.querySelector('.comparison-bar').before(tools);

  function show(tool) {
    view.dataset.tool = tool;
    for (const button of tools.querySelectorAll('button')) {
      button.setAttribute('aria-pressed', String(button.dataset.tool === tool));
    }
  }
  tools.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (button) show(button.dataset.tool);
  });
  show('specs');

  return function showPlanning() {
    show('weights');
    const input = view.querySelector('[data-model-input]');
    if (input.value === DEFAULT_MODEL) return;
    input.value = DEFAULT_MODEL;
    input.dispatchEvent(new Event('change', { bubbles: true }));
  };
}

function seedRoofline(view, data, state, precision, ids) {
  const eligible = id => {
    const chip = data.chipsById.get(id);
    return chip && !rooflineSpec(chip, precision, state.includeUncertain).reason;
  };
  const shortlisted = ids.filter(eligible);
  if (!shortlisted.length) return;
  const [first, second = ''] = [...new Set([...shortlisted, ...BANDWIDTH_EXAMPLE_IDS.filter(eligible)])];
  const [firstSelect, secondSelect] = view.querySelectorAll('[data-chip]');
  function select(control, id) {
    if (control.value === id) return;
    control.value = id;
    control.dispatchEvent(new Event('change', { bubbles: true }));
  }
  if (secondSelect.value === first) select(secondSelect, '');
  select(firstSelect, first);
  select(secondSelect, second);
}

export function mountAnalysis(container, { d3, data, actions, onInspect }) {
  const context = { d3, data, actions };
  const views = new Map();
  let currentMode, currentGuide, pendingPreset;

  const mounts = {
    growth(view) {
      const update = mountGrowth(view, context);
      const updateScreening = addScreening(view, data, d3);
      view.querySelector('h2').classList.add('analysis-heading');
      view.querySelector('.growth-toolbar .note').textContent = 'Select a row to set the shared precision.';
      view.querySelector('.growth-svg').setAttribute('aria-label', 'Growth estimates by precision. Activate a row to set the shared precision.');
      const intro = view.querySelector('h2 + p');
      view.querySelector('.growth-method summary').after(intro);
      return state => { update(state); updateScreening(state); };
    },
    roofline(view) {
      view.classList.add('roofline');
      const update = mountRoofline(view, context);
      view.open = true;
      view.querySelector('summary').classList.add('analysis-roofline-heading');
      const body = view.querySelector('.roofline-body');
      moveToMethod(body, 'Roofline method and limitations', [
        body.querySelector(':scope > .note'), body.querySelector('.roofline-method'),
      ]);
      const precision = view.querySelector('[data-precision]');
      const fixed = new Set([...precision.options].map(option => option.value));
      let sharedPrecision, shortlist;
      return (state, preset) => {
        if (preset === 'bandwidth') precision.value = fixed.has(state.precision) ? state.precision : 'tensor16';
        else if (state.precision !== sharedPrecision && fixed.has(state.precision)) precision.value = state.precision;
        sharedPrecision = state.precision;
        update(state);
        const guided = state.guide === 'bandwidth';
        const seed = guided ? BANDWIDTH_EXAMPLE_IDS : state.selectedChipIds;
        const next = JSON.stringify([guided, seed]);
        if (preset === 'bandwidth' || next !== shortlist) {
          shortlist = next;
          seedRoofline(view, data, state, precision.value, seed);
        }
      };
    },
    comparison(view) {
      view.id = 'comparison';
      const update = mountComparison(view, context);
      // The analysis stylesheet loads these rules for the Atlas, including on the first visit.
      view.querySelector('link[rel="stylesheet"]').remove();
      view.querySelector('.comparison-head').classList.add('analysis-heading');
      view.querySelector('.comparison-head p').remove();
      const showPlanning = addComparisonTools(view);
      const timeline = view.querySelector('[data-empty] a');
      timeline.textContent = 'Release timeline';
      if (actions.setMode) timeline.addEventListener('click', event => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        actions.setMode('timeline', true);
      });
      const precision = view.querySelector('.comparison-precision a');
      precision.href = '#precision';
      precision.setAttribute('aria-label', 'Change shared hardware precision');
      precision.addEventListener('click', event => {
        const control = document.getElementById('precision');
        if (!control || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        const disclosure = control.closest('details');
        if (disclosure) disclosure.open = true;
        control.focus();
      });
      const inspector = view.querySelector('[data-inspector]');
      if (onInspect) {
        const dossier = document.createElement('button');
        dossier.type = 'button';
        dossier.className = 'analysis-dossier';
        dossier.textContent = 'Inspect in Atlas';
        dossier.addEventListener('click', event => {
          const selected = view.querySelector('[data-inspect][aria-pressed="true"]');
          if (selected) onInspect(selected.dataset.inspect, event.detail === 0);
        });
        inspector.before(dossier);
      }

      let previous;
      return (state, preset) => {
        const timelineURL = new URL(location.href);
        timelineURL.searchParams.set('mode', 'timeline');
        timeline.href = timelineURL.href;
        const next = JSON.stringify([state.precision, state.selectedChipIds]);
        if (next !== previous) {
          previous = next;
          update(state);
        }
        if (preset === 'planning') showPlanning();
      };
    },
    prices(view) {
      const update = mountPrices(view, context);
      view.querySelector('h2').classList.add('analysis-heading');
      const method = view.querySelector('.prices-method');
      method.querySelector('summary').textContent = 'Sources, chart navigation and coverage';
      method.prepend(method.querySelector('summary'), view.querySelector('.prices-source'), view.querySelector('.prices-help'));
      return update;
    },
  };

  return function update(mode, state, activatedGuide) {
    if (state.guide !== currentGuide || activatedGuide === state.guide) {
      currentGuide = state.guide;
      pendingPreset = currentGuide;
    }
    if (!Object.hasOwn(mounts, mode)) {
      container.hidden = true;
      if (views.has(currentMode)) views.get(currentMode).element.hidden = true;
      currentMode = undefined;
      return;
    }
    container.hidden = false;
    if (mode !== currentMode) {
      if (views.has(currentMode)) views.get(currentMode).element.hidden = true;
      currentMode = mode;
      if (!views.has(mode)) {
        const element = document.createElement(mode === 'roofline' ? 'details' : 'div');
        element.className = 'analysis-content';
        container.append(element);
        views.set(mode, { element, update: mounts[mode](element) });
      }
      views.get(mode).element.hidden = false;
      container.scrollTop = 0;
    }
    const preset = (mode === 'comparison' && pendingPreset === 'planning') ||
      (mode === 'roofline' && pendingPreset === 'bandwidth') ? pendingPreset : null;
    views.get(mode).update(state, preset);
    if (preset) pendingPreset = null;
  };
}
