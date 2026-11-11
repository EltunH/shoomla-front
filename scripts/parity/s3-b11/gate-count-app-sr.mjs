// Gate S3 B11e1 (round 1) on the app: «Say balansı köhnə qaldı» after voiding a Sərmayə record written by a tara alış
// receipt with money (note «Tara alışı — … (TA-NNN)»). Quba Bağı, Sahib; in-app navigation keeps the MSW data.
// Usage: node scripts/parity/s3-b11/gate-count-app-sr.mjs [width]
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const wait = (p, ms = 450) => p.waitForTimeout(ms);
const dialog = (p) => p.getByRole('dialog', { name: 'Tara qəbzi' });
const dlg = (p) => p.getByRole('dialog').last();
const dlgText = (p) => p.evaluate(() => [...document.querySelectorAll('[role=dialog]')].at(-1)?.innerText.split('\n').map((t) => t.trim()).filter(Boolean) ?? null);
const toasts = (p) => p.evaluate(() => [...document.querySelectorAll('[role=status], [role=alert]')].filter((e) => !e.closest('[role=dialog]')).map((e) => e.innerText.replace(/\n+/g, ' ').trim()).filter((t) => t.length > 8));
const inApp = (p, path) => p.evaluate((path) => { history.pushState({}, '', path); dispatchEvent(new PopStateEvent('popstate')); }, path);
async function pick(p, label, item) {
  const input = dialog(p).getByRole('combobox', { name: label });
  await input.click();
  await wait(p, 250);
  const hit = input.locator('xpath=..').getByRole('option').filter({ hasText: new RegExp(`^${item}$`) });
  if (await hit.count()) await hit.first().click();
  else await p.keyboard.press('Escape');
  await wait(p);
}

try {
  const p = await openApp(browser, '/materials', width);
  await p.getByText('Anbarda', { exact: true }).first().waitFor();
  await p.getByRole('button', { name: 'Tara', exact: true }).click();
  await wait(p, 700);
  await p.getByRole('button', { name: 'Yeni tara qəbzi' }).click();
  await dialog(p).getByTestId('tara-balance').waitFor();
  await dialog(p).getByRole('combobox', { name: 'Qəbz növü' }).selectOption('alis');
  await wait(p);
  const say = dialog(p).getByLabel('Say', { exact: false }).first();
  await say.fill('2');
  await say.blur();
  await wait(p);
  await pick(p, /^Tapşırıq verən/, 'Elşən Quliyev');
  await pick(p, /^Ödəyən/, 'Rauf Hüseynov');
  await dialog(p).getByRole('button', { name: 'Qəbzi yaz' }).click();
  await wait(p, 1000);
  show('S1 alis saved', await toasts(p));
  await inApp(p, '/finance?tab=capex');
  await wait(p, 1500);
  const rows = await p.evaluate(() => [...document.querySelectorAll('tr')].map((e) => e.innerText.replace(/\s+/g, ' ')).filter((t) => /Tara alışı/.test(t)).slice(0, 2));
  show('S2 capex rows', rows);
  const doc = /SR-\d+/.exec(rows[0] ?? '')?.[0];
  const btn = p.getByRole('button', { name: new RegExp(`${doc}.*ləğv|ləğv.*${doc}`, 'i') }).first();
  show('S2 cancel button', { doc, count: await btn.count() });
  if (await btn.count()) {
    await btn.click();
    await wait(p);
    await dlg(p).getByRole('textbox').fill('test ləğv');
    await dlg(p).getByRole('button', { name: 'Ləğv et' }).click();
    await wait(p, 900);
    show('S3 toasts', await toasts(p));
    show('S3 stale', await dlgText(p));
  }
} finally {
  await browser.close();
}
