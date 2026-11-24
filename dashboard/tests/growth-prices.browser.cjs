// Real Chrome interaction checks and optional, reproducible figure captures.
// See deliverables/d2/growth-and-prices.md for environment variables and commands.
const assert = require('node:assert/strict');
const { mkdir } = require('node:fs/promises');
const { join } = require('node:path');
const { chromium } = require(process.env.RAMAGEDDON_PLAYWRIGHT || 'playwright');
const base = process.env.RAMAGEDDON_URL || 'http://127.0.0.1:8765/dashboard/';
const figures = process.env.RAMAGEDDON_FIGURES;
const review = process.env.RAMAGEDDON_REVIEW;
let passed = 0;

async function scenario(name, run) {
  await run();
  passed++;
  console.log(`PASS ${passed}: ${name}`);
}
async function capture(page, selector, directory, name) {
  if (!directory) return;
  await mkdir(directory, { recursive: true });
  await page.locator(selector).screenshot({ path: join(directory, `${name}.png`) });
}
const growthRow = (page, precision) => page.locator(`.growth-row[data-precision="${precision}"]`);
const pricePoint = (page, segment, month) => page.locator(`.prices-point[data-segment="${segment}"][data-month="${month}"]`);
const noOverflow = page => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);

async function main() {
  const browser = await chromium.launch({ executablePath: process.env.RAMAGEDDON_CHROME || undefined, headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 960 } });
    const faults = [];
    page.on('pageerror', error => faults.push(error.message));
    page.on('console', message => { if (['warning', 'error'].includes(message.type())) faults.push(message.text()); });
    page.on('response', response => { if (response.status() >= 400) faults.push(`${response.status()} ${response.url()}`); });
    page.on('requestfailed', request => faults.push(`${request.failure()?.errorText} ${request.url()}`));
    const sample = page.getByRole('combobox', { name: 'Comparison sample' });
    const month = page.getByRole('combobox', { name: 'Inspect month' });
    const panel = page.locator('.prices-inspection');
    const reset = () => page.getByRole('button', { name: 'Reset filters', exact: true }).click();

    await scenario('default growth renders five paired rows, 15 estimates and exact accessible audit values', async () => {
      await page.goto(`${base}#hardware`);
      await growthRow(page, 'tensor16').waitFor();
      await page.locator('.sample-filters > summary').click();
      assert.equal(await page.locator('.growth-row').count(), 5);
      assert.equal(await page.locator('.growth-estimate').count(), 15);
      const counts = [64, 50, 18, 11, 86], ratios = ['1.03', '1.16', '1.30', '1.22', '1.72'];
      for (const [i, precision] of ['fp32', 'tensor16', 'fp8', 'fp4', 'lowest'].entries()) {
        assert.match(await growthRow(page, precision).textContent(), new RegExp(`n = ${counts[i]}`));
        assert.match(await growthRow(page, precision).textContent(), new RegExp(`FLOP/byte ${ratios[i]}×`));
      }
      await page.locator('.growth-values > summary').click();
      const exact = page.getByRole('table', { name: 'Exact growth estimates' });
      assert.equal(await exact.getByRole('row').count(), 6);
      assert.match(await exact.innerText(), /1\.958491× \[1\.591266×, 2\.410463×\]/);
      await page.locator('.growth-values > summary').click();
      assert.equal(await noOverflow(page), true);
      await capture(page, '#growth-view', figures, 'growth-overview');
      await capture(page, '#growth-view', review, 'growth-desktop');
    });

    await scenario('pointer and keyboard activate Growth rows and Explorer coordinates back without losing focus', async () => {
      await growthRow(page, 'fp32').click();
      assert.equal(await page.locator('.precision-options button[aria-pressed="true"]').textContent(), 'FP32');
      await growthRow(page, 'tensor16').focus();
      await page.keyboard.press(' ');
      assert.equal(await growthRow(page, 'tensor16').getAttribute('aria-pressed'), 'true');
      assert.equal(await growthRow(page, 'tensor16').evaluate(n => n === document.activeElement), true);
      await page.keyboard.press('ArrowDown');
      assert.equal(await growthRow(page, 'fp8').evaluate(n => n === document.activeElement), true);
      await page.keyboard.press('Enter');
      assert.equal(await page.locator('.precision-options button[aria-pressed="true"]').textContent(), 'FP8');
      await page.locator('.precision-options').getByRole('button', { name: 'FP4', exact: true }).click();
      assert.equal(await growthRow(page, 'fp4').getAttribute('aria-pressed'), 'true');
      assert.equal(await page.locator('.growth-row').count(), 5);
    });

    await scenario('screening updates FP8 to n=11 and 1.00× with the 0.61–1.62 interval', async () => {
      await page.locator('.precision-options').getByRole('button', { name: 'FP8', exact: true }).click();
      await page.getByRole('checkbox', { name: 'Include screened rows' }).uncheck();
      assert.match(await growthRow(page, 'fp8').textContent(), /n = 11/);
      assert.match(await page.locator('.growth-selected').innerText(), /1\.00×.*0\.61× – 1\.62×.*n = 11/);
      await capture(page, '#growth-view', figures, 'growth-screened-fp8');
    });

    await scenario('both shared modes disclose same-chip counts, formats and ratio fits, with return to all five', async () => {
      await reset();
      await sample.selectOption('fp32-tensor16');
      assert.equal(await page.locator('.growth-row').count(), 2);
      assert.equal(await page.locator('.growth-estimate').count(), 2);
      assert.match(await page.locator('.growth-context').innerText(), /Shared sample: 36 chips/);
      assert.match(await growthRow(page, 'fp32').textContent(), /FLOP\/byte 1\.09×/);
      assert.match(await growthRow(page, 'tensor16').textContent(), /FLOP\/byte 1\.23×/);
      assert.ok(await page.locator('.growth-axis .tick').count() >= 3, 'shared FP32/FP16 scale needs labeled quantitative context');
      await sample.selectOption('tensor16-fp8');
      assert.match(await page.locator('.growth-context').innerText(), /Shared sample: 17 chips/);
      assert.match(await growthRow(page, 'tensor16').textContent(), /FLOP\/byte 0\.86×/);
      assert.match(await growthRow(page, 'fp8').textContent(), /FLOP\/byte 1\.28×/);
      assert.ok(await page.locator('.growth-axis .tick').count() >= 3, 'shared FP16/FP8 scale needs labeled quantitative context');
      await capture(page, '#growth-view', figures, 'growth-shared-sample');
      await sample.selectOption('all');
      assert.equal(await page.locator('.growth-row').count(), 5);
    });

    await scenario('manufacturer/year/segment controls yield honest empty and sparse fits and recover', async () => {
      await page.locator('.vendor-filter summary').click();
      await page.getByRole('button', { name: 'Clear all', exact: true }).click();
      assert.equal(await page.locator('.growth-estimate').count(), 0);
      assert.equal(await page.locator('.growth-unavailable').filter({ hasText: '0 chips' }).count(), 5);
      await sample.selectOption('tensor16-fp8');
      assert.match(await page.locator('.growth-selected').innerText(), /Unavailable/);
      await page.getByRole('checkbox', { name: 'NVIDIA', exact: true }).check();
      await page.locator('.vendor-filter summary').click();
      await page.getByRole('combobox', { name: 'From release year' }).selectOption('2024');
      await page.getByRole('combobox', { name: 'Through release year' }).selectOption('2024');
      assert.match(await page.locator('.growth-context').innerText(), /2024–2024/);
      await page.getByRole('combobox', { name: 'Chip segment' }).selectOption('consumer/workstation');
      assert.equal(await page.locator('.growth-estimate').count(), 0);
      await reset();
      await sample.selectOption('all');
      assert.equal(await page.locator('.growth-estimate').count(), 15);
    });

    await scenario('Prices mounts hidden, renders all 50 records, and pointer inspection returns exact month values', async () => {
      await page.getByRole('link', { name: 'RAM price context' }).click();
      await page.waitForFunction(() => document.querySelector('.prices-svg').viewBox.baseVal.width > 1000);
      assert.equal(await page.locator('.prices-point').count(), 50);
      assert.equal(await page.locator('.prices-line').count(), 2);
      await pricePoint(page, 'ddr5', '2026-10').click();
      assert.match(await panel.innerText(), /October 2026/);
      assert.match(await panel.innerText(), /DDR5\s+\+322\.79%\s+61/);
      assert.match(await panel.innerText(), /DDR4\s+\+106\.66%\s+27/);
      assert.equal(await page.locator('.prices-point[aria-pressed="true"]').count(), 2);
      assert.equal(await page.locator('.prices-source').getByRole('link', { name: 'MemRadar', exact: true }).isVisible(), true);
      await capture(page, '#prices', figures, 'prices-october-2026');
      await capture(page, '#prices', review, 'prices-desktop');
      await month.selectOption('2025-04');
      assert.match(await panel.innerText(), /DDR4\s+-20\.85%\s+16\s+Low sample/);
      assert.match(await pricePoint(page, 'ddr4', '2025-04').getAttribute('aria-label'), /low sample/);
      assert.equal(await pricePoint(page, 'ddr4', '2025-04').locator('.prices-symbol').getAttribute('fill'), 'white');
      await capture(page, '#prices', figures, 'prices-low-sample');
    });

    await scenario('keyboard month/series navigation, selector and Previous/Next preserve visible exact values', async () => {
      assert.equal(await page.locator('.prices-point[tabindex="0"]').count(), 1);
      await pricePoint(page, 'ddr4', '2025-04').focus();
      await page.keyboard.press('ArrowRight');
      assert.equal(await month.inputValue(), '2025-05');
      assert.equal(await pricePoint(page, 'ddr4', '2025-05').getAttribute('tabindex'), '0');
      await page.keyboard.press('Tab');
      assert.equal(await page.getByRole('button', { name: 'Previous price month' }).evaluate(n => n === document.activeElement), true);
      await page.keyboard.press('Shift+Tab');
      assert.equal(await pricePoint(page, 'ddr4', '2025-05').evaluate(n => n === document.activeElement), true);
      await page.keyboard.press('ArrowDown');
      assert.equal(await pricePoint(page, 'ddr5', '2025-05').evaluate(n => n === document.activeElement), true);
      await page.keyboard.press('Home');
      assert.equal(await month.inputValue(), '2024-10');
      await page.keyboard.press('End');
      assert.equal(await month.inputValue(), '2026-10');
      await page.getByRole('button', { name: 'Previous price month' }).click();
      assert.equal(await month.inputValue(), '2026-09');
      await page.getByRole('button', { name: 'Next price month' }).click();
      assert.equal(await month.inputValue(), '2026-10');
      assert.equal(await page.getByRole('button', { name: 'Next price month' }).isDisabled(), true);
      await month.selectOption('2025-04');
      await month.focus();
      await page.keyboard.press('Tab');
      assert.equal(await page.getByRole('button', { name: 'Next price month' }).evaluate(n => n === document.activeElement), true);
      await page.keyboard.press('Enter');
      assert.equal(await month.inputValue(), '2025-05');
    });

    await scenario('every hardware filter, precision and shortlist change leaves price paths, selection and values unchanged', async () => {
      await month.selectOption('2025-04');
      const original = await page.locator('.prices-line').evaluateAll(nodes => nodes.map(n => n.getAttribute('d')));
      const originalValues = await panel.innerText();
      await page.getByRole('link', { name: 'Hardware trends' }).click();
      await page.locator('.precision-options').getByRole('button', { name: 'FP8', exact: true }).click();
      await page.getByRole('checkbox', { name: 'Include screened rows' }).uncheck();
      await page.locator('.vendor-filter summary').click();
      await page.getByRole('button', { name: 'Clear all', exact: true }).click();
      await page.locator('.vendor-filter summary').click();
      await page.getByRole('combobox', { name: 'Chip segment' }).selectOption('consumer/workstation');
      await page.getByRole('combobox', { name: 'From release year' }).selectOption('2024');
      await page.getByRole('combobox', { name: 'Through release year' }).selectOption('2024');
      const search = page.getByRole('searchbox', { name: 'Find a chip' });
      await search.fill('h100 sxm5');
      await search.press('Enter');
      await page.getByRole('button', { name: 'Add to comparison', exact: true }).click();
      await page.getByRole('link', { name: 'RAM price context' }).click();
      assert.equal(await month.inputValue(), '2025-04');
      assert.equal(await panel.innerText(), originalValues);
      assert.deepEqual(await page.locator('.prices-line').evaluateAll(nodes => nodes.map(n => n.getAttribute('d'))), original);
      await page.getByRole('link', { name: 'Hardware trends' }).click();
      await reset();
      assert.equal(await page.locator('.growth-estimate').count(), 15);
      assert.equal(await noOverflow(page), true);
    });

    for (const width of [390, 320]) await scenario(`${width}px: hidden-mount resizing, touch, exact values and no horizontal overflow`, async () => {
      const mobile = await browser.newPage({ viewport: { width, height: 844 }, isMobile: true, hasTouch: true });
      mobile.on('pageerror', error => faults.push(error.message));
      mobile.on('console', message => { if (['warning', 'error'].includes(message.type())) faults.push(message.text()); });
      mobile.on('response', response => { if (response.status() >= 400) faults.push(`${response.status()} ${response.url()}`); });
      mobile.on('requestfailed', request => faults.push(`${request.failure()?.errorText} ${request.url()}`));
      await mobile.goto(`${base}#prices`);
      await mobile.locator('.prices-point').first().waitFor();
      await mobile.waitForFunction(() => document.querySelector('.prices-svg').viewBox.baseVal.width < 400);
      assert.equal(await noOverflow(mobile), true);
      const targetMonth = width === 320 ? '2025-04' : '2026-02';
      const target = pricePoint(mobile, 'ddr5', targetMonth);
      await target.scrollIntoViewIfNeeded();
      const center = await target.evaluate(point => {
        const { e, f } = point.getScreenCTM();
        return { x: e, y: f };
      });
      await mobile.touchscreen.tap(center.x, center.y);
      assert.equal(await mobile.getByRole('combobox', { name: 'Inspect month' }).inputValue(), targetMonth);
      await mobile.getByRole('combobox', { name: 'Inspect month' }).selectOption('2025-04');
      assert.match(await mobile.locator('.prices-inspection').innerText(), /-20\.85%/);
      await mobile.getByRole('button', { name: 'Next price month' }).tap();
      await capture(mobile, '#prices', review, `prices-mobile-${width}`);
      await mobile.getByRole('link', { name: 'Hardware trends' }).tap();
      await mobile.waitForFunction(() => document.querySelector('.growth-svg').viewBox.baseVal.width < 400);
      await growthRow(mobile, 'fp32').tap();
      assert.equal(await growthRow(mobile, 'fp32').getAttribute('aria-pressed'), 'true');
      await mobile.locator('.growth-values > summary').tap();
      assert.equal(await noOverflow(mobile), true);
      await mobile.locator('.growth-values > summary').tap();
      await capture(mobile, '#growth-view', review, `growth-mobile-${width}`);
      const tickBounds = await mobile.locator('.growth-axis .tick text').evaluateAll(nodes => nodes.map(n => { const b = n.getBoundingClientRect(); return [b.left, b.right]; }));
      assert.ok(tickBounds.every((b, i) => !i || b[0] > tickBounds[i - 1][1]), 'growth tick labels overlap');
      for (const mode of ['fp32-tensor16', 'tensor16-fp8']) {
        await mobile.getByRole('combobox', { name: 'Comparison sample' }).selectOption(mode);
        assert.ok(await mobile.locator('.growth-axis .tick').count() >= 3);
        const bounds = await mobile.locator('.growth-axis .tick text').evaluateAll(nodes => nodes.map(n => { const b = n.getBoundingClientRect(); return [b.left, b.right]; }));
        assert.ok(bounds.every((b, i) => !i || b[0] > bounds[i - 1][1]), `${mode} tick labels overlap`);
        await capture(mobile, '#growth-view', review, `growth-${mode}-${width}`);
      }
      assert.ok((await mobile.locator('.growth-svg').boundingBox()).width <= width);
      await mobile.getByRole('link', { name: 'RAM price context' }).tap();
      assert.equal(await mobile.getByRole('combobox', { name: 'Inspect month' }).inputValue(), '2025-05');
      await mobile.close();
    });

    await scenario('rendered missing-month paths break and gaps remain inspectable', async () => {
      const result = await page.evaluate(async () => {
        const [{ mount }, { loadData }] = await Promise.all([import('./views/prices.mjs'), import('./data.mjs')]);
        const data = await loadData(d3);
        const host = document.createElement('section');
        host.style.width = '900px';
        document.body.append(host);
        mount(host, { d3, data: { prices: data.prices.filter(r => r.month !== '2025-04') } });
        const paths = [...host.querySelectorAll('.prices-line')].map(n => n.getAttribute('d'));
        const select = host.querySelector('.prices-month');
        select.value = '2025-04'; select.dispatchEvent(new Event('change'));
        const details = host.querySelector('.prices-inspection').textContent;
        host.remove();
        return { paths, details };
      });
      assert.ok(result.paths.every(path => (path.match(/M/g) || []).length === 2));
      assert.match(result.details, /April 2025/);
      assert.equal((result.details.match(/No observation/g) || []).length, 2);
    });

    await scenario('filtered growth shows one outward arrow for an off-scale interval and preserves tiny positive bounds', async () => {
      await page.getByRole('link', { name: 'Hardware trends' }).click();
      const from = page.getByRole('combobox', { name: 'From release year' });
      const through = page.getByRole('combobox', { name: 'Through release year' });
      await from.selectOption('2017');
      await through.selectOption('2017');
      const estimate = growthRow(page, 'tensor16').locator('[data-measure="compute"]');
      assert.deepEqual(await estimate.locator('path').evaluateAll(nodes => nodes.map(node => node.getAttribute('d'))), ['M-5,-4L0,0L-5,4']);
      assert.equal(await page.locator('.growth-range-note').isVisible(), true);
      await reset();
      await from.selectOption('2022');
      await through.selectOption('2022');
      await sample.selectOption('fp32-tensor16');
      await page.locator('.growth-values > summary').click();
      const bounds = await page.locator('.growth-values tr').filter({ hasText: 'FP32' }).locator('[data-label="FLOP/byte"]').innerText();
      assert.match(bounds, /\[1\.479179e-10×,/);
      await page.locator('.growth-values > summary').click();
      await sample.selectOption('all');
      await reset();
    });

    await scenario('synthetic same-date, tiny, empty, extreme-interval growth and empty prices mount without invalid SVG', async () => {
      const results = await page.evaluate(async () => {
        const [{ mount: growth }, { mount: prices }, { initialState }] = await Promise.all([import('./views/growth.mjs'), import('./views/prices.mjs'), import('./state.mjs')]);
        const host = document.createElement('section'); host.style.width = '900px'; document.body.append(host);
        const chip = (i, year, value) => ({ chip_id: `c${i}`, manufacturer: 'Test', segment: 'datacenter/other', release_date: `${Math.floor(year)}-01-01`, releaseDate: new Date(`${Math.floor(year)}-01-01T00:00:00Z`), release_year: year, bandwidth_tbps: 1, fp32_tflops: value });
        const outcomes = [];
        for (const rows of [[], [chip(0, 2020, 10)], [chip(0, 2020, 10), chip(1, 2020, 20), chip(2, 2020, 30)], [chip(0, 2020, 1e-30), chip(1, 2021, 1e30), chip(2, 2022, 2)]]) {
          const update = growth(host, { d3, data: { accelerators: rows }, actions: { setHardware() {} } });
          update(initialState());
          outcomes.push({ invalid: /(?:NaN|Infinity)/.test(host.querySelector('svg.growth-svg').outerHTML), reason: host.querySelector('.growth-unavailable').textContent, clipped: !host.querySelector('.growth-range-note').hidden });
        }
        prices(host, { d3, data: { prices: [] } });
        const emptyPrice = !host.querySelector('.prices-empty').hidden;
        host.remove();
        return { outcomes, emptyPrice };
      });
      assert.ok(results.outcomes.every(o => !o.invalid));
      assert.ok(results.outcomes.slice(0, 3).every(o => o.reason.length));
      assert.equal(results.outcomes[3].clipped, true);
      assert.equal(results.emptyPrice, true);
    });

    assert.deepEqual(faults, []);
    await page.close();
    console.log(`${passed} browser scenarios passed; 0 console/page/network faults.`);
  } finally { await browser.close(); }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
