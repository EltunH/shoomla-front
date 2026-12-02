// BG6 round 2, a reader of the G-25 / G-26 fixes: a 200-letter note can be saved. After a sale and an «Xidmət / Digər
// gəlir» income with a 200-letter note (one word without spaces, then words with spaces), the page's sideways overflow
// on Gəlir, Kassa and the record detail, and the elements that stick out with no scrolling / clipping ancestor (what
// makes the page itself scroll sideways). sahib@, Quba.
// Usage: node scripts/parity/gates/bg6/r2/overflow.mjs <width> > <scratch>/overflow-<w>.txt
import { launch } from '../lock.mjs';
import { go, open, pickFarm, setPage, show, step, toasts, wait } from '../E/h.mjs';

const width = Number(process.argv[2] ?? 1280);
const WORD = 'a'.repeat(200);
const WORDS = 'Bakı marketinə göndərilən partiyanın qeydi '.repeat(5).slice(0, 200);
const browser = await launch();
const escaping = (page) =>
  page.evaluate(() => {
    const vw = document.documentElement.clientWidth;
    const clipped = (e) => {
      for (let a = e.parentElement; a && a !== document.body; a = a.parentElement) {
        const o = getComputedStyle(a).overflowX;
        if (o !== 'visible') return true;
      }
      return false;
    };
    const out = [...document.querySelectorAll('body *')]
      .map((e) => [e, e.getBoundingClientRect()])
      .filter(([e, r]) => r.right > vw + 1 && r.width > 0 && !clipped(e))
      .sort((a, b) => b[1].right - a[1].right)
      .slice(0, 4)
      .map(([e, r]) => `${e.tagName}.${String(e.className).slice(0, 60)} ${Math.round(r.left)}-${Math.round(r.right)} «${(e.innerText ?? '').replace(/\s+/g, ' ').slice(0, 30)}»`);
    return { overflow: document.documentElement.scrollWidth - vw, escaping: out };
  });
try {
  const { page } = await open(browser, { email: 'sahib@shoomla.az', path: '/finance', width });
  setPage(page);
  await pickFarm(page, 'Quba Bağı');
  await wait(page, 1200);
  const dialog = () => page.getByRole('dialog').last();
  const pick = async (label, query, option) => {
    const box = dialog().getByRole('combobox', { name: label }).first();
    await box.click();
    await box.fill(query);
    await wait(page, 400);
    await page.getByRole('option', { name: option }).first().click();
    await wait(page, 300);
  };
  show('Gəlir before', await escaping(page));
  for (const [tag, note] of [
    ['words', WORDS],
    ['one word', WORD],
  ]) {
    await step(`other income, note ${tag}`, async () => {
      await go(page, '/finance?tab=income');
      await page.getByRole('button', { name: 'Yeni gəlir' }).click();
      await wait(page, 1500);
      await dialog().getByRole('button', { name: 'Xidmət / Digər gəlir' }).click();
      await wait(page, 500);
      await dialog().getByRole('combobox', { name: /^Kateqoriya/ }).selectOption({ index: 1 });
      await dialog().getByRole('textbox', { name: /^Məbləğ/ }).fill('80');
      await pick(/^Müştəri/, 'Bakı', /^Bakı Marketləri ASC$/);
      await pick(/^Qəbul edən/, 'Elşən', /^Elşən Quliyev$/);
      await dialog().getByRole('textbox', { name: /^Qeyd/ }).last().fill(note);
      await wait(page, 400);
      await dialog().getByRole('button', { name: 'Gəliri qeyd et' }).click();
      await wait(page, 1800);
      show(`toasts (${tag})`, await toasts(page));
      show(`Gəlir after (${tag})`, await escaping(page));
      await go(page, '/finance?tab=cash');
      await wait(page, 900);
      show(`Kassa after (${tag})`, await escaping(page));
    });
  }
  await step('sale, note one word', async () => {
    await go(page, '/finance?tab=income');
    await page.getByRole('button', { name: 'Yeni gəlir' }).click();
    await wait(page, 1500);
    await pick(/^Məhsul & sort/, 'Fuji', /^Fuji — Alma/);
    await dialog().getByRole('textbox', { name: /^Miqdar/ }).fill('5');
    await dialog().getByRole('textbox', { name: /^Qiymət/ }).fill('2');
    await pick(/^Müştəri/, 'Bakı', /^Bakı Marketləri ASC$/);
    await pick(/^Qəbul edən/, 'Elşən', /^Elşən Quliyev$/);
    await wait(page, 1200);
    if (await dialog().getByRole('button', { name: 'Öz yığımı' }).count()) await dialog().getByRole('button', { name: 'Öz yığımı' }).click();
    await dialog().getByRole('textbox', { name: /^Qeyd/ }).last().fill(WORD);
    await dialog().getByRole('button', { name: 'Gəliri qeyd et' }).click();
    await wait(page, 1800);
    show('toasts (sale)', await toasts(page));
    show('Gəlir after (sale)', await escaping(page));
    const row = page.getByRole('button', { name: /^GS-0\d+ — ətraflı bax$/ }).first();
    if (await row.count()) {
      await row.click();
      await wait(page, 1300);
      show('record detail (sale)', await escaping(page));
      await page.keyboard.press('Escape');
      await wait(page, 400);
    }
  });
} finally {
  await browser.close();
}
