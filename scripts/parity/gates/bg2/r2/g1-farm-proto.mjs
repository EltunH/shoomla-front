// Gate BG2 round 2, G-1 prototype side: «Quba Bagi» and «QUBA BAĞI» next to «Quba Bağı» in «Yeni bağ» (P:8641-8646),
// owner data, limit raised to 20 in this throw-away context (as au3-proto.mjs D).
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/gates/bg2/r2/g1-farm-proto.mjs [width]
import { LOGINS, dialog, loginPage, show, signIn, step, toasts, wait } from '../../../s3-au/au-lib.mjs';
import { launch } from './lock.mjs';

const width = Number(process.argv[2] ?? 1280);
const farmBtn = (p) => p.locator('header button').filter({ has: p.locator('i[data-lucide="warehouse"], svg.lucide-warehouse') }).first();
const menuRows = (p) =>
  p.evaluate(() => {
    const box = [...document.querySelectorAll('header div')].find((d) => d.style.width === '248px' && d.style.position === 'absolute');
    return box ? [...box.querySelectorAll('div.agri-row')].map((r) => r.innerText.replace(/\n/g, ' | ')) : null;
  });

const browser = await launch();
try {
  const q = await loginPage(browser, width, (s) => { s['agriUserData.v1'].cfgFarmLimit = '20'; });
  await signIn(q, LOGINS.sahib);
  for (const name of ['Quba Bagi', 'QUBA BAĞI']) {
    await step(name, async () => {
      if (!(await menuRows(q))) { await farmBtn(q).click(); await wait(q, 400); }
      await q.locator('div.agri-row', { hasText: 'Yeni bağ yarat' }).first().click(); await wait(q, 400);
      await q.locator('input[placeholder="məs. Xaçmaz Bağı"]').fill(name);
      await wait(q, 300);
      show(`«${name}» form before save`, await dialog(q));
      await q.locator('button', { hasText: /^Bağı yarat$/ }).click(); await wait(q, 800);
      show(`«${name}» after save`, { open: Boolean(await dialog(q)), toasts: await toasts(q), label: await farmBtn(q).innerText() });
    });
  }
  await farmBtn(q).click(); await wait(q, 400);
  show('menu', await menuRows(q));
} finally {
  await browser.close();
}
