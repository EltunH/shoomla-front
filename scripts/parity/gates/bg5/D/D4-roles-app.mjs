// Gate BG5 round 1, checker D: roles on the tara receipt / count and the sale tara line. Per user: Materiallar › Tara
// write buttons, the receipt form's deposit field and money switch per kind (writers), Maliyyə «Yeni gəlir» and its
// «Qayıtmır» line; the Sahib in English (S7-12).
// Usage: node scripts/parity/gates/bg5/D/D4-roles-app.mjs [width] > <scratchpad>/D4-<width>.txt
import { flush, go, open, show, wait } from '../lib.mjs';
import { launch } from '../lock.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await launch();
const PARTY = 'Bakı Marketləri ASC';
try {
  for (const email of ['menecer', 'muhasib', 'operator', 'baxis', 'aqronom', 'teskilat', 'bos', 'sezon', 'yeni']) {
    const { page, context, log } = await open(browser, { email: `${email}@shoomla.az`, path: '/materials', width });
    const out = { url: new URL(page.url()).pathname };
    try {
      const taraTab = page.getByRole('button', { name: 'Tara', exact: true });
      out.taraTab = await taraTab.count();
      if (out.taraTab) {
        await taraTab.click();
        await wait(page, 1300);
        out.receiptBtn = await page.getByRole('button', { name: 'Yeni tara qəbzi' }).count();
        out.receiptBtnDisabled = out.receiptBtn ? await page.getByRole('button', { name: 'Yeni tara qəbzi' }).first().isDisabled() : null;
        out.countBtn = await page.getByRole('button', { name: 'Sayım' }).count();
        out.mainText = (await page.locator('main').innerText()).replace(/\s+/g, ' ').slice(0, 160);
        if (out.receiptBtn && !out.receiptBtnDisabled) {
          await page.getByRole('button', { name: 'Yeni tara qəbzi' }).first().click();
          const f = page.getByRole('dialog', { name: 'Tara qəbzi' });
          await wait(page, 1500);
          out.formText = (await f.innerText()).replace(/\s+/g, ' ').slice(0, 200);
          const kinds = f.getByRole('combobox', { name: 'Qəbz növü' });
          if (await kinds.count()) {
            out.kinds = {};
            for (const k of ['gonder', 'satis', 'qayit', 'qaldi', 'alis']) {
              await kinds.selectOption(k);
              await wait(page, 900);
              await f.getByRole('spinbutton', { name: /^Say/ }).fill('1');
              if (k === 'qayit' || k === 'qaldi') {
                const from = f.getByRole('combobox', { name: /^Haradan/ });
                if (await from.count()) {
                  await from.click();
                  await wait(page, 300);
                  const opt = page.getByRole('option', { name: PARTY, exact: true });
                  if (await opt.count()) await opt.first().click();
                  else await page.keyboard.press('Escape');
                }
              }
              await wait(page, 1100);
              out.kinds[k] = {
                deposit: await f.getByRole('spinbutton', { name: /^Depozit/ }).count(),
                switches: await f.getByRole('switch').count(),
                labels: (await f.locator('label').allInnerTexts()).filter((l) => /Depozit|Pul qeydi|SATILIB|Cəm/.test(l)).map((l) => l.slice(0, 40)),
              };
            }
          }
          await f.getByRole('button', { name: 'İmtina' }).click();
          await wait(page, 400);
        }
      }
      await go(page, '/finance');
      await wait(page, 800);
      out.financeUrl = new URL(page.url()).pathname;
      out.newIncome = await page.getByRole('button', { name: 'Yeni gəlir' }).count();
      if (out.newIncome && email === 'muhasib') {
        await page.getByRole('button', { name: 'Yeni gəlir' }).first().click();
        const d = page.getByRole('dialog', { name: 'Yeni gəlir' });
        await d.waitFor();
        await wait(page, 900);
        await d.getByRole('switch').click();
        await wait(page, 900);
        await d.getByRole('button', { name: 'Qayıtmır' }).first().click();
        await d.getByRole('spinbutton', { name: 'Say' }).first().fill('3');
        await wait(page, 1400);
        out.residual = await d.evaluate((x) => [...x.querySelector('[role=switch]').parentElement.querySelectorAll('p')].map((p) => p.textContent.replace(/[  ]/g, ' ')).filter((t) => t.startsWith('Qalıq') || t.startsWith('Kataloq')));
      }
    } catch (e) {
      out.failed = String(e).split('\n')[0];
    }
    show(email, out);
    flush(email, log);
    await context.close();
  }
  // S7-12: the Sahib in English.
  const { page, context, log } = await open(browser, { email: 'sahib@shoomla.az', path: '/finance', width });
  await page.evaluate(() => localStorage.setItem('shoomla.language', JSON.stringify({ state: { language: 'en' }, version: 1 })));
  await page.reload();
  await page.waitForLoadState('networkidle');
  await wait(page, 1200);
  try {
    await page.getByRole('button', { name: 'New income' }).first().click();
    const d = page.getByRole('dialog', { name: 'New income' });
    await d.waitFor();
    await wait(page, 900);
    await d.getByRole('switch').click();
    await wait(page, 900);
    await d.getByRole('button', { name: 'Does not return' }).first().click();
    await d.getByRole('spinbutton', { name: 'Count' }).first().fill('3');
    await wait(page, 1400);
    show('en lines', await d.evaluate((x) => [...x.querySelector('[role=switch]').parentElement.querySelectorAll('p')].map((p) => p.textContent.replace(/[  ]/g, ' '))));
  } catch (e) {
    show('en FAILED', String(e).split('\n')[0]);
  }
  flush('en', log);
  await context.close();
} finally {
  await browser.close();
}
