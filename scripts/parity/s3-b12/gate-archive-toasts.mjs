// Gate F-B12-3 G-1: archive from the detail, then restore from the list archive; prints the toasts seen and the url.
// Usage: node scripts/parity/s3-b12/gate-archive-toasts.mjs [width] [login] [parcel id] [label]
//   defaults: 1280, sahib@shoomla.az, f1k2, «2-ci kvartal»
import { chromium, openApp } from '../a3-pl/gate/h.mjs';

const width = Number(process.argv[2] ?? 1280);
const login = process.argv[3] ?? 'sahib@shoomla.az';
const parcel = process.argv[4] ?? 'f1k2';
const label = process.argv[5] ?? '2-ci kvartal';
const browser = await chromium.launch();
try {
  const p = await openApp(browser, `/orchards/${parcel}`, width, 900, login);
  await p.waitForTimeout(1500);
  await p.evaluate(() => {
    window.__toasts = [];
    new MutationObserver(() => {
      document.querySelectorAll('[data-toast]').forEach((e) => {
        const text = e.innerText.trim();
        if (text && !window.__toasts.includes(text)) window.__toasts.push(text);
      });
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
  });
  const before = await p.evaluate(() => history.length);
  await p.getByRole('button', { name: 'Sil' }).click();
  await p.getByRole('dialog').getByRole('button', { name: 'Arxivə göndər' }).click();
  await p.waitForTimeout(2000);
  console.log(`archive: ${new URL(p.url()).pathname} history ${before} -> ${await p.evaluate(() => history.length)} toasts ${JSON.stringify(await p.evaluate(() => window.__toasts))}`);
  await p.getByText(/^Arxiv · /).first().click();
  await p.waitForTimeout(400);
  await p.getByRole('button', { name: 'Geri qaytar' }).first().click();
  await p.getByRole('dialog', { name: `«${label}» arxivdən qaytarılsın?` }).getByRole('button', { name: 'Geri qaytar' }).click();
  await p.waitForTimeout(2000);
  console.log(`restore: toasts ${JSON.stringify(await p.evaluate(() => window.__toasts))}`);
} finally {
  await browser.close();
}
