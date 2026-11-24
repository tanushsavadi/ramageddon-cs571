import { loadData } from './data.mjs';
import { createStore } from './state.mjs';
import { DASHBOARD_VIEWS, dashboardView, mountShare, readSharedState } from './share.mjs';
import { mountControls } from './controls.mjs';
import { mount as mountExplorer } from './views/explorer.mjs';
import { mountGuides } from './views/explorer-guides.mjs';
import { mountRoofline } from './views/roofline.mjs';
import { mount as mountGrowth } from './views/growth.mjs';
import { mount as mountComparison } from './views/comparison.mjs';
import { mount as mountPrices } from './views/prices.mjs';

const $ = id => document.getElementById(id);

document.querySelector('.skip-link').addEventListener('click', event => {
  event.preventDefault();
  $('main-content').focus({ preventScroll: true });
  $('main-content').scrollIntoView({ block: 'start' });
});

function navigate() {
  const view = dashboardView(location.hash);
  for (const id of DASHBOARD_VIEWS) $(id).hidden = id !== view;
  for (const link of document.querySelectorAll('.navigation a')) {
    if (link.hash === `#${view}`) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
}

async function start() {
  const d3 = globalThis.d3;
  const data = await loadData(d3);
  const demo = new URLSearchParams(location.search).get('demo') === '1';
  const { actions, getState, subscribe } = createStore(data.chipsById, demo);
  const shared = readSharedState(location.search, data);
  if (shared) actions.setHardware(shared);
  const hardware = { accelerators: data.accelerators, chipsById: data.chipsById };
  const comparison = { ...hardware, models: data.models, modelsByName: data.modelsByName, official: data.official };
  const updateControls = mountControls($('hardware-controls'), { d3, data: hardware, actions });
  const roofline = $('roofline');
  const updateRoofline = mountRoofline(roofline, { d3, data: hardware });
  function openRoofline() {
    roofline.open = true;
    roofline.scrollIntoView({ block: 'start' });
    roofline.querySelector('summary').focus({ preventScroll: true });
  }
  const chartLinks = [...document.querySelectorAll('.hardware-navigation a')];
  function navigateToChart() {
    const current = chartLinks.find(link => link.hash === location.hash);
    for (const link of chartLinks) {
      if (link === current) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
    if (!current) return;
    const target = $(current.hash.slice(1));
    if (target === roofline) openRoofline();
    else {
      target.focus({ preventScroll: true });
      target.scrollIntoView({ block: 'start' });
    }
  }
  for (const link of chartLinks) {
    link.addEventListener('click', event => {
      if (link.hash !== location.hash || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      navigateToChart();
    });
  }
  const updateExplorer = mountExplorer($('explorer-view'), { d3, data: hardware, actions });
  const updateGuides = mountGuides($('explorer-guide-slot'), { data: hardware, actions, openRoofline });
  $('hardware').querySelector('.mobile-chip-search').addEventListener('click', () => {
    $('explorer-view').querySelector('.chip-search').focus();
  });
  const updateGrowth = mountGrowth($('growth-view'), { d3, data: hardware, actions });
  const updateComparison = mountComparison($('comparison'), { d3, data: comparison, actions });
  const updatePrices = mountPrices($('prices'), { d3, data: { prices: data.prices } });
  updatePrices?.();

  const count = $('selection-count');
  function update(state) {
    const size = state.selectedChipIds.length;
    count.hidden = !size;
    count.textContent = size;
    count.parentElement.setAttribute('aria-label', size
      ? `Chip comparison ${size} shortlisted chip${size === 1 ? '' : 's'}`
      : 'Chip comparison');
    updateControls(state);
    updateExplorer(state);
    updateGuides(state);
    updateRoofline(state);
    updateGrowth(state);
    updateComparison(state);
  }
  subscribe(update);
  navigate();
  window.addEventListener('hashchange', () => {
    navigate();
    navigateToChart();
    const id = location.hash.slice(1);
    if (id === 'hardware') {
      $('hardware').focus({ preventScroll: true });
      $('hardware').scrollIntoView({ block: 'start' });
    } else if (DASHBOARD_VIEWS.includes(id)) {
      const title = $(id).querySelector('h2');
      title.tabIndex = -1;
      title.focus({ preventScroll: true });
    }
  });
  $('dashboard').hidden = false;
  update(getState());
  mountShare($('share-control'), { getState, status: $('share-status') });
  $('load-status').hidden = true;
  navigateToChart();
}

start().catch(error => {
  console.error(error);
  $('dashboard').hidden = true;
  $('load-status').textContent = 'The dashboard could not load its data. Serve the repository root and reload this page.';
});
