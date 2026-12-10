// LIC2a2 live run: profile «Lisenziya» tab (cells, buttons, payments list, pager, void) on the running mock app :5173.
// Usage: node scripts/parity/lic/lic2a2-live.mjs. Out: scripts/parity/lic/out/lic2a2-live.json + png (gitignored).
import { mkdirSync, writeFileSync } from 'node:fs';
import { APP, chromium, wait } from '../agv/sa/lib.mjs';

const outDir = new URL('./out/', import.meta.url);
mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch();
const r = {};

async function signIn(width, height) {
  const page = await (await browser.newContext({ viewport: { width, height } })).newPage();
  page.setDefaultTimeout(8000);
  await page.goto(APP + '/platform/login');
  await page.getByLabel('E-poçt').fill('admin@shoomla.az');
  await page.getByLabel('Şifrə').fill('demo1234');
  await page.getByRole('button', { name: /Daxil ol/ }).click();
  await wait(2000);
  return page;
}

async function openTab(page, orgId) {
  await page.goto(`${APP}/platform/customers/${orgId}`);
  await page.getByRole('tab', { name: 'Lisenziya' }).click();
  await wait(1500);
}

const cells = (page) =>
  page.evaluate(() => {
    const labels = ['Ödənilib (tarixə qədər)', 'Qalan', 'Son ödəniş', 'Sınaq bitir', 'Bağ istifadəsi'];
    const out = {};
    for (const div of document.querySelectorAll('div')) {
      const text = div.textContent?.trim();
      if (div.children.length === 0 && labels.includes(text) && div.nextElementSibling) {
        out[text] = { value: div.nextElementSibling.textContent, left: Math.round(div.getBoundingClientRect().left), top: Math.round(div.getBoundingClientRect().top) };
      }
    }
    return out;
  });

const listInfo = (page) =>
  page.evaluate(() => {
    const ul = document.querySelector('[data-testid="lic-payments"]');
    const rows = ul ? [...ul.querySelectorAll('li')] : [];
    const btn = (name) => [...document.querySelectorAll('button')].find((b) => b.textContent?.trim() === name);
    return {
      rows: rows.length,
      first: rows[0]?.textContent ?? null,
      voided: rows.find((li) => li.textContent?.includes('Ləğv edilib'))?.textContent ?? null,
      voidedHasButton: rows.find((li) => li.textContent?.includes('Ləğv edilib'))?.querySelector('button') !== null,
      voidedLineThrough: rows.find((li) => li.textContent?.includes('Ləğv edilib'))?.querySelector('.line-through') !== null,
      pager: [...document.querySelectorAll('span')].map((s) => s.textContent).find((t) => /^\d+–\d+ \/ \d+$/.test(t ?? '')) ?? null,
      recordBtn: btn('Ödəniş qeyd et') ? { h: btn('Ödəniş qeyd et').getBoundingClientRect().height, disabled: btn('Ödəniş qeyd et').disabled } : null,
      limitBtn: btn('Limiti dəyiş') ? { h: btn('Limiti dəyiş').getBoundingClientRect().height } : null,
      empty: document.body.textContent?.includes('Ödəniş qeydi yoxdur.') ?? false,
      overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    };
  });

try {
  for (const [w, h] of [[1280, 900], [390, 844]]) {
    const page = await signIn(w, h);
    const key = `w${w}`;
    r[key] = {};
    await openTab(page, 'org-1');
    r[key].org1 = { cells: await cells(page), list: await listInfo(page) };
    await page.screenshot({ path: new URL(`lic2a2-${w}-org1.png`, outDir).pathname.slice(1), fullPage: true });
    await page.getByRole('button', { name: /Növbəti/ }).click();
    await wait(1200);
    r[key].org1Page2 = await listInfo(page);
    await openTab(page, 'org-4');
    r[key].org4 = { cells: await cells(page) };
    await openTab(page, 'org-3');
    r[key].org3 = { cells: await cells(page), list: await listInfo(page) };

    if (w === 1280) {
      await openTab(page, 'org-2');
      r.void = { before: await cells(page) };
      await page.locator('[data-testid="lic-payments"] li').first().getByRole('button', { name: 'Ləğv et' }).click();
      const dialog = page.getByRole('dialog', { name: 'Ödənişi ləğv et' });
      r.void.text = await dialog.textContent();
      await dialog.getByRole('button', { name: 'Ləğv et' }).click();
      await wait(400);
      r.void.emptyReason = (await dialog.textContent()).includes('Səbəb məcburidir (ən azı 5 simvol).');
      await dialog.getByLabel(/Səbəb/).fill('x'.repeat(501));
      await dialog.getByRole('button', { name: 'Ləğv et' }).click();
      await wait(400);
      r.void.reason501 = (await dialog.textContent()).includes('Səbəb ən çox 500 simvol ola bilər.');
      await page.keyboard.press('Escape');
      await wait(400);
      r.void.escapeAsks = (await page.getByText('Yazdıqlarınız yadda saxlanmayıb').count()) > 0;
      await page.getByRole('button', { name: 'Formaya qayıt' }).click().catch(() => {});
      await dialog.getByLabel(/Səbəb/).fill('Bank köçürməni geri qaytardı');
      await dialog.getByRole('button', { name: 'Ləğv et' }).dblclick();
      await wait(1500);
      r.void.toast = (await page.getByText('Ödəniş ləğv edildi').count()) > 0;
      r.void.dialogClosed = (await page.getByRole('dialog').count()) === 0;
      r.void.after = { cells: await cells(page), list: await listInfo(page) };
      await page.screenshot({ path: new URL('lic2a2-1280-org2-voided.png', outDir).pathname.slice(1), fullPage: true });
    }
    await page.context().close();
  }
} catch (e) {
  r.error = String(e);
}
await browser.close();
writeFileSync(new URL('lic2a2-live.json', outDir), JSON.stringify(r, null, 2));
console.log(JSON.stringify(r, null, 1));
