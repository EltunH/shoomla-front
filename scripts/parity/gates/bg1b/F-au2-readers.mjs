// Gate BG1b round 1, checker F: registry-party-form-au2.md readers (F-12, F-13, «shared type widening»): the full party
// form «+ Yeni … əlavə et… (tam forma)» opened from Gəlir (customer), Məsrəf / Sərmayə (Tərəf), Alış (Təchizatçı), the
// Tara «alış» supplier and the land wizard landowner, saved with a same-type used name (case / İ-I only): the existing
// party lands in the caller's field; a new name lands too. Then a double click on «Əlavə et» in Registry and
// «Bütün bağlar» (no create). Each reader on a fresh page (fresh mock).
// Usage: node scripts/parity/gates/bg1b/F-au2-readers.mjs [width] [part 1|2] > out/F-au2-readers-<width>-<part>.txt
import { openApp } from '../../proto.mjs';
import { launchLocked } from './lock.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? '1';
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const wait = (p, ms = 500) => p.waitForTimeout(ms);
const step = async (tag, fn) => { try { await fn(); } catch (e) { show(`${tag} FAILED`, String(e).split('\n')[0]); } };
const toasts = (p) => p.evaluate(() => [...document.querySelectorAll('[data-toast]')].map((t) => t.innerText.trim().replace(/\s+/g, ' ')));
const dialogs = (p) => p.evaluate(() => [...document.querySelectorAll('[role=dialog]')].map((d) => d.querySelector('h2')?.innerText ?? d.innerText.slice(0, 30)));
const top = (p) => p.locator('[role=dialog]').last();

async function page(path) {
  const p = await openApp(browser, path, width);
  p.on('crash', () => console.log('CRASH event'));
  p.posts = [];
  p.on('request', (r) => { const u = new URL(r.url()); if (u.pathname === '/v1/parties' && r.method() === 'POST') p.posts.push(r.postData()?.slice(0, 80)); });
  await wait(p, 900);
  return p;
}

/** Open the picker's list, press its full-form row, save `typed` in the party form, report the picker value. */
async function fullForm(p, tag, drawer, picker, rowLabel, typed) {
  await picker.click();
  await wait(p, 300);
  await p.getByRole('button', { name: rowLabel }).last().click();
  await wait(p, 700);
  show(`${tag} form`, await dialogs(p));
  await top(p).getByLabel(/^Ad/).fill(typed);
  await wait(p, 500);
  await top(p).getByRole('button', { name: 'Əlavə et' }).click();
  await wait(p, 1300);
  show(`${tag} «${typed}»`, { toasts: await toasts(p), dialogs: await dialogs(p), picker: await picker.inputValue(), posts: p.posts.length });
}

const browser = await launchLocked();
try {
  if (part === '1') {
    await step('I Gəlir', async () => {
      const p = await page('/finance?tab=income');
      await p.getByRole('button', { name: 'Yeni gəlir' }).first().click();
      const d = p.getByRole('dialog', { name: 'Yeni gəlir' });
      await d.waitFor();
      const picker = d.getByRole('combobox', { name: /^Müştəri/ });
      await fullForm(p, 'I', d, picker, '+ Yeni müştəri əlavə et… (tam forma)', 'BAKI MARKETLƏRI ASC');
      await fullForm(p, 'I2', d, picker, '+ Yeni müştəri əlavə et… (tam forma)', 'F Yeni Alıcı');
      await p.context().close();
    });
    await step('E Məsrəf', async () => {
      const p = await page('/finance?tab=opex');
      await p.getByRole('button', { name: 'Yeni məsrəf' }).first().click();
      const d = p.getByRole('dialog', { name: 'Yeni məsrəf' });
      await d.waitFor();
      const picker = d.getByRole('combobox', { name: /^Tərəf/ });
      await fullForm(p, 'E', d, picker, '+ Yeni təchizatçı əlavə et… (tam forma)', 'agrokimya mmc');
      await p.context().close();
    });
    await step('C Sərmayə', async () => {
      const p = await page('/finance?tab=capex');
      await p.getByRole('button', { name: 'Sərmayə əlavə et' }).first().click();
      await wait(p, 800);
      const d = p.getByRole('dialog').last();
      const picker = d.getByRole('combobox', { name: /^Tərəf/ });
      await fullForm(p, 'C', d, picker, '+ Yeni təchizatçı əlavə et… (tam forma)', 'YARA AZERBAIJAN');
      await p.context().close();
    });
    await step('P Alış', async () => {
      const p = await page('/materials');
      await p.getByRole('button', { name: 'Alış', exact: true }).first().click();
      const d = p.getByRole('dialog', { name: 'Yeni anbar elementi' });
      await d.waitFor();
      const picker = d.getByRole('combobox', { name: /^Təchizatçı/ });
      await fullForm(p, 'P', d, picker, '+ Yeni təchizatçı əlavə et… (tam forma)', 'BOX PAK MMC');
      await p.context().close();
    });
  } else {
    await step('T Tara alış', async () => {
      const p = await page('/materials');
      await p.getByRole('button', { name: 'Tara', exact: true }).click();
      await wait(p, 800);
      await p.getByRole('button', { name: 'Yeni tara qəbzi' }).click();
      await wait(p, 800);
      const receipt = p.getByRole('dialog', { name: 'Tara qəbzi' });
      await receipt.getByRole('combobox', { name: 'Qəbz növü' }).selectOption('alis');
      await wait(p, 500);
      const picker = receipt.getByRole('combobox', { name: /^Təchizatçı/ }).first();
      await fullForm(p, 'T', receipt, picker, /Yeni təchizatçı əlavə et/, 'box pak mmc');
      await p.context().close();
    });
    await step('W land wizard landowner', async () => {
      const p = await page('/orchards');
      await p.locator('main').getByRole('button', { name: /əlavə et$/ }).first().click();
      await wait(p, 900);
      const wizard = p.locator('[role=dialog]').first();
      const select = wizard.locator('select').filter({ has: p.locator('option[value="LEASE"]') }).first();
      await select.selectOption('LEASE');
      await wait(p, 500);
      const owner = wizard.locator('select').filter({ has: p.locator('option', { hasText: 'Yeni torpaq sahibi' }) }).first();
      await owner.selectOption({ label: await owner.locator('option', { hasText: 'Yeni torpaq sahibi' }).first().innerText() });
      await wait(p, 700);
      await top(p).getByLabel(/^Ad/).fill('QUBA BƏLƏDIYYƏSI');
      await top(p).getByRole('button', { name: 'Əlavə et' }).click();
      await wait(p, 1200);
      show('W after save', { toasts: await toasts(p), dialogs: await dialogs(p), owner: await owner.evaluate((s) => s.options[s.selectedIndex]?.text), posts: p.posts.length });
      await p.context().close();
    });
    await step('N double click', async () => {
      const p = await page('/registry/customers');
      const before = await p.locator('main ul > li, main table tbody tr').filter({ visible: true }).count();
      await p.locator('main').getByRole('button', { name: 'Yeni müştəri' }).click();
      await wait(p, 600);
      await top(p).getByLabel(/^Ad/).fill('AU Yoxlama G');
      await wait(p, 600);
      await top(p).getByRole('button', { name: 'Əlavə et' }).dblclick();
      await wait(p, 1500);
      show('N', { posts: p.posts, rows: `${before} -> ${await p.locator('main ul > li, main table tbody tr').filter({ visible: true }).count()}`, dialogs: await dialogs(p), toasts: await toasts(p) });
      await p.context().close();
    });
    await step('A all farms', async () => {
      for (const email of ['sahib@shoomla.az', 'teskilat@shoomla.az']) {
        const p = await openApp(browser, '/registry/customers', width, 900, email);
        await wait(p, 800);
        await p.locator('header button[aria-label^="Bağ seçimi"]').first().click();
        await wait(p, 300);
        await p.getByRole('menuitemradio', { name: /^Bütün bağlar/ }).click();
        await wait(p, 1200);
        show(`A ${email} buttons`, (await p.locator('main button:visible').allInnerTexts()).filter(Boolean).slice(0, 8));
        show(`A ${email} head`, (await p.locator('main').innerText()).split('\n').slice(0, 4));
        await p.context().close();
      }
    });
  }
} finally {
  await browser.close();
}
