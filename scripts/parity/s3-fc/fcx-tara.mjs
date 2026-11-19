// Group FC pre-gate reader check, item 2 (FC2 tara, sahib@, Quba Bağı, one page): Materiallar › Tara is read FIRST
// (so its queries are cached), then a sale with a returning and a non-returning tara line is saved in Gəlir, and the
// Tara page is read again within the 30 s stale time: balances, types, journal. Then the sale detail, the buyer's
// balance row, «Bütün bağlar» Tara, the void of the sale (kassa) and the Tara page after it.
// Usage: node scripts/parity/s3-fc/fcx-tara.mjs [width=1280] > <outside the repo>
import { chromium, dlg, financeTab, navTo, pickFarm, rowsWith, show, start, step, toasts, wait } from './fcx-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const drawer = (p) => p.getByRole('dialog', { name: 'Yeni gəlir' });
const pick = async (p, label, query, option) => {
  await drawer(p).getByRole('combobox', { name: label }).fill(query);
  await wait(p, 300);
  await p.getByRole('option', { name: option }).first().click();
  await wait(p, 300);
};
async function taraPage(p, tag) {
  await navTo(p, width, '/materials');
  await p.getByRole('button', { name: 'Tara', exact: true }).click();
  await wait(p, 1500);
  const card = p.locator('section', { has: p.getByRole('heading', { name: 'Balans — kimdə nə var' }) });
  show(`${tag} balances`, await card.locator('li > button').evaluateAll((a) => a.map((b) => b.innerText.replace(/\n/g, ' | '))));
  const typesCard = p.locator('section', { has: p.getByRole('heading', { name: /^Tara növləri/ }) });
  show(`${tag} types`, await typesCard.innerText().then((t) => t.split('\n').filter((x) => /Plastik|Taxta|bağda|kənarda/.test(x)).slice(0, 8)));
  show(`${tag} journal top`, await p.locator('main tbody tr').evaluateAll((r) => r.slice(0, 3).map((x) => x.innerText.replace(/\s+/g, ' ').slice(0, 150))));
}

try {
  const p = await start(browser, '/materials', width);
  await step('T-0 Tara before (cached)', () => taraPage(p, 'T-0'));
  let docNo = '';
  await step('T-1 sale with tara', async () => {
    await financeTab(p, width, 'Gəlir');
    await p.getByRole('button', { name: 'Yeni gəlir' }).first().click();
    await wait(p, 900);
    await pick(p, /^Məhsul & sort/, 'Fuji', /^Fuji — Alma/);
    await drawer(p).getByRole('textbox', { name: /^Miqdar/ }).fill('10');
    await drawer(p).getByRole('textbox', { name: /^Qiymət/ }).fill('2');
    await pick(p, /^Müştəri/, 'Bakı', /^Bakı Marketləri ASC$/);
    await pick(p, /^Qəbul edən/, 'Elşən', /^Elşən Quliyev$/);
    await wait(p, 900);
    await drawer(p).getByRole('switch').click();
    await wait(p, 600);
    await drawer(p).getByRole('spinbutton', { name: 'Say' }).first().fill('2');
    await drawer(p).getByRole('button', { name: 'Tara sətri' }).click();
    await drawer(p).getByRole('combobox', { name: 'Tara növü' }).nth(1).selectOption({ label: 'Taxta palet' });
    await drawer(p).getByRole('spinbutton', { name: 'Say' }).nth(1).fill('1');
    await drawer(p).getByRole('button', { name: 'Qayıtmır' }).nth(1).click();
    await wait(p, 1200);
    await drawer(p).getByRole('button', { name: 'Gəliri qeyd et' }).click();
    await wait(p, 1500);
    const shown = await toasts(p);
    docNo = /GS-\d+/.exec(shown.join(' '))?.[0] ?? '';
    show('T-1 toasts', shown);
  });
  await step('T-2 Tara after the sale (same session, < 30 s)', () => taraPage(p, 'T-2'));
  await step('T-3 buyer and all farms', async () => {
    await financeTab(p, width, 'Kassa');
    show('T-3 Bakı Marketləri kassa rows', await rowsWith(p, docNo || 'GS-0', 140));
    await pickFarm(p, 'Bütün bağlar');
    await taraPage(p, 'T-3 all farms');
    await pickFarm(p, 'Quba Bağı');
  });
  await step('T-4 void the sale', async () => {
    await financeTab(p, width, 'Gəlir');
    await p.getByRole('button', { name: new RegExp(`^${docNo} — ləğv et`) }).first().click();
    await wait(p, 700);
    await dlg(p).getByRole('textbox').fill('səhv satış');
    await dlg(p).getByRole('button', { name: /Ləğv et|Təsdiqlə/ }).last().click();
    await wait(p, 1300);
    show('T-4 toasts', await toasts(p));
    await financeTab(p, width, 'Kassa');
    show('T-4 kassa sale rows', await rowsWith(p, docNo, 140));
    await taraPage(p, 'T-4');
  });
  show('alive', await p.evaluate(() => window.__alive === 1));
} finally {
  await browser.close();
}
