// S3 B20c inventory draft (LND-01): does the kvartal export follow the terminology toggle («Parsel» / «Blok»)? Sets
// `terminology {l2:'Parsel', l3:'Blok'}` in this page's storage only (never the owner file), opens «Bağlar & Torpaq»,
// Quba Bağı, «İxrac»: the option label, the hint, the file header and the first row.
// Map: wiki/prototype/Land Orchards Logic.md §3 (terminology), §9 (export).
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b19/kvartal-term-proto.mjs
import { readFileSync } from 'node:fs';
import { chromium, openFin, show, finFarm } from '../fin-a/lib.mjs';

const browser = await chromium.launch();
const p = await openFin(browser, 1280, { noNav: true, mutate: (u) => { u.terminology = { l2: 'Parsel', l3: 'Blok' }; } });
await finFarm(p, 'Quba Bağı');
await p.locator('.agri-nav', { hasText: 'Bağlar & Torpaq' }).click();
await p.waitForTimeout(900);
show('page subtitle', await p.evaluate(() => [...document.querySelectorAll('div')].find((d) => d.offsetParent && getComputedStyle(d).fontSize === '13.5px' && /Bağlar,/.test(d.innerText))?.innerText.trim()));
await p.locator('button', { hasText: /^İxrac$/ }).first().click();
await p.waitForTimeout(600);
show('drawer', await p.evaluate(() => {
  const sel = [...document.querySelectorAll('select')].find((s) => s.offsetParent && [...s.options].some((o) => o.value === 'kvartal'));
  const hint = [...document.querySelectorAll('div')].filter((x) => x.offsetParent && /sətir\. «İxrac et» faylı yükləyir\.$/.test(x.innerText.trim())).at(-1);
  return { option: [...sel.options].find((o) => o.value === 'kvartal')?.text, hint: hint?.innerText.trim() };
}));
const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 5000 }).catch(() => null), p.getByRole('button', { name: /İxrac et/ }).last().click()]);
if (dl) {
  const lines = readFileSync(await dl.path()).toString('utf8').replace(/^﻿/, '').split('\r\n');
  show('file', { name: dl.suggestedFilename(), header: lines[0], first: lines[1] });
}
await browser.close();
