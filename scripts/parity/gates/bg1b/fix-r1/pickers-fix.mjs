// BG1b round 1 fix G-7: «+ Yeni işçi əlavə et… (tam forma)» in the salary dialog («Tapşırıq verən», «Ödəyən») and the
// storage lot «Alış» («Tapşıran», «Ödəyən»); the row opens «Yeni işçi» for the orchard over the host, cancel goes back.
// Usage: node scripts/parity/gates/bg1b/fix-r1/pickers-fix.mjs [width=1280]
import { dlg, launchLocked, show, start, wait } from './lib.mjs';
import { financeTab } from '../../../s3-rc/rcx-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await launchLocked();
const step = async (tag, fn) => { try { await fn(); } catch (e) { show(`${tag} FAILED`, String(e).split('\n')[0]); } };
const dialogs = (p) => p.locator('[role="dialog"]:visible').evaluateAll((a) => a.map((d) => d.innerText.split('\n')[0]));
const addRows = (p) => p.evaluate(() => [...document.querySelectorAll('button')].filter((b) => /Yeni işçi əlavə et/.test(b.innerText) && b.getBoundingClientRect().width > 0).map((b) => `${b.innerText.trim()}|${b.disabled ? 'disabled' : 'on'}`));

/** Opens the picker, lists its add row, clicks it, reads the form's farm note, cancels. */
async function picker(p, tag, label) {
  const box = p.getByRole('combobox', { name: label }).last();
  await box.click(); await wait(p, 400);
  const options = await p.locator('[role=option]:visible').allInnerTexts();
  show(`${tag} options / add rows`, [options.length, await addRows(p)]);
  await p.getByRole('button', { name: '+ Yeni işçi əlavə et… (tam forma)' }).last().click(); await wait(p, 600);
  show(`${tag} dialogs after add`, await dialogs(p));
  show(`${tag} farm note`, (await dlg(p).innerText()).split('\n').filter((line) => /bağına yazılacaq/.test(line)));
  await dlg(p).getByRole('button', { name: 'Ləğv et' }).click(); await wait(p, 500);
  show(`${tag} dialogs after cancel`, await dialogs(p));
}

try {
  await step('salary', async () => {
    const p = await start(browser, '/finance', width);
    await financeTab(p, width, 'Məsrəf');
    await p.getByRole('button', { name: /Maaş hesabla/ }).first().click(); await wait(p, 1500);
    await picker(p, `S «Tapşırıq verən» @${width}`, /^Tapşırıq verən/);
    await picker(p, 'S «Ödəyən»', /^Ödəyən/);
    await p.context().close();
  });
  await step('lot', async () => {
    const p = await start(browser, '/finance', width);
    await financeTab(p, width, 'Saxlama lotları');
    await p.getByRole('button', { name: 'Yeni lot' }).first().click(); await wait(p, 900);
    await p.getByText('Alış (ticarət malı)', { exact: true }).first().click(); await wait(p, 600);
    await picker(p, `L «Tapşıran» @${width}`, /^Tapşıran/);
    await picker(p, 'L «Ödəyən»', /^Ödəyən/);
    show('no side scroll', await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
    await p.context().close();
  });
} finally {
  await browser.close();
}
