// Group FC pre-gate reader check, item 3 (FC4 seed LT-002 500 → 1 500 kq, sahib@, Quba Bağı, one page): every screen
// that reads lot quantities or their values: the lot list (Quba and «Bütün bağlar»), the LT-002 card, its close dialog
// and the auto Ziyan row it writes (Ziyan journal, «Ziyan — bu il» on Gəlir), the Gəlir stock card and drawer stock line,
// the lot options, Göndərmələr. Figures are the backend's (compare with the mock, no frontend formula).
// Usage: node scripts/parity/s3-fc/fcx-lots.mjs [width=1280] > <outside the repo>
import { chromium, dlg, financeTab, pickFarm, rowsWith, show, start, step, toasts, wait } from './fcx-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const dialogLines = async (p, rx) => (await dlg(p).innerText()).split('\n').map((x) => x.trim()).filter((x) => rx.test(x));
const mainLines = (p, rx) => p.locator('main').innerText().then((t) => t.split('\n').map((x) => x.trim()).filter((x) => rx.test(x)));

try {
  const p = await start(browser, '/finance', width);
  await step('L-1 Gəlir stock card + Ziyan card', async () => {
    show('L-1 Gəlir lines', await mainLines(p, /Golden|qalıq|Ziyan|lot/i).then((l) => l.slice(0, 10)));
    await p.getByRole('button', { name: 'Yeni gəlir' }).first().click();
    await wait(p, 900);
    const d = p.getByRole('dialog', { name: 'Yeni gəlir' });
    await d.getByRole('combobox', { name: /^Məhsul & sort/ }).fill('Golden');
    await wait(p, 400);
    await p.getByRole('option', { name: /^Golden — Alma/ }).first().click();
    await wait(p, 1200);
    show('L-1 drawer stock', await dialogLines(p, /Bu sezon|lot/i));
    show('L-1 lot options', await d.locator('select').evaluateAll((s) => s.flatMap((x) => [...x.options].map((o) => o.text)).filter((x) => /LT-/.test(x))));
    await p.keyboard.press('Escape');
    await wait(p, 500);
    const leave = dlg(p).getByRole('button', { name: /^(Çıx|Bəli|Çıxmaq)$/ });
    if (await leave.count()) await leave.first().click();
    await wait(p, 400);
  });
  await step('L-2 lot list', async () => {
    await financeTab(p, width, 'Saxlama lotları');
    show('L-2 rows', await rowsWith(p, 'LT-00', 160));
  });
  await step('L-3 LT-002 card and close', async () => {
    await p.getByRole('button', { name: /LT-002/ }).first().click();
    await wait(p, 1200);
    show('L-3 card', await dialogLines(p, /kq|₼|QALIQ|t$/).then((l) => l.slice(0, 14)));
    await dlg(p).getByRole('button', { name: 'Yekunlaşdır' }).click();
    await wait(p, 900);
    show('L-3 close dialog', await dialogLines(p, /Qalıq|Golden|kq|₼/));
    await dlg(p).getByRole('button', { name: 'Yekunlaşdır' }).last().click();
    await wait(p, 1300);
    show('L-3 close toasts', await toasts(p));
    await p.keyboard.press('Escape');
    await wait(p, 500);
    show('L-3 rows after close', await rowsWith(p, 'LT-002', 160));
  });
  await step('L-4 Ziyan and Gəlir after the close', async () => {
    await financeTab(p, width, 'Ziyan');
    show('L-4 Ziyan lines', await mainLines(p, /LT-002|1 500 kq|609,60|Golden/));
    await financeTab(p, width, 'Gəlir');
    show('L-4 Gəlir Ziyan card', await mainLines(p, /Ziyan/));
  });
  await step('L-5 loads', async () => {
    await financeTab(p, width, 'Göndərmələr');
    show('L-5 rows', await rowsWith(p, 'GS-00', 160));
  });
  await step('L-6 all farms lots', async () => {
    await pickFarm(p, 'Bütün bağlar');
    await financeTab(p, width, 'Saxlama lotları');
    show('L-6 rows', await rowsWith(p, 'LT-00', 160));
  });
  show('alive', await p.evaluate(() => window.__alive === 1));
} finally {
  await browser.close();
}
