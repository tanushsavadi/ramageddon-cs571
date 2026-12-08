// Timed dry run of Tanush's recording (script blocks 6-10) against the local atlas.
// Each step fires its action at the start of its cue sentence, then waits until that sentence's
// spoken length (macOS `say`, 150 wpm) has passed, so the log shows where actions outrun narration.
// It also checks that every value the script quotes is on screen (the recorded demo uses separately captured
// footage of fixed length, not this synthetic run), and writes tools/dry_run_result.json
// (read by time_script.py).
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
  for (let i = 0; ; i++) {  // macOS `say` occasionally stalls after writing its file
    try { execFileSync('say', ['-r', String(RATE), '-o', f, text], { timeout: 20000 }); break; } catch (e) { if (i >= 3) throw e; }
  }
  return Number(execFileSync('afinfo', [f]).toString().match(/estimated duration: ([\d.]+)/)[1]);
};

(async () => {
  const browser = await chromium.launch({ channel: 'chrome' });
  // Chrome full screen at 110% zoom on a 1920x1080 display gives about this CSS viewport.
  const page = await browser.newPage({ viewport: { width: 1745, height: 982 } });
  const dock = page.locator('nav[aria-label="Visualization modes"]');
  const guide = name => page.getByRole('button', { name, exact: false }).first().click();
  page.setDefaultTimeout(15000);
  const shot = name => page.screenshot({ path: path.join(OUTDIR, `${name}.png`) });

  await page.goto('http://127.0.0.1:8766/atlas/?ramView=1', { waitUntil: 'networkidle' });
  // The data snapshot sometimes loads slowly from the local server: wait for it, and reload once if needed.
  for (let i = 0; ; i++) {
    try { await page.getByRole('button', { name: 'Does precision change the story?' }).waitFor({ timeout: 20000 }); break; }
    catch (e) { if (i >= 2) throw e; await page.reload({ waitUntil: 'networkidle' }); }
  }
  await page.waitForTimeout(1500);

  const has = async (label, ...needles) => {
    const txt = await page.evaluate(() => document.body.innerText);
    const missing = needles.filter(n => !txt.includes(n));
    checks.push(`${label}: ${missing.length ? 'MISSING ' + missing.join(', ') : 'ok'}`);
  };
  const checks = [];
  let slide;

  const steps = {
    6: [
      async () => {},
      async () => { await guide('Does precision change the story?'); await page.waitForTimeout(500); await has('fastest format', '1.72×', 'n = 86'); },
      async () => { await shot('6a-fastest'); },
      async () => { await page.selectOption('#precision', 'tensor16'); await page.waitForTimeout(500); await has('FP16', '1.16×', 'n = 50'); },
    ],
    7: [
      async () => {
        await shot('6b-fp16');
        await dock.locator('summary', { hasText: 'Analysis' }).click();
        await dock.locator('details').getByRole('button', { name: /Growth/ }).click();
        await page.waitForTimeout(400);
        await has('Growth', '1.03×', '1.16×', '1.72×');
      },
      async () => { await shot('7a-growth'); await page.mouse.move(900, 850, { steps: 20 }); },
      async () => { await page.locator('.analysis-screening').scrollIntoViewIfNeeded(); await page.locator('.analysis-screening').hover(); await has('FP8 screening', '1.30×', '1.00×', 'n = 18', 'n = 11'); },
      async () => {
        await shot('7b-screening');
        await dock.getByRole('button', { name: /Timeline/ }).click();
        await page.waitForTimeout(600);
        const box = await page.locator('.timeline-brush .overlay').boundingBox();
        const x = box.x + (2022 - 2008) / (2026 - 2008) * box.width;
        await page.mouse.move(x, box.y + box.height / 2);
        await page.mouse.down();
        await page.mouse.move(box.x + box.width - 2, box.y + box.height / 2, { steps: 25 });
        await page.mouse.up();
        await page.waitForTimeout(400);
        await has('brush 2022-2026', '0.95×', 'n = 40', '0.73', '1.25', '2022–2026');
        await shot('7c-brush');
        await dock.getByRole('button', { name: /Network/ }).click();
        await page.waitForTimeout(600);
        await has('linked network', '66 variants · 16 manufacturers · 2022–2026');
      },
    ],
    8: [
      async () => { await shot('7d-network'); await guide('H100 vs. H200'); await page.waitForTimeout(500); await has('H100 dossier', '295.4'); },
      async () => { await shot('8a-compare'); await page.getByRole('button', { name: 'Open Roofline' }).click(); await page.waitForTimeout(500); await has('Roofline at 100', '335', '480', '295.4', '206.1'); },
      async () => {
        await shot('8b-roofline-100');
        const slider = page.locator('input[type="range"]').first();
        await slider.focus();
        for (let i = 0; i < 10; i++) { await page.keyboard.press('ArrowRight'); await page.waitForTimeout(100); }
        await has('Roofline at 1,000', '1,000 FLOP/byte', '989.5');
      },
      async () => { await shot('8c-roofline-1000'); await guide('Can this hardware hold DeepSeek-V3?'); await page.waitForTimeout(500); await has('weights 16-bit', '1,342', '17', '10'); },
    ],
    9: [
      async () => { await shot('8d-weights16'); await guide('What happened to retail RAM?'); await page.waitForTimeout(500); await has('RAM', '322.79', '61', 'July 2025', 'September 2025'); },
    ],
    10: [
      async () => {
        await shot('9-ram');
        slide = await browser.newPage({ viewport: { width: 1745, height: 982 } });
        await slide.goto('http://127.0.0.1:8766/presentation/recording/03_Tanush_closing.png');
        await slide.bringToFront();
      },
      async () => { await slide.screenshot({ path: path.join(OUTDIR, '10-closing.png') }); },
    ],
  };

  const log = [];
  let maxAction = { s: 0, what: '' };
  let allFit = true;
  // Synthesize every line first so the voice's own processing time doesn't inflate the timed run.
  const spoken = {};
  for (const block of [6, 7, 8, 9, 10]) {
    spoken[block] = sentencesOf(block).map(l => ({ text: l, ms: seconds(l) * 1000 }));
    if (spoken[block].length !== steps[block].length) throw new Error(`Block ${block}: ${spoken[block].length} lines, ${steps[block].length} steps`);
  }
  const t0 = Date.now();
  for (const block of [6, 7, 8, 9, 10]) {
    const lines = spoken[block].map(l => l.text);
    for (let i = 0; i < lines.length; i++) {
      const start = Date.now();
      await steps[block][i]();
      const actionMs = Date.now() - start;
      const speakMs = spoken[block][i].ms;
      if (actionMs > speakMs) allFit = false;
      if (actionMs / 1000 > maxAction.s) maxAction = { s: actionMs / 1000, what: `block ${block}, line ${i + 1}` };
      const wait = speakMs - actionMs;
      if (wait > 0) await (block === 10 && slide ? slide : page).waitForTimeout(wait);
      log.push({ block, line: i + 1, at: ((start - t0) / 1000).toFixed(1), actionS: (actionMs / 1000).toFixed(1), speakS: (speakMs / 1000).toFixed(1), text: lines[i].slice(0, 60) });
    }
  }
  const HOLD_END = 3;  // seconds held on the closing slide before stopping
  const total = (Date.now() - t0) / 1000 + HOLD_END;
  console.table(log);
  console.log(checks.join('\n'));
  console.log(`Demo blocks 6-10: ${total.toFixed(1)} s with narration at ${RATE} wpm, plus a ${HOLD_END} s end hold. Screenshots: ${OUTDIR}`);
  const ok = checks.every(c => c.endsWith(': ok'));
  fs.writeFileSync(path.join(ROOT, 'tools', 'dry_run_result.json'), JSON.stringify({
    date: new Date().toISOString().slice(0, 10), viewport: '1745×982 CSS px', rate: RATE, blocks: '6-10',
    total: Number(total.toFixed(1)), maxAction: Number(maxAction.s.toFixed(1)), maxActionWhat: maxAction.what, allFit,
    checks: ok ? `all ${checks.length} on-screen values matched the script (${checks.map(c => c.split(':')[0]).join(', ')})` : checks.filter(c => !c.endsWith(': ok')).join('; '),
  }, null, 2) + '\n');
  await browser.close();
  if (!ok) process.exit(1);
})().catch(e => { console.error(e); process.exit(1); });
