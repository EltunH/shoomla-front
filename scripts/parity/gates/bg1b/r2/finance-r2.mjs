// Gate BG1b round 2: Maliyyə readers of the round 1 fixes, one page (the mock lives in it).
// G-2 (Kamran's seeded −1 600 ₼ on Kassa & Balanslar), G-28 (Operator raised to Maliyyə «Baxır» opens every tab with
// no refusal / 4xx), G-29 (money files follow «Pul məbləğlərini görür": off, then on), G-31 (Mühasib Maliyyə «Silə
// bilər» off: delete / void controls of every tab, write controls kept).
// Usage: node scripts/parity/gates/bg1b/r2/both.mjs scripts/parity/gates/bg1b/r2/finance-r2.mjs [width]
import { dlg, deletes, financeTab, go, launchLocked, linesWith, pickFarm, setRole, show, signOutIn, start, step, track, wait, width } from './lib.mjs';

const TABS = ['Gəlir', 'Məsrəf', 'Sərmayə', 'Kassa', 'Ziyan', 'Saxlama lotları', 'Göndərmələr', 'Maya'];
const browser = await launchLocked();
const refusals = (page) => linesWith(page, /icazəniz yoxdur|Yenidən cəhd|alınmadı|Xəta baş verdi/i);
const writeButtons = (page) => page.evaluate(() => [...document.querySelectorAll('main button')].filter((b) => b.getClientRects().length && !b.disabled).map((b) => (b.getAttribute('aria-label') || b.innerText).trim()).filter((n) => /^\+|^Yeni|əlavə et|Ödəniş|Satış/.test(n)).length);
async function exportTypes(page, tag) {
  await page.getByRole('button', { name: 'İxrac' }).first().click(); await wait(page, 700);
  const types = await dlg(page).locator('select option, [role=radio], [role=option]').allInnerTexts();
  show(`${tag} export types`, types.map((t) => t.trim()).filter(Boolean));
  await page.keyboard.press('Escape'); await wait(page, 300);
  if (await page.locator('[role=dialog]:visible').count()) await dlg(page).getByRole('button', { name: /Bağla|Ləğv et/ }).first().click().catch(() => {});
  await wait(page, 300);
}
async function tour(page, tag, bad, extra) {
  await go(page, '/finance');
  for (const tab of TABS) {
    await step(`${tag} ${tab}`, async () => {
      await financeTab(page, width, tab); await wait(page, 700);
      const row = { refusals: await refusals(page), bad: bad() };
      if (extra) Object.assign(row, await extra(page));
      show(`${tag} ${tab} @${width}`, row);
    });
  }
}

try {
  const page = await start(browser, '/finance?tab=cash', width, 'sahib@shoomla.az');
  const bad = track(page);
  await step('G-2 Kamran on Kassa', async () => {
    await financeTab(page, width, 'Kassa'); await wait(page, 1000);
    show(`G-2 Kassa lines with Kamran @${width}`, await linesWith(page, /Kamran/));
    const bal = page.locator('main').getByText(/Balanslar|Alacaq|Verəcək/).first();
    show('G-2 balances heading seen', await bal.count());
    show('G-2 4xx', bad());
  });

  await step('raise Operator', async () => {
    await pickFarm(page, 'Quba Bağı');
    await go(page, '/registry/users');
    await page.getByRole('button', { name: 'Rolun icazələrini redaktə et: Operator' }).click();
    const modal = page.getByRole('dialog', { name: 'Rol icazələri — Operator' });
    await modal.waitFor({ timeout: 8000 });
    show('Operator modal switches', await modal.getByRole('switch').evaluateAll((s) => s.map((e) => `${e.getAttribute('aria-label')}=${e.getAttribute('aria-checked')}`)));
    await modal.getByRole('button', { name: 'Maliyyə: Baxır' }).click(); await wait(page, 900);
    show('Operator switches after Baxır', await modal.getByRole('switch').evaluateAll((s) => s.map((e) => `${e.getAttribute('aria-label')}=${e.getAttribute('aria-checked')}`).filter((t) => /Maliyyə|Pul/.test(t))));
    await modal.getByRole('button', { name: 'Bağla', exact: true }).click(); await wait(page, 300);
  });

  await step('operator money off', async () => {
    await signOutIn(page, 'operator@shoomla.az'); bad();
    await tour(page, 'G-28 operator', bad, async (p) => ({ moneyLines: (await linesWith(p, /₼/)).length }));
    await financeTab(page, width, 'Məsrəf'); await wait(page, 700);
    await exportTypes(page, 'G-29 operator money off Məsrəf');
  });

  await step('money on', async () => {
    await signOutIn(page, 'sahib@shoomla.az');
    await pickFarm(page, 'Quba Bağı');
    await setRole(page, 'Operator', ['Maliyyə: Pul məbləğlərini görür']);
    await signOutIn(page, 'operator@shoomla.az'); bad();
    await go(page, '/finance'); await financeTab(page, width, 'Məsrəf'); await wait(page, 700);
    await exportTypes(page, 'G-29 operator money ON Məsrəf');
    await financeTab(page, width, 'Ziyan'); await wait(page, 700);
    await exportTypes(page, 'G-29 operator money ON Ziyan');
    show('G-29 4xx', bad());
  });

  await step('muhasib before', async () => {
    await signOutIn(page, 'muhasib@shoomla.az'); bad();
    await tour(page, 'G-31 muhasib before', bad, async (p) => ({ deletes: await deletes(p), writes: await writeButtons(p) }));
  });
  await step('switch Mühasib off', async () => {
    await signOutIn(page, 'sahib@shoomla.az');
    await pickFarm(page, 'Quba Bağı');
    await setRole(page, 'Mühasib', ['Maliyyə: Silə bilər']);
  });
  await step('muhasib after', async () => {
    await signOutIn(page, 'muhasib@shoomla.az'); bad();
    await tour(page, 'G-31 muhasib after', bad, async (p) => ({ deletes: await deletes(p), writes: await writeButtons(p) }));
  });
  show('no side scroll', await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
} finally {
  await browser.close();
}
