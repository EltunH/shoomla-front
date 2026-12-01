// Gate BG5 r1 checker B: H2-13, H2-18, H3-16 roles on the app: the write buttons of the Anbar tab (Alış, Toplu qiymət
// ver, İmport, Sayım, Transfer) per role and in «Bütün bağlar»; the Menecer's purchase drawer person lists and save;
// yeni@ (empty orchard) drawer and import.
// Usage: SHOOMLA_OWNER_DATA=... node scripts/parity/gates/bg5/B/roles.mjs [width] > <scratchpad>/roles-<w>.txt
import { launch } from '../lock.mjs';
import { clean, flush, open, overflow, pickFarm, show, takeWrites, toasts, wait } from './blib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await launch();
const NAMES = /^(Alış|Toplu qiymət ver|İmport|İxrac|Sayım|Transfer)$/;
const buttons = async (page) => {
  const all = await page.locator('main button').evaluateAll((a) => a.filter((b) => b.getClientRects().length).map((b) => b.innerText.trim()));
  const counts = {};
  for (const n of all) if (/^(Alış|Toplu qiymət ver|İmport|İxrac|Sayım|Transfer)$/.test(n)) counts[n] = (counts[n] ?? 0) + 1;
  return counts;
};
const step = async (page, tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
    await page?.keyboard.press('Escape').catch(() => {});
  }
};
try {
  for (const email of ['menecer', 'muhasib', 'operator', 'baxis', 'aqronom', 'teskilat', 'bos', 'sezon', 'sezonbaxis', 'yeni']) {
    const { page, log, context } = await open(browser, { email: `${email}@shoomla.az`, path: '/materials', width });
    await step(page, email, async () => {
      await wait(page, 1200);
      show(`${email} url`, new URL(page.url()).pathname);
      show(`${email} farm button`, clean(await page.getByRole('button', { name: /^Bağ seçimi|Bağ:/ }).first().innerText().catch(() => '?')));
      show(`${email} buttons`, await buttons(page));
      show(`${email} banner`, clean(await page.getByText(/yalnız baxış|alış qiyməti yoxdur|bağ seçin/i).allInnerTexts().then((a) => a.join(' | ')).catch(() => '')));
      show(`${email} overflow`, await overflow(page));
      if (['teskilat', 'bos', 'menecer'].includes(email)) {
        await pickFarm(page, 'Bütün bağlar').catch((e) => show(`${email} no Bütün bağlar`, String(e).split('\n')[0]));
        show(`${email} all-farms buttons`, await buttons(page));
        show(`${email} all-farms hint`, clean(await page.getByText(/bağ seçin|Bütün bağlar/i).allInnerTexts().then((a) => a.slice(0, 4).join(' | '))));
        show(`${email} all-farms writes`, takeWrites(log, /./));
      }
      if (email === 'menecer') {
        await pickFarm(page, 'Quba Bağı');
        await page.getByRole('button', { name: 'Alış', exact: true }).click();
        const d = page.getByRole('dialog', { name: 'Yeni anbar elementi' });
        await d.waitFor();
        await d.getByRole('combobox', { name: /^Material/ }).fill('karb');
        await wait(page, 300);
        await d.getByRole('option', { name: 'Karbamid' }).first().click();
        await d.getByLabel(/^Miqdar/).fill('1');
        await d.getByLabel(/^Alış qiyməti/).fill('1');
        await wait(page, 400);
        await d.getByRole('combobox', { name: /^Tapşırıq verən/ }).click();
        await wait(page, 300);
        show('menecer assigned options', (await d.getByRole('option').allInnerTexts()).map(clean));
        await page.keyboard.press('Escape');
        await d.getByRole('combobox', { name: /^Ödəyən/ }).click();
        await wait(page, 300);
        show('menecer payer options', (await d.getByRole('option').allInnerTexts()).map(clean));
        await d.getByRole('option').first().click();
        await d.getByRole('combobox', { name: /^Tapşırıq verən/ }).click();
        await d.getByRole('option').first().click();
        await wait(page, 800);
        await d.getByRole('button', { name: 'Yadda saxla' }).click();
        await wait(page, 1500);
        show('menecer save toasts', await toasts(page));
        show('menecer writes', takeWrites(log, /purchases/).map((w) => w.slice(0, 300)));
      }
      if (email === 'yeni') {
        if (await page.getByRole('button', { name: 'Alış', exact: true }).count()) {
          await page.getByRole('button', { name: 'Alış', exact: true }).click();
          const d = page.getByRole('dialog', { name: 'Yeni anbar elementi' });
          await d.waitFor();
          await d.getByRole('combobox', { name: /^Material/ }).click();
          await wait(page, 400);
          show('yeni material options', (await d.getByRole('option').allInnerTexts()).map(clean));
          show('yeni drawer', clean(await d.innerText()).slice(0, 500));
          await page.keyboard.press('Escape');
          await d.getByRole('button', { name: 'Ləğv et' }).click().catch(() => {});
        }
        show('yeni main', clean(await page.locator('main').innerText()).slice(0, 500));
      }
      flush(email, log);
    });
    await context.close();
  }
} finally {
  await browser.close();
}
