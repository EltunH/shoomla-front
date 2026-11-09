// Gate S2 round 1, Q66 b: Sahib changes the journal dates, status, search, opens «Davamiyyət tabeli» and sets the
// month 2026-09, then signs out; the next user signs in on the same page and the view is read back.
// mode «fail»: the logout request is aborted (network failure). mode «same»: the same view, leaving the module and
// coming back without a sign-out (must be kept).
// Usage: node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs scripts/parity/gate-s2/signout.mjs
//   [width] [next email] [normal|fail|same]
import { open, signIn, hScroll, show } from './lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const next = process.argv[3] ?? 'menecer@shoomla.az';
const mode = process.argv[4] ?? 'normal';
const { browser, page, errors } = await open(width);
const state = async () => ({
  from: await page.getByLabel('Başlanğıc tarixi').inputValue(),
  to: await page.getByLabel('Son tarix').inputValue(),
  status: await page.getByRole('combobox', { name: 'Bütün statuslar' }).inputValue(),
  search: await page.getByPlaceholder(/axtar: sənəd/).inputValue().catch(() => 'n/a'),
});
const menu = async () => {
  if (width < 768) await page.getByRole('button', { name: 'Menyunu aç' }).click();
};
try {
  await signIn(page, 'sahib@shoomla.az');
  await page.waitForURL(/dashboard|field-work/);
  await page.goto('http://localhost:5173/field-work').catch(() => {});
  // A full goto reloads the app: the MSW refresh cookie keeps the session (ADR 0004).
  await page.getByLabel('Başlanğıc tarixi').waitFor();
  show('default view', await state());
  await page.getByLabel('Başlanğıc tarixi').fill('2026-10-01');
  await page.getByLabel('Son tarix').fill('2026-10-31');
  await page.getByRole('combobox', { name: 'Bütün statuslar' }).selectOption({ index: 2 });
  await page.getByPlaceholder(/axtar: sənəd/).fill('Sİ-01');
  await page.waitForTimeout(500);
  show('changed view', await state());
  await page.getByRole('button', { name: 'Davamiyyət tabeli' }).click();
  await page.getByLabel('Ay:').fill('2026-09');
  await page.waitForTimeout(300);
  show('month set', await page.getByLabel('Ay:').inputValue());
  if (mode === 'same') {
    await menu();
    await page.getByRole('link', { name: 'Əkmələr' }).first().click();
    await page.waitForTimeout(800);
    await menu();
    await page.getByRole('link', { name: 'Sahə işləri' }).first().click();
    await page.getByLabel('Ay:').waitFor();
    show('after leaving and back: tab attendance, month', await page.getByLabel('Ay:').inputValue());
    await page.getByRole('button', { name: 'Jurnal' }).click();
    show('after leaving and back: journal', await state());
  } else {
    if (mode === 'fail') {
      // The page's own MSW worker answers the logout with a network error (page.route never sees SW-served calls).
      show(
        'logout override',
        await page.evaluate(async () => {
          const names = performance.getEntriesByType('resource').map((e) => e.name);
          const browserUrl = names.find((n) => n.includes('/src/mocks/browser.ts'));
          const mswUrl = names.find((n) => n.includes('/node_modules/.vite/deps/msw.js'));
          if (!browserUrl || !mswUrl) return { browserUrl, mswUrl };
          const { worker } = await import(browserUrl);
          const { http, HttpResponse } = await import(mswUrl);
          let hits = 0;
          worker.use(http.post(/\/auth\/logout$/, () => (hits++, HttpResponse.error())));
          window.__logoutHits = () => hits;
          return 'ok';
        }),
      );
    }
    await menu();
    await page.getByRole('button', { name: 'Çıxış' }).click();
    if (mode === 'fail') {
      await page.waitForTimeout(500);
      show('logout network-error hits', await page.evaluate(() => window.__logoutHits?.()));
    }
    await page.getByLabel('E-poçt').waitFor();
    show('url after sign-out', page.url());
    await signIn(page, next);
    await page.waitForTimeout(1500);
    show('url after sign-in', page.url());
    if (!page.url().includes('field-work')) {
      await menu();
      await page.getByRole('link', { name: 'Sahə işləri' }).first().click();
    }
    await page.getByLabel('Başlanğıc tarixi').waitFor();
    show('next user view', await state());
    show(
      'tab pressed',
      await page.getByRole('button', { name: 'Jurnal' }).getAttribute('aria-pressed'),
    );
    if (await page.getByRole('button', { name: 'Davamiyyət tabeli' }).count()) {
      await page.getByRole('button', { name: 'Davamiyyət tabeli' }).click();
      show('next user month', await page.getByLabel('Ay:').inputValue());
    }
  }
  show('h-scroll', await hScroll(page));
  show('console errors', errors);
} finally {
  await browser.close();
}
