// Timed dry run of the demo (script blocks 5-8) against the local atlas.
// Each step fires its action at the start of its cue sentence, then waits until that sentence's
// spoken length (macOS `say`, 150 wpm) has passed, so the log shows where actions outrun narration.
// Usage: atlas served on 127.0.0.1:8766, then
//   NODE_PATH=<node_modules with playwright> node presentation/tools/dry_run.cjs [outDir]
const { execFileSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const OUTDIR = process.argv[2] || path.join(os.tmpdir(), 'ramageddon-dry-run');
const RATE = 150;
fs.mkdirSync(OUTDIR, { recursive: true });

const script = fs.readFileSync(path.join(ROOT, 'SCRIPT.md'), 'utf8');
const sentencesOf = n => {
  const m = script.match(new RegExp(`^### ${n} · [^\\n]+\\n([\\s\\S]*?)(?=^### |$(?![\\s\\S]))`, 'm'));
  return m[1].split('\n').filter(l => l.startsWith('> ')).map(l => l.slice(2).trim());
};
const seconds = text => {
  const f = path.join(OUTDIR, 'line.aiff');
  execFileSync('say', ['-r', String(RATE), '-o', f, text]);
  return Number(execFileSync('afinfo', [f]).toString().match(/estimated duration: ([\d.]+)/)[1]);
};

(async () => {
  const browser = await chromium.launch({ channel: 'chrome' });
  // Chrome full screen at 110% zoom on a 1920x1080 display gives about this CSS viewport.
  const page = await browser.newPage({ viewport: { width: 1745, height: 982 } });
  const dock = page.locator('nav[aria-label="Visualization modes"]');
  const guide = name => page.getByRole('button', { name, exact: false }).first().click();
  const shot = name => page.screenshot({ path: path.join(OUTDIR, `${name}.png`) });

  await page.goto('http://127.0.0.1:8766/atlas/?ramView=1', { waitUntil: 'networkidle' });
  await page.waitForTimeout(1500);

  const steps = {
    5: [
      async () => {},
      async () => { await page.keyboard.press('/'); await page.keyboard.type('H100 SXM', { delay: 60 }); await page.keyboard.press('Enter'); },
      async () => { await shot('5a-h100'); await guide('Does precision change the story?'); },
      async () => { await shot('5b-fastest'); },
      async () => { await page.selectOption('#precision', 'tensor16'); },
    ],
    6: [
      async () => { await shot('5c-fp16'); await dock.locator('summary', { hasText: 'Analysis' }).click(); await dock.locator('details').getByRole('button', { name: /Growth/ }).click(); },
      async () => { await page.mouse.move(900, 500, { steps: 20 }); },
      async () => { await shot('6a-growth'); await page.locator('.analysis-screening').scrollIntoViewIfNeeded(); await page.locator('.analysis-screening').hover(); },
      async () => {
        await shot('6b-screening');
        await dock.getByRole('button', { name: /Timeline/ }).click();
        await page.waitForTimeout(600);
        const box = await page.locator('.timeline-brush .overlay').boundingBox();
        const [first, last] = [2008, 2026];
        const x = box.x + (2022 - first) / (last - first) * box.width;
        await page.mouse.move(x, box.y + box.height / 2);
        await page.mouse.down();
        await page.mouse.move(box.x + box.width - 2, box.y + box.height / 2, { steps: 25 });
        await page.mouse.up();
      },
      async () => { await shot('6c-brush'); },
    ],
    7: [
      async () => { await guide('H100 vs. H200'); },
      async () => { await shot('7a-compare'); await page.getByRole('button', { name: 'Open Roofline' }).click(); },
      async () => { await shot('7b-roofline-100'); },
      async () => {
        const slider = page.locator('input[type="range"]').first();
        await slider.focus();
        for (let i = 0; i < 10; i++) { await page.keyboard.press('ArrowRight'); await page.waitForTimeout(120); }
      },
      async () => { await shot('7c-roofline-1000'); await guide('Can this hardware hold DeepSeek-V3?'); },
      async () => { await shot('7d-weights16'); await page.getByRole('radio', { name: /FP8/ }).check(); },
    ],
    8: [
      async () => { await shot('7e-weights8'); await guide('What happened to retail RAM?'); },
      async () => { await shot('8-ram'); },
    ],
  };

  const t0 = Date.now();
  const log = [];
  for (const block of [5, 6, 7, 8]) {
    const lines = sentencesOf(block);
    if (lines.length !== steps[block].length) throw new Error(`Block ${block}: ${lines.length} lines, ${steps[block].length} steps`);
    for (let i = 0; i < lines.length; i++) {
      const start = Date.now();
      await steps[block][i]();
      const actionMs = Date.now() - start;
      const speakMs = seconds(lines[i]) * 1000;
      if (speakMs > actionMs) await page.waitForTimeout(speakMs - actionMs);
      log.push({ block, line: i + 1, at: ((start - t0) / 1000).toFixed(1), actionS: (actionMs / 1000).toFixed(1), speakS: (speakMs / 1000).toFixed(1), text: lines[i].slice(0, 60) });
    }
  }
  const total = (Date.now() - t0) / 1000;
  console.table(log);
  console.log(`Demo blocks 5-8: ${total.toFixed(1)} s with narration at ${RATE} wpm. Screenshots: ${OUTDIR}`);
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
