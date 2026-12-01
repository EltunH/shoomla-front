// Gate BG1b checker G, inventory bw8c-parties-employees.md BW8c3 / BW8c4 (C3-1 .. C3-17, C4-1 .. C4-15): «İşçilər»
// and the «Kassa icazəsi» dialog (staff and users) as the Sahib, every request checked against api/openapi.json.
// Usage: timeout 900 node scripts/parity/gates/bg1b/G-staff.mjs [width] > scripts/parity/gates/bg1b/out/G-staff-<width>.txt
import { openApp } from '../../proto.mjs';
import { launchLocked } from './lock.mjs';
import { dialogLines, errors, go, listTexts, overflow, show, step, toasts, wait, wire } from './G-h.mjs';

const width = Number(process.argv[2] ?? 1280);
const phone = width < 820;
const browser = await launchLocked();
const t0 = Date.now();
try {
  const page = await openApp(browser, '/registry/staff', width, 900, 'sahib@shoomla.az');
  const log = wire(page);
  await page.reload();
  await page.waitForLoadState('networkidle');
  await wait(page, 900);
  console.log(`== width ${width} ==`);
  show('C3-1 staff', await listTexts(page, phone, 6));
  show('overflow staff', await overflow(page));
  show('C3-1 reqs', log.req.splice(0));

  const openDetail = async (name) => {
    const table = page.getByRole('table');
    if (await table.count()) await table.getByRole('button', { name, exact: true }).click();
    else await page.locator('li').getByText(name, { exact: true }).first().click();
    await wait(page, 900);
  };
  await step(page, 'C3-10 detail Elşən', async () => {
    await openDetail('Elşən Quliyev');
    show('detail', await dialogLines(page));
    show('overflow detail', await overflow(page));
    await page.keyboard.press('Escape');
    await wait(page, 500);
  });

  const newStaff = async () => {
    await page.getByRole('button', { name: 'Yeni işçi' }).first().click();
    await wait(page, 800);
    return page.getByRole('dialog', { name: 'Yeni işçi' });
  };
  await step(page, 'C3-4 new monthly, empty save, double click', async () => {
    const d = await newStaff();
    show('empty save disabled', await d.getByRole('button', { name: 'Əlavə et' }).isDisabled());
    await d.getByLabel(/^Ad\b/).fill('Gateqə');
    await d.getByLabel(/^Aylıq maaş/).fill('0');
    await d.getByLabel(/^Ödəniş günləri/).fill('5');
    show('salary 0 save disabled', await d.getByRole('button', { name: 'Əlavə et' }).isDisabled());
    await d.getByRole('button', { name: 'Əlavə et' }).click({ timeout: 3000 }).catch(() => show('salary 0 click', 'blocked'));
    await wait(page, 500);
    show('salary 0 errors', await errors(d));
    show('salary 0 writes', log.req.filter((r) => r.startsWith('POST')));
    await d.getByLabel(/^Aylıq maaş/).fill('750');
    await d.getByRole('button', { name: 'Əlavə et' }).dblclick();
    await wait(page, 1500);
    show('C3-4 toasts', await toasts(page));
    show('C3-4 writes', log.req.filter((r) => !r.startsWith('GET')));
    log.req.splice(0);
  });
  await step(page, 'C3-5 daily driver', async () => {
    const d = await newStaff();
    await d.getByLabel(/^Növ/).selectOption('DRIVER');
    await wait(page, 300);
    show('driver form labels', await d.evaluate((el) => [...el.querySelectorAll('label')].map((l) => l.textContent.trim()).filter(Boolean)));
    await d.getByLabel(/^Ad\b/).fill('Gatesürücü');
    await d.getByLabel(/^Günəmuzd/).fill('40');
    await d.getByRole('button', { name: 'Əlavə et' }).click();
    await wait(page, 1300);
    show('C3-5 toasts', await toasts(page));
    show('C3-5 writes', log.req.filter((r) => !r.startsWith('GET')));
    log.req.splice(0);
  });
  await step(page, 'C3-7 edit position', async () => {
    const card = page.locator('li').filter({ has: page.getByText('Elşən Quliyev', { exact: true }) }).first();
    if (phone && (await card.count())) await card.getByRole('button', { name: 'Redaktə' }).click();
    else await page.getByRole('button', { name: 'Redaktə et: Elşən Quliyev' }).click();
    await wait(page, 800);
    const d = page.getByRole('dialog', { name: 'Redaktə — işçi' });
    await d.getByLabel(/^Vəzifə/).fill('Gate briqadir');
    await d.getByRole('button', { name: 'Yadda saxla' }).click();
    await wait(page, 1200);
    show('C3-7 toasts', await toasts(page));
    show('C3-7 writes', log.req.filter((r) => !r.startsWith('GET')));
    log.req.splice(0);
  });

  const kassaOf = async (name) => {
    const holder = page
      .locator(phone ? 'li, tr' : 'tr')
      .filter({ hasText: name, has: page.getByRole('button', { name: /^Kassa icazəsi/ }) })
      .last();
    await holder.getByRole('button', { name: /^Kassa icazəsi/ }).click();
    await wait(page, 1200);
    return page.getByRole('dialog', { name: 'Kassa icazəsi' });
  };
  const switches = (d) =>
    d.evaluate((el) =>
      [...el.querySelectorAll('[role=group]')].map(
        (g) => `${g.getAttribute('aria-label')}: ${[...g.querySelectorAll('[role=switch]')].map((s) => `${s.getAttribute('aria-label')}=${s.getAttribute('aria-checked')}${s.disabled ? '(off)' : ''}`).join(', ')}`,
      ),
    );
  const kassaTexts = () =>
    page.evaluate(() => [...document.querySelectorAll('button[title^="Kassa icazəsi"]')].map((b) => b.textContent.trim()));
  show('C4-1 kassa summaries', await kassaTexts());

  await step(page, 'C4-3 / C4-10 Gateqə «Pul verir» double click', async () => {
    const d = await kassaOf('Gateqə');
    show('before', await switches(d));
    show('overflow kassa', await overflow(page));
    await d.getByRole('switch', { name: 'Pul verir' }).dblclick();
    await wait(page, 1500);
    show('C4-3 toasts', await toasts(page));
    show('after', await switches(d));
    show('C4-3 PUTs', log.req.filter((r) => r.startsWith('PUT')));
    log.req.splice(0);
    await d.getByRole('switch', { name: 'Pul qəbul edir' }).click();
    await wait(page, 1300);
    show('C4-3b receive on', await switches(d));
    await d.getByRole('switch', { name: 'Pul verir' }).click();
    await wait(page, 700);
    const ask = page.getByRole('dialog').last();
    show('C4-4 ask', (await ask.innerText()).split('\n').filter(Boolean));
    await page.keyboard.press('Escape');
    await wait(page, 500);
    show('C4-4 after Escape', await switches(d));
    await d.getByRole('switch', { name: 'Pul verir' }).click();
    await wait(page, 700);
    await page.getByRole('dialog').last().getByRole('button', { name: 'İcazəni al' }).click();
    await wait(page, 1300);
    show('C4-4 after confirm', await switches(d));
    show('C4-4 PUTs', log.req.filter((r) => r.startsWith('PUT')));
    log.req.splice(0);
    await d.getByRole('button', { name: 'Bağla' }).click();
    await wait(page, 600);
    show('summaries after', await kassaTexts());
  });

  await step(page, 'C3-8 switch Gateqə off then kassa', async () => {
    await page.getByRole('switch', { name: /Gateqə/ }).click();
    await wait(page, 600);
    const d = page.getByRole('dialog').last();
    show('off dialog', (await d.innerText()).split('\n').filter(Boolean));
    await d.getByRole('button', { name: 'Deaktiv et' }).click();
    await wait(page, 1300);
    show('C3-8 toasts', await toasts(page));
    show('C3-8 writes', log.req.filter((r) => !r.startsWith('GET')));
    log.req.splice(0);
    show('summaries after off', await kassaTexts());
    const k = await kassaOf('Gateqə');
    show('C3-8 kassa of inactive', await switches(k));
    await k.getByRole('switch', { name: 'Pul verir' }).click();
    await wait(page, 1300);
    show('C4-5 toasts', await toasts(page));
    await k.getByRole('button', { name: 'Bağla' }).click();
    await wait(page, 500);
  });
  await step(page, 'C3-9 back on', async () => {
    await page.getByRole('switch', { name: /Gateqə/ }).click();
    await wait(page, 1300);
    show('C3-9 writes', log.req.filter((r) => !r.startsWith('GET')));
    log.req.splice(0);
  });
  await step(page, 'C3-12 delete Gatesürücü', async () => {
    await openDetail('Gatesürücü');
    await page.getByRole('dialog').last().getByRole('button', { name: 'Sil' }).click();
    await wait(page, 1000);
    const d = page.getByRole('dialog').last();
    show('delete dialog', (await d.innerText()).split('\n').filter(Boolean));
    await d.getByRole('button', { name: 'Sil' }).dblclick();
    await wait(page, 1500);
    show('C3-12 toasts', await toasts(page));
    show('C3-12 reqs', log.req.filter((r) => !r.startsWith('GET') || r.includes('impact')));
    log.req.splice(0);
  });

  await step(page, 'C4-6 / C4-7 / C4-8 users', async () => {
    await go(page, '/registry/users');
    await wait(page, 600);
    show('users kassa', await kassaTexts());
    show('overflow users', await overflow(page));
    log.req.splice(0);
    const d = await kassaOf('Rəşad Hüseynov');
    show('Rəşad before', await switches(d));
    show('C4-6 reqs', log.req.splice(0));
    await d.getByRole('switch', { name: 'Pul qəbul edir' }).first().click();
    await wait(page, 1300);
    show('C4-7 toasts', await toasts(page));
    show('Rəşad after', await switches(d));
    show('C4-7 reqs', log.req.splice(0));
    await d.getByRole('button', { name: 'Bağla' }).click();
    await wait(page, 600);
  });

  await step(page, 'C4-2 cash op receiver list after grants', async () => {
    await go(page, '/finance?tab=cash');
    await page.getByRole('button', { name: 'Kassa əməliyyatı' }).first().click();
    await wait(page, 1500);
    const d = page.getByRole('dialog').last();
    await d.getByLabel(/^Əməliyyat növü|^Növ/).first().selectOption('CASH_OUT').catch((e) => show('CASH_OUT', String(e).slice(0, 80)));
    await wait(page, 600);
    await d.getByLabel(/^Ödəyən/).first().click();
    await wait(page, 500);
    show('cash-op payer options', await page.getByRole('option').allInnerTexts());
    await page.keyboard.press('Escape');
    await d.getByLabel(/^Əməliyyat növü|^Növ/).first().selectOption('CASH_IN');
    await wait(page, 500);
    await d.getByLabel(/^Qəbul edən/).first().click();
    await wait(page, 500);
    show('cash-op receiver options', await page.getByRole('option').allInnerTexts());
    await page.keyboard.press('Escape');
    await wait(page, 300);
    await page.keyboard.press('Escape');
    await wait(page, 500);
  });

  show('VIOLATIONS', log.viol);
  show('problems', log.bad);
  show('seconds', Math.round((Date.now() - t0) / 1000));
} finally {
  await browser.close();
}
