// Gate A3-SZ S1: a double click on a valid «Sezonu bağla» (reason «abc»): requests, answers, toasts, blocks.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-sz/gate-s1/dbl.mjs [proto|app] [width] [single]
import { chromium, open, openClose, read, saveBtn, show } from './lib.mjs';

const side = process.argv[2] ?? 'app';
const width = Number(process.argv[3] ?? 1280);
const browser = await chromium.launch();
try {
  const p = await open(browser, side, width);
  const log = [];
  p.on('response', async (r) => {
    if (r.request().method() === 'POST' && /close/.test(r.url())) log.push(`${r.status()} ${(await r.text().catch(() => '')).slice(0, 160)}`);
  });
  await openClose(p);
  if (await p.locator('textarea').count()) await p.locator('textarea').last().fill('abc');
  await p.waitForTimeout(500);
  if (process.argv[4] === 'single') await saveBtn(p).click();
  else await saveBtn(p).dblclick();
  const toasts = new Set();
  for (let i = 0; i < 8; i++) {
    await p.waitForTimeout(200);
    for (const t of await p.evaluate(() => [...document.querySelectorAll('[data-toaster] > *, body > div')].filter((e) => e.getClientRects().length && /Sezon|xəta|köhnə|yenilə/i.test(e.innerText) && e.innerText.length < 200).map((e) => e.innerText.trim().replace(/\s+/g, ' '))))
      toasts.add(t);
  }
  show('responses', log);
  show('toasts', [...toasts]);
  show('dialog open', Boolean(await read(p)));
  show('blocks', await p.evaluate(() => (document.body.innerText.match(/[^\n]*· (Alma|Şaftalı)\n?[^\n]*\d\d\.\d\d\.\d{4} → açıq/g) ?? []).map((t) => t.replace(/\n/g, ' | '))));
  show('archives', await p.evaluate(() => document.body.innerText.match(/Arxiv: \d+ bağlı sezon/g)));
} finally {
  await browser.close();
}
