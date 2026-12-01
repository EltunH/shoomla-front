// Gate BG1b round 1, checker F: OA13 extra rows on the app, the prototype rules OA13 does not list: an in-file repeat
// (P:9487 «faylda təkrar ad») with no other error, and an invalid customer «Növ» (P:9491). Customers, Sahib, az.
// Usage: node scripts/parity/gates/bg1b/F-oa13-extra.mjs [width] > scripts/parity/gates/bg1b/out/F-oa13-extra-<width>.txt
import { openApp } from '../../proto.mjs';
import { launchLocked } from './lock.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const HEAD = 'Ad;Növ;Telefon;Ünvan;VÖEN;Qeyd';
const browser = await launchLocked();
try {
  for (const [tag, text] of [['repeat only', [HEAD, 'F13 Bir;;', 'F13 Bir;;', 'f13 bir;;'].join('\n')], ['Növ invalid', [HEAD, 'Növ Səhv;Şirkət;', 'F13 İki;;'].join('\n')]]) {
    const page = await openApp(browser, '/registry/customers', width);
    await page.getByRole('button', { name: 'İmport' }).first().click();
    const dialog = page.getByRole('dialog');
    await dialog.waitFor();
    await dialog.getByRole('textbox').fill(text);
    await page.waitForTimeout(2500);
    const preview = await dialog.evaluate((root) => {
      const list = root.querySelector('ul, ol');
      return {
        counts: [...root.querySelectorAll('*')].map((el) => el.textContent).find((v) => /^\d+ yeni · /.test(v ?? '')) ?? null,
        items: list ? [...list.querySelectorAll('li')].map((li) => [...li.children].map((c) => c.textContent).join(' ').slice(0, 170)) : [],
      };
    });
    show(`${tag} counts`, preview.counts);
    for (const item of preview.items) console.log(`  ${item}`);
    show(`${tag} save`, await dialog.getByRole('button', { name: /^Yaz — / }).textContent());
    await page.context().close();
  }
} finally {
  await browser.close();
}
