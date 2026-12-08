import { matchesHardware, METRICS, PRECISIONS } from '../dashboard/state.mjs';
import { bandwidthCell, capacityCell } from '../dashboard/views/comparison-data.mjs';
import { domainValues, manufacturerSpread, metricValue } from '../dashboard/views/explorer-data.mjs';

const d3 = globalThis.d3;
const named = 'Unknown manufacturer';
const colors = {
  NVIDIA: '#aada6c', Google: '#76c2eb', AMD: '#ff9b77', Huawei: '#bb9deb', Intel: '#73d4c5',
  'Amazon AWS': '#f3c871', Meta: '#a5afff', Cerebras: '#eb9ec8', Graphcore: '#91d2ab',
};
const otherColors = ['#c6d5b4', '#eba8a1', '#b6acd2', '#d8c698', '#8ebbd2', '#d5b1d4', '#d1a879'];

export const makerName = name => name || named;
export const makerColor = name => colors[name] ?? otherColors[
  Array.from(name ?? '').reduce((sum, letter) => sum + letter.charCodeAt(0), 0) % otherColors.length
];

export function makerGroups(chips) {
  return Array.from(d3.group(chips, chip => chip.manufacturer ?? ''), ([name, records]) => ({
    name,
    chips: records.sort((a, b) => (a.release_date ?? '').localeCompare(b.release_date ?? '') || a.name.localeCompare(b.name)),
  })).sort((a, b) => b.chips.length - a.chips.length || a.name.localeCompare(b.name));
}

function radialLayout(groups, width, height) {
  if (!groups.length) return [];
  const nodes = groups.map(group => ({ group, r: 19 + 17 * Math.sqrt(group.chips.length) }));
  d3.packSiblings(nodes);
  const enclosure = d3.packEnclose(nodes);
  const sx = (width - 62) / (2 * enclosure.r);
  const sy = (height - 40) / (2 * enclosure.r);
  return nodes.map(({ group, x, y, r }, groupIndex) => {
    const hubX = width / 2 + (x - enclosure.x) * sx;
    const hubY = height / 2 + (y - enclosure.y) * sy;
    let count = 0;
    const rings = Math.max(1, Math.round(Math.sqrt(group.chips.length) / 2.5));
    const weights = rings * (rings + 1) / 2;
    const marks = [];
    for (let ring = 1; ring <= rings; ring++) {
      const length = ring === rings ? group.chips.length - count : Math.round(group.chips.length * ring / weights);
      const distance = (r - 12) * (.16 + .72 * ring / rings);
      for (let index = 0; index < length; index++) {
        const angle = index / length * Math.PI * 2 - .45 + groupIndex * .41 + ring * .28;
        marks.push({
          chip: group.chips[count++],
          x: hubX + Math.cos(angle) * distance * sx,
          y: hubY + Math.sin(angle) * distance * sy,
        });
      }
    }
    return { ...group, x: hubX, y: hubY, rx: r * sx * .93, ry: r * sy * .93, marks };
  });
}

function floorplanLayout(groups, width, height) {
  if (!groups.length) return [];
  const grid = d3.hierarchy({ children: groups }).sum(group => group.chips?.length ?? 0);
  d3.treemap().tile(d3.treemapBinary).size([width - 42, height - 24]).paddingInner(4)(grid);
  const regions = grid.leaves().map(({ data, x0, y0, x1, y1 }) => {
    const x = x0 + 3;
    const y = y0 + 4;
    const w = x1 - x0;
    const h = y1 - y0;
    const label = h > 38 && w > 74;
    const top = label ? 26 : 4;
    const innerWidth = w - 8;
    const innerHeight = h - top - 4;
    const cols = Math.max(1, Math.min(data.chips.length, Math.round(Math.sqrt(data.chips.length * innerWidth / Math.max(innerHeight, 1)))));
    const rows = Math.ceil(data.chips.length / cols);
    const cellWidth = innerWidth / cols;
    const cellHeight = innerHeight / rows;
    const cellSize = Math.min(cellWidth, cellHeight);
    return {
      ...data, x, y, w, h, label,
      marks: data.chips.map((chip, index) => ({
        chip,
        x: x + 4 + (index % cols + .5) * cellWidth,
        y: y + top + (Math.floor(index / cols) + .5) * cellHeight,
        cellSize,
      })),
    };
  });
  const cells = regions.flatMap(region => region.marks);
  const tileSize = Math.max(3, Math.min(width < 500 ? 11 : 26, d3.min(cells, item => item.cellSize) * .77));
  for (const cell of cells) cell.tileSize = tileSize;
  return regions;
}

function useColor(selection, nameOf) {
  return selection.style('--maker', item => makerColor(nameOf(item)));
}

function keyboardActivate(selection, callback) {
  selection.on('click', (event, datum) => callback(datum, event.detail === 0, event)).on('keydown', (event, datum) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      callback(datum, true, event);
    }
  });
}

const shortChip = chip => chip.manufacturer && chip.name.startsWith(chip.manufacturer + ' ')
  ? chip.name.slice(chip.manufacturer.length + 1) : chip.name;

function drawMarks(layer, records, { state, onChip, width, height, isMap, pointDetail, candidateIds = [] }) {
  const candidates = new Set(candidateIds);
  const marks = useColor(layer.selectAll('.mark').data(records, item => item.chip.chip_id).join('g'), item => item.chip.manufacturer)
    .attr('class', 'mark').classed('tile', item => Boolean(item.tileSize))
    .classed('is-key', item => item.keyLabel)
    .classed('is-screened', item => item.chip.uncertain_compute)
    .classed('is-unreported', item => isMap && !(item.chip[PRECISIONS[state.precision].compute] > 0))
    .classed('is-shortlisted', item => state.selectedChipIds.includes(item.chip.chip_id))
    .classed('is-candidate', item => candidates.has(item.chip.chip_id))
    .attr('transform', item => `translate(${item.x},${item.y})`)
    .attr('role', 'button')
    .attr('aria-label', item => [`Inspect ${item.chip.name}`, pointDetail?.(item),
      candidates.has(item.chip.chip_id) ? 'Brush candidate' : null].filter(Boolean).join(', '))
    .attr('aria-pressed', item => String(item.chip.chip_id === state.inspectedId))
    .attr('data-chip-id', item => item.chip.chip_id)
    .attr('tabindex', (item, index) => index === 0 ? 0 : -1);

  marks.each(function(item) {
    const mark = d3.select(this);
    mark.append('circle').attr('class', 'hit').attr('r', item.tileSize ? Math.max(7, item.tileSize * .55) : 8);
    if (item.tileSize) {
      mark.append('rect').attr('class', 'glyph').attr('width', item.tileSize).attr('height', item.tileSize)
        .attr('x', -item.tileSize / 2).attr('y', -item.tileSize / 2);
    } else {
      mark.append('circle').attr('class', 'glyph').attr('r', isMap ? 3.5 : 4.5);
    }
    mark.append('circle').attr('class', 'ring').attr('r', item.tileSize ? item.tileSize / Math.SQRT2 + 2 : 8);
    if (candidates.has(item.chip.chip_id)) mark.append('path').attr('class', 'candidate-ring').attr('d', 'M0,-11L11,0L0,11L-11,0Z');
    mark.append('text').attr('class', 'chip-label').attr('aria-hidden', 'true')
      .attr('x', item.x > width * .78 ? -10 : 10).attr('y', 4).attr('text-anchor', item.x > width * .78 ? 'end' : 'start')
      .text(shortChip(item.chip));
  });

  function pointerMark(event, hit) {
    if (state.mode !== 'timeline' || state.explorerMode !== 'time') return hit;
    const [x, y] = d3.pointer(event, layer.node());
    const distance = point => Math.hypot(point.x - x, point.y - y);
    return records.reduce((nearest, point) => distance(point) < distance(nearest) ? point : nearest, hit);
  }

  keyboardActivate(marks, (item, keyboard, event) => {
    const point = keyboard ? item : pointerMark(event, item);
    onChip(point.chip.chip_id, keyboard, event.currentTarget);
  });
  marks.on('keydown.arrows', function(event) {
    const dx = Number(event.key === 'ArrowRight') - Number(event.key === 'ArrowLeft');
    const dy = Number(event.key === 'ArrowDown') - Number(event.key === 'ArrowUp');
    if (!dx && !dy && !['Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const from = d3.select(this).datum();
    const candidates = records.filter(item => (item.x - from.x) * dx + (item.y - from.y) * dy > 0);
    const peers = from.coincident;
    const nextPeer = dx && peers?.[peers.indexOf(from) + dx];
    const target = event.key === 'Home' ? records[0] : event.key === 'End' ? records.at(-1)
      : nextPeer || d3.least(candidates, item => Math.hypot(item.x - from.x, item.y - from.y));
    if (target) marks.filter(item => item === target).node()?.focus();
  });
  marks.on('focus.roving', function() { marks.attr('tabindex', -1); this.setAttribute('tabindex', '0'); });
  const callout = layer.append('g').attr('aria-hidden', 'true');
  const labelLayer = callout.append('text').attr('class', 'active-label');
  const detailLayer = callout.append('text').attr('class', 'active-label hover-value');
  let hoverId = null;
  let focusId = null;

  function render() {
    const activeId = focusId ?? hoverId ?? state.inspectedId;
    const active = records.find(item => item.chip.chip_id === activeId);
    const maker = active?.chip.manufacturer ?? '';
    marks.classed('is-active', item => item === active)
      .classed('is-selected', item => item.chip.chip_id === state.inspectedId)
      .classed('is-quiet', item => Boolean(active && item !== active &&
        (isMap ? (item.chip.manufacturer ?? '') !== maker :
          !state.selectedChipIds.includes(item.chip.chip_id) && !candidates.has(item.chip.chip_id))));
    const world = d3.select(layer.node().parentNode);
    world.selectAll('.edge').classed('is-active', item => item === active)
      .classed('is-quiet', item => Boolean(active && item !== active));
    world.selectAll('.maker-hub, .boundary').classed('is-quiet', group => Boolean(active && maker !== group.name));
    callout.attr('display', active ? null : 'none');
    if (active) {
      const end = active.x > width * .70;
      const x = active.x + (end ? -12 : 12);
      const y = Math.min(height - 18, Math.max(12, active.y - (active.tileSize ?? 0) / 2 - 8));
      callout.attr('text-anchor', end ? 'end' : 'start');
      labelLayer.attr('x', x).attr('y', y).text(active.chip.name);
      const capacity = isMap ? capacityCell(active.chip).value : null;
      const value = isMap ? [active.chip.releaseDate?.getUTCFullYear() ?? 'Undated',
        capacity > 0 ? `${d3.format('~g')(capacity)} GB off-chip` : null].filter(Boolean).join(' · ') : pointDetail(active);
      detailLayer.attr('x', x).attr('y', y + 13).text(value);
    }
  }
  function pointerLabel(event, item) {
    const id = pointerMark(event, item).chip.chip_id;
    if (id === hoverId && !focusId) return;
    hoverId = id;
    focusId = null;
    render();
  }

  marks.on('pointerenter', pointerLabel)
    .on('pointermove', pointerLabel)
    .on('pointerleave', () => { hoverId = null; render(); })
    .on('focus', (_, item) => { focusId = item.chip.chip_id; render(); })
    .on('blur', () => { focusId = null; render(); });
  render();
  return records.find(item => item.chip.chip_id === state.inspectedId);
}

export function drawEcosystem(world, groups, options) {
  const { state, width, height, onMaker } = options;
  const floorplan = state.layout === 'floorplan';
  const groupsLayout = (floorplan ? floorplanLayout : radialLayout)(groups, width, height);
  const marks = groupsLayout.flatMap((group, index) => group.marks.map((item, markIndex) => Object.assign(item, {
    hub: group,
    keyLabel: !floorplan && width > 550 && index < 3 && markIndex === group.marks.length - 1,
  })));

  world.attr('class', `show-${state.labels}`);
  if (floorplan) {
    const regions = useColor(world.append('g').selectAll('g').data(groupsLayout).join('g'), group => group.name);
    regions.append('rect').attr('class', 'region').attr('x', group => group.x).attr('y', group => group.y)
      .attr('width', group => group.w).attr('height', group => group.h);
    regions.filter(group => group.label).append('text').attr('class', 'region-title')
      .attr('x', group => group.x + 8).attr('y', group => group.y + 17)
      .text(group => {
        const title = `${makerName(group.name)} · ${group.chips.length}`;
        return title.length * 6 < group.w - 14 ? title : `${makerName(group.name).split(' ')[0]} · ${group.chips.length}`;
      })
      .each(function(group) {
        const text = d3.select(this);
        if (this.getComputedTextLength() > group.w - 12) text.text(group.chips.length);
      });
  } else {
    useColor(world.append('g').selectAll('ellipse').data(groupsLayout.filter(group => group.chips.length >= 3)).join('ellipse'), group => group.name)
      .attr('class', 'boundary').attr('cx', group => group.x).attr('cy', group => group.y)
      .attr('rx', group => group.rx).attr('ry', group => group.ry);
    useColor(world.append('g').selectAll('line').data(marks.filter(item => item.hub.name)).join('line'), item => item.chip.manufacturer)
      .attr('class', 'edge').attr('x1', item => item.hub.x).attr('y1', item => item.hub.y)
      .attr('x2', item => item.x).attr('y2', item => item.y);
  }

  const active = drawMarks(world.append('g'), marks, { ...options, candidateIds: [], isMap: true });
  if (!floorplan) {
    const hubs = useColor(world.append('g').selectAll('g').data(groupsLayout.filter(group => group.name)).join('g'), group => group.name)
      .attr('class', 'maker-hub').attr('transform', group => `translate(${group.x},${group.y})`)
      .attr('role', 'button').attr('tabindex', 0).attr('aria-label', group => `Filter to ${makerName(group.name)}`);
    hubs.append('circle').attr('r', 12).attr('fill', 'transparent');
    hubs.append('path').attr('class', 'hub-glyph').attr('d', 'M0,-5L5,0L0,5L-5,0Z');
    const textSide = group => group.x > width * .78 ? 'end' : 'start';
    const textX = group => textSide(group) === 'end' ? -9 : 9;
    const labeled = hubs.filter(group => state.labels === 'all' || state.labels === 'key' && group.chips.length >= (width < 455 ? 11 : 2));
    labeled.append('text').attr('class', 'maker-name').attr('x', textX).attr('text-anchor', textSide)
      .attr('y', -3).text(group => {
        const name = makerName(group.name);
        return name.length > 24 ? name.slice(0, 22) + '…' : name;
      });
    labeled.filter(group => width > 460 && group.chips.length >= 4).append('text').attr('class', 'maker-count')
      .attr('x', textX).attr('text-anchor', textSide).attr('y', 9).text(group => group.chips.length);
    keyboardActivate(hubs, (group, keyboard) => onMaker(group.name, keyboard));
  }
  return active;
}

export function drawTimeline(world, sample, accelerators, fits, options) {
  const { state, width, height } = options;
  const { unit } = METRICS[state.metric];
  const left = width < 475 ? 49 : 66;
  const right = width - 20;
  const top = 22;
  const bottom = height - 106;
  const years = d3.extent(accelerators, releaseYear);
  if (years[0] === undefined) return;
  const from = state.dateRange[0] ?? years[0];
  const through = state.dateRange[1] ?? years[1];
  const startDate = yearStart(from);
  const endDate = yearStart(through + 1);
  const x = d3.scaleUtc([startDate, endDate], [left, right]);
  const y = logScale(domainValues(accelerators, state.metric), [bottom, top]);
  const yearStep = Math.max(1, Math.ceil((through - from + 1) / Math.max(1, Math.floor((right - left) / 63))));
  const xTicks = from === through ? d3.utcMonth.every(width < 500 ? 3 : 2).range(startDate, endDate)
    : d3.range(from, through + 1, yearStep).map(yearStart);
  world.append('g').attr('class', 'axis').attr('aria-hidden', 'true').attr('transform', `translate(0,${bottom})`)
    .call(d3.axisBottom(x).tickValues(xTicks).tickFormat(d3.utcFormat(from === through ? '%b' : '%Y')).tickSizeOuter(0));
  world.append('g').attr('class', 'axis').attr('aria-hidden', 'true').attr('transform', `translate(${left},0)`)
    .call(d3.axisLeft(y).tickValues(logTicks(y, bottom - top, 45)).tickFormat(formatLogTick).tickSize(left - right).tickSizeOuter(0));
  world.append('text').attr('class', 'axis-label').attr('x', left).attr('y', 13).text(`${unit} · log scale`);
  world.append('text').attr('class', 'axis-label').attr('x', left).attr('y', bottom + 34)
    .text(from === through ? `Reported release date · ${from}` : 'Reported release date');

  const clip = world.append('clipPath').attr('id', 'timeline-frame');
  clip.append('rect').attr('x', left).attr('y', top).attr('width', right - left).attr('height', bottom - top);
  const fitLayer = world.append('g').attr('clip-path', 'url(#timeline-frame)');
  for (const { fit, secondary } of fits) {
    if (!fit) continue;
    const bounds = d3.range(Math.round((fit.span[1] - fit.span[0]) * 12) + 1).map(month => {
      const value = fit.span[0] + month / 12;
      const year = Math.floor(value);
      return { date: new Date(Date.UTC(year, Math.round((value - year) * 12), 1)), ...fit.meanAt(value) };
    });
    fitLayer.append('path').attr('class', 'fit-band').classed('fit-secondary', secondary)
      .attr('d', d3.area().x(item => x(item.date)).y0(item => y(item.low)).y1(item => y(item.high))(bounds));
    fitLayer.append('path').attr('class', 'fit-line').classed('fit-secondary', secondary)
      .attr('d', d3.line().x(item => x(item.date)).y(item => y(item.estimate))(bounds));
  }
  const points = sample.points.map(({ chip, value }) => ({ chip, value, x: x(chip.releaseDate), y: y(value) }));
  const formatDate = d3.utcFormat('%d %b %Y');
  const formatValue = d3.format(',.4~r');
  for (const peers of d3.group(points, item => `${item.chip.release_date}|${item.value}`).values()) {
    if (peers.length > 1) for (const item of peers) item.coincident = peers;
  }
  drawMarks(world.append('g'), points, { ...options, candidateIds: [], height: bottom, isMap: false,
    pointDetail: ({ chip, value, coincident }) => `${formatValue(value)} ${unit} · ${formatDate(chip.releaseDate)}` +
      (coincident ? ` · ${coincident.length} variants here` : '') });
  drawDateBrush(world, accelerators, options, years, left, right);
}

const releaseYear = chip => chip.releaseDate?.getUTCFullYear();
const yearStart = year => new Date(Date.UTC(year, 0, 1));
const formatLogTick = value => value < 1 ? d3.format('~g')(value) : d3.format('~s')(value);

function logScale(values, range) {
  const [min = 1, max = 10] = d3.extent(values);
  const domain = min === max ? [min / 1.5, max * 1.5] : [min, max];
  return d3.scaleLog(domain, range).nice();
}

function logTicks(scale, space, spacing) {
  const limit = Math.max(2, Math.floor(space / spacing));
  const values = scale.ticks();
  const byLeading = steps => values.filter(value => steps.some(step =>
    Math.abs(value / 10 ** Math.floor(Math.log10(value)) - step) < 1e-8));
  const preferred = byLeading([1, 2, 5]);
  const sparse = byLeading([1]);
  return preferred.length <= limit ? preferred : sparse.length ? sparse : preferred.filter((_, i) => i % 2 === 0);
}

function drawDateBrush(world, accelerators, { state, height, onBrush }, [firstYear, lastYear], left, right) {
  const stripTop = height - 49;
  const stripBottom = height - 21;
  const strip = world.append('g').attr('class', 'date-context').attr('aria-hidden', 'true');
  const x = d3.scaleLinear([firstYear, lastYear + 1], [left, right]);
  const eligible = accelerators.filter(chip => matchesHardware(chip, state) &&
    metricValue(chip, state.metric, state.precision) > 0 && chip.releaseDate);
  const counts = d3.rollups(eligible, rows => rows.length, releaseYear);
  const y = d3.scaleLinear([0, d3.max(counts, ([, count]) => count) ?? 1], [stripBottom - 1, stripTop + 4]);
  strip.append('rect').attr('class', 'date-context-frame').attr('x', left).attr('y', stripTop)
    .attr('width', right - left).attr('height', stripBottom - stripTop);
  strip.selectAll('.date-count').data(counts).join('rect').attr('class', 'date-count')
    .attr('x', ([year]) => x(year) + .75).attr('width', Math.max(.5, x(firstYear + 1) - left - 1.5))
    .attr('y', ([, count]) => y(count)).attr('height', ([, count]) => stripBottom - y(count));
  const from = state.dateRange[0] ?? firstYear;
  const through = state.dateRange[1] ?? lastYear;
  const selectionLabel = state.dateRange.every(year => year === null) ? 'All years' : from === through ? String(from) : `${from}–${through}`;
  strip.append('text').attr('class', 'axis-label').attr('x', right).attr('y', stripTop - 7)
    .attr('text-anchor', 'end').text(selectionLabel);
  strip.append('text').attr('class', 'axis-label').attr('x', left).attr('y', stripTop - 7)
    .text(right - left < 290 ? 'Drag to filter years' : 'Drag a release-year range');
  const labels = firstYear === lastYear ? [firstYear] : [firstYear, lastYear];
  strip.selectAll('.date-bound').data(labels).join('text').attr('class', 'axis-label date-bound')
    .attr('x', year => year === firstYear ? left : right).attr('y', height - 6)
    .attr('text-anchor', year => year === firstYear ? 'start' : 'end').text(year => year);

  if (!onBrush) return;
  const chosen = state.dateRange.some(year => year !== null) ? [x(from), x(through + 1)] : null;
  const brush = d3.brushX().extent([[left, stripTop], [right, stripBottom]]).on('end', event => {
    if (!event.sourceEvent) return;
    if (event.sourceEvent.type === 'touchcancel') {
      brushLayer.call(brush.move, chosen);
      return;
    }
    const selection = event.selection;
    const start = selection ? Math.floor(x.invert(selection[0]) + 1e-8) : firstYear;
    const end = selection ? Math.ceil(x.invert(selection[1]) - 1e-8) - 1 : lastYear;
    const reset = !selection || start === firstYear && end === lastYear;
    const next = reset ? null : [x(start), x(end + 1)];
    brushLayer.call(brush.move, next);
    if (reset ? chosen : start !== from || end !== through) onBrush(reset ? [null, null] : [start, end]);
  });
  const brushLayer = strip.append('g').attr('class', 'chart-brush timeline-brush').call(brush);
  brushLayer.call(brush.move, chosen);
}

export function drawManufacturerDistribution(world, sample, accelerators, { state, width, height }) {
  const { label, unit } = METRICS[state.metric];
  const spread = manufacturerSpread(sample.points);
  const left = Math.min(width * .48, 192);
  const right = width - 22;
  const top = 23;
  const bottom = height - 39;
  const rowHeight = Math.min(35, (bottom - top) / Math.max(1, spread.length));
  const x = logScale(domainValues(accelerators, state.metric), [left, right]);
  const fontSize = Math.max(9, Math.min(12, rowHeight - 1));
  const rowsBottom = top + rowHeight * spread.length;
  const axisY = spread.length ? rowsBottom + 3 : bottom;
  world.append('g').attr('class', 'axis').attr('aria-hidden', 'true').attr('transform', `translate(0,${axisY})`)
    .call(d3.axisBottom(x).tickValues(logTicks(x, right - left, 48)).tickFormat(formatLogTick).tickSize(top - axisY).tickSizeOuter(0))
    .selectAll('text').attr('y', 9);
  world.append('text').attr('class', 'axis-label').attr('x', left).attr('y', axisY + 32).text(`${unit} · log scale`);
  world.append('text').attr('class', 'axis-label').attr('x', 9).attr('y', 13).text('Manufacturer');
  world.append('text').attr('class', 'axis-label').attr('x', left - 13).attr('y', 13).attr('text-anchor', 'end').text('n');

  const rows = useColor(world.append('g').attr('class', 'maker-spread').selectAll('g').data(spread).join('g'), row => row.name === named ? '' : row.name)
    .attr('class', 'spread-row').attr('transform', (_, index) => `translate(0,${top + (index + .5) * rowHeight})`)
    .attr('role', 'img').attr('aria-label', row => `${row.name}, ${row.count} ${row.count === 1 ? 'variant' : 'variants'}. ` +
      `${label}, minimum ${row.min}, median ${row.median}, maximum ${row.max} ${unit}.`);
  rows.append('rect').attr('class', 'spread-hit').attr('x', 0).attr('y', -rowHeight / 2).attr('width', width).attr('height', rowHeight);
  rows.append('title').text(row => `${row.name} · n = ${row.count}\nMin ${row.min} · Median ${row.median} · Max ${row.max} ${unit}`);
  rows.append('text').attr('class', 'spread-maker').attr('x', 9).attr('dy', '.33em').attr('font-size', fontSize)
    .text(row => row.name).each(function(row) {
      let length = row.name.length;
      while (length > 1 && this.getComputedTextLength() > left - 44) {
        this.textContent = `${row.name.slice(0, --length).trimEnd()}…`;
      }
    });
  rows.append('text').attr('class', 'spread-count').attr('x', left - 13).attr('dy', '.33em').attr('font-size', fontSize)
    .attr('text-anchor', 'end').text(row => row.count);
  rows.append('line').attr('class', 'spread-range').attr('x1', row => x(row.min)).attr('x2', row => x(row.max));
  rows.filter(row => row.min !== row.max).selectAll('line.spread-end').data(row => [row.min, row.max]).join('line')
    .attr('class', 'spread-end').attr('x1', value => x(value)).attr('x2', value => x(value)).attr('y1', -3).attr('y2', 3);
  rows.append('circle').attr('class', 'spread-median').attr('cx', row => x(row.median)).attr('r', Math.min(4.5, rowHeight * .3));
  return spread;
}

export function tradeoffPairs(cohort) {
  return cohort.flatMap(chip => {
    const capacity = capacityCell(chip);
    const bandwidth = bandwidthCell(chip);
    return capacity.status === 'ok' && bandwidth.status === 'ok'
      ? [{ chip, capacity: capacity.value, bandwidth: bandwidth.value }] : [];
  });
}

export function drawTradeoffs(world, cohort, options) {
  const { width, height, onCandidates } = options;
  const left = width < 465 ? 51 : 69;
  const right = width - 21;
  const top = 22;
  const bottom = height - 43;
  const pairs = tradeoffPairs(cohort);
  const x = logScale(pairs.map(item => item.capacity), [left + 2, right - 2]);
  const y = logScale(pairs.map(item => item.bandwidth), [bottom - 2, top + 2]);
  world.append('g').attr('class', 'axis').attr('aria-hidden', 'true').attr('transform', `translate(0,${bottom})`)
    .call(d3.axisBottom(x).tickValues(logTicks(x, right - left, 55)).tickFormat(formatLogTick).tickSize(top - bottom).tickSizeOuter(0))
    .selectAll('text').attr('y', 9);
  world.append('g').attr('class', 'axis').attr('aria-hidden', 'true').attr('transform', `translate(${left},0)`)
    .call(d3.axisLeft(y).tickValues(logTicks(y, bottom - top, 44)).tickFormat(formatLogTick).tickSize(left - right).tickSizeOuter(0));
  world.append('text').attr('class', 'axis-label').attr('x', left).attr('y', 13).text('Off-chip bandwidth (TB/s) · log');
  world.append('text').attr('class', 'axis-label').attr('x', left).attr('y', height - 10).text('Off-chip capacity (GB) · log');

  const points = pairs.map(item => ({ ...item, x: x(item.capacity), y: y(item.bandwidth) }));
  if (onCandidates && points.length) {
    const brush = d3.brush().extent([[left, top], [right, bottom]]).on('end', event => {
      if (!event.sourceEvent || !event.selection) return;
      brushLayer.call(brush.move, null);
      if (event.sourceEvent.type === 'touchcancel') return;
      const [[x0, y0], [x1, y1]] = event.selection;
      const ids = points.filter(point => point.x >= x0 && point.x <= x1 && point.y >= y0 && point.y <= y1)
        .map(point => point.chip.chip_id);
      onCandidates(ids);
    });
    const brushLayer = world.append('g').attr('class', 'chart-brush tradeoff-brush').attr('aria-hidden', 'true').call(brush);
  }
  drawMarks(world.append('g').attr('class', 'tradeoff-marks'), points, { ...options, isMap: false,
    pointDetail: ({ capacity, bandwidth }) => `${capacity} GB · ${bandwidth} TB/s` });
  return pairs;
}
