// Gate S2 round 1, Q27 b edges for a role: Sİ-011 (hourly Elnur) with hours empty / 0 / 6,5; Sİ-014 (daily Kamran)
// before and after another line of the day charged his day wage (Sİ-099 injected into the page's MSW db, as the
// day-done test does). Prints the pay box texts and the complete-preview `driverPay` JSON the page received.
// Usage: node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs scripts/parity/gate-s2/driver-extra.mjs
//   [width] [email] [charged]
import { open, signIn, withDb, hScroll, show } from './lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const email = process.argv[3] ?? 'operator@shoomla.az';
const { browser, page, errors } = await open(width);
let lastPay = 'none';
page.on('response', async (r) => {
  if (r.url().endsWith('/complete-preview')) {
    try {
      lastPay = JSON.stringify((await r.json()).data?.driverPay ?? null);
    } catch {
      lastPay = 'unreadable';
    }
  }
});
const openComplete = async (docNo) => {
  const line = page
    .locator('tr, li, article, [role="listitem"]', { hasText: docNo })
    .filter({ has: page.getByRole('button', { name: 'Tamamla' }) })
    .last();
  await line.getByRole('button', { name: 'Tamamla' }).click();
  const dialog = page.getByRole('dialog', { name: /İşi tamamla/ });
  await dialog.waitFor();
  return dialog;
};
const boxes = async (dialog) =>
  (await dialog.getByText(/^Sürücü haqqı|artıq yazılıb|günəmuzd/).allInnerTexts()).map((s) => s.replace(/\s+/g, ' '));
const INJECT = `const { db } = m; const spray = db.workEntries.find((e) => e.docNo === 'Sİ-014');
     db.workEntries.push({ ...spray, id: 'we-charged', docNo: 'Sİ-099', status: 'COMPLETED',
       driverPay: { mode: 'DAILY', rate: 4000, hoursMilli: null, amount: 4000, financeDocNo: 'MS-099' } });
     return db.workEntries.length;`;
try {
  if (process.argv[4] === 'charged') {
    // Injected before the sign-in, so the first preview of Sİ-014 already sees the charged day.
    await page.getByLabel('E-poçt').waitFor();
    show('injected Sİ-099 before sign-in, entries', await withDb(page, INJECT));
    await signIn(page, email);
    await page.getByText('Sİ-014', { exact: true }).first().waitFor();
    const d = await openComplete('Sİ-014');
    await page.waitForTimeout(1500);
    show('Sİ-014 day already charged', {
      boxes: await boxes(d),
      kamran: await d.getByText(/Kamran Əliyev/).allInnerTexts(),
      preview: lastPay,
    });
    show('console errors', errors.filter((e) => !e.includes('React does not recognize')));
    process.exit(0);
  }
  await signIn(page, email);
  await page.getByText('Sİ-011', { exact: true }).first().waitFor();
  let dialog = await openComplete('Sİ-011');
  const hours = dialog.getByLabel(/Belarus MTZ-82/);
  for (const value of ['', '0', '6,5']) {
    await hours.fill(value);
    await page.waitForTimeout(1200);
    show(`Sİ-011 hours «${value}»`, { boxes: await boxes(dialog), preview: lastPay });
  }
  await page.keyboard.press('Escape');
  await page.waitForTimeout(400);
  if (await page.getByRole('dialog').count()) {
    // A dirty form asks before closing.
    const keep = page.getByRole('button', { name: /Bağla|Çıx|Ləğv|Bəli/ }).last();
    await keep.click().catch(() => {});
  }
  lastPay = 'none';
  dialog = await openComplete('Sİ-014');
  await page.waitForTimeout(1500);
  show('Sİ-014 daily driver', { boxes: await boxes(dialog), preview: lastPay });
  await page.keyboard.press('Escape');
  await page.waitForTimeout(400);
  const injected = await withDb(
    page,
    `const { db } = m; const spray = db.workEntries.find((e) => e.docNo === 'Sİ-014');
     db.workEntries.push({ ...spray, id: 'we-charged', docNo: 'Sİ-099', status: 'COMPLETED',
       driverPay: { mode: 'DAILY', rate: 4000, hoursMilli: null, amount: 4000, financeDocNo: 'MS-099' } });
     return db.workEntries.length;`,
  );
  show('injected Sİ-099, entries', injected);
  lastPay = 'none';
  dialog = await openComplete('Sİ-014');
  await page.waitForTimeout(1500);
  show('Sİ-014 day already charged', {
    boxes: await boxes(dialog),
    dayDone: await dialog.getByText(/Kamran Əliyev/).allInnerTexts(),
    preview: lastPay,
  });
  show('h-scroll', await hScroll(page));
  show('console errors', errors.filter((e) => !e.includes('controlSize') && !e.includes('React does not recognize')));
} finally {
  await browser.close();
}
