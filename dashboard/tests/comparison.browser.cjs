// Optional real-browser check and D2 figure capture for the chip comparison and model weights.
// See deliverables/d2/chip-model-comparison.md for how to run it.
const assert = require('node:assert/strict');
const { mkdir } = require('node:fs/promises');
const { join } = require('node:path');
const { chromium } = require(process.env.RAMAGEDDON_PLAYWRIGHT || 'playwright');

const base = process.env.RAMAGEDDON_URL || 'http://127.0.0.1:8765/dashboard/';
const figures = process.env.RAMAGEDDON_FIGURES;
const H100 = 'nvidia-h100-sxm5-80gb';
const H200 = 'nvidia-h200-sxm';
const RUBIN = 'nvidia-vr200-vera-rubin';

async function capture(page, name, selector = '#comparison') {
  if (!figures) return;
  await mkdir(figures, { recursive: true });
  await page.locator(selector).screenshot({ path: join(figures, `comparison-${name}.png`) });
}

const finding = page => page.locator('#comparison [data-finding]').innerText();
const weightsTable = page => page.locator('#comparison [data-weights]').innerText();
const shortlistNames = page => page.locator('#comparison [data-inspect]').allInnerTexts();

async function verifyDemo(browser) {
  const page = await browser.newPage({ viewport: { width: 1200, height: 900 }, deviceScaleFactor: 2 });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(`${base}?demo=1#comparison`);
  await page.locator('#comparison .comparison-epoch').first().waitFor();
  assert.deepEqual((await shortlistNames(page)).map(text => text.replace(/^\d+\s*/, '').trim()),
    ['NVIDIA H100 SXM5 80GB', 'NVIDIA H200 SXM', 'NVIDIA B200']);
  assert.match(await finding(page), /Dense FP16\/BF16, NVIDIA H100 SXM5 80GB needs the most arithmetic per byte: 295\.4/);
  assert.equal(await page.locator('#comparison .comparison-chart text', { hasText: '7.7 / 8' }).count(), 1);
  await capture(page, 'overview', '#comparison .comparison-t1');
  assert.match(await page.locator('#comparison [data-model-readout]').innerText(), /DeepSeek-V3[\s\S]*1,342 GB/);
  await capture(page, 'deepseek-v3', '#comparison .comparison-weights');

  // Keyboard inspection: one tab stop, arrows move the inspected chip, Delete removes it.
  await page.locator('#comparison [data-inspect]').first().focus();
  await page.keyboard.press('ArrowDown');
  assert.equal(await page.evaluate(() => document.activeElement.textContent.trim()), '2 NVIDIA H200 SXM');
  assert.match(await page.locator('#comparison [data-inspector] h4').innerText(), /H200 SXM/);
  await page.keyboard.press('End');
  assert.match(await page.locator('#comparison [data-inspector]').innerText(), /HGX\/DGX B200/);
  assert.match(await page.locator('#comparison [data-inspector]').innerText(), /8 TB\/s/);
  await page.keyboard.press('Delete');
  assert.equal((await shortlistNames(page)).length, 2);
  assert.equal(await page.locator('#selection-count').innerText(), '2');
  assert.match(await page.locator('#comparison [data-inspector] h4').innerText(), /H200 SXM/);
  assert.equal(await page.locator('#comparison [data-inspect]:focus').getAttribute('aria-pressed'), 'true');

  // Weights: keyboard lookup and storage change.
  const input = page.locator('#comparison [data-model-input]');
  await input.fill('');
  await input.type('deepseek-v3');
  await input.press('Enter');
  assert.match(await page.locator('#comparison [data-model-readout]').innerText(), /1,342 GB/);
  assert.match(await weightsTable(page), /NVIDIA H100 SXM5 80GB[\s\S]*≥ 17/);
  await page.locator('#comparison input[value="fp8"]').focus();
  await page.keyboard.press('Space');
  assert.match(await page.locator('#comparison [data-model-readout]').innerText(), /671 GB/);
  assert.match(await weightsTable(page), /NVIDIA H100 SXM5 80GB[\s\S]*≥ 9/);
  await page.keyboard.press('ArrowRight');
  assert.match(await page.locator('#comparison [data-model-readout]').innerText(), /335\.5 GB/);
  assert.match(await weightsTable(page), /≥ 5/);
  await page.locator('#comparison input[value="fp16"]').check();

  // Linked precision from Hardware trends. Model and storage are local and survive navigation.
  await page.goto(`${base}?demo=1#hardware`);
  await page.locator('.precision-options button', { hasText: 'FP8' }).click();
  await page.evaluate(() => { location.hash = '#comparison'; });
  await page.locator('#comparison [data-precision-label]', { hasText: 'FP8' }).waitFor();
  assert.match(await finding(page), /At FP8, NVIDIA H100 SXM5 80GB .* 590\.7/);

  await input.fill('MobileNetV2');
  await input.press('Enter');
  assert.match(await page.locator('#comparison [data-model-readout]').innerText(), /6\.8 MB of weights/);

  // An unmatched query must never show the previous model's estimate.
  await input.fill('No such model in the snapshot');
  await input.press('Tab');
  assert.match(await page.locator('#comparison [data-model-readout]').innerText(), /No unique model/);
  assert.match(await weightsTable(page), /Choose a model to calculate chip counts/);

  // Missing parameter count.
  const missing = await page.evaluate(async () => {
    const text = await (await fetch('../data/processed/models.csv')).text();
    const row = text.split('\n').slice(1).find(line => /^[^,"]+,[^,]*,[^,]*,[^,]*,,/.test(line));
    return row.split(',')[0];
  });
  await input.fill(missing);
  await input.press('Enter');
  assert.match(await page.locator('#comparison [data-model-readout]').innerText(), /Parameter count unavailable/);
  await input.fill('DeepSeek-V3');
  await input.press('Enter');
  await page.locator('#comparison input[value="fp16"]').check();

  // Clear by keyboard and move focus to the visible empty-state link.
  await page.locator('#comparison [data-clear]').press('Enter');
  const empty = page.locator('#comparison [data-empty]');
  assert.equal(await empty.isVisible(), true);
  assert.equal(await empty.locator('a:focus').count(), 1);
  await page.goto(`${base}?ramView=1&chip=${H100}#comparison`);
  await page.locator('#comparison [data-inspect]').press('Delete');
  assert.equal(await empty.locator('a:focus').count(), 1);
  assert.equal(await page.locator('#comparison [data-t1]').isVisible(), false);
  assert.deepEqual(errors, []);
  await page.close();
}

async function verifySharedEdgeCases(browser) {
  // A fresh context loads the shortlist from a shared URL. Order follows the URL.
  const context = await browser.newContext({ viewport: { width: 1200, height: 900 }, deviceScaleFactor: 2 });
  const page = await context.newPage();
  const ids = [H200, RUBIN, 'groqchip-lpu-v1', 'amd-radeon-instinct-mi308x', 'amazon-trainium3', 'google-tpu-v8i'];
  await page.goto(`${base}?ramView=1&precision=tensor16&${ids.map(id => `chip=${id}`).join('&')}#comparison`);
  await page.locator('#comparison .comparison-epoch').first().waitFor();
  assert.equal((await shortlistNames(page)).length, ids.length);
  assert.match(await finding(page), /order depends on configuration for NVIDIA H200 SXM and NVIDIA VR200 \(Vera Rubin\)/);
  assert.match(await finding(page), /No comparable ratio for GroqChip LPU v1, AMD Radeon Instinct MI308X, Google TPU v8i/);
  await page.locator('#comparison [data-inspect]', { hasText: 'Vera Rubin' }).click();
  const inspector = await page.locator('#comparison [data-inspector]').innerText();
  assert.match(inspector, /Vera Rubin NVL72/);
  assert.match(inspector, /HGX Rubin NVL8/);
  assert.match(inspector, /22 TB\/s/);
  assert.match(inspector, /contradicts the per-GPU row/);
  await capture(page, 'edge-cases', '#comparison .comparison-t1');
  await page.locator('#comparison .comparison-table-wrap summary').click();
  const table = await page.locator('#comparison [data-table]').innerText();
  assert.match(table, /On-chip SRAM bandwidth is not comparable/);
  assert.match(await weightsTable(page), /GroqChip LPU v1[\s\S]*Unavailable/);
  assert.match(await weightsTable(page), /Amazon Trainium3[\s\S]*Unavailable/);
  await context.close();
}

async function verifyRankings(browser) {
  const page = await browser.newPage();
  await page.goto(`${base}?ramView=1&precision=fp32&chip=${H100}&chip=${H200}#comparison`);
  await page.locator('#comparison .comparison-epoch').first().waitFor();
  assert.match(await finding(page), /At FP32.*Epoch snapshot/);
  assert.doesNotMatch(await finding(page), /official/i);
  await page.locator('#comparison .comparison-table-wrap summary').click();
  assert.match(await page.locator('#comparison [data-table]').innerText(), /official table has no FP32 field/i);

  await page.goto(`${base}?ramView=1&chip=nvidia-gb200&chip=nvidia-gb300-blackwell-ultra#comparison`);
  await page.locator('#comparison .comparison-epoch').first().waitFor();
  assert.match(await finding(page), /GB200 and NVIDIA GB300 .*tie for the highest Epoch ratio at 312\.5 FLOP\/byte/);
  assert.match(await finding(page), /Order from highest: NVIDIA GB200 = NVIDIA GB300/);
  await page.close();
}

async function verifyDesktopLayout(browser) {
  const page = await browser.newPage({ viewport: { width: 1050, height: 900 } });
  const ids = [H100, H200, 'nvidia-b200', RUBIN];
  await page.goto(`${base}?ramView=1&precision=lowest&${ids.map(id => `chip=${id}`).join('&')}#comparison`);
  await page.locator('#comparison .comparison-epoch').first().waitFor();
  const bounds = await page.locator('#comparison .comparison-measure-sub, #comparison .comparison-chip-label')
    .evaluateAll(labels => labels.map(label => {
      const rectangle = label.getBoundingClientRect();
      return [rectangle.left, rectangle.right];
    }));
  const columnStarts = bounds.slice(0, 4).map(([left]) => left);
  assert.ok(bounds.slice(0, 3).every(([, right], index) => right < columnStarts[index + 1]));
  assert.ok(bounds.slice(4).every(([left]) => left >= columnStarts[0] - 198));
  await page.close();
}

async function verifyMobile(browser, width) {
  const page = await browser.newPage({ viewport: { width, height: 800 }, hasTouch: true, isMobile: true });
  await page.goto(`${base}?demo=1#comparison`);
  await page.locator('#comparison .comparison-epoch').first().waitFor();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  assert.ok(overflow <= 0, `page overflows by ${overflow}px at ${width}px`);
  // The 320px layout previously clipped the unit line and could put values in the chip-label column.
  await page.evaluate(() => document.fonts.ready);
  const clipped = await page.locator('#comparison .comparison-value, #comparison .comparison-measure-sub')
    .evaluateAll(labels => labels.filter(label => {
      const box = label.getBBox();
      const chart = label.ownerSVGElement.getBoundingClientRect();
      const rect = label.getBoundingClientRect();
      return box.x < 0 || rect.right > chart.right;
    }).map(label => label.textContent));
  assert.deepEqual(clipped, [], `clipped chart text at ${width}px`);
  await page.locator('#comparison input[value="fp8"]').tap();
  assert.match(await page.locator('#comparison [data-model-readout]').innerText(), /671 GB/);
  await page.close();
}

async function main() {
  const browser = await chromium.launch({
    executablePath: process.env.RAMAGEDDON_CHROME || undefined,
    headless: true,
  });
  try {
    await verifyDemo(browser);
    await verifySharedEdgeCases(browser);
    await verifyRankings(browser);
    await verifyDesktopLayout(browser);
    await verifyMobile(browser, 390);
    await verifyMobile(browser, 320);
    console.log('Chrome passed comparison keyboard, linked precision, weights, shared URL and 390/320 px checks.');
  } finally {
    await browser.close();
  }
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
