// Group RC pre-gate reader check, item RC3 (R-3): the storage lot form's product list (Maliyyə › Saxlama lotları ›
// «Yeni lot», «Öz yığımı» and «Alış (ticarət malı)») before and after Reyestr › Məhsullar switches products off in Quba
// Bağı. Prototype: a purchase lists `productNames` (P:12329), which drops a product off by the global or the current
// orchard key (`regOff`, P:7634-7636, P:7957-7959). One page, client navigation only.
// Usage: node scripts/parity/s3-rc/rcx-purchase.mjs [width=1280] [email=sahib@shoomla.az] > <outside the repo>
import { chromium, financeTab, registryTab, show, start, toggleRow, wait } from './rcx-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const email = process.argv[3] ?? 'sahib@shoomla.az';
const browser = await chromium.launch();

async function lotOptions(p, tag) {
  await financeTab(p, width, 'Saxlama lotları');
  await p.getByRole('button', { name: /Yeni lot/ }).first().click(); await wait(p, 900);
  const d = p.locator('[role="dialog"]').last();
  const product = d.getByLabel(/^Məhsul/).first();
  const read = () => product.evaluate((s) => [...s.options].map((o) => o.text));
  show(`${tag} own`, await read());
  await d.getByRole('button', { name: 'Alış (ticarət malı)' }).click(); await wait(p, 900);
  show(`${tag} purchase`, await read());
  await p.keyboard.press('Escape'); await wait(p, 500);
  if (await p.locator('[role="dialog"]').count()) { await p.keyboard.press('Escape'); await wait(p, 500); }
}

try {
  const p = await start(browser, '/finance', width, email);
  show('farm', await p.getByRole('button', { name: /Bağı|Bağ|bağlar/ }).first().innerText());
  await lotOptions(p, 'P0 before');
  await registryTab(p, width, 'products');
  show('S rows', await p.locator('main table tbody tr td:first-child, main ul[aria-label] > li span:first-child').allInnerTexts());
  // Nar: Quba only; Şaftalı and Armud: also in other orchards (f4 / f5), so a merge by name would keep them.
  for (const name of ['Nar', 'Şaftalı', 'Armud']) show(`S «${name}» off`, await toggleRow(p, width, name));
  await lotOptions(p, 'P1 after Nar, Şaftalı, Armud off in Quba');
  show('alive', await p.evaluate(() => window.__alive === 1));
} finally {
  await browser.close();
}
