// Run against the production atlas. The submitted dashboard has separate regression suites.
const assert = require('node:assert/strict');
const playwright = require(process.env.RAMAGEDDON_PLAYWRIGHT || 'playwright');
const base = process.env.RAMAGEDDON_ATLAS_URL || 'http://127.0.0.1:8766/atlas/';
const engine = process.env.RAMAGEDDON_ATLAS_BROWSER || 'chromium';
const h100 = 'nvidia-h100-sxm5-80gb';
const h200 = 'nvidia-h200-sxm';

async function mode(page, name) {
  const control = page.locator(`.mode-dock [data-mode="${name}"]`);
  if (!await control.isVisible()) await page.locator('.analysis-nav summary').click();
  await control.click();
  assert.equal(await page.locator('html').getAttribute('data-atlas-mode'), name);
}

async function search(page, query, name) {
  const input = page.getByRole('combobox', { name: 'Search accelerators' });
  await page.keyboard.press('/');
  assert.ok(await input.evaluate(node => node === document.activeElement));
  await input.fill(query);
  await input.press('Enter');
  assert.equal(await page.locator('#dossier-title').innerText(), name);
  assert.ok(await page.locator('#dossier-title').evaluate(node => node === document.activeElement));
}

async function dateBrush(page, from, through) {
  const bounds = await page.locator('.timeline-brush .overlay').evaluate(node => {
    const { x, y, width, height } = node.getBoundingClientRect();
    return { x, y, width, height };
  });
  const [first, last] = (await page.locator('.date-bound').allTextContents()).map(Number);
  const point = year => bounds.x + bounds.width * (year - first) / (last + 1 - first);
  const y = bounds.y + bounds.height / 2;
  await page.mouse.move(point(from + .15), y);
  await page.mouse.down();
  await page.mouse.move(point(through + .85), y, { steps: 8 });
  await page.mouse.up();
  assert.match(page.url(), new RegExp(`from=${from}&through=${through}`));
}

async function workflow(page, cohort) {
  await page.goto(base);
  await page.locator('#visualization .mark').first().waitFor();
  const networkMarks = page.locator('#visualization .mark');
  assert.deepEqual(await networkMarks.evaluateAll(nodes => nodes.map(node => node.dataset.chipId).sort()),
    cohort.map(chip => chip.chip_id).sort());
  assert.deepEqual(await page.locator('#visualization .edge').evaluateAll(nodes =>
    nodes.map(node => [node.__data__.chip.chip_id, node.__data__.hub.name]).sort()),
  cohort.filter(chip => chip.manufacturer).map(chip => [chip.chip_id, chip.manufacturer]).sort());
  const overview = await page.locator('#visualization > g').getAttribute('transform');

  const input = page.getByRole('combobox', { name: 'Search accelerators' });
  await input.fill('no known accelerator with this name');
  assert.match(await page.locator('.search-count').innerText(), /No matching accelerator/);
  await input.press('Escape');
  await search(page, 'H100 SXM5', 'NVIDIA H100 SXM5 80GB');
  const focused = page.url();
  assert.match(focused, /inspect=nvidia-h100-sxm5-80gb/);
  assert.notEqual(await page.locator('#visualization > g').getAttribute('transform'), overview);
  await page.getByRole('button', { name: 'Add to shortlist' }).click();
  await mode(page, 'floorplan');
  const squares = await page.locator('.tile .glyph').evaluateAll(nodes => nodes.map(node => node.getAttribute('width')));
  assert.equal(squares.length, cohort.length);
  assert.equal(new Set(squares).size, 1);
  assert.equal(await page.locator('.tile.is-selected').getAttribute('data-chip-id'), h100);
  await mode(page, 'timeline');
  assert.equal(await networkMarks.count(), 62);
  assert.match(await page.locator('#context-content').innerText(), /1\.16× per two years · n = 50/);
  assert.equal(await networkMarks.filter({ has: page.locator('.ring') }).count(), 62);
  await page.goBack();
  assert.equal(await page.locator('html').getAttribute('data-atlas-mode'), 'floorplan');
  await page.reload();
  assert.equal(await page.locator('#dossier-title').innerText(), 'NVIDIA H100 SXM5 80GB');
  await page.goto(focused);
  await page.getByRole('button', { name: 'Overview', exact: false }).click();
  assert.equal(await page.locator('#dossier-title').count(), 0);
  assert.equal(await page.locator('#visualization > g').getAttribute('transform'), overview);

  // T1, T6. Same dense arithmetic peak, higher bandwidth, lower ratio.
  await search(page, 'Vera Rubin', 'NVIDIA VR200 (Vera Rubin)');
  await page.getByRole('button', { name: 'Add to shortlist' }).click();
  await page.getByRole('button', { name: 'H100 vs. H200', exact: true }).click();
  assert.match(await page.locator('#context-content').innerText(), /295\.4 FLOP\/byte/);
  await page.getByRole('button', { name: 'Open Roofline', exact: true }).click();
  assert.equal(await page.locator('#analysis-view select[data-chip="0"]').inputValue(), h100);
  assert.equal(await page.locator('#analysis-view select[data-chip="1"]').inputValue(), h200);
  assert.match(await page.locator('#shortlist').innerText(), /Vera Rubin/);
  await page.locator('#shortlist').getByRole('button', { name: 'NVIDIA H200 SXM', exact: true }).click();
  const dossier = await page.locator('#context-content').innerText();
  assert.match(dossier, /206\.1 FLOP\/byte/);
  assert.match(dossier, /989\.5 TFLOP\/s/);
  assert.match(dossier, /4\.8 TB\/s/);
  await mode(page, 'comparison');
  await page.locator('.comparison-table-wrap > summary').click();
  const compared = await page.locator('.comparison-table').first().innerText();
  for (const pattern of [/295\.4/, /206\.1/, /989\.5/, /3\.35/, /4\.8/]) assert.match(compared, pattern);

  // T4. Model weight format is scoped independently of arithmetic precision.
  await page.getByRole('button', { name: 'Can this hardware hold DeepSeek-V3?', exact: true }).click();
  const weights = page.locator('.comparison-weights-table');
  assert.match(await weights.innerText(), /H100.*80.*17/s);
  await page.locator('[name="comparison-storage"][value="fp8"]').check();
  assert.match(await weights.innerText(), /H100.*80.*9/s);
  assert.equal(await page.locator('#precision').inputValue(), 'tensor16');

  // T2, T5, T7. Linked cohort and simultaneous FP8 sensitivity.
  await page.getByRole('button', { name: 'Test the FP8 trend', exact: true }).click();
  assert.match(await page.locator('#context-content').innerText(), /1\.30× per two years · n = 18/);
  assert.match(await page.locator('#context-content').innerText(), /1\.00× per two years · n = 11/);
  await mode(page, 'growth');
  assert.match(await page.locator('.analysis-screening').innerText(), /1\.30×[\s\S]*n = 18[\s\S]*1\.00×[\s\S]*n = 11/);
  await page.locator('.growth-values > summary').click();
  assert.match(await page.locator('.growth-values').innerText(), /Fastest reported float[\s\S]*1\.719902×/);
  await mode(page, 'timeline');
  await page.locator('#precision').selectOption('tensor16');
  await dateBrush(page, 2022, 2024);
  assert.equal(await networkMarks.count(), 31);
  await page.locator('#timeline-group').selectOption('vendor');
  assert.match(await page.locator('.spread-row[aria-label^="NVIDIA"]').getAttribute('aria-label'), /15 variants/);
  assert.match(await page.locator('.spread-row[aria-label^="Biren"]').getAttribute('aria-label'), /1 variant/);
  await mode(page, 'matrix');
  assert.match(await page.locator('#stage-subtitle').innerText(), /53 variants.*2022–2024/);
  await mode(page, 'growth');
  assert.match(await page.locator('.growth-context').innerText(), /2022–2024/);

  // T3. Ranking and the joint capacity/bandwidth sample.
  await page.getByRole('button', { name: 'Find memory-rich chips', exact: true }).click();
  assert.match(await page.locator('#context-content').innerText(), /median 80 GB[\s\S]*MI325X[\s\S]*256 GB/);
  await page.locator('#timeline-group').selectOption('tradeoffs');
  assert.equal(await page.locator('.tradeoff-marks .mark').count(), 41);
  await page.locator('#tradeoff-candidate').selectOption(h200);
  assert.equal(await page.locator('#candidate-shortlist').innerText(), 'Shortlist 1 candidate');
  await page.locator('#candidate-shortlist').click();
  assert.equal(await page.locator('html').getAttribute('data-atlas-mode'), 'comparison');

  // T8, T9. Retail sample remains independent of the hardware date range.
  await mode(page, 'prices');
  assert.match(await page.locator('.prices-turning').innerText(), /July 2025[\s\S]*September 2025/);
  await page.locator('.prices-month').selectOption('2026-10');
  const month = await page.locator('.prices-inspection').innerText();
  assert.match(month, /DDR4[\s\S]*\+106\.66%[\s\S]*27/);
  assert.match(month, /DDR5[\s\S]*\+322\.79%[\s\S]*61/);
  assert.equal(await page.locator('.filters').isVisible(), false);
  console.log('All nine analytical paths passed, including brush linkage and shortlist handoff.');

  await page.goto(base + '?mode=matrix');
  const withheld = page.locator('[data-chip-id="google-tpu-v8i"] .matrix-cell[data-precision="fp8"]');
  await withheld.focus();
  assert.equal(await withheld.getAttribute('data-kind'), 'withheld');
  await page.keyboard.press('ArrowLeft');
  assert.match(await page.locator(':focus').getAttribute('aria-label'), /Dense FP16\/BF16, Withheld/);
  await page.keyboard.press('Enter');
  assert.equal(await page.locator('#dossier-title').innerText(), 'Google TPU v8i');
  assert.match(await page.locator('.matrix-detail').innerText(), /Withheld[\s\S]*Hardware revision/);
  await page.locator('#dossier-close').click();
  await page.locator('#screen').uncheck();
  assert.equal(await withheld.count(), 0);
  await mode(page, 'network');
  await page.locator('#manufacturer summary').click();
  await page.locator('#maker-none').click();
  assert.equal(await networkMarks.count(), 0);
  assert.match(await page.locator('#plot-message').innerText(), /No eligible records/);
  await page.locator('#manufacturer-choices').getByRole('button', { name: 'All manufacturers' }).click();
  await mode(page, 'roofline');
  await page.locator('input[aria-labelledby="roofline-slider-label"]').press('End');
  assert.match(await page.locator('.roofline-values').innerText(), /989\.5/);
  console.log('Precision evidence, keyboard, screening, empty-state and Roofline checks passed.');
}

async function reviewRegressions(page) {
  const guide = name => page.getByRole('button', { name, exact: true }).click();
  await page.goto(base + '?ramView=1&mode=roofline');
  const roofPrecision = page.locator('#analysis-view [data-precision]');
  const roofSecond = page.locator('#analysis-view [data-chip="1"]');
  await roofPrecision.selectOption('fp4');
  await guide('H100 vs. H200');
  await guide('Open Roofline');
  assert.equal(await roofPrecision.inputValue(), 'tensor16');
  assert.equal(await roofSecond.inputValue(), h200);
  await roofSecond.selectOption('');
  await mode(page, 'network');
  await mode(page, 'roofline');
  assert.equal(await roofSecond.inputValue(), '');
  await guide('H100 vs. H200');
  await guide('Open Roofline');
  assert.equal(await roofSecond.inputValue(), h200);
  await page.locator('#precision').selectOption('fp8');
  await page.goto(page.url());
  assert.equal(await roofPrecision.inputValue(), 'fp8');
  assert.equal(await roofSecond.inputValue(), h200);
  await page.locator('.roofline-intensity input').press('End');
  assert.deepEqual(await page.locator('.roofline-ceiling').allTextContents(), ['1,979 TFLOP/s', '1,979 TFLOP/s']);

  await guide('Can this hardware hold DeepSeek-V3?');
  const model = page.locator('[data-model-input]');
  await model.fill('GPT-3');
  await guide('Chip comparison');
  await guide('Can this hardware hold DeepSeek-V3?');
  assert.equal(await model.isVisible(), true);
  assert.equal(await model.inputValue(), 'DeepSeek-V3');

  await page.goto(base + '?ramView=1&vendor=NVIDIA&vendor=AMD');
  const hub = page.getByRole('button', { name: 'Filter to NVIDIA', exact: true });
  await hub.focus();
  await hub.press('Enter');
  assert.deepEqual(new URL(page.url()).searchParams.getAll('vendor'), ['NVIDIA']);

  await mode(page, 'matrix');
  const matrixCell = page.locator(`#matrix-view [data-chip-id="${h100}"] [data-precision="tensor16"]`);
  await matrixCell.focus();
  await matrixCell.press('Enter');
  assert.ok(await page.locator('#dossier-title').isVisible());
  await page.keyboard.press('Escape');
  assert.ok(await matrixCell.evaluate(node => node === document.activeElement));

  await page.goto(base + '?ramView=1&mode=timeline');
  const v100 = gb => page.locator(`#visualization [data-chip-id="nvidia-tesla-v100-dgxs-${gb}-gb"]`);
  await v100(16).focus();
  await v100(16).press('ArrowRight');
  assert.ok(await v100(32).evaluate(node => node === document.activeElement));
  await v100(32).press('Enter');
  assert.match(await page.locator('#dossier-title').innerText(), /DGXS 32 GB/);
  await page.keyboard.press('Escape');
  const bounds = await v100(16).locator('.glyph').boundingBox();
  const x = bounds.x + bounds.width / 2, y = bounds.y + bounds.height / 2;
  await page.mouse.move(x, y);
  const hovered = await page.locator('.active-label').first().textContent();
  assert.match(hovered, /DGXS (16|32) GB/);
  await page.mouse.click(x, y);
  assert.equal(await page.locator('#dossier-title').innerText(), hovered);
  assert.equal(await page.getByRole('heading', { name: 'Other variants at this point' }).count(), 1);
  const other = hovered.replace(/(16|32) GB$/, size => size === '16 GB' ? '32 GB' : '16 GB');
  await page.getByRole('button', { name: other, exact: true }).click();
  assert.equal(await page.locator('#dossier-title').innerText(), other);

  await page.goto(base + '?ramView=1&mode=timeline&precision=fp32&from=2017&through=2017');
  assert.match(await page.locator('.fit-values').innerText(), /1\.05e-6–108877\.13×/);

  await page.evaluate(() => localStorage.removeItem('ramageddon-atlas-shortlist'));
  await page.goto(base);
  assert.equal(await page.locator('#shortlist-count').innerText(), '0');
  await search(page, 'H100 SXM5', 'NVIDIA H100 SXM5 80GB');
  await guide('Add to shortlist');
  await page.goBack();
  await page.goBack();
  assert.equal(await page.locator('#shortlist-count').innerText(), '0');
  await page.reload();
  assert.equal(await page.locator('#shortlist-count').innerText(), '0');
  console.log('Devin regressions passed for guide reapplication, cohorts, focus, shared points, tiny intervals and shortlist history.');
}

function watchFaults(page) {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  page.on('response', response => { if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`); });
  return errors;
}

async function responsive(browser) {
  const viewports = [1440, 1200, 1024, 768, 390, 320];
  const rendered = {
    network: '.mark', floorplan: '.tile', timeline: '.mark', matrix: '.matrix-cell',
    growth: '.growth-row', roofline: '.roofline-ceiling', comparison: '.comparison-epoch', prices: '.prices-month',
  };
  for (const width of viewports) {
    const page = await browser.newPage({ viewport: { width, height: width < 500 ? 844 : 900 } });
    const errors = watchFaults(page);
    await page.goto(base + '?ramView=1&chip=' + h100 + '&chip=' + h200);
    for (const [name, selector] of Object.entries(rendered)) {
      await mode(page, name);
      await page.locator(selector).first().waitFor({ state: 'visible' });
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${name} at ${width} scrolls horizontally`);
      const primary = page.locator('.mode-dock > button').first();
      const position = await primary.boundingBox();
      assert.ok(position.x >= -1, `Dock clipped at ${width}`);
    }
    await mode(page, 'network');
    assert.match(await page.locator('#chart-caption').innerText(), /Peak unreported at this precision/);
    await search(page, 'H200 SXM', 'NVIDIA H200 SXM');
    assert.match(await page.locator('#context-content').innerText(), /206\.1 FLOP\/byte/);
    await page.locator('#dossier-close').click();
    assert.deepEqual(errors, [], `Browser faults at ${width}px`);
    await page.close();
    console.log(`${width}px: eight modes and dossier passed`);
  }
  const touch = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true });
  const touchErrors = watchFaults(touch);
  await touch.goto(base);
  await touch.locator('#browse-variants').selectOption(h100);
  assert.ok(await touch.locator('#dossier-title').evaluate(el => el.getBoundingClientRect().bottom < innerHeight));
  await touch.locator('#dossier-close').tap();
  assert.equal(await touch.locator('#dossier-title').count(), 0);
  assert.deepEqual(touchErrors, []);
  await touch.close();
  console.log('390px touch picker and dossier dismissal passed.');
}

(async () => {
  const executablePath = process.env.RAMAGEDDON_CHROME;
  const launch = engine === 'chromium' ? executablePath ? { executablePath } : { channel: 'chrome' } : {};
  const browser = await playwright[engine].launch(launch);
  try {
    const { snapshot } = await import('../dashboard/tests/snapshot.mjs');
    const { initialState, matchesHardware } = await import('../dashboard/state.mjs');
    const { accelerators } = await snapshot();
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
    page.setDefaultTimeout(8000);
    const errors = watchFaults(page);
    await workflow(page, accelerators.filter(chip => matchesHardware(chip, initialState())));
    await reviewRegressions(page);
    assert.deepEqual(errors, []);
    await page.close();
    await responsive(browser);
    console.log(`${engine}: production Atlas browser suite passed.`);
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
