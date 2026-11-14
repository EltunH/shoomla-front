// Gate land-b14d-b15 round 2: counts page loads of an idle app page for 20 s (dev-server reload storm check). Read only.
import { chromium } from '@playwright/test';
const browser = await chromium.launch();
try {
  const p = await (await browser.newContext()).newPage();
  let loads = 0; p.on('load', () => { loads += 1; });
  let msgs = 0; p.on('console', (m) => { if (/vite/i.test(m.text())) msgs += 1; });
  await p.goto('http://localhost:5173/');
  await p.waitForTimeout(20000);
  console.log(JSON.stringify({ loads, viteMessages: msgs, at: new Date().toISOString() }));
} finally { await browser.close(); }
