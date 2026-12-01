// Gate BG5 round 1, checker D (H6-2 .. H6-9, H6-11, T-11, T-21): write bodies per kind as the Sahib on Quba Bağı: qayıt
// over the open deposit, sale 1, loss at the store, transfer to Şamaxı, cash purchase, purchase with the switch off,
// qaldı without the toggle, qaldı with the toggle (the Gəlir drawer, then İmtina), a return into Şamaxı.
// Usage: node scripts/parity/gates/bg5/D/D7-kinds-app.mjs [width] > <scratchpad>/D7-<width>.txt
import { flush, open, pickFarm, show, wait } from '../lib.mjs';
import { launch } from '../lock.mjs';
import { STUB_INIT, calls, clearCalls } from './stub.mjs';

const width = Number(process.argv[2] ?? 1280);
const PARTY = 'Bakı Marketləri ASC';
const browser = await launch();
let page;
const toastsNow = () =>
  page.evaluate(() => [...document.querySelectorAll('[data-toast]')].map((x) => x.innerText.replace(/\s+/g, ' ').trim()));
const form = () => page.getByRole('dialog', { name: 'Tara qəbzi' });
const openForm = async (kind) => {
  await page.getByRole('button', { name: 'Yeni tara qəbzi' }).first().click();
  await form().getByRole('combobox', { name: 'Qəbz növü' }).waitFor();
  await wait(page, 900);
  await form().getByRole('combobox', { name: 'Qəbz növü' }).selectOption(kind);
  await wait(page, 900);
};
const pick = async (label, option) => {
  await form().getByRole('combobox', { name: label }).click();
  await wait(page, 300);
  await page.getByRole('option', { name: option, exact: true }).first().click();
  await wait(page, 900);
};
const say = (v) => form().getByRole('spinbutton', { name: /^Say/ }).fill(v);
const alerts = () => form().locator('[role=alert]').allInnerTexts();
const save = async (tag) => {
  await wait(page, 900);
  show(`${tag} alerts`, await alerts());
  await clearCalls(page);
  await form().getByRole('button', { name: 'Qəbzi yaz' }).click();
  await wait(page, 1800);
  show(`${tag} writes`, (await calls(page, '/v1/')).filter((c) => !c.includes('preview')));
  show(`${tag} toasts`, await toastsNow());
  show(`${tag} url / dialogs`, [new URL(page.url()).pathname + new URL(page.url()).search, await page.locator('[role=dialog]').count()]);
  if (await form().count()) { await form().getByRole('button', { name: 'İmtina' }).click(); await wait(page, 500); }
  await wait(page, 2200);
};
const step = async (tag, fn) => {
  try { await fn(); } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
    if (await form().count()) await form().getByRole('button', { name: 'İmtina' }).click().catch(() => {});
    await wait(page, 600);
  }
};
try {
  const opened = await open(browser, { email: 'sahib@shoomla.az', path: '/materials', width, init: STUB_INIT });
  page = opened.page;
  await pickFarm(page, 'Quba Bağı');
  await page.getByRole('button', { name: 'Tara', exact: true }).click();
  await wait(page, 1500);
  await step('T-21 over-return', async () => {
    await openForm('qayit');
    await pick(/^Haradan/, PARTY);
    await say('1');
    const label = await form().locator('label', { hasText: 'Depozit qaytarıldı' }).innerText();
    show('T-21 label', label);
    await form().getByRole('spinbutton', { name: /^Depozit/ }).fill('500');
    await wait(page, 1500);
    show('T-21 500', { alerts: await alerts(), disabled: await form().getByRole('button', { name: 'Qəbzi yaz' }).isDisabled() });
    await form().getByRole('button', { name: 'İmtina' }).click();
    await wait(page, 500);
  });
  await step('H6-3 sale', async () => { await openForm('satis'); await say('1'); await pick(/^Hara\b/, PARTY); await save('H6-3 sale'); });
  await step('H6-4 loss', async () => { await openForm('itki'); await say('1'); await form().getByRole('textbox', { name: /^İtki səbəbi/ }).fill('qırıldı'); await save('H6-4 loss store'); });
  await step('H6-5 transfer', async () => { await openForm('kocur'); await say('1'); await pick(/^Hara\b/, 'Şamaxı Bağı'); await save('H6-5 transfer'); });
  await step('H6-7 cash purchase', async () => {
    await openForm('alis'); await say('2');
    await pick(/^Tapşırıq verən/, 'Elşən Quliyev'); await pick(/^Ödəyən/, 'Rauf Hüseynov');
    await save('H6-7 purchase cash');
  });
  await step('H6-8 purchase switch off', async () => { await openForm('alis'); await say('2'); await form().getByRole('switch').click(); await save('H6-8 purchase no money'); });
  await step('H6-9 qaldı no toggle', async () => { await openForm('qaldi'); await pick(/^Haradan/, PARTY); await say('1'); await form().getByRole('switch').click(); await save('H6-9 qaldı'); });
  await step('H6-11 return into Şamaxı', async () => { await openForm('qayit'); await pick(/^Haradan/, PARTY); await pick(/^Hara\b/, 'Şamaxı Bağı'); await say('1'); await save('H6-11 return f2'); });
  await step('T-11 qaldı with toggle', async () => {
    await openForm('qaldi'); await pick(/^Haradan/, PARTY); await say('1');
    await save('T-11 qaldı toggle');
    const d = page.getByRole('dialog', { name: 'Yeni gəlir' });
    show('T-11 Gəlir drawer', (await d.count()) ? (await d.innerText()).replace(/\s+/g, ' ').slice(0, 300) : 'none');
    if (await d.count()) {
      await d.getByRole('button', { name: 'İmtina' }).first().click();
      await wait(page, 900);
      show('T-11 after İmtina toasts', await toastsNow());
    }
  });
  flush('end', opened.log);
} finally {
  await browser.close();
}
