// Group RC, slices RC5 / RC6: what the app's reader screens show today from the mock catalogues (no Registry
// catalogue tab yet): the Registry sidebar sections, the field-work plan drawer task picker and the purchase drawer
// material picker («+ Yeni …» rows), for Sahib on Quba Bağı. Record only; nothing is written.
// Usage: node scripts/parity/s3-rc/rc56-app-readers.mjs [width]   (app dev server on :5173, MSW mock)
import { chromium, openApp } from '../proto.mjs';
const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
try {
  const p = await openApp(browser, '/registry', width);
  await p.waitForTimeout(800);
  show('A registry sidebar', await p.evaluate(() => [...document.querySelectorAll('nav a, aside a')].map((a) => a.innerText.trim()).filter(Boolean)));
  show('A registry url', p.url());
  await p.goto('http://localhost:5173/field-work'); await p.waitForLoadState('networkidle');
  await p.getByRole('button', { name: /^Yeni/ }).first().click(); await p.waitForTimeout(800);
  const task = p.getByPlaceholder('iş növü axtar…').first();
  await task.click(); await p.waitForTimeout(400);
  show('A plan task options', await p.locator('[role=listbox] [role=option], [role=listbox] li, [role=option]').evaluateAll((a) => a.map((x) => `${x.innerText.trim()}${x.getAttribute('aria-disabled') === 'true' ? ' (disabled)' : ''}`)));
  show('A plan add row', await p.evaluate(() => [...document.querySelectorAll('button, [role=option], li')].filter((b) => /Yeni əməliyyat növü/.test(b.innerText)).map((b) => `${b.tagName} ${b.innerText.trim()} disabled=${b.disabled || b.getAttribute('aria-disabled')}`)));
  const q = await openApp(browser, '/materials', width);
  await q.waitForTimeout(800);
  await q.getByRole('button', { name: /^Alış$/ }).first().click(); await q.waitForTimeout(800);
  const mat = q.getByPlaceholder(/^material axtar/).first();
  await mat.click(); await q.waitForTimeout(400);
  show('A purchase material options', await q.locator('[role=option]').evaluateAll((a) => a.map((x) => `${x.innerText.trim()}${x.getAttribute('aria-disabled') === 'true' ? ' (disabled)' : ''}`)));
  show('A purchase add row', await q.evaluate(() => [...document.querySelectorAll('button, [role=option], li')].filter((b) => /Yeni material/.test(b.innerText)).map((b) => `${b.tagName} ${b.innerText.trim()} disabled=${b.disabled || b.getAttribute('aria-disabled')}`)));
} finally { await browser.close(); }
