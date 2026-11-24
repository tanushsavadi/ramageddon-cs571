// Optional real-browser check and D2 figure capture. See deliverables/d2/explorer.md.
const assert = require('node:assert/strict');
const { mkdir } = require('node:fs/promises');
const { join } = require('node:path');
const { chromium } = require(process.env.RAMAGEDDON_PLAYWRIGHT || 'playwright');

const base = process.env.RAMAGEDDON_URL || 'http://127.0.0.1:8765/dashboard/';
const figures = process.env.RAMAGEDDON_FIGURES;
const h100 = 'nvidia-h100-sxm5-80gb';
const h200 = 'nvidia-h200-sxm';
const dateRange = { from: 'From release year', through: 'Through release year' };

async function capture(page, name) {
  if (!figures) return;
  await page.evaluate(() => window.scrollTo(0, 0));
  const controls = await page.locator('#hardware-controls').boundingBox();
  const region = await page.locator('#explorer-view').boundingBox();
  const viewport = page.viewportSize();
  const x = Math.floor(Math.min(controls.x, region.x) - 8);
  const y = Math.floor(controls.y - 8);
  const width = Math.ceil(Math.max(controls.x + controls.width, region.x + region.width) + 8 - x);
  const height = Math.ceil(Math.max(controls.y + controls.height, region.y + region.height) + 8 - y);
  await mkdir(figures, { recursive: true });
  if (y + height > viewport.height) await page.setViewportSize({ ...viewport, height: y + height });
  await page.screenshot({
    path: join(figures, `explorer-${name}.png`),
    clip: { x, y, width, height },
  });
  if (y + height > viewport.height) await page.setViewportSize(viewport);
}

async function verifyDesktop(browser) {
  const page = await browser.newPage({
    viewport: { width: 1200, height: 1120 },
    deviceScaleFactor: 2,
  });
  const faults = [];
  const csvRequests = [];
  page.on('pageerror', error => faults.push(error.message));
  page.on('console', message => {
    if (['warning', 'error'].includes(message.type())) faults.push(message.text());
  });
  page.on('response', response => {
    const pathname = new URL(response.url()).pathname;
    if (pathname.endsWith('.csv')) csvRequests.push([pathname, response.status()]);
    if (response.status() >= 400) faults.push(`${response.status()} ${pathname}`);
  });
  page.on('requestfailed', request => faults.push(request.url()));

  const precision = name => page.getByRole('button', { name, exact: true });
  const search = page.getByRole('searchbox', { name: 'Find a chip' });
  const point = id => page.locator(`.chip-mark[data-id="${id}"]`);
  const details = page.locator('.chip-detail');
  const coverage = page.locator('[data-coverage]');
  const count = page.locator('.plot-count');
  const ratioAxis = () => page.locator('.axis-y .tick text').allTextContents();

  await page.goto(base);
  await count.waitFor({ state: 'visible' });
  await page.locator('.explorer-svg').waitFor({ state: 'visible' });
  await page.waitForFunction(() => {
    const plot = document.querySelector('.explorer-svg');
    return Math.abs(plot.viewBox.baseVal.width - plot.getBoundingClientRect().width) <= 1;
  });
  assert.equal(csvRequests.length, 6);
  assert.ok(csvRequests.every(([, status]) => status === 200));
  assert.match(await count.innerText(), /62 of 129/);
  assert.equal(await page.locator('.chip-mark').count(), 62);
  assert.match(await page.locator('[data-precision-context]').innerText(), /different hardware samples.*theoretical peaks/);
  assert.match(await coverage.innerText(), /63 missing metric · 4 excluded memory specs · 18 undated/);
  assert.match(await page.locator('[data-fit-summary]').innerText(), /1\.16×.*n = 50/);
  assert.match(await page.locator('[data-window]').innerText(), /2017–2026/);
  const ticks = await ratioAxis();
  await page.locator('.sample-filters > summary').click();

  await point(h100).focus();
  await page.keyboard.press('Enter');
  assert.equal(await point(h100).getAttribute('aria-pressed'), 'true');
  assert.equal(await point(h100).evaluate(node => node === document.activeElement), true);
  await page.keyboard.press('ArrowRight');
  assert.notEqual(await page.locator(':focus').getAttribute('data-id'), h100);
  const bounds = await point(h200).locator('.chip-dot').boundingBox();
  const center = [bounds.x + bounds.width / 2, bounds.y + bounds.height / 2];
  await page.mouse.move(...center);
  assert.match(await details.innerText(), /206\.1 FLOP\/byte/);
  assert.match(await details.innerText(), /Compute and bandwidth match the official configuration/);
  await page.mouse.click(...center);
  assert.equal(await point(h200).getAttribute('aria-pressed'), 'true');
  await page.mouse.move(1, 1);
  assert.match(await page.locator('.point-label text').textContent(), /NVIDIA H200 SXM/);
  await capture(page, 'overview');

  await precision('Fastest reported float per chip').click();
  assert.deepEqual(await ratioAxis(), ticks);
  assert.match(await page.locator('[data-precision-note]').innerText(), /Mixed precision/);
  assert.match(await page.locator('[data-precision-context]').innerText(), /highest reported floating-point rate/);
  assert.match(await page.locator('[data-fit-summary]').innerText(), /1\.72×.*n = 86/);
  await capture(page, 'lowest');

  await precision('FP4').click();
  assert.deepEqual(await ratioAxis(), ticks);
  assert.equal(await point(h100).count(), 0);
  assert.match(await page.locator('.shortlist').innerText(), /Metric unavailable for this chip/);
  assert.match(await count.innerText(), /11 of 129/);
  assert.match(await page.locator('[data-fit-summary]').innerText(), /1\.22×.*n = 11/);
  assert.match(await page.locator('[data-window]').innerText(), /2024–2026/);

  const metric = page.getByRole('combobox', { name: 'Plot metric' });
  await metric.selectOption('capacity');
  assert.equal(await point(h100).getAttribute('aria-pressed'), 'true');
  assert.match(await point(h100).getAttribute('aria-label'), /80 GB/);
  await metric.selectOption('bandwidth');
  assert.match(await point(h100).getAttribute('aria-label'), /3\.35 TB\/s/);
  assert.equal(await point('metax-mxc500-pcie').count(), 0);
  await search.fill('c500 pcie');
  await search.press('Enter');
  assert.match(await details.innerText(), /Off-chip bandwidth\s+Excluded/);
  assert.equal(await details.getByRole('heading').evaluate(node => node === document.activeElement), true);
  await metric.selectOption('compute');
  assert.equal(await point(h100).count(), 0);
  await metric.selectOption('ratio');

  const vendors = page.locator('.vendor-filter summary');
  await vendors.click();
  await page.getByRole('button', { name: 'Clear all' }).click();
  assert.match(await page.locator('.plot-empty').innerText(), /No chips match/);
  assert.equal(await page.locator('.chip-mark').count(), 0);
  await vendors.click();
  await page.getByRole('button', { name: 'Restore default filters' }).click();
  assert.equal(await point(h100).getAttribute('aria-pressed'), 'true');
  await vendors.click();
  await page.getByRole('button', { name: 'Clear all' }).click();
  await page.getByRole('checkbox', { name: 'NVIDIA', exact: true }).check();
  assert.ok(await page.locator('.chip-mark').count() > 0);
  assert.ok((await page.locator('.chip-mark').evaluateAll(nodes => nodes.map(node => node.dataset.id)))
    .every(id => id.startsWith('nvidia-')));
  await vendors.click();
  await page.getByRole('combobox', { name: dateRange.from }).selectOption('2024');
  await page.getByRole('combobox', { name: dateRange.through }).selectOption('2024');
  assert.match(await page.locator('.axis-label').first().textContent(), /2024/);
  assert.equal(await point(h100).count(), 0);

  await page.getByRole('button', { name: 'Reset filters' }).click();
  assert.equal(await point(h100).getAttribute('aria-pressed'), 'true');
  assert.equal(await point(h200).getAttribute('aria-pressed'), 'true');
  const chipSegment = page.getByRole('combobox', { name: 'Chip segment' });
  await chipSegment.selectOption('consumer/workstation');
  assert.equal(await point(h100).count(), 0);
  await page.getByRole('button', { name: 'Reset filters' }).click();
  await precision('FP8').click();
  assert.deepEqual(await ratioAxis(), ticks);
  assert.match(await count.innerText(), /19 of 129/);
  assert.match(await page.locator('[data-precision-context]').innerText(), /TPU v8i.*withheld.*10.1 PFLOP\/s at FP4/);
  assert.match(await page.locator('[data-fit-summary]').innerText(), /1\.30×.*n = 18/);
  assert.match(await page.locator('[data-fp8-fit="included"]').innerText(), /1\.30×.*n = 18.*0\.98–1\.74×/);
  assert.match(await page.locator('[data-fp8-fit="excluded"]').innerText(), /1\.00×.*n = 11.*0\.61–1\.62×/);
  await page.getByRole('checkbox', { name: 'Include screened rows' }).uncheck();
  assert.match(await count.innerText(), /12 of 121/);
  assert.match(await page.locator('[data-fit-summary]').innerText(), /1\.00×.*n = 11/);
  assert.match(await page.locator('[data-fp8-fit="included"]').innerText(), /1\.30×.*n = 18/);
  await page.getByRole('combobox', { name: dateRange.through }).selectOption('2017');
  assert.match(await page.locator('[data-fp8-fit="included"]').innerText(), /Fit unavailable.*n = 0/);
  assert.match(await page.locator('[data-fp8-fit="excluded"]').innerText(), /Fit unavailable.*n = 0/);
  await page.getByRole('combobox', { name: dateRange.through }).selectOption('');
  assert.match(await coverage.innerText(), /8 dated screened rows left out/);
  await search.fill('google tpu v8i');
  await search.press('Enter');
  assert.match(await details.innerText(), /Screened row hidden/);
  assert.match(await details.innerText(), /Peak compute · FP8\s+Unavailable/);
  assert.match(await details.innerText(), /Google lists 10.1 PFLOP\/s at FP4/);
  await page.getByRole('button', { name: 'NVIDIA H200 SXM', exact: true }).click();
  await page.mouse.move(1, 1);
  await capture(page, 'precision');

  await page.getByRole('button', { name: 'Reset filters' }).click();
  await page.getByRole('combobox', { name: dateRange.from }).selectOption('2022');
  await page.getByRole('combobox', { name: dateRange.through }).selectOption('2024');
  assert.deepEqual(await page.locator('.axis-x .tick text').allTextContents(), ['2022', '2023', '2024']);
  await metric.selectOption('capacity');
  assert.match(await page.locator('.rank-context').innerText(), /Median 80 GB among 44/);
  const top = page.locator('.rank-table tbody tr').first();
  assert.match(await top.innerText(), /AMD Instinct MI325X\s+2024\s+256/);
  await top.getByRole('button').click();
  assert.match(await details.innerText(), /176 GB above the median of 80 GB/);
  await capture(page, 'capacity');
  await search.fill('mtia 100');
  await search.press('Enter');
  assert.match(await details.innerText(), /0\.176 TB\/s[\s\S]+64 GB[\s\S]+up to 128 GB/);
  await search.fill('mtia 200');
  await search.press('Enter');
  assert.match(await details.innerText(), /0\.2048 TB\/s[\s\S]+128 GB[\s\S]+204\.8 GB\/s/);
  await metric.selectOption('ratio');
  await page.getByRole('button', { name: 'By manufacturer' }).click();
  assert.equal(await page.locator('.explorer-svg').isVisible(), false);
  assert.match(await page.locator('.vendor-context').innerText(), /2022–2024.*Dense FP16\/BF16/);
  const spread = page.getByRole('table', { name: 'Metric ranges by manufacturer' });
  assert.match(await spread.getByRole('row', { name: /^NVIDIA / }).innerText(), /NVIDIA\s+15[\s\S]+209\.5/);
  assert.match(await spread.getByRole('row', { name: /^Meta / }).innerText(), /Meta\s+2[\s\S]+577\.6/);
  assert.match(await spread.getByRole('row', { name: /^Biren / }).innerText(), /Biren\s+1[\s\S]+624\.4/);
  assert.equal(await spread.getByRole('row').count(), 10);
  await capture(page, 'manufacturers');
  await page.getByRole('button', { name: 'Over time' }).click();
  assert.deepEqual(await ratioAxis(), ticks);
  assert.equal(await point(h100).getAttribute('aria-pressed'), 'true');

  await page.getByRole('link', { name: 'Open chip comparison' }).click();
  assert.match(await page.getByRole('link', {name: /^Chip comparison/}).innerText(), /2/);
  await page.locator('#comparison').waitFor({ state: 'visible' });
  await page.getByRole('link', { name: 'RAM price context' }).click();
  await page.locator('#prices').waitFor({ state: 'visible' });
  await page.getByRole('link', { name: 'Hardware trends' }).click();
  await point(h100).waitFor({ state: 'visible' });
  assert.equal(await point(h100).getAttribute('aria-pressed'), 'true');
  await page.getByRole('button', { name: 'Remove NVIDIA H100 SXM5 80GB' }).click();
  assert.equal(await point(h100).getAttribute('aria-pressed'), 'false');
  await search.fill('nonexistent-accelerator');
  assert.match(await page.locator('[data-search-status]').innerText(), /No chips match/);
  await search.fill('cpx rubin');
  await page.getByRole('button', { name: 'NVIDIA Rubin CPX', exact: true }).click();
  assert.match(await details.innerText(), /Release date unavailable/);
  await page.getByRole('button', { name: 'Add to comparison' }).click();
  assert.match(await page.locator('.shortlist').innerText(), /NVIDIA Rubin CPX/);
  await page.getByRole('button', { name: 'Clear', exact: true }).click();
  assert.equal(await page.locator('.chip-list li').count(), 0);

  await page.mouse.move(1, 1);
  await search.fill('h100 sxm5');
  await search.press('Enter');
  await page.keyboard.press('Tab');
  const source = details.getByRole('link', { name: 'Official specifications' });
  assert.equal(await source.evaluate(node => node === document.activeElement), true);
  const h200Dot = await point(h200).locator('.chip-dot').boundingBox();
  await page.mouse.move(h200Dot.x + h200Dot.width / 2, h200Dot.y + h200Dot.height / 2);
  assert.equal(await source.evaluate(node => node === document.activeElement), true);
  assert.match(await details.innerText(), /NVIDIA H100 SXM5 80GB/);
  await page.keyboard.press('Tab');
  const pick = page.getByRole('button', { name: 'Add to comparison' });
  assert.equal(await pick.evaluate(node => node === document.activeElement), true);
  await page.keyboard.press('Enter');
  assert.equal(await page.getByRole('button', { name: 'Remove from comparison' })
    .evaluate(node => node === document.activeElement), true);
  assert.equal(await point(h100).getAttribute('aria-pressed'), 'true');
  assert.equal(await point(h200).getAttribute('aria-pressed'), 'false');
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Shift+Tab');
  assert.equal(await search.evaluate(node => node === document.activeElement), true);
  assert.match(await details.innerText(), /NVIDIA H200 SXM/);
  await page.mouse.move(1, 1);
  assert.match(await details.innerText(), /NVIDIA H100 SXM5 80GB/);

  assert.deepEqual(faults, []);
  await page.close();
}

async function verifyMobile(browser, viewportWidth) {
  const page = await browser.newPage({ viewport: { width: viewportWidth, height: 844 }, isMobile: true, hasTouch: true });
  await page.goto(base);
  await page.locator('.plot-count').waitFor({ state: 'visible' });
  await page.waitForFunction(() => document.querySelector('.explorer-svg').viewBox.baseVal.width < 400);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  await page.getByRole('button', { name: 'Jump to chip search' }).tap();
  assert.equal(await page.getByRole('searchbox', { name: 'Find a chip' }).evaluate(node => node === document.activeElement), true);
  await page.getByRole('combobox', { name: 'Numerical precision' }).selectOption('fp8');
  assert.match(await page.locator('.plot-count').innerText(), /19 of 129/);
  const sampleFilters = page.locator('.sample-filters > summary');
  const screenedRows = page.getByRole('checkbox', { name: 'Include screened rows' });
  assert.equal(await screenedRows.isVisible(), false);
  await sampleFilters.tap();
  await screenedRows.uncheck();
  assert.match(await page.locator('.plot-count').innerText(), /12 of /);
  await screenedRows.check();
  await sampleFilters.tap();
  const chart = await page.locator('.explorer-svg').boundingBox();
  assert.ok(chart.width <= viewportWidth);
  const h200Mark = page.locator(`.chip-mark[data-id="${h200}"]`);
  await h200Mark.scrollIntoViewIfNeeded();
  const { x, y, width, height } = await h200Mark.locator('.chip-dot').boundingBox();
  await page.touchscreen.tap(x + width / 2, y + height / 2);
  assert.equal(await h200Mark.getAttribute('aria-pressed'), 'true');
  assert.match(await page.locator('.chip-detail').innerText(), /NVIDIA H200 SXM/);
  await page.getByRole('button', { name: 'Inspect NVIDIA H200 SXM', exact: true }).tap();
  assert.equal(await page.locator('.chip-detail h3').evaluate(node => node === document.activeElement), true);
  await page.getByRole('button', { name: 'Clear', exact: true }).tap();
  await page.getByRole('button', { name: 'By manufacturer' }).tap();
  assert.equal(await page.getByRole('table', { name: 'Metric ranges by manufacturer' }).isVisible(), true);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  await page.close();
}

async function verifyMissingFile(browser) {
  const page = await browser.newPage();
  await page.route('**/data/processed/models.csv', route => route.fulfill({ status: 503 }));
  await page.goto(base);
  await page.getByText('The dashboard could not load its data.', { exact: false }).waitFor();
  assert.equal(await page.locator('#dashboard').isVisible(), false);
  await page.close();
}

async function main() {
  const browser = await chromium.launch({
    executablePath: process.env.RAMAGEDDON_CHROME || undefined,
    headless: true,
  });
  try {
    await verifyDesktop(browser);
    await verifyMobile(browser, 390);
    await verifyMobile(browser, 320);
    await verifyMissingFile(browser);
    console.log('Chrome passed desktop interactions, 390 px and 320 px touch flows, and data-load error handling.');
  } finally {
    await browser.close();
  }
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
