import { inYearRange, matchesHardware, PRECISIONS } from '../dashboard/state.mjs';
import { computeCell, SOURCE_LABELS } from '../dashboard/views/comparison-data.mjs';

export const MATRIX_COLUMNS = Object.freeze(['fp32', 'tensor16', 'fp8', 'fp4']);
const kinds = { reported: 'Reported', missing: 'Missing', screened: 'Screened', withheld: 'Withheld' };
const exactNumber = new Intl.NumberFormat('en-US', { maximumSignificantDigits: 21 });
const compactNumber = new Intl.NumberFormat('en-US', { maximumSignificantDigits: 5 });
const snapshotUrl = new URL('../data/processed/accelerators.csv', import.meta.url);
const revisionUrl = new URL('../data/manual/hardware-revision-2.json', import.meta.url);

export function matrixCell(chip, precision) {
  const cell = computeCell(chip, precision);
  if (cell.status !== 'ok') return { ...cell, kind: cell.status };
  return chip.uncertain_compute
    ? { ...cell, kind: 'screened', reason: 'The hardware audit flagged this variant’s compute. Check the specification source before using the peak.' }
    : { ...cell, kind: 'reported' };
}

export function screenedMatrixOmissions(accelerators, state) {
  if (state.includeUncertain) return 0;
  const beforeScreen = { ...state, includeUncertain: true };
  return accelerators.filter(chip => chip.uncertain_compute && matchesHardware(chip, beforeScreen) &&
    (state.dateRange.every(year => year === null) || inYearRange(chip, state.dateRange))).length;
}

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function button(className, text) {
  const node = element('button', className, text);
  node.type = 'button';
  return node;
}

function link(label, url) {
  const node = element('a', null, label);
  node.href = url;
  node.target = '_blank';
  node.rel = 'noopener noreferrer';
  return node;
}

function mark(kind) {
  const node = element('span', 'matrix-mark');
  node.dataset.kind = kind;
  node.setAttribute('aria-hidden', 'true');
  return node;
}

function selectControl(parent, label, options) {
  const wrapper = element('label', 'matrix-control', label);
  const select = element('select');
  for (const [value, text] of options) select.add(new Option(text, value));
  wrapper.append(select);
  parent.append(wrapper);
  return select;
}

function isValue(cell) {
  return cell.status === 'ok';
}

const byName = (a, b) => a.chip.name.localeCompare(b.chip.name) || a.chip.chip_id.localeCompare(b.chip.chip_id);
const sorts = {
  newest: (a, b) => (b.chip.release_date ?? '').localeCompare(a.chip.release_date ?? '') || byName(a, b),
  name: byName,
  coverage: (a, b) => b.count - a.count || byName(a, b),
};

const navigation = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] };

export function mountMatrix(container, { data, onInspect, onPrecision }) {
  let state, cohort;
  let rows = [];
  let rowNodes = new Map();
  let rowOrder = '';
  let emptyMessage;
  let cursor;
  let selection;
  let evidenceKey;
  let inspectedId;
  const snapshotRows = new Map(data.accelerators.map(chip => {
    const cells = MATRIX_COLUMNS.map(precision => matrixCell(chip, precision));
    return [chip.chip_id, { chip, cells, count: cells.filter(isValue).length }];
  }));

  container.classList.add('precision-matrix');
  const controls = element('div', 'matrix-controls');
  const status = selectControl(controls, 'Rows with', [['all', 'Any status'], ...Object.entries(kinds)]);
  const sort = selectControl(controls, 'Sort', [
    ['newest', 'Newest first'], ['name', 'Variant A–Z'], ['coverage', 'Most formats'],
  ]);
  const summary = element('div', 'matrix-summary');
  const counts = element('p', 'matrix-counts');
  counts.setAttribute('role', 'status');
  const legend = element('ul', 'matrix-legend');
  legend.setAttribute('aria-label', 'Evidence status');
  for (const [kind, label] of Object.entries(kinds)) {
    const item = element('li');
    item.append(mark(kind), label);
    legend.append(item);
  }
  summary.append(counts, legend);

  const scroll = element('div', 'matrix-scroll');
  const table = element('table', 'matrix-table');
  table.append(element('caption', 'matrix-sr-only',
    'Peak compute by accelerator variant. Use the arrow keys to move between cells and Enter to open the accelerator dossier.'));
  const group = element('colgroup');
  group.append(element('col', 'matrix-variants'));
  for (const precision of MATRIX_COLUMNS) group.append(element('col'));
  table.append(group);
  const header = table.createTHead().insertRow();
  const variantHeader = element('th', 'matrix-variant-header', 'Variant');
  variantHeader.scope = 'col';
  variantHeader.append(element('small', 'matrix-header-count', 'Formats with values'));
  header.append(variantHeader);
  const columns = MATRIX_COLUMNS.map(precision => {
    const label = PRECISIONS[precision].label;
    const th = element('th');
    th.scope = 'col';
    const select = button('matrix-column', precision === 'tensor16' ? 'FP16/BF16' : label);
    if (precision === 'tensor16') select.prepend(element('small', 'matrix-dense', 'Dense'));
    select.dataset.precision = precision;
    select.setAttribute('aria-label', `Use ${label} as analytical precision`);
    select.addEventListener('click', () => onPrecision(precision));
    const count = element('small', 'matrix-header-count');
    count.id = `matrix-coverage-${precision}`;
    select.setAttribute('aria-describedby', count.id);
    th.append(select, count);
    header.append(th);
    return { select, count };
  });
  const body = table.createTBody();
  scroll.append(table);
  const detail = element('div', 'matrix-detail');
  detail.setAttribute('role', 'region');
  detail.setAttribute('aria-label', 'Cell evidence');
  container.replaceChildren(controls, summary, scroll, detail);

  function showEvidence(cellRef) {
    const key = cellRef ? `${cellRef.id}/${cellRef.column}` : null;
    if (evidenceKey === key) return;
    evidenceKey = key;
    detail.replaceChildren();
    if (!cellRef) {
      detail.append(element('p', 'matrix-instruction', 'Select a cell for its peak compute and source.'));
      return;
    }
    const { chip, cells } = snapshotRows.get(cellRef.id);
    const cell = cells[cellRef.column];
    const format = PRECISIONS[MATRIX_COLUMNS[cellRef.column]].label;
    const title = element('p', 'matrix-evidence-title');
    title.append(element('strong', null, chip.name), element('span', null, format));
    const reading = element('p', 'matrix-reading');
    reading.dataset.kind = cell.kind;
    reading.append(mark(cell.kind), element('span', null, kinds[cell.kind]));
    if (isValue(cell)) reading.append(element('strong', null, `${exactNumber.format(cell.value)} TFLOP/s`));
    if (cell.reason) reading.append(element('span', 'matrix-reason', cell.reason));
    const sources = element('div', 'matrix-sources');
    const snapshot = link('Frozen snapshot ↗', snapshotUrl);
    snapshot.title = SOURCE_LABELS.epoch;
    sources.append(snapshot);
    if (/^https?:\/\//i.test(chip.datasheet ?? '')) sources.append(link('Specification source ↗', chip.datasheet));
    if (cell.status === 'withheld') sources.append(link('Hardware revision ↗', revisionUrl));
    detail.append(title, reading, sources);
  }

  function setCursor(next) {
    if (cursor) rowNodes.get(cursor.id)?.buttons[cursor.column]?.setAttribute('tabindex', '-1');
    cursor = next;
    if (cursor) rowNodes.get(cursor.id).buttons[cursor.column].tabIndex = 0;
  }

  function applySelection() {
    for (const [id, { row, buttons, starred }] of rowNodes) {
      row.toggleAttribute('data-inspected', id === state.inspectedId);
      starred.hidden = !state.selectedChipIds.includes(id);
      buttons.forEach((control, column) => {
        const selected = id === selection?.id && column === selection.column;
        if (selected) control.setAttribute('aria-current', 'true');
        else control.removeAttribute('aria-current');
      });
    }
  }

  function cellButton(chip, cell, column) {
    const control = button('matrix-cell');
    const key = MATRIX_COLUMNS[column];
    const label = PRECISIONS[key].label;
    const value = isValue(cell) ? `, ${exactNumber.format(cell.value)} TFLOP/s` : '';
    const cellRef = { id: chip.chip_id, column };
    control.dataset.kind = cell.kind;
    control.dataset.precision = key;
    control.tabIndex = -1;
    control.setAttribute('aria-label', `${chip.name}, ${label}, ${kinds[cell.kind]}${value}`);
    control.append(mark(cell.kind));
    if (isValue(cell)) control.append(element('span', 'matrix-cell-value', compactNumber.format(cell.value)));
    control.addEventListener('focus', () => {
      setCursor(cellRef);
      showEvidence(cellRef);
    });
    control.addEventListener('click', event => {
      selection = cellRef;
      setCursor(cellRef);
      applySelection();
      showEvidence(cellRef);
      onInspect(chip.chip_id, event.detail === 0, event.currentTarget);
    });
    return control;
  }

  function createRow({ chip, cells, count }) {
    const row = element('tr');
    row.dataset.chipId = chip.chip_id;
    const label = element('th', 'matrix-variant');
    label.scope = 'row';
    const title = element('span', 'matrix-variant-name');
    const starred = element('span', 'matrix-star');
    starred.append(element('span', 'matrix-sr-only', ' Shortlisted'));
    title.append(chip.name, starred);
    const year = chip.releaseDate?.getUTCFullYear() ?? 'Undated';
    label.append(title, element('small', 'matrix-row-count', `${year} · ${count}/${MATRIX_COLUMNS.length}`));
    row.append(label);
    const buttons = cells.map((cell, column) => {
      const td = row.insertCell();
      const control = cellButton(chip, cell, column);
      td.append(control);
      return control;
    });
    rowNodes.set(chip.chip_id, { row, buttons, starred });
    return row;
  }

  body.addEventListener('keydown', event => {
    if (!cursor || !Object.hasOwn(navigation, event.key) || event.altKey || event.ctrlKey || event.metaKey) return;
    const [rowDelta, columnDelta] = navigation[event.key];
    const r = rows.findIndex(item => item.chip.chip_id === cursor.id);
    const nextRow = rows[r + rowDelta];
    const nextColumn = cursor.column + columnDelta;
    event.preventDefault();
    rowNodes.get(nextRow?.chip.chip_id)?.buttons[nextColumn]?.focus();
  });

  function render() {
    const previousCursor = cursor;
    const hadCellFocus = body.contains(document.activeElement);
    rows = cohort.map(chip => snapshotRows.get(chip.chip_id))
      .filter(row => status.value === 'all' || row.cells.some(cell => cell.kind === status.value))
      .sort(sorts[sort.value]);
    const nextOrder = rows.map(({ chip }) => chip.chip_id).join(' ');
    if (nextOrder !== rowOrder || !body.children.length) {
      rowOrder = nextOrder;
      const previousNodes = rowNodes;
      rowNodes = new Map();
      body.replaceChildren(...rows.map(item => {
        const id = item.chip.chip_id;
        const existing = previousNodes.get(id);
        if (!existing) return createRow(item);
        rowNodes.set(id, existing);
        return existing.row;
      }));
      if (!rows.length) {
        emptyMessage = body.insertRow().insertCell();
        emptyMessage.colSpan = MATRIX_COLUMNS.length + 1;
        emptyMessage.className = 'matrix-empty';
      }
    }
    if (!rows.length) {
      emptyMessage.textContent = cohort.length ? 'No variants match this evidence status.' : 'No variants match the hardware filters.';
    }

    const activeColumn = MATRIX_COLUMNS.indexOf(state.precision);
    const defaultColumn = Math.max(0, activeColumn);
    const newInspection = inspectedId !== state.inspectedId;
    if (newInspection) {
      inspectedId = state.inspectedId;
      if (selection?.id !== inspectedId) {
        selection = snapshotRows.has(inspectedId) ? { id: inspectedId, column: defaultColumn } : null;
      }
    }
    const visibleSelection = rowNodes.has(selection?.id) ? selection : null;
    const visibleCursor = rowNodes.has(previousCursor?.id) ? previousCursor : null;
    const first = rows[0] && { id: rows[0].chip.chip_id, column: defaultColumn };
    setCursor((newInspection && visibleSelection) || visibleCursor || visibleSelection || first);
    if (hadCellFocus && !body.contains(document.activeElement)) {
      if (cursor) rowNodes.get(cursor.id).buttons[cursor.column].focus({ preventScroll: true });
      else status.focus({ preventScroll: true });
    }
    applySelection();
    showEvidence(body.contains(document.activeElement) ? cursor : visibleSelection);
    if (newInspection && visibleSelection && !hadCellFocus) {
      const row = rowNodes.get(visibleSelection.id).row;
      const headerBottom = table.tHead.getBoundingClientRect().bottom;
      const rowTop = row.getBoundingClientRect().top;
      const rowBottom = row.getBoundingClientRect().bottom;
      const viewportBottom = scroll.getBoundingClientRect().bottom;
      if (rowTop < headerBottom) scroll.scrollTop += rowTop - headerBottom;
      else if (rowBottom > viewportBottom) scroll.scrollTop += rowBottom - viewportBottom;
    }

    columns.forEach(({ select, count }, index) => {
      const withValues = rows.filter(row => isValue(row.cells[index])).length;
      select.setAttribute('aria-pressed', String(index === activeColumn));
      count.replaceChildren(element('span', 'matrix-count-visual', `${withValues}/${rows.length}`),
        element('span', 'matrix-sr-only', `${withValues} of ${rows.length} variants with values`));
      count.firstChild.setAttribute('aria-hidden', 'true');
    });
    const omitted = screenedMatrixOmissions(data.accelerators, state);
    const noun = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
    const summaryText = rows.length === cohort.length ? noun(rows.length, 'variant') : `${rows.length} of ${noun(cohort.length, 'variant')}`;
    const coverage = omitted ? `${summaryText} · ${noun(omitted, 'screened variant')} hidden by filters` : summaryText;
    if (counts.textContent !== coverage) counts.textContent = coverage;
  }

  for (const control of [status, sort]) control.addEventListener('change', render);
  return (nextState, nextCohort) => {
    state = nextState;
    cohort = nextCohort;
    render();
  };
}
