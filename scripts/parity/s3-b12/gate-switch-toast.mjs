// Gate F-B12-3: is the archive toast ever in the DOM? Polls [data-toast] every 20 ms around the click; then restore.
// Usage: node scripts/parity/s3-b12/gate-switch-toast.mjs [width]
import { chromium, openApp } from '../a3-pl/gate/h.mjs';
const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
try {
  const p = await openApp(browser, '/orchards', width, 900, 'sahib@shoomla.az');
  await p.waitForTimeout(1500);
  await p.evaluate(() => {
    window.__seen = [];
    new MutationObserver(() => {
      document.querySelectorAll('[data-toast]').forEach((e) => { const t = e.innerText.replace(/\s+/g, ' '); if (!window.__seen.includes(t)) window.__seen.push(t); });
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
    window.__mounts = 0;
  });
  await p.locator('main a[href="/orchards/f1k3"]:visible').first().click();
  await p.waitForTimeout(1500);
  await p.getByRole('button', { name: 'Sil' }).click();
  await p.waitForTimeout(400);
  await p.getByRole('dialog').getByRole('button', { name: 'Arxivə göndər' }).click();
  await p.waitForTimeout(2500);
  console.log(`archive toasts seen: ${JSON.stringify(await p.evaluate(() => window.__seen))} | url ${new URL(p.url()).pathname}`);
  const restore = p.getByRole('button', { name: /Geri qaytar/ }).first();
  if (await restore.count()) {
    await restore.click();
    await p.waitForTimeout(400);
    const d = p.getByRole('dialog');
    if (await d.count()) await d.getByRole('button', { name: /Geri qaytar|Qaytar|Təsdiq/ }).last().click();
    await p.waitForTimeout(2500);
    console.log(`after restore toasts seen: ${JSON.stringify(await p.evaluate(() => window.__seen))}`);
  }
} finally {
  await browser.close();
}
