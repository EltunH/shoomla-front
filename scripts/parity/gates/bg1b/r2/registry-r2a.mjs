// Gate BG1b round 2: readers of the users / settings / role-scope fixes beyond the builder's scripts.
// G-19 the edit form keeps a saved scope (every farm; one farm); G-21 an active user's lock delegation still saves;
// G-36 three quick saves, then a real stale token (the mock's settings changed under the page) still shows the 409
// text; G-37 the callout for menecer / baxis; G-30 sezon@ «Başqa bağdan köçür» writes, teskilat@ «Yeni rol» writes.
// Usage: node …/r2/both.mjs …/r2/registry-r2a.mjs [width]
import { clearToasts, dlg, go, launchLocked, linesWith, pickFarm, recordWrites, show, signOutIn, start, step, toastAfter, track, wait, width, writes, resetWrites } from './lib.mjs';

const browser = await launchLocked();
const table = (p) => p.getByRole('table', { name: 'İstifadəçilər' });
const rowOf = (p, name) => table(p).locator('tbody tr').filter({ has: p.locator('td:first-child p', { hasText: new RegExp(`^${name}$`) }) }).first();
const alerts = (p) => p.evaluate(() => [...document.querySelectorAll('main p[role=alert]')].map((e) => e.textContent.trim()));

try {
  const page = await start(browser, '/registry/users', width, 'sahib@shoomla.az');
  const bad = track(page);
  await recordWrites(page);
  await table(page).waitFor({ timeout: 8000 });

  await step('G-19 edit keeps scope', async () => {
    const scopes = await table(page).locator('tbody tr').evaluateAll((rows) => rows.map((r) => [r.querySelector('td:first-child p')?.textContent.trim(), r.querySelectorAll('td')[2]?.innerText.trim()]));
    show(`G-19 scopes @${width}`, scopes);
    const one = scopes.find(([, s]) => s && s !== 'Bütün bağlar' && s !== '—');
    for (const name of ['Leyla Məmmədova', one?.[0]].filter(Boolean)) {
      await rowOf(page, name).getByRole('button', { name: `Redaktə et: ${name}` }).click();
      await dlg(page).waitFor(); await wait(page, 400);
      show(`G-19 edit ${name}: ticked`, await dlg(page).locator('input[type=checkbox]').evaluateAll((b) => b.filter((x) => x.checked).map((x) => x.closest('label')?.innerText.trim())));
      show(`G-19 edit ${name}: save enabled`, !(await dlg(page).getByRole('button', { name: 'Yadda saxla' }).isDisabled()));
      await dlg(page).getByRole('button', { name: 'Ləğv et' }).click(); await wait(page, 400);
    }
  });

  await step('G-21 active user', async () => {
    await rowOf(page, 'Leyla Məmmədova').getByRole('button', { name: 'Kassa icazəsi — kim pul verə / qəbul edə bilər' }).click();
    await dlg(page).waitFor(); await wait(page, 400); await clearToasts(page); await resetWrites(page);
    const sw = dlg(page).getByRole('switch', { name: 'Dövr kilidini idarə edir' });
    const before = await sw.getAttribute('aria-checked');
    await sw.click();
    show('G-21 Leyla toast', await toastAfter(page));
    show('G-21 Leyla switch before / after', [before, await sw.getAttribute('aria-checked')]);
    show('G-21 Leyla writes', (await writes(page)).map((w) => `${w.method} ${w.path} ${w.status}`));
    await clearToasts(page); await sw.click(); await wait(page, 900);
    show('G-21 Leyla switched back', await sw.getAttribute('aria-checked'));
    await page.keyboard.press('Escape'); await wait(page, 400);
  });

  await step('G-36 settings', async () => {
    await go(page, '/registry/config'); await resetWrites(page);
    const lease = page.getByRole('textbox', { name: 'İcarə bitmə xəbərdarlığı (gün)', exact: true });
    const tara = page.getByRole('textbox', { name: 'Kənar tara xəbərdarlığı (gün)', exact: true });
    await lease.fill('101'); await tara.click(); await tara.fill('26'); await lease.click(); await lease.fill('102'); await tara.click();
    await wait(page, 2000);
    show(`G-36 three quick saves @${width}`, (await writes(page)).map((w) => `${w.method} ${w.path} ${w.status} ${w.body}`));
    show('G-36 alerts', await alerts(page));
    show('G-36 values', [await lease.inputValue(), await tara.inputValue()]);
    // Someone else writes the settings: the mock's row gets a newer token the page has not read.
    await page.evaluate(async () => {
      const urls = performance.getEntriesByType('resource').map((e) => e.name).filter((n) => n.includes('/src/mocks/fixtures.ts'));
      const mod = await import(urls.at(-1) ?? '/src/mocks/fixtures.ts');
      mod.FARM_SETTINGS.f1 = { ...mod.FARM_SETTINGS.f1, updatedAt: '2026-12-02T09:00:00.000Z' };
    });
    await resetWrites(page);
    await lease.fill('103'); await tara.click(); await wait(page, 1800);
    show('G-36 real stale: writes', (await writes(page)).map((w) => `${w.method} ${w.path} ${w.status}`));
    show('G-36 real stale: alerts', await alerts(page));
    await resetWrites(page);
    await lease.fill('104'); await tara.click(); await wait(page, 1800);
    show('G-36 after refetch: writes', (await writes(page)).map((w) => `${w.method} ${w.path} ${w.status}`));
    show('G-36 after refetch: alerts', await alerts(page));
  });

  for (const email of ['menecer@shoomla.az', 'baxis@shoomla.az']) {
    await step(`G-37 ${email}`, async () => {
      await signOutIn(page, email); await go(page, '/registry/config');
      show(`G-37 ${email} callout`, await linesWith(page, /Sahib yazır|aça bilər/));
    });
  }

  await step('G-30 sezon copy', async () => {
    await signOutIn(page, 'sezon@shoomla.az'); await go(page, '/registry/users'); bad(); await resetWrites(page);
    await page.getByRole('button', { name: 'Başqa bağdan köçür' }).click(); await wait(page, 500);
    const sel = dlg(page).locator('select').first();
    const opts = await sel.locator('option').allInnerTexts();
    show('G-30 sezon copy sources', opts);
    await sel.selectOption({ index: 1 }); await wait(page, 300);
    await clearToasts(page);
    await dlg(page).getByRole('button', { name: 'Köçür', exact: true }).click();
    show('G-30 sezon copy toast', await toastAfter(page));
    show('G-30 sezon copy writes / 4xx', [(await writes(page)).map((w) => `${w.method} ${w.path} ${w.status}`), bad()]);
  });

  await step('G-30 teskilat new role', async () => {
    await signOutIn(page, 'teskilat@shoomla.az'); await go(page, '/registry/users'); bad(); await resetWrites(page);
    const add = page.getByRole('button', { name: 'Yeni rol' });
    if (await add.isDisabled()) { await pickFarm(page, 'Sezon Bağı'); await wait(page, 600); }
    show('G-30 teskilat «Yeni rol» enabled', !(await add.isDisabled()));
    if (!(await add.isDisabled())) {
      await add.click(); await wait(page, 500);
      await dlg(page).getByRole('textbox').first().fill('R2 Gate Rolu');
      await clearToasts(page);
      await dlg(page).getByRole('button', { name: /Yarat|Əlavə et|Yadda saxla/ }).first().click();
      show('G-30 teskilat new role toast', await toastAfter(page));
      show('G-30 teskilat writes / 4xx', [(await writes(page)).map((w) => `${w.method} ${w.path} ${w.status}`), bad()]);
      await page.keyboard.press('Escape'); await wait(page, 300);
    }
  });
  show('no side scroll', await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
} finally {
  await browser.close();
}
