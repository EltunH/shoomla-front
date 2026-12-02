// Gate BF round 2 (G-9 re-check): a successful write reads the alerts again (`queryClient.ts` MutationCache onSuccess),
// once, no loop, no read without a write, none after logout. Usage:
// node scripts/parity/gates/bf/R2-g9.mjs <write|logout> [width] > scripts/parity/gates/bf/out/R2-g9-<part>.txt
import { go, open, show, tr, wait, dialog, dialogText, toastAfter } from '../bg5/lib.mjs';
import { launch } from '../bg5/lock.mjs';
import { WRAP, logOf, clearLog } from '../ff/wrap.mjs';

const part = process.argv[2] ?? 'write';
const width = Number(process.argv[3] ?? 1280);
const browser = await launch();
const bellText = async (p) => {
  const b = p.locator('header a[href="/alerts"]');
  return (await b.count()) ? (await b.innerText()).trim() || '(no badge)' : 'no bell';
};
const head = async (p) => ((await p.locator('main').innerText()).match(/(\d+) aktiv siqnal/)?.[0] ?? 'no head');
const reads = async (p) => ({
  summary: await logOf(p, 'GET /v1/alerts/summary'),
  list: await logOf(p, 'GET /v1/alerts\\?'),
});
const rows = (p) => p.locator('main ul[aria-label="Siqnallar"] > li');

try {
  if (part === 'write') {
    const { page } = await open(browser, { email: 'sahib@shoomla.az', width, init: WRAP });
    await go(page, '/alerts');
    await wait(page, 2500);
    show('0 bell / head', { bell: await bellText(page), head: await head(page) });
    await clearLog(page);
    await wait(page, 6000);
    show('0 reads in 6 s without a write', await reads(page));

    // Finance write: book the oldest salary month from its own row.
    await rows(page).filter({ hasText: 'maaşları hazırdır' }).first().locator('button').first().click();
    await wait(page, 1200);
    show('F dialog', (await dialogText(page))?.slice(0, 120));
    for (let i = 0; i < (await dialog(page).locator('textarea').count()); i += 1) {
      await dialog(page).locator('textarea').nth(i).fill('gate r2');
    }
    const boxes = dialog(page).getByRole('combobox');
    for (let i = 0; i < (await boxes.count()); i += 1) {
      await boxes.nth(i).click();
      await wait(page, 300);
      const option = page.getByRole('option').first();
      if (await option.count()) await option.click();
      await wait(page, 300);
    }
    await clearLog(page);
    await dialog(page).getByRole('button', { name: tr('finance.salary.confirm') }).click();
    show('F toast', await toastAfter(page));
    await wait(page, 2500);
    show('F reads after the write', await reads(page));
    show('F bell / head', { bell: await bellText(page), head: await head(page) });
    show('F salary rows', await rows(page).filter({ hasText: 'maaşları hazırdır' }).allInnerTexts());
    await clearLog(page);
    await wait(page, 6000);
    show('F reads in the next 6 s (loop?)', await reads(page));

    // Field work write: approve the pending attendance day from its own row.
    const pend = rows(page).filter({ hasText: 'Təsdiq gözləyən davamiyyət' });
    show('W pending row', (await pend.count()) ? (await pend.first().innerText()).replace(/\s+/g, ' ') : 'none');
    await pend.first().locator('button').first().click();
    await wait(page, 3500);
    show('W path', page.url());
    show('W dialog', (await dialogText(page))?.replace(/\s+/g, ' ').slice(0, 200));
    // The tabel opens on the row's day; «Davamiyyət yaz» opens that day's dialog (AttendanceView.tsx:207-215).
    await page.locator('main').getByRole('button', { name: 'Davamiyyət yaz' }).first().click();
    await wait(page, 1500);
    show('W day dialog', (await dialogText(page))?.replace(/\s+/g, ' ').slice(0, 200));
    const approveBtn = dialog(page).getByRole('button', { name: 'Təsdiqlə', exact: true }).first();
    await clearLog(page);
    await approveBtn.click({ timeout: 8000 });
    show('W toast', await toastAfter(page));
    await wait(page, 2500);
    show('W reads after the write', await reads(page));
    show('W bell', await bellText(page));
    if (await dialog(page).count()) {
      await page.keyboard.press('Escape');
      await wait(page, 500);
    }
    await clearLog(page);
    await go(page, '/alerts');
    await wait(page, 2000);
    show('W /alerts reads on return', await reads(page));
    show('W bell / head', { bell: await bellText(page), head: await head(page) });
    show('W pending rows left', await rows(page).filter({ hasText: 'Təsdiq gözləyən davamiyyət' }).count());
    await page.context().close();
  }

  if (part === 'logout') {
    const { page } = await open(browser, { email: 'sahib@shoomla.az', width, init: WRAP });
    await wait(page, 2500);
    const t0 = Date.now();
    const seen = [];
    page.on('request', (r) => {
      const u = new URL(r.url());
      if (u.pathname.startsWith('/v1/')) seen.push({ t: Date.now() - t0, m: r.method(), p: `${u.pathname}${u.search}`, auth: Boolean(r.headers().authorization) });
    });
    page.on('response', (r) => {
      const u = new URL(r.url());
      if (u.pathname.startsWith('/v1/')) seen.push({ t: Date.now() - t0, res: r.status(), p: `${u.pathname}${u.search}` });
    });
    show('L bell before', await bellText(page));
    await clearLog(page);
    await page.getByRole('button', { name: tr('auth.logout') }).first().click();
    await page.waitForURL(/login/, { timeout: 10_000 }).catch(() => {});
    await wait(page, 5000);
    show('L path', page.url());
    show('L fetch log after the click', await logOf(page, '.'));
    show('L network after the click', seen);
    await page.context().close();
  }
} finally {
  await browser.close();
}
