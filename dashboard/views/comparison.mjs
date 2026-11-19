export function mount(container, { data }) {
  container.innerHTML = '<h2>Chip comparison and model weights</h2><p class="note" data-preview></p>';
  const preview = container.querySelector('[data-preview]');
  return ({ selectedChipIds }) => {
    const names = selectedChipIds.map(id => data.chipsById.get(id).name);
    preview.textContent = names.length
      ? `Comparison in development. Selected chips: ${names.join(', ')}.`
      : 'Comparison in development. Open Hardware trends to select accelerators.';
  };
}
