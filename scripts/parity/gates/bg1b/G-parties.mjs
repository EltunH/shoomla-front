// Gate BG1b checker G, inventory bw8c-parties-employees.md BW8c1 (C1-1 .. C1-19): the three party tabs as the Sahib,
// with every parties request checked against api/openapi.json (G-h.mjs `wire`). Usage:
// timeout 280 node scripts/parity/gates/bg1b/G-parties.mjs [width] > scripts/parity/gates/bg1b/out/G-parties-<width>.txt
import { openApp } from '../../proto.mjs';
import { launchLocked } from './lock.mjs';
import { dialogLines, errors, go, listTexts, overflow, show, step, toasts, wait, wire } from './G-h.mjs';

const width = Number(process.argv[2] ?? 1280);
const phone = width < 820;
const browser = await launchLocked();
try {
  const page = await openApp(browser, '/registry/customers', width, 900, 'sahib@shoomla.az');
  const log = wire(page);
  await page.reload();
  await page.waitForLoadState('networkidle');
  await wait(page, 900);
  console.log(`== width ${width} ==`);
  const rows = await listTexts(page, phone);
  show('C1-1/C1-4 customers', rows);
  const names = rows.map((r) => r.split(/ \| | · /)[0]);
  show('C1-4 sorted by name (az)', names.join('|') === names.toSorted((a, b) => a.localeCompare(b, 'az')).join('|'));
  show('overflow customers', await overflow(page));
  show('C1-1 reqs', log.req.splice(0));

  const search = page.getByRole('searchbox', { name: 'Siyahıda axtar' });
  await step(page, 'C1-3 search', async () => {
    await search.fill('B');
    await wait(page, 900);
    show('«B» rows', (await listTexts(page, phone)).length);
    show('«B» reqs', log.req.splice(0));
    await search.fill('Ba');
    await wait(page, 900);
    show('«Ba» rows', await listTexts(page, phone));
    show('«Ba» reqs', log.req.splice(0));
    await search.fill('012 345');
    await wait(page, 900);
    show('phone «012 345» rows (backend q = names only)', await listTexts(page, phone));
    show('phone reqs', log.req.splice(0));
    await search.fill('');
    await wait(page, 900);
    log.req.splice(0);
  });

  const newCustomer = async () => {
    await page.getByRole('button', { name: 'Yeni müştəri' }).first().click();
    await wait(page, 800);
    return page.getByRole('dialog', { name: 'Yeni müştəri' });
  };
  await step(page, 'C1-7 / C1-6 new customer, double click', async () => {
    const d = await newCustomer();
    show('empty save disabled', await d.getByRole('button', { name: 'Əlavə et' }).isDisabled());
    await d.getByLabel(/^Ad/).fill('Gate G MMC');
    await d.getByLabel(/^Ünvan/).fill('y'.repeat(201));
    show('save disabled with 201 address', await d.getByRole('button', { name: 'Əlavə et' }).isDisabled());
    await d.getByRole('button', { name: 'Əlavə et' }).click({ timeout: 3000 }).catch(() => show('save click', 'blocked'));
    await wait(page, 500);
    show('C1-7 address 201 errors', await errors(d));
    show('C1-7 dialog text', (await d.innerText()).split('\n').filter((l) => /200|simvol/.test(l)));
    show('C1-7 reqs (none expected)', log.req.filter((r) => r.startsWith('POST')));
    await d.getByLabel(/^Ünvan/).fill('Quba, Gate küçəsi');
    show('overflow form', await overflow(page));
    await d.getByRole('button', { name: 'Əlavə et' }).dblclick();
    await wait(page, 1500);
    show('C1-6 toasts', await toasts(page));
    show('C1-6 POSTs', log.req.filter((r) => r.startsWith('POST')));
    log.req.splice(0);
  });

  await step(page, 'C1-8 same name as supplier', async () => {
    await go(page, '/registry/suppliers');
    log.req.splice(0);
    await page.getByRole('button', { name: 'Yeni təchizatçı' }).first().click();
    await wait(page, 800);
    const d = page.getByRole('dialog', { name: 'Yeni təchizatçı' });
    await d.getByLabel(/^Ad/).fill('Gate G MMC');
    await wait(page, 1200);
    show('C1-18 hint', await d.getByRole('status').allInnerTexts().catch(() => []));
    await d.getByRole('button', { name: 'Əlavə et' }).click();
    await wait(page, 1200);
    show('C1-8 dialog', (await d.innerText()).split('\n').filter(Boolean).slice(0, 14));
    show('C1-8 all dialogs', await page.evaluate(() => [...document.querySelectorAll('[role=dialog],[role=alertdialog]')].map((x) => x.innerText.replace(/\n+/g, ' / ').slice(0, 400))));
    show('C1-8 alerts', await page.evaluate(() => [...document.querySelectorAll('[role=alert],[role=status],[aria-live]')].map((x) => x.innerText.trim()).filter(Boolean)));
    show('C1-8 toasts', await toasts(page));
    show('C1-8 errors', await errors(d));
    show('C1-8 reqs', log.req.splice(0));
    await page.keyboard.press('Escape');
    await wait(page, 600);
    show('dialog closed by Escape', (await page.getByRole('dialog').count()) === 0);
  });

  await step(page, 'C1-17 export suppliers', async () => {
    await page.getByRole('button', { name: /İxrac/ }).first().click();
    await wait(page, 1500);
    show('C1-17 toasts', await toasts(page));
    show('C1-17 reqs', log.req.splice(0));
  });

  await step(page, 'C1-9 edit phone, C1-10 switch off', async () => {
    await go(page, '/registry/customers');
    log.req.splice(0);
    const card = page.locator('li').filter({ has: page.getByText('Gate G MMC', { exact: true }) }).first();
    if (phone && (await card.count())) await card.getByRole('button', { name: 'Redaktə' }).click();
    else await page.getByRole('button', { name: 'Redaktə et: Gate G MMC' }).click();
    await wait(page, 800);
    const d = page.getByRole('dialog').last();
    await d.getByLabel(/^Telefon/).fill('+994 50 123 45 67');
    await d.getByRole('button', { name: 'Yadda saxla' }).click();
    await wait(page, 1200);
    show('C1-9 toasts', await toasts(page));
    await page.getByRole('switch', { name: 'Gate G MMC — aktivlik' }).click();
    await wait(page, 600);
    await page.getByRole('dialog').last().getByRole('button', { name: 'Deaktiv et' }).click();
    await wait(page, 1200);
    show('C1-10 toasts', await toasts(page));
    show('C1-9/10 reqs', log.req.splice(0));
  });

  const openDetail = async (name) => {
    const table = page.getByRole('table');
    if (await table.count()) await table.getByRole('button', { name, exact: true }).click();
    else await page.locator('li').getByText(name, { exact: true }).first().click();
    await wait(page, 1000);
  };
  await step(page, 'C1-11/12 detail Bakı', async () => {
    await openDetail('Bakı Marketləri ASC');
    show('detail', await dialogLines(page));
    show('overflow detail', await overflow(page));
    show('detail reqs', log.req.splice(0));
    await page.keyboard.press('Escape');
    await wait(page, 500);
  });
  await step(page, 'C1-15 delete Bakı (balance)', async () => {
    await openDetail('Bakı Marketləri ASC');
    await page.getByRole('dialog').last().getByRole('button', { name: 'Sil' }).click();
    await wait(page, 1000);
    const d = page.getByRole('dialog', { name: 'Silinsin?' });
    show('Bakı delete', (await d.innerText()).split('\n').filter(Boolean));
    show('Sil disabled', await d.getByRole('button', { name: 'Sil' }).isDisabled());
    await d.getByRole('button', { name: 'Ləğv et' }).click();
    await wait(page, 500);
    await page.keyboard.press('Escape');
    await wait(page, 500);
    log.req.splice(0);
  });
  await step(page, 'C1-14 delete Gate G MMC, double click', async () => {
    await openDetail('Gate G MMC');
    await page.getByRole('dialog').last().getByRole('button', { name: 'Sil' }).click();
    await wait(page, 1000);
    const d = page.getByRole('dialog', { name: 'Silinsin?' });
    show('Gate delete', (await d.innerText()).split('\n').filter(Boolean));
    await d.getByRole('button', { name: 'Sil' }).dblclick();
    await wait(page, 1500);
    show('C1-14 toasts', await toasts(page));
    show('C1-14 reqs', log.req.splice(0));
    show('customers after', (await listTexts(page, phone)).some((r) => r.includes('Gate G MMC')));
  });

  await step(page, 'landowners', async () => {
    await go(page, '/registry/landowners');
    show('landowners', await listTexts(page, phone));
    show('overflow landowners', await overflow(page));
    show('landowner reqs', log.req.splice(0));
  });

  await step(page, 'C1-5 Bütün bağlar', async () => {
    await page.getByRole('button', { name: /Bağı|Bağ|bağlar/ }).first().click();
    await wait(page, 500);
    await page.getByText('Bütün bağlar', { exact: true }).last().click();
    await wait(page, 1500);
    await go(page, '/registry/customers');
    show('all-farms customers', await listTexts(page, phone, 4));
    show('all-farms write buttons', await page.getByRole('button', { name: /Yeni müştəri|Redaktə|İmport/ }).count());
    show('all-farms switches', await page.getByRole('switch').count());
    show('all-farms reqs', log.req.splice(0));
  });

  show('VIOLATIONS', log.viol);
  show('problems', log.bad);
} finally {
  await browser.close();
}
