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
  const region = await page.locator('#explorer-view').boundingBox();
  const scrollY = await page.evaluate(() => window.scrollY);
  const height = Math.ceil(region.y + scrollY + region.height + 12);
  const viewport = page.viewportSize();
  await mkdir(figures, { recursive: true });
  if (height > viewport.height) await page.setViewportSize({ ...viewport, height });
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({
    path: join(figures, `explorer-${name}.png`),
    clip: { x: 0, y: 0, width: viewport.width, height },
  });
  if (height > viewport.height) await page.setViewportSize(viewport);
}

async function verifyDesktop(browser) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1120 } });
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
  const pick = page.getByRole('combobox', { name: 'Find a chip' });
  const point = id => page.locator(`.chip-mark[data-id="${id}"]`);
  const details = page.locator('.chip-detail');
  const coverage = page.locator('[data-coverage]');
  const count = page.locator('.plot-count');
  const ratioAxis = () => page.locator('.axis-y .tick text').allTextContents();

  await page.goto(base);
  await count.waitFor({ state: 'visible' });
  await page.locator('.explorer-svg').waitFor({ state: 'visible' });
  await page.waitForFunction(() => document.querySelector('.explorer-svg').viewBox.baseVal.width > 800);
  assert.equal(csvRequests.length, 6);
  assert.ok(csvRequests.every(([, status]) => status === 200));
  assert.match(await count.innerText(), /63 of 130/);
  assert.equal(await page.locator('.chip-mark').count(), 63);
  assert.match(await coverage.innerText(), /63 missing metric · 4 excluded specs · 18 undated/);
  assert.match(await page.locator('[data-fit-summary]').innerText(), /1\.13×.*n = 51/);
  const ticks = await ratioAxis();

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
  await capture(page, 'overview');

  await precision('FP4').click();
  assert.deepEqual(await ratioAxis(), ticks);
  assert.equal(await point(h100).count(), 0);
  assert.match(await page.locator('.shortlist').innerText(), /Metric unavailable for this chip/);
  assert.match(await count.innerText(), /10 of 130/);

  const metric = page.getByRole('combobox', { name: 'Plot metric' });
  await metric.selectOption('capacity');
  assert.equal(await point(h100).getAttribute('aria-pressed'), 'true');
  assert.match(await point(h100).getAttribute('aria-label'), /80 GB/);
  await metric.selectOption('bandwidth');
  assert.match(await point(h100).getAttribute('aria-label'), /3\.35 TB\/s/);
  assert.equal(await point('metax-mxc500-pcie').count(), 0);
  await pick.selectOption('metax-mxc500-pcie');
  assert.match(await details.innerText(), /Off-chip bandwidth\s+Excluded/);
  await metric.selectOption('compute');
  assert.equal(await point(h100).count(), 0);
  await metric.selectOption('ratio');

  const vendors = page.locator('.vendor-filter summary');
  await vendors.click();
  await page.getByRole('button', { name: 'Clear all' }).click();
  assert.match(await page.locator('.plot-empty').innerText(), /No chips match/);
  assert.equal(await page.locator('.chip-mark').count(), 0);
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
  assert.match(await count.innerText(), /19 of 130/);
  await page.getByRole('checkbox', { name: 'Include screened rows' }).uncheck();
  assert.match(await count.innerText(), /12 of 122/);
  assert.match(await page.locator('[data-fit-summary]').innerText(), /1\.00×.*n = 11/);
  await pick.selectOption(h200);
  await page.mouse.move(1, 1);
  await capture(page, 'precision');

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
  await pick.selectOption('nvidia-rubin-cpx');
  assert.match(await details.innerText(), /Release date unavailable/);
  await page.getByRole('button', { name: 'Add to comparison' }).click();
  assert.match(await page.locator('.shortlist').innerText(), /NVIDIA Rubin CPX/);
  await page.getByRole('button', { name: 'Clear', exact: true }).click();
  assert.equal(await page.locator('.chip-list li').count(), 0);
  assert.deepEqual(faults, []);
  await page.close();
}

async function verifyMobile(browser) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await page.goto(base);
  await page.locator('.plot-count').waitFor({ state: 'visible' });
  await page.waitForFunction(() => document.querySelector('.explorer-svg').viewBox.baseVal.width < 400);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  await page.getByRole('button', { name: 'FP8', exact: true }).tap();
  assert.match(await page.locator('.plot-count').innerText(), /19 of 130/);
  const chart = await page.locator('.explorer-svg').boundingBox();
  assert.ok(chart.width <= 390);
  const h200Mark = page.locator(`.chip-mark[data-id="${h200}"]`);
  await h200Mark.scrollIntoViewIfNeeded();
  const { x, y, width, height } = await h200Mark.locator('.chip-dot').boundingBox();
  await page.touchscreen.tap(x + width / 2, y + height / 2);
  assert.equal(await h200Mark.getAttribute('aria-pressed'), 'true');
  assert.match(await page.locator('.chip-detail').innerText(), /NVIDIA H200 SXM/);
  await page.getByRole('button', { name: 'Clear', exact: true }).tap();
  if (figures) await page.locator('#explorer-view').screenshot({ path: join(figures, 'explorer-mobile.png') });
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
    await verifyMobile(browser);
    await verifyMissingFile(browser);
    console.log('Chrome passed data loading, desktop interactions, mobile width and data-error checks.');
  } finally {
    await browser.close();
  }
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
