// Group FC pre-gate reader check, item 6 (FC5): after a loss-making sale (Fuji 100 000 kq × 0,01 ₼, as fc5-app B-1) every
// other card with a margin: the Gəlir «Xalis marja», the Göndərmələr row net and its load card «NET MƏNFƏƏT», the Maya
// margin cells (colour of each sign); then the Ziyan header button per role.
// Usage: node scripts/parity/s3-fc/fcx-nits.mjs [width=1280] [margin|roles] > <outside the repo>
import { chromium, financeTab, show, start, step, wait } from './fcx-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'margin';
const browser = await chromium.launch();
const pick = async (p, d, label, query, option) => {
  await d.getByRole('combobox', { name: label }).fill(query);
  await wait(p, 300);
  await p.getByRole('option', { name: option }).first().click();
  await wait(p, 300);
};
/** Signed money texts of `root` with their colour. */
const signed = (p, scope) =>
  p.evaluate((sc) => {
    const root = sc === 'dialog' ? [...document.querySelectorAll('[role=dialog]')].at(-1) : document.querySelector('main');
    return [...root.querySelectorAll('span, div, td')]
      .filter((el) => el.children.length === 0 && /^[+−-]\s?[\d ]+(,\d+)?\s?₼|marja|^[+−-][\d,]+ ₼\/kq/.test(el.textContent.replace(/ /g, ' ').trim()))
      .slice(0, 12)
      .map((el) => `${el.textContent.replace(/ /g, ' ').trim()} | ${getComputedStyle(el).color}`);
  }, scope);

try {
  if (part === 'margin') {
    const p = await start(browser, '/finance', width);
    let doc = '';
    await step('M-1 loss sale', async () => {
      await p.getByRole('button', { name: 'Yeni gəlir' }).first().click();
      await wait(p, 900);
      const d = p.getByRole('dialog', { name: 'Yeni gəlir' });
      await pick(p, d, /^Məhsul & sort/, 'Fuji', /^Fuji — Alma/);
      await d.getByRole('textbox', { name: /^Miqdar/ }).fill('100000');
      await d.getByRole('textbox', { name: /^Qiymət/ }).fill('0,01');
      await pick(p, d, /^Müştəri/, 'Bakı', /^Bakı Marketləri ASC$/);
      await pick(p, d, /^Qəbul edən/, 'Elşən', /^Elşən Quliyev$/);
      await wait(p, 900);
      const phi = d.getByRole('textbox', { name: /PHI|səbəb/i });
      if (await phi.count()) await phi.first().fill('Yalnız şirəyə gedir');
      await d.getByRole('button', { name: 'Gəliri qeyd et' }).click();
      await wait(p, 2000);
      doc = /GS-\d+/.exec(await p.locator('[data-toaster]').innerText().catch(() => ''))?.[0] ?? '';
      show('M-1 doc', doc);
      show('M-1 Gəlir margin', await signed(p, 'main'));
    });
    await step('M-2 loads', async () => {
      await financeTab(p, width, 'Göndərmələr');
      const row = p.locator('main tr, main li').filter({ hasText: doc }).first();
      show('M-2 row', await row.evaluate((r) => [...r.querySelectorAll('span, td')].filter((x) => /₼|marja/.test(x.textContent) && x.children.length === 0).map((x) => `${x.textContent.replace(/ /g, ' ').trim()} | ${getComputedStyle(x).color}`)));
      await p.getByRole('button', { name: new RegExp(doc) }).first().click();
      await wait(p, 1000);
      show('M-2 card', await signed(p, 'dialog'));
      await p.keyboard.press('Escape');
      await wait(p, 400);
    });
    await step('M-3 Maya', async () => {
      await financeTab(p, width, 'Maya');
      show('M-3 Maya signed', await signed(p, 'main'));
    });
  }
  if (part === 'roles') {
    for (const email of ['sahib@shoomla.az', 'muhasib@shoomla.az', 'menecer@shoomla.az', 'baxis@shoomla.az']) {
      await step(`R ${email}`, async () => {
        const p = await start(browser, '/finance', width, email);
        await financeTab(p, width, 'Ziyan');
        show(`R ${email} header`, await p.locator('main header button, main > div button').evaluateAll((b) => b.slice(0, 4).map((x) => x.innerText.trim()).filter(Boolean)));
        show(`R ${email} Yeni`, await p.locator('main').getByRole('button', { name: 'Yeni', exact: true }).count());
        await p.context().close();
      });
    }
  }
} finally {
  await browser.close();
}
