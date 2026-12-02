// Gate BG6 round 1, checker F: the roles the BW8j5 .. BW8j8 rows name (J5-19, J6-8, J6-18, J7-14, J8-17) on the app:
// Mühasib, Menecer, Baxış (and «Bütün bağlar» via teskilat@) on Maya (forecast inputs), Göndərmələr (GS-002 card
// buttons, reminder), Saxlama lotları («Yeni lot», card buttons), Məsrəf («Aylıq maaşlar», «Maaş hesabla»), Ziyan
// («Yeni», ×, «₼ dəyər»). Prints the reads each role sends and every /v1 answer >= 400.
// Usage: node scripts/parity/gates/bg6/F/F-roles-app.mjs [width] > <scratch>/F-roles-app-<width>.txt
import { launch } from '../lock.mjs';
import { dump, go, open, step, text, wait } from './h.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await launch();
try {
  for (const email of ['muhasib', 'menecer', 'baxis', 'teskilat', 'aqronom']) {
    const { page, log, context } = await open(browser, { email: `${email}@shoomla.az`, path: '/finance?tab=cost-price', width });
    await wait(page, 2200);
    console.log(`==== ${email} url ${page.url()}`);
    await step(page, `${email} Maya`, async () => {
      const main = await text(page.locator('main'), 400);
      console.log('maya head:', main.slice(0, 250));
      const fc = page.getByRole('button', { name: /^Proqnoz/ });
      if (await fc.count()) {
        await fc.first().click();
        await wait(page, 800);
      }
      const tons = page.getByRole('textbox', { name: /gözlənilən ton/ });
      console.log('forecast toggle', await fc.count(), 'inputs', await tons.count(), 'first disabled', (await tons.count()) ? await tons.first().isDisabled() : '-');
    });
    await step(page, `${email} Göndərmələr`, async () => {
      await go(page, '/finance?tab=shipments');
      await wait(page, 800);
      const b = page.getByRole('button', { name: 'GS-002 — partiya kartını aç' });
      console.log('GS-002 row', await b.count());
      if (await b.count()) {
        await b.click();
        await wait(page, 1600);
        const d = page.getByRole('dialog').first();
        console.log('card buttons', JSON.stringify(await d.getByRole('button').allInnerTexts()));
        const r = page.getByRole('spinbutton', { name: 'Xatırlatma (gün)' });
        console.log('reminder', await r.count(), (await r.count()) ? await r.isDisabled() : '-');
        await page.keyboard.press('Escape');
        await wait(page, 500);
      }
    });
    await step(page, `${email} lots`, async () => {
      await go(page, '/finance?tab=storage-lots');
      await wait(page, 800);
      console.log('Yeni lot', await page.getByRole('button', { name: 'Yeni lot' }).count());
      const b = page.getByRole('button', { name: 'LT-002 — lot kartını aç' });
      if (await b.count()) {
        await b.click();
        await wait(page, 1300);
        console.log('lot card buttons', JSON.stringify(await page.getByRole('dialog').first().getByRole('button').allInnerTexts()));
        await page.keyboard.press('Escape');
        await wait(page, 500);
      }
    });
    await step(page, `${email} Məsrəf`, async () => {
      await go(page, '/finance?tab=opex');
      await wait(page, 800);
      const h = page.getByRole('heading', { name: 'Aylıq maaşlar' });
      console.log('banner', (await h.count()) ? await text(h.locator('xpath=../../..'), 200) : 'NONE', 'Maaş hesabla', await page.getByRole('button', { name: 'Maaş hesabla' }).count());
    });
    await step(page, `${email} Ziyan`, async () => {
      await go(page, '/finance?tab=write-offs');
      await wait(page, 800);
      console.log('Yeni', await page.getByRole('button', { name: 'Yeni', exact: true }).count(), '×', await page.getByRole('button', { name: /— sil$/ }).count(), '₼ dəyər', await page.getByRole('button', { name: '₼ dəyər' }).count());
      console.log('ziyan head:', (await text(page.locator('main'), 500)).slice(0, 300));
    });
    dump(email, log);
    await context.close();
  }
} finally {
  await browser.close();
}
