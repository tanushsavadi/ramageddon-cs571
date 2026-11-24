const assert = require('node:assert/strict');
const { mkdir } = require('node:fs/promises');
const { join } = require('node:path');
const { chromium } = require(process.env.RAMAGEDDON_PLAYWRIGHT || 'playwright');

const base = process.env.RAMAGEDDON_URL || 'http://127.0.0.1:8765/dashboard/';
const figures = process.env.RAMAGEDDON_FIGURES;
const main = new URL(base).origin;
const h100 = 'nvidia-h100-sxm5-80gb';
const h200 = 'nvidia-h200-sxm';
const names = {
  [h100]: 'NVIDIA H100 SXM5 80GB',
  [h200]: 'NVIDIA H200 SXM',
};

function observe(page) {
  const faults = [];
  page.on('pageerror', error => faults.push(error.message));
  page.on('console', message => {
    if (['warning', 'error'].includes(message.type())) faults.push(message.text());
  });
  page.on('response', response => {
    if (response.status() >= 400) faults.push(`${response.status()} ${response.url()}`);
  });
  page.on('requestfailed', request => faults.push(request.url()));
  return faults;
}

async function capture(locator, name) {
  if (!figures) return;
  await mkdir(figures, { recursive: true });
  await locator.screenshot({ path: join(figures, `${name}.png`) });
}

async function addToShortlist(page, query, name) {
  await page.getByRole('searchbox', { name: 'Find a chip' }).fill(query);
  await page.locator('#chip-search-results').getByRole('button', { name, exact: true }).click();
  await page.getByRole('button', { name: 'Add to comparison' }).click();
}

async function verifyGuides(browser) {
  const page = await browser.newPage({ viewport: { width: 1200, height: 1150 }, deviceScaleFactor: 2 });
  const faults = observe(page);
  await page.goto(base);
  const explorer = page.locator('#explorer-view');
  const guides = page.locator('.explorer-guides');
  const shortlist = page.locator('.shortlist');
  const picker = guides.getByRole('combobox', { name: 'Starting question' });
  const apply = guides.getByRole('button', { name: 'Apply starting view' });
  const undo = guides.getByRole('button', { name: 'Restore previous filters and shortlist' });
  const fit = explorer.locator('[data-fit-summary]');
  const interval = explorer.locator('[data-fit-interval]');
  const metric = page.getByRole('combobox', { name: 'Plot metric' });
  const from = page.getByRole('combobox', { name: 'From release year' });
  const through = page.getByRole('combobox', { name: 'Through release year' });
  const screening = page.getByRole('checkbox', { name: 'Include screened rows' });

  await addToShortlist(page, 'nvidia b200', 'NVIDIA B200');
  await metric.selectOption('bandwidth');
  await page.locator('.sample-filters > summary').click();
  await from.selectOption('2025');
  await screening.uncheck();
  const manufacturers = page.locator('.vendor-filter summary');
  await manufacturers.click();
  await page.getByRole('button', { name: 'Clear all' }).click();
  await page.getByRole('checkbox', { name: 'AMD', exact: true }).check();
  await manufacturers.click();
  await page.getByRole('button', { name: 'By manufacturer' }).click();
  const summary = guides.getByText('Explore a question', { exact: true });
  await summary.focus();
  await summary.press('Enter');
  assert.equal(await picker.isVisible(), true);
  assert.match(await guides.locator('.guide-preview').innerText(), /All manufacturers.*Screened rows included.*All release years/);
  assert.equal(await metric.inputValue(), 'bandwidth');
  assert.equal(await from.inputValue(), '2025');
  await apply.focus();
  await apply.press('Enter');
  assert.equal(await apply.evaluate(node => node === document.activeElement), true);
  assert.match(await fit.innerText(), /1\.72×.*n = 86/);
  assert.match(await guides.locator('.guide-evidence').innerText(), /1\.16×.*n = 50.*1\.03×.*n = 64/s);
  assert.equal(await through.inputValue(), '');
  assert.equal(await from.inputValue(), '');
  assert.equal(await screening.isChecked(), true);
  assert.equal(await manufacturers.locator('span').textContent(), 'All');
  assert.match(await shortlist.innerText(), /NVIDIA B200/);

  await guides.getByRole('button', { name: 'FP32', exact: true }).click();
  assert.match(await fit.innerText(), /1\.03×.*n = 64/);
  assert.match(await guides.getByRole('status').innerText(), /starting view is shown/);
  await guides.getByRole('button', { name: 'Dense FP16/BF16', exact: true }).click();
  assert.match(await fit.innerText(), /1\.16×.*n = 50/);
  await capture(guides, 'guided-precision-desktop');
  await from.selectOption('2023');
  assert.match(await guides.getByRole('status').innerText(), /View customized/);
  assert.match(await guides.locator('.guide-evidence').innerText(), /1\.72×/);
  await guides.getByRole('button', { name: 'Fastest reported float', exact: true }).click();
  assert.equal(await from.inputValue(), '2023');
  await undo.focus();
  await undo.press('Enter');
  assert.equal(await apply.evaluate(node => node === document.activeElement), true);
  assert.equal(await explorer.getByRole('table', { name: 'Metric ranges by manufacturer' }).isVisible(), true);
  assert.equal(await from.inputValue(), '2025');
  assert.equal(await metric.inputValue(), 'bandwidth');
  assert.equal(await screening.isChecked(), false);
  assert.equal(await manufacturers.locator('span').textContent(), '1');

  await picker.selectOption('bandwidth');
  assert.match(await guides.locator('.guide-preview').innerText(), /Add H100 and H200.*Existing selections stay selected/);
  assert.equal(await shortlist.locator('li').count(), 1);
  await apply.click();
  assert.equal(await shortlist.locator('li').count(), 3);
  for (const id of [h100, h200]) {
    assert.equal(await explorer.locator(`.chip-mark[data-id="${id}"]`).getAttribute('aria-pressed'), 'true');
    assert.match(await shortlist.innerText(), new RegExp(names[id]));
  }
  assert.match(await guides.locator('.guide-evidence').innerText(), /295\.4 FLOP\/byte[\s\S]*206\.1 FLOP\/byte/);
  await guides.getByRole('button', { name: 'Open Roofline' }).click();
  assert.equal(await page.locator('#roofline').evaluate(node => node.open), true);
  assert.equal(await page.locator('#roofline summary').evaluate(node => node === document.activeElement), true);
  await undo.click();
  assert.equal(await shortlist.locator('li').count(), 1);

  await picker.selectOption('capacity');
  await apply.click();
  assert.equal(await metric.inputValue(), 'capacity');
  assert.equal(await from.inputValue(), '2022');
  assert.equal(await through.inputValue(), '2024');
  const ranking = explorer.locator('.memory-ranking');
  assert.match(await ranking.innerText(), /Median 80 GB among 44/);
  assert.match(await ranking.locator('tbody tr').first().innerText(), /MI325X\s+2024\s+256/);

  await picker.selectOption('screening');
  await apply.click();
  assert.match(await fit.innerText(), /1\.30×.*n = 18/);
  await guides.getByRole('button', { name: 'Exclude screened rows' }).click();
  assert.equal(await screening.isChecked(), false);
  assert.match(await fit.innerText(), /1\.00×.*n = 11/);
  assert.match(await interval.innerText(), /0\.61–1\.62×/);
  await capture(guides, 'guided-fp8-desktop');
  await page.getByRole('button', { name: 'Reset filters' }).click();
  assert.match(await fit.innerText(), /1\.16×/);
  assert.match(await guides.getByRole('status').innerText(), /View customized/);
  assert.match(await shortlist.innerText(), /NVIDIA B200/);
  assert.deepEqual(faults, []);
  await page.close();
}

function rooflineControls(page) {
  const panel = page.locator('#roofline');
  return {
    panel,
    summary: panel.getByText('Explain the memory wall with Roofline', { exact: true }),
    slider: panel.getByRole('slider', { name: 'Workload arithmetic intensity' }),
    ceiling: () => panel.locator('.roofline-ceiling').allTextContents(),
    limits: () => panel.locator('.roofline-limit').allTextContents(),
    first: panel.getByRole('combobox', { name: 'First accelerator' }),
    second: panel.getByRole('combobox', { name: 'Second accelerator' }),
    precision: panel.getByRole('combobox', { name: 'Roofline precision' }),
  };
}

async function verifyRoofline(browser) {
  const page = await browser.newPage({ viewport: { width: 1200, height: 1000 }, deviceScaleFactor: 2 });
  const faults = observe(page);
  await page.goto(base);
  const { panel, summary, slider, ceiling, limits, first, second, precision } = rooflineControls(page);
  await summary.click();
  await panel.locator('.roofline-ceiling').first().waitFor();
  assert.deepEqual(await ceiling(), ['335 TFLOP/s', '480 TFLOP/s']);
  assert.deepEqual(await limits(), ['Bandwidth-limited', 'Bandwidth-limited']);
  assert.match(await panel.innerText(), /Ridge 295\.4 FLOP\/byte[\s\S]*Ridge 206\.1 FLOP\/byte/);
  assert.equal(await precision.inputValue(), 'tensor16');
  assert.equal(await first.inputValue(), h100);
  assert.equal(await second.inputValue(), h200);
  await slider.focus();
  for (let step = 0; step < 4; step++) await slider.press('ArrowRight');
  assert.equal(await slider.getAttribute('aria-valuetext'), '250 FLOP/byte');
  assert.deepEqual(await ceiling(), ['837.5 TFLOP/s', '989.5 TFLOP/s']);
  assert.deepEqual(await limits(), ['Bandwidth-limited', 'Compute-limited']);
  const status = panel.getByRole('status');
  await status.getByText(/250 FLOP\/byte.*H100.*837\.5.*Bandwidth-limited.*H200.*989\.5.*Compute-limited/).waitFor();
  await second.selectOption('');
  assert.deepEqual(await ceiling(), ['837.5 TFLOP/s']);
  assert.match(await status.textContent(), /250 FLOP\/byte.*H100.*837\.5/);
  assert.doesNotMatch(await status.textContent(), /H200/);
  await precision.selectOption('fp4');
  assert.deepEqual(await limits(), ['No reported compute peak at this precision.']);
  const accessibilityTree = await panel.ariaSnapshot();
  assert.match(accessibilityTree, /status: FP4 at 250 FLOP\/byte\. NVIDIA H100 SXM5 80GB, No reported compute peak/);
  const announcement = accessibilityTree.split('\n').find(line => line.includes('- status:'));
  assert.doesNotMatch(announcement, /H200|837\.5|989\.5/);
  await capture(panel, 'roofline-fp4-unavailable');
  await precision.selectOption('tensor16');
  await second.selectOption(h200);
  const tickPositions = await panel.locator('svg').evaluate(svg => [...svg.querySelectorAll(':scope > g')]
    .slice(0, 2).map((axis, index) => [...axis.querySelectorAll('.tick')]
      .map(node => node.transform.baseVal.getItem(0).matrix[index ? 'f' : 'e'])));
  for (const ticks of tickPositions) {
    assert.ok(ticks.length >= 3);
    const gap = ticks[1] - ticks[0];
    assert.ok(ticks.slice(2).every((value, index) => Math.abs(value - ticks[index + 1] - gap) < 0.01));
  }
  await slider.blur();
  await capture(panel, 'roofline-250-desktop');
  await page.evaluate(() => {
    const status = document.querySelector('#roofline [role="status"]');
    window.rooflineAnnouncements = [];
    new MutationObserver(() => {
      if (status.textContent) window.rooflineAnnouncements.push(status.textContent);
    }).observe(status, { childList: true });
  });
  // A drag or key-repeat can emit several events before the announcement timer settles.
  await slider.evaluate(input => {
    for (const index of [25, 26, 27]) {
      input.value = index;
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.dispatchEvent(new Event('change', { bubbles: true }));
    }
  });
  await status.getByText(/500 FLOP\/byte/).waitFor();
  assert.equal(await page.evaluate(() => window.rooflineAnnouncements.length), 1);
  await slider.press('End');
  assert.equal(await slider.getAttribute('aria-valuetext'), '10,000 FLOP/byte');
  assert.deepEqual(await ceiling(), ['989.5 TFLOP/s', '989.5 TFLOP/s']);
  assert.deepEqual(await limits(), ['Compute-limited', 'Compute-limited']);

  await precision.selectOption('fp8');
  assert.deepEqual(await ceiling(), ['1,979 TFLOP/s', '1,979 TFLOP/s']);
  await precision.selectOption('fp4');
  assert.equal(await panel.getByRole('img').isVisible(), false);
  assert.equal(await slider.isDisabled(), true);
  assert.deepEqual(await limits(), Array(2).fill('No reported compute peak at this precision.'));
  await precision.selectOption('tensor16');

  for (const [id, name, reason] of [
    ['amazon-trainium3', 'Amazon Trainium3', /Compute-limited/],
    ['groqchip-lpu-v1', 'GroqChip LPU v1', /SRAM/],
    ['intel-habana-gaudi2', 'Intel Habana Gaudi2', /Compute-limited/],
  ]) {
    await addToShortlist(page, id, name);
    await second.selectOption(id);
    assert.match((await limits())[1], reason);
    assert.equal(await panel.getByRole('img').isVisible(), true);
  }
  assert.match(await panel.innerText(), /Screened compute specification/);
  await page.locator('.sample-filters > summary').click();
  await page.getByRole('checkbox', { name: 'Include screened rows' }).uncheck();
  assert.match((await limits())[1], /Screened chip hidden/);
  assert.match(await status.textContent(), /Gaudi2, Screened chip hidden/);
  await page.getByRole('button', { name: 'Remove Intel Habana Gaudi2' }).click();
  assert.equal(await second.inputValue(), '');
  assert.equal(await panel.locator('.roofline-value').count(), 1);
  assert.doesNotMatch(await status.textContent(), /Gaudi2/);
  assert.deepEqual(faults, []);
  await page.close();
}

async function verifySharing(browser) {
  const context = await browser.newContext();
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: main });
  const page = await context.newPage();
  const faults = observe(page);
  const shortlist = [h100, h200, 'nvidia-b200'];
  const comparisonShortlist = tab => tab.locator('#comparison [data-inspect]').evaluateAll(buttons =>
    buttons.map(button => button.dataset.inspect));
  const hardwareLink = tab => tab.getByRole('navigation', { name: 'Dashboard views' })
    .getByRole('link', { name: 'Hardware trends' });
  await page.goto(new URL('?demo=1#comparison', base).href);
  await page.locator('#comparison').waitFor({ state: 'visible' });
  await page.locator('#comparison [data-inspect]').first().waitFor();
  assert.deepEqual(await comparisonShortlist(page), shortlist);
  await hardwareLink(page).click();
  await page.getByRole('combobox', { name: 'Plot metric' }).selectOption('bandwidth');
  await page.getByRole('button', { name: 'FP8', exact: true }).click();
  await page.locator('.sample-filters > summary').click();
  await page.getByRole('combobox', { name: 'Chip segment' }).selectOption('all');
  await page.getByRole('combobox', { name: 'From release year' }).selectOption('2022');
  await page.getByRole('combobox', { name: 'Through release year' }).selectOption('2024');
  await page.getByRole('checkbox', { name: 'Include screened rows' }).uncheck();
  const manufacturers = page.locator('.vendor-filter summary');
  await manufacturers.click();
  await page.getByRole('button', { name: 'Clear all' }).click();
  await page.getByRole('checkbox', { name: 'NVIDIA', exact: true }).check();
  await manufacturers.click();
  await page.getByRole('button', { name: 'By manufacturer' }).click();
  await page.getByRole('link', { name: /^Chip comparison/ }).click();
  await page.getByRole('button', { name: 'Share filters & shortlist' }).click();
  await page.getByText('Link copied.', { exact: true }).waitFor();
  const url = new URL(await page.evaluate(() => navigator.clipboard.readText()));
  assert.equal(url.hash, '#comparison');
  assert.deepEqual(url.searchParams.getAll('chip'), shortlist);
  assert.equal(url.searchParams.get('demo'), null);

  const restored = await context.newPage();
  const restoreFaults = observe(restored);
  await restored.goto(url.href);
  await restored.locator('#comparison').waitFor({ state: 'visible' });
  await restored.locator('#comparison [data-inspect]').first().waitFor();
  assert.deepEqual(await comparisonShortlist(restored), shortlist);
  assert.equal(await restored.locator('#comparison [data-precision-label]').textContent(), 'FP8');
  await hardwareLink(restored).click();
  await restored.reload();
  await restored.getByRole('table', { name: 'Metric ranges by manufacturer' }).waitFor();
  await restored.locator('.sample-filters > summary').click();
  assert.equal(await restored.getByRole('button', { name: 'FP8', exact: true }).getAttribute('aria-pressed'), 'true');
  assert.equal(await restored.getByRole('combobox', { name: 'Plot metric' }).inputValue(), 'bandwidth');
  assert.equal(await restored.getByRole('combobox', { name: 'Chip segment' }).inputValue(), 'all');
  assert.equal(await restored.getByRole('combobox', { name: 'From release year' }).inputValue(), '2022');
  assert.equal(await restored.getByRole('combobox', { name: 'Through release year' }).inputValue(), '2024');
  assert.equal(await restored.getByRole('checkbox', { name: 'Include screened rows' }).isChecked(), false);
  assert.equal(await restored.locator('.vendor-filter summary span').textContent(), '1');
  assert.deepEqual(await restored.locator('.chip-list .inspect-chip').allTextContents(),
    [names[h100], names[h200], 'NVIDIA B200']);

  await restored.goto(new URL('?ramView=1&group=bad&segment=bad&from=9999&vendor=old&chip=old&chip=nvidia-b200#old', base).href);
  await restored.locator('.explorer-svg').waitFor();
  await restored.locator('.sample-filters > summary').click();
  assert.equal(await restored.getByRole('combobox', { name: 'From release year' }).inputValue(), '');
  assert.equal(await restored.locator('.vendor-filter summary span').textContent(), 'All');
  assert.deepEqual(await restored.locator('.chip-list .inspect-chip').allTextContents(), ['NVIDIA B200']);
  assert.deepEqual([...faults, ...restoreFaults], []);
  await context.close();
}

async function verifySectionNavigation(browser) {
  const page = await browser.newPage({ viewport: { width: 1200, height: 800 } });
  const faults = observe(page);
  await page.goto(base);
  const navigation = page.getByRole('navigation', { name: 'Jump to a hardware chart' });
  const plot = navigation.getByRole('link', { name: 'Plot' });
  await plot.press('Enter');
  await page.waitForFunction(() => document.activeElement.id === 'explorer-view');
  assert.equal(await plot.getAttribute('aria-current'), 'location');

  const roofline = navigation.getByRole('link', { name: 'Roofline' });
  await roofline.click();
  await page.waitForFunction(() => document.activeElement === document.querySelector('#roofline > summary'));
  assert.equal(await page.locator('#roofline').getAttribute('open'), '');

  await page.goto(new URL('#growth-view', base).href);
  await page.waitForFunction(() => document.activeElement.id === 'growth-view');
  assert.equal(await navigation.getByRole('link', { name: 'Growth' }).getAttribute('aria-current'), 'location');
  assert.equal(await page.getByRole('link', { name: 'Hardware trends' }).getAttribute('aria-current'), 'page');
  assert.deepEqual(faults, []);
  await page.close();
}

async function verifyHardwareEntry(browser, width) {
  const mobile = width === 390;
  const page = await browser.newPage({ viewport: { width, height: 844 }, isMobile: mobile, hasTouch: mobile });
  const faults = observe(page);
  await page.goto(base);
  const views = page.getByRole('navigation', { name: 'Dashboard views' });
  const guide = page.locator('.explorer-guides');
  if (mobile) {
    await guide.locator('summary').press('Enter');
    await guide.getByRole('combobox', { name: 'Starting question' }).selectOption('screening');
    await guide.getByRole('button', { name: 'Apply starting view' }).press('Enter');
  }
  await views.getByRole('link', { name: 'Chip comparison' }).press('Enter');
  await page.locator('#comparison').waitFor();
  await views.getByRole('link', { name: 'Hardware trends' }).press('Enter');
  await page.locator('#hardware').waitFor();
  assert.equal(await page.locator(':focus').getAttribute('id'), 'hardware');
  const plot = await page.getByRole('link', { name: 'Plot', exact: true }).boundingBox();
  assert.ok(plot.y >= 0 && plot.y + plot.height <= 844);
  assert.equal(await guide.getAttribute('open') !== null, mobile);

  await page.keyboard.press('Tab');
  assert.equal(await page.locator(':focus').textContent(), 'Plot');
  const reached = [];
  for (let i = 0; i < 20; i++) {
    await page.keyboard.press('Tab');
    const control = await page.locator(':focus').evaluate(node => {
      if (node.matches('.precision-options button:first-child')) return 'precision';
      if (node.matches('.sample-filters > summary')) return 'sample';
      return node.dataset.control;
    });
    if (control) reached.push(control);
    if (control === 'sample') break;
  }
  assert.deepEqual(reached, ['precision', 'metric', 'sample']);
  assert.deepEqual(faults, []);
  await page.close();
}

async function verifyMastheadLayout(browser) {
  const context = await browser.newContext();
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: main });
  const page = await context.newPage();
  const faults = observe(page);
  await page.goto(new URL('?demo=1#comparison', base).href);
  await page.locator('#selection-count').waitFor();
  assert.equal(await page.locator('#selection-count').textContent(), '3');

  await page.setViewportSize({ width: 950, height: 900 });
  await page.getByRole('button', { name: 'Share filters & shortlist' }).click();
  await page.getByText('Link copied.', { exact: true }).waitFor();

  for (const width of [320, 390, 720, 721, 768, 800, 849, 850, 900, 949, 950, 1024, 1200, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const problems = await page.evaluate(() => {
      const selectors = ['.wordmark', '.course', '.navigation a[href="#hardware"]',
        '.navigation a[href="#comparison"]', '.navigation a[href="#prices"]', '.share-button', '.share-status'];
      const rects = selectors.map(selector => document.querySelector(selector).getBoundingClientRect());
      const problems = [];
      for (const [i, a] of rects.entries()) {
        if (a.left < 0 || a.right > innerWidth) problems.push(`${selectors[i]} outside viewport`);
        for (const [j, b] of rects.entries()) {
          if (j > i && a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top) {
            problems.push(`${selectors[i]} overlaps ${selectors[j]}`);
          }
        }
      }
      const badge = document.querySelector('#selection-count').getBoundingClientRect();
      if (badge.width <= 0 || badge.left < rects[3].left || badge.right > rects[3].right) {
        problems.push('shortlist count outside Comparison link');
      }
      const confirmation = rects.at(-1);
      const intro = document.querySelector('.intro').getBoundingClientRect();
      if (confirmation.height <= 0 || confirmation.bottom > intro.top) {
        problems.push('copy confirmation lacks space above the research intro');
      }
      if (document.documentElement.scrollWidth > innerWidth) problems.push('page overflow');
      return problems;
    });
    assert.deepEqual(problems, [], `Masthead at ${width} CSS px`);
  }
  assert.deepEqual(faults, []);
  await context.close();
}

async function verifyMobile(browser, width) {
  const page = await browser.newPage({
    viewport: { width, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true,
  });
  const faults = observe(page);
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: undefined });
  });
  await page.goto(base);
  const guides = page.locator('.explorer-guides');
  await guides.getByText('Explore a question', { exact: true }).tap();
  await guides.getByRole('combobox', { name: 'Starting question' }).selectOption('capacity');
  await guides.getByRole('button', { name: 'Apply starting view' }).tap();
  assert.match(await guides.locator('.guide-evidence').innerText(), /MI325X.*256 GB/s);
  const { panel, summary, slider } = rooflineControls(page);
  await summary.tap();
  await slider.scrollIntoViewIfNeeded();
  const box = await slider.boundingBox();
  await page.touchscreen.tap(box.x + box.width * 0.6, box.y + box.height / 2);
  assert.equal(await slider.getAttribute('aria-valuetext'), '250 FLOP/byte');
  assert.match(await panel.innerText(), /837\.5 TFLOP\/s[\s\S]*989\.5 TFLOP\/s/);
  if (width === 390) await capture(panel, 'roofline-250-mobile');
  await page.getByRole('button', { name: 'Share filters & shortlist' }).tap();
  const copy = page.getByRole('textbox', { name: 'Copy this link' });
  assert.equal(await copy.isVisible(), true);
  assert.match(await copy.inputValue(), /ramView=1&metric=capacity/);
  const fallback = await page.locator('.share-fallback').boundingBox();
  assert.ok(fallback.x >= 0 && fallback.x + fallback.width <= width);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  await copy.press('Escape');
  assert.equal(await copy.isVisible(), false);
  assert.equal(await page.getByRole('button', { name: 'Share filters & shortlist' }).evaluate(node => node === document.activeElement), true);
  assert.deepEqual(faults, []);
  await page.close();
}

async function run() {
  const browser = await chromium.launch({ executablePath: process.env.RAMAGEDDON_CHROME || undefined, headless: true });
  try {
    await verifyGuides(browser);
    await verifyRoofline(browser);
    await verifySharing(browser);
    await verifySectionNavigation(browser);
    await verifyHardwareEntry(browser, 1200);
    await verifyHardwareEntry(browser, 390);
    await verifyMastheadLayout(browser);
    await verifyMobile(browser, 390);
    await verifyMobile(browser, 320);
    console.log('Chrome passed guides, Roofline, share links, hardware keyboard entry, masthead layout and 390/320 px touch flows.');
  } finally {
    await browser.close();
  }
}

run().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
