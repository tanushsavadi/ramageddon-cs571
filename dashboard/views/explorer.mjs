import { PRECISIONS } from '../state.mjs';

export function mount(container) {
  container.innerHTML = '<h2>Hardware explorer</h2><p class="note" data-preview></p>';
  const preview = container.querySelector('[data-preview]');
  return state => {
    preview.textContent = `View in development. Current precision is ${PRECISIONS[state.precision].label}.`;
  };
}
