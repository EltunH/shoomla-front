// Gate BG2 checker E: the AU pre-gate readers (au-pregate-readers.md R1-3, R3-2, R3-5, AU-fix X-1 / Q-1 / Q-2 / X-3,
// AU-units U-1). App only. Usage: node scripts/parity/gates/bg2/E-readers-app.mjs [width]
import { chromium, dialog, dialogText, flush, go, open, overflow, pickFarm, show, toasts, tr, wait } from './lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const phone = width < 768;
const browser = await chromium.launch();
const step = async (page, tag, fn) => {
  try { await fn(); } catch (e) { show(`${tag} FAILED`, String(e).split('\n')[0]); }
  for (let i = 0; i < 3 && (await page.locator('[role=dialog]').count()); i += 1) { await page.keyboard.press('Escape'); await wait(page, 300); }
};
const financeTab = async (page, label) => {
  await go(page, '/finance');
  const strip = page.locator('nav[aria-label]').filter({ has: page.locator('button[aria-pressed]') }).first();
  const btn = strip.getByRole('button', { name: label, exact: true });
  if (!(await btn.count())) { await strip.locator('button[aria-expanded]').first().click(); await wait(page, 400); }
  await btn.click();
  await wait(page, 900);
};

try {
  {
    const { context, page, log } = await open(browser, { email: 'sahib@shoomla.az', width, path: '/finance' });
    await step(page, 'X-1 / Q-1 / Q-2 income', async () => {
      await financeTab(page, 'Gəlir');
      await page.locator('main').getByRole('button', { name: 'Yeni gəlir', exact: true }).first().click();
      await wait(page, 900);
      const box = page.getByPlaceholder('müştəri axtar və ya yeni ad yaz…').first();
      await box.click();
      await page.getByText(/Yeni müştəri əlavə et… \(tam forma\)/).first().click();
      await wait(page, 600);
      const form = page.locator('[role=dialog]').last();
      await form.getByLabel(/^Ad/).first().fill('fermer kooperativi');
      await form.getByRole('button', { name: 'Əlavə et', exact: true }).click();
      await wait(page, 1200);
      show('X-1 full form switched-off customer', { toasts: await toasts(page), dialogs: await page.locator('[role=dialog]').count(), picked: await box.inputValue() });
      await page.keyboard.press('Escape');
      await wait(page, 400);
      for (const name of ['Fermer Kooperativi', 'AgroKimya MMC']) {
        await box.click();
        await box.fill(name);
        await wait(page, 600);
        const quick = page.getByText(/yeni müştəri kimi əlavə et/).first();
        show(`inline offer for «${name}»`, await quick.count());
        if (await quick.count()) {
          await quick.click();
          await wait(page, 1200);
          show(`Q inline «${name}»`, { toasts: await toasts(page), picked: await box.inputValue(), bad: log.bad.slice(-1) });
        }
      }
    });
    await step(page, 'X-3 registry', async () => {
      await go(page, '/registry/customers');
      await page.getByRole('button', { name: 'Yeni müştəri' }).first().click();
      await wait(page, 600);
      await dialog(page).getByLabel(/^Ad/).first().fill('FERMER KOOPERATIVI');
      await dialog(page).getByRole('button', { name: 'Əlavə et', exact: true }).click();
      await wait(page, 1000);
      show('X-3', { toasts: await toasts(page), open: await page.locator('[role=dialog]').count(), errors: await page.locator('[role=dialog] [id$="-error"]').allInnerTexts() });
    });
    await step(page, 'R1-3 all farms customers', async () => {
      await go(page, '/registry/customers');
      await pickFarm(page, 'Bütün bağlar');
      const first = page.locator('main tbody tr td:nth-child(2), main ul[aria-label] > li').first();
      await first.click();
      await wait(page, 700);
      show('R1-3 detail', { text: (await dialogText(page))?.slice(0, 200), buttons: await dialog(page).getByRole('button').allInnerTexts().catch(() => []) });
    });
    await step(page, 'R3 new farm readers', async () => {
      await go(page, '/finance');
      await page.getByRole('button', { name: new RegExp(`^${tr('shell.farmSwitcher')}`) }).click();
      await page.getByRole('menuitem', { name: tr('shell.farmCreate.open') }).click();
      await wait(page, 400);
      await page.getByLabel(tr('shell.farmCreate.name')).fill('AU Xaçmaz Bağı');
      await page.getByRole('button', { name: tr('shell.farmCreate.save') }).click();
      await wait(page, 1500);
      await go(page, '/finance');
      await page.getByRole('button', { name: /^Dövr kilidi$|^Kilid:/ }).first().click();
      await wait(page, 900);
      show('R3-2 lock modal', (await dialogText(page))?.split(' | ').filter((l) => /Hazırkı|Yalnız|Bütün bağlara/.test(l)));
      show('R3-2 box', await dialog(page).evaluate((e) => { const r = e.getBoundingClientRect(); return `${Math.round(r.width)}x${Math.round(r.height)}`; }));
      await page.keyboard.press('Escape');
      await go(page, '/registry/users');
      const row = page.locator('main tbody tr, main ul[aria-label] > li').filter({ hasText: 'Leyla Məmmədova' }).first();
      await row.getByRole('button', { name: /Kassa icazəsi/ }).click();
      await wait(page, 800);
      show('R3-5 kassa farms', (await dialogText(page))?.split(' | ').filter((l) => /Bağı$/.test(l)));
    });
    show('overflow', await overflow(page));
    flush('sahib', log);
    await context.close();
  }
  {
    const { context, page, log } = await open(browser, { email: 'sahib@shoomla.az', width, path: '/registry/tasks' });
    await step(page, 'FX3b-1 fertigation row', async () => {
      const rowText = async (name) => page.evaluate((n) => {
        const row = [...document.querySelectorAll('main tbody tr, main ul[aria-label] > li')].find((r) => r.innerText.split('\n')[0].trim() === n || r.querySelector('td')?.textContent.trim() === n);
        return row ? { text: row.innerText.replace(/\s+/g, ' ').slice(0, 160), controls: [...row.querySelectorAll('button, [role=switch]')].map((b) => `${b.getAttribute('role') ?? 'button'}:${(b.getAttribute('aria-label') || b.innerText).trim()}`) } : null;
      }, name);
      show('Fertiqasiya', await rowText('Fertiqasiya'));
      show('Məhsul yığımı', await rowText('Məhsul yığımı'));
    });
    await step(page, 'FX3b-17 plan task options', async () => {
      await go(page, '/field-work');
      await page.getByRole('button', { name: 'Yeni iş qeydi' }).first().click();
      await wait(page, 900);
      const opts = await page.locator('[role=dialog] select').evaluateAll((ss) => ss.map((s) => [...s.options].map((o) => o.text)).filter((o) => o.some((t) => /Budama|Fertiqasiya|Çiləmə/.test(t))));
      show('task options', opts);
      if (!opts.length) {
        const combo = page.locator('[role=dialog]').getByRole('combobox').first();
        if (await combo.count()) { await combo.click(); await wait(page, 400); show('task options (combobox)', await page.getByRole('option').allInnerTexts()); }
      }
    });
    await step(page, 'FX3b-9 / -12 archived finance', async () => {
      await pickFarm(page, 'Şamaxı Bağı');
      await page.evaluate(async () => {
        const urls = performance.getEntriesByType('resource').map((e) => e.name).filter((n) => n.includes('/src/mocks/fixtures.ts'));
        const mod = await import(urls.at(-1) ?? '/src/mocks/fixtures.ts');
        mod.FARMS.find((farm) => farm.id === 'f2').status = 'ARCHIVED';
      });
      await pickFarm(page, 'Quba Bağı');
      await go(page, '/registry/tasks');
      await pickFarm(page, 'Şamaxı Bağı');
      const budama = page.locator('tbody tr, main li').filter({ hasText: 'Budama' }).first();
      if (await budama.getByRole('button', { name: tr('registry.catalog.tasks.material.toggleOff') }).count()) {
        await budama.getByRole('button', { name: tr('registry.catalog.tasks.material.toggleOff') }).click();
        await wait(page, 600);
        await pickFarm(page, 'Quba Bağı');
        await pickFarm(page, 'Şamaxı Bağı');
      }
      show('archived label', await page.getByRole('button', { name: new RegExp(`^${tr('shell.farmSwitcher')}`) }).getAttribute('aria-label'));
      await financeTab(page, 'Kassa');
      show('Kassa buttons', await page.locator('main button').evaluateAll((bs) => bs.filter((b) => b.getClientRects().length && !b.disabled).map((b) => b.innerText.trim()).filter(Boolean).slice(0, 14)));
      await page.getByRole('button', { name: /^Dövr kilidi$|^Kilid:/ }).first().click();
      await wait(page, 900);
      await dialog(page).getByLabel('Kilid tarixi').fill('2026-09-30');
      await wait(page, 300);
      show('FX3b-12 lock modal (archived, Sahib)', { buttons: await dialog(page).locator('button').evaluateAll((bs) => bs.map((b) => `${b.innerText.trim()}${b.disabled ? '(disabled)' : ''}`)) });
    });
    flush('fx3b', log);
    await context.close();
  }
  {
    const { context, page, log } = await open(browser, { email: 'aqronom@shoomla.az', width, path: '/field-work' });
    await wait(page, 600);
    show('U-1 aqronom units reads', log.reqs.filter((r) => r.includes('/v1/units')));
    show('U-1 sample FAKT', (await page.locator('main').innerText()).split('\n').filter((l) => /metr|cərgə/.test(l)).slice(0, 4));
    show('U-5 aqronom write buttons', await page.locator('main button').evaluateAll((bs) => bs.filter((b) => b.getClientRects().length).map((b) => b.innerText.trim()).filter((t) => /Yeni iş qeydi|Tamamla/.test(t))));
    flush('aqronom', log);
    await context.close();
  }
} finally {
  await browser.close();
}
