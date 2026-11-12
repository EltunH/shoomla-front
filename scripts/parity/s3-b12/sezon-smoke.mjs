// S3 B12b seed check: the new demo login sezon@ opens every module and both orchards without a page error, a failed
// request or an error state («Məlumat yüklənmədi»). Read-only.
// Usage: node scripts/parity/s3-b12/sezon-smoke.mjs [width]
import { chromium, openApp } from '../a3-pl/gate/h.mjs';

const width = Number(process.argv[2] ?? 1280);
const paths = ['/', '/orchards', '/plantings', '/field-work', '/materials', '/finance', '/registry'];
const browser = await chromium.launch();
try {
  const p = await openApp(browser, '/', width, 900, 'sezon@shoomla.az');
  const problems = [];
  p.on('pageerror', (e) => problems.push(`pageerror ${e.message}`));
  p.on('response', (r) => {
    if (r.status() >= 400 && r.url().includes('/v1/')) problems.push(`${r.status()} ${r.url()}`);
  });
  for (const farm of ['Sezon Bağı', 'Böyük Bağ']) {
    for (const path of paths) {
      await p.goto(`http://localhost:5173${path}`);
      await p.waitForTimeout(1500);
      if (path === '/' && farm === 'Böyük Bağ') {
        // pick the second orchard once, the choice stays for the session
      }
      const errorState = await p.getByText('Məlumat yüklənmədi').count();
      console.log(`${farm} ${path}: errorState ${errorState} | ${(await p.locator('main').innerText()).replace(/\s+/g, ' ').slice(0, 140)}`);
    }
    await p.getByRole('button', { name: /Sezon Bağı|Böyük Bağ/ }).first().click();
    await p.waitForTimeout(300);
    await p.getByText('Böyük Bağ', { exact: true }).last().click();
    await p.waitForTimeout(800);
  }
  console.log('problems:', JSON.stringify(problems));
} finally {
  await browser.close();
}
