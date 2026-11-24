import { initialState, METRICS, PRECISIONS, SEGMENTS } from './state.mjs';

export const DASHBOARD_VIEWS = ['hardware', 'comparison', 'prices'];
const VERSION = '1';
const GROUPINGS = ['time', 'vendor'];

export function dashboardView(hash) {
  const view = hash.slice(1);
  return DASHBOARD_VIEWS.includes(view) ? view : 'hardware';
}

export function shareUrl(href, state) {
  const url = new URL(href);
  const params = new URLSearchParams({
    ramView: VERSION,
    metric: state.metric,
    precision: state.precision,
    group: state.explorerMode,
    segment: state.segment,
    screen: state.includeUncertain ? 'include' : 'exclude',
  });
  for (const [index, key] of ['from', 'through'].entries()) {
    if (state.dateRange[index] !== null) params.set(key, state.dateRange[index]);
  }
  if (state.manufacturers?.length === 0) params.set('vendors', 'none');
  for (const vendor of state.manufacturers ?? []) params.append('vendor', vendor);
  for (const id of state.selectedChipIds) params.append('chip', id);
  url.search = params.toString();
  url.hash = dashboardView(url.hash);
  return url.href;
}

export function readSharedState(search, data) {
  const params = new URLSearchParams(search);
  if (params.get('ramView') !== VERSION) return null;
  const state = initialState();
  const choose = (param, values, fallback) => {
    const value = params.get(param);
    return values.includes(value) ? value : fallback;
  };
  state.metric = choose('metric', Object.keys(METRICS), state.metric);
  state.precision = choose('precision', Object.keys(PRECISIONS), state.precision);
  state.explorerMode = choose('group', GROUPINGS, state.explorerMode);
  state.segment = choose('segment', ['all', ...Object.keys(SEGMENTS)], state.segment);
  state.includeUncertain = params.get('screen') !== 'exclude';

  const years = data.accelerators.map(chip => chip.releaseDate?.getUTCFullYear()).filter(Number.isFinite);
  const low = Math.min(...years);
  const high = Math.max(...years);
  const range = ['from', 'through'].map(key => {
    const raw = params.get(key);
    if (!/^\d{4}$/.test(raw ?? '')) return null;
    const year = Number(raw);
    return year >= low && year <= high ? year : null;
  });
  const [from, through] = range;
  if (from === null || through === null || from <= through) state.dateRange = range;

  const names = new Set(data.accelerators.map(chip => chip.manufacturer ?? ''));
  const vendors = [...new Set(params.getAll('vendor').filter(name => names.has(name)))];
  if (params.get('vendors') === 'none') state.manufacturers = [];
  else if (vendors.length && vendors.length < names.size) state.manufacturers = vendors;
  state.selectedChipIds = [...new Set(params.getAll('chip').filter(id => data.chipsById.has(id)))];
  return state;
}

export function mountShare(container, { getState }) {
  container.innerHTML = `
    <button type="button" class="quiet-button share-button" aria-label="Share filters &amp; shortlist" aria-describedby="share-scope">Share<span class="share-full"> filters &amp; shortlist</span></button>
    <span id="share-scope" hidden>Copies the dashboard tab, hardware explorer filters and shortlist.</span>
    <span class="note share-status" role="status"></span>
    <div class="share-fallback" hidden>
      <label class="field">Copy this link <input type="url" readonly></label>
      <button type="button" class="quiet-button">Close</button>
    </div>`;

  const button = container.querySelector('.share-button');
  const status = container.querySelector('.share-status');
  const fallback = container.querySelector('.share-fallback');
  const urlInput = fallback.querySelector('input');
  let attempt = 0;

  function clear() {
    status.textContent = '';
    fallback.hidden = true;
    attempt++;
  }

  button.addEventListener('click', async () => {
    clear();
    const current = attempt;
    const link = shareUrl(location.href, getState());
    try {
      await navigator.clipboard.writeText(link);
      if (attempt === current) status.textContent = 'Link copied.';
    } catch {
      if (attempt !== current) return;
      urlInput.value = link;
      fallback.hidden = false;
      urlInput.focus();
      urlInput.select();
    }
  });
  fallback.querySelector('button').addEventListener('click', () => {
    clear();
    button.focus();
  });
  fallback.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      clear();
      button.focus();
    }
  });
  window.addEventListener('hashchange', clear);
  container.hidden = false;
}
