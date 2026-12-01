// Gate BG5 round 1, checker D (T-24): «Bütün bağlar» and the other Owners on Materiallar › Tara: the active farm, what
// «Yeni tara qəbzi» / «Sayım» do (toast or form), the journal block text, the /v1 answers >= 400 with their URL.
// Usage: node scripts/parity/gates/bg5/D/D5-allfarms-app.mjs [width] > <scratchpad>/D5-<width>.txt
import { flush, open, pickFarm, show, wait } from '../lib.mjs';
import { launch } from '../lock.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await launch();
const toastsNow = (page) =>
  page.evaluate(() => [...document.querySelectorAll('[data-toast]')].map((x) => x.innerText.replace(/\s+/g, ' ').trim()));
try {
  for (const [email, farm] of [['teskilat', null], ['bos', null], ['sezon', null], ['sezon', 'Sezon Bağı'], ['yeni', null]]) {
    const { page, context, log } = await open(browser, { email: `${email}@shoomla.az`, path: '/materials', width });
    const bad = [];
    page.on('response', (r) => { if (r.url().includes('/v1/') && r.status() >= 400) bad.push(`${r.status()} ${r.request().method()} ${r.url().replace(/^https?:\/\/[^/]+/, '')}`); });
    const out = {};
    try {
      if (farm) await pickFarm(page, farm);
      out.switcher = (await page.getByRole('button', { name: /^(Bağ|Aktiv bağ)/ }).first().innerText().catch(() => '')).replace(/\s+/g, ' ');
      await page.getByRole('button', { name: 'Tara', exact: true }).click();
      await wait(page, 1600);
      out.sections = (await page.locator('main section, main h2, main h3').allInnerTexts()).map((x) => x.replace(/\s+/g, ' ').slice(0, 90)).slice(0, 12);
      out.alerts = (await page.locator('main [role=alert]').allInnerTexts()).map((x) => x.replace(/\s+/g, ' ').slice(0, 160));
      for (const name of ['Yeni tara qəbzi', 'Sayım']) {
        await page.getByRole('button', { name }).first().click();
        await wait(page, 1500);
        out[name] = { toasts: await toastsNow(page), dialogs: await page.locator('[role=dialog]').count(), dialogText: (await page.locator('[role=dialog]').count()) ? (await page.locator('[role=dialog]').last().innerText()).replace(/\s+/g, ' ').slice(0, 220) : null };
        if (out[name].dialogs) {
          await page.locator('[role=dialog]').last().getByRole('button', { name: 'İmtina' }).click().catch(() => page.keyboard.press('Escape'));
          await wait(page, 500);
        }
        await wait(page, 2500);
      }
    } catch (e) {
      out.failed = String(e).split('\n')[0];
    }
    show(`${email}${farm ? ` / ${farm}` : ''}`, out);
    show(`${email} >=400 urls`, [...new Set(bad)]);
    flush(email, log);
    await context.close();
  }
} finally {
  await browser.close();
}
