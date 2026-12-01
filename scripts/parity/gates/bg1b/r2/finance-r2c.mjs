// Gate BG1b round 2: G-29 remainder. The Operator raised to Maliyyə «Baxır» on Quba with «Pul məbləğlərini görür» off
// (its default): which money amounts the Maliyyə tabs still show (sample lines and the /v1 answers' amount fields), and
// whether the files left in «İxrac» (Ziyan jurnalı, Anbar balansı) export or are refused.
// Usage: node …/r2/both.mjs …/r2/finance-r2c.mjs [width]
import { clearToasts, dlg, financeTab, go, launchLocked, linesWith, pickFarm, show, signOutIn, start, step, toastAfter, track, wait, width } from './lib.mjs';

const browser = await launchLocked();
try {
  const page = await start(browser, '/registry/users', width, 'sahib@shoomla.az');
  const bad = track(page);
  const bodies = [];
  page.on('response', async (r) => {
    const u = new URL(r.url());
    if (!/\/v1\/(finance|sales|payments|cash|income|events)/.test(u.pathname) || r.request().method() !== 'GET') return;
    const text = await r.text().catch(() => '');
    const m = text.match(/"(amount|total|balance|net)[A-Za-z]*":\s*-?\d+/g);
    if (m) bodies.push(`${u.pathname} ${m.slice(0, 3).join(' ')}`);
  });
  await step('raise', async () => {
    await pickFarm(page, 'Quba Bağı');
    await page.getByRole('button', { name: 'Rolun icazələrini redaktə et: Operator' }).click();
    const modal = page.getByRole('dialog', { name: 'Rol icazələri — Operator' });
    await modal.getByRole('button', { name: 'Maliyyə: Baxır' }).click(); await wait(page, 900);
    show('money switch', await modal.getByRole('switch', { name: 'Maliyyə: Pul məbləğlərini görür' }).getAttribute('aria-checked'));
    await modal.getByRole('button', { name: 'Bağla', exact: true }).click(); await wait(page, 300);
  });
  await step('operator', async () => {
    await signOutIn(page, 'operator@shoomla.az'); bad(); bodies.length = 0;
    await go(page, '/finance');
    for (const tab of ['Gəlir', 'Kassa', 'Məsrəf']) {
      await financeTab(page, width, tab); await wait(page, 900);
      show(`G-29 operator money off ${tab} @${width}: ₼ lines (first 8)`, (await linesWith(page, /₼/)).slice(0, 8));
    }
    show('G-29 amount fields in the GET answers (first 6)', [...new Set(bodies)].slice(0, 6));
    for (const [tab, label] of [['Ziyan', 'Ziyan jurnalı (filtrə tabe)'], ['Ziyan', 'Anbar balansı (materiallar + istinad bayrağı)']]) {
      await financeTab(page, width, tab); await wait(page, 700);
      await page.getByRole('button', { name: 'İxrac' }).first().click(); await wait(page, 700);
      const sel = dlg(page).locator('select').first();
      if (await sel.count()) await sel.selectOption({ label }); else await dlg(page).getByRole('radio', { name: label }).click();
      await wait(page, 500); await clearToasts(page); bad();
      await dlg(page).getByRole('button', { name: /^İxrac et/ }).click();
      show(`G-29 operator export «${label}»`, { toast: await toastAfter(page), bad: bad() });
      await page.keyboard.press('Escape'); await wait(page, 400);
      if (await page.locator('[role=dialog]:visible').count()) await dlg(page).getByRole('button', { name: /Bağla|Ləğv et/ }).first().click().catch(() => {});
    }
  });
} finally {
  await browser.close();
}
