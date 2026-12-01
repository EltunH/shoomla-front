// Gate BG1b round 2: G-2 Kamran's seeded −1 600 ₼ in Kassa & Balanslar «Verəcək — kənar» and his staff detail; G-31
// the delete / void controls inside the row drawers of Gəlir, Məsrəf, Sərmayə, Kassa, Ziyan for the Mühasib, with
// Maliyyə «Silə bilər» on, then off. Usage: node …/r2/both.mjs …/r2/finance-r2b.mjs [width]
import { deletes, dlg, financeTab, go, launchLocked, linesWith, pickFarm, setRole, show, signOutIn, start, step, track, wait, width } from './lib.mjs';

const browser = await launchLocked();
const dialogLines = async (page, re) => (await dlg(page).innerText().catch(() => '')).split('\n').map((t) => t.trim()).filter((t) => re.test(t));
async function closeAll(page) {
  for (let i = 0; i < 3 && (await page.locator('[role=dialog]:visible').count()); i += 1) { await page.keyboard.press('Escape'); await wait(page, 350); }
}
async function drawers(page, tag) {
  for (const tab of ['Gəlir', 'Məsrəf', 'Sərmayə', 'Kassa', 'Ziyan']) {
    await step(`${tag} ${tab}`, async () => {
      await financeTab(page, width, tab); await wait(page, 700);
      const rows = page.locator('main table tbody tr:visible, main ul[aria-label] > li:visible');
      const n = Math.min(await rows.count(), 2);
      const out = [];
      for (let i = 0; i < n; i += 1) {
        const target = rows.nth(i).locator('button, a, td').first();
        await target.click({ timeout: 4000 }).catch(() => {});
        await wait(page, 800);
        const open = await page.locator('[role=dialog]:visible').count();
        out.push(open ? { title: (await dlg(page).locator('h2').first().innerText().catch(() => '?')).trim(), deletes: await deletes(page, 'dialog') } : 'no dialog');
        await closeAll(page);
      }
      show(`${tag} ${tab} @${width}`, out);
    });
  }
}

try {
  const page = await start(browser, '/finance', width, 'sahib@shoomla.az');
  const bad = track(page);
  await step('G-2 Verəcək — kənar', async () => {
    await financeTab(page, width, 'Kassa'); await wait(page, 900);
    show('G-2 Kassa balance lines', await linesWith(page, /Verəcək|Alacaq|verəcəyik/));
    const card = page.locator('main').getByRole('button', { name: /Verəcək — kənar/ }).first();
    show('G-2 card buttons', await card.count());
    if (await card.count()) {
      await card.click(); await wait(page, 900);
      const open = await page.locator('[role=dialog]:visible').count();
      show('G-2 after click: dialog open', open);
      show('G-2 Kamran lines', open ? await dialogLines(page, /Kamran/) : await linesWith(page, /Kamran/));
      show('G-2 all lines (first 30)', open ? (await dlg(page).innerText()).split('\n').map((t) => t.trim()).filter(Boolean).slice(0, 30) : []);
      await closeAll(page);
    }
    show('G-2 4xx', bad());
  });
  await step('G-2 staff detail', async () => {
    await go(page, '/registry/staff');
    if (width < 768) await page.locator('main ul[aria-label] > li').filter({ hasText: 'Kamran Əliyev' }).first().locator('button').first().click();
    else await page.locator('main').getByRole('button', { name: 'Kamran Əliyev', exact: true }).first().click();
    await wait(page, 900);
    show('G-2 Kamran detail balance lines', await dialogLines(page, /Balans|₼/));
    await closeAll(page);
  });
  await step('muhasib before', async () => {
    await signOutIn(page, 'muhasib@shoomla.az'); await go(page, '/finance');
    await drawers(page, 'G-31 muhasib before');
  });
  await step('switch off', async () => {
    await signOutIn(page, 'sahib@shoomla.az'); await pickFarm(page, 'Quba Bağı');
    await setRole(page, 'Mühasib', ['Maliyyə: Silə bilər']);
  });
  await step('muhasib after', async () => {
    await signOutIn(page, 'muhasib@shoomla.az'); await go(page, '/finance');
    await drawers(page, 'G-31 muhasib after');
    show('4xx', bad());
  });
} finally {
  await browser.close();
}
