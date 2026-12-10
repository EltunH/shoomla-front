// LIC2a3 live run: «Ödəniş qeyd et» dialog, farm limit dialog, head «Lisenziya» button (Q746 a), head meta line (A-23)
// on the running mock app :5173. Usage: node scripts/parity/lic/lic2a3-live.mjs.
// Out: scripts/parity/lic/out/lic2a3-live.json + png (gitignored).
import { mkdirSync, writeFileSync } from 'node:fs';
import { APP, chromium, wait } from '../agv/sa/lib.mjs';

const outDir = new URL('./out/', import.meta.url);
mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch();
const r = {};

function day(offset = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

async function signIn(width, height) {
  const page = await (await browser.newContext({ viewport: { width, height } })).newPage();
  page.setDefaultTimeout(8000);
  page.sent = [];
  page.on('request', (req) => {
    if (/\/(payments|farm-limit)$/.test(new URL(req.url()).pathname) && req.method() !== 'GET') {
      page.sent.push({ method: req.method(), body: req.postDataJSON() });
    }
  });
  await page.goto(APP + '/platform/login');
  await page.getByLabel('E-poçt').fill('admin@shoomla.az');
  await page.getByLabel('Şifrə').fill('demo1234');
  await page.getByRole('button', { name: /Daxil ol/ }).click();
  await wait(2000);
  return page;
}

async function profile(page, orgId) {
  await page.goto(`${APP}/platform/customers/${orgId}`);
  await page.getByRole('tablist').waitFor();
  await wait(800);
}

const meta = (page) =>
  page.evaluate(() => [...document.querySelectorAll('p')].map((p) => p.textContent).find((t) => /^Müştəri /.test(t ?? '')) ?? null);

const measure = (page) =>
  page.evaluate(() => {
    const dlg = document.querySelector('[role="dialog"]');
    if (!dlg) return null;
    const box = (el) => {
      const b = el.getBoundingClientRect();
      return { x: Math.round(b.left), w: Math.round(b.width), h: Math.round(b.height) };
    };
    const inputs = [...dlg.querySelectorAll('input')].map((i) => ({ label: i.labels?.[0]?.textContent ?? i.placeholder, value: i.value, ...box(i) }));
    const buttons = [...dlg.querySelectorAll('button')].map((b) => ({ text: b.textContent?.trim(), ...box(b) }));
    return { card: box(dlg), title: dlg.querySelector('h2')?.textContent, text: dlg.textContent, inputs, buttons, overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth };
  });

async function alertAfterSave(dialog) {
  await dialog.getByRole('button', { name: 'Yadda saxla' }).click();
  await wait(300);
  return (await dialog.getByRole('alert').textContent().catch(() => null)) ?? null;
}

try {
  for (const [w, h] of [[1280, 900], [390, 844]]) {
    const page = await signIn(w, h);
    const k = (r[`w${w}`] = {});
    // A-23 meta lines
    await profile(page, 'org-3');
    k.metaOrg3 = await meta(page);
    await profile(page, 'org-1');
    k.metaOrg1 = await meta(page);

    // a7: head «Lisenziya» opens the record dialog (Q746 a) with the prefill; a40 frame
    await page.getByRole('button', { name: 'Lisenziya', exact: true }).click();
    let dialog = page.getByRole('dialog', { name: 'Ödəniş qeyd et' });
    await dialog.waitFor();
    k.record = await measure(page);
    await page.screenshot({ path: new URL(`lic2a3-${w}-record.png`, outDir).pathname.slice(1) });
    // a23: Tab through untouched, Escape closes
    await dialog.getByLabel(/Məbləğ/).focus();
    for (let i = 0; i < 4; i += 1) await page.keyboard.press('Tab');
    k.a23NoAlert = (await dialog.getByRole('alert').count()) === 0;
    await page.keyboard.press('Escape');
    await wait(400);
    k.a23Closed = (await page.getByRole('dialog').count()) === 0;

    if (w === 1280) {
      await page.getByRole('button', { name: 'Lisenziya', exact: true }).click();
      dialog = page.getByRole('dialog', { name: 'Ödəniş qeyd et' });
      const amount = dialog.getByLabel(/Məbləğ/);
      const a = (r.validation = {});
      a.a10 = await alertAfterSave(dialog);
      await amount.fill('0,00');
      a.a11 = await alertAfterSave(dialog);
      await amount.fill('12,345');
      a.a12 = await alertAfterSave(dialog);
      await amount.fill('250,5');
      await dialog.getByLabel(/Köçürmə tarixi/).fill(day(1));
      a.a14 = await alertAfterSave(dialog);
      await dialog.getByLabel(/Köçürmə tarixi/).fill(day());
      await dialog.getByLabel(/Ödənilib/).fill(day(-1));
      a.a16 = await alertAfterSave(dialog);
      await dialog.getByLabel(/Ödənilib/).fill(day(30));
      await dialog.getByLabel(/Qəbz/).fill('x'.repeat(101));
      a.a18 = await alertAfterSave(dialog);
      a.requestsSoFar = page.sent.length;
      // a24: typed values ask before Escape
      await page.keyboard.press('Escape');
      await wait(400);
      a.a24Asks = (await page.getByText('Yazdıqlarınız yadda saxlanmayıb').count()) > 0;
      await page.getByRole('button', { name: 'Formaya qayıt' }).click();
      // a13 / a19: valid, double click → one POST, toast, row on top
      await dialog.getByLabel(/Qəbz/).fill('PT-77');
      await dialog.getByRole('button', { name: 'Yadda saxla' }).dblclick();
      await wait(1500);
      a.a19Toast = (await page.getByText('Ödəniş qeyd olundu').count()) > 0;
      a.a19Closed = (await page.getByRole('dialog').count()) === 0;
      a.a19Sent = page.sent.slice();
      await page.getByRole('tab', { name: 'Lisenziya' }).click();
      await wait(1200);
      a.a19FirstRow = await page.locator('[data-testid="lic-payments"] li').first().textContent();
      // a20: same values again in a new dialog → a second POST with a new clientUuid
      await page.getByRole('button', { name: 'Ödəniş qeyd et' }).click();
      dialog = page.getByRole('dialog', { name: 'Ödəniş qeyd et' });
      await dialog.getByLabel(/Məbləğ/).fill('250,5');
      await dialog.getByLabel(/Qəbz/).fill('PT-77');
      await dialog.getByRole('button', { name: 'Yadda saxla' }).click();
      await wait(1500);
      a.a20Sent = page.sent.slice(1).map((s) => s.body?.clientUuid !== page.sent[0].body?.clientUuid);
      await page.screenshot({ path: new URL('lic2a3-1280-recorded.png', outDir).pathname.slice(1), fullPage: true });

      // a33 .. a37 farm limit dialog
      const l = (r.limit = {});
      page.sent.length = 0;
      await page.getByRole('button', { name: 'Limiti dəyiş' }).click();
      dialog = page.getByRole('dialog', { name: 'Bağ limiti' });
      await dialog.waitFor();
      l.frame = await measure(page);
      const limit = dialog.getByLabel(/Bağ limiti/);
      const reason = dialog.getByLabel(/Səbəb/);
      await limit.fill('0');
      await reason.fill('Əlavə bağ istəyir');
      l.a33 = await alertAfterSave(dialog);
      await limit.fill('5');
      l.a34 = await alertAfterSave(dialog);
      await limit.fill('6');
      await reason.fill('abcd');
      l.a36 = await alertAfterSave(dialog);
      l.requestsSoFar = page.sent.length;
      await limit.fill('1');
      await reason.fill('Azaltmaq istəyir');
      l.a35 = await alertAfterSave(dialog);
      await wait(500);
      l.a35 = (await dialog.getByRole('alert').textContent().catch(() => null)) ?? l.a35;
      await limit.fill('6');
      await reason.fill('Əlavə bağ istəyir');
      page.sent.length = 0;
      await dialog.getByRole('button', { name: 'Yadda saxla' }).dblclick();
      await wait(1500);
      l.a37Sent = page.sent.slice();
      l.a37Toast = (await page.getByText('Lisenziya yeniləndi').count()) > 0;
      l.a37Use = await page.evaluate(() => [...document.querySelectorAll('div')].find((d) => d.children.length === 0 && d.textContent === 'Bağ istifadəsi')?.nextElementSibling?.textContent ?? null);
      await wait(800);
      l.a37History = (await page.getByText('limit 5 → 6 · səbəb: Əlavə bağ istəyir').count()) > 0;

      // licences page «Dəyiş» opens the farm limit dialog until LIC2b
      await page.goto(`${APP}/platform/licences`);
      await wait(1500);
      await page.getByRole('button', { name: 'Dəyiş' }).first().click();
      r.licencesChange = await page.getByRole('dialog').getAttribute('aria-labelledby').then(async () => (await page.getByRole('dialog').locator('h2').textContent()));
    } else {
      await profile(page, 'org-1');
      await page.getByRole('tab', { name: 'Lisenziya' }).click();
      await page.getByRole('button', { name: 'Limiti dəyiş' }).click();
      await page.getByRole('dialog', { name: 'Bağ limiti' }).waitFor();
      k.limit = await measure(page);
      await page.screenshot({ path: new URL('lic2a3-390-limit.png', outDir).pathname.slice(1) });
    }
    await page.context().close();
  }
} catch (e) {
  r.error = String(e);
}
await browser.close();
writeFileSync(new URL('lic2a3-live.json', outDir), JSON.stringify(r, null, 2));
console.log('done', r.error ?? 'no error');
