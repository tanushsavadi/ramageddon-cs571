// Builds the RAMageddon deck from one layout definition:
//   presentation/build/deck.html  -> slides/*.png and RAMageddon_Slides.pdf (rendered in Chromium)
//   presentation/RAMageddon_Slides.pptx (native, editable text and shapes)
// Usage: NODE_PATH=<dir with pptxgenjs and playwright> node presentation/tools/build_deck.cjs
// Coordinates are CSS pixels on a 1920x1080 canvas. 144 px = 1 inch, so 1 px = 0.5 pt.

const fs = require('fs');
const path = require('path');
const PptxGenJS = require('pptxgenjs');

const ROOT = path.resolve(__dirname, '..');
const OUT = { html: path.join(ROOT, 'build', 'deck.html'), png: path.join(ROOT, 'slides'),
  pdf: path.join(ROOT, 'RAMageddon_Slides.pdf'), pptx: path.join(ROOT, 'RAMageddon_Slides.pptx'), rec: path.join(ROOT, 'recording') };
// Slides each person shows in their own recording (1-based).
const RECORDING = { '01_Gaurang_slides.pdf': [1, 2, 3], '02_Aarya_slides.pdf': [4, 5], '03_Tanush_closing.pdf': [6] };

const C = { field: '101310', fg: 'ECF0E6', muted: 'A9B0A2', quiet: '8F9889', rule: '30372D', strong: '475144',
  accent: 'D4F08B', blue: '94C4F6', orange: 'EDB283', green: '86D3B2', tint: '1A2016', panel: '161A15' };
const F = { head: 'Barlow Condensed', body: 'Instrument Sans', semi: 'Instrument Sans SemiBold', mono: 'Menlo' };

// ---------- element helpers ----------
const text = (x, y, w, h, runs, o = {}) => ({ t: 'text', x, y, w, h, runs: typeof runs === 'string' ? [{ text: runs }] : runs, ...o });
const rect = (x, y, w, h, o = {}) => ({ t: 'rect', x, y, w, h, ...o });
const hline = (x1, x2, y, o = {}) => ({ t: 'line', x1, y1: y, x2, y2: y, ...o });
const vline = (x, y1, y2, o = {}) => ({ t: 'line', x1: x, y1, x2: x, y2, ...o });
const dot = (cx, cy, r, color) => ({ t: 'circle', cx, cy, r, color });
const image = (x, y, w, h, src, o = {}) => ({ t: 'image', x, y, w, h, src, ...o });
const R = (text, o = {}) => ({ text, ...o });

const L = 140, RIGHT = 1780;
const title = s => text(L, 92, RIGHT - L, 90, s, { font: 'head', size: 64, color: C.fg, lh: 1.05 });
const footer = note => [
  text(L, 1004, 300, 34, 'RAMAGEDDON', { font: 'head', size: 24, color: C.muted, spacing: 1 }),
  text(700, 1008, RIGHT - 700, 30, note, { size: 19, color: C.quiet, align: 'right' }),
];

// ---------- script → speaker notes ----------
const script = fs.readFileSync(path.join(ROOT, 'SCRIPT.md'), 'utf8');
const block = n => {
  const m = script.match(new RegExp(`^### ${n} · (\\w+) · [^\\n]+\\n([\\s\\S]*?)(?=^### |$(?![\\s\\S]))`, 'm'));
  if (!m) throw new Error(`Script block ${n} missing`);
  const spoken = m[2].split('\n').filter(l => l.startsWith('> ')).map(l => l.slice(2)).join(' ');
  return `${m[1]}: ${spoken}`;
};

// ---------- slides ----------
const slides = [];

// 1 · Title and the claim
{
  const els = [
    text(L, 238, 820, 170, 'RAMageddon', { font: 'head', size: 156, color: C.fg, lh: 1 }),
    text(L, 410, 820, 56, 'When Moore met the memory wall', { size: 40, color: C.muted }),
    text(L, 560, 820, 40, 'Team 15 · Gaurang Patil · Aarya Doshi · Tanush Savadi', { size: 28, color: C.fg }),
    text(L, 606, 820, 70, [R('COMPSCI 571 Data Visualization & Exploration · UMass Amherst · Fall 2026', { breakLine: true }), R('Instructor: Dr. Narges Mahyar')], { size: 21, color: C.muted, lh: 1.45 }),
    hline(1000, RIGHT, 250, { color: C.strong }),
    text(1000, 280, 780, 260, [
      R('“Over the past 20 years, peak server hardware FLOPS has been scaling at '), R('3.0×/2yrs', { color: C.blue, bold: true }),
      R(', outpacing the growth of DRAM and interconnect bandwidth, which have only scaled at '), R('1.6', { color: C.orange, bold: true }),
      R(' and 1.4 times every 2 years, respectively.”')], { size: 33, color: C.fg, lh: 1.42 }),
    text(1000, 556, 780, 32, 'Gholami et al., “AI and Memory Wall,” IEEE Micro, 2024', { size: 21, color: C.muted }),
  ];
  // Schematic from the paper's stated 20-year totals (compute 60,000×, DRAM 100×), log scale.
  const x0 = 1060, x1 = 1460, yb = 880, H = 220, ly = v => yb - Math.log10(v) / Math.log10(60000) * H;
  els.push(hline(x0, x1, yb, { color: C.strong }));
  els.push({ t: 'path', points: [[x0, yb], [x1, ly(60000)]], color: C.blue, width: 4 });
  els.push({ t: 'path', points: [[x0, yb], [x1, ly(100)]], color: C.orange, width: 4 });
  els.push(text(x1 + 22, ly(60000) - 18, 300, 34, [R('60,000× ', { font: 'mono', bold: true, color: C.blue }), R('peak compute', { color: C.fg })], { size: 23 }));
  els.push(text(x1 + 22, ly(100) - 18, 300, 34, [R('100× ', { font: 'mono', bold: true, color: C.orange }), R('DRAM bandwidth', { color: C.fg })], { size: 23 }));
  els.push(text(x0 - 64, yb - 15, 52, 30, '1×', { font: 'mono', bold: true, size: 22, color: C.muted, align: 'right' }));
  els.push(vline(x0, yb, yb + 10, { color: C.strong }));
  els.push(vline(x1, yb, yb + 10, { color: C.strong }));
  els.push(text(x0 - 40, yb + 14, 80, 30, 'start', { size: 20, color: C.muted, align: 'center' }));
  els.push(text(x1 - 90, yb + 14, 180, 30, '20 years later', { size: 20, color: C.muted, align: 'center' }));
  els.push(text(1000, yb + 56, 780, 30, 'Growth over 20 years as stated in the paper (log scale, drawn from its totals)', { size: 19, color: C.quiet }));
  slides.push({ els, notes: block(1) });
}

// 2 · Same chip, three peaks
{
  const rows = [['FP32', 66.91, 19.97], ['Dense FP16/BF16', 989.5, 295.4], ['FP8', 1979, 590.7]];
  const els = [title('Same chip, same memory, three different “peaks”'),
    text(L, 190, 1200, 40, [R('NVIDIA H100 SXM5 80GB', { font: 'semi', color: C.fg }), R('  ·  off-chip bandwidth '), R('3.35 TB/s', { font: 'mono', color: C.orange })], { size: 28, color: C.muted }),
    text(470, 270, 300, 28, 'peak compute', { size: 20, color: C.quiet }),
    text(800, 270, 170, 28, 'bandwidth', { size: 20, color: C.quiet }),
    text(1000, 270, 500, 28, 'peak ÷ bandwidth = FLOP/byte', { size: 20, color: C.quiet }),
  ];
  const bx = 1000, bmax = 480;
  rows.forEach(([label, tf, fpb], i) => {
    const y = 320 + i * 130;
    els.push(hline(L, RIGHT, y - 18, { color: C.rule }));
    els.push(text(L, y, 320, 60, label, { font: 'head', size: 46, color: C.fg }));
    els.push(text(470, y + 10, 310, 44, [R(tf.toLocaleString('en-US', { maximumFractionDigits: 1 }), { color: C.blue, bold: true }), R(' TFLOP/s', { color: C.muted })], { font: 'mono', size: 30 }));
    els.push(text(800, y + 12, 180, 44, '÷ 3.35 TB/s', { font: 'mono', size: 26, color: C.orange }));
    const w = Math.max(6, fpb / 590.7 * bmax);
    els.push(rect(bx, y + 12, w, 36, { fill: C.green }));
    els.push(text(bx + w + 20, y + 10, 260, 44, [R(Math.round(fpb).toLocaleString('en-US'), { bold: true, color: C.green }), R(' FLOP/byte', { color: C.muted })], { font: 'mono', size: 30 }));
  });
  els.push(hline(L, RIGHT, 692, { color: C.rule }));
  els.push(text(L, 740, 900, 140, [R('FLOP/byte', { font: 'semi', color: C.accent }), R(' = peak FLOP/s ÷ memory bandwidth. It is how much math a workload has to do per byte it reads before memory stops being the limit.')], { size: 29, color: C.fg, lh: 1.42 }));
  els.push(text(1140, 740, 640, 130, [R('Our question: ', { color: C.accent }), R('has peak compute outgrown memory bandwidth, and does the answer depend on precision?')], { font: 'semi', size: 30, color: C.fg, lh: 1.32 }));
  els.push(text(1140, 878, 640, 90, 'Newer chips keep adding faster formats, so a trend built on each chip’s fastest format mixes formats over time.', { size: 22, color: C.muted, lh: 1.42 }));
  els.push(...footer('Theoretical peaks from the Epoch AI snapshot, matching NVIDIA’s dense specifications'));
  slides.push({ els, notes: block(2) });
}

// 3 · Data
{
  const els = [title('What’s in our data')];
  const src = [
    ['Epoch AI · Machine Learning Hardware', 'core', '183 accelerators in snapshot r2. The atlas opens on the 147 datacenter / other variants (21 manufacturers, released 2011–2026); the other 36 are consumer or workstation GPUs. Peak FLOP/s per precision, off-chip bandwidth and capacity.'],
    ['Epoch AI · Notable AI Models', 'supporting', 'Parameter counts, used to size model weights.'],
    ['MemRadar', 'separate market context', 'Matched-product DDR4 and DDR5 retail price changes, October 2024 to October 2026.'],
  ];
  let y = 214;
  for (const [name, role, desc] of src) {
    els.push(hline(L, 760, y - 14, { color: C.rule }));
    els.push(text(L, y, 620, 38, [R(name, { font: 'semi', color: C.fg }), R(`  ${role}`, { color: C.quiet, size: 21 })], { size: 27 }));
    const h = desc.length > 160 ? 170 : desc.length > 80 ? 70 : 34;
    els.push(text(L, y + 46, 620, h, desc, { size: 24, color: C.muted, lh: 1.42 }));
    y += 46 + h + 40;
  }
  // Table excerpt, real r2 rows.
  const cols = [['Accelerator', 250, 'left'], ['Year', 70], ['GB', 62], ['TB/s', 72], ['FP32', 84], ['FP16', 96], ['FP8', 86], ['FP4', 96], ['FLOP/byte', 120]];
  const rows = [
    ['NVIDIA A100 SXM4', '2020', '80', '2.04', '19.5', '312', '—', '—', '153'],
    ['NVIDIA H100 SXM5', '2022', '80', '3.35', '66.9', '989.5', '1,979', '—', '295'],
    ['AMD Instinct MI300X', '2023', '192', '5.3', '163.4', '1,307', '—', '—', '247'],
    ['NVIDIA B200', '2024', '180', '7.7', '62.1', '2,250', '4,500', '9,000', '292'],
    ['Google TPU v8i', '2026', '288', '8.6', '—', '—', '—', '10,100', '—'],
  ];
  const tx = 850, ty = 214, rh = 58;
  const xs = []; let cx = tx; for (const c of cols) { xs.push(cx); cx += c[1]; }
  const ratioX = xs[8] - 10;
  els.push(rect(ratioX, ty - 16, cols[8][1] + 10, 58 + rows.length * rh, { fill: C.tint }));
  els.push(text(xs[4], ty - 14, 362, 26, 'peak TFLOP/s by precision', { size: 18, color: C.quiet, align: 'center' }));
  els.push(text(ratioX, ty - 14, cols[8][1], 26, 'derived, FP16', { size: 18, color: C.accent, align: 'right' }));
  cols.forEach(([h, w, a], i) => els.push(text(xs[i], ty + 16, w - 10, 30, h, { size: 20, color: i === 8 ? C.accent : C.muted, align: a || 'right', font: 'semi' })));
  els.push(hline(tx, ratioX + cols[8][1] + 10, ty + 56, { color: C.strong }));
  rows.forEach((r, j) => {
    const yy = ty + 70 + j * rh;
    r.forEach((v, i) => els.push(text(xs[i], yy, cols[i][1] - 10, 32, v, {
      size: i === 0 ? 22 : 22, font: i === 0 ? 'body' : 'mono', align: i === 0 ? 'left' : 'right',
      color: v === '—' ? C.quiet : i === 8 ? C.accent : C.fg })));
    els.push(hline(tx, ratioX + cols[8][1] + 10, yy + rh - 12, { color: C.rule }));
  });
  els.push(text(tx, ty + 70 + rows.length * rh + 18, 920, 70, [R('FLOP/byte', { font: 'semi', color: C.accent }), R(' is peak FLOP/s ÷ bandwidth, computed for each precision. A dash means not reported, or withheld after our audit (TPU v8i FP8 and FP16). Missing stays missing.')], { size: 21, color: C.muted, lh: 1.42 }));
  // Limits
  const lim = [['Theoretical peaks', 'Spec-sheet maximums, not measured workload performance.'],
    ['Uneven coverage', 'Not every chip reports every precision, so each precision has its own sample.'],
    ['Frozen snapshot', 'Epoch data from Nov 4, 2026, with documented corrections (r2).']];
  lim.forEach(([h, d], i) => {
    const x = L + i * 560;
    els.push(hline(x, x + 520, 768, { color: C.strong }));
    els.push(text(x, 790, 520, 38, h, { font: 'semi', size: 28, color: C.fg }));
    els.push(text(x, 836, 520, 100, d, { size: 25, color: C.fg, lh: 1.42 }));
  });
  els.push(...footer('Sources: epoch.ai/data/machine-learning-hardware · epoch.ai/data/ai-models · memradar.com/data'));
  slides.push({ els, notes: block(3) });
}

// 4 · Personas and tasks (Aarya)
{
  const els = [title('Who we designed for, and what they need to do')];
  const personas = [
    ['P1 · ML infrastructure planner', 'Buy accelerators that won’t sit idle waiting on memory, for the models the group runs.',
      'During the yearly purchase, comparing a shortlist. Challenge: vendors quote peaks in different formats.',
      [['T1', 'Compare shortlisted chips at our precision'], ['T2', 'At a fixed precision, is FLOP/byte rising?'], ['T4', 'How many chips just to hold a model’s weights?']]],
    ['P2 · Semiconductor technology analyst', 'Check the memory wall claim before publishing, and find a defensible number to quote.',
      'On a deadline: a quick overview, then exact values with sample sizes. Challenge: numbers that measure different things.',
      [['T5', 'Does compute outpace bandwidth at each precision?'], ['T6', 'Where did FLOP/byte jump or fall?'], ['T8', 'When did DDR4 and DDR5 retail prices turn up?']]],
  ];
  personas.forEach(([who, goal, ctx, tasks], i) => {
    const x = L + i * 840, w = 760;
    els.push(hline(x, x + w, 214, { color: C.strong }));
    els.push(text(x, 236, w, 40, who, { font: 'semi', size: 32, color: C.fg }));
    els.push(text(x, 290, w, 84, goal, { size: 27, color: C.fg, lh: 1.4 }));
    els.push(text(x, 384, w, 70, ctx, { size: 22, color: C.muted, lh: 1.42 }));
    tasks.forEach(([id, t], j) => {
      const y = 510 + j * 96;
      els.push(hline(x, x + w, y - 22, { color: C.rule }));
      els.push(text(x, y, 70, 36, id, { font: 'mono', size: 27, bold: true, color: C.accent }));
      els.push(text(x + 84, y, w - 84, 40, t, { size: 27, color: C.fg }));
    });
    els.push(hline(x, x + w, 510 + 3 * 96 - 22, { color: C.rule }));
  });
  els.push(text(L, 860, 1600, 34, 'These are proposed personas: we did not interview real users. The tasks shown are the ones the demo walks through; D1 lists nine (T1–T9).', { size: 24, color: C.muted }));
  els.push(...footer('Personas and tasks from Deliverable 1'));
  slides.push({ els, notes: block(4) });
}

// 5 · Our solution: the atlas, view by task (Aarya)
{
  const els = [title('One coordinated atlas, organized around those tasks')];
  const ix = L, iy = 206, iw = 1040, ih = 585, s = iw / 1920;
  els.push(image(ix, iy, iw, ih, path.join(ROOT, 'assets', 'atlas-h100.png')));
  els.push(rect(ix, iy, iw, ih, { line: C.strong, lineWidth: 1 }));
  const regions = [[0, 62, 212, 1018, 'Start from a question', 'Investigations, plus filters for precision, years and segment.'],
    [212, 62, 1418, 1018, 'One view at a time', 'Network, Timeline, Growth, Roofline, model planning, RAM prices.'],
    [1630, 62, 290, 1018, 'Details on demand', 'Exact specs and sources for the chip you pick.']];
  // Number badges sit on empty parts of the screenshot so they don't cover its text.
  const badges = [[34, 930], [760, 104], [1664, 930]];
  regions.forEach(([rx, ry, rw, rh2, h, d], i) => {
    const bx = ix + rx * s + 3, by = iy + ry * s + 3;
    els.push(rect(bx, by, rw * s - 6, rh2 * s - 6, { line: C.accent, lineWidth: 2 }));
    const [ux, uy] = [ix + badges[i][0] * s, iy + badges[i][1] * s];
    els.push(dot(ux, uy, 15, C.accent));
    els.push(text(ux - 15, uy - 13, 30, 28, String(i + 1), { font: 'semi', size: 20, color: C.field, align: 'center' }));
    const cx = ix + i * 356;
    els.push(dot(cx + 15, 836, 15, C.accent));
    els.push(text(cx, 823, 30, 28, String(i + 1), { font: 'semi', size: 20, color: C.field, align: 'center' }));
    els.push(text(cx + 44, 819, 300, 34, h, { font: 'semi', size: 23, color: C.fg }));
    els.push(text(cx + 44, 858, 300, 90, d, { size: 21, color: C.muted, lh: 1.4 }));
  });
  // Task → view mapping
  const mx = 1250, mw = RIGHT - mx;
  els.push(hline(mx, RIGHT, 214, { color: C.strong }));
  els.push(text(mx, 232, mw, 30, 'Task → view, and why it fits', { font: 'semi', size: 24, color: C.fg }));
  const map = [['T2, T5', 'Timeline and Growth', 'Log-scale FLOP/byte over time; fits with 95% intervals and n.'],
    ['T1, T6', 'Roofline', 'Theoretical ceilings of two chips at any arithmetic intensity.'],
    ['T4', 'Model weights', 'Minimum chips for a model’s weights; a lower bound.'],
    ['T8', 'RAM prices', 'Matched-product retail series, kept separate.']];
  map.forEach(([ids, view, why], j) => {
    const y = 292 + j * 132;
    els.push(hline(mx, RIGHT, y - 16, { color: C.rule }));
    els.push(text(mx, y, 130, 30, ids, { font: 'mono', size: 21, bold: true, color: C.accent }));
    els.push(text(mx + 136, y - 2, mw - 136, 32, view, { font: 'semi', size: 24, color: C.fg }));
    els.push(text(mx + 136, y + 34, mw - 136, 80, why, { size: 21, color: C.muted, lh: 1.38 }));
  });
  els.push(hline(mx, RIGHT, 292 + 4 * 132 - 16, { color: C.rule }));
  els.push(text(mx, 822, mw, 120, 'Linked: search, the selected chip, the shortlist and the year range carry across the hardware views.', { size: 22, color: C.fg, lh: 1.42 }));
  els.push(...footer('Atlas built with D3.js over the frozen r2 snapshot; runs locally and offline'));
  slides.push({ els, notes: block(5) });
}

// 6 · Closing takeaway (Tanush, end of the demo recording)
{
  const els = [title('How big the memory wall looks depends on which FLOPs you count'),
    text(L, 250, 600, 200, [R('With each chip at its fastest format, peak compute grows '), R('3.0×', { color: C.blue, bold: true }), R(' every two years and bandwidth '), R('1.75×', { color: C.orange, bold: true }), R('.')], { size: 29, color: C.fg, lh: 1.42 }),
    text(L, 470, 600, 170, [R('Fix the precision and the gap shrinks: '), R('1.96×', { color: C.blue, bold: true }), R(' vs '), R('1.69×', { color: C.orange, bold: true }), R(' at FP16, '), R('1.61×', { color: C.blue, bold: true }), R(' vs '), R('1.57×', { color: C.orange, bold: true }), R(' at FP32.')], { size: 29, color: C.fg, lh: 1.42 }),
    text(L, 680, 600, 170, 'Our 2012–2026 accelerator sample and method differ from the paper’s, so this neither reproduces nor refutes it. Rows use different chips, and every value is a theoretical peak.', { size: 23, color: C.muted, lh: 1.45 }),
    hline(820, RIGHT, 236, { color: C.strong }),
    text(820, 256, 960, 34, [R('Our data', { font: 'semi', color: C.fg }), R('  ·  datacenter accelerators, 2012–2026 · Epoch AI snapshot r2')], { size: 22, color: C.muted }),
  ];
  const rows = [['Fastest format per chip', 86, 3.00, 1.75, 1.72], ['Dense FP16 / BF16', 50, 1.96, 1.69, 1.16], ['FP32', 64, 1.61, 1.57, 1.03]];
  const x0 = 1170, W = 440, max = 3.5, X = v => x0 + Math.log(v) / Math.log(max) * W;
  const top = 360, step = 140, bottom = top + step * rows.length - 50;
  [1, 1.5, 2, 3].forEach(t => {
    els.push(vline(X(t), top - 34, bottom, { color: t === 1 ? C.strong : C.rule, dash: t === 1 }));
    els.push(text(X(t) - 40, bottom + 12, 80, 28, `${t}×`, { font: 'mono', size: 20, color: C.muted, align: 'center' }));
  });
  els.push(text(x0, bottom + 46, W, 28, 'growth per two years · log scale', { size: 19, color: C.quiet, align: 'center' }));
  els.push(text(1660, top - 40, 120, 28, 'FLOP/byte', { size: 20, color: C.quiet }));
  rows.forEach(([label, n, c, b, r], i) => {
    const y = top + 24 + i * step;
    els.push(text(820, y - 30, 330, 36, label, { font: 'semi', size: 25, color: C.fg }));
    els.push(text(820, y + 8, 330, 30, `n = ${n} chips`, { font: 'mono', size: 19, color: C.muted }));
    els.push(hline(X(b), X(c), y, { color: C.muted, width: 3 }));
    els.push(rect(X(b) - 9, y - 9, 18, 18, { fill: C.orange }));
    els.push(dot(X(c), y, 11, C.blue));
    const close = c - b < 0.35;
    els.push(text(close ? X(b) - 96 : X(b) - 48, y - 46, 90, 28, `${b.toFixed(2)}×`, { font: 'mono', size: 21, bold: true, color: C.orange, align: close ? 'right' : 'center' }));
    els.push(text(close ? X(c) + 8 : X(c) - 48, y - 46, 96, 28, `${c.toFixed(2)}×`, { font: 'mono', size: 21, bold: true, color: C.blue, align: close ? 'left' : 'center' }));
    els.push(text(1660, y - 16, 120, 34, `${r.toFixed(2)}×`, { font: 'mono', size: 24, bold: true, color: C.green }));
  });
  const lyy = bottom + 96;
  els.push(dot(830, lyy + 13, 9, C.blue)); els.push(text(848, lyy, 200, 28, 'peak compute', { size: 20, color: C.fg }));
  els.push(rect(1020, lyy + 5, 16, 16, { fill: C.orange })); els.push(text(1046, lyy, 260, 28, 'off-chip bandwidth', { size: 20, color: C.fg }));
  els.push(...footer('Team 15 · Gaurang Patil · Aarya Doshi · Tanush Savadi · fits from docs/audits/growth_rates.md'));
  slides.push({ els, notes: block(10) });
}

// 7 · Appendix: the demo in four screens (for reading the slides without the video)
{
  const els = [title('Appendix (not in the video): what the demo shows')];
  const cells = [
    ['timeline-fastest.png', 'Timeline, fastest format per chip', 'FLOP/byte grows 1.72× per two years (n = 86, interval 1.53–1.93×).'],
    ['timeline-fp16.png', 'Same view at dense FP16/BF16', '1.16× (n = 50, 1.03–1.31×). Brushing 2022–2026 gives 0.95×, but its interval (0.73–1.25×) is wide.'],
    ['roofline.png', 'H100 vs. H200 in Roofline', 'Same 989.5 TFLOP/s peak; 3.35 vs 4.8 TB/s. Theoretical ceilings at 100 FLOP/byte: 335 vs 480 TFLOP/s.'],
    ['weights.png', 'DeepSeek-V3 weights', '1,342 GB at 16-bit: at least 17 H100s or 10 H200s (9 or 5 with 8-bit weight storage). Weights only.'],
  ];
  cells.forEach(([file, h, d], i) => {
    const x = L + (i % 2) * 830, y = 200 + Math.floor(i / 2) * 390, w = 540, hh = w * 9 / 16;
    els.push(image(x, y, w, hh, path.join(ROOT, 'assets', file)));
    els.push(rect(x, y, w, hh, { line: C.strong, lineWidth: 1 }));
    els.push(text(x + w + 24, y, 236, 70, h, { font: 'semi', size: 22, color: C.fg, lh: 1.3 }));
    els.push(text(x + w + 24, y + 70, 236, 220, d, { size: 20, color: C.muted, lh: 1.42 }));
  });
  els.push(...footer('Also in the atlas: Growth with both FP8 screening fits, and retail DDR5 +322.79% YoY (Oct 2026, 61 products)'));
  slides.push({ els, notes: 'Appendix for reading the slides without the video; not shown in the recording. Demo narration: ' + [6, 7, 8, 9].map(block).join(' | ') });
}

// ---------- HTML emitter ----------
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const fontCss = { head: `'${F.head}'`, body: `'${F.body}'`, semi: `'${F.body}'`, mono: `${F.mono}, ui-monospace, monospace` };
const weight = f => (f === 'head' ? 700 : f === 'semi' ? 600 : 400);
function htmlSlide(sl, i) {
  const svg = [], divs = [];
  for (const e of sl.els) {
    if (e.t === 'rect') svg.push(`<rect x="${e.x}" y="${e.y}" width="${e.w}" height="${e.h}" fill="${e.fill ? '#' + e.fill : 'none'}" ${e.line ? `stroke="#${e.line}" stroke-width="${e.lineWidth || 1}"` : ''}/>`);
    else if (e.t === 'line') svg.push(`<line x1="${e.x1}" y1="${e.y1}" x2="${e.x2}" y2="${e.y2}" stroke="#${e.color}" stroke-width="${e.width || 1}" ${e.dash ? 'stroke-dasharray="6 6"' : ''}/>`);
    else if (e.t === 'path') svg.push(`<polyline points="${e.points.map(p => p.join(',')).join(' ')}" fill="none" stroke="#${e.color}" stroke-width="${e.width}" stroke-linecap="round"/>`);
    else if (e.t === 'circle') svg.push(`<circle cx="${e.cx}" cy="${e.cy}" r="${e.r}" fill="#${e.color}"/>`);
    else if (e.t === 'image') svg.push(`<image href="${path.relative(path.dirname(OUT.html), e.src)}" x="${e.x}" y="${e.y}" width="${e.w}" height="${e.h}" preserveAspectRatio="none"/>`);
    else if (e.t === 'text') {
      const f = e.font || 'body';
      const runs = e.runs.map(r => {
        const rf = r.font || f;
        const st = [`color:#${r.color || e.color}`, `font-family:${fontCss[rf]}`, `font-weight:${r.bold ? 700 : weight(rf)}`, r.size ? `font-size:${r.size}px` : ''].filter(Boolean).join(';');
        return `<span style="${st}">${esc(r.text)}</span>${r.breakLine ? '<br>' : ''}`;
      }).join('');
      divs.push(`<div style="position:absolute;left:${e.x}px;top:${e.y}px;width:${e.w}px;min-height:${e.h}px;font-size:${e.size}px;line-height:${e.lh || 1.2};text-align:${e.align || 'left'};${e.spacing ? `letter-spacing:${e.spacing}px;` : ''}">${runs}</div>`);
    }
  }
  return `<section class="slide" id="s${i + 1}"><svg width="1920" height="1080" style="position:absolute;inset:0">${svg.join('')}</svg>${divs.join('')}</section>`;
}
const fontsRel = path.relative(path.dirname(OUT.html), path.join(ROOT, 'fonts'));
const html = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>RAMageddon slides</title><style>
@font-face{font-family:"${F.head}";src:url("${fontsRel}/BarlowCondensed-Bold.ttf");font-weight:700}
@font-face{font-family:"${F.body}";src:url("${fontsRel}/InstrumentSans-Regular.ttf");font-weight:400}
@font-face{font-family:"${F.body}";src:url("${fontsRel}/InstrumentSans-SemiBold.ttf");font-weight:600}
@font-face{font-family:"${F.body}";src:url("${fontsRel}/InstrumentSans-Bold.ttf");font-weight:700}
@page{size:1920px 1080px;margin:0}*{margin:0;box-sizing:border-box}body{background:#050605}
.slide{position:relative;width:1920px;height:1080px;overflow:hidden;background:#${C.field};font-family:"${F.body}";break-after:page}
</style></head><body>${slides.map(htmlSlide).join('\n')}</body></html>`;
fs.mkdirSync(path.dirname(OUT.html), { recursive: true });
fs.writeFileSync(OUT.html, html);

// ---------- PPTX emitter ----------
const IN = px => px / 144, PT = px => Math.round(px * 0.5 * 10) / 10;
const pptFont = f => ({ head: F.head, body: F.body, semi: F.semi, mono: F.mono }[f]);
async function buildPptx(only = null, file = OUT.pptx) {
  const pres = new PptxGenJS();
  pres.layout = 'LAYOUT_WIDE';
  pres.title = 'RAMageddon: When Moore Met the Memory Wall';
  pres.author = 'Tanush Savadi, Gaurang Patil, Aarya Doshi';
  pres.subject = 'Team 15 · RAMageddon · COMPSCI 571 Deliverable 3';
  pres.theme = { headFontFace: F.head, bodyFontFace: F.body };
  pres.defineSlideMaster({ title: 'RAMageddon', background: { color: C.field } });
  for (const sl of (only ? [only] : slides)) {
    const s = pres.addSlide({ masterName: 'RAMageddon' });
    for (const e of sl.els) {
      if (e.t === 'rect') s.addShape(pres.ShapeType.rect, { x: IN(e.x), y: IN(e.y), w: IN(e.w), h: IN(e.h), fill: e.fill ? { color: e.fill } : { type: 'none' }, line: e.line ? { color: e.line, width: (e.lineWidth || 1) * 0.5 } : { type: 'none' } });
      else if (e.t === 'line') s.addShape(pres.ShapeType.line, { x: IN(Math.min(e.x1, e.x2)), y: IN(Math.min(e.y1, e.y2)), w: IN(Math.abs(e.x2 - e.x1)), h: IN(Math.abs(e.y2 - e.y1)), line: { color: e.color, width: (e.width || 1) * 0.5, dashType: e.dash ? 'dash' : 'solid' } });
      else if (e.t === 'path') { const [[ax, ay], [bx, by]] = e.points; s.addShape(pres.ShapeType.line, { x: IN(Math.min(ax, bx)), y: IN(Math.min(ay, by)), w: IN(Math.abs(bx - ax)), h: IN(Math.abs(by - ay)), flipV: (by < ay) !== (bx < ax), line: { color: e.color, width: e.width * 0.5 } }); }
      else if (e.t === 'circle') s.addShape(pres.ShapeType.ellipse, { x: IN(e.cx - e.r), y: IN(e.cy - e.r), w: IN(2 * e.r), h: IN(2 * e.r), fill: { color: e.color }, line: { type: 'none' } });
      else if (e.t === 'image') s.addImage({ path: e.src, x: IN(e.x), y: IN(e.y), w: IN(e.w), h: IN(e.h) });
      else if (e.t === 'text') {
        const f = e.font || 'body';
        const runs = e.runs.map(r => ({ text: r.text, options: { color: r.color || e.color, bold: !!r.bold && (r.font || f) !== 'head', fontFace: pptFont(r.font || f), ...(r.size ? { fontSize: PT(r.size) } : {}), ...(r.breakLine ? { breakLine: true } : {}) } }));
        s.addText(runs, { x: IN(e.x), y: IN(e.y), w: IN(e.w), h: IN(e.h), fontSize: PT(e.size), fontFace: pptFont(f), color: e.color, bold: f === 'head', align: e.align || 'left', valign: 'top', margin: 0, isTextBox: true, fit: 'none', lineSpacingMultiple: (e.lh || 1.2) / 1.2, ...(e.spacing ? { charSpacing: e.spacing * 0.5 } : {}) });
      }
    }
    s.addNotes(sl.notes);
  }
  await pres.writeFile({ fileName: file });
  // Folder entries in the ZIP break some cloud previews (Canvas, Drive); drop them.
  require('child_process').execFileSync('zip', ['-dq', file, '*/']);
}

// ---------- render HTML to PNG + PDF ----------
async function render() {
  const { chromium } = require('playwright');
  const browser = await chromium.launch({ channel: 'chrome' });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  await page.goto('file://' + OUT.html);
  await page.evaluate(() => document.fonts.ready);
  fs.mkdirSync(OUT.png, { recursive: true });
  for (let i = 0; i < slides.length; i++) {
    await page.locator(`#s${i + 1}`).screenshot({ path: path.join(OUT.png, `slide-${i + 1}.png`) });
  }
  await page.pdf({ path: OUT.pdf, width: '1920px', height: '1080px', printBackground: true });
  // Per-speaker recording copies, printed from the same page so they always match the full deck.
  fs.mkdirSync(OUT.rec, { recursive: true });
  for (const [file, pages] of Object.entries(RECORDING)) {
    await page.evaluate(keep => document.querySelectorAll('.slide').forEach((el, i) => { el.style.display = keep.includes(i + 1) ? '' : 'none'; }), pages);
    await page.pdf({ path: path.join(OUT.rec, file), width: '1920px', height: '1080px', printBackground: true });
  }
  fs.copyFileSync(path.join(OUT.png, `slide-${RECORDING['03_Tanush_closing.pdf'][0]}.png`), path.join(OUT.rec, '03_Tanush_closing.png'));
  await browser.close();
}

(async () => {
  await buildPptx();
  // QA aid: QA_SPLIT=<dir> also writes one single-slide deck per slide (Quick Look previews only slide 1).
  if (process.env.QA_SPLIT) for (let i = 0; i < slides.length; i++) await buildPptx(slides[i], path.join(process.env.QA_SPLIT, `s${i + 1}.pptx`));
  await render();
  console.log(`Built ${slides.length} slides:\n  ${OUT.pptx}\n  ${OUT.pdf}\n  ${OUT.png}/slide-1..${slides.length}.png`);
})().catch(e => { console.error(e); process.exit(1); });
